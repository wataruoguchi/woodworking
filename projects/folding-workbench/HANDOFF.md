# Hand-off: folding saw station plan

Last session ended 2026-12-23. Read this first, then run `node checks/check-plan.js` from this folder (`projects/folding-workbench`). All 11 checks passed at hand-off.

## What this is

This project is a plan for a mobile folding workbench, based on Matthew Peech's free "DIY Transforming Storage Shelf" write-up. Four shelves sit on a parallelogram linkage and fold from a 41″ bench (table mode) into a tall shelf unit (shelf mode).

- **Shelf 1 (table saw):** the table saw drops into a tray on shelf 1 and is used from the end of the bench.
- **Shelf 2 (miter saw):** shelf 2 is fixed. It carries the miter saw on a sideways flip-top panel, used from the long side.
- **Shelves 3 and 4:** outfeed, each with a drawer underneath. Shelf 3 has an optional lid.
- **Wheels:** four 4″ locking casters under the base only. The table height stays 41″.

Saw sizes the user gave:

| Saw | Height | Width | Depth | Notes |
|---|---|---|---|---|
| Miter saw | 15″ (head locked down) | 18½″ | 24″ | saw table 2¾″ above its base |
| Table saw | 13½″ | 28″ | 23″ | |

## Files

All paths here are relative to `projects/folding-workbench`, where this file lives.

| File | What it is |
|---|---|
| `saw-station-plan.html` | The plan. Everything is in this one page. |
| `transforming-shelf-blueprint.html` | An earlier blueprint of the original shelf. It isn't being changed. |
| `checks/check-plan.js` | Checks the page against its own 3D model. |
| `checks/spec.js` | Maps model, cut-list and cutting-plan names to each other, and lists the drawings and the parts each must show. |
| `checks/claims.js` | For each number tagged in the text, how to work it out from the model. |
| `checks/baseline.json` | The expected part counts. |
| `checks/hook.sh` and `.claude/settings.json` (at the repo root) | The hook that runs the checks after every Edit, Write or Bash call. |

**Artifacts.** These are the user's private claude.ai pages, updated with `publish_files`; they are not public.

| Artifact | Address | Slug | Version |
|---|---|---|---|
| Folding saw station plan | https://claude.ai/artifact/9DfZfzngBsBNDxFFHvQHTf | `428dcccd-53b2-42c9-aa94-90882c80ddb2` | latest `1797967949-e896` |
| Transforming shelf blueprint | | `4c8eb913-c09f-4f01-87eb-8e791d37a0cb` | |

- The local saw station file is the source of truth for that artifact.
- To update it: run `publish_files` with `index.html` set to `saw-station-plan.html`, and pass the current version as `base_version`. If the version has moved on, get it with `get_artifact` first.
- Tell the user the artifact was "updated", not "published".

**Git.** Everything here is committed on `main`; run `git log` for the history. On 2026-12-23 these files moved from the repo root to `projects/folding-workbench`.

## Page sections, in order

1. Intro with headline heights
2. Plan view
3. Elevations, including folded and upside-down views
4. 3D fold viewer, with drag-to-flip, x-ray, hardware, drawer, lid and wing options
5. Legs close-up viewer
6. Clearances and collision readouts
7. Flip locks
8. Wings, with two options:
   - hook-on
   - slide-out
9. Blockers
10. Cut list, with buy links to Home Depot, RONA and Amazon.ca
11. Build steps: 13 steps
    - Each step has a picture rendered from the model.
    - Steps 10 and 11 also have close-ups.
12. Cost: about $1,170, with a range of $950–1,400 before tax
13. Cutting plan (optimizer with sheet and board SVGs)
14. Still open
15. Changes

## How the model works (inside the page's main script)

**Building the parts.**
- `parts(deg, phi)` builds every part for:
  - `deg`, the fold angle: 0 is table mode, 90 is shelf mode.
  - `phi`, the flip angle: 0 is upright, 180 is upside down.
- Options live in `OPT`:
  - `wing`: 0, 1 or 2
  - `dr`: how far the drawers are out
  - `lid`: the lid angle
  - `lt`: the leg fold amount
- A box part has 8 vertices in `p.V`. A cylinder part has `p.cyl`, with axis `x`, `y`, `z` or `v` (two endpoints `a` and `b`).

**Fields on each part.**

| Field | Meaning |
|---|---|
| `p.n` | Cut-list name, set with `N(p, name)`. A suffix such as `'Pivot pins\|front'` picks one variant of a row. |
| `p.u` | Unit id, which merges the boxes of one physical part. |
| `p.k` | Kind, for unnamed hardware: `latch`, `lockpin`, `stud`, `flip`, `wing` or `bolt`. |
| `p.grp` | Group: `c1`, `fx`, `c3`, `c4` (carriers), `ru` and `rl` (upper and lower rails), `fl` (flip panel), `st` (struts) or `wg` (wings). |
| `p.hw` | Hardware. |
| `p.nc` | Not checked for collisions. |
| `p.hide` | Hidden. |
| `p.leg` and `p.mv` | Moving leg parts. |
| `p.out` | The direction the part can be pulled out (assembly path). |
| `p.hc` | Hole centres. |

**Geometry.**
- Carriers c1, fx, c3 and c4 sit at p = [−21.5, 0, 26, 48.25]. Each one's position is (p·cosθ, T + p·sinθ), with T = 41.
- Upper pivots are at (0, T−2.5). Lower pivots are at (9, T−17).
- Y bands (half-widths), from the centre out:

| Part | Half-width (″) |
|---|---|
| Shelves | ±20.25 |
| Arms | 20.25–21.75 |
| Rails | 21.75–23.25 |
| Uprights | 23.25–24.75 |
| Gusset | 24.75–25.5 |
| Strut anchor block | 24.75–26.25 |
| Struts | 26.25–27.25 |

**Other helpers.**
- `hits(L)` is the collision test.
- `cpParts` and `cutplan` build the cutting plan.
- `draw()` draws the 2D drawings. Their `R(x, y, w, h, class, 'Part name')` rects carry `data-part` and `data-m` attributes, which the checks read.
- `STG(p)` maps each part to its build step (1–13), for the step pictures.
- The step pictures are rendered by a hidden WebGL view (`#stepgl`). The `STEPS` table holds which parts each step shows, which it highlights, the camera, and options such as `focus`, `pad` and `xray`.

## The checks

Run `node checks/check-plan.js` from `projects/folding-workbench`. It takes about 2 s. Its flags:

| Flag | Effect |
|---|---|
| `--quick` | Quick mode. |
| `--if-changed` | Used by the hook: skip the run if the page hasn't changed. |
| `--accept-counts` | Write the current part counts to `baseline.json`, after an intended change. |
| `CHECK_HTML=<copy>` (env) | Test a copy of the page, e.g. for mutation tests. |

The 11 checks:

1. Cut list vs model.
2. Cut list vs cutting plan.
3. All parts attached.
4. Part counts vs baseline.
5. Collision sweeps: fold upright and upside down, flip, legs, drawers, lid, floor clearance.
6. Bolt lengths.
7. Assembly paths.
8. The drawings render.
9. Numbers in the text. 155 numbers are tagged `<span data-chk="key">` (or `<tspan>` inside SVG text). Each key needs a formula in `claims.js`.
10. Drawings vs model. Tags work like this:
    - `+` joins names.
    - `#grp` filters to one group.
    - `@180` means the saw upside down.
11. Step pictures. Every part must map to a build step, and every step heading needs a picture.

The hook prints failures as "PostToolUse:Bash hook blocking error", which is expected while a change is half-done.

### When you change the plan

- **New part:** give it a cut-list name with `N()`, or a `.k` kind if it's unnamed hardware. Add a cut-list row (or add it to `spec.js` `noRow` or `notInPlan`) and a cutting-plan entry. Then run `--accept-counts`.
- **New number in the text:** wrap it in a `data-chk` tag and add its claim to `claims.js`.
- **New drawn part:** pass its model name as the 6th argument to `R()`.
- **Beware of trailing `//` comments.** In the minified script a trailing `//` comment swallows the code after it on that line. This has broken the model twice.

**Headless Chrome, for screenshots and errors:**
```
"$HOME/Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing" \
  --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=15000 \
  --enable-logging=stderr --window-size=1100,1600 --screenshot=out.png file:///path/to/page.html
```
`--dump-dom` gets the step pictures out as data URLs.

## Still open

- **Blocker 1: the user's table saw model.** The plan uses a 13½ × 28 × 23″ envelope. It needs the real saw's footprint, fence rails and dust port.
- **Blocker 2: the strut lift reading.** With the locking pins pulled in table mode, lift shelf 4's end with a luggage scale. Size the gas struts from that reading.
- **Upside-down folding is borderline.** The saw must pass the profile limits in "Folded with the saw upside down".
- **Not checked automatically:**
  - 14 figures in the text that don't describe the model: caster size, prices, store stock and rules of thumb.
  - Diagonal braces and the strut line in the drawings.
  - Numbers the page computes itself, such as the folded height and the gap readouts.

## Working with this user

- They're building it in BC. Buy links go to Home Depot, RONA and Amazon.ca, and point to item pages, not search pages.
- Keep their email private. Don't spawn agents unless they ask.
- After any design change:
  - Keep the cut list, cutting plan, cost, build steps, drawings and text in step. The checks enforce most of this.
  - Look at the page in Chrome.
  - Update the artifact.
