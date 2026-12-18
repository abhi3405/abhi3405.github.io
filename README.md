# Abhinn Shri — Portfolio

## Run it locally in VS Code

This site uses ES modules (`<script type="module">`), so opening `index.html`
by double-click (`file://`) will NOT work. Use a local server instead:

**Option A — Live Server (easiest)**
1. Open this folder in VS Code (File → Open Folder).
2. Install the **Live Server** extension (Ritwick Dey).
3. Right-click `index.html` → **Open with Live Server**.

**Option B — Python (no extension)**
```
cd path/to/this/folder
python -m http.server 8000
```
Then open http://localhost:8000

You need an internet connection for the 3D background (Three.js loads from a CDN) and Google Fonts.

## Deploying (Netlify)

Upload the WHOLE folder — including the `assets/` folder. If `assets/weatherapp.apk`
is missing on the live site, the Download APK button shows "File wasn't available on site".
After deploying, open `https://YOUR-SITE.netlify.app/assets/weatherapp.apk` — it should start a download.


## ⚠️ Read this first if you're redeploying

I checked your live site at `abhinnportfolio.netlify.app` directly and
found it's running an **old build** — missing the photo (the `<img>` tag
has an empty `src`) and missing the contact form's fallback link. That's
almost certainly why the photo, layout, and "Send Message" button looked
broken: **none of the recent fixes had actually reached the live site.**

I also found and fixed a real bug while investigating: `script.js` had
static imports (`import ... from "three/addons/..."`) at the very top of
the file. If any of those ever fail to load — a CDN hiccup, a network
blip, an ad-blocker — **the entire script.js file fails to run**, not
just the 3D scene. That would silently disable the nav, the cursor, and
the contact form's submit button all at once, with no visible error. This
is now fixed: those imports are loaded dynamically at runtime with a
try/catch around them, so a 3D-scene failure can never take anything else
down with it.

**To fix your live site:** replace *everything* on Netlify with the fresh
copy below — don't just re-upload individual files.

1. Go to your Netlify site → **Deploys** tab.
2. Drag the whole extracted folder (or this zip) onto the deploy area —
   or use [app.netlify.com/drop](https://app.netlify.com/drop) for a
   completely clean manual deploy.
3. Once it finishes, hard-refresh the live URL (`Ctrl+Shift+R` /
   `Cmd+Shift+R`) to bypass your browser's cache too.

If you were deploying by copy-pasting file contents into GitHub's web
editor rather than uploading the actual files, that's also worth
double-checking — `index.html` contains one very long line (the photo's
base64 data), and copy/paste through a web text box can sometimes
truncate extremely long lines.

A single-page, responsive 3D portfolio built with vanilla HTML/CSS/JS and
Three.js (loaded via CDN import map — no build step, no `node_modules`).

## File structure

```
.
├── index.html          → all content/sections
├── style.css           → design system + layout + responsive rules
├── script.js            → 3D scene, nav, scroll reveals, tilt cards (ES module)
├── contact.js           → contact form logic (plain script, works even over file://)
├── thanks.html          → fallback page shown after a non-JS form submit
├── netlify.toml         → zero-config static deploy settings
├── assets/
│   ├── portrait.jpg     → main hero portrait (1122×1402)
│   ├── hover-photo.jpeg → photo that fades in when you hover (or tap) the hero portrait
│   └── weatherapp.apk   → downloadable Android app (linked from Projects)
│                          (netlify.toml serves it as an Android installer)
└── README.md
```

> Your portrait photo is embedded directly inside `index.html` as a base64
> data URI (search for `HERO PORTRAIT` in the file) — not loaded from a
> separate file. This was a deliberate fix: an external image reference can
> 404 depending on how a folder gets hosted, moved, or partially uploaded,
> which is what caused it to show as a broken image before. Inlining it
> means the photo is physically part of the HTML and can never fail to
> load, regardless of deployment method.

## Run locally in VS Code

Because the site uses native ES modules (`<script type="module">` +
`importmap`), you **can't** just double-click `index.html` — browsers block
module imports over the `file://` protocol. Serve it instead:

**Option A — Live Server extension (easiest)**
1. Install the "Live Server" extension in VS Code.
2. Right-click `index.html` → "Open with Live Server".

**Option B — no extension needed**
```bash
npx serve .
# or
python3 -m http.server 5500
```
Then open the printed local URL in your browser.

⚠️ **The contact form will not actually deliver messages while running
locally** — see below.

## Deploy to Netlify

**Drag-and-drop (fastest):**
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag the whole project folder in. Done — no build command needed.

**Via Git:**
1. Push this folder to a GitHub repo.
2. In Netlify: "Add new site" → "Import an existing project" → pick the repo.
3. Build command: *(leave blank)* — Publish directory: `.` (root).
4. Deploy.

## The contact form — where submissions actually go

You asked for messages people send (name, email, phone, subject, message)
to land somewhere real and reliable, without hand-building a server or
database, **and** to actually work while testing locally — not only after
deploying. This site uses **[FormSubmit.co](https://formsubmit.co)**, a
free form backend that works over a plain cross-origin request from
anywhere (local dev, any host, `file://` — no platform lock-in), and
forwards every submission straight to your inbox.

### ⚠️ One-time step you need to do — activate your inbox

The **very first** submission FormSubmit ever receives for
`abhinnshri345@gmail.com` will **not** arrive as a normal message. Instead,
FormSubmit emails that address a one-time confirmation link
("Activate Form"). **You must click that link once** — after that, every
submission after it (from local testing or the live site) delivers
straight to your inbox automatically, no further setup.

**This is almost certainly why it looked broken when you tested it** — the
form was working correctly, but silently reporting "message sent" even
during this pending-activation state, which made it look like a real
success when nothing had actually been delivered yet. That reporting bug
is now fixed: the page checks FormSubmit's actual response instead of
assuming any HTTP 200 means success, so if your inbox isn't activated yet,
you'll now see a clear message telling you exactly that — with a direct
link to check your inbox — instead of a false "sent" confirmation or a
generic error.

**What to do right now:** open the site, submit the contact form once
(any test values are fine), then check `abhinnshri345@gmail.com`
(including spam) for the "Activate Form" email and click it. Do this
before sharing the site with anyone else — everything after that point
works automatically with no further setup.

**How it works:**
- The form posts to `https://formsubmit.co/abhinnshri345@gmail.com`
  directly — no account, no API key.
- `_template=table` formats the email as a clean table of fields instead
  of raw text; `_subject` sets a fixed subject line; `_captcha=false`
  skips FormSubmit's captcha redirect page since the site handles the
  success/error/pending state itself via JavaScript.
- The form logic lives in `contact.js` (a plain script, not a module), so
  the Send Message button works even if `script.js` can't load. If a send
  fails, a Gmail draft link pre-filled with the visitor's message appears.
- The page submits via `fetch()` to FormSubmit's `/ajax/` endpoint and
  reads the actual `success` field in the JSON response (not just the
  HTTP status) to correctly tell apart three outcomes: delivered,
  pending activation, or a genuine failure — each gets its own accurate
  message. If JavaScript is unavailable, the form still works via a
  normal POST (FormSubmit shows its own default thank-you page then).
- A hidden honeypot field (`_honey`) filters out most spam bots.
- This works identically whether you're testing in Live Server, hosted on
  Netlify, or anywhere else — there's no "only works after deploy"
  limitation.

**If you'd rather have a dashboard/table of submissions** (instead of just
email), swap this for [Formspree](https://formspree.io) (free tier
includes a submissions dashboard) — same form fields, just a different
`action` URL and a Formspree account.

## Weather App project

Your Weather App APK now has its own card in the Projects section with a
**Download APK** button (`assets/weatherapp.apk`, linked with the
`download` attribute so it saves directly instead of opening in-browser).

## Direct email link

The "abhinnshri345@gmail.com" link in the contact panel now opens a
pre-filled **Gmail compose window** directly
(`https://mail.google.com/mail/?view=cm&fs=1&to=...`) instead of a
`mailto:` link. `mailto:` depends on the visitor having a desktop mail
client configured, which often fails silently — this opens Gmail's web
compose in a new tab every time, working the same for you and for anyone
visiting the site.

## Education

Corrected the affiliation direction: MRITS is the college, affiliated to
**Jawaharlal Nehru Technological University, Hyderabad** — not the other
way around.

## Hero photo — the "robo + nature" scan effect

Your portrait sits in a framed panel next to the intro text, embedded
directly in `index.html` as base64 so it can never 404 regardless of
hosting. By default it's desaturated and calm. On hover:

- The image shifts from grayscale to full natural color.
- A cyan/indigo **duotone tint** blends over it (`mix-blend-mode: color`) —
  a "robotic" cast mixed with the real photo underneath, not replacing it.
- A small **face-scan mesh** (SVG nodes + thin connecting lines, matching
  the hero's 3D network style) draws itself on over the face — subtle, no
  literal on-screen text.
- The frame **tilts in 3D** toward the cursor and a soft glow tracks the
  pointer, plus a light "scan sweep" pass through.

Kept deliberately understated — no corner brackets, no HUD-style text
readouts — so it reads as elegant rather than a video-game overlay.

All of it is pure CSS + a bit of JS (search `script.js` for
`HERO PORTRAIT TILT + GLOW`) — no extra libraries. Disabled automatically
for touch devices and `prefers-reduced-motion`.

## Color system

The palette shifted to a distinct **violet / coral / teal** combination —
less common than the typical blue-and-one-accent tech-portfolio look,
while staying dark and professional:
- **Violet** (`--accent`, `#8B7FFF`) — primary structure, the 3D network.
- **Coral** (`--amber`, `#FF9466`) — dates, active states, secondary tags.
- **Teal** (`--cyan`, `#2DD4BF`) — "AI scan" moments (face-mesh, links).
- **Pink** (`--accent-2`, `#F472B6`) — gradient endpoint used sparingly:
  hero surname, primary buttons, submit button, section-title underlines.

The three-stop violet→teal→pink gradient is the site's signature and
repeats deliberately across primary buttons, the hero name, gradient text,
and section accents — enough to feel vivid and premium without turning
into a rainbow. Since every use of color pulls from these four CSS
variables (`:root` in `style.css`) rather than one-off hex values, you can
retheme the entire site by changing four lines if you ever want a
different combination.

**Color now runs the full length of the page, not just the hero:** every
section (`About`, `Experience`, `Skills`, `Projects`, `Education`) has a
large, softly blurred color blob behind its content (`.section::before` in
`style.css`) — pink behind About, cyan behind Experience, indigo behind
Skills, amber behind Projects, pink behind Education. They're low-opacity
and blurred, so they read as depth and warmth rather than clutter, and
the timeline/education cards each have a thin gradient accent bar across
the top. The goal was "dark but not flatly black" — a dark base with
deliberate, layered color, the way premium dark-mode product sites (Linear,
Vercel, Apple's dark pages) do it, rather than solid black everywhere.

## What's in the 3D scene

`script.js` → `initScene()` builds a neural-network-style hero:

- A jittered-sphere point cloud (nodes) connected to nearby neighbors
  (edges) — a literal network graph, colored indigo with occasional amber
  highlight nodes, biased to the left so it composes behind the text
  column rather than competing with the portrait photo.
- A wireframe icosahedron core, and a sparse drifting starfield behind it
  for depth.
- **Bloom post-processing** (`UnrealBloomPass`) for the soft glow around
  nodes — disabled automatically on narrow/mobile viewports to keep things
  fast.
- **Scroll-linked camera dolly** — the camera pulls back and the network
  scales down slightly as you scroll past the hero.
- Mouse-parallax tilt, pauses rendering entirely when the hero scrolls
  off-screen (perf), and falls back to a single static frame with
  `prefers-reduced-motion` or if WebGL isn't available.
- **A second, dimmer cyan cluster** sits behind the photo's side of the
  hero (desktop only) with a slow independent drift, so the network reads
  as continuing behind the portrait rather than stopping abruptly at the
  text column. Paired with a soft blurred color halo (`.hero__portrait::before`
  in `style.css`) that bleeds outward from the frame's edges, the photo
  feels integrated into the 3D scene instead of sitting on top of it as a
  flat, separate rectangle.

## Other interactive details

- **Custom cursor** (desktop only) — a lagging ring + dot that expands
  over links, buttons, and project/photo cards.
- **Preloader** — waits for fonts before revealing the hero so nothing
  flashes unstyled.
- **Scroll-spy nav** — the active section is highlighted in the nav as you
  scroll.
- **Project card tilt + glare** — cards tilt in 3D toward the cursor with
  a soft light-glare overlay that follows pointer position.

## Responsive design

Breakpoints in `style.css` (search `@media`):
- **1120px** — container max-width; everything above this just centers.
- **980px** — hero switches from two-column (text + photo) to stacked/centered.
- **880px** — About, Skills, Projects, Education/Achievements, and the
  contact grid drop to single column.
- **860px** — nav switches to the hamburger menu; contact form fields
  drop to one per row.
- **560px** — tighter card/section padding, hero portrait shrinks further,
  buttons go full-width for easy tapping.
- **400px** — smallest-phone tuning: hero portrait shrinks again, the
  "Open to opportunities" badge wraps instead of overflowing, section
  padding tightens further.

Also fixed as part of this pass:
- Form inputs are exactly `16px` (not `0.94rem`/~15px) — anything smaller
  triggers Safari's automatic zoom-on-focus on iPhone, which is a common,
  easy-to-miss mobile bug.
- The hamburger button is a full `44×44px` tap target (was `34×34px`),
  matching Apple/Google's minimum touch-target guidance.
- Nav link spacing/font-size now scales fluidly with `clamp()` as the
  viewport narrows, instead of jumping straight from full desktop sizing
  to the mobile menu — removes the risk of link text overflowing right
  at the edge of the breakpoint.
- All decorative background elements (the color blobs, halos) are
  purely decorative, `pointer-events: none`, and the page has
  `overflow-x: hidden` as a safety net — none of them can ever cause
  horizontal scrolling on any screen size.

## The "always works" contact fallback

Next to the Send Message button there's a small **"or email directly →"**
link. It's there so the contact section is functional no matter what:
even if FormSubmit isn't activated yet (see above) or has an outage, this
link builds a Gmail compose window pre-filled with whatever the visitor
already typed (name, phone, subject, message) and opens it — a real link
click, so it's never blocked by a popup blocker and has zero dependency
on any third-party service being up. The visitor hits Send in their own
Gmail and the message reaches you regardless.

## Customizing

- **Colors / fonts / spacing** — all design tokens live at the top of
  `style.css` under `:root`.
- **Content** — every section's text lives directly in `index.html`,
  grouped by `<section id="...">`.
- **Contact form fields** — add/remove fields directly in the `<form>`
  markup in `index.html`; Netlify Forms auto-detects any `name="..."`
  input inside it, no config changes needed elsewhere.
- **3D hero scene** — tweak `NODE_COUNT`, `RADIUS`, `MAX_DIST`, or the
  `UnrealBloomPass(strength, radius, threshold)` values in `initScene()`
  to make it denser, sparser, or glowier.
- Respects `prefers-reduced-motion` (scene renders a single static frame,
  cursor/tilt/glare disable) and disables cursor/tilt on touch devices
  automatically.


## Project links (Projects section)

| Project | Live | Source |
|---|---|---|
| ProofPath AI | proofpath-ai-ten.vercel.app | github.com/abhi3405/Proofpath-AI |
| OsteoLens (Knee Osteoporosis) | osteolens.onrender.com | github.com/abhi3405/osteolens |
| PlantDisease (Agrovision AI) | plant-disease-dn7t.onrender.com | github.com/abhi3405/plant-disease |
| MarketPulse AI | iaei-stock-screener-app.streamlit.app | github.com/abhi3405/iaei-stock-screener |

To change a link, search `index.html` for the project title and edit the
`href` on its **Live Demo** / **Source Code** buttons.


## 3D hero background

The hero is a layered neural-network lattice drawn with three.js. It adapts to the
screen (landscape / portrait / phone), reacts to mouse, pen and touch (nodes lift and
part around the pointer, click or tap sends a ripple), idles with a wandering light and
periodic "forward pass", and pauses off-screen. three.js is bundled in `vendor/`
so it works offline; a CDN copy is used automatically as a fallback.
Keep the `vendor/` folder when you deploy.
