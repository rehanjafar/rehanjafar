"""Dark water, reflected moon, phase-staggered rain and veined lily pads."""
import numpy as np
from .config import MOON

def mix(a,b,t): return a+(b-a)*t

class Pond:
    def __init__(self,X,Y,w,h,period,seed):
        rng=np.random.default_rng(seed+90)
        self.X,self.Y,self.w,self.h,self.period=X,Y,w,h,period
        self.grain=rng.random(X.shape)
        self.rain=[(rng.uniform(1,w-1),rng.uniform(1,h-1),rng.uniform(0,period),rng.uniform(2.7,4.9),rng.uniform(.45,1.0)) for _ in range(75)]
        self.lilies=[(.059,.19,7,.95),(.14,.11,4.3,2.15),(.012,.45,5.7,-.5),(.095,.68,6.2,-.44),
                     (.185,.90,4.0,.6),(.044,.89,8.5,1.5),(.895,.18,6.7,2.4),(.959,.30,8.5,2.8),
                     (.983,.67,5.40,-2.4),(.883,.83,5.6,-1.45),(.962,.94,8.2,-2.9),(.832,.936,3.3,2.6)]
        self.density=np.array(list(map(ord," .`',-:;=+*#%@")))

    def layer(self,t):
        X,Y=self.X,self.Y
        a=2*np.pi*t/self.period
        xn=(X/self.w-.5)*2; yn=(Y/self.h-.5)*2
        edge=np.clip(1-.46*(xn*xn+yn*yn),.18,1)
        waves=(.55+.22*np.sin(X*.18+Y*.77+3*a)+.13*np.sin(X*.49-Y*.46-4*a)+.10*np.sin(X*.66+Y*.23+5*a))
        stream=.58+.42*np.sin(Y*1.85+2*np.sin(X*.044+Y*.046)+a*3)*np.cos(X*.13-Y*.18-3*a)
        grainfield=.57+.43*np.sin(X*.21+Y*.51)*np.cos(X*.14-Y*.23)
        lum=(.019+.035*grainfield+.019*self.grain)*edge
        mx=(X-self.w*MOON[0])
        my=(Y-self.h*MOON[1])
        distort=(.45+.026*abs(my))*np.sin(Y*1.9+a*5)+.52*np.sin(Y*.72-a*3)
        rr=np.sqrt(((mx+distort)/18.2)**2+(my/16.2)**2)
        rim=np.exp(-((rr-.94)*6.8)**2)
        disc=np.clip(1.15-rr,0,1)
        glints=np.clip(.2+.76*waves+.29*stream,0,1)
        ref=(.89*disc**.51+.19*rim)*glints
        beam=np.exp(-((mx+2.6*np.sin(Y*.28+a)) / (12+max(self.h,1)*.044))**2)*np.exp(-abs(my)*.044)
        halo=np.exp(-rr*1.80)*.138
        lower=np.maximum(my,0)
        trail=np.exp(-(mx/(14.0+lower*.15))**2)*np.exp(-lower*.047)*(my>9)
        light=ref+halo+.080*beam+.141*trail*stream**4
        rip=np.zeros(X.shape)
        for x,y,start,life,b in self.rain:
            age=(t-start)%self.period
            if age>=life: continue
            r=.75+age*(4.7+2.1*b)
            dist=np.hypot(X-x,Y-y)
            amp=(1-(age/life))**1.65*min(age/.16,1)*b
            pulse=np.exp(-((dist-r)/.67)**2)
            if age>.75: pulse+=.26*np.exp(-((dist-r*.69)/.54)**2)
            rip+=amp*pulse
        light+=.145*rip+.172*np.minimum(1,rip)*beam
        # Only a faint atmospheric tint is painted underneath; highlights are glyphs.
        bg=np.array((2.,7.,10.))+lum[...,None]*np.array((10.,16.,19.))+(ref+halo)[...,None]*np.array((12.,18.,25.))
        fg=np.array((10.,23.,28.))+lum[...,None]*np.array((122.,170.,183.))+light[...,None]*np.array((220.,229.,240.))+rip[...,None]*np.array((31.,43.,54.))
        tag=(lum*32+light*19+rip*8.8+self.grain*.65).astype(int)
        chars=self.density[np.clip(tag,0,len(self.density)-1)]
        shine=(my>6)&(light>.093)&(stream>.65)
        chars[shine]=np.where(light[shine]>.17,61,45)
        glint=(rip>.31)&(stream>.38)
        chars[glint]=np.where(rip[glint]>.64,ord('='),ord('-'))
        self.pads(t,bg,fg,chars)
        return bg,fg,chars

    def pads(self,t,bg,fg,chars):
        X,Y=self.X,self.Y
        a=t*2*np.pi/self.period
        for i,(x,y,r,cut) in enumerate(self.lilies):
            xx=X-self.w*x-.27*np.cos(a+i*1.2)
            yy=(Y-self.h*y-.20*np.sin(a*2+i*1.5))/.82
            radius=np.hypot(xx,yy)
            theta=np.arctan2(yy,xx)
            rot=(theta-cut+.031*np.sin(a+i)+np.pi)%(np.pi*2)-np.pi
            rag=r*(1+.043*np.sin(theta*7+i)+.027*np.cos(theta*11-i))
            al=(radius<rag)&((abs(rot)>.24+.19*(radius/r))|(radius<.6))
            veins=np.maximum(np.cos((theta+.22*np.sin(radius*.85))*10+i),0)**20
            grain=.18+.34*self.grain+.20*veins+.16*np.exp(-abs(radius-rag+.68)**2*1.6)
            shading=(.82+.14*np.sin(theta+.7))
            glint=grain*shading
            bg[al]=np.array((3,13,10))+glint[al,None]*np.array((6,18,12))
            fg[al]=np.array((12,41,26))+glint[al,None]*np.array((38,97,50))
            kinds=np.array(list(map(ord,".,:;x+#%")))
            chars[al]=kinds[np.clip((grain[al]*8).astype(int),0,7)]
