import {$,still,T,save,load,turn,L,pluck} from './common.js';
import {setPower} from './player.js';

// vp/vn: forward voltage for each half of the wave. n: how sharp the corner is.
const D=[
 {t:'2 red LEDs',vp:1.7,vn:1.7,n:8,say:'Two red LEDs. Loud and open, with lots of crunch.'},
 {t:'2 silicon',vp:.6,vn:.6,n:5,say:'Two silicon diodes. The classic RAT sound.'},
 {t:'2 Schottky',vp:.25,vn:.25,n:5,say:'Two Schottky diodes. They clip almost right away, so it gets thick and squashed.'},
 {t:'2 germanium',vp:.3,vn:.3,n:1.6,say:'Two germanium diodes. Soft corners, a bit fuzzy.'},
 {t:'Silicon + LED',vp:.6,vn:1.7,n:6,say:'One silicon, one red LED. Each half of the wave clips differently.'},
 {t:'Booster',boost:1,vp:4.5,vn:4.5,n:12,say:'No diodes at all. It just gets louder.'}];
const clip=(x,d)=>{const v=x<0?d.vn:d.vp;return x/Math.pow(1+Math.pow(Math.abs(x)/v,d.n),1/d.n)};
const makeup=d=>.35*Math.pow(Math.max(d.vp,d.vn),-.6);
console.assert(D.every(d=>clip(50,d)<=d.vp+1e-9&&clip(-50,d)>=-d.vn-1e-9),'clip exceeds diode voltage');
const st={dist:.62,filt:.14,vol:.55,sw:Math.min(5,Math.max(0,+load('diode')||0)),on:false},CLEAN={vp:4.5,vn:4.5,n:12};
const now=()=>st.on?D[st.sw]:CLEAN;
// The boost setting has far less gain, so it stays mostly clean.
const drive=()=>st.on?Math.pow(10,st.dist*(now().boost?1.6:2.7)):1;
// RAT filter values: 1.5k + 100k pot into 3.3nF, so turning it up makes it darker.
const cutoff=()=>st.on?Math.min(18000,1/(T*(1500+100000*st.filt)*3.3e-9)):18000;

// Sound: clean riff -> gain -> diodes -> filter -> volume. The scope listens after the filter.
const RIFF=[40,40,40,43,43,45,45,45, 40,40,40,47,47,45,43,43, 40,40,40,43,43,45,45,45, 48,48,48,47,47,45,43,42];
let ac,N,src,raf,lv=0,lo=9,hi=0,buf=new Float32Array(2048);
function curve(d){return Float32Array.from({length:8193},(_,i)=>clip((i/4096-1)*4.5,d))}
function chain(){ac=new AudioContext();const w=pluck(ac.sampleRate,RIFF,[0,7,12],60/172/2,1.02,s=>s%8==1||s%8==2),b=ac.createBuffer(1,w.length,ac.sampleRate);b.copyToChannel(w,0);const bq=(t,f)=>{const n=ac.createBiquadFilter();n.type=t;n.frequency.value=f;return n};
 N={b,hp:bq('highpass',110),g:ac.createGain(),slew:bq('lowpass',9000),ws:ac.createWaveShaper(),dc:bq('highpass',30),lp:bq('lowpass',3000),v:ac.createGain(),see:bq('lowpass',3000),an:ac.createAnalyser(),cab:bq('lowpass',5200)};N.ws.oversample='4x';N.an.fftSize=2048;
 // The scope has its own filter, before the DC block, so an uneven wave still lines up with the diode voltages.
 N.hp.connect(N.g).connect(N.slew).connect(N.ws);N.ws.connect(N.see).connect(N.an);N.ws.connect(N.dc).connect(N.lp).connect(N.cab).connect(N.v).connect(ac.destination)}
function sound(){if(!N)return;const d=now(),t=ac.currentTime,to=(p,v)=>p.setTargetAtTime(v,t,.02);to(N.g.gain,drive()/4.5);to(N.slew.frequency,st.on?16000-st.dist*11000:16000);if(N.d!=d)N.ws.curve=curve(N.d=d);
 to(N.lp.frequency,cutoff());to(N.see.frequency,cutoff());to(N.v.gain,st.on?(d.boost?Math.min(.14,.5*Math.pow(st.vol,1.5)):makeup(d)*Math.pow(st.vol,1.5)):.5)}

function scope(){const c=$('scope');if(!c)return;const dpr=devicePixelRatio,w=Math.round(c.clientWidth*dpr),x=c.getContext('2d'),d=now(),live=src&&!still,mid=w/2;if(!w)return;if(c.width!=w)c.width=c.height=w;
 // Volts to pixels. Each diode gets its own range so all six fill the screen; volume scales it.
 const amp=st.on?w*.33/Math.pow(4.5,.4)*Math.pow(Math.max(d.vp,d.vn),-.6)*(.35+.75*st.vol):w*.5,pts=[];
 // The old trace fades instead of vanishing, like phosphor.
 x.fillStyle=live?'#04110ab0':'#04110a';x.fillRect(0,0,w,w);
 if(st.on){x.setLineDash([5*dpr,7*dpr]);for(const v of[d.vp,-d.vn])L(x,'#b7ffcf66',dpr,[0,mid-v*amp],[w,mid-v*amp]);x.setLineDash([])}
 if(live){N.an.getFloatTimeDomainData(buf);let s=0,a=0;while(s<900&&!(buf[s]<0&&buf[s+1]>=0))s++;for(let i=0;i<=400;i++){const v=buf[s+Math.round(i*.75)]||0;a+=Math.abs(v)/400;pts.push([i/400*w,mid-v*amp])}
  // Distortion squashes the level, so the eye follows it between its own recent low and high.
  hi=Math.max(a,hi-(hi-lo)*.025);lo=Math.min(a,lo+(hi-lo)*.025);lv+=((a-lo)/(hi-lo+1e-3)-lv)*.3}
 else{lv=0;const a=1-Math.exp(-T*cutoff()/53000);for(let i=-400,y=0;i<=400;i++){y+=(clip(Math.sin(i/400*T*3)*(st.on?.21*drive():.3),d)-y)*a;if(i>=0)pts.push([i/400*w,mid-y*amp])}}
 $('six').style.setProperty('--lv',lv.toFixed(2));
 x.lineJoin='round';x.shadowColor='#2bff7a';x.shadowBlur=9*dpr;L(x,'#7dffa8',2.4*dpr,...pts);x.shadowBlur=0;cancelAnimationFrame(raf);if(live)raf=requestAnimationFrame(scope)}

const label=(t,on)=>{const b=$('play');b.lastElementChild.textContent=t;b.setAttribute('aria-pressed',on);b.querySelector('path').setAttribute('d',on?'M5 5h14v14H5z':'M6 4l14 8-14 8z')};
function stop(){if(src){src.stop();src=null;label('Play riff',false);scope()}}
function set(){const d=D[st.sw];hi=0;lo=9; // new sound, new range
 for(const k of['dist','filt','vol']){$(k).value=st[k]*100;turn($(k),st[k])}
 $('sw').value=st.sw;$('sw').previousElementSibling.style.setProperty('--r',st.sw*40-100+'deg');$('sw').setAttribute('aria-valuetext',d.t);
 [...$('pos').children].forEach((b,i)=>b.setAttribute('aria-pressed',i==st.sw));
 $('six').classList.toggle('off',!st.on);$('stomp').setAttribute('aria-pressed',st.on);$('mode').textContent=st.on?d.t:'Bypass';
 const say=st.on?d.say:"It's off. Step on the silver switch.";if($('note').textContent!=say)$('note').textContent=say;sound();if(!src||still)scope()}
const pick=i=>{st.sw=i;save('diode',i);set()};

// The cable hangs from the output jack to the scope, wherever the layout puts them.
function cable(){const s=$('pedals').getBoundingClientRect(),at=e=>{const r=e.getBoundingClientRect();return[r.x+r.width/2-s.x,r.y+r.height/2-s.y]},[a,b]=at($('out')),[p,q]=at($('bnc')),six=$('six').getBoundingClientRect(),right=six.right-s.x,top=six.y-s.y;
 const d=p>right?`M${a} ${b}C${a} ${top-70} ${a+90} ${top-44} ${(a+right)/2} ${top-42}S${right+26} ${top-50} ${right+26} ${top+60}S${p-90} ${q} ${p} ${q}`:`M${a} ${b}C${a} ${b-70} ${p} ${q+70} ${p} ${q}`;
 for(const e of $('cable').children)e.setAttribute('d',d)}

let ro;
document.addEventListener('astro:page-load',()=>{if(!$('pedals'))return;setPower(false);
 $('play').onclick=()=>{if(src)return stop();if(!ac)chain();ac.resume();src=ac.createBufferSource();src.buffer=N.b;src.loop=true;src.connect(N.hp);sound();src.start();label('Stop',true);scope()};
 $('pos').onclick=e=>{const b=e.target.closest('button');if(b)pick(+b.dataset.i)};$('sw').oninput=()=>pick(+$('sw').value);
 for(const k of['dist','filt','vol'])$(k).oninput=()=>{st[k]=$(k).value/100;set()};
 $('stomp').onclick=()=>{st.on=!st.on;set()};
 set();ro=new ResizeObserver(()=>{cable();if(!src)scope()});ro.observe($('pedals'));ro.observe($('six'))});
document.addEventListener('astro:before-swap',()=>{if(!$('pedals'))return;stop();ro.disconnect()});
