// Keyboard and mouse input for Paper Starfall. Held keys steer the crane,
// the mouse aims it, holding the mouse button or Space fires, and one-shot
// presses (confirm, pause) are queued so a press between frames is not lost.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const MOVE_KEYS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};
const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function createInput(canvas, stageWidth, stageHeight) {
  const held = { left: false, right: false, up: false, down: false };
  let queuedActions = 0;
  let firing = false;
  let aimX = stageWidth / 2;
  let aimY = 160;
  let pointerSeen = false;

  function stagePoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / stageWidth, rect.height / stageHeight);
    const drawnWidth = stageWidth * scale;
    const drawnHeight = stageHeight * scale;
    const offsetX = rect.left + (rect.width - drawnWidth) / 2;
    const offsetY = rect.top + (rect.height - drawnHeight) / 2;
    return {
      x: (event.clientX - offsetX) / scale,
      y: (event.clientY - offsetY) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    const direction = MOVE_KEYS[event.code];
    if (direction) held[direction] = true;
    if (CONFIRM_KEYS.has(event.code)) {
      firing = true;
      if (!event.repeat) queuedActions |= ACTION_CONFIRM;
    }
    if (PAUSE_KEYS.has(event.code) && !event.repeat) queuedActions |= ACTION_PAUSE;
    if (direction || CONFIRM_KEYS.has(event.code) || PAUSE_KEYS.has(event.code)) event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    const direction = MOVE_KEYS[event.code];
    if (direction) held[direction] = false;
    if (CONFIRM_KEYS.has(event.code)) firing = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = stagePoint(event);
    aimX = point.x;
    aimY = point.y;
    pointerSeen = true;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = stagePoint(event);
    aimX = point.x;
    aimY = point.y;
    pointerSeen = true;
    firing = true;
    queuedActions |= ACTION_CONFIRM;
  });

  window.addEventListener('pointerup', () => {
    firing = false;
  });

  return {
    readMoveX() {
      return (held.right ? 1 : 0) - (held.left ? 1 : 0);
    },
    readMoveY() {
      return (held.down ? 1 : 0) - (held.up ? 1 : 0);
    },
    readAim() {
      return { x: aimX, y: aimY, seen: pointerSeen };
    },
    isFiring() {
      return firing;
    },
    takeActions() {
      const actions = queuedActions;
      queuedActions = 0;
      return actions;
    },
  };
}
