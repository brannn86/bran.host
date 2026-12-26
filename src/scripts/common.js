const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion:reduce)').matches,T=Math.PI*2;
let seed=7;const reseed=(n=seed)=>seed=n;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}},load=k=>{try{return localStorage.getItem(k)}catch{}};
const ink=()=>document.documentElement.dataset.ink=='purple';
const turn=(el,v)=>el.previousElementSibling.style.setProperty('--r',v*270-135+'deg');

// Drawings, greyscale on a 400x300 stage
const R=(c,f,x,y,w,h,r=0)=>{c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()},O=(c,f,x,y,r)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,T);c.fill()},L=(c,s,w,...p)=>{c.strokeStyle=s;c.lineWidth=w;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()};
function knob(c,x,y,r,a){O(c,'#111',x,y,r+3);O(c,'#ddd',x,y,r);O(c,'#888',x,y,r*.62);L(c,'#000',4,[x,y],[x+Math.cos(a)*r,y+Math.sin(a)*r])}
function tonebox(c){L(c,'#ccc',5,[310,70],[372,4]);O(c,'#fff',372,6,7);R(c,'#777',46,64,308,196,14);R(c,'#555',46,236,308,24,10);R(c,'#111',68,86,128,92,4);R(c,'#eee',76,94,112,76);for(let i=0;i<9;i++)R(c,'#222',84+i*11,160-Math.abs(Math.sin(i*1.3))*52,7,Math.abs(Math.sin(i*1.3))*52);
 for(let y=0;y<4;y++)for(let x=0;x<4;x++)R(c,x==3?'#444':'#e8e8e8',224+x*29,86+y*29,23,23,3);for(let i=0;i<24;i++)O(c,'#1a1a1a',78+i%8*15,193+(i>>3)*14,4);O(c,'#fff',246,220,11);O(c,'#333',288,220,11)}
function pedal(c){R(c,'#2c2c2c',108,14,184,272,14);R(c,'#606060',114,18,172,262,12);R(c,'#111',86,92,24,34,4);R(c,'#111',290,92,24,34,4);knob(c,152,62,21,-2.3);knob(c,200,62,21,-1.2);knob(c,248,62,21,-.4);knob(c,200,124,18,-1.6);for(let i=0;i<6;i++){const a=-2.7+i*.44;O(c,'#fff',200+Math.cos(a)*32,124+Math.sin(a)*32,3.4)}
 R(c,'#f2f2f2',126,160,148,38);c.fillStyle='#000';c.font='900 30px Impact,sans-serif';c.textAlign='center';c.fillText('SIX WAY',200,190);O(c,'#fff',200,212,6);O(c,'#222',200,250,24);O(c,'#eee',200,248,19);O(c,'#999',200,248,11)}
function amp(c){R(c,'#222',150,18,100,26,10);R(c,'#000',164,28,72,20,6);R(c,'#8a8a8a',70,40,260,232,12);R(c,'#ddd',84,54,232,36,3);for(let i=0;i<5;i++)knob(c,112+i*36,72,11,-2+i*.6);O(c,'#f33',296,72,6);R(c,'#2e2e2e',84,100,232,158,4);O(c,'#777',200,180,72);O(c,'#444',200,180,60);O(c,'#a0a0a0',200,180,26);c.globalAlpha=.55;for(let i=0;i<30;i++)L(c,'#111',2,[84+i*8,100],[84+i*8,258]);c.globalAlpha=1;R(c,'#111',90,272,30,12);R(c,'#111',280,272,30,12)}
function clipper(c){for(let i=0;i<46;i++){const h=14+Math.abs(Math.sin(i*.55)*Math.sin(i*.17+1))*190,on=i>15&&i<30;R(c,on?'#fff':'#5a5a5a',12+i*8.2,150-h/2,5,h,2)}L(c,'#fff',6,[134,34],[116,34],[116,266],[134,266]);L(c,'#fff',6,[242,34],[260,34],[260,266],[242,266]);
 c.save();c.translate(300,214);c.rotate(-.5);L(c,'#eee',9,[-70,-16],[26,14]);L(c,'#aaa',9,[-70,18],[26,-14]);c.strokeStyle='#ddd';c.lineWidth=8;for(const y of[-26,26]){c.beginPath();c.arc(44,y,19,0,T);c.stroke()}c.restore()}
function life(c){O(c,'#999',318,64,30);c.fillStyle='#3a3a3a';c.beginPath();c.ellipse(200,300,280,62,0,0,T);c.fill();c.fillStyle='#b5b5b5';c.beginPath();c.moveTo(110,258);c.lineTo(110,130);c.arc(180,130,70,Math.PI,0);c.lineTo(250,258);c.fill();c.fillStyle='#111';c.textAlign='center';c.font='900 42px Impact,sans-serif';c.fillText('RIP',180,152);c.font='900 19px Impact,sans-serif';c.fillText('CONTINUE?',180,186);
 L(c,'#fff',6,[296,262],[296,206]);c.fillStyle='#fff';for(const s of[1,-1]){c.beginPath();c.moveTo(296,212);c.quadraticCurveTo(296+s*10,176,296+s*42,176);c.quadraticCurveTo(296+s*38,210,296,212);c.fill()}}
// Brightness map of a drawing, 240x180, ready for dithering
function shade(draw){const k=document.createElement('canvas');k.width=240;k.height=180;const c=k.getContext('2d',{willReadFrequently:true});c.fillStyle='#060606';c.fillRect(0,0,240,180);c.scale(.6,.6);draw(c);const d=c.getImageData(0,0,240,180).data;return Float32Array.from({length:43200},(_,n)=>(d[n*4]*.3+d[n*4+1]*.59+d[n*4+2]*.11)/255)}

// 14-segment display
const S=[[2,1,10,1],[11,2,11,9],[11,11,11,18],[2,19,10,19],[1,11,1,18],[1,2,1,9],[2,10,5.4,10],[6.6,10,10,10],[2.3,2.6,5,8.6],[6,2.4,6,9],[9.7,2.6,7,8.6],[5,11.4,2.3,17.4],[6,11,6,17.6],[7,11.4,9.7,17.4]];
const G={0:0x3f,1:6,2:0xdb,3:0xcf,4:0xe6,5:0xed,6:0xfd,7:7,8:0xff,9:0xef,A:0xf7,B:0x128f,C:0x39,D:0x120f,E:0xf9,F:0x71,G:0xbd,H:0xf6,I:0x1209,J:0x1e,K:0x2470,L:0x38,M:0x536,N:0x2136,O:0x3f,P:0xf3,Q:0x203f,R:0x20f3,S:0xed,T:0x1201,U:0x3e,V:0xc30,W:0x2836,X:0x2d00,Y:0x1500,Z:0xc09};
function seg(el,txt,n){const ch=[];for(const k of txt.toUpperCase())k=='.'?ch[ch.length-1][1]=1:ch.push([k,0]);while(ch.length<n)ch.push([' ',0]);let o='',l='';
 ch.forEach(([k,d],i)=>{S.forEach(([a,b,c,e],s)=>{const q=`M${a+i*15} ${b}L${c+i*15} ${e}`;(G[k]||0)>>s&1?l+=q:o+=q});if(d)l+=`M${12.6+i*15} 19h1.6`});
 el.innerHTML=`<svg class="seg" viewBox="-1 -1 ${n*15+1} 22" role="img" aria-label="${txt}" fill="none" stroke-width="1.6"><g transform="skewX(-5) translate(1.6)"><path class="o" d="${o}"/><path class="l" d="${l}"/></g></svg>`}
// 7-segment display: digits, '-', '.' and ':'
const HB='l1.2-1.2h5.7l1.2 1.2-1.2 1.2h-5.7z',VB='l1.2 1.2v5.9l-1.2 1.2-1.2-1.2v-5.9z',S7=[[1.45,1.2,HB],[9.8,1.45,VB],[9.8,10.25,VB],[1.45,18.8,HB],[1.2,10.25,VB],[1.2,1.45,VB],[1.45,10,HB]];
const G7={0:0x3f,1:6,2:0x5b,3:0x4f,4:0x66,5:0x6d,6:0x7d,7:7,8:0x7f,9:0x6f,'-':0x40};
function seg7(el,txt,n){let w=0,o='',l='';for(const k of txt.padStart(n)){if(k=='.'||k==':'){for(const y of k=='.'?[17.4]:[5,12.6])l+=`M${w-.8} ${y}h2.6v2.6h-2.6z`;w+=4}else{S7.forEach(([a,b,p],s)=>{const q=`M${w+a} ${b}${p}`;G7[k]>>s&1?l+=q:o+=q});w+=14}}
 el.innerHTML=`<svg class="dots" viewBox="0 0 ${w} 20" role="img" aria-label="${txt}"><g transform="skewX(-5) translate(1.6)"><path class="o" d="${o}"/><path class="l" d="${l}"/></g></svg>`}

// 5x7 dot matrix. Each character is 5 columns of hex, top dot is the lowest bit. From space to ~
const D='0000000000 00005f0000 0007000700 147f147f14 242a7f2a12 2313086462 3649562050 0008070300 001c224100 0041221c00 2a1c7f1c2a 08083e0808 0080703000 0808080808 0000606000 2010080402 3e5149453e 00427f4000 7249494946 2141494d33 1814127f10 2745454539 3c4a494931 4121110907 3649494936 464949291e 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3e415d594e 7c1211127c 7f49494936 3e41414122 7f4141413e 7f49494941 7f09090901 3e41415173 7f0808087f 00417f4100 2040413f01 7f08142241 7f40404040 7f021c027f 7f0408107f 3e4141413e 7f09090906 3e4151215e 7f09192946 2649494932 03017f0103 3f4040403f 1f2040201f 3f4038403f 6314081463 0304780403 6151494543 007f414141 0204081020 004141417f 0402010204 4040404040 0003070800 2054545478 7f44444438 3844444428 384444447f 3854545418 00087e0902 18a4a4a47c 7f08040478 00447d4000 2040403d00 7f10284400 00417f4000 7c04780478 7c08040478 3844444438 fc24242418 18242424fc 7c08040408 4854545424 04043f4424 3c4040207c 1c2040201c 3c4030403c 4428102844 1ca0a0a07c 4464544c44 0008364100 0000770000 0041360800 0201020402'.split(' ');
function dots(el,txt,n){let o='',l='';[...txt.padEnd(n)].forEach((k,i)=>(D[k.charCodeAt(0)-32]||D[31]).match(/../g).forEach((h,x)=>{for(let y=0;y<8;y++){const q=`M${i*6+x} ${y}h.68v.68h-.68z`;parseInt(h,16)>>y&1?l+=q:o+=q}}));
 el.innerHTML=`<svg class="dots" viewBox="-.3 -.3 ${n*6-.7} 8.3" role="img" aria-label="${txt}"><path class="o" d="${o}"/><path class="l" d="${l}"/></svg>`}
// Plucked string loop. seq: midi notes (0 = rest), iv: notes stacked on each, ring: steps a note lasts
function pluck(sr,seq,iv,step,ring,muted=()=>0){const out=new Float32Array(Math.round(seq.length*step*sr));
 seq.forEach((m,s)=>m&&iv.forEach((v,j)=>{const len=Math.round(sr/(440*Math.pow(2,(m+v-69)/12))),b=Float32Array.from({length:len},()=>rnd()*2-1),dur=Math.round(step*ring*sr),t=Math.round((s*step+j*.004)*sr),fade=muted(s)?.965:.998;
  for(let k=1;k<len;k++)b[k]=b[k]*.6+b[k-1]*.4;
  for(let k=0;k<dur;k++){const q=k%len,x=b[q];b[q]=(x+b[(q+1)%len])*.5*fade;out[(t+k)%out.length]+=x*Math.min(1,(dur-k)/600)}}));
 const pk=out.reduce((a,x)=>Math.max(a,Math.abs(x)),0);return out.map(x=>x/pk*.35)}

export {$,still,T,rnd,hex,B,save,load,ink,turn,L,O,R,shade,seg,seg7,dots,pluck,reseed,tonebox,pedal,amp,clipper,life};
