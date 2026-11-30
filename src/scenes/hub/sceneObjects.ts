import * as THREE from 'three';
import type { ZoneId } from './zones';

export const PALETTE = {
  graphite: new THREE.Color('#1a1e24'),
  graphiteLight: new THREE.Color('#262c34'),
  line: new THREE.Color('#3a424d'),
  accent: new THREE.Color('#7dd3e0'),
  accentDim: new THREE.Color('#2f5a62'),
  fog: new THREE.Color('#0d0f12'),
};

export type ZoneObject = {
  id: ZoneId;
  group: THREE.Group;
  /** Meshes utilisés pour le raycast. */
  hitTargets: THREE.Object3D[];
  rim: THREE.LineSegments;
  glow: THREE.Mesh;
  anchor: THREE.Vector3;
  spin: THREE.Object3D;
};

const edges = (geometry: THREE.BufferGeometry, color: THREE.Color, opacity: number) =>
  new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 20), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));

const solid = () =>
  new THREE.MeshStandardMaterial({ color: PALETTE.graphiteLight, roughness: 0.82, metalness: 0.15, emissive: PALETTE.accent, emissiveIntensity: 0 });

export const createGround = (): THREE.Object3D => {
  const group = new THREE.Group();
  // Anneaux concentriques et rayons fins : une grille radiale discrète.
  const ringMat = new THREE.LineBasicMaterial({ color: PALETTE.line, transparent: true, opacity: 0.35 });
  for (const r of [3.2, 6.8, 10, 14]) {
    const pts = new THREE.EllipseCurve(0, 0, r, r, 0, Math.PI * 2).getPoints(128);
    const geo = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, 0, p.y)));
    group.add(new THREE.LineLoop(geo, ringMat));
  }
  const spokes: THREE.Vector3[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    spokes.push(new THREE.Vector3(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2), new THREE.Vector3(Math.cos(a) * 14, 0, Math.sin(a) * 14));
  }
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(spokes), new THREE.LineBasicMaterial({ color: PALETTE.line, transparent: true, opacity: 0.18 })));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshStandardMaterial({ color: '#111419', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.01;
  group.add(floor);
  return group;
};

export const createCore = (): { group: THREE.Group; spin: THREE.Object3D } => {
  const group = new THREE.Group();
  const platformGeo = new THREE.CylinderGeometry(2.3, 2.5, 0.28, 6);
  const platform = new THREE.Mesh(platformGeo, solid());
  platform.position.y = 0.14;
  const platformEdges = edges(platformGeo, PALETTE.accentDim, 0.9);
  platformEdges.position.copy(platform.position);
  group.add(platform, platformEdges);
  const topGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.08, 6);
  const top = new THREE.Mesh(topGeo, solid());
  top.position.y = 0.32;
  group.add(top);
  const spin = new THREE.Group();
  const coreGeo = new THREE.OctahedronGeometry(0.62, 0);
  spin.add(new THREE.Mesh(coreGeo, new THREE.MeshStandardMaterial({ color: '#0f2a2f', emissive: PALETTE.accent, emissiveIntensity: 0.35, roughness: 0.4, flatShading: true })));
  spin.add(edges(coreGeo, PALETTE.accent, 0.9));
  spin.position.y = 1.35;
  group.add(spin);
  return { group, spin };
};

const pad = (group: THREE.Group) => {
  const geo = new THREE.CylinderGeometry(1.55, 1.65, 0.16, 32);
  const mesh = new THREE.Mesh(geo, solid());
  mesh.position.y = 0.08;
  group.add(mesh);
  const rimGeo = new THREE.CylinderGeometry(1.65, 1.65, 0.16, 48, 1, true);
  const rim = edges(rimGeo, PALETTE.accentDim, 0.5);
  rim.position.y = 0.08;
  group.add(rim);
  const glow = new THREE.Mesh(
    new THREE.RingGeometry(1.75, 2.05, 64),
    new THREE.MeshBasicMaterial({ color: PALETTE.accent, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.02;
  group.add(glow);
  return { mesh, rim, glow };
};

const buildAcademy = (g: THREE.Group, targets: THREE.Object3D[]) => {
  // Strates décalées : couches de savoir empilées.
  for (let i = 0; i < 5; i++) {
    const geo = new THREE.BoxGeometry(1.5 - i * 0.14, 0.16, 1.0 - i * 0.06);
    const m = new THREE.Mesh(geo, solid());
    m.position.set(i * 0.06, 0.32 + i * 0.26, -i * 0.04);
    m.rotation.y = i * 0.12;
    const e = edges(geo, PALETTE.accent, 0.28 + i * 0.1);
    e.position.copy(m.position);
    e.rotation.copy(m.rotation);
    g.add(m, e);
    targets.push(m);
  }
  return g;
};

const buildLab = (g: THREE.Group, targets: THREE.Object3D[]) => {
  // Réseau de cellules : un seul InstancedMesh pour 27 cubes.
  const geo = new THREE.BoxGeometry(0.26, 0.26, 0.26);
  const inst = new THREE.InstancedMesh(geo, solid(), 27);
  const m = new THREE.Matrix4();
  let k = 0;
  for (let x = -1; x <= 1; x++)
    for (let y = 0; y < 3; y++)
      for (let z = -1; z <= 1; z++) {
        m.setPosition(x * 0.42, 0.45 + y * 0.42, z * 0.42);
        inst.setMatrixAt(k++, m);
      }
  g.add(inst);
  targets.push(inst);
  const frameGeo = new THREE.BoxGeometry(1.36, 1.36, 1.36);
  const frame = edges(frameGeo, PALETTE.accent, 0.45);
  frame.position.y = 0.87;
  g.add(frame);
  return frame;
};

const buildCyber = (g: THREE.Group, targets: THREE.Object3D[]) => {
  // Périmètre : anneau vertical autour d'un noyau protégé.
  const ringGeo = new THREE.TorusGeometry(0.85, 0.05, 8, 48);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ color: PALETTE.accentDim, emissive: PALETTE.accent, emissiveIntensity: 0.2, roughness: 0.5 }));
  ring.position.y = 1.05;
  const ring2 = ring.clone();
  ring2.rotation.y = Math.PI / 2;
  const coreGeo = new THREE.IcosahedronGeometry(0.42, 0);
  const core = new THREE.Mesh(coreGeo, solid());
  core.position.y = 1.05;
  const coreEdges = edges(coreGeo, PALETTE.accent, 0.6);
  coreEdges.position.y = 1.05;
  const spin = new THREE.Group();
  spin.add(ring, ring2);
  g.add(spin, core, coreEdges);
  targets.push(core, ring, ring2);
  return spin;
};

const buildSimulator = (g: THREE.Group, targets: THREE.Object3D[]) => {
  // Tour segmentée + anneau horaire.
  for (let i = 0; i < 6; i++) {
    const geo = new THREE.BoxGeometry(0.46, 0.24, 0.46);
    const m = new THREE.Mesh(geo, solid());
    m.position.y = 0.32 + i * 0.3;
    const e = edges(geo, PALETTE.accent, 0.2 + i * 0.08);
    e.position.copy(m.position);
    g.add(m, e);
    targets.push(m);
  }
  const spin = new THREE.Group();
  const tickPts: THREE.Vector3[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r1 = i % 3 === 0 ? 0.82 : 0.9;
    tickPts.push(new THREE.Vector3(Math.cos(a) * r1, 0, Math.sin(a) * r1), new THREE.Vector3(Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02));
  }
  spin.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(tickPts), new THREE.LineBasicMaterial({ color: PALETTE.accent, transparent: true, opacity: 0.7 })));
  spin.position.y = 1.2;
  g.add(spin);
  return spin;
};

export const createZone = (id: ZoneId, angle: number, radius: number): ZoneObject => {
  const group = new THREE.Group();
  group.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  const targets: THREE.Object3D[] = [];
  const { mesh, rim, glow } = pad(group);
  targets.push(mesh);
  let spin: THREE.Object3D;
  if (id === 'academy') spin = buildAcademy(group, targets);
  else if (id === 'lab') spin = buildLab(group, targets);
  else if (id === 'cyber') spin = buildCyber(group, targets);
  else spin = buildSimulator(group, targets);
  for (const t of targets) t.userData.zone = id;
  return { id, group, hitTargets: targets, rim, glow, anchor: new THREE.Vector3(group.position.x, 2.45, group.position.z), spin };
};

export const createConnection = (to: THREE.Vector3) => {
  const start = new THREE.Vector3(0, 0.3, 0);
  const end = new THREE.Vector3(to.x, 0.18, to.z);
  const mid = start.clone().lerp(end, 0.5).setY(0.9);
  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)),
    new THREE.LineBasicMaterial({ color: PALETTE.accent, transparent: true, opacity: 0.22 }),
  );
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: PALETTE.accent }));
  return { line, pulse, curve };
};

export const disposeObject = (root: THREE.Object3D) => {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    mesh.geometry?.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else mat?.dispose();
  });
};
