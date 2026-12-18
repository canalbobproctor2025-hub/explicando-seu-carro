import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

export const W = 1080, H = 1920, FPS = 30;
export const COR = {
  azul: '#0b1a33', azul2: '#14305c', amarelo: '#ffc81f', vermelho: '#ff3b30', verde: '#2fd07a', ciano: '#4cc9ff',
  aco: '#c3ccd8', acoEsc: '#7d8899', ferro: '#4b5667', corte: '#e8793a', borracha: '#23262d', branco: '#ffffff',
};
export type V3 = [number, number, number];
export type Camera = {pos: V3; alvo: V3; fov?: number; aspecto?: number};
export type Cena = {cam: Camera; fundo: string; tres: React.ReactNode; sobre?: React.ReactNode; tremor?: number; noite?: boolean};

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (x: number) => x * x * (3 - 2 * x);
/** valor que vai de `de` a `para` entre os segundos a e b, com aceleração suave */
export const vai = (t: number, a: number, b: number, de = 0, para = 1) => de + (para - de) * suave(clamp((t - a) / (b - a)));
export const pulo = (t: number, a: number, d = 0.45) => {
  const x = clamp((t - a) / d);
  return x <= 0 ? 0 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
};
export const mistura = (a: Camera, b: Camera, k: number): Camera => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  alvo: a.alvo.map((v, i) => v + (b.alvo[i] - v) * k) as V3,
  fov: (a.fov ?? 35) + ((b.fov ?? 35) - (a.fov ?? 35)) * k,
});
export const ruido = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export const aplicarCamera = (c: THREE.PerspectiveCamera, cam: Camera) => {
  c.fov = cam.fov ?? 35; c.aspect = cam.aspecto ?? W / H; c.near = 0.1; c.far = 200;
  c.position.set(...cam.pos); c.up.set(0, 1, 0); c.lookAt(...cam.alvo);
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
};
export const projetar = (p: V3, cam: Camera) => {
  const c = new THREE.PerspectiveCamera(); aplicarCamera(c, cam);
  const v = new THREE.Vector3(...p).project(c);
  return {x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H};
};
export const CameraViva: React.FC<{cam: Camera}> = ({cam}) => {
  const {camera} = useThree(); aplicarCamera(camera as THREE.PerspectiveCamera, cam); return null;
};
export const Ambiente: React.FC<{forca: number}> = ({forca}) => {
  const {gl, scene} = useThree();
  const tex = useMemo(() => new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture, [gl]);
  scene.environment = tex; scene.environmentIntensity = forca; return null;
};
export const Luzes: React.FC<{noite?: boolean; alvo: V3}> = ({noite, alvo}) => {
  const ref = useMemo(() => new THREE.Object3D(), []); ref.position.set(...alvo);
  return <>
    <Ambiente forca={noite ? 0.45 : 0.6} />
    <hemisphereLight args={['#dfeaff', '#38404f', noite ? 0.5 : 1.1]} />
    <primitive object={ref} />
    <directionalLight target={ref} position={[alvo[0] + 5, alvo[1] + 9, alvo[2] + 7]} intensity={noite ? 1.7 : 2.6} castShadow
      shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.03}>
      <orthographicCamera attach="shadow-camera" args={[-11, 11, 11, -11, 0.1, 40]} />
    </directionalLight>
    {noite && <directionalLight position={[alvo[0] - 6, alvo[1] + 3, alvo[2] - 5]} color={COR.ciano} intensity={1.6} />}
  </>;
};

export const Mat: React.FC<{c: string; m?: number; r?: number; e?: string; ei?: number; o?: number; lados?: boolean}> =
  ({c, m = 0, r = 0.6, e, ei = 1, o, lados}) =>
    <meshStandardMaterial color={c} metalness={m} roughness={r} emissive={e ?? '#000000'} emissiveIntensity={e ? ei : 0}
      transparent={o !== undefined && o < 1} opacity={o ?? 1} depthWrite={o === undefined || o > 0.6} side={lados ? THREE.DoubleSide : THREE.FrontSide} />;

export const Caixa: React.FC<any> = ({s, p, rot, c, m, r, e, ei, o, sombra = true}) =>
  <mesh position={p} rotation={rot} castShadow={sombra} receiveShadow><boxGeometry args={s} /><Mat {...{c, m, r, e, ei, o}} /></mesh>;
/** cilindro com eixo em z (eixo="z"), x ou y */
export const Cil: React.FC<any> = ({ra, rb, h, p, eixo = 'y', c, m, r, e, ei, o, seg = 40}) =>
  <mesh position={p} rotation={eixo === 'z' ? [Math.PI / 2, 0, 0] : eixo === 'x' ? [0, 0, Math.PI / 2] : [0, 0, 0]} castShadow receiveShadow>
    <cylinderGeometry args={[ra, rb ?? ra, h, seg]} /><Mat {...{c, m, r, e, ei, o}} /></mesh>;
export const Bola: React.FC<any> = ({ra, p, esc, c, m, r, e, ei, o}) =>
  <mesh position={p} scale={esc} castShadow={o === undefined}><sphereGeometry args={[ra, 28, 20]} /><Mat {...{c, m, r, e, ei, o}} /></mesh>;

export const forma = (pts: number[][]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
export const extrudar = (s: THREE.Shape, depth: number, bevel = 0) => new THREE.ExtrudeGeometry(s, {
  depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 28});

/** nuvem de fumaça determinística */
export const Fumaca: React.FC<{p: V3; t: number; n?: number; cor?: string; esc?: number}> = ({p, t, n = 12, cor = '#d5dbe6', esc = 1}) =>
  t <= 0 ? null : <>{Array.from({length: n}, (_, i) => {
    const idade = (t - i * 0.09) % 1.6; if (t < i * 0.09) return null; const k = idade / 1.6;
    return <Bola key={i} ra={(0.16 + k * 0.5) * esc} o={0.5 * (1 - k)} c={cor} r={1}
      p={[p[0] + (ruido(i) - 0.5) * 0.9 * esc * (0.4 + k), p[1] + k * 2.3 * esc, p[2] + (ruido(i + 9) - 0.5) * 0.8 * esc]} />;
  })}</>;
export const Faiscas: React.FC<{p: V3; t: number; n?: number; v?: number}> = ({p, t, n = 26, v = 5}) =>
  t <= 0 || t > 0.9 ? null : <>{Array.from({length: n}, (_, i) => {
    const a = ruido(i) * 6.283, f = v * (0.4 + ruido(i + 30)), tam = 0.055 * (1 - t / 0.9);
    return <mesh key={i} position={[p[0] + Math.cos(a) * f * t, p[1] + Math.sin(a) * f * t - 4 * t * t, p[2] + 0.5 + ruido(i + 60) * 2 * t]}>
      <sphereGeometry args={[tam, 8, 6]} /><meshBasicMaterial color={i % 3 ? '#ffd24a' : '#ff6a2b'} /></mesh>;
  })}</>;
