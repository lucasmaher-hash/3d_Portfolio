# Usage: python3 seat-to-order-list-edit.py claude_background/cabin-ready-local/seat-to-order-list/master.mp4 public/videos/cabin-ready/seat-to-order-list.mp4
# One pass over Lucas's master, so the clip is only re-encoded once.
# 2026-12-15: frames 1266-1325 (21.1-22.1 s, both phones still) are cut, so Lucas's first confirm comes 1 s sooner; seat times shifted by -60.
# 12K -> confirmed mint at 45.15 s (both covers confirmed, AppModel.confirmedSeats).
# 18B -> free-seat purple at 48.6 s (its last cover deleted), rebuilt from the B seats above and below.
import sys, subprocess, numpy as np
src, dst = sys.argv[1:3]
W, H, FADE = 908, 904, 15
GSTART, GX0, GX1, GY0, GY1 = 2649, 341, 384, 256, 302
P = np.array([[196,207,255],[255,155,69],[224,136,70],[56,33,15]], float)
Q = np.array([[196,207,255],[129,252,192],[114,222,178],[19,64,42]], float)
A = np.linalg.solve(np.c_[P, np.ones(4)], Q)
PSTART, PITCH, PX0, PX1, PY0, PY1 = 2856, 39, 76, 112, 419, 458
def ease(n, s):
    t = min(1.0, (n - s + 1) / FADE); return t*t*(3-2*t)
fr = subprocess.Popen(['ffmpeg','-v','error','-i',src,'-vf',"select='not(between(n,1266,1325))',setpts=N/60/TB",'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','60','-i','-',
    '-an','-c:v','libx264','-preset','slow','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',dst], stdin=subprocess.PIPE)
n = 0
while True:
    buf = fr.stdout.read(W*H*3)
    if len(buf) < W*H*3: break
    if n >= GSTART:
        f = np.frombuffer(buf, np.uint8).reshape(H, W, 3).copy()
        reg = f[GY0:GY1, GX0:GX1].astype(float)
        green = (np.c_[reg.reshape(-1,3), np.ones(reg.shape[0]*reg.shape[1])] @ A).reshape(reg.shape)
        f[GY0:GY1, GX0:GX1] = np.rint(reg + (green - reg) * ease(n, GSTART)).clip(0,255).astype(np.uint8)
        if n >= PSTART:
            reg = f[PY0:PY1, PX0:PX1].astype(float)
            free = (f[PY0-PITCH:PY1-PITCH, PX0:PX1].astype(float) + f[PY0+PITCH:PY1+PITCH, PX0:PX1].astype(float)) / 2
            f[PY0:PY1, PX0:PX1] = np.rint(reg + (free - reg) * ease(n, PSTART)).clip(0,255).astype(np.uint8)
        buf = f.tobytes()
    enc.stdin.write(buf); n += 1
enc.stdin.close(); enc.wait(); print('frames', n)
