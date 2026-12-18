# Yayın görselleri: ekran/ham-*.png -> yayin-gorsel/ (kapak 630x500, ikon 512, afiş 1280x640, ekran-1..4 1280x720)
# Kullanım: önce bash tools/kilitli.sh bash tools/sahneler.sh ; sonra python tools/yayin_gorsel.py
from PIL import Image, ImageDraw, ImageFont
import os

K = os.path.join(os.path.dirname(__file__), '..')
HAM = os.path.join(K, 'ekran')
OUT = os.path.join(K, 'yayin-gorsel')
os.makedirs(OUT, exist_ok=True)
GECE = (13, 20, 36)
KEMIK = (232, 225, 207)
KAN = (228, 87, 46)
SOLUK = (169, 165, 150)


def ham(n):
    return Image.open(os.path.join(HAM, 'ham-%s.png' % n)).convert('RGB')


def font(size):
    for f in ['C:/Windows/Fonts/consolab.ttf', 'C:/Windows/Fonts/courbd.ttf']:
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def title(img, x, y, size, sub=None, anchor='lm'):
    d = ImageDraw.Draw(img)
    f = font(size)
    d.text((x + size // 16 + 2, y + size // 16 + 2), 'TEK BALTA', font=f, fill=GECE, anchor=anchor)
    d.text((x, y), 'TEK BALTA', font=f, fill=KEMIK, anchor=anchor)
    l, t, r, b = d.textbbox((x, y), 'TEK BALTA', font=f, anchor=anchor)
    d.rectangle((l, b + size // 10, r, b + size // 10 + max(4, size // 14)), fill=KAN)
    if sub:
        fs = font(max(14, size // 4))
        d.text((l, b + size // 10 + size // 14 + size // 5), sub, font=fs, fill=SOLUK, anchor='lt')


src = ham('kapak')
# kapak 630x500: iki dövüşçü, ay; piksel oranı korunur (kırpma, ölçek yok)
kapak = src.crop((400, 90, 1030, 590))
title(kapak, 24, 60, 62, 'tek vuruş · savuşturma yok')
kapak.save(os.path.join(OUT, 'kapak.png'))

# ikon 512: baltasını kaldıran dövüşçü, 2 kat tam sayı büyütme
ik = src.crop((470, 290, 726, 546)).resize((512, 512), Image.NEAREST)
ImageDraw.Draw(ik).rectangle((0, 0, 511, 511), outline=KAN, width=8)
ik.save(os.path.join(OUT, 'ikon.png'))

# afiş 1280x640
af = src.crop((0, 40, 1280, 680))
lay = Image.new('RGBA', af.size, (0, 0, 0, 0))
ImageDraw.Draw(lay).rectangle((0, 0, 800, 150), fill=GECE + (190,))
af.paste(lay, (0, 0), lay)
title(af, 40, 60, 80, 'aynı ekranda 1\'e 1 balta düellosu · bota karşı ya da arkadaşınla')
af.save(os.path.join(OUT, 'afis.png'))

for i, n in enumerate(['oyun', 'olum', 'sis', 'son'], 1):
    ham(n).save(os.path.join(OUT, 'ekran-%d.png' % i))
print('yazildi:', sorted(os.listdir(OUT)))
