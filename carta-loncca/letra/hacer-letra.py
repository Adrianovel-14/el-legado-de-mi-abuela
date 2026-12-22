"""Letra del restaurante, dibujada a partir del azulejo de la calle Puente Bolognesi, Arequipa.
Las minúsculas son mayúsculas pequeñas, como en el letrero. Uso: python hacer-letra.py  (necesita fonttools, brotli, numpy y skia-pathops)
Cada trazo es una lista de puntos (x, y, ancho); el alto de la mayúscula es 700."""
import os
import numpy as np
import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString

H = 700
def asta(x, y0=0, y1=H, w=152, f=30, x1=None):
    x1 = x if x1 is None else x1; p = lambda t: x + (x1 - x) * t
    return [(p(t), y0 + (y1 - y0) * t, w + 2 * f * abs(2 * t - 1) ** 2.6) for t in (0, .12, .3, .5, .7, .88, 1)]
def brazo(x0, x1, y, w=56, fin=170, baja=0): s = 62 if x1 > x0 else 0; return [(x0 - s, y, w), (x0, y, w), (x0 + (x1 - x0) * .45, y, w), (x0 + (x1 - x0) * .75, y - baja * .4, w + (fin - w) * .32), (x1, y - baja, fin)]
def pierna(x0, x1, alto=215): return [(x0 - 62, 32, 66), (x0, 33, 68), (x0 + (x1 - x0) * .42, 36, 76), (x0 + (x1 - x0) * .72, 34 + alto * .15, 92), (x0 + (x1 - x0) * .9, alto * .61, 62), (x1, alto, 4)]
TOPE = H - 26
def panza(x, y0, y1, r, w=150): m = (y0 + y1) / 2; h = y1 - y0; return [(x - 62, y1 - 25, 52), (x, y1 - 25, 52), (x + (r - x) * .5, y1 - 30, 62), (r - w * .56, y1 - h * .24, w * .86), (r - w / 2, m, w), (r - w * .6, y0 + h * .22, w * .8), (x + (r - x) * .48, y0 + 30, 58), (x, y0 + 26, 50), (x - 40, y0 + 25, 50)]
def anillo(cx, rx, w=150, H0=-12, H1=H + 12):
    cy = (H0 + H1) / 2; ry = (H1 - H0) / 2; t = np.linspace(0, 2 * np.pi, 41)
    fuera = [(cx + rx * np.cos(a), cy + ry * np.sin(a)) for a in t]; ix, iy, g = rx - w, ry - 50, -.2
    dentro = [(cx + ix * np.cos(a) * np.cos(g) - iy * np.sin(a) * np.sin(g) * .55, cy + ix * np.cos(a) * np.sin(g) * .6 + iy * np.sin(a) * np.cos(g)) for a in t]
    return ('anillo', fuera, dentro)

L = {
 'I': (220, [asta(110)]),
 'L': (430, [asta(110), pierna(110, 462)]),
 'Ł': (430, [asta(110), pierna(110, 520, 118)]),  # la L que baja la pierna para que la vocal se siente encima
 'E': (440, [asta(110), brazo(110, 372, TOPE, fin=175, baja=26), brazo(110, 322, 372, 50, 150), pierna(110, 462)]),
 'F': (400, [asta(110), brazo(110, 385, TOPE, fin=190, baja=30), brazo(110, 325, 350, 52, 160)]),
 'T': (470, [asta(236), brazo(236, 440, TOPE, fin=185, baja=28), brazo(236, 28, TOPE, fin=185, baja=28)]),
 'H': (560, [asta(110), asta(450), [(110, 350, 60), (280, 368, 50), (450, 356, 60)]]),
 'N': (560, [asta(88, w=70, f=44), asta(476, w=70, f=44), [(74, 694, 190), (170, 520, 166), (280, 330, 164), (400, 130, 160), (492, -14, 90)]]),
 'M': (700, [asta(72, w=64, f=44, x1=104), asta(596, w=140, f=36, x1=572), [(112, 672, 128), (180, 500, 150), (258, 310, 142), (330, 120, 50)], [(322, 118, 44), (400, 320, 56), (482, 530, 66), (560, 668, 90)]]),
 'A': (540, [[(52, 0, 150), (92, 90, 80), (150, 270, 58), (220, 500, 56), (272, 690, 60)], [(196, 690, 100), (262, 560, 150), (330, 350, 150), (396, 150, 152), (438, 0, 236)], [(118, 176, 40), (220, 214, 54), (350, 246, 50)]]),
 'V': (530, [[(92, 700, 236), (140, 550, 152), (200, 350, 148), (262, 140, 130), (298, -8, 50)], [(284, -8, 44), (340, 190, 56), (402, 430, 60), (446, 610, 82), (470, 700, 156)]]),
 'W': (780, [[(92, 700, 226), (134, 550, 144), (184, 350, 138), (236, 140, 120), (268, -8, 48)], [(256, -8, 42), (302, 190, 54), (356, 430, 60), (396, 640, 74)], [(352, 690, 150), (396, 540, 142), (440, 350, 138), (492, 140, 120), (524, -8, 48)], [(512, -8, 42), (572, 190, 54), (640, 430, 58), (690, 610, 80), (716, 700, 150)]]),
 'U': (540, [[(110, 700, 212), (110, 610, 158), (108, 430, 140), (116, 230, 144), (170, 84, 122), (274, 26, 66), (370, 74, 54), (424, 170, 50)], asta(448, w=72, f=42)]),
 'Y': (510, [asta(250, 0, 360), [(84, 700, 216), (130, 590, 146), (186, 460, 140), (250, 320, 120)], [(262, 320, 70), (330, 470, 58), (396, 610, 72), (432, 700, 150)]]),
 'X': (530, [[(92, 700, 226), (160, 560, 152), (264, 350, 150), (368, 140, 152), (436, 0, 226)], [(438, 700, 150), (386, 590, 72), (264, 350, 56), (138, 110, 70), (84, 0, 150)]]),
 'K': (560, [asta(110), [(150, 330, 40), (260, 440, 54), (370, 580, 70), (438, 700, 156)], [(214, 420, 60), (300, 300, 146), (392, 140, 140), (480, 34, 96), (590, 26, 4)]]),
 'Z': (480, [brazo(330, 40, TOPE, fin=185, baja=26), [(60, TOPE, 54), (260, TOPE, 54), (420, TOPE + 4, 46)], [(372, 690, 128), (300, 530, 150), (200, 330, 154), (110, 140, 150), (74, 8, 120)], pierna(60, 480, 230)]),
 'O': (570, [anillo(285, 262)]),
 'Q': (570, [anillo(285, 262), [(250, 120, 20), (330, 30, 110), (440, -70, 100), (600, -110, 4)]]),
 'D': (560, [asta(110), [(48, H - 25, 52), (110, H - 25, 52), (240, H - 30, 64), (386, 584, 122), (452, 360, 154), (392, 130, 126), (240, 32, 64), (110, 26, 52), (48, 25, 52)]]),
 'P': (490, [asta(110), panza(110, 278, H, 470)]),
 'B': (530, [asta(110), panza(110, 344, H, 446, 140), panza(110, 0, 402, 500, 156)]),
 'R': (550, [asta(110), panza(110, 316, H, 464), [(214, 350, 40), (292, 268, 140), (370, 130, 142), (456, 22, 100), (586, 26, 4)]]),
 'C': (500, [[(438, 566, 200), (384, 634, 106), (290, 674, 56), (172, 604, 126), (102, 380, 156), (148, 140, 138), (272, 30, 74), (390, 66, 56), (492, 176, 4)]]),
 'G': (560, [[(446, 574, 196), (390, 638, 104), (292, 674, 56), (172, 604, 126), (102, 380, 156), (146, 140, 138), (266, 30, 72), (370, 44, 58), (446, 104, 60)], asta(452, 10, 330, 128, 34)]),
 'S': (450, [[(392, 584, 178), (344, 646, 96), (246, 670, 58), (136, 622, 104), (112, 506, 124), (212, 392, 148), (334, 282, 146), (354, 140, 116), (246, 38, 70), (120, 34, 84), (-6, -26, 4)]]),
 'J': (330, [[(182, 700, 212), (182, 610, 158), (182, 430, 140), (180, 200, 140), (140, 20, 104), (50, -78, 54), (-56, -92, 4)]]),
 ',': (190, [[(96, 70, 130), (104, 6, 104), (60, -110, 8)]]),
 '.': (190, [[(95, 132, 60), (95, 100, 118), (95, 40, 126), (95, 0, 74)]]),
 '-': (320, [[(40, 300, 96), (160, 300, 64), (280, 312, 100)]]),
}
AGUDO = [(-34, H + 52, 26), (20, H + 112, 74), (74, H + 186, 104)]
VIRGULILLA = [(-130, H + 70, 8), (-70, H + 132, 60), (0, H + 112, 74), (70, H + 88, 60), (134, H + 156, 8)]
DIERESIS = [[(-80, H + 60, 70), (-80, H + 100, 100), (-80, H + 140, 70)], [(80, H + 60, 70), (80, H + 100, 100), (80, H + 140, 70)]]
CENTRO = {'A': 236, 'E': 220, 'I': 110, 'O': 285, 'U': 280, 'N': 280}
CON = {**{a: (b, [AGUDO]) for a, b in zip('ÁÉÍÓÚ', 'AEIOU')}, 'Ñ': ('N', [VIRGULILLA]), 'Ü': ('U', DIERESIS)}
for a, (b, m) in CON.items(): L[a] = (L[b][0], L[b][1] + [[(x + CENTRO[b], y, w) for x, y, w in t] for t in m])

def curva(P, n):
    """Pasa una curva suave por los puntos (natural, por largo de cuerda)."""
    P = np.array(P, float); d = np.hypot(*np.diff(P[:, :2], axis=0).T); u = np.r_[0, np.cumsum(np.maximum(d, 1) ** .6)]; u /= u[-1]; k = len(P); h = np.diff(u)
    A = np.zeros((k, k)); B = np.zeros((k, 3)); A[0, 0] = A[-1, -1] = 1
    for i in range(1, k - 1): A[i, i - 1:i + 2] = h[i - 1], 2 * (h[i - 1] + h[i]), h[i]; B[i] = 6 * ((P[i + 1] - P[i]) / h[i] - (P[i] - P[i - 1]) / h[i - 1])
    M = np.linalg.solve(A, B); t = np.linspace(0, 1, n); j = np.clip(np.searchsorted(u, t, 'right') - 1, 0, k - 2); a = (u[j + 1] - t)[:, None]; b = (t - u[j])[:, None]; g = h[j][:, None]
    return M[j] * a**3 / (6 * g) + M[j + 1] * b**3 / (6 * g) + (P[j] / g - M[j] * g / 6) * a + (P[j + 1] / g - M[j + 1] * g / 6) * b
def pulso(Q, s):
    """Pulso de la mano: el contorno se desvía apenas, distinto en cada letra."""
    x, y = Q[:, 0], Q[:, 1]; return Q + np.c_[4.5 * np.sin(y / 88 + s) + 1.3 * np.sin(y / 37 + 2 * s), 3.5 * np.sin(x / 80 + 1.7 * s) + 1.2 * np.sin(x / 41 + s)]
def lados(trazo, kx, ky, kw, s):
    C = curva([(x * kx, y * ky, w * kw) for x, y, w in trazo], 161); T = np.gradient(C[:, :2], axis=0); T /= np.hypot(*T.T)[:, None]; N = np.c_[-T[:, 1], T[:, 0]]; w = np.maximum(C[:, 2:], 3) / 2
    return pulso(C[:, :2] + N * w, s), pulso(C[:, :2] - N * w, s)
def suave(Q, m):
    """Puntos de la curva con sus tangentes, para guardar pocos nodos."""
    i = np.linspace(0, len(Q) - 1, m).round().astype(int); G = np.gradient(Q, axis=0); return [(Q[a] + G[a] * (b - a) / 3, Q[b] - G[b] * (b - a) / 3, Q[b]) for a, b in zip(i, i[1:])]
area = lambda Q: np.sum(Q[:, 0] * np.roll(Q[:, 1], -1) - Q[:, 1] * np.roll(Q[:, 0], -1))

CORTE = 'AVWXYKMN'  # letras de trazo inclinado: los pies y las cabezas se cortan planos, como en el azulejo
def alarga(t):
    t = list(t)
    for i, j in ((0, 1), (-1, -2)):
        (x, y, w), (x2, y2, w2) = t[i], t[j]; d = np.hypot(x - x2, y - y2)
        if w > 30 and (y > 640 or y < 30) and abs(y - y2) > abs(x - x2) * .7: n = (x + (x - x2) / d * 70, y + (y - y2) / d * 70, w + 30); t.insert(0 if i == 0 else len(t), n)
    return t
def glifo(c, kx=1, ky=1, kw=1, sube=0):
    ancho, trazos = L[c]; s = (ord(c) * 1.37) % 6.28; caminos = []; perfil = []
    for k, t in enumerate(trazos):
        if c in CORTE and t[0] != 'anillo': t = alarga(t)
        if t[0] == 'anillo':
            for Q, giro in ((np.array(t[1]), 1), (np.array(t[2]), -1)):
                Q = Q * [kx, ky]
                if giro < 0: m = Q.mean(0); r = (np.ptp(Q[:, 0]) + 2 * 150 * kx - 2 * 150 * kw) / np.ptp(Q[:, 0]); Q = (Q - m) * [r, 1] + m
                Q = pulso(curva(np.c_[np.vstack([Q[-4:-1], Q, Q[1:4]]), np.zeros(len(Q) + 6)], 201)[:, :2], s)
                P = np.array([Q[int(i)] for i in np.linspace(14, 186, 25)])[:-1]; n = len(P); P = P if (area(P) > 0) == (giro > 0) else P[::-1]
                G = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) / 2; caminos.append((P[0], [(P[i] + G[i] / 3, P[(i + 1) % n] - G[(i + 1) % n] / 3, P[(i + 1) % n]) for i in range(n)])); perfil.append(P) if giro > 0 else None
            continue
        A, B = lados(t, kx, ky, kw, s)
        if area(np.vstack([A, B[::-1]])) < 0: A, B = B, A
        m = 2 * len(t) + 1; R = B[::-1]; ops = suave(A, m)
        def tapa(p, q, d):  # extremo apenas hundido, como el pincel
            v = q - p; l = np.hypot(*v); n = np.array([v[1], -v[0]]) / max(l, 1); h = n * d * min(1, l / 160); return (p + v * .3 + h, p + v * .7 + h, q)
        ops.append(tapa(A[-1], R[0], -11)); ops += suave(R, m); ops.append(tapa(R[-1], A[0], -11)); caminos.append((A[0], ops)); perfil += [A, B]
    mv = np.array([0, sube]); caminos = [(p + mv, [tuple(q + mv for q in o) for o in ops]) for p, ops in caminos]
    P = np.vstack(perfil) + mv; corte = None
    if c in CORTE: v = 5 * np.sin(s * 3); corte = (sube - 2, sube + H * ky, v); P = P[(P[:, 1] > corte[0] - 4) & (P[:, 1] < corte[1] + 4)]
    return ancho * kx, caminos, P, corte

NOM = {',': 'comma', '.': 'period', '-': 'hyphen'}; nom = lambda c: NOM.get(c, 'u%04X' % ord(c)); G = {}; MAPA = {}
for c in L:
    if c == 'Ł': G['L.baja'] = glifo(c); continue
    G[nom(c)] = glifo(c, 1.05); MAPA[ord(c)] = nom(c)
    if c.isalpha(): b = c.lower(); G[nom(b)] = glifo(c, .88, .765, .86); MAPA[ord(b)] = nom(b)
    if c in 'AEOÁÉÓ': G[nom(b) + '.alta'] = glifo(c, .84, .7, .82, 210)

# espacio entre letras: se mide el hueco real entre un par y se lleva a un valor parejo
BANDAS = np.arange(-60, 720, 26)
def borde(P, der):
    r = np.full(len(BANDAS), np.nan)
    for i, y in enumerate(BANDAS):
        z = P[np.abs(P[:, 1] - y) < 24, 0]
        if len(z): r[i] = z.max() if der else z.min()
    return r
for n, (a, cam, P, corte) in list(G.items()):
    izq = P[:, 0].min(); der = P[:, 0].max(); d = 14 - izq; G[n] = (der - izq + 28, [(p + [d, 0], [tuple(q + np.array([d, 0]) for q in o) for o in ops]) for p, ops in cam], P + [d, 0], corte)
DER = {n: borde(g[2], 1) for n, g in G.items()}; IZQ = {n: borde(g[2], 0) for n, g in G.items()}
def ajuste(a, b):
    h = G[a][0] - DER[a] + IZQ[b]; ok = ~np.isnan(h)
    if ok.sum() < 3: return 0
    h = h[ok]; c = np.minimum(h, h.min() + 150); return int(round(np.clip(max(74 - c.mean(), 32 - h.min()), -210, 50)))
letras = [n for n in G if n.startswith('u') or n == 'L.baja']; may = [nom(c) for c in L if c.isalpha() and c != 'Ł']; voc = [nom(c) for c in 'aeoáéó']; mi = [nom(c.lower()) for c in L if c.isalpha() and c != 'Ł']
pares = []
for a in letras:
    for b in letras + ['comma', 'period']:
        if b == 'L.baja' or a.endswith('.alta') and b in may or b.endswith('.alta') != (a == 'L.baja'): continue
        k = ajuste(a, b) if not b.endswith('.alta') else round(236 - G[a][0])  # la vocal va sobre la pierna de la L
        if abs(k) > 3: pares.append(f'pos {a} {b} {k};')
fea = f"""languagesystem DFLT dflt; languagesystem latn dflt;
feature calt {{
 lookup baja {{ sub {nom('L')}' [{' '.join(voc)}] [{' '.join(mi)}] by L.baja; }} baja;
 lookup alta {{ sub L.baja [{' '.join(voc)}]' by [{' '.join(m + '.alta' for m in voc)}]; }} alta;
}} calt;
feature kern {{ {' '.join(pares)} }} kern;"""

orden = ['.notdef', 'space'] + list(G); fb = FontBuilder(1000, isTTF=False); fb.setupGlyphOrder(orden); fb.setupCharacterMap({32: 'space', 160: 'space', **MAPA}); CS = {}; met = {}
for n in orden:
    if n in G: a, cam, _, corte = G[n]
    else: a, cam, corte = 200, [], None
    pen = T2CharStringPen(a, None)
    trazo = pathops.Path(); lapiz = trazo.getPen()
    for p, ops in cam: lapiz.moveTo(tuple(p)); [lapiz.curveTo(*(tuple(q) for q in o)) for o in ops]; lapiz.closePath()
    trazo.simplify(fix_winding=True)
    if corte:
        y0, y1, v = corte; caja = pathops.Path(); q = caja.getPen(); q.moveTo((-400, y0 - v)); q.curveTo((200, y0 + v), (400, y0 - v), (1200, y0 + v)); q.lineTo((1200, y1 - v)); q.curveTo((400, y1 + v), (200, y1 - v), (-400, y1 + v)); q.closePath()
        trazo = pathops.op(trazo, caja, pathops.PathOp.INTERSECTION, fix_winding=True)
    trazo.draw(pen)
    CS[n] = pen.getCharString(); met[n] = (int(round(a)), 0)
fb.setupCFF('LegadoAzulejo-Regular', {'FullName': 'Legado Azulejo'}, CS, {}); fb.setupHorizontalMetrics(met); fb.setupHorizontalHeader(ascent=900, descent=-200)
fb.setupNameTable({'familyName': 'Legado Azulejo', 'styleName': 'Regular', 'fullName': 'Legado Azulejo', 'psName': 'LegadoAzulejo-Regular', 'version': 'Version 1.0'}); fb.setupOS2(sTypoAscender=900, sTypoDescender=-200, usWinAscent=950, usWinDescent=220, sCapHeight=700, sxHeight=536); fb.setupPost()
addOpenTypeFeaturesFromString(fb.font, fea); fb.font.flavor = 'woff2'; fin = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'legado-azulejo.woff2'); fb.save(fin); print(len(G), 'letras,', len(pares), 'pares,', os.path.getsize(fin) // 1024, 'KB')
