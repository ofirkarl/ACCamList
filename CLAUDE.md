# AC Cam List: notes for Claude

The owner is Ofir, a 1st AC (focus puller). He writes in Hebrew. Always talk to him in short Hebrew, in every reply, whatever language the previous message was in. Use English only for text that is part of technical, step-by-step instructions he carries out in English (commands, code, settings names). When a technical explanation is dense with English terms (a bug, a code behavior), write that part in English: mixed Hebrew and English breaks the line direction. Keep English terms (product names, sizes, file names) on their own lines or in lists so the right-to-left text doesn't break.
"בצע" means go ahead. "Open a task list" means collect his requests and do nothing until he says בצע.

## What the app is

A PWA for camera assistants. You pick a rental house (Utopia, Fitussi, Diff-e-rent), build a gear list from that house's catalog, and export it to Word, PDF or CSV.
- Live site: https://ofirkarl.github.io/ACCamList/ (GitHub Pages, built from this repo).
- Firebase project `ac-cam-list` (Firestore with anonymous or Google sign-in). The admin is Ofir: his account is listed under `admins/` in Firestore, and `isAdmin()` in `tools/firestore.rules` checks it.
- The UI is in English. List names are mostly Hebrew (RTL, right-aligned, never cut).

## Layout

See `src/README.md`. In short:
- `src/app/js/`: the app code, in 14 files joined in name order at build time (`01-core.js` … `14-shared-catalog.js`: storage and sync in `02`, views in `04`, Add Gear in `05`, exports in `09`, the tap handler in `10-events.js`). `app_template.html`: the page and its CSS.
- `src/catalog/`: the catalogs.
  - `build_catalog.py`: Fitussi, shared rules, `VARIANTS` (one site item split into several lines, e.g. card sizes).
  - `utopia_data.py`, `different_data.py`: the other two houses.
  - `meta.py`: lens sets, stops, coverage, camera media, filter density groups, media groups.
  - `brands.py`: brand names.
  - `item_links.json`: the product page of every item, keyed `house:slug`. Every item must have one.
  - `set_stops.json`, `utopia_skus.json` (SKUs are for Utopia only).
  - `close_focus/`, `front/`: per-lens close focus and front diameter. `gen_mod.py` / `gen_front.py` write them into the code (`src/app/js/05-add-gear.js`). Sources: maker or rental-house pages only, and each one is listed in `sources.md`.
- `tools/`:
  - `build.py`: turns the built page into `index.html` + `sw.js`.
  - `standalone.js`: Firebase glue, the shared catalog (`shared/<house>`).
  - `firestore.rules`.
- `index.html`, `sw.js`, `config.js` at the top: the published site. Don't hand-edit `index.html` or `sw.js`. Keep `config.js`.

## Build, test, publish

```bash
bash src/app/build.sh                         # writes src/build/ac-cam-list.html (the code in src/app/js goes into the template here)
node src/app/test_app.js                      # must be all PASS (625 at the time of writing); add tests for new behavior
git add <source files> && git commit -m "..." && git push
```

Commit source only, never `index.html` or `sw.js`. On push, the "Site" GitHub Action (`.github/workflows/site.yml`) builds, runs the tests, and only if all pass makes `index.html` + `sw.js` with `tools/build.py` and commits them ("Site: version …"). GitHub Pages updates a minute or two later; users get it on the next open. A failing test stops the publish. Run `git pull` before the next commit so the bot's commit is in.

For a local copy of the site (a check with the service worker): `OUT=$(mktemp -d); python3 tools/build.py src/build/ac-cam-list.html $OUT test` and serve `$OUT` together with `config.js`, `manifest.webmanifest` and `icons/`.

For a visual check, use Playwright on `src/build/ac-cam-list.html`. Use a phone viewport of about 400px with `hasTouch`, and remember he uses large text on Android. To get past the welcome screen:

```js
app.settings.welcomed = true; closeModal();
const pr = newProduction({ name: 'T', houseId: 'different' });
app.productions.push(pr); app.pid = pr.id; app.view = 'production'; app.tab = 'add'; app.cat = 'all'; render();
```

## Rules he has set

- Every catalog has the same parameters:
  - lens data (sets and their lenses, stop, coverage, close focus, front diameter);
  - a product-page link per item;
  - card sizes;
  - anything else one catalog has, the others get too.
- Simple, symmetric UX:
  - each tool lives in one place;
  - uniform heights and sizes;
  - tap targets of at least 44px;
  - nothing he didn't intend gets added automatically.
- Palette "56": one cyan-blue plus its complement.
  - One color per element role.
  - No grey panels.
  - Active and info-only elements look clearly different.
- Graphic changes: show him a preview before applying. Use a 4-up at phone width: current version plus 3 options. He can't open image attachments, so put previews somewhere he can open, such as a web page.
- Utopia's NDs stay grouped by size, not by density, and its "Round & Variable" folder stays one folder (Ofir, 30.11).
- Multicam "All" merges cameras only within a unit. With Both, one document holds the Main Unit and then the 2nd Unit from a new page, each with its own cameras merged (Ofir, 30.11).
- Favorites belong to one rental house and can't be mixed.
- The house is written **Diff-e-rent**.
  - Its catalog is items owned by people, so it's eclectic.
  - ND filters are grouped by density, not by sets.
  - Its ND sets of 3 (ARRI, Tiffen) are 0.3, 0.6, 0.9: shown after the name (`ND_SET_DENSITIES` in `meta.py`).
  - No sound department.
  - Grip only for the items he picked.
- A camera on the list suggests its cards. When the house lists no card for that camera, the app adds a generic card with a size (`CARD_SIZE` in `src/app/js/01-core.js`) and a "Not listed in …" note.
- Firebase rules changes need his explicit OK first.

## Privacy

- Utopia rental-form PDFs hold other people's personal data. Never commit them; this repo is public.
- Don't send his email or other personal details to outside services without asking.

## Open items (as of 30.11.2026)

- Close focus and front diameter are still missing for:
  - Canon RF, part of Sony FE, Panasonic S, Fuji, DJI DL, misc Laowa, Canon S16 zooms, Kowa, SLR Magic;
  - about 70 vintage lenses.
  - Coverage for Diff-e-rent: close focus 200/414, front diameter 112.
- Diff-e-rent: 12 items not found on its site (possibly removed). 18 sets have no lens breakdown.
- Older items:
  - First-time landing / info page (favorites per house; SKUs are Utopia only).
- A redesign was paused on 17.11; it's still at stage 1, round 2. He wants a quiet, professional look, not gimmicky.
