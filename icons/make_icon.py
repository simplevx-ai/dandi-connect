"""단디 커넥트 아이콘 — 남색→민트 그라데이션 + 흰 고리 2개(연결) + 주황 점. 사용: python make_icon.py"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
C1, C2 = (30, 41, 99), (20, 184, 166)
ACC = (249, 115, 22)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def draw(S, maskable):
    g = Image.new('RGB', (64, 64))
    px = g.load()
    for y in range(64):
        for x in range(64):
            px[x, y] = lerp(C1, C2, (x + y) / 126)
    im = g.resize((S, S), Image.BICUBIC).convert('RGBA')
    d = ImageDraw.Draw(im)
    k = 0.70 if maskable else 1.0
    u = S * k / 100
    o = (S - S * k) / 2
    X = lambda v: o + v * u
    w = max(2, int(9 * u))
    d.rounded_rectangle([X(14), X(34), X(58), X(66)], radius=16 * u, outline=(255, 255, 255), width=w)
    d.rounded_rectangle([X(42), X(34), X(86), X(66)], radius=16 * u, outline=(255, 255, 255), width=w)
    d.ellipse([X(70), X(14), X(86), X(30)], fill=ACC)
    return im


for name, S, m in [('icon-192.png', 192, False), ('icon-512.png', 512, False), ('icon-maskable-512.png', 512, True)]:
    draw(S, m).save(os.path.join(HERE, name))
print('ok')
