// Monta qualquer Reel de um lote a partir de src/<lote>.json (props: {lote, n})
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CameraViva, Cena, COR, FPS, H, Luzes, W, clamp, pulo, ruido} from './kit';
import {CENAS} from './cenas_b';
import lote02 from './lote02.json';

type Leg = {a: number; b: number; p: [string, number][]};
export type Item = {n: number; slug: string; t1: string; t2: string; dur: number; cenas: {cena: string; p: any; rot: string; t: number}[]; leg: Leg[]};
export const LOTES: Record<string, Item[]> = {lote02: lote02 as any};
export type Props = {lote: string; n: number};
export const item = ({lote, n}: Props) => LOTES[lote].find((x) => x.n === n)!;
export const quadros = (p: Props) => Math.round(item(p).dur * FPS);

const Palco: React.FC<{c: Cena; f: number; fonte: string}> = ({c, f, fonte}) => { const a = c.tremor ?? 0;
  return <AbsoluteFill style={{background: c.fundo, fontFamily: fonte}}><AbsoluteFill style={{transform: `translate(${(ruido(f) - 0.5) * a}px,${(ruido(f + 50) - 0.5) * a}px) scale(${1 + a / 900})`}}>
    <ThreeCanvas width={W} height={H} shadows dpr={1} gl={{antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.0}}><CameraViva cam={c.cam} /><Luzes noite={c.noite} alvo={c.cam.alvo} />{c.tres}</ThreeCanvas></AbsoluteFill>{c.sobre}</AbsoluteFill>; };
const cheio = (s: string, max: number) => Math.min(max, 1660 / s.length * 0.79);
const Titulo: React.FC<{a: string; b: string; k: number; top: number; m?: number}> = ({a, b, k, top, m = 1}) => <div style={{position: 'absolute', top, width: '100%', textAlign: 'center', transform: `scale(${k})`, fontWeight: 900, lineHeight: 1.06, WebkitTextStroke: '14px #0b1a33', paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>
  <div style={{fontSize: Math.min(82 * m, cheio(a, 130)), color: '#fff'}}>{a}</div><div style={{fontSize: cheio(b, 124), color: COR.amarelo}}>{b}</div></div>;

export const Reel: React.FC<Props & {fonte: string}> = ({lote, n, fonte}) => { const f = useCurrentFrame(), t = f / FPS, r = item({lote, n}); let i = 0; while (i + 1 < r.cenas.length && t >= r.cenas[i + 1].t) i++;
  const b = r.cenas[i], fim = r.cenas[i + 1]?.t ?? r.dur, c = CENAS[b.cena](t - b.t, fim - b.t, b.p); const li = r.leg.findIndex((l, j) => t >= l.a - 0.05 && t < Math.min(l.b + 0.4, (r.leg[j + 1]?.a ?? 99) - 0.05)), l = r.leg[li]; const flash = i > 0 ? clamp(1 - (t - b.t) / 0.13) : 0;
  return <AbsoluteFill style={{fontFamily: fonte}}><Palco c={c} f={f} fonte={fonte} /><AbsoluteFill style={{background: '#fff', opacity: flash * 0.3}} />
    {i === 0 ? <Titulo a={r.t1} b={r.t2} k={1} top={215} /> : b.rot ? <div style={{position: 'absolute', top: 262, width: '100%', textAlign: 'center', transform: `scale(${pulo(t - b.t, 0.02, 0.35)})`}}><span style={{display: 'inline-block', fontSize: Math.min(76, 1250 / b.rot.length), fontWeight: 900, color: COR.amarelo, WebkitTextStroke: '13px #0b1a33', paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>{b.rot}</span></div> : null}
    {l ? <div style={{position: 'absolute', top: 1370, left: 80, right: 130, textAlign: 'center', fontWeight: 900, fontSize: 66, lineHeight: 1.14, textWrap: 'balance' as any, WebkitTextStroke: '13px #081226', paintOrder: 'stroke fill', transform: `scale(${0.92 + 0.08 * clamp((t - l.a + 0.05) / 0.12)})`}}>{l.p.map(([w, a], j) => <span key={j} style={{color: t >= a - 0.03 && (j === l.p.length - 1 || t < l.p[j + 1][1] - 0.03) ? COR.amarelo : '#fff'}}>{w} </span>)}</div> : null}
    <div style={{position: 'absolute', top: 150, width: '100%', textAlign: 'center', fontWeight: 800, fontSize: 28, color: '#fff', opacity: 0.75, textShadow: '0 2px 6px #000'}}>@explicandoseucarro</div>
    <Audio src={staticFile(`${lote}/${String(n).padStart(2, '0')}.wav`)} /><Audio volume={0.6} src={staticFile(`${lote}/trilha${String(n).padStart(2, '0')}.wav`)} /></AbsoluteFill>; };
export const Capa: React.FC<Props & {fonte: string}> = ({lote, n, fonte}) => { const r = item({lote, n}), b = r.cenas[0], d = r.cenas[1].t, c = CENAS[b.cena](Math.min(1.35, d * 0.6), d, {...b.p, pisca: undefined});
  return <AbsoluteFill style={{fontFamily: fonte}}><Palco c={{...c, tremor: 0, sobre: b.cena === 'painel' ? c.sobre : null}} f={0} fonte={fonte} /><AbsoluteFill style={{background: 'linear-gradient(rgba(8,18,38,.5) 8%, rgba(8,18,38,0) 34%)'}} /><Titulo a={r.t1} b={r.t2} k={1} top={275} m={1.2} /></AbsoluteFill>; };
