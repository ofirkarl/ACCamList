# Make the app page:  make_page.py <build dir>
# The template gets the page's code (app_script.js) at /*APP_SCRIPT*/ (the template itself holds no copy of it),
# then the catalog data and the starting catalog.
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
d = json.load(open(os.path.join(OUT, 'ac_cam_list_inventory.json'), encoding='utf-8'))
t = open(os.path.join(HERE, 'app_template.html'), encoding='utf-8').read()
js = open(os.path.join(HERE, 'app_script.js'), encoding='utf-8').read()
if not js.endswith('\n'): js += '\n'
assert t.count('/*APP_SCRIPT*/\n') == 1
t = t.replace('/*APP_SCRIPT*/\n', js)
s = json.dumps(d, ensure_ascii=False).replace('</', '<\\/')
st = json.dumps(json.load(open(os.path.join(HERE, 'starter_catalog.json'), encoding='utf-8')), ensure_ascii=False).replace('</', '<\\/')
assert t.count('/*STARTER*/null') == 1
open(os.path.join(OUT, 'ac-cam-list.html'), 'w', encoding='utf-8').write(t.replace('__DATA__', s).replace('/*STARTER*/null', st))
print('built', os.path.join(OUT, 'ac-cam-list.html'))
