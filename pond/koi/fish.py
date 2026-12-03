"""Top-down koi: tapered spine, forked caudal fin, scales and dorsal markings."""
from dataclasses import dataclass
import numpy as np

@dataclass(frozen=True)
class Livery:
    pearl: tuple
    patch: tuple
    dark: tuple
    cuts: tuple
    length: float

FISH = (
    Livery((230,216,178),(231,89,40),(117,49,32),(.21,.60), 27.0),
    Livery((195,127,49),(246,194,91),(115,75,32),(.35,.75), 23.5),
    Livery((226,228,212),(175,195,193),(90,116,117),(.30,.72), 24.0),
    Livery((217,206,181),(230,99,56),(76,80,80),(.14,.49,.82), 27.5),
    Livery((228,144,67),(250,187,99),(153,73,36),(.18,.63), 23.0),
    Livery((218,226,216),(206,103,62),(76,92,102),(.26,.68), 25.5),
)

def smooth(a,b,v):
    z=np.clip((v-a)/(b-a),0,1)
    return z*z*(3-2*z)

def draw(i, pose, t, period, X, Y, colors, bg, glyph):
    px,py,heading,speed=pose
    f=FISH[i]
    ix=np.flatnonzero(abs(X[0]-px)<23); iy=np.flatnonzero(abs(Y[:,0]-py)<23)
    if not len(ix) or not len(iy): return
    reg=np.s_[iy[0]:iy[-1]+1, ix[0]:ix[-1]+1]
    dx,dy=X[reg]-px,Y[reg]-py
    c,s=np.cos(heading),np.sin(heading)
    # u runs from blunt nose through trunk to tail. The bend starts behind the head.
    u=(.34*f.length-(dx*c+dy*s))/f.length
    v=-dx*s+dy*c
    a=2*np.pi*t/period
    phase=(int(period*(1.45+.11*i))*a+i*2.399)-u*5.7
    bend=(.12+2.13*np.clip(u,0,1)**2)*np.sin(phase)
    bend+=1.5*np.sin(a*(2+i%3)+i)*smooth(.20,1.0,u)
    v=v-bend
    width=np.interp(u,[0,.045,.13,.28,.45,.62,.76,.81],[.10,1.9,2.70,3.23,2.70,1.58,.83,.57])
    body=(u>0)&(u<.81)&(abs(v)<width)
    tailw=.48+2.73*smooth(.75,1.03,u)
    fork=(u < 1.125-.117*np.exp(-(v/1.09)**2))
    tail=(u>.75)&fork&(abs(v)<tailw*(1-.33*smooth(1.02,1.125,u)))
    wing=(u>.24)&(u<.54)&(abs(v)>width*.67)&(abs(v)<width+1.9*np.sin(np.clip((u-.24)/.30,0,1)*np.pi))
    rear=(u>.56)&(u<.75)&(abs(v)>width*.83)&(abs(v)<width+.65*np.sin(np.clip((u-.56)/.19,0,1)*np.pi))
    fin=(tail|wing|rear)&~body
    vals=np.clip(1-abs(v)/np.maximum(width,.5),0,1)
    scales=(np.sin(u*f.length*4.5+np.cos(v*3.2)*.96)*np.cos(v*3.5))*.22
    h=(.56+.44*vals+scales*.29)
    pattern=np.zeros(u.shape)
    for j,cut in enumerate(f.cuts):
        uu=(u-cut+.027*np.sin(v*2.1+i+j)+.019*np.sin(v*4.9+j*2))
        vv=v-((-1)**(j+i))*(.40+(.38 if i==3 else .0))
        pattern=np.maximum(pattern,1-smooth(.70,1.13,(uu/(.082+.009*((i+j)%3)))**2+(vv/(1.85+.16*((i+2*j)%4)))**2))
    pearl=np.asarray(f.pearl); patch=np.asarray(f.patch); dark=np.asarray(f.dark)
    tint=pearl+(patch-pearl)*pattern[...,None]
    if i in (3,5):
        ss=(u-(.46 if i==3 else .63)+.03*np.sin(v*2.3))**2/.007+(v+.88)**2/1.3
        k=1-smooth(.60,1.22,ss)
        tint=tint+(dark-tint)*k[...,None]*.86
    light=.86+.12*np.exp(-((px-X.shape[1]*.50)/36)**2)
    layer=colors[reg]; plate=bg[reg]; mask=glyph[reg]
    if np.any(fin):
        ribs=.76+.22*np.cos(5.3*v-14*u+np.sin(phase))
        layer[fin]=(patch*(.17+.28*ribs[fin,None])+pearl*.09)*light
        plate[fin]=plate[fin]*.60+patch*.034
        mask[fin]=np.where(ribs[fin]>.86,58,np.where(dx[fin]*dy[fin]>0,92,47))
    if np.any(body):
        layer[body]=np.clip(tint[body]*(h[body,None]*light),0,255)
        plate[body]=plate[body]*.35+tint[body]*(.073+.15*vals[body,None])
        shades=np.array(list(map(ord,":;=+oxO#%@")))
        indices=np.clip(((.59*vals+scales+.20)*len(shades)).astype(int),0,len(shades)-1)
        mask[body]=shades[indices[body]]
    eye=body&(abs(u-.115)<.033)&(abs(abs(v)-1.52)<.55)
    layer[eye]=(241,231,197); plate[eye]=np.array((24,21,20)); mask[eye]=ord('o')
    mouth=body&(u<.06); mask[mouth]=ord('~')
