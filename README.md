# Cape Clash

**A static web app that pits any two characters from an original superhero universe against each other, with visual bar charts and an auto-computed matchup verdict.**

Live (after you deploy): `https://<your-github-username>.github.io/cape-clash/`

![Purpose](https://img.shields.io/badge/purpose-useful%20tool-green) ![Tech](https://img.shields.io/badge/stack-HTML%2FCSS%2FJS-blue) ![Pages](https://img.shields.io/badge/host-GitHub%20Pages-black) ![Universe](https://img.shields.io/badge/universe-original%20fiction-purple)

## What it does — and why

Every superhero fan has had the "my fave beats yours" argument with a friend. This tool puts a scoreboard behind it. Pick Fighter A from a dropdown, pick Fighter B from a dropdown, press **Clash!**, and you get:

- A **verdict banner**: which fighter wins more stat categories.
- **Side-by-side bar charts** for 9 stats — strength, speed, intelligence, durability, energy projection, combat skill, battles won, battles lost, team-ups.
- Automatic handling of the **"lower is better" stat** (battles lost) — the bar is flipped so the winning bar is always longer.
- **Saved showdowns** that persist across visits via `localStorage`.

This is a useful utility, not a "look what AI can build" demo — a comics fan can open it in 5 seconds and get an answer.

## The roster — including Grinlocke

Cape Clash ships with **21 original characters** across three alignments:

- **Anti-Heroes** — Grinlocke, Shadeweaver, Stormlock
- **Heroes** — Solaris Vance, Ironhide, Zephyrix, Dr. Pulsar, Tidecaller, Ember Knight, Verdant, Null-1, Aurora Kite, Brightmark
- **Villains** — Voidfang, Crimson Czar, Memetica, Hollowgear, The Chanterel, Wraithbinder, Malachite, Rustlord

The headline anti-hero **Grinlocke** is a custom character for this project — a hood reaper born from rage, injustice, and a second chance he never asked for. Civilian name **Marcus Locke**: an overlooked young Black man from the Crown District with no real power and no real prospects, beaten to death in a senseless act of violence, then pulled back from the edge by a spirit that offered him a deal — live again, but live for the protection of Black culture and community. The "grin" is the rictus he came back with; the "lock" is what he uses to seal the gate on anyone who'd prey on his people. High speed, high combat skill, strong durability, distinctive deep-purple accent.

Any resemblance to licensed superheroes is coincidental — this is an original fictional universe, so no trademark concerns.

## How to use (also inside the app)

1. Open `index.html` in a browser, or visit the deployed GitHub Pages URL.
2. Pick **Fighter A** from the left dropdown. Characters are grouped by alignment (Hero / Anti-Hero / Villain).
3. Pick **Fighter B** from the right dropdown.
4. Click **Clash!**. A bar chart appears for each stat; the verdict banner shows the overall winner.
5. Optionally click **🎲 Random Matchup**, **⇄ Swap**, or **★ Save**. Saved showdowns live in the Saved Showdowns panel and persist after you close the browser.

The in-app **How to Use** tab explains what each stat means. The **About** tab lists the AI employee team that contributed to the project.

## The "AI employee" team

Assignment requirement: show that multiple AI roles contributed. The README and the in-app About tab both list these.

| Role | Contribution |
|---|---|
| 🧭 Product Manager | Scoped the app to "compare two fighters on power stats"; picked target user (casual comics fans running what-if debates); wrote the acceptance checklist. |
| 🎨 Designer | Chose the indigo-and-gold comic-pulp palette; laid out the three-tab navigation; designed the side-by-side bar chart visualization; wrote the empty-state and verdict copy. |
| 💻 Developer | Implemented the HTML structure, CSS styling, and JavaScript behavior (character loading, comparison math, chart rendering, localStorage favorites). |
| 🧪 QA Engineer | Tested edge cases: same fighter on both sides (blocked), empty picks (blocked), the "battles lost is lower-is-better" flip, favorites persistence across reloads. |
| ✍️ Technical Writer | Wrote the in-app "How to Use" tab, the button tooltips, the README, the screenshot guide, the video script, and every character's tagline. |
| 🦸 World-builder | Designed the original roster of 21 characters across three alignments, including the headline anti-hero **Grinlocke**, and structured the dataset in `data/heroes.js`. |

## Project layout

```
CapeClash/
├── index.html            — single page w/ three tabs (Compare, How to Use, About)
├── styles.css            — dark indigo comic-pulp theme, CSS variables for reskinning
├── script.js             — app behavior (tabs, comparison, bar chart, favorites)
├── data/
│   └── heroes.js         — 21 original characters with stats (edit here to refresh)
├── .nojekyll             — tells GitHub Pages not to run Jekyll
├── README.md             — this file
├── SCREENSHOTS.md        — what to capture for the submission
└── VIDEO_SCRIPT.md       — timed walkthrough for a YouTube submission
```

## Run locally

No build step. Options:

1. **Double-click** `index.html` — opens in your default browser. (Works for everything except a rare cross-origin case with the JS file loading; if the page looks blank, use option 2.)
2. **Any static server**, e.g.
   ```
   cd CapeClash
   python -m http.server 8000
   # then open http://localhost:8000
   ```

## Deploy to GitHub Pages

1. Create a new repo on GitHub called `cape-clash` (or any name).
2. Copy the contents of the `CapeClash/` folder into the repo root.
3. Commit and push.
4. In GitHub: **Settings → Pages → Source: Deploy from a branch → Branch: `main`, folder: `/ (root)`**. Save.
5. After ~1 minute, GitHub gives you a URL like `https://<your-username>.github.io/cape-clash/`. Submit that in Canvas.

## Add or edit characters

All character data lives in `data/heroes.js`. Each entry has:

```js
{
  id: "unique-slug",
  name: "Display Name",
  alias: "Real Identity",
  alignment: "hero" | "anti-hero" | "villain",
  origin: "Home city / realm",
  color: "#hex",
  emoji: "🦸",
  tagline: "One-line character hook.",
  stats: {
    strength: 1-100,
    speed: 1-100,
    intelligence: 1-100,
    durability: 1-100,
    energyProjection: 1-100,
    combatSkill: 1-100,
    battlesWon: integer,
    battlesLost: integer,
    teamUps: integer,
  },
}
```

Add an entry to the array, save, and reload — the dropdown, the bar chart, and the preview panel all pick it up automatically. No other file needs to change.

## Submission checklist (from the assignment)

- [x] Clear purpose — compare two fighters' power stats
- [x] Built by AI employees (roles listed in-app + README)
- [x] Well-commented code (every file is annotated end-to-end)
- [x] Innovative / intuitive / easy to use (3-tab navigation, tooltips, empty states, favorites)
- [x] Name, description, how-to-use inside the app
- [x] Useful purpose (not a demo of what AI can build)
- [x] Multiple AI employees listed (six roles)
- [x] Contains the custom character **Grinlocke** as a headline anti-hero
- [ ] Video link or screenshots — see `VIDEO_SCRIPT.md` and `SCREENSHOTS.md`
- [ ] GitHub source link — paste your repo URL in Canvas
- [ ] GitHub Pages (`github.io`) link — paste the Pages URL in Canvas

## Disclaimers

- Every character is original fiction. Not affiliated with, endorsed by, or derived from any published superhero franchise.
- The character **Grinlocke** is a custom creation for this project.
