from pathlib import Path
from html import escape
import argparse,json,math,random,shutil
root=Path(__file__).resolve().parent
ap=argparse.ArgumentParser();ap.add_argument('output',type=Path);out=ap.parse_args().output.resolve()
out.mkdir(exist_ok=True)
shutil.copyfile(root/'site.css',out/'portfolio.css')
data=json.loads((root/'projects.json').read_text())
art=out/'folio-media'; art.mkdir(exist_ok=True)
url='https://rehanjafar.github.io/rehanjafar/'
github='https://github.com/rehanjafar'
linkedin='https://www.linkedin.com/in/rehan-jafar'
xlink='https://x.com/rehanjfr'
E=escape
def svg(inner,w=680,h=370,bg=None,label=''):
 return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{E(label,quote=True)}">'+(f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else '')+inner+'</svg>'
def path(points,color,width=1,opacity=1):
 return '<polyline fill="none" stroke="%s" stroke-width="%s" opacity="%s" stroke-linecap="round" stroke-linejoin="round" points="%s"/>'%(color,width,opacity,' '.join(f'{x:.1f},{y:.1f}' for x,y in points))
def txt(x,y,t,c='#b1c5ad',size=14):
 return f'<text x="{x}" y="{y}" fill="{c}" font-family="monospace" font-size="{size}" letter-spacing="1">{E(t)}</text>'
def circ(x,y,r,c,op=1):
 return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{c}" opacity="{op:.2f}"/>'
def rect(x,y,w,h,c,rx=0,stroke='none'):
 return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{c}" stroke="{stroke}"/>'
def hero():
 rng=random.Random(72);bits=[]
 bits.append('<defs><radialGradient id="fade"><stop stop-color="#5c896a" stop-opacity=".3"/><stop offset="1" stop-color="#152720" stop-opacity="0"/></radialGradient></defs><ellipse cx="354" cy="257" rx="314" ry="191" fill="url(#fade)"/>')
 for k in range(26):
  p=[]
  for i in range(91):
   a=i/90*math.tau; f=1+.067*math.cos(3*a+.3*k)+.04*math.sin(5*a+.19*k)
   r=0.8+k*6.45
   x=349+math.cos(a)*r*1.74*f+12*math.sin(k*.14)
   y=249+math.sin(a)*r*.75*f+22*math.cos(a+.09*k)
   p.append((x,y))
  bits.append(path(p,['#6caa87','#739e7a','#6e9581','#b1c88a'][k%4],.8 if k%5 else 1.5,.22+k*.011))
 for i in range(480):
  x=rng.uniform(60,640);y=rng.uniform(65,430)
  if rng.random()<.72 and ((x-350)/310)**2+((y-250)/191)**2<1:
   bits.append(circ(x,y,rng.choice([.4,.65,.9,1.25]),rng.choice(['#6a9e79','#b2d391','#cce790','#547c70']),rng.uniform(.14,.68)))
 # A segmented, slightly curved surface current. Its tail fades into the contours.
 for k in range(25):
  u=k/24
  x=174+325*u; y=331-168*u+25*math.sin(u*5.7)
  op=.2+.65*math.sin(math.pi*u)
  for j in range(3):
   w=5+int(20*math.sin(math.pi*u))*((3-j)/3)
   bits.append(path([(x-w,y+4*j),(x+w,y+4*j-3)],('#daee9f','#a5cf80','#6fac82')[j],1.05,op))
 for x,y,n in [(108,134,'01'),(522,125,'02'),(507,359,'03')]:
  bits.extend([path([(x-7,y),(x+7,y)],'#a8c592',.7,.8),path([(x,y-7),(x,y+7)],'#a8c592',.7,.8),txt(x+11,y+4,n,'#a8c592',11)])
 bits.append('<circle cx="512" cy="125" r="38" fill="none" stroke="#a8c592" opacity=".23" stroke-dasharray="2 4"/>')
 return svg(''.join(bits),680,486,label='Procedural contour study with a bright current crossing a dithered field')
(art/'current.svg').write_text(hero())
def diagram(d):
 s=d['slug']; p=[]; bg,bright,soft = {
 'local-engineer':('#192722','#d5f097','#597961'),'wasp-workspaces':('#20283b','#c3d2ff','#7082aa'),
 'pedot-multiphysics':('#182b27','#b7edd2','#6b9f85'),'toggle':('#e9cabd','#d48c85','#7b5157'),
 'waterloo-safari-reader':('#26322d','#d7efa9','#758d71'),'access-relay':('#243044','#c9d9f2','#7896ab'),
 'iris':('#302740','#e1c9f8','#a28bb8'),'window-test':('#39312c','#ffe0ac','#9c765c')}[s]
 p.append(txt(30,36,d['domain'].upper(),soft,12))
 if s=='local-engineer':
  p.append(rect(50,75,580,246,'#101b18',8,'#455f4d'))
  p.extend(circ(69+i*12,94,2.5,soft) for i in range(3));p.append(path([(50,109),(630,109)],'#455f4d'))
  for y,label in [(148,'engineer queue repo "review patch"'),(190,'BASE COMMIT    pinned'),(226,'LOCAL RUN      patch ready'),(263,'REVIEW         waiting for a human')]:
   p.append(txt(77,y,('› ' if y==148 else '  ')+label,bright if y in (148,263) else soft,17 if y==148 else 14))
  p.append(txt(77,297,'DISPOSABLE WORKSPACE  /  NO AUTO-APPLY',soft,11))
 elif s=='pedot-multiphysics':
  rng=random.Random(712)
  for j in range(7):
   p.append(path([(105+i*7,67+j*38+7*math.sin(i*.13+j)) for i in range(68)],soft,.65,.38))
  p.extend([path([(100,64),(100,312)],bright,2),path([(578,64),(578,312)],bright,2)])
  def grow(x,y,a,size,depth):
   if depth==0:return
   ex=x+size*math.cos(a);ey=y+size*math.sin(a)
   p.append(path([(x,y),((x+ex)/2,(y+ey)/2+rng.uniform(-4,4)),(ex,ey)],bright,.5+depth*.46,.42+depth*.115))
   for da in [rng.uniform(-.25,.28),rng.choice([-1,1])*rng.uniform(.27,.95)]:
    grow(ex,ey,a+da,size*rng.uniform(.59,.79),depth-1)
  for j in range(5):grow(102,100+j*45,rng.uniform(-.35,.35),95+rng.randint(-20,20),5)
  p.append(txt(100,345,'BRANCHING GROWTH  /  ILLUSTRATION',soft,11))
 elif s=='toggle':
  p.append(rect(133,77,411,242,'#fff6ec',14,'#b98987'))
  p.append(txt(162,111,'TOGGLE  /  HABITS','#7f4c58',15))
  p.extend([circ(502,105,10,'#ae6c70'),path([(493,102),(493,91),(501,97),(510,92),(511,103)],'#ae6c70',5)])
  for j,n in enumerate(['Read','Move','Make']):
   p.append(txt(159,168+j*49,n,'#7f4c58',13))
   for k in range(7):
    p.append(rect(250+k*36,147+j*49,23,23,[bright,'#f3ded1'][(k+j*3)%5==0 or k>4],5))
    if k<5 and (k+j*3)%5!=0:p.append(path([(256+k*36,158+j*49),(260+k*36,162+j*49),(267+k*36,154+j*49)],'#712f44',1.4))
  p.append(txt(159,302,'WEEK AT A GLANCE',soft,11))
 else:
  steps=d.get('flow',[])
  if s=='wasp-workspaces':
   p.extend([rect(205,74,404,217,'none',8,soft),txt(225,102,'WORKSPACE BOUNDARY',bright,11)])
  for i,st in enumerate(steps):
   xx=43+i*154; yy=153+(i%2)*24
   if i<len(steps)-1:
    p.append(path([(xx+131,yy+39),(xx+143,yy+39),(xx+143,153+((i+1)%2)*24+39),(xx+154,153+((i+1)%2)*24+39)],soft,1.4))
   p.append(rect(xx,yy,131,78,bg,3,bright if i in (1,3) else soft));p.append(txt(xx+12,yy+26,f'{i+1:02}',soft,11))
   p.append(txt(xx+12,yy+54,st,bright,12))
  p.append(txt(43,325,'SCHEMATIC  /  '+s.upper().replace('-',' '),soft,11))
 return svg(''.join(p),680,370,bg,d['figure'])
for d in data:
 s=d['slug']
 if s not in ('after-the-rain','reef-relief'):(art/f'{s}.svg').write_text(diagram(d))
(art/'mark.svg').write_text(svg('<circle cx="32" cy="32" r="30" fill="#d9ef9f"/><path d="M16 43 30 14l20 29h-7L30 24 22 43Z" fill="#162821"/><circle cx="33" cy="39" r="3" fill="#162821"/>',64,64,label='Rehan Jafar'))
def begin(title,desc,where='',prefix=''):
 return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(title)}</title><meta name="description" content="{E(desc,quote=True)}"><link rel="canonical" href="{url}{where}"><meta property="og:title" content="{E(title,quote=True)}"><meta property="og:description" content="{E(desc,quote=True)}"><meta property="og:type" content="website"><meta property="og:url" content="{url}{where}"><meta property="og:image" content="{url}media/pond-plate.png"><meta name="theme-color" content="#101b19"><link rel="icon" href="{prefix}folio-media/mark.svg" type="image/svg+xml"><link rel="stylesheet" href="{prefix}portfolio.css"></head><body><a class="skip" href="#main">Skip to content</a><header class="head"><div class="wrap"><a class="wordmark" href="{prefix or './'}"><span class="mark" aria-hidden="true">R</span>Rehan Jafar</a><nav class="nav" aria-label="Main"><a href="{prefix}#work">Work</a><a href="{prefix}#lab">Lab</a><a href="{prefix}#about">About</a><a href="{linkedin}">LinkedIn</a></nav></div></header>'''
def end():
 return f'''<footer class="foot"><div class="wrap"><div class="foot-row"><div><span class="label">Contact</span><h2>Say hello.</h2></div><nav class="foot-links" aria-label="Contact"><a href="{github}">GitHub</a><a href="{linkedin}">LinkedIn</a><a href="{xlink}">X</a></nav></div><p class="copyright label">Rehan Jafar · Waterloo, Canada</p></div></footer></body></html>'''
def card(d):
 return f'''<article class="card"><a href="work/{d['slug']}/"><div class="frame"><img src="folio-media/{d['slug']}.svg" width="680" height="370" alt="" loading="lazy"></div><div class="info"><span class="label">{E(d['domain'])} · {E(d['status'])}</span><h3>{E(d['title'])}</h3><p>{E(d['summary'])}</p></div></a></article>'''
def row(d):
 return f'''<a class="row" href="work/{d['slug']}/"><div><span class="label">{E(d['domain'])}</span><h3>{E(d['title'])}</h3></div><p>{E(d['summary'])}</p><strong>Case study<span hidden> on {E(d['title'])}</span></strong></a>'''
intro='I study computer science at the University of Waterloo. I build tools that keep people in control, and simulations that make invisible systems visible.'
home=begin('Rehan Jafar · Software and simulations',intro)+f'''<main id="main"><section class="hero"><div class="wrap"><div class="hero-grid"><div class="intro"><span class="label">Software · Simulation · Waterloo</span><h1><span>Rehan</span><span><em>Jafar.</em></span></h1><p>{intro}</p><div class="hero-links"><a class="action" href="#work">See my work</a><a class="quiet" href="{github}">GitHub</a></div></div><figure class="hero-art"><img src="folio-media/current.svg" width="680" height="486" alt="Fine green contour lines and scattered points with a bright current crossing the middle"><figcaption class="label"><span class="caption-a">Surface current</span><span>Procedural study</span></figcaption></figure></div></div></section><div class="ticker"><div class="wrap label"><span>Selected work and experiments</span><span>Developer tools / creative code</span><span>Waterloo, ON</span></div></div>
<section class="section wrap" id="work"><div class="section-head"><div><span class="label">Case studies</span><h2>Selected work.</h2></div><p>Four projects, from local developer tools to a model of how conductive materials grow.</p></div><div class="projects">{''.join(map(card,data[:4]))}</div></section>
<section class="section lab" id="lab"><div class="wrap"><div class="section-head"><div><span class="label">Experiments</span><h2>The lab.</h2></div><p>Procedural art, physical metaphors for data, and small prototypes for specific problems.</p></div><div class="rows">{''.join(map(row,data[4:]))}</div></div></section>
<section class="section about" id="about"><div class="wrap"><div><span class="label">A little more</span><h2>About me.</h2></div><div class="about-copy"><p>I’m Rehan, a computer science student at the University of Waterloo. My projects tend to start with a question: can a coding tool hand back something worth reviewing? Can a team scheduler respect a permission change after the job starts? Can an ASCII pond feel alive?</p><p>I like projects where the tool and the interface have to agree about what is happening. That can mean designing a narrow local permission boundary, choosing what a numerical model should report, or making a tiny animation work inside a README.</p><span class="label">Based in Waterloo, Ontario</span></div></div></section></main>'''+end()
(out/'index.html').write_text(home)
for i,d in enumerate(data):
 s=d['slug']; p=out/'work'/s;p.mkdir(parents=True,exist_ok=True)
 lead=begin(f"{d['title']} · Rehan Jafar",d['summary'],f'work/{s}/','../../')
 media={
 'after-the-rain':'<video controls playsinline preload="none" poster="../../media/pond-plate.png" width="950" aria-label="After the Rain, a procedural ASCII koi pond"><source src="../../media/pond-blueprint.mp4" type="video/mp4"> <a href="https://github.com/rehanjafar">Watch the original on GitHub</a></video>',
 'reef-relief':'<picture><source media="(prefers-reduced-motion: reduce)" srcset="../../folio-media/relief-poster.webp"><img src="../../folio-media/relief.gif" width="900" height="274" alt="An isometric commit calendar with raised green columns"></picture>'
 }.get(s,f'<img src="../../folio-media/{s}.svg" width="680" height="370" alt="{E(d["figure"],quote=True)}">')
 if s=='after-the-rain':
  d['figure']='Playback of the alternate blue-tinted render. The GitHub profile links to the original scene.'
 links=''.join(f'<a href="{E(b,quote=True)}">{E(a)}</a>' for a,b in [['View source',d['repo']],*d.get('extra',[])])
 flow=d.get('flow',[])
 flowhtml=f'<ol class="flow" style="--n:{len(flow)}">'+''.join(f'<li><span class="label">{j+1:02}</span>{E(v)}</li>' for j,v in enumerate(flow))+'</ol>' if flow else ''
 sections=''.join(f'<section><h2>{E(a)}</h2><p>{E(b)}</p></section>' for a,b in d['sections'])
 n=data[(i+1)%len(data)]
 (p/'index.html').write_text(lead+f'''<main class="case wrap" id="main"><a class="back" href="../../#{'work' if i<4 else 'lab'}">Back to {'selected work' if i<4 else 'the lab'}</a><header class="case-head"><div><div class="label">{E(d['domain'])}</div><h1>{E(d['title'])}</h1><p class="lead">{E(d['lead'])}</p></div><dl class="meta"><div><dt class="label">Stack</dt><dd>{E(d['stack'])}</dd></div><div><dt class="label">Status</dt><dd>{E(d['status'])}</dd></div></dl></header><figure class="case-art">{media}<figcaption>{E(d['figure'])}</figcaption></figure><nav class="case-links" aria-label="Project links">{links}</nav>{flowhtml}<div class="body-copy">{sections}</div><aside class="next"><a href="../{n['slug']}/"><span class="label">Up next</span><h2>{E(n['title'])}</h2></a></aside></main>'''+end())
paths=['']+[f"work/{d['slug']}/" for d in data]
(out/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(f'<url><loc>{E(url+p)}</loc></url>' for p in paths)+'</urlset>\n')
