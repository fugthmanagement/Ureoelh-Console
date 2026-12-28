#!/usr/bin/env python3
"""Makes a light game-ready copy of a heavy GLB: keeps POSITION/NORMAL/TEXCOORD_0/indices and the base-colour texture
(resized, JPEG), drops normal/emissive/metal-rough maps and extra UV sets.  Usage: lite-glb.py in.glb out.glb [max_tex=1024]"""
import io, json, struct, sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]; mt = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
b = open(src, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+jl]); off = 20+jl+8; binb = b[off:off+struct.unpack('<I', b[20+jl:24+jl])[0]]
def raw(acc): v = j['bufferViews'][acc['bufferView']]; return binb[v.get('byteOffset', 0)+acc.get('byteOffset', 0):][:v['byteLength']]
out = bytearray(); views = []; accs = []
def put(data, target=None):
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(data), **({'target': target} if target else {})}); out.extend(data); return len(views)-1
meshes = []
for m in j['meshes']:
    prims = []
    for p in m['primitives']:
        a = {}
        for k in ('POSITION', 'NORMAL', 'TEXCOORD_0'):
            src_acc = j['accessors'][p['attributes'][k]]; na = {kk: vv for kk, vv in src_acc.items() if kk not in ('bufferView', 'byteOffset')}
            na['bufferView'] = put(raw(src_acc), 34962); accs.append(na); a[k] = len(accs)-1
        ia = j['accessors'][p['indices']]; na = {kk: vv for kk, vv in ia.items() if kk not in ('bufferView', 'byteOffset')}; na['bufferView'] = put(raw(ia), 34963); accs.append(na)
        prims.append({'attributes': a, 'indices': len(accs)-1, 'material': 0, **({'mode': p['mode']} if 'mode' in p else {})})
    meshes.append({**{k: v for k, v in m.items() if k != 'primitives'}, 'primitives': prims})
mat = j['materials'][0]; ti = mat['pbrMetallicRoughness']['baseColorTexture']['index']; im = j['images'][j['textures'][ti]['source']]
v = j['bufferViews'][im['bufferView']]; img = Image.open(io.BytesIO(binb[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB'); img.thumbnail((mt, mt))
buf = io.BytesIO(); img.save(buf, 'JPEG', quality=86); images = [{'bufferView': put(buf.getvalue()), 'mimeType': 'image/jpeg'}]
g = {'asset': {'version': '2.0', 'generator': 'ureoelh lite-glb'}, 'scene': j.get('scene', 0), 'scenes': j['scenes'], 'nodes': j['nodes'], 'meshes': meshes,
     'materials': [{'name': 'dog', 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .8}}],
     'textures': [{'source': 0}], 'images': images, 'buffers': [{'byteLength': len(out)}], 'bufferViews': views, 'accessors': accs}
while len(out) % 4: out.append(0)
g['buffers'][0]['byteLength'] = len(out); js = json.dumps(g, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
open(dst, 'wb').write(b'glTF' + struct.pack('<II', 2, 12+8+len(js)+8+len(out)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(out)) + b'BIN\0' + bytes(out))
print(dst, round((12+8+len(js)+8+len(out))/1e6, 2), 'MB')
