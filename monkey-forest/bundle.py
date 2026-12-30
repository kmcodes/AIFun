"""Pack index.html and its art into one shareable file: ../boing-forest.html."""
import base64, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
html = open('index.html').read()
old = "im.src = `assets/${name}.png`;"
assert old in html
data = ',\n'.join(f"  '{f[:-4]}': 'data:image/png;base64,{base64.b64encode(open('assets/' + f, 'rb').read()).decode()}'"
                  for f in sorted(os.listdir('assets')) if f.endswith('.png'))
html = html.replace(old, "im.src = ART[name];").replace('<script>\n', '<script>\nconst ART = {\n' + data + '\n};', 1)
tag = '<script src="assets/sounds.js"></script>'
assert tag in html
html = html.replace(tag, '<script>\n' + open('assets/sounds.js').read() + '</script>')
for name in ('scenery', 'obstacles', 'jump', 'bananas', 'vine', 'director'):
    tag = f'<script src="assets/{name}.js"></script>'
    assert tag in html
    html = html.replace(tag, '<script>\n' + open(f'assets/{name}.js').read() + '</script>')
open('../boing-forest.html', 'w').write(html)
