#!/usr/bin/env python3
"""
Cuts the presenter out of a talking-head video so the widget can float him over the page.

Output, in public/assistant/:
  idle-alpha.mp4, talk-alpha.mp4  H.264, 400x600: picture in the top half, cut-out mask (white = person) in the bottom half.
                                  The widget combines them in WebGL, which works in every browser (Safari has no WebM alpha).
  poster-alpha.png                First frame with real transparency, for reduced-motion visitors and before playback.

One-off asset step:
  pip install "rembg[cpu]" pillow numpy
  python3 scripts/avatar/cutout-presenter.py input.mp4 public/assistant
"""
import subprocess, sys, tempfile, os
import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session

src, out = sys.argv[1], sys.argv[2]
CROP = "crop=720:540:280:0,scale=400:300:flags=lanczos,fps=24"  # head and shoulders, leaves out the corner watermark
session = new_session("u2net_human_seg")

def frames(start, dur, d):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-t", str(dur), "-i", src, "-vf", CROP, f"{d}/%04d.png"], check=True)
    return sorted(f"{d}/{f}" for f in os.listdir(d))

def cut(paths):
    prev = None
    for p in paths:
        im = Image.open(p).convert("RGB")
        m = np.asarray(remove(im, session=session, only_mask=True, post_process_mask=True), dtype=np.float32)
        m = m if prev is None else 0.65 * m + 0.35 * prev  # steadier edges from frame to frame
        prev = m
        mask = Image.fromarray(m.clip(0, 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
        yield im, mask

def encode(name, start, dur):
    with tempfile.TemporaryDirectory() as raw, tempfile.TemporaryDirectory() as packed:
        paths = frames(start, dur, raw)
        result = []
        for i, (im, mask) in enumerate(cut(paths)):
            sheet = Image.new("RGB", (400, 600))
            sheet.paste(im, (0, 0))
            sheet.paste(mask.convert("RGB"), (0, 300))
            sheet.save(f"{packed}/{i:04d}.png")
            result.append((im, mask))
            print(f"{name}: {i + 1}/{len(paths)}", end="\r", flush=True)
        n = len(result)
        for j in range(n - 2, 0, -1):  # play back and forth so the loop has no jump
            os.link(f"{packed}/{j:04d}.png", f"{packed}/{2 * n - 2 - j:04d}.png")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", "24", "-i", f"{packed}/%04d.png", "-c:v", "libx264", "-preset", "veryfast",
                        "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", f"{out}/{name}-alpha.mp4"], check=True)
        print(f"\n{name}: {n} frames")
        return result

idle = encode("idle", 0, 1.9)
encode("talk", 2.0, 8)
im, mask = idle[min(7, len(idle) - 1)]
poster = im.convert("RGBA"); poster.putalpha(mask); poster.save(f"{out}/poster-alpha.png", optimize=False)
