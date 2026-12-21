# Build the app's LENS_FRONT table (front diameter by lens series, in mm) from front_data.json and splice it into the app code (src/app/js)
# (the series' name rules are the close-focus ones, or the series' own "rx"):   python3 src/catalog/front/gen_front.py
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
APP_JS = os.path.join(HERE, '..', '..', 'app', 'js')
def app_file(*marks):   # the code file (src/app/js) that holds the table, or the line it goes before
    import glob
    for m in marks:
        fs = [f for f in sorted(glob.glob(os.path.join(APP_JS, '*.js'))) if m in open(f, encoding='utf-8').read()]
        if fs: assert len(fs) == 1, m; return fs[0]
    raise SystemExit('not found in src/app/js: ' + marks[0])
APP = app_file('/* @@LENS_FRONT', 'const LENS_MOD_OF = new WeakMap();')
CF = os.path.join(HERE, '..', 'close_focus')
src = open(os.path.join(CF, 'gen_mod.py')).read()
RX = dict(eval(re.search(r'RX = (\[.*?\n\])', src, re.S).group(1)))
RX.update(json.load(open(os.path.join(CF, 'mod_rx.json'))))
d = json.load(open(os.path.join(HERE, 'front_data.json')))
def table(field):   # one row per series that has figures in that field: [key, name rule, {focal: value}]
    rows = []
    for k, v in sorted(d.items(), key=lambda kv: 0 if 'rx' in kv[1] else 1):   # a series' own rule first (the TLS set before the stock Super Speeds)
        if not v.get(field): continue
        rx = v.get('rx') or RX.get(k)
        if not rx: raise SystemExit('no name rule for ' + k)
        rows.append('  [' + json.dumps(k) + ', /' + re.sub(r'(?<!\\)/', r'\\/', rx) + '/i, ' + json.dumps(v[field], ensure_ascii=False) + ']')
    return rows
rows, trows = table('fd'), table('ft')
js = ('/* @@LENS_FRONT: front diameter by lens series, in mm, as each maker gives it (generated from src/catalog/front/front_data.json) */\n'
      'const LENS_FRONT = [\n' + ',\n'.join(rows) + '];\n'
      '/* the screw-in filter thread by lens series, in mm ("rear": no front thread, it takes a rear sheet filter; "none": no screw-in thread), as each maker gives it */\n'
      'const LENS_THREAD = [\n' + ',\n'.join(trows) + '];\n/* @@END_FRONT */')
s = open(APP, encoding='utf-8').read()
if '/* @@LENS_FRONT' in s: s = re.sub(r'/\* @@LENS_FRONT.*?/\* @@END_FRONT \*/', lambda m: js, s, flags=re.S)
else:
    a = 'const LENS_MOD_OF = new WeakMap();'
    assert s.count(a) == 1; s = s.replace(a, js + '\n' + a)
open(APP, 'w', encoding='utf-8', newline='\n').write(s)
print(len(rows), 'series;', sum(len(v.get('fd', {})) for v in d.values()), 'values;', len(trows), 'with a filter thread')
