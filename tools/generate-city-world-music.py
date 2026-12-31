"""Original game music, no external sample sources. Three independent 8-bar cues."""
import math,wave,subprocess,json,hashlib
from pathlib import Path
import numpy as np
sr=22050
out=Path(__file__).resolve().parents[1]/'public/audio/maverick-world';out.mkdir(parents=True,exist_ok=True)
styles={
 'street': {'title':'Sidewalk Signal','bpm':94,'chords':[(43,55,58,62,65),(46,58,62,65,69),(41,53,57,60,65),(48,60,63,67,70)],'melody':[(0.5,70), (1.75,65), (2.5,67), (3.5,62)],'mode':0},
 'house': {'title':'Neon Current','bpm':118,'chords':[(45,57,60,64,69),(40,52,55,59,64),(48,60,64,67,71),(43,55,57,62,67)],'melody':[(0.25,76),(1.5,74),(2.75,69),(3.25,72)],'mode':1},
 'beach': {'title':'Lantern Breeze','bpm':102,'chords':[(48,60,64,67,71),(45,57,60,64,67),(41,53,57,60,64),(43,55,59,62,66)],'melody':[(0.75,76),(1.5,72),(2.5,74),(3.25,71)],'mode':2}
}
def midi(n):return 440*2**((n-69)/12)
def synth(n,dur,shape,amp,seed=913):
 t=np.arange(max(1,round(dur*sr)))/sr; f=midi(n);x=2*np.pi*f*t
 if shape=='bass':
  y=(np.sin(x)+.22*np.sin(x*2)+.075*np.sin(x*3))*np.exp(-t*2.7)
  env=np.minimum(1,t/.012)*np.minimum(1,(dur-t)/.035)
 elif shape=='chord':
  y=(np.sin(x+.20*np.sin(2.001*x))+.34*np.sin(2*x)*np.exp(-2.6*t)+.14*np.sin(3*x)*np.exp(-4*t))*.76
  env=np.minimum(1,t/.045)*np.minimum(1,(dur-t)/.16)*(.6+.4*np.exp(-t*1.6))
 elif shape=='lead':
  y=np.sin(x+.8*np.exp(-t*12)*np.sin(x*2.002))+.27*np.sin(x*2)*np.exp(-t*6)+.12*np.sin(x*3)*np.exp(-t*9)
  env=np.minimum(1,t/.006)*np.exp(-t*4.2)*np.minimum(1,(dur-t)/.07)
 else:
  y=np.sin(x)+.35*np.sin(x*2)+.14*np.sin(x*4)
  env=np.minimum(1,t/.004)*np.exp(-t*12)*np.minimum(1,(dur-t)/.018)
 return (amp*y*np.maximum(0,env)).astype(np.float32)
def drum(kind,amp,rng):
 dur={'kick':.38,'snare':.20,'hat':.09,'rim':.12}[kind]
 t=np.arange(round(dur*sr))/sr; noise=rng.standard_normal(len(t));high=noise-np.roll(noise,1)
 if kind=='kick':
  phase=2*np.pi*(45*t+62*.045*(1-np.exp(-t/.045)));y=np.sin(phase)*np.exp(-t*12)+high*.035*np.exp(-t*100)
 elif kind=='snare':y=(high*.35+np.sin(2*np.pi*177*t)*.4*np.exp(-t*28))*np.exp(-t*23)
 elif kind=='hat':y=high*.45*np.exp(-t*52)
 else:y=(np.sin(t*2*np.pi*820)+.42*np.sin(t*2*np.pi*1190)+high*.14)*np.exp(-t*42)
 return amp*y*np.minimum(1,t/.002)
rows=[]
for key,c in styles.items():
 bpm=c['bpm'];beat=60/bpm;length=32*beat; N=round(length*sr);buf=np.zeros(N,dtype=np.float64);rng=np.random.default_rng(344+c['mode'])
 def add(at,y):
  inds=(round(at*sr)+np.arange(len(y)))%N;np.add.at(buf,inds,y)
 for bar in range(8):
  ch=c['chords'][bar%4];start=bar*4*beat;mode=c['mode']
  if mode==1:
   kicks=[0,1,2,3];snares=[1,3];hats=[.5,1.5,2.5,3.5];bass=[.5,1.5,2.5,3.5];chord_beats=[.25,1.75,2.5]
  elif mode==2:
   kicks=[0,1.75,3];snares=[1.5,3.5];hats=[.5,1,2.5,3];bass=[0,1.5,2.5,3.75];chord_beats=[.5,1.75,2.5,3.5]
  else:
   kicks=[0,1.75,2.5,3.25] if bar%2 else [0,1.5,2.75];snares=[1,3];hats=[.5,1.25,1.75,2.5,3.5,3.75];bass=[0,1.5,2.75];chord_beats=[0,.75,2.25]
  for k in kicks:add(start+k*beat,drum('kick',.40,rng))
  for k in snares:add(start+k*beat,drum('snare',.24 if mode!=2 else .15,rng))
  for k in hats:add(start+k*beat,drum('hat',.07 if mode==0 else .095,rng))
  if mode==2:
   for k in [1,2.75,3.65]:add(start+k*beat,drum('rim',.08,rng))
  for k in bass:
   note=ch[0]-(12 if mode!=2 else 0)+(7 if k>3 and bar%2 else 0);add(start+k*beat,synth(note,beat*(.43 if mode==1 else .65),'bass',.24))
  for k in chord_beats:
   for i,n in enumerate(ch[1:]):
    add(start+k*beat+i*.007,synth(n,beat*(.52 if mode==2 else .92),'plucked' if mode==2 else 'chord',.045 if mode==2 else .035))
  for j,(k,n) in enumerate(c['melody']):
   # Original motifs develop across both four-bar phrases. Chord response
   # uses selected notes with a distinct ascending answer in bars 3 and 7.
   if mode==0:note=n+([0,3,-2,2,0,3,5,-3][bar] if j%2==0 else [0,0,-3,2,0,2,4,-2][bar])
   else:note=n+([0,-2,0,2,0,5,3,-5][bar] if j in (0,3) else [0,-3,0,2,0,-2,5,-3][bar])
   if bar%4==3 and j==3:continue
   add(start+k*beat,synth(note,beat*.54,'lead',.10 if mode==2 else .085))
 # Circular room taps and soft compression deliberately preserve the loop seam.
 wet=buf.copy()
 for d,f in [(.071,.12),(.146,.08),(.239,.045)]:wet+=np.roll(buf,round(d*sr))*f
 wet=np.tanh(wet*1.6);wet=wet/max(.9,np.max(np.abs(wet)))*.85
 # Circular tails above preserve the musical phrase at the loop boundary.
 tmp=Path('/tmp/world-'+key+'.wav')
 with wave.open(str(tmp),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((wet*32767).astype('<i2').tobytes())
 f=out/(key+'.mp3');subprocess.run(['ffmpeg','-v','error','-y','-i',str(tmp),'-codec:a','libmp3lame','-q:a','5',str(f)],check=True)
 b=f.read_bytes()
 rows.append({'style':key,'title':c['title'],'bpm':bpm,'duration':round(length,3),'file':f.name,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'license':'CC0-1.0','source':'Original procedural instrumental; no samples, no external music.'})
(out/'manifest.json').write_text(json.dumps({'version':1,'license':'CC0-1.0','tracks':rows},indent=2)+'\n')
