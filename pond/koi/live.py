"""Play an open-ended simulation in a small standalone window (optional Tk)."""
import argparse
import time
import tkinter as tk
from PIL import ImageTk
from .config import WIDTH, HEIGHT, FONT, SEED
from .motion import LiveSwarm
from .render import Scene

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--font',default=FONT)
    p.add_argument('--seed',type=int,default=SEED)
    a=p.parse_args()
    scene=Scene(font=a.font,seed=a.seed)
    scene.swarm=LiveSwarm(WIDTH,HEIGHT,a.seed)
    window=tk.Tk()
    window.title('After the rain')
    canvas=tk.Label(window,padx=0,pady=0,borderwidth=0)
    canvas.pack()
    start=time.monotonic()
    def tick():
        begin=time.monotonic()
        canvas.image=ImageTk.PhotoImage(scene.frame(begin-start))
        canvas.configure(image=canvas.image)
        window.after(max(1,round(1000/24-1000*(time.monotonic()-begin))),tick)
    window.bind('<Escape>',lambda _: window.destroy())
    tick()
    window.mainloop()
if __name__=='__main__': main()
