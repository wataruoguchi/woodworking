# Woodworking

Plans for woodworking projects. Each project lives in its own folder under [`projects/`](projects/).

[![3D model of the folding saw station in table mode: the table saw dropped into shelf 1 and the miter saw on shelf 2, with outfeed shelves and drawers](assets/og-image.png)](projects/folding-workbench/)

## Projects

### [Folding workbench](projects/folding-workbench/)

A mobile folding workbench based on Matthew Peech's free write-up, "DIY Transforming Storage Shelf". Four shelves sit on a parallelogram linkage, so the unit folds from a tall shelf into a 41″ bench.

- `saw-station-plan.html`: the plan for a version that carries a table saw and a miter saw. It has drawings, a 3D fold viewer, a cut list and build steps.
- `transforming-shelf-blueprint.html`: a blueprint of the original shelf, with heights, fold clearances and a cut list.
- `checks/`: automated checks that keep the saw station plan consistent with its 3D model. Run `node checks/check-plan.js` from the project folder.
- `HANDOFF.md`: notes for picking the work back up.

Open the HTML files in a browser to view the plans.

### [Dog gate](projects/dog-gate/)

A pressure-mounted hallway dog gate that uses a folded IKEA FROST drying rack as its panel. A rabbeted block holds each corner of the rack, and a swivel foot on each block presses on the wall, so nothing is screwed into the walls or the rack. Loose spacer pucks let one build fit hallways from about 32⅛″ to 39⅞″.

- `dog-gate-plan.html`: the plan, with drawings to scale that update for your hallway, a cut list, a hardware list with store links and a rough cost, build and install steps, and interactive views of how the feet tighten and how the pucks work.
