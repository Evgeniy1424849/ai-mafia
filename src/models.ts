import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const gold = 0xde9f47;
// Batch rigid pieces by animation joint. Keep the draw count independent of costume detail.
export class Parts {
  pieces: T.BufferGeometry[] = [];
  add(
    base: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    a = 1,
    b = 1,
    c = 1,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    const p = base.index ? base.toNonIndexed() : base;
    p.deleteAttribute("uv");
    p.scale(a, b, c).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const rgb = new T.Color(color),
      arr = new Float32Array(p.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) rgb.toArray(arr, i);
    p.setAttribute("color", new T.BufferAttribute(arr, 3));
    this.pieces.push(p);
  }
  ball(
    color: number,
    x: number,
    y: number,
    z: number,
    a: number,
    b = a,
    c = a,
    rz = 0,
    rx = 0,
  ) {
    this.add(new T.SphereGeometry(1, 14, 10), color, x, y, z, a, b, c, rz, rx);
  }
  box(
    color: number,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    this.add(new T.BoxGeometry(), color, x, y, z, a, b, c, rz, rx, ry);
  }
  cyl(
    color: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    bottom = r,
    depth = 1,
    rz = 0,
    steps = 28,
  ) {
    this.add(
      new T.CylinderGeometry(r, bottom, h, steps),
      color,
      x,
      y,
      z,
      1,
      1,
      depth,
      rz,
    );
  }
  hoop(
    color: number,
    x: number,
    y: number,
    z: number,
    r: number,
    width: number,
    depth = 1,
    upright = false,
  ) {
    this.add(
      new T.TorusGeometry(r, width, 5, r > 1 ? 96 : 22),
      color,
      x,
      y,
      z,
      1,
      depth,
      1,
      0,
      upright ? 0 : Math.PI / 2,
    );
  }
  mesh(shiny = false, unlit = false) {
    const geometry = mergeGeometries(this.pieces);
    this.pieces = [];
    return new T.Mesh(
      geometry,
      unlit
        ? new T.MeshBasicMaterial({ vertexColors: true })
        : new T.MeshPhongMaterial({
            vertexColors: true,
            shininess: shiny ? 38 : 9,
            specular: shiny ? 0x674133 : 0x1c1410,
          }),
    );
  }
}
const people = [
  [0xc17e57, 0x20151a, 0x272939, 0xa32433],
  [0xf0ae79, 0xd6ccbf, 0x673c2a, 0x1b403a],
  [0xce8357, 0x201921, 0x242532, 0xb21e28],
  [0xffbc8b, 0x9a3316, 0x8b152b, 0xeda94b],
  [0xf3ab77, 0x161421, 0x0b5552, 0xb21e36],
  [0xd9905a, 0x381e13, 0x6a3723, 0x191827],
  [0xffc99d, 0xf4b950, 0xe2b481, 0xb52534],
  [0x894934, 0x161319, 0x19263b, 0xd9b273],
  [0xf9b383, 0xb7b4bd, 0x6f2034, 0xca9048],
  [0xffbb85, 0x422315, 0x235042, 0x6b1e17],
  [0xfcb88c, 0x4b2818, 0x332a4c, 0xffc865],
  [0xecaa7a, 0x9c3f1d, 0x393442, 0xa62e20],
  [0xf4b889, 0x773621, 0xc27b41, 0x126565],
];
export function guest(id: number) {
  const [skin, hair, coat, tie] = people[id] ?? people[0];
  const lady = [3, 4, 6, 8, 10, 12].includes(id),
    glasses = [1, 8, 9].includes(id),
    hat = [0, 2, 10].includes(id);
  const head = new Parts(),
    body = new Parts(),
    chair = new Parts(),
    arm = new Parts();
  const h = head,
    b = body;
  const w = lady ? 0.32 : 0.35;
  chair.box(0x43241d, 0, 0.53, -0.18, 1, 0.16, 1);
  chair.ball(0x592c20, 0, 1.2, -0.43, 0.64, 1.05, 0.18);
  chair.ball(0x7d2830, 0, 1.2, -0.39, 0.585, 0.99, 0.18);
  chair.ball(0x541521, 0, 1.2, -0.34, 0.535, 0.92, 0.165);
  for (const side of [-1, 1]) {
    chair.cyl(0x3a1914, side * 0.48, 0.74, -0.37, 0.056, 1.5);
    chair.ball(gold, side * 0.495, 1.58, -0.415, 0.068);
    for (let i = 0; i < 9; i++)
      chair.ball(
        gold,
        side * 0.556 * Math.cos(i * 0.18),
        1.2 + 0.95 * Math.sin(i * 0.18),
        -0.32,
        0.022,
      );
  }
  b.ball(coat, 0, 1.14, 0, lady ? 0.41 : 0.496, 0.56, 0.32);
  b.cyl(skin, 0, 1.66, 0, 0.158, 0.33);
  b.ball(0xffedcb, 0, 1.42, 0.17, 0.23, 0.233, 0.139);
  b.ball(tie, 0, 1.402, 0.319, 0.052, 0.112, 0.027);
  for (const s of [-1, 1]) {
    b.ball(coat, s * 0.32, 1.2, 0.04, 0.18, 0.36, 0.215, s * 0.27);
    b.ball(
      lady ? coat : 0x302437,
      s * 0.209,
      1.343,
      0.257,
      0.084,
      0.3,
      0.055,
      -s * 0.47,
    );
    b.ball(0xffe9bd, s * 0.113, 1.528, 0.221, 0.114, 0.08, 0.056, s * 0.32);
    if (!lady && id % 2)
      b.ball(tie, 0.075 * s, 1.46, 0.323, 0.088, 0.061, 0.034, s * 0.19);
    if (s === -1) {
      b.ball(coat, -0.35, 1.086, 0.302, 0.132, 0.117, 0.242);
      b.ball(skin, -0.332, 1.095, 0.551, 0.118, 0.078, 0.134);
    }
  }
  if (lady)
    for (let i = -5; i <= 5; i++)
      b.ball(
        0xffdfad,
        i * 0.037,
        1.43 + i * i * 0.004,
        0.332 - i * i * 0.002,
        0.022,
      );
  b.ball(gold, 0.245, 1.39, 0.306, 0.039);
  arm.ball(coat, 0, -0.012, 0.15, 0.131, 0.13, 0.295, 0, -0.13);
  arm.cyl(0xffebce, 0, 0.032, 0.407, 0.106, 0.054, 0.104, 1, 0);
  arm.ball(skin, 0, 0.036, 0.48, 0.117, 0.082, 0.13);
  h.ball(skin, 0, 0.028, 0, w, 0.418, 0.327);
  h.ball(skin, 0, -0.112, 0.035, w * 0.927, 0.293, 0.285);
  for (const s of [-1, 1]) {
    h.ball(skin, s * w, 0.002, 0, 0.057, 0.09, 0.062);
    if (lady) h.ball(gold, s * w, -0.092, 0.031, 0.035, 0.052, 0.034);
    h.ball(0x38211e, s * 0.132, 0.013, 0.305, 0.043, 0.058, 0.024);
    h.ball(0xffead4, s * 0.122, 0.032, 0.329, 0.011);
    h.ball(
      hair,
      s * 0.136,
      0.117,
      0.294,
      0.09,
      0.023,
      0.029,
      s * (id % 3 === 0 ? 0.145 : 0.27),
    );
    if (glasses) h.hoop(gold, 0.128 * s, 0.008, 0.341, 0.102, 0.012, 1, true);
    if (id === 1 || id === 9 || id === 2 || id === 11)
      h.ball(hair, s * 0.068, -0.135, 0.315, 0.089, 0.034, 0.038, -s * 0.28);
  }
  if (glasses) h.box(gold, 0, 0.018, 0.346, 0.064, 0.015, 0.017);
  h.ball(skin, 0, -0.057, 0.31, 0.049, 0.061, 0.063);
  if (id === 11) h.ball(hair, 0, -0.243, 0.045, 0.32, 0.237, 0.276);
  if (id !== 11) {
    h.ball(hair, 0, 0.172, -0.078, w + 0.032, 0.33, 0.345);
    for (const s of [-1, 1])
      h.ball(hair, s * w * 0.88, 0.181, -0.058, 0.087, 0.19, 0.204);
    if (lady) {
      h.ball(hair, 0, -0.006, -0.2, 0.44, 0.485, 0.24);
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const rad = id === 4 ? 0.11 : 0.144;
          h.ball(
            hair,
            s * (w + 0.024 + 0.028 * Math.cos(i * 2)),
            0.345 - i * 0.15,
            0.004,
            rad,
            0.178,
            0.19,
            s * 0.12,
          );
        }
    }
    if (id === 4) {
      h.ball(hair, 0, 0.33, 0.187, 0.33, 0.162, 0.161);
      h.box(hair, 0, 0.23, 0.297, 0.529, 0.12, 0.069);
    } else if (!hat)
      for (let i = 0; i < 5; i++)
        h.ball(
          hair,
          -0.23 + 0.104 * i,
          0.262 + i * 0.033,
          0.189,
          0.128,
          0.114,
          0.152,
          0.46,
        );
  }
  if (hat) {
    const col = id === 10 ? 0x432237 : 0x242230;
    h.cyl(col, 0, 0.245, 0.005, 0.55, 0.044, 0.56, 0.865, -0.078);
    h.cyl(col, 0.005, 0.372, -0.01, 0.307, 0.285, 0.389, 1, -0.078);
    h.cyl(0x871c25, 0, 0.293, -0.01, 0.38, 0.077, 0.402, 1, -0.078);
    h.box(gold, 0.263, 0.263, 0.295, 0.042, 0.061, 0.018);
  }
  if (id === 5) {
    h.ball(0x674330, 0, 0.33, 0.037, 0.419, 0.218, 0.414, 0.08);
    h.ball(0x402d25, 0, 0.205, 0.292, 0.359, 0.042, 0.223, 0.1);
  }
  const bodyGroup = new T.Group(),
    seat = new T.Group();
  const face = h.mesh(),
    arms = arm.mesh();
  face.position.y = 1.997 + (id % 3) * 0.035;
  arms.position.set(0.355, 1.09, 0.095);
  const mouth = new T.Mesh(
    new T.SphereGeometry(1, 10, 6),
    new T.MeshBasicMaterial({ color: lady ? 0x9e1424 : 0x6a3324 }),
  );
  mouth.position.set(0, -0.184, 0.312);
  mouth.scale.set(0.061, 0.015, 0.017);
  face.add(mouth);
  bodyGroup.add(b.mesh(), face, arms);
  seat.add(chair.mesh(), bodyGroup);
  return { seat, face, arms, bodyGroup, mouth };
}
