import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, Audio, Composition, Still, registerRoot, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {loadFont} from '@remotion/google-fonts/Montserrat';
import {CameraViva, Cena, COR, FPS, H, Luzes, W, clamp, pulo, ruido} from './kit';
import {TITULOS, cenaEm} from './cenas01';
import {LEG} from './legenda01';
import {Carro, Estrada} from './carro';
import {Capa, LOTES, Props, Reel, quadros} from './lote';
const {fontFamily} = loadFont('normal', {weights: ['800', '900'], subsets: ['latin', 'latin-ext']});

const Palco: React.FC<{c: Cena; t: number; w?: number; h?: number}> = ({c, t, w = W, h = H}) => {
  const f = Math.round(t * FPS), a = c.tremor ?? 0;
  return <AbsoluteFill style={{background: c.fundo, fontFamily}}>
    <AbsoluteFill style={{transform: `translate(${(ruido(f) - 0.5) * a}px,${(ruido(f + 50) - 0.5) * a}px) scale(${1 + a / 900})`}}>
      <ThreeCanvas width={w} height={h} shadows dpr={1} gl={{antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.0}}>
        <CameraViva cam={c.cam} /><Luzes noite={c.noite} alvo={c.cam.alvo} />{c.tres}
      </ThreeCanvas></AbsoluteFill>{c.sobre}</AbsoluteFill>;
};
const Titulo: React.FC<{a: string; b: string; k: number; top?: number}> = ({a, b, k, top = 215}) => <div style={{position: 'absolute', top, width: '100%', textAlign: 'center', transform: `scale(${k})`, fontFamily, fontWeight: 900, lineHeight: 1.04, WebkitTextStroke: '14px #0b1a33', paintOrder: 'stroke fill'}}>
  <div style={{fontSize: 74, color: '#fff'}}>{a}</div><div style={{fontSize: b.length > 11 ? 92 : 124, color: COR.amarelo}}>{b}</div></div>;
const Legenda: React.FC<{t: number}> = ({t}) => {
  const i = LEG.findIndex(([a, b], j) => t >= a - 0.04 && t < Math.min(b + 0.35, LEG[j + 1]?.[0] ?? 99)); if (i < 0) return null; const [a, b, txt] = LEG[i]; const ps = txt.split(' '); const tot = txt.length; let ac = 0;
  return <div style={{position: 'absolute', top: 1370, left: 70, right: 130, textAlign: 'center', fontFamily, fontWeight: 900, fontSize: 66, lineHeight: 1.14, WebkitTextStroke: '13px #081226', paintOrder: 'stroke fill', transform: `scale(${0.92 + 0.08 * clamp((t - a + 0.04) / 0.12)})`}}>
    {ps.map((p, j) => { const ini = a + (ac / tot) * (b - a); ac += p.length + 1; const fim = a + (ac / tot) * (b - a); return <span key={j} style={{color: t >= ini && (t < fim || j === ps.length - 1) ? COR.amarelo : '#fff'}}>{p}{' '}</span>; })}</div>;
};
const Reel01: React.FC = () => { const t = useCurrentFrame() / FPS; const ti = TITULOS.find(([a, b]) => t >= a && t < b);
  return <AbsoluteFill><Palco c={cenaEm(t)} t={t} />{ti && <Titulo a={ti[2]} b={ti[3]} k={ti[0] === 0 ? 1 : pulo(t, ti[0])} />}<Legenda t={t} />
    <div style={{position: 'absolute', top: 150, width: '100%', textAlign: 'center', fontFamily, fontWeight: 800, fontSize: 28, color: '#fff', opacity: 0.75, textShadow: '0 2px 6px #000'}}>@explicandoseucarro</div>
    <Audio src={staticFile('narracao01.mp3')} /><Audio src={staticFile('trilha01.wav')} /></AbsoluteFill>; };
const Capa01: React.FC = () => { const c = cenaEm(1.5); return <AbsoluteFill><Palco c={{...c, tremor: 0, sobre: null, cam: {pos: [8.8, 3.6, 13], alvo: [0.35, 1.2, 0]}}} t={1.5} /><Titulo a="CORREIA" b="ARREBENTOU" k={1} top={330} /><div style={{position: 'absolute', top: 1330, width: '100%', textAlign: 'center', fontFamily, fontWeight: 900, fontSize: 92, color: '#fff', WebkitTextStroke: '14px #0b1a33', paintOrder: 'stroke fill'}}>E O MOTOR?</div></AbsoluteFill>; };
const CAM_P = {pos: [8.6, 3.6, 13.2], alvo: [0.1, 1.08, 0], fov: 25.5, aspecto: 1} as any;
const MeioCarro: React.FC<{raio?: boolean; corte: string}> = ({raio, corte}) => <AbsoluteFill style={{clipPath: corte}}><ThreeCanvas width={1080} height={1080} shadows gl={{antialias: true, toneMapping: THREE.NeutralToneMapping}}>
  <CameraViva cam={CAM_P} /><Luzes alvo={[0.4, 1, 0]} /><Carro raioX={raio ? 1.35 : 0} motor={raio} farol={0.9} /></ThreeCanvas></AbsoluteFill>;
// foto de perfil: metade carro normal, metade "raio-x" com o motor aparecendo (o Instagram corta em círculo)
const Perfil: React.FC = () => <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #3478cf 0%, #14386f 55%, #0a1a35 100%)'}}>
  <AbsoluteFill style={{background: 'linear-gradient(#ffd23d,#ffb800)', clipPath: 'polygon(0 0, 57% 0, 49% 100%, 0 100%)'}} />
  <MeioCarro corte="polygon(0 0, 57% 0, 49% 100%, 0 100%)" /><MeioCarro raio corte="polygon(57% 0, 100% 0, 100% 100%, 49% 100%)" />
  <svg width={1080} height={1080} style={{position: 'absolute'}}><line x1={615.6} y1={0} x2={529.2} y2={1080} stroke="#fff" strokeWidth={12} /></svg></AbsoluteFill>;
const ReelLote: React.FC<Props> = (p) => <Reel {...p} fonte={fontFamily} />; const CapaLote: React.FC<Props> = (p) => <Capa {...p} fonte={fontFamily} />;
const Root: React.FC = () => <><Composition id="Lote" component={ReelLote} defaultProps={{lote: 'lote02', n: 1}} durationInFrames={900} fps={FPS} width={W} height={H} calculateMetadata={({props}) => ({durationInFrames: quadros(props)})} /><Still id="CapaLote" component={CapaLote} width={W} height={H} defaultProps={{lote: 'lote02', n: 1}} /><Composition id="Reel01" component={Reel01} durationInFrames={1510} fps={FPS} width={W} height={H} /><Still id="Capa01" component={Capa01} width={W} height={H} /><Still id="Perfil" component={Perfil} width={1080} height={1080} /></>;
registerRoot(Root);
