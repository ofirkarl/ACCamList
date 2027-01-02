# AC CamList: notes for Claude

The owner is Ofir, a 1st AC (focus puller). He writes in Hebrew. Always talk to him in short Hebrew, in every reply, whatever language the previous message was in. Use English only for text that is part of technical, step-by-step instructions he carries out in English (commands, code, settings names). When a technical explanation is dense with English terms (a bug, a code behavior), write that part in English: mixed Hebrew and English breaks the line direction. Keep English terms (product names, sizes, file names) on their own lines or in lists so the right-to-left text doesn't break.
"בצע" means go ahead. "Open a task list" means collect his requests and do nothing until he says בצע.

## What the app is

A PWA for camera assistants. You pick a rental house (Utopia, Fitussi, Diff-e-rent, AG, Glikson), build a gear list from that house's catalog, and export it to Word, PDF or CSV.
- Live site: https://accamlist.ofiwan.com/ (GitHub Pages, built from this repo; DNS in Cloudflare: CNAME `accamlist` → `ofirkarl.github.io`, DNS only; the domain is in Firebase Authorized domains). The old address, ofirkarl.github.io/ACCamList, redirects there. Until the move, the old address shows "AC CamList is moving" to people not signed in (`moveDue` in `04-views.js`); remove it once the move is done.
- Firebase project `ac-cam-list` (Firestore with anonymous or Google sign-in). The admin is Ofir: his account is listed under `admins/` in Firestore, and `isAdmin()` in `tools/firestore.rules` checks it.
- The UI is in English. List names are mostly Hebrew (RTL, right-aligned, never cut).

## Layout

See `src/README.md`. In short:
- `src/app/js/`: the app code, in 16 files joined in name order at build time (`01-core.js` … `16-import.js`; `15-lens-find.js` is the Find a lens page, `16-import.js` Import a list on New production: storage and sync in `02`, views in `04`, Add Gear in `05`, exports in `09`, the tap handler in `10-events.js`). `app_template.html`: the page and its CSS.
- `src/catalog/`: the catalogs.
  - `build_catalog.py`: Fitussi, shared rules, `VARIANTS` (one site item split into several lines, e.g. card sizes).
  - `utopia_data.py`, `different_data.py`, `ag_data.py`, `glikson_data.py`: the other four houses.
  - `meta.py`: lens sets, stops, coverage, camera media, filter density groups, media groups.
  - `brands.py`: brand names.
  - `item_links.json`: the product page of every item, keyed `house:slug`. Every item must have one.
  - `set_stops.json`, `utopia_skus.json` (SKUs are for Utopia only).
  - `close_focus/`, `front/`: per-lens close focus, front diameter and screw-in filter thread (`ft` in `front_data.json`, `lensThread()` in the app; "rear" = no front thread). `gen_mod.py` / `gen_front.py` write them into the code (`src/app/js/05-add-gear.js`). Sources: maker or rental-house pages only, and each one is listed in `sources.md`.
- `tools/`:
  - `build.py`: turns the built page into `index.html` + `sw.js` + `catalog-<hash>.js` (the catalog in its own file, so an app update doesn't download it again). It minifies the app's scripts with `minify.js` (terser; code protection step 2, 21.12): top-level names stay, local names shrink, comments go. Locally it needs `npm i --no-save terser@5.37.0`, or it makes the site unminified with a warning; on GitHub a missing terser stops the publish. `browser_check.js` runs on the minified site.
  - `standalone.js`: Firebase glue, the shared catalog (`shared/<house>`).
  - The published page has a Content-Security-Policy (`build.py`, launch audit A5): its own scripts by fingerprint, and only these outside it: gstatic (Firebase), apis.google.com (Google sign-in), cdnjs, Google Fonts. A new outside address must be added there, or the browser blocks it (`browser_check.js` catches that).
  - `firestore.rules`.
- `index.html`, `sw.js`, `catalog-<hash>.js`, `config.js` at the top: the published site. Don't hand-edit `index.html`, `sw.js` or `catalog-*.js`. Keep `config.js`.

## Build, test, publish

```bash
bash src/app/build.sh                         # writes src/build/ac-cam-list.html (the code in src/app/js goes into the template here)
node src/app/test_app.js                      # must be all PASS (740 at the time of writing); add tests for new behavior
node tools/layout_check.js                    # every visual change: must say "all clear" (needs playwright-core and Chrome/Edge)
node tools/browser_check.js                   # the site in a real Chrome: no error, nothing blocked by its CSP, catalog, offline, PDF and Word (the Site action runs it too)
node tools/keyboard_check.js                  # the keyboard never opens by itself (Ofir 28.12): as a touch phone, every screen and button, no text field focused; the central way is in 01-core.js
git add <source files> && git commit -m "..." && git push
```

Commit source only, never `index.html`, `sw.js` or `catalog-*.js`. On push, the "Site" GitHub Action (`.github/workflows/site.yml`) builds, runs the tests, and only if all pass makes `index.html` + `sw.js` + `catalog-<hash>.js` with `tools/build.py` and commits them ("Site: version …"). GitHub Pages updates a minute or two later; users get it on the next open. A failing test stops the publish. Run `git pull` before the next commit so the bot's commit is in.

Several sessions push to main at once (Ofir 21.12: work together). Each works in its own worktree, commits only its own files, and right before a push runs `git fetch origin && git rebase origin/main`, rebuilds, tests, and pushes at once (`git push origin HEAD:main`); never a force push. Tests for new behavior go at the end of `src/app/test_app.js`, which `.gitattributes` merges with `union`, so two sessions' new tests both stay without a conflict (a union merge can move a closing brace between blocks: after every rebase run `node --check src/app/test_app.js` before the tests, Ofir 23.12). A change in another session's area is told to that session first (see Sessions below).

Where files go (Ofir 31.12): working copies (worktrees) are made only under `.claude/worktrees`; logs are kept only in a temporary folder (the session's scratchpad); when the work is done, its working copy is removed (`git worktree remove`, without `--force`). Never make files or folders directly in `D:\Claude\Projects`.

## Sessions

Ofir runs several sessions on this project at once, each with its own area (Ofir 21.12: every session knows the others and their roles). Work that belongs to another session goes to it, by SendMessage to its id, not done here. When a session's role changes, or a session is added or retired, update this list.

| Session | Id | Area |
|---|---|---|
| -=ACC Boss=- | `local_76895bd6-7d4c-4b30-a8cb-cec51687a663` | Project manager, with Ofir's authority: rules on questions between sessions ("[RULING FROM LEAD]"), catches conflicts, moves work. Ofir is asked only about product scope, security, or a business conflict between sessions. |
| Design | `local_ad2d232c-fbeb-414a-b69b-2ac1a0057273` | Everything visual: CSS, layout, new screens and review UI, previews for Ofir, `tools/layout_check.js`. Other sessions send it the need and don't style things themselves. |
| Catalog | `local_865d9446-8e11-42f9-b107-cf7f97a12045` | The five catalogs: `src/catalog/*_data.py`, placement, `item_links.json`, SKUs, the scheduled catalog scan. |
| Build | `local_aaa7423f-f19a-4709-8a98-ce8288958db6` | Firebase, sign-in, mail, the build and publish tools, exports, the Android app. |
| Import a List Feature | `local_a0312fcf-7918-448a-a345-b2cade88fe48` | Import a list: how lines are read and matched (`impRows`, `impLine`, `impMatch`, `impScore`, parts, sets, TX/RX, anchors), the review's behavior, learning. |
| Learning Curve | `local_de45df1b-1acd-4b99-9d4d-ec7dfeb74474` | The import's vocabulary: the trade's spellings (`IMP_CANON`), Hebrew words (`IMP_HEB`), kinds named without a model (`IMP_TYPES`), families never swapped (`IMP_KINDS`, `IMP_GFAM`, `IMP_ROLE`), a camera's batteries (`IMP_BATT`), each tested against colleagues' lists in `AC_Lists/` (2 other camera assistants, more to come; Ofir 22.12). |
| Data Research | `local_b3493bd5-e33d-4614-9dd2-f4ff81835626` | All research the app needs: close focus, front diameters and filter threads, coverage, stops, recording formats (`REC`, `rec_pending.json`), card sizes, battery and accessory compatibility, product links. Maker or rental-house sources only, each one listed. |
| Code review | `local_1cc140ac-ef11-43d3-bdc7-a4f7beebf289` | Code review and audits of the app, and code protection: minify (`tools/minify.js`), App Check, moving the code to a private repo. Findings go to the owning session to fix. |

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
  - one style across the whole app (Ofir 22.12): no pill/ellipse buttons; a control is a rounded rectangle at the app's button radius, or a true circle (icon buttons, swatches). Controls of one role (primary, secondary, destructive, toggle, choice, icon, info-only) share the same radius, border, inner and outer shadow, colour and gradient everywhere, and the same height, padding, width policy and text-wrap policy (one line or a set number; never mid-word, never clipped). `tools/layout_check.js` checks this against one style table per role (STYLE);
  - nothing he didn't intend gets added automatically.
- Palette "56": one cyan-blue plus its complement.
  - One color per element role.
  - No grey panels.
  - Active and info-only elements look clearly different.
  - The look (Ofir 23.12, Apple-style option 3, the hybrid): every category in Add Gear and the Camera List is its own rounded block with a 4px bar of its colour on top; inside it, rails (an open subcategory a full rail, an open folder a thin one), closed rows in the quiet ink; the test-pattern bars stay faint behind; Home's productions are one block. His first priority: every text sits fully inside its button.
- Centred and symmetric, measured (Ofir 17.12): what sits between two things has equal space above and below, equal left and right; items of one role share one height; every text keeps its ink inside its own box, placeholders included; no control overlaps text or another control (OVERLAP, Ofir 22.12: checked on every catalog item name in every house, not a sample). `tools/layout_check.js` measures this on every screen at 400/360/320px and text x1/x1.3/x1.5; it also checks on every screen that no framed block sits on a framed block of another kind (Ofir 19.12). Add a SYM, SAME or STACK line to it for anything new that must sit in the middle, match, or keep one rhythm down a column, and add every new screen or empty state to its SCREENS. Run it before every push of a visual change; look at the "after" pictures too.
- Nothing jumps (an iron rule, Ofir 16.12): opening or closing something, or changing a setting anywhere in the app, must not move what's around it. A tile that holds a changing value keeps the height of its tallest possible value (the Media calculator lays the other values under it unseen: `.t-v.vs`). Check every graphic change or addition for this at phone width with large text before pushing. Any tap (a button, the search field, the edit pencil, open/close all) also leaves him exactly where he was in the list: the row under the toolbar stays put, and focusing a field never scrolls the page (Ofir 24.12).
- The keyboard never opens by itself (Ofir 28.12): only a tap on a writing field opens it. Opening a page, a sheet, an editor or a new row never puts the cursor in a field. While he is already writing and the keyboard is up (Enter to the next field, adding one item after another), it stays.
- Height follows the text (Ofir 24.12): a row's or a button's height is its text plus fixed padding, always in proportion to the text. In edit mode a row shows only its pencil, a 44px icon button framed tight to it (Ofir 24.12).
- Item rows, his fixed rule (Ofir 25.12; replaces the 24.12 "star and globe before Add" column): every item row is 2 text lines high, 3 only when it needs them. The counter, the star and the globe keep the look they have today. The controls are one block at the row's right end (his pick B): the star and the globe on top, the globe rightmost; the counter under them; the name on the left. A row is 62px at normal text, so in item rows, and only there, touch areas may be lower than 44px (never overlapping). At 0 there is a plus, not "+ Add": the counter's own + circle, at the same place, outline only. Nothing in the row moves, in any state.
- Graphic changes: show him a preview before applying. Use a 4-up at phone width: current version plus 3 options. He can't open image attachments, so put previews somewhere he can open, such as a web page. Every preview page (Ofir 2.1.2027) has a set of buttons at its top, one per option (today's version too), that stays in view and jumps between the options, so he never scrolls a long page to compare. A jump keeps him on the same screen or state, and the button of the option he is looking at is marked.
- Utopia's NDs stay grouped by size, not by density, and its "Round & Variable" folder stays one folder (Ofir, 30.11).
- Multicam "All" merges cameras only within a unit. With Both, one document holds the Main Unit and then the 2nd Unit from a new page, each with its own cameras merged (Ofir, 30.11).
- Camera List sections: a list made from 2.12.2026 on (`byCat` on the production) is laid out by its house's catalog categories, as in Add Gear (names, order, a new category like Power shows there too; a line follows its item's category unless dragged elsewhere; typed-in lines go to Other). Older lists keep the 10 fixed Word sections until "Use Add Gear's categories" is tapped on them (Ofir, 2.12). Categories added by hand show even when empty. No "Camera List section" picker when adding a category, subcategory or folder: the name is the place (`sectionByName` for older lists). See `allSections(p)` / `lineSec` in `01-core.js`.
- Favorites belong to one rental house and can't be mixed.
- Import a list (Ofir 20.12): replaces the old JSON lists/catalog import and export (removed for security, launch audit A1); don't bring those back. On New production, an "Import a list" button beside Start from (B) opens a sheet: paste text or choose a Word, Excel, PDF, CSV or text file. Each line is matched to the chosen house's catalog with its quantity; the review (R1) groups To check / Not in the catalog / Found, and nothing is added until Create production. Unmatched lines are typed in, under Other. A photo of a list (OCR) is for a later version. The file is read as text only, and everything shown goes through esc(). Read again on Ofir's own 2026 Word lists (20.12): the app's two-column Word layout (section, count, item, twice per row), several items in one cell (the lines after the first are items, or that item's details: With…, TX/RX, a set's focal lengths), the list's own details (production, crew, phones, dates) skipped, Utopia SKUs, ND densities (a set gets them as its chosen filters; a house with single NDs gets a line each), the trade's spellings made one (IMP_CANON). What he matches by hand is learned per house (`settings.impLearn`) and found for sure next time; also the names he gives (`impLearnNm`) and the parts he leaves out (`impLearnDrop`), and a match from another house is offered as the same model, to check (21.12). Hebrew after the item becomes the line's note. A line joining parts (+, &, and, with; not commas) is read part by part: a part found for sure is its own line, any other comes under the item as a sub-item, "+ USB HUB (with this item)" with Own line and × (option A, 21.12). A kind named without a model ("Laptop Station") offers the house's things of that kind (`IMP_TYPES`). His lists themselves hold crew names and phones: never commit them.
- AG (agcampro.com, house #4) and Glikson (arielglikson.com, house #5), 19.12: camera, lenses, camera accessories and all of grip; from sound only timecode and XLR gun mics (their `SOUND` lists go in through `picks_data.py`). No lighting, no logistics. AG is blue, Glikson red. Glikson's mics (MKE 600, ATR897, WASP 300) stay out (Ofir). Its Nikon F lenses have their own folder.
- The app is written **AC CamList**, never with a space between Cam and List (Ofir, 17.12 and 20.12): in the app, the images, the mails Firebase sends (its public-facing name) and anything new.
- The Android app downloads from accamlist.ofiwan.com/download/ (`download/index.html` sends you on to the latest release).
- The house is written **Diff-e-rent**.
  - Its colour is pink (Ofir 23.12). The five house colours are his own picks (light / dark: Utopia #cd4e0a / #f89763, Fitussi #7e3af2 / #c3a4f9, Diff-e-rent #ed5ea6 / #f6b1d4, AG #1d4fd7 / #8fa9f0, Glikson #d60024 / #ff7a91); where one is too light for text in the light theme, the text uses a darker ink of the same hue (`--house-X-ink`).
  - Its catalog is items owned by people, so it's eclectic.
  - ND filters are grouped by density, not by sets.
  - Its ND sets of 3 (ARRI, Tiffen) are 0.3, 0.6, 0.9: shown after the name (`ND_SET_DENSITIES` in `meta.py`).
  - No sound department.
  - Grip only for the items he picked.
- A camera on the list suggests its cards. When the house lists no card for that camera, the app adds a generic card with a size (`CARD_SIZE` in `src/app/js/01-core.js`) and a "Not listed in …" note.
- Firebase rules changes need his explicit OK first.
- Every camera that comes into a catalog gets its recording formats for the Media calculator, every time (Ofir, 15.12):
  - codecs, modes, frame rates and bit rates in `REC` / `REC_OF` in `src/app/js/03-model.js`, from the maker's own figures (spec page, help guide, record-time table), with a test;
  - if that can't be done now, the camera goes into `src/catalog/rec_pending.json` and he is told;
  - the test fails on a camera in neither, so a catalog update can't publish without this check.

## Privacy

- Utopia rental-form PDFs hold other people's personal data. Never commit them; this repo is public.
- Don't send his email or other personal details to outside services without asking.

## Open items (as of 2.12.2026)

- Close focus still missing (21–22.12 research filled DZOFilm, Blazar, Thypoch, Sirui, Sony CineAlta 4K, NiSi, Laowa Nanomorph 50-100, ZEISS Milvus / SLR, Canon TS-E, Cooke Mini S4i, Leica R via P+S; see `close_focus/sources.md`, "Left out on purpose"):
  - modern: SLR Magic Cine and APO MicroPrime (no maker or rental-house figure: left empty, Ofir 30.11), Veydra 25/35/85 (Veydra's site is gone, retailers only), Atlas DJI 15mm (no DJI page), Zeiss Super Speed Mark II 18 / 25 / 50 / 85 (the two houses that name the MK II disagree; the 35 is in), ZEISS SLR 85/1.4 named without the line (Milvus 0.8 m, Classic 1 m), Sigma DG DN Art 28;
  - names that don't say the version: Canon RF 70-200 f/2.8, Sony 16-35 f/2.8 / 70-200 f/2.8 / 18-200, Sigma 70-200, Canon FD 50 f/1.2, Canon EF 300 f/2.8L;
  - about 60 vintage lenses (Leica R 19 / 100 / 180 / 60 macro, Cinescope Leica R, Mamiya, Minolta, Nikkor, Zeiss Jena, Helios, Richard Gale, Petzval, ISCO): no maker page or two agreeing rental houses found;
  - rehoused sets (Canon FD / V35, Iron Glass, Cooke Panchro, Zeiss Standard Speed, Zeiss S16), probes and broadcast B4 zooms: left out on purpose.
- Front diameter: photo lenses have none on purpose (their screw-in thread is in `ft`). Still missing for cine: Kowa (houses differ: 74 / 80 mm), Laowa 12 Zero-D cine (100 vs 102 mm), Laowa 7.5 Zero-D and Venus 8-15, Sirui except the 40 AF (Sirui gives only the barrel), Thypoch Simera-C 100, SLR Magic Cine (non-APO), Blazar Great Joy (houses differ: 85 / 95), vintage and rehoused sets (except Leica R by P+S, 110).
- Coverage (lenses with a focal length, 22.12; close focus / front / screw-in thread): Diff-e-rent 306 / 145 / 41 of 416; Utopia 246 / 133 / 49 of 294; Fitussi 55 / 30 / 10 of 67; AG 70 / 8 / 22 of 73; Glikson 55 / 9 / 7 of 59. AG and Glikson are mostly photo lenses, which have no front on purpose.
- Diff-e-rent: 12 items not found on its site (possibly removed). 18 sets have no lens breakdown.
- Forms from mail (the Apps Script in `tools/mail-forms.gs`, same code as `MAIL_GS` in `src/app/js/13-notes-forms.js`; installed and working since 2.12, admin only):
  - The signed copy of a form ("חתום - אוטופיה - טופס השכרה …pdf") comes from Ofir's own address, so `from:utopiacam.com` skips it. Offered fix, not decided: also take mail from himself with "טופס השכרה" in the file name, filed as a new version of the same form.
  - The 30.11 form (700/377521) is older than the script's start date and may not have come in: not checked.
  - Forms from mail for every user (each forwarding to an app-owned Gmail box): cancelled by Ofir (2.12). Don't build it.
- The move to accamlist.ofiwan.com (13.12): someone who used the app without signing in with Google lost sight of their lists (a new address is a new anonymous account). The lists are still in Firestore under `users/<old anonymous uid>/docs`. If someone asks, help them get them back (Ofir, 13.12): find the old uid by the list names or the last-active time, then copy those docs into `users/<their new uid>/docs`, after they sign in with Google on the new address.
- Media calculator (17.12): every camera in the catalogs has recording formats except 6 in `src/catalog/rec_pending.json`: GoPro HERO5 / 6 / 7 (GoPro publishes no bit rate), Nokia OZO (its spec site is gone), Sony DVW-970P (no Digital Betacam rate from Sony). GoPro HERO12 / 13 and MISSION 1 Standard rates are calculated from GoPro's own card-time tables; DJI and Insta360 use the camera's stated maximum for every mode.
- Older items:
  - First-time landing / info page (favorites per house; SKUs are Utopia only).
- A redesign was paused on 17.11; it's still at stage 1, round 2. He wants a quiet, professional look, not gimmicky.
