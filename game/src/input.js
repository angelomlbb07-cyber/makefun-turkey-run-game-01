// Keyboard and mouse input: one object, read by the player and the menus.
// Keys are tracked by e.code so WASD and arrows both work; Shift sprints.
//
// Presses are snapshotted once per frame (beginFrame) and read from the
// snapshot: a key pressed while a frame is rendering is never lost to the
// frame's own cleanup, whatever the frame rate.
export function createInput() {
  const keys = new Set();
  let pressed = new Set(); // keys pressed since the last snapshot
  let current = new Set(); // snapshot this frame's update reads
  let mouse = { x: 0, y: 0, clicked: false };
  let currentClick = false;

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onMouseMove(e) {
    const rect = e.target.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  }
  function onMouseDown(e) {
    onMouseMove(e);
    mouse.clicked = true;
    pressed.add('MouseClick');
  }

  return {
    attach(canvas) {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      canvas.addEventListener('mousemove', onMouseMove);
      canvas.addEventListener('mousedown', onMouseDown);
    },
    // Snapshot this frame's presses. Call once per frame, before the update.
    beginFrame() {
      current = pressed;
      pressed = new Set();
      currentClick = mouse.clicked;
      mouse.clicked = false;
    },
    // Held-down movement vector, normalised.
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    sprinting() {
      return keys.has('ShiftLeft') || keys.has('ShiftRight');
    },
    // True once per physical press, then cleared by the caller polling it.
    wasPressed(code) {
      if (current.has(code)) {
        current.delete(code);
        return true;
      }
      return false;
    },
    consumeClick() {
      const c = currentClick;
      currentClick = false;
      return c;
    },
    mousePos(scale) {
      return { x: mouse.x / scale, y: mouse.y / scale };
    },
    endFrame() {
      // Kept for the frame loop's shape; presses are snapshotted by
      // beginFrame, so there is nothing to clear here.
    },
  };
}
