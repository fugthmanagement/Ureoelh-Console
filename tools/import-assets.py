#!/usr/bin/env python3
"""Imports the owner's asset packs into public/assets (web-ready copies in models/, originals in raw/) and rebuilds
public/assets/models/index.json: every model gets pack, category, style, format, tags and the game files that use it.
Usage: python3 tools/import-assets.py <extracted-packs-dir> <uploads-dir>   (re-runnable; it only adds/updates)"""
import glob, json, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(__file__))
import obj2glb as O

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PUB = os.path.join(ROOT, 'public'); MOD = os.path.join(PUB, 'assets', 'models'); RAW = os.path.join(PUB, 'assets', 'raw')
EX, UP = sys.argv[1], sys.argv[2]
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
words = lambda s: [w.lower() for w in re.findall(r'[A-Z]?[a-z]+|[A-Z]+(?![a-z])|\d+x\d+', re.sub(r'^SM_', '', s)) if not w.isdigit()]
def cp(src, dst): os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(src, dst)
index = json.load(open(os.path.join(MOD, 'index.json')))
models = {m['id']: m for m in index['models']}
packs = {p['id']: p for p in index.get('packs', [])}
def pack(pid, name, author, lic, style, notes='', raw=None, fmt='glb'):
    packs[pid] = {'id': pid, 'name': name, 'author': author, 'license': lic, 'style': style, 'formats': fmt, 'raw': raw, 'notes': notes}
def add(id, file, pid, category, tags, fmt='glb', **extra):
    p = packs[pid]
    models[id] = {'id': id, 'file': file, 'pack': p['name'], 'packId': pid, 'category': category, 'style': p['style'], 'format': fmt, 'tags': sorted(set(tags)), **extra}

# ---- 1. Guardian Dog
pack('guardian-dog', 'Guardian Dog', 'owner upload', 'unknown, confirm with seller', 'stylized animated', 'single 26 MB GLB with rig/animations if present')
g = glob.glob(f'{EX}/Guardian_Dog_GLB/**/*.glb', recursive=True)[0]; cp(g, f'{MOD}/animals/guardian-dog.glb')
add('animals/guardian-dog', 'assets/models/animals/guardian-dog.glb', 'guardian-dog', 'animals', ['dog', 'guardian', 'animal', 'companion', 'ally', 'animated'])

lite = f'{MOD}/animals/guardian-dog-lite.glb'  # made by tools/lite-glb.py (7.6 MB game copy of the 26 MB original)
if os.path.exists(lite): add('animals/guardian-dog-lite', 'assets/models/animals/guardian-dog-lite.glb', 'guardian-dog', 'animals', ['dog', 'guardian', 'animal', 'companion', 'lite', 'game-ready'], notes='Game copy used by Vector Strike: base colour only, 1024 texture')

# ---- 2. City Kit buildings
pack('city-kit', 'City Kit (buildings)', 'owner upload', 'unknown (Kenney-style kit), confirm', 'low-poly', 'adds buildings to the existing city props in models/city')
n = {}
for f in sorted(glob.glob(f'{EX}/City_Kit-glb/*.glb'), key=lambda p: (re.sub(r'-[A-Za-z0-9]{10}\.glb$|\.glb$', '', os.path.basename(p)), '-' in os.path.basename(p))):
    base = re.sub(r'-[A-Za-z0-9]{10}\.glb$|\.glb$', '', os.path.basename(f)); n[base] = n.get(base, 0) + 1
    nm = f'{slug(base)}-{n[base]}'; cp(f, f'{MOD}/city-kit/{nm}.glb')
    add(f'city-kit/{nm}', f'assets/models/city-kit/{nm}.glb', 'city-kit', 'buildings', words(base) + ['building', 'city'])

# ---- 3. Japan Street Modular Pack Lite (glTF web-ready, FBX raw)
J = f'{EX}/JapanStreetModularPackLite_glTF/JapanStreetModularPackLite'
pack('japan-street', 'Japan Street Modular Pack Lite', 'AlleyBits', 'Royalty-free commercial use, no attribution (see japan-street/LICENSE.txt)', 'modular realistic low-poly',
     'Modular alley: floors, roofs, walls, fixtures, street props. Assembly/ has prefab and scene layout JSON.', 'assets/raw/japan-street-fbx', 'gltf + fbx')
for sub in ('glTF', 'Textures', 'Assembly'):
    for f in glob.glob(f'{J}/{sub}/*'): cp(f, f'{MOD}/japan-street/{sub}/{os.path.basename(f)}')
for f in glob.glob(f'{J}/Documentation/*'): cp(f, f'{MOD}/japan-street/{os.path.basename(f)}')
for f in glob.glob(f'{EX}/JapanStreetModularPackLite_FBX/**/*', recursive=True):
    if os.path.isfile(f): cp(f, f'{RAW}/japan-street-fbx/{os.path.relpath(f, EX + "/JapanStreetModularPackLite_FBX")}')
for f in sorted(glob.glob(f'{J}/glTF/*.gltf')):
    b = os.path.basename(f)[:-5]; w = words(b); part = {'street': 'streetscape'}.get(w[0], w[0]) if w else 'misc'
    add(f'japan/{slug(b[3:])}', f'assets/models/japan-street/glTF/{b}.gltf', 'japan-street', 'japan-' + part, w + ['japan', 'street', 'modular'], 'gltf')

# ---- 4. Single-file OBJ packs -> one GLB each
def objpack(pid, name, srcdir, outdir, category, style, extra_tags, notes, rawname):
    pack(pid, name, 'owner upload', 'unknown, confirm with seller', style, notes, f'assets/raw/{rawname}', 'glb (converted from obj)')
    for f in sorted(glob.glob(f'{srcdir}/*.obj')):
        b = os.path.basename(f)[:-4]; cp(f, f'{RAW}/{rawname}/{b}.obj')
        v, vt, vn, objs, lib = O.parse_obj(f); mats = O.parse_mtl(os.path.join(os.path.dirname(f), lib or ''))
        if lib and os.path.exists(os.path.join(os.path.dirname(f), lib)): cp(os.path.join(os.path.dirname(f), lib), f'{RAW}/{rawname}/{lib}')
        if not objs: continue
        nm = slug(re.sub(r'^SM_', '', b)); open(f'{MOD}/{outdir}/{nm}.glb', 'wb') if os.makedirs(f'{MOD}/{outdir}', exist_ok=True) is None else 0
        open(f'{MOD}/{outdir}/{nm}.glb', 'wb').write(O.build_glb(objs, v, vt, vn, mats, os.path.dirname(f)))
        add(f'{outdir}/{nm}', f'assets/models/{outdir}/{nm}.glb', pid, category, words(b) + extra_tags, tris=O.tris(objs))
    for t in glob.glob(f'{srcdir}/**/*.png', recursive=True): cp(t, f'{RAW}/{rawname}/{os.path.relpath(t, srcdir)}')
fd = os.path.dirname(glob.glob(f'{EX}/Cute_Furniture_Free_obj/**/Bed_07.obj', recursive=True)[0])
objpack('cute-furniture', 'Cute Furniture Free', fd, 'furniture', 'furniture', 'cute low-poly', ['furniture', 'interior', 'home'],
        'Colour only: the texture atlas (textures/Textures_4.png) was not in the upload. Add it to assets/raw/cute-furniture/textures and re-run to get textured models.', 'cute-furniture')
od = os.path.dirname(glob.glob(f'{EX}/OBJ_1/**/SM_Bed_8.obj', recursive=True)[0])
objpack('interior-props', 'Interior Props (OBJ_1)', od, 'interior', 'props', 'low-poly', ['interior', 'prop', 'home'], 'Rooms, kitchen, gym and household props.', 'interior-props')

# ---- 5. Big multi-object OBJ files, split per object (mtl files were not uploaded -> placeholder colours)
def splitpack(pid, name, fname, outdir, prefix, category, style, color, tags, rawname):
    pack(pid, name, 'owner upload', 'unknown, confirm with seller', style, 'Material (.mtl) file was not in the upload, so models use a placeholder colour until it is added.', f'assets/raw/{rawname}', 'glb (converted from obj)')
    src = glob.glob(f'{UP}/*{fname}')[0]; cp(src, f'{RAW}/{rawname}/{fname}')
    v, vt, vn, objs, _ = O.parse_obj(src)
    for i, o in enumerate(objs, 1):
        m = re.match(r'(?:house_|SM_Grass_)?(\d+)', o['name']); num = m.group(1) if m else str(i)
        nm = f'{prefix}-{int(num):03d}' if prefix == 'tree' else f'{prefix}-{int(num):02d}'
        os.makedirs(f'{MOD}/{outdir}', exist_ok=True)
        open(f'{MOD}/{outdir}/{nm}.glb', 'wb').write(O.build_glb([o], v, vt, vn, {}, '', color))
        add(f'{outdir}/{nm}', f'assets/models/{outdir}/{nm}.glb', pid, category, [prefix] + tags, tris=O.tris([o]))
splitpack('lowpoly-trees', 'LowPoly Tree Collection 01', 'LowPoly_Tree_Collection_01_obj.obj', 'trees', 'tree', 'nature', 'low-poly', [.31, .54, .24], ['tree', 'nature', 'plant', 'forest'], 'lowpoly-trees')
splitpack('lowpoly-houses', 'LowPoly House 20 Pack', 'LowPoly_House_20_Pack_obj.obj', 'houses', 'house', 'buildings', 'low-poly', [.79, .72, .6], ['house', 'building', 'village', 'home'], 'lowpoly-houses')
splitpack('stylized-grass', 'Free Pack - Stylized Grass', 'Free_Pack_-_Stylized_Grass.obj', 'grass', 'grass', 'nature', 'stylized', [.44, .68, .28], ['grass', 'nature', 'plant', 'foliage'], 'stylized-grass')

# ---- 6. Categorise models that were already in the repo, and wire every model to the game files that use it
CAT = {'cars': 'vehicles', 'military': 'vehicles', 'train': 'vehicles', 'city': 'city', 'enemies': 'characters', 'men': 'characters', 'women': 'characters', 'farm': 'farm',
       'fish': 'animals', 'sea': 'sea', 'guns': 'weapons', 'turrets': 'weapons', 'survival': 'survival', 'post': 'post-apocalypse'}
for m in models.values():
    if 'packId' not in m:
        pid = slug(m.get('pack', 'misc'))
        if pid not in packs: pack(pid, m.get('pack', 'misc'), 'Quaternius via poly.pizza', index['license'], 'low-poly', 'already in the repo before the library', None)
        m['packId'] = pid
    d = m['id'].split('/')[0]
    if 'category' not in m: m['category'] = CAT.get(d, d)
    m.setdefault('style', 'low-poly'); m.setdefault('format', 'glb')
GAME = {'vector': 'Vector Strike III', 'city': 'City Breakout', 'qicube': 'QI Cube', 'murim': 'Murim', 'model-kit': 'ModelKit (all games)', 'world-rpg': 'World RPG', 'sports': 'Sports', 'harvest': 'Harvest Empire', 'genesis': 'Genesis'}
def gamename(f):
    b = os.path.basename(f)
    for k, v in GAME.items():
        if b.startswith(k): return v
    return b
src = {f: open(f, errors='ignore').read() for f in glob.glob(f'{PUB}/*.js') + glob.glob(f'{PUB}/*.html') if os.path.basename(f) not in ('sw.js', 'offline.js', 'app.js', 'index.html', 'games.js')}
for m in models.values():
    nm = m['id'].split('/')[-1]; hits = set()
    for f, t in src.items():
        if m['file'] in t or f"'{m['id']}'" in t or f'"{m["id"]}"' in t or f'/{nm}.glb' in t: hits.add(gamename(f))
    m['games'] = sorted(hits)
index['models'] = sorted(models.values(), key=lambda m: m['id']); index['packs'] = sorted(packs.values(), key=lambda p: p['id'])
index['categories'] = sorted({m['category'] for m in models.values()})
with open(os.path.join(MOD, 'index.json'), 'w') as fh:
    fh.write('{\n "license": %s,\n "packs": [\n%s\n ],\n "categories": %s,\n "models": [\n%s\n ]\n}\n' % (
        json.dumps(index['license']), ',\n'.join('  ' + json.dumps(p, separators=(',', ':')) for p in index['packs']), json.dumps(index['categories']),
        ',\n'.join('  ' + json.dumps(m, separators=(',', ':')) for m in index['models'])))
print(len(models), 'models,', len(packs), 'packs')
