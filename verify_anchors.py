#!/usr/bin/env python3
"""Verify preset 13-joint anchors in ./clips/*.js by overlaying color-coded boxes.

Usage:
  python verify_anchors.py <clip.js> <out_grid.jpg>
  python verify_anchors.py --all <out_dir>
"""

import base64
import glob
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile

REQUIRED_JOINTS = (
    "head",
    "lShoulder", "rShoulder",
    "lElbow", "rElbow",
    "lWrist", "rWrist",
    "lHip", "rHip",
    "lKnee", "rKnee",
    "lAnkle", "rAnkle",
)

JOINT_STYLES = {
    "rWrist":    ("red@0.95", 16, True),
    "rElbow":    ("yellow@0.95", 14, False),
    "rShoulder": ("orange@0.95", 14, False),
    "head":      ("cyan@0.95", 16, False),
    "lShoulder": ("magenta@0.90", 10, False),
    "lElbow":    ("magenta@0.90", 10, False),
    "lWrist":    ("magenta@0.90", 10, False),
    "lHip":      ("white@0.85", 10, False),
    "rHip":      ("white@0.85", 10, False),
    "lKnee":     ("white@0.85", 10, False),
    "rKnee":     ("white@0.85", 10, False),
    "lAnkle":    ("lime@0.95", 14, False),
    "rAnkle":    ("lime@0.95", 14, False),
}


def find_ffmpeg():
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    local_app_data = os.environ.get("LOCALAPPDATA", "")
    if local_app_data:
        pattern = os.path.join(local_app_data, "JianyingPro", "Apps", "*", "ffmpeg.exe")
        candidates = sorted(glob.glob(pattern), reverse=True)
        for path in candidates:
            if os.path.isfile(path):
                return path
    return None


def parse_clip(clip_path):
    with open(clip_path, "r", encoding="utf-8") as fp:
        text = fp.read()
    match = re.search(r"REGISTER_PINGPONG_CLIP\((.*)\);\s*$", text, re.S)
    if not match:
        raise ValueError(f"Could not locate REGISTER_PINGPONG_CLIP payload in {clip_path}")
    return json.loads(match.group(1))


def validate_schema(clip, label):
    errors = []
    frames = clip.get("frames") or []
    anchors = clip.get("anchors") or {}
    events = clip.get("events") or []
    if not frames:
        errors.append("frames is empty")
    contact = clip.get("contactFrame")
    if not isinstance(contact, int) or not (0 <= contact < max(1, len(frames))):
        errors.append(f"invalid contactFrame={contact}")
    for key, joints in anchors.items():
        try:
            idx = int(key)
        except ValueError:
            errors.append(f"non-integer anchor key: {key}")
            continue
        if not (0 <= idx < len(frames)):
            errors.append(f"anchor frame {idx} out of range 0..{len(frames)-1}")
        if not isinstance(joints, dict):
            errors.append(f"anchor[{key}] is not an object")
            continue
        missing = [j for j in REQUIRED_JOINTS if j not in joints]
        if missing:
            errors.append(f"anchor[{key}] missing joints: {','.join(missing)}")
        for j, pt in joints.items():
            if not (isinstance(pt, list) and len(pt) == 2 and all(isinstance(v, (int, float)) for v in pt)):
                errors.append(f"anchor[{key}].{j} malformed: {pt}")
            elif not (0.0 <= pt[0] <= 1.0 and 0.0 <= pt[1] <= 1.0):
                errors.append(f"anchor[{key}].{j} out of [0,1]: {pt}")
    for ev in events:
        fidx = ev.get("frame")
        if not isinstance(fidx, int) or not (0 <= fidx < len(frames)):
            errors.append(f"event frame out of range: {fidx}")
        target = ev.get("target")
        if target and target not in REQUIRED_JOINTS:
            errors.append(f"event target invalid: {target}")
    if errors:
        print(f"SCHEMA_WARN {label}: " + " | ".join(errors))
    else:
        print(f"SCHEMA_OK {label}: frames={len(frames)} anchors={len(anchors)} events={len(events)} contact={contact}")
    return len(errors) == 0


def build_overlay_filter(joints, w, h):
    parts = ["drawgrid=w=iw/10:h=ih/10:t=1:c=yellow@0.45"]
    for joint_name in REQUIRED_JOINTS:
        pt = joints.get(joint_name)
        if not pt or len(pt) != 2:
            continue
        color, box, has_core = JOINT_STYLES[joint_name]
        cx = int(round(pt[0] * w))
        cy = int(round(pt[1] * h))
        x = max(0, min(w - box, cx - box // 2))
        y = max(0, min(h - box, cy - box // 2))
        parts.append(f"drawbox=x={x}:y={y}:w={box}:h={box}:color={color}:t=3")
        if has_core:
            core = 4
            kx = max(0, min(w - core, cx - core // 2))
            ky = max(0, min(h - core, cy - core // 2))
            parts.append(f"drawbox=x={kx}:y={ky}:w={core}:h={core}:color=white@1.0:t=fill")
    parts.append("scale=480:480")
    return ",".join(parts)


def render_clip_grid(ffmpeg, clip_path, out_path):
    clip = parse_clip(clip_path)
    label = os.path.basename(clip_path)
    schema_ok = validate_schema(clip, label)
    anchors = clip.get("anchors") or {}
    frames = clip.get("frames") or []
    keys = sorted((k for k in anchors.keys() if k.isdigit()), key=lambda s: int(s))
    if not keys:
        print(f"SKIP_NO_ANCHORS {label}")
        return schema_ok

    w = int(clip.get("width") or 720)
    h = int(clip.get("height") or 720)
    n = len(keys)
    cols = 3
    rows = max(1, math.ceil(n / cols))
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="pp_verify_") as tmp:
        rendered = []
        for i, k in enumerate(keys, start=1):
            idx = int(k)
            raw_b64 = frames[idx].split(",", 1)[1]
            src_jpg = os.path.join(tmp, f"src_{i:02d}.jpg")
            ov_jpg = os.path.join(tmp, f"ov_{i:02d}.jpg")
            with open(src_jpg, "wb") as fp:
                fp.write(base64.b64decode(raw_b64))
            vf = build_overlay_filter(anchors[k], w, h)
            cmd = [ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", src_jpg, "-vf", vf, "-q:v", "3", ov_jpg]
            res = subprocess.run(cmd, capture_output=True, text=True)
            if res.returncode != 0:
                raise RuntimeError(f"ffmpeg overlay failed on {label} frame {idx}: {res.stderr.strip()}")
            rendered.append(ov_jpg)

        seq_pattern = os.path.join(tmp, "ov_%02d.jpg")
        cmd_tile = [
            ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
            "-i", seq_pattern,
            "-vf", f"tile={cols}x{rows}",
            "-frames:v", "1", "-q:v", "2", out_path,
        ]
        res = subprocess.run(cmd_tile, capture_output=True, text=True)
        if res.returncode != 0:
            raise RuntimeError(f"ffmpeg tile failed on {label}: {res.stderr.strip()}")
        print(f"GRID_OK {label} -> {out_path} ({cols}x{rows}, frames={','.join(keys)})")
    return schema_ok


def main():
    args = sys.argv[1:]
    if len(args) != 2:
        print(__doc__.strip())
        sys.exit(2)

    ffmpeg = find_ffmpeg()
    if not ffmpeg:
        print("ERROR: ffmpeg not found on PATH or in %LOCALAPPDATA%\\JianyingPro\\Apps\\*\\ffmpeg.exe")
        sys.exit(1)

    all_ok = True
    if args[0] == "--all":
        base_dir = os.path.dirname(os.path.abspath(__file__))
        clips_dir = os.path.join(base_dir, "clips")
        out_dir = args[1]
        os.makedirs(out_dir, exist_ok=True)
        clip_files = sorted(
            p for p in glob.glob(os.path.join(clips_dir, "*.js"))
            if not os.path.basename(p).startswith("_")
        )
        for p in clip_files:
            stem = os.path.splitext(os.path.basename(p))[0]
            out_path = os.path.join(out_dir, f"{stem}.jpg")
            ok = render_clip_grid(ffmpeg, p, out_path)
            all_ok = all_ok and ok
    else:
        ok = render_clip_grid(ffmpeg, args[0], args[1])
        all_ok = all_ok and ok

    sys.exit(0 if all_ok else 1)


if __name__ == "__main__":
    main()
