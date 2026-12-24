"""Mini biblioteca para modelar productos de ferretería con Blender (módulo bpy) y renderizarlos con Cycles."""
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from math import pi, sin, cos, tau

COL = dict(negro='1c1d20', blanco='f1f1ee', rojo='c3161c', amarillo='f5b800', azul='1450a8', celeste='5fb4dc', verde='17803f', naranja='f0620f',
           dorado='d6a23a', cafe='5d3520', crema='e9dcc0', rosado='e08a9c', gris='8d9196', **{'rojo-oxido': '7a2b1d'})
def hexc(h):
    h = COL.get(h, h); f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)

_mats = {}
def mat(nombre, color='8d9196', metal=0., rough=.4, trans=0., ior=1.45, emit=0., coat=0., bump=None, noise=None, sss=0.):
    """bump=(escala, fuerza) relieve fino; noise=(escala, color2) mezcla dos colores."""
    k = (nombre, color, metal, rough, trans, emit, coat, bump, noise)
    if k in _mats: return _mats[k]
    m = bpy.data.materials.new(nombre); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; L = nt.links
    b.inputs['Base Color'].default_value = hexc(color); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = ior; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    if emit: b.inputs['Emission Color'].default_value = hexc(color); b.inputs['Emission Strength'].default_value = emit
    co = nt.nodes.new('ShaderNodeTexCoord')
    if noise:
        esc = noise[0] if isinstance(noise[0], tuple) else (noise[0],) * 3
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = esc; n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = 8
        r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65
        r.color_ramp.elements[0].color = hexc(color); r.color_ramp.elements[1].color = hexc(noise[1])
        L.new(co.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector']); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color'])
    if bump:
        esc = bump[0] if isinstance(bump[0], tuple) else (bump[0],) * 3
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = esc; n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = 5
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump[1]; bp.inputs['Distance'].default_value = .02
        L.new(co.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector']); L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    _mats[k] = m; return m

ZINC = lambda: mat('zinc', 'c4c8cc', 1, .24, bump=((30, 30, 30), .05))
ACERO = lambda: mat('acero', 'b4b8bd', 1, .3, bump=((4, 4, 160), .06))
CROMO = lambda: mat('cromo', 'dfe3e6', 1, .06)
HIERRO = lambda: mat('hierro', '4a4c50', .85, .5, bump=(25, .15))
LATON = lambda: mat('laton', 'd3a446', 1, .2)
PLA = lambda c='blanco', r=.35: mat('plastico', c, 0, r, coat=.15)
GOMA = lambda c='negro': mat('goma', c, 0, .7, bump=(60, .08))
MADERAZ = lambda c='c08a4e', d='9c6630': mat('maderaz', c, 0, .5, noise=((16, 16, 1.2), d), bump=((60, 60, 4), .15), coat=.1)   # veta a lo largo de mangos torneados
MADERA = lambda c='c08a4e', d='9c6630': mat('madera', c, 0, .5, noise=((3, 30, 30), d), bump=((4, 60, 60), .15), coat=.1)
VIDRIO = lambda: mat('vidrio', 'ffffff', 0, .02, trans=1, ior=1.3)
PINT = lambda c, r=.3: mat('pintado', c, .1, r, coat=.4)
def metal_o(color, defecto=None):   # herrajes y griferías: cromo si no hay color
    return {'negro': mat('negromate', '1a1b1d', .5, .38), 'dorado': LATON(), 'cafe': mat('bronce', '6b4527', .9, .35), 'blanco': PLA('blanco')}.get(color) or (defecto or CROMO())

def _add(o, m, smooth=True):
    if m: o.data.materials.append(m)
    if smooth and o.type == 'MESH':
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        try: bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
        except Exception:
            for p in o.data.polygons: p.use_smooth = True
        o.select_set(False)
    return o
def _new(me, m, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True):
    o = bpy.data.objects.new(me.name, me); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; return _add(o, m, smooth)
def bevel(o, w, seg=3, ang=35):
    if w: b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(ang); bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_move_to_index(modifier='b', index=0)
    return o
def box(d, loc=(0, 0, 0), m=None, bv=.02, rot=(0, 0, 0), seg=3):
    x, y, z = (i / 2 for i in d); v = [(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    me = bpy.data.meshes.new('box'); me.from_pydata(v, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); return bevel(_new(me, m, loc, rot), bv, seg)
def lathe(prof, m=None, loc=(0, 0, 0), rot=(0, 0, 0), n=72, bv=0, ang=tau):
    """Gira un perfil [(radio, z)…] alrededor de Z. n=6 da una tuerca."""
    V, Fc = [], []; k = len(prof); full = abs(ang - tau) < 1e-6; N = n if full else n + 1
    for i in range(N):
        a = ang * i / n
        for r, z in prof: V.append((max(r, 1e-5) * cos(a), max(r, 1e-5) * sin(a), z))
    for i in range(n):
        j = (i + 1) % N
        for q in range(k - 1): Fc.append((i * k + q, j * k + q, j * k + q + 1, i * k + q + 1))
    me = bpy.data.meshes.new('lathe'); me.from_pydata(V, [], Fc); me.validate()
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return bevel(_new(me, m, loc, rot), bv)
def sm(P, k=6):
    """Suaviza un perfil con Catmull-Rom."""
    Q = [P[0]] + list(P) + [P[-1]]; out = []
    for i in range(1, len(Q) - 2):
        for t in range(k):
            t /= k; out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(Q[i - 1], Q[i], Q[i + 1], Q[i + 2])))
    return out + [P[-1]]
def cyl(r, h, loc=(0, 0, 0), m=None, bv=.02, rot=(0, 0, 0), n=72, r2=None):
    r2 = r if r2 is None else r2; return lathe([(0, -h / 2), (r, -h / 2), (r2, h / 2), (0, h / 2)], m, loc, rot, n, bv)
def pipe(r, e, h, loc=(0, 0, 0), m=None, bv=.01, rot=(0, 0, 0), n=72):
    return lathe([(r - e, -h / 2), (r, -h / 2), (r, h / 2), (r - e, h / 2), (r - e, -h / 2)], m, loc, rot, n, bv)
def sph(r, loc=(0, 0, 0), m=None, esc=(1, 1, 1)):
    o = lathe([(r * sin(pi * i / 32), -r * cos(pi * i / 32)) for i in range(33)], m, loc); o.scale = esc; return o
def torus(R, r, loc=(0, 0, 0), m=None, rot=(0, 0, 0), n=96):
    return lathe([(R + r * cos(tau * i / 24), r * sin(tau * i / 24)) for i in range(25)], m, loc, rot, n)
def tube(pts, r, m=None, cyc=False, loc=(0, 0, 0), rot=(0, 0, 0), suave=True, res=10, caps=True):
    c = bpy.data.curves.new('tube', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = caps; c.resolution_u = 12
    if suave:
        s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.order_u = 3; s.use_endpoint_u = not cyc
        for p, q in zip(s.points, pts): p.co = (*q, 1)
    else:
        s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
        for p, q in zip(s.points, pts): p.co = (*q, 1)
        s.use_smooth = True
    s.use_cyclic_u = cyc; return _new(c, m, loc, rot, False)
def extr(polys, h, m=None, loc=(0, 0, 0), rot=(0, 0, 0), bv=.01):
    """Extruye contornos 2D (el primero es el borde; los demás, huecos)."""
    c = bpy.data.curves.new('ext', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = max(h / 2 - bv, .001); c.bevel_depth = bv; c.bevel_resolution = 2; c.offset = -bv
    for P in polys:
        s = c.splines.new('POLY'); s.points.add(len(P) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, P): p.co = (q[0], q[1], 0, 1)
    return _new(c, m, loc, rot, False)
def circ(r, x=0, y=0, n=48, a0=0, a1=tau): return [(x + r * cos(a0 + (a1 - a0) * i / n), y + r * sin(a0 + (a1 - a0) * i / n)) for i in range(n if a1 - a0 >= tau - 1e-6 else n + 1)]
def rrect(w, h, r=.05, x=0, y=0):
    P = []
    for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, pi / 2), (-w / 2 + r, -h / 2 + r, pi), (w / 2 - r, -h / 2 + r, 3 * pi / 2)): P += [(x + cx + r * cos(a + pi / 2 * i / 6), y + cy + r * sin(a + pi / 2 * i / 6)) for i in range(7)]
    return P
def txt(t, s, loc, m, rot=(pi / 2, 0, 0), ext=.004):
    c = bpy.data.curves.new('txt', 'FONT'); c.body = t; c.size = s; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = ext
    try: c.font = bpy.data.fonts.load('C:/Windows/Fonts/ariblk.ttf', check_existing=True)
    except Exception: pass
    return _new(c, m, loc, rot, False)
def rosca(r, h, paso, m=None, loc=(0, 0, 0), rot=(0, 0, 0), prof=.18, punta=0., n=40):
    """Cilindro con rosca helicoidal real, de z=0 a z=h (punta = tramo final afilado hacia z=0)."""
    V, Fc = [], []; K = 6; NZ = max(8, int(h / paso * K))
    for i in range(NZ + 1):
        for j in range(n):
            a = tau * j / n; z = min(h, max(0, (i / K + j / n) * paso - paso * .0)) if 0 < i < NZ else (0 if i == 0 else h)
            f = (z / paso - j / n) % 1; d = abs(f - .5) * 2; rr = r * (1 - prof * d)
            if punta and z < punta: rr *= max(.02, z / punta)
            V.append((rr * cos(a), rr * sin(a), z))
    for i in range(NZ):
        for j in range(n): Fc.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    Fc += [tuple(range(n))[::-1], tuple(NZ * n + j for j in range(n))]
    me = bpy.data.meshes.new('rosca'); me.from_pydata(V, [], Fc); return _new(me, m, loc, rot)
def corta(o, *cortes):
    for c in cortes:
        if c.type != 'MESH':
            dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(c.evaluated_get(dg)); n = bpy.data.objects.new('c', me); bpy.context.collection.objects.link(n); n.matrix_world = c.matrix_world; bpy.data.objects.remove(c); c = n
        b = o.modifiers.new('x', 'BOOLEAN'); b.operation = 'DIFFERENCE'; b.object = c; b.solver = 'EXACT'; c.hide_render = True; c['corte'] = 1; c.display_type = 'WIRE'
    return o
def grupo(f, loc=(0, 0, 0), rot=(0, 0, 0), esc=1):
    """Construye f() y mueve todo lo creado como un bloque."""
    antes = set(bpy.data.objects); f(); e = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(e)
    for o in set(bpy.data.objects) - antes - {e}:
        if o.parent is None: o.parent = e
    e.location = loc; e.rotation_euler = rot; e.scale = (esc,) * 3; return e

_lista = False
def limpiar():
    """Deja la escena vacía. Solo la primera vez reinicia Blender: así la GPU no recarga sus programas en cada imagen."""
    global _lista
    _mats.clear()
    if _lista:
        for c in (bpy.data.objects, bpy.data.meshes, bpy.data.curves, bpy.data.lights, bpy.data.cameras, bpy.data.materials, bpy.data.metaballs):
            for x in list(c): c.remove(x)
        return
    _lista = True; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA'):
        try: p.compute_device_type = t; p.get_devices(); [setattr(d, 'use', d.type == t) for d in p.devices]
        except Exception: continue
        if p.has_active_device(): s.cycles.device = 'GPU'; break   # OptiX exige driver reciente: si no arranca, CUDA
    else: s.cycles.device = 'CPU'
    import os; rap = os.environ.get('FV_RAPIDO'); c = s.cycles; c.samples = 10 if rap else 32; s.render.film_transparent = True;  s.render.use_persistent_data = True; c.use_denoising = True; c.max_bounces = 10; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 6
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.resolution_x, s.render.resolution_y = (320, 240) if rap else (880, 660)
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.93, .95, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55

def foto(ruta, az=-35, el=22, zoom=1., lente=85, suelo=True):
    """Encuadra todo automáticamente, pone luces de estudio y renderiza."""
    sc = bpy.context.scene; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); P = []
    for o in sc.objects:
        if o.type in ('MESH', 'CURVE', 'FONT') and not o.get('corte'):
            e = o.evaluated_get(dg); me = e.to_mesh(); mw = e.matrix_world; st = max(1, len(me.vertices) // 1500); P += [mw @ v.co for v in list(me.vertices)[::st]]; e.to_mesh_clear()
    lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)]); S = (hi - lo).length; ce = (lo + hi) / 2
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = lente; cam.data.clip_end = 1e4
    a, e = math.radians(az), math.radians(el); d = Vector((sin(a) * cos(e), -cos(a) * cos(e), sin(e))); q = (-d).to_track_quat('-Z', 'Y'); cam.rotation_euler = q.to_euler(); inv = q.inverted().to_matrix()
    tx = 18 / lente * .82 * zoom; ty = tx * .75 * .98; D = S * 3
    for _ in range(12):   # centra y ajusta la distancia para que quepa
        c = ce + d * D; X = [inv @ (p - c) for p in P]; xs = [v.x / -v.z for v in X]; ys = [v.y / -v.z for v in X]
        ce = ce + q @ Vector(((max(xs) + min(xs)) / 2 * D, (max(ys) + min(ys)) / 2 * D, 0)); D *= max((max(xs) - min(xs)) / 2 / tx, (max(ys) - min(ys)) / 2 / ty)
    cam.location = ce + d * D
    if suelo:
        me = bpy.data.meshes.new('s'); r = S * 40; me.from_pydata([(-r, -r, lo.z), (r, -r, lo.z), (r, r, lo.z), (-r, r, lo.z)], [], [(0, 1, 2, 3)]); _new(me, mat('suelo', 'f4f5f6', 0, .55), smooth=False).is_shadow_catcher = True
    def luz(pos, tam, pot, col=(1, 1, 1)):
        l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = tam[0] * S; l.size_y = tam[1] * S; l.energy = pot * S * S; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o)
        R = Matrix.Rotation(a, 3, 'Z'); o.location = Vector((lo.x + hi.x, lo.y + hi.y, lo.z + hi.z)) / 2 + R @ (Vector(pos) * S); o.rotation_euler = (o.location - (lo + hi) / 2).to_track_quat('Z', 'Y').to_euler()
    luz((-1.5, -.9, 1.7), (1.3, 1.3), 34, (1, .97, .93)); luz((1.9, -.3, 1.), (.5, 1.8), 16, (.93, .96, 1)); luz((.2, 1.8, 1.9), (2.2, .7), 22); luz((0, -.2, 2.6), (1.4, 1.4), 12)
    import os; from PIL import Image
    tmp = str(ruta) + '.tmp.png'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True)
    im = Image.open(tmp).convert('RGBA'); W, H_ = im.size; g = Image.linear_gradient('L').resize((W, H_))   # fondo de estudio uniforme, un poco más claro arriba
    fondo = Image.composite(Image.new('RGBA', (W, H_), (216, 220, 226, 255)), Image.new('RGBA', (W, H_), (238, 240, 243, 255)), g)
    Image.alpha_composite(fondo, im).convert('RGB').save(ruta, 'WEBP', quality=84, method=6); os.remove(tmp)
