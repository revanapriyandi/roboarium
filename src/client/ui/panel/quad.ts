// Lays a part of the page onto four corners, as a sheet of paper lies on a table that one looks at
// from the side.

type Corner = [x: number, y: number];

/** For `transform`, from the top left corner on, in the order of a clock. */
export function matrixOnto(corners: Corner[], wide: number, high: number): string {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners as [Corner, Corner, Corner, Corner];
  const [ax, ay, bx, by] = [x1 - x2, y1 - y2, x3 - x2, y3 - y2];
  const [sx, sy] = [x0 - x1 + x2 - x3, y0 - y1 + y2 - y3];
  const all = ax * by - bx * ay;
  const [g, h] = all ? [(sx * by - bx * sy) / all, (ax * sy - sx * ay) / all] : [0, 0];
  const across = [x1 - x0 + g * x1, y1 - y0 + g * y1, 0, g].map((one) => one / wide);
  const down = [x3 - x0 + h * x3, y3 - y0 + h * y3, 0, h].map((one) => one / high);
  return `matrix3d(${[...across, ...down, 0, 0, 1, 0, x0, y0, 0, 1].map((one) => +one.toFixed(8)).join()})`;
}
