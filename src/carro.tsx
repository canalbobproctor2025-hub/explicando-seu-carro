import React from 'react';
import * as THREE from 'three';
import {Bola, Caixa, Cil, COR, Mat, extrudar} from './kit';
import {Distribuicao} from './motor';

const RODA = 0.46, XF = 1.62, XT = -1.55, LARG = 1.9;
// perfil lateral; frente em +x
const gCorpo = (() => { const s = new THREE.Shape();
  s.moveTo(-2.45, 0.42); s.lineTo(XT - 0.58, 0.36); s.absarc(XT, 0.46, 0.58, Math.PI, 0, true); s.lineTo(XF - 0.58, 0.36); s.absarc(XF, 0.46, 0.58, Math.PI, 0, true);
  s.lineTo(2.5, 0.36); s.quadraticCurveTo(2.66, 0.7, 2.52, 1.0); s.quadraticCurveTo(2.1, 1.22, 1.25, 1.3); s.lineTo(-2.35, 1.36); s.quadraticCurveTo(-2.56, 1.0, -2.45, 0.42);
  const g = extrudar(s, LARG - 0.2, 0.1); g.translate(0, 0, -(LARG - 0.2) / 2); return g; })();
const cab = (e: number, l: number) => { const s = new THREE.Shape();
  s.moveTo(1.22 - e, 1.3); s.lineTo(0.42 - e, 2.02 - e * 0.8); s.quadraticCurveTo(0.2, 2.12 - e * 0.6, -0.2, 2.12 - e * 0.6); s.lineTo(-1.55, 2.06 - e * 0.6); s.quadraticCurveTo(-1.8, 2.04 - e * 0.6, -2.0 + e, 1.75); s.lineTo(-2.28 + e, 1.34);
  const g = extrudar(s, l, 0.06); g.translate(0, 0, -l / 2); return g; };
const gVidro = cab(0.0, LARG - 0.42);
const gTeto = (() => { const s = new THREE.Shape(); s.moveTo(0.48, 2.04); s.quadraticCurveTo(0.2, 2.2, -0.2, 2.2); s.lineTo(-1.55, 2.14); s.quadraticCurveTo(-1.85, 2.1, -2.0, 1.86); s.lineTo(-1.8, 1.86); s.lineTo(-1.5, 2.04); s.lineTo(0.2, 2.07); const g = extrudar(s, LARG - 0.4, 0.06); g.translate(0, 0, -(LARG - 0.4) / 2); return g; })();

const Roda: React.FC<{p: [number, number, number]; ang: number}> = ({p, ang}) => <group position={p} rotation={[0, 0, -ang]}>
  <Cil ra={RODA} h={0.34} eixo="z" c="#1d2026" r={0.85} /><Cil ra={0.31} h={0.36} eixo="z" c="#cfd6e0" m={0.6} r={0.3} />
  {[0, 1, 2, 3, 4].map((i) => <Caixa key={i} s={[0.07, 0.27, 0.39]} p={[Math.sin(i * 1.2566) * 0.15, Math.cos(i * 1.2566) * 0.15, 0]} rot={[0, 0, -i * 1.2566]} c="#3a4250" m={0.4} />)}
  <Cil ra={0.07} h={0.4} eixo="z" c="#e8edf4" m={0.7} /></group>;

export const Carro: React.FC<{cor?: string; ang?: number; raioX?: number; farol?: number; capo?: number; th?: number; rompe?: number; motor?: boolean; balanco?: number; altura?: number; pitch?: number; rolagem?: number; cambagem?: number; rodaEsc?: number; sobeRodas?: [number, number]; vidroAberto?: boolean; esterco?: number}> =
  ({cor = '#e23b2e', ang = 0, raioX = 0, farol = 0.4, capo = 0, th = 0, rompe = 0, motor, balanco = 0, altura = 0, pitch = 0, rolagem = 0, cambagem = 0, rodaEsc = 1, sobeRodas = [0, 0], vidroAberto, esterco = 0}) => {
    const o = raioX > 0.01 ? 1 - raioX * 0.52 : undefined; const z = LARG / 2;
    const yr = RODA * rodaEsc;
    return <group>
      {[1, -1].map((s) => [[XF, sobeRodas[0], esterco], [XT, sobeRodas[1], 0]].map(([x, y, e], i) => <group key={`${s}${i}`} position={[x, yr + y, s * 0.82]} rotation={[-s * cambagem, e, 0]} scale={[rodaEsc, rodaEsc, 1]}><Roda p={[0, 0, 0]} ang={ang} /></group>))}
      <group position={[0, balanco + altura, 0]} rotation={[rolagem, 0, pitch]}>
      <mesh geometry={gCorpo} castShadow receiveShadow><Mat c={cor} m={0.15} r={0.28} o={o} /></mesh>
      <mesh geometry={gVidro} castShadow><Mat c="#16263a" m={0.3} r={0.12} o={vidroAberto ? 0.28 : o ?? 1} /></mesh>
      <mesh geometry={gTeto} castShadow><Mat c={cor} m={0.15} r={0.28} o={o} /></mesh>
      {[1, -1].map((s) => <group key={s}>
        {[[0.82, 1.66, -0.84], [-0.5, 1.7, 0], [-1.98, 1.6, 0.6]].map(([x, y, r], i) => <Caixa key={i} s={[0.1, 0.86, 0.04]} p={[x, y, s * (z - 0.13)]} rot={[0, 0, -r]} c={cor} o={o} r={0.3} />)}
        <Caixa s={[0.02, 0.82, 0.02]} p={[0.78, 0.9, s * (z + 0.005)]} c="#1b2433" o={o} /><Caixa s={[0.02, 0.85, 0.02]} p={[-0.5, 0.92, s * (z + 0.005)]} c="#1b2433" o={o} />
        <Caixa s={[0.26, 0.06, 0.05]} p={[-0.28, 1.12, s * (z + 0.02)]} c="#20242c" o={o} /><Caixa s={[2.0, 0.12, 0.06]} p={[0.05, 0.42, s * (z - 0.0)]} c="#20242c" o={o} />
        <Caixa s={[0.2, 0.17, 0.2]} p={[0.95, 1.42, s * (z + 0.1)]} c={cor} o={o} />
        <Bola ra={0.2} esc={[0.5, 0.7, 1.2]} p={[2.5, 0.95, s * 0.66]} c="#fff6d8" e="#ffe9a0" ei={farol * 2.2} r={0.2} />
        <Caixa s={[0.06, 0.26, 0.3]} p={[-2.56, 1.08, s * 0.7]} c="#b3120c" e="#ff2a1a" ei={0.5} />
      </group>)}
      <Caixa s={[0.06, 0.2, 0.9]} p={[2.66, 0.72, 0]} c="#161a21" o={o} /><Caixa s={[0.06, 0.16, 0.5]} p={[2.69, 0.5, 0]} c="#f2f4f7" />
      {capo > 0 && <group position={[1.12, 1.36, 0]} rotation={[0, 0, capo]}><Caixa s={[1.35, 0.06, 1.62]} p={[0.68, 0, 0]} c={cor} r={0.28} /></group>}
      {motor && <group position={[1.62, 0.62, 0.15]} scale={0.155}>
        <Caixa s={[3.4, 4.6, 3.6]} p={[0, 2.2, -2.4]} c="#7f8b9b" m={0.5} r={0.4} /><Caixa s={[3.7, 1.0, 3.8]} p={[0, 5, -2.4]} c="#3b4452" m={0.3} />
        <Distribuicao th={th} rompe={rompe} z={0} brilho={0.6} /></group>}
    </group></group>;
  };

export const Estrada: React.FC<{x: number; terra?: boolean}> = ({x, terra}) => <group>
  <Caixa s={[120, 0.1, 5.4]} p={[0, -0.05, 0]} c={terra ? "#b98550" : "#4a5361"} r={0.95} sombra={false} /><Caixa s={[120, 0.08, 90]} p={[0, -0.1, 0]} c="#6db35a" r={1} sombra={false} />
  {Array.from({length: 26}, (_, i) => <Caixa key={i} s={[1.4, 0.02, 0.14]} p={[((i * 3 - x) % 78 + 78) % 78 - 39, 0.01, -1.6]} c="#f3f5f8" sombra={false} />)}
  <Caixa s={[120, 0.02, 0.12]} p={[0, 0.01, 2.4]} c="#f3f5f8" sombra={false} />
  {Array.from({length: 22}, (_, i) => { const px = ((i * 4.1 - x) % 90 + 90) % 90 - 45, pz = -5 - (i * 7 % 5) * 1.7, h = 1 + (i * 3 % 4) * 0.22;
    return <group key={i} position={[px, 0, pz]} scale={h}><Cil ra={0.16} h={1.1} p={[0, 0.55, 0]} c="#7a5234" r={1} seg={8} /><mesh position={[0, 1.9, 0]} castShadow><icosahedronGeometry args={[1.05, 1]} /><meshStandardMaterial color={i % 3 ? '#3f9150' : '#59ab55'} flatShading roughness={1} /></mesh></group>; })}
</group>;

export const Mecanico: React.FC<{t: number}> = ({t}) => { const b = Math.sin(t * 2.4) * 0.03, az = '#2f6fc4', pele = '#c98d63';
  return <group>
    {[0.17, -0.17].map((x) => <group key={x}><Cil ra={0.13} h={0.85} p={[x, 0.45, 0]} c="#244f8c" /><Caixa s={[0.24, 0.14, 0.4]} p={[x, 0.07, 0.07]} c="#22262e" /></group>)}
    <group position={[0, b, 0]}>
      <mesh position={[0, 1.2, 0]} castShadow><capsuleGeometry args={[0.34, 0.45, 8, 24]} /><Mat c={az} r={0.8} /></mesh>
      <Caixa s={[0.2, 0.14, 0.03]} p={[0.14, 1.36, 0.34]} c={COR.amarelo} />
      <group position={[0, 1.98, 0]} rotation={[0.16, Math.sin(t * 1.3) * 0.15, 0]}>
        <Bola ra={0.34} p={[0, 0, 0]} c={pele} r={0.7} /><Bola ra={0.07} p={[0, -0.02, 0.34]} c="#bb7d55" r={0.7} />
        {[0.12, -0.12].map((x) => <group key={x}><Bola ra={0.075} p={[x, 0.07, 0.28]} c="#ffffff" r={0.3} /><Bola ra={0.04} p={[x, 0.06, 0.345]} c="#1b1e25" r={0.2} /><Bola ra={0.08} esc={[1.5, 0.55, 0.7]} p={[x * 0.62, -0.12, 0.31]} c="#3a261a" r={1} /></group>)}
        <mesh position={[0, 0.1, 0]} castShadow><sphereGeometry args={[0.37, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2.1]} /><Mat c={COR.amarelo} r={0.7} /></mesh><Caixa s={[0.4, 0.04, 0.28]} p={[0, 0.17, 0.42]} c="#d9a300" />
      </group>
      <group position={[-0.38, 1.45, 0.05]} rotation={[-0.5, 0, -0.25]}><Cil ra={0.1} h={0.62} p={[0, -0.28, 0]} c={az} /><Bola ra={0.12} p={[0, -0.62, 0]} c={pele} /></group>
      <group position={[0.38, 1.45, 0.08]} rotation={[-1.25 + b * 3, 0, 0.1]}><Cil ra={0.1} h={0.62} p={[0, -0.28, 0]} c={az} /><Bola ra={0.12} p={[0, -0.62, 0]} c={pele} />
        <Cil ra={0.07} h={0.34} p={[0, -0.82, 0]} c="#20242c" /><Cil ra={0.07} rb={0.11} h={0.1} p={[0, -1.02, 0]} c="#fff3bf" e="#ffeb99" ei={2.5} />
        <mesh position={[0, -1.85, 0]}><cylinderGeometry args={[0.09, 0.55, 1.6, 32, 1, true]} /><meshBasicMaterial color="#fff0a8" transparent opacity={0.2} side={THREE.DoubleSide} depthWrite={false} /></mesh></group>
    </group></group>; };
