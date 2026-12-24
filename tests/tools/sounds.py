"""Mixes the engine start and stop, tyre scrub, bush and impact sounds in audio/ from CC0 recordings (audio/CREDITS.txt).
Needs numpy and ffmpeg:  npm pack game-sound-effects && tar xzf game-sound-effects-*.tgz && python3 tests/tools/sounds.py package/public/sounds"""
import subprocess, sys, numpy as np
SRC, R, rng = sys.argv[1], 44100, np.random.default_rng(7)

def load(n, rate=1.):  # rate below 1 plays slower and lower
    x = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',n if n.startswith('audio/') else f'{SRC}/{n}.mp3','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    return np.interp(np.arange(0,len(x)-1,rate),np.arange(len(x)),x)
def band(x, lo=0, hi=20000):  # soft band-pass
    f=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(np.fft.rfft(x)/np.sqrt(1+(lo/np.maximum(f,1e-3))**6)/np.sqrt(1+(f/hi)**6),len(x))
def mix(sec, *parts):  # (sound, seconds, gain)
    o=np.zeros(int(sec*R))
    for x,t,g in parts: i=int(t*R); n=min(len(x),len(o)-i); o[i:i+n]+=x[:n]*g
    return o
def fade(x, a=.002, b=.05):
    x=x.copy(); n,m=int(a*R),int(b*R); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m)**2; return x
def norm(x): return x/np.max(np.abs(x))
def save(n, x, rms=None):  # rms: loops are matched by loudness, with soft peaks
    x=x-np.mean(x); x=np.tanh(x/np.sqrt(np.mean(x**2))*rms)*.87 if rms else norm(x)*.87
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a','96k',f'audio/{n}.mp3'],input=x.astype(np.float32).tobytes(),check=True)
def grains(sec, src, count, size, rates, power=2.):  # seamless loop out of short pieces of recordings
    N=int(sec*R); o=np.zeros(N)
    for _ in range(count):
        s=src[rng.integers(len(src))]; n=int(rng.uniform(*size)*R); r=rng.uniform(*rates); m=int(n*r)+2
        if m>=len(s): m=len(s)-1; n=int((m-2)/r)
        i=rng.integers(len(s)-m); g=np.interp(np.arange(n)*r,np.arange(m),s[i:i+m])*np.hanning(n)*rng.random()**power
        np.add.at(o,(rng.integers(N)+np.arange(n))%N,g)
    return o
def loop(n, x, rms): save(n,np.tile(x,2)[:len(x)+int(.35*R)],rms)  # the game loops .15 .. .15+length
def noise(sec): return rng.standard_normal(int(sec*R))
I=lambda n,k,r=1.: norm(load(f'impact-sounds/{n}_00{k}',r))
O=lambda n,r=1.: norm(load(f'opengameart/{n}',r))

# starter: solenoid clack, then a geared motor that labours at every compression stroke
T=.95; t=np.arange(int(T*R))/R; stroke=8.5*t+.9*t*t; load_=.5+.5*np.cos(2*np.pi*stroke); speed=(1-.16*load_)*np.minimum(1,t/.07)
ph=2*np.pi*np.cumsum(speed)/R; whine=sum(a*np.sin(ph*f+p) for f,a,p in [(172,.5,0),(344,.42,1),(516,.30,2),(1032,.26,.5),(1548,.15,1.7),(2064,.09,.3)])*(1+.10*band(noise(T),0,300)*3)
chuff=band(noise(T),70,520)*load_**3*3.2+np.sin(2*np.pi*62*t)*load_**2*.8; grit=band(noise(T),1500,6000)*(.3+.7*(np.sin(ph*43)>.3))*.5
env=np.minimum(1,t/.02)*np.minimum(1,(T-t)/.10); crank=np.tanh((whine*(.55+.45*(1-load_))+chuff+grit)*.8)*env
save('start',mix(1.15,(I('impactMetal_light',1,.8),0,.55),(I('impactGeneric_light',2,.7),.004,.5),(crank,.045,.62),(I('impactMetal_light',3,.7),.96,.22)))
# stop: the last slow strokes shake the car, then hot metal ticks
last=[(fade(band(I('impactSoft_heavy',k%5,.75),30,900),.004,.1),a,g) for k,(a,g) in enumerate([(.0,.55),(.13,.7),(.29,.85),(.50,1.)])]
ticks=[(I('impactMetal_light',k%5,1.9+.15*k),a,g) for k,(a,g) in enumerate([(.95,.10),(1.32,.07),(1.52,.09),(2.1,.05)])]
save('stop',mix(2.5,*last,(I('impactMetal_medium',2,.6),.53,.20),(I('impactGeneric_light',1,.6),.51,.35),*ticks))
# tyres turned on the spot: sand and grit ground under a pressed tread, with rubber creaking low down
snow=[I('footstep_snow',k) for k in range(5)]; grass=[I('footstep_grass',k) for k in range(5)]; gravel=[load('audio/gravel.mp3')]
S=4.; rub=grains(S,snow,520,(.05,.22),(.45,.85))+.8*band(grains(S,grass,260,(.04,.16),(.5,.9)),200,9000)+.55*grains(S,gravel,240,(.02,.09),(.6,1.1),3.)
loop('scrub',band(rub,110,6500),.24)
# leaves and thin branches dragged along the body
leaf=[O(f'leaves-{k}') for k in range(1,6)]; twig=[O('twig_snap-1'),O('twig_snap-2')]
S=5.; loop('brush',band(grains(S,leaf,420,(.12,.45),(.75,1.25)),260,12000)+.5*grains(S,twig,70,(.03,.12),(.6,1.3),3.),.22)
# branches breaking: every one starts at the crack itself
def crack(x, back=.012): i=max(0,int(np.argmax(np.abs(x)>.55)-back*R)); return x[i:]
for k,(a,b,c) in enumerate([(twig[0],leaf[0],.62),(twig[1],leaf[2],.55),(crack(O('wood_chop-4')),leaf[4],.8),(twig[0],leaf[1],.45)],1):
    c1=crack(np.interp(np.arange(0,len(a)-1,c),np.arange(len(a)),a)); c2=crack(twig[k%2]); save(f'twig{k}',fade(mix(.55,(c1,0,1),(c2,.05+.03*k,.55),(c2,.16+.02*k,.3),(b[int(.1*R):],0,.40)),.001,.2))
# stone: a pick on rock, a dull body blow and grit falling off
for k in range(1,4):
    save(f'stone{k}',fade(mix(.8,(I('impactMining',k,.72),0,.8),(I('impactSoft_heavy',k,.62),0,.8),(norm(load('audio/crash.mp3',.8+.12*k))[:int(.28*R)],.0,.28),(band(grains(.6,gravel,60,(.02,.06),(.7,1.2)),500),.07,.10)),.001,.3))
# tree: a hollow trunk, cracking bark and leaves shaken from the crown
for k in range(1,4):
    save(f'tree{k}',fade(mix(1.1,(I('impactWood_heavy',k,.62),0,1.),(I('impactPlank_medium',k,.72),.003,.8),(O(f'wood_chop-{k+1}',.7),0,.45),(crack(twig[k%2]),.05,.30),(band(leaf[[0,2,4][k-1]],500),.10,.30)),.001,.35))
# bodywork: bent sheet metal under a hard blow
for k in (1,2): save(f'metal{k}',fade(mix(1.2,(O(f'car_crash-{k}',.92),0,1.),(I('impactPlate_heavy',k,.7),0,.6),(I('impactTin_medium',k,.7),.01,.35)),.001,.3))
# suspension after a jump: tyre and bump stop thud, oil hissing through the damper, the spring groaning on the way in and out
G=lambda k,r: norm(load(f'rpg-audio/creak{k}',r))
for k in range(1,4):
    t=np.arange(int(.5*R))/R; hiss=norm(band(noise(.5),700,4200))*(np.exp(-t/.05)*np.minimum(1,t/.012)+.45*np.exp(-((t-.24)/.06)**2)); groan=band(G(k,.62+.06*k),90,2600)[:int(.5*R)]
    thump=np.sin(2*np.pi*(46*t+22*.06*(1-np.exp(-t/.06))))*np.exp(-t/.07)
    save(f'susp{k}',fade(mix(.75,(thump,0,.9),(I('impactSoft_heavy',k,.6),0,.7),(I('impactPunch_heavy',k,.6),.012,.45),(hiss,.01,.42),(fade(groan,.02,.2),.05,.40)),.001,.25))
# loose bodywork that shakes when the car comes down: panels, latches and a chain, dying away
for k in (1,2,3):
    hits=[(I('impactTin_medium' if j%2 else 'impactMetal_light',(k+j)%5,.7+.09*((j*k)%4)),.035+.062*j+.012*rng.random(),.75*.62**j) for j in range(6)]
    save(f'rattle{k}',fade(mix(.9,(I('impactPlate_medium',k,.62),.02,.7),*hits,(band(O(f'chain-{k}',.85),400),.05,.22)),.001,.35))
# reverse gear: straight-cut teeth sing at the mesh frequency (600 Hz here, the game follows the speed), uneven once per turn of either gear
S=4.; t=np.arange(int(S*R))/R; w=2*np.pi*t; jit=band(np.tile(noise(S),3),.2,14)[int(S*R):2*int(S*R)]; jit*=.25/np.std(jit); jit*=np.minimum(1,np.minimum(t,S-t)/.05)  # still at the seam
whirr=(1+.30*np.sin(w*30)+.16*np.sin(w*42.5+1))*sum(a*np.sin(w*600*f+.55*f*np.sin(w*30)+.3*f*np.sin(w*42.5)+f*jit+p) for f,a,p in [(.5,.22,0),(1,1.,.4),(2,.55,1.1),(3,.30,2.),(4,.15,.7),(5,.08,2.6)])
loop('reverse',whirr+.35*grains(S,[band(noise(1.),500,3500)],500,(.02,.05),(.8,1.2)),.24)
# a wheel driving into water: the slap on the surface, a sheet of spray thrown up, then drops raining back. Mostly above 1 kHz, where the engine does not cover it
W=[O(f'splash-{k}') for k in range(1,6)]; swim=O('swim-1'); flow=[O(f'water_flow-{k}') for k in (1,2,3)]; pour=[O('pour-1'),O('pour-2')]; bub=[O('bubbles-1'),O('bubbles-3'),O('bubbles-5')]
def spray(sec, a, tail): t=np.arange(int(sec*R))/R; return norm(band(noise(sec),900,7500))*np.minimum(1,t/a)*np.exp(-t/tail)*(1+.5*band(noise(sec),0,25)/.03).clip(.4,1.6)
def slap(f): t=np.arange(int(.22*R))/R; return norm(band(noise(.22),90,900)*np.exp(-t/.035))+.6*np.sin(2*np.pi*(f*t+f*.02*(1-np.exp(-t/.03))))*np.exp(-t/.05)
for k,(a,b,r) in enumerate([(1,4,.80),(4,0,.85),(1,2,.70)],1):
    save(f'splash{k}',fade(mix(1.25,(slap(95+12*k),0,.55),(crack(O(f'splash-{a+1}',r)),0,1.),(O(f'splash-{b+1}',r+.1),.05,.7),(spray(.9,.012,.16),.005,.50),(band(grains(.9,[swim,pour[0],W[0]],60,(.03,.12),(.8,1.4)),900),.22,.55)),.001,.45),.17)
# the whole body falling into deep water: a heavy low blow, a wall of water, air bubbling up
for k in (1,2):
    save(f'plunge{k}',fade(mix(2.1,(slap(48+6*k),0,1.1),(O('splash-3',.62+.08*k),0,1.),(O(f'splash-{[5,2][k-1]}',.6),.02,.8),(spray(1.4,.03,.32),.01,.55),(band(grains(1.5,bub,50,(.06,.2),(.5,.9)),120),.25,.35),(band(grains(1.5,[swim,pour[0],W[0]],90,(.03,.12),(.8,1.4)),900),.45,.55)),.001,.7),.19)
# wheels ploughing through water: torn splashes over a rushing stream, with gurgling below
S=5.; wade=norm(band(grains(S,W[:3]+[W[4],swim],330,(.06,.30),(.65,1.15)),500,12000))+.45*norm(band(grains(S,flow,150,(.25,.7),(.8,1.1)),250))+.30*norm(grains(S,bub+[pour[1]],130,(.06,.22),(.6,1.1)))
loop('wade',wade,.21)
# tyres rolling, one loop per kind of ground. sand: a soft even rush of grains; earth: dull thuds of the tread with crumbs of clay;
# grass: blades swishing and whipping the tyre; gravel: stones crunching and clicking under it
step=[I('footstep_concrete',k) for k in range(5)]; peb=[norm(load(f'audio/pebble{k}.mp3')) for k in (1,2,3)]; pick=[I('impactMining',k,1.5) for k in range(5)]; S=5.
loop('roll-sand',norm(band(grains(S,[noise(2.)],900,(.04,.18),(.8,1.2),1.),700,5200))+.55*norm(band(grains(S,snow,700,(.05,.20),(1.,1.7)),500,9000))+.22*norm(band(grains(S,snow,300,(.08,.25),(.4,.6)),90,500)),.20)
loop('roll-dirt',norm(band(grains(S,step+grass,420,(.05,.16),(.45,.8),1.5),110,1500))+.50*norm(band(grains(S,step+snow,620,(.02,.07),(.9,1.6),2.5),1100,6000))+.25*norm(band(grains(S,[noise(2.)],500,(.05,.2),(.8,1.2)),300,3000)),.21)
loop('roll-grass',norm(band(grains(S,grass+leaf,560,(.06,.24),(1.,1.7),1.6),1300,12000))+.35*norm(band(grains(S,grass,300,(.05,.18),(.6,.9)),200,1600)),.20)
loop('roll-gravel',norm(band(grains(S,step+peb+gravel,1100,(.012,.05),(.8,1.6),2.5),500,9000))+.55*norm(band(grains(S,peb+pick,380,(.008,.03),(.7,1.5),3.),1200,11000))+.45*norm(band(grains(S,gravel+snow,420,(.03,.10),(.6,1.)),180,2500)),.21)
