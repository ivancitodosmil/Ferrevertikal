"""Un modelo por tipo de producto. Cada función recibe el color (o None) y construye la escena; el frente mira a -Y."""
from lib import *
from lib import _new
MOD = {}
def reg(nombre, col=False, **cam):
    def d(f): MOD[nombre] = (f, col, cam); return f
    return d
H = pi / 2
NEG = lambda r=.45: PLA('negro', r)
def rollo_alambre(R, g, n, m, r, loc):
    """Rollo de n vueltas de alambre de radio r, repartidas dentro de un haz de grosor g."""
    import random as rn; rn.seed(7)
    for _i in range(n):
        a, d = rn.uniform(0, 2 * pi), g * rn.random() ** .5
        torus(R + d * cos(a), r, (loc[0] + rn.uniform(-.02, .02), loc[1] + rn.uniform(-.02, .02), loc[2] + d * sin(a)), m, (rn.uniform(-.03, .03), rn.uniform(-.03, .03), 0))

# ───────── pinturas ─────────
def lata(r, h, c, asa=True):
    lathe([(0, 0), (r - .03, 0), (r, .03), (r, .06), (r - .03, .09), (r - .03, h - .11), (r, h - .08), (r, h - .02), (r - .05, h), (r - .09, h - .07), (r - .16, h - .07), (r - .18, h - .02), (0, h - .02)], ZINC())
    lathe([(r - .025, .12), (r - .018, .12), (r - .018, h - .14), (r - .025, h - .14)], PLA('blanco', .3)); lathe([(r - .02, h * .26), (r - .01, h * .26), (r - .01, h * .7), (r - .02, h * .7)], mat('banda', c or 'azul', 0, .3, coat=.3))
    if asa: tube([(-r, 0, h * .81), (-r - .1, -.58 * r, h * .56), (-.35 * r, -1.33 * r, h * .32), (.35 * r, -1.33 * r, h * .32), (r + .1, -.58 * r, h * .56), (r, 0, h * .81)], .018, ZINC()); [cyl(.09, .08, (x * r, 0, h * .81), ZINC(), rot=(0, H, 0)) for x in (-1, 1)]
reg('galon-pintura', True, el=14)(lambda c: lata(.86, 1.97, c))
@reg('tarro-pintura', True, el=16)
def _(c): lata(.62, 1.35, c, False)
@reg('caneca', True, el=14)
def _(c):
    m = PLA('blanco', .4); lathe([(0, 0), (.86, 0), (.9, .04), (1.03, 1.75), (1.09, 1.78), (1.09, 1.88), (1.04, 1.9), (1.05, 2.1), (1.12, 2.13), (1.12, 2.3), (1.05, 2.32), (.98, 2.27), (0, 2.27)], m, bv=.01); lathe([(.925, .45), (.935, .45), (.985, 1.35), (.975, 1.35)], mat('banda', c or 'azul', 0, .35, coat=.2))
    tube([(-1.08, 0, 1.83), (-1.2, -.7, 1.3), (-.4, -1.42, .85), (.4, -1.42, .85), (1.2, -.7, 1.3), (1.08, 0, 1.83)], .022, ZINC()); cyl(.06, .5, (0, -1.38, .84), PLA('blanco'), rot=(0, H, 0))
@reg('spray', True, el=10)
def _(c):
    c = c or 'rojo'
    def g(c):
        lathe([(0, 0), (.3, 0), (.33, .03), (.33, .06), (.315, .08), (.315, 1.5)], ZINC()); lathe([(.318, .1), (.322, .1), (.322, 1.48), (.318, 1.48)], mat('b', c, 0, .25, coat=.5)); lathe([(.323, .45), (.325, .45), (.325, 1.05), (.323, 1.05)], PLA('blanco', .3)); lathe(sm([(.33, 1.5), (.3, 1.56), (.22, 1.65), (.17, 1.7), (.17, 1.74)]), ZINC())
    grupo(lambda: (g(c), lathe([(.33, 1.52), (.335, 1.55), (.31, 2.02), (.28, 2.05), (0, 2.05)], PLA(c, .3))), (-.45, 0, 0)); grupo(lambda: (g(c), cyl(.1, .16, (0, 0, 1.82), PLA('blanco'), .03), cyl(.02, .02, (0, -.1, 1.83), NEG(), rot=(H, 0, 0))), (.4, -.25, 0)); lathe([(.31, 0), (.335, 0), (.31, .5), (.28, .53), (0, .53)], PLA(c, .3), (1.15, .15, 0))
@reg('brocha', True, el=40, az=-20)
def _(c):
    def g(w):
        extr([[(-.09, 0), (.09, 0), (.13, .55), (.1, 1.0), (w * .9, 1.35), (w, 1.5), (-w, 1.5), (-w * .9, 1.35), (-.1, 1.0), (-.13, .55)]], .16, PINT(c or 'naranja', .25) if c else MADERA(), bv=.05); box((2 * w + .04, .5, .22), (0, 1.7, 0), ZINC(), .03)
        random.seed(2)
        for i in range(int(700 * w)): x = random.uniform(-w, w); z = random.uniform(-.09, .09); tube([(x, 1.9, z), (x * 1.04, 2.4, z), (x * 1.05 + random.uniform(-.02, .02), 2.75 + random.uniform(-.05, .05), z * .6)], .008, mat('cerda', 'e8d8b4', 0, .6), res=1)
    grupo(lambda: g(.42), (0, 0, .12), (0, 0, -.35)); grupo(lambda: g(.25), (1.25, .1, .12), (0, 0, .1), .85)
@reg('rodillo', True, el=30)
def _(c):
    cyl(.27, 1.7, (0, 0, .27), mat('felpa', c or 'blanco', 0, .95, bump=(40, 1.)), .06, (0, H, 0)); tube([(.8, 0, .27), (1.1, 0, .27), (1.12, -.1, .27), (1.1, -.6, .27), (.1, -.75, .27), (0, -.85, .27), (0, -1.4, .27)], .03, ZINC()); lathe(sm([(0, 0), (.08, .0), (.1, .1), (.09, .5), (.12, .8), (.1, 1.05), (0, 1.1)]), PLA('naranja'), (0, -1.3, .27), (H, 0, 0))
@reg('lija', el=35)
def _(c):
    for i, (co, a) in enumerate((('8a3b22', -.25), ('3a3b3f', .05), ('b98a4a', .35))): box((1.5, 1.9, .015), (i * .55, i * .12, .02 + i * .03), mat('l' + co, co, 0, .95, bump=(140, .9)), .0, (0, 0, a))
@reg('pigmento', True, el=20)
def _(c):
    funda(c or 'rojo-oxido', 1, 1.3, .5); lathe(sm([(0, .28), (.15, .24), (.4, .08), (.6, 0)]), mat('polvo', c or 'rojo-oxido', 0, 1, bump=(30, .5)), (1.15, -.35, 0))
def funda(c, w, h, d, et=None):
    """Bolsa o saco lleno: caja subdividida e inflada."""
    o = box((w, d, h), (0, 0, h / 2), mat('funda' + str(c), c, 0, .55, bump=(5, .35)), 0); s = o.modifiers.new('s', 'SUBSURF'); s.subdivision_type = 'SIMPLE'; s.levels = s.render_levels = 5; k = o.modifiers.new('c', 'CAST'); k.factor = .22; k.size = max(w, h) * .55; t = bpy.data.textures.new('n', 'CLOUDS'); t.noise_scale = .45; q = o.modifiers.new('d', 'DISPLACE'); q.texture = t; q.strength = .06
    return o
# ───────── cemento y químicos ─────────
@reg('saco-cemento', True, el=16)
def _(c):
    def g(r):
        o = box((1.35, .42, 2.), (0, 0, 1.), mat('papel', 'd9cdb4', 0, .85, bump=(6, .3)), .1, seg=5); s = o.modifiers.new('s', 'SUBSURF'); s.subdivision_type = 'SIMPLE'; s.levels = s.render_levels = 4; t = bpy.data.textures.new('n', 'CLOUDS'); t.noise_scale = .5; q = o.modifiers.new('d', 'DISPLACE'); q.texture = t; q.strength = .07
        for z, h, k in ((1.45, .42, c or 'azul'), (.45, .16, 'naranja')): box((1.37, .47, h), (0, 0, z), mat('imp' + k, k, 0, .7), .1, seg=5)
    grupo(lambda: g(0), (-.5, 0, 0), (0, 0, .1)); grupo(lambda: g(1), (1.05, .35, 0), (0, 0, -.2))
@reg('funda-porcelana', True, el=16)
def _(c): funda('blanco', 1.1, 1.6, .5); box((.92, .52, .62), (0, -.02, .8), mat('et', c or 'gris', 0, .4), .08); box((1.0, .05, .14), (0, 0, 1.62), PLA('blanco'), .02); lathe(sm([(0, .25), (.2, .2), (.45, .06), (.65, 0)]), mat('polvo', c or 'gris', 0, 1, bump=(30, .4)), (1.2, -.3, 0))
@reg('galon-quimico', True, el=14)
def _(c):
    o = extr([rrect(1.3, .8, .2)], 1.45, PLA(c or 'blanco', .4), (0, 0, .73), bv=.1); tube([(-.45, 0, 1.4), (-.45, 0, 1.78), (-.1, 0, 1.85), (.18, 0, 1.78), (.25, 0, 1.4)], .1, PLA(c or 'blanco', .4)); cyl(.2, .2, (.42, 0, 1.52), PLA(c or 'blanco', .4)); lathe([(0, 0), (.23, 0), (.23, .22), (.2, .25), (0, .25)], PLA('rojo' if c != 'rojo' else 'negro'), (.42, 0, 1.6), n=28); box((.95, .02, .85), (0, -.405, .72), mat('et', 'azul' if c != 'azul' else 'amarillo', 0, .35), .005); box((.95, .02, .3), (0, -.41, .82), PLA('blanco'), .004)
@reg('rollo-chova', el=25)
def _(c):
    m = mat('asf', '2a2b2e', 0, .75, bump=(60, .6)); f = mat('foil', 'b9bdc2', 1, .3, bump=(14, .2)); esp(.12, .5, 5, 2., m, (0, 0, .5), (0, H, 0)); box((2., 1.5, .03), (0, -1.0, .03), f, .005)
def esp(r0, r1, vueltas, ancho, m, loc=(0, 0, 0), rot=(0, 0, 0), e=None):
    """Material enrollado en espiral."""
    e = e or (r1 - r0) / vueltas * .8; N = vueltas * 48; P = [((r0 + (r1 - r0) * i / N) * cos(tau * i / 48), (r0 + (r1 - r0) * i / N) * sin(tau * i / 48)) for i in range(N + 1)]; Q = [(x * (1 - e / math.hypot(x, y)), y * (1 - e / math.hypot(x, y))) for x, y in P]; return extr([P + Q[::-1]], ancho, m, loc, rot, bv=min(.01, e / 4))
# ───────── adhesivos ─────────
@reg('cartucho-silicon', True, el=12)
def _(c):
    def g(k): lathe([(0, 0), (.24, 0), (.26, .02), (.26, 1.95), (.24, 2.), (.1, 2.03), (.1, 2.18), (0, 2.18)], PLA('blanco', .3)); lathe([(.262, .15), (.266, .15), (.266, 1.8), (.262, 1.8)], mat('e', k, 0, .3, coat=.3)); lathe([(.267, .8), (.269, .8), (.269, 1.35), (.267, 1.35)], PLA('blanco', .3)); lathe([(0, 2.15), (.13, 2.15), (.13, 2.28), (.08, 2.3), (.035, 2.95), (0, 2.95)], PLA('blanco', .4))
    grupo(lambda: g('azul'), (-.4, 0, 0)); grupo(lambda: g({'blanco': 'gris'}.get(c, c) or 'rojo'), (.35, -.2, 0))
@reg('cinta', True, el=32)
def _(c):
    m = mat('c', c or 'blanco', 0, .35, coat=.3, bump=((2, 2, 90), .05)); k = mat('carton', 'c9a877', 0, .8)
    grupo(lambda: (pipe(.75, .22, .45, m=m), pipe(.53, .05, .46, m=k)), (0, 0, .23)); grupo(lambda: (pipe(.75, .22, .45, m=m), pipe(.53, .05, .46, m=k)), (.95, .55, .73), (H - .08, 0, .5))
@reg('cinta-peligro', el=28)
def _(c):
    pipe(.7, .4, 1.1, (0, 0, .7), PLA('amarillo'), rot=(0, H, 0), bv=.02); pipe(.3, .05, 1.12, (0, 0, .7), mat('carton', 'c9a877', 0, .8), rot=(0, H, 0)); box((1.1, 2., .015), (0, -1., .02), PLA('amarillo'), 0)
    for i in range(6): extr([[(-.55, 0), (-.3, 0), (.55, .45), (.55, .6)][:4]], .004, NEG(), (0, -2. + i * .34, .032), bv=.001)
@reg('frasco-pega', True, el=12)
def _(c): lathe([(0, 0), (.45, 0), (.48, .03), (.48, 1.2), *sm([(.48, 1.2), (.44, 1.32), (.28, 1.42), (.25, 1.5)]), (.25, 1.55)], PLA(c or 'blanco', .35)); lathe([(.482, .2), (.487, .2), (.487, 1.05), (.482, 1.05)], mat('e', 'rojo' if c != 'rojo' else 'amarillo', 0, .3, coat=.3)); lathe([(.488, .5), (.49, .5), (.49, .78), (.488, .78)], PLA('blanco')); lathe([(0, 1.5), (.29, 1.5), (.29, 1.82), (.26, 1.85), (0, 1.85)], NEG(), n=36)
@reg('tubo-pega', True, el=30)
def _(c):
    E = lambda a, b: [(a * cos(t), b * sin(t)) for t in [tau * i / 48 for i in range(48)]]
    def g(k): m = mat('t', k, .3, .3, coat=.4); loft([(E(.24, .24), 0), (E(.24, .24), .35)], m); loft([(E(.242, .242), .35), (E(.26, .16), 1.0)], PLA('blanco')); loft([(E(.26, .16), 1.0), (E(.28, .025), 1.45)], m); box((.57, .06, .12), (0, 0, 1.47), ZINC(), .01); lathe([(0, 0), (.13, 0), (.1, -.35), (0, -.35)], NEG(), n=24)
    grupo(lambda: g(c or 'amarillo'), (0, 0, .25), (H, 0, .5)); grupo(lambda: g('rojo'), (.8, .3, .25), (H, 0, .75))
# ───────── tornillería ─────────
def t_hex(L=1.5, punta=True, arand=True, m=None):
    m = m or ZINC(); rosca(.1, L, .13, m, (0, 0, .25), prof=.3)
    if punta: extr([[(-.07, .3), (.07, .3), (.07, .12), (0, 0), (-.07, .12)]], .05, m, (0, 0, 0), (H, 0, 0))
    if arand: cyl(.29, .05, (0, 0, L + .28), m); torus(.2, .04, (0, 0, L + .24), GOMA())
    lathe([(0, 0), (.2, 0), (.2, .18), (.17, .2), (0, .2)], m, (0, 0, L + .3), n=6, bv=.012)
def cuatro(f, z=.24, h=None, sep=1.): grupo(f, (0, 0, z), (H, 0, .5)); grupo(f, (.8 * sep, .1, z), (H, 0, .9)); grupo(f, (-.75 * sep, -.35, z), (H, 0, -.2)); (h is not None) and grupo(f, (.45 * sep, -1.0, h), (0, 0, 0))
reg('tornillo-hex', el=32)(lambda c: cuatro(t_hex, .28, 0))
def t_ph(m, L=1.7, r=.1, R=.24):
    rosca(r, L, .12, m, prof=.35, punta=.35); lathe([(0, 0), (r * .8, 0), (r * .8, .02), (R, .2), (R, .24), (0, .26)], m, (0, 0, L - .02), n=40); n = mat('hueco', '15161a', .5, .7); [box((R * 1.15, .045, .02), (0, 0, L + .24), n, 0, (0, 0, a)) for a in (0, H)]
reg('tornillo', el=34)(lambda c: cuatro(lambda: t_ph(ZINC() if c != 'negro' else NEG()), .22, 0))
reg('tornillo-negro', el=34)(lambda c: cuatro(lambda: t_ph(mat('fosf', '1f2023', .7, .45)), .22, 0))
def tuerca(r=.32, h=.22, m=None, loc=(0, 0, 0), rot=(0, 0, 0)): return lathe([(r * .55, 0), (r * .92, 0), (r, .03), (r, h - .03), (r * .92, h), (r * .55, h), (r * .55, 0)], m or ZINC(), loc, rot, 6, .006)
def t_perno():
    m = ZINC(); rosca(.16, .9, .07, m, prof=.14); cyl(.155, .7, (0, 0, 1.25), m); lathe([(0, 0), (.3, 0), (.3, .19), (.26, .22), (0, .22)], m, (0, 0, 1.58), n=6, bv=.012); tuerca(.3, .22, m, (0, 0, .35))
reg('perno', el=32)(lambda c: (cuatro(t_perno, .27, None, 1.15), tuerca(loc=(.7, -1.1, 0)), pipe(.36, .18, .05, (-.1, -1.2, .03), ZINC())))
@reg('perno-coco', el=32)
def _(c):
    def g(): m = ZINC(); rosca(.15, 1.5, .08, m, prof=.14); lathe(sm([(.36, 0), (.33, .1), (.2, .2), (0, .24)]), m, (0, 0, 1.5)); lathe([(0, 0), (.36, 0)], m, (0, 0, 1.5)); box((.6, .05, .1), (0, 0, 1.72), mat('hueco', '202226', .6, .6), 0); tuerca(.28, .2, m, (0, 0, .3))
    cuatro(g, .36, None, 1.1); tuerca(.28, loc=(.7, -1.1, 0))
@reg('perno-expansion', el=32)
def _(c):
    def g(): m = ZINC(); rosca(.13, .5, .06, m, (0, 0, 1.4), prof=.14); lathe([(0, 0), (.2, 0), (.2, .12), (.13, .4), (.13, .5)], m); pipe(.2, .06, .95, (0, 0, .9), m); [box((.03, .42, .5), (0, 0, .7), mat('hueco', '2a2c30', .6, .6), 0, (0, 0, a)) for a in (0, H)]; pipe(.32, .17, .04, (0, 0, 1.42), m); tuerca(.27, .2, m, (0, 0, 1.46))
    cuatro(g, .28, 0)
@reg('clavo', True, el=36)
def _(c):
    m = mat('cl', '26282c', .8, .4) if c == 'negro' else ACERO(); random.seed(5)
    for i in range(13): a = random.uniform(0, tau); x, y = random.uniform(-.7, .7), random.uniform(-.5, .5); grupo(lambda: (lathe([(0, 0), (.04, .12), (.04, 1.6), (.12, 1.62), (.12, 1.66), (0, 1.67)], m, n=24)), (x, y, .12 + .035 * i), (H + .03, 0, a))
@reg('remache', el=32)
def _(c):
    def g(): a = mat('al', 'd5d8db', 1, .35); lathe([(0, 0), (.16, 0), (.16, .7), (.3, .72), (.28, .8), (.08, .84)], a); cyl(.055, 1.7, (0, 0, 1.4), ACERO(), .01); sph(.12, (0, 0, -.02), ACERO())
    cuatro(g, .27, None, 1.); grupo(g, (.5, -.9, .1), (0, 0, 0))
@reg('arandela', el=38)
def _(c): [pipe(R, R * .52, .07, p, ZINC(), .012, r) for R, p, r in ((.6, (0, 0, .035), (0, 0, 0)), (.6, (.55, .4, .1), (.06, -.05, 0)), (.42, (1.1, -.3, .035), (0, 0, 0)), (.42, (-.75, -.45, .035), (0, 0, 0)), (.3, (.45, -.75, .035), (0, 0, 0)), (.6, (-.45, .65, .57), (H - .35, 0, .4)))]
@reg('taco', el=32)
def _(c):
    cs = ['gris', 'rojo', 'verde', 'amarillo', 'gris']; random.seed(1)
    for i, (x, y, a) in enumerate(((0, 0, .5), (.75, .2, 1.), (-.75, -.2, -.1), (.55, -.75, .3), (-.2, .8, 1.3))):
        def g(k=PLA(cs[i], .45)): pipe(.19, .07, .1, (0, 0, 1.25), k); [cyl(.19, .11, (0, 0, .2 + .16 * j), k, r2=.15, n=32) for j in range(7)]; [box((.1, .02, .5), (0, s * .2, .55), k, .005, (s * -.2, 0, 0)) for s in (1, -1)]; box((.42, .035, .9), (0, 0, .5), mat('h', '55585c', 0, .8), 0)
        grupo(g, (x, y, .2), (H, 0, a))
@reg('cancamo', True, el=30)
def _(c):
    m = metal_o(c, ZINC())
    def g(ab): rosca(.09, .95, .1, m, prof=.3, punta=.3); cyl(.085, .3, (0, 0, 1.08), m); cyl(.17, .04, (0, 0, 1.1), m); tube([(.0, 0, 1.2)] + [(.36 * sin(t) * 1, 0, 1.56 - .36 * cos(t)) for t in [tau * i / 24 * (.8 if ab else 1) for i in range(1, 25)]], .085, m, suave=False)
    grupo(lambda: g(0), (0, 0, .13), (H, 0, .4)); grupo(lambda: g(1), (.95, .1, .13), (H, 0, .8)); grupo(lambda: g(0), (-.95, -.2, .13), (H, 0, -.1))
@reg('gancho', True, el=34)
def _(c):
    m = metal_o(c, ZINC())
    def g(): tube([(0, 0, 0), (0, 0, 1.9), (0, 0, 2.2), (.25, 0, 2.55), (.6, 0, 2.3), (.6, 0, 1.95)], .08, m); rosca(.095, .8, .08, m, prof=.2); tuerca(.2, .15, m, (0, 0, .5)); pipe(.27, .16, .04, (0, 0, .72), m)
    [grupo(g, (x, y, .2), (H, 0, a)) for x, y, a in ((0, 0, .3), (.95, .25, .5), (-.95, -.25, .1))]
@reg('grillete', el=26)
def _(c): m = ZINC(); [tube([(x, y, .0), (x, y, .9), (x, y, 1.25), (x, 0, 1.5), (x, -y, 1.25), (x, -y, .9), (x, -y, 0)], .1, m, loc=(p, q, .25), rot=(0, 0, r)) and [grupo(lambda: (box((.36, .95, .22), (0, 0, .45), m, .06), [tuerca(.18, .16, m, (0, s * .3, .57)) for s in (-1, 1)], [rosca(.09, .25, .05, m, (0, s * .3, 0)) for s in (-1, 1)]), (p, q, 0), (0, 0, r))] for x, y, p, q, r in ((0, .3, 0, 0, .9), (0, .3, 1.1, .5, 1.3))]
@reg('grapa', True, el=30)
def _(c):
    def g():
        m = ZINC() if c != 'blanco' else PLA('blanco'); P = [(.42 * cos(t), .42 * sin(t)) for t in [pi * i / 20 for i in range(21)]]; Q = [(.35 * cos(t), .35 * sin(t)) for t in [pi * i / 20 for i in range(20, -1, -1)]]; extr([[(.95, 0)] + [(.95, .07), (.42, .07)] + P[2:-2] + [(-.42, .07), (-.95, .07), (-.95, 0), (-.35, 0)] + Q[1:-1] + [(.35, 0)]], .42, m, (0, 0, 0), (H, 0, 0), .012)
        for s in (-1, 1): cyl(.11, .02, (s * .7, 0, .08), mat('h', '26282b', .4, .7), .002)
    [grupo(g, p, (0, 0, a)) for p, a in (((0, 0, 0), .3), ((1.3, .8, 0), .8), ((-1.2, .7, 0), -.3))]
@reg('abrazadera', True, el=28)
def _(c):
    def g(k):
        pipe(.75, .025, .3, (0, 0, .15), ACERO()); [box((.02, .055, .2), (.752 * cos(a), .752 * sin(a), .15), mat('ran', '4a4d52', .9, .5), 0, (0, .35, a)) for a in [i * .1 + .5 for i in range(28)]]
        box((.5, .3, .34), (0, -.86, .15), PINT(k) if k else ACERO(), .06); grupo(lambda: (cyl(.12, .7, (0, 0, 0), ACERO()), lathe([(0, .3), (.17, .3), (.17, .5), (0, .5)], ACERO(), n=6)), (.05, -.9, .15), (0, H, 0))
        if k: tube([(.55, -.9, .15), (.85, -.9, .15)], .05, PINT(k)); box((.25, .06, .4), (.95, -.9, .15), PINT(k), .03)
    grupo(lambda: g(c), (0, 0, 0)); grupo(lambda: g(c), (1.35, .8, 0), (0, 0, .5), .75)
@reg('amarra', True, el=35)
def _(c):
    m = PLA(c or 'negro', .4)
    for i in range(7):
        a = -.5 + i * .16
        def g(): box((.13, 3., .03), (0, 1.5, 0), m, .005); box((.24, .24, .16), (0, 0, .02), m, .03)
        grupo(g, (i * .12, 0, .04 + i * .035), (0, 0, a - .3))
    pipe(.4, .03, .13, (-.9, .8, .07), m); box((.22, .2, .16), (-.9, .4, .08), m, .03)
# ───────── hierro ─────────
def haz(f, n=7, r=.2, L=4., ang=0):
    """Atado de barras acostadas en pirámide, mirando a cámara."""
    k = 0; fila = 4 if n > 6 else 3; z = 0
    while k < n and fila:
        for i in range(fila):
            if k >= n: break
            grupo(f, ((i - (fila - 1) / 2) * 2.06 * r, random.uniform(-.12, .12), r + z), (H, 0, 0)); k += 1
        fila -= 1; z += r * 1.75
def corrugada(r=.16, L=4.):
    m = mat('hc', '6d625b', .75, .55, noise=(4, '8a6a55'), bump=(30, .2)); cyl(r * .92, L, (0, 0, 0), m, .01, n=36); [box((r * .16, r * .2, L), (s * r * .92, 0, 0), m, .01) for s in (-1, 1)]
    P = []; N = int(L / .13)
    for s in (0, pi):
        for i in range(N): z = -L / 2 + .06 + i * .13; tube([(r * .95 * cos(s + t), r * .95 * sin(s + t), z + .05 * t) for t in [.25 + (pi - .5) * j / 6 for j in range(7)]], r * .1, m, res=2)
random.seed(1)
reg('varilla', el=24, az=-28, zoom=1.15)(lambda c: haz(lambda: corrugada(), 7, .17))
reg('varilla-lisa', el=24, az=-28, zoom=1.15)(lambda c: haz(lambda: cyl(.16, 4, m=ACERO(), bv=.02), 7, .165))
@reg('estribo', el=35)
def _(c):
    m = mat('hc', '6d625b', .75, .55, noise=(4, '8a6a55'), bump=(30, .3)); [tube([(-.9, .55, 0), (-.9, .9, 0), (-.8, .9, 0), (.8, .9, 0), (.9, .9, 0), (.9, .8, 0), (.9, -.8, 0), (.9, -.9, 0), (.8, -.9, 0), (-.8, -.9, 0), (-.9, -.9, 0), (-.9, -.8, 0), (-.9, .8, 0), (-.9, .9, 0.12), (-.7, .72, .12), (-.5, .5, .12)], .055, m, loc=(i * .22, i * .16, .06 + i * .13)) for i in range(4)]
@reg('viga', el=22, az=-40)
def _(c):
    m = mat('hc', '6d625b', .75, .55, noise=(4, '8a6a55'), bump=(30, .3)); [cyl(.05, 6, (x, 0, z), m, rot=(H, 0, 0), n=20) for x in (-.5, .5) for z in (.06, 1.06)]; [tube([(-.56, y, 0), (-.56, y, 1.12), (.56, y, 1.12), (.56, y, 0)], .03, m, True, suave=False) for y in [-2.8 + .55 * i for i in range(11)]]
def perfil(f, m, L=4., n=1): return extr(f, L, m, (0, 0, 0), (0, 0, 0), .008)
def M_hierro(c): return mat('tn', '2b2d31', .8, .4, bump=(10, .1)) if c in (None, 'negro') else ZINC()
@reg('tubo-cuadrado', True, el=24, az=-30, zoom=1.12)
def _(c):
    m = M_hierro(c); [grupo(lambda: extr([rrect(s, h, .05), rrect(s - .07, h - .07, .03)], 4, m, bv=.004), (x, y, z), (H, 0, 0)) for s, h, x, y, z in ((.5, .5, 0, 0, .25), (.5, .5, .53, -.15, .25), (.5, .5, .25, .1, .76), (.8, .4, 1.25, -.05, .2), (.35, .35, -.5, -.2, .18))]
@reg('tubo-metal', True, el=24, az=-30, zoom=1.12)
def _(c): m = M_hierro(c or 'z'); haz(lambda: pipe(.3, .035, 4, m=m), 6, .3)
@reg('tubo-pvc', True, el=22, az=-32, zoom=1.12)
def _(c):
    k = PLA(c or 'blanco', .3); g = PLA('gris' if c != 'gris' else 'blanco', .3); [grupo(lambda: (pipe(r, .05, 4, m=mm), pipe(r + .05, .06, .5, (0, 0, 1.76), mm, .02)), (x, y, r + .05 + z), (H, 0, 0)) for r, x, y, z, mm in ((.4, 0, 0, 0, k), (.4, .92, -.2, 0, k), (.4, .46, .1, .78, k), (.22, -.72, -.2, 0, g), (.22, 1.65, -.3, 0, g))]
@reg('tubo-cortina', True, el=26, az=-28)
def _(c):
    m = {None: CROMO(), 'dorado': LATON(), 'cafe': MADERA('5d3520', '43240f')}.get(c, CROMO()); cyl(.12, 4, (0, 0, .75), m, .01, (0, H, 0)); [sph(.24, (s * 2.15, 0, .75), m) for s in (-1, 1)]; [cyl(.15, .12, (s * 1.98, 0, .75), m, rot=(0, H, 0)) for s in (-1, 1)]
    for x in (-1.6, 1.6): torus(.16, .04, (x, 0, .75), m, (0, H, 0)); tube([(x, .1, .75), (x, .5, .7), (x, .6, .6)], .05, m); cyl(.24, .06, (x, .62, .6), m, rot=(H, 0, 0))
    for x in (-.9, -.6, -.35, .5, .8): torus(.22, .025, (x, 0, .65), m, (0, H, .2))
def L_(a, b, e): return [(0, 0), (a, 0), (a, e), (e, e), (e, b), (0, b)]
reg('angulo', el=26, az=-32, zoom=1.12)(lambda c: [grupo(lambda: extr([L_(.7, .7, .09)], 4, HIERRO(), bv=.015), (x, y, z), (H, 0, r)) for x, y, z, r in ((0, 0, 0, 0), (.16, -.2, .16, 0), (1.05, .1, 0, 0), (-.8, -.1, 0, 0))])
reg('pletina', el=28, az=-32, zoom=1.12)(lambda c: [box((w, 4, .08), (x, y, z), HIERRO(), .012) for w, x, y, z in ((.7, 0, 0, .04), (.7, .08, -.2, .125), (.7, -.05, .1, .21), (.45, .85, -.1, .04), (.3, -.7, -.15, .04))])
@reg('correa-g', el=24, az=-32, zoom=1.12)
def _(c):
    m = mat('gn', '34363b', .8, .42, bump=(10, .1)) if c == 'negro' else ZINC(); a, b, l, e = .55, 1.1, .2, .05; P = [(a, 0), (0, 0), (0, b), (a, b), (a, b - l), (a - e, b - l), (a - e, b - e), (e, b - e), (e, e), (a - e, e), (a - e, l), (a, l)][::-1]
    [grupo(lambda: extr([P], 4, m, bv=.008), (x, y, 0), (H, 0, 0)) for x, y in ((0, 0), (.75, -.2), (-.75, .1))]
@reg('malla', el=30, az=-25)
def _(c):
    m = mat('hc', '6d625b', .75, .55, noise=(4, '8a6a55')); [(cyl(.03, 4, (x, 0, .03 + z), m, rot=(H, 0, 0), n=12), ) for z in (0, .12) for x in [-2 + .4 * i for i in range(11)]]; [cyl(.03, 4, (0, y, .08 + z), m, rot=(0, H, 0), n=12) for z in (0, .12) for y in [-2 + .4 * i for i in range(11)]]
@reg('malla-rollo', True, el=16, az=-30)
def _(c):
    m = PLA(c) if c else ZINC(); R = lambda t: .42 + .045 * t; P = lambda t, z: (R(t) * cos(t), R(t) * sin(t), z); N = 260; T = 5 * tau   # rollo en espiral: hilos horizontales y verticales
    [tube([P(T * k / N, .02 + .14 * i) for k in range(N + 1)], .011, m, suave=False, res=1) for i in range(17)]; [tube([P(T * k / 150, .02), P(T * k / 150, 2.26)], .011, m, suave=False, res=1) for k in range(151)]
@reg('alambre', el=32)
def _(c): rollo_alambre(1., .2, 34, ZINC(), .028, (0, 0, .24)); [torus(.26, .035, (cos(a), sin(a), .24), ZINC(), (H, 0, a)) for a in (.5, 2.6, 4.7)]
@reg('alambre-pua', el=30)
def _(c):
    rollo_alambre(1., .24, 22, ZINC(), .025, (0, 0, .3)); random.seed(3)
    for i in range(90): a = random.uniform(0, tau); b = random.uniform(0, tau); p = ((1 + .27 * cos(b)) * cos(a), (1 + .27 * cos(b)) * sin(a), .3 + .27 * sin(b)); d = Vector([random.uniform(-1, 1) for _ in range(3)]).normalized() * .13; tube([Vector(p) - d, Vector(p) + d], .016, ZINC(), suave=False, res=2)
@reg('cadena', el=32)
def _(c):
    P = [(1.5 * cos(t) * (1 - t * .06), 1.0 * sin(t) * (1 - t * .06)) for t in [.13 * i for i in range(80)]]
    for i in range(0, 78):
        (x, y), (u, v) = P[i], P[i + 1]; a = math.atan2(v - y, u - x); w, l = .085, .17; tube([(l * (1 if cos(t) > 0 else -1) * .5 + w * cos(t), w * sin(t), 0) for t in [tau * k / 20 for k in range(20)]], .035, ZINC(), True, (x, y, .1), (H * (i % 2) * .85 + .1, 0, a), suave=False, res=5)
@reg('plancha-lisa', el=28)
def _(c): [box((2.4, 3.4, .035), (i * .1, i * .13, .03 + i * .06), ZINC() if i % 2 else HIERRO(), .004, (0, 0, i * .03)) for i in range(4)]
# ───────── cubiertas ─────────
def ondas(prof, L, m, loc=(0, 0, 0), rot=(0, 0, 0), e=.02):
    P = prof + [(x, z - e) for x, z in prof[::-1]]; return extr([P], L, m, loc, (rot[0] + H, rot[1], rot[2]), .003)
def trapecio(n, p=.5, h=.13): return [q for i in range(n) for q in ((i * p, 0), (i * p + .2 * p, 0), (i * p + .35 * p, h), (i * p + .65 * p, h), (i * p + .8 * p, 0))] + [(n * p, 0)]
@reg('plancha-zinc', True, el=28, az=-30)
def _(c): [ondas(trapecio(6), 4, PINT(c) if c else ZINC(), (-1.5 + i * .12, i * .15, .05 + i * .07)) for i in range(3)]
@reg('teja', True, el=32, az=-30)
def _(c):
    m = PLA(c or 'b4532a', .45); V, Fc = [], []; A, B = 97, 85
    for i in range(A):
        for j in range(B): x = 3 * i / (A - 1); y = 3.5 * j / (B - 1); u = (x / .5) % 1; f = (y / .5) % 1; V.append((x, y, .16 * abs(sin(pi * u)) + .05 * (1 - f)))
    for i in range(A - 1):
        for j in range(B - 1): p = i * B + j; Fc.append((p, p + B, p + B + 1, p + 1))
    for k in range(2): me = bpy.data.meshes.new('tj'); me.from_pydata(V, [], Fc); o = _new(me, m, (-1.5 + k * .12, -1.7 + k * .2, .1 + k * .09)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .025
@reg('policarbonato', True, el=30, az=-30)
def _(c): [ondas([(i * .05, .06 * sin(i * .05 / .25 * tau)) for i in range(61)], 4, mat('pol', {None: 'd9eef5'}.get(c, c), 0, .12, trans=.75, ior=1.2), (-1.5 + k * .12, k * .15, .1 + k * .07)) for k in range(3)]
@reg('cumbrero', True, el=28)
def _(c): m = PINT(c or 'b4532a', .35); ondas([(-1.1, -.55), (-.35, .0)] + [(.35 * sin(t), .35 * cos(t) - .0) for t in [-H + .0 + pi * i / 14 for i in range(15)]] + [(.35, 0), (1.1, -.55)], 3.4, m, (0, 0, .6), e=.03)
@reg('canal', el=24, az=-32)
def _(c): m = ZINC(); a, b, e = .9, .75, .03; [grupo(lambda: extr([[(0, b), (0, 0), (a, 0), (a, b), (a + .12, b), (a + .12, b - e), (a + e, b - e), (a + e, -e), (-e, -e), (-e, b)]], 4, m, bv=.006), p, (H, 0, 0)) for p in ((0, 0, .04), (1.25, -.25, .04))]
# ───────── plomería ─────────
def OSC(): return mat('nh', '4a4d51', 0, .9)
def campana(p, r, k, R=.5): pipe(R, .1, .45, p, k, .025, r); g = Euler(r).to_matrix() @ Vector((0, 0, 1)); return g
def cPVC(c): return PLA(c or 'blanco', .3)
def hueco(p, r, R=.41): cyl(R, .02, p, OSC(), .001, r)
@reg('codo', True, az=30)
def _(c):
    m = cPVC(c); R = .62; tube([(0, 0, 0)] + [(R - R * cos(t), 0, R * sin(t) + .35) for t in [H * i / 16 for i in range(17)]] + [(R + .4, 0, R + .35)], .42, m, suave=False, res=16); campana((0, 0, .12), (0, 0, 0), m, .52); campana((R + .35, 0, R + .35), (0, H, 0), m, .52); hueco((R + .47, 0, R + .35), (0, H, 0), .43)
@reg('tee', True, az=25)
def _(c): m = cPVC(c); cyl(.42, 2.1, (0, 0, .55), m, 0, (0, H, 0)); [(campana((s * 1., 0, .55), (0, H, 0), m, .52), hueco((s * 1.12, 0, .55), (0, H, 0), .43)) for s in (-1, 1)]; cyl(.42, .9, (0, 0, 1.05), m, 0); campana((0, 0, 1.45), (0, 0, 0), m, .52); hueco((0, 0, 1.58), (0, 0, 0), .43)
@reg('yee', True, az=20)
def _(c): m = cPVC(c); cyl(.42, 2.5, (0, 0, 1.25), m, 0); [campana((0, 0, z), (0, 0, 0), m, .52) for z in (.2, 2.35)]; hueco((0, 0, 2.48), (0, 0, 0), .43); r = (0, .8, 0); d = Euler(r).to_matrix() @ Vector((0, 0, 1)); q = Vector((0, 0, .85)); cyl(.42, 1.3, q + d * .65, m, 0, r); campana(q + d * 1.3, r, m, .52); hueco(q + d * 1.43, r, .43)
@reg('tapon', True, el=26)
def _(c): m = cPVC(c); lathe([(0, .5), (.55, .5), (.6, .46), (.6, 0), (.5, 0), (.5, .4), (0, .4)], m, bv=.01); [grupo(lambda: (lathe([(0, 0), (.42, 0), (.42, .12), (0, .12)], m, (0, 0, .5), n=6, bv=.02), cyl(.56, .12, (0, 0, .45), m), rosca(.46, .42, .09, m, prof=.08)), (1.25, .3, 0)) for _ in (0,)]; lathe([(0, .5), (.55, .5), (.6, .46), (.6, 0), (.5, 0), (.5, .4), (0, .4)], m, (-.35, 1.1, .6), (H + .1, 0, -.3), bv=.01)
reg('reductor', True, el=20)(lambda c: (lathe([(.52, 0), (.6, 0), (.6, .5), *sm([(.6, .5), (.55, .65), (.4, .8), (.36, .9)]), (.36, 1.35), (.28, 1.35), (.28, .8), (.52, .5), (.52, 0)], cPVC(c), bv=.01), grupo(lambda: (lathe([(.52, 0), (.6, 0), (.6, .5), *sm([(.6, .5), (.55, .65), (.4, .8), (.36, .9)]), (.36, 1.35), (.28, 1.35), (.28, .8), (.52, .5), (.52, 0)], cPVC(c), bv=.01), cyl(.52, .02, (0, 0, .2), OSC())), (1.4, .4, .6), (H, 0, .3))))
@reg('union', True, el=24)
def _(c):
    m = LATON() if c == 'dorado' else cPVC(c)
    grupo(lambda: (pipe(.5, .09, .9, (0, 0, .45), m, .03), pipe(.55, .06, .12, (0, 0, .45), m, .03), rosca(.42, .1, .09, OSC(), (0, 0, .7), prof=0)), (0, 0, 0)); grupo(lambda: (pipe(.5, .09, .5, (0, 0, .25), m, .03), lathe([(.36, 0), (.52, 0), (.52, .2), (.36, .2)], m, (0, 0, .5), n=8, bv=.02), rosca(.4, .55, .09, m, (0, 0, .7), prof=.1), cyl(.3, .02, (0, 0, 1.26), OSC())), (1.35, .3, 0))
@reg('sifon', el=16)
def _(c): m = PLA('blanco', .3); P = [(-.7, 0, 1.9), (-.7, 0, 1.2), (-.7, 0, .5), (-.6, 0, .15), (-.35, 0, .12), (-.1, 0, .3), (0, 0, .75), (.15, 0, 1.1), (.5, 0, 1.2), (1.4, 0, 1.2)]; o = tube(P, .2, m, res=8); Q = o.data; [None]; grupo(lambda: (cyl(.34, .25, (-.7, 0, 1.95), m, n=20), cyl(.45, .08, (-.7, 0, 2.12), CROMO()), cyl(.34, .25, (1.35, 0, 1.2), m, rot=(0, H, 0), n=20)), (0, 0, 0)); [torus(.2, .05, (-.7, 0, .55 + i * .11), m) for i in range(11)]; [torus(.2, .05, (.45 + i * .11, 0, 1.2), m, (0, H, 0)) for i in range(7)]
@reg('manguera', True, el=32)
def _(c): m = PLA(c or 'verde', .35); [torus(1. - .0 * i + .15 * (i % 3 - 1), .078, (0, 0, .09 + .15 * (i // 3)), m) for i in range(12)]; tube([(1.15, 0, .55), (1.1, -.6, .5), (.9, -1.1, .1), (1.5, -1.5, .09), (2., -1.35, .09)], .078, m); cyl(.11, .3, (2.1, -1.31, .1), LATON(), rot=(0, H, .27), n=12); [box((.5, .06, .62), (cos(a), sin(a), .32), NEG(), .02, (0, 0, a)) for a in (1., 3., 5.)]
@reg('manguera-abasto', el=28)
def _(c): P = [(-1.5, .2, .12), (-.9, -.2, .12), (-.2, -.5, .12), (.5, .1, .12), (.2, .6, .12), (-.3, .2, .25), (.3, -.3, .14), (1.4, -.2, .12)]; tube(P, .1, mat('malla', 'c9cdd1', 1, .35, bump=(70, .9))); [grupo(lambda: (tuerca(.2, .25, CROMO()), cyl(.13, .3, (0, 0, -.1), CROMO())), p, r) for p, r in (((-1.5, .2, .18), (0, -H, -.58)), ((1.4, -.2, .18), (0, H, .1)))]
def griferia(c): return metal_o(c)
@reg('grifo-cocina', True, el=10, az=-40)
def _(c): m = griferia(c); cyl(.36, .06, (0, 0, .03), m); lathe(sm([(.24, .05), (.22, .3), (.22, .9), (.18, 1.0), (.12, 1.05)]), m); tube([(0, 0, 1.0), (0, 0, 2.2), (0, 0, 2.9), (0, -.55, 3.1), (0, -1.1, 2.9), (0, -1.12, 2.3)], .1, m); cyl(.13, .35, (0, -1.12, 2.25), m); cyl(.13, .3, (.3, 0, .65), m, rot=(0, H, 0)); tube([(.42, 0, .65), (.62, 0, .8), (.8, 0, 1.25)], .05, m)
@reg('grifo-lavamanos', True, el=14, az=-40)
def _(c): m = griferia(c); cyl(.36, .06, (0, 0, .03), m); cyl(.27, 1., (0, 0, .55), m, .03); box((.34, 1.25, .16), (0, -.6, .8), m, .06, (.12, 0, 0)); cyl(.1, .06, (0, -1.1, .65), NEG(), rot=(.12, 0, 0)); lathe(sm([(.27, 1.08), (.27, 1.2), (.2, 1.3), (0, 1.33)]), m); box((.2, .95, .07), (0, -.3, 1.42), m, .03, (-.18, 0, 0))
@reg('ducha', True, el=-4, az=-35)
def _(c): m = griferia(c); box((1.7, 1.7, .09), (0, -1.6, 2.), m, .06); tube([(0, 0, 2.6), (0, -.6, 2.65), (0, -1.4, 2.65), (0, -1.6, 2.6), (0, -1.6, 2.05)], .09, m); cyl(.28, .07, (0, .0, 2.6), m, rot=(H, 0, 0)); sph(.16, (0, -1.6, 2.12), m); [cyl(.035, .04, (x * .19, -1.6 + y * .19, 1.945), PLA('gris'), .005, n=10) for x in range(-4, 5) for y in range(-4, 5)]
MOD['ducha'][2]['suelo'] = False
@reg('llave-paso', True, el=22)
def _(c): m = LATON() if c in (None, 'dorado', 'rojo', 'azul') else metal_o(c); cyl(.32, .8, (0, 0, .4), m, .06, (0, H, 0)); [(lathe([(.2, 0), (.4, 0), (.4, .35), (.2, .35)], m, (s * .4 if s > 0 else -.75, 0, .4), (0, H, 0), 6, .03), pipe(.32, .1, .12, (s * .78, 0, .4), m, rot=(0, H, 0)), cyl(.22, .02, (s * .78, 0, .4), OSC(), rot=(0, H, 0))) for s in (-1, 1)]; cyl(.15, .4, (0, 0, .85), m); tuerca(.17, .12, ZINC(), (0, 0, 1.08)); k = PINT({'azul': 'azul', 'negro': 'negro'}.get(c, 'rojo')); tube([(0, 0, 1.06), (.3, 0, 1.08), (.55, 0, 1.25), (1.35, 0, 1.28)], .055, ZINC()); box((.95, .24, .1), (1.05, 0, 1.27), k, .045)
@reg('valvula-gas', True, el=18)
def _(c): m = LATON(); cyl(.42, .5, (0, 0, .25), PLA(c or 'azul'), .06, n=30); lathe(sm([(.3, .5), (.7, .6), (.85, .75), (.85, .95), (.6, 1.1), (0, 1.15)]), mat('zam', 'a9adb1', .9, .4)); tube([(.7, 0, .8), (1.5, 0, .8)], .13, m); [torus(.13, .03, (1.0 + .13 * i, 0, .8), m, (0, H, 0)) for i in range(5)]; cyl(.3, .25, (-.0, 0, 1.25), PLA('negro'), .04, n=16)
@reg('herraje', el=14)
def _(c): b = PLA('blanco'); cyl(.13, 2.2, (-.8, 0, 1.3), b); cyl(.3, .5, (-.8, 0, 2.3), b); cyl(.2, .4, (-.8, 0, .2), PLA('azul'), n=8); tube([(-.8, 0, 2.3), (-.1, 0, 2.35), (.3, 0, 2.)], .03, LATON()); sph(.36, (.45, 0, 1.75), NEG(), (1, 1, .8)); cyl(.28, 1.5, (.9, .5, .95), b); cyl(.5, .12, (.9, .5, .1), PLA('rojo')); lathe([(0, 0), (.3, 0), (.3, .12), (0, .14)], CROMO(), (.9, .5, 1.72)); cyl(.35, .06, (.9, .5, .2), GOMA())
def ovalo(a, b, y0=0, n=48): return [(a * cos(t), y0 + b * sin(t) * (1.15 if sin(t) < 0 else 1)) for t in [tau * i / n for i in range(n)]]
def loft(secs, m, cerrar=True, loc=(0, 0, 0)):
    """Une contornos [(puntos2D, z)…] en una superficie."""
    n = len(secs[0][0]); V = [(x, y, z) for P, z in secs for x, y in P]; Fc = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(secs) - 1) for j in range(n)]
    if cerrar: Fc += [tuple(range(n))[::-1], tuple((len(secs) - 1) * n + j for j in range(n))]
    me = bpy.data.meshes.new('loft'); me.from_pydata(V, [], Fc); o = _new(me, m, loc); import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); return o
def porc(c='blanco'): return mat('porc', {'negro': 'negro', 'crema': 'crema', 'gris': 'gris'}.get(c, 'f7f7f5'), 0, .08, coat=.6)
@reg('inodoro', True, el=16)
def _(c):
    m = porc(c); loft([(ovalo(.42, .75, .1), 0), (ovalo(.4, .72, .1), .2), (ovalo(.4, .7, .05), .7), (ovalo(.55, .85, -.1), 1.15), (ovalo(.68, .95, -.15), 1.4), (ovalo(.69, .96, -.15), 1.48)], m); loft([(ovalo(.7, .97, -.15), 1.5), (ovalo(.71, .98, -.15), 1.56), (ovalo(.68, .95, -.15), 1.62)], PLA('blanco', .15)); loft([(ovalo(.7, .97, -.15), 1.635), (ovalo(.7, .97, -.15), 1.68), (ovalo(.62, .88, -.15), 1.73)], PLA('blanco', .15)); box((1.0, .5, .8), (0, 1.0, 1.1), m, .12, seg=6); box((1.5, .6, 1.25), (0, 1.1, 2.2), m, .13, seg=6); box((1.58, .68, .14), (0, 1.1, 2.87), m, .06, seg=5); cyl(.13, .05, (0, 1.1, 2.96), CROMO())
@reg('tapa-inodoro', True, el=40)
def _(c): m = PLA('blanco', .15); loft([(ovalo(.95, 1.25), 0), (ovalo(.97, 1.27), .08), (ovalo(.9, 1.2), .16), (ovalo(.5, .8), .2)], m); box((1.1, .25, .16), (0, 1.25, .08), m, .06); [cyl(.09, .3, (x, 1.36, .1), CROMO(), rot=(0, H, 0)) for x in (-.35, .35)]
@reg('urinario', el=8)
def _(c): m = porc(); loft([(ovalo(.35, .35, -.1), 0), (ovalo(.6, .6, -.25), .35), (ovalo(.72, .75, -.3), .8), (ovalo(.72, .72, -.25), .95)], m); o = loft([(ovalo(.7, .45, .1), .8), (ovalo(.72, .42, .1), 1.6), (ovalo(.66, .36, .1), 2.5), (ovalo(.5, .28, .1), 2.75)], m); loft([(ovalo(.55, .5, -.3), .93), (ovalo(.6, .56, -.3), .965)], mat('somb', 'd8dadb', 0, .2)); cyl(.1, .3, (0, .1, 2.85), CROMO())
@reg('lavabo', True, el=30)
def _(c):
    m = porc(c); o = box((2.4, 1.7, .55), (0, 0, .28), m, .12, seg=6); k = box((2.05, 1.2, .5), (0, -.12, .45), m, .2, seg=6); corta(o, k); cyl(.12, .03, (0, -.1, .22), CROMO()); cyl(.14, .06, (0, .68, .56), CROMO())
    grupo(lambda: MOD['grifo-lavamanos'][0](None if c != 'negro' else 'negro'), (0, .68, .55), (0, 0, 0), .55)
@reg('mueble-bano', True, el=14)
def _(c): w = MADERA('6b4326', '4a2c16') if c in (None, 'cafe') else PINT(c); box((2.4, 1.6, 2.), (0, 0, 1.1), w, .02); [(box((1.15, .06, 1.8), (s * .59, -.82, 1.1), w, .02), box((.05, .08, .6), (s * .12, -.88, 1.5), CROMO(), .02)) for s in (-1, 1)]; [box((.12, .12, .2), (x, y, .05), NEG(), .01) for x in (-1.1, 1.1) for y in (-.7, .7)]; o = box((2.5, 1.75, .25), (0, -.03, 2.22), porc(), .06, seg=5); corta(o, box((1.7, 1.0, .3), (0, -.15, 2.35), porc(), .15, seg=6)); grupo(lambda: MOD['grifo-lavamanos'][0](None), (0, .6, 2.33), (0, 0, 0), .55)
@reg('fregadero', el=36)
def _(c):
    m = mat('inox', 'c3c7ca', 1, .28, bump=((3, 160, 3), .05)); o = box((3.6, 1.8, .55), (0, 0, .28), m, .05); corta(o, box((1.5, 1.3, .6), (-.85, -.02, .4), m, .18, seg=6)); cyl(.17, .03, (-.85, 0, .12), CROMO()); cyl(.1, .035, (-.85, 0, .13), NEG()); [box((1.3, .035, .02), (.95, y, .56), m, .008) for y in [-.6 + .15 * i for i in range(9)]]; cyl(.09, .02, (0, .75, .56), NEG())
@reg('rejilla', True, el=38)
def _(c):
    m = metal_o(c, mat('inox', 'c9cdd0', 1, .2)); o = box((2, 2, .1), (0, 0, .35), m, .03); b = [box((.1, .85 - abs(x) * .55, .3), (x, s * .47, .35), m, .03) for x in [-.6 + .2 * i for i in range(7)] for s in (-1, 1)]; corta(o, *b); cyl(.75, .02, (0, 0, .24), mat('fondo', '1a1b1e', 0, .9)); pipe(.7, .06, .35, (0, 0, .17), m)
@reg('espejo', el=8, az=-25)
def _(c): cyl(1.4, .08, (0, 0, 1.45), mat('luz', 'ffffff', 0, .4, emit=1.2), .02, (H, 0, 0), 128); cyl(1.32, .1, (0, -.02, 1.45), mat('esp', 'e9eef2', 1, .02), .02, (H, 0, 0), 128)
@reg('tanque-agua', True, el=10)
def _(c):
    m = PLA({None: 'azul'}.get(c, c), .4); P = [(0, 0), (1., 0), (1.06, .06)]
    for i in range(6): z = .1 + i * .36; P += [(1.06, z), (1.1, z + .05), (1.1, z + .26), (1.06, z + .31)]
    lathe(P + sm([(1.06, 2.3), (.95, 2.5), (.6, 2.72), (.5, 2.76)]), m); lathe([(.5, 2.74), (.56, 2.74), (.56, 2.88), (.5, 2.94), (0, 2.96)], NEG()); cyl(.09, .2, (0, -1.12, .2), NEG(), rot=(H, 0, 0))
@reg('tanque-metal', el=12)
def _(c): lathe([(0, .06), (.92, .06), (.95, 0), (1, .02), (.97, .08), (.97, .85), (1.01, .9), (.97, .95), (.97, 1.75), (1.01, 1.8), (.97, 1.85), (.97, 2.6), (1, 2.66), (.95, 2.7), (.92, 2.62), (0, 2.62)], PINT('azul')); cyl(.12, .08, (.55, -.3, 2.66), ZINC()); cyl(.07, .07, (-.6, .2, 2.65), ZINC())
@reg('calefon', el=8)
def _(c): box((1.5, .7, 2.5), (0, 0, 1.7), PINT('blanco', .2), .08, seg=5); box((.6, .02, .3), (0, -.36, 2.2), mat('pant', '101114', 0, .1, coat=1), .02); [(cyl(.13, .1, (x, -.4, .95), CROMO(), rot=(H, 0, 0))) for x in (-.35, 0, .35)]; [cyl(.07, .35, (x, 0, .35), LATON()) for x in (-.45, 0, .45)]; cyl(.28, .35, (0, 0, 3.1), ZINC()); [box((.7, .02, .025), (0, -.355, 2.65 + .06 * i), NEG(), 0) for i in range(3)]
@reg('empaque', el=36)
def _(c): g = GOMA(); [torus(R, r, (x, y, r), m) for R, r, x, y, m in ((.6, .1, 0, 0, g), (.38, .08, .95, .35, g), (.25, .06, .7, -.5, PLA('rojo')), (.42, .09, -.9, .3, PLA('blanco')), (.2, .05, -.65, -.55, g), (.3, .05, .1, .95, PLA('azul')))]; lathe([(.15, 0), (.4, 0), (.36, .25), (.2, .4), (.15, .4)], g, (1.5, -.3, 0))
@reg('accesorio-bano', True, el=8, az=-30)
def _(c): m = griferia(c); [cyl(.22, .08, (x, 0, 1.6), m, rot=(H, 0, 0)) for x in (-1.3,)]; tube([(-1.3, 0, 1.6), (-1.3, -.55, 1.6), (-1.2, -.65, 1.6), (-.2, -.65, 1.6)], .06, m); lathe([(.14, -.5), (.5, -.5), (.5, .5), (.14, .5)], mat('papel', 'fafafa', 0, .95, bump=(50, .3)), (-.7, -.65, 1.45), (0, H, 0)); [cyl(.2, .08, (x, 0, 1.75), m, rot=(H, 0, 0)) for x in (.45, 2.3)]; [tube([(x, 0, 1.75), (x, -.4, 1.75)], .06, m) for x in (.45, 2.3)]; cyl(.06, 2.1, (1.375, -.4, 1.75), m, rot=(0, H, 0)); box((1., .09, 1.4), (1.35, -.4, 1.08), mat('toalla', 'e8e4dc', 0, 1, bump=(60, .8)), .04)
MOD['accesorio-bano'][2]['suelo'] = False
