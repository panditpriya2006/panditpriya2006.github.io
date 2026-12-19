# panditpriya2006.github.io

Personal portfolio of **Priya Pandit**, Computer Science at UC San Diego.
It is a static site built with HTML, CSS, and vanilla JavaScript, with no build step or dependencies, and is hosted on GitHub Pages.

## Structure

```text
.
├── index.html              # Home: hero, Fig. 0, short intro, featured projects, experience preview
├── about.html              # Introduction, education, achievements, interests
├── experience.html         # All seven roles
├── projects.html           # All eight projects, filters, Figs. 2–4
├── research.html           # ISN Lab, Cognitive Robotics Lab, THOR, Fig. 1
├── skills.html
├── leadership.html
├── contact.html
├── styles.css              # Shared by every page: design tokens at the top, then one block per section
├── script.js               # Shared by every page: PROFILE links, mobile menu, filters, reveals, Fig. 0
├── demos.js                # Figs. 1–4; loaded only by projects.html and research.html
├── assets/
│   ├── images/             # Drop your photos and screenshots here (see below)
│   ├── icons/favicon.svg
│   └── documents/Priya_Pandit_Resume.pdf
├── drafts/                 # Private, git-ignored: never committed or deployed
├── .nojekyll               # Serve files as-is on GitHub Pages
└── README.md
```

## Preview locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000  (Home), or e.g. http://localhost:8000/projects.html
```

**Navigation.** Every page has its own copy of the same header. The current page's link is marked
`class="is-active" aria-current="page"` in the HTML. To add or rename a page, update the header on all eight pages.

## Common edits

**Email, LinkedIn, GitHub.** These are set in `PROFILE` at the top of `script.js`. Changing a value there updates every link that uses it (hero and contact). An empty value shows as a labelled "placeholder".

**Images.** Every empty image slot (for now, only the portrait on `index.html`) has a comment like this:

```html
<!-- REPLACE: add  <img src="assets/images/portrait.jpg" alt="Portrait of Priya Pandit">  here -->
```

Save your image under that filename in `assets/images/` and paste the `<img>` line in place of the comment.
The image is automatically cropped to fill the frame, and it covers the placeholder.

| Slot                           | File                                          |
| ------------------------------ | --------------------------------------------- |
| Hero portrait (4:5)            | `assets/images/portrait.jpg`                  |
| Robotics (4:3), research.html  | `assets/images/robotics.jpg`                  |
| Finance tracker, projects.html | `assets/images/finance-tracker.png`           |
| STEMPower, leadership.html     | `assets/images/stempower-workshop.jpg`        |
| Jewelry (1:1), leadership.html | `assets/images/jewelry.jpg`                   |

The Computer Graphics gallery already uses the real project renders: `assets/video/cel-character-final.mp4`
(with `cel-character-final.jpg` as its still frame) and the `cel-character-*.jpg` images. Phones get the `*-square.jpg` versions.
The other slots hold labelled SVG illustrations until you have real photos.

Only use images you're allowed to share. In particular, check before posting screenshots of internal Boeing, CourtAvenue, or lab systems.

**Interactive figures.** Figures 0–4 are original illustrations drawn in the browser, not screenshots or project output. Each caption says so.
Fig. 0 (hero spike raster) is in `script.js`, and Figs. 1–4 are in `demos.js`.

**Projects and filters.** Each project has a `data-cat` attribute listing its categories, separated by spaces: `se`, `ai`, `data`, or `graphics`.
The filter buttons read this attribute.

**Colours and fonts.** These are set by the CSS custom properties at the top of `styles.css`.

## Publishing (GitHub Pages)

1. Commit and push to `main`.
2. On GitHub, go to **Settings → Pages**, then set **Source: Deploy from a branch**, **Branch: `main` / (root)**.
3. The site will appear at <https://panditpriya2006.github.io> within a minute or two.

> The resume PDF contains a phone number and personal email. Anything in this repo is public once pushed,
> so consider using a version of the resume without those details first.
