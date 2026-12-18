// Biblioteca de cenas (parte A): carro, motor, suspensão, freio, pneu. Cada cena = (t em segundos, duração, parâmetros) => Cena
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Bola, Caixa, Camera, Cena, Cil, COR, Faiscas, Fumaca, Mat, V3, clamp, projetar, pulo, ruido, suave, vai} from './kit';
import {Cilindro, LIFT, R, engrenagem, yPistao} from './motor';
import {Carro, Estrada, Mecanico} from './carro';

const PI = Math.PI;
export type P = Record<string, any>;
export type FCena = (t: number, d: number, p: P) => Cena;
export const tec = 'radial-gradient(circle at 50% 42%, #2a5aa0 0%, #14305a 50%, #081226 100%)';
export const ceu = 'linear-gradient(#59b4ee 0%, #a9dcf7 48%, #dff3fb 60%)';
const CORES: Record<string, string> = {laranja: '#f07a1c', preto: '#2b3038', azul: '#2f7fd6', branco: '#e9edf2', vermelho: '#e23b2e', amarelo: '#f5b914', roxo: '#7a45c9', verde: '#2f9e5b', prata: '#a9b4c2'};
/** câmera que enquadra largura w em volta de (cx,cy), com giro lento */
export const cam = (w: number, cx: number, cy: number, az: number, el: number, t = 0, gira = 2.2): Camera => {
  const D = w / 0.315 * (1 - Math.min(t, 8) * 0.008), a = (az + gira * t) * PI / 180, e = el * PI / 180;
  return {pos: [cx + D * Math.sin(a) * Math.cos(e), cy + D * Math.sin(e), D * Math.cos(a) * Math.cos(e)], alvo: [cx, cy - D * 0.03, 0]};
};
export const Etq: React.FC<{cam: Camera; em: V3; dx?: number; dy?: number; k: number; cor?: string; tam?: number; children: any}> = ({cam: c, em, dx = 0, dy = 0, k, cor = COR.amarelo, tam = 42, children}) => {
  if (k <= 0) return null; const p = projetar(em, c), meia = String(Array.isArray(children) ? children.join('') : children).length * tam * 0.36 + 40;
  const x = clamp(p.x + dx, meia + 20, 1060 - meia), y = clamp(p.y + dy, 470, 1285);
  return <>{(dx || dy) ? <svg style={{position: 'absolute', inset: 0, opacity: clamp(k)}} width={1080} height={1920}><line x1={p.x} y1={p.y} x2={x} y2={y} stroke={cor} strokeWidth={5} /><circle cx={p.x} cy={p.y} r={10} fill={cor} /></svg> : null}
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${k})`, background: cor, color: [COR.vermelho, '#1b2230'].includes(cor) ? '#fff' : '#0b1a33', fontSize: tam, fontWeight: 900, padding: '10px 22px', borderRadius: 16, whiteSpace: 'nowrap', boxShadow: '0 8px 24px rgba(0,0,0,.35)'}}>{children}</div></>;
};
/** bolinhas correndo por um caminho */
export const Fluxo: React.FC<{pts: V3[]; t: number; n?: number; cor: string; ra?: number; v?: number; fecha?: boolean; e?: number; abre?: number}> = ({pts, t, n = 14, cor, ra = 0.09, v = 0.35, fecha, e = 0.5, abre = 0}) => {
  const c = useMemo(() => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), fecha, 'catmullrom', 0.2), [JSON.stringify(pts), fecha]);
  return <>{Array.from({length: n}, (_, i) => { const k = (((i / n + t * v) % 1) + 1) % 1, q = c.getPointAt(k); return <Bola key={i} ra={ra * (fecha ? 1 : Math.min(1, k * 12, (1 - k) * 12) + 0.01)} p={[q.x + (ruido(i) - 0.5) * abre, q.y + (ruido(i + 7) - 0.5) * abre, q.z + (ruido(i + 3) - 0.5) * abre]} c={cor} e={cor} ei={e} r={0.4} />; })}</>;
};
export const Tubo: React.FC<{pts: V3[]; ra: number; c: string; m?: number; r?: number; o?: number; e?: string; ei?: number; fecha?: boolean}> = ({pts, ra, c, m, r, o, e, ei, fecha}) => {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), fecha, 'catmullrom', 0.2), 90, ra, 16, fecha), [JSON.stringify(pts), ra]);
  return <mesh geometry={g} castShadow={!o}><Mat {...{c, m, r, o, e, ei}} /></mesh>;
};
const Helice: React.FC<{comp: number; voltas: number; ra?: number; fio?: number; c: string}> = ({comp, voltas, ra = 0.5, fio = 0.085, c}) => {
  const g = useMemo(() => { const n = Math.round(voltas * 22); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: n + 1}, (_, i) => { const a = i / n * voltas * 2 * PI; return new THREE.Vector3(Math.cos(a) * ra, i / n * comp, Math.sin(a) * ra); })), n * 2, fio, 10); }, [comp, voltas, ra]);
  return <mesh geometry={g} castShadow><Mat c={c} m={0.35} r={0.35} /></mesh>;
};
export const Piso: React.FC<{c?: string; s?: number; y?: number}> = ({c = '#1c3a6c', s = 16, y = -0.05}) => <Cil ra={s / 2} h={0.1} p={[0, y, 0]} c={c} r={0.85} seg={72} />;
const pisca = (t: number, f = 9) => 0.5 + 0.5 * Math.sin(t * f);
const Chuva: React.FC<{t: number}> = ({t}) => <>{Array.from({length: 110}, (_, i) => <mesh key={i} position={[(ruido(i) - 0.5) * 13 - 1, 8 - ((ruido(i + 40) * 9 + t * 17) % 9), (ruido(i + 80) - 0.5) * 9 + 2]} rotation={[0, 0, -0.12]}><boxGeometry args={[0.018, 0.6, 0.018]} /><meshBasicMaterial color="#dcefff" transparent opacity={0.6} /></mesh>)}</>;
export const Chama: React.FC<{p: V3; t: number; s?: number; eixo?: number}> = ({p, t, s = 1, eixo = 0}) => <group position={p} rotation={[0, 0, eixo]} scale={s}>{[['#ff5a1f', 1], ['#ffa526', 0.7], ['#fff0a0', 0.4]].map(([c, k]: any, i) => <mesh key={i} position={[0, 0.5 * k, i * 0.02]} scale={[k * (0.9 + 0.2 * Math.sin(t * 31 + i)), k * (1 + 0.25 * Math.sin(t * 23 + i * 2)), k]}><coneGeometry args={[0.36, 1.2, 18]} /><meshBasicMaterial color={c} transparent opacity={0.85} /></mesh>)}</group>;

const carro: FCena = (t, d, p) => {
  const v = p.para ? 0 : p.lento ? 4.2 : p.rapido ? 24 : 12; let x = v * t, pitch = 0, yaw = 0, pz = 0;
  if (p.freada) { const r = Math.max(0, t - 0.7); x = 13 * Math.min(t, 0.7) + (13 / 1.6) * (1 - Math.exp(-r * 1.6)); pitch = -0.045 * Math.exp(-r * 0.9) * (r > 0 ? 1 : 0); }
  if (p.escorrega) { yaw = 0.2 * Math.sin(t * 2.6); pz = 0.35 * Math.sin(t * 1.9); }
  if (p.puxa) { yaw = -0.12 * vai(t, 0.3, 2); pz = vai(t, 0.4, d, 0, 1.4); }
  const bx = p.lombada ? (((6.5 - x) % 9) + 9) % 9 - 3.2 + (p.lento ? 0 : 0) : 99, sob = (xw: number) => 0.24 * Math.exp(-(((bx - xw) / 0.42) ** 2)), f = sob(1.62), tr = sob(-1.55);
  let alt = p.baixo ? -0.2 : p.alto ? 0.45 : p.rodagrande ? 0.2 : 0; if (p.sobe) alt = -0.2 + 0.42 * (0.5 - 0.5 * Math.cos(t * 2.1));
  if (p.pula) alt += Math.abs(Math.sin(t * 8)) * 0.16; alt += (f + tr) * 0.5; pitch += (f - tr) * 0.3 + (p.pula ? Math.sin(t * 8) * 0.035 : 0);
  const batida = p.lombada && p.baixo && !p.lento && Math.max(f, tr) > 0.12;
  const c = p.frente ? cam(3.9, 0, 1.15, 74, 8, t, 2) : p.pipoco ? cam(6.0, -0.7, 1.15, -44, 12, t, 1.5) : cam(p.lento || p.para ? 5.5 : 5.9, 0, 1.2, 36, 13, t, 2.2);
  const escura = p.cor === 'preto', traseira: V3 = [-2.75, 0.42, 0.55];
  return {cam: c, fundo: p.garagem ? 'linear-gradient(#22344f, #35506f)' : p.noite ? 'linear-gradient(#070d1d, #1a2c4d 60%)' : p.chuva ? 'linear-gradient(#5d6f86, #a3b2c2 60%)' : p.terra ? 'linear-gradient(#f2b76a, #fbe3b5 60%)' : ceu, noite: !!p.noite, tremor: batida ? 24 : p.pipoco && pisca(t, 20) > 0.85 ? 10 : p.rapido ? 5 : 2,
    tres: <>{p.garagem ? <><Caixa s={[40, 0.1, 30]} p={[0, -0.05, 0]} c="#77818f" r={0.95} sombra={false} /><Caixa s={[40, 12, 0.2]} p={[0, 6, -3.5]} c="#46607f" r={0.95} sombra={false} />{Array.from({length: 26}, (_, i) => <Bola key={i} ra={0.025} p={[(ruido(i) - 0.5) * 7, 0.4 + ((ruido(i + 5) * 3 - t * 0.15) % 3 + 3) % 3, 1.4 + ruido(i + 9) * 2]} c="#ffffff" o={0.6} />)}</> : <Estrada x={x} terra={!!p.terra} />}
      {p.lombada ? <mesh position={[bx, 0, 0]} scale={[1, 0.45, 1]} rotation={[PI / 2, 0, 0]} receiveShadow><cylinderGeometry args={[0.55, 0.55, 5.2, 32]} /><Mat c={COR.amarelo} r={0.8} /></mesh> : null}
      <group position={[0, 0, pz]} rotation={[0, yaw, 0]}><Carro cor={CORES[p.cor] ?? CORES.vermelho} ang={p.freada && t > 1 ? x / 0.46 * 0.9 : x / 0.46} altura={alt} pitch={pitch} rolagem={p.inclina ? 0.16 * Math.sin(t * 2.2) : 0} cambagem={p.cambagem ? 0.3 : 0} rodaEsc={p.rodagrande ? 1.42 : 1} sobeRodas={[f, tr]} vidroAberto={!!p.vidro} farol={p.noite ? 1.6 : escura ? 0.8 : 0.4} balanco={p.para ? (p.pipoco ? Math.sin(t * 70) * 0.012 : 0) : Math.sin(t * 26) * 0.008} /></group>
      {p.chuva ? <><Chuva t={t} /><Fumaca p={[-1.9, 0.1, 0.9 + pz]} t={t + 2} n={10} cor="#dfeaf5" esc={0.45} /><Caixa s={[40, 0.03, 5.2]} p={[0, 0.015, 0]} c="#7fa3c4" m={0.4} r={0.1} o={0.35} sombra={false} /></> : null}
      {p.fumaca ? (p.cor === 'azul' ? <group position={traseira} rotation={[0, 0, 1.1]}><Fumaca p={[0, 0, 0]} t={t + 1} n={16} cor="#8fb0e0" esc={0.6} /></group> : <Fumaca p={[1.7, 1.25, 0.1]} t={t + 1} n={18} cor="#ffffff" esc={0.75} />) : null}
      {p.pipoco && pisca(t, 20) > 0.45 ? <><Chama p={[-2.6, 0.44, 0.55]} t={t} s={1.1} eixo={PI / 2} /><pointLight position={[-3.4, 0.6, 1.2]} color="#ff8a2a" intensity={16} distance={5} /></> : null}{p.pipoco ? <Cil ra={0.1} h={0.5} p={[-2.5, 0.42, 0.55]} eixo="x" c="#d7dee8" m={0.8} r={0.2} /> : null}
      {p.freada && t > 0.7 ? <><Fumaca p={[-1.9, 0.05, 1]} t={t - 0.7} n={10} cor="#e9edf2" esc={0.4} /><Fumaca p={[1.3, 0.05, 1]} t={t - 0.7} n={10} cor="#e9edf2" esc={0.4} /></> : null}
      {p.terra ? <Fumaca p={[-2.4, 0.15, 0.6]} t={t + 2} n={18} cor="#d3a366" esc={0.8} /> : null}
      {p.vento ? Array.from({length: 22}, (_, i) => <Caixa key={i} s={[1.3, 0.025, 0.025]} p={[7 - ((ruido(i) * 14 + t * 15) % 14), 0.4 + ruido(i + 5) * 2.3, 1.15 + ruido(i + 11) * 0.6]} c="#ffffff" e="#ffffff" ei={0.6} o={0.8} sombra={false} />) : null}
      {p.vidro && p.vento ? <Fluxo pts={[[2.4, 1.75, 1.2], [0.6, 1.75, 1.15], [0, 1.7, 0.3], [-1.2, 1.7, 0.3], [-1.5, 1.8, 1.2]]} t={t} v={0.9} cor="#ffffff" ra={0.06} /> : null}
      {batida ? <Faiscas p={[bx, 0.2, 0.9]} t={0.15} v={2.5} /> : null}</>};
};

const cabine: FCena = (t, d, p) => { const c = cam(5.7, -0.1, 1.3, 22, 10, t, 1.6), k = p.frio ? vai(t, 0, Math.min(2.2, d * 0.7)) : 0;
  return {cam: c, fundo: p.frio ? ceu : 'linear-gradient(#f59a3c 0%, #ffd58a 55%, #fff0cf 100%)',
    tres: <><Estrada x={p.frio ? t * 8 : 0} /><Carro cor={CORES.branco} raioX={0.9} ang={p.frio ? t * 17 : 0} vidroAberto />
      {!p.frio ? <><Bola ra={0.75} p={[2.4, 4.6, -5]} c="#ffd21f" e="#ffc400" ei={1.6} />{Array.from({length: 10}, (_, i) => <Caixa key={i} s={[0.08, 0.45, 0.05]} p={[2.4 + Math.sin(i * 0.628 + t) * 1.15, 4.6 + Math.cos(i * 0.628 + t) * 1.15, -5]} rot={[0, 0, -(i * 0.628 + t)]} c="#ffc400" e="#ffc400" ei={1.2} />)}</> : null}
      {Array.from({length: 34}, (_, i) => { const fora = p.vidro ? ((ruido(i + 3) + t * 0.45) % 1) : 0, s = i % 2 ? 1 : -1; return <Bola key={i} ra={0.085} p={[-1.7 + ruido(i) * 2.2 + Math.sin(t * 3 + i) * 0.07, 1.35 + ruido(i + 20) * 0.55 + fora * 1.3 + Math.cos(t * 3.4 + i) * 0.05, (ruido(i + 50) - 0.5) * 1.1 + fora * s * 1.7]} c={ruido(i + 9) < k ? '#43c6ff' : '#ff4a22'} e={ruido(i + 9) < k ? '#43c6ff' : '#ff4a22'} ei={0.8} o={p.vidro ? 1 - fora * 0.8 : undefined} />; })}
      {p.frio ? <Fluxo pts={[[0.95, 1.4, 0.3], [0.2, 1.75, 0.3], [-1.2, 1.8, 0.2], [-1.5, 1.35, 0], [0, 1.2, 0]]} t={t} v={0.4} cor="#bfefff" ra={0.06} /> : null}</>,
    sobre: <Etq cam={c} em={[-0.4, 2.2, 0]} dy={-200} k={pulo(t, 0.3)} cor={p.frio ? COR.ciano : COR.vermelho} tam={50}>{p.frio ? 'AR GELADO' : p.vidro ? 'CALOR SAINDO' : 'ESTUFA'}</Etq>}; };

const cilindro: FCena = (t, d, p) => {
  const L = Math.max(1.5, Math.min(d, 3.2)), u = t % L, k = clamp(u / (L * 0.82)), F: Record<string, number> = {admissao: 0, compressao: 1, explosao: 2, escape: 3}; const ciclo = p.fase === 'ciclo';
  const ag = p.agua ? Math.min(suave(k), 0.62) : suave(k); const th = ciclo ? t * (p.rapido ? 21 : 6.5) : (F[p.fase] + (p.fase === 'explosao' ? 1 - (1 - k) ** 2 : ag) * 0.998) * PI; const a = ((th % (4 * PI)) + 4 * PI) % (4 * PI), et = Math.floor(a / PI), fr = a / PI - et;
  const topo = yPistao(th) + 0.45, alt = 3.6 - topo, fogo = et === 2 && !p.semgas && !p.falha && fr < 0.8, N = 26;
  const cg = p.falha ? '#5fd0ff' : p.sujo ? '#9a6a35' : et === 3 ? '#70757f' : et === 2 ? '#ff8a2a' : p.semgas ? '#e8f4ff' : '#5fd0ff', dens = et === 0 ? fr : et === 3 ? 1 - fr : 1;
  const c = cam(5.3, 0, 3.25, 9, 4, t, 1.2), bate = p.agua && k > 0.5;
  return {cam: c, fundo: p.alerta ? 'radial-gradient(circle at 50% 42%, #7a1d24 0%, #2d0f1c 60%, #0d0710 100%)' : tec, tremor: bate ? 14 : fogo && fr < 0.25 ? (p.forte ? 26 : 12) : p.rapido ? 9 : 0,
    tres: <><Cilindro th={th} alerta={p.alerta ? 0.45 + 0.3 * pisca(t) : 0} />
      {p.agua ? <Cil ra={1.0} h={Math.max(0.05, alt)} p={[0, topo + alt / 2, 0]} c="#2f9bff" r={0.1} o={0.62} /> : Array.from({length: N}, (_, i) => i / N < dens ? <Bola key={i} ra={et === 2 ? 0.1 : 0.075} p={[(ruido(i) - 0.5) * 1.6, topo + 0.1 + ruido(i + 30) * Math.max(0.05, alt - 0.1) + Math.sin(t * 9 + i) * 0.03, (ruido(i + 60) - 0.3) * 1.1]} c={cg} e={cg} ei={et === 2 ? 1.4 : 0.5} /> : null)}
      {et === 0 ? <Fluxo pts={[[1.9, 4.05, 0.1], [1.1, 4.02, 0.1], [0.75, 3.6, 0.15], [0.4, 3.2, 0.2]]} t={t} v={0.9} cor={cg} ra={0.075} n={9} /> : null}{et === 3 ? <Fluxo pts={[[-0.4, 3.2, 0.2], [-0.75, 3.6, 0.15], [-1.1, 4.02, 0.1], [-2.1, 4.1, 0.1]]} t={t} v={0.9} cor="#70757f" ra={0.085} n={9} e={0.1} /> : null}
      {fogo ? <><mesh position={[0, topo + alt * 0.5, 0.1]} scale={[1, Math.max(0.15, alt * 0.55), 0.9]}><sphereGeometry args={[0.92, 24, 18]} /><meshBasicMaterial color={fr < 0.25 ? '#fff2b0' : '#ff8a1f'} transparent opacity={0.75 * (1 - fr)} /></mesh><pointLight position={[0, 3.3, 1.5]} color="#ff8a2a" intensity={(p.forte ? 60 : 34) * (1 - fr)} distance={7} /></> : null}
      <Cil ra={0.13} h={0.95} p={[0, 4.5, 0]} c="#f4f6f9" r={0.3} /><Cil ra={0.17} h={0.25} p={[0, 4.12, 0]} c={COR.acoEsc} m={0.7} /><Cil ra={0.05} h={0.2} p={[0, 3.92, 0]} c={COR.aco} m={0.7} />
      {(et === 2 && fr < 0.18 && !p.semgas) || (p.falha && k > 0.95) ? <Faiscas p={[0, 3.8, 0.1]} t={0.1} n={p.falha ? 4 : 18} v={p.falha ? 1 : 3} /> : null}{bate ? <Faiscas p={[0, topo, 0.6]} t={(u - L * 0.45) % 0.9} v={2.5} /> : null}</>,
    sobre: <>{p.falha && k > 0.8 ? <Etq cam={c} em={[0, 3.6, 0]} dx={240} dy={-240} k={pulo(k, 0.8, 0.12)} cor={COR.vermelho}>FALHOU</Etq> : null}{p.semgas ? <Etq cam={c} em={[0.75, 3.9, 0]} dx={180} dy={-260} k={pulo(t, 0.3)} cor={COR.verde}>COMBUSTÍVEL: ZERO</Etq> : null}{p.agua ? <Etq cam={c} em={[0.4, topo + alt / 2, 1]} dx={230} dy={-330} k={pulo(t, 0.4)} cor={COR.ciano}>ÁGUA</Etq> : null}</>};
};

const motores: FCena = (t, d, p) => { const n = p.n as number, esp = 1.18, f = n === 4 ? [0, PI, PI, 0] : [0, 2 * PI / 3, 4 * PI / 3], w = 5.2, amp = n === 3 ? (p.contrapeso ? 0.012 : 0.055) : 0.004, c = cam(n * esp + 1.6, 0, 1.7, 24, 12, t, 2);
  return {cam: c, fundo: tec, tres: <><Piso y={-1.25} /><group rotation={[0, 0, Math.sin(t * 15) * amp]} position={[0, Math.abs(Math.sin(t * 15)) * amp * 0.6, 0]}>
    <Cil ra={0.16} h={n * esp + 0.6} eixo="x" c={COR.aco} m={0.7} r={0.3} />
    {f.map((ph, i) => { const a = t * w + ph, x = (i - (n - 1) / 2) * esp, r = 0.55, y = r * Math.cos(a), z = r * Math.sin(a), L = 1.7, yp = y + Math.sqrt(L * L - z * z), inc = Math.atan2(-z, yp - y); return <group key={i} position={[x, 0, 0]}>
      <Cil ra={0.5} h={0.62} p={[0, yp + 0.1, 0]} c={i % 2 ? '#dfe6ef' : '#ffd66b'} m={0.5} r={0.3} />{[0.28, 0.16].map((q) => <Cil key={q} ra={0.508} h={0.04} p={[0, yp + q, 0]} c="#3c4554" />)}
      <group position={[0, y, z]} rotation={[inc, 0, 0]}><Caixa s={[0.2, L, 0.16]} p={[0, L / 2, 0]} c="#9aa7b8" m={0.6} /></group>
      <group rotation={[a, 0, 0]}>{[-0.22, 0.22].map((q) => <group key={q}><Caixa s={[0.12, 0.85, 0.34]} p={[q, 0.22, 0]} c="#667386" m={0.6} />{p.contrapeso ? <Cil ra={0.42} h={0.13} p={[q, -0.3, 0]} eixo="x" c={COR.amarelo} m={0.3} /> : null}</group>)}</group>
      <mesh position={[0, 2.15, 0]}><cylinderGeometry args={[0.54, 0.54, 1.9, 32, 1, true]} /><meshStandardMaterial color="#9fc3ef" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} /></mesh></group>; })}</group></>,
    sobre: <Etq cam={c} em={[0, 3.3, 0]} dy={-70} k={pulo(t, 0.25)} cor={n === 3 ? COR.amarelo : COR.ciano} tam={54}>{n === 3 ? '3 CILINDROS' : '4 CILINDROS'}</Etq>}; };

const suspensao: FCena = (t, d, p) => {
  const T = p.tipo as string, gap = T === 'baixa' || T === 'cortada' ? 1.55 : T === 'calco' ? 2.75 : p.regula ? 1.75 + 0.5 * Math.sin(t * 2) : T === 'rosca' ? 1.8 : 2.2;
  const per = 1.25, s = (t % per) / per, mov = p.lombada || p.bate || T === 'cortada', A = T === 'calco' ? 0.85 : p.bate ? gap - 0.99 : T === 'gasto' ? 0.75 : 0.5;
  const q = !mov ? 0.04 * Math.sin(t * 5) : T === 'gasto' ? A * Math.abs(Math.sin(t * 5)) : s < 0.42 ? A * Math.sin(s / 0.42 * PI) ** 1.6 : 0.06 * Math.sin((s - 0.42) * 40) * Math.exp(-(s - 0.42) * 8);
  const batendo = p.bate && s > 0.13 && s < 0.29, base = 1.0 + q, topo = 1.0 + gap, livre = topo - base, cm = T === 'baixa' ? COR.vermelho : T === 'rosca' ? '#2f8fe8' : T === 'cortada' ? '#ff6a2b' : T === 'gasto' ? '#8b7a60' : COR.amarelo;
  const cMola = T === 'cortada' ? Math.min(0.95, livre - 0.1) : T === 'calco' ? livre - 0.72 : livre - 0.1, solto = T === 'cortada' && livre - 0.1 > 0.97;
  const c = cam(4.5, 0.55, 1.95, 16, 7, t, 1.5);
  return {cam: c, fundo: batendo ? 'radial-gradient(circle at 50% 42%, #7a1d24 0%, #2d0f1c 60%, #0d0710 100%)' : tec, tremor: batendo ? (p.forte ? 42 : 26) : 0,
    tres: <><Caixa s={[9, 0.1, 3]} p={[0, -0.05, 0]} c="#4a5361" r={0.95} />{mov ? <mesh position={[1.65, 0, 0]} scale={[1, Math.max(0.02, q), 1]}><sphereGeometry args={[1.0, 32, 16, 0, PI * 2, 0, PI / 2]} /><Mat c="#8a6a3c" r={0.9} /></mesh> : null}
      <group position={[1.65, 0.85 + q, 0]}><Cil ra={0.85} h={0.75} eixo="x" c="#1d2026" r={0.85} /><Cil ra={0.52} h={0.79} eixo="x" c="#cfd6e0" m={0.6} r={0.3} />{[-0.22, 0, 0.22].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, PI / 2, 0]}><torusGeometry args={[0.85, 0.018, 6, 60]} /><Mat c="#0b0c10" /></mesh>)}</group>
      <Caixa s={[1.4, 0.2, 0.35]} p={[0.65, 0.8 + q, 0]} c="#667386" m={0.6} r={0.4} /><Caixa s={[1.7, 0.16, 0.4]} p={[-0.8, 0.62 + q * 0.5, 0]} rot={[0, 0, q * 0.35]} c="#7d8899" m={0.6} r={0.4} />
      <Cil ra={0.7} h={0.1} p={[0, base, 0]} c={COR.acoEsc} m={0.6} r={0.35} />
      <Cil ra={T === 'rosca' ? 0.3 : 0.26} h={0.95} p={[0, base + 0.45, 0]} c={T === 'gasto' ? '#4b4034' : '#2a3342'} m={0.5} r={0.4} />{T === 'rosca' ? Array.from({length: 13}, (_, i) => <mesh key={i} position={[0, base + 0.05 + i * 0.068, 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[0.305, 0.018, 8, 40]} /><Mat c="#e9c46a" m={0.7} r={0.3} /></mesh>) : null}
      {T === 'rosca' ? <Cil ra={0.42} h={0.14} p={[0, base + 0.16 + (p.regula ? 0.2 * Math.sin(t * 2) + 0.2 : 0.1), 0]} c={COR.vermelho} m={0.4} seg={8} /> : null}
      <Cil ra={0.09} h={livre} p={[0, base + livre / 2, 0]} c="#eef3f9" m={0.8} r={0.15} />
      {p.forte ? null : <Cil ra={0.2} rb={0.16} h={Math.min(0.34, Math.max(0.1, livre - 0.95))} p={[0, topo - 0.05 - Math.min(0.34, Math.max(0.1, livre - 0.95)) / 2, 0]} c={T === 'baixa' ? COR.amarelo : '#e6c34a'} r={0.8} />}
      {T === 'ar' ? [0, 1, 2].map((i) => <mesh key={i} position={[0, base + 0.15 + (livre - 0.3) * (i + 0.5) / 3, 0]} rotation={[PI / 2, 0, 0]} scale={[1, 1, (livre - 0.3) / 1.15]}><torusGeometry args={[0.42, 0.24, 20, 48]} /><Mat c="#22272f" r={0.7} /></mesh>) : <group position={[solto ? 0.12 : 0, base + 0.05 + (T === 'calco' ? 0 : 0), 0]} rotation={[0, 0, solto ? 0.13 * Math.sin(t * 6) : 0]}><Helice comp={cMola} voltas={T === 'cortada' ? 3 : T === 'baixa' ? 4.5 : 6} c={cm} /></group>}
      {T === 'calco' ? <Caixa s={[1.05, 0.55, 0.9]} p={[0, topo - 0.33, 0]} c="#8a5a2c" r={0.9} /> : null}
      <Cil ra={0.75} h={0.12} p={[0, topo, 0]} c={COR.acoEsc} m={0.6} r={0.35} /><Caixa s={[2.6, 0.36, 1.3]} p={[-0.1, topo + 0.24, 0]} c="#c8412f" r={0.4} />
      {T === 'gasto' ? <Fluxo pts={[[0.2, base + 0.85, 0.26], [0.22, base + 0.4, 0.3], [0.22, base, 0.34], [0.25, 0.1, 0.4]]} t={t} cor="#3b2410" ra={0.05} n={8} v={0.5} e={0} /> : null}
      {batendo ? <Faiscas p={[0, topo - 0.1, 0.3]} t={(s - 0.13) * 1.4 + 0.05} v={3} /> : null}</>,
    sobre: solto || T === 'cortada' ? <Etq cam={c} em={[0.4, base + 0.8, 0.4]} dx={-230} dy={-190} k={pulo(t, 0.5)} cor={COR.vermelho}>MOLA SOLTA</Etq> : T === 'calco' ? <Etq cam={c} em={[0.3, topo - 0.3, 0.5]} dx={240} dy={-160} k={pulo(t, 0.4)}>CALÇO</Etq> : T === 'baixa' && !p.lombada && p.bate && !p.forte ? <Etq cam={c} em={[0.15, topo - 0.2, 0.2]} dx={250} dy={-190} k={pulo(t, 0.4)}>BATENTE</Etq> : T === 'normal' && !mov ? <Etq cam={c} em={[0.5, base + 1, 0.2]} dx={-260} dy={-260} k={pulo(t, 0.5)}>MOLA</Etq> : null};
};

const freio: FCena = (t, d, p) => {
  const per = p.abs ? pisca(t, 26) : 1, ap = (p.abs ? per : p.aperta ?? 0) as number, ativo = ap > 0 ? vai(t, 0.15, 0.6) * ap : 0; const g = 0.2 * (1 - ativo) + 0.0, esp = p.gasto ? 0.07 : 0.24;
  const w = p.trava ? 5 * (1 - vai(t, 0.4, 0.75)) : p.aperta && !p.abs && !p.calor ? 5 : 5, ang = p.trava ? (t < 0.6 ? t * 5 : 3 + 0) : t * w; const cal = p.calor ? vai(t, 0.2, 1.6) : 0, cd = p.ferrugem ? '#a1582c' : '#c9d2de';
  const c = cam(4.7, 0.15, 1.95, 40, 9, t, 1.8);
  return {cam: c, fundo: tec, tremor: p.abs ? 6 : p.faisca ? 7 : 0, tres: <><Piso />
    <group position={[0, 1.95, 0]} rotation={[p.torto ? Math.sin(t * 9) * 0.07 : 0, p.torto ? Math.cos(t * 9) * 0.07 : 0, 0]}><group rotation={[0, 0, -ang]}>
      {[-0.09, 0.09].map((z) => <mesh key={z} position={[0, 0, z]} castShadow receiveShadow><cylinderGeometry args={[1.6, 1.6, 0.08, 72]} /><Mat c={cd} m={0.75} r={0.32} /></mesh>).map((m, i) => <group key={i} rotation={[PI / 2, 0, 0]} position={[0, 0, i ? 0.09 : -0.09]}><mesh castShadow receiveShadow><cylinderGeometry args={[1.6, 1.6, 0.08, 72]} /><Mat c={cd} m={p.ferrugem ? 0.2 : 0.75} r={p.ferrugem ? 0.9 : 0.32} /></mesh></group>)}
      <mesh position={[0, 0, 0.14]}><ringGeometry args={[0.85, 1.58, 72]} /><meshBasicMaterial color="#ff4a12" transparent opacity={cal * 0.8} /></mesh>
      {Array.from({length: 18}, (_, i) => <Cil key={i} ra={0.055} h={0.3} p={[Math.cos(i * 0.349) * (1.0 + (i % 3) * 0.2), Math.sin(i * 0.349) * (1.0 + (i % 3) * 0.2), 0]} eixo="z" c="#39424f" />)}
      <Cil ra={0.72} h={0.5} p={[0, 0, 0.12]} eixo="z" c="#7d8899" m={0.6} r={0.4} />{[0, 1, 2, 3, 4].map((i) => <Cil key={i} ra={0.07} h={0.32} p={[Math.sin(i * 1.2566) * 0.46, Math.cos(i * 1.2566) * 0.46, 0.46]} eixo="z" c="#eef3f9" m={0.8} />)}</group></group>
    <group position={[0.95, 2.95, 0]} rotation={[0, 0, -0.72]}>{[1, -1].map((s) => <group key={s}><Caixa s={[1.25, 0.72, esp]} p={[0, 0, s * (0.13 + g + esp / 2)]} c={p.gasto ? '#7b4a2a' : '#ffb21f'} r={0.8} /><Caixa s={[1.3, 0.76, 0.07]} p={[0, 0, s * (0.13 + g + esp + 0.035)]} c="#4b5667" m={0.6} /><Cil ra={0.27} h={0.5} p={[0, 0, s * (0.42 + g + esp)]} eixo="z" c="#dfe6ef" m={0.7} r={0.25} /></group>)}
      <Caixa s={[1.5, 0.2, 1.8]} p={[0, 0.58, 0]} c="#d8372c" r={0.35} o={0.7} /><Caixa s={[1.55, 0.95, 0.2]} p={[0, 0.3, 0.98]} c="#d8372c" r={0.35} o={0.55} /><Caixa s={[1.55, 0.95, 0.2]} p={[0, 0.3, -0.98]} c="#d8372c" r={0.35} /></group>
    {p.vapor ? <><Tubo pts={[[1.2, 3.6, 0.6], [0.9, 4.3, 0.6], [-0.3, 4.4, 0.6], [-1.7, 4.1, 0.5]]} ra={0.19} c="#ffd98a" o={0.45} /><Fluxo pts={[[1.2, 3.6, 0.6], [0.9, 4.3, 0.6], [-0.3, 4.4, 0.6], [-1.7, 4.1, 0.5]]} t={t} cor="#ffffff" ra={0.12} n={12} /></> : null}
    {p.calor ? <><pointLight position={[0.3, 2.2, 2]} color="#ff5a1f" intensity={18 * cal} distance={6} /><Fumaca p={[0.5, 2.9, 0.4]} t={t - 0.6} n={10} cor="#dfe3ea" esc={0.6} /></> : null}{p.faisca ? [0, 0.3, 0.6].map((o) => <Faiscas key={o} p={[1.2, 2.5, 0.4]} t={(t + o) % 0.9} v={4} n={16} />) : null}</>,
    sobre: <>{p.gasto && !p.faisca ? <Etq cam={c} em={[0.95, 2.95, 0.3]} dx={-330} dy={-200} k={pulo(t, 0.4)} cor={COR.vermelho}>PASTILHA FINA</Etq> : null}{p.trava ? <Etq cam={c} em={[-0.9, 1.6, 0.2]} dy={300} dx={60} k={pulo(t, 0.8)} cor={COR.vermelho}>TRAVOU</Etq> : null}{p.aperta === 1 && !p.calor && !p.gasto && !p.trava && !p.torto && !p.ferrugem ? <Etq cam={c} em={[0.95, 2.95, 0.3]} dx={-330} dy={-220} k={pulo(t, 0.5)}>PASTILHA</Etq> : null}</>};
};

const pneu: FCena = (t, d, p) => {
  const Rr = 1.5, La = 1.35, pr = (p.pressao ?? 1) as number, aro = p.perfil ? 1.2 : 0.95, afunda = pr < 0.9 ? 0.34 : pr > 1.2 ? 0.02 : 0.09, coroa = pr > 1.2 ? 0.16 : pr < 0.9 ? -0.03 : 0.035, cb = p.cambagem ? 0.24 : 0; const ag = (p.agua ?? 0) as number, sobe = p.flutua ? vai(t, 0.2, 1, 0, 0.3) : 0;
  const rola = p.lateral ? 0 : p.peso ? t * 7 : t * 1.8, sulcos = p.sulco === 0 ? 0 : 4;
  const g = useGeoPneu(Rr, La, aro, afunda, coroa, cb, sulcos); const cy = Rr - afunda + sobe, c = p.lateral ? cam(3.9, 0, 1.5, 62, 5, t, 1.5) : p.agua ? cam(4.2, 0, 1.35, 26, 13, t, 1.6) : cam(4.5, 0, 0.8, 20, 20, t, 1.6);
  const marca = '#ffc81f', faixas: [number, number][] = cb ? [[-0.5, 0.3]] : p.gasto ? [[-0.42, 0.4]] : pr < 0.9 ? [[-0.48, 0.34], [0.48, 0.34]] : pr > 1.2 ? [[0, 0.42]] : [[0, 1.2]];
  return {cam: c, fundo: ag ? 'linear-gradient(#4d6078, #9db0c4 70%)' : tec, tremor: p.peso ? 7 : 0, tres: <><Caixa s={[9, 0.1, 9]} p={[0, -0.05, 0]} c="#56606e" r={0.95} />
    <group position={[0, cy, 0]} rotation={[0, 0, 0]}><mesh geometry={g} castShadow receiveShadow><meshStandardMaterial color="#23262d" vertexColors roughness={0.85} emissive="#ff3a10" emissiveIntensity={p.calor ? 0.25 + 0.3 * pisca(t, 5) : 0} side={THREE.DoubleSide} /></mesh>
      <group rotation={[0, 0, cb]}><group rotation={[rola, 0, 0]}><Cil ra={aro} h={La * 0.86} eixo="x" c="#cfd6e0" m={0.6} r={0.28} />{[1, -1].map((s) => <group key={s} position={[s * La * 0.44, 0, 0]}><Cil ra={aro * 0.86} h={0.06} eixo="x" c="#3a4250" m={0.4} />{[0, 1, 2, 3, 4].map((i) => <Caixa key={i} s={[0.1, aro * 0.82, 0.2]} p={[0, Math.cos(i * 1.2566) * aro * 0.43, Math.sin(i * 1.2566) * aro * 0.43]} rot={[i * 1.2566, 0, 0]} c="#e6ebf2" m={0.6} r={0.25} />)}<Cil ra={0.17} h={0.14} eixo="x" c="#8f9bab" m={0.6} /></group>)}
        {p.peso ? <Caixa s={[0.2, 0.2, 0.42]} p={[La * 0.45, aro * 0.9, 0]} c={COR.vermelho} e={COR.vermelho} ei={0.6} /> : null}</group></group>
      {p.rachado ? Array.from({length: 22}, (_, i) => { const a = i * 0.2856; return <Caixa key={i} s={[0.02, 0.26 + ruido(i) * 0.14, 0.02]} p={[La * 0.5, Math.cos(a) * 1.2, Math.sin(a) * 1.2]} rot={[a + (ruido(i + 4) - 0.5), 0, 0]} c="#000000" e="#ff8a4a" ei={0.35} />; }) : null}</group>
    {!p.lateral && !ag && !p.perfil && !p.peso ? faixas.map(([x, w], i) => <mesh key={i} position={[x, 0.012, 1.75]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[w, pr < 0.9 ? 1.3 : pr > 1.2 ? 0.55 : 0.9]} /><meshBasicMaterial color={cb || p.gasto || pr < 0.9 || pr > 1.2 ? '#ff5340' : marca} transparent opacity={vai(t, 0.3, 0.8)} /></mesh>) : null}
    {ag ? <><Caixa s={[9, 0.3 + sobe * 0.8, 9]} p={[0, 0.15 + sobe * 0.2, 0]} c="#3fa4f0" r={0.08} m={0.1} o={0.55} sombra={false} />{[1, -1].map((s) => <Fluxo key={s} pts={[[s * 0.4, 0.3, 1.0], [s * 1.0, 0.7, 1.2], [s * 1.7, 0.5, 1.2], [s * 2.2, 0.15, 1.2]]} t={t} cor="#e4f4ff" ra={sulcos ? 0.11 : 0.05} n={sulcos ? 18 : 6} v={1.1} abre={0.25} />)}</> : null}
    {p.calor ? <Fumaca p={[0, 0.3, 0.9]} t={t} n={10} cor="#e4e7ec" esc={0.6} /> : null}</>,
    sobre: <>{p.lateral ? <Etq cam={c} em={[0.7, 2.35, 0.75]} dy={-170} dx={-90} k={pulo(t, 0.35)} tam={50}>DOT •••• 3524</Etq> : null}{!p.lateral && !ag && !p.perfil && !p.peso ? <Etq cam={c} em={[faixas[0][0], 0.02, 2.0]} dx={cb ? -60 : -40} dy={70} k={pulo(t, 0.7)} cor={cb || p.gasto || pr < 0.9 || pr > 1.2 ? COR.vermelho : COR.verde}>{cb ? 'SÓ ISTO ENCOSTA' : pr < 0.9 ? 'APOIA NAS BORDAS' : pr > 1.2 ? 'SÓ NO MEIO' : p.gasto ? 'GASTA SÓ DE UM LADO' : 'APOIO INTEIRO'}</Etq> : null}{p.flutua ? <Etq cam={c} em={[0, 0.3, 1.5]} dx={-200} dy={230} k={pulo(t, 0.6)} cor={COR.vermelho}>SEM CONTATO</Etq> : null}{p.peso ? <Etq cam={c} em={[0.6, 2.3, 0]} dy={-150} dx={120} k={pulo(t, 0.3)} cor={COR.vermelho}>LADO MAIS PESADO</Etq> : null}</>};
};
const cachePneu = new Map<string, THREE.BufferGeometry>();
/** pneu (eixo x) com banda, sulcos, achatamento no chão e cambagem */
function useGeoPneu(Rr: number, La: number, aro: number, afunda: number, coroa: number, cb: number, sulcos: number) {
  const chave = [Rr, La, aro, afunda, coroa, cb, sulcos].join(); const ja = cachePneu.get(chave); if (ja) return ja;
  const perfil: [number, number, number][] = []; const L2 = La / 2; // x, raio, tom
  const lado = (s: number) => [[s * L2 * 0.8, aro * 0.97], [s * L2 * 1.0, aro + (Rr - aro) * 0.25], [s * L2 * 1.06, aro + (Rr - aro) * 0.55], [s * L2 * 0.98, Rr - 0.1], [s * L2 * 0.9, Rr - 0.035]].map(([x, r]) => [x, r, 1.15] as [number, number, number]);
  perfil.push(...lado(-1)); const N = 64; for (let i = 0; i <= N; i++) { const x = (i / N - 0.5) * 2 * L2 * 0.86, u = x / L2; let r = Rr - 0.02 + coroa * (1 - u * u) - coroa * 0.5, tom = 1; if (sulcos) { const f = ((i / N) * (sulcos + 1)) % 1, b = Math.floor((i / N) * (sulcos + 1)); if (Math.abs(f - 0.0) < 0.07 && b > 0 && b <= sulcos) { r -= 0.09; tom = 0.15; } } perfil.push([x, r, tom]); } perfil.push(...lado(1).reverse());
  const S = 120, pos: number[] = [], cor: number[] = [], idx: number[] = [], chao = -(Rr - afunda);
  for (let j = 0; j <= S; j++) { const a = j / S * 2 * PI; for (const [x0, r0, tom] of perfil) { const bloco = sulcos && tom === 1 && Math.abs(x0) > L2 * 0.5 && j % 6 === 0 ? 0.05 : 0; const r = r0 - bloco; let y = -r * Math.cos(a), x = x0; const z = r * Math.sin(a);
    const x1 = x * Math.cos(cb) - y * Math.sin(cb), y1 = x * Math.sin(cb) + y * Math.cos(cb); x = x1; y = y1; const piso = chao - (cb ? 0.02 : 0); if (y < piso) { const f = piso - y; x *= 1 + f * 0.7; y = piso; } else if (afunda > 0.2 && y < piso + 0.7 && Math.abs(x0) > L2 * 0.95) x *= 1 + 0.16 * (1 - (y - piso) / 0.7); pos.push(x, y, z); const k = bloco ? 0.3 : tom; cor.push(k, k, k); } }
  const M = perfil.length; for (let j = 0; j < S; j++) for (let i = 0; i < M - 1; i++) { const a = j * M + i, b = a + M; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(idx); g.computeVertexNormals(); cachePneu.set(chave, g); return g;
}

const mecanico: FCena = (t, d) => { const c = cam(7.6, 1.35, 1.35, 33, 12, t, 1.6); return {cam: c, fundo: 'linear-gradient(#22344f, #35506f)', tres: <><Caixa s={[40, 0.1, 30]} p={[0, -0.05, 0]} c="#7d8796" r={0.9} sombra={false} /><Caixa s={[40, 12, 0.2]} p={[0, 6, -5]} c="#3f6390" r={0.95} sombra={false} /><Caixa s={[40, 0.5, 0.22]} p={[0, 2.9, -4.95]} c={COR.amarelo} sombra={false} />
  {[0, 1, 2].map((i) => <Cil key={i} ra={0.5} h={0.28} p={[-2.6, 0.15 + i * 0.3, -2.6]} c="#22262d" r={0.9} />)}<Caixa s={[1.7, 1.3, 0.8]} p={[4.4, 0.65, -3.2]} c="#d8372c" r={0.4} /><Carro cor="#3f8fd9" farol={0.1} capo={vai(t, 0, 0.5) * 1.05} motor /><group position={[3.55 + (1 - vai(t, 0, 0.6)) * 2, 0, -0.6]} rotation={[0, -0.95, 0]}><Mecanico t={t} /></group></>}; };

const embreagem: FCena = (t, d, p) => {
  const ap = p.aperta as number, sep = 0.12 + ap * 0.55, des = ap >= 0.8 ? 0 : ap > 0.1 ? 0.45 : 1, w = 4.5, cal = p.calor ? vai(t, 0.2, 1.8) : 0; const c = cam(4.7, 0.1, 1.9, 42, 10, t, 1.8), esp = p.gasto ? 0.1 : 0.2;
  const Disco = ({x, ra, h, cor, v, m = 0.6, e = 0, marca = '#ffffff'}: any) => <group position={[x, 1.9, 0]} rotation={[t * w * v, 0, 0]}><Cil ra={ra} h={h} eixo="x" c={cor} m={m} r={0.4} e="#ff3a10" ei={e} />{[0, 1, 2].map((i) => <Caixa key={i} s={[h + 0.03, 0.34, 0.14]} p={[0, Math.cos(i * 2.094) * (ra - 0.2), Math.sin(i * 2.094) * (ra - 0.2)]} rot={[i * 2.094, 0, 0]} c={marca} />)}</group>;
  return {cam: c, fundo: tec, tremor: p.calor ? 4 : 0, tres: <><Piso /><Cil ra={0.2} h={4.6} p={[0.2, 1.9, 0]} eixo="x" c={COR.aco} m={0.7} r={0.3} />
    <Disco x={-0.75} ra={1.6} h={0.4} cor="#8d99aa" v={1} /><Disco x={-0.55 + sep * 0.5 + esp / 2} ra={1.35} h={esp} cor={p.gasto ? '#6b4a2c' : '#ffb21f'} m={0.1} v={des} e={cal * 0.9} marca="#3a4250" />
    <Disco x={-0.55 + sep + esp + 0.17} ra={1.5} h={0.3} cor="#5f6d80" v={1} />{Array.from({length: 12}, (_, i) => <Caixa key={i} s={[0.08, 0.8, 0.14]} p={[-0.1 + sep + esp + 0.1, 1.9 + Math.cos(i * 0.5236 + t * w) * 0.72, Math.sin(i * 0.5236 + t * w) * 0.72]} rot={[i * 0.5236 + t * w, 0, 0]} c="#dfe6ef" m={0.7} r={0.3} />)}
    {p.calor ? <><pointLight position={[0, 2.6, 2.2]} color="#ff5a1f" intensity={18 * cal} distance={6} /><Fumaca p={[-0.4, 3.0, 0]} t={t - 0.4} n={p.gasto ? 20 : 12} cor="#cfd4dc" esc={0.65} />{[0, 0.45].map((o) => <Faiscas key={o} p={[-0.4, 3.15, 0]} t={(t + o) % 0.9} v={2.2} n={12} />)}</> : null}</>,
    sobre: <><Etq cam={c} em={[-0.5 + sep * 0.5, 3.15, 0.3]} dx={-160} dy={-190} k={pulo(t, 0.35)} cor={p.calor ? COR.vermelho : COR.amarelo}>{p.gasto ? 'DISCO GASTO' : 'DISCO'}</Etq>{ap >= 0.8 ? <Etq cam={c} em={[0.1, 1.0, 1.3]} dx={150} dy={230} k={pulo(t, 0.7)} cor={COR.verde}>SOLTO</Etq> : null}</>};
};

export const CENAS_A: Record<string, FCena> = {carro, cabine, cilindro, motores, suspensao, freio, pneu, mecanico, embreagem};
export {Carro, Estrada, CORES, pisca, engrenagem, LIFT, R};
