// Soft snow over the whole page — pure decoration, never in the way.
// 34 flakes with fixed, hand-spread positions and timings (no randomness,
// so it never flickers between renders).
const FLAKES = Array.from({ length: 34 }, (_, i) => {
  const left = (i * 37.6) % 100;
  const size = 3 + ((i * 13) % 8);
  const duration = 9 + ((i * 7) % 11);
  const delay = -((i * 3.7) % 18);
  const drift = -18 + ((i * 17) % 60);
  const opacity = 0.4 + ((i * 11) % 45) / 100;
  return { left, size, duration, delay, drift, opacity };
});

export default function Snowfall() {
  return (
    <div className="snowfall" aria-hidden="true">
      {FLAKES.map((flake, index) => (
        <span
          key={index}
          className="snowfall-flake"
          style={{
            left: `${flake.left}%`,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            opacity: flake.opacity,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
            '--drift': `${flake.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
