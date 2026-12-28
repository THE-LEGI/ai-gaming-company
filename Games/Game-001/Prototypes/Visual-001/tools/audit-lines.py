import sys, json, math, numpy as np, cv2
src, out = sys.argv[1], sys.argv[2]
AX = {'x (down-right)': 26.565, 'y (up-right)': -26.565, 'vertical': 90.0}
res = {}
for name in ['mine_s3', 'furnace_s3', 'depot_s3_front', 'depot_s3_back']:
    im = cv2.imread(f'{src}/{name}.png', cv2.IMREAD_UNCHANGED); a = im[:, :, 3]; bgr = im[:, :, :3]
    r = {}
    ys, xs = np.nonzero(a > 8); r['bbox'] = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
    r['opaque_px'] = int((a >= 250).sum()); r['partial_px'] = int(((a > 0) & (a < 255)).sum()); r['faint_px(1..8)'] = int(((a > 0) & (a <= 8)).sum())
    n, lab, stats, _ = cv2.connectedComponentsWithStats((a > 8).astype(np.uint8), 8)
    comps = sorted([int(s[4]) for s in stats[1:]], reverse=True); r['islands'] = len(comps); r['island_sizes'] = comps[:8]
    # holes: transparent areas fully enclosed by the building
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats((a <= 8).astype(np.uint8), 4)
    border = set(np.unique(np.concatenate([lab2[0], lab2[-1], lab2[:, 0], lab2[:, -1]])))
    r['enclosed_transparent_holes'] = sorted([int(st2[i][4]) for i in range(1, n2) if i not in border], reverse=True)[:8]
    # colour of half-transparent edge pixels against their opaque neighbours (dark or light fringe from a removed background)
    edge = (a > 40) & (a < 215); inner = cv2.erode((a >= 250).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    r['edge_mean_rgb'] = [round(float(v)) for v in bgr[edge].mean(0)[::-1]] if edge.any() else None; r['all_mean_rgb'] = [round(float(v)) for v in bgr[a >= 250].mean(0)[::-1]]
    # straight edges
    grey = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY); grey[a < 128] = 0
    ed = cv2.Canny(cv2.GaussianBlur(grey, (3, 3), 0), 60, 150)
    L = cv2.HoughLinesP(ed, 1, np.pi / 720, threshold=30, minLineLength=34, maxLineGap=4)
    rows = []
    vis = cv2.cvtColor(cv2.addWeighted(grey, 0.45, np.full_like(grey, 255), 0.0, 60), cv2.COLOR_GRAY2BGR); vis[a < 128] = (70, 70, 70)
    for x1, y1, x2, y2 in (L.reshape(-1, 4).tolist() if L is not None else []):
        if x2 < x1: x1, y1, x2, y2 = x2, y2, x1, y1
        ang = math.degrees(math.atan2(y2 - y1, x2 - x1)); ln = math.hypot(x2 - x1, y2 - y1)
        if ang < -60: ang += 180
        best = min(AX, key=lambda k: abs(ang - AX[k])); dev = ang - AX[best]
        rows.append((best, dev, ln, x1, y1, x2, y2))
        col = (60, 220, 60) if abs(dev) <= 1.5 else ((0, 140, 255) if dev < 0 else (255, 0, 255)) if abs(dev) <= 8 and best != 'vertical' else (255, 255, 0) if abs(dev) <= 8 else (150, 150, 150)
        cv2.line(vis, (int(x1), int(y1)), (int(x2), int(y2)), col, 2 if abs(dev) <= 8 else 1)
    cv2.imwrite(f'{out}/lines_{name}.png', vis)
    tot = sum(x[2] for x in rows) or 1
    r['line_length_total'] = round(tot)
    for k in AX:
        near = [x for x in rows if x[0] == k and abs(x[1]) <= 8]
        w = sum(x[2] for x in near) or 1
        mean = sum(x[1] * x[2] for x in near) / w; sd = math.sqrt(sum((x[1] - mean) ** 2 * x[2] for x in near) / w)
        hist = {}
        for x in near: b = round(x[1]); hist[b] = hist.get(b, 0) + x[2]
        r[k] = {'share_of_all_lines_%': round(100 * w / tot, 1), 'mean_dev_deg': round(mean, 2), 'sd_deg': round(sd, 2), 'within_1.5deg_%': round(100 * sum(x[2] for x in near if abs(x[1]) <= 1.5) / w, 1), 'hist_deg:len': {str(b): round(v) for b, v in sorted(hist.items())}}
    res[name] = r
json.dump(res, open(f'{out}/lines.json', 'w'), indent=1)
for k, v in res.items():
    print(k, {a: b for a, b in v.items() if a not in AX})
    for a in AX: print('   ', a, v[a])
