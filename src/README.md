# AC CamList: source

The site at the top of this repository is built from what's in here.

```
src/
  app/          the app itself
    js/                   the app's code, 16 files joined in name order when the page is built
    app_template.html     the page and its styles (the code goes in at /*APP_SCRIPT*/ when the page is built)
    starter_catalog.json  the catalog every new user starts from (saved from the app: Settings → Catalog → Save my catalog as a file)
    build.sh              builds src/build/ac-cam-list.html
    test_app.js           the app's tests:  node src/app/test_app.js   (after build.sh)
    test_starter_fixture.json   the fixed starting catalog the feature tests run on
  catalog/      the rental houses' items
    build_catalog.py      Fitussi's list, the shared rules (categories, brands, lens and camera details) and the build
    utopia_data.py        Utopia's list
    different_data.py     Diff-e-rent's list
    meta.py, brands.py    names, brands, formats, mounts, groups
    utopia_skus.json, item_links.json, set_stops.json   SKUs, product pages, each lens's stop in a set
    raw/                  what was read off the two websites when the lists were made (for comparing later)
    close_focus/          each lens's close focus: the figures (mod_data.json, mod_rx.json), where each one comes from (sources.md),
                          and gen_mod.py, which writes them into js/05-add-gear.js as the LENS_MOD table
    front/                each lens's front diameter, the same way (gen_front.py)
    weight/               each lens's weight in grams, the same way (gen_weight.py writes LENS_WEIGHT and sources.md; left_out.md: the lenses with none, and why)
  build/        output (not kept in git)
```

To build and publish: `src/app/build.sh`, then `python3 tools/build.py src/build/ac-cam-list.html <site dir> <version>`,
copy the site files to the top of the repository (keep `config.js`), commit and push.

## Manual test: signing in to an account that already exists (`adopt()` in `tools/standalone.js`)

Every visitor starts as an anonymous account. When that anonymous user signs in to a Google or email account that already
exists, `adopt()` runs:
- it copies the anonymous account's lists into the existing account (merged, never over its lists);
- it deletes the anonymous account's `stats/<uid>`;
- it lets the existing account's own name and settings win.

Without a sign-in nobody can make a list today (`needSignIn()` shows the welcome screen), so the anonymous account is empty in
practice. This test checks that signing in brings the account's own things and leaves nothing behind.

You need:
- Account G (Google, or email and password) with 1 to 2 lists, a favorite, a name in Your details, and a rental form.
- A browser profile that has never opened the site (or the site's data cleared).
- The live site, or a local copy as in CLAUDE.md. About 10 minutes.

Steps:
1. Open the site in the fresh profile. The welcome screen asks you to sign in.
2. Google: Continue with Google, and pick G. The popup's "already in use" answer is what calls `adopt()`.
   Email: sign in with G's email and password, which calls `adopt()` directly.
3. Expect:
   - G's lists, favorite, name and form;
   - the form opens (its file comes down from the account);
   - no second copy of any list.
4. As the admin, check the Control room: there is no new entry for the anonymous account, only G's.
5. On a second phone already signed in to G, check that the lists match and nothing new appeared.
6. Sign out. Expect:
   - no lists or form left on the phone (DevTools > Application: no `accam-productions-v1`, no `accam-files` database);
   - the phone's own settings kept (theme, `accam-in-app` in the Android app).
7. Sign in to G again: everything comes back as in step 3.
