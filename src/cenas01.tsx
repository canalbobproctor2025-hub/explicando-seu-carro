import React from 'react';
import {Bola, Caixa, Camera, Cena, Cil, COR, Faiscas, Fumaca, V3, clamp, mistura, projetar, pulo, vai} from './kit';
import {Cilindro, COMANDO, Distribuicao} from './motor';
import {Carro, Estrada, Mecanico} from './carro';

const PI = Math.PI;
export const Etiqueta: React.FC<{cam: Camera; em: V3; dx?: number; dy?: number; k: number; children: React.ReactNode; cor?: string; tam?: number}> =
  ({cam, em, dx = 0, dy = 0, k, children, cor = COR.amarelo, tam = 40}) => {
    if (k <= 0) return null; const p = projetar(em, cam), meia = String(Array.isArray(children) ? children.join('') : children).length * tam * 0.36 + 45; const x = clamp(p.x + dx, meia + 20, 1060 - meia); let y = p.y + dy; if (y > 1285 && y < 1580) y = 1285;
    return <><svg style={{position: 'absolute', inset: 0, opacity: clamp(k)}} width={1080} height={1920}>{(dx || dy) && <><line x1={p.x} y1={p.y} x2={x} y2={y} stroke={cor} strokeWidth={5} /><circle cx={p.x} cy={p.y} r={10} fill={cor} /></>}</svg>
      <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${k})`, background: cor, color: cor === COR.vermelho ? '#fff' : '#0b1a33', fontSize: tam, fontWeight: 900, padding: '12px 24px', borderRadius: 16, whiteSpace: 'nowrap', boxShadow: '0 8px 24px rgba(0,0,0,.35)'}}>{children}</div></>;
  };
const tec = 'radial-gradient(circle at 50% 42%, #24508f 0%, #12294f 50%, #081226 100%)';
const ceu = 'linear-gradient(#59b4ee 0%, #a9dcf7 48%, #dff3fb 60%)';
const garagem = 'linear-gradient(#22344f, #35506f)';
const Flash: React.FC<{t: number; a: number; cor?: string}> = ({t, a, cor = '#fff'}) => t >= a && t < a + 0.35 ? <div style={{position: 'absolute', inset: 0, background: cor, opacity: 0.75 * (1 - (t - a) / 0.35)}} /> : null;

export const SNAP1 = 1.25, SNAP2 = 20.55, BATE = 26.75;
const PARADO = PI / 2, CONTATO = 2 * PI - 0.8, TRAVA = 2 * PI - 0.65;

const c1 = (t: number): Cena => {
  const rx = vai(t, 0.0, 0.3, 0.75, 1), perto = vai(t, 0.1, 1.2) ; const r = Math.max(0, t - SNAP1);
  const cam = mistura({pos: [9, 4.2, 12.5], alvo: [0.5, 1.0, 0]}, {pos: [4.4, 2.0, 6.2], alvo: [1.6, 0.95, 0.1]}, perto * 0.95 + vai(t, 2, 4.8) * 0.12);
  const x = Math.min(t, SNAP1) * 13 + (r ? 13 * (1 - Math.exp(-r * 1.3)) / 1.3 : 0);
  return {cam, fundo: ceu, tremor: r ? 22 * Math.exp(-r * 2.5) + 4 : 2,
    tres: <><Estrada x={x} /><Carro ang={x / 0.46} raioX={rx} motor th={Math.min(t, SNAP1) * 14} rompe={r} balanco={Math.sin(t * 30) * 0.012} />
      <Fumaca p={[1.75, 1.15, 0.1]} t={r - 0.2} n={18} cor="#4a4f5a" esc={0.75} /><Faiscas p={[1.8, 0.95, 0.3]} t={r} v={2.6} />{r > 0.3 && <pointLight position={[1.7, 0.9, 1]} color="#ff3a1f" intensity={14 * (0.6 + 0.4 * Math.sin(t * 20))} distance={5} />}</>,
    sobre: <Flash t={t} a={SNAP1} />};
};
const c2 = (t: number): Cena => {
  const th = (t - 4.9) * 4.2, g = vai(t, 6.5, 7.9);
  const cam = mistura({pos: [0.9, 3.2, 21], alvo: [0, 2.9, 2.6]}, {pos: [12.5, 5.6, 18.5], alvo: [0.15, 2.75, 1.1]}, g);
  return {cam, fundo: tec, tres: <><group><Cilindro th={th} /></group><Distribuicao th={th} z={3} eixos brilho={0.25} /></>,
    sobre: <><Etiqueta cam={cam} em={[0.95, 1.9, 3.1]} dx={150} dy={190} k={pulo(t, 5.15) * (1 - vai(t, 6.5, 6.8))}>CORREIA DENTADA</Etiqueta>
      <Etiqueta cam={cam} em={[-0.4, 3.9, 0.2]} dx={-110} dy={-420} k={pulo(t, 7.7)} cor="#58b8ff">VÁLVULAS</Etiqueta><Etiqueta cam={cam} em={[0.6, 2.6, 0.9]} dx={190} dy={230} k={pulo(t, 8.5)} cor="#dfe6ef">PISTÃO</Etiqueta></>};
};
const c3 = (t: number): Cena => {
  const th = t < 12.45 ? vai(t, 10.5, 12.45, 0.02, PI) : vai(t, 12.45, 14.3, PI, 2 * PI);
  const z = vai(t, 13.9, 15.2); const cam = mistura({pos: [1.6, 3.3, 15.5], alvo: [0, 2.75, 0]}, {pos: [1.0, 3.7, 7.2], alvo: [0.12, 3.5, 0]}, z);
  return {cam, fundo: tec, tres: <Cilindro th={th} />, sobre: <>
    <Etiqueta cam={cam} em={[0.55, 3.75, 0.4]} dx={240} dy={-330} k={pulo(t, 10.7) * (1 - vai(t, 13.7, 14))} cor="#58b8ff">{t < 11.9 ? 'ABRE' : 'FECHA'}</Etiqueta>
    <Etiqueta cam={cam} em={[0, 2.9, 1]} dx={-230} dy={330} k={pulo(t, 12.7) * (1 - vai(t, 13.7, 14))} cor="#dfe6ef">PISTÃO SOBE</Etiqueta>
    <Etiqueta cam={cam} em={[0.3, 3.46, 0.6]} dx={150} dy={330} k={pulo(t, 15.0)}>FOLGA MÍNIMA</Etiqueta></>};
};
const c4a = (t: number): Cena => {
  const r = Math.max(0, t - SNAP2), v = vai(t, 17.4, 19.2); const cam = mistura({pos: [3.6, 4.6, 12.5], alvo: [0.5, 3.75, 0]}, {pos: [1.5, 3.2, 17.5], alvo: [0.35, 2.8, 0]}, vai(t, 20.2, 20.9));
  const thv = Math.min(t, SNAP2) * 5; return {cam, fundo: tec, tremor: r ? 26 * Math.exp(-r * 3) : v * 5,
    tres: <><Caixa s={[4.6, 8, 0.3]} p={[0, 2.8, -0.75]} c="#2b3f60" m={0.3} /><Distribuicao th={thv + r * 5} thCom={thv} velha={v} rompe={r} brilho={-0.1 * v} /><Faiscas p={[1.2, 2.4, 0.2]} t={r} /></>,
    sobre: <><Flash t={t} a={SNAP2} /><Etiqueta cam={cam} em={[1.2, 2.4, 0.2]} dx={-230} dy={230} k={pulo(t, 18) * (t < SNAP2 - 0.1 ? 1 : 0)}>BORRACHA GASTA</Etiqueta></>};
};
const c4b = (t: number): Cena => {
  const th = vai(t, 21.2, 22.7, PARADO, PI * 1.05) + vai(t, 22.7, 25, 0, CONTATO - 0.32 - PI * 1.05);
  const cam = mistura({pos: [1.6, 3.5, 15.5], alvo: [0, 2.95, 0]}, {pos: [1.2, 3.8, 12.5], alvo: [0.1, 3.5, 0]}, vai(t, 22.6, 24.9));
  return {cam, fundo: tec, tres: <Cilindro th={th} thCom={PARADO} />, sobre: <>
    <Etiqueta cam={cam} em={[COMANDO[0], COMANDO[1], 0.3]} dx={-60} dy={-170} k={pulo(t, 21.4)} cor={COR.vermelho}>VÁLVULA PAROU ABERTA</Etiqueta>
    <Etiqueta cam={cam} em={[0, 2.5, 1]} dx={-170} dy={230} k={pulo(t, 23)} cor="#dfe6ef">PISTÃO CONTINUA</Etiqueta></>};
};
const c5a = (t: number): Cena => {
  const th = t < BATE ? vai(t, 25, BATE, CONTATO - 0.32, CONTATO) : vai(t, BATE, BATE + 0.45, CONTATO, TRAVA); const torta = vai(t, BATE, BATE + 0.45, 0, -0.52);
  const r = t - BATE, al = r > 0 ? 0.45 + 0.3 * Math.sin(t * 14) : 0;
  const cam = mistura({pos: [1.2, 3.8, 12.5], alvo: [0.1, 3.5, 0]}, {pos: [1.5, 3.7, 9.6], alvo: [0.15, 3.85, 0]}, vai(t, 25.2, 26.7));
  return {cam, fundo: r > 0 ? 'radial-gradient(circle at 50% 42%, #7a1d24 0%, #2d0f1c 60%, #0d0710 100%)' : tec, tremor: r > 0 ? 34 * Math.exp(-r * 3.2) : 0,
    tres: <><Cilindro th={th} thCom={PARADO} torta={torta} alerta={al} /><Faiscas p={[0.2, 3.35, 0.6]} t={r} v={3.2} /></>,
    sobre: <><Flash t={t} a={BATE} cor="#ff5a3c" /><Etiqueta cam={cam} em={[0.55, 3.4, 0.4]} dx={110} dy={330} k={pulo(t, 27.45)} cor={COR.vermelho}>VÁLVULA TORTA</Etiqueta></>};
};
const Moedas: React.FC<{x: number; n: number; t: number; a: number; passo: number}> = ({x, n, t, a, passo}) => <>{Array.from({length: n}, (_, i) => { const k = clamp((t - a - i * passo) / 0.22); return k <= 0 ? null : <group key={i} position={[x + Math.sin(i * 2.3) * 0.05, 0.36 + i * 0.27 + (1 - k) * 2.2, Math.cos(i * 1.7) * 0.05]}><Cil ra={0.95} h={0.24} c={COR.amarelo} m={0.55} r={0.28} /><Cil ra={0.7} h={0.26} c="#e8a900" m={0.55} r={0.35} /></group>; })}</>;
const c5b = (t: number): Cena => {
  const cam: Camera = {pos: [0.9, 4.2, 18.5], alvo: [0, 2.3, 0]};
  return {cam, fundo: tec, tres: <><Cil ra={1.2} h={0.24} p={[-1.45, 0.1, 0]} c="#2fd07a" r={0.5} /><Cil ra={1.2} h={0.24} p={[1.45, 0.1, 0]} c={COR.vermelho} r={0.5} /><Moedas x={-1.45} n={2} t={t} a={28.75} passo={0.12} /><Moedas x={1.45} n={18} t={t} a={29.05} passo={0.085} /><Caixa s={[14, 0.1, 10]} p={[0, -0.08, 0]} c="#1a3664" r={0.8} /></>,
    sobre: <><Etiqueta cam={cam} em={[-1.45, -1.75, 1]} k={pulo(t, 28.8)} cor={COR.verde} tam={46}>TROCA</Etiqueta><Etiqueta cam={cam} em={[1.45, -1.75, 1]} k={pulo(t, 29.1)} cor={COR.vermelho} tam={46}>CONSERTO</Etiqueta></>};
};
const Mostrador: React.FC<{x: number; v: number; aceso: number}> = ({x, v, aceso}) => <group position={[x, 0, 0]}>
  <Cil ra={1.45} h={0.2} eixo="z" c="#0d1420" r={0.5} seg={64} /><mesh position={[0, 0, 0.1]}><torusGeometry args={[1.45, 0.08, 14, 72]} /><meshStandardMaterial color="#b9c4d3" metalness={0.8} roughness={0.25} /></mesh>
  {Array.from({length: 13}, (_, i) => { const a = (225 - i * 22.5) * PI / 180; return <Caixa key={i} s={[i % 2 ? 0.14 : 0.26, 0.045, 0.02]} p={[Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0.12]} rot={[0, 0, a]} c="#ffffff" e={i > 10 ? '#ff4433' : '#e9f3ff'} ei={aceso} sombra={false} />; })}
  <group rotation={[0, 0, (225 - v * 270) * PI / 180]} position={[0, 0, 0.17]}><Caixa s={[1.1, 0.06, 0.03]} p={[0.5, 0, 0]} c={COR.vermelho} e={COR.vermelho} ei={0.9 * aceso + 0.1} /></group><Cil ra={0.15} h={0.2} p={[0, 0, 0.18]} eixo="z" c="#222c3c" /></group>;
const c6 = (t: number): Cena => {
  const cai = vai(t, 33.75, 34.25), a = 1 - cai; const cam: Camera = {pos: [0, 0.5 - cai * 0.1, 21 - vai(t, 31.7, 33.6) * 1.5], alvo: [0, 0.1, 0]};
  return {cam, fundo: 'radial-gradient(circle at 50% 45%, #1d2f4d, #070c16 70%)', noite: true, tremor: t > 33.75 ? 16 * Math.exp(-(t - 33.75) * 4) : 1.5,
    tres: <><Caixa s={[6.6, 4.4, 0.5]} p={[0, -0.1, -0.4]} c="#1a2332" r={0.75} /><Mostrador x={-1.58} v={(0.45 + Math.sin(t * 5) * 0.012) * a} aceso={0.25 + a} /><Mostrador x={1.58} v={(0.38 + Math.sin(t * 9) * 0.015) * a} aceso={0.25 + a} />
      {[-1.5, -0.75, 0, 0.75, 1.5].map((x) => <Cil key={x} ra={0.2} h={0.08} p={[x, 1.78, -0.08]} eixo="z" c="#3b4a66" r={0.6} />)}
      <mesh position={[0, -4.3, 2.2]} rotation={[-0.35, 0, 0]}><torusGeometry args={[3.1, 0.24, 18, 80]} /><meshStandardMaterial color="#20242c" roughness={0.7} /></mesh></>,
    sobre: <><Etiqueta cam={cam} em={[0, 2.95, 0]} k={pulo(t, 32.3) * (t < 33.75 ? 1 : 0)} tam={48}>NENHUM AVISO NO PAINEL</Etiqueta><Etiqueta cam={cam} em={[0, 2.95, 0]} k={pulo(t, 33.85)} cor={COR.vermelho} tam={56}>MOTOR APAGOU</Etiqueta></>};
};
const c7 = (t: number): Cena => {
  const cam: Camera = mistura({pos: [0, 8.5, 15], alvo: [0, 1.7, 0]}, {pos: [0, 6.6, 18.5], alvo: [0, 3.0, 0]}, vai(t, 36.9, 38)); const s = vai(t, 37.1, 37.6);
  const km = vai(t, 37.4, 39.8, 0.1, 0.66), an = vai(t, 37.9, 39.8, 0.1, 1), venceu = t > 39.8;
  return {cam, fundo: tec, tres: <><Caixa s={[16, 0.1, 12]} p={[0, -0.1, 0]} c="#1a3664" r={0.8} />
    <group position={[0, 0.1, 1.2]}>{[-1, 1].map((l) => <group key={l} rotation={[0, 0, l * 0.07]}><Caixa s={[2.5, 0.14, 3.3]} p={[l * 1.28, 0.05, 0]} c={COR.amarelo} /><Caixa s={[2.36, 0.16, 3.1]} p={[l * 1.24, 0.14, 0]} c="#f7f4ea" r={0.95} />
      {Array.from({length: 7}, (_, i) => <Caixa key={i} s={[i === 3 && l > 0 ? 1.8 : 1.7 - (i * 5 % 3) * 0.25, 0.02, 0.13]} p={[l * 1.24, 0.23, -1.15 + i * 0.38]} c={i === 3 && l > 0 ? '#ff9d1f' : '#a9b3c2'} sombra={false} />)}</group>)}</group>
    {s > 0 && [[-1.25, km, '#4cc9ff'], [1.25, an, venceu ? COR.vermelho : COR.amarelo]].map(([x, v, c]: any) => <group key={x} position={[x, 0.2, -1.6]} scale={[1, s, 1]}><Caixa s={[1.4, 4.4, 0.7]} p={[0, 2.2, -0.05]} c="#8fb4e6" o={0.22} sombra={false} /><Caixa s={[1.15, 4.2 * v, 0.55]} p={[0, 2.1 * v, 0.02]} c={c} e={c} ei={0.35} /></group>)}</>,
    sobre: <><Etiqueta cam={cam} em={[0, 0.4, 1.2]} dy={-330} k={pulo(t, 35.2) * (1 - vai(t, 36.9, 37.1))} tam={46}>MANUAL DO CARRO</Etiqueta>
      <Etiqueta cam={cam} em={[-1.25, 5.1, -1.6]} k={pulo(t, 37.8)} cor="#4cc9ff" tam={46}>KM</Etiqueta><Etiqueta cam={cam} em={[1.25, 5.1, -1.6]} k={pulo(t, 37.9)} cor={venceu ? COR.vermelho : COR.amarelo} tam={46}>{venceu ? 'ANOS: VENCEU!' : 'ANOS'}</Etiqueta></>};
};
const c8 = (t: number): Cena => {
  const g = vai(t, 43.6, 44.6); const cam = mistura({pos: [10.5, 4.0, 12.5], alvo: [0.4, 1.35, 0.3]}, {pos: [8.6, 3.3, 11.0], alvo: [2.35, 1.35, 0]}, g); const ok = t > 45.0;
  return {cam, fundo: garagem, tres: <><Caixa s={[40, 0.1, 30]} p={[0, -0.05, 0]} c="#7d8796" r={0.9} sombra={false} /><Caixa s={[40, 12, 0.2]} p={[0, 6, -5]} c="#3f6390" r={0.95} sombra={false} /><Caixa s={[40, 0.5, 0.22]} p={[0, 2.4, -4.95]} c={COR.amarelo} sombra={false} />
      {[0, 1, 2].map((i) => <Cil key={i} ra={0.5} h={0.28} p={[-3.6, 0.15 + i * 0.3, -2.2]} c="#22262d" r={0.9} />)}<Caixa s={[1.7, 1.3, 0.8]} p={[4.0, 0.65, -3.2]} c="#d8372c" r={0.4} />
      <Carro cor="#3f8fd9" farol={0.1} capo={vai(t, 43.5, 44.1) * 1.05} motor={t > 43.5} />
      <group position={[3.45 + (1 - g) * 3.5, 0, -0.95]} rotation={[0, -0.95, 0]}><Mecanico t={t} /></group></>,
    sobre: <><Etiqueta cam={cam} em={[0, 2.3, 0]} dy={-190} k={pulo(t, 41.5) * (1 - vai(t, 43.5, 43.7))} tam={50}>TROCARAM A CORREIA?</Etiqueta><Etiqueta cam={cam} em={[1.7, 2.5, 0.4]} dy={-300} k={pulo(t, 44.4)} cor={ok ? COR.verde : COR.amarelo} tam={48}>{ok ? 'VERIFICADO ✓' : 'VERIFICANDO...'}</Etiqueta></>};
};
const c9 = (t: number): Cena => {
  const x = (t - 46) * 9, su = clamp((t - 48.9) / 0.5), pula = Math.sin(su * PI) * 0.55; const cam: Camera = mistura({pos: [10.5, 3.6, 13], alvo: [0, 1.9, 0]}, {pos: [9, 3.3, 14], alvo: [0, 1.9, 0]}, vai(t, 46, 50));
  return {cam, fundo: ceu, tres: <><Estrada x={x} /><Carro ang={x / 0.46} balanco={pula + Math.sin(t * 28) * 0.01} farol={t > 48.9 ? 1.6 : 0.4} /><Fumaca p={[2.0, 1.4, 0]} t={t - 48.95} n={9} cor="#ffffff" esc={0.6} /></>,
    sobre: <><div style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', transform: `scale(${pulo(t, 46.15)})`, lineHeight: 1.0}}><div style={{fontSize: 70, fontWeight: 900, color: '#0b1a33'}}>EXPLICANDO</div><div style={{display: 'inline-block', marginTop: 12, fontSize: 112, fontWeight: 900, color: '#0b1a33', background: COR.amarelo, padding: '8px 36px', borderRadius: 24}}>SEU CARRO</div></div>
      <div style={{position: 'absolute', top: 640, width: '100%', textAlign: 'center', transform: `scale(${pulo(t, 47.1) * (1 + 0.03 * Math.sin(t * 9))})`}}><span style={{background: '#1877f2', color: '#fff', fontWeight: 900, fontSize: 50, padding: '18px 54px', borderRadius: 22}}>SEGUIR</span></div></>};
};
export const CORTES = [4.75, 10.4, 17.1, 21.12, 24.9, 28.7, 31.6, 34.8, 41.2, 45.9];
const LISTA = [c1, c2, c3, c4a, c4b, c5a, c5b, c6, c7, c8, c9];
export const cenaEm = (t: number) => { const i = CORTES.filter((c) => t >= c).length; return LISTA[i](t); };
export const TITULOS: [number, number, string, string][] = [[0, 4.75, 'CORREIA', 'ARREBENTOU!'], [17.2, 20.5, 'ELA', 'ENVELHECE'], [25.2, 28.6, 'ELES', 'BATEM'], [28.8, 31.55, 'SAI MUITO', 'MAIS CARO'], [34.95, 41.1, 'VALE O QUE', 'VENCER PRIMEIRO'], [41.4, 43.7, 'COMPROU', 'USADO?']];
