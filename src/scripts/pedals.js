import {$,still,T,rnd,hex,B,save,load,turn,L,shade,seg,pluck,reseed,pedal} from './common.js';
import {setPower} from './player.js';

// vp/vn: forward voltage for each half of the wave. n: how sharp the corner is.
const D=[
 {t:'2 red LEDs',vp:1.7,vn:1.7,n:8,c:'#ff3b2a'},{t:'2 silicon',vp:.6,vn:.6,n:5,c:'#ffa51f'},{t:'2 Schottky',vp:.25,vn:.25,n:5,c:'#bfe4ff'},
 {t:'2 germanium',vp:.3,vn:.3,n:1.6,c:'#ffe9b8'},{t:'Silicon + LED',vp:.6,vn:1.7,n:6,c:'#ffa51f',d:'#ff3b2a'},{t:'Booster',boost:1,vp:4.5,vn:4.5,n:12,c:'#7dffe6'}];
const clip=(x,d)=>{const v=x<0?d.vn:d.vp;return x/Math.pow(1+Math.pow(Math.abs(x)/v,d.n),1/d.n)};
const makeup=d=>.35*Math.pow(Math.max(d.vp,d.vn),-.6);
console.assert(D.every(d=>clip(50,d)<=d.vp+1e-9&&clip(-50,d)>=-d.vn-1e-9),'clip exceeds diode voltage');
const st={dist:.62,filt:.14,vol:.55,sw:Math.min(5,Math.max(0,+load('diode')||0)),on:true},CLEAN={vp:4.5,vn:4.5,n:12,c:'#8d8d86'},plum=shade(pedal);
const now=()=>st.on?D[st.sw]:CLEAN;
// The boost setting has far less gain, so it stays mostly clean.
const drive=()=>st.on?Math.pow(10,st.dist*(now().boost?1.6:2.7)):1;
function pedalArt(){const x=new ImageData(240,180),o=x.data,d=now(),dist=st.on?st.dist:0,g=1+dist*3.2*(d.boost?.4:1),vm=Math.min(1.7,Math.max(d.vp,d.vn)),c1=hex(d.c),c2=hex(d.d||d.c);
 // The picture goes through the same clipping curve as the sound, then gets dithered.
 for(let n=0;n<43200;n++){const X=n%240,Y=n/240|0,u=clip((plum[n]+(Math.random()-.5)*dist*.16-.45)*g*1.7,d)/vm*.5+.5,k=plum[n]>.05&&u-.03>(B[(Y&3)*4+(X&3)]+.5)/16,c=Y<90?c1:c2;o[n*4]=k?c[0]:5;o[n*4+1]=k?c[1]:4;o[n*4+2]=k?c[2]:4;o[n*4+3]=255}
 $('part').getContext('2d').putImageData(x,0,0);$('part').style.filter=st.on?`blur(${(Math.max(0,st.filt-.2)*2+(st.sw==3?.7:0)).toFixed(2)}px)`:''}

// Sound: clean riff -> gain -> diodes -> filter -> volume
const RIFF=[40,40,40,43,43,45,45,45, 40,40,40,47,47,45,43,43, 40,40,40,43,43,45,45,45, 48,48,48,47,47,45,43,42];
let ac,N,src,buf=new Float32Array(2048);
function curve(d){return Float32Array.from({length:8193},(_,i)=>clip((i/4096-1)*4.5,d))}
function chain(){ac=new AudioContext();const w=pluck(ac.sampleRate,RIFF,[0,7,12],60/172/2,1.02,s=>s%8==1||s%8==2),b=ac.createBuffer(1,w.length,ac.sampleRate);b.copyToChannel(w,0);const bq=(t,f)=>{const n=ac.createBiquadFilter();n.type=t;n.frequency.value=f;return n};
 N={b,hp:bq('highpass',110),g:ac.createGain(),slew:bq('lowpass',9000),ws:ac.createWaveShaper(),dc:bq('highpass',30),lp:bq('lowpass',3000),v:ac.createGain(),an:ac.createAnalyser(),cab:bq('lowpass',5200)};N.ws.oversample='4x';N.an.fftSize=2048;
 N.hp.connect(N.g).connect(N.slew).connect(N.ws);N.ws.connect(N.an);N.ws.connect(N.dc).connect(N.lp).connect(N.cab).connect(N.v).connect(ac.destination)}
function sound(){if(!N)return;const d=now(),t=ac.currentTime,to=(p,v)=>p.setTargetAtTime(v,t,.02);to(N.g.gain,drive()/4.5);to(N.slew.frequency,st.on?16000-st.dist*11000:16000);if(N.d!=d)N.ws.curve=curve(N.d=d);
 // RAT filter values: 1.5k + 100k pot into 3.3nF, so turning it up makes it darker.
 to(N.lp.frequency,st.on?Math.min(18000,1/(T*(1500+100000*st.filt)*3.3e-9)):18000);to(N.v.gain,st.on?(d.boost?Math.min(.14,.5*Math.pow(st.vol,1.5)):makeup(d)*Math.pow(st.vol,1.5)):.5)}
function scope(){const c=$('scope');if(!c)return;const w=c.width=c.clientWidth*devicePixelRatio,h=c.height=c.clientHeight*devicePixelRatio,x=c.getContext('2d'),d=now(),amp=h*.44/Math.pow(4.5,.4)*Math.pow(Math.max(d.vp,d.vn),-.6),live=src&&!still;if(!w)return;
 x.setLineDash([6,8]);for(const v of[d.vp,-d.vn])L(x,'#ffffff55',devicePixelRatio,[0,h/2-v*amp],[w,h/2-v*amp]);x.setLineDash([]);let s=0;if(live){N.an.getFloatTimeDomainData(buf);while(s<900&&!(buf[s]<0&&buf[s+1]>=0))s++}
 const g=x.createLinearGradient(0,0,0,h);g.addColorStop(.5,d.c);g.addColorStop(.5,d.d||d.c);const pts=[];for(let i=0;i<=400;i++){const v=live?buf[s+Math.round(i*2.6)]||0:clip(Math.sin(i/400*T*3)*.35*drive()*.6,d);pts.push([i/400*w,h/2-Math.max(-4.5,Math.min(4.5,v))*amp])}
 x.shadowColor=d.c;x.shadowBlur=10*st.vol*devicePixelRatio;x.lineJoin='round';L(x,g,2.6*devicePixelRatio,...pts);if(live)requestAnimationFrame(scope)}
function stop(){if(src){src.stop();src=null;$('play').textContent='Play riff';$('play').setAttribute('aria-pressed',false);scope()}}
function set(){const d=now(),r=document.documentElement.style;r.setProperty('--m1',d.c);r.setProperty('--m2',d.d||d.c);$('pedals').style.setProperty('--on',d.c);
 for(const k of['dist','filt','vol']){$(k).value=st[k]*100;turn($(k),st[k])}$('sw').value=st.sw;$('sw').previousElementSibling.style.setProperty('--r',st.sw*40-100+'deg');$('sw').setAttribute('aria-valuetext',D[st.sw].t);
 [...$('pos').children].forEach((b,i)=>b.setAttribute('aria-pressed',i==st.sw));$('led').classList.toggle('on',st.on);$('stomp').setAttribute('aria-pressed',st.on);sound();pedalArt();if(!src||still)scope()}
const pick=i=>{st.sw=i;save('diode',i);set()};

// Worn paint: chips down to primer and wood, clustered on the edges and corners
function wear(){const c=$('wear'),w=c.width=c.clientWidth,h=c.height=c.clientHeight,x=c.getContext('2d');if(!w)return;reseed(11);const blob=(X,Y,r,f)=>{x.fillStyle=f;x.beginPath();for(let i=0;i<13;i++){const a=i/13*T,q=r*(.55+rnd()*.7);x.lineTo(X+Math.cos(a)*q*1.5,Y+Math.sin(a)*q)}x.fill()};
 const flake=(e,t,len,dep)=>{const pts=[[0,-9]];for(let i=0;i<=16;i++)pts.push([i/16*len,dep*Math.sin(i/16*Math.PI)*(.45+rnd()*.75)]);pts.push([len,-9]);const at=(u,v)=>e==0?[t*w+u,v]:e==1?[t*w+u,h-v]:e==2?[v,t*h+u]:[w-v,t*h+u];
  for(const[f,g]of[['#0007',2.5],['#d9cdb4',0],['#b98a55',-3.5]]){x.fillStyle=f;x.beginPath();pts.forEach(([u,v])=>x.lineTo(...at(u,v<0?v:Math.max(-2,v+g))));x.fill()}};
 for(let i=0;i<(w+h)/75;i++){const e=i%4;flake(e,rnd()*1.05-.05,50+rnd()*230,5+rnd()*rnd()*24)}
 for(const e of[0,1])for(const t of[-.02,.93])flake(e,t,w*.1,34);
 for(let i=0;i<(w+h)/40;i++){const e=rnd()*4|0,o=rnd()*30,t=rnd();blob(e<2?t*w:e==2?o:w-o,e<2?(e?h-o:o):t*h,1+rnd()*2.6,'#d9cdb4')}
 for(let i=0;i<40;i++)L(x,'#0005',1,[rnd()*w,rnd()*h],[rnd()*w,rnd()*h].map((v,j)=>v*.02+(j?h:w)*rnd()))}

let ro;
document.addEventListener('astro:page-load',()=>{if(!$('pedals'))return;setPower(false);
 $('play').onclick=()=>{if(src)return stop();if(!ac)chain();ac.resume();src=ac.createBufferSource();src.buffer=N.b;src.loop=true;src.connect(N.hp);sound();src.start();$('play').textContent='Stop';$('play').setAttribute('aria-pressed',true);scope()};
 $('pos').innerHTML=D.map((d,i)=>`<button data-i="${i}" style="--c:${d.c};--d:${d.d||d.c}">${d.t}</button>`).join('');
 $('pos').onclick=e=>{const b=e.target.closest('button');if(b)pick(+b.dataset.i)};$('sw').oninput=()=>pick(+$('sw').value);
 for(const k of['dist','filt','vol'])$(k).oninput=()=>{st[k]=$(k).value/100;set()};
 $('stomp').onclick=()=>{st.on=!st.on;set()};
 seg($('pname'),$('pname').dataset.text,12);
 set();ro=new ResizeObserver(()=>{wear();if(!src)scope()});ro.observe($('pedals'))});
document.addEventListener('astro:before-swap',()=>{if(!$('pedals'))return;stop();ro.disconnect()});
