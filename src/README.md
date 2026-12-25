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
