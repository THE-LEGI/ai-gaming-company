# Alpha 09A.1: swiping at 200 % (K-118)

`alpha09/measure09a.cjs pan,pan:lowland`, 412x915, 12 s path, desktop Chromium with software drawing. **Not a phone measurement.**
The three pages ran alternately, one at a time, on the same machine, so only figures of this run are compared with each other.
09A = the page of commit `b87901a`; 08C = `alpha08/EF-Alpha08.html`. Raw lines: `swipe.jsonl`.

Ranges over 5 runs (soft level of detail off) and 3 runs (on). "Pictures" drawn in the path: more is smoother.

| Row | Level of detail | Page | Pictures | p95 ms | Pictures over 50 ms | Longest ms |
|---|---|---|---|---|---|---|
| original country | off | 08C | 683–695 | 17–33 | 0–1 | 50 |
| original country | off | 09A | 602–642 | 33 | 1–8 | 67 |
| original country | off | **09A.1** | **640–686** | 17–33 | 1–2 | 67 |
| lowland | off | 08C | 633–647 | 33 | 0–2 | 67 |
| lowland | off | 09A | 574–595 | 33–50 | 4–9 | 83 |
| lowland | off | **09A.1** | **594–656** | 33 | 1–3 | 83 |
| original country | on | 09A | 586–638 | 33 | 4–7 | 67 |
| original country | on | **09A.1** | **619–656** | 33 | 1 | 67 |
| lowland | on | 09A | 502–562 | 50 | 8–17 | 83 |
| lowland | on | **09A.1** | **550–576** | 33 | 6–10 | 83 |

No picture took more than 100 ms. Kept picture memory is unchanged.

Result: 09A.1 is better than 09A in every row. It does not fully reach 08C: in the original country it draws a few percent fewer
pictures, and single pictures over 50 ms are slightly more frequent. The longest picture (83 ms in the lowland) did not change.
