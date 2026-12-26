"""PNG من build_models.py ← WebP شفاف في public/images: python pack.py SRC PUBLIC_DIR"""
import glob, os, sys
from PIL import Image
src, pub = sys.argv[1:3]
for d in ('brewers', 'notes'): os.makedirs(f'{pub}/images/{d}', exist_ok=True)
for f in glob.glob(src + '/*.png'):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA'); note = n.startswith('note-')
    # الظل (بكسل أسود شبه شفاف) يتلاشى كبيضوي حول القاعدة حتى لا تظهر حدود مستطيلة فوق لون البطاقة
    if not note:
        w, h = im.size; px = im.load(); cy = h * (.80 if h > w else .84); rx, ry = w * .47, h * (.19 if h > w else .15)
        for y in range(h):
            for x in range(w):
                r, g, b, al = px[x, y]
                if al and al < 240 and max(r, g, b) < 14:
                    d = ((x - w / 2) / rx) ** 2 + ((y - cy) / ry) ** 2; k = max(0., 1 - d); px[x, y] = (r, g, b, int(al * k * k * (3 - 2 * k)))
    im.save(f"{pub}/images/{'notes/' + n[5:] if note else 'brewers/' + n}.webp", quality=86, method=6, alpha_quality=92)
    if not note and im.height > im.width: im.resize((300, round(300 * im.height / im.width)), Image.LANCZOS).save(f"{pub}/images/brewers/{n}-sm.webp", quality=84, method=6)
