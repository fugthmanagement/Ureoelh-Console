# Draws one SVG thumbnail per game: python3 tools/make-thumbs.py
import re, random, html
src=open('public/games.js').read()
import subprocess, json, sys
js="global.window={};require('./public/games.js');console.log(JSON.stringify(window.Ureoelh.catalog.map(g=>[g.id,g.title,g.genre,g.color])))"
games=json.load(open(sys.argv[1])) if len(sys.argv)>1 else json.loads(subprocess.check_output(['node','-e',js]))
S=lambda d,f,extra='':f'<path d="{d}" fill="{f}" {extra}/>'
C=lambda x,y,r,f,e='':f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" {e}/>'
R=lambda x,y,w,h,f,rx=0,e='':f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{f}" {e}/>'
def icon(t,x,y,s=1,f='#fff'): return f'<text x="{x}" y="{y}" font-size="{58*s}" text-anchor="middle" fill="{f}">{t}</text>'
mountains=lambda:S('M0 130L60 55l35 40 55-70 60 75 45-35 65 65v30H0z','#10182c')+S('M0 160l90-55 70 35 80-50 80 60v10H0z','#070b16')
def pitch(c,line='#fff'): return S('M30 70h260l30 90H0z',c)+f'<g stroke="{line}" stroke-width="2" fill="none" opacity=".8"><path d="M160 70v90"/><ellipse cx="160" cy="112" rx="34" ry="17"/><path d="M30 70h260l30 90H0z"/></g>'
def road(): return S('M0 95h320v65H0z','#183044')+S('M140 70h40l90 90H50z','#252a38')+S('M157 78h6l8 82h-22z','#f4e7a8')
car=lambda c:S('M100 138l15-28q5-9 15-9h60q10 0 15 9l15 28v12H100z',c)+S('M127 108h66l10 22h-86z','#101a2c')+C(122,150,11,'#05070c')+C(198,150,11,'#05070c')+R(108,133,20,6,'#ff3b4f')+R(192,133,20,6,'#ff3b4f')
def scene(i,c):
    rnd=random.Random(i)
    if i=='qicube': return mountains()+C(160,78,44,c,'opacity=".25"')+icon('氣',160,106,1.7)+''.join(f'<path d="M{x} 8l-9 30" stroke="#bfe0ff" stroke-width="2"/>' for x in range(20,320,34))
    if i in('murim','rpg','necromancer','territory'):
        moon=C(245,42,24,{'necromancer':'#8dff9a','territory':'#ff7a5a'}.get(i,'#ffe9b0'))
        hero=S('M140 150l12-52h16l12 52z','#000')+C(160,88,11,'#000')+f'<path d="M172 108L222 62" stroke="{c}" stroke-width="6" stroke-linecap="round"/>'
        extra={'necromancer':''.join(C(x,135,9,'#8dff9a','opacity=".8"') for x in (60,95,230,265)),'territory':S('M58 60h34l-8 10 8 10H62v55h-4z',c),'rpg':S('M40 140V95l18-16 18 16v45z','#000')}.get(i,''.join(C(rnd.randint(95,225),rnd.randint(45,120),2.5,c) for _ in range(22)))
        return moon+mountains()+extra+hero
    if i in('circuit','grandprix','parking','bus'):
        if i=='bus': return road()+R(105,62,110,82,c,14)+R(117,72,86,30,'#101a2c',5)+C(128,146,11,'#000')+C(192,146,11,'#000')
        if i=='parking': return R(0,60,320,100,'#2b303b')+''.join(R(x,70,4,80,'#fff') for x in (40,110,210,280))+car(c)+icon('P',250,100,1.1,'#ffe05a')
        return (''.join(R(x,rnd.randint(25,60),28,60,'#141a34',2) for x in range(4,320,36)) if i=='circuit' else mountains())+road()+car(c)
    if i=='soccer': return pitch('#1f7a46')+C(160,105,32,'#fff')+S('M160 92l13 10-5 15h-16l-5-15z','#111')
    if i=='hoops': return pitch('#b9732f')+R(122,18,76,48,'none',4,'stroke="#fff" stroke-width="4"')+f'<path d="M140 68h40l-8 26h-24z" fill="none" stroke="#fff"/>'+R(136,62,48,7,'#ff5a2a')+C(220,100,26,'#f08a24')+'<path d="M194 100h52M220 74v52" stroke="#3a1d00" stroke-width="3"/>'
    if i=='football': return pitch('#2c6b35')+'<ellipse cx="160" cy="92" rx="48" ry="27" fill="#8a4a24" transform="rotate(-20 160 92)"/>'+'<path d="M138 100l44-16M150 89l5 13M164 84l5 13" stroke="#fff" stroke-width="4"/>'
    if i=='tennis': return pitch('#2a62a8')+'<ellipse cx="140" cy="78" rx="34" ry="42" fill="none" stroke="#fff" stroke-width="7"/><path d="M152 118l18 36" stroke="#e44" stroke-width="10"/>'+C(214,70,17,'#d9ff3f')
    if i=='fps': return mountains()+S('M70 92h120l8-12h14v12h48v10h-60l-10 14h-30l-12 34h-24l8-34h-24l-30 22H60l14-30z','#e8eef2')+f'<circle cx="250" cy="55" r="22" fill="none" stroke="{c}" stroke-width="4"/><path d="M250 22v24M250 64v24M217 55h24M259 55h24" stroke="{c}" stroke-width="4"/>'
    if i=='snake': return f'<path d="M50 130h60V60h70v70h70V75" fill="none" stroke="{c}" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"/>'+C(250,75,5,'#000')+C(90,55,12,'#ff476f')
    if i in('blocks','words','pixels','cards','screws','color','match','marbles'):
        cols=['#ff5d73','#ffd34d','#4ee39a','#4cc4ff','#b57bff']
        if i=='blocks': return ''.join(R(36+x*42,22+y*22,38,18,cols[y],4) for x in range(6) for y in range(4))+C(170,126,9,'#fff')+R(130,142,80,10,'#fff',5)
        if i=='words': return ''.join(R(46+n*48,58,42,48,cols[n],8)+icon(ch,67+n*48,96,.62,'#10131f') for n,ch in enumerate('WORDS'))
        if i=='pixels': return ''.join(R(96+x*18,28+y*18,16,16,cols[(x*y+x)%5],2) for x in range(7) for y in range(6) if '0110110111111111111101111100011100'.ljust(42,'0')[y*7+x]=='1')
        if i=='cards': return ''.join(f'<g transform="rotate({a} 160 190)">'+R(132,40,56,82,'#fff',7)+icon(s,160,96,.9,col)+'</g>' for a,s,col in [(-22,'♠','#111'),(0,'♥','#d22'),(22,'♣','#111')])
        if i=='screws': return R(50,70,220,30,'#b9834a',8)+''.join(C(x,85,20,'#cfd8e3')+f'<path d="M{x-11} 85h22M{x} 74v22" stroke="#445" stroke-width="5"/>' for x in (85,160,235))
        if i=='color': return ''.join(R(62+n*52,35,36,105,'#ffffff22',16)+''.join(R(66+n*52,108-k*26,28,24,cols[(n+k)%5],9) for k in range(3)) for n in range(4))
        if i=='marbles': return ''.join(C(70+n*45,55+(n%2)*45,21,cols[n%5])+C(63+n*45,48+(n%2)*45,6,'#fff','opacity=".7"') for n in range(5))
        return ''.join(S(f'M{80+x*40} {30+y*36}l15 15-15 15-15-15z',cols[(x+y*2)%5]) for x in range(5) for y in range(3))
    if i=='target': return ''.join(C(160,85,r,'#fff' if k%2 else c) for k,r in enumerate((64,50,36,22,9)))+S('M225 30l-55 48 9 9z','#111')
    if i=='crew': return ''.join(C(x,78,17,col)+S(f'M{x-26} 150q0-52 26-52t26 52z',col) for x,col in ((95,'#4cc4ff'),(225,'#ffd34d'),(160,c)))
    if i=='rush': return R(84,102,152,24,'#d8913f',12)+R(80,88,160,16,'#6b3a1e',7)+S('M82 90h156l-14 8-20-6-22 8-26-7-28 7-24-8z','#ffd23f')+S('M84 82q4-50 76-50t76 50z','#e8a04a')+''.join(C(x,y,2.5,'#fff') for x,y in ((130,50),(160,42),(190,54),(148,64)))
    if i=='farm': return S('M0 110q160-40 320 0v50H0z','#3f8a45')+S('M110 115V75l40-30 40 30v40z','#c8453a')+R(137,85,26,30,'#5b2a1e')+C(250,45,22,'#ffd34d')+''.join(C(x,140,8,'#ff9a2a') for x in range(40,300,40))
    return icon('◆',160,105,1.6,c)
for i,title,genre,color in games:
    name=html.escape(title.split(':')[0].upper())
    svg=(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" font-family="system-ui,sans-serif" font-weight="900">'
      f'<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1022"/><stop offset=".6" stop-color="{color}" stop-opacity=".55"/><stop offset="1" stop-color="#05070f"/></linearGradient></defs>'
      f'<rect width="320" height="200" fill="#0b1022"/><rect width="320" height="200" fill="url(#b)"/>{scene(i,color)}<rect y="162" width="320" height="38" fill="#04060ccc"/>'
      f'<text x="160" y="188" text-anchor="middle" fill="#fff" font-size="{min(22,int(420/max(len(name),1)))}" letter-spacing="1">{name}</text></svg>')
    open(f'public/thumbs/{i}.svg','w').write(svg)
print(len(games))
