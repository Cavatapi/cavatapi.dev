export const WORLD = { left: -1500, top: -1100, width: 4800, height: 3600, homeX: 900, homeY: 700 };
export const MIN_ZOOM=.75, MAX_ZOOM=3.2;

export function createCamera() {
  return { x: WORLD.homeX, y: WORLD.homeY, viewWidth: 1000, viewHeight: 700, following: true, zoom: 1 };
}

export function constrainCamera(camera) {
  const clamp = (v, size, view) => view >= size ? size / 2 : Math.max(view / 2, Math.min(size - view / 2, v));
  camera.x = WORLD.left + clamp(camera.x-WORLD.left, WORLD.width, camera.viewWidth);
  camera.y = WORLD.top + clamp(camera.y-WORLD.top, WORLD.height, camera.viewHeight);
}

export function centerCamera(camera, target) {
  camera.x = target?.x ?? WORLD.homeX;
  camera.y = target?.y ?? WORLD.homeY;
  camera.following = true;
  camera.panX = camera.x; camera.panY = camera.y;
  constrainCamera(camera);
}

export function screenToWorld(camera, rect, clientX, clientY) {
  const scale = camera.viewWidth / rect.width;
  return { x: camera.x + (clientX - rect.left - rect.width / 2) * scale,
           y: camera.y + (clientY - rect.top - rect.height / 2) * scale };
}

export function panCamera(camera, rect, dx, dy) {
  camera.following = false;
  const scale = camera.viewWidth / rect.width;
  const destination = { ...camera, x: (camera.panX ?? camera.x) - dx * scale, y: (camera.panY ?? camera.y) - dy * scale };
  constrainCamera(destination);
  camera.panX = destination.x; camera.panY = destination.y;
}

export function advanceCamera(camera, dt) {
  if(camera.following)return;
  const blend=1-Math.exp(-Math.min(.1,dt)*22);
  camera.x+=((camera.panX??camera.x)-camera.x)*blend;
  camera.y+=((camera.panY??camera.y)-camera.y)*blend;
  constrainCamera(camera);
}
