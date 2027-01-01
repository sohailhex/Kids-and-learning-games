import numpy as np, soundfile as sf, subprocess, base64, json, glob, os
R=22050; rng=np.random.default_rng(7); out='/tmp/snd'; os.makedirs(out,exist_ok=True)
d='/home/claude/dl3/voice/x/vits-piper-en_US-norman-medium'
from piper import PiperVoice, SynthesisConfig
import wave,glob
voice=PiperVoice.load(glob.glob(d+'/*.onnx')[0],config_path=glob.glob(d+'/*.onnx.json')[0])
def save(n,x,peak=0.95):
    x=x/np.max(np.abs(x))*peak; sf.write(f'{out}/{n}.wav',x.astype('float32'),R)
lines={'amina_wins':'Ameena. Wins!','hassam_wins':'Hassaam. Wins!','amina_champ':'The champion is... Ameena!','hassam_champ':'The champion is... Hassaam!','round1':'Round one! Fight!','round2':'Round two! Fight!','round3':'Final round! Fight!','choose':'Choose your fighter!','ko':'Knock out!'}
for n,t in lines.items():
    with wave.open('/tmp/raw.wav','wb') as wf: voice.synthesize_wav(t,wf,syn_config=SynthesisConfig(length_scale=1.25,noise_scale=0.8,noise_w_scale=0.9))
    class a: sample_rate=voice.config.sample_rate
    # big arena announcer: lower, boomy, compressed, echo
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/raw.wav','-af',f'asetrate={a.sample_rate}*0.88,aresample={R},atempo=1.04,bass=g=7,treble=g=3,acompressor=threshold=0.1:ratio=6:makeup=4,apad=pad_dur=0.7,aecho=0.8:0.7:90|190|330:0.4|0.25|0.15,alimiter=limit=0.95',f'/tmp/a.wav'],check=True)
    x,_=sf.read('/tmp/a.wav'); save(n,x)
def t(s): return np.arange(int(R*s))/R
def lp(x,k): return np.convolve(x,np.ones(k)/k,'same')
def sweep(f0,f1,s):
    f=f0*(f1/f0)**(t(s)/s); return np.sin(2*np.pi*np.cumsum(f)/R)
def noise(s): return rng.uniform(-1,1,len(t(s)))
def hit(s,f0,f1,thump,snap,k,dec): 
    x=t(s); return np.tanh(2.2*(thump*sweep(f0,f1,s)*np.exp(-x*dec)+snap*lp(noise(s),k)*np.exp(-x*55)))
save('punch',hit(.22,190,60,1.0,1.6,4,20))
kick=hit(.34,150,42,1.3,1.2,9,13); w=lp(noise(.34),6)*np.exp(-((t(.34)-.03)/.02)**2); save('kick',kick+w*.8)
h=hit(.42,260,55,1.1,1.4,3,11)+0.5*np.sin(2*np.pi*410*t(.42))*np.exp(-t(.42)*18); save('head',h)
save('whoosh',lp(noise(.2),14)*np.sin(np.pi*t(.2)/.2)**2,0.5)
save('ding',sum(np.sin(2*np.pi*f*t(1.1))*np.exp(-t(1.1)*3.5)/i for i,f in enumerate([880,1760,2637],1)),0.6)
cheer=lp(noise(2.4),5)-lp(noise(2.4),60); cheer*=np.minimum(1,t(2.4)*4)*np.minimum(1,(2.4-t(2.4))*1.5)*(1+0.35*np.sin(2*np.pi*7*t(2.4))+0.2*np.sin(2*np.pi*3.1*t(2.4)))
for i in range(14):
    a=int(rng.uniform(0,1.8)*R); s=.35; y=sweep(rng.uniform(450,900),rng.uniform(700,1200),s)*np.sin(np.pi*t(s)/s); cheer[a:a+len(y)]+=y*0.12
save('cheer',cheer,0.6)
def formants(src,fs):
    F=np.fft.rfft(src); f=np.fft.rfftfreq(len(src),1/R); H=sum(g/(1+((f-c)/bw)**2) for c,bw,g in fs); return np.fft.irfft(F*H,len(src))
def sob(dur,p0,p1,p2):
    x=t(dur); u=x/dur
    f=np.interp(u,[0,.18,1],[p0,p1,p2])*(1+0.045*np.sin(2*np.pi*6.5*x)+0.012*lp(noise(dur),200)*8)
    ph=np.cumsum(f)/R; src=sum(np.sin(2*np.pi*k*ph)/k**1.1 for k in range(1,18))+0.25*noise(dur)
    y=formants(src,[(850,110,1.0),(1500,160,0.6),(2900,250,0.3)])
    return y/np.max(np.abs(y))*np.minimum(1,u*9)*np.minimum(1,(1-u)*4)
def sniff(): s=.16; return (noise(s)-lp(noise(s),8))*np.sin(np.pi*t(s)/s)*0.18
for n,p in [('cry_amina',1.15),('cry_hassam',0.86)]:
    gap=lambda s: np.zeros(int(R*s))
    save(n,np.concatenate([sob(.75,330*p,470*p,300*p),sniff(),gap(.08),sob(.28,360*p,410*p,330*p),gap(.07),sob(.26,350*p,395*p,310*p),gap(.06),sniff(),gap(.1),sob(1.1,340*p,500*p,250*p)]),0.8)
data={}
for w in sorted(glob.glob(out+'/*.wav')):
    m=w[:-3]+'mp3'; subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-ac','1','-b:a','64k',m],check=True)
    data[os.path.basename(m)[:-4]]=base64.b64encode(open(m,'rb').read()).decode()
open('/home/claude/plush/assets/sounds.js','w').write('var SND='+json.dumps(data)+';')
print(len(data), os.path.getsize('/home/claude/plush/assets/sounds.js'))
