const tau = 2 * Math.PI;
function ease(t, a, b) {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

// Time in seconds on the mechanism's own clock. The operator uses exactly
// these same coordinates, including when a shot is sought out of order.
export function gearPose(t) {
  const slide = ease(t, 5.45, 7.03);
  const lower = ease(t, 8.4, 10.25);
  const turn = tau * ease(t, 0, 5.2);
  const drive = Math.max(0, t - 10.98) * 1.54;
  return {
    spacing: 0.1 + 0.06 * slide,
    lift: 0.215 * (1 - lower),
    left: -turn - drive,
    right: turn + (Math.PI / 30) * (1 - slide) - drive,
    middle: Math.PI / 18 + (drive * 30) / 18,
    approach: 1 - ease(t, 7.25, 8.35),
    pickup: ease(t, 6.48, 7.25) * (1 - ease(t, 10.32, 10.95)),
  };
}
