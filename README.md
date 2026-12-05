# Our Movie Corner ♥

A love letter and a little cinema, in one place.

- **`/`** — the letter (starfield, envelope, photos, wishes)
- **`/movies`** — her shelf of films, with search and moods
- **`/watch/:id`** — the player, plus "you may also like"
- **`/upload`** — where you add films (passphrase protected)
- **`/letter`** — where you rewrite the letter (passphrase protected)
- **ask it** — a small assistant in the corner, for films and questions

React + Vite + Tailwind on the front, Express + Postgres (Neon) on the back.

**Where the files live:** films and episodes are uploaded straight from the
browser to **Bunny Stream** (chunked TUS upload, adaptive HLS playback, 700 MB+
fine), and **Cloudinary keeps the posters**. Bunny gives you a video id and a
`player.mediadelivery.net` playback URL, both saved in Neon. Without Bunny keys
locally, videos fall back to this server's own disk so you can still work.

---

## 1. What you need

- Node.js 18 or newer
- A Postgres database (this project is set up for [Neon](https://neon.tech), free tier is plenty)
- For deployed videos: a [Bunny Stream](https://bunny.net/stream) library (a
  few dollars a month at real usage; trial credit to start)
- For posters: a free [Cloudinary](https://cloudinary.com) account (optional —
  locally, posters just go to `./uploads/`)

---

## 2. First-time setup

```bash
npm install
cp .env.example .env    # then edit .env (see below)
npm run db:init         # creates the `movies` and `letter` tables
```

### Your `.env`

| Variable | Required | What it does |
| --- | --- | --- |
| `DATABASE_URL` | yes | Your Neon connection string (Project → Connection Details → copy the **pooled** string). Keep `?sslmode=require` at the end. |
| `PORT` | no | API port. Defaults to `4000`. The Vite dev server proxies `/api` and `/uploads` here. |
| `UPLOAD_PASSCODE` | **yes (set one)** | The owner word for adding and removing films and editing the letter. It is also sent as the `x-upload-key` header for the API. She never needs it — the movie corner has no password. |
| `UPLOADS_DIR` | no | Where uploaded films are written. Defaults to `./uploads`. |
| `BUNNY_STREAM_LIBRARY_ID` / `BUNNY_STREAM_API_KEY` | for videos | The Bunny Stream library id and its API key. Server-side only. Without them, video files go to `./uploads/` instead. |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | for posters | Posters go to Cloudinary; empty means `./uploads/`. |
| `RESEND_API_KEY` / `NOTIFY_EMAIL` | no | Sends *her* a short email when a new film or episode goes up. With them empty nothing is sent and uploads behave exactly the same. `NOTIFY_FROM` overrides the sender (default `onboarding@resend.dev`, which only delivers to your own Resend account address until you verify a domain). |
| `PUBLIC_SITE_URL` | no | Used to put a working "open it" link in that email, e.g. `https://my-love-plum-five.vercel.app`. |
| `GEMINI_API_KEY` | for the little helper | Server-side only key for **ask it** (`POST /api/ask-ai`, `gemini-3.5-flash-lite`). Empty means the widget gently says it isn't configured — nothing else changes. Add it in Vercel → Project → Settings → Environment Variables, never in the frontend. |

`.env` is gitignored. Never commit it.

---

## 3. Run it

```bash
npm run dev
```

- Website → <http://localhost:3000>
- API → <http://localhost:4000/api/health>

`/api/health` should say `"ok": true` and `"storage": "disk"`. If it says
`"cloudinary": true`, you have Cloudinary keys set and files go there instead.

For a production-style run:

```bash
npm run build
npm start          # Express serves the built site on :4000
```

---

## 4. How to upload a movie (the important part)

1. Start the app (`npm run dev`) and open **<http://localhost:3000/upload>**.
2. Type your passphrase — the value of `UPLOAD_PASSCODE` in `.env`.
3. Fill in:
   - **Title** — required.
   - **Year** — e.g. `1995` (optional, but it shows on the card).
   - **Genre** — pick one of Action / Comedy / Drama / Romance / Horror.
     The `/movies` filters use exactly these.
   - **Why this one** — the description she reads on the film page. Write it
     like you're talking to her; this is the part that matters.
   - **Poster file** — any image (`.jpg .png .webp .gif .avif`), or paste a
     **poster URL** instead. If you skip both, the card shows a designed
     gradient with the title — it still looks intentional.
   - **Video file** — an `.mp4` / `.webm` / `.mov` / `.m4v` / `.ogv`, **or**
     paste a **video URL**.
4. Press **add to our corner**. You'll get a confirmation with a
   **watch it now** button.

### What happens to the files

- With no Cloudinary keys, the backend writes files to **`./uploads/`** and
  saves a path like `/uploads/video-a1b2c3.mp4` in the `video_url` column.
- `uploads/` is gitignored (films are big). Keep a backup of that folder.
- Uploaded files are deleted from disk when you remove the film.
- Max size per file: **200 MB**. Change it in `server/index.js`
  (`limits: { fileSize: ... }`).

### Using a video URL instead of a file

The URL must point straight at a video file, e.g.
`https://example.com/our-film.mp4`. A normal YouTube or TikTok link will **not**
play in a `<video>` tag — the browser needs the file itself. If the film lives
on YouTube, download it first, then upload the file.

### Removing a film

Open the film at `/watch/:id` while you have the passphrase saved in that
browser. A small **remove this film** link appears at the bottom of the
description.

### Series — episodes that play one after another

On the same upload page there's a **a film / a series** switch. In series mode
the single video field becomes a list of episodes:

1. Give the series a **title** (and genre/year/poster, same as a film).
2. For each episode add an optional **title** plus a **video file or URL**.
3. **+ add another episode** adds a row; **remove** drops one.
4. Save. The episodes are numbered in the order they appear on the form.

Watching works like a box set: on `/series/:id` the first episode plays, and
when it ends **the next one starts by itself**. The episode list underneath is
clickable, and there's a *skip to episode N* link. A series shows up in
`/movies` with a small **series** badge and its episode count.

You can add more episodes later: open the series while your passphrase is
saved and use **+ add another episode** at the bottom. **remove this series**
takes the whole thing (and its files) off the shelf.

### Adding films from the terminal (optional)

```bash
curl -X POST http://localhost:4000/api/movies \
  -H "x-upload-key: YOUR_PASSCODE" \
  -F "title=Before Sunrise" \
  -F "year=1995" \
  -F "genre=Romance" \
  -F "description=Two people, one night in Vienna." \
  -F "poster=@/path/to/poster.jpg" \
  -F "video=@/path/to/film.mp4"
```

---

## 5. How to change the letter

Open **<http://localhost:3000/letter>** and enter the same passphrase.

- **Opening line** — "My dearest,"
- **The letter** — the body. Leave a **blank line between paragraphs**.
  Wrap words in `*asterisks*` to make them rose italic, like
  `*I'm sorry.*`
- **Signature** — the handwritten line at the bottom.
- **P.S.** — the small line after the signature (leave empty to hide it).

Press **save the letter** and open `/` — it updates immediately. The text is
stored in the `letter` table, so it survives restarts and deploys. The original
letter still lives in `src/lib/letterDefaults.js` and is used whenever the
database has no saved version.

---

## 6. Bunny Stream (videos) + Cloudinary (posters)

### Bunny Stream — the films

1. <https://bunny.net> → sign up, then **Stream** → **Add Video Library**.
2. Open the library: its id is in the URL (`/stream/libraries/<id>/…`) and the
   **API Key** is on the library's *API* tab.
3. Put them in `.env`:

   ```bash
   BUNNY_STREAM_LIBRARY_ID=123456
   BUNNY_STREAM_API_KEY=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   ```

4. Restart the API. `GET /api/health` now says `"bunny":true`.

On `/upload`, a chosen video is uploaded **from the browser** to Bunny in
resumable chunks (`tus-js-client`), with a real progress bar and the line
"Uploading 700 MB — don't close this tab". The server only mints a short-lived
signature (`POST /api/bunny/create-upload`), so the API key never reaches the
browser. Each film is stored as:

| Column | Contents |
| --- | --- |
| `bunny_id` | Bunny's video GUID (used to delete the video later) |
| `video_url` | `https://player.mediadelivery.net/embed/<library>/<id>` |
| `poster_url` | Cloudinary (or disk) poster |

Films and episodes then play in Bunny's iframe player — adaptive quality, and
the player handles fullscreen/rotation itself.

### Cloudinary — the posters

1. Create a free account at <https://cloudinary.com>.
2. Dashboard → copy **Cloud name**, **API Key**, **API Secret**.
3. Put them in `.env` as `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
   `CLOUDINARY_API_SECRET`.
4. Restart the API. Posters uploaded through `/upload` become
   `https://res.cloudinary.com/...` links.

Cloudinary is **no longer used for video** — only posters.

---

## 7. API

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | – | DB connectivity + upload storage mode |
| GET | `/api/movies` | – | All films, newest first |
| GET | `/api/movies/:id` | – | One film + 3 related |
| POST | `/api/movies` | `x-upload-key` | Create (multipart or URL fields) |
| DELETE | `/api/movies/:id` | `x-upload-key` | Remove |
| GET | `/api/series` | – | All series + episode counts |
| GET | `/api/series/:id` | – | One series + its episodes in order |
| POST | `/api/series` | `x-upload-key` | Create a series with episodes |
| POST | `/api/series/:id/episodes` | `x-upload-key` | Append one episode |
| DELETE | `/api/series/:id` | `x-upload-key` | Remove series + episodes (+ files) |
| GET | `/api/letter` | – | Saved letter, or `null` |
| PUT | `/api/letter` | `x-upload-key` | Create/replace the letter |

`POST /api/movies` accepts `multipart/form-data`:
`title`, `description`, `genre`, `year`, `poster_url`, `video_url`, and the
optional files `poster` and `video`.

`POST /api/series` takes the same fields plus `episode_count` and one numbered
trio per episode — `episode_title_0`, `episode_video_url_0`, and optionally the
file `episode_video_0` (then `_1`, `_2`, …). Send a file *or* a URL per row:

```bash
curl -X POST http://localhost:4000/api/series \
  -H "x-upload-key: YOUR_PASSCODE" \
  -F "title=Our Slow Evenings" -F "genre=Romance" -F "episode_count=2" \
  -F "episode_title_0=Episode 1" -F "episode_video_url_0=" \
  -F "episode_video_0=@/path/to/episode-1.mp4" \
  -F "episode_title_1=Episode 2" -F "episode_video_url_1=https://example.com/ep2.mp4"
```

Rows that end up with neither a file nor a URL are skipped, and the rest keep
their order (episode 1, 2, 3…) as saved.

---

## 8. Database

```sql
CREATE TABLE movies (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  genre TEXT,
  year INT,
  poster_url TEXT,
  video_url TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE letter (
  id INT PRIMARY KEY,                 -- always 1
  salutation TEXT NOT NULL,
  body TEXT NOT NULL,                 -- paragraphs separated by blank lines
  signature TEXT NOT NULL,
  ps TEXT,
  updated_at TIMESTAMP DEFAULT NOW()
);
```

```sql
CREATE TABLE series (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  genre TEXT,
  year INT,
  poster_url TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE episodes (
  id SERIAL PRIMARY KEY,
  series_id INT NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  episode_number INT NOT NULL,
  title TEXT,
  video_url TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE (series_id, episode_number)
);
```

`npm run db:init` creates all four tables if they don't exist (it's safe to run
on an existing database — it only adds).

---

## 9. If something goes wrong

| What you see | Why / fix |
| --- | --- |
| `That passphrase is not right` | The word you typed isn't `UPLOAD_PASSCODE`. Fix it in `.env` and restart the API. |
| The site asks for the word again | The cookie expired or the word changed (a new word invalidates old cookies on purpose). Type the new one. |
| `Cloudinary keys are not set yet` | You're on an older build. With current code, files simply go to `./uploads`. |
| `That file is a little too big (200MB max)` | Compress the film (HandBrake, or `ffmpeg -i in.mp4 -vcodec h264 -crf 26 out.mp4`). |
| Video area stays black | The URL isn't a direct video file, or the file's codec isn't browser-friendly. Use H.264 `.mp4`. |
| `The projector isn't warm yet` | API or database is down. Check `http://localhost:4000/api/health` and your `DATABASE_URL`. |
| Postgres prints an SSL warning | Harmless. `sslmode=require` is treated as `verify-full` by `pg`; it still connects. |
| Films disappear after a deploy | The host's disk is ephemeral (Vercel, Render free). Check `UPLOADS_DIR` points at the mounted disk — see **§11 Deploy**. |
| Episodes don't roll over | Only `/series/:id` does auto-next (a single film at `/watch/:id` just ends). Browsers also block sound-on autoplay: the next episode starts because you already pressed play once. |

Testing on her phone: run `npm run dev`, then open
`http://YOUR-COMPUTER-IP:3000` on the same Wi-Fi (the dev server listens on
`0.0.0.0`).

---

## 10. A note before you share it

- Change `UPLOAD_PASSCODE` (and `SITE_PASSCODE`) from the default before
  putting this online.
- With a word set, **nothing renders** until it's been said: the letter, the
  films, the whole site. It's checked on the server and remembered in an
  http-only cookie, so the word isn't in the JavaScript bundle. It's still a
  shared word for a gift, not an account system — fine for this, not for a bank.
- The 7 seeded films are demo entries. Open each one and use
  **remove this film**, then add your own.
- `uploads/` is gitignored: back it up if those files only exist there.

---

## 11. Deploying on Neon + Vercel

Your stack is **Neon** (database) + **Vercel** (site and API). Both are wired up
in this repo — `vercel.json` and `api/index.js` run the Express app as a
Vercel function. But Vercel cannot hold video, so films live on **Bunny Stream**
and posters on **Cloudinary**.

### Why

- Vercel functions have no permanent disk: anything written at runtime is gone
  on the next request.
- A Vercel request body is capped at about **4.5 MB**, so a real film cannot be
  uploaded through the API at all.
- So the browser uploads straight to Bunny (chunked, resumable), and Neon stores
  the title, `bunny_id` and playback URL.

### 1. Bunny Stream + Cloudinary

1. <https://bunny.net> → **Stream** → add a video library. Copy the **library
   id** (from the URL) and the **API key** (library → API).
2. <https://cloudinary.com> → free account → copy **Cloud name**, **API Key**,
   **API Secret** (for posters).

### 2. Vercel project

1. <https://vercel.com/new> → import `Devbybaraka/my-love`.
2. Framework preset **Vite**; build command `npm run build`, output `dist`
   (already set in `vercel.json` — don't override them).
3. **Environment Variables** (add for Production *and* Preview):

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | your Neon connection string (`postgresql://…-pooler…`) |
   | `UPLOAD_PASSCODE` | your passphrase (not `newton`) |
   | `SITE_PASSCODE` | the word that opens the whole site (optional; falls back to `UPLOAD_PASSCODE`) |
   | `BUNNY_STREAM_LIBRARY_ID` | your Stream library id |
   | `BUNNY_STREAM_API_KEY` | the library's API key |
   | `CLOUDINARY_CLOUD_NAME` | from the Cloudinary dashboard (posters) |
   | `CLOUDINARY_API_KEY` | from the Cloudinary dashboard (posters) |
   | `CLOUDINARY_API_SECRET` | from the Cloudinary dashboard (posters) |
   | `RESEND_API_KEY` | optional — new-film emails (resend.com → API Keys) |
   | `NOTIFY_EMAIL` | optional — her address |
   | `PUBLIC_SITE_URL` | optional — `https://your-app.vercel.app`, for email links |

4. **Deploy**.
5. Check `https://your-app.vercel.app/api/health` → it should say
   `"bunny":true,"storage":"cloudinary"`. If not, the variables didn't reach
   the function — fix them and **Redeploy** (env changes only apply to new
   deployments).
6. That URL is the link you send her. It works on any phone, no Wi-Fi needed.

### Getting films in on Vercel

- **Videos** go from the browser straight to Bunny Stream (TUS, chunked,
  resumable) — no size limit, nothing touches Vercel's 4.5 MB cap. The form
  shows the file size, a progress bar and "don't close this tab" while it runs.
  You can also paste an existing Bunny playback URL into **…or a video URL**.
- **Posters** can go straight to Cloudinary too: create an *unsigned* upload
  preset (Settings → Upload → Upload presets → Add → Signing Mode: **Unsigned**)
  and set these Vercel env vars, then redeploy (VITE_ vars are baked in):

  | Name | Value |
  | --- | --- |
  | `VITE_CLOUDINARY_CLOUD_NAME` | your cloud name |
  | `VITE_CLOUDINARY_UPLOAD_PRESET` | the unsigned preset name |

  Without them, posters are posted to the API (fine under 4.5 MB, resized
  images are).

### Post-deploy checklist

- `/api/health` → `{"ok":true,…,"bunny":true,"storage":"cloudinary"}`.
- Add one film and one series, open `/series/:id` on your phone, and let an
  episode roll into the next.
- Save the letter at `/letter` once — it lives in Neon, so it survives
  redeploys.

### Alternative: a host that keeps a disk

If you would rather upload 200 MB films straight from `/upload`, run the same
repo somewhere with a volume. The `Dockerfile` and `render.yaml` here do that
(uploads land in `/data/uploads` via `UPLOADS_DIR`, and Cloudinary is then
optional):

```bash
docker build -t movie-corner .
docker run -d -p 4000:4000 -v movie-uploads:/data \
  -e DATABASE_URL="postgresql://…neon…" \
  -e UPLOAD_PASSCODE="your-word" \
  -e UPLOADS_DIR=/data/uploads \
  movie-corner
```

- **Render:** New → Blueprint → pick the repo (it reads `render.yaml`, creates
  a 5 GB disk, and asks for `DATABASE_URL` + `UPLOAD_PASSCODE`).
- **Railway:** deploy from the repo, add a Volume at `/data`, set the same
  variables.
- **Fly.io:** `fly launch --dockerfile Dockerfile`, `fly volumes create uploads
  --size 5`, mount at `/data`, then `fly secrets set …`.

Either way Neon stays the database and nothing else needs changing.

---

## 12. The small things

A few details that make it feel less like a website:

**No password on the movie corner.** The letter and the films open straight
from the link — she never types a word to watch. Only *editing* is protected:
`UPLOAD_PASSCODE` is required to add or remove films and to rewrite the
letter, so nobody who finds the URL can change anything.

**Ask it anything.** The little **ask** bubble in the corner posts to
`/api/ask-ai`; the Gemini key is read from `process.env.GEMINI_API_KEY` on the
server and never reaches the browser. It answers in a few warm sentences (it knows
the site is your letter and gift to her), keeps a short in-page history, shows a
quiet *thinking…* while it waits, and is limited to 20 questions per 10 minutes.

**Picking up where you left off.** The player remembers the spot every few
seconds, on that device only (nothing is stored on the server — her phone and
yours keep their own places). On returning: a quiet *picking up at 12:04* line
with **start from the beginning** under the video, a thin progress line on the
poster in `/movies`, and a **keep going** row at the top of `/movies` with the
half-watched films and episodes.

**Her notes.** Under every film is a small box: she can leave a line about it
(name optional). They appear newest-first, and you can remove any of them (the
remove link shows when your passphrase is saved in that browser). Notes are
open like everything else on the shelf.

**A note when something new arrives.** Set `RESEND_API_KEY` + `NOTIFY_EMAIL`
and she gets a short, dark-and-rose email whenever a film, series or episode is
added. No key, no email, no errors — the upload still works. Email is sent after
the film is saved and never blocks the upload.

**When something breaks.** The app now has an error boundary (a gentle page
instead of a white screen), and anything that throws in the browser — or in the
API — is written to the `client_errors` table. Open `/upload` with your
passphrase and scroll to **something broke** to read the last few, or press
**clear**. No third-party account needed.

**On her home screen.** `manifest.webmanifest` + a service worker mean the site
can be added to her home screen (Safari: Share → Add to Home Screen; Android:
⋮ → Add to Home screen) and opens full-screen with the heart icon. The shell is
cached, so the letter still opens with a bad signal; films always stream live.
Regenerate the icons with `npm run icons`.

**Fullscreen.** Rotating the phone in fullscreen rotates the film with it
(`screen.orientation.lock('any')`, unlocked again on exit). On iPhones that
don't allow locking, the video simply follows the device rotation.
