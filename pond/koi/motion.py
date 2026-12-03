"""Seeded wandering, look-ahead separation, and cyclic interpolation."""
import numpy as np
from math import atan2, hypot, pi

class Swarm:
    def __init__(self,w,h,period,seed):
        if min(w,h,period)<=0: raise ValueError('positive bounds and period required')
        self.period=period
        self.n=n=max(96,int(round(period*30)))
        u=np.arange(n)*(2*pi/n)
        rng=np.random.default_rng(seed+926)
        mx,my=min(15.,.12*w),min(12.,.16*h)
        homes=((.22,.37),(.51,.28),(.76,.33),(.30,.70),(.57,.63),(.78,.74))
        p=np.empty((n,6,2)); bounds=np.array([[mx,my],[w-mx,h-my]])
        for i,(cx,cy) in enumerate(homes):
            phase,a,b,c=rng.uniform(0,2*pi,4)
            rate=(1,1,2,1,2,1)[i]
            v=rate*u+phase+.24*np.sin(u+a)+.18*np.sin(3*u+b)
            handed=(-1,1,-1,1,1,-1)[i]
            x=.62*np.cos(v)+.16*np.sin(2*u+a)+.09*np.cos(3*u+c)
            y=handed*.57*np.sin(v)+.17*np.cos(2*u+b)+.08*np.sin(3*u+c)
            ax=w*rng.uniform(.20,.31); ay=h*rng.uniform(.19,.27)
            p[:,i,0]=self._wall(w*cx+ax*x,mx+1,w-mx-1)
            p[:,i,1]=self._wall(h*cy+ay*y,my+1,h-my-1)
        self.p=self._separate(p,bounds,min(18.,h*.22))

    @staticmethod
    def _wall(v,lo,hi,soft=2.):
        return lo+soft*(np.logaddexp(0,(v-lo)/soft)-np.logaddexp(0,(v-hi)/soft))

    def _separate(self,desired,bounds,clearance):
        p=desired.copy()
        look=max(2,round(self.n*.40/self.period))
        for _ in range(30):
            offset=np.zeros_like(p)
            for i in range(6):
                for j in range(i+1,6):
                    d=p[:,i]-p[:,j]
                    distance=np.linalg.norm(d,axis=1)
                    normal=d/np.maximum(.001,distance)[:,None]
                    normal[distance<.001]=[np.cos(i+j+1),np.sin(i+j+1)]
                    force=np.maximum(0,clearance-distance)[:,None]*normal
                    force=.34*force+.13*np.roll(force,-look,axis=0)
                    offset[:,i]+=force;offset[:,j]-=force
            p+=offset+.016*(desired-p)
            for _ in range(2): p=.52*p+.24*np.roll(p,1,axis=0)+.24*np.roll(p,-1,axis=0)
            p=np.clip(p,bounds[0],bounds[1])
        return p

    def _sample(self,t):
        k=(t%self.period)*self.n/self.period
        j=int(k); z=k-j
        a,b,c,d=(self.p[(j+i)%self.n] for i in (-1,0,1,2))
        return b+.5*z*((c-a)+z*((2*a-5*b+4*c-d)+z*(-a+3*b-3*c+d)))

    def poses(self,t):
        xy=self._sample(t)
        window=.55
        vel=(self._sample(t+window)-self._sample(t-window))/(2*window)
        return tuple((float(x),float(y),atan2(dy,dx),hypot(dx,dy))
                     for (x,y),(dx,dy) in zip(xy,vel))

class LiveSwarm:
    """Open-ended swimmers for the local viewer. No path has a loop period."""
    def __init__(self,w,h,seed):
        self.rng=np.random.default_rng(seed)
        self.bounds=np.array([w,h])
        static=Swarm(w,h,30,seed).poses(0)
        self.p=np.array(static)[:,:2].copy()
        self.angle=np.array(static)[:,2].copy()
        self.speed=np.full(6,6.8)
        self.target_speed=self.rng.uniform(5,11,6)
        self.turn=np.zeros(6)
        self.target_turn=self.rng.uniform(-.65,.65,6)
        self.timer=self.rng.uniform(1,4,6)
        self.last=0.
        self.goal_time=0.

    def _step(self,dt):
        self.timer-=dt
        change=self.timer<=0
        n=int(change.sum())
        self.timer[change]=self.rng.uniform(1.5,4.7,n)
        self.target_speed[change]=self.rng.uniform(4.6,11,n)
        self.target_turn[change]=self.rng.uniform(-.68,.68,n)
        self.speed+=(self.target_speed-self.speed)*min(1,dt*.8)
        ahead=np.column_stack((np.cos(self.angle),np.sin(self.angle)))
        vel=ahead*self.speed[:,None]
        future=self.p+vel*1.10
        steer=np.zeros_like(future)
        for i in range(6):
            for j in range(i+1,6):
                gap=future[i]-future[j]
                dist=np.linalg.norm(gap)
                f=gap/max(.001,dist)*(max(0,24-dist)/24)**2*3.7
                steer[i]+=f; steer[j]-=f
        left=np.clip((24-future)/18,0,1.5)
        right=np.clip((future-self.bounds+24)/18,0,1.5)
        steer+=2.5*(left**2-right**2)
        perp=np.column_stack((-ahead[:,1],ahead[:,0]))
        lateral=np.sum(steer*perp,axis=1)
        want=np.clip(self.target_turn+lateral,-1.9,1.9)
        self.turn+=(want-self.turn)*min(1,dt*4.2)
        self.angle+=self.turn*dt
        self.p+=np.column_stack((np.cos(self.angle),np.sin(self.angle)))*self.speed[:,None]*dt
        self.p=np.clip(self.p, [7,7], self.bounds-[7,7])

    def poses(self,t):
        # Fixed integration step; the viewer is the only caller of this stateful path.
        self.goal_time+=max(0,min(.2,t-self.last))
        self.last=t
        while self.goal_time>=(1/60):
            self._step(1/60)
            self.goal_time-=1/60
        return tuple((x,y,a,s) for (x,y),a,s in zip(self.p,self.angle,self.speed))
