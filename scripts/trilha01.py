"""Trilha e efeitos sintetizados (sem direitos de terceiros), nos tempos do roteiro 01."""
import wave, numpy as np
SR=48000; D=50.4; n=int(SR*D); out=np.zeros(n); rng=np.random.default_rng(7)
def por(t,s,g=1.):
    i=int(t*SR); s=s[:max(0,n-i)]; out[i:i+len(s)]+=s*g
def T(d): return np.arange(int(SR*d))/SR
def passa(x,a): # passa-baixa simples por FFT
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(f/a)**4),len(x))
def vush(d=.45):
    t=T(d); return passa(rng.normal(size=len(t)),1800)*np.sin(np.pi*t/d)**2
def pancada():
    t=T(.8); return np.sin(2*np.pi*(45*t+30*(1-np.exp(-t*18))/6))*np.exp(-t*6)+passa(rng.normal(size=len(t)),5000)*np.exp(-t*28)*.7
def metal():
    t=T(1.1); return sum(np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,k in((523,5),(1187,7),(1933,9),(2911,12)))/3
def estalo():
    t=T(.25); return rng.normal(size=len(t))*np.exp(-t*45)
def pop():
    t=T(.12); return np.sin(2*np.pi*(380*t+1500*t*t))*np.exp(-t*30)
def moeda():
    t=T(.3); return (np.sin(2*np.pi*1975*t)+.6*np.sin(2*np.pi*2637*t))*np.exp(-t*16)
# base musical discreta: baixo + pluck, 100 bpm
b=.6; notas=[45,45,41,43]
for i in range(int(D/b)):
    m=notas[(i//8)%4]; f=440*2**((m-69)/12); t=T(.5); por(i*b,np.sin(2*np.pi*f*t)*np.exp(-t*5),.11)
    t=T(.3); f2=f*4*[1,1.5,1.2,1.5][i%4]; por(i*b+b/2,np.sin(2*np.pi*f2*t)*np.exp(-t*12),.035)
    t=T(.05); por(i*b+b/2,rng.normal(size=len(t))*np.exp(-t*90),.018)
por(0,passa(rng.normal(size=int(SR*1.25)),160),.9)
for c in (4.75,10.4,17.1,21.12,24.9,28.7,31.6,34.8,41.2,45.9): por(c-.2,vush(),.22)
for s in (1.25,20.55): por(s,estalo(),.5); por(s,pancada(),.5)
por(26.75,pancada(),.7); por(26.75,metal(),.35)
for p in (5.15,7.7,8.5,10.7,12.7,15,18,21.4,23,27.45,32.3,35.2,37.3,37.9,41.5,44.4,47.1): por(p,pop(),.16)
for i in range(18): por(29.25+i*.085,moeda(),.06)
t=T(.6); por(33.75,np.sin(2*np.pi*(220*t-150*t*t))*np.exp(-t*3),.22)
por(39.8,metal(),.14); por(45,moeda(),.22); por(48.9,pancada(),.3)
out*=np.minimum(1,np.linspace(D,0,n)/.6); out=np.tanh(out)*.8
w=wave.open('public/trilha01.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype('<i2').tobytes()); w.close()
