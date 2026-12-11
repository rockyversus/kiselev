// Coordinates are Euclidean. Angles are in degrees at the UI boundary.
const geometry = (() => {
  const radians = degrees => degrees * Math.PI / 180;
  const plus = (p, q) => p.map((x, i) => x + q[i]);
  const times = (p, scale) => p.map(x => x * scale);
  const dot = (p, q) => p.reduce((sum, x, i) => sum + x * q[i], 0);
  const axis = [0, 0, 1];
  const origin = [0, 0, 0];
  const ray = degrees => [Math.cos(radians(degrees)), Math.sin(radians(degrees)), 0];

  // Orthographic projection onto two orthonormal screen axes.
  function camera(azimuth, elevation, scale, cx, cy) {
    const a = radians(azimuth), b = radians(elevation);
    const right = [Math.cos(a), Math.sin(a), 0];
    const up = [-Math.sin(a) * Math.sin(b), Math.cos(a) * Math.sin(b), Math.cos(b)];
    const eye = [Math.sin(a) * Math.cos(b), -Math.cos(a) * Math.cos(b), Math.sin(b)];
    return {eye, project: p => [cx + scale * dot(p, right), cy - scale * dot(p, up)]};
  }

  function perpendicular(degrees) {
    const direction = ray(degrees);
    const cosine = Math.min(1, Math.abs(dot(axis, direction)) / Math.hypot(...direction));
    return {direction, angle: Math.acos(cosine) * 180 / Math.PI,
      D: times(ray(45), 2.75), E: times(ray(-27), 2.6)};
  }

  // The axis AB is the x-axis. C is fixed in space throughout the rotation.
  function plane(degrees) {
    const tilt = angle => [0, -Math.cos(radians(angle)), -Math.sin(radians(angle))];
    const v = tilt(degrees);
    const C = plus([1.05, 0, 0], times(tilt(35), 1.95));
    const foot = plus([C[0], 0, 0], times(v, dot(C, v)));
    const distance = Math.hypot(...plus(C, times(foot, -1)));
    return {v, C, foot, distance, contains: distance < 1e-9,
      point: (x, t) => plus([x, 0, 0], times(v, t))};
  }

  const base = [[-3.7,0,0],[-2.1,2,0],[1.45,2,0],[3.6,.15,0],[-.35,-2.15,0]];
  function prism(shift) {
    const translation = [shift, 0, 4];
    const O = [shift - 1.3, -.25, 0];
    const O1 = plus(O, [0, 0, 4]);
    return {base, top: base.map(p => plus(p, translation)), O, O1,
      height: O1[2] - O[2], edge: Math.hypot(...translation), translation};
  }
  return {camera, perpendicular, plane, prism, origin, axis, plus, times, dot};
})();
