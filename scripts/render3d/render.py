"""Renderiza las imágenes de producto que pide datos/stock.json.
Uso: python render.py <carpeta destino> [k/n]  [--solo a,b,c]   (k/n reparte el trabajo entre procesos)"""
import sys, os, json, time, traceback; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modelos2 import *
dest = sys.argv[1]; k, n = map(int, (sys.argv[2] if len(sys.argv) > 2 and '/' in sys.argv[2] else '0/1').split('/')); solo = sys.argv[sys.argv.index('--solo') + 1].split(',') if '--solo' in sys.argv else None
S = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'datos', 'stock.json'), encoding='utf-8'))
T = [(b, None) for b in MOD] + sorted({(f['img'], f['color']) for f in S if f['color'] and f['img'] in MOD and MOD[f['img']][1]})
if solo: T = [(b, c) for b, c in T if (b if not c else f'{b}-{c}') in solo]
faltan = {f['img'] for f in S if f['img']} - set(MOD); k == 0 and faltan and print('SIN MODELO', faltan, file=sys.stderr)
for b, c in T[k::n]:
    r = os.path.join(dest, (b if not c else f'{b}-{c}') + '.webp')
    if os.path.exists(r) and not solo: continue
    t = time.time()
    try: limpiar(); f, _, cam = MOD[b]; f(c); foto(r, **cam); print(b, c, round(time.time() - t, 1), file=sys.stderr, flush=True)
    except Exception as e: print('ERROR', b, c, repr(e), traceback.format_exc().splitlines()[-3:-1], file=sys.stderr, flush=True)
