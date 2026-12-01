"""Draws the Fortress Focus icons as transparent PNGs (original, simple flat shapes).
Usage: python3 make_icons.py <out_dir>   -> <out_dir>/buildings/*.png (256px), <out_dir>/ui/*.png (64px)"""
import math, os, sys
from PIL import Image, ImageDraw

SS = 4  # supersampling for smooth edges

class Canvas:
    """Draws in a 0..100 coordinate space on a transparent square."""
    def __init__(self, px):
        self.px, self.k = px, px * SS / 100
        self.img = Image.new('RGBA', (px * SS, px * SS), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)
    def P(self, pts): return [(x * self.k, y * self.k) for x, y in pts]
    def poly(self, pts, fill): self.d.polygon(self.P(pts), fill=fill)
    def rect(self, x0, y0, x1, y1, fill, r=0):
        b = [x0 * self.k, y0 * self.k, x1 * self.k, y1 * self.k]
        (self.d.rounded_rectangle(b, radius=r * self.k, fill=fill) if r else self.d.rectangle(b, fill=fill))
    def circle(self, cx, cy, r, fill): self.d.ellipse([(cx - r) * self.k, (cy - r) * self.k, (cx + r) * self.k, (cy + r) * self.k], fill=fill)
    def line(self, pts, fill, w): self.d.line(self.P(pts), fill=fill, width=int(w * self.k), joint='curve')
    def arc(self, box, a0, a1, fill, w): self.d.arc([v * self.k for v in box], a0, a1, fill=fill, width=int(w * self.k))
    def save(self, path): self.img.resize((self.px, self.px), Image.LANCZOS).save(path)

# Palette: mid tones so icons read on both the dark and the light theme.
STONE, STONE_D, STONE_L = '#9a96b4', '#6f6b8c', '#bdb9d4'
WOOD, WOOD_D, WOOD_L = '#a8703c', '#7a4d26', '#c98f55'
ROOF, ROOF_D = '#b5473f', '#8a312c'
PURPLE, PURPLE_D = '#8b5cf6', '#5b3bb0'
GOLD, GOLD_D = '#ddb55f', '#b88a2e'
TEAL, TEAL_D = '#2fe0a8', '#1b9c78'
STEEL, STEEL_D = '#c4cad6', '#8590a6'
DARK = '#3a2f5a'

def crenels(c, x0, x1, y, h, n, fill):
    """Battlement teeth along the top of a wall."""
    w = (x1 - x0) / (2 * n - 1)
    for i in range(n):
        c.rect(x0 + 2 * i * w, y - h, x0 + (2 * i + 1) * w, y + 1, fill)

def keep(c):
    c.rect(20, 40, 80, 88, STONE, 2); c.rect(20, 40, 33, 88, STONE_D)
    crenels(c, 20, 80, 40, 9, 4, STONE)
    c.rect(36, 20, 64, 46, STONE_L, 2); crenels(c, 36, 64, 20, 8, 3, STONE_L)
    c.line([(50, 8), (50, 20)], WOOD_D, 1.6); c.poly([(50, 8), (62, 12), (50, 16)], ROOF)
    c.rect(42, 62, 58, 88, DARK); c.circle(50, 62, 8, DARK)
    c.rect(44, 26, 48, 36, DARK); c.rect(52, 26, 56, 36, DARK)

def housing(c):
    c.rect(22, 46, 78, 88, '#d9c8a5', 2); c.rect(22, 46, 32, 88, '#b9a67f')
    c.poly([(12, 50), (50, 16), (88, 50)], ROOF); c.poly([(12, 50), (50, 16), (50, 26), (24, 50)], ROOF_D)
    c.rect(64, 20, 74, 38, STONE_D)
    c.rect(42, 62, 58, 88, WOOD_D); c.circle(54, 76, 1.4, GOLD)
    c.rect(28, 56, 38, 66, '#8fd0ee'); c.rect(62, 56, 72, 66, '#8fd0ee')

def quarry(c):
    c.poly([(12, 88), (24, 56), (40, 44), (56, 58), (60, 88)], STONE); c.poly([(12, 88), (24, 56), (34, 62), (30, 88)], STONE_D)
    c.poly([(48, 88), (62, 64), (78, 56), (90, 70), (92, 88)], STONE_L); c.poly([(62, 64), (78, 56), (74, 70)], STONE)
    c.line([(60, 18), (84, 70)], WOOD, 4.5)
    c.arc((40, 6, 90, 50), 200, 330, STEEL, 6); c.arc((40, 6, 90, 50), 200, 330, STEEL_D, 2)
    c.poly([(40, 22), (44, 12), (50, 20)], STEEL); c.poly([(88, 24), (86, 14), (80, 18)], STEEL)

def lumber(c):
    c.rect(18, 50, 82, 88, WOOD, 2)
    for y in (58, 68, 78): c.line([(18, y), (82, y)], WOOD_D, 1.6)
    c.rect(18, 50, 28, 88, WOOD_D)
    c.poly([(10, 54), (50, 20), (90, 54)], '#6b8e4e'); c.poly([(10, 54), (50, 20), (50, 30), (22, 54)], '#4f6e37')
    c.rect(42, 64, 58, 88, DARK); c.rect(62, 58, 74, 70, '#8fd0ee')
    c.circle(90, 84, 7, WOOD_L); c.circle(90, 84, 3, WOOD_D)

def tower_base(c, x0, x1, top, fill=STONE, dark=STONE_D):
    c.rect(x0, top, x1, 90, fill); c.rect(x0, top, x0 + (x1 - x0) * 0.25, 90, dark)
    c.rect(x0 - 4, 86, x1 + 4, 92, dark, 1)

def wizard(c):
    tower_base(c, 34, 66, 40)
    c.rect(30, 38, 70, 46, STONE_L, 1)
    c.poly([(26, 40), (50, 4), (74, 40)], PURPLE); c.poly([(26, 40), (50, 4), (50, 40)], PURPLE_D)
    c.circle(50, 24, 4, GOLD)
    c.rect(45, 60, 55, 76, DARK); c.circle(50, 60, 5, DARK)
    c.circle(82, 30, 3, GOLD); c.circle(18, 22, 2.4, GOLD)

def archer(c):
    tower_base(c, 32, 68, 36)
    crenels(c, 30, 70, 36, 9, 3, STONE_L)
    c.rect(46, 50, 54, 70, DARK)
    c.arc((60, 8, 96, 56), 270, 450, WOOD_D, 3); c.line([(78, 8), (78, 56)], STEEL, 1)
    c.line([(60, 32), (96, 32)], WOOD_L, 2); c.poly([(96, 32), (90, 28), (90, 36)], STEEL)

def ballista(c):
    c.poly([(30, 90), (50, 60), (70, 90)], WOOD_D); c.rect(46, 52, 54, 90, WOOD)
    c.rect(22, 48, 78, 56, WOOD_L, 2)
    c.arc((6, 20, 56, 80), 270, 90, WOOD_D, 5); c.arc((44, 20, 94, 80), 90, 270, WOOD_D, 5)
    c.line([(18, 28), (50, 52), (82, 28)], STEEL, 1.4)
    c.line([(14, 52), (92, 52)], STEEL, 3); c.poly([(98, 52), (88, 46), (88, 58)], STEEL_D)

def crossbow(c):
    tower_base(c, 36, 64, 58)
    crenels(c, 34, 66, 58, 8, 3, STONE_L)
    c.rect(20, 28, 80, 36, WOOD, 2); c.rect(44, 36, 56, 52, WOOD_D)
    c.arc((10, 10, 50, 60), 270, 90, STEEL, 4); c.arc((50, 10, 90, 60), 90, 270, STEEL, 4)
    c.line([(12, 34), (88, 34)], STEEL_D, 1.4); c.line([(50, 34), (50, 16)], STEEL, 3)
    c.poly([(50, 8), (45, 18), (55, 18)], STEEL_D)

def tesla(c):
    c.poly([(36, 90), (44, 36), (56, 36), (64, 90)], STONE); c.poly([(36, 90), (44, 36), (50, 36), (50, 90)], STONE_D)
    c.rect(28, 86, 72, 94, STONE_D, 1)
    for y in (50, 64, 78): c.rect(38 + (y - 50) * -0.1, y, 62 - (y - 50) * -0.1, y + 3, GOLD)
    c.circle(50, 26, 15, TEAL); c.circle(50, 26, 15, TEAL); c.circle(46, 22, 5, '#bff8e4')
    c.poly([(54, 8), (42, 28), (51, 28), (45, 46), (62, 22), (52, 22)], '#ffe27a')
    c.line([(14, 18), (26, 24), (20, 32)], '#ffe27a', 2); c.line([(86, 18), (74, 24), (80, 32)], '#ffe27a', 2)

def study(c):
    c.poly([(8, 38), (50, 10), (92, 38)], STONE_L); c.poly([(8, 38), (50, 10), (50, 20), (22, 38)], STONE)
    c.rect(10, 38, 90, 46, STONE_L, 1)
    for x in (18, 34, 50, 66, 82): c.rect(x - 4, 46, x + 4, 82, '#e4e0f2', 1); c.rect(x - 4, 46, x - 1, 82, STEEL)
    c.rect(8, 82, 92, 92, STONE_D, 1)
    c.circle(50, 28, 5, PURPLE)

def brewery(c):
    c.rect(14, 38, 58, 90, WOOD, 8); c.rect(14, 38, 24, 90, WOOD_D, 6)
    for y in (48, 78): c.rect(13, y, 59, y + 5, STEEL_D)
    c.line([(36, 38), (36, 90)], WOOD_D, 1.2)
    c.rect(64, 50, 90, 90, '#e8c46a', 4); c.rect(64, 50, 90, 62, '#fff6d8', 3)
    c.arc((80, 56, 100, 82), 270, 90, STEEL, 4)
    c.circle(70, 44, 6, '#fff6d8'); c.circle(80, 42, 7, '#fff6d8'); c.circle(88, 46, 5, '#fff6d8')
    c.circle(26, 24, 3, TEAL); c.circle(36, 14, 2.4, TEAL); c.circle(44, 26, 2, TEAL)

BUILDINGS = dict(keep=keep, housing=housing, quarry=quarry, **{'lumber-hut': lumber}, **{'wizard-tower': wizard},
                 **{'archer-tower': archer}, ballista=ballista, **{'crossbow-tower': crossbow}, **{'tesla-tower': tesla},
                 **{'study-hall': study}, brewery=brewery)

# ---- UI icons ----
W = '#ffffff'  # white masks: the page recolors them with CSS (works in both themes)

def chevron(c): c.line([(36, 18), (66, 50), (36, 82)], W, 12)
def chevron_down(c): c.line([(18, 36), (50, 66), (82, 36)], W, 12)
def back(c): c.line([(86, 50), (16, 50)], W, 11); c.line([(44, 22), (16, 50), (44, 78)], W, 11)
def theme(c):
    c.circle(50, 50, 34, W); c.circle(64, 40, 28, (0, 0, 0, 0))
    c.d.ellipse([(64 - 28) * c.k, (40 - 28) * c.k, (64 + 28) * c.k, (40 + 28) * c.k], fill=(0, 0, 0, 0))
def logout(c):
    c.line([(46, 16), (16, 16), (16, 84), (46, 84)], W, 9); c.line([(36, 50), (86, 50)], W, 9); c.line([(66, 30), (86, 50), (66, 70)], W, 9)
def lock(c): c.rect(22, 44, 78, 90, W, 8); c.arc((32, 12, 68, 62), 180, 360, W, 9)
def upgrade(c): c.poly([(50, 12), (86, 52), (62, 52), (62, 88), (38, 88), (38, 52), (14, 52)], W)

def coins(c):
    c.circle(50, 54, 36, GOLD_D); c.circle(50, 48, 36, GOLD); c.circle(50, 48, 26, '#f1d58a'); c.rect(46, 34, 54, 62, GOLD_D, 2)
def knowledge(c):
    c.rect(14, 22, 48, 82, PURPLE, 4); c.rect(52, 22, 86, 82, '#a98cf8', 4); c.rect(47, 22, 53, 82, PURPLE_D)
    for y in (36, 48, 60): c.line([(20, y), (42, y)], '#e4daff', 2.2); c.line([(58, y), (80, y)], '#f1ebff', 2.2)
def stone(c):
    c.poly([(10, 82), (24, 40), (52, 28), (74, 44), (90, 82)], STONE); c.poly([(10, 82), (24, 40), (40, 52), (34, 82)], STONE_D)
    c.poly([(52, 28), (74, 44), (58, 52)], STONE_L)
def wood(c):
    c.rect(10, 56, 90, 80, WOOD, 12); c.circle(84, 68, 12, WOOD_L); c.circle(84, 68, 5, WOOD_D)
    c.rect(18, 30, 82, 54, WOOD_L, 12); c.circle(76, 42, 12, '#e0aa6e'); c.circle(76, 42, 5, WOOD)
def diamond(c):
    c.poly([(26, 20), (74, 20), (92, 42), (50, 90), (8, 42)], '#6dd6f5'); c.poly([(8, 42), (92, 42), (50, 90)], '#35a9d4')
    c.poly([(26, 20), (38, 42), (50, 20)], '#b7ecfb'); c.poly([(50, 20), (62, 42), (74, 20)], '#8fe0f8')
def logo(c):
    c.poly([(50, 6), (90, 20), (90, 54), (50, 94), (10, 54), (10, 20)], GOLD); c.poly([(50, 12), (84, 24), (84, 52), (50, 86), (16, 52), (16, 24)], DARK)
    c.rect(34, 40, 66, 66, STONE_L); crenels(c, 34, 66, 40, 7, 3, STONE_L); c.rect(45, 52, 55, 66, DARK)

UI = dict(chevron=chevron, **{'chevron-down': chevron_down}, back=back, theme=theme, logout=logout, lock=lock, upgrade=upgrade)
RES = dict(coins=coins, knowledge=knowledge, stone=stone, wood=wood, diamond=diamond, logo=logo)

out = sys.argv[1]
os.makedirs(f'{out}/buildings', exist_ok=True); os.makedirs(f'{out}/ui', exist_ok=True)
for name, fn in BUILDINGS.items():
    c = Canvas(256); fn(c); c.save(f'{out}/buildings/{name}.png')
for name, fn in {**UI, **RES}.items():
    c = Canvas(64); fn(c); c.save(f'{out}/ui/{name}.png')
print('ok', len(BUILDINGS), len(UI) + len(RES))
