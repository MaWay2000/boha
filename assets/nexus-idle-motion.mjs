// Slow, varied glances. Repeated poses provide quiet holds between gestures.
const poses = [
  [0, 0, 0, 0], [3, 0, 0, 0],
  [7, -4.2, -.34, .6], [9, -4.2, -.34, .6],
  [14, .3, .08, -.3], [18, .3, .08, -.3],
  [23, 3.6, .3, .45], [26, 3.6, .3, .45],
  [31, .4, -.08, -.45], [35, .4, -.08, -.45],
  [40, -2.5, -.2, .3], [43, -2.5, -.2, .3],
  [49, 2.2, .18, -.25], [52, 2.2, .18, -.25],
  [58, 0, 0, 0], [60, 0, 0, 0]
];

export function createNexusIdleMotion() {
  const duration = 60000;
  const frames = [];
  let segment = 0;
  for (let frame = 0; frame <= 1200; frame++) {
    const time = frame / 20;
    while (segment < poses.length - 2 && time > poses[segment + 1][0]) segment++;
    const from = poses[segment], to = poses[segment + 1];
    const progress = Math.min(1, (time - from[0]) / (to[0] - from[0]));
    // Minimum-jerk interpolation: zero velocity and acceleration at each hold.
    const blend = progress ** 3 * (10 + progress * (-15 + 6 * progress));
    const value = axis => from[axis] + (to[axis] - from[axis]) * blend;
    const yaw = value(1);
    const roll = value(2);
    const pitch = value(3);
    // Independent, low-amplitude drift avoids a rigid pendulum rhythm.
    // All periods divide the loop duration, so position and velocity join cleanly.
    const x = .035 * yaw + .025 * Math.sin(time * Math.PI / 10);
    const y = -.07 * (1 - Math.cos(time * Math.PI / 6))
      + .025 * Math.sin(time * Math.PI / 15);
    frames.push({
      offset: frame / 1200,
      transform: `translate3d(${x.toFixed(5)}%,${y.toFixed(5)}%,0) rotateZ(${roll.toFixed(5)}deg) rotateY(${yaw.toFixed(5)}deg) rotateX(${pitch.toFixed(5)}deg)`
    });
  }
  return {frames, duration};
}
