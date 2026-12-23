# Sizes the BUY app's photos for a phone (it shows them at most 412 px wide, twice that on sharp screens).
# usage: python images.py <folder>
import sys
from pathlib import Path
from PIL import Image

LARGEST = 760
SMALL = {'logo-m17.png': 120}  # shown as an icon

for f in Path(sys.argv[1]).rglob('*'):
    if f.suffix not in ('.jpg', '.png') or f.stat().st_size < 40_000:
        continue
    im = Image.open(f)
    im.thumbnail((SMALL.get(f.name, LARGEST),) * 2, Image.LANCZOS)
    small = f.with_suffix('.tmp')
    if f.suffix == '.jpg':
        im.convert('RGB').save(small, 'JPEG', quality=78, optimize=True, progressive=True)
    else:
        im.convert('RGBA').quantize(256, method=Image.Quantize.FASTOCTREE).save(small, 'PNG', optimize=True)
    small.replace(f) if small.stat().st_size < f.stat().st_size else small.unlink()
