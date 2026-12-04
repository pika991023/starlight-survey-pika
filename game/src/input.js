// Keyboard and pointer input. Held keys give a thrust direction and hold the scan and
// refuel actions; one-shot presses (start or restart, pause) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost and never counted
// twice. A mouse click on the map plots a course: the nearest site to the click becomes
// the navigation target the renderer draws a line to.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const SCAN = new Set(['Space', 'KeyE']);
const REFUEL = new Set(['KeyR']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target, toField) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let scanning = false;
  let refuelling = false;
  let actions = 0;
  let navTarget = null;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (SCAN.has(event.code)) {
      scanning = true;
      // Space is also the launch key: on the title and game-over screens it starts
      // the game, and while playing it only scans (confirm is ignored mid-game).
      if (!event.repeat) actions |= ACTION_CONFIRM;
      if (event.code === 'Space') event.preventDefault();
    } else if (REFUEL.has(event.code)) refuelling = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    if (event.code !== 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (SCAN.has(event.code)) scanning = false;
    else if (REFUEL.has(event.code)) refuelling = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
    scanning = false;
    refuelling = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const point = toField(event.clientX, event.clientY);
    if (point !== null) navTarget = point;
    actions |= ACTION_CONFIRM;
  });

  return {
    /** Thrust direction, each component -1, 0 or 1. */
    thrust() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    scanning() {
      return scanning;
    },
    refuelling() {
      return refuelling;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last map point the player clicked, or null; cleared once read. */
    takeNavClick() {
      const point = navTarget;
      navTarget = null;
      return point;
    },
  };
}
