#!/usr/bin/env python3
"""Download only reusable recordings, retain attribution, and build the local player manifest."""
import json, pathlib, urllib.request, urllib.parse, time, re, html, subprocess
P=pathlib.Path('public/kid-audio'); P.mkdir(parents=True,exist_ok=True)
API='https://commons.wikimedia.org/w/api.php'
UA='UreoelhConsoleAudio/1.0 (https://github.com/fugthmanagement/Ureoelh-Console)'
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=45) as r: return r.read()
def api(**kw): return json.loads(get(API+'?'+urllib.parse.urlencode(dict(format='json',**kw))))
def clean(s): return html.unescape(re.sub('<[^>]+>','',s or '')).strip()
manifest={'music':[],'voice':{},'fx':{},'credits':[]}
def record(title,key,kind):
    try:
        pages=api(action='query',titles='File:'+title,prop='imageinfo',iiprop='url|extmetadata|mime',redirects=1)['query']['pages']
        page=next(iter(pages.values())); info=page['imageinfo'][0]; md=info['extmetadata']
        license=clean(md.get('LicenseShortName',{}).get('value',''))
        if not (license in ('CC0','Public domain','CC BY 2.0','CC BY 2.5','CC BY 3.0','CC BY 4.0','CC BY-SA 2.0','CC BY-SA 2.5','CC BY-SA 3.0','CC BY-SA 4.0')): return False
        if not info['mime'].startswith('audio/'): return False
        ext=pathlib.Path(urllib.parse.urlparse(info['url']).path).suffix
        name=kind+'-'+re.sub('[^a-z0-9-]','-',key.lower())+ext
        data=get(info['url'])
        if len(data)>15_000_000 or len(data)<100: return False
        (P/name).write_bytes(data)
        if kind=='music': manifest['music'].append({'name':key,'file':name})
        else: manifest[kind][key]=name
        manifest['credits'].append({'file':name,'title':page['title'],'artist':clean(md.get('Artist',{}).get('value','')),'license':license,'licenseUrl':md.get('LicenseUrl',{}).get('value',''),'source':info['descriptionurl'],'changes':'None'})
        print('OK',key,flush=True);time.sleep(.2);return True
    except Exception as e: print('Skipped',title,str(e),flush=True);return False
for title,key in [('Alphabet song.ogg','Alphabet Song'),('Mary Had a Little Lamb.ogg','Mary Had a Little Lamb'),("Mary's Lamb- Hale, Mason- 1831.ogg",'Marys Lamb Instrumental'),('Twinkle Twinkle Little Star plain.ogg','Twinkle Little Star'),('Hot Cross Buns.ogg','Hot Cross Buns'),('Pop Goes the Weasel.ogg','Pop Goes the Weasel'),('Three Little Kittens.ogg','Three Little Kittens'),('Doctor Foster.ogg','Doctor Foster')]: record(title,key,'music')
words='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty apple ball cat dog elephant fish grapes hat juice kite lion moon nest orange pig queen rainbow sun tree umbrella van whale xylophone zebra red blue yellow green purple circle square triangle star heart diamond banana strawberry watermelon eyes ear nose mouth hand foot car bus train airplane bicycle boat happy sad sleepy surprised calm angry wonderful'.split()+['ice cream','yo-yo']
for l in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ':
    if not record('En-us-'+l+'.ogg','en-US|letter-'+l.lower(),'voice'): record('En-us-'+l.lower()+'.ogg','en-US|letter-'+l.lower(),'voice')
for w in words: record('En-us-'+w.replace(' ','_')+'.ogg','en-US|'+w,'voice')
# Kenney's official CC0 pack, retain all 85 original sound files.
try:
    import zipfile, io
    url='https://kenney.nl/media/pages/assets/music-jingles/f37e530b9e-1677590399/kenney_music-jingles.zip'
    with zipfile.ZipFile(io.BytesIO(get(url))) as z:
        for entry in z.namelist():
            if not entry.lower().endswith('.ogg'): continue
            name='fx-'+pathlib.Path(entry).name
            (P/name).write_bytes(z.read(entry))
            manifest['credits'].append({'file':name,'artist':'Kenney','license':'CC0','licenseUrl':'https://creativecommons.org/publicdomain/zero/1.0/','source':'https://kenney.nl/assets/music-jingles','changes':'None'})
        for event, suffix in [('tap','PIZZI00.ogg'),('score','STEEL07.ogg'),('end','PIZZI07.ogg'),('fire','NES01.ogg')]:
            match=next((x['file'] for x in manifest['credits'] if x['file'].endswith(suffix)),None)
            if match: manifest['fx'][event]=match
except Exception as e: print('Kenney pack skipped:',e)

(P/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
print('Imported',len(manifest['music']),'music and',len(manifest['voice']),'voice files')
if not manifest['music'] or not manifest['voice']: raise SystemExit('No usable recordings in one or more required categories')
