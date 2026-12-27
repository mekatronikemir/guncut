// Corners in camera space. A dolly along camera +Z increases all depths equally.
export function screenCorners(screen, camera) {
  const { width, height } = screen.geometry.parameters;
  return [-1, 1].flatMap((x) =>
    [-1, 1].map((y) =>
      screen.position
        .clone()
        .set((x * width) / 2, (y * height) / 2, 0)
        .applyMatrix4(screen.matrixWorld)
        .applyMatrix4(camera.matrixWorldInverse),
    ),
  );
}

export function fitScreen(screen, camera) {
  const { elements: m } = camera.projectionMatrix;
  const pull = Math.max(
    0,
    ...screenCorners(screen, camera).map(
      (p) => p.z + Math.max(Math.abs(p.x * m[0]), Math.abs(p.y * m[5])) / 0.94,
    ),
  );
  camera.translateZ(pull);
  camera.updateMatrixWorld(true);
  return screenCorners(screen, camera).map((p) => p.applyMatrix4(camera.projectionMatrix));
}
