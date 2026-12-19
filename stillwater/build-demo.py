"""Run with Python 3 and Pillow. Writes the itch.io upload to the current directory."""
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from PIL import Image

root = Path(__file__).resolve().parent
lake = Image.open(root / 'assets/pinefall-lake.png').convert('RGBA')
output = BytesIO()
lake.save(output, 'WEBP', lossless=True, method=6)
assert Image.open(output).convert('RGBA').tobytes() == lake.tobytes()

html = (root / 'index.html').read_text(encoding='utf8')
scripts = ['session.js', 'game.js', 'art.js', 'lake.js', 'map.js', 'app.js']
tags = '\n  '.join(f'<script defer src="{name}"></script>' for name in scripts)
assert tags in html
html = html.replace(tags, '<script defer src="stillwater.js"></script>')
html = html.replace('pinefall-lake.png', 'pinefall-lake.webp')
html = html.replace('  <link rel="stylesheet" href="map.css">\n', '')
bundle = b'\n;\n'.join((root / name).read_bytes() for name in scripts)
with ZipFile('Stillwater-Explorer.zip', 'w', ZIP_DEFLATED, compresslevel=9) as archive:
    archive.writestr('index.html', html)
    archive.writestr('stillwater.js', bundle)
    archive.writestr('assets/pinefall-lake.webp', output.getvalue())
    html_css = b'\n'.join((root / name).read_bytes() for name in ('style.css', 'map.css'))
    archive.writestr('style.css', html_css)
    for name in ('assets/float.png', 'assets/glacier.webp', 'assets/emerald.webp'):
        archive.writestr(name, (root / name).read_bytes())
    archive.writestr('LICENSE.txt', (root.parent / 'LICENSE').read_bytes())
    archive.writestr('CREDITS.txt', (root / 'README.md').read_text(encoding='utf8')
                     .split('## Creation credits')[1].split('##')[0].strip() + '\n')
