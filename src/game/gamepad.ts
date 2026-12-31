/**
 * Standard HTML5 Gamepad API helper for Xbox Wireless Controllers
 * (Bluetooth / USB on macOS Chrome, Safari, Edge, and Firefox).
 */

interface GamepadHaptics {
  playEffect?: (
    type: string,
    params: {
      startDelay?: number;
      duration: number;
      weakMagnitude?: number;
      strongMagnitude?: number;
    },
  ) => Promise<unknown>;
}

type GamepadWithHaptics = Gamepad & {
  vibrationActuator?: GamepadHaptics;
};

export interface GamepadPlayInput {
  moveX: number; // Left stick X (-1..1)
  moveZ: number; // Left stick Y (-1..1, negative = forward)
  aimX: number; // Right stick X (-1..1)
  aimY: number; // Right stick Y (-1..1)
  manualFire: boolean; // RT or A
  jetpack: boolean; // LB, LT, or B
}

export function getActiveGamepad(): GamepadWithHaptics | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return null;
  }
  const pads = navigator.getGamepads();
  if (!pads) return null;
  for (const pad of pads) {
    if (pad && pad.connected) {
      return pad as GamepadWithHaptics;
    }
  }
  return null;
}

function applyDeadzone(val: number, deadzone: number): number {
  const abs = Math.abs(val);
  if (abs <= deadzone) return 0;
  const scaled = (abs - deadzone) / (1 - deadzone);
  return Math.sign(val) * Math.min(1, scaled);
}

export function readGamepadPlayInput(): GamepadPlayInput | null {
  const gp = getActiveGamepad();
  if (!gp) return null;

  const moveX = gp.axes.length > 0 ? applyDeadzone(gp.axes[0], 0.14) : 0;
  const moveZ = gp.axes.length > 1 ? applyDeadzone(gp.axes[1], 0.14) : 0;
  const aimX = gp.axes.length > 2 ? applyDeadzone(gp.axes[2], 0.12) : 0;
  const aimY = gp.axes.length > 3 ? applyDeadzone(gp.axes[3], 0.14) : 0;

  const rtPressed = Boolean(gp.buttons[7] && (gp.buttons[7].pressed || gp.buttons[7].value > 0.35));
  const aPressed = Boolean(gp.buttons[0]?.pressed);
  const bPressed = Boolean(gp.buttons[1]?.pressed);
  const lbPressed = Boolean(gp.buttons[4]?.pressed);
  const ltPressed = Boolean(gp.buttons[6] && (gp.buttons[6].pressed || gp.buttons[6].value > 0.35));

  return {
    moveX,
    moveZ,
    aimX,
    aimY,
    manualFire: rtPressed || aPressed,
    jetpack: lbPressed || ltPressed || bPressed,
  };
}

export function triggerGamepadRumble(
  durationMs: number,
  weakMagnitude: number,
  strongMagnitude: number,
) {
  const gp = getActiveGamepad();
  if (!gp?.vibrationActuator?.playEffect) return;
  try {
    void gp.vibrationActuator.playEffect('dual-rumble', {
      startDelay: 0,
      duration: durationMs,
      weakMagnitude,
      strongMagnitude,
    });
  } catch {
    // Ignore on browsers without haptics support (e.g. Safari)
  }
}
