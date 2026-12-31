"""Pack index.html and its art into one shareable file: ../boing-forest.html."""
import base64
import re
from pathlib import Path

root = Path(__file__).resolve().parent
html = (root / 'index.html').read_text()


def inline(match):
    source = (root / match[1]).read_text()
    if match[1] == 'assets/render.js':
        old = "im.src = `assets/${name}.png`;"
        assert old in source
        data = ',\n'.join(
            f"  '{p.stem}': 'data:image/png;base64,{base64.b64encode(p.read_bytes()).decode()}'"
            for p in sorted((root / 'assets').glob('*.png'))
        )
        source = 'const ART = {\n' + data + '\n};\n' + source.replace(old, 'im.src = ART[name];')
    return '<script>\n' + source + '</script>'


html = re.sub(r'<script src="(assets/\w+\.js)"></script>', inline, html)
assert '<script src=' not in html
(root.parent / 'boing-forest.html').write_text(html)
