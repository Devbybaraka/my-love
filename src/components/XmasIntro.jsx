import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './xmasIntro.css';

// Festive intro overlay: a rocket, a golden burst, then a 7-tier tree built from
// the sparks, with a Python code panel that types along. It plays once per
// browser session and then removes itself. No libraries, no video files.

const STORAGE_KEY = 'xmas-intro-seen';
const DURATION = 15; // seconds until the fade out starts
const FADE_MS = 600;
const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

/* ------------------------------------------------------------------ */
/* The Python file shown in the code panel. Keep lines short (<= 50).  */
/* ------------------------------------------------------------------ */

const CODE = `# xmas_tree.py
# Draw a Christmas tree in the night sky.
# Pure Python with Turtle. No extra libraries.

import math
import turtle

screen = turtle.Screen()
screen.setup(900, 900)
screen.bgcolor("#0b1830")
screen.tracer(0)  # draw fast, then show

pen = turtle.Turtle()
pen.hideturtle()
pen.speed(0)

TIERS = 7         # one light band for each tier
TIER_HEIGHT = 55
BASE_WIDTH = 190

def draw_tier(level):
    # Draw one tier: left point, tip, right point.
    y = -160 + level * TIER_HEIGHT
    half = BASE_WIDTH * (level + 1) / TIERS
    pen.penup()
    pen.goto(-half, y)
    pen.pendown()
    pen.color("#0f291e")
    pen.begin_fill()
    pen.goto(0, y + TIER_HEIGHT)
    pen.goto(half, y)
    pen.goto(-half, y)
    pen.end_fill()

def draw_lights(level):
    # Add warm lights along the bottom of each tier.
    y = -160 + level * TIER_HEIGHT + 8
    half = BASE_WIDTH * (level + 1) / TIERS - 14
    count = level + 2
    for i in range(count):
        x = -half + 2 * half * i / (count - 1)
        pen.penup()
        pen.goto(x, y)
        pen.pendown()
        if (i + level) % 2 == 0:
            pen.dot(10, "#f3c98b")
        else:
            pen.dot(10, "#d9534f")

def draw_star(x, y, size, tilt):
    # Draw a five-point star at the top of the tree.
    pen.penup()
    pen.goto(x, y)
    pen.setheading(90 + tilt)
    pen.color("#ffd166")
    pen.begin_fill()
    for _ in range(5):
        pen.forward(size)
        pen.right(144)
    pen.end_fill()

def draw_trunk():
    pen.penup()
    pen.goto(-18, -202)
    pen.color("#5b3a1e")
    pen.begin_fill()
    pen.goto(-18, -160)
    pen.goto(18, -160)
    pen.goto(18, -202)
    pen.goto(-18, -202)
    pen.end_fill()

def draw_tree(tilt):
    # Draw the whole tree, one tier at a time.
    pen.clear()
    draw_trunk()
    for level in range(TIERS):
        draw_tier(level)
        draw_lights(level)
    top_y = -160 + TIERS * TIER_HEIGHT + 16
    draw_star(0, top_y, 26, tilt)

# Loop with a slow twinkle so the tree moves.
frame = 0
while True:
    tilt = math.sin(frame / 20.0) * 8
    draw_tree(tilt)
    pen.penup()
    pen.goto(0, -160 + TIERS * TIER_HEIGHT + 10)
    pen.dot(34, "#fff3c4")
    screen.update()
    frame += 1`;

const CODE_LINES = CODE.split('\n');
const TOTAL_CHARS = CODE.length;
const CODE_START = 0.25;
const CODE_SPAN = 14.35; // the last character lands at 14.6 s

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (u) => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
const easeInOutCubic = (u) => {
  const c = clamp(u);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
const easeOutBack = (u) => {
  const c = clamp(u);
  const k = 1.70158;
  return 1 + (k + 1) * Math.pow(c - 1, 3) + k * Math.pow(c - 1, 2);
};
const easeOutCubic = (u) => 1 - Math.pow(1 - clamp(u), 3);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry32(20261225);

/* ------------------------------------------------------------------ */
/* Fixed scene data (built once, so every frame is stable)             */
/* ------------------------------------------------------------------ */

const STARS = Array.from({ length: 110 }, () => ({
  x: rnd(),
  y: Math.pow(rnd(), 1.4) * 0.74, // fraction of the sky height
  r: 0.45 + rnd() * 1.25,
  phase: rnd() * Math.PI * 2,
  speed: 0.5 + rnd() * 2.1,
  warm: rnd() < 0.22,
}));

const BUILDINGS = (() => {
  const list = [];
  let x = -0.02;
  while (x < 1.02) {
    const bw = 0.028 + rnd() * 0.055;
    const bh = 0.04 + rnd() * 0.1;
    const cols = Math.max(1, Math.floor(bw * 150));
    const rows = Math.max(1, Math.floor(bh * 95));
    const wins = [];
    for (let c = 0; c < cols; c += 1) {
      for (let r = 0; r < rows; r += 1) {
        if (rnd() < 0.42) {
          wins.push({
            u: (c + 0.5) / cols,
            v: (r + 0.5) / rows,
            ph: rnd() * 6.28,
            dim: 0.35 + rnd() * 0.5,
          });
        }
      }
    }
    list.push({
      x,
      bw,
      bh,
      wins,
      antenna: rnd() < 0.3 ? 0.015 + rnd() * 0.03 : 0,
      shade: rnd() < 0.5,
    });
    x += bw + rnd() * 0.006;
  }
  return list;
})();

const SPARK_COLORS = ['#ffd27a', '#ffe0a3', '#ffbe55', '#ffcc6e', '#ffd98f'];
const LIGHT_COLORS = ['#ffd166', '#ff6b6b', '#7bf1a8', '#7fd3ff', '#fff3d6', '#ff9de2'];

// 300 sparks. Each one has a burst direction and a place on the tree.
// The tree has 7 tiers; some sparks sit on a tier edge to keep the shape crisp.
const SPARKS = Array.from({ length: 300 }, (_, i) => {
  const tier = i % 7;
  const edge = rnd() < 0.42;
  const u = (tier + (edge ? 1 : rnd())) / 7;
  const side = rnd() < 0.5 ? -1 : 1;
  const frac = edge ? 1 : 0.42 + rnd() * 0.5;
  const light = i % 5 === 0;
  return {
    angle: rnd() * Math.PI * 2,
    dist: 0.34 + 0.66 * Math.sqrt(rnd()),
    size: (light ? 1.85 : 1.0) + rnd() * (light ? 0.85 : 1.2),
    color: SPARK_COLORS[i % SPARK_COLORS.length],
    light,
    lightColor: LIGHT_COLORS[(i * 7) % LIGHT_COLORS.length],
    phase: rnd() * Math.PI * 2,
    speed: light ? 2.6 + rnd() * 2.4 : 0.9 + rnd() * 1.6,
    u,
    ox: side * frac,
  };
});

const EMBER_COLORS = ['#ffd27a', '#ff9d3c', '#ff6a3d', '#ffe9b0'];
const EMBERS = Array.from({ length: 64 }, () => ({
  s: rnd() * 0.94, // where along the rocket path it was born
  jx: (rnd() - 0.5) * 5,
  life: 0.45 + rnd() * 0.4,
  size: 1 + rnd() * 1.9,
  drift: (rnd() - 0.5) * 16,
  color: EMBER_COLORS[Math.floor(rnd() * EMBER_COLORS.length)],
}));

const ORNAMENT_COLORS = ['#e2574c', '#ffd166', '#6ec6ff', '#7bd88f', '#fff1d0', '#ff8fb1'];
const ORNAMENTS = Array.from({ length: 22 }, (_, i) => ({
  u: 0.17 + rnd() * 0.78,
  side: rnd() < 0.5 ? -1 : 1,
  frac: 0.4 + rnd() * 0.5,
  r: 3.1 + rnd() * 2.6,
  color: ORNAMENT_COLORS[i % ORNAMENT_COLORS.length],
  delay: rnd() * 0.7,
}));

const GIFTS = [
  { x: -0.195, w: 0.086, h: 0.06, box: '#b91c1c', band: '#f3c98b', delay: 0.3 },
  { x: -0.1, w: 0.072, h: 0.048, box: '#0f5132', band: '#f8fafc', delay: 0.42 },
  { x: 0.005, w: 0.1, h: 0.072, box: '#1d4ed8', band: '#ffd166', delay: 0.5 },
  { x: 0.105, w: 0.07, h: 0.048, box: '#b45309', band: '#fff3c4', delay: 0.64 },
  { x: 0.19, w: 0.082, h: 0.058, box: '#7e22ce', band: '#fde68a', delay: 0.74 },
];

const FW_TIMES = [8.2, 8.85, 9.5, 10.15, 10.8, 11.45, 12.1, 12.75, 13.4];
const FW_PALETTES = [
  ['#ffd27a', '#ffe9b0', '#ffb347'],
  ['#ff8f9c', '#ffd0d6', '#ff6b81'],
  ['#9fdcff', '#ffffff', '#7fb2ff'],
  ['#9df0b0', '#fff3b0', '#ffd27a'],
  ['#ffd27a', '#ff9d3c', '#fff3c4'],
  ['#c9b6ff', '#ffd6f2', '#8fb7ff'],
];
const FIREWORKS = FW_TIMES.map((time, i) => {
  const left = i % 2 === 0;
  const pal = FW_PALETTES[i % FW_PALETTES.length];
  return {
    time,
    left,
    cxN: left ? 0.15 + rnd() * 0.09 : 0.76 + rnd() * 0.09,
    cyN: 0.13 + rnd() * 0.2,
    sparks: Array.from({ length: 46 }, () => ({
      angle: rnd() * Math.PI * 2,
      dist: 0.45 + 0.55 * Math.sqrt(rnd()),
      size: 0.9 + rnd() * 1.3,
      color: pal[Math.floor(rnd() * pal.length)],
      phase: rnd() * Math.PI * 2,
    })),
  };
});

const FOUNTAIN = Array.from({ length: 64 }, () => ({
  cycle: 1.05 + rnd() * 0.45,
  phase: rnd(),
  vx: (rnd() - 0.5) * 0.085,
  vy: -(0.135 + rnd() * 0.085),
  g: 0.17 + rnd() * 0.07,
  size: 0.9 + rnd() * 1.2,
  color: rnd() < 0.35 ? '#fff3d6' : rnd() < 0.6 ? '#ffd27a' : '#ffb347',
}));

const GLINTS = Array.from({ length: 44 }, () => ({
  x: rnd(),
  y: Math.pow(rnd(), 0.8),
  len: 0.03 + rnd() * 0.07,
  ph: rnd() * Math.PI * 2,
  sp: 1.2 + rnd() * 2.2,
}));

const RIBBONS = [
  { dir: 1, turns: 2.35, phase: 0, top: '#ffe2a8', bottom: '#ff9d5c' },
  { dir: -1, turns: 2.35, phase: Math.PI, top: '#e8f6ff', bottom: '#8fc7ff' },
];

/* ------------------------------------------------------------------ */
/* Canvas drawing                                                      */
/* ------------------------------------------------------------------ */

// Rocket path from the lower middle up to just above the tree's apex.
function rocketPath(u, w, h, S) {
  const cx = w * 0.5;
  const x0 = cx + S * 0.075;
  const y0 = h * 0.745;
  const x1 = cx;
  const y1 = h * 0.135 + h * 0.575 * 0.085;
  const e = 1 - Math.pow(1 - clamp(u), 2.1);
  return {
    x: lerp(x0, x1, e) + Math.sin(e * Math.PI) * S * 0.035,
    y: lerp(y0, y1, e),
  };
}

// Shimmer wave shared by the water and the fountain, 8 s to 14 s.
function showEnv(t) {
  return clamp((t - 8) / 0.7) * clamp((14 - t) / 0.7);
}

function drawSky(ctx, w, h, t, cx, yApex, treeH, S) {
  const horizon = h * 0.78;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#030814');
  sky.addColorStop(0.55, '#071427');
  sky.addColorStop(1, '#0d2038');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon + 1);

  // Warm glow behind the tree once the star is lit.
  const lit = smooth((t - 4.5) / 1.1);
  if (lit > 0.001) {
    const gx = cx;
    const gy = yApex + treeH * 0.52;
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, S * 0.52);
    g.addColorStop(0, `rgba(255,190,95,${0.16 * lit})`);
    g.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, horizon);
    ctx.restore();
  }

  // Stars.
  for (const s of STARS) {
    const tw = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
    ctx.globalAlpha = 0.22 + 0.72 * tw * tw;
    ctx.fillStyle = s.warm ? '#ffe9c4' : '#dbe9ff';
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * horizon, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSkyline(ctx, w, h, horizon, t, S) {
  // Distant buildings.
  for (const b of BUILDINGS) {
    const bx = b.x * w;
    const bw = b.bw * w;
    const bh = b.bh * horizon;
    ctx.fillStyle = b.shade ? '#081222' : '#0a1526';
    ctx.fillRect(bx, horizon - bh, bw + 0.5, bh + 2);
    if (b.antenna > 0) {
      ctx.fillRect(bx + bw * 0.5, horizon - bh - b.antenna * horizon, Math.max(1, w * 0.003), b.antenna * horizon);
    }
    if (b.wins.length) {
      const cols = Math.max(1, Math.round(b.bw * 150));
      const rows = Math.max(1, Math.round(b.bh * 95));
      const ww = bw / cols;
      const wh = bh / rows;
      for (const win of b.wins) {
        const flick = 0.5 + 0.5 * Math.sin(t * 1.1 + win.ph);
        ctx.globalAlpha = win.dim * (0.35 + 0.65 * flick);
        ctx.fillStyle = '#ffc46e';
        ctx.fillRect(bx + win.u * bw - ww * 0.26, horizon - bh + win.v * bh - wh * 0.26, ww * 0.52, wh * 0.52);
      }
      ctx.globalAlpha = 1;
    }
  }

  // Ferris wheel on the right of the shoreline.
  const R = S * 0.1;
  const wx = w * 0.815;
  const wy = horizon - R * 1.06 - 2;
  const rot = t * 0.45;
  ctx.save();
  ctx.strokeStyle = '#0c1a2e';
  ctx.lineWidth = Math.max(2, S * 0.008);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(wx - R * 0.46, horizon + 1);
  ctx.lineTo(wx, wy);
  ctx.lineTo(wx + R * 0.46, horizon + 1);
  ctx.stroke();

  ctx.strokeStyle = '#16304f';
  ctx.lineWidth = Math.max(1.4, S * 0.0055);
  ctx.beginPath();
  ctx.arc(wx, wy, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(wx, wy, R * 0.36, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = Math.max(1, S * 0.0035);
  const cabins = ['#f3c98b', '#d9534f', '#7fb2d9', '#6fae7f'];
  for (let i = 0; i < 12; i += 1) {
    const a = rot + (i * Math.PI) / 6;
    const px = wx + Math.cos(a) * R;
    const py = wy + Math.sin(a) * R;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.fillStyle = cabins[i % cabins.length];
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 1.5 + i);
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.8, R * 0.085), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f3c98b';
  ctx.beginPath();
  ctx.arc(wx, wy, Math.max(1.5, R * 0.07), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRocket(ctx, x, y, angle, t, k) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  ctx.scale(k, k);

  const f = 1 + 0.25 * Math.sin(t * 42);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const fg = ctx.createLinearGradient(0, 7, 0, 7 + 30 * f);
  fg.addColorStop(0, 'rgba(255,224,150,0.95)');
  fg.addColorStop(0.5, 'rgba(255,140,50,0.7)');
  fg.addColorStop(1, 'rgba(255,80,30,0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-4, 7);
  ctx.quadraticCurveTo(0, 7 + 34 * f, 4, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#d9534f';
  ctx.beginPath();
  ctx.moveTo(-4.2, 5);
  ctx.lineTo(-8.6, 11.5);
  ctx.lineTo(-4.2, 9.2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4.2, 5);
  ctx.lineTo(8.6, 11.5);
  ctx.lineTo(4.2, 9.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#eef3fb';
  ctx.beginPath();
  ctx.ellipse(0, 0, 4.2, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#d9534f';
  ctx.beginPath();
  ctx.moveTo(-4.2, -4);
  ctx.quadraticCurveTo(0, -17, 4.2, -4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#7fb2d9';
  ctx.beginPath();
  ctx.arc(0, -3, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEmbers(ctx, w, h, t, S, k) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const e of EMBERS) {
    const age = t - e.s * 2.2;
    if (age < 0 || age > e.life) continue;
    const p = rocketPath(e.s, w, h, S);
    const left = 1 - age / e.life;
    ctx.globalAlpha = Math.pow(left, 1.3);
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(p.x + e.jx + e.drift * age, p.y + 13 + (30 + 26 * left) * age, e.size * left * k, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRibbons(ctx, part, w, h, t, S, cx, yApex, treeH, baseR, k) {
  const grow = smooth((t - 4.5) / 1.15);
  if (grow <= 0.001) return;
  const steps = 110;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const rb of RIBBONS) {
    const grad = ctx.createLinearGradient(cx, yApex, cx, yApex + treeH);
    grad.addColorStop(0, rb.top);
    grad.addColorStop(1, rb.bottom);
    ctx.strokeStyle = grad;
    ctx.shadowColor = rb.bottom;
    ctx.shadowBlur = 7 * k;
    let px = 0;
    let py = 0;
    let pz = 0;
    for (let i = 0; i <= steps; i += 1) {
      const s = (i / steps) * grow;
      const y = yApex + treeH * 0.04 + s * treeH * 0.93;
      const rr = baseR * s * 1.07 + 2 * k;
      const ang = s * Math.PI * 2 * rb.turns + rb.phase + t * 0.85 * rb.dir;
      const x = cx + Math.cos(ang) * rr;
      const z = Math.sin(ang);
      if (i > 0) {
        const midZ = (z + pz) * 0.5;
        const front = midZ > 0;
        if ((part === 'front') === front) {
          const strength = 0.5 + 0.5 * midZ;
          ctx.globalAlpha = 0.45 + 0.55 * strength;
          ctx.lineWidth = (1.3 + 1.5 * strength) * k;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      }
      px = x;
      py = y;
      pz = z;
      // Bright head while the ribbon is still wrapping.
      if (i === steps && part === 'front' && grow < 0.999) {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#fff6dc';
        ctx.beginPath();
        ctx.arc(x, y, 2.6 * k, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawSparks(ctx, w, h, t, S, cx, yApex, treeH, baseR, ro, burstAge, gatherU, k) {
  const maxDist = S * 0.26;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of SPARKS) {
    const dist = s.dist * maxDist;
    const ca = Math.cos(s.angle);
    const sa = Math.sin(s.angle);
    const tx = cx + s.ox * baseR * s.u;
    const ty = yApex + s.u * treeH;
    let x;
    let y;
    let alpha;
    let rad = s.size * k;
    let color = s.color;

    if (t < 2.5) {
      // Golden burst at 2.25 s.
      if (burstAge < 0) continue;
      const a = clamp(burstAge / 0.26);
      const e = 1 - Math.pow(1 - a, 2.2);
      x = ro.x + ca * dist * e;
      y = ro.y + sa * dist * e + 24 * burstAge * burstAge * k;
      alpha = 0.4 + 0.6 * clamp(burstAge / 0.05);
      rad *= 1.25 - 0.25 * a;
    } else if (t < 4.5) {
      // Sparks fly from the burst into their place on the tree.
      const u = gatherU;
      const bex = ro.x + ca * dist;
      const bey = ro.y + sa * dist + 24 * 0.0625 * k;
      const swirl = Math.sin(u * Math.PI) * S * 0.03 * Math.sin(s.angle * 2 + s.u * 6);
      x = lerp(bex, tx, u) + Math.cos(s.angle + 1.3) * swirl;
      y = lerp(bey, ty, u) + Math.sin(s.angle + 1.3) * swirl * 0.6;
      alpha = 0.92;
    } else {
      // Settled on the tree, twinkling.
      x = tx;
      y = ty;
      const tw = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
      if (s.light) {
        alpha = 0.45 + 0.55 * tw * tw;
        rad *= 0.85 + 0.7 * tw;
        color = s.lightColor;
      } else {
        alpha = 0.55 + 0.4 * tw;
        rad *= 0.8 + 0.4 * tw;
      }
    }

    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
    if (s.light && t >= 4.5) {
      ctx.globalAlpha = alpha * 0.22;
      ctx.beginPath();
      ctx.arc(x, y, rad * 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawTrunkAndGifts(ctx, t, S, cx, yBase, k) {
  // Trunk.
  const trunkGrow = easeOutCubic(clamp((t - 4.5) / 0.4));
  if (trunkGrow > 0) {
    const tw = 0.034 * S;
    const th = 0.06 * S * trunkGrow;
    ctx.fillStyle = '#3c2713';
    ctx.fillRect(cx - tw * 0.5, yBase - 2, tw, th);
    ctx.fillStyle = 'rgba(255,205,140,0.12)';
    ctx.fillRect(cx - tw * 0.5, yBase - 2, tw * 0.35, th);
  }

  const groundY = yBase + S * 0.032;
  for (const g of GIFTS) {
    const grow = easeOutBack(clamp((t - 4.5 - g.delay) / 0.5));
    if (grow <= 0.001) continue;
    const gx = cx + g.x * S;
    const gw = g.w * S;
    const gh = g.h * S;
    ctx.save();
    ctx.translate(gx, groundY);
    ctx.scale(grow, grow);

    // Soft shadow on the ground.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 2, gw * 0.62, 4 * k, 0, 0, Math.PI * 2);
    ctx.fill();

    // Box.
    const bg = ctx.createLinearGradient(-gw * 0.5, 0, gw * 0.5, 0);
    bg.addColorStop(0, g.box);
    bg.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = g.box;
    ctx.fillRect(-gw * 0.5, -gh, gw, gh);
    ctx.fillStyle = bg;
    ctx.fillRect(-gw * 0.5, -gh, gw, gh);

    // Ribbon.
    ctx.fillStyle = g.band;
    ctx.fillRect(-gw * 0.085, -gh, gw * 0.17, gh);
    ctx.fillRect(-gw * 0.5, -gh * 0.66, gw, gh * 0.13);

    // Bow.
    ctx.beginPath();
    ctx.ellipse(-gw * 0.13, -gh - 2 * k, gw * 0.13, gh * 0.16, -0.4, 0, Math.PI * 2);
    ctx.ellipse(gw * 0.13, -gh - 2 * k, gw * 0.13, gh * 0.16, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawOrnaments(ctx, t, S, cx, yApex, treeH, baseR, k) {
  for (const o of ORNAMENTS) {
    const grow = easeOutBack(clamp((t - 4.5 - o.delay) / 0.45));
    if (grow <= 0.001) continue;
    const x = cx + o.side * o.frac * baseR * o.u;
    const y = yApex + o.u * treeH;
    const r = o.r * grow * Math.min(1.25, Math.max(0.8, k));
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, o.color);
    g.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStar(ctx, cx, y, R, a, t) {
  if (a <= 0.001) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(cx, y, 0, cx, y, R * 3.6);
  glow.addColorStop(0, `rgba(255,228,160,${0.6 * a})`);
  glow.addColorStop(0.4, `rgba(255,182,84,${0.24 * a})`);
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, y, R * 3.6, 0, Math.PI * 2);
  ctx.fill();

  const rot = Math.sin(t * 1.6) * 0.08;
  ctx.fillStyle = `rgba(255,242,204,${a})`;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const rr = i % 2 === 0 ? R : R * 0.27;
    const ang = -Math.PI / 2 + i * (Math.PI / 4) + rot;
    const px = cx + Math.cos(ang) * rr;
    const py = y + Math.sin(ang) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = `rgba(255,255,255,${0.9 * a})`;
  ctx.beginPath();
  ctx.arc(cx, y, R * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSideFireworks(ctx, w, h, t, S, k) {
  if (t < 7.9 || t > 15.2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of FIREWORKS) {
    const age = t - b.time;
    if (age < 0 || age > 1.7) continue;
    const ox = b.cxN * w;
    const oy = b.cyN * h;
    const e = 1 - Math.pow(1 - clamp(age / 0.85), 2.4);
    const fade = clamp(age / 0.08) * (1 - clamp((age - 0.55) / 1.15));

    if (age < 0.22) {
      const fa = 1 - age / 0.22;
      const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, S * 0.12);
      g.addColorStop(0, `rgba(255,240,210,${0.45 * fa})`);
      g.addColorStop(1, 'rgba(255,220,160,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ox, oy, S * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const s of b.sparks) {
      const d = s.dist * S * 0.155 * e;
      const x = ox + Math.cos(s.angle) * d;
      const y = oy + Math.sin(s.angle) * d + 46 * age * age * k;
      const tw = 0.75 + 0.25 * Math.sin(age * 22 + s.phase);
      ctx.globalAlpha = fade * tw;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(x, y, s.size * k * (1 - 0.3 * clamp(age / 1.7)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFountain(ctx, t, S, cx, yTop, env, k) {
  if (env <= 0.001) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of FOUNTAIN) {
    const a = (((t - 8) / p.cycle + p.phase) % 1 + 1) % 1;
    const tt = a * p.cycle;
    const x = cx + p.vx * S * tt + Math.sin(tt * 5 + p.phase * 9) * S * 0.012;
    const y = yTop - 6 * k + p.vy * S * tt + p.g * S * tt * tt;
    const lifeA = Math.pow(1 - a, 1.4) * clamp(a / 0.06);
    ctx.globalAlpha = env * lifeA;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(x, y, p.size * k * (1 - 0.35 * a), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTopScene(ctx, w, h, t, k) {
  const S = Math.min(w, h);
  const cx = w * 0.5;
  const horizon = h * 0.78;
  const yApex = h * 0.135;
  const treeH = h * 0.575;
  const yBase = yApex + treeH;
  const baseR = S * 0.255;

  drawSky(ctx, w, h, t, cx, yApex, treeH, S);
  drawSkyline(ctx, w, h, horizon, t, S);

  const burstAge = t - 2.25;
  const gatherU = easeInOutCubic(clamp((t - 2.5) / 2.0));
  const formed = t >= 4.5;
  const env = showEnv(t);
  const ro = rocketPath(1, w, h, S);

  // Side fireworks sit behind the tree.
  drawSideFireworks(ctx, w, h, t, S, k);

  // Rocket and its warm ember trail, 0 s to 2.2 s.
  if (t < 2.3) {
    drawEmbers(ctx, w, h, t, S, k);
    if (t < 2.24) {
      const u = clamp(t / 2.2);
      const p = rocketPath(u, w, h, S);
      const prev = rocketPath(Math.max(0, u - 0.03), w, h, S);
      const ang = Math.atan2(p.y - prev.y, p.x - prev.x);
      ctx.globalAlpha = 1 - clamp((t - 2.1) / 0.13);
      drawRocket(ctx, p.x, p.y, ang, t, k);
      ctx.globalAlpha = 1;
    }
  }

  if (formed) drawRibbons(ctx, 'back', w, h, t, S, cx, yApex, treeH, baseR, k);

  drawSparks(ctx, w, h, t, S, cx, yApex, treeH, baseR, ro, burstAge, gatherU, k);

  if (formed) {
    drawTrunkAndGifts(ctx, t, S, cx, yBase, k);
    drawOrnaments(ctx, t, S, cx, yApex, treeH, baseR, k);
  }

  // The star ignites at 4.5 s.
  if (t >= 4.5) {
    const ignite = clamp((t - 4.5) / 0.45);
    const R = S * 0.052 * (0.88 + 0.12 * Math.sin(t * 2.4)) * easeOutBack(ignite) * k;
    drawStar(ctx, cx, yApex + 2 * k, R, clamp(ignite * 1.4), t);
  }

  drawFountain(ctx, t, S, cx, yApex, env, k);

  if (formed) drawRibbons(ctx, 'front', w, h, t, S, cx, yApex, treeH, baseR, k);
}

function drawWater(ctx, off, w, h, t, dpr) {
  const horizon = h * 0.78;
  const wr = h - horizon;
  const offW = off.width;
  const env = showEnv(t);
  const live = t < 14.6 ? 1 : 1 - clamp((t - 14.6) / 0.6);
  const ripple = (2.2 + 3.4 * env * live + 0.8 * Math.sin(t * 1.7)) * Math.max(0.7, w / 420);
  const step = 2;

  // Flipped, sine-rippled copy of the whole night scene.
  ctx.save();
  ctx.globalAlpha = 0.62;
  for (let y = horizon; y < h; y += step) {
    const frac = (y - horizon) / wr;
    const sy = horizon * (1 - frac) * dpr;
    const sh = Math.max(1, ((horizon * dpr) / wr) * step);
    const dx =
      Math.sin((y - horizon) * 0.085 + t * 2.6) * ripple +
      Math.sin((y - horizon) * 0.21 - t * 1.4) * ripple * 0.4;
    ctx.drawImage(off, 0, sy, offW, sh, dx - 6, y, w + 12, step + 0.6);
  }
  ctx.restore();

  // Darken the water toward the bottom and add a thin horizon line.
  const wg = ctx.createLinearGradient(0, horizon, 0, h);
  wg.addColorStop(0, 'rgba(4,10,22,0.20)');
  wg.addColorStop(1, 'rgba(2,6,14,0.74)');
  ctx.fillStyle = wg;
  ctx.fillRect(0, horizon, w, wr);
  ctx.fillStyle = 'rgba(120,160,220,0.18)';
  ctx.fillRect(0, horizon - 0.5, w, 1);

  // Shimmer streaks that grow in sync with the fountain.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const g of GLINTS) {
    const tw = 0.5 + 0.5 * Math.sin(t * g.sp + g.ph);
    const a = (0.06 + 0.42 * env * live) * tw * tw;
    if (a < 0.01) continue;
    const gx = g.x * w + Math.sin(t * 1.3 + g.ph) * 4;
    const gy = horizon + 2 + g.y * (wr - 4);
    const len = g.len * w * (0.6 + 0.4 * tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(gx - len * 0.5, gy, len, 1.2);
  }
  ctx.restore();
}

function renderFrame(mainCtx, offCtx, off, w, h, t, dpr) {
  offCtx.setTransform(1, 0, 0, 1, 0, 0);
  offCtx.clearRect(0, 0, off.width, off.height);
  offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawTopScene(offCtx, w, h, t, clamp(Math.min(w, h) / 400, 0.72, 1.25));

  mainCtx.setTransform(1, 0, 0, 1, 0, 0);
  mainCtx.clearRect(0, 0, off.width, off.height);
  mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  mainCtx.fillStyle = '#040915';
  mainCtx.fillRect(0, 0, w, h);

  // The night scene above the shoreline.
  const horizon = h * 0.78;
  mainCtx.drawImage(off, 0, 0, off.width, Math.ceil(horizon * dpr), 0, 0, w, horizon + 0.5);

  // The flipped, rippled copy of it below the shoreline.
  drawWater(mainCtx, off, w, h, t, dpr);
}

/* ------------------------------------------------------------------ */
/* Python syntax highlighting (simple, flat colors)                    */
/* ------------------------------------------------------------------ */

const KEYWORDS = new Set([
  'def', 'for', 'in', 'if', 'else', 'elif', 'return', 'import', 'from', 'while',
  'True', 'False', 'None', 'with', 'as', 'and', 'or', 'not', 'class', 'break',
  'continue', 'pass',
]);

const TOKEN_RE = /(#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)|(\s+)|([^\sA-Za-z0-9_]+)/g;

function tokenizeLine(line) {
  const tokens = [];
  TOKEN_RE.lastIndex = 0;
  let m;
  while ((m = TOKEN_RE.exec(line))) {
    const [text, comment, str, num, word, space, punct] = m;
    let cls = '';
    if (comment) cls = 'cmt';
    else if (str) cls = 'str';
    else if (num) cls = 'num';
    else if (word) {
      if (KEYWORDS.has(word)) cls = 'kw';
      else if (/^\s*\(/.test(line.slice(TOKEN_RE.lastIndex))) cls = 'fn';
      else if (/^[A-Z][A-Z0-9_]*$/.test(word)) cls = 'const';
    } else if (space) cls = '';
    else if (punct) cls = 'punct';
    tokens.push({ text, cls });
  }
  return tokens;
}

const CODE_TOKENS = CODE_LINES.map(tokenizeLine);

const CodePanel = memo(function CodePanel({ chars }) {
  const preRef = useRef(null);

  useEffect(() => {
    const pre = preRef.current;
    if (pre) pre.scrollTop = pre.scrollHeight;
  }, [chars]);

  const nodes = useMemo(() => {
    const out = [];
    let remaining = chars;
    for (let i = 0; i < CODE_LINES.length; i += 1) {
      if (remaining < 0) break;
      const line = CODE_LINES[i];
      const visible = Math.min(remaining, line.length);
      const isCurrent = remaining <= line.length && chars < TOTAL_CHARS;
      let budget = visible;
      const parts = [];
      for (let j = 0; j < CODE_TOKENS[i].length && budget > 0; j += 1) {
        const tok = CODE_TOKENS[i][j];
        const text = tok.text.slice(0, budget);
        budget -= text.length;
        parts.push(
          tok.cls ? (
            <span key={j} className={`xmas-intro-tok-${tok.cls}`}>{text}</span>
          ) : (
            <span key={j}>{text}</span>
          )
        );
      }
      out.push(
        <div className="xmas-intro-code-line" key={i}>
          {parts}
          {isCurrent && <span className="xmas-intro-caret" aria-hidden="true" />}
        </div>
      );
      remaining -= line.length + 1;
    }
    return out;
  }, [chars]);

  return (
    <pre className="xmas-intro-code" ref={preRef} aria-hidden="true" tabIndex={-1}>
      <code>{nodes}</code>
    </pre>
  );
});

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

function shouldPlay() {
  if (typeof window === 'undefined') return 'hide';
  try {
    if (window.sessionStorage.getItem(STORAGE_KEY) === '1') return 'hide';
  } catch {
    /* storage is blocked — play anyway */
  }
  if (window.matchMedia && window.matchMedia(REDUCED_QUERY).matches) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* ignore */
    }
    return 'hide';
  }
  return 'show';
}

export default function XmasIntro() {
  const [status, setStatus] = useState(shouldPlay);
  const [fading, setFading] = useState(false);
  const [revealed, setRevealed] = useState(0);
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const rafRef = useRef(0);
  const fadeTimerRef = useRef(0);
  const doneRef = useRef(false);

  // Fade out, then remove the overlay and release the scroll lock.
  const finish = useCallback((instant = false) => {
    if (doneRef.current) return;
    doneRef.current = true;
    cancelAnimationFrame(rafRef.current);
    if (instant) {
      setStatus('hide');
      return;
    }
    setFading(true);
    fadeTimerRef.current = window.setTimeout(() => setStatus('hide'), FADE_MS);
  }, []);

  // Mark the session and lock page scrolling while the overlay is up.
  useEffect(() => {
    if (status !== 'show') return undefined;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* ignore */
    }
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
    };
  }, [status]);

  // If the visitor turns on reduced motion while it plays, stop at once.
  useEffect(() => {
    if (status !== 'show' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(REDUCED_QUERY);
    const onChange = () => {
      if (mq.matches) finish(true);
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else if (mq.removeListener) mq.removeListener(onChange);
    };
  }, [status, finish]);

  // The main animation clock.
  useEffect(() => {
    if (status !== 'show') return undefined;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;
    const mainCtx = canvas.getContext('2d');
    const off = document.createElement('canvas');
    const offCtx = off.getContext('2d');
    if (!mainCtx || !offCtx) return undefined;

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      off.width = canvas.width;
      off.height = canvas.height;
    };
    resize();

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resize);
      ro.observe(wrap);
    } else {
      window.addEventListener('resize', resize);
    }

    const start = performance.now();
    let lastChars = -1;
    const frame = (now) => {
      const t = (now - start) / 1000;
      renderFrame(mainCtx, offCtx, off, w, h, t, dpr);

      const n = Math.min(TOTAL_CHARS, Math.floor(clamp((t - CODE_START) / CODE_SPAN) * TOTAL_CHARS));
      if (n !== lastChars) {
        lastChars = n;
        setRevealed(n);
      }

      if (t >= DURATION) {
        finish(false);
        return;
      }
      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafRef.current);
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', resize);
    };
  }, [status, finish]);

  // Clean up pending timers on unmount.
  useEffect(
    () => () => {
      cancelAnimationFrame(rafRef.current);
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    },
    []
  );

  if (status !== 'show') return null;

  return (
    <div
      className={`xmas-intro-overlay${fading ? ' xmas-intro-fade' : ''}`}
      role="dialog"
      aria-label="Christmas intro"
      aria-modal="true"
    >
      <button type="button" className="xmas-intro-skip" onClick={() => finish(false)}>
        Skip
      </button>
      <div className="xmas-intro-stage">
        <div className="xmas-intro-top" ref={wrapRef}>
          <canvas ref={canvasRef} className="xmas-intro-canvas" aria-hidden="true" />
        </div>
        <div className="xmas-intro-bottom">
          <div className="xmas-intro-codebar">
            <span className="xmas-intro-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="xmas-intro-file">xmas_tree.py</span>
            <span className="xmas-intro-lang">Python 3</span>
          </div>
          <CodePanel chars={revealed} />
        </div>
      </div>
    </div>
  );
}
