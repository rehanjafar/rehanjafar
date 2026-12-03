"""Run without pytest: python -m unittest -v."""
import unittest
import numpy as np
from koi.config import WIDTH, HEIGHT, ROWS, CELL_W, CELL_H, FPS, PERIOD, SEED, MOON
from koi.motion import Swarm, LiveSwarm
from koi.render import Scene

class PondTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.swarm=Swarm(WIDTH,HEIGHT,PERIOD,SEED)
        cls.samples=np.array([cls.swarm.poses(i/FPS) for i in range(round(PERIOD*FPS))])
    def test_exact_glyph_loop(self):
        scene=Scene()
        start=np.asarray(scene.frame(0))
        self.assertEqual(start.shape,(ROWS*CELL_H,WIDTH*CELL_W,3))
        np.testing.assert_array_equal(start,scene.frame(PERIOD))
        self.assertGreater(np.mean(np.abs(start.astype(float)-scene.frame(4))),.4)
        self.assertLess(np.mean(np.abs(start.astype(float)-scene.frame(PERIOD-1/FPS))),3.5)
    def test_separation_and_steering(self):
        seq=self.samples
        self.assertEqual(seq.shape[1:],(6,4))
        xy=seq[:,:,:2]
        self.assertTrue(((xy>0) & (xy<[WIDTH,HEIGHT])).all())
        delta=xy[:,:,None,:]-xy[:,None,:,:]
        distance=np.linalg.norm(delta,axis=-1)+1e6*np.eye(6)
        self.assertGreater(distance.min(),16)
        rotation=np.abs(np.angle(np.exp(1j*(np.roll(seq[:,:,2],-1,axis=0)-seq[:,:,2]))))
        self.assertLess(np.degrees(rotation.max()),22)
        for fish in seq.transpose(1,0,2):
            self.assertGreater(np.ptp(fish[:,3]),2)
    def test_no_collective_moon_orbit(self):
        seq=self.samples
        radial=seq[:,:,:2]-np.array([WIDTH*MOON[0],HEIGHT*MOON[1]])
        theta=np.arctan2(radial[:,:,1],radial[:,:,0])
        angle=seq[:,:,2]-theta
        tangent=np.sin(angle)
        orbit=(np.sum(tangent>.80,axis=1)==6)|(np.sum(tangent<-.80,axis=1)==6)
        self.assertFalse(np.any(orbit))
    def test_live_is_open_ended(self):
        live=LiveSwarm(WIDTH,HEIGHT,SEED)
        initial=np.array(live.poses(0))
        positions=[]
        for t in np.arange(.05,60.05,.05): positions.append(live.poses(t))
        samples=np.asarray(positions)
        self.assertTrue(np.isfinite(samples).all())
        self.assertGreater(np.linalg.norm(samples[-1,:,:2]-initial[:,:2]),10)

if __name__=='__main__': unittest.main()
