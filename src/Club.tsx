import {
  Canvas,
  useFrame,
  useThree,
  type ThreeEvent,
} from "@react-three/fiber";
import * as T from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { guest, Parts } from "./models.ts";
import type { View } from "./game.ts";
import { RotateCcw, ZoomIn, ZoomOut, MoveHorizontal } from "lucide-react";
const gold = 0xe6ad57,
  wood = 0x55261a;
function building() {
  const p = new Parts(),
    lit = new Parts();
  p.box(0x21131a, 0, -0.05, 0, 24, 0.1, 24);
  for (let i = -12; i <= 12; i++) {
    p.box(wood, i * 0.77, 0.001, 0, 0.75, 0.013, 20);
    p.box(0x120e16, i * 0.92, 3.9, -5.62, 0.046, 7.8, 0.066);
  }
  for (const y of [1.5, 3.85, 5.75]) {
    p.box(0x21121a, 0, y, -5.6, 24, 0.07, 0.1);
    p.box(gold, 0, y + 0.04, -5.55, 24, 0.012, 0.02);
  }
  p.box(0x371922, 0, 0.65, -5.56, 24, 1.32, 0.16);
  for (const y of [0.12, 1.21, 1.32]) p.box(gold, 0, y, -5.43, 24, 0.042, 0.1);
  for (const s of [-1, 1]) {
    for (const x of [2.79, 6.1]) {
      p.box(0x3c2021, s * x, 3, -5.38, 0.53, 6.8, 0.36);
      for (const d of [-0.22, -0.17, 0.17, 0.22])
        p.box(gold, s * x + d, 3, -5.17, 0.024, 6.8, 0.06);
      for (const d of [-1, 1])
        p.box(gold, s * x, 3.18 + d * 0.55, -4.945, 0.46, 0.075, 0.36);
      lit.cyl(0xffd18b, s * x, 3.18, -4.988, 0.155, 1.08);
      for (const dx of [-0.13, 0.13])
        p.box(0x804825, s * x + dx, 3.18, -4.86, 0.023, 1.05, 0.023);
      for (const a of [-0.45, 0.45])
        p.box(gold, s * x, 4.07, -5.11, 0.036, 0.5, 0.036, a);
    }
    for (let i = 0; i < 15; i++) {
      p.cyl(
        i % 2 ? 0x530b18 : 0x7d1728,
        s * (5.08 + 0.191 * i),
        3.54,
        -4.77 + 0.08 * Math.sin(i * 1.7),
        0.19,
        7,
        0.19,
      );
      p.cyl(0x721625, s * 7.25, 3, -4.9 + 0.45 * i, 0.32, 7);
    }
    for (let i = 0; i < 4; i++) {
      p.box(0x211319, 0, 5.65 + i * 0.15, -5.24, 19, 0.135, 0.35);
      p.box(gold, 0, 5.7 + i * 0.15, -5, 19, 0.027, 0.14);
    }
  }
  for (const [r, y] of [
    [1.26, 4.18],
    [1.01, 4],
    [0.75, 3.84],
    [0.41, 3.7],
  ]) {
    p.cyl(0x472216, 0, y, -1.26, r, 0.18, r, 1, 0, 48);
    p.hoop(gold, 0, y + 0.07, -1.26, r, 0.03);
    lit.cyl(0xffdd9a, 0, y - 0.091, -1.26, r - 0.04, 0.1, r - 0.04, 1, 0, 48);
    for (let i = 0; i < 26; i++) {
      const a = (i * Math.PI) / 13;
      p.cyl(
        gold,
        r * Math.sin(a),
        y - 0.08,
        -1.26 + r * Math.cos(a),
        0.023,
        0.16,
      );
    }
  }
  p.cyl(gold, 0, 4.9, -1.26, 0.06, 1.38);
  const building = new T.Group();
  building.add(p.mesh(true), lit.mesh(false, true));
  return building;
}
function furniture() {
  const m = new Parts(),
    glow = new Parts();
  const depth = 0.74;
  for (const [r, y, h, c] of [
    [3.38, 0.73, 0.4, wood],
    [3.455, 0.83, 0.08, gold],
    [3.51, 0.938, 0.16, 0x281620],
    [3.475, 1.005, 0.045, 0x914427],
    [3.25, 1.025, 0.025, gold],
    [3.19, 1.037, 0.023, 0x124842],
  ]) {
    m.cyl(c, 0, y, 0, r, h, r, depth, 0, 104);
  }
  for (const r of [1.12, 1.18, 2.47, 2.51, 3.09, 3.12, 3.36, 3.49])
    m.hoop(
      gold,
      0,
      r > 3.19 ? 1.034 : 1.05,
      0,
      r,
      r === 3.49 ? 0.022 : 0.007,
      depth,
    );
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    for (const s of [-1, 1]) {
      const v = new T.Vector3(Math.sin(a) * 0.19, 0, Math.cos(a) * 0.19);
      const w = new T.Vector3(
        Math.sin(a + s * 0.094) * (i % 4 === 0 ? 1.14 : i % 2 ? 0.72 : 0.93),
        0,
        Math.cos(a + s * 0.094) * (i % 4 === 0 ? 1.14 : i % 2 ? 0.72 : 0.93),
      );
      v.z *= depth;
      w.z *= depth;
      m.box(
        0xd19541,
        (v.x + w.x) / 2,
        1.052,
        (v.z + w.z) / 2,
        0.013,
        0.004,
        v.distanceTo(w),
        0,
        0,
        Math.atan2(w.x - v.x, w.z - v.z),
      );
    }
    if (i % 2 === 0)
      m.box(
        gold,
        Math.sin(a) * 3.29,
        1.032,
        Math.cos(a) * 3.29 * depth,
        0.082,
        0.009,
        0.082,
        0,
        0,
        a + 0.785,
      );
  }
  m.cyl(gold, 0, 1.06, 0, 0.18, 0.024, 0.18, depth);
  for (const s of [-1, 1]) {
    const x = s * 2.26,
      z = 0.91;
    m.cyl(0x0a332c, x, 1.059, z, 0.39, 0.014, 0.39, 0.68);
    m.cyl(gold, x, 1.11, z, 0.137, 0.083, 0.223);
    m.cyl(0xa25b1c, x, 1.313, z, 0.03, 0.375);
    glow.cyl(0xffcb75, x, 1.603, z, 0.173, 0.296, 0.332);
    for (const [r, y] of [
      [0.18, 1.755],
      [0.33, 1.456],
    ])
      m.hoop(gold, x, y, z, r, 0.016);
    m.ball(gold, x, 1.793, z, 0.045);
  }
  const group = new T.Group();
  group.add(m.mesh(true), glow.mesh(false, true));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "#000e");
  grad.addColorStop(0.68, "#0009");
  grad.addColorStop(1, "#0000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const map = new T.CanvasTexture(canvas);
  function shadow(x: number, y: number, z: number, w: number, h: number) {
    const obj = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    obj.rotation.x = -Math.PI / 2;
    obj.position.set(x, y, z);
    group.add(obj);
  }
  shadow(0, 0.03, 0, 10.6, 7.8);
  for (const x of [-2.26, 2.26]) shadow(x, 1.06, 0.91, 1.31, 1.03);

  return group;
}
function card() {
  const p = new Parts();
  p.box(0xfad799, 0, 0, 0, 0.255, 0.016, 0.366);
  p.box(0x87132d, 0, 0.01, 0, 0.234, 0.005, 0.345);
  for (const i of [-1, 1]) {
    p.box(gold, 0.097 * i, 0.015, 0, 0.006, 0.003, 0.312);
    p.box(gold, 0, 0.015, 0.15 * i, 0.192, 0.003, 0.006);
  }
  p.box(gold, 0, 0.016, 0, 0.094, 0.003, 0.094, 0, 0, 0.785);
  return p.mesh();
}
type Props = {
  g: View;
  speaker: number;
  selected: number[];
  marks: number[];
  choose: (i: number) => void;
  zoom: number;
  angle: number;
};
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function Scene({ g, speaker, selected, marks, choose, zoom, angle }: Props) {
  const { camera, size } = useThree();
  const light = useRef<T.PointLight>(null),
    sky = useRef<T.HemisphereLight>(null);
  const signature = g.players.map((p) => p.avatar).join(",");
  const stage = useMemo(() => {
    const group = new T.Group();
    group.add(building(), furniture());
    const order = g.players.map((_, i) => i).filter((i) => i !== g.me);
    const guests = [...order, g.me].map((id, index) => {
      const own = id === g.me;
      const a = own
        ? Math.PI
        : (index / (order.length - 1) - 0.5) * (order.length > 7 ? 4.93 : 4.02);
      const x = Math.sin(a) * 3.84,
        z = -Math.cos(a) * 2.88;
      const f = guest(g.players[id].avatar > 0 ? g.players[id].avatar : 0);
      f.seat.position.set(x, 0, z);
      f.seat.rotation.y = -a;
      if (order.length > 7) f.seat.scale.set(0.85, 1, 0.85);
      f.seat.traverse((o) => {
        o.userData.id = id;
      });
      const paper = card();
      paper.userData.id = id;
      group.add(f.seat, paper);
      const spot = new T.Mesh(
        new T.RingGeometry(0.247, 0.274, 40),
        new T.MeshBasicMaterial({ color: 0xffde86, side: T.DoubleSide }),
      );
      spot.rotation.x = -Math.PI / 2;
      group.add(spot);
      return { ...f, id, own, index, paper, spot, x, z, a };
    });
    return { group, guests };
  }, [signature, g.me]);
  useEffect(
    () => () =>
      stage.group.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      }),
    [stage],
  );
  const time = useRef(0),
    aim = useRef(0),
    motion = useMemo(() => !reduced(), []);
  const position = useMemo(() => new T.Vector3(), []);
  const night = g.phase === "night";
  const sun = useMemo(() => new T.Color("#ffd4a1"), []),
    moon = useMemo(() => new T.Color("#7089dc"), []);
  const focus = stage.guests.find((u) => u.id === speaker && !u.own);
  useFrame((_, delta) => {
    time.current += delta;
    const t = motion ? time.current : 20;
    const k = motion && time.current > 0.12 ? 1 - Math.exp(-delta * 3.6) : 1;
    const aspect = size.width / size.height;
    const viewHeight = Math.max(4.6, 9.95 / aspect);
    const fov = (2 * Math.atan(viewHeight / 18) * 180) / Math.PI;
    const cam = camera as T.PerspectiveCamera;
    cam.fov = T.MathUtils.lerp(cam.fov, fov / (zoom * (focus ? 1.055 : 1)), k);
    cam.updateProjectionMatrix();
    const turn = angle + (focus ? focus.x * 0.011 : 0);
    camera.position.lerp(
      position.set(
        8.55 * Math.sin(turn),
        3.98 + Math.sin(t * 0.32) * 0.022,
        8.55 * Math.cos(turn),
      ),
      k,
    );
    aim.current = T.MathUtils.lerp(aim.current, (focus?.x ?? 0) * 0.071, k);
    camera.lookAt(aim.current, 1.47, -0.14);
    light.current!.intensity = T.MathUtils.lerp(
      light.current!.intensity,
      night ? 1 : 21,
      k,
    );
    sky.current!.color.lerp(night ? moon : sun, k);
    for (const p of stage.guests) {
      const live = g.alive.includes(p.id),
        speak = p.id === speaker && live;
      p.seat.visible = !p.own;
      p.bodyGroup.visible = live;
      p.paper.visible = live;
      const deal = T.MathUtils.smoothstep(t - p.index * 0.057, 0, 0.46);
      p.paper.position.set(
        p.x * 0.736 * deal,
        1.068 + 0.24 * Math.sin(deal * Math.PI),
        p.z * 0.736 * deal,
      );
      p.paper.rotation.set(0, -p.a + (1 - deal) * 2, Math.PI * (1 - deal));
      p.spot.visible =
        live && (speak || selected.includes(p.id) || marks.includes(p.id));
      p.spot.material.color.setHex(
        selected.includes(p.id)
          ? 0x74ffff
          : marks.includes(p.id)
            ? 0xff6241
            : 0xffdf83,
      );
      p.spot.position.set(p.x * 0.736, 1.059, p.z * 0.736);
      if (!live || p.own) continue;
      const look =
        focus && !speak
          ? Math.atan2(focus.x - p.x, focus.z - p.z) + p.a
          : p.a * 0.67;
      p.face.rotation.y = T.MathUtils.lerp(
        p.face.rotation.y,
        Math.sin(look) * 0.86 + Math.sin(t * 1.5 + p.id) * 0.042,
        k,
      );
      p.face.rotation.x =
        (night ? 0.24 : 0) +
        (speak ? 0.065 * Math.sin(6 * t) : 0.035 * Math.cos(t + p.id));
      p.arms.rotation.x = speak ? -0.34 + Math.sin(t * 4) * 0.21 : -0.015;
      p.mouth.scale.y = speak ? 0.031 + 0.017 * Math.sin(t * 17) : 0.013;
      p.bodyGroup.position.y = 0.009 * Math.sin(t * 1.65 + p.id);
    }
  });
  function pick(e: ThreeEvent<MouseEvent>) {
    if (e.delta > 4) return;
    const id = e.object.userData.id;
    if (typeof id === "number") {
      e.stopPropagation();
      choose(id);
    }
  }
  return (
    <>
      <hemisphereLight
        ref={sky}
        color="#ffd4a1"
        groundColor="#a58098"
        intensity={1.06}
      />
      <directionalLight
        position={[-3, 5, 4]}
        color="#ffe4bb"
        intensity={0.84}
      />
      <directionalLight
        position={[3, 4, -4]}
        color="#97bcff"
        intensity={1.95}
      />
      <pointLight
        ref={light}
        position={[0, 3.48, -0.6]}
        intensity={21}
        color="#ffc073"
        distance={8}
      />
      {[-1, 1].map((i) => (
        <pointLight
          key={i}
          position={[i * 2.26, 1.84, 0.91]}
          intensity={2.3}
          color="#ffae56"
          distance={3.55}
        />
      ))}
      <primitive object={stage.group} onClick={pick} />
    </>
  );
}
export default function Club(props: Omit<Props, "zoom" | "angle">) {
  const [zoom, scale] = useState(1),
    [angle, turn] = useState(0);
  const prev = useRef<number | null>(null);
  const [supported] = useState(() => {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      if (!gl) return false;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return true;
    } catch {
      return false;
    }
  });
  if (!supported)
    return (
      <div className="hall still">
        <span>Для 3D нужен WebGL 2. Играть можно через портреты.</span>
      </div>
    );
  return (
    <div
      className="hall"
      aria-label="Игровой зал"
      onPointerDown={(e) => {
        prev.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (prev.current !== null && e.buttons) {
          const diff = e.clientX - prev.current;
          prev.current = e.clientX;
          turn((a) => T.MathUtils.clamp(a - diff * 0.002, -0.46, 0.46));
        }
      }}
      onPointerUp={() => (prev.current = null)}
      onPointerCancel={() => (prev.current = null)}
    >
      <Canvas
        camera={{ position: [0, 4, 8.55], near: 0.12, far: 34, fov: 34 }}
        dpr={[1, 1.35]}
        gl={{ alpha: true, antialias: true }}
      >
        <Scene {...props} zoom={zoom} angle={angle} />
      </Canvas>
      <div className="lens">
        <MoveHorizontal size={17} />
        <button
          aria-label="Приблизить"
          disabled={zoom >= 1.52}
          onClick={() => scale((x) => x + 0.18)}
        >
          <ZoomIn />
        </button>
        <button
          aria-label="Отдалить"
          disabled={zoom <= 0.87}
          onClick={() => scale((x) => x - 0.18)}
        >
          <ZoomOut />
        </button>
        <button
          aria-label="Вернуть камеру"
          onClick={() => {
            scale(1);
            turn(0);
          }}
        >
          <RotateCcw />
        </button>
      </div>
    </div>
  );
}
