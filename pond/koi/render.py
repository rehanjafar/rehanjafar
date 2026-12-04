"""Glyph atlas, scene composition and rendering/export CLI."""
import argparse
import os
from math import isfinite
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from .config import WIDTH, ROWS, CELL_H, CELL_W, ASPECT, PERIOD, FPS, SEED, FONT
from .water import Pond
from .fish import draw
from .motion import Swarm

class Scene:
    def __init__(self, seed=SEED, period=PERIOD, font=FONT):
        self.period=period
        self.X,self.Y=np.meshgrid(np.arange(WIDTH)+.5,(np.arange(ROWS)+.5)*ASPECT)
        self.water=Pond(self.X,self.Y,WIDTH,ROWS*ASPECT,period,seed)
        self.swarm=Swarm(WIDTH,ROWS*ASPECT,period,seed)
        face=ImageFont.truetype(font,8,layout_engine=ImageFont.Layout.BASIC)
        self.tiles=[]
        for i in range(128):
            im=Image.new('L',(CELL_W,CELL_H))
            if 32 <= i < 127: ImageDraw.Draw(im).text((CELL_W/2,(CELL_H-1)/2),chr(i),'white',font=face,anchor='mm')
            self.tiles.append(np.asarray(im,dtype=np.float32)/255)
        self.tiles=np.asarray(self.tiles)
    def frame(self,t):
        bg,fg,chars=self.water.layer(t%self.period)
        for i,pose in enumerate(self.swarm.poses(t)):
            draw(i,pose,t%self.period,self.period,self.X,self.Y,fg,bg,chars)
        alpha=self.tiles[chars][...,None]
        pix=(bg[:,:,None,None,:]+(fg-bg)[:,:,None,None,:]*alpha).clip(0,255).astype('uint8')
        return Image.fromarray(pix.transpose(0,2,1,3,4).reshape(ROWS*CELL_H,WIDTH*CELL_W,3))
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--output',type=Path,required=True)
    p.add_argument('--fps',type=int,default=FPS)
    p.add_argument('--period',type=float,default=PERIOD)
    p.add_argument('--seed',type=int,default=SEED)
    p.add_argument('--font',default=os.environ.get('KOI_FONT',FONT))
    p.add_argument('--still',type=float)
    args=p.parse_args()
    if not isfinite(args.period) or args.period <= 0:
        p.error("--period must be a finite positive number")
    if args.fps <= 0:
        p.error("--fps must be a positive integer")
    if args.still is not None and not isfinite(args.still):
        p.error("--still must be a finite number")
    if args.still is None and round(args.period * args.fps) < 2:
        p.error("a render needs at least two frames; increase --period or --fps")
    try:
        sc=Scene(args.seed,args.period,args.font)
    except OSError:
        p.error(f"could not open monospace font {args.font!r}; pass --font or set KOI_FONT")
    if args.still is not None:
        args.output.parent.mkdir(exist_ok=True, parents=True)
        sc.frame(args.still).save(args.output)
        return
    args.output.mkdir(exist_ok=True,parents=True)
    for i in range(round(args.period*args.fps)):
        sc.frame(i/args.fps).save(args.output/f'{i:05d}.png',compress_level=1)
if __name__=='__main__': main()
