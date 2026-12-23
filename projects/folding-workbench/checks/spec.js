// What the checker needs to know that the page can't tell it.
// Every exception here carries a reason: if you add one, say why the mismatch is real-world fine.

// Cutting plan name -> cut-list row. null = covered by a composite check below (the reason says which).
exports.planToRow = {
  'Shelf 3': 'Shelves 3 and 4', 'Shelf 4': 'Shelves 3 and 4',
  'Base side gusset': 'Base side gussets', 'Filler cleat': 'Filler cleats',
  'Flip panel skin': 'Flip panel skins',
  'Case bottom': 'Case bottoms', 'Case side, shelf 3': 'Case sides', 'Case side, shelf 4': 'Case sides',
  'Case back, shelf 3': 'Case backs', 'Case back, shelf 4': 'Case backs',
  'Drawer front, shelf 3': 'Drawer fronts', 'Drawer front, shelf 4': 'Drawer fronts',
  'Shelf 2 back strip': 'Shelf 2 back strip', 'Shelf 2 side strip': 'Shelf 2 side strips',
  'Tray floor': 'Tray floor', 'Tray side': 'Tray sides', 'Tray end': 'Tray end (bench side)',
  'Tray front lip': 'Tray front lip', 'Filler panel': 'Filler panels',
  'Hook-on wing': 'Hook-on wings (option 1)', 'Wing stop block': 'Wing stop blocks (option 1)',
  'Slide-out wing': 'Slide-out wings (option 2)',
  'Drawer side, shelf 3': 'Drawer box sides', 'Drawer side, shelf 4': 'Drawer box sides',
  'Drawer front/back, shelf 3': 'Drawer box front and back', 'Drawer front/back, shelf 4': 'Drawer box front and back',
  'Drawer bottom': 'Drawer bottoms',
  'Rail': 'Rail (arm support)', 'Arm post': 'Arm post', 'Arm top bar': 'Arm top bar', 'Arm foot': 'Arm foot',
  'Base upright, back': 'Base uprights', 'Base upright, middle': 'Base uprights',
  'Front post': 'Front post', 'Front floor tie': 'Front floor tie', 'Rear leg': 'Rear leg (shelf 4)', 'Base foot': 'Base feet',
  'Shelf cleat': 'Shelf cleats', 'Leg frame leg': 'Leg frame legs (shelf 1)', 'Leg frame stretcher': 'Leg frame stretcher',
  'Rear leg brace': 'Rear leg braces', 'Wing leg': 'Wing legs (option 1)',
  'Leg frame diagonal': 'Leg frame diagonal', 'Front post brace': 'Front post braces', 'Wing leg diagonal': 'Wing leg diagonals (option 1)',
  'Back rail': 'Back rail', 'Leg frame brace cleat': 'Leg frame brace cleats', 'Leg frame hinge block': 'Leg frame hinge blocks', 'Strut anchor block': 'Strut anchor blocks',
  // composites, checked by the functions below
  'Hanger block shim': null, 'Tray hanger layer': null, 'Bearing block layer (glue 3, plane to 4″)': null,
  'Flip frame, long (rip 2¾″)': null, 'Flip frame, short (rip 2¾″)': null,
  // cleats described in the wing row's note, not rows of their own
  'Wing inner cleat': null, 'Wing outer cleat': null,
};

// Wood rows that are deliberately not in the cutting plan as a part of their own.
exports.notInPlan = {
  'Lid (option)': 'cut out of shelf 3',
  'Flip panel frame': 'cut as ripped 2x4 pieces, checked by the flip panel composite check',
  'Tray hanger blocks': 'glued up from 2x4 layers and a shim, checked by the hanger composite check',
  'Back bearing block': 'glued up from three layers, checked by the bearing block composite check',
  'Bar sleeves (option 2)': 'steel tube by default; hardwood only if you make the channel version from offcuts',
  'Wing posts (option 2)': 'steel tube by default; hardwood only if you make them from offcuts',
};

// Model parts named for something that has no row of its own.
exports.noRow = {
  'Shelf 3 fixed strip (lid option)': 'part of shelf 3 when the lid option is cut; described in the Lid row',
  'Flip panel': 'the built-up panel, checked by the flip panel composite check',
  'Miter saw base': 'the saw, not a part to build (its envelope, from your measurements)',
  'Miter saw head': 'the saw, not a part to build (its envelope, from your measurements)',
  'Table saw (envelope)': 'the saw, not a part to build (its envelope, from your measurements)',
};

// The 2D drawings: which way each one looks at the model, in which state, and what it must show.
// Every <rect> drawn with a part name (data-part) must match the model's outline of those parts in that view.
exports.drawings = {
  plan:  { axes: [0, 1], deg: 0, phi: 0, must: ['Base feet', 'Rail (arm support)', 'Table saw (envelope)', 'Flip panel', 'Miter saw base', 'Shelves 3 and 4'] },
  tside: { axes: [0, 2], deg: 0, phi: 0, must: ['Base feet', 'Base uprights', 'Base side gussets', 'Strut anchor blocks', 'Front floor tie', 'Front post', 'Back bearing block',
           'Rail (arm support)', 'Arm post', 'Arm top bar', 'Arm foot', 'Table saw (envelope)', 'Filler panels', 'Leg frame legs (shelf 1)', 'Leg frame hinge blocks',
           'Flip panel', 'Miter saw base', 'Miter saw head', 'Shelf 2 back strip', 'Shelves 3 and 4', 'Case sides', 'Rear leg (shelf 4)'] },
  sside: { axes: [0, 2], deg: 90, phi: 0, must: ['Base feet', 'Base uprights', 'Base side gussets', 'Front floor tie', 'Front post', 'Rail (arm support)', 'Arm post',
           'Table saw (envelope)', 'Flip panel', 'Miter saw head', 'Shelves 3 and 4', 'Case sides'] },
  sinv:  { axes: [0, 2], deg: 90, phi: 180, must: ['Base feet', 'Base uprights', 'Front post', 'Rail (arm support)', 'Arm post', 'Table saw (envelope)', 'Flip panel', 'Miter saw head'] },
  xsec:  { axes: [1, 2], deg: 0, phi: 0, must: ['Base feet', 'Base uprights', 'Arm post', 'Rail (arm support)', 'Flip panel', 'Miter saw base', 'Miter saw head'] },
};

// Model dims that differ from the cut size for a stated reason: fn(dims, part) -> dims as cut.
exports.modelToCut = {
  // the model bar runs hole centre to hole centre; the board runs 1⅛″ past each hole
  'Rear leg braces': (d, p) => [p.hc + 2.25, 1.5, 1.5],
};

// Rows whose model parts are hardware or simplified: count is checked, size isn't.
exports.sizeNotChecked = {
  'Leg frame lock braces': 'bought hardware; the model draws it as two bars',
  'Stop dogs': 'steel; the model draws the dog only, not its angle',
  'Casters': 'bought hardware',
  'Pin flanges': 'bought hardware',
};
