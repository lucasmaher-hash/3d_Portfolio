# Built the right-hand card reveal of seat-to-order-list.mp4 (Codex, finished by Claude 2026-12-15).
# Historical: it read the clip published at that time (?v=9), which no longer exists. Its output is kept
# as claude_background/cabin-ready-local/seat-to-order-list/master.mp4 (local only, gitignored).
# Edit the published clip from that master with seat-to-order-list-edit.py, not by re-running this.
from pathlib import Path
import math
import subprocess
import numpy as np
from PIL import Image,ImageDraw,ImageFont

root=Path(__file__).parent
portfolio=Path.home()/'TEMP/3D_Portfolio'
source=portfolio/'public/videos/cabin-ready/seat-to-order-list.mp4'
video_out=root/'seat-to-order-list-user-reveal-2.mp4'

# The right image is frame 0 of Lucas's own list clip, already present in the published pair.
plate=Image.open(root/'user-right-plate.png').convert('RGB')
full=np.array(plate,dtype=np.float32)
height,width=full.shape[:2]
gy,gx=np.mgrid[:height,:width]
cards=[(187,353),(353,520),(520,689),(689,776)]
horizontal=np.clip((gx-23)/4,0,1)*np.clip((416-gx)/5,0,1)
card_masks=[(horizontal*((gy>=top)&(gy<bottom)))[:,:,None] for top,bottom in cards]
background=np.median(full[182:186,45:397],axis=(0,1))
blank=full.copy()
for mask in card_masks:
    blank += (background-full)*mask

# Clean or renumber the original List badge, using the same button pixels and typeface.
x,y=293.3,790.8
radius=np.sqrt((gx-x)**2+(gy-y)**2)
mirror=full[:,np.clip(540-np.arange(width),0,width-1)]
hide_mask=np.clip((13.6-radius)/1.6,0,1)[:,:,None]
no_badge=np.rint(full+(mirror-full)*hide_mask).clip(0,255).astype(np.uint8)
fill=tuple(np.median(full[787:794,297:299],axis=(0,1)).astype(int))
font=ImageFont.truetype('/System/Library/Fonts/SFNS.ttf',44)
if font.get_variation_axes():
    axes=font.get_variation_axes()
    font.set_variation_by_axes([700 if axis['name']==b'Weight' else axis['default'] for axis in axes])
replacement={}
for number in range(1,6):
    badge=Image.fromarray(np.rint(full).astype(np.uint8)).crop((288,785,299,797))
    painted=Image.new('RGB',(44,48),fill)
    draw=ImageDraw.Draw(painted)
    draw.text((21,23),str(number),fill=(22,21,54),font=font,anchor='mm')
    replacement[number]=np.array(painted.resize(badge.size,Image.Resampling.LANCZOS))
patch_y=slice(777,808)
patch_x=slice(278,310)
taps=[125,177,449,735,766,1046]

# Extend the existing right recording upstream with the exact same first frame.
# Keep the original left pane and the later recorded edits from the published pair.
command=['ffmpeg','-nostdin','-v','error','-y','-filter_complex_threads','2','-i',str(source),
         '-f','rawvideo','-pix_fmt','rgb24','-s','438x904','-r','60','-i','pipe:0',
         '-filter_complex',"[0:v][1:v]overlay=470:0:eof_action=pass:repeatlast=0:enable='lt(n,1225)'[out]",
         '-map','[out]','-an','-c:v','libx264','-preset','medium','-crf','18','-movflags','+faststart',str(video_out)]
encoder=subprocess.Popen(command,stdin=subprocess.PIPE)
try:
    count=-1
    cached=None
    for frame in range(1225):
        number=sum(tap<=frame for tap in taps)
        fading=any(0<=frame-tap<10 for tap in taps[:4])
        if number!=count or fading or cached is None:
            current=blank.copy()
            for tap,mask in zip(taps,card_masks):
                # Nine frames from first visible to fully opaque.
                t=min(1.,max(0.,(frame-tap+1)/9.))
                current+=(full-background)*mask*t
            pixels=np.rint(current).clip(0,255).astype(np.uint8)
            if number==0:
                pixels[patch_y,patch_x]=no_badge[patch_y,patch_x]
            elif number<6:
                pixels[785:797,288:299]=replacement[number]
            cached=pixels.tobytes()
            count=number
        encoder.stdin.write(cached)
    encoder.stdin.close()
finally:
    code=encoder.wait()
    if code:
        raise SystemExit(code)
