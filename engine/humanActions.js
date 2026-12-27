import { gearPose } from './gearPose.js';
// Grip positions in metres relative to the actor's feet (+Z forward).
const { sin, cos } = Math;
const ease = (x) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
const pulse = (t) => ease((t - 0.14) * 4) * ease((0.93 - t) * 4);
const hold = (right, left, extra = {}) => ({ right, left, pitch: 0.42, lean: 0.07, ...extra });
const study = (r, l, extra) => hold(r, l, { seated: true, ...extra });
const write = (t, h, z) => [
  -0.09 + (0.12 * (t % 2)) / 2,
  0.078 + h + 0.004 * sin(28 * t),
  z + 0.011 * cos(19 * t),
];
function track(keys, u) {
  if (!keys?.length) throw Error('custom_ik requires both hand tracks');
  const i = keys.findIndex((k) => k.t >= u);
  if (i < 1) return keys[i === 0 ? 0 : keys.length - 1].pos;
  const a = keys[i - 1],
    b = keys[i];
  return a.pos.map((v, j) => v + (b.pos[j] - v) * ease((u - a.t) / (b.t - a.t)));
}

export const ACTION_LIBRARY = {
  operate_gears(t) {
    const m = gearPose(t);
    const left = [m.spacing + 0.104, 1.228, 0.262];
    const pickup = [0.066 + m.approach * 0.272, 1.26 + m.lift - 0.13 * m.approach, 0.352 - 0.13 * m.approach];
    return hold(
      [-left[0] + 0.057 * cos(m.left), 1.228 + 0.061 * sin(m.left), 0.262],
      left.map((v, i) => v + (pickup[i] - v) * m.pickup),
      { wrist: true, lean: 0.073 + 0.028 * cos(t * 1.55), yaw: 0.16 * sin(t * 1.67) },
    );
  },
  carpentry_saw(t, { h }) {
    const s = sin(8 * t);
    return hold([-0.12, h + 0.063, 0.315 + 0.094 * s], [0.15, h + 0.03, 0.46], { lean: 0.11 + 0.045 * s });
  },
  carpentry_hammer(t, { h }) {
    const lift = (1 - cos(6 * t)) * 0.5;
    return hold([-0.12, h + 0.085 + 0.15 * lift, 0.31], [0.16, h + 0.03, 0.44], {
      tilt: -lift * 0.93,
      pitch: 0.53 - 0.18 * lift,
    });
  },
  carpentry_plane(t, { h }) {
    const z = 0.375 + 0.11 * sin(5 * t);
    return hold([-0.04, h + 0.075, z - 0.075], [0.04, h + 0.075, z + 0.075], {
      lean: 0.12 + 0.06 * sin(5 * t),
    });
  },
  carpentry_measure(t, { h }) {
    return hold(write(t, h, 0.43), [0.113, h + 0.025, 0.49]);
  },
  waiter_serve(t, { h, u }) {
    const lower = ease((u - 0.45) * 2.2);
    return hold(
      [-0.23 + 0.19 * lower, 1.49 + (h + 0.018 - 1.49) * lower, 0.32 + 0.19 * lower],
      [0.26, 1.04, 0.2 + 0.09 * sin(t * 6)],
      { walk: 1 - ease(u * 2), advance: -0.56 * (1 - ease(u * 2)), lean: 0.13 * lower, pitch: 0.29 * lower },
    );
  },
  waiter_write_order(t) {
    return hold(write(t, 1.32, 0.36), [0.035, 1.31, 0.36]);
  },
  barista_pour(t, { h, u }) {
    return hold([-0.08, h + 0.25, 0.42], [0.02, h + 0.05, 0.42], { roll: -pulse(u) * 1.18 });
  },
  study_write(t, { h }) {
    return study(write(t, h + 0.012, 0.41), [0.136, h + 0.036, 0.43]);
  },
  study_phone_distract(t, { h, u }) {
    const lift = pulse(u);
    return study(
      [-0.24 + 0.14 * lift, h + 0.011 + 0.29 * lift, 0.44 - 0.13 * lift],
      [0.14, h + 0.035, 0.43],
      { tilt: -1.57 + 1.23 * lift, pitch: 0.52 - 0.27 * lift, yaw: -0.21 },
    );
  },
  type_laptop(t, { h }) {
    return study(
      [-0.09, h + 0.047 + 0.009 * sin(24 * t), 0.39],
      [0.09, h + 0.047 - 0.009 * sin(24 * t), 0.39],
      { typing: true },
    );
  },
  read_book(t, { h, u }) {
    return study([-0.12, h + 0.11, 0.38], [0.12, h + 0.11, 0.38], { turn: u });
  },
  custom_ik(t, { target, u }) {
    const { leftHandTrack, rightHandTrack, torsoLean, lookTarget } = target;
    const [x, y, z] = lookTarget || [0, 1.4, 0.45];
    return hold(track(rightHandTrack, u), track(leftHandTrack, u), {
      lean: torsoLean ?? 0,
      yaw: Math.atan2(x, z),
      pitch: Math.atan2((target.seated ? 1.33 : 1.7) - y, Math.hypot(x, z)),
      seated: target.seated,
    });
  },
};

export function actionPose(action, t, target = {}) {
  if (!action) return null;
  if (!Object.hasOwn(ACTION_LIBRARY, action)) throw Error('Unknown action: ' + action);
  const h = target.workSurface ?? (action.startsWith('carpentry') ? 1.04 : 0.81);
  const u = target.frequency != null ? (t * target.frequency) % 1 : Math.min(1, t / (target.duration || 4));
  return ACTION_LIBRARY[action](t, { target, h, u });
}

export const grips = {
  carpentry_saw: ['tool_handsaw'],
  carpentry_hammer: ['tool_hammer'],
  carpentry_plane: ['tool_wood_plane'],
  carpentry_measure: ['tool_pen', 'tool_ruler'],
  waiter_serve: ['prop_serving_tray'],
  waiter_write_order: ['tool_pen', 'prop_notepad_pen'],
  barista_pour: ['prop_pitcher', 'prop_cup'],
  study_write: ['tool_pen'],
  study_phone_distract: ['prop_smartphone'],
  read_book: ['prop_book'],
};
