#!/usr/bin/env python3
"""Endless Factory - asset validator.

Checks painted pictures against GEOMETRY.json and writes a report with overlay pictures.

  python3 validate_assets.py --geometry ../GEOMETRY.json --assets <folder> --out <report folder>
        checks every building picture found in <folder> (also in sub-folders) that is named like the manifest,
        for example mine_s3_back.png, mine_s3_front.png, mine_s3_mask_snow.png, mine_s3_ports.json
        add --step 1 (or 2) while the masks are not due yet: a missing mask is then SKIPPED, not FAIL (see ASSET_ORDER.md)
  python3 validate_assets.py --generic a.png b.png --out <report folder>
        checks that need no template: size, transparency, stray pixels, fringe, edge directions
  python3 validate_assets.py --tile ground.png --out <report folder>
        checks a repeating ground picture for visible joins
  python3 validate_assets.py --wheel wheel_face.png --out <report folder>

Needs Python 3 with numpy and Pillow. With OpenCV (cv2) it also measures edge directions; without it that check is skipped
and reported as SKIPPED. Exit code 0 = every check passed, 1 = at least one failed.
"""
import argparse, json, math, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
try:
    import cv2
except Exception:
    cv2 = None

DEFAULT_TOL = {"anchorPx": 3, "portPx": 3, "edgeDeg": 1.5, "edgeMinLen": 60, "edgeShareMin": 0.85, "envelopeMarginPx": 6, "envelopeOutsideMax": 0.005,
               "strayIslandMaxPx": 40, "strayTotalMaxPx": 20, "fringeMaxDelta": 40, "maskOutsideMax": 0.005, "seamRatioMax": 1.3, "wheelCentrePx": 1.0, "opaqueMinShare": 0.5}
AXES = [26.565, 153.435, 90.0]


class Report:
    def __init__(self): self.rows = []
    def add(self, target, check, ok, detail):
        ok = None if ok is None else bool(ok)
        self.rows.append({"target": target, "check": check, "result": "PASS" if ok is True else "FAIL" if ok is False else "SKIPPED", "detail": detail})
        print("%-7s %-28s %-22s %s" % (self.rows[-1]["result"], target, check, detail))
    def failed(self): return sum(1 for r in self.rows if r["result"] == "FAIL")


def load(path):
    im = Image.open(path)
    return im, np.asarray(im.convert("RGBA")).astype(np.int32)


def polygon_mask(poly, size, grow=0):
    m = Image.new("L", size, 0); d = ImageDraw.Draw(m); d.polygon([tuple(p) for p in poly], fill=255)
    if grow: d.line([tuple(p) for p in poly] + [tuple(poly[0])], fill=255, width=2 * grow)
    return np.asarray(m) > 0


def islands(mask):
    """Sizes of connected groups of pixels (8-neighbourhood)."""
    if cv2 is not None:
        n, lab, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), 8)
        return sorted([int(s[4]) for s in stats[1:]], reverse=True)
    h, w = mask.shape; seen = np.zeros_like(mask, bool); out = []
    for y, x in zip(*np.nonzero(mask)):
        if seen[y, x]: continue
        stack = [(y, x)]; seen[y, x] = True; n = 0
        while stack:
            cy, cx = stack.pop(); n += 1
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = cy + dy, cx + dx
                    if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; stack.append((yy, xx))
        out.append(n)
    return sorted(out, reverse=True)


def check_basic(rep, name, im, px, tol, canvas=None):
    """Size, mode, transparency, stray pixels, fringe."""
    a = px[:, :, 3]
    if canvas: rep.add(name, "canvas size", list(im.size) == list(canvas), "is %dx%d, must be %dx%d" % (im.size[0], im.size[1], canvas[0], canvas[1]))
    rep.add(name, "has alpha channel", im.mode in ("RGBA", "LA"), "mode " + im.mode)
    solid = int((a == 255).sum()); seen = int((a > 8).sum())
    rep.add(name, "opaque where painted", seen > 0 and solid / max(seen, 1) >= tol["opaqueMinShare"], "%.1f %% of the painted pixels are fully opaque (at least %.0f %%)" % (100 * solid / max(seen, 1), 100 * tol["opaqueMinShare"]))
    rep.add(name, "transparent background", int((a == 0).sum()) > 0.05 * a.size, "%.1f %% of the canvas is fully transparent" % (100 * (a == 0).sum() / a.size))
    isl = islands(a > 8); small = [s for s in isl[1:] if s < tol["strayIslandMaxPx"]]
    faint = int(((a > 0) & (a <= 8)).sum())
    rep.add(name, "stray pixels", sum(small) <= tol["strayTotalMaxPx"] and faint <= 50 * tol["strayTotalMaxPx"], "%d small islands with %d px (at most %d px); %d nearly invisible pixels (alpha 1..8)" % (len(small), sum(small), tol["strayTotalMaxPx"], faint))
    # fringe: a half-transparent edge pixel must have about the colour of the opaque pixels next to it
    edge = (a > 40) & (a < 215); op = (a == 255).astype(np.float64); lum = px[:, :, :3].mean(2) * op
    def box(v, r=3):
        c = np.cumsum(np.cumsum(np.pad(v, ((r + 1, r), (r + 1, r))), 0), 1); k = 2 * r + 1
        return c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]
    n = box(op); near = edge & (n >= 4)
    if near.sum() > 200:
        local = box(lum)[near] / n[near]; d = float((px[:, :, :3].mean(2)[near] - local).mean())
        rep.add(name, "colour fringe", d <= tol["fringeMaxDelta"], "edge pixels are on average %.0f of 255 %s than the painted pixels next to them (a light fringe of more than %d fails; a dark outline is allowed)" % (abs(d), "lighter (white fringe)" if d > 0 else "darker", tol["fringeMaxDelta"]))
    else:
        rep.add(name, "colour fringe", None, "too few half-transparent edge pixels to judge")


def check_edges(rep, name, px, tol, allowed, out):
    """Long straight edges that run nearly in an allowed direction must run exactly in it.
    An edge more than 8 degrees away from every allowed direction is a deliberate diagonal (brace, plank) and is not judged."""
    if cv2 is None: return rep.add(name, "edge directions", None, "OpenCV (cv2) is not installed")
    a = px[:, :, 3].astype(np.uint8); grey = cv2.cvtColor(px[:, :, :3].astype(np.uint8), cv2.COLOR_RGB2GRAY); grey[a < 128] = 0
    ed = cv2.Canny(cv2.GaussianBlur(grey, (3, 3), 0), 60, 150)
    L = cv2.HoughLinesP(ed, 1, np.pi / 720, threshold=40, minLineLength=int(tol["edgeMinLen"]), maxLineGap=4)
    vis = np.dstack([grey // 3 + 60] * 3).astype(np.uint8); vis[a < 128] = (70, 70, 70)
    good = bad = free = 0.0; worst = []
    for x1, y1, x2, y2 in (L.reshape(-1, 4).tolist() if L is not None else []):
        ang = math.degrees(math.atan2(y2 - y1, x2 - x1)) % 180; ln = math.hypot(x2 - x1, y2 - y1)
        dev = min((abs((ang - t + 90) % 180 - 90), t) for t in allowed)
        ok = dev[0] <= tol["edgeDeg"] + 0.05
        if dev[0] > 8: free += ln; cv2.line(vis, (x1, y1), (x2, y2), (150, 150, 150), 1); continue
        if ok: good += ln
        else: bad += ln; worst.append((ln, ang, dev[0], dev[1], x1, y1, x2, y2))
        cv2.line(vis, (x1, y1), (x2, y2), (60, 220, 60) if ok else (255, 0, 255), 2)
    Image.fromarray(vis).save(os.path.join(out, "edges_%s.png" % name))
    if good + bad == 0: return rep.add(name, "edge directions", None, "no straight edge of %d px or more in this picture" % tol["edgeMinLen"])
    share = good / max(good + bad, 1)
    worst.sort(reverse=True)
    txt = "; ".join("%d px at %.1f deg (%.1f off %.1f) near (%d,%d)" % (w[0], w[1], w[2], w[3], (w[4] + w[6]) / 2, (w[5] + w[7]) / 2) for w in worst[:4])
    rep.add(name, "edge directions", share >= tol["edgeShareMin"], "%.0f %% of %d px of long edges near an allowed direction are within %.1f deg of it (at least %.0f %%); %d px of diagonals not judged. Worst: %s" % (100 * share, good + bad, tol["edgeDeg"], 100 * tol["edgeShareMin"], free, txt or "none"))


def overlay(base_rgba, stage, out_path, title):
    """The picture with the expected geometry drawn over it."""
    im = Image.new("RGBA", base_rgba.size, (58, 110, 70, 255)); im.alpha_composite(base_rgba); d = ImageDraw.Draw(im)
    env = [tuple(p) for p in stage["envelopePolygonPx"]]; d.line(env + [env[0]], fill=(194, 24, 143, 255), width=2)
    for k in stage["keepOpen"]:
        poly = [tuple(p) for p in k["polygonPx"]]; d.line(poly + [poly[0]], fill=(255, 40, 40, 255), width=2)
    for m in stage["moving"]:
        if "pathPx" in m: d.line([tuple(p) for p in m["pathPx"]], fill=(40, 255, 120, 255), width=2)
    for n, p in stage["ports"].items():
        x, y = p["pixel"]; d.ellipse([x - 6, y - 6, x + 6, y + 6], outline=(255, 255, 0, 255), width=2); d.line([x - 10, y, x + 10, y], fill=(255, 255, 0, 255)); d.line([x, y - 10, x, y + 10], fill=(255, 255, 0, 255)); d.text((x + 8, y - 16), n, fill=(255, 255, 255, 255))
    d.text((8, 8), title + "  magenta: envelope, red: keep open, green: movement, yellow: connection places", fill=(255, 255, 255, 255))
    im.convert("RGB").save(out_path, quality=88)


def backgrounds(base_rgba, out_path):
    """The picture on four backgrounds: fringes and holes show on at least one of them."""
    w, h = base_rgba.size; sheet = Image.new("RGB", (w * 2, h * 2))
    for i, c in enumerate([(20, 22, 26), (240, 240, 235), (60, 130, 60), (200, 60, 160)]):
        b = Image.new("RGBA", (w, h), c + (255,)); b.alpha_composite(base_rgba); sheet.paste(b.convert("RGB"), ((i % 2) * w, (i // 2) * h))
    sheet.resize((w, h)).save(out_path, quality=85)


def check_building(rep, key, files, geo, tol, out, step=9):
    b, k = re.match(r"(\w+?)_s(\d)$", key).groups(); stage = geo["buildings"][b]["stages"][k]; canvas = geo["projection"]["buildingCanvas"]
    layers = {}
    for layer in ("back", "front"):
        f = files.get(layer)
        if not f: rep.add(key, "layer " + layer, False, "file %s is missing" % stage["files"][layer]); continue
        im, px = load(f); layers[layer] = px; nm = "%s_%s" % (key, layer)
        check_basic(rep, nm, im, px, tol, canvas)
        if list(im.size) == list(canvas): check_edges(rep, nm, px, tol, stage["allowedEdgeDirectionsDeg"], out)
    if len(layers) < 2 or any(v.shape[:2] != (canvas[1], canvas[0]) for v in layers.values()): return
    a_back, a_front = layers["back"][:, :, 3], layers["front"][:, :, 3]; union = (a_back > 8) | (a_front > 8)
    env = polygon_mask(stage["envelopePolygonPx"], tuple(canvas), int(tol["envelopeMarginPx"])); outside = int((union & ~env).sum())
    rep.add(key, "inside envelope", outside <= tol["envelopeOutsideMax"] * max(int(union.sum()), 1), "%d painted pixels lie outside the envelope (+%d px), at most %.1f %%" % (outside, tol["envelopeMarginPx"], 100 * tol["envelopeOutsideMax"]))
    ys, xs = np.nonzero(union); envs = np.asarray(stage["envelopePolygonPx"]); fill = union.sum() / max(env.sum(), 1)
    rep.add(key, "uses the envelope", fill >= 0.12, "painted area is %.0f %% of the envelope (a much smaller share means wrong scale or position)" % (100 * fill))
    for z in stage["keepOpen"]:
        m = polygon_mask(z["polygonPx"], tuple(canvas)); cover = np.zeros_like(m)
        if "front" in z["layer"]: cover |= a_front > 128
        if "back" in z["layer"] and z["layer"] != "front": cover |= a_back > 128
        share = float((cover & m).sum()) / max(int(m.sum()), 1)
        rep.add(key, "keep open: " + z["id"], share <= z["maxCover"], "%.0f %% covered by the %s layer (at most %.0f %%)" % (100 * share, z["layer"], 100 * z["maxCover"]))
    # gaps: pixels where the two layers meet must not leave a transparent slit between two painted areas
    comb = Image.new("RGBA", tuple(canvas)); comb.alpha_composite(Image.fromarray(layers["back"].astype(np.uint8), "RGBA")); comb.alpha_composite(Image.fromarray(layers["front"].astype(np.uint8), "RGBA"))
    # a slit = a transparent pixel with the back layer on one side and the front layer on the other (a gap between two beams of the SAME layer is geometry, not a seam)
    ca = np.asarray(comb)[:, :, 3]; fb, ff = (a_back >= 128) & (a_front < 128), a_front >= 128; slit = np.zeros_like(fb)
    for ax in (0, 1): slit |= (ca < 128) & (np.roll(fb, 1, ax) & np.roll(ff, -1, ax) | np.roll(ff, 1, ax) & np.roll(fb, -1, ax))
    runs = [n for n in islands(slit) if n >= 5]   # a seam shows as a line; single gap pixels where two beams of a lattice nearly touch are geometry
    rep.add(key, "no slits between layers", sum(runs) <= 60, "%d px in %d slit lines of 5 px or more between the back and the front layer (at most 60 px); %d single gap pixels ignored" % (sum(runs), len(runs), int(slit.sum()) - sum(runs)))
    for mname in stage["masks"]:
        f = files.get("mask_" + mname)
        if not f:
            due = 3 if key.endswith("_s3") else 4
            rep.add(key, "mask " + mname, None if step < due else False, "file %s is missing%s" % (stage["files"]["mask_" + mname], " - not due before step %d" % due if step < due else "")); continue
        mi = Image.open(f); ok_size = list(mi.size) == list(canvas); rep.add(key, "mask %s size" % mname, ok_size, "is %dx%d" % mi.size)
        if not ok_size: continue
        mm = np.asarray(mi.convert("L")) > 128; wrong = int((mm & ~union).sum())
        rep.add(key, "mask %s on the picture" % mname, mm.sum() > 0 and wrong <= tol["maskOutsideMax"] * max(int(mm.sum()), 1), "%d of %d white pixels lie outside the painted building" % (wrong, int(mm.sum())))
    f = files.get("ports")
    if f:
        said = json.load(open(f)); worst = []
        for n, p in stage["ports"].items():
            if n not in said: worst.append("%s missing" % n); continue
            d = math.hypot(said[n][0] - p["pixel"][0], said[n][1] - p["pixel"][1])
            if d > tol["portPx"]: worst.append("%s off by %.1f px" % (n, d))
        rep.add(key, "connection places", not worst, "; ".join(worst) or "all %d within %d px" % (len(stage["ports"]), tol["portPx"]))
    else:
        rep.add(key, "connection places", False, "file %s is missing" % stage["files"]["ports"])
    overlay(comb, stage, os.path.join(out, "overlay_%s.jpg" % key), key); backgrounds(comb, os.path.join(out, "backgrounds_%s.jpg" % key))


def check_tile(rep, path, tol, out):
    name = os.path.splitext(os.path.basename(path))[0]; im = Image.open(path).convert("RGB"); p = np.asarray(im).astype(np.float64); h, w = p.shape[:2]
    def step(arr, axis): return np.abs(np.diff(arr, axis=axis)).mean(axis=(1 - axis, 2)) if False else np.abs(np.diff(arr, axis=axis)).mean()
    inner_x = np.abs(p[:, 1:] - p[:, :-1]).mean(axis=(0, 2)); inner_y = np.abs(p[1:] - p[:-1]).mean(axis=(1, 2))
    wrap_x = np.abs(p[:, 0] - p[:, -1]).mean(); wrap_y = np.abs(p[0] - p[-1]).mean()
    rx, ry = wrap_x / max(np.median(inner_x), 1e-6), wrap_y / max(np.median(inner_y), 1e-6)
    rep.add(name, "join left-right", rx <= tol["seamRatioMax"], "step across the join is %.2f times a normal step (at most %.1f)" % (rx, tol["seamRatioMax"]))
    rep.add(name, "join top-bottom", ry <= tol["seamRatioMax"], "step across the join is %.2f times a normal step (at most %.1f)" % (ry, tol["seamRatioMax"]))
    # a soft cross-fade band next to the border is a hidden join: detail (local contrast) drops there
    g = p.mean(2); loc = np.abs(g - (np.roll(g, 1, 0) + np.roll(g, -1, 0) + np.roll(g, 1, 1) + np.roll(g, -1, 1)) / 4)
    band = max(8, w // 32); edge = np.concatenate([loc[:, :band].ravel(), loc[:, -band:].ravel(), loc[:band].ravel(), loc[-band:].ravel()]).mean(); mid = loc[h // 4:3 * h // 4, w // 4:3 * w // 4].mean()
    rep.add(name, "no blurred border band", edge >= 0.8 * mid, "detail near the border is %.0f %% of the detail in the middle (at least 80 %%)" % (100 * edge / max(mid, 1e-6)))
    big = np.asarray(im.resize((8, 8), Image.BOX)).astype(np.float64); var = float(big.std(axis=(0, 1)).mean())
    rep.add(name, "large-area variation", 2.0 <= var <= 14, "brightness of 64 big blocks varies by %.1f of 255 (2 to 14: less is flat, more shows as a repeating blotch)" % var)
    hsv = np.asarray(im.convert("HSV")).astype(np.float64); sat = float(hsv[:, :, 1].mean())
    rep.add(name, "saturation", sat <= 140, "mean saturation %.0f of 255 (at most 140)" % sat)
    sheet = Image.new("RGB", (w * 3, h * 3)); [sheet.paste(im, (i * w, j * h)) for i in range(3) for j in range(3)]; sheet.resize((w * 3 // 2, h * 3 // 2)).save(os.path.join(out, "repeat_%s.jpg" % name), quality=85)


def check_wheel(rep, path, tol, out):
    name = os.path.splitext(os.path.basename(path))[0]; im, px = load(path); a = px[:, :, 3]; h, w = a.shape
    rep.add(name, "square canvas", w == h, "%dx%d" % (w, h))
    ys, xs = np.nonzero(a > 128); cx, cy = xs.mean(), ys.mean(); d = math.hypot(cx - (w - 1) / 2, cy - (h - 1) / 2)
    rep.add(name, "hub in the centre", d <= tol["wheelCentrePx"], "centre of the painted area is %.2f px from the centre of the canvas (at most %.1f)" % (d, tol["wheelCentrePx"]))
    r = np.hypot(xs - (w - 1) / 2, ys - (h - 1) / 2); rim = np.percentile(r, 99.5); ang = np.arctan2(ys - (h - 1) / 2, xs - (w - 1) / 2); outer = []
    for i in range(24):
        sel = (ang >= -math.pi + i * math.pi / 12) & (ang < -math.pi + (i + 1) * math.pi / 12); outer.append(r[sel].max() if sel.any() else 0)
    rep.add(name, "round rim", max(outer) - min(outer) <= 2.0, "rim radius varies by %.1f px around the wheel (at most 2.0); radius %.1f px" % (max(outer) - min(outer), rim))
    check_basic(rep, name, im, px, tol)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--geometry"); ap.add_argument("--assets"); ap.add_argument("--selftest", action="store_true"); ap.add_argument("--generic", nargs="*"); ap.add_argument("--tile", nargs="*"); ap.add_argument("--wheel", nargs="*"); ap.add_argument("--step", type=int, default=9, help="step of ASSET_ORDER.md being delivered (1..5); files of a later step are reported as SKIPPED instead of FAIL"); ap.add_argument("--out", required=True)
    o = ap.parse_args(); os.makedirs(o.out, exist_ok=True); rep = Report(); tol = dict(DEFAULT_TOL)
    if o.selftest:   # the validator checks itself: the flat test building must pass, the shifted and sheared one must fail
        here = os.path.dirname(os.path.abspath(__file__)); geo = json.load(open(o.geometry or os.path.join(here, "..", "GEOMETRY.json"))); res = {}
        for kind in ("good", "bad"):
            r = Report(); d = os.path.join(here, "selftest", kind); os.makedirs(os.path.join(o.out, kind), exist_ok=True)
            files = {re.match(r"mine_s3_(.+)\.\w+$", n).group(1): os.path.join(d, n) for n in os.listdir(d)}
            check_building(r, "mine_s3", files, geo, tol, os.path.join(o.out, kind)); res[kind] = r
        bad = sorted(set(x["check"] for x in res["bad"].rows if x["result"] == "FAIL"))
        ok = res["good"].failed() == 0 and {"inside envelope", "connection places"} <= set(bad) and (cv2 is None or any(c.startswith("edge") for c in bad))
        if cv2 is None: print("note: OpenCV is not installed, the edge check was skipped")
        print("\nSELF-TEST %s: good fixture %d failures (must be 0); bad fixture fails: %s" % ("PASSED" if ok else "FAILED", res["good"].failed(), ", ".join(bad)))
        sys.exit(0 if ok else 1)
    if o.assets:
        geo = json.load(open(o.geometry)); tol.update({k: v for k, v in geo["tolerances"].items() if isinstance(v, (int, float))}); found = {}
        for root, _, names in os.walk(o.assets):
            for n in names:
                m = re.match(r"(mine|furnace|depot)_s(\d)_(back|front|ports|mask_\w+)\.(png|json)$", n)
                if m: found.setdefault("%s_s%s" % (m.group(1), m.group(2)), {})[m.group(3)] = os.path.join(root, n)
        if not found: rep.add(o.assets, "files found", False, "no file named like mine_s3_back.png")
        for key in sorted(found): check_building(rep, key, found[key], geo, tol, o.out, o.step)
    for f in o.generic or []:
        im, px = load(f); name = os.path.splitext(os.path.basename(f))[0]; check_basic(rep, name, im, px, tol); check_edges(rep, name, px, tol, AXES, o.out); backgrounds(Image.fromarray(px.astype(np.uint8), "RGBA"), os.path.join(o.out, "backgrounds_%s.jpg" % name))
    for f in o.tile or []: check_tile(rep, f, tol, o.out)
    for f in o.wheel or []: check_wheel(rep, f, tol, o.out)
    json.dump({"failed": rep.failed(), "checks": rep.rows}, open(os.path.join(o.out, "report.json"), "w"), indent=1)
    with open(os.path.join(o.out, "report.md"), "w") as fh:
        fh.write("# Asset validation report\n\n%d checks, %d failed, %d skipped.\n\n| Result | Target | Check | Detail |\n|---|---|---|---|\n" % (len(rep.rows), rep.failed(), sum(1 for r in rep.rows if r["result"] == "SKIPPED")))
        for r in rep.rows: fh.write("| %s | %s | %s | %s |\n" % (r["result"], r["target"], r["check"], r["detail"].replace("|", "/")))
    print("\n%d checks, %d failed. Report: %s" % (len(rep.rows), rep.failed(), os.path.join(o.out, "report.md")))
    sys.exit(1 if rep.failed() else 0)


if __name__ == "__main__":
    main()
