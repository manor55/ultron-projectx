// ============================================================================
// Default Card Catalog — ZERO DEFAULT CARDS OPEN ON LOAD!
// Pure living 3D ULTRON engine core greets Manova on launch.
// No hardcoded "example" cards (Trading/Cricket/F1 etc.) — ULTRON learns &
// builds ANY card dynamically inside the Learned Modules sandbox engine!
// ============================================================================

export const DEFAULT_CARD_LAYOUTS = [
  {
    id: 'approvals',
    type: 'approvals',
    title: 'Approvals',
    isOpen: false,
    isMinimized: false,
    x: 1.5,
    y: 10,
    w: 22.5,
    h: 32,
    z: 21,
  },
  {
    id: 'tasks',
    type: 'tasks',
    title: 'Tasks',
    isOpen: false,
    isMinimized: false,
    x: 1.5,
    y: 10,
    w: 22.5,
    h: 31,
    z: 22,
  },
  {
    id: 'learned',
    type: 'learned',
    title: 'Learned Modules',
    isOpen: false,
    isMinimized: false,
    x: 76,
    y: 10,
    w: 22.5,
    h: 35,
    z: 23,
  },
  {
    id: 'leads',
    type: 'leads',
    title: 'Leads',
    isOpen: false,
    isMinimized: false,
    x: 76,
    y: 10,
    w: 22.5,
    h: 34,
    z: 24,
  },
  {
    id: 'projects',
    type: 'projects',
    title: 'Projects',
    isOpen: false,
    isMinimized: false,
    x: 76,
    y: 46,
    w: 22.5,
    h: 30,
    z: 25,
  },
  {
    id: 'workers',
    type: 'workers',
    title: 'Workers',
    isOpen: false,
    isMinimized: false,
    x: 1.5,
    y: 45,
    w: 22.5,
    h: 30,
    z: 26,
  },
  {
    id: 'activity',
    type: 'activity',
    title: 'Ultron PC Logs',
    isOpen: false,
    isMinimized: false,
    x: 76,
    y: 50,
    w: 22.5,
    h: 30,
    z: 27,
  },
  {
    id: 'briefing',
    type: 'briefing',
    title: 'Briefing',
    isOpen: false,
    isMinimized: false,
    x: 76,
    y: 10,
    w: 22.5,
    h: 33,
    z: 28,
  },
  {
    id: 'chat',
    type: 'chat',
    title: 'ULTRON Chat',
    isOpen: false,
    isMinimized: false,
    x: 73.5,
    y: 46,
    w: 25,
    h: 35,
    z: 29,
  },
];

// Explicit edge slots (keeps the center 3D engine wide open!)
export const POSITION_SLOTS = {
  'top left': { x: 1.5, y: 10 },
  left: { x: 1.5, y: 20 },
  'bottom left': { x: 1.5, y: 46 },
  'top right': { x: 76, y: 10 },
  right: { x: 76, y: 20 },
  'bottom right': { x: 76, y: 46 },
  center: { x: 37.5, y: 22 },
  top: { x: 37.5, y: 10 },
  bottom: { x: 37.5, y: 49 },
};

export const SIZE_PRESETS = {
  big: { w: 30, h: 42 },
  large: { w: 30, h: 42 },
  small: { w: 19, h: 24 },
  compact: { w: 19, h: 24 },
  normal: { w: 23, h: 33 },
  medium: { w: 23, h: 33 },
};

/**
 * Compute exact relative placement against any live card!
 * e.g. "down under tasks", "above leads", "right of tasks", "left of leads"
 */
export function computeRelativePlacement(anchorCard, relation, targetW = 22.5, targetH = 35) {
  const GAP_X = 1.4;
  const GAP_Y = 2.0;

  let x = anchorCard.x;
  let y = anchorCard.y;

  if (relation === 'below') {
    x = anchorCard.x;
    y = anchorCard.y + anchorCard.h + GAP_Y;
    if (y + targetH > 84) {
      y = Math.max(10, 84 - targetH);
    }
  } else if (relation === 'above') {
    x = anchorCard.x;
    y = anchorCard.y - targetH - GAP_Y;
    if (y < 9.5) y = 9.5;
  } else if (relation === 'right_of') {
    x = anchorCard.x + anchorCard.w + GAP_X;
    y = anchorCard.y;
    if (x + targetW > 98.5) x = Math.max(1.5, 98.5 - targetW);
  } else if (relation === 'left_of') {
    x = anchorCard.x - targetW - GAP_X;
    y = anchorCard.y;
    if (x < 1.5) x = 1.5;
  }

  return {
    x: Math.max(1.2, Math.min(98.8 - targetW, x)),
    y: Math.max(9.5, Math.min(84 - targetH, y)),
  };
}
