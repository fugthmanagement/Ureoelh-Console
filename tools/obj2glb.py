#!/usr/bin/env python3
"""Tiny dependency-free OBJ -> GLB converter used by tools/import-assets.py.
Splits a multi-object OBJ into one GLB per object (split=True), recentres each at its base, keeps
material colours (and textures when the png really exists next to the OBJ)."""
import json, math, os, re, struct

def parse_mtl(path):
    mats, cur = {}, None
    if not path or not os.path.exists(path): return mats
    for line in open(path, errors='ignore'):
        p = line.split()
        if not p: continue
        if p[0] == 'newmtl': cur = mats.setdefault(' '.join(p[1:]), {})
        elif cur is not None and p[0] == 'Kd' and len(p) >= 4: cur['Kd'] = [float(x) for x in p[1:4]]
        elif cur is not None and p[0] == 'd' and len(p) >= 2: cur['d'] = float(p[1])
        elif cur is not None and p[0] == 'map_Kd': cur['map'] = ' '.join(p[1:]).replace('\\', '/')
    return mats

def parse_obj(path):
    v, vt, vn, objs, cur, mtl, mtllib = [], [], [], [], None, None, None
    def new(name):
        nonlocal cur
        cur = {'name': name, 'faces': []}; objs.append(cur)
    for line in open(path, errors='ignore'):
        if line[:2] == 'v ': v.append(tuple(map(float, line.split()[1:4])))
        elif line[:3] == 'vt ': vt.append(tuple(map(float, line.split()[1:3])))
        elif line[:3] == 'vn ': vn.append(tuple(map(float, line.split()[1:4])))
        elif line[:2] in ('o ', 'g '): new(line[2:].strip())
        elif line.startswith('usemtl '): mtl = line.split(None, 1)[1].strip()
        elif line.startswith('mtllib '): mtllib = line.split(None, 1)[1].strip()
        elif line[:2] == 'f ':
            if cur is None: new('mesh')
            idx = []
            for t in line.split()[1:]:
                a = (t.split('/') + ['', ''])[:3]
                f = lambda s, n: (int(s) - 1 if int(s) > 0 else n + int(s)) if s else None
                idx.append((f(a[0], len(v)), f(a[1], len(vt)), f(a[2], len(vn))))
            cur['faces'].append((mtl, idx))
    return v, vt, vn, [o for o in objs if o['faces']], mtllib

def sub(a, b): return (a[0]-b[0], a[1]-b[1], a[2]-b[2])
def cross(a, b): return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])
def norm(a):
    l = math.sqrt(sum(x*x for x in a)) or 1
    return (a[0]/l, a[1]/l, a[2]/l)

def build_glb(objs, v, vt, vn, mats, base, default_color=None):
    """objs: list of {'name','faces'} merged into one GLB with one primitive per material."""
    allv = [v[i[0]] for o in objs for _, f in o['faces'] for i in f]
    mn = [min(p[k] for p in allv) for k in range(3)]; mx = [max(p[k] for p in allv) for k in range(3)]
    off = ((mn[0]+mx[0])/2, mn[1], (mn[2]+mx[2])/2)
    prims = {}
    for o in objs:
        for m, f in o['faces']:
            pr = prims.setdefault(m, {'pos': [], 'nor': [], 'uv': [], 'idx': [], 'key': {}})
            for k in range(1, len(f)-1):
                tri = [f[0], f[k], f[k+1]]
                fn = norm(cross(sub(v[tri[1][0]], v[tri[0][0]]), sub(v[tri[2][0]], v[tri[0][0]])))
                for (vi, ti, ni) in tri:
                    n = vn[ni] if ni is not None else fn
                    uv = vt[ti] if ti is not None else (0.0, 0.0)
                    key = (vi, ti, tuple(round(x, 4) for x in n))
                    j = pr['key'].get(key)
                    if j is None:
                        j = len(pr['pos']); pr['key'][key] = j
                        pr['pos'].append(sub(v[vi], off)); pr['nor'].append(n); pr['uv'].append((uv[0], 1 - uv[1]))
                    pr['idx'].append(j)
    binb, views, accs, materials, meshprims, images, textures = bytearray(), [], [], [], [], [], []
    def pad():
        while len(binb) % 4: binb.append(0)
    def view(data, target=None):
        pad(); views.append({'buffer': 0, 'byteOffset': len(binb), 'byteLength': len(data), **({'target': target} if target else {})})
        binb.extend(data); return len(views)-1
    def acc(vi, ctype, count, t, mn_=None, mx_=None):
        a = {'bufferView': vi, 'componentType': ctype, 'count': count, 'type': t}
        if mn_: a['min'], a['max'] = mn_, mx_
        accs.append(a); return len(accs)-1
    imgidx = {}
    for mname, pr in prims.items():
        mt = mats.get(mname, {}); kd = mt.get('Kd') or default_color or [.7, .7, .7]
        pbr = {'baseColorFactor': [kd[0], kd[1], kd[2], mt.get('d', 1.0)], 'metallicFactor': 0, 'roughnessFactor': .85}
        tex = mt.get('map'); tp = os.path.join(base, tex) if tex else None
        if tp and os.path.exists(tp):
            if tp not in imgidx:
                imgidx[tp] = len(images); images.append({'bufferView': view(open(tp, 'rb').read()), 'mimeType': 'image/png' if tp.lower().endswith('png') else 'image/jpeg'})
                textures.append({'source': imgidx[tp]})
            pbr['baseColorTexture'] = {'index': imgidx[tp]}; pbr['baseColorFactor'] = [1, 1, 1, mt.get('d', 1.0)]
        materials.append({'name': str(mname), 'pbrMetallicRoughness': pbr, 'doubleSided': True})
        pos = pr['pos']; n = len(pos)
        pa = acc(view(b''.join(struct.pack('<3f', *p) for p in pos), 34962), 5126, n, 'VEC3',
                 [min(p[k] for p in pos) for k in range(3)], [max(p[k] for p in pos) for k in range(3)])
        na = acc(view(b''.join(struct.pack('<3f', *p) for p in pr['nor']), 34962), 5126, n, 'VEC3')
        attrs = {'POSITION': pa, 'NORMAL': na}
        if tp and os.path.exists(tp): attrs['TEXCOORD_0'] = acc(view(b''.join(struct.pack('<2f', *p) for p in pr['uv']), 34962), 5126, n, 'VEC2')
        ia = acc(view(struct.pack('<%dI' % len(pr['idx']), *pr['idx']), 34963), 5125, len(pr['idx']), 'SCALAR')
        meshprims.append({'attributes': attrs, 'indices': ia, 'material': len(materials)-1})
    pad()
    g = {'asset': {'version': '2.0', 'generator': 'ureoelh obj2glb'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': objs[0]['name']}],
         'meshes': [{'primitives': meshprims}], 'materials': materials, 'buffers': [{'byteLength': len(binb)}], 'bufferViews': views, 'accessors': accs}
    if images: g['images'], g['textures'] = images, textures
    js = json.dumps(g, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    return b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(binb)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(binb)) + b'BIN\0' + bytes(binb)

def tris(objs): return sum(len(f)-2 for o in objs for _, f in o['faces'])
