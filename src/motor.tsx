import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Bola, Caixa, Cil, COR, Mat, clamp, extrudar, forma} from './kit';

// Geometria do motor (virabrequim na origem, eixo em z)
export const R = 0.75, BIELA = 2.2, COROA = 0.45;           // raio da manivela, biela, altura da coroa do pistão
export const RV = 0.42, RC = 0.84;                          // polias: o comando tem o dobro => gira na metade
const ANG = Math.atan(0.5);                                 // inclinação das válvulas
const N = [Math.sin(ANG), Math.cos(ANG)];
export const SEDE = [0.5, 3.7], HASTE = 1.5, BASE = 0.3, LIFT = 0.45;
export const COMANDO = [SEDE[0] + N[0] * (HASTE + BASE), SEDE[1] + N[1] * (HASTE + BASE)];

export const yPistao = (th: number) => R * Math.cos(th) + Math.sqrt(BIELA * BIELA - (R * Math.sin(th)) ** 2);
const ciclo = (th: number) => ((th % (4 * Math.PI)) + 4 * Math.PI) % (4 * Math.PI);
export const liftAdm = (th: number) => { const a = ciclo(th); return a < Math.PI ? LIFT * Math.sin(a) ** 2 : 0; };
export const liftEsc = (th: number) => { const a = ciclo(th); return a > 3 * Math.PI ? LIFT * Math.sin(a) ** 2 : 0; };

export const engrenagem = (r: number, dentes: number, esp: number) => {
  const s = new THREE.Shape(); const n = dentes * 4;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, q = i % 4 < 2 ? r : r - 0.055; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); }
  if (r > 0.6) for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.19, 0, Math.PI * 2, true); s.holes.push(h);
  }
  const g = extrudar(s, esp, 0.015); g.translate(0, 0, -esp / 2); return g;
};
const gVira = engrenagem(RV - 0.03, 14, 0.5), gCom = engrenagem(RC - 0.03, 28, 0.5);

export const Polia: React.FC<{p: [number, number, number]; grande?: boolean; ang: number; cor?: string}> = ({p, grande, ang, cor}) =>
  <group position={p} rotation={[0, 0, -ang]}>
    <mesh geometry={grande ? gCom : gVira} castShadow receiveShadow><Mat c={cor ?? COR.aco} m={0.75} r={0.32} /></mesh>
    <Cil ra={grande ? 0.17 : 0.15} h={0.64} eixo="z" c={COR.ferro} m={0.7} r={0.35} />
    <Caixa s={[0.06, grande ? 0.2 : 0.14, 0.02]} p={[0, (grande ? RC : RV) - 0.2, 0.28]} c={COR.vermelho} sombra={false} />
  </group>;

// Caminho da correia: casco convexo em volta das 3 polias
const CIRC = [[0, 0, RV], [COMANDO[0], COMANDO[1], RC], [-COMANDO[0], COMANDO[1], RC]];
const caminho = (() => {
  const pts: {x: number; y: number}[] = []; const M = 1440; let ant = -1; let ultimo: any = null;
  const primeiro: any[] = [];
  for (let i = 0; i <= M; i++) { // direção da normal externa girando: ponto de apoio do casco
    const a = (i / M) * Math.PI * 2; let melhor = 0, val = -1e9;
    CIRC.forEach(([x, y, r], j) => { const v = x * Math.cos(a) + y * Math.sin(a) + r; if (v > val) { val = v; melhor = j; } });
    const [x, y, r] = CIRC[melhor]; const q = {x: x + r * Math.cos(a), y: y + r * Math.sin(a)};
    if (ultimo && melhor !== ant) { const d = Math.hypot(q.x - ultimo.x, q.y - ultimo.y), n = Math.ceil(d / 0.04); for (let k = 1; k < n; k++) pts.push({x: ultimo.x + (q.x - ultimo.x) * k / n, y: ultimo.y + (q.y - ultimo.y) * k / n}); }
    pts.push(q); ultimo = q; ant = melhor; primeiro.push(0);
  }
  // reamostra em passos iguais
  const acum = [0]; for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const L = acum[acum.length - 1]; const NN = 260; const out: {x: number; y: number}[] = []; let j = 0;
  for (let i = 0; i < NN; i++) { const s = (i / NN) * L; while (acum[j + 1] < s) j++; const k = (s - acum[j]) / (acum[j + 1] - acum[j] || 1); out.push({x: pts[j].x + (pts[j + 1].x - pts[j].x) * k, y: pts[j].y + (pts[j + 1].y - pts[j].y) * k}); }
  return {pts: out, L, NN};
})();
export const COMP_CORREIA = caminho.L;

/** correia dentada: desloc = quanto andou; rompe = segundos desde o rompimento (0 = inteira) */
export const Correia: React.FC<{z?: number; desloc: number; rompe?: number; velha?: number; largura?: number; brilho?: number}> =
  ({z = 0, desloc, rompe = 0, velha = 0, largura = 0.46, brilho = 0}) => {
    const cor = new THREE.Color(COR.amarelo).lerp(new THREE.Color('#6e5a3a'), velha);
    const geo = useMemo(() => {
      const {pts, NN} = caminho; const corte = Math.round(NN * 0.955); // meio do trecho reto da direita
      const P = Array.from({length: NN}, (_, i) => {
        const q = pts[(corte + i) % NN]; if (!rompe) return {...q, z: 0};
        const d = Math.min(i, NN - 1 - i) / (NN * 0.3), k = Math.pow(clamp(1 - d), 1.6), lado = i < NN / 2 ? 1 : -1;
        const q2 = 1 - Math.exp(-rompe * 5), os = Math.sin(rompe * 16 - d * 5) * Math.exp(-rompe * 2.2);
        return {x: q.x + k * (lado > 0 ? 1.3 : 0.75) * q2 + k * os * 0.45, y: q.y + k * (lado > 0 ? 0.5 : -0.8) * q2 - k * q2 * 0.5, z: k * lado * 0.5 * q2};
      });
      const fechado = !rompe; const n = fechado ? NN : NN - 1; const pos: number[] = [], idx: number[] = []; const e = 0.085;
      const dentes: {x: number; y: number; z: number; a: number}[] = [];
      for (let i = 0; i < NN; i++) {
        const a = P[fechado ? (i + NN - 1) % NN : Math.max(0, i - 1)], b = P[fechado ? (i + 1) % NN : Math.min(NN - 1, i + 1)];
        const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l; const q = P[i];
        for (const [s, w] of [[0, -1], [0, 1], [e, 1], [e, -1]]) pos.push(q.x + nx * s, q.y + ny * s, q.z + w * largura / 2);
      }
      for (let i = 0; i < n; i++) { const a = i * 4, b = ((i + 1) % NN) * 4; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; idx.push(a + k, b + k, a + k2, b + k, b + k2, a + k2); } }
      const ND = 84; const fase = (((desloc / caminho.L) * ND) % 1 + 1) % 1;
      for (let i = 0; i < ND; i++) {
        const f = ((i + fase) / ND) * NN, i0 = Math.floor(f) % NN, i1 = (i0 + 1) % NN; if (rompe && i1 === 0) continue; const k = f - Math.floor(f);
        const a = P[i0], b = P[i1]; dentes.push({x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, a: Math.atan2(b.y - a.y, b.x - a.x)});
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      const g2 = g.toNonIndexed(); g2.computeVertexNormals(); return {g: g2, dentes};
    }, [desloc, rompe, largura]);
    return <group position={[0, 0, z]}>
      <mesh geometry={geo.g} castShadow receiveShadow><Mat c={'#' + cor.getHexString()} r={0.55} lados e={COR.amarelo} ei={0.12 + brilho} /></mesh>
      {geo.dentes.map((d, i) => <mesh key={i} position={[d.x, d.y, d.z]} rotation={[0, 0, d.a]}><boxGeometry args={[0.075, 0.1, largura * 0.98]} /><Mat c={velha > 0.5 ? '#3a3020' : '#8a6300'} r={0.7} /></mesh>)}
    </group>;
  };

const lobulo = (() => { const s = new THREE.Shape(); const n = 60;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; const c = Math.max(0, Math.cos(a)); const r = BASE + LIFT * Math.pow(c, 5); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); }
  const g = extrudar(s, 0.34, 0.015); g.translate(0, 0, -0.17); return g; })();

const Mola: React.FC<{comp: number}> = ({comp}) => {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: 90}, (_, i) => new THREE.Vector3(Math.cos(i * 0.42) * 0.19, (i / 89) * comp, Math.sin(i * 0.42) * 0.19))), 180, 0.03, 7), [comp]);
  return <mesh geometry={g} castShadow><Mat c="#9fb0c6" m={0.7} r={0.3} /></mesh>;
};
/** lado: 1 direita (admissão), -1 esquerda (escape) */
const Valvula: React.FC<{lado: number; lift: number; cor: string; torta?: number; alerta?: number}> = ({lado, lift, cor, torta = 0, alerta = 0}) =>
  <group position={[SEDE[0] * lado, SEDE[1], 0]} rotation={[0, 0, -ANG * lado]}>
    <group position={[0, -lift, 0]}>
      <Cil ra={0.065} h={HASTE - 0.62} p={[0, 0.62 + (HASTE - 0.62) / 2, 0]} c={cor} m={0.5} r={0.3} e={COR.vermelho} ei={alerta} />
      <Cil ra={0.21} h={0.07} p={[0, HASTE - 0.06, 0]} c={COR.acoEsc} m={0.6} r={0.35} />
      <group position={[0, 0.62, 0]} rotation={[0, 0, -torta * lado]}>
        <Bola ra={0.066} p={[0, 0, 0]} c={cor} m={0.5} r={0.3} e={COR.vermelho} ei={alerta} />
        <Cil ra={0.065} h={0.62} p={[0, -0.31, 0]} c={cor} m={0.5} r={0.3} e={COR.vermelho} ei={alerta} />
        <Cil ra={0.075} rb={0.36} h={0.2} p={[0, -0.5, 0]} c={cor} m={0.5} r={0.3} e={COR.vermelho} ei={alerta} />
        <Cil ra={0.42} rb={0.4} h={0.08} p={[0, -0.62, 0]} c={cor} m={0.5} r={0.3} e={COR.vermelho} ei={alerta} />
      </group>
    </group>
    <group position={[0, 0.78, 0]}><Mola comp={HASTE - 0.88 - lift} /></group>
  </group>;

const parede = (s: number) => { const g = extrudar(forma([[1.04 * s, 1.0], [1.75 * s, 1.0], [1.75 * s, 3.42], [1.04 * s, 3.42]]), 1.1); g.translate(0, 0, -1.22); return g; };
const agua = (s: number) => { const g = extrudar(forma([[1.22 * s, 1.5], [1.55 * s, 1.5], [1.55 * s, 3.2], [1.22 * s, 3.2]]), 0.03); g.translate(0, 0, -0.12); return g; };
const gPar = [parede(1), parede(-1)], gAgua = [agua(1), agua(-1)];
const gCab = (() => { const g = extrudar(forma([[-1.75, 3.47], [-1.02, 3.47], [0, 3.98], [1.02, 3.47], [1.75, 3.47], [1.75, 4.45], [-1.75, 4.45]]), 1.1); g.translate(0, 0, -1.22); return g; })();
const duto = (s: number) => { const g = extrudar(forma([[0.2 * s, 3.93], [0.82 * s, 3.62], [1.05 * s, 3.8], [1.74 * s, 3.85], [1.74 * s, 4.25], [0.85 * s, 4.28]]), 0.03); g.translate(0, 0, -0.12); return g; };
const gDuto = [duto(1), duto(-1)];

/** cilindro em corte. th = ângulo do virabrequim; thCom = ângulo que o comando acompanha (para de girar se a correia rompe) */
export const Cilindro: React.FC<{th: number; thCom?: number; torta?: number; alerta?: number; liftFixo?: number; bloco?: number}> =
  ({th, thCom = th, torta = 0, alerta = 0, liftFixo, bloco = 1}) => {
    const yp = yPistao(th), px = R * Math.sin(th), py = R * Math.cos(th), incl = Math.asin(px / BIELA);
    const la = liftFixo ?? liftAdm(thCom), le = liftEsc(thCom); const baixo = -Math.PI / 2;
    return <group>
      {gPar.map((g, i) => <mesh key={i} geometry={g} castShadow receiveShadow><Mat c={COR.corte} r={0.65} o={bloco} /></mesh>)}
      {gAgua.map((g, i) => <mesh key={i} geometry={g}><Mat c="#2c8fd6" r={0.4} o={bloco} /></mesh>)}
      <mesh geometry={gCab} castShadow receiveShadow><Mat c="#f09a52" r={0.65} o={bloco} /></mesh>
      {gDuto.map((g, i) => <mesh key={i} geometry={g}><Mat c={i ? '#7a4a3a' : '#35658f'} r={0.7} o={bloco} /></mesh>)}
      <mesh position={[0, 2.22, 0]} receiveShadow><cylinderGeometry args={[1.04, 1.04, 2.44, 48, 1, true, Math.PI / 2, Math.PI]} /><Mat c="#8b97a8" m={0.5} r={0.35} lados /></mesh>
      {/* pistão */}
      <group position={[0, yp, 0]}>
        <Cil ra={1.0} h={0.8} p={[0, COROA - 0.4, 0]} c="#dfe6ef" m={0.55} r={0.3} e={COR.vermelho} ei={alerta * 0.35} seg={56} />
        {[0.3, 0.16, 0.02].map((y) => <Cil key={y} ra={1.012} h={0.05} p={[0, y, 0]} c="#3c4554" m={0.5} seg={56} />)}
        <Cil ra={0.17} h={2.04} eixo="z" c={COR.ferro} m={0.6} r={0.35} />
      </group>
      {/* biela */}
      <group position={[px, py, 0]} rotation={[0, 0, incl]}>
        <Caixa s={[0.3, BIELA - 0.3, 0.24]} p={[0, BIELA / 2, 0]} c="#9aa7b8" m={0.6} r={0.35} />
        <Cil ra={0.36} h={0.36} eixo="z" c="#9aa7b8" m={0.6} r={0.35} /><Cil ra={0.2} h={0.5} eixo="z" c={COR.ferro} m={0.6} />
      </group>
      {/* virabrequim */}
      <group rotation={[0, 0, -th]}>
        {[-0.42, 0.42].map((z) => <group key={z} position={[0, 0, z]}><Caixa s={[0.5, 1.0, 0.18]} p={[0, 0.36, 0]} c="#667386" m={0.6} r={0.4} /><Cil ra={0.62} h={0.18} p={[0, -0.22, 0]} eixo="z" c="#667386" m={0.6} r={0.4} /></group>)}
      </group>
      <Cil ra={0.2} h={1.4} p={[0, 0, 0]} eixo="z" c={COR.aco} m={0.7} r={0.3} />
      <Valvula lado={1} lift={la} cor="#58b8ff" torta={torta} alerta={alerta} /><Valvula lado={-1} lift={le} cor="#ffb163" />
      {/* comandos: o ressalto aponta para a válvula no pico de abertura */}
      {[1, -1].map((s) => { const alvo = baixo - ANG * s, pico = s > 0 ? Math.PI / 4 : (3.5 * Math.PI) / 2;
        return <group key={s} position={[COMANDO[0] * s, COMANDO[1], 0]} rotation={[0, 0, alvo - (thCom / 2 - pico)]}>
          <mesh geometry={lobulo} castShadow><Mat c={COR.amarelo} m={0.35} r={0.35} /></mesh><Cil ra={0.15} h={0.7} eixo="z" c={COR.aco} m={0.7} r={0.3} /></group>; })}
    </group>;
  };

/** conjunto frontal: polias + correia (no plano z) ligadas por eixos */
export const Distribuicao: React.FC<{th: number; thCom?: number; z?: number; rompe?: number; velha?: number; eixos?: boolean; brilho?: number}> =
  ({th, thCom = th, z = 0, rompe = 0, velha = 0, eixos, brilho}) => <group>
    <Polia p={[0, 0, z]} ang={th} /><Polia p={[COMANDO[0], COMANDO[1], z]} ang={thCom / 2} grande /><Polia p={[-COMANDO[0], COMANDO[1], z]} ang={thCom / 2} grande />
    <Correia z={z} desloc={-thCom * RV} rompe={rompe} velha={velha} brilho={brilho} />
    {eixos && [[0, 0, 0.18], [COMANDO[0], COMANDO[1], 0.13], [-COMANDO[0], COMANDO[1], 0.13]].map(([x, y, r], i) => <Cil key={i} ra={r} h={z} p={[x, y, z / 2]} eixo="z" c={COR.aco} m={0.7} r={0.3} />)}
  </group>;
