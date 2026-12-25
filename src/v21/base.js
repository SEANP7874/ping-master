
'use strict';
/* ================= 유틸 ================= */
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const irand=(a,b)=>Math.floor(rand(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const r1=v=>Math.round(v*10)/10;
const sum=a=>a.reduce((x,y)=>x+y,0);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function weighted(list){const tot=sum(list.map(x=>x[1]));let r=Math.random()*tot;for(const [k,w] of list){r-=w;if(r<=0)return k;}return list[list.length-1][0];}
function rng(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function shade(hex,f){const n=parseInt(hex.slice(1),16);const ch=[n>>16,n>>8&255,n&255].map(v=>Math.min(255,Math.round(v*f)));return '#'+((1<<24)|(ch[0]<<16)|(ch[1]<<8)|ch[2]).toString(16).slice(1);}
function mixc(a,b,t){const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16);const c=[16,8,0].map(s=>Math.round(((A>>s)&255)*(1-t)+((B>>s)&255)*t));return '#'+((1<<24)|(c[0]<<16)|(c[1]<<8)|c[2]).toString(16).slice(1);}
const fmt=n=>(n<0?'-':'')+Math.abs(Math.round(n)).toLocaleString('ko-KR');
const won=n=>fmt(n)+'만';
let CLOCK=0; // 게임 시간 (컷신 중 정지)
const nowS=()=>performance.now()/1000;
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toast.tm);toast.tm=setTimeout(()=>t.hidden=true,2200);}

/* ================= 사운드 ================= */
let AC=null,soundOn=true,musicOn=true;
try{soundOn=localStorage.getItem('sm3.snd')!=='0';musicOn=localStorage.getItem('sm3.mus')!=='0';}catch(e){}
function ensureAudio(){try{if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(C)AC=new C();}if(AC&&AC.state==='suspended')AC.resume();}catch(e){}if(AC&&Music.want&&!Music.timer)Music.start();}
function tone(f,d,type='square',vol=.08,f2=null,delay=0,when=null){
  if(!AC)return;
  try{const t=(when??AC.currentTime)+delay;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02);}catch(e){}
}
let NOISE=null;
function noise(d,vol=.05,delay=0,when=null,hp=1000){
  if(!AC)return;
  try{if(!NOISE){NOISE=AC.createBuffer(1,AC.sampleRate*.5,AC.sampleRate);const a=NOISE.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}
  const t=(when??AC.currentTime)+delay;const s=AC.createBufferSource();s.buffer=NOISE;const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=hp;const g=AC.createGain();
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(AC.destination);s.start(t);s.stop(t+d+.02);}catch(e){}
}
function sfx(k){
  if(!soundOn||!AC)return;
  switch(k){
    case 'hit':tone(880,.05,'square',.07,440);break;
    case 'smash':tone(1200,.08,'square',.09,300);noise(.08,.06);break;
    case 'cut':tone(520,.07,'triangle',.09,260);break;
    case 'bounce':tone(320,.04,'triangle',.08);break;
    case 'perfect':tone(1320,.05,'square',.06);tone(1760,.08,'square',.06,null,.05);break;
    case 'point':tone(660,.07,'square',.06);tone(990,.1,'square',.06,null,.08);noise(.4,.025,.05,null,2500);break;
    case 'lose':tone(220,.18,'sawtooth',.06,90);break;
    case 'coin':tone(988,.06,'square',.06);tone(1319,.12,'square',.06,null,.06);break;
    case 'win':[523,659,784,1047].forEach((f,i)=>tone(f,.12,'square',.06,null,i*.11));break;
    case 'go':tone(784,.12,'square',.07);break;
    case 'special':[392,523,659,784,1047,1319].forEach((f,i)=>tone(f,.09,'square',.07,null,i*.07));tone(110,.5,'sawtooth',.05,55,.1);break;
    case 'impact':noise(.35,.12,0,null,300);tone(90,.4,'square',.08,40);break;
    case 'lvup':[659,784,988,1319].forEach((f,i)=>tone(f,.1,'square',.06,null,i*.08));break;
    case 'cut-in':tone(200,.25,'sawtooth',.05,900);noise(.25,.04,0,null,3000);break;
    case 'warn':tone(330,.2,'square',.06);tone(262,.3,'square',.06,null,.22);break;
    case 'combo':[784,988,1175,1568].forEach((f,i)=>tone(f,.07,'square',.06,null,i*.05));break;
  }
}

document.addEventListener('pointerdown',ensureAudio,{passive:true});
document.addEventListener('keydown',ensureAudio);

// 제작용 메뉴(아트 팩 · 오류 기록)는 개발자 모드에서만 노출 (주소에 ?dev=1 또는 localStorage pm.dev=1)
const DEV=(()=>{try{if(/[?&]dev=1/.test(location.search))localStorage.setItem('pm.dev','1');if(/[?&]dev=0/.test(location.search))localStorage.removeItem('pm.dev');return localStorage.getItem('pm.dev')==='1';}catch(e){return false;}})();

/* ================= 벨소리 화음 엔진 (2-OP FM · 현악 패드 · 화음 라인 · 리버브) =================
   폴더폰 40화음 벨소리 질감: FM 벨/브라스/일렉피아노 리드 + 코드 패드 + 3도 화음 + FM 베이스 + 드럼 + 잔향 */
const NOTE_IDX={C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11};
const mfreq=m=>440*Math.pow(2,(m-69)/12);
function nmidi(n){const m=n.match(/^([A-G][#b]?)(\d)$/);return m?(+m[2]+1)*12+NOTE_IDX[m[1]]:null;}
const CQ={'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10],dim:[0,3,6],sus4:[0,5,7],'6':[0,4,7,9],m6:[0,3,7,9]};
function parseChord(c){const m=c.match(/^([A-G][#b]?)(.*)$/);return {root:NOTE_IDX[m[1]],iv:CQ[m[2]]||CQ['']};}
const BASS={
  pop:[[0,'R',4],[4,'R',2],[6,'5',2],[8,'R',4],[12,'5',2],[14,'3',2]],
  octave:[[0,'R',2],[2,'O',2],[4,'R',2],[6,'O',2],[8,'R',2],[10,'O',2],[12,'R',2],[14,'O',2]],
  walk:[[0,'R',4],[4,'3',4],[8,'5',4],[12,'A',4]],
  march:[[0,'R',4],[4,'5L',4],[8,'R',4],[12,'5L',4]],
  rock:[[0,'R',2],[2,'R',2],[4,'R',2],[6,'R',2],[8,'R',2],[10,'R',2],[12,'5',2],[14,'O',2]],
  techno:[[0,'R',1],[2,'O',2],[6,'O',2],[10,'O',2],[14,'O',2]],
  reggae:[[0,'R',3],[4,'3',2],[6,'5',2],[10,'R',2],[12,'5',3]],
  surf:[[0,'R',2],[2,'R',2],[4,'5',2],[6,'R',2],[8,'O',2],[10,'R',2],[12,'5',2],[14,'3',2]],
  gukak:[[0,'R',6],[6,'5',6],[12,'O',4]],
  ballad:[[0,'R',8],[8,'5',8]],
  city:[[0,'R',3],[3,'O',1],[4,'R',2],[6,'7',2],[8,'R',3],[11,'O',1],[12,'5',2],[14,'3',2]],
};
const HARM={
  arp8:[[0,'R',2],[2,'3',2],[4,'5',2],[6,'O',2],[8,'5',2],[10,'3',2],[12,'R',2],[14,'3',2]],
  arp16:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15].map(i=>[i,['R','3','5','O'][i%4],1]),
  stab:[[2,'3',2],[6,'5',1],[10,'3',2],[14,'7',1]],
  skank:[[4,'5',1],[5,'3',1],[12,'5',1],[13,'3',1]],
  pad:[[0,'3',8],[8,'5',8]],
  power:[[0,'R',2],[2,'5',2],[4,'R',2],[6,'5',2],[8,'R',2],[10,'5',2],[12,'O',2],[14,'5',2]],
  trem:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15].map(i=>[i,i<8?'3':'5',1]),
};
const DRUMS={
  pop:['k.h.s.h.k.k.s.h.','k.h.s.h.k.k.ssss'],march:['k.s.k.s.k.s.k.ss','k.s.k.s.kssssss.'],rock:['k.h.s.hkk.h.s.h.','k.h.s.hkk.ttssss'],
  techno:['k.hhs.h.k.hhs.ho','k.hhs.h.k.hhssss'],reggae:['..h...h.K...h...','..h...h.K..ssK..'],gukak:['k..t..s..t..k.t.','k..t..s..t.tttt.'],
  surf:['k.s.k.s.kks.k.s.','k.s.k.s.ttttssss'],city:['k.h.s.hhk.hks.hh','k.h.s.hhk.h.ssss'],swing:['k..h.s.hk..h.s.h','k..h.s.hk.ssss.s'],
  tension:['k.hkk.hks.hkk.hs','kkhkk.hksssssss.'],fan:['k.s.k.s.k.s.k.s.','k.s.k.s.kkssssss'],none:['................','................'],
};
const SONGS={
  title:{bpm:152,lead:[.25,.05,1],harm:['arp8',.125,.022],bass:'pop',drum:'pop',order:'IAABC',loopFrom:'A',sec:{
    I:['C | G','G4:2 C5:2 E5:2 G5:2 C6:4 r:4 | B5:2 G5:2 D5:2 B4:2 G4:4 r:4'],
    A:['C | Am | F | G','G4:2 C5:2 E5:2 G5:4 E5:2 G5:4 | A5:4 G5:2 E5:2 C5:4 E5:4 | F5:2 E5:2 F5:2 A5:4 G5:2 F5:4 | G5:6 A5:2 B5:4 D6:4'],
    B:['F | G | Em | Am','A5:4 C6:4 A5:2 G5:2 F5:4 | G5:4 B5:4 D6:2 C6:2 B5:4 | G5:4 B5:2 G5:2 E5:4 D5:4 | C5:2 E5:2 A5:4 r:2 A5:2 B5:4'],
    C:['Dm | G7 | C | C','F5:4 A5:2 F5:2 D5:4 F5:4 | G5:2 F5:2 E5:2 D5:2 B4:4 D5:4 | C6:6 G5:2 E5:4 G5:4 | C6:4 r:4 G4:2 G4:2 G4:4']}},
  office:{bpm:112,lead:[.5,.035,1],harm:['stab',.25,.02],bass:'walk',drum:'swing',order:'AABA',sec:{
    A:['Fmaj7 | Dm7 | Gm7 | C7','A4:2 C5:2 E5:4 D5:2 C5:2 A4:4 | F5:4 E5:2 D5:2 C5:4 A4:4 | Bb4:2 D5:2 F5:4 E5:2 D5:2 Bb4:4 | C5:6 D5:2 E5:4 G5:4'],
    B:['Am7 | D7 | Gm7 | C7','E5:4 G5:2 E5:2 C5:4 E5:4 | F#5:4 A5:2 F#5:2 D5:4 C5:4 | Bb4:2 D5:2 G5:4 F5:2 E5:2 D5:4 | E5:4 G5:4 Bb5:4 r:4']}},
  training:{bpm:160,lead:[.25,.045,0],harm:['arp16',.125,.018],bass:'rock',drum:'rock',order:'AABB',sec:{
    A:['D | Bm | G | A','D5:2 F#5:2 A5:2 F#5:2 D5:4 A4:4 | B4:2 D5:2 F#5:4 E5:2 D5:2 B4:4 | G4:2 B4:2 D5:2 G5:2 F#5:4 E5:4 | E5:2 F#5:2 G5:2 A5:2 C#5:4 E5:4'],
    B:['Em | A | D | D','G5:4 F#5:2 E5:2 B4:4 E5:4 | A5:4 G5:2 F#5:2 E5:4 C#5:4 | D5:2 E5:2 F#5:2 A5:2 D6:8 | r:4 A5:2 F#5:2 D5:8']}},
  seoul:{bpm:116,lead:[.5,.04,1],harm:['stab',.25,.022],bass:'city',drum:'city',echo:1,order:'AABA',sec:{
    A:['Fmaj7 | E7 | Am7 | Gm7/C7','r:2 A5:2 G5:2 E5:4 C5:2 D5:2 E5:2 | G#5:4 B5:2 G#5:2 E5:4 D5:2 B4:2 | C5:2 E5:2 A5:4 G5:2 E5:2 C5:4 | Bb4:2 D5:2 F5:2 Bb5:2 A5:2 G5:2 E5:4'],
    B:['Dm7 | G7 | Cmaj7 | A7','F5:4 A5:4 C6:2 A5:2 F5:4 | D6:4 B5:2 G5:2 F5:4 D5:4 | E5:2 G5:2 B5:4 C6:6 r:2 | C#6:4 A5:2 G5:2 E5:4 C#5:4']}},
  busan:{bpm:126,lead:[.5,.045,1],harm:['arp8',.25,.02],bass:'march',drum:'march',order:'AABA',sec:{
    A:['F | C | F | C','C5:4 F5:4 A5:4 F5:4 | G5:4 E5:2 F5:2 G5:4 C5:4 | A5:4 C6:2 A5:2 F5:4 A5:4 | G5:6 F5:2 E5:4 C5:4'],
    B:['Bb | F | G7 | C7','D6:4 C6:2 Bb5:2 F5:4 D5:4 | C6:4 A5:2 F5:2 C5:4 F5:4 | B5:4 D6:2 B5:2 G5:4 F5:4 | E5:2 F5:2 G5:2 A5:2 Bb5:4 C6:4']}},
  incheon:{bpm:168,lead:[.125,.045,0],harm:['arp16',.25,.016],bass:'pop',drum:'pop',order:'AABB',sec:{
    A:['G | D | Em | C','D5:2 G5:2 B5:2 D6:2 B5:4 G5:4 | A5:2 F#5:2 D5:2 F#5:2 A5:4 D6:4 | B5:2 G5:2 E5:2 G5:2 B5:4 E6:4 | C6:4 B5:2 A5:2 G5:4 E5:4'],
    B:['Am | D | G | G','E5:4 A5:4 C6:2 B5:2 A5:4 | F#5:4 A5:4 D6:2 C6:2 A5:4 | B5:2 C6:2 D6:4 G5:4 B5:4 | D6:8 r:4 D5:2 G5:2']}},
  daegu:{bpm:144,lead:[.5,.045,1],harm:['power',.25,.02],bass:'rock',drum:'rock',order:'AABA',sec:{
    A:['Em | Em | C | D','E5:2 E5:2 G5:2 E5:2 A5:2 E5:2 B5:2 A5:2 | G5:2 E5:2 D5:2 E5:2 B4:4 E5:4 | C6:4 B5:2 A5:2 G5:4 E5:4 | F#5:2 G5:2 A5:2 F#5:2 D5:4 F#5:4'],
    B:['Am | C | B7 | B7','A5:4 C6:4 E6:4 C6:4 | G5:4 C6:4 E6:4 G6:4 | F#6:4 D#6:4 B5:4 A5:4 | F#5:2 G5:2 A5:2 B5:2 D#6:8']}},
  daejeon:{bpm:132,lead:[.125,.04,0],harm:['arp16',.25,.018],bass:'techno',drum:'techno',order:'AABA',sec:{
    A:['Am | F | C | G','A5:1 r:1 C6:1 r:1 E6:2 C6:2 A5:2 E5:2 A5:4 | F5:2 A5:2 C6:2 A5:2 F5:2 C5:2 F5:4 | E5:2 G5:2 C6:2 E6:2 D6:2 C6:2 G5:4 | D6:2 B5:2 G5:2 B5:2 D6:4 r:4'],
    B:['Dm | Am | F | E','D6:4 F6:4 E6:2 D6:2 A5:4 | C6:4 E6:4 D6:2 C6:2 A5:4 | A5:2 C6:2 F6:4 E6:2 C6:2 A5:4 | G#5:4 B5:4 E6:4 G#5:4']}},
  gwangju:{bpm:92,lead:[.125,.05,2],harm:['pad',.5,.016],bass:'gukak',drum:'gukak',order:'AABA',sec:{
    A:['Dm | C | Dm | Am','D5:6 F5:2 G5:4 A5:4 | G5:2 A5:2 C6:4 A5:4 G5:4 | A5:6 G5:2 F5:4 D5:4 | C5:4 D5:2 F5:2 D5:8'],
    B:['F | C | Dm | Dm','F5:4 A5:4 C6:6 D6:2 | C6:4 A5:2 G5:2 A5:8 | D6:4 C6:2 A5:2 G5:4 F5:4 | G5:4 F5:2 D5:2 D5:8']}},
  gangneung:{bpm:172,lead:[.25,.045,1],harm:['trem',.125,.014],bass:'surf',drum:'surf',echo:1,order:'AABA',sec:{
    A:['Am | G | F | E','E5:2 A5:2 C6:2 B5:2 A5:2 E5:2 A5:4 | D5:2 G5:2 B5:2 A5:2 G5:2 D5:2 G5:4 | C5:2 F5:2 A5:2 G5:2 F5:2 C5:2 F5:4 | B4:2 E5:2 G#5:2 B5:2 E6:4 r:4'],
    B:['Am | G | F | E','A5:4 r:2 A5:2 C6:2 B5:2 A5:4 | G5:4 r:2 G5:2 B5:2 A5:2 G5:4 | F5:2 G5:2 A5:2 C6:2 F6:4 E6:4 | E6:2 D6:2 B5:2 G#5:2 E5:8']}},
  jeju:{bpm:92,lead:[.5,.04,1],harm:['skank',.25,.022],bass:'reggae',drum:'reggae',echo:1,order:'AABA',sec:{
    A:['G | C | D | C','B4:4 D5:2 G5:2 r:2 G5:2 A5:4 | G5:4 E5:2 C5:2 r:2 E5:2 G5:4 | F#5:4 A5:2 D6:2 C6:2 A5:2 F#5:4 | E5:2 G5:2 E5:2 D5:2 C5:8'],
    B:['Em | C | G | D','E5:4 G5:4 B5:6 A5:2 | G5:4 E5:4 C5:8 | D5:2 G5:2 B5:2 D6:2 B5:4 G5:4 | A5:4 F#5:4 D5:8']}},
  tension:{bpm:178,lead:[.25,.045,0],harm:['arp16',.125,.016],bass:'rock',drum:'tension',order:'AB',sec:{
    A:['Cm | Ab | Bb | G','C5:2 Eb5:2 G5:2 C6:2 B5:2 G5:2 Eb5:4 | C6:2 Ab5:2 Eb5:2 C5:2 Eb5:2 Ab5:2 C6:4 | D6:2 Bb5:2 F5:2 D5:2 F5:2 Bb5:2 D6:4 | B5:4 D6:4 G6:4 F6:2 D6:2'],
    B:['Fm | Cm | Ab | G','Ab5:4 C6:4 F6:4 Eb6:2 C6:2 | G5:4 C6:4 Eb6:4 D6:2 C6:2 | Eb6:4 C6:2 Ab5:2 F5:4 Ab5:4 | G5:2 B5:2 D6:2 F6:2 G6:8']}},
  win:{bpm:140,lead:[.25,.05,1],harm:['arp8',.25,.02],bass:'pop',drum:'fan',order:'A',loop:false,sec:{
    A:['C | F | G | C','G4:2 C5:2 E5:2 G5:6 E5:2 G5:2 | A5:4 C6:4 A5:2 F5:2 A5:4 | G5:2 B5:2 D6:2 G6:6 F6:2 D6:2 | E6:12 r:4']}},
  lose:{bpm:80,lead:[.5,.04,2],harm:['pad',.5,.016],bass:'ballad',drum:'none',order:'A',loop:false,sec:{
    A:['Am | Dm | E | Am','E5:4 C5:4 A4:8 | F5:4 D5:4 A4:8 | G#4:4 B4:4 D5:4 C5:4 | A4:16']}},
  champion:{bpm:120,lead:[.25,.05,1],harm:['arp8',.25,.022],bass:'march',drum:'fan',order:'AB',loop:false,sec:{
    A:['C | F | G | C','C5:2 E5:2 G5:2 C6:6 C6:2 D6:2 | E6:4 F6:4 A6:4 F6:4 | G6:6 F6:2 E6:4 D6:4 | E6:4 C6:4 G5:8'],
    B:['Am | F | G | C','A5:4 C6:4 E6:4 A6:4 | F6:4 E6:2 D6:2 C6:4 A5:4 | B5:4 D6:4 G6:4 B6:4 | C7:12 r:4']}},
  fired:{bpm:66,lead:[.5,.04,2],harm:['pad',.5,.014],bass:'ballad',drum:'none',order:'AB',loop:false,sec:{
    A:['Am | F | Dm | E','A4:8 G4:4 E4:4 | F4:8 E4:4 C4:4 | D4:6 E4:2 F4:4 A4:4 | G#4:8 B3:8'],B:['Am','A3:16']}},
};
SONGS.match=SONGS.seoul;SONGS.lose.harm2=false;SONGS.fired.harm2=false;
// 곡별 악기 편성 (리드 · 화음 라인 · 아르페지오 · 패드 · 베이스 · 패드 리듬)
const SONG_INST={
  title:{lead:'brass',l2:'bell',harm:'pluck',pad:'strings',bass:'fmbass',comp:'sus'},
  office:{lead:'epiano',l2:'epiano',harm:'epiano',pad:'epiano',bass:'fmbass',comp:'comp'},
  training:{lead:'synth',l2:'bell',harm:'pluck',pad:'strings',bass:'fmbass',comp:'off'},
  seoul:{lead:'epiano',l2:'bell',harm:'epiano',pad:'strings',bass:'slap',comp:'sus'},
  busan:{lead:'brass',l2:'brass',harm:'pluck',pad:'strings',bass:'fmbass',comp:'beat'},
  incheon:{lead:'bell',l2:'bell',harm:'pluck',pad:'strings',bass:'fmbass',comp:'off'},
  daegu:{lead:'dist',l2:'synth',harm:'dist',pad:'strings',bass:'fmbass',comp:'beat'},
  daejeon:{lead:'synth',l2:'bell',harm:'marimba',pad:'strings',bass:'slap',comp:'off'},
  gwangju:{lead:'flute',l2:'flute',harm:'pluck',pad:'strings',bass:'fmbass',comp:'sus'},
  gangneung:{lead:'pluck',l2:'bell',harm:'pluck',pad:'strings',bass:'fmbass',comp:'off'},
  jeju:{lead:'marimba',l2:'bell',harm:'marimba',pad:'epiano',bass:'fmbass',comp:'off'},
  tension:{lead:'brass',l2:'synth',harm:'pluck',pad:'strings',bass:'fmbass',comp:'beat'},
  win:{lead:'brass',l2:'bell',harm:'bell',pad:'strings',bass:'fmbass',comp:'sus'},
  lose:{lead:'epiano',l2:'bell',harm:'epiano',pad:'strings',bass:'fmbass',comp:'sus'},
  champion:{lead:'brass',l2:'brass',harm:'bell',pad:'strings',bass:'fmbass',comp:'sus'},
  fired:{lead:'epiano',l2:'bell',harm:'epiano',pad:'strings',bass:'fmbass',comp:'sus'},
};SONG_INST.match=SONG_INST.seoul;
// FM 악기: fm=[모듈레이터 비율, 시작 지수, 끝 지수], 엔벨로프 a/d/s/r
const INST={
  bell:{fm:[3.5,2.6,.3],a:.004,d:.5,s:.3,r:.3,v:1},
  epiano:{fm:[1,1.9,.2],a:.004,d:.7,s:.28,r:.3,v:1.1,tine:1},
  brass:{fm:[1,.3,2.4],rise:1,a:.035,d:.25,s:.8,r:.12,v:.9},
  synth:{fm:[1,2.8,1.4],a:.005,d:.18,s:.7,r:.08,v:.75},
  dist:{fm:[1,5,2.8],a:.003,d:.12,s:.8,r:.08,v:.65},
  flute:{fm:[1,.5,.25],a:.07,d:.2,s:.85,r:.16,v:1,breath:1},
  pluck:{fm:[2,2.4,0],a:.002,d:.32,s:0,r:.12,v:1},
  marimba:{fm:[4,3.2,0],a:.002,d:.22,s:0,r:.1,v:1.2},
  fmbass:{fm:[1,2.2,.5],a:.003,d:.22,s:.6,r:.06,v:1},
  slap:{fm:[.5,4,.8],a:.002,d:.15,s:.5,r:.06,v:1},
};
// 곡 컴파일: 멜로디 + 코드 기반 베이스/아르페지오/드럼 → 이벤트 목록
const songCache=new Map();
function compileSong(name){const SONG_NAME=name;
  if(songCache.has(name))return songCache.get(name);const sg=SONGS[name];const ev=[];let st=0,loopStep=0;
  const order=sg.order.split('');
  order.forEach((sid,oi)=>{
    if(sg.loopFrom&&sid===sg.loopFrom&&order.indexOf(sid)===oi)loopStep=st;
    const [chs,mel]=sg.sec[sid];const bars=chs.split('|').map(b=>b.trim().split('/').map(parseChord));const nb=bars.length;
    // 멜로디
    const chordAtStep=step=>{const bi=Math.floor((step-st)/16);const b=bars[Math.min(nb-1,Math.max(0,bi))];return b.length>1&&((step-st)%16)>=8?b[1]:b[0];};
    let ms=st;mel.replace(/\|/g,' ').trim().split(/\s+/).forEach(tok=>{const [n,d]=tok.split(':');const dur=+d;if(n!=='r'){const m=nmidi(n);ev.push({st:ms,ch:'L',m,d:dur});if(sg.echo)ev.push({st:ms+3,ch:'E',m,d:Math.min(dur,4)});
      if(sg.harm2!==false&&dur>=2){const c=chordAtStep(ms);let best=null;for(let k=2;k<=9;k++){const pc=((m-k)%12+12)%12;if(c.iv.some(iv=>(c.root+iv)%12===pc)){if(best===null||Math.abs(k-3.5)<Math.abs(best-3.5))best=k;}}if(best)ev.push({st:ms,ch:'L2',m:m-best,d:dur});}}ms+=dur;});
    bars.forEach((chs2,bi)=>{const b0=st+bi*16;const chordAt=s=>chs2.length>1&&s>=8?chs2[1]:chs2[0];const next=(bars[bi+1]||bars[0])[0];
      const bassMidi=(c,deg)=>{let base=36+c.root;if(base>43)base-=12;switch(deg){case 'R':return base;case '3':return base+c.iv[1];case '5':return base+c.iv[2];case '5L':return base+c.iv[2]-12;case 'O':return base+12;case '7':return base+(c.iv[3]||c.iv[2]+2);case 'A':{let nb2=36+next.root;if(nb2>43)nb2-=12;return nb2-1;}}return base;};
      const harmMidi=(c,deg)=>{let base=60+c.root;if(base>66)base-=12;switch(deg){case 'R':return base;case '3':return base+c.iv[1];case '5':return base+c.iv[2];case 'O':return base+12;case '7':return base+(c.iv[3]||12);}return base;};
      BASS[sg.bass].forEach(([s,deg,d])=>ev.push({st:b0+s,ch:'B',m:bassMidi(chordAt(s),deg),d}));
      HARM[sg.harm[0]].forEach(([s,deg,d])=>ev.push({st:b0+s,ch:'H',m:harmMidi(chordAt(s),deg),d}));
      const dp=DRUMS[sg.drum][bi===nb-1?1:0];for(let s=0;s<16;s++)if(dp[s]!=='.')ev.push({st:b0+s,ch:'D',k:dp[s]});
      // 코드 패드 (풀 화음 보이싱)
      const voice=c=>{const r=c.root;let ns=c.iv.slice(0,4).map(iv=>{let m=60+((r+iv)%12);if(m>67)m-=12;return m;});return [...new Set(ns)].sort((x,y)=>x-y);};
      const halves=chs2.length>1?[[0,chs2[0],8],[8,chs2[1],8]]:[[0,chs2[0],16]];
      const cp=SONG_INST[name]?.comp||'sus';
      halves.forEach(([s0,c,d])=>{const vs=voice(c);if(cp==='sus')vs.forEach(m=>ev.push({st:b0+s0,ch:'P',m,d}));
        else{const hits=cp==='comp'?[0,3,6]:cp==='off'?[2,6]:[0,4];hits.forEach(h=>{if(h<d)vs.forEach(m=>ev.push({st:b0+s0+h,ch:'P',m,d:2}));});}});});
    st+=nb*16;});
  ev.sort((a,b)=>a.st-b.st);const res={ev,len:st,loopStep,sp:60/sg.bpm/4,loop:sg.loop!==false,sg,inst:SONG_INST[name]||SONG_INST.title};songCache.set(name,res);return res;}
const waveCache=new Map();
function pulseWave(d){if(waveCache.has(d))return waveCache.get(d);const n=48,re=new Float32Array(n),im=new Float32Array(n);for(let i=1;i<n;i++){const a=2/(i*Math.PI)*Math.sin(i*Math.PI*d);re[i]=a*Math.cos(i*Math.PI*d);im[i]=a*Math.sin(i*Math.PI*d);}const w=AC.createPeriodicWave(re,im);waveCache.set(d,w);return w;}
function fmVoice(name,f,t,dur,vol,out,vib=0){
  const I=INST[name]||INST.bell;const [ra,i0,i1]=I.fm;const c=AC.createOscillator(),m=AC.createOscillator(),mg=AC.createGain(),g=AC.createGain();
  c.type='sine';m.type='sine';c.frequency.setValueAtTime(f,t);m.frequency.setValueAtTime(f*ra,t);
  const end=t+Math.max(dur,I.a+.02);
  if(I.rise){mg.gain.setValueAtTime(f*i0,t);mg.gain.linearRampToValueAtTime(f*i1,t+I.a+.06);mg.gain.setValueAtTime(f*i1,end);}
  else{mg.gain.setValueAtTime(f*i0,t);mg.gain.exponentialRampToValueAtTime(Math.max(.01,f*i1+.01),t+I.a+I.d);}
  m.connect(mg).connect(c.frequency);
  if(I.tine){const m2=AC.createOscillator(),g2=AC.createGain();m2.frequency.setValueAtTime(f*14,t);g2.gain.setValueAtTime(f*.6,t);g2.gain.exponentialRampToValueAtTime(.01,t+.12);m2.connect(g2).connect(c.frequency);m2.start(t);m2.stop(t+.15);}
  if(vib&&dur>.25){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=5.4;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.007*vib,t+Math.min(.35,dur*.6));l.connect(lg).connect(c.frequency);l.start(t);l.stop(end+I.r);}
  const V=vol*I.v;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(V,t+I.a);g.gain.linearRampToValueAtTime(V*Math.max(.001,I.s),t+I.a+I.d);
  if(I.s>0)g.gain.setValueAtTime(V*I.s,end);g.gain.linearRampToValueAtTime(0,end+I.r);
  c.connect(g).connect(out);c.start(t);m.start(t);c.stop(end+I.r+.02);m.stop(end+I.r+.02);
  if(I.breath)musNoise(t,.08,vol*.25,2400,out,'bandpass');
}
function stringsVoice(f,t,dur,vol,out){const g=AC.createGain(),lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=Math.min(4200,f*5);lp.Q.value=.4;
  for(const dt of [-7,7]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f,t);o.detune.value=dt;o.connect(lp);o.start(t);o.stop(t+dur+.4);}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.12);g.gain.setValueAtTime(vol,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+.35);lp.connect(g).connect(out);}
function playEv(e,t,sp,out,sg,inst){
  try{
    if(e.ch==='D'){
      const k=e.k;
      if(k==='k'||k==='K'){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(45,t+.13);g.gain.setValueAtTime(.42,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g).connect(out);o.start(t);o.stop(t+.22);musNoise(t,.012,.08,3000,out);}
      if(k==='s'||k==='K'){musNoise(t,.16,.12,1700,out,'bandpass');musNoise(t,.09,.05,5200,out);const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.setValueAtTime(200,t);o.frequency.exponentialRampToValueAtTime(140,t+.06);g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+.08);o.connect(g).connect(out);o.start(t);o.stop(t+.09);}
      if(k==='h')musNoise(t,.035,.04,8000,out);if(k==='o')musNoise(t,.18,.035,7000,out);
      if(k==='t'){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(240,t);o.frequency.exponentialRampToValueAtTime(110,t+.16);g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(g).connect(out);o.start(t);o.stop(t+.2);}
      return;}
    const dur=Math.max(.04,e.d*sp*.92);const f=mfreq(e.m);
    switch(e.ch){
      case 'B':fmVoice(inst.bass,f,t,dur,.16,out);break;
      case 'H':fmVoice(inst.harm,f,t,Math.min(dur,.3),.045,out);break;
      case 'P':if(inst.pad==='strings')stringsVoice(f,t,dur,.022,out);else fmVoice(inst.pad,f,t,dur,.035,out);break;
      case 'L2':fmVoice(inst.l2,f,t,dur,.045,out,sg.lead[2]);break;
      case 'E':fmVoice(inst.lead,f,t,dur,.03,out);break;
      default:fmVoice(inst.lead,f,t,dur,.1,out,sg.lead[2]);}
  }catch(err){}
}
let REVERB=null;
function reverbIR(){if(REVERB)return REVERB;const len=Math.floor(AC.sampleRate*1.8);const b=AC.createBuffer(2,len,AC.sampleRate);for(let ch=0;ch<2;ch++){const a=b.getChannelData(ch);for(let i=0;i<len;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6);}REVERB=b;return b;}
function musNoise(t,d,vol,f,out,type='highpass'){if(!NOISE){NOISE=AC.createBuffer(1,AC.sampleRate*.5,AC.sampleRate);const a=NOISE.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}
  const s=AC.createBufferSource();s.buffer=NOISE;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl).connect(g).connect(out);s.start(t);s.stop(t+d+.02);}
const Music={want:null,cur:null,timer:null,song:null,idx:0,base:0,out:null,
  play(name){if(!SONGS[name])return;this.want=name;if(!musicOn||!AC){this.stopTimer();return;}if(this.cur===name&&this.timer)return;this.start();},
  start(){if(!this.want||!musicOn||!AC)return;this.stopTimer();this.song=compileSong(this.want);this.cur=this.want;this.idx=0;this.base=AC.currentTime+.08;
    this.out=AC.createGain();this.out.gain.value=.6;const comp=AC.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=3.5;comp.attack.value=.005;comp.release.value=.2;
    const rv=AC.createConvolver();rv.buffer=reverbIR();const send=AC.createGain();send.gain.value=.26;this.out.connect(comp);this.out.connect(send).connect(rv).connect(comp);comp.connect(AC.destination);
    this.timer=setInterval(()=>this.tick(),40);this.tick();},
  stopTimer(){clearInterval(this.timer);this.timer=null;this.cur=null;if(this.out&&AC){const o=this.out;try{o.gain.setTargetAtTime(0,AC.currentTime,.04);setTimeout(()=>{try{o.disconnect();}catch(e){}},500);}catch(e){}this.out=null;}},
  stop(){this.want=null;this.stopTimer();},
  tick(){const S=this.song;if(!S||!this.out)return;const hz=AC.currentTime+.22;let guard=0;
    while(guard++<400){if(this.idx>=S.ev.length){if(!S.loop){this.stopTimer();return;}this.base+=(S.len-S.loopStep)*S.sp;this.idx=S.ev.findIndex(e=>e.st>=S.loopStep);if(this.idx<0)return;}
      const e=S.ev[this.idx];const t=this.base+e.st*S.sp;if(t>hz)break;if(t>AC.currentTime-.05)playEv(e,t,S.sp,this.out,S.sg,S.inst);this.idx++;}}
};

/* ================= 게임 데이터 ================= */
const STAT_KO={spd:'스피드',pow:'파워',ctl:'컨트롤',spn:'스핀',men:'멘탈',sta:'체력'};
// 체형: 도트 비율(leg/th/tw/sw/arm/aw/lw) + 게임 보정(mod/reach)
const BODY={
  kid:{ko:'꼬마',leg:4,th:5,tw:[6,6,6,6,6],sw:6,arm:5,aw:1,lw:2,mod:{spd:1,pow:-.8},reach:-2,desc:'이동 빠름, 파워·리치 약함'},
  slim:{ko:'슬림',leg:9,th:8,tw:[7,7,7,6,6,6,6,6],sw:7,arm:9,aw:1,lw:2,mod:{pow:-.4},reach:4,desc:'긴 팔로 리치 넓음'},
  std:{ko:'표준',leg:7,th:7,tw:[8,8,8,8,8,8,7],sw:8,arm:7,aw:1,lw:2,mod:{},reach:0,desc:'균형형'},
  muscle:{ko:'근육',leg:7,th:7,tw:[13,13,12,11,9,8,8],sw:13,arm:7,aw:2,lw:2,mod:{pow:1,spd:-.5},reach:1,desc:'파워 강함, 약간 느림'},
  elder:{ko:'노장',leg:6,th:8,tw:[7,7,7,7,7,7,7,7],sw:7,arm:8,aw:1,lw:2,mod:{spd:-1,men:1,ctl:.5},reach:3,desc:'느리지만 노련함 · 멘탈·컨트롤 보정'},
  big:{ko:'거구',leg:6,th:8,tw:[10,12,14,15,15,14,13,12],sw:11,arm:7,aw:2,lw:3,mod:{pow:1,spd:-1.2},reach:4,desc:'파워·리치 최강, 이동 느림'},
};
const HAIRSTYLES=['sports','spiky','bowl','pony','buzz','bob','twin','long','perm','mohawk','side','under','bun','wave'];
const EYES=['round','sharp','sleepy'];
const TALENT_CAP={S:10,A:9,B:8,C:7};
const TRAITS={
  hard:{ko:'노력파',desc:'훈련 성장 ×1.3'},
  clutch:{ko:'승부사',desc:'게임 막판 판정 범위 +15%'},
  nervy:{ko:'긴장형',desc:'게임 막판 판정 -15%, 훈련 성장 ×1.15'},
  mood:{ko:'분위기메이커',desc:'매주 전원 컨디션 +5, 사기 +2'},
};
const STYLES={
  loop:{ko:'드라이브 공격형',sp:'mega',desc:'드라이브 실수↓ 위력↑'},
  speed:{ko:'전진속공형',sp:'step',desc:'블록·스매시가 빠르고 날카로움'},
  chop:{ko:'커트 수비형',sp:'wall',desc:'커트 안정, 강한 하회전'},
  all:{ko:'올라운드',sp:'tornado',desc:'모든 실수율 소폭 감소'},
  trick:{ko:'이질러버 변칙형',sp:'phantom',desc:'회전을 뒤집어 상대 혼란'},
};
const GRIPS={shake:{ko:'쉐이크핸드',desc:'포·백 균형'},pen:{ko:'펜홀더',desc:'포핸드 강력, 백핸드 약점'}};
const RUBBERS={inv:{ko:'평면 러버',desc:'표준 회전'},short:{ko:'숏핌플',desc:'받는 회전 영향↓, 내 회전↓, 빠름'},long:{ko:'롱핌플',desc:'블록·커트 시 회전 반전'}};
const SPECIALS={
  step:{ko:'번개 스텝',en:'LIGHTNING STEP',desc:'다음 공 2개를 순간이동해 PERFECT 리턴',n:2,n2:3},
  tornado:{ko:'회오리 서브',en:'TORNADO',desc:'다음 타구(서브 포함) 초강력 회전 · 상대 실수율 대폭 상승',b:.6,b2:.85},
  wall:{ko:'철벽 커트',en:'IRON WALL',desc:'다음 공 3개를 위치 무관 무실책 리턴',n:3,n2:5},
  mega:{ko:'메가톤 스매시',en:'MEGATON',desc:'다음 타구가 무실책 PERFECT 스매시로 변신',b:.7,b2:.9},
  phantom:{ko:'환영 너클',en:'PHANTOM',desc:'다음 타구 2개가 읽을 수 없는 너클로 변함',n:2,n2:3,b:.3,b2:.45},
  zone:{ko:'슬로 존',en:'SLOW ZONE',desc:'다음 공 3개가 느리게 날아오고 타이밍 판정이 넓어짐',n:3,n2:4,b:.18,b2:.28},
  counter:{ko:'거울 카운터',en:'MIRROR',desc:'다음 리턴 2개를 실수 없이 되받아침 · 상대 공이 셀수록 강해짐',n:2,n2:3,b:.34,b2:.48},
  drop:{ko:'깃털 드롭',en:'FEATHER DROP',desc:'다음 타구가 네트 바로 앞 빈 곳에 떨어지는 드롭이 됨',b:.6,b2:.85},
  curve:{ko:'초승달 드라이브',en:'CRESCENT',desc:'다음 타구 2개가 빈 코너로 크게 휘어 들어감',n:2,n2:3,b:.38,b2:.52},
  flip:{ko:'회전 반전',en:'REVERSE SPIN',desc:'다음 타구 2개(서브 포함)의 회전을 반대로 속임',n:2,n2:3,b:.4,b2:.56},
};
// 버튼용 짧은 이름 · 컷인 궤적 색 · 전형별 두 번째 필살기 후보(Lv8에 셋 중 하나 선택)
const SP_SHORT={step:'번개',tornado:'회오리',wall:'철벽',mega:'메가톤',phantom:'환영',zone:'슬로 존',counter:'카운터',drop:'드롭',curve:'초승달',flip:'반전'};
const SP_SPIN={mega:'top',wall:'back',phantom:'none',zone:'none',counter:'top',drop:'back',curve:'side',flip:'side',step:'side',tornado:'side'};
const SP2_POOL={loop:['curve','counter','tornado'],speed:['counter','zone','mega'],chop:['drop','flip','zone'],all:['zone','curve','drop'],trick:['flip','drop','counter']};
const sp2Pool=p=>(SP2_POOL[p.style]||SP2_POOL.all).filter(k=>k!==p.special);
const hasSp2=p=>!!(p&&p.lv>=8&&p.special2&&SPECIALS[p.special2]);
const SPIN_KO={top:'상회전',back:'하회전',side:'횡회전',none:'무회전',chance:'찬스볼'};
const SHOT_KO={drive:'드라이브',cut:'커트',block:'블록',smash:'스매시'};
// 팀 아이덴티티: 팀마다 고유 대표 캐릭터 1명 (서사 · 시그니처 서브 · 전형)
const LK=(o)=>({acc:'none',brow:'calm',eye:'round',mark:'none',gear:'none',...o});
const HB=(b,t,s,n)=>({back:b,top:t,side:s,none:n});
const SERVES={
  pendulum:{ko:'펜듈럼 서브',en:'PENDULUM',toss:12,best:'side',desc:'기본형 횡회전 서브'},
  reverse:{ko:'리버스 펜듈럼',en:'REVERSE',toss:12,best:'side',desc:'반대 방향 횡회전 · 읽기 어려움'},
  tomahawk:{ko:'토마호크 서브',en:'TOMAHAWK',toss:15,best:'side',desc:'라켓을 세워 내리찍는 강한 횡회전'},
  hightoss:{ko:'하이토스 서브',en:'HIGH TOSS',toss:44,best:'top',desc:'3m 토스 · 낙하 가속으로 빠르고 강함'},
  squat:{ko:'스쿼트(요요) 서브',en:'YO-YO',toss:16,best:'side',desc:'앉으며 깎아 올리는 변화무쌍 서브'},
  backhand:{ko:'백핸드 서브',en:'BH SERVE',toss:10,best:'top',desc:'몸 앞에서 튕기는 빠른 백핸드 서브'},
  chopserve:{ko:'커트 서브',en:'CHOP',toss:10,best:'back',desc:'강한 하회전으로 낮게 깔림'},
  knuckle:{ko:'너클 페이크',en:'KNUCKLE',toss:12,best:'none',desc:'회전 있는 척 무회전 · 상대 판단 교란'},
  ghost:{ko:'고스트 서브',en:'GHOST',toss:9,best:'back',desc:'두 번째 바운드가 되돌아오는 하회전'},
};
const ACE=(o)=>({hand:'R',grip:'shake',rubber:'inv',talent:'A',...o,look:LK(o.look)});
const CITIES=[
  {k:'seoul',ko:'서울',en:'SEOUL',club:'서울 스카이라인',c:'#00A1DE',c2:'#051766',pat:'tie',gear:'phones',bonus:'money',coach:'men',ai:'allround',concept:'엘리트 올라운드',deco:'네온 간판',
    ace:ACE({name:'한강빈',age:17,arch:'냉철한 천재',story:'최연소 상비군 출신. 경기 중에도 데이터 노트를 놓지 않는다.',look:{body:'slim',hair:'long',hairC:0,skin:0,acc:'squareg',eye:'sharp',iris:1},style:'all',serve:'reverse',trait:'clutch',talent:'S',
      weak:'side',habit:HB(.4,.2,.3,.1),line:'계산대로라면 이번 포인트도 내 거야.',stats:{spd:5,pow:4,ctl:6.5,spn:5,men:6,sta:4.5}})},
  {k:'busan',ko:'부산',en:'BUSAN',club:'부산 갈매기 TTC',c:'#1E5AA8',c2:'#5a8ae8',pat:'sailor',gear:'sailorhat',bonus:'pow',coach:'pow',ai:'attack',concept:'거구 파워 드라이브',deco:'등대·그물',
    ace:ACE({name:'마파도',age:35,arch:'거구 파워형',story:'원양어선 선장 출신. 통나무 같은 팔뚝으로 공을 부순다.',look:{body:'big',hair:'buzz',hairC:0,skin:3,beard:'stubble',eye:'sharp',brow:'angry',gear:'sailorhat',acc:'bandaid',iris:0},grip:'pen',style:'loop',serve:'tomahawk',trait:'hard',
      weak:'back',habit:HB(.25,.45,.2,.1),line:'바다 사나이 드라이브, 받아낼 수 있겠나!',stats:{spd:3.5,pow:7,ctl:4,spn:5,men:5,sta:5.5}})},
  {k:'incheon',ko:'인천',en:'INCHEON',club:'인천 하늘길 윙스',c:'#2B7BE4',c2:'#ffd23f',pat:'v',gear:'goggles',bonus:'spd',coach:'spd',ai:'speed',concept:'왼손 속공 스타',deco:'활주로 유도등',
    ace:ACE({name:'윤비행',age:21,arch:'왼손 스피드 스타',story:'공항 홍보대사이자 팬클럽 보유 스타. 이륙하듯 빠른 속공.',look:{body:'slim',hair:'spiky',hairC:11,skin:1,eye:'sharp',iris:1,gear:'goggles'},hand:'L',rubber:'short',style:'speed',serve:'hightoss',trait:'mood',
      weak:'none',habit:HB(.3,.35,.25,.1),line:'왼손 속공, 이륙 준비 완료.',stats:{spd:7,pow:4.5,ctl:4.5,spn:4,men:4.5,sta:5}})},
  {k:'daegu',ko:'대구',en:'DAEGU',club:'대구 불볕 사과단',c:'#E8394A',c2:'#ffd23f',pat:'flame',gear:'flame',bonus:'men',coach:'men',ai:'defense',concept:'펜홀더 강타 신동',deco:'열기·사과나무',
    ace:ACE({name:'능금아',age:15,arch:'열혈 펜홀더 신동',story:'사과밭 집 막내. 포핸드 한 방에 모든 걸 거는 승부사.',look:{body:'kid',hair:'twin',hairC:3,skin:0,mark:'freckle',gear:'flame'},grip:'pen',style:'loop',serve:'squat',trait:'hard',talent:'S',
      weak:'side',habit:HB(.35,.3,.25,.1),line:'사과처럼 빨갛게 불태워 주지!',stats:{spd:5,pow:6.5,ctl:4,spn:4.5,men:4,sta:5}})},
  {k:'daejeon',ko:'대전',en:'DAEJEON',club:'대전 로보틱스',c:'#6B4BD8',c2:'#7ef0ff',pat:'coat',gear:'antenna',bonus:'ctl',coach:'ctl',ai:'control',concept:'정밀 컨트롤',deco:'회로 전광판',
    ace:ACE({name:'정밀한',age:28,arch:'로봇공학 박사',story:'로봇공학 박사. 오차 0.1mm, 기계 같은 코스 공략.',look:{body:'std',hair:'bowl',hairC:2,skin:1,acc:'sportg',eye:'sleepy',gear:'antenna'},style:'speed',serve:'backhand',trait:'nervy',
      weak:'back',habit:HB(.35,.25,.3,.1),line:'연산 완료. 당신의 패턴은 분석됐어.',stats:{spd:5,pow:4,ctl:7,spn:4.5,men:5,sta:4}})},
  {k:'gwangju',ko:'광주',en:'GWANGJU',club:'광주 무등 스핀즈',c:'#2DBE6C',c2:'#F28C28',pat:'dobok',gear:'leaf',bonus:'spn',coach:'spn',ai:'cut',concept:'할배 커트 고수',deco:'단풍 낙엽',
    ace:ACE({name:'백커트 옹',age:72,arch:'할배 커트 고수',story:'50년 탁구장 관장. 흰 수염의 도사. "아직 멀었다."',look:{body:'elder',hair:'bald',hairC:6,skin:2,beard:'full',wrinkle:1,eye:'sleepy',brow:'calm'},rubber:'long',style:'chop',serve:'chopserve',trait:'clutch',talent:'S',
      weak:'top',habit:HB(.6,.1,.2,.1),line:'허허, 무등산 바람처럼 끝없이 깎아주마.',stats:{spd:3,pow:3.5,ctl:7,spn:7,men:7.5,sta:3.5}})},
  {k:'gangneung',ko:'강릉',en:'GANGNEUNG',club:'강릉 동해 서퍼즈',c:'#14B3A8',c2:'#ffffff',pat:'hawaii',gear:'shades',bonus:'rec',coach:'spd',ai:'tricky',concept:'서퍼 롱핌플 변칙',deco:'파도 반사광',
    ace:ACE({name:'파도연',age:24,arch:'자유로운 서퍼',story:'새벽엔 서핑, 낮엔 탁구. 파도 타듯 회전을 뒤집는다.',look:{body:'std',hair:'perm',hairC:9,skin:2,gear:'shades'},rubber:'long',style:'trick',serve:'knuckle',trait:'mood',
      weak:'top',habit:HB(.25,.15,.2,.4),line:'롱핌플 파도에 휩쓸려 봐!',stats:{spd:5,pow:4,ctl:5,spn:6.5,men:5,sta:4.5}})},
  {k:'jeju',ko:'제주',en:'JEJU',club:'제주 돌바람',c:'#F28C28',c2:'#2a2a3a',pat:'stripe',gear:'strawhat',bonus:'sta',coach:'sta',ai:'stamina',concept:'해녀 체력왕',deco:'돌담·귤 바구니',
    ace:ACE({name:'고바람',age:40,arch:'해녀 출신 체력왕',story:'숨 참기 4분의 전직 해녀. 3게임째 오히려 강해진다.',look:{body:'muscle',hair:'pony',hairC:0,skin:3,eye:'sharp',acc:'band'},hand:'L',style:'all',serve:'ghost',trait:'hard',
      weak:'side',habit:HB(.45,.25,.2,.1),line:'3게임까지 가면 내 바람이 이긴다.',stats:{spd:5,pow:5,ctl:4.5,spn:4.5,men:5.5,sta:7}})},
];
CITIES.forEach(c=>{c.roster=[c.ace];});
const STYLE_ADV={loop:{speed:-1,chop:1,trick:-1},speed:{loop:1,chop:-1,trick:1},chop:{speed:1,loop:-1},trick:{loop:1,speed:-1,all:1},all:{trick:-1}};
const STYLE_WHY={'loop>chop':'드라이브 회전력이 커트를 걷어올림','speed>loop':'빠른 블록·카운터가 드라이브를 무력화','chop>speed':'끈질긴 커트에 속공이 무너짐','trick>loop':'롱핌플이 드라이브 회전을 뒤집음','speed>trick':'무회전 강타에 롱핌플이 무력','trick>all':'회전 반전에 올라운더가 혼란'};
const RUB_ADV={long:{inv:1,short:-1},short:{long:1,inv:-1},inv:{short:1,long:-1}};
const RUB_WHY={'long>inv':'강한 회전을 반대로 돌려보냄','short>long':'회전 적은 플랫 공에 롱핌플 무력','inv>short':'강한 회전 공격에 숏핌플 블록이 흔들림'};
function affinity(a,b){
  const st=(STYLE_ADV[a.style]||{})[b.style]||0,rb=(RUB_ADV[a.rubber]||{})[b.rubber]||0,hd=a.hand!==b.hand?(a.hand==='L'?.5:-.5):0;
  const why=[];if(st)why.push((st>0?'▲ ':'▼ ')+(STYLE_WHY[st>0?`${a.style}>${b.style}`:`${b.style}>${a.style}`]||'전형 상성'));
  if(rb)why.push((rb>0?'▲ ':'▼ ')+(RUB_WHY[rb>0?`${a.rubber}>${b.rubber}`:`${b.rubber}>${a.rubber}`]||'러버 상성'));
  if(hd)why.push(hd>0?'▲ 왼손잡이: 상대가 낯선 각도':'▼ 상대 왼손잡이: 낯선 각도');
  return {st,rb,hd,total:r1(st+rb*.6+hd*.8),why};
}
const CITY=Object.fromEntries(CITIES.map(c=>[c.k,c]));
const BONUS_KO={money:'상금·관중 수입 +10%',pow:'파워 성장 ×1.3',spd:'스피드 성장 ×1.3',men:'멘탈 성장 ×1.3',ctl:'컨트롤 성장 ×1.3',spn:'스핀 성장 ×1.3',rec:'주간 회복 +10',sta:'체력 성장 ×1.3'};
const AIF={ // d 반응지연, e 기본실수, s 이동속도, smart 정답대응률
  allround:{d:.24,e:.07,s:70,smart:.55,w:[['drive',.45],['cut',.25],['block',.25],['smash',.05]]},
  attack:{d:.25,e:.08,s:70,smart:.45,w:[['drive',.65],['cut',.1],['block',.15],['smash',.1]],mul:1.05},
  speed:{d:.2,e:.08,s:80,smart:.5,w:[['drive',.5],['block',.35],['cut',.1],['smash',.05]],mul:1.12},
  defense:{d:.22,e:.06,s:72,smart:.5,w:[['drive',.45],['block',.3],['cut',.2],['smash',.05]]},
  control:{d:.24,e:.05,s:70,smart:.65,w:[['drive',.45],['cut',.3],['block',.2],['smash',.05]],corner:true},
  cut:{d:.27,e:.07,s:66,smart:.45,w:[['cut',.65],['drive',.2],['block',.15]]},
  tricky:{d:.25,e:.09,s:72,smart:.4,w:[['block',.4],['cut',.3],['drive',.25],['smash',.05]],vary:true},
  stamina:{d:.25,e:.08,s:70,smart:.5,w:[['drive',.45],['block',.3],['cut',.2],['smash',.05]],late:true},
};
const STAFF={
  coach:{ko:'수석코치',name:'김지도',salary:15,desc:'모든 훈련 성장 ×1.2'},
  physio:{ko:'피지컬 코치',name:'박체력',salary:12,desc:'주간 컨디션 회복 +10, 부상 위험 ½'},
  analyst:{ko:'전력분석관',name:'이분석',salary:12,desc:'상대 약점·회전 습관 공개, 상대 실수 +2%, 이적시장 재능 공개'},
  marketer:{ko:'마케터',name:'최홍보',salary:12,desc:'팬 증가 ×1.3, 굿즈 판매 ×1.25, 상위 스폰서 제안'},
  medic:{ko:'의무 트레이너',name:'정회복',salary:10,desc:'부상 즉시 회복 확률↑, 물리치료비 ½'},
};
const FAC={
  stand:{ko:'관중석',desc:l=>`수용 ${[200,450,900,1600][l]}석`},
  train:{ko:'훈련장',desc:l=>l?`훈련 성장 +${l*15}%`:'아직 효과 없음'},
  med:{ko:'의무실',desc:l=>l?`주간 회복 +${l*5}, 부상 위험 -${l*20}%`:'아직 효과 없음'},
  acad:{ko:'유소년 아카데미',desc:l=>l?`시즌 종료 시 유망주 ${l}명 드래프트`:'유망주 드래프트 없음'},
};
const FAC_COST=[150,300,600];
const CAPACITY=[200,450,900,1600];
const SPONSOR_POOL={
  led:[['맛나분식','MATNA'],['번개철물','BEONGAE'],['새벽우유','MILK'],['골목문구','MUNGU'],['동네약국','YAKGUK'],['할매국밥','GUKBAP'],['꿀빵가게','KKULBBANG'],['동네헬스','GYM24']],
  banner:[['한결식품','HANGYEOL'],['바람통신','BARAM'],['태극건설','TAEGEUK'],['푸른제약','PUREUN'],['다솜자동차','DASOM']],
  floor:[['은하전자','EUNHA'],['별빛은행','BYEOLBIT'],['한빛모빌리티','HANBIT'],['누리스포츠','NURI']],
  kit:[['코리아스포츠','KSPO'],['번개러버','RUBBR'],['스핀웨어','SPINW'],['달리기신발','RUNUP']],
  title:[['한울그룹','HANUL'],['미래항공','MIRAE'],['코스모텔레콤','COSMO']],
};
// 노출 위치별 슬롯: 수량 · 주간 금액 · 계약 시즌 · 조건
const SLOTS={
  led:{ko:'LED 광고판',tier:'동네',cap:4,min:6,max:12,left:1,where:'관중석 앞 흐르는 전광판 1칸'},
  banner:{ko:'펜스·현수막',tier:'지역',cap:2,min:25,max:40,left:2,where:'코트 펜스 + 관중석 현수막'},
  floor:{ko:'코트 바닥 로고',tier:'전국',cap:1,min:60,max:90,left:2,where:'경기장 바닥 대형 로고'},
  kit:{ko:'유니폼 가슴 로고',tier:'유니폼',cap:1,min:40,max:70,left:2,where:'선수 유니폼 등판·가슴 패치'},
  title:{ko:'타이틀 스폰서',tier:'타이틀',cap:1,min:120,max:180,left:3,where:'탁구대 측면 로고 + 리그 명명권'},
};
const SLOT_ORDER=['led','banner','floor','kit','title'];
// AI 구단 홈 아레나 스폰서 (원정 경기 시 노출)
const AI_SPON={seoul:{led:['EUNHA','MILK','NEON','GYM24'],banner:['BARAM'],floor:'BYEOLBIT',kit:'KSPO'},busan:{led:['GUKBAP','SEAGULL','FISH','MILK'],banner:['DASOM'],floor:'HANBIT',kit:'RUNUP'},
  incheon:{led:['AIRPT','MATNA','GYM24','MUNGU'],banner:['BARAM'],kit:'SPINW'},daegu:{led:['APPLE','YAKGUK','HOT','MATNA'],banner:['TAEGEUK']},daejeon:{led:['ROBOT','LAB','EXPO','MILK'],banner:['PUREUN'],floor:'EUNHA',kit:'RUBBR'},
  gwangju:{led:['MUDEUNG','KIMCHI','MATNA','GYM24'],banner:['HANGYEOL']},gangneung:{led:['COFFEE','SURF','MILK','SUN'],banner:['BARAM'],kit:'RUNUP'},jeju:{led:['GYUL','HALLA','WIND','MATNA'],banner:['DASOM'],floor:'NURI'}};
const ARENA_NAME={seoul:'한강 돔',busan:'광안 아레나',incheon:'하늘길 체육관',daegu:'달구벌 홀',daejeon:'엑스포 아레나',gwangju:'무등 체육관',gangneung:'경포 아레나',jeju:'돌하르방 홀'};
const ARENA_LINE={seoul:'네온이 빛나는 수도의 돔, 관중의 눈높이가 다름!',busan:'바다 바람이 부는 광안 아레나, 함성이 파도처럼!',incheon:'활주로 유도등이 깜빡이는 하늘길 체육관!',daegu:'한여름 열기 그대로, 달구벌 홀은 뜨겁다!',
  daejeon:'회로 전광판이 번쩍이는 과학 도시의 엑스포 아레나!',gwangju:'단풍이 흩날리는 무등 체육관, 끈기의 홈!',gangneung:'동해 일출빛이 스며드는 경포 아레나!',jeju:'돌담과 귤 향기, 돌하르방 홀에 바람이 분다!'};
const INTENS={low:{ko:'약',mul:.7,cond:6,inj:0},mid:{ko:'중',mul:1,cond:12,inj:.02},high:{ko:'강',mul:1.4,cond:20,inj:.12}};
const TRAINS={
  multi:{name:'다구 훈련',stat:'ctl',norm:40,desc:'공이 링에 닿을 때 해당 레인 버튼 탭'},
  foot:{name:'풋워크',stat:'spd',norm:22,desc:'경기장을 탭한 곳으로 달려가 깃발 획득'},
  serve:{name:'서브 연습',stat:'spn',norm:16,desc:'서브 버튼을 꾹 눌러 깊이 조절 → 타깃 명중'},
};
const SURNAMES=['김','이','박','최','정','강','조','윤','장','임','한','오','서','신','권','황','안','송','류','홍','문','배'];
const GIVEN=['민준','서준','도윤','예준','시우','하준','지호','주원','지훈','서연','서윤','지우','하은','민서','수아','지아','다은','채원','윤서','현우','태양','건우','우진','선우','유나','소율','하람','다빈','은찬','로운'];
const MODE_REW={basic:{prizeW:1,prizeL:1,exp:1,fans:1,fame:0},adv:{prizeW:1.6,prizeL:.6,exp:1.4,fans:1.5,fame:2}};

/* ================= 8비트 팔레트 ================= */
const INK='#2a1a3a';
const SKINS=[['#ffd8b8','#f0aa88'],['#f3c098','#d8906c'],['#d89a6a','#b0703e'],['#b4784a','#8c5632'],['#7e4e30','#5e3620']];
const HAIRS=[['#3a2a2a','#6a4a42'],['#7a4426','#b0703e'],['#2a3a7a','#4a6ac8'],['#b8323a','#ea6a5a'],['#4a4a5a','#8a8a9a'],['#e0962a','#ffce5a'],['#b8b8c8','#ececf6'],['#3a8a5a','#6ac88a'],['#8a4ac8','#b88aff'],['#e0609a','#ffa0cc'],['#38b89a','#84ecd0'],['#e6d488','#fff6c8']];
// v19: 머리색 직접 지정(look.hairX) · 새 머리 모양은 구형 렌더러에서 비슷한 모양으로 대체
const hairPair=L=>L&&L.hairX?[L.hairX,mixc(L.hairX,'#ffffff',.38)]:(HAIRS[L&&L.hairC]||HAIRS[0]);
const HAIR_LEG={side:'sports',under:'buzz',bun:'pony',wave:'long'};const hairLeg=L=>HAIR_LEG[L&&L.hair]||(L&&L.hair)||'sports';
const HB_COL=[null,'#f4f6ff','#e8203a','#00a1de','#ffd23f','#22242e','#3aa04a','#ff7ab0'],SHOE_C=[null,'#f4f5f8','#22242e','#2a6ad8','#1e9a5a','#f0c21a','#e0428e','#ff7a1a'],SOCK_C=[null,'#22242e','#e8203a','#00a1de','#ffd23f','#3aa04a'],PAD_C=[null,'#2a5ad8','#e0428e','#7a3ad0','#1e9a5a','#f08a1a','#22242e'];
const IRIS=['#4a2a1a','#2a5aa8','#2a7a4a','#8a3a8a','#b06a20','#c03040'];
const irisOf=look=>IRIS[look.iris!=null?look.iris%IRIS.length:(look.hairC+look.skin)%IRIS.length];
const GLASSES=['glasses','squareg','sportg'];
const SHORTS_C='#26306a';
const SUIT={c:'#2a3a7a',c2:'#ffffff',pat:'suit',sh:'#1d2a5a'};

/* ================= 픽셀 그리드 ================= */
function grid(w,h){return Array.from({length:h},()=>new Array(w).fill(null));}
function gset(g,x,y,c){x=Math.round(x);y=Math.round(y);if(y>=0&&y<g.length&&x>=0&&x<g[0].length)g[y][x]=c;}
function gget(g,x,y){return (y>=0&&y<g.length&&x>=0&&x<g[0].length)?g[y][x]:null;}
function grect(g,x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)gset(g,x+i,y+j,c);}
function gline(g,x0,y0,x1,y1,c,th=1){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;const o=Math.floor((th-1)/2);for(let n=0;n<200;n++){for(let a=0;a<th;a++)for(let b=0;b<th;b++)gset(g,x0+a-o,y0+b-o,c);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx;}if(e2<=dx){e+=dx;y0+=sy;}}}
function gdisc(g,cx,cy,r,c){for(let y=Math.floor(cy-r);y<=Math.ceil(cy+r);y++)for(let x=Math.floor(cx-r);x<=Math.ceil(cx+r);x++)if((x-cx)**2+(y-cy)**2<=r*r+.3)gset(g,x,y,c);}
function gmap(g,map,ox,oy,pal,flip=false){map.forEach((row,j)=>{const n=row.length;for(let i=0;i<n;i++){const ch=row[i];if(ch==='.'||ch===' ')continue;const x=flip?ox+n-1-i:ox+i;if(ch==='x'){gset(g,x,oy+j,null);continue;}const c=pal[ch];if(c)gset(g,x,oy+j,c);}});}
// 컬러 외곽선: 이웃 색을 어둡게
function goutline(g,dark=.42,fixed=null){const h=g.length,w=g[0].length;const o=g.map(r=>r.slice());
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(g[y][x])continue;const n=gget(g,x,y+1)||gget(g,x,y-1)||gget(g,x+1,y)||gget(g,x-1,y);if(n)o[y][x]=fixed||shade(n,dark);}return o;}
function gcanvas(g,mirror=false){const h=g.length,w=g[0].length;const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');for(let j=0;j<h;j++)for(let i=0;i<w;i++){const v=g[j][i];if(!v)continue;x.fillStyle=v;x.fillRect(mirror?w-1-i:i,j,1,1);}return c;}
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return [c,g];}
const mirrorRows=half=>half.map(r=>r+[...r].reverse().join(''));

/* ================= 머리 (14×12 얼굴 + 헤어 맵) ================= */
const FACE=['....SSSSSS....','..SSSSSSSSSS..','.SSSSSSSSSSSS.','.SSSSSSSSSSSS.','SSSSSSSSSSSSSS','SSSSSSSSSSSSSS','SSSSSSSSSSSSSs','SSSSSSSSSSSSSs','SSSSSSSSSSSSss','.SSSSSSSSSSSs.','..SSSSSSSSSs..','....SSSSSs....'];
// 앞모습 헤어 [oy, rows]: 열0 = 얼굴x-1
const HAIR_F={
  sports:[-2,['.....HHHHHH.....','...HHHHHHHHHH...','..HHhhhHHHHHHd..','.HHhhHHHHHHHHHd.','.HHHHHHHHHHHHHd.','.HHHHHHHHHHHHHd.','.HHH.HHH.HHH.Hd.','.HH..H.......Hd.','.H............d.']],
  spiky:[-4,['..H....H....H...','..HH..HH...HH.H.','.HHHHHHHHHHHHHH.','HHHhhhHHHHHHHHHd','.HHhhHHHHHHHHHd.','HHHHHHHHHHHHHHHd','.HHHHHHHHHHHHHd.','.HHHHHHHHHHHHHd.','.HH.HH.HHH.HH.d.','.H..H...H....Hd.','.H............d.']],
  bowl:[-2,['....HHHHHHHH....','..HHHhhhhHHHHH..','.HHHhhHHHHHHHHd.','.HHHHHHHHHHHHHd.','HHHHHHHHHHHHHHHd','HHHHHHHHHHHHHHHd','HHHHHHHHHHHHHHHd','HHH..........HHd','HH............Hd','HH............Hd']],
  pony:[-2,['.....HHHHHH.......','...HHHHHHHHHH.....','..HHhhhHHHHHHd....','.HHhhHHHHHHHHHdRR.','.HHHHHHHHHHHHHdRHH','.HHHHHHHHHHHHHHdHH','.HHHHHHH....HHd.HH','.HHH..........d.HH','.HH...........d.Hd','.H............d.Hd','................Hd','................d.']],
  buzz:[-1,['.....hhhhhh.....','...hhHhhHhhHh...','..hHhhHhhHhhHh..','.hhhhhhhhhhhhhh.','.h............h.']],
  bob:[-2,['.....HHHHHH.....','...HHHHHHHHHH...','..HHhhhHHHHHHd..','.HHhhHHHHHHHHHd.','HHHHHHHHHHHHHHHd','HHHHHHHHHHHHHHHd','HHHHH.HHHHH.HHHd','HHH..........HHd','HH............Hd','HH............Hd','HH............Hd','HHd..........dHd','.Hd..........dH.']],
  twin:[-2,['.....HHHHHH.....','...HHHHHHHHHH...','..HHhhhHHHHHHd..','.HHhhHHHHHHHHHd.','RHHHHHHHHHHHHHdR','HHHHHHHHHHHHHHHd','HHH.HHH.HHH.HHdd','HH............dd','HH............dd','HH............dd','Hd............dd','HH............Hd','Hd............dd','.H............d.','.d............d.']],
  long:[-2,['.....HHHHHH.....','...HHHHHHHHHH...','..HHhhhHHHHHHd..','.HHhhHHHHHHHHHd.','HHHHHHHHHHHHHHHd','HHHHHHHHHHHHHHHd','HHHHH.HHHHH.HHHd','HHH..........HHd','HH............Hd','HH............Hd','HH............Hd','HH............Hd','HHd..........dHd','HHd..........dHd','HH............Hd','.H............d.']],
  perm:[-3,['....H.HHH.H.H...','..HHHHHHHHHHHH..','.HHhhHHHHHHHHHH.','HHHhhHHHHHHHHHHd','HHHHHHHHHHHHHHHd','HHhHHHhHHHhHHHHd','HH.HH.HHH.HH.HHd','HH............Hd','.H............Hd','HH............d.','.H............d.']],
  mohawk:[-5,['......HH........','......HhH.......','.....HHhHd......','.....HhHHd......','.....HHHHd......','..sssHHHHdss....','.sssssssssssss..','.s............s.']],
};
const HAIR_DEPTH={sports:8,spiky:8,bowl:8,pony:8,buzz:7,bob:10,twin:9,long:12,perm:10,mohawk:7};
const accCol=uni=>uni.c2==='#ffffff'?'#ff5a7a':uni.c2;
function headGear(g,acc,uni,view,hx,hy){
  const a=accCol(uni);
  switch(acc){
    case 'band':grect(g,hx,hy+3,14,1,a);if(view==='back'){gset(g,hx+14,hy+3,a);gset(g,hx+15,hy+4,a);}else{gset(g,hx+14,hy+3,a);gset(g,hx+15,hy+2,a);gset(g,hx+15,hy+4,a);}break;
    case 'sailorhat':grect(g,hx+2,hy-4,10,3,'#ffffff');grect(g,hx+1,hy-1,12,1,'#ffffff');grect(g,hx+1,hy,12,1,'#2a3a8a');gset(g,hx+3,hy-3,'#e0e6f6');gset(g,hx+12,hy,'#ff5a6a');gset(g,hx+13,hy+1,'#ff5a6a');break;
    case 'goggles':grect(g,hx,hy+2,14,1,'#7a4a2a');for(const ox of [2,8]){grect(g,hx+ox,hy+1,4,3,'#c8a060');grect(g,hx+ox+1,hy+2,2,1,'#7fe0ff');}break;
    case 'flame':grect(g,hx,hy+3,14,1,'#e8302a');if(view==='front'){gset(g,hx+6,hy+2,'#ffb02a');gset(g,hx+7,hy+2,'#ffb02a');gset(g,hx+7,hy+1,'#ffe24a');gset(g,hx+5,hy+2,'#ff7a2a');}break;
    case 'antenna':grect(g,hx+1,hy+2,12,1,'#9aa4bd');gline(g,hx+10,hy+1,hx+12,hy-5,'#9aa4bd');gdisc(g,hx+12,hy-6,1.2,'#ff5a6a');break;
    case 'leaf':gmap(g,['.r.r.','rrrrr','.rOr.','..o..'],hx+10,hy-1,{r:'#e8402a',O:'#ff8a2a',o:'#8a4a2a'});break;
    case 'shades':grect(g,hx+1,hy+1,12,1,'#1a1a22');grect(g,hx+2,hy+1,4,2,'#1a1a22');grect(g,hx+8,hy+1,4,2,'#1a1a22');gset(g,hx+3,hy+1,'#7a8aaa');gset(g,hx+9,hy+1,'#7a8aaa');break;
    case 'tangerine':gdisc(g,hx+1,hy+1,1.8,'#ff9a1a');gset(g,hx+1,hy-1,'#3aa04a');gset(g,hx+2,hy-1,'#3aa04a');gset(g,hx,hy,'#ffd07a');break;
    case 'phones':if(view==='front'){gline(g,hx,hy+2,hx+3,hy-2,'#ff7ad8',1);grect(g,hx+3,hy-3,8,1,'#ff7ad8');gline(g,hx+11,hy-2,hx+14,hy+2,'#ff7ad8',1);}else grect(g,hx+2,hy-3,10,1,'#ff7ad8');
      grect(g,hx-2,hy+5,2,4,'#ff7ad8');grect(g,hx+14,hy+5,2,4,'#ff7ad8');gset(g,hx-2,hy+6,'#7fe0ff');gset(g,hx+15,hy+6,'#7fe0ff');break;
    case 'cap':grect(g,hx+1,hy-2,12,4,uni.c);grect(g,hx+3,hy-3,8,1,uni.c);if(view==='front'){grect(g,hx+1,hy+2,12,1,shade(uni.c,.7));grect(g,hx+4,hy-1,6,2,accCol(uni));}break;
    case 'ribbon':gmap(g,['RR.RR','RRRRR','RR.RR'],hx+9,hy-3,{R:'#ff6aa0'});gset(g,hx+11,hy-2,'#ffd0e0');break;
    case 'strawhat':grect(g,hx-2,hy,18,1,'#e8c86a');grect(g,hx+2,hy-3,10,3,'#f0d27a');grect(g,hx+2,hy-1,10,1,'#e8402a');break;
  }
}
function drawHead(g,look,uni,view,hx,hy,expr){
  const sk=SKINS[look.skin]||SKINS[0],hr=HAIRS[look.hairC]||HAIRS[0];
  gmap(g,FACE,hx,hy,{S:sk[0],s:sk[1]});
  const [oy,map]=HAIR_F[look.hair]||HAIR_F.sports;const stub=mixc(hr[0],sk[0],.45);const hp={H:hr[0],h:hr[1],d:shade(hr[0],.75),R:'#ff6aa0',s:stub};
  const SHORT=['sports','spiky','buzz','mohawk'];
  if(view==='front'){
    if(SHORT.includes(look.hair)){gset(g,hx-1,hy+6,sk[0]);gset(g,hx-1,hy+7,sk[0]);gset(g,hx+14,hy+6,sk[1]);gset(g,hx+14,hy+7,sk[1]);}
    gmap(g,map,hx-1,hy+oy,hp);
    const E=INK,W='#ffffff',I=irisOf(look),eyeT=look.eye||'round';
    const eye=(x,right)=>{if(expr==='win'){gset(g,x,hy+7,E);gset(g,x+1,hy+6,E);gset(g,x+2,hy+7,E);return;}
      if(expr==='roar'){if(right){gset(g,x+1,hy+6,E);gset(g,x,hy+7,E);gset(g,x+1,hy+8,E);}else{gset(g,x,hy+6,E);gset(g,x+1,hy+7,E);gset(g,x,hy+8,E);}return;}
      if(expr==='lose'){grect(g,x,hy+7,2,1,E);gset(g,x+1,hy+8,'#7fd3ff');return;}
      if(eyeT==='sleepy'){grect(g,x,hy+7,2,1,E);gset(g,x,hy+8,I);gset(g,x+1,hy+8,I);return;}
      if(eyeT==='sharp'||expr==='fire'){grect(g,x,hy+7,2,1,E);gset(g,right?x+2:x-1,hy+6,E);gset(g,x,hy+8,I);gset(g,x+1,hy+8,I);return;}
      gset(g,x,hy+6,W);gset(g,x+1,hy+6,E);gset(g,x,hy+7,E);gset(g,x+1,hy+7,E);gset(g,x,hy+8,I);gset(g,x+1,hy+8,I);};
    eye(hx+3,false);eye(hx+9,true);
    if(look.brow==='angry'||expr==='fire'||expr==='roar'){gset(g,hx+3,hy+5,hr[0]);gset(g,hx+4,hy+5,hr[0]);gset(g,hx+9,hy+5,hr[0]);gset(g,hx+10,hy+5,hr[0]);}
    gset(g,hx+1,hy+9,'#ff9aa8');gset(g,hx+2,hy+9,'#ffb8c0');gset(g,hx+11,hy+9,'#ffb8c0');gset(g,hx+12,hy+9,'#ff9aa8');
    if(look.mark==='freckle'){const fc=shade(sk[1],.85);gset(g,hx+2,hy+10,fc);gset(g,hx+4,hy+10,fc);gset(g,hx+10,hy+10,fc);gset(g,hx+12,hy+10,fc);}
    if(look.mark==='mole')gset(g,hx+10,hy+10,'#4a2a2a');
    if(expr==='win'){gset(g,hx+6,hy+9,'#a02838');gset(g,hx+7,hy+9,'#a02838');gset(g,hx+6,hy+10,'#ff7a8a');gset(g,hx+7,hy+10,'#ff7a8a');}
    else if(expr==='roar'){grect(g,hx+5,hy+9,4,2,'#8a1a2a');grect(g,hx+5,hy+9,4,1,'#ffffff');}
    else if(expr==='lose'){gset(g,hx+6,hy+10,'#a05040');gset(g,hx+7,hy+10,'#a05040');}
    else{gset(g,hx+6,hy+9,'#c0505a');gset(g,hx+7,hy+10,'#c0505a');gset(g,hx+8,hy+9,'#c0505a');}
    if(look.acc==='glasses'){const fr='#5a3a6a';for(const ox of [2,8]){grect(g,hx+ox,hy+5,4,1,fr);grect(g,hx+ox,hy+9,4,1,fr);gset(g,hx+ox-1,hy+6,fr);gset(g,hx+ox-1,hy+7,fr);gset(g,hx+ox-1,hy+8,fr);gset(g,hx+ox+4,hy+6,fr);gset(g,hx+ox+4,hy+7,fr);gset(g,hx+ox+4,hy+8,fr);}grect(g,hx+6,hy+6,2,1,fr);}
    if(look.acc==='squareg'){const fr='#1a1a2a';for(const ox of [2,8]){grect(g,hx+ox-1,hy+5,6,1,fr);grect(g,hx+ox-1,hy+8,6,1,fr);gset(g,hx+ox-1,hy+6,fr);gset(g,hx+ox-1,hy+7,fr);gset(g,hx+ox+4,hy+6,fr);gset(g,hx+ox+4,hy+7,fr);}grect(g,hx+6,hy+6,2,1,fr);}
    if(look.acc==='sportg'){grect(g,hx,hy+5,14,4,'#1a1a2a');grect(g,hx+1,hy+6,12,2,'#38c8f0');grect(g,hx+7,hy+6,6,2,'#9a5aff');gset(g,hx+2,hy+6,'#ffffff');gset(g,hx+3,hy+6,'#ffffff');}
    if(look.acc==='bandaid'){gset(g,hx+11,hy+9,'#f4e4cc');gset(g,hx+12,hy+9,'#f4e4cc');gset(g,hx+12,hy+8,'#f4e4cc');}
  }else{
    const st=look.hair;const d=HAIR_DEPTH[st]||8;const col=st==='buzz'?hr[1]:hr[0];
    FACE.forEach((row,j)=>{if(j>d)return;for(let i=0;i<14;i++)if(row[i]!=='.'){let c=col;if(st==='buzz'&&(i+j)%3===0)c=hr[0];if(st==='mohawk')c=(i>=5&&i<=8)?hr[0]:((i+j)%2?stub:shade(stub,.9));gset(g,hx+i,hy+j,c);}});
    gmap(g,map.slice(0,Math.max(0,-oy)+2).map(r=>r.replace(/R/g,'H')),hx-1,hy+oy,{...hp,h:col});
    if(st!=='buzz'&&st!=='mohawk'){grect(g,hx+3,hy,4,1,hr[1]);grect(g,hx+2,hy+1,3,1,hr[1]);}
    if(st==='bob'||st==='long'||st==='twin'){for(let j=3;j<=10;j++){gset(g,hx-1,hy+j,col);gset(g,hx+14,hy+j,col);}}
    if(st==='long'){grect(g,hx+1,hy+10,12,6,col);for(let j=10;j<16;j++){gset(g,hx+4,hy+j,hr[1]);gset(g,hx+9,hy+j,shade(col,.8));}grect(g,hx+3,hy+16,8,1,col);}
    if(st==='twin'){for(const tx of [hx-2,hx+14]){grect(g,tx,hy+7,2,8,hr[0]);gset(g,tx,hy+8,hr[1]);gset(g,tx+(tx<hx?1:0),hy+15,hr[0]);grect(g,tx,hy+6,2,1,'#ff6aa0');}}
    if(st==='perm'){for(const [dx,dy] of [[-1,2],[-1,5],[14,3],[14,6],[3,-1],[9,-1]])gset(g,hx+dx,hy+dy,col);}
    if(st==='pony'){grect(g,hx+6,hy+8,2,1,'#ff6aa0');grect(g,hx+5,hy+9,4,4,hr[0]);grect(g,hx+6,hy+13,2,2,hr[0]);gset(g,hx+5,hy+10,hr[1]);}
    if(SHORT.includes(st)){gset(g,hx-1,hy+6,sk[0]);gset(g,hx-1,hy+7,sk[0]);gset(g,hx+14,hy+6,sk[1]);gset(g,hx+14,hy+7,sk[1]);}
    if(GLASSES.includes(look.acc)){const fr=look.acc==='sportg'?'#1a1a2a':'#5a3a6a';if(look.acc==='sportg')grect(g,hx,hy+6,14,1,fr);else{gset(g,hx-1,hy+6,fr);gset(g,hx+14,hy+6,fr);}}
  }
  if(look.gear)headGear(g,look.gear,uni,view,hx,hy);
  if(look.acc==='band')headGear(g,'band',uni,view,hx,hy);
}
/* ================= 2배 해상도 머리 (근경 선수 · 28×24 절차적) ================= */
const EYE2={round:['KKKKK','KwDDK','KDDIK','KIIIK','KILIK','.kkk.'],sharp:['.....','KKKKK','KwDIK','KDIIK','KILIK','.kkk.'],sleepy:['.....','.....','KKKKK','KwDIK','.ILI.','.kkk.'],
  win:['.....','.KKK.','K...K','.....','.....','.....'],roar:['K....','.KK..','...KK','.KK..','K....','.....'],lose:['.....','.....','KKKKK','.TT..','.T...','.T...']};
function drawHead2(g,look,uni,view,hx,hy,expr){
  const sk=SKINS[look.skin]||SKINS[0],hr=hairPair(look);const st=hairLeg(look);
  const H0=hr[0],H1=hr[1],HD=shade(hr[0],.72),stub=mixc(hr[0],sk[0],.45);
  const cx=hx+14,cy=hy+12.5,rx=13.6,ry=12;
  const hw=y=>{const t=(y+.5-cy)/ry;if(Math.abs(t)>1)return -1;let w=Math.sqrt(1-t*t);if(t>0)w*=1-.3*t*t;return rx*w;};
  const inH=(x,y,ex=0)=>{const w=hw(y);return w>=0&&Math.abs(x+.5-cx)<=w+ex;};
  const SHORT=['sports','spiky','buzz','mohawk'].includes(st);
  const hairPix=(x,y)=>{let c=H0;const nx=(x+.5-cx)/rx,ny=(y+.5-cy+3)/ry;const d=nx*nx+ny*ny;
    if(d>.36&&d<.5&&y<cy-1&&(x+y)%6)c=H1;if(nx>.5)c=c===H1?H0:HD;if(y>cy+2&&x%4===0)c=shade(c,.86);return c;};
  const tail=(x0,y0,x1,y1,r0,r1)=>{for(let k=0;k<=12;k++){const t=k/12;gdisc(g,x0+(x1-x0)*t+Math.sin(t*3)*1.2,y0+(y1-y0)*t,r0+(r1-r0)*t,t>.15&&t<.4&&k%2?H1:(k%3?H0:HD));}};
  // 뒤로 늘어지는 머리 (얼굴 뒤 레이어)
  const backHair=()=>{
    if(st==='long'){for(let y=Math.round(cy);y<hy+38;y++){const t=(y-cy)/(hy+38-cy);const w=rx*(1.05-.3*t);for(let x=Math.round(cx-w);x<=Math.round(cx+w);x++)gset(g,x,y,(x-Math.round(cx-w))%4===1?H1:(x>cx+w*.4?HD:H0));}}
    if(st==='bob'){for(let y=Math.round(cy-2);y<hy+22;y++)for(let x=Math.round(cx-rx-2);x<=Math.round(cx+rx+1);x++)gset(g,x,y,x>cx+rx*.5?HD:H0);}
    if(st==='twin'){tail(cx-rx-1,hy+9,cx-rx-3,hy+30,4.2,2.2);tail(cx+rx,hy+9,cx+rx+2,hy+30,4.2,2.2);}
    if(st==='perm'){for(let a=0;a<14;a++){const t=a/14*Math.PI*2;if(Math.sin(t)>.55)continue;gdisc(g,cx+Math.cos(t)*(rx+1),cy-2+Math.sin(t)*(ry+1),3.6,a%2?H0:HD);}}
  };
  if(view==='front'){
    backHair();
    for(let y=hy;y<hy+25;y++)for(let x=hx-2;x<hx+31;x++)if(inH(x,y))gset(g,x,y,x+.5>cx+rx*.55?sk[1]:sk[0]);
    if(SHORT){for(let y=Math.round(cy);y<cy+5;y++){gset(g,hx-1,y,sk[0]);gset(g,hx,y,sk[0]);gset(g,hx+28,y,sk[1]);gset(g,hx+29,y,sk[1]);}gset(g,hx,Math.round(cy)+2,sk[1]);gset(g,hx+28,Math.round(cy)+2,shade(sk[1],.9));}
    // 앞머리 라인
    const hl=x=>{const n=(x+.5-cx)/rx;switch(st){
      case 'sports':return hy+8+((x>>1)%2)+(Math.abs(n)>.8?6:0);
      case 'spiky':return hy+7+((x>>1)%3===0?2:0)+(Math.abs(n)>.82?5:0);
      case 'bowl':return hy+10+(Math.abs(n)>.78?6:0);
      case 'buzz':return hy+4+(Math.abs(n)>.88?4:0);
      case 'mohawk':return Math.abs(n)<.24?hy+5:hy+3;
      case 'perm':return hy+8+(((x>>1)%2)?1:0)+(Math.abs(n)>.78?7:0);
      default:return hy+6+Math.round((x-hx)*.16)+((x>>1)%2)+(Math.abs(n)>.74?14:0);}};
    for(let y=hy-2;y<hy+25;y++)for(let x=hx-2;x<hx+31;x++){if(!inH(x,y,st==='buzz'||st==='mohawk'?0:1.2))continue;if(y>=hl(x))continue;
      let c=hairPix(x,y);if(st==='buzz')c=(x+y)%2?H1:H0;if(st==='mohawk'&&Math.abs(x+.5-cx)>3.5)c=(x+y)%2?stub:shade(stub,.9);if(y>=hl(x)-1&&st!=='buzz')c=HD;gset(g,x,y,c);}
    if(st==='spiky')for(const dx of [-10,-5,0,5,10]){const bx=cx+dx;for(let k=0;k<7;k++){const w=Math.max(0,3-k*.45);for(let x=Math.round(bx-w);x<=Math.round(bx+w);x++)gset(g,x,hy+2-k+(Math.abs(dx)>6?2:0),k>4?H1:H0);}}
    if(st==='mohawk')for(let k=0;k<6;k++)grect(g,Math.round(cx)-2,hy-k,4,1,k>3?H1:H0);
    if(st==='pony'){tail(cx+rx+1,hy+4,cx+rx+5,hy+22,3.6,2);gmap(g,['RR.RR','RRRRR','RR.RR'],Math.round(cx+rx-2),hy+1,{R:'#ff6aa0'});}
    if(st==='twin')for(const tx of [cx-rx-2,cx+rx-1])grect(g,Math.round(tx),hy+7,3,2,'#ff6aa0');
    // 눈 · 눈썹 · 입
    const ir=irisOf(look);const em=EYE2[expr==='win'||expr==='roar'||expr==='lose'?expr:(expr==='fire'?'sharp':look.eye||'round')]||EYE2.round;
    const ep={K:INK,w:'#ffffff',D:shade(ir,.55),I:ir,L:shade(ir,1.5),k:shade(sk[1],.82),T:'#8ad8ff'};
    const ey=hy+11,exL=Math.round(cx)-9,exR=Math.round(cx)+4;
    gmap(g,em,exL,ey,ep);gmap(g,em,exR,ey,ep,true);
    if(em===EYE2.round||em===EYE2.sharp){gset(g,exL-1,ey+(em===EYE2.round?0:1),INK);gset(g,exR+5,ey+(em===EYE2.round?0:1),INK);}
    const bc=shade(hr[0],.8);const bt=expr==='fire'||expr==='roar'||look.brow==='angry'?'a':expr==='lose'?'s':'c';
    const brow=(x0,f)=>{const P=bt==='a'?[[0,0],[1,0],[2,1],[3,1],[4,2]]:bt==='s'?[[0,2],[1,1],[2,1],[3,0],[4,0]]:[[0,1],[1,0],[2,0],[3,0],[4,1]];P.forEach(([i,j])=>gset(g,f?x0+4-i:x0+i,ey-3+j,bc));};
    brow(exL,false);brow(exR,true);
    for(const bx of [exL-1,exR+2]){gset(g,bx,ey+7,'#ff9aaa');gset(g,bx+1,ey+7,'#ffb4c0');gset(g,bx+2,ey+7,'#ff9aaa');}
    gset(g,Math.round(cx),ey+6,sk[1]);
    const my=ey+9,mx=Math.round(cx);
    switch(expr){
      case 'win':grect(g,mx-2,my,5,1,INK);grect(g,mx-2,my+1,5,1,'#b02840');grect(g,mx-1,my+2,3,1,'#ff8a9a');break;
      case 'roar':grect(g,mx-3,my-1,7,4,'#7a1424');grect(g,mx-2,my-1,5,1,'#ffffff');grect(g,mx-1,my+2,3,1,'#ff7a8a');break;
      case 'fire':grect(g,mx-2,my,5,2,'#ffffff');grect(g,mx-2,my-1,5,1,'#8a3a3a');grect(g,mx-2,my+2,5,1,'#8a3a3a');break;
      case 'lose':gset(g,mx-1,my+1,'#8a3a3a');gset(g,mx,my,'#8a3a3a');gset(g,mx+1,my+1,'#8a3a3a');break;
      default:gset(g,mx-1,my,'#a04a50');gset(g,mx,my+1,'#a04a50');gset(g,mx+1,my,'#a04a50');}
    if(look.mark==='freckle'){const fc=shade(sk[1],.85);for(const [dx,dy] of [[-9,8],[-7,9],[-10,10],[7,8],[9,9],[10,10]])gset(g,mx+dx,ey+dy,fc);}
    if(look.mark==='mole')gset(g,mx+5,ey+10,'#4a2a2a');
    if(look.acc==='bandaid'){grect(g,mx+6,ey+7,4,2,'#f4e0c4');gset(g,mx+7,ey+7,'#d8b898');}
    if(look.acc==='glasses'){const fr='#5a3a6a';for(const ex of [exL,exR]){for(let i=0;i<7;i++){gset(g,ex-1+i,ey-1,fr);gset(g,ex-1+i,ey+6,fr);}for(let j=0;j<6;j++){gset(g,ex-1,ey+j,fr);gset(g,ex+5,ey+j,fr);}}grect(g,exL+6,ey+1,exR-exL-7,1,fr);}
    if(look.acc==='squareg'){const fr='#1a1a2a';for(const ex of [exL,exR]){grect(g,ex-2,ey-1,9,2,fr);grect(g,ex-2,ey+5,9,1,fr);for(let j=0;j<6;j++){gset(g,ex-2,ey+j,fr);gset(g,ex+6,ey+j,fr);}}}
    if(look.acc==='sportg'){grect(g,hx,ey-2,28,8,'#1a1a2a');for(let x=hx+1;x<hx+27;x++)for(let y=ey-1;y<ey+5;y++)gset(g,x,y,mixc('#38c8f0','#9a5aff',(x-hx)/27));for(let i=0;i<4;i++)gset(g,exL+i,ey+i-1,'#ffffff');}
  }else{
    backHair();
    for(let y=hy-2;y<hy+25;y++)for(let x=hx-2;x<hx+31;x++){if(!inH(x,y,st==='buzz'||st==='mohawk'?0:1.2))continue;let c=hairPix(x,y);
      if(st==='buzz')c=(x+y)%2?H1:H0;if(st==='mohawk')c=Math.abs(x+.5-cx)<4?(Math.abs(x+.5-cx)<1.5?H1:H0):((x+y)%2?stub:shade(stub,.9));gset(g,x,y,c);}
    if(SHORT||st==='bowl'){for(let y=hy+19;y<hy+25;y++)for(let x=Math.round(cx-5);x<Math.round(cx+5);x++)if(inH(x,y))gset(g,x,y,y===hy+19&&x%2?HD:sk[1]);}
    if(SHORT){for(let y=Math.round(cy);y<cy+5;y++){gset(g,hx-1,y,sk[0]);gset(g,hx,y,sk[0]);gset(g,hx+28,y,sk[1]);gset(g,hx+29,y,sk[1]);}}
    if(st==='spiky')for(const dx of [-10,-5,0,5,10]){const bx=cx+dx;for(let k=0;k<7;k++){const w=Math.max(0,3-k*.45);for(let x=Math.round(bx-w);x<=Math.round(bx+w);x++)gset(g,x,hy+2-k+(Math.abs(dx)>6?2:0),k>4?H1:(dx>0?HD:H0));}}
    if(st==='mohawk')for(let k=0;k<6;k++)grect(g,Math.round(cx)-2,hy-k,4,1,k>3?H1:H0);
    if(st==='pony'){tail(cx,hy+12,cx+1,hy+32,4.4,2.2);gmap(g,['RR.RR','RRRRR','RR.RR'],Math.round(cx)-2,hy+9,{R:'#ff6aa0'});}
    if(st==='twin')for(const tx of [cx-rx-2,cx+rx-1])grect(g,Math.round(tx),hy+7,3,2,'#ff6aa0');
    if(GLASSES.includes(look.acc)){const fr='#1a1a2a';if(look.acc==='sportg')grect(g,hx-1,hy+11,30,2,fr);else{grect(g,hx-1,hy+11,2,1,fr);grect(g,hx+27,hy+11,2,1,fr);}}
  }
  // 소품: 1배 소품을 2배 업스케일
  const items=[];if(look.gear)items.push(look.gear);if(look.acc==='band')items.push('band');
  if(items.length){const tg=grid(30,26);items.forEach(it=>headGear(tg,it,uni,view,8,8));
    for(let y=0;y<26;y++)for(let x=0;x<30;x++){const c=tg[y][x];if(!c)continue;const X=hx+(x-8)*2,Y=hy+(y-8)*2;gset(g,X,Y,c);gset(g,X+1,Y,c);gset(g,X,Y+1,shade(c,.92));gset(g,X+1,Y+1,shade(c,.92));}}
}

/* ================= 체형 (SD 2.5등신) ================= */
const CUTE={
  kid:{th:6,tw:[8,9,9,9,8,8],leg:3,lw:2,arm:5,aw:2},
  slim:{th:9,tw:[8,9,9,8,8,8,8,8,8],leg:6,lw:2,arm:8,aw:2},
  std:{th:8,tw:[10,11,11,10,10,10,10,10],leg:5,lw:2,arm:7,aw:2},
  muscle:{th:8,tw:[13,14,14,12,11,10,10,10],leg:5,lw:3,arm:7,aw:3},
  big:{th:9,tw:[11,13,14,15,15,15,14,13,12],leg:4,lw:3,arm:7,aw:3},
  elder:{th:9,tw:[8,9,9,9,9,9,9,9,9],leg:5,lw:2,arm:8,aw:2},
};
/* 포즈: c 웅크림 j 점프 l 기울기 hd 고개 R/L [팔꿈치dx,dy,손dx,dy] f [왼발dx,dy,오른발dx,dy] k 무릎 p 라켓방향 bf 백면(검정) e 표정 sq 스쿼시
   준비 자세 = 다리 넓게 · 무릎 굽힘 · 상체 숙임 · 라켓 몸 앞 */
const RDY={c:2,hd:1,R:[3,2,5,4],L:[-3,2,-4,4],f:[-3,0,3,0],k:2,p:[1,-2]};
const ANIM={
  idle:{fps:3,loop:true,f:[RDY,{...RDY,c:3,R:[3,2,5,5],L:[-3,2,-4,5]}]},
  run:{fps:12,loop:true,f:[{...RDY,f:[-4,0,2,-1]},{...RDY,c:3},{...RDY,f:[-2,-1,4,0]},{...RDY,c:3}]},
  fh:{fps:14,f:[{c:3,hd:1,l:1,R:[4,3,8,6],L:[-3,1,-5,2],f:[-3,0,3,0],k:2,p:[1,1],e:'fire'},{c:2,R:[5,0,8,-2],L:[-3,2,-4,4],f:[-3,0,3,0],k:2,p:[1,-1],e:'fire'},{c:1,l:-1,R:[2,-3,-2,-8],L:[-3,2,-3,5],f:[-3,0,3,-1],k:1,p:[-1,-1],e:'fire'},{...RDY,R:[2,-1,1,-4],p:[0,-1]}]},
  bh:{fps:14,f:[{c:3,hd:1,l:-1,R:[1,2,-4,3],L:[-3,2,-5,3],f:[-3,0,3,0],k:2,p:[-1,0],bf:1,e:'fire'},{c:2,R:[2,1,0,-1],L:[-3,2,-4,4],f:[-3,0,3,0],k:2,p:[0,-1],bf:1,e:'fire'},{c:2,l:1,R:[3,0,6,-3],L:[-3,2,-4,4],f:[-3,0,3,0],k:2,p:[1,-1],bf:1},{...RDY,bf:1}]},
  cut:{fps:12,f:[{c:1,R:[4,-1,6,-5],L:[-3,2,-4,4],f:[-3,0,3,0],k:1,p:[1,-1]},{c:2,R:[4,2,6,3],L:[-3,2,-4,4],f:[-3,0,3,0],k:2,p:[1,1],e:'fire'},{c:3,hd:1,R:[3,4,2,8],L:[-3,2,-4,4],f:[-3,0,3,0],k:2,p:[0,1],sq:1}]},
  block:{fps:8,f:[{...RDY,R:[3,1,5,-1],p:[0,-1],e:'fire'},{...RDY,R:[3,1,5,0],p:[0,-1]}]},
  bblock:{fps:8,f:[{...RDY,R:[0,1,-3,-1],p:[0,-1],bf:1,e:'fire'},{...RDY,R:[0,1,-3,0],p:[0,-1],bf:1}]},
  smash:{fps:10,f:[{c:2,R:[3,-2,5,-6],L:[-2,-1,-3,-5],f:[-3,0,3,0],k:2,p:[1,-1],sq:1,e:'fire'},{j:-7,R:[2,-4,2,-9],L:[-2,-3,-4,-6],f:[-2,-1,2,-1],p:[0,-1],e:'fire',st:1},{j:-5,l:1,R:[4,0,6,3],L:[-2,2,-3,4],f:[-2,-1,2,-1],p:[1,1],e:'fire'},{c:3,R:[2,3,-1,6],L:[-2,3,-2,6],f:[-3,0,3,0],k:2,p:[-1,1],sq:1}]},
  serve:{fps:6,f:[{c:1,R:[3,2,5,4],L:[-1,-2,-1,-7],f:[-2,0,3,0],p:[1,0]},{c:2,l:1,R:[4,0,7,-1],L:[-1,-2,-1,-6],f:[-2,0,3,0],k:1,p:[1,-1],e:'fire'},{c:2,l:-1,R:[1,2,-3,3],L:[-2,3,-2,5],f:[-2,0,3,0],k:1,p:[-1,0]}]},
  win:{fps:4,loop:true,f:[{R:[1,-4,2,-9],L:[-1,-4,-2,-9],p:[0,-1],e:'win',sq:1},{j:-4,R:[2,-4,3,-9],L:[-2,-4,-3,-9],f:[-1,-1,1,-1],p:[0,-1],e:'win',st:1}]},
  lose:{fps:2,loop:true,f:[{c:1,hd:1,R:[1,4,1,8],L:[-1,4,-1,8],k:1,p:[0,1],e:'lose'},{c:2,hd:1,l:1,R:[2,4,2,8],L:[-1,4,0,8],k:2,p:[0,1],e:'lose'}]},
  sit:{fps:1,loop:true,f:[{R:[2,3,4,5],L:[-2,3,-4,5],p:[1,0]}]},
  cheer:{fps:5,loop:true,f:[{R:[2,-3,4,-8],L:[-2,3,-1,6],p:[0,-1],e:'win'},{j:-2,R:[3,-3,5,-9],L:[-2,3,-1,6],p:[0,-1],e:'win'}]},
  // 세리머니
  fist:{fps:5,loop:true,f:[{c:1,R:[3,-1,4,-6],L:[-2,3,-2,6],f:[-2,0,2,0],p:[0,-1],e:'fire'},{c:3,R:[3,2,4,0],L:[-2,3,-2,6],f:[-3,0,3,0],k:2,p:[0,-1],e:'roar'}]},
  roar:{fps:6,loop:true,f:[{R:[4,1,8,3],L:[-4,1,-8,3],f:[-3,0,3,0],k:1,p:[1,1],e:'roar',st:1},{j:-1,R:[4,0,8,1],L:[-4,0,-8,1],f:[-3,0,3,0],k:1,p:[1,0],e:'roar',st:1}]},
  wave:{fps:6,loop:true,f:[{R:[2,-4,4,-9],L:[-2,3,-1,6],f:[-2,0,2,0],p:[0,-1],e:'win'},{R:[3,-4,7,-8],L:[-2,3,-1,6],f:[-2,0,2,0],p:[1,-1],e:'win'}]},
  vsign:{fps:4,loop:true,f:[{c:1,R:[2,-1,1,-6],L:[-2,3,-1,6],f:[-2,0,2,0],p:[0,-1],e:'win'},{j:-2,R:[2,-1,1,-7],L:[-2,1,-4,-1],f:[-1,-1,1,-1],p:[0,-1],e:'win'}]},
};
// 전형별 스탠스 보정 (준비·이동 자세)
function stylePose(F,st,anim){
  if(!st||!['idle','run','block','bblock'].includes(anim))return F;
  const f=F.f||[0,0,0,0];
  switch(st){
    case 'chop':return {...F,c:(F.c||0)+1,f:[f[0]-1,f[1],f[2]+1,f[3]],p:anim==='idle'?[1,-1]:F.p};
    case 'speed':return {...F,c:Math.max(1,(F.c||0)-1),hd:0,R:anim==='idle'?[3,0,4,-1]:F.R,p:anim==='idle'?[0,-1]:F.p};
    case 'loop':return {...F,f:[f[0]-1,f[1],f[2]+1,f[3]],l:(F.l||0)+(anim==='idle'?1:0)};
    case 'trick':return {...F,L:anim==='idle'?[-3,1,-5,1]:F.L};
  }return F;
}
const sprCache=new Map();
const SPR_W=32,SPR_H=42,SPR_FOOT=39;
// res=2 → 64×84 근경용 고해상도 (같은 골격을 2배 정밀도로 그림)
function genSprite(look,uni,view='back',anim='idle',frame=0,hand='R',res=1){
  const key=JSON.stringify([look,uni,view,anim,frame,hand,res]);let r=sprCache.get(key);if(r)return r;
  const R=res;const A=ANIM[anim]||ANIM.idle;const nf=A.f.length;frame=((Math.floor(frame)||0)%nf+nf)%nf;const F=stylePose(A.f[frame],look.st,anim);
  const B=CUTE[look.body]||CUTE.std;const g=grid(SPR_W*R,SPR_H*R);const cx=16*R,footY=SPR_FOOT*R;
  const sk=SKINS[look.skin]||SKINS[0];const uc=uni.c,us=shade(uni.c,.78),uh=shade(uni.c,1.18),ua=uni.c2,sh=uni.sh||SHORTS_C;
  const legN=Math.max(2,B.leg+(look.ht||0));const crouch=Math.min((F.c||0)+(F.sq?1:0),legN-1)*R,lean=(F.l||0)*R,sc=B.arm/7*R;
  const hipY=footY-R-legN*R+crouch,shortsTop=hipY-3*R,torsoTop=shortsTop-B.th*R+(F.st?-R:0),headTop=torsoTop-11*R+(F.hd||0)*R;
  const sw=B.tw[0]*R+R;const shL=[cx-Math.floor(sw/2)+lean,torsoTop+2*R],shR=[cx+Math.ceil(sw/2)-1+lean,torsoTop+2*R];
  const aw=B.aw*R;
  const arm=(s,spec)=>{const e=[s[0]+spec[0]*sc,s[1]+spec[1]*sc],h=[s[0]+spec[2]*sc,s[1]+spec[3]*sc];
    gline(g,s[0],s[1],e[0],e[1],sk[0],aw);gline(g,e[0],e[1],h[0],h[1],sk[0],aw);
    if(R>1)gline(g,e[0]+1,e[1]+1,h[0]+1,h[1]+1,sk[1],1);
    gline(g,s[0],s[1],s[0]+(e[0]-s[0])*.5,s[1]+(e[1]-s[1])*.5,uc,aw+(R>1?1:0));
    if(look.acc==='wrist'){const wx=s[0]+(h[0]-s[0])*.8,wy=s[1]+(h[1]-s[1])*.8;gdisc(g,wx,wy,R>1?1.6:.5,accCol(uni));}
    gdisc(g,h[0],h[1],(B.aw>2?1.4:1)*R+(R>1?.3:0),sk[0]);return h;};
  arm(shL,F.L);
  // 다리·신발 (넓은 스탠스)
  const lw=B.lw*R,fd=F.f||[0,0,0,0],k=(F.k||0)*R;
  const hl=[cx-lw,hipY],hr2=[cx+R,hipY];
  const fL=[cx-3*R-(B.lw>2?R:0)+fd[0]*R,footY+fd[1]*R],fR=[cx+2*R+fd[2]*R,footY+fd[3]*R];
  const kL=[(hl[0]+fL[0])/2-k,(hipY+fL[1])/2],kR=[(hr2[0]+fR[0])/2+k,(hipY+fR[1])/2];
  gline(g,hl[0],hl[1],kL[0],kL[1],sk[0],lw);gline(g,kL[0],kL[1],fL[0],fL[1]-2*R,sk[0],lw);
  gline(g,hr2[0],hr2[1],kR[0],kR[1],sk[1],lw);gline(g,kR[0],kR[1],fR[0],fR[1]-2*R,sk[1],lw);
  const shoe=uni.shoe||'#ff5a6a';
  for(const [fx,fy,dir] of [[fL[0],fL[1],-1],[fR[0],fR[1],1]]){const x0=fx-(dir<0?R:0);
    grect(g,x0,fy-R,lw+R,2*R,shoe);grect(g,x0,fy+R-1,lw+R,1,shade(shoe,.7));gset(g,fx+(dir<0?-R:lw),fy-R,'#ffffff');grect(g,fx,fy-2*R,lw,R,'#f4f6ff');
    if(R>1){gset(g,x0+2,fy-R,'#ffffff');gset(g,x0+3,fy-R+1,shade(shoe,.85));grect(g,fx,fy-3*R,lw,1,'#dfe4f2');}}
  // 반바지
  const bw=B.tw[B.th-1]*R+R,bx=cx-Math.floor(bw/2);grect(g,bx,shortsTop,bw,3*R,sh);for(let y=shortsTop;y<shortsTop+3*R;y++){gset(g,bx+bw-1,y,shade(sh,.75));if(R>1){gset(g,bx+bw-2,y,shade(sh,.85));gset(g,bx+1,y,ua);}}
  grect(g,cx-R,shortsTop+2*R,2*R,R,null);
  // 몸통 (패턴은 1배 좌표계로 환산해 동일 디자인 유지)
  const th=B.th*R+(F.st?R:0),TH=Math.ceil(th/R);
  for(let j=0;j<th;j++){const J=Math.floor(j/R);const w=B.tw[Math.min(J,B.th-1)]*R;const W1=w/R;const lj=Math.round(lean*(1-j/th));const x0=cx-Math.floor(w/2)+lj;const y=torsoTop+j;
    for(let i=0;i<w;i++){if(j<R&&(i<R||i>=w-R))continue;const I=Math.floor(i/R);let c=i>=w-2*R?us:i<R?uh:uc;if(R>1&&i===w-1)c=shade(uc,.66);const x=x0+i;const X=16+Math.floor((x-cx)/R);
      switch(uni.pat){
        case 'stripe':if(J%3===1)c=ua;break;
        case 'wave':if(J===Math.floor(TH/2)+((I>>1)%2))c=ua;break;
        case 'v':if(view==='front'&&Math.abs(X-16+.5)-.5===J&&J<3)c=ua;break;
        case 'sash':if((I-J===1)||(I-J===2))c=ua;break;
        case 'dot':if((I+J*2)%4===1&&J>0&&I<W1-1)c=ua;break;
        case 'side':if(I===1||I===W1-3)c=ua;break;
        case 'check':if(J>0&&(I+J)%2===0&&J<TH-1&&I<W1-2)c=ua;break;
        case 'plain':if(J===0&&Math.abs(X-16+.5)<2)c=ua;break;
        case 'sailor':if(view==='front'){if(J<2)c=J===1?ua:'#ffffff';if(J<2&&Math.abs(X-16+.5)<2-J)c=sk[0];if(J===2&&Math.abs(X-16+.5)<1.5)c='#ff4a5a';}else if(J<3)c=J===1?ua:'#ffffff';break;
        case 'tie':if(view==='front'){if(Math.abs(X-16+.5)<1.5&&J<3)c='#ffffff';if(X===16&&J>0&&J<TH-1)c='#ff4a6a';}break;
        case 'flame':if(J>=TH-3){const hgt=(I*7)%3;if(TH-1-J<=hgt)c=(TH-1-J)===hgt?'#ffe24a':'#ff7a2a';}break;
        case 'coat':if(I<2||I>=W1-2)c=I===W1-1?'#c8ccd8':'#f4f6ff';if(view==='front'&&J===3&&I===W1-4)c='#7fe0ff';break;
        case 'dobok':if(view==='front'){const d=Math.abs(X-16+.5)-.5;if(Math.abs(d-(3-J))<.6&&J<4)c=ua;}if(J===TH-1)c='#2a2a3a';break;
        case 'hawaii':if((I*3+J*5)%7===0&&I<W1-2)c=ua;if((I*3+J*5)%7===1&&I<W1-2)c='#ffe24a';break;
      }
      if(R>1&&c===uc&&((i+j)%9===0&&j>4&&j<th-3&&i>3&&i<w-4))c=shade(uc,.9);
      gset(g,x,y,c);}}
  if(view==='back'&&!['suit','coat'].includes(uni.pat)){const nx=cx+lean;if(R>1){grect(g,nx-4,torsoTop+1,8,2,ua);}else [[-1,2],[0,2],[0,3],[0,4],[-1,4]].forEach(([dx,dy])=>gset(g,nx+dx,torsoTop+dy,ua));}
  if(uni.pat==='suit'&&view==='front'){for(let j=0;j<3*R;j++){gset(g,cx-R+lean,torsoTop+j,'#f4f6ff');gset(g,cx+lean,torsoTop+j,'#f4f6ff');}for(let j=R;j<th-R;j++)gset(g,cx+lean,torsoTop+j,'#c4202f');}
  // 고해상도: 등판 스폰서 / 가슴 패치
  if(R>1&&uni.sp&&!['suit'].includes(uni.pat)){const txt=String(uni.sp).slice(0,5).toUpperCase();const tw=txt.length*4-1;
    if(view==='back'){const tx=cx+lean-Math.floor(tw/2),ty=torsoTop+5;grect(g,tx-1,ty-1,tw+2,7,shade(uc,.6));textGrid(g,txt,tx,ty,'#ffffff');}
    else{const px0=cx+lean+2;grect(g,px0,torsoTop+4,7,4,'#ffffff');grect(g,px0+1,torsoTop+5,5,2,ua==='#ffffff'?uc:ua);}}
  // 머리
  if(R>1)drawHead2(g,look,uni,view,cx-14+lean,headTop,F.e);else drawHead(g,look,uni,view,cx-7+lean,headTop,F.e);
  // 라켓 팔 (앞면 빨강 = 포핸드 / 뒷면 검정 = 백핸드)
  const h=arm(shR,F.R);
  if(uni.pat!=='suit'){const pd=F.p||[1,-1];const m=Math.hypot(pd[0],pd[1])||1;let dx=pd[0]/m,dy=pd[1]/m;
    const pen=look.gr==='pen';if(pen){const t=dx;dx=dx*.6-dy*.4;dy=dy*.6+t*.4+.35;const m2=Math.hypot(dx,dy);dx/=m2;dy/=m2;}
    const hl2=(pen?1.4:2)*R;gline(g,h[0],h[1],h[0]+dx*hl2,h[1]+dy*hl2,'#b07a3a',R>1?3:2);if(R>1)gline(g,h[0],h[1],h[0]+dx*hl2,h[1]+dy*hl2,'#e0b070',1);
    const bc=[h[0]+dx*(hl2+2.6*R),h[1]+dy*(hl2+2.6*R)];const rub=look.rb||look.rubber||'inv';const back=!!F.bf;
    const face=back?'#2a2a34':rub==='short'?'#ff5a6e':'#ee2a44',hi=back?'#6a6a7a':'#ff9aa8',hi2=back?'#9a9aaa':'#ffd0d8';
    if(R>1)gdisc(g,bc[0],bc[1],2.6*R+.6,'#d8a060');
    gdisc(g,bc[0],bc[1],2.6*R,face);
    if(rub==='long'&&!back){for(let yy=-2*R;yy<=2*R;yy++)for(let xx=-2*R;xx<=2*R;xx++)if((xx+yy)%2===0&&xx*xx+yy*yy<6*R*R)gset(g,bc[0]+xx,bc[1]+yy,'#ffb0bc');}
    gset(g,bc[0]-R,bc[1]-R,hi);gset(g,bc[0]-R,bc[1]-2*R,hi2);if(R>1){gset(g,bc[0]-3,bc[1]-1,hi);gset(g,bc[0]-1,bc[1]-3,hi);}}
  const out=goutline(g,.42);const mirror=(view==='front')!==(hand==='L');const W2=SPR_W*R;
  r={img:gcanvas(out,mirror),hand:{x:mirror?W2-1-h[0]:h[0],y:h[1]},mirror,res:R};sprCache.set(key,r);
  if(sprCache.size>2400){const it=sprCache.keys();for(let i=0;i<600;i++)sprCache.delete(it.next().value);}
  return r;
}
// 3×5 폰트를 픽셀 그리드에 찍기
function textGrid(g,txt,x,y,col){for(let n=0;n<txt.length;n++){const f=FONT3[txt[n]]||FONT3[' '];for(let i=0;i<15;i++)if(f[i]==='1')gset(g,x+n*4+(i%3),y+Math.floor(i/3),col);}}
/* ================= 64px 초상화 (귀여운 SD) ================= */
const porCache=new Map();
const EYE={
  normal:['.KKKKKK.','KKKKKKKK','KWWDDDDK','KWWDIIDK','KDDIIIIK','KDIIIILK','KIIILLwK','.KIILLK.','..KKKK..'],
  fire:['........','KKKKKKKK','KKKKKKKK','KWWDDDDK','KWDIIIDK','KDIIIILK','KIIILwLK','.KILLLK.','..KKKK..'],
  win:['........','........','..KKKK..','.K....K.','K......K','........','........','........','........'],
  shock:['.KKKKKK.','KEEEEEEK','KEEDDEEK','KEDIIDEK','KEDIWDEK','KEEDDEEK','KEEEEEEK','.KKKKKK.','........'],
  sad:['........','........','KKKKKKKK','KWWDDDDK','KWDIIIDK','KDIIIILK','TIIILwLT','.TTTTTT.','..TTTT..'],
  sleepy:['........','........','........','KKKKKKKK','KKWDDDKK','.DIIIIL.','.IIILwL.','..KKKK..','........'],
  roar:['K.......','KKK.....','..KKK...','....KKK.','..KKK...','KKK.....','K.......','........','........'],
};
const POR_SHAPE={elder:{W:33,H:35,top:16},kid:{W:38,H:32,top:20},slim:{W:32,H:35,top:16},std:{W:35,H:33,top:18},muscle:{W:36,H:33,top:18},big:{W:40,H:33,top:18}};
function portrait(look,uni,expr='normal'){
  const key=JSON.stringify([look,uni,expr]);let cached=porCache.get(key);if(cached)return cached;
  const N=64,g=grid(N,N);const sk=SKINS[look.skin]||SKINS[0],hr=hairPair(look);const skL=sk[0],skD=sk[1];
  const SH=POR_SHAPE[look.body]||POR_SHAPE.std;const cx=32,top=SH.top,Hh=SH.H,W=SH.W,chin=top+Hh;
  const hwAt=y=>{const t=(y-top)/Hh;if(t<0||t>1)return -1;let w;if(t<.55){const a=(.55-t)/.55;w=Math.sqrt(Math.max(0,1-a*a*.85));}else{const a=(t-.55)/.45;w=1-.5*Math.pow(a,2.1);}return W/2*Math.max(.1,w);};
  // 어깨·옷
  const bodyW={kid:40,slim:40,std:44,muscle:52,big:54}[look.body]||44;
  for(let y=54;y<N;y++){const t=(y-54)/9;const hw=Math.round(W*.3+(bodyW/2-W*.3)*Math.min(1,t*1.6));
    for(let x=cx-hw;x<=cx+hw;x++){let c=x>cx+hw*.55?shade(uni.c,.8):uni.c;const i=x-(cx-hw),j=y-54,d=Math.abs(x-cx);
      switch(uni.pat){case 'stripe':if(j%3===2)c=uni.c2;break;case 'wave':if(j===4+((i>>2)%2))c=uni.c2;break;case 'dot':case 'hawaii':if(i%5===2&&j%3===1)c=uni.c2;break;case 'check':if(((i>>1)+(j>>1))%2===0&&j>1)c=uni.c2;break;case 'side':if(d>hw-4&&d<hw-1)c=uni.c2;break;
        case 'sailor':if(j<4&&d>=Math.max(0,4-j))c=j===2?uni.c2:'#ffffff';if(j<4&&d<4-j)c=skL;if(j===4&&d<2)c='#ff4a5a';break;
        case 'tie':if(d<=Math.max(1,5-j))c='#ffffff';if(d<=1&&j>0)c='#ff4a6a';break;
        case 'suit':if(d<=Math.max(1,6-j)){c='#f4f6ff';if(d<=1&&j>0)c='#c4202f';}break;
        case 'flame':if(j>=6&&((i*7)%3)>=8-j)c=j===6?'#ffe24a':'#ff7a2a';break;
        case 'coat':if(d>hw-6)c='#f4f6ff';break;
        case 'dobok':if(Math.abs(d-(6-j))<1&&j<7)c=uni.c2;break;
        case 'v':if(Math.abs(d-(5-j))<1&&j<5)c=uni.c2;break;}
      gset(g,x,y,c);}}
  // 목
  const nw=Math.round(W*.13);for(let y=chin-3;y<=55;y++)for(let x=cx-nw;x<=cx+nw;x++)gset(g,x,y,y<chin+2?skD:skL);
  // 얼굴
  for(let y=top;y<=chin;y++){const hw=hwAt(y);if(hw<0)continue;for(let x=Math.round(cx-hw);x<=Math.round(cx+hw);x++){let c=skL;if(x>cx+hw*.62)c=skD;gset(g,x,y,c);}}
  const e0=top+Math.round(Hh*.46);for(let y=e0;y<e0+5;y++){const hw=hwAt(y);gset(g,Math.round(cx-hw)-1,y,skL);gset(g,Math.round(cx+hw)+1,y,skD);if(y>e0&&y<e0+4){gset(g,Math.round(cx-hw)-2,y,skL);gset(g,Math.round(cx+hw)+2,y,skD);}}
  // 눈
  const ey=top+Math.round(Hh*.5)-4,ex=Math.round(W*.22);const iris=irisOf(look);
  const em=expr==='normal'?(look.eye==='sharp'?EYE.fire:look.eye==='sleepy'?EYE.sleepy:EYE.normal):(EYE[expr]||EYE.normal);const ep={K:INK,W:'#ffffff',w:'#ffffff',D:shade(iris,.6),I:iris,L:shade(iris,1.5),E:'#ffffff',T:'#9ad8ff'};
  gmap(g,em,cx-ex-4,ey,ep);gmap(g,em,cx+ex-3,ey,ep,true);
  if(look.mark==='freckle'){const fc=shade(skD,.88);for(const s of [-1,1])for(const [dx,dy] of [[0,0],[2,1],[4,0],[1,2],[3,2]])gset(g,cx+s*(ex+1+dx)-(s<0?4:0),ey+12+dy,fc);}
  if(look.mark==='mole')gset(g,cx+ex+2,ey+15,'#4a2a2a');
  // 볼터치
  for(const bx of [cx-ex-5,cx+ex+1])for(let i=0;i<5;i++){gset(g,bx+i,ey+10,(i%2)?'#ffb0bc':'#ff9aaa');if(i>0&&i<4)gset(g,bx+i,ey+11,'#ffc8d0');}
  // 눈썹
  const bc=shade(hr[0],.85);const bt=expr==='fire'||expr==='roar'?'fire':expr==='shock'?'up':expr==='sad'?'sad':look.brow==='angry'?'fire':'calm';
  const brow=(x0,flip)=>{const P=bt==='fire'?[[0,-3],[1,-3],[2,-2],[3,-2],[4,-1],[5,-1]]:bt==='sad'?[[0,-1],[1,-1],[2,-2],[3,-2],[4,-3],[5,-3]]:bt==='up'?[[1,-5],[2,-6],[3,-6],[4,-5]]:[[1,-3],[2,-4],[3,-4],[4,-3]];P.forEach(([i,j])=>gset(g,flip?x0+5-i:x0+i,ey+j,bc));};
  brow(cx-ex-3,false);brow(cx+ex-3,true);
  // 코·입
  gset(g,cx,ey+10,skD);
  const my=ey+14;
  switch(expr){
    case 'win':grect(g,cx-4,my,8,1,INK);for(let j=1;j<4;j++){const w=8-j*2+1;grect(g,cx-Math.floor(w/2),my+j,w,1,j===3?INK:j===2?'#ff7a8a':'#a02838');gset(g,cx-Math.floor(w/2)-1,my+j,INK);gset(g,cx+Math.ceil(w/2),my+j,INK);}grect(g,cx-3,my+1,6,1,'#ffffff');break;
    case 'shock':gdisc(g,cx,my+1,1.8,INK);gset(g,cx,my+1,'#6a1a2a');gset(g,cx-1,my+1,'#6a1a2a');break;
    case 'sad':[[-3,1],[-2,0],[-1,0],[0,1],[1,0],[2,0],[3,1]].forEach(([i,j])=>gset(g,cx+i,my+j,'#8a3a3a'));break;
    case 'roar':grect(g,cx-4,my-1,9,5,'#7a1424');grect(g,cx-3,my-1,7,1,'#ffffff');grect(g,cx-2,my+2,5,2,'#ff7a8a');break;
    case 'fire':grect(g,cx-2,my,4,1,'#8a3a3a');gset(g,cx-3,my+1,'#8a3a3a');gset(g,cx+2,my+1,'#8a3a3a');break;
    default:[[-3,0],[-2,1],[-1,1],[0,0],[1,1],[2,1],[3,0]].forEach(([i,j])=>gset(g,cx+i,my+j,'#a04a50'));}
  if(look.acc==='bandaid'){grect(g,cx+ex,ey+11,5,3,'#f4e0c4');gset(g,cx+ex+1,ey+12,'#d8b898');gset(g,cx+ex+3,ey+12,'#d8b898');}
  if(look.acc==='glasses'){const fr='#5a3a6a';for(const x0 of [cx-ex-5,cx+ex-4]){for(let a=0;a<40;a++){const t=a/40*Math.PI*2;gset(g,Math.round(x0+4.5+Math.cos(t)*5),Math.round(ey+4+Math.sin(t)*5.2),fr);}}grect(g,cx-ex+5,ey+2,cx+ex-4-(cx-ex+5),1,fr);}
  if(look.acc==='squareg'){const fr='#1a1a2a';for(const x0 of [cx-ex-5,cx+ex-4]){grect(g,x0-1,ey-1,12,2,fr);grect(g,x0-1,ey+8,12,1,fr);for(let j=0;j<10;j++){gset(g,x0-1,ey-1+j,fr);gset(g,x0+10,ey-1+j,fr);}}grect(g,cx-ex+6,ey+1,cx+ex-5-(cx-ex+6),1,fr);}
  if(look.acc==='sportg'){for(let x=cx-W/2-1;x<=cx+W/2+1;x++)for(let y=ey-2;y<ey+8;y++){const e=y===ey-2||y===ey+7;gset(g,x,y,e?'#1a1a2a':mixc('#38c8f0','#9a5aff',(x-cx+W/2)/W));}for(let i=0;i<6;i++)gset(g,cx-ex-3+i,ey+i,'#ffffff');}
  // 헤어
  const hcx=cx,hcy=top+Hh*.4,rx=W/2+3,ry=Hh*.52+3;const st=hairLeg(look);const fhw=y=>Math.max(0,hwAt(y));
  const inCap=(x,y,ex2=0)=>((x-hcx)/(rx+ex2))**2+((y-hcy)/(ry+ex2))**2<=1;
  const hl=x=>{const n=(x-cx)/(W/2);switch(st){case 'sports':return top+Hh*(.3-.06*n*n)+((x%5)<2?1:0);case 'spiky':{const s=((x-cx+60)%5)/5;return top+Hh*(.28+.1*(s<.5?s*2:2-s*2));}
    case 'bowl':return top+Hh*.4;case 'buzz':return top+Hh*.16;case 'mohawk':return top+Hh*.12;case 'bob':case 'twin':case 'long':return top+Hh*(.36+.04*n*n)+((x%6)<1?1:0);case 'perm':return top+Hh*(.3+.03*Math.sin(x*1.3))+((x%4)<2?1:0);case 'pony':return top+Hh*(.38-.18*((x-(cx-W/2))/W));}return top+Hh*.3;};
  const isHair=(x,y)=>{const ax=Math.abs(x-cx);
    switch(st){case 'sports':return inCap(x,y)&&(y<hl(x)||(y<top+Hh*.5&&ax>fhw(y)*.86));
      case 'spiky':{if(inCap(x,y,1)&&(y<hl(x)||(y<top+Hh*.5&&ax>fhw(y)*.86)))return true;if(y>=top-10&&y<=top+3){for(const xs of [cx-14,cx-7,cx,cx+7,cx+14]){const hg=y-(top-10);if(Math.abs(x-xs)<=hg*.42&&Math.abs(x-xs)<=4)return true;}}return false;}
      case 'bowl':return inCap(x,y,1.5)&&(y<hl(x)||(y<top+Hh*.66&&ax>fhw(y)*.78));
      case 'buzz':return inCap(x,y,-1.5)&&(y<hl(x)||(y<top+Hh*.4&&ax>fhw(y)*.9));
      case 'bob':return (inCap(x,y,1.5)&&y<hl(x))||(ax>=fhw(y)*.74&&ax<=W/2+4.5&&y>=top-1&&y<top+Hh*.98&&inCap(x,Math.min(y,hcy),2));
      case 'twin':{if(inCap(x,y,1.5)&&y<hl(x))return true;if(ax>=fhw(y)*.78&&ax<=W/2+3&&y>=top-1&&y<top+Hh*.62&&inCap(x,Math.min(y,hcy),2))return true;for(const s of [-1,1])for(let k=0;k<9;k++){const pcx=cx+s*(W/2+3+Math.sin(k*.6)*1.5),pcy=top+Hh*.3+k*3.6,pr=4.6-k*.32;if((x-pcx)**2+(y-pcy)**2<=pr*pr)return true;}return false;}
      case 'long':return (inCap(x,y,1.5)&&y<hl(x))||(ax>=fhw(Math.min(y,chin))*.74&&ax<=W/2+5-Math.max(0,y-chin)*.15&&y>=top-1&&y<63&&inCap(x,Math.min(y,hcy),2.5));
      case 'perm':{const a=Math.atan2(y-hcy,x-hcx);const e=2+1.8*Math.sin(a*9);return inCap(x,y,e)&&(y<hl(x)||(y<top+Hh*.62&&ax>fhw(y)*.8));}
      case 'mohawk':{if(ax<5&&y>=top-9&&y<hl(x)+4)return true;return inCap(x,y,-1.5)&&y<top+Hh*.3&&ax>fhw(y)*.5;}
      case 'pony':{if(inCap(x,y)&&(y<hl(x)||(y<top+Hh*.52&&ax>fhw(y)*.86)))return true;for(let k=0;k<9;k++){const pcx=cx+W/2+2.5+Math.sin(k*.5)*1.5,pcy=top+Hh*.12+k*3.4,pr=4.2-k*.3;if((x-pcx)**2+(y-pcy)**2<=pr*pr)return true;}return false;}}return false;};
  for(let y=0;y<(st==='long'?64:56);y++)for(let x=0;x<N;x++){if(!isHair(x,y))continue;let c=hr[0];
    if(st==='buzz')c=(x+y)%2?hr[1]:hr[0];
    else if(st==='mohawk'&&Math.abs(x-cx)>=5)c=(x+y)%2?mixc(hr[0],skL,.4):mixc(hr[0],skL,.55);
    else{const d=((x-hcx)/rx)**2+((y-hcy)/ry)**2;if(d>.5&&d<.66&&y<hcy-2)c=hr[1];if(d>=.66&&d<.72&&y<hcy-4&&(x+y)%3===0)c='#ffffff';
      if(y>=hl(x)-2&&y<hl(x)&&x%5===0&&Math.abs(x-cx)<W/2)c=shade(hr[0],.75);if(x>cx+W*.3&&y>hcy-ry*.4)c=shade(c,.85);}
    gset(g,x,y,c);}
  if(st==='twin')for(const s2 of [-1,1])gmap(g,['RR.RR','RRwRR','RR.RR'],Math.round(cx+s2*(W/2+3))-2,Math.round(top+Hh*.24),{R:'#ff6aa0',w:'#ffd0e0'});
  if(st==='pony'){const px=Math.round(cx+W/2+2),py=Math.round(top+Hh*.12);gmap(g,['RR.RR','RRRRR','.RwR.','RRRRR','RR.RR'],px-2,py-2,{R:'#ff6aa0',w:'#ffd0e0'});}
  // 소품
  const ac=accCol(uni);const hly=Math.round(hl(cx));
  const band=(col)=>{for(let y=hly-2;y<hly;y++){const hw=fhw(y)+2;for(let x=Math.round(cx-hw);x<=Math.round(cx+hw);x++)gset(g,x,y,col);}};
  if(look.acc==='band')band(ac);
  switch(look.gear){
    case 'sailorhat':for(let y=top-9;y<top+2;y++){const t=(y-(top-9))/11;const hw=W*.3+t*W*.25;for(let x=Math.round(cx-hw);x<=Math.round(cx+hw);x++)gset(g,x,y,y>=top-1?'#2a3a8a':y===top-9?'#e0e6f6':'#ffffff');}gmap(g,['RR.','.RR'],cx+Math.round(W*.45),top-1,{R:'#ff5a6a'});break;
    case 'goggles':band('#7a4a2a');for(const s of [-1,1]){gdisc(g,cx+s*8,hly-2,4,'#c8a060');gdisc(g,cx+s*8,hly-2,2.6,'#7fe0ff');gset(g,cx+s*8-1,hly-3,'#ffffff');}break;
    case 'flame':band('#e8302a');gmap(g,['..y..','.yoy.','yoOoy','oOOOo'],cx-2,hly-6,{y:'#ffe24a',o:'#ff9a2a',O:'#ff5a2a'});break;
    case 'antenna':band('#9aa4bd');gline(g,cx+8,hly-2,cx+12,top-10,'#9aa4bd');gdisc(g,cx+12,top-11,2,'#ff5a6a');gset(g,cx+11,top-12,'#ffd0d8');break;
    case 'leaf':gmap(g,['..r..','r.r.r','rrOrr','.rrr.','..o..','..o..'],cx+Math.round(W*.3),top-2,{r:'#e8402a',O:'#ff9a2a',o:'#8a4a2a'});break;
    case 'shades':for(const s of [-1,1]){grect(g,cx+s*8-4,hly-4,9,4,'#1a1a22');grect(g,cx+s*8-3,hly-3,3,1,'#5a6a8a');}grect(g,cx-4,hly-3,8,1,'#1a1a22');break;
    case 'tangerine':gdisc(g,cx-Math.round(W*.32),top+2,3.5,'#ff9a1a');gset(g,cx-Math.round(W*.32)-1,top+1,'#ffd07a');grect(g,cx-Math.round(W*.32),top-3,3,2,'#3aa04a');break;
    case 'phones':for(let a=0;a<=20;a++){const t=Math.PI*(a/20);gset(g,Math.round(cx-Math.cos(t)*(W/2+3)),Math.round(top+Hh*.3-Math.sin(t)*(Hh*.55)),'#ff7ad8');gset(g,Math.round(cx-Math.cos(t)*(W/2+3)),Math.round(top+Hh*.3-Math.sin(t)*(Hh*.55))+1,'#ff7ad8');}
      for(const s of [-1,1]){grect(g,cx+s*(W/2+2)-2,top+Math.round(Hh*.36),5,8,'#ff7ad8');grect(g,cx+s*(W/2+2)-1,top+Math.round(Hh*.36)+2,3,4,'#7fe0ff');}break;
    case 'cap':for(let y=top-6;y<top+Hh*.24;y++){const hw=Math.sqrt(Math.max(0,1-((y-(top+Hh*.24))/(Hh*.32+6))**2))*(W/2+2);for(let x=Math.round(cx-hw);x<=Math.round(cx+hw);x++)gset(g,x,y,uni.c);}grect(g,cx-W/2-2,Math.round(top+Hh*.24),W*.7,2,shade(uni.c,.7));gdisc(g,cx,top+2,3,ac);break;
    case 'ribbon':gmap(g,['RRR.RRR','RRRRRRR','.RRwRR.','RRRRRRR','RRR.RRR'],cx+Math.round(W*.22),top-6,{R:'#ff6aa0',w:'#ffd0e0'});break;
    case 'strawhat':for(let y=top-8;y<top+3;y++){const hw=y>=top+1?W*.6:W*.36;for(let x=Math.round(cx-hw);x<=Math.round(cx+hw);x++)gset(g,x,y,y===top||y===top-1?'#e8402a':((x+y)%3?'#f0d27a':'#e0bc5a'));}break;
  }
  if(expr==='fire'||expr==='shock')gmap(g,['.c.','ccc','cWc','.c.'],Math.round(cx+W/2-6),top+Math.round(Hh*.24),{c:'#7fd3ff',W:'#ffffff'});
  if(expr==='sad'){for(let j=0;j<6;j++){gset(g,cx-ex-1,ey+9+j,'#9ad8ff');gset(g,cx+ex+1,ey+9+j,'#9ad8ff');}}
  if(expr==='win'){gmap(g,['..W..','.WYW.','WYYYW','.WYW.','..W..'],cx+W/2-1,top-2,{W:'#ffffff',Y:'#ffe24a'});}
  const cv=gcanvas(goutline(g,.45));porCache.set(key,cv);return cv;
}

/* ================= 마스코트 (좌우대칭 반쪽 원화 → 미러) ================= */
const MASCOTS={
  seoul:{name:'반짝이',ko:'네온 고양이',pal:{B:'#6a5ae8',b:'#4a3ab8',P:'#ff7ad8',K:INK,W:'#ffffff',w:'#d8d0ff',p:'#ffa0d0',m:'#c0505a',Y:'#ffe24a'},
    half:['..P......','.PPB.....','.PBBB....','.BBBBBBBB','BBBBBBBBB','BBBBBBBBB','BBBKKBBBB','BBBKWBBBB','BBBKKBBBB','BpBBBBBBB','.BBBBBBBm','..BBBBBBB','...wwwwww','..BwwwwwB','.BBwwwwww','.BBwwwwww','..BB.BBBB','..bb.bbbb'],extra:[[8,4,['YY'],{Y:'#ffe24a'}],[16,13,['..b','.bb','bb.','b..'],{b:'#4a3ab8'}]]},
  busan:{name:'끼룩이',ko:'갈매기',pal:{W:'#ffffff',w:'#dfe6f2',G:'#9aa4bd',K:INK,Y:'#ffc02a',y:'#e08a1a',N:'#2a3a8a',R:'#ff5a6a',p:'#ffb0bc'},
    half:['.....NNNN','...NNWWWW','...NWWWWW','..WWWWWWW','.WWWWWWWW','.WWKKWWWW','.WWKWWWWW','.WpWWWWYY','.WWWWWWYY','..WWWWWwy','.GWWWWWWW','GGWWWWWWW','GGWWWWwww','.GWWWwwww','..WWWwwww','...WWWWWW','....YY.YY','....yy.yy'],extra:[[7,0,['NNNN'],{N:'#2a3a8a'}],[13,1,['R'],{R:'#ff5a6a'}]]},
  incheon:{name:'이륙이',ko:'종이비행기 로봇',pal:{W:'#f4f8ff',w:'#c8d4ee',B:'#2b7be4',b:'#1a5ab0',K:INK,C:'#7fe0ff',Y:'#ffd23f',p:'#ffb0bc'},
    half:['.......YY','......BBB','....BBBBB','...BBBBBB','..BBCCCBB','..BBCKCBB','..BBCCCBB','..BBBBBBB','.pBBBBBBB','..BBBBBbb','W..wwwwww','WW.wBBBBB','WWWwBBBBB','.WWwBBBBB','..WwBBBBB','...wBBBBB','....bb.bb','....bb.bb'],extra:[]},
  daegu:{name:'능금이',ko:'사과',pal:{R:'#e8303a',r:'#b81a2a',L:'#ffffff',K:INK,G:'#3aa04a',g:'#2a7a3a',S:'#7a4a2a',p:'#ff9aaa',m:'#6a1a2a',Y:'#ffe24a'},
    half:['........S','.......GS','.....GGgS','...RRRRRR','..RRLRRRR','.RRLRRRRR','.RRRRRRRR','.RRRKKRRR','RRRRKLRRR','RRRRKKRRR','RRpRRRRRR','RRRRRRRRm','.RRRRRRRR','.RRRRRRRR','..RRRRRRR','...rrrrrr','.....rr.r','....SS..S'],extra:[]},
  daejeon:{name:'카이',ko:'꼬마 로봇',pal:{G:'#b8c0d4',g:'#8a92aa',D:'#2a2a3a',C:'#7fe0ff',c:'#3aa0c8',K:INK,R:'#ff5a6a',Y:'#ffd23f'},
    half:['........R','........g','........g','..GGGGGGG','.GGGGGGGG','.GDDDDDDD','.GDCCDDDD','.GDCCDDDD','.GDDDDDDD','.GDDDDCCC','.GDDDDDDD','.GGGGGGGG','..ggGGGGG','.GGGYYGGG','GG.GGGGGG','GG.GGGGGG','...gg..gg','...DD..DD'],extra:[]},
  gwangju:{name:'무등이',ko:'단풍 다람쥐',pal:{O:'#e8902a',o:'#b8661a',C:'#ffe0b0',K:INK,W:'#ffffff',R:'#e8402a',r:'#ff7a3a',p:'#ff9aaa',m:'#6a3a2a'},
    half:['..OO.....','.OCO.....','.OOOOOOOO','OOOOOOOOO','OOOOOOOOO','OOOKKOOOO','OOOKWOOOO','OOOKKOOCC','OpOOOOCCC','.OOOOOCCm','..OOOOOOO','...OCCCCC','..OOCCCCC','..OOCCCCC','..OOOCCCC','...OOOOOO','...oo.ooo','...oo.ooo'],extra:[[14,4,['..OO..','.OOOO.','OOooOO','OOOOOO','.OOOOO','..OOOO','...OOO','....OO','...rR.','..rRRr'],{O:'#e8902a',o:'#b8661a',r:'#ff7a3a',R:'#e8402a'}]]},
  gangneung:{name:'솔이',ko:'수달',pal:{B:'#8a5a3a',b:'#6a4228',C:'#e8c8a0',K:INK,W:'#ffffff',N:'#3a2a2a',p:'#ff9aaa',T:'#14b3a8',t:'#ffffff'},
    half:['.........','...BBBBBB','..BBBBBBB','.BBBBBBBB','.BBBBBBBB','BBBKKBBBB','BBBKWBBBB','BBpBBBCCC','.BBBBCCCN','.BBBBCCCC','..BBBBBBB','..BBCCCCC','.BBBCCCCC','.BBBCCCCC','..BBCCCCC','..BBBBBBB','...bb.bbb','...bb.bbb'],extra:[[0,10,['TT','TT','Tt','TT','Tt','TT','TT'],{T:'#14b3a8',t:'#ffffff'}]]},
  jeju:{name:'귤돌이',ko:'감귤',pal:{O:'#ff9a1a',o:'#e07a10',Y:'#ffd07a',K:INK,W:'#ffffff',G:'#3aa04a',g:'#2a7a3a',S:'#8a8a9a',s:'#6a6a7a',p:'#ff8a8a',m:'#8a3a1a'},
    half:['......SSS','....SSSSS','...SsSSSS','..SSSSSSS','...OOOOOO','..OOOOOOO','.OOYOOOOO','.OYOKKOOO','OOOOKWOOO','OOOOKKOOO','OOpOOOOOO','OOOOOOOOm','.OOOOOOOO','.OOOOOOOO','..OOOOOOO','...oooooo','....GG.GG','....gg.gg'],extra:[[13,1,['.GG','GGg','Gg.'],{G:'#3aa04a',g:'#2a7a3a'}]]},
};
const mascotCache=new Map();
function mascotSprite(k,frame=0){const key=k+frame;if(mascotCache.has(key))return mascotCache.get(key);const m=MASCOTS[k];
  const g=grid(22,22);const rows=mirrorRows(m.half);const dy=frame?1:0;
  gmap(g,rows.map(r=>r),2,2+dy,m.pal);(m.extra||[]).forEach(([x,y,map,pal])=>gmap(g,map,x+2,y+2+dy,pal));
  if(frame){/* 팔 흔들기 */gset(g,1,10,m.pal[Object.keys(m.pal)[0]]);gset(g,0,9,m.pal[Object.keys(m.pal)[0]]);}
  const c=gcanvas(goutline(g,.4));mascotCache.set(key,c);return c;}

/* ================= 3×5 픽셀 폰트 ================= */
const FONT3={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',
  '0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110','6':'011100110101010','7':'111001010010010','8':'010101010101010','9':'010101011001110',' ':'000000000000000','.':'000000000000010','-':'000000111000000','!':'010010010000010',"'":'010010000000000',':':'000010000010000','+':'000010111010000'};
function textW3(t,s=1){return (t.length*4-1)*s;}
function drawText3(g,txt,x,y,col,s=1,align='left'){txt=String(txt).toUpperCase();if(align==='center')x-=textW3(txt,s)/2;else if(align==='right')x-=textW3(txt,s);x=Math.round(x);g.fillStyle=col;
  for(let n=0;n<txt.length;n++){const f=FONT3[txt[n]]||FONT3[' '];for(let i=0;i<15;i++)if(f[i]==='1')g.fillRect(x+n*4*s+(i%3)*s,y+Math.floor(i/3)*s,s,s);}}
// 로고용 5×7 폰트
const FONT5={P:['11110','10001','10001','11110','10000','10000','10000'],N:['10001','11001','10101','10011','10001','10001','10001'],G:['01110','10001','10000','10111','10001','10001','01110'],
  M:['10001','11011','10101','10101','10001','10001','10001'],A:['01110','10001','10001','11111','10001','10001','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],E:['11111','10000','10000','11110','10000','10000','11111'],R:['11110','10001','10001','11110','10100','10010','10001'],I:['111','010','010','010','010','010','111']};

/* ================= 도시 원경 (180×24 원화 → 아레나 유리창) ================= */
function drawCity(g,k){
  const R=rng(k.length*977+k.charCodeAt(0)*31);const W0=180;
  const band=(y0,y1,c)=>{g.fillStyle=c;g.fillRect(0,y0,W0,y1-y0);};
  const px=(x,y,c,w=1,h=1)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);};
  const disc=(cx,cy,r,c,below=99)=>{for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(dx*dx+dy*dy<=r*r&&cy+dy<below)px(cx+dx,cy+dy,c);};
  switch(k){
    case 'seoul':
      band(0,12,'#0a1240');band(12,24,'#141f5c');
      for(let i=0;i<30;i++)px(R()*W0,R()*10,'#c9d3f5');
      disc(20,5,3,'#fff1a8');disc(22,4,2,'#0a1240');
      for(let x=0;x<W0;){const w=6+Math.floor(R()*10),h=6+Math.floor(R()*13);px(x,24-h,'#1f2a5c',w,h);px(x,24-h,'#2c3a7a',w,1);
        for(let yy=24-h+2;yy<23;yy+=3)for(let xx=x+1;xx<x+w-1;xx+=2)if(R()<.4)px(xx,yy,'#ffd23f');x+=w+1;}
      px(139,4,'#c7cde0',2,20);px(135,7,'#e8eefc',10,3);px(136,10,'#9aa4bd',8,1);px(139,1,'#ff5a6a',2,3);
      for(let x=0;x<W0;x+=2)px(x,22,'#3a5ab8');break;
    case 'busan':
      band(0,10,'#5ec8f2');band(10,16,'#9ee0f8');band(16,24,'#1e5aa8');
      for(let x=0;x<W0;x+=6)px(x+Math.floor(R()*3),18+Math.floor(R()*5),'#cfefff',2,1);
      px(0,14,'#9aa4bd',W0,1);
      for(let i=0;i<=40;i++){const y=3+i*.27;px(50-i,y,'#e8eefc');px(52+i,y,'#e8eefc');px(130-i,y,'#e8eefc');px(132+i,y,'#e8eefc');}
      for(const t of [50,130]){px(t,2,'#ffffff',2,13);px(t-2,2,'#ff5a6a',6,1);}
      for(const [x,y] of [[20,5],[78,3],[100,7],[160,4]]){px(x-1,y-1,'#fff');px(x,y,'#fff');px(x+1,y+1,'#fff');px(x+2,y,'#fff');px(x+3,y-1,'#fff');}
      break;
    case 'incheon':
      band(0,18,'#8fd3f5');band(18,24,'#5b6478');for(let x=4;x<W0;x+=12)px(x,21,'#ffffff',6,1);
      px(60,4,'#fff',12,3);px(63,2,'#fff',6,2);px(150,10,'#fff',14,3);px(153,8,'#fff',7,2);
      px(28,8,'#c7cde0',4,10);px(24,3,'#1f2a5c',12,5);px(25,4,'#7fd3f7',10,2);px(29,1,'#ff5a6a',2,2);
      px(96,8,'#ffffff',26,3);px(94,9,'#ffffff',2,2);px(118,4,'#00A1DE',4,4);px(104,11,'#c7cde0',9,2);px(106,6,'#c7cde0',6,2);
      for(let i=0;i<5;i++)px(98+i*4,9,'#1f2a5c');break;
    case 'daegu':
      band(0,8,'#ff7a3d');band(8,16,'#ff9e4f');band(16,24,'#ffc15e');
      disc(152,8,5,'#fff1a8');
      for(let x=0;x<W0;x+=8)px(x,13+((x/8)%2),'#ffd9a0',4,1);
      for(const t of [20,62,104,146]){px(t-1,16,'#6b3f22',2,8);disc(t,12,5,'#3d8a3a');for(let i=0;i<5;i++)px(t-4+Math.floor(R()*8),9+Math.floor(R()*6),'#e8202f');}
      break;
    case 'daejeon':
      band(0,24,'#1b1240');for(let i=0;i<30;i++)px(R()*W0,R()*14,'#c9d3f5');
      disc(60,24,12,'#9aa4bd',24);disc(58,22,8,'#c7cde0',20);px(59,12,'#1b1240',2,12);
      px(110,4,'#c7cde0',1,20);px(107,4,'#7ef0ff',7,1);px(108,8,'#7ef0ff',5,1);
      px(136,10,'#c7cde0',8,6);px(138,12,'#7ef0ff');px(141,12,'#7ef0ff');px(135,16,'#9aa4bd',10,8);px(139,7,'#c7cde0',1,3);px(139,6,'#ff5a6a');px(133,17,'#9aa4bd',2,4);px(145,17,'#9aa4bd',2,4);
      break;
    case 'gwangju':{
      band(0,24,'#9ee0f8');
      for(let x=0;x<W0;x++){const h=Math.round(10+5*Math.sin(x/17)+3*Math.sin(x/7));px(x,24-h,'#7a9cc2',1,h);}
      for(let x=0;x<W0;x++){const h=Math.round(5+3*Math.sin(x/11+1));px(x,24-h,'#4f7a52',1,h);}
      const lv=['#e8202f','#F28C28','#ffd23f'];for(let i=0;i<70;i++)px(R()*W0,17+R()*6,lv[Math.floor(R()*3)],2,1);
      break;}
    case 'gangneung':
      band(0,6,'#ffb08a');band(6,12,'#ffcf8a');band(12,16,'#ffe2a8');band(16,24,'#14628a');
      disc(90,16,6,'#fff1a8',16);for(let y=17;y<24;y+=2)px(86+Math.floor(R()*3),y,'#ffd27a',6,1);
      for(const t of [16,162]){px(t,19,'#5a3a22',2,5);for(let r=0;r<11;r++){const w=1+Math.floor(r*.8);px(t+1-w/2,8+r,'#1f4d36',w,1);}}
      break;
    case 'jeju':
      band(0,24,'#7fd3f7');
      for(let i=0;i<6;i++)px(R()*W0,2+R()*8,'#e8f6ff',8+Math.floor(R()*8),1);
      for(const t of [30,80,130]){disc(t,12,6,'#2f7d3a');for(let i=0;i<6;i++)px(t-4+Math.floor(R()*9),8+Math.floor(R()*8),'#F28C28');}
      for(let y=17;y<24;y+=3)for(let x=-Math.floor(R()*4);x<W0;){const w=4+Math.floor(R()*4);px(x,y,R()<.5?'#3a3a44':'#4c4c58',w-1,2);x+=w;}
      break;
  }
}
const cityCache=new Map();
function cityStrip(k){if(cityCache.has(k))return cityCache.get(k);const [c,g]=mkCanvas(180,24);drawCity(g,k);cityCache.set(k,c);return c;}

/* ================= 쿼터뷰 좌표계 ================= */
const W=160,H=256;let CH=256;let RES=2; // RES: 캔버스 해상도 배율 (기기 픽셀 비율 기준 2~4) // CH: 실제 캔버스 높이(화면비)
const TB={yF:88,yN:196,hwF:46,hwN:62,cx:80,k:1};
// 원근 보정: k=1이면 기존 선형 · 생성 경기장은 네트가 먼 쪽에 붙어 보이는 원근(k>1)에 맞춤
const PF=v=>TB.k===1?v:v>=0&&v<=1?v/(v+TB.k*(1-v)):v>1?1+(v-1)*TB.k:v/TB.k;
const PFinv=f=>TB.k===1?f:f>=0&&f<=1?TB.k*f/(1-f+TB.k*f):f>1?1+(f-1)/TB.k:f*TB.k;
const VY=v=>TB.yF+(TB.yN-TB.yF)*PF(v);
const VYinv=y=>PFinv((y-TB.yF)/(TB.yN-TB.yF));
const HWv=v=>TB.hwF+(TB.hwN-TB.hwF)*PF(v);
let WS=1; // 월드 배율 (탁구대 길이 기준 · 선수 · 공 높이)
let HK_O=.72,HK_P=1.98; // 생성 경기장: 상대 · 내 선수 타점 높이 계수 (선수 허리 높이에 맞춤)
const XU=(u,v)=>TB.cx+(u-.5)*2*HWv(v);
const UX=(x,v)=>(x-TB.cx)/(2*HWv(v))+.5;
const P_V=1.28,O_V=-.2,HIT_H=20;
let NET_Y=VY(.5);

/* ================= 공 · 이펙트 ================= */
const SPIN_COL={top:'#ff3a4a',back:'#3a8aff',side:'#ffd23f',none:null};
const ballSpr=new Map();
function ballSprite(d,col){const k=d+col;if(ballSpr.has(k))return ballSpr.get(k);const n=d+2;const [c,g]=mkCanvas(n,n);const r=d/2,cx=n/2;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=x+.5-cx,dy=y+.5-cx,dd=Math.hypot(dx,dy);if(dd>r+1)continue;
    if(dd>r){g.fillStyle=col;g.fillRect(x,y,1,1);continue;}const l=(-dx-dy)/(r*1.4);g.fillStyle=l>.45?'#ffffff':l>-.2?'#f2eee6':l>-.6?'#d8d0c2':'#b8ae9c';g.fillRect(x,y,1,1);}
  ballSpr.set(k,c);return c;}
function drawBall(g,x,y,h,shadow,spin,t,chance,v=.5){
  const hk=TB.k!==1&&typeof hkOf==='function'?hkOf(v):v<=1?.8+.4*clamp(v,-.2,1):1.2+(v-1)*2.8;const d=TB.k!==1?clamp(Math.round(2*HWv(clamp(v,-.3,1.5))/124*8),3,12):v<.3?5:v<.85?7:v<1.05?9:11;
  const by=y-h*hk;
  if(shadow){g.fillStyle='rgba(0,0,0,.42)';g.beginPath();g.ellipse(x,y+.5,d/4+.5,d/10+.3,0,0,Math.PI*2);g.fill();}
  const sp=ballSprite(d,chance&&Math.floor(t*12)%2?'#ff3a4a':INK);g.drawImage(sp,Math.round((x-(d+2)/4)*2)/2,Math.round((by-(d+2)/4)*2)/2,(d+2)/2,(d+2)/2);
  const sc=spin&&SPIN_COL[spin.k];
  if(sc&&spin.s>.15){const r=d/4;const ph=(t*(8+spin.s*14))%1;g.fillStyle=sc;
    if(spin.k==='top')g.fillRect(x-r,by+r-ph*2*r,r*2,.5);else if(spin.k==='back')g.fillRect(x-r,by-r+ph*2*r,r*2,.5);else g.fillRect(x+(spin.dir>0?-r+ph*2*r:r-ph*2*r),by-r,.5,r*2);}
}
function ring(g,x,y,r,col){g.fillStyle=col;const n=Math.max(12,Math.round(r*6));for(let i=0;i<n;i++){const a=i/n*Math.PI*2;g.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r*.55),1,1);}}
function addPop(list,txt,x,y,col='#ffd23f'){list.push({txt,x,y,t0:CLOCK,col});}
function drawPops(g,list){
  g.font='8px "Press Start 2P"';g.textAlign='center';g.textBaseline='middle';
  for(let i=list.length-1;i>=0;i--){const p=list[i];const a=CLOCK-p.t0;if(a>1){list.splice(i,1);continue;}
    const yy=Math.round(p.y-a*14);const tw=g.measureText(p.txt).width;const x=Math.round(clamp(p.x,tw/2+2,W-tw/2-2));
    g.fillStyle=INK;for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[1,1]])g.fillText(p.txt,x+dx,yy+dy);
    g.fillStyle=p.col;g.fillText(p.txt,x,yy);}
}
function bigText(g,txt,col='#ffd23f',y=H/2,size=16){
  g.font=size+'px "Press Start 2P"';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=INK;for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2],[2,2],[3,3]])g.fillText(txt,W/2+dx,y+dy);
  g.fillStyle=col;g.fillText(txt,W/2,y);
}
// 집중선 (픽셀 정확 ImageData)
const slCache=new Map();
function speedLines(c1,c2,seed=1,cx=80,cy=128,w=W,h=H){
  const key=[c1,c2,seed,cx,cy,w,h].join();if(slCache.has(key))return slCache.get(key);
  const [c,g]=mkCanvas(w,h);const im=g.createImageData(w,h);const R=rng(seed*77+3);
  const N=44,lines=[];for(let i=0;i<N;i++)lines.push({a:-Math.PI+i/N*Math.PI*2+R()*.1,w:.02+R()*.035,r0:16+R()*34});
  const P=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];const A=P(c1),B=P(c2);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=x-cx,dy=y-cy;const a=Math.atan2(dy,dx);const r=Math.hypot(dx,dy);let on=false;
    for(const L of lines){let d=Math.abs(a-L.a);if(d>Math.PI)d=Math.PI*2-d;if(r>L.r0&&d<L.w*(r-L.r0)/120){on=true;break;}}
    const o=(y*w+x)*4;const col=on?B:A;im.data[o]=col[0];im.data[o+1]=col[1];im.data[o+2]=col[2];im.data[o+3]=255;}
  g.putImageData(im,0,0);slCache.set(key,c);return c;}
function drawAura(g,x0,y0,w,h,t,cols=['#ff3a1a','#ff9a1a','#ffe24a']){
  for(let x=0;x<w;x++){const n=Math.sin(x*1.7+t*13)*.5+Math.sin(x*.6-t*9)*.5;const fh=h*(.55+.45*n);
    for(let j=0;j<fh;j++){const tt=j/fh;g.fillStyle=tt<.45?cols[0]:tt<.8?cols[1]:cols[2];if((x+j+Math.floor(t*20))%5===0)continue;g.fillRect(x0+x,y0+h-j,1,1);}}}
const TROPHY=['..YYYYYYYYYY..','.YwYYYYYYYYyY.','YY.YwYYYYYy.YY','Y..YwYYYYYy..Y','Y..YwYYYYYy..Y','.Y.YYYYYYYy.Y.','..YYYYYYYYyY..','....YYYYYy....','.....YYYy.....','......Yy......','......Yy......','.....YYYy.....','....YYYYYy....','...kkkkkkkk...','...kWkkkkkk...','...kkkkkkkk...'];
function drawMap(g,map,x,y,pal,s=1){map.forEach((row,j)=>{for(let i=0;i<row.length;i++){const c=pal[row[i]];if(!c)continue;g.fillStyle=c;g.fillRect(x+i*s,y+j*s,s,s);}});}

/* ================= 도시 랜드마크 파노라마 (160×140 · 오프닝 카메라 하강 연출) ================= */
const panoCache=new Map();
function panorama(k){if(panoCache.has(k))return panoCache.get(k);const [c,g]=mkCanvas(160,140);drawPanorama(g,k);panoCache.set(k,c);return c;}
function drawPanorama(g,k){
  const R=rng(k.length*313+11);const px=(x,y,c,w=1,h=1)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);};
  const sky=(cols,y0=0,y1=140)=>{const n=cols.length;for(let y=y0;y<y1;y++){const t=(y-y0)/(y1-y0)*(n-1);const i=Math.min(n-2,Math.floor(t));const f=t-i;const dith=((y%2)*.5+.25);px(0,y,f>dith?cols[i+1]:cols[i],160,1);}};
  const disc=(cx,cy,r,c,ry=r)=>{for(let y=-ry;y<=ry;y++){const w=Math.round(r*Math.sqrt(Math.max(0,1-(y/ry)**2)));px(cx-w,cy+y,c,w*2+1,1);}};
  const poly=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
  const stars=(n,y1)=>{for(let i=0;i<n;i++){const x=R()*160,y=R()*y1;px(x,y,R()<.3?'#ffffff':'#9aa8e0');if(R()<.12){px(x-1,y,'#c9d3f5');px(x+1,y,'#c9d3f5');}}};
  switch(k){
    case 'seoul':{sky(['#05082a','#0f1550','#2a1a6a','#5a2a8a'],0,110);stars(60,70);disc(30,22,7,'#fff6c8');disc(33,20,6,'#0a0f40');
      for(let x=0;x<160;x++){const h=Math.round(28+12*Math.exp(-(((x-120)/26)**2))+3*Math.sin(x/7));px(x,112-h+20,'#0f2a24',1,h);}
      px(118,24,'#c7cde0',4,52);px(119,24,'#ffffff',1,52);disc(120,34,9,'#e8eefc',3);px(111,34,'#7fd3ff',18,2);px(120,6,'#c7cde0',1,18);px(119,4,'#ff4a5a',3,3);
      for(let i=0;i<12;i++)px(114+(i%4)*3,30+Math.floor(i/4)*2,'#ffe24a');
      for(let x=0;x<104;){const w=5+Math.floor(R()*9),h=10+Math.floor(R()*26);px(x,112-h,'#1a2050',w,h);px(x,112-h,'#3a4a9a',w,1);for(let yy=112-h+2;yy<111;yy+=3)for(let xx=x+1;xx<x+w-1;xx+=2)if(R()<.45)px(xx,yy,R()<.2?'#ff7ad8':'#ffd23f');x+=w+1;}
      sky(['#0a1040','#14205a','#0a1040'],112,140);for(let y=114;y<140;y+=2)for(let i=0;i<6;i++){px(R()*160,y,['#ffd23f','#ff7ad8','#7fe0ff'][i%3],1+Math.floor(R()*4),1);}
      for(let a=0;a<6;a++){const x0=a*30-4;for(let i=0;i<=30;i++){px(x0+i,112+Math.round(Math.sin(i/30*Math.PI)*-4)+4,'#c7cde0');}px(x0,112,'#c7cde0',1,6);}
      px(0,115,'#e8eefc',160,1);break;}
    case 'busan':{sky(['#4ab4ee','#7cd0f6','#bfeaff'],0,84);for(let i=0;i<5;i++){const x=R()*150,y=8+R()*30;disc(x,y,8,'#ffffff',3);disc(x+8,y-2,6,'#ffffff',3);}
      sky(['#2a7ad0','#1a5aa8','#0f3a80'],84,128);for(let y=88;y<128;y+=3)for(let i=0;i<8;i++)px(R()*160,y,'#cfefff',2+Math.floor(R()*4),1);
      for(const t of [44,116]){px(t-2,30,'#e8eefc',5,60);px(t-1,30,'#ffffff',1,60);px(t-4,40,'#e8eefc',9,2);px(t-4,60,'#e8eefc',9,2);px(t-1,26,'#ff4a5a',3,4);}
      for(let x=0;x<160;x++){const d=Math.min(Math.abs(x-44),Math.abs(x-116));const y=Math.round(32+Math.min(56,d*d*.025+ (x>44&&x<116?0:0)));if(y<88)px(x,y,'#ffffff');}
      px(0,88,'#c7cde0',160,3);px(0,91,'#7d86a8',160,1);for(let x=2;x<160;x+=9)px(x,89,'#ffd23f');
      sky(['#f0d8a0','#e8c888'],128,140);for(const [x,c] of [[18,'#ff5a6a'],[52,'#ffd23f'],[96,'#4cc3ee'],[134,'#ff5a6a']]){poly([[x-8,124],[x+8,124],[x,118]],c);px(x,124,'#7a5a3a',1,8);}
      for(const [x,y] of [[20,20],[70,12],[100,26],[140,16]]){px(x-2,y-1,'#fff');px(x-1,y,'#fff');px(x,y+1,'#fff');px(x+1,y,'#fff');px(x+2,y-1,'#fff');}break;}
    case 'incheon':{sky(['#6ac0f0','#9ad8f8','#d8f2ff'],0,110);for(let i=0;i<6;i++){const x=R()*150,y=10+R()*60;disc(x,y,10,'#ffffff',3);disc(x+10,y+2,7,'#f0f8ff',2);}
      px(0,110,'#5b6478',160,30);for(let x=6;x<160;x+=16)px(x,124,'#ffffff',8,2);for(let x=0;x<160;x+=6){px(x,112,'#ffe24a');px(x,138,'#ffe24a');}
      px(134,64,'#c7cde0',8,46);px(130,56,'#2a3a6a',16,9);px(131,57,'#7fd3f7',14,4);px(137,52,'#ff4a5a',2,3);
      g.save();g.translate(70,58);g.rotate(-.28);px(-30,-4,'#ffffff',60,9);px(-30,-1,'#2b7be4',60,2);for(let i=0;i<10;i++)px(-22+i*5,-3,'#2a3a6a',2,2);px(26,-3,'#7fd3f7',4,3);
      poly([[-6,0],[10,0],[-14,22],[-22,22]],'#e8eefc');poly([[-6,-2],[8,-2],[-12,-16],[-18,-16]],'#c7cde0');poly([[-30,-4],[-22,-4],[-32,-18],[-36,-18]],'#2b7be4');px(-24,6,'#9aa4bd',8,3);g.restore();
      for(let i=0;i<14;i++)px(30-i*2+R()*2,80+i*1.5,'rgba(255,255,255,.6)',2,1);break;}
    case 'daegu':{sky(['#ff6a3a','#ff8a4a','#ffb05a','#ffd27a'],0,110);disc(124,40,16,'#fff1a8');disc(124,40,12,'#fffbe0');
      for(let i=0;i<8;i++){const y=50+i*7;for(let x=0;x<160;x+=10)px(x+((i*3)%10),y,'rgba(255,240,200,.35)',5,1);}
      for(let x=0;x<160;x++){const h=Math.round(26+16*Math.exp(-(((x-40)/30)**2)));px(x,110-h+16,'#7a3a2a',1,h);}
      px(39,26,'#c7cde0',3,40);px(40,26,'#ffffff',1,40);poly([[34,32],[46,32],[43,24],[37,24]],'#e8eefc');px(40,10,'#c7cde0',1,14);px(39,8,'#ff4a5a',3,3);px(36,30,'#7fd3ff',8,1);
      sky(['#3d8a3a','#2f6a2a'],110,140);for(const t of [14,46,80,114,146]){px(t-1,118,'#6b3f22',3,22);disc(t,112,11,'#3d8a3a',8);disc(t-3,109,6,'#4fa04a',4);for(let i=0;i<7;i++)disc(t-8+Math.floor(R()*16),106+Math.floor(R()*12),1.4,'#e8202f',1.4);}break;}
    case 'daejeon':{sky(['#0a0628','#1b1250','#3a1a6a'],0,112);stars(70,90);
      for(let x=0;x<160;x+=1){if((x*7)%11<1)px(x,96,'#2a3a7a',1,16);}
      px(78,20,'#c7cde0',4,76);px(79,20,'#ffffff',1,76);for(let i=0;i<5;i++){disc(80,34+i*12,7-i,'#9aa4bd',2);px(80-6+i,34+i*12,'#7ef0ff',12-i*2,1);}disc(80,22,4,'#ff5a6a');px(80,4,'#c7cde0',1,16);px(79,2,'#7ef0ff',3,3);
      disc(30,112,22,'#8a92aa',18);disc(30,112,18,'#b8c0d4',15);for(let a=-3;a<=3;a++)px(30+a*5,96+Math.abs(a)*2,'#7ef0ff',1,16-Math.abs(a)*2);
      g.save();g.translate(130,82);g.rotate(-.5);disc(0,0,12,'#c7cde0',5);disc(0,-1,9,'#e8eefc',3);g.restore();px(130,84,'#9aa4bd',2,28);
      sky(['#120a30','#1b1250'],112,140);g.strokeStyle='#7ef0ff';g.lineWidth=1;for(let i=0;i<5;i++){const y=116+i*5;g.beginPath();g.moveTo(0,y);g.lineTo(40+i*8,y);g.lineTo(50+i*8,y+4);g.lineTo(160,y+4);g.stroke();}break;}
    case 'gwangju':{sky(['#5ab8f0','#8ad0f8','#c8ecff'],0,100);for(let i=0;i<4;i++){const x=R()*150,y=10+R()*30;disc(x,y,9,'#ffffff',3);}
      for(let x=0;x<160;x++){const h=Math.round(44+22*Math.exp(-(((x-80)/48)**2))+4*Math.sin(x/9));px(x,112-h,'#6a8ab8',1,h);}
      for(let i=0;i<9;i++)px(64+i*4,48+((i*5)%4),'#c7cde0',2,12);
      for(let x=0;x<160;x++){const h=Math.round(30+8*Math.sin(x/13)+5*Math.sin(x/5));px(x,120-h,'#4f7a52',1,h);}
      const lv=['#e8202f','#F28C28','#ffd23f','#c84a1a'];for(let i=0;i<260;i++){const x=R()*160,y=84+R()*56;disc(x,y,1.5+R()*2,lv[Math.floor(R()*4)],1.5);}
      for(let i=0;i<10;i++){const x=R()*160,y=R()*80;px(x,y,lv[i%3],2,1);px(x+1,y+1,lv[i%3]);}break;}
    case 'gangneung':{sky(['#4a3a8a','#c86a8a','#ff9a7a','#ffcf8a','#ffe8b0'],0,82);disc(80,82,16,'#fff1a8',12);disc(80,82,11,'#fffbe0',8);
      sky(['#2a5a8a','#14628a','#0a4a6a'],82,140);for(let y=84;y<140;y+=2){const w=Math.max(2,18-(y-84)*.2);px(80-w/2+Math.sin(y)*3,y,'#ffd27a',w,1);}for(let i=0;i<40;i++)px(R()*160,86+R()*54,'#8ad8f0',3,1);
      for(const t of [10,150]){px(t-1,70,'#5a3a22',3,40);for(let r=0;r<18;r++){const w=2+Math.floor(r*.9);px(t-w/2,52+r*1.4,'#1f4d36',w,2);}}
      px(18,98,'#3a2a1a',36,14);poly([[14,92],[58,92],[52,86],[20,86]],'#2a4a3a');poly([[12,93],[18,90],[18,93]],'#2a4a3a');poly([[60,93],[54,90],[54,93]],'#2a4a3a');px(22,93,'#c8402a',2,6);px(48,93,'#c8402a',2,6);px(28,93,'#c8402a',2,6);px(42,93,'#c8402a',2,6);break;}
    case 'jeju':{sky(['#3aa8e8','#7cd0f6','#bfeaff'],0,96);for(let i=0;i<6;i++){const x=R()*150,y=6+R()*30;disc(x,y,10,'#ffffff',3);}
      for(let x=0;x<160;x++){const d=Math.abs(x-80);const h=Math.round(d<14?62:Math.max(8,62-(d-14)*1.0));px(x,100-h,'#4a6a5a',1,h);if(h>40)px(x,100-h,'#e8eef4',1,3);}px(68,38,'#3a5a4a',24,2);
      sky(['#ffe24a','#f0c830'],100,140);for(let i=0;i<120;i++)px(R()*160,102+R()*38,R()<.5?'#ffd000':'#3aa04a',2,1);
      for(let x=0;x<160;x+=7){px(x,124,R()<.5?'#3a3a44':'#4c4c58',6,5);px(x+3,129,R()<.5?'#3a3a44':'#4c4c58',6,5);}
      px(132,92,'#8a8a96',14,30);disc(139,90,8,'#9a9aa6',8);px(131,82,'#7a7a86',16,3);px(134,90,INK,3,2);px(141,90,INK,3,2);px(137,93,'#6a6a76',4,6);px(134,106,'#7a7a86',12,2);
      for(const t of [20,52]){disc(t,104,8,'#2f7d3a',6);for(let i=0;i<5;i++)disc(t-5+R()*10,100+R()*8,1.5,'#ff9a1a');}break;}
  }
}

/* ----- 캐릭터 그림자: 체형별 폭 · 부드러운 가장자리 · 점프하면 작고 옅어짐 ----- */
const SHADOW_W={kid:.19,slim:.19,std:.21,elder:.2,muscle:.25,big:.29};
function actorShadow(g,x,foot,h,body,lift=0){const l=clamp(lift||0,0,1);const rx=Math.max(2,h*(SHADOW_W[body]||.21)*(1-l*.4));const ry=rx*(TB.cam?.3:.24);const a=(TB.cam?.46:.4)*(1-l*.55);
  g.save();g.translate(x,foot);g.scale(1,ry/rx);const gr=g.createRadialGradient(0,0,0,0,0,rx);gr.addColorStop(0,`rgba(0,0,14,${a})`);gr.addColorStop(.45,`rgba(0,0,14,${a*.8})`);gr.addColorStop(1,'rgba(0,0,14,0)');
  g.fillStyle=gr;g.beginPath();g.arc(0,0,rx,0,Math.PI*2);g.fill();
  g.fillStyle=`rgba(0,0,14,${a*.55})`;g.beginPath();g.arc(0,0,rx*.42,0,Math.PI*2);g.fill();g.restore();}

/* ================= 확장 아레나 (월드 y=0 기준 위로 TOP, 아래로 BOT 확장) ================= */
const A_TOP=100,A_BOT=90,A_H=A_TOP+256+A_BOT;
const arenaCache=new Map();
function normSpon(sp,k){if(Array.isArray(sp))return {led:sp.filter(x=>x&&!['PING','MASTER','2026',CITY[k].en].includes(x)),banner:[],floor:null,title:null};return sp||{led:[],banner:[],floor:null,title:null};}
function blitArena(g,ar,sy,h,dy=0,dx=0){const s=ar.width/160;g.drawImage(ar,0,sy*s,160*s,h*s,dx,dy,160,h);}
// 배경 캔버스(배율 무관)를 화면에 그림
function blitBG(g,bg,wy,cx=0){const s=bg.width/160;g.save();g.imageSmoothingEnabled=s!==2;g.drawImage(bg,0,(A_TOP-wy)*s,160*s,CH*s,-cx,0,160,CH);
  if(cx>0)g.drawImage(bg,160*s-1,(A_TOP-wy)*s,1,CH*s,160-cx,0,cx,CH);else if(cx<0)g.drawImage(bg,0,(A_TOP-wy)*s,1,CH*s,0,0,-cx,CH);g.restore();}
function buildArena(k,spon,hd=false){
  if(hd){const c=buildArenaHD(k,spon);if(c)return c;}
  spon=normSpon(spon,k);const key=k+'|'+JSON.stringify(spon);if(arenaCache.has(key))return arenaCache.get(key);
  const city=CITY[k];const [c,g]=mkCanvas(W*2,A_H*2);g.scale(2,2);g.translate(0,A_TOP);
  const px=(x,y,col,w=1,h=1)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),w,h);};
  // 천장·창 너머 도시
  const cs=cityStrip(k);const sky=cs.getContext('2d').getImageData(1,1,1,1).data;const skyC=`rgb(${sky[0]},${sky[1]},${sky[2]})`;
  px(0,-A_TOP,skyC,160,40);g.drawImage(cs,10,0,160,24,0,-74,160,24);
  for(let i=0;i<14;i++)px((i*37)%160,-A_TOP+((i*13)%26),'rgba(255,255,255,.7)');
  for(const x of [0,32,64,96,128,159])px(x,-A_TOP,'#0a0f2a',2,52);px(0,-50,'#0a0f2a',160,2);
  for(let x=-8;x<168;x+=16){g.strokeStyle='#1a2040';g.lineWidth=1;g.beginPath();g.moveTo(x,-A_TOP+2);g.lineTo(x+8,-A_TOP+10);g.lineTo(x+16,-A_TOP+2);g.stroke();}
  px(0,-A_TOP,'#1a2040',160,3);px(0,-A_TOP+10,'#1a2040',160,2);
  for(const x of [16,56,104,144]){px(x-4,-A_TOP+11,'#3a3f63',8,3);px(x-3,-A_TOP+14,'#fff6c8',6,2);g.fillStyle='rgba(255,246,200,.07)';g.beginPath();g.moveTo(x-3,-A_TOP+16);g.lineTo(x+3,-A_TOP+16);g.lineTo(x+26,200);g.lineTo(x-26,200);g.closePath();g.fill();}
  px(46,-A_TOP+16,'#1a1a28',68,34);px(47,-A_TOP+17,'#3a3f63',66,32);px(49,-A_TOP+19,'#05070f',62,28);px(78,-A_TOP+3,'#3a3f63',1,13);px(81,-A_TOP+3,'#3a3f63',1,13);
  // 도시 깃발 (경기장 이름)
  for(let x=0;x<160;x+=10){g.fillStyle=(x/10)%2?city.c:city.c2==='#ffffff'?'#ffffff':city.c2;g.beginPath();g.moveTo(x,-50);g.lineTo(x+9,-50);g.lineTo(x+4.5,-43);g.closePath();g.fill();}
  px(0,-51,'#c7cde0',160,1);
  // 관중석 계단
  const sw=shade(city.c,.2);px(0,-48,sw,160,92);for(let y=-46;y<44;y+=5)px(0,y,shade(city.c,.14),160,1);for(let x=39;x<160;x+=40)px(x-1,-32,shade(city.c,.32),3,62);px(0,-48,shade(city.c,.12),160,16);
  px(0,43,'#7d86a8',160,1);px(0,44,'#c7cde0',160,1);for(let x=4;x<160;x+=12)px(x,43,'#c7cde0',1,2);
  // LED 광고판 프레임 (내용은 동적 · 흐르는 전광판)
  for(let i=0;i<4;i++){const x0=i*40;px(x0,45,'#0b1020',40,9);px(x0,45,'#2a3350',40,1);px(x0,53,'#05070f',40,1);px(x0,45,'#2a3350',1,9);}
  // 바닥
  let y=54,k2=0;while(y<256+A_BOT){const s=Math.round(3+(y-54)/38);px(0,y,k2%2?'#6a4426':'#734a2a',160,s);px(0,y,'#4e301a',160,1);for(let x=(k2*37)%53;x<160;x+=53)px(x,y,'#4e301a',1,s);y+=s;k2++;}
  // 코트 매트 + 도시 바닥 무늬
  const mat=shade(city.c,.42),matL=shade(city.c,.52),edge=shade(city.c,.78);
  const xlA=yy=>Math.round(22-28*((yy-58)/194)),xrA=yy=>Math.round(138+28*((yy-58)/194));
  for(let yy=58;yy<256+A_BOT;yy++){const xl=xlA(yy),xr=xrA(yy);
    for(let xx=Math.max(0,xl);xx<=Math.min(159,xr);xx++){const dx=(xx-80)/76,dy=(yy-150)/78;const d=dx*dx+dy*dy;let col=mat;if(d<.72)col=matL;else if(d<.92&&(xx+yy)%2===0)col=matL;px(xx,yy,col);}
    if(xl>=0)px(xl,yy,edge);if(xr<=159)px(xr,yy,edge);}
  g.save();g.beginPath();g.moveTo(22,58);g.lineTo(138,58);g.lineTo(166,252);g.lineTo(194,256+A_BOT);g.lineTo(-34,256+A_BOT);g.lineTo(-6,252);g.closePath();g.clip();floorPattern(g,k,px);g.restore();
  px(22,58,edge,117,1);
  // 펜스 보드 (지역 스폰서)
  const bn=spon.banner||[];
  for(let i=0,x=20;x<140;x+=30,i++){const sp=bn.length?bn[i%bn.length]:null;const bg=sp?'#f4f6ff':city.c;px(x,56,bg,29,7);px(x,56,sp?'#ffffff':shade(city.c,1.3),29,1);px(x,62,sp?'#9aa4bd':shade(city.c,.6),29,1);
    drawText3(g,sp?sp.slice(0,7):(i%2?'MASTER':'PING'),x+14,57,sp?shade(city.c,.6):'#ffffff',1,'center');}
  // 바닥 스폰서 (전국): 상대 뒤 · 우리 선수 뒤
  if(spon.floor){g.globalAlpha=.55;drawText3(g,spon.floor,80,66,'#ffffff',1,'center');g.globalAlpha=1;}
  decoStatic(g,k,px);g.save();g.translate(0,24);decoNear(g,k,px);g.restore();
  // 근경 바닥: 도시 엠블럼 / 대형 스폰서 로고
  {const ex=80,ey=226;g.strokeStyle=city.c2==='#ffffff'?'#ffffff':city.c2;g.globalAlpha=.7;g.lineWidth=2;g.beginPath();g.ellipse(ex,ey,42,10,0,0,Math.PI*2);g.stroke();g.lineWidth=1;g.beginPath();g.ellipse(ex,ey,36,7.5,0,0,Math.PI*2);g.stroke();g.globalAlpha=1;
    if(spon.floor){const t=spon.floor.slice(0,8);g.globalAlpha=.85;drawText3(g,t,ex+1,ey-4,'#05070f',2,'center');drawText3(g,t,ex,ey-5,'#ffffff',2,'center');g.globalAlpha=1;}
    else{g.globalAlpha=.6;drawText3(g,city.en,ex,ey-2,'#ffffff',1,'center');g.globalAlpha=1;}}
  // 테이블 (네이티브 2배 해상도: 0.5 단위)
  const q=v=>Math.round(v*2)/2,p2=(x,y,col,w=.5,h=.5)=>{g.fillStyle=col;g.fillRect(q(x),q(y),w,h);};
  g.fillStyle='rgba(0,0,0,.34)';g.beginPath();g.moveTo(XU(0,0)+4,VY(0)+8);g.lineTo(XU(1,0)+4,VY(0)+8);g.lineTo(XU(1,1)+6,VY(1)+13);g.lineTo(XU(0,1)+6,VY(1)+13);g.closePath();g.fill();
  for(const u of [.07,.93]){const lx=XU(u,1);p2(lx-1.5,201,'#1e1e28',3,15);p2(lx-1.5,201,'#6a6a7a',.5,15);p2(lx+.5,201,'#3a3a48',.5,15);p2(lx-3.5,215,'#101018',7,1);p2(lx-3,215.5,'#3a3a48',6,.5);}
  p2(XU(.3,1),201,'#2a2a35',XU(.7,1)-XU(.3,1),1.5);p2(XU(.3,1),201,'#4a4a5a',XU(.7,1)-XU(.3,1),.5);
  for(let yy=TB.yF;yy<TB.yN;yy+=.5){const v=(yy-TB.yF)/(TB.yN-TB.yF);const xl=XU(0,v),xr=XU(1,v);
    let col=mixc('#173f8e','#2a6fd0',v);if(v>.14&&v<.3)col=mixc(col,'#ffffff',.08*(1-Math.abs(v-.22)/.08));if(v>.5&&v<.53)col=mixc(col,'#000000',.15);
    p2(xl,yy,col,xr-xl,.5);p2(xl,yy,'#f4f6ff',.5,.5);p2(xr-.5,yy,'#f4f6ff',.5,.5);p2(XU(.5,v)-.25,yy,'#d8e2f8',.5,.5);}
  p2(XU(0,0),TB.yF,'#ffffff',XU(1,0)-XU(0,0),.5);
  const fl=XU(0,1),fr=XU(1,1);p2(fl,TB.yN-.5,'#ffffff',fr-fl,.5);
  for(let yy=0;yy<5;yy+=.5)p2(fl,TB.yN+yy,mixc('#1a4590','#0a2258',yy/5),fr-fl,.5);p2(fl,TB.yN+5,INK,fr-fl,.5);p2(fl,TB.yN,'#3a6ac0',fr-fl,.5);
  // 탁구대 측면 로고 (타이틀 스폰서)
  if(spon.title){p2(56,TB.yN+1,'#ffd23f',48,3.5);drawText3(g,spon.title.slice(0,10),80,TB.yN+.5,'#05070f',1,'center');g.globalAlpha=.22;drawText3(g,spon.title.slice(0,10),Math.round(XU(.25,.78)),Math.round(VY(.78))-2,'#ffffff',1,'center');drawText3(g,spon.title.slice(0,10),Math.round(XU(.75,.22)),Math.round(VY(.22))-2,'#ffffff',1,'center');g.globalAlpha=1;}
  else{drawText3(g,'PING MASTER',80,TB.yN,'#7d9ad8',1,'center');}
  const nl=XU(-.05,.5),nr=XU(1.05,.5),ny=NET_Y;
  for(let yy=ny-8;yy<ny;yy+=.5){let i=0;for(let xx=nl;xx<nr;xx+=.5,i++){const on=(i+Math.round(yy*2))%2===0;p2(xx,yy,on?'rgba(232,238,252,.72)':'rgba(16,24,60,.42)');}}
  p2(nl,ny-8.5,'#ffffff',nr-nl,1);p2(nl,ny-7.5,'#c8d2ea',nr-nl,.5);p2(nl,ny,'#58658a',nr-nl,.5);
  if(spon.title){p2(66,ny-8.5,'#ffd23f',28,1);drawText3(g,spon.title.slice(0,6),80,ny-6,'rgba(255,255,255,.5)',1,'center');}
  for(const x of [nl-2,nr]){p2(x,ny-10.5,'#c7cde0',2,12.5);p2(x,ny-10.5,'#ffffff',.5,12.5);p2(x+1.5,ny-10.5,'#7d86a8',.5,12.5);p2(x-1,ny+1,'#58658a',4,1.5);p2(x-.5,ny-10.5,'#e8302a',3,1);}
  arenaCache.set(key,c);if(arenaCache.size>24)arenaCache.delete(arenaCache.keys().next().value);return c;
}
// 도시별 코트 바닥 무늬 (매트 위)
function floorPattern(g,k,px){
  const R=rng(k.length*59+1);
  switch(k){
    case 'seoul':g.strokeStyle='rgba(255,122,216,.32)';g.lineWidth=1;for(let i=-7;i<=7;i++){g.beginPath();g.moveTo(80+i*11,58);g.lineTo(80+i*30,346);g.stroke();}
      g.strokeStyle='rgba(127,224,255,.28)';for(let y=60,s=4;y<346;y+=s,s*=1.18){g.beginPath();g.moveTo(-40,Math.round(y));g.lineTo(200,Math.round(y));g.stroke();}break;
    case 'busan':for(let y=64;y<346;y+=10)for(let x=-10;x<170;x+=2)px(x,y+Math.round(Math.sin((x+y)/6)*2),'rgba(220,245,255,.22)');break;
    case 'incheon':for(let y=64;y<346;y+=14){px(4,y,'rgba(255,226,74,.5)',2,6);px(154,y,'rgba(255,226,74,.5)',2,6);}
      for(let i=0;i<3;i++){const y=236+i*12;g.strokeStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(40,y+8);g.lineTo(80,y);g.lineTo(120,y+8);g.stroke();}break;
    case 'daegu':for(let y=58;y<346;y+=6){g.fillStyle=`rgba(255,${120+((y/6)%2)*60},60,.12)`;g.fillRect(0,y,160,3);}
      for(let i=0;i<10;i++){const x=R()<.5?6+R()*16:138+R()*16,y=90+R()*150;px(x,y,'#e8202f',3,3);px(x+1,y-1,'#3aa04a');}break;
    case 'daejeon':g.strokeStyle='rgba(126,240,255,.4)';g.lineWidth=1;for(let i=0;i<12;i++){const y0=70+i*20;g.beginPath();g.moveTo(0,y0);g.lineTo(20+i*2,y0);g.lineTo(28+i*2,y0+8);g.lineTo(48,y0+8);g.stroke();g.beginPath();g.moveTo(160,y0+6);g.lineTo(138-i*2,y0+6);g.lineTo(130-i*2,y0+14);g.lineTo(112,y0+14);g.stroke();px(48,y0+7,'#7ef0ff',2,2);px(111,y0+13,'#7ef0ff',2,2);}break;
    case 'gwangju':for(let i=0;i<70;i++){const x=R()*160,y=60+R()*280;px(x,y,['#e8402a','#ff8a2a','#ffd23f'][i%3],2,1);px(x+1,y+1,['#c8302a','#e87a1a','#e8b020'][i%3]);}break;
    case 'gangneung':for(let i=0;i<140;i++)px(R()*160,60+R()*280,'rgba(255,236,190,.25)');for(let y=80;y<346;y+=18)for(let x=-10;x<170;x+=2)px(x,y+Math.round(Math.sin(x/8+y)*1.5),'rgba(120,240,230,.3)');break;
    case 'jeju':g.strokeStyle='rgba(20,20,30,.35)';g.lineWidth=1;for(let y=60,r=0;y<346;y+=9,r++)for(let x=(r%2)*7-7;x<170;x+=14){g.beginPath();g.moveTo(x,y);g.lineTo(x+7,y-3);g.lineTo(x+14,y);g.lineTo(x+14,y+6);g.lineTo(x+7,y+9);g.lineTo(x,y+6);g.closePath();g.stroke();}
      for(let i=0;i<14;i++){const x=R()<.5?4+R()*16:140+R()*16,y=80+R()*160;px(x,y,'#ff9a1a',2,2);}break;
  }
}
// 근경 사이드 대형 소품 (풀스크린에서 잘 보이도록 화면 중하단 양옆)
function decoNear(g,k,px){
  const tri=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
  const disc=(cx,cy,r,c,ry=r)=>{for(let y=-ry;y<=ry;y++){const w=Math.round(r*Math.sqrt(Math.max(0,1-(y/ry)**2)));px(cx-w,cy+y,c,w*2+1,1);}};
  switch(k){
    case 'seoul':{px(1,128,'#1a0a2a',11,44);px(1,128,'#ff7ad8',11,1);px(1,171,'#ff7ad8',11,1);px(1,128,'#ff7ad8',1,44);px(11,128,'#ff7ad8',1,44);for(let i=0;i<5;i++)drawText3(g,'SEOUL'[i],6,131+i*8,'#ff9ae8',1,'center');
      px(150,116,'#c7cde0',2,56);disc(151,128,5,'#e8eefc',2);px(146,128,'#7fd3ff',11,1);px(150,108,'#c7cde0',1,8);px(149,106,'#ff4a5a',3,2);px(144,170,'#2a3a5a',14,4);break;}
    case 'busan':{for(let i=0;i<10;i++)px(3,128+i*5,i%2?'#ffffff':'#e8303a',9,5);px(2,124,'#2a2a35',11,4);px(4,119,'#ffe24a',7,5);px(3,118,'#2a2a35',9,1);px(0,178,'#5a5a6a',15,3);
      for(let a=0;a<20;a++){const t=a/20*Math.PI*2;px(150+Math.cos(t)*7,150+Math.sin(t)*7,a%5<2?'#ff5a3a':'#ffffff',2,2);}for(let yy=164;yy<186;yy+=3)for(let xx=140;xx<160;xx+=3){px(xx,yy,'#c8b07a',3,1);px(xx,yy,'#c8b07a',1,3);}break;}
    case 'incheon':{tri([[0,176],[16,176],[10,140],[2,140]],'#2b7be4');px(3,146,'#ffffff',6,3);px(4,152,'#ffd23f',4,2);px(0,176,'#9aa4bd',18,3);
      px(146,128,'#c7cde0',8,48);px(142,120,'#2a3a6a',16,9);px(143,121,'#7fd3f7',14,4);px(149,116,'#ff4a5a',2,3);break;}
    case 'daegu':{for(let r=0;r<3;r++)for(let c2=0;c2<2-r%2;c2++){const x=2+c2*9+(r%2)*4,y=168-r*8;px(x,y,'#a06a3a',9,8);px(x,y,'#c08a5a',9,1);for(let i=0;i<3;i++)px(x+1+i*3,y-2,'#e8202f',2,2);}
      px(149,150,'#6b3f22',3,26);disc(150,140,10,'#3d8a3a',9);disc(147,137,5,'#4fa04a',4);for(let i=0;i<8;i++)px(142+(i*5)%16,133+(i*7)%14,'#e8202f',2,2);break;}
    case 'daejeon':{px(4,140,'#b8c0d4',12,10);px(6,143,'#7ef0ff',2,2);px(12,143,'#7ef0ff',2,2);px(9,136,'#9aa4bd',2,4);px(9,134,'#ff5a6a',2,2);px(3,150,'#9aa4bd',14,18);px(6,154,'#ffd23f',8,3);px(0,152,'#9aa4bd',3,10);px(17,152,'#9aa4bd',3,10);px(5,168,'#5a6080',4,8);px(11,168,'#5a6080',4,8);
      g.save();g.translate(150,140);g.rotate(-.6);disc(0,0,9,'#c7cde0',4);disc(0,-1,6,'#e8eefc',2);g.restore();px(149,142,'#9aa4bd',2,34);px(144,176,'#5a6080',12,3);break;}
    case 'gwangju':{for(const x of [8,152]){px(x-1,150,'#6b3f22',3,28);for(let dy=-11;dy<=9;dy++)for(let dx=-10;dx<=10;dx++)if(dx*dx+dy*dy<=100)px(x+dx,140+dy,['#e8402a','#ff8a2a','#ffd23f'][(dx*3+dy*5+30)%3]);}break;}
    case 'gangneung':{for(const [x,c] of [[2,'#ff7a5a'],[8,'#ffd23f']]){for(let j=0;j<34;j++){const w=j<3||j>30?2:4;px(x+(4-w)/2,140+j,c,w,1);}px(x+1,144,'#ffffff',1,26);}
      px(150,146,'#7a5a3a',2,32);tri([[136,148],[164,148],[150,136]],'#ff5a6a');tri([[143,148],[157,148],[150,136]],'#ffffff');break;}
    case 'jeju':{px(2,146,'#8a8a96',14,30);disc(9,144,7,'#9a9aa6',7);px(1,136,'#7a7a86',16,3);px(4,143,INK,3,2);px(10,143,INK,3,2);px(7,146,'#6a6a76',4,6);px(3,160,'#7a7a86',12,2);
      for(let yy=160;yy<186;yy+=5)for(let xx=140;xx<160;xx+=7){px(xx,yy,(xx+yy)%3?'#3a3a44':'#4c4c58',6,4);px(xx,yy,'#5a5a66',6,1);}px(142,150,'#c89a5a',14,8);for(let i=0;i<5;i++)px(143+i*3,147,'#ff9a1a',3,3);break;}
  }
}
// 도시별 고정 장식 (매트 바깥 좌우)
function decoStatic(g,k,px){
  const R=rng(k.length*41+3);
  switch(k){
    case 'seoul':{const neon=(x,y,w,h,c,t)=>{px(x,y,c,w,1);px(x,y+h-1,c,w,1);px(x,y,c,1,h);px(x+w-1,y,c,1,h);g.fillStyle=c+'33';g.fillRect(x-1,y-1,w+2,h+2);drawText3(g,t,x+w/2,y+3,c,1,'center');};
      neon(1,66,19,11,'#ff7ad8','PING');neon(140,66,19,11,'#7fe0ff','SEL');neon(2,86,16,9,'#ffe24a','24H');break;}
    case 'busan':{for(let i=0;i<9;i++)px(6,64+i*5,i%2?'#ffffff':'#e8303a',7,5);px(5,60,'#2a2a35',9,4);px(7,56,'#ffe24a',5,4);px(4,108,'#5a5a6a',11,2);
      for(let yy=64;yy<104;yy+=4)for(let xx=142;xx<158;xx+=4){px(xx,yy,'#c8b07a',4,1);px(xx,yy,'#c8b07a',1,4);}
      for(let a=0;a<16;a++){const t=a/16*Math.PI*2;px(148+Math.cos(t)*5,118+Math.sin(t)*5,a%4<2?'#ff5a3a':'#ffffff',2,2);}break;}
    case 'incheon':{px(140,70,'#ffffff',16,3);px(138,71,'#ffffff',2,2);px(146,66,'#c7cde0',4,3);px(146,73,'#c7cde0',4,2);px(153,67,'#2b7be4',2,3);
      px(2,64,'#5b6478',14,50);for(let yy=68;yy<112;yy+=8)px(8,yy,'#ffd23f',2,3);break;}
    case 'daegu':{for(const [x,y] of [[10,70],[150,74]]){px(x-1,y+6,'#6b3f22',3,14);for(let dy=-6;dy<=6;dy++)for(let dx=-7;dx<=7;dx++)if(dx*dx+dy*dy<=40)px(x+dx,y+dy,(dx+dy)%3?'#3d8a3a':'#4fa04a');for(let i=0;i<5;i++)px(x-5+R()*10,y-4+R()*8,'#e8202f',2,2);}
      for(const x of [4,146]){px(x,108,'#a06a3a',10,6);for(let i=0;i<4;i++)px(x+1+i*2,106,'#e8202f',2,2);}break;}
    case 'daejeon':{g.strokeStyle='rgba(126,240,255,.18)';for(let i=0;i<6;i++){const y0=150+i*16;g.beginPath();g.moveTo(10,y0);g.lineTo(30,y0);g.lineTo(38,y0+8);g.lineTo(60,y0+8);g.stroke();g.beginPath();g.moveTo(150,y0+4);g.lineTo(128,y0+4);g.lineTo(120,y0+12);g.lineTo(100,y0+12);g.stroke();}
      px(146,96,'#9aa4bd',8,14);px(148,80,'#b8c0d4',3,18);px(148,78,'#b8c0d4',10,3);px(156,76,'#ff5a6a',3,6);px(2,64,'#2a2a3a',16,22);for(let i=0;i<5;i++)px(4+i*3,68+((i*7)%10),'#7fe0ff',2,2);break;}
    case 'gwangju':{for(const [x,y] of [[10,70],[150,72]]){px(x-1,y+6,'#6b3f22',3,14);for(let dy=-7;dy<=6;dy++)for(let dx=-7;dx<=7;dx++)if(dx*dx+dy*dy<=44)px(x+dx,y+dy,['#e8402a','#ff8a2a','#ffd23f'][(dx*3+dy*5+20)%3]);}
      for(let i=0;i<30;i++)px(R()*160,60+R()*190,['#e8402a','#ff8a2a'][i%2],2,1);break;}
    case 'gangneung':{for(const [x,c] of [[4,'#ff7a5a'],[10,'#ffd23f'],[146,'#14b3a8'],[152,'#ffffff']]){for(let j=0;j<28;j++){const w=j<3||j>24?2:4;px(x+(4-w)/2,66+j,c,w,1);}px(x+1,70,'#ffffff',1,20);}break;}
    case 'jeju':{for(let yy=60;yy<128;yy+=5)for(let xx=(yy%10?0:3);xx<20;xx+=7){px(xx,yy,R()<.5?'#3a3a44':'#4c4c58',6,4);px(xx,yy,'#5a5a66',6,1);}
      for(let yy=60;yy<128;yy+=5)for(let xx=140+(yy%10?0:3);xx<160;xx+=7){px(xx,yy,R()<.5?'#3a3a44':'#4c4c58',6,4);px(xx,yy,'#5a5a66',6,1);}
      for(const x of [22,128]){px(x,128,'#c89a5a',10,6);for(let i=0;i<4;i++)px(x+1+i*2,125,'#ff9a1a',3,3);}break;}
  }
}
// 동적 장식 (월드 좌표)
function decoDynamic(g,k,t){
  switch(k){
    case 'incheon':for(let i=0;i<10;i++){const on=(Math.floor(t*6)+i)%10<3;const y=70+i*16;g.fillStyle=on?'#ffe24a':'#5a5030';g.fillRect(Math.round(22-28*((y-58)/194))+2,y,2,2);g.fillRect(Math.round(138+28*((y-58)/194))-3,y,2,2);}break;
    case 'daegu':g.fillStyle='rgba(255,200,120,.10)';for(let i=0;i<8;i++){const y=60+((i*23+t*30)%180);g.fillRect(0,Math.round(y),160,1);}break;
    case 'gwangju':for(let i=0;i<14;i++){const ph=i*1.7;const y=((t*18+i*29)%220)+40;const x=(i*41+Math.sin(t*2+ph)*10+160)%160;g.fillStyle=i%2?'#e8402a':'#ff9a2a';g.fillRect(Math.round(x),Math.round(y),2,1);g.fillRect(Math.round(x)+1,Math.round(y)+1,1,1);}break;
    case 'gangneung':g.fillStyle='rgba(180,255,250,.10)';for(let i=0;i<6;i++){const y=210+i*12;const off=Math.sin(t*2+i)*8;g.fillRect(Math.round(20+off),y,40,1);g.fillRect(Math.round(100-off),y+5,40,1);}break;
    case 'jeju':g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<10;i++){const x=((t*60+i*37)%200)-20,y=70+i*18+Math.sin(t*3+i)*3;g.fillRect(Math.round(x),Math.round(y),6,1);}break;
    case 'seoul':if(Math.floor(t*2)%2){g.fillStyle='#ff7ad8';g.fillRect(1,66,19,1);}break;
    case 'daejeon':g.fillStyle='#7fe0ff';for(let i=0;i<3;i++){const p=(t*.5+i/3)%1;g.fillRect(Math.round(10+p*50),150+i*16+(p>.5?8:0),2,1);}break;
    case 'busan':{const a=t*1.5;g.fillStyle='rgba(255,240,150,.18)';g.beginPath();g.moveTo(9,58);g.lineTo(9+Math.cos(a)*60,58+Math.sin(a)*10-6);g.lineTo(9+Math.cos(a)*60,58+Math.sin(a)*10+6);g.closePath();g.fill();break;}
  }
}
// 관중 (깊이 음영 · 원정 응원석)
const crowdCache=new Map();
function crowdOf(k,opp){const ck=k+'|'+(opp||'');if(crowdCache.has(ck))return crowdCache.get(ck);const city=CITY[k];const R=rng(k.length*131+7);const fans=[];
  const shirts=[city.c,city.c,city.c,city.c2==='#ffffff'?'#f4f6ff':city.c2,'#f4f6ff','#ff5a6a','#ffd23f','#41e08f'];const bg=shade(city.c,.2);
  const oc=opp&&CITY[opp];const oshirts=oc?[oc.c,oc.c,oc.c2==='#ffffff'?'#f4f6ff':oc.c2]:null;
  for(let row=0;row<15;row++){const y=-30+row*5,depth=row/14;for(let x=(row%2)*2+1;x<160;x+=4){if(R()<.12||(x%40>=37&&row<12))continue;
    const away=oshirts&&x>=122&&row<8;const sh=away?oshirts[Math.floor(R()*3)]:shirts[Math.floor(R()*shirts.length)];
    fans.push({x,y,skin:mixc(SKINS[Math.floor(R()*5)][0],bg,.45*(1-depth)),hair:mixc(HAIRS[Math.floor(R()*12)][0],bg,.3*(1-depth)),shirt:mixc(sh,bg,.5*(1-depth)),flag:R()<.05,ph:Math.floor(R()*6),away});}}
  crowdCache.set(ck,fans);return fans;}
const crowdImg=new Map();
function crowdLayer(k,opp,hype,awayHype,ph){const ck=[k,opp,hype,awayHype,ph].join('|');let c=crowdImg.get(ck);if(c)return c;
  const city=CITY[k];const R=rng(k.length*131+7);const [cv2,g]=mkCanvas(320,160);const bg=shade(city.c,.2);
  const shirts=[city.c,city.c,city.c,city.c2==='#ffffff'?'#f4f6ff':city.c2,'#f4f6ff','#ff5a6a','#ffd23f','#41e08f'];const oc=opp&&CITY[opp];const osh=oc?[oc.c,oc.c,oc.c2==='#ffffff'?'#f4f6ff':oc.c2]:null;
  for(let row=0;row<25;row++){const y=4+row*6,depth=row/24;for(let x=(row%2)*2+2;x<320;x+=5){if(R()<.1||(x%80>=74&&row<20)){R();R();R();R();continue;}
    const away=osh&&x>=244&&row<13;const sh=away?osh[Math.floor(R()*3)]:shirts[Math.floor(R()*shirts.length)];const skn=SKINS[Math.floor(R()*5)][0],hr=HAIRS[Math.floor(R()*12)][0];const fp=Math.floor(R()*6);
    const hh=away?awayHype:hype;const up=hh>0&&((ph+fp)%(hh>1?2:4)===0);const b=up?-1:0;const f=.5*(1-depth);
    g.fillStyle=mixc(sh,bg,f);g.fillRect(x-1,y+3+b,5,3);g.fillStyle=mixc(shade(sh,.75),bg,f);g.fillRect(x+3,y+3+b,1,3);
    g.fillStyle=mixc(skn,bg,.45*(1-depth));g.fillRect(x,y+b,3,3);g.fillStyle=mixc(hr,bg,.3*(1-depth));g.fillRect(x,y+b,3,1);if(fp%3===0)g.fillRect(x-1,y+1+b,1,1);
    if(up&&hh>1){g.fillStyle=mixc(skn,bg,.4*(1-depth));g.fillRect(x-2,y-1+b,1,3);g.fillRect(x+4,y-1+b,1,3);}
    if(fp===2&&row>3&&R()<.35){const fc=away?oc:city;const sc=(ph+fp)%2?0:-2;g.fillStyle=fc.c===mixc(fc.c,fc.c,0)?mixc(fc.c,'#ffffff',.25):fc.c;g.fillRect(x-2,y-6+b+sc,1,7);g.fillRect(x+4,y-6+b-sc,1,7);}
    if(fp===4&&row>2&&row<20&&R()<.18){g.fillStyle='#f4f6ff';g.fillRect(x-3,y-7+b,9,5);g.fillStyle=away?(oc?oc.c:city.c):city.c;g.fillRect(x-2,y-6+b,7,1);g.fillRect(x-2,y-4+b,5,1);}
    if(fp===5&&R()<.25){const fc=away?oc:city;g.fillStyle='#c7cde0';g.fillRect(x+4,y-6+b,1,9);g.fillStyle=(ph+fp)%2?fc.c2:fc.c;g.fillRect(x+5,y-6+b,6,4);}}}
  crowdImg.set(ck,cv2);if(crowdImg.size>60)crowdImg.delete(crowdImg.keys().next().value);return cv2;}
function drawCrowd(g,k,t,hype,opt={}){const city=CITY[k];const ph=Math.floor(t*8)%6;const L=crowdLayer(k,opt.opp||'',hype>1?2:hype>0?1:0,opt.awayHype||0,ph);
  if(opt.wave>0){for(let i=0;i<20;i++){const sx=i*16;const off=-2.2*Math.max(0,Math.sin((i/20)*Math.PI*2-opt.wave*9))*Math.min(1,opt.wave*2);g.drawImage(L,sx,0,16,160,sx/2,-34+off,8,80);}}
  else g.drawImage(L,0,-34,160,80);
  const R=rng(Math.floor(t*10)*7+3);const nf=hype>1?12:3;g.fillStyle='#ffffff';for(let i=0;i<nf;i++){if(R()<.5)continue;const x=R()*160,y=-30+R()*58;g.fillRect(x,y,.5,.5);g.fillRect(x-.5,y,1.5,.5);g.fillRect(x,y-.5,.5,1.5);}
  // 응원 현수막
  const bob=hype>1?Math.round(Math.sin(t*14)):0;
  const ban=(x,y,w,txt,bgc,fg)=>{g.fillStyle=INK;g.fillRect(x-1,y-1,w+2,9);g.fillStyle=bgc;g.fillRect(x,y,w,7);g.fillStyle='#c7cde0';g.fillRect(x-1,y-3,1,12);g.fillRect(x+w,y-3,1,12);drawText3(g,txt,x+w/2,y+1,fg,1,'center');};
  ban(8,-12+bob,50,'GO '+city.en.slice(0,7),city.c,city.c2==='#ffffff'?'#ffffff':city.c2);
  if(opt.opp){const oc=CITY[opt.opp];const ob=(opt.awayHype||0)>1?Math.round(Math.sin(t*14)):0;ban(122,-26+ob,36,oc.en.slice(0,7)+'!',oc.c,'#ffffff');}
  // 지역 스폰서 현수막 (난간)
  (opt.spon&&opt.spon.banner||[]).slice(0,2).forEach((sp,i)=>{const x=66+i*44,w=36;g.fillStyle='#f4f6ff';g.fillRect(x,35,w,8);g.fillStyle='#9aa4bd';g.fillRect(x,42,w,1);drawText3(g,sp.slice(0,8),x+w/2,37,shade(city.c,.6),1,'center');});
}
/* ===== 스폰서 브랜드 (로고 아이콘 · 색 · 한글 상호 · 슬로건) ===== */
const BRAND={MATNA:['맛나분식','#e8302a','#ffe24a','bowl','떡볶이 1+1'],BEONGAE:['번개철물','#1a1a2a','#ffd23f','bolt','번개처럼 배송'],MILK:['새벽우유','#f4f6ff','#2a6ae0','milk','아침엔 우유'],
  MUNGU:['골목문구','#ffd23f','#2a2a3a','pencil','준비물 완비'],YAKGUK:['동네약국','#2dbe6c','#ffffff','cross','파스 할인 중'],GUKBAP:['할매국밥','#7a4a2a','#fff1c8','bowl','든든한 한 그릇'],
  KKULBBANG:['꿀빵가게','#ffb020','#5a2a08','honey','달콤한 승리'],GYM24:['동네헬스','#2a2a3a','#ff5a6a','dumbbell','24시간 오픈'],HANGYEOL:['한결식품','#f0d27a','#7a3a1a','wheat','정직한 맛'],
  BARAM:['바람통신','#00a1de','#ffffff','wave','더 빠르게'],TAEGEUK:['태극건설','#2a3a8a','#ffffff','building','튼튼하게'],PUREUN:['푸른제약','#3ab8a0','#ffffff','pill','건강한 하루'],
  DASOM:['다솜자동차','#c4202f','#ffffff','car','달리는 즐거움'],EUNHA:['은하전자','#140a40','#7fe0ff','chip','미래를 켜다'],BYEOLBIT:['별빛은행','#1a2a6a','#ffd23f','star','별빛 금융'],
  HANBIT:['한빛모빌리티','#ff7a1a','#ffffff','car','이동의 새 빛'],NURI:['누리스포츠','#41e08f','#0a2a1a','ball','JUST PING IT'],KSPO:['코리아스포츠','#ffffff','#c4202f','shoe','달려라 코리아'],
  RUBBR:['번개러버','#e8203a','#1a1a1a','racket','회전이 다르다'],SPINW:['스핀웨어','#6b4bd8','#ffffff','shirt','입는 순간 스핀'],RUNUP:['달리기신발','#1a1a1a','#41e08f','shoe','한 발 더'],
  HANUL:['한울그룹','#051766','#ffd23f','sun','함께 여는 내일'],MIRAE:['미래항공','#00a1de','#ffffff','plane','더 높이 더 멀리'],COSMO:['코스모텔레콤','#8a4ac8','#ffffff','antenna','우주까지 연결'],
  NEON:['네온시티','#2a0a4a','#ff7ad8','heart','밤이 빛나는 곳'],SEAGULL:['갈매기어묵','#1e5aa8','#ffffff','fish','바다의 맛'],FISH:['부두수산','#0a3a6a','#7fe0ff','fish','오늘 잡은 생선'],
  AIRPT:['하늘공항','#2b7be4','#ffd23f','plane','세계로 이륙'],APPLE:['능금농원','#e8203a','#ffffff','apple','아삭한 사과'],HOT:['불볕냉면','#ff5a2a','#ffffff','bowl','더위 탈출'],
  ROBOT:['로봇랩','#3a3f63','#7ef0ff','robot','미래 기술'],LAB:['과학랩','#6b4bd8','#7ef0ff','chip','호기심 연구소'],EXPO:['엑스포몰','#14b3a8','#ffffff','star','쇼핑은 엑스포'],
  MUDEUNG:['무등생수','#2dbe6c','#ffffff','mountain','산의 물 그대로'],KIMCHI:['김치명가','#c4202f','#fff1c8','bowl','어머니 손맛'],COFFEE:['바다커피','#5a3a22','#fff1c8','coffee','파도 한 잔'],
  SURF:['파도서프','#14b3a8','#ffffff','wave','파도를 타자'],SUN:['해돋이호텔','#ff9a5a','#ffffff','sun','일출 명당'],GYUL:['귤농장','#ff9a1a','#3aa04a','apple','새콤달콤'],
  HALLA:['한라생수','#7fd3f7','#1a3a6a','mountain','화산암반수'],WIND:['바람풍력','#e8eef8','#2a6ae0','wind','깨끗한 바람'],
  PING:['핑마스터','#051766','#00a1de','racket','PING MASTER'],MASTER:['핑 리그','#00a1de','#ffffff','ball','PING LEAGUE']};
const ICON={bowl:['........','.+.+.+..','........','########','########','.######.','..####..','...##...'],bolt:['....##..','...##...','..##....','.######.','....##..','...##...','..##....','.##.....'],
  milk:['..###...','..#.#...','.#####..','.#+++#..','.#+#+#..','.#+++#..','.#####..','........'],pencil:['......##','.....###','....###.','...###..','..###...','.###....','+##.....','++......'],
  cross:['...##...','...##...','.######.','.######.','...##...','...##...','........','........'],honey:['.######.','..####..','.######.','########','##+#####','########','.######.','........'],
  dumbbell:['........','##....##','##....##','########','##....##','##....##','........','........'],wheat:['...#....','..#+#...','...#....','..#+#...','...#....','..#+#...','...#....','...#....'],
  wave:['........','..###...','.#...#..','#..#..#.','..#.#..#','.#...##.','........','........'],building:['.####...','.#+#+...','.####.##','.#+#+.#+','.####.##','.#+#+.#+','.####.##','........'],
  pill:['...####.','..##++#.','.###+##.','.#####..','#####...','#+###...','.###....','........'],car:['........','..####..','.#+##+#.','########','########','.#....#.','........','........'],
  chip:['.+.+.+..','########','#+####+#','##+##+##','#+####+#','########','.+.+.+..','........'],star:['...##...','...##...','########','.######.','..####..','.##..##.','.#....#.','........'],
  ball:['..####..','.#++###.','#++#####','#+######','########','.######.','..####..','........'],shoe:['........','.##.....','.###....','.####...','.#######','########','++++++++','........'],
  racket:['.####...','######..','######..','######..','.####...','...##...','....##..','.....##.'],shirt:['.##..##.','########','########','.######.','.######.','.######.','.######.','........'],
  sun:['#..#..#.','.#.#.#..','..###...','###+###.','..###...','.#.#.#..','#..#..#.','........'],plane:['...#....','...##...','#..###..','########','#..###..','...##...','...#....','........'],
  antenna:['.#...#..','..#.#...','...#....','...#....','..###...','.#####..','#######.','........'],heart:['.##.##..','#######.','#######.','.#####..','..###...','...#....','........','........'],
  fish:['........','..####.#','.##+####','########','.#######','..####.#','........','........'],apple:['....#...','...#....','.##.##..','#######.','#######.','#######.','.#####..','..#.#...'],
  robot:['...#....','.#####..','.#+#+#..','.#####..','#######.','.#####..','.#...#..','........'],mountain:['........','...#....','..###...','.##+##..','.#####..','###.###.','########','........'],
  coffee:['.+.+....','+.+.....','#####...','#####+..','#####+..','#####...','.###....','........'],wind:['...#....','...#....','...#....','.##+##..','...#....','...#....','...#....','...#....']};
const brandOf=en=>{if(!en)en='PING';const b=BRAND[en];return b?{ko:b[0],bg:b[1],fg:b[2],ic:b[3],sl:b[4]||b[0],en}:{ko:en,bg:'#2a3350',fg:'#ffd23f',ic:'star',sl:en,en};};
// 아이콘: 8×8 네이티브 픽셀 (논리 0.5 단위)
function drawIcon(g,ic,x,y,fg,bg2,k=.5){const m=ICON[ic]||ICON.star;for(let j=0;j<8;j++)for(let i=0;i<8;i++){const ch=m[j][i];if(ch==='.')continue;g.fillStyle=ch==='+'?bg2:fg;g.fillRect(x+i*k,y+j*k,k,k);}}
const KFONT=(px,b)=>`${b?'bold ':''}${px}px Galmuri11, "Do Hyeon", sans-serif`;
// 코트 사이드 LED: 로고 → 슬로건 스크롤 → 플래시 순환
function drawLED(g,t,spon,k){const mine=spon&&spon.mine;const led=(spon&&spon.led)||[];const base=['PING','MASTER','PING','MASTER'];
  const list=[...led];while(list.length<4)list.push(mine&&list.length<4&&led.length<4?'AD':base[list.length]);
  for(let i=0;i<4;i++){const x0=i*40;g.save();g.beginPath();g.rect(x0+1,46,38,7);g.clip();const ph=((t+i*1.5)%6);const en=list[(i+Math.floor((t+i*1.5)/6))%list.length];
    if(en==='AD'){g.fillStyle='#0b1020';g.fillRect(x0+1,46,38,7);g.font=KFONT(5.5);g.fillStyle='#5a6488';g.textBaseline='alphabetic';g.textAlign='center';g.fillText('광고 문의',x0+20,52.3);g.restore();continue;}
    const B=brandOf(en);g.textBaseline='alphabetic';
    if(ph<2.6){g.fillStyle=B.bg;g.fillRect(x0+1,46,38,7);drawIcon(g,B.ic,x0+3,47.5,B.fg,B.bg);g.font=KFONT(5.5,1);g.fillStyle=B.fg;g.textAlign='left';g.fillText(B.ko,x0+8.5,52.3);}
    else if(ph<5){g.fillStyle='#07091a';g.fillRect(x0+1,46,38,7);g.font=KFONT(5.5,1);g.fillStyle=B.fg==='#ffffff'||B.fg==='#f4f6ff'?B.bg==='#f4f6ff'?'#2a6ae0':mixc(B.bg,'#ffffff',.4):B.fg;g.textAlign='left';const tw=g.measureText(B.sl).width;const off=40-((ph-2.6)/2.4)*(tw+40);g.fillText(B.sl,x0+1+off,52.3);}
    else{const f=Math.floor(ph*12)%2;g.fillStyle=f?B.bg:B.fg;g.fillRect(x0+1,46,38,7);drawIcon(g,B.ic,x0+18,47.5,f?B.fg:B.bg,f?B.bg:B.fg);}
    for(let yy=46;yy<53;yy+=1)for(let xx=x0+1;xx<x0+39;xx+=1){g.fillStyle='rgba(0,0,0,.18)';g.fillRect(xx+.5,yy+.5,.5,.5);}
    g.restore();}}
// 2층 띠 전광판 (스폰서 로고 연속 스크롤)
function drawRibbon(g,t,spon,k){const all=[...(spon.title?[spon.title]:[]),...(spon.floor?[spon.floor]:[]),...(spon.banner||[]),...(spon.led||[])];const list=all.length?all:['PING','MASTER'];
  g.fillStyle='#05070f';g.fillRect(0,30,160,5.5);g.fillStyle='#2a3350';g.fillRect(0,29.5,160,.5);g.fillRect(0,35.5,160,.5);
  g.save();g.beginPath();g.rect(0,30,160,5.5);g.clip();g.font=KFONT(5.5,1);g.textBaseline='alphabetic';let x=-((t*16)%(list.length*44));
  for(let r=0;r<3;r++)for(const en of list){const B=brandOf(en);g.fillStyle=B.bg;g.fillRect(x,30.5,42,4.5);drawIcon(g,B.ic,x+1,30.75,B.fg,B.bg,.5);g.fillStyle=B.fg;g.textAlign='left';g.fillText(B.ko,x+6,34.9);x+=44;if(x>170)break;}
  g.restore();}
// 넘김식 점수판 (네트 옆)
function drawFlipBoard(g,a,b,c1,c2){const x=3,y=124;g.fillStyle='#3a3f63';g.fillRect(x+2,y+14,1,10);g.fillRect(x+15,y+14,1,10);g.fillStyle='#1a1a28';g.fillRect(x,y,18,14.5);
  for(const [i,v,c] of [[0,a,c1],[1,b,c2]]){const cx=x+1+i*8.5;g.fillStyle=c;g.fillRect(cx,y+1,7.5,2);g.fillStyle='#f4f6ff';g.fillRect(cx,y+3.5,7.5,10);g.fillStyle='#c7cde0';g.fillRect(cx,y+8.25,7.5,.5);drawText3(g,String(v),cx+3.75,y+6,'#120a24',1,'center');}}
// 센터 행잉 대형 전광판 (점수 · 얼굴 · 스폰서 광고 · 이벤트)
function drawJumbo2(g,t,o){const x=50,y=3,w=60,h=24;
  g.strokeStyle='#3a3f63';g.lineWidth=.5;g.beginPath();g.moveTo(x+8,y);g.lineTo(x+4,y-30);g.moveTo(x+w-8,y);g.lineTo(x+w-4,y-30);g.stroke();
  g.fillStyle='#14141e';g.fillRect(x-1,y-1,w+2,h+2);g.fillStyle='#3a3f63';g.fillRect(x-1,y-1,w+2,1);g.fillStyle='#05070f';g.fillRect(x+1,y+1,w-2,h-2);
  g.save();g.beginPath();g.rect(x+1,y+1,w-2,h-2);g.clip();g.textBaseline='alphabetic';
  if(o.mode==='ad'&&o.ad){const B=brandOf(o.ad);g.fillStyle=B.bg;g.fillRect(x+1,y+1,w-2,h-2);const bob=Math.sin(t*6)*.5;drawIcon(g,B.ic,x+4,y+6+bob,B.fg,B.bg,1.25);g.font=KFONT(5.5,1);g.fillStyle=B.fg;g.textAlign='left';g.fillText(B.ko,x+16,y+11);g.font=KFONT(5.5);g.fillText(B.sl,x+16,y+19);}
  else if(o.mode==='event'&&o.text){const f=Math.floor(t*8)%2;g.fillStyle=f?'#c4202f':'#ffd23f';g.fillRect(x+1,y+1,w-2,h-2);g.font='6px "Press Start 2P"';g.textAlign='center';g.fillStyle=f?'#ffffff':'#120a24';g.fillText(o.text,x+w/2,y+15);}
  else{g.fillStyle='#0a1030';g.fillRect(x+1,y+1,w-2,h-2);if(o.pp)g.drawImage(o.pp,x+2,y+3,14,14);if(o.op)g.drawImage(o.op,x+w-16,y+3,14,14);
    g.font='7px "Press Start 2P"';g.textAlign='center';g.fillStyle='#ffd23f';g.fillText(`${o.s[0]}:${o.s[1]}`,x+w/2,y+11.5);g.font=KFONT(5);g.fillStyle='#7fe0ff';g.fillText(o.sub||'',x+w/2,y+17.5);
    g.fillStyle='#14204a';g.fillRect(x+1,y+h-6,w-2,5);g.font=KFONT(5);g.fillStyle='#ffffff';g.textAlign='left';const tk=o.ticker||'';const tw=g.measureText(tk).width;g.fillText(tk,x+w-((t*14)%(tw+w)),y+h-2);}
  for(let yy=y+1;yy<y+h-1;yy+=1){g.fillStyle='rgba(0,0,0,.14)';g.fillRect(x+1,yy+.5,w-2,.5);}
  g.restore();}
// 도시별 조명 색감 · 원경 대기 · 비네트 (화면 좌표)
const GRADE={seoul:{c:'#b040ff',a:.2,h:'#3a1a80'},busan:{c:'#2a8aff',a:.16,h:'#a8e0ff'},incheon:{c:'#8ad8ff',a:.14,h:'#e0f4ff'},daegu:{c:'#ff4a20',a:.2,h:'#ffb070'},
  daejeon:{c:'#20e0ff',a:.16,h:'#2a1a6a'},gwangju:{c:'#ff9a20',a:.16,h:'#ffd8a0'},gangneung:{c:'#ff7a50',a:.18,h:'#ffc8a8'},jeju:{c:'#7ad040',a:.12,h:'#d0f0ff'}};
function drawGrade(g,k,wy,ch){const G=GRADE[k];if(!G)return;g.save();
  g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=G.a*2.2;g.fillStyle=G.c;g.fillRect(0,0,160,ch);g.restore();
  const y0=wy-60,y1=wy+96;const hz=g.createLinearGradient(0,y0,0,y1);hz.addColorStop(0,rgba(G.h,.34));hz.addColorStop(1,rgba(G.h,0));g.fillStyle=hz;g.fillRect(0,Math.max(0,y0),160,Math.max(0,y1-Math.max(0,y0)));
  const vg=g.createRadialGradient(80,ch*.55,ch*.3,80,ch*.55,ch*.78);vg.addColorStop(0,'rgba(0,0,10,0)');vg.addColorStop(1,'rgba(0,0,10,.42)');g.fillStyle=vg;g.fillRect(0,0,160,ch);g.restore();}
// 전광판 동적 내용
function drawJumbo(g,lines,t,col='#ffd23f'){g.fillStyle='#05070f';g.fillRect(49,-A_TOP+19,62,28);
  for(let y=-A_TOP+20;y<-A_TOP+46;y+=2){g.fillStyle='rgba(255,255,255,.035)';g.fillRect(50,y,60,1);}
  lines.forEach((l,i)=>drawText3(g,l,80,-A_TOP+22+i*8,i===1?col:'#7fe0ff',1,'center'));}
function drawMascotAt(g,k,x,foot,t,cheer,s=1){const m=mascotSprite(k,cheer?Math.floor(t*8)%2:Math.floor(t*3)%2);const j=cheer?-Math.abs(Math.sin(t*10))*4*s:0;
  g.fillStyle='rgba(0,0,0,.3)';g.fillRect(Math.round(x-7*s),foot-1,Math.round(14*s),2);g.drawImage(m,Math.round(x-11*s),Math.round(foot-21*s+j),22*s,22*s);}

/* ================= 스프라이트 그리기 헬퍼 ================= */
function drawSpr(g,look,uni,view,anim,frame,hand,x,foot,s=1,res=1){const sp=genSprite(look,uni,view,anim,frame,hand,res);const k=s/res;g.drawImage(sp.img,Math.round(x-16*s),Math.round(foot-SPR_FOOT*s),SPR_W*res*k,SPR_H*res*k);return sp;}

/* ================= PING MASTER 로고 ================= */
let LOGO=null;
function buildLogo(){
  if(LOGO)return LOGO;const LW=118,LH=64;const fill=grid(LW,LH);
  const put=(map,ox,oy,s,col)=>{map.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]==='1')for(let a=0;a<s;a++)for(let b=0;b<s;b++)fill[oy+j*s+b][ox+i*s+a]=col;});};
  let x=8;const top=4;
  put(FONT5.P,x,top,4,'A');x+=24;
  const rx=x+7;x+=17;put(FONT5.N,x,top,4,'A');x+=24;put(FONT5.G,x,top,4,'A');
  let x2=14;for(const ch of 'MASTER'){put(FONT5[ch],x2,40,3,'B');x2+=17;}
  // 모서리 둥글게
  const F0=fill.map(r=>r.slice());const isF0=(x,y)=>y>=0&&y<LH&&x>=0&&x<LW&&F0[y][x];const isF=(x,y)=>y>=0&&y<LH&&x>=0&&x<LW&&fill[y][x];
  for(let y=0;y<LH;y++)for(let x0=0;x0<LW;x0++){if(!fill[y][x0])continue;const u=!isF0(x0,y-1),d=!isF0(x0,y+1),l=!isF0(x0-1,y),r=!isF0(x0+1,y);if((u&&l)||(u&&r)||(d&&l)||(d&&r))fill[y][x0]=null;}
  const g=grid(LW,LH);const grA=['#fffbd0','#fff3a8','#ffe470','#ffd23f','#ffc22a','#ffaa2a','#ff922a','#f0702a'],grB=['#e8fbff','#bff4ff','#8ae8ff','#4cc3ee','#2a9ae0','#1a7ad8'];
  for(let y=0;y<LH;y++)for(let x0=0;x0<LW;x0++){const v=fill[y][x0];if(!v)continue;let c;
    if(v==='A'){c=grA[Math.min(7,Math.floor((y-top)/28*8))];}else{c=grB[Math.min(5,Math.floor((y-40)/21*6))];}
    if(!isF(x0,y-1))c='#ffffff';g[y][x0]=c;}
  // 라켓 'I'
  const bc=[rx,top+10];for(let y=0;y<LH;y++)for(let x0=0;x0<LW;x0++){const d=Math.hypot(x0-bc[0],y-bc[1]);if(d<=8.2){g[y][x0]=d>7?'#a81a2a':(x0-bc[0]+y-bc[1]<-6?'#ff8a98':'#ee2a44');fill[y][x0]='R';}}
  for(let y=top+18;y<top+29;y++)for(let x0=rx-2;x0<=rx+1;x0++){g[y][x0]=x0===rx-2?'#e0b070':'#b07a3a';fill[y][x0]='R';}
  const o1=goutline(g,0,'#1a1060');const o2=goutline(o1,0,'#1a1060');
  const [c,cg]=mkCanvas(LW+4,LH+4);const sh=gcanvas(o2.map(r=>r.map(v=>v?'#05031a':null)));cg.drawImage(sh,3,3);cg.drawImage(gcanvas(o2),0,0);
  const pts=[];for(let y=0;y<LH;y++)for(let x0=0;x0<LW;x0++)if(fill[y][x0]&&fill[y][x0]!=='R')pts.push([x0,y]);
  LOGO={c,pts,rx,top,w:LW+4,h:LH+4};return LOGO;}
function drawLogo(g,ox,oy,t){const L=buildLogo();g.drawImage(L.c,ox,oy);
  const s=((t*70)%260)-60;g.fillStyle='rgba(255,255,255,.75)';for(const [x,y] of L.pts){const d=x+y*.6-s;if(d>=0&&d<4)g.fillRect(ox+x,oy+y,1,1);}
  const bx=ox+8+((t*36)%96),by=oy+2-Math.abs(Math.sin(t*4.2))*12;g.fillStyle='rgba(0,0,0,.25)';g.fillRect(Math.round(bx)-2,oy+5,5,1);
  g.fillStyle=INK;g.fillRect(Math.round(bx)-2,Math.round(by)-1,5,3);g.fillRect(Math.round(bx)-1,Math.round(by)-2,3,5);g.fillStyle='#ffffff';g.fillRect(Math.round(bx)-1,Math.round(by)-1,3,3);g.fillStyle='#ffd8a0';g.fillRect(Math.round(bx)+1,Math.round(by)+1,1,1);
  for(let i=0;i<5;i++){const ph=(t*1.3+i*.37)%1;if(ph<.5){const sx=ox+((i*53)%110),sy=oy+((i*29)%60);const a=ph<.25?ph*4:2-ph*4;g.fillStyle=`rgba(255,255,255,${a})`;g.fillRect(sx,sy-1,1,3);g.fillRect(sx-1,sy,3,1);}}}
function drawTitleScene(g,t,city,team,uni,h=150){
  const ar=buildArena(city,{led:[],banner:[],floor:null,title:null});blitArena(g,ar,A_TOP-100,h);
  g.save();g.translate(0,100);drawCrowd(g,city,t,2);g.restore();
  g.fillStyle='rgba(5,8,30,.45)';g.fillRect(0,0,160,h);
  drawLogo(g,19,6,t);
  const ks=Object.keys(MASCOTS);const n=ks.length;
  for(let i=0;i<n;i++){const x=((t*22+i*24)%(n*24))-12;const m=mascotSprite(ks[i],Math.floor(t*6+i)%2);const j=-Math.abs(Math.sin(t*6+i))*3;g.drawImage(m,Math.round(x-11),Math.round(h-24+j));}
  (team||[]).forEach((p,i)=>drawSpr(g,p.look,uni,'front',['fh','win','cheer'][i]||'idle',Math.floor(t*4)%2,p.hand,[40,80,120][i],h-26));
}

/* ================= 장면 일러스트 (160×90) ================= */
const MGR_LOOK={body:'std',hair:'sports',hairC:4,skin:1,acc:'none',brow:'calm'};
const BOARD_LOOKS=[{body:'big',hair:'buzz',hairC:6,skin:1,acc:'glasses',brow:'calm'},{body:'std',hair:'sports',hairC:6,skin:0,acc:'none',brow:'angry'},{body:'slim',hair:'bob',hairC:4,skin:0,acc:'glasses',brow:'calm'}];
function drawScene(g,name,o={}){
  const px=(x,y,col,w=1,h=1)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),w,h);};
  const R=rng(name.length*91+(o.seed||1));
  switch(name){
    case 'board':{
      px(0,0,'#3a261c',160,90);for(let x=0;x<160;x+=16){px(x,0,'#2c1c14',1,52);px(x+1,0,'#4a3424',1,52);}
      px(0,52,'#2a1a12',160,38);px(0,52,'#5a3a26',160,1);
      px(50,6,'#120a08',60,32);g.drawImage(cityStrip(o.city||'seoul'),40,0,56,24,52,8,56,28);px(79,8,'#120a08',2,28);px(52,21,'#120a08',56,1);px(50,38,'#6a4a32',60,2);
      for(const fx of [12,128]){px(fx,10,'#c8a040',20,24);px(fx+2,12,'#2a2a44',16,20);}
      g.drawImage(mascotSprite(o.city||'seoul',0),11,11,22,22);g.drawImage(portrait(BOARD_LOOKS[1],SUIT,'normal'),130,12,16,16);
      px(76,0,'#c8a040',8,3);for(let i=0;i<5;i++)px(72+i*4,3,'#ffe28a',2,2);
      [[44,0],[80,1],[116,2]].forEach(([x,i])=>drawSpr(g,BOARD_LOOKS[i],SUIT,'front',o.mood==='angry'?'idle':'sit',0,'R',x,82));
      g.fillStyle='#6a3a1c';g.beginPath();g.moveTo(14,62);g.lineTo(146,62);g.lineTo(158,78);g.lineTo(2,78);g.closePath();g.fill();
      px(14,62,'#9a6a3a',132,1);px(2,78,'#3a1c0c',156,12);px(2,78,'#5a2e14',156,1);
      for(const x of [36,72,108]){px(x,66,'#f4f6ff',14,4);px(x+2,67,'#7d86a8',10,1);}
      if(o.mood==='angry')for(const x of [44,80,116]){px(x+6,40,'#ff5a6a',2,5);px(x+6,46,'#ff5a6a',2,2);}break;}
    case 'press':{
      px(0,0,'#0f1f5c',160,90);
      for(let y=2;y<56;y+=10)for(let x=(y/10%2)*14;x<160;x+=28)drawText3(g,(x/28+y/10)%2?'PING':(o.sp||'LEAGUE'),x+12,y,(x/28)%2?'#4cc3ee':'#ffffff',1,'center');
      if(o.city)g.drawImage(mascotSprite(o.city,0),130,30);
      drawSpr(g,o.look||MGR_LOOK,o.uni||SUIT,'front','sit',0,o.hand||'R',80,78);
      px(10,58,'#c7cde0',140,2);px(10,60,'#1a1a2a',140,20);px(10,64,o.c||'#00A1DE',140,3);drawText3(g,o.club||'PING',80,70,'#ffffff',1,'center');
      for(const [x,h] of [[62,10],[72,13],[88,12],[98,9]]){px(x,58-h,INK,1,h);px(x-1,58-h-3,'#3a3a44',3,3);px(x-1,58-h-3,'#7d86a8',1,1);}
      for(let i=0;i<9;i++){const x=6+i*18+R()*6;px(x,82,'#05070f',12,8);px(x+3,78,'#05070f',6,5);}
      px(120,74,'#05070f',18,10);px(132,70,'#05070f',8,6);px(134,72,'#3a4a8a',4,2);
      for(let i=0;i<4;i++){const x=10+R()*140,y=6+R()*40;px(x-3,y,'#ffffff',7,1);px(x,y-3,'#ffffff',1,7);px(x-1,y-1,'#ffffff',3,3);}break;}
    case 'office':{
      px(0,0,'#d8d2c0',160,90);px(0,60,'#a89a80',160,30);px(0,60,'#7a6a50',160,1);
      px(106,8,'#3a3a44',46,30);g.drawImage(cityStrip(o.city||'seoul'),60,0,42,24,108,10,42,26);px(128,10,'#3a3a44',2,26);
      px(8,8,'#f4f6ff',60,38);px(8,8,'#7d86a8',60,1);px(8,45,'#7d86a8',60,1);px(7,8,'#7d86a8',1,38);px(68,8,'#7d86a8',1,38);
      for(let i=0;i<6;i++){const x=12+(i%3)*18,y=12+Math.floor(i/3)*16;px(x,y,['#ffd23f','#7fe0ff','#ff9a9a'][i%3],14,12);px(x+5,y+2,SKINS[i%3][0],4,4);px(x+5,y+2,HAIRS[i%5][0],4,1);px(x+4,y+7,'#1d2a6b',6,4);px(x+6,y-1,'#c4202f',2,2);}
      drawSpr(g,MGR_LOOK,SUIT,'front','sit',0,'R',90,78);
      px(40,62,'#6a3a1c',100,4);px(40,66,'#4a2812',100,24);px(40,62,'#8a5a32',100,1);
      px(50,58,'#1a1a22',10,4);px(52,57,'#3a3a44',6,1);px(110,59,'#f4f6ff',14,3);px(112,58,'#f4f6ff',12,1);
      if(o.city)g.drawImage(mascotSprite(o.city,0),128,40);break;}
    case 'champ':{
      px(0,0,'#120a2a',160,90);
      g.fillStyle='rgba(255,240,180,.12)';for(const [a,b] of [[20,50],[80,80],[140,110]]){g.beginPath();g.moveTo(a-4,0);g.lineTo(a+4,0);g.lineTo(b+26,90);g.lineTo(b-26,90);g.closePath();g.fill();}
      px(30,70,'#c7cde0',100,20);px(55,60,'#e8eefc',50,10);px(30,70,'#7d86a8',100,1);px(55,60,'#ffffff',50,1);drawText3(g,'1',80,63,'#c4202f',1,'center');
      drawMap(g,TROPHY,66,8,{Y:'#ffd23f',y:'#c89a10',w:'#fff6c0',k:'#5a3a22',W:'#ffd23f'},2);
      (o.team||[]).slice(0,3).forEach((p,i)=>drawSpr(g,p.look,o.uni,'front','win',i%2,p.hand,[80,46,114][i],[62,72,72][i]));
      if(o.city)g.drawImage(mascotSprite(o.city,1),132,52);
      const cf=['#ff5a6a','#ffd23f','#4cc3ee','#41e08f','#ffffff'];for(let i=0;i<70;i++)px(R()*160,R()*90,cf[i%5],1+(i%2),1);
      drawText3(g,'CHAMPIONS',80,2,'#ffd23f',1,'center');break;}
    case 'fired':{
      px(0,0,'#1a1a28',160,90);px(0,62,'#121220',160,28);
      px(94,6,'#2a2a38',56,34);g.drawImage(cityStrip('seoul'),0,0,52,24,96,8,52,30);g.fillStyle='rgba(10,10,30,.55)';g.fillRect(96,8,52,30);
      g.fillStyle='#5a7ab8';for(let i=0;i<26;i++){g.fillRect(Math.round(96+R()*50),Math.round(8+R()*26),1,3);}px(121,8,'#2a2a38',2,30);
      px(14,58,'#3a2414',80,4);px(14,62,'#2a1a0c',80,28);px(24,44,'#b08850',26,14);px(24,44,'#d0a870',26,2);px(36,44,'#8a6a3a',2,14);px(28,40,'#f4f6ff',8,5);px(40,38,'#c8a040',6,7);
      drawSpr(g,MGR_LOOK,SUIT,'back','lose',0,'R',118,88);break;}
    case 'arenaview':{const ar=buildArena(o.arena,o.spon);blitArena(g,ar,A_TOP+30,200);g.save();g.translate(0,-30);drawCrowd(g,o.arena,1,1,{spon:o.spon});drawLED(g,0,o.spon,o.arena);decoDynamic(g,o.arena,1);g.restore();
      drawGrade(g,o.arena,-30,200);break;}
    case 'matchup':{
      const ar=buildArena(o.arena,o.spon||{led:[],banner:[]});const sy=A_TOP+20;blitArena(g,ar,sy,100);
      g.save();g.translate(0,-20);drawCrowd(g,o.arena,o.t||0,1,{spon:o.spon});g.restore();blitArena(g,ar,A_TOP+43,57,23);
      g.save();g.translate(0,-20);drawLED(g,0,o.spon,o.arena,);decoDynamic(g,o.arena,1);g.restore();
      if(o.oDef){const a=rigSprite({...o.oDef,key:JSON.stringify(o.oDef)},'front','far','idle',0);g.drawImage(a.img,80-a.w/4,VY(O_V)-20-a.fy/2,a.w/2,a.h/2);}
      if(o.pDef){const a=rigSprite({...o.pDef,key:JSON.stringify(o.pDef)},'back','far','idle',4);g.drawImage(a.img,80-a.w/4,100-a.fy/2,a.w/2,a.h/2);}break;}
  }
}
function sceneCanvas(name,o={},w=160,h=90){const [c,g]=mkCanvas(w,h);drawScene(g,name,o);return c;}

/* ================= DOM에 도트 아트 주입 ================= */
const porHTML=(look,uni,expr='normal',cls='')=>`<canvas class="px por ${cls}" width="64" height="64" data-por="${esc(JSON.stringify({l:look,u:uni,e:expr}))}" aria-hidden="true"></canvas>`;
const sprHTML=(look,uni,view='front',anim='idle',hand='R',cls='')=>`<canvas class="px spr ${cls}" width="32" height="42" data-spr="${esc(JSON.stringify({l:look,u:uni,v:view,a:anim,h:hand}))}" aria-hidden="true"></canvas>`;
let mascotHTML=(k,cls='')=>`<canvas class="px masc ${cls}" width="22" height="22" data-masc="${k}" aria-hidden="true"></canvas>`;
const skyHTML=k=>`<canvas class="px skyline" width="160" height="22" data-sky="${k}" aria-hidden="true"></canvas>`;
let sceneHTML=(name,o={},cls='scene',h=90)=>`<canvas class="px ${cls}" width="320" height="${h*2}" data-scene="${esc(JSON.stringify({n:name,o}))}" aria-hidden="true"></canvas>`;
function hydrateArt(root){
  root.querySelectorAll('canvas[data-por]').forEach(cv=>{const d=JSON.parse(cv.dataset.por);const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,64,64);g.drawImage(pixPortrait(d.l,d.u,d.e),0,0);cv.removeAttribute('data-por');});
  root.querySelectorAll('canvas[data-spr]').forEach(cv=>{const d=JSON.parse(cv.dataset.spr);const g=cv.getContext('2d');g.clearRect(0,0,32,42);g.drawImage(genSprite(d.l,d.u,d.v,d.a,0,d.h).img,0,0);cv.removeAttribute('data-spr');});
  root.querySelectorAll('canvas[data-masc]').forEach(cv=>{const g=cv.getContext('2d');g.clearRect(0,0,22,22);g.drawImage(mascotSprite(cv.dataset.masc,0),0,0);cv.removeAttribute('data-masc');});
  root.querySelectorAll('canvas[data-sky]').forEach(cv=>{const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(cityStrip(cv.dataset.sky),10,0,160,22,0,0,160,22);cv.removeAttribute('data-sky');});
  root.querySelectorAll('canvas[data-card]').forEach(cv=>{const d=JSON.parse(cv.dataset.card);cv.removeAttribute('data-card');const go=()=>{try{drawCardTo(cv,d,{anim:['lg','sel','md'].some(c=>cv.classList.contains(c))});}catch(e){}};if(d.pid!=null)getPImg(d.pid,go);go();});
  root.querySelectorAll('canvas[data-scene]').forEach(cv=>{const d=JSON.parse(cv.dataset.scene);const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.setTransform(2,0,0,2,0,0);drawScene(g,d.n,d.o);cv.removeAttribute('data-scene');});
  root.querySelectorAll('canvas[data-rig]').forEach(cv=>{const d=JSON.parse(cv.dataset.rig);d.key=JSON.stringify(d);if(typeof RIG_TALL!=='undefined'){d.body=RIG_TALL[d.look.body]||RIG_TALL.std;d.key+='|T';}const g=cv.getContext('2d');g.clearRect(0,0,80,100);let im=null;try{if(typeof aniDraw==='function'&&!d.fan){const cw=cv.clientWidth||80,chh=cv.clientHeight||100;cv.style.width=cw+'px';cv.style.height=chh+'px';cv.style.imageRendering='auto';cv.width=240;cv.height=300;aniDraw(cv.getContext('2d'),d,poseAt(RIG_ANIM.idle,0),'front',.86*3,120,288);}else im=pxrMake(d,'front','ui','idle',0).img;}catch(e){im=rigSprite(d,'front','ui','idle',0).img;}if(im)g.drawImage(im,0,0);cv.removeAttribute('data-rig');});
}

/* ================= 캐릭터 아트 코어 =================
   벡터로 그린 뒤 → 축소 → 팔레트 감축 → 외곽선 = KOF식 도트 질감 (카드 · 초상화 · 인게임 스프라이트 공용) */
const IL_W=240,IL_H=336,IL_K=1.5;
const illCache=new Map();
const STYLE_COL={loop:'#ff4a5a',speed:'#ffd23f',chop:'#4aa8ff',all:'#41e08f',trick:'#c08aff'};
const STYLE_CODE={loop:'LOOP',speed:'SPEED',chop:'CHOP',all:'ALL',trick:'TRICK'};
const STYLE_WORD={loop:'DRIVE',speed:'RUSH',chop:'GUARD',all:'ACE',trick:'PHANTOM'};
const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;};
function cvs(w,h){const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);return [c,c.getContext('2d')];}
function lgr(g,x0,y0,x1,y1,stops){const gr=g.createLinearGradient(x0,y0,x1,y1);stops.forEach(([o,c])=>gr.addColorStop(o,c));return gr;}
function rgr(g,x,y,r0,r1,stops){const gr=g.createRadialGradient(x,y,r0,x,y,r1);stops.forEach(([o,c])=>gr.addColorStop(o,c));return gr;}
function ell(g,x,y,rx,ry,rot=0){g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot,0,Math.PI*2);}
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function clumpP(g,x0,y0,x1,y1,w,bend=0){const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;const mx=(x0+x1)/2+nx*bend,my=(y0+y1)/2+ny*bend;
  g.moveTo(x0+nx*w,y0+ny*w);g.quadraticCurveTo(mx+nx*w*.55,my+ny*w*.55,x1,y1);g.quadraticCurveTo(mx-nx*w*.55,my-ny*w*.55,x0-nx*w,y0-ny*w);g.closePath();}
function limb(g,x0,y0,x1,y1,w,col){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();}
function star4(g,x,y,r,col){g.fillStyle=col;g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x,y,x+r,y);g.quadraticCurveTo(x,y,x,y+r);g.quadraticCurveTo(x,y,x-r,y);g.quadraticCurveTo(x,y,x,y-r);g.fill();}

/* ===== 머리 (원점 기준 · 얼굴 반경 37×40 · lk=선굵기 배율) ===== */
const HRX=37,HRY=40;
function hairCols(L){const hr=hairPair(L);return {H0:hr[0],H1:hr[1],HD:shade(hr[0],.6),HL:mixc(hr[1],'#ffffff',.4)};}
const lnc=c=>shade(c,.42);
// 얼굴 뒤쪽 머리(정면용): 두상 · 긴머리 · 포니 · 트윈 · 파마 · 삐침
function hairBehind(g,H){
  const L=H.L,lk=H.lk||1,st=hairLeg(L);const {H0,H1,HD,HL}=hairCols(L);const rx=HRX,ry=HRY,sk=SKINS[L.skin]||SKINS[0];
  if(st==='bald')return;
  const fill=()=>lgr(g,0,-ry-46,0,ry+90,[[0,HL],[.22,H1],[.48,H0],[1,HD]]);
  g.fillStyle=fill();g.strokeStyle=lnc(H0);g.lineWidth=1.6*lk;g.lineJoin='round';
  const F=()=>{g.fill();g.stroke();g.beginPath();};
  g.beginPath();const cran=st==='buzz'||st==='mohawk'?2:7;g.ellipse(0,-8,rx+cran,ry+cran-2,0,0,Math.PI*2);F();
  switch(st){
    case 'long':g.moveTo(-rx-7,-12);g.bezierCurveTo(-rx-20,80,-rx-30,160,-rx-14,220);g.lineTo(rx+16,220);g.bezierCurveTo(rx+32,150,rx+20,70,rx+7,-12);g.closePath();F();break;
    case 'bob':g.moveTo(-rx-9,-6);g.bezierCurveTo(-rx-14,30,-rx-8,48,-rx+6,52);g.lineTo(rx-4,52);g.bezierCurveTo(rx+10,48,rx+16,30,rx+9,-6);g.closePath();F();break;
    case 'twin':for(const s of [-1,1]){const bx=s*(rx+3),by=-16;g.moveTo(bx-s*6,by);g.bezierCurveTo(bx+s*34,by+40,bx+s*10,by+120,bx+s*30,by+180);g.bezierCurveTo(bx+s*2,by+140,bx-s*16,by+70,bx-s*12,by+12);g.closePath();F();}break;
    case 'pony':{const bx=rx-8,by=-ry+4;g.moveTo(bx-12,by+4);g.bezierCurveTo(bx+44,by-24,bx+64,by+44,bx+44,by+124);g.bezierCurveTo(bx+32,by+70,bx+18,by+36,bx-4,by+26);g.closePath();F();break;}
    case 'perm':for(let a=0;a<20;a++){const t=-Math.PI*1.12+a/19*Math.PI*1.24;const x=Math.cos(t)*(rx+9),y=-6+Math.sin(t)*(ry+9);g.moveTo(x+13,y);g.arc(x,y,13,0,Math.PI*2);F();}break;
    case 'spiky':for(let k=0;k<9;k++){const t=-Math.PI*.96+k/8*Math.PI*.92;const len=26+((k*7)%3)*6;clumpP(g,Math.cos(t)*(rx-4),-8+Math.sin(t)*(ry-4),Math.cos(t)*(rx+len),-8+Math.sin(t)*(ry+len),11,(k%2?4:-4));F();}break;
    case 'sports':for(const t of [-2.4,-1.9,-1.4,-.9]){clumpP(g,Math.cos(t)*(rx-6),-8+Math.sin(t)*(ry-6),Math.cos(t)*(rx+16),-8+Math.sin(t)*(ry+14),10,5);F();}break;
  }
  if(st==='mohawk'){g.fillStyle=rgba(mixc(H0,sk[0],.4),.9);ell(g,0,-8,rx+2,ry);g.fill();}
}
// 정면 얼굴 + 앞머리 + 소품
function headFront(g,H){
  const L=H.L,u=H.u||{c:'#3a4a8a',c2:'#ffffff'},lk=H.lk||1,expr=H.expr||'normal',st=hairLeg(L);
  const {H0,H1,HD,HL}=hairCols(L);const sk=SKINS[L.skin]||SKINS[0];const rx=HRX,ry=HRY;const ir=irisOf(L);
  const LW=v=>v*lk;
  const SHORT=['sports','spiky','buzz','mohawk','bald'].includes(st);
  if(SHORT||st==='bowl')for(const s of [-1,1]){g.fillStyle=sk[0];ell(g,s*(rx-1),8,8,11);g.fill();g.strokeStyle=lnc(sk[1]);g.lineWidth=LW(1.4);g.stroke();g.fillStyle=sk[1];ell(g,s*(rx-1),9,3.5,6);g.fill();}
  const face=()=>{g.beginPath();g.moveTo(-rx,-6);g.bezierCurveTo(-rx,18,-rx*.55,ry-4,0,ry+2);g.bezierCurveTo(rx*.55,ry-4,rx,18,rx,-6);g.bezierCurveTo(rx,-ry-10,-rx,-ry-10,-rx,-6);g.closePath();};
  face();g.fillStyle=rgr(g,-12,-8,2,rx*1.35,[[0,mixc(sk[0],'#ffffff',.3)],[.55,sk[0]],[1,sk[1]]]);g.fill();
  g.save();face();g.clip();if(st!=='bald'){g.fillStyle=rgba(HD,.22);ell(g,0,-ry+4,rx+6,22);g.fill();}g.fillStyle=rgba(sk[1],.5);ell(g,rx*.85,16,12,30);g.fill();
  if(L.beard==='stubble'){g.fillStyle=rgba(shade(H0,.9),.28);ell(g,0,ry-6,rx*.85,20);g.fill();}g.restore();
  face();g.strokeStyle=lnc(sk[1]);g.lineWidth=LW(1.8);g.stroke();
  for(const s of [-1,1]){g.fillStyle=rgr(g,s*22,20,1,11,[[0,'rgba(255,110,140,.5)'],[1,'rgba(255,110,140,0)']]);ell(g,s*22,20,13,8);g.fill();}
  // 눈
  const eT=expr==='shock'?'shock':(expr==='fire'||expr==='grit')?(L.eye==='sleepy'?'sleepy':'sharp'):(L.eye||'round');
  const EH={round:25,sharp:18,sleepy:13,shock:28}[eT],EW=21;
  const eye=(x,y,s)=>{
    if((expr==='win'&&eT!=='sharp')||expr==='roar'){g.strokeStyle=INK;g.lineWidth=LW(3.6);g.lineCap='round';g.beginPath();if(expr==='roar'){g.moveTo(x-s*9,y-6);g.lineTo(x+s*7,y);g.lineTo(x-s*9,y+5);}else{g.moveTo(x-9,y+3);g.quadraticCurveTo(x,y-9,x+9,y+3);}g.stroke();return;}
    g.save();ell(g,x,y,EW/2,EH/2);g.clip();g.fillStyle='#ffffff';g.fillRect(x-EW,y-EH,EW*2,EH*2);
    const ix=x+s*1.5,iy=y+(eT==='sleepy'?3:1.5),irx=EW*(eT==='shock'?.24:.36),iry=Math.max(EH*(eT==='shock'?.28:.46),7);
    g.fillStyle=lgr(g,0,iy-iry,0,iy+iry,[[0,shade(ir,.35)],[.45,ir],[1,mixc(ir,'#ffffff',.45)]]);ell(g,ix,iy,irx,iry);g.fill();
    g.strokeStyle=shade(ir,.35);g.lineWidth=LW(1.2);g.stroke();g.fillStyle=shade(ir,.22);ell(g,ix,iy+1,irx*.45,iry*.5);g.fill();
    g.fillStyle='#ffffff';ell(g,ix-irx*.4,iy-iry*.42,3.4,4.4,-.3);g.fill();ell(g,ix+irx*.45,iy+iry*.38,1.8,1.8);g.fill();
    if(eT==='sleepy'){g.fillStyle=sk[0];g.fillRect(x-EW,y-EH,EW*2,EH*.55);}
    g.restore();
    g.strokeStyle=INK;g.lineWidth=LW(eT==='sleepy'?3:3.8);g.lineCap='round';g.beginPath();const topY=y-EH/2+(eT==='sleepy'?4:1);const inner=x-s*EW/2,outer=x+s*EW/2;
    if(eT==='sharp'){g.moveTo(inner-s,topY+5);g.quadraticCurveTo(x,topY-1,outer+s*2,topY-1);}else{g.moveTo(inner,topY+3);g.quadraticCurveTo(x,topY-3,outer+s*1.5,topY+2);}
    g.stroke();if(eT!=='shock'){g.fillStyle=INK;g.beginPath();g.moveTo(outer,topY);g.lineTo(outer+s*7,topY-4);g.lineTo(outer+s,topY+5);g.fill();}
    g.strokeStyle=rgba(shade(sk[1],.6),.8);g.lineWidth=LW(1.3);g.beginPath();g.moveTo(x-EW*.3,y+EH/2+1);g.quadraticCurveTo(x,y+EH/2+2.5,x+s*EW*.42,y+EH/2-1);g.stroke();
    if(expr==='sad'){g.fillStyle='rgba(140,210,255,.9)';ell(g,x+s*4,y+EH/2+9,2.6,4.5);g.fill();}};
  const ey=8;eye(-17,ey,-1);eye(17,ey,1);
  if(L.wrinkle){g.strokeStyle=rgba(shade(sk[1],.6),.75);g.lineWidth=LW(1.4);for(const yy of [-26,-19]){g.beginPath();g.moveTo(-18,yy);g.quadraticCurveTo(0,yy-3,18,yy);g.stroke();}
    for(const s of [-1,1]){g.beginPath();g.moveTo(s*30,ey-2);g.lineTo(s*35,ey-5);g.moveTo(s*30,ey+2);g.lineTo(s*35,ey+3);g.moveTo(s*9,22);g.quadraticCurveTo(s*14,30,s*12,36);g.stroke();}}
  // 코 · 입
  g.strokeStyle=rgba(shade(sk[1],.7),.9);g.lineWidth=LW(1.4);g.beginPath();g.moveTo(1,22);g.lineTo(-1,25);g.stroke();
  const my=32;
  switch(expr){
    case 'win':g.fillStyle='#7a1a2a';g.beginPath();g.moveTo(-11,my-3);g.quadraticCurveTo(0,my+1,11,my-3);g.quadraticCurveTo(6,my+12,0,my+12);g.quadraticCurveTo(-6,my+12,-11,my-3);g.fill();g.fillStyle='#ff8a9a';ell(g,0,my+8,5,3);g.fill();g.fillStyle='#ffffff';g.fillRect(-8,my-2,16,2.5);break;
    case 'roar':g.fillStyle='#6a1020';g.beginPath();g.moveTo(-12,my-5);g.lineTo(12,my-5);g.quadraticCurveTo(10,my+15,0,my+15);g.quadraticCurveTo(-10,my+15,-12,my-5);g.fill();g.fillStyle='#ffffff';g.fillRect(-10,my-5,20,3);g.fillStyle='#ff8a9a';ell(g,0,my+10,6,3);g.fill();break;
    case 'sad':g.strokeStyle='#8a3a3a';g.lineWidth=LW(2);g.beginPath();g.moveTo(-7,my+3);g.quadraticCurveTo(0,my-3,7,my+3);g.stroke();break;
    case 'shock':g.fillStyle='#5a1020';ell(g,0,my+3,5,7);g.fill();break;
    case 'smirk':g.strokeStyle='#8a3a40';g.lineWidth=LW(2.2);g.lineCap='round';g.beginPath();g.moveTo(-7,my+1);g.quadraticCurveTo(2,my+3,9,my-3);g.stroke();break;
    case 'grit':g.fillStyle='#ffffff';g.beginPath();g.moveTo(-11,my-3);g.lineTo(11,my-4);g.lineTo(10,my+4);g.lineTo(-10,my+5);g.closePath();g.fill();g.strokeStyle='#5a1424';g.lineWidth=LW(1.6);g.stroke();g.beginPath();g.moveTo(-10,my+.5);g.lineTo(10,my);for(const x of [-5,0,5]){g.moveTo(x,my-3.5);g.lineTo(x,my+4.5);}g.stroke();
      g.fillStyle='rgba(150,220,255,.95)';g.beginPath();g.moveTo(rx-6,-24);g.quadraticCurveTo(rx+2,-10,rx-6,-8);g.quadraticCurveTo(rx-14,-10,rx-6,-24);g.fill();g.strokeStyle='#2a5a8a';g.lineWidth=LW(1);g.stroke();break;
    case 'fire':g.fillStyle='#6a1424';g.beginPath();g.moveTo(-10,my-2);g.lineTo(10,my-3);g.quadraticCurveTo(7,my+8,0,my+8);g.quadraticCurveTo(-7,my+8,-10,my-2);g.fill();g.fillStyle='#ffffff';g.beginPath();g.moveTo(-9,my-2);g.lineTo(9,my-3);g.lineTo(8,my+1);g.lineTo(-8,my+2);g.fill();break;
    default:g.strokeStyle='#a04a50';g.lineWidth=LW(2);g.lineCap='round';g.beginPath();g.moveTo(-6,my);g.quadraticCurveTo(0,my+5,6,my);g.stroke();}
  if(L.mark==='freckle'){g.fillStyle=rgba(shade(sk[1],.75),.85);for(const s of [-1,1])for(const [dx,dy] of [[18,14],[23,17],[28,14],[21,21],[26,21]]){ell(g,s*dx,dy+2,1.4,1.4);g.fill();}}
  if(L.mark==='mole'){g.fillStyle='#4a2a2a';ell(g,14,34,1.7,1.7);g.fill();}
  if(L.acc==='bandaid'){g.save();g.translate(24,24);g.rotate(-.4);g.fillStyle='#f4e0c4';rrect(g,-9,-4,18,8,3);g.fill();g.fillStyle='#d8b898';g.fillRect(-3,-3,6,6);g.restore();}
  // 수염
  if(L.beard==='full'){const bc=H1,bd=shade(H0,.85);g.fillStyle=lgr(g,0,10,0,70,[[0,bc],[1,bd]]);g.strokeStyle=lnc(H0);g.lineWidth=LW(1.4);
    g.beginPath();g.moveTo(-rx+3,6);g.quadraticCurveTo(-rx+4,40,-14,58);g.quadraticCurveTo(0,74,14,58);g.quadraticCurveTo(rx-4,40,rx-3,6);g.quadraticCurveTo(rx-8,30,12,30);g.quadraticCurveTo(0,40,-12,30);g.quadraticCurveTo(-rx+8,30,-rx+3,6);g.closePath();g.fill();g.stroke();
    g.beginPath();clumpP(g,-2,27,-22,34,6,-3);g.fill();g.stroke();g.beginPath();clumpP(g,2,27,22,34,6,3);g.fill();g.stroke();
    g.strokeStyle=rgba(bd,.6);g.lineWidth=LW(1);for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(i*6,42);g.lineTo(i*5,58+Math.abs(i)*-2);g.stroke();}}
  // 안경
  if(L.acc==='glasses'||L.acc==='squareg'){const fc=L.acc==='glasses'?'#4a2a5a':'#14141e';g.strokeStyle=fc;g.lineWidth=LW(2.8);g.fillStyle='rgba(220,240,255,.12)';
    for(const s of [-1,1]){if(L.acc==='glasses')ell(g,s*17,ey+1,14,13);else rrect(g,s*17-15,ey-11,30,23,4);g.fill();g.stroke();}
    g.beginPath();g.moveTo(-4,ey-2);g.quadraticCurveTo(0,ey-6,4,ey-2);g.stroke();}
  if(L.acc==='sportg'){g.beginPath();g.moveTo(-rx-2,ey-8);g.quadraticCurveTo(0,ey-20,rx+2,ey-8);g.lineTo(rx,ey+8);g.quadraticCurveTo(16,ey+16,0,ey+8);g.quadraticCurveTo(-16,ey+16,-rx,ey+8);g.closePath();
    g.fillStyle=lgr(g,-rx,0,rx,0,[[0,'rgba(56,200,240,.95)'],[.5,'rgba(120,120,255,.95)'],[1,'rgba(160,90,255,.95)']]);g.fill();g.strokeStyle='#14141e';g.lineWidth=LW(2.4);g.stroke();
    g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=LW(2.4);g.beginPath();g.moveTo(-24,ey-6);g.lineTo(-12,ey+4);g.stroke();}
  // 앞머리
  const top=-ry-6;const B=[];
  switch(st){
    case 'sports':[[-30,-2],[-18,2],[-6,-6],[6,0],[18,-4],[30,2]].forEach(([dx,dy])=>B.push([dx*.4,top+4,dx,-14+dy,11,dx*.18]));B.push([-rx+2,-26,-rx+5,8,6,-3],[rx-2,-26,rx-5,8,6,3]);break;
    case 'spiky':[[-28,0],[-14,-4],[0,0],[14,-4],[28,0]].forEach(([dx,dy])=>B.push([dx*.3,top+2,dx*1.1,-20+dy,12,dx*.2]));break;
    case 'perm':for(let i=0;i<7;i++)B.push([-rx+8+i*12,top+6,-rx+6+i*12,-16+(i%2)*5,9,i%2?4:-4]);break;
    case 'buzz':case 'mohawk':case 'bowl':case 'bald':break;
    default:B.push([rx-4,top+2,-rx+8,-2,18,-10],[8,top,-10,-10,13,-6],[18,top+2,8,-12,11,-4],[rx-8,top+10,rx-2,-2,10,4]);
      const loc=st==='long'?74:st==='bob'?44:st==='twin'?34:28;B.push([-rx-1,-24,-rx+2,loc,9,-6],[rx+1,-24,rx-2,loc,9,6]);}
  g.fillStyle=lgr(g,0,-ry-46,0,ry+90,[[0,HL],[.22,H1],[.48,H0],[1,HD]]);g.strokeStyle=lnc(H0);g.lineWidth=LW(1.4);
  const F=()=>{g.fill();g.stroke();g.beginPath();};g.beginPath();
  if(st==='bowl'){g.moveTo(-rx-7,12);g.bezierCurveTo(-rx-10,-ry-18,rx+10,-ry-18,rx+7,12);g.lineTo(rx-3,12);g.lineTo(rx-5,-12);for(let x=rx-5,i=0;x>-rx+5;x-=7,i++)g.lineTo(x,-12+(i%2?4:0));g.lineTo(-rx+5,-12);g.lineTo(-rx+3,12);g.closePath();F();}
  if(st==='buzz'){g.moveTo(-rx-1,-10);g.bezierCurveTo(-rx,-ry-12,rx,-ry-12,rx+1,-10);g.bezierCurveTo(rx-6,-ry+6,-rx+6,-ry+6,-rx-1,-10);F();}
  if(st==='mohawk'){for(const dx of [-9,-3,3,9]){clumpP(g,dx,-ry+8,dx*1.4,-ry-34+Math.abs(dx),9,dx*.3);F();}}
  if(st==='bald'){for(const s of [-1,1]){clumpP(g,s*(rx-4),-20,s*(rx+4),6,7,s*3);F();clumpP(g,s*(rx-8),-26,s*(rx+2),-4,6,s*2);F();}
    g.fillStyle='rgba(255,255,255,.45)';ell(g,-12,-ry+4,11,6,-.3);g.fill();}
  for(const b of B){clumpP(g,...b);F();}
  g.strokeStyle=rgba(HD,.55);g.lineWidth=LW(1);for(const b of B){g.beginPath();g.moveTo(b[0],b[1]);g.quadraticCurveTo((b[0]+b[2])/2+b[5]*.5,(b[1]+b[3])/2,b[2]*.85+b[0]*.15,b[3]*.85+b[1]*.15);g.stroke();}
  if(st==='buzz'){g.fillStyle=rgba(H1,.6);const R2=rng(31);for(let i=0;i<90;i++){const a=-Math.PI*R2(),r=R2()*rx;g.fillRect(Math.cos(a)*r,-12+Math.sin(a)*r*.8-8,1.4,1.4);}}
  if(!['buzz','mohawk','bald'].includes(st)){g.strokeStyle=rgba(HL,.8);g.lineWidth=LW(4.5);g.setLineDash([12,5]);g.beginPath();g.ellipse(0,-12,rx+1,ry,0,Math.PI*1.2,Math.PI*1.75);g.stroke();g.setLineDash([]);}
  if(st==='twin'||st==='pony'){g.fillStyle='#ff6aa0';const rb=st==='twin'?[[-rx-6,-18],[rx+6,-18]]:[[rx+4,-ry+8]];for(const [x,y] of rb){for(const s of [-1,1]){g.beginPath();g.moveTo(x,y);g.lineTo(x+s*12,y-8);g.lineTo(x+s*12,y+8);g.closePath();g.fill();}ell(g,x,y,4,4);g.fill();}}
  // 눈썹
  const bt=expr==='fire'||expr==='roar'||expr==='grit'||L.brow==='angry'?'a':expr==='sad'||expr==='shock'?'s':'c';g.strokeStyle=L.beard==='full'||st==='bald'?H1:shade(H0,.7);g.lineWidth=LW(L.wrinkle?4.6:3.4);g.lineCap='round';
  for(const s of [-1,1]){const bx=s*17,by=ey-EH/2-7;g.beginPath();if(bt==='a'){g.moveTo(bx-s*10,by-4);g.lineTo(bx+s*9,by+3);}else if(bt==='s'){g.moveTo(bx-s*10,by+3);g.quadraticCurveTo(bx,by-3,bx+s*9,by-1);}else{g.moveTo(bx-s*10,by);g.quadraticCurveTo(bx,by-4,bx+s*9,by);}g.stroke();}
  headGearV(g,H,'front');
}
// 뒷모습 머리 (등 쪽 시점)
function headBack(g,H){
  const L=H.L,lk=H.lk||1,st=hairLeg(L);const {H0,H1,HD,HL}=hairCols(L);const sk=SKINS[L.skin]||SKINS[0];const rx=HRX,ry=HRY;const LW=v=>v*lk;
  const fill=()=>lgr(g,-rx,-ry-30,rx,ry+120,[[0,HL],[.2,H1],[.5,H0],[1,HD]]);
  g.strokeStyle=lnc(H0);g.lineWidth=LW(1.6);g.lineJoin='round';const F=()=>{g.fill();g.stroke();g.beginPath();};
  const SHORT=['sports','spiky','buzz','mohawk','bald'].includes(st);
  // 목덜미·귀
  if(SHORT||st==='bowl'){g.fillStyle=sk[1];ell(g,0,ry-4,16,10);g.fill();for(const s of [-1,1]){g.fillStyle=sk[0];ell(g,s*(rx+1),6,7,11);g.fill();g.strokeStyle=lnc(sk[1]);g.stroke();}}
  g.fillStyle=fill();g.strokeStyle=lnc(H0);g.beginPath();
  if(st==='bald'){g.fillStyle=lgr(g,-rx,-ry,rx,ry,[[0,mixc(sk[0],'#ffffff',.25)],[.6,sk[0]],[1,sk[1]]]);ell(g,0,-4,rx+1,ry+2);F();g.fillStyle=fill();
    g.moveTo(-rx-3,-6);g.quadraticCurveTo(0,10,rx+3,-6);g.lineTo(rx,22);g.quadraticCurveTo(0,40,-rx,22);g.closePath();F();g.fillStyle='rgba(255,255,255,.4)';ell(g,-10,-ry+8,12,7,-.3);g.fill();}
  else{
    const cr=st==='buzz'||st==='mohawk'?1:6;
    if(st==='mohawk')g.fillStyle=lgr(g,-rx,0,rx,0,[[0,mixc(H0,sk[0],.35)],[1,mixc(HD,sk[1],.4)]]);
    ell(g,0,-6,rx+cr,ry+cr-1);F();g.fillStyle=fill();
    switch(st){
      case 'long':g.moveTo(-rx-6,-4);g.bezierCurveTo(-rx-10,90,-rx-8,170,-rx+4,210);g.lineTo(rx-4,210);g.bezierCurveTo(rx+8,170,rx+10,90,rx+6,-4);g.closePath();F();break;
      case 'bob':g.moveTo(-rx-8,-6);g.bezierCurveTo(-rx-12,30,-rx-6,50,-rx+4,54);g.lineTo(rx-4,54);g.bezierCurveTo(rx+6,50,rx+12,30,rx+8,-6);g.closePath();F();break;
      case 'twin':for(const s of [-1,1]){const bx=s*(rx+1),by=-14;g.moveTo(bx-s*10,by);g.bezierCurveTo(bx+s*30,by+40,bx+s*8,by+120,bx+s*24,by+170);g.bezierCurveTo(bx-s*2,by+130,bx-s*16,by+70,bx-s*16,by+12);g.closePath();F();}break;
      case 'pony':g.moveTo(-12,-14);g.bezierCurveTo(-26,40,-14,100,2,150);g.bezierCurveTo(16,100,24,40,12,-14);g.closePath();F();break;
      case 'perm':for(let a=0;a<22;a++){const t=a/22*Math.PI*2;g.moveTo(Math.cos(t)*(rx+6)+13,-4+Math.sin(t)*(ry+6));g.arc(Math.cos(t)*(rx+6),-4+Math.sin(t)*(ry+6),13,0,Math.PI*2);F();}break;
      case 'spiky':for(let k=0;k<9;k++){const t=-Math.PI*.96+k/8*Math.PI*.92;const len=24+((k*7)%3)*6;clumpP(g,Math.cos(t)*(rx-4),-6+Math.sin(t)*(ry-4),Math.cos(t)*(rx+len),-6+Math.sin(t)*(ry+len),11,(k%2?4:-4));F();}break;
      case 'mohawk':for(let k=0;k<6;k++){const y=-ry-8+k*16;clumpP(g,0,y+10,0,y-20+k*2,8,0);F();}break;
    }
    // 결 · 엔젤링 · 뒷머리 끝 처리
    g.strokeStyle=rgba(HD,.6);g.lineWidth=LW(1.2);for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(i*9,-ry+4);g.quadraticCurveTo(i*11,0,i*10,ry-10);g.stroke();}
    if(!['buzz','mohawk'].includes(st)){g.strokeStyle=rgba(HL,.8);g.lineWidth=LW(4.5);g.setLineDash([12,5]);g.beginPath();g.ellipse(0,-10,rx+2,ry,0,Math.PI*1.15,Math.PI*1.85);g.stroke();g.setLineDash([]);}
    if(st==='sports'||st==='spiky'){g.fillStyle=HD;for(let i=-2;i<=2;i++){g.beginPath();clumpP(g,i*9,ry-12,i*10,ry+2,5,0);g.fill();}}
    if(st==='buzz'){g.fillStyle=rgba(H1,.5);const R2=rng(37);for(let i=0;i<120;i++){const a=R2()*Math.PI*2,r=Math.sqrt(R2())*rx;g.fillRect(Math.cos(a)*r,-6+Math.sin(a)*r,1.6,1.6);}}
  }
  if(st==='twin'||st==='pony'){g.fillStyle='#ff6aa0';const rb=st==='twin'?[[-rx-4,-14],[rx+4,-14]]:[[0,-14]];for(const [x,y] of rb){for(const s of [-1,1]){g.beginPath();g.moveTo(x,y);g.lineTo(x+s*12,y-8);g.lineTo(x+s*12,y+8);g.closePath();g.fill();}ell(g,x,y,4,4);g.fill();}}
  if(['glasses','squareg','sportg'].includes(L.acc)){g.strokeStyle='#14141e';g.lineWidth=LW(L.acc==='sportg'?6:3);g.beginPath();if(L.acc==='sportg'){g.moveTo(-rx-2,6);g.quadraticCurveTo(0,14,rx+2,6);}else{g.moveTo(-rx-2,4);g.lineTo(-rx+4,8);g.moveTo(rx+2,4);g.lineTo(rx-4,8);}g.stroke();}
  headGearV(g,H,'back');
}
// 머리 소품 (정면/뒷면 공용)
function headGearV(g,H,view){
  const L=H.L,u=H.u||{c:'#3a4a8a',c2:'#ffffff'},lk=H.lk||1;const rx=HRX,ry=HRY,top=-ry-6;const LW=v=>v*lk;const ac=accCol(u);const uc=u.c,us=shade(uc,.66),uh=mixc(uc,'#ffffff',.22);
  const band=c=>{g.strokeStyle=c;g.lineWidth=LW(3)+6;g.beginPath();if(view==='front'){g.moveTo(-rx-3,-10);g.quadraticCurveTo(0,-ry-4,rx+3,-10);}else{g.moveTo(-rx-3,-10);g.quadraticCurveTo(0,-2,rx+3,-10);}g.stroke();if(view==='back'){g.fillStyle=c;g.beginPath();g.moveTo(0,-6);g.lineTo(-10,12);g.lineTo(-2,10);g.lineTo(6,16);g.closePath();g.fill();}};
  if(L.acc==='band')band(ac);
  switch(L.gear){
    case 'cap':g.fillStyle=lgr(g,0,top-20,0,-10,[[0,uh],[1,us]]);g.beginPath();g.moveTo(-rx-6,-12);g.bezierCurveTo(-rx-6,top-30,rx+6,top-30,rx+6,-12);g.closePath();g.fill();g.strokeStyle=lnc(uc);g.lineWidth=LW(1.6);g.stroke();
      if(view==='front'){g.fillStyle=shade(uc,.6);ell(g,-10,-12,rx+14,8,-.08);g.fill();}g.fillStyle=ac;ell(g,0,top-6,8,8);g.fill();break;
    case 'sailorhat':g.fillStyle='#ffffff';g.beginPath();g.moveTo(-rx+2,-ry+2);g.quadraticCurveTo(0,top-30,rx-2,-ry+2);g.closePath();g.fill();g.strokeStyle='#7d86a8';g.lineWidth=LW(1.4);g.stroke();g.fillStyle='#2a3a8a';g.fillRect(-rx+2,-ry-2,rx*2-4,8);
      if(view==='back'){g.fillStyle='#2a3a8a';g.beginPath();g.moveTo(-4,-ry+4);g.lineTo(-10,-ry+20);g.lineTo(0,-ry+16);g.lineTo(8,-ry+22);g.lineTo(4,-ry+4);g.fill();}break;
    case 'goggles':g.strokeStyle='#7a4a2a';g.lineWidth=LW(2)+4;g.beginPath();g.moveTo(-rx-3,-20);g.quadraticCurveTo(0,view==='front'?top-6:-10,rx+3,-20);g.stroke();
      if(view==='front')for(const s of [-1,1]){g.fillStyle='#c8a060';ell(g,s*14,top+6,12,10);g.fill();g.fillStyle=lgr(g,0,top-2,0,top+14,[[0,'#bff4ff'],[1,'#3aa0d8']]);ell(g,s*14,top+6,8,7);g.fill();}break;
    case 'flame':band('#e8302a');if(view==='front'){g.fillStyle=lgr(g,0,top-18,0,top+6,[[0,'#ffe24a'],[1,'#ff5a2a']]);g.beginPath();g.moveTo(-10,top+4);g.quadraticCurveTo(-8,top-10,-2,top-18);g.quadraticCurveTo(0,top-6,4,top-14);g.quadraticCurveTo(10,top-4,10,top+4);g.closePath();g.fill();}break;
    case 'antenna':band('#9aa4bd');g.strokeStyle='#9aa4bd';g.lineWidth=LW(1.5)+2;g.beginPath();g.moveTo(20,top+6);g.lineTo(30,top-30);g.stroke();g.fillStyle='#ff5a6a';ell(g,30,top-32,6,6);g.fill();break;
    case 'leaf':{g.save();g.translate(rx-6,top+8);g.rotate(.4);g.fillStyle='#e8402a';g.beginPath();for(let k=0;k<5;k++){const a=-Math.PI/2+(k-2)*.6;g.moveTo(0,0);g.lineTo(Math.cos(a-.2)*8,Math.sin(a-.2)*8);g.lineTo(Math.cos(a)*15,Math.sin(a)*15);g.lineTo(Math.cos(a+.2)*8,Math.sin(a+.2)*8);}g.fill();g.restore();break;}
    case 'shades':for(const s of [-1,1]){g.fillStyle='#14141e';rrect(g,s*15-12,top-2,24,13,5);g.fill();g.fillStyle='rgba(120,140,190,.8)';g.fillRect(s*15-8,top+1,8,2);}g.fillStyle='#14141e';g.fillRect(-4,top+2,8,3);break;
    case 'tangerine':g.fillStyle=rgr(g,-rx+4,top+10,1,10,[[0,'#ffd07a'],[1,'#ff9a1a']]);ell(g,-rx+6,top+12,9,9);g.fill();g.fillStyle='#3aa04a';ell(g,-rx+10,top+3,5,2.4,-.5);g.fill();break;
    case 'phones':g.strokeStyle='#ff7ad8';g.lineWidth=LW(2)+5;g.beginPath();g.moveTo(-rx-4,4);g.bezierCurveTo(-rx-6,top-26,rx+6,top-26,rx+4,4);g.stroke();for(const s of [-1,1]){g.fillStyle='#ff7ad8';rrect(g,s*(rx+4)-8,-6,16,24,6);g.fill();g.fillStyle='#7fe0ff';rrect(g,s*(rx+4)-4,-1,8,14,3);g.fill();}break;
    case 'ribbon':g.fillStyle='#ff6aa0';{const x=view==='front'?rx-10:0,y=top+2;for(const s of [-1,1]){g.beginPath();g.moveTo(x,y);g.lineTo(x+s*16,y-10);g.lineTo(x+s*14,y+12);g.closePath();g.fill();}ell(g,x,y,5,5);g.fill();}break;
    case 'strawhat':g.fillStyle=lgr(g,0,top-30,0,-10,[[0,'#f8e090'],[1,'#d8b450']]);ell(g,0,-ry+2,rx+30,12);g.fill();g.strokeStyle='#a88430';g.lineWidth=LW(1.2);g.stroke();g.beginPath();g.moveTo(-rx+4,-ry+2);g.quadraticCurveTo(0,top-36,rx-4,-ry+2);g.closePath();g.fill();g.fillStyle='#e8402a';g.fillRect(-rx+4,-ry-6,rx*2-8,7);break;
  }
}

/* ===== 팔레트 감축 · 도트화 ===== */
const palCache=new Map();
function charPal(L,u,extra=[]){
  const key=JSON.stringify([L.skin,L.hairC,u.c,u.c2,L.iris,extra]);if(palCache.has(key))return palCache.get(key);
  const sk=SKINS[L.skin]||SKINS[0],hr=HAIRS[L.hairC]||HAIRS[0];
  const base=[sk[0],sk[1],hr[0],hr[1],u.c,u.c2==='#ffffff'?'#e8eef8':u.c2,irisOf(L),'#ee2a44','#c89050','#26306a','#ff5a6a','#2a2a34','#ffd23f','#ff6aa0','#7fe0ff','#9aa4bd','#3aa04a','#ff9a1a','#f0d27a','#7a4a2a','#2a3a8a','#e8402a',...extra];
  const out=['#ffffff','#f4f6ff',INK,'#120a24','#ffd0d8','#ff8a9a'];
  for(const b of base){out.push(shade(b,.5),shade(b,.72),b,mixc(b,'#ffffff',.25),mixc(b,'#ffffff',.5));}
  const rgb=[...new Set(out)].map(h=>{const n=parseInt(h.slice(1),16);return [n>>16,(n>>8)&255,n&255];});palCache.set(key,rgb);return rgb;}
function pixelize(src,w,h,pal,opt={}){
  // 2단계 축소 (품질) → 알파 임계 → 팔레트 스냅 → 실루엣 외곽선
  let cur=src;while(cur.width/2>=w*1.6){const [c2,g2]=cvs(Math.round(cur.width/2),Math.round(cur.height/2));g2.imageSmoothingEnabled=true;g2.imageSmoothingQuality='high';g2.drawImage(cur,0,0,c2.width,c2.height);cur=c2;}
  const [c,g]=cvs(w,h);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(cur,0,0,w,h);
  const im=g.getImageData(0,0,w,h),d=im.data;const memo=new Map();const at=opt.alpha||100;
  for(let i=0;i<d.length;i+=4){if(d[i+3]<at){d[i+3]=0;continue;}const r=d[i],gg=d[i+1],b=d[i+2];const k=((r>>2)<<12)|((gg>>2)<<6)|(b>>2);let p=memo.get(k);
    if(!p){let best=0,bd=1e9;for(let j=0;j<pal.length;j++){const q=pal[j];const dr=r-q[0],dg=gg-q[1],db=b-q[2];const dd=dr*dr*.3+dg*dg*.59+db*db*.11;if(dd<bd){bd=dd;best=j;}}p=pal[best];memo.set(k,p);}
    d[i]=p[0];d[i+1]=p[1];d[i+2]=p[2];d[i+3]=255;}
  if(opt.outline!==false){const o=new Uint8ClampedArray(d);const A=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&d[(y*w+x)*4+3]>0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i+3])continue;let n=-1;for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]])if(A(x+dx,y+dy)){n=((y+dy)*w+x+dx)*4;break;}
      if(n>=0){o[i]=d[n]*.32+8;o[i+1]=d[n+1]*.28+4;o[i+2]=d[n+2]*.36+18;o[i+3]=255;}}
    im.data.set(o);}
  g.putImageData(im,0,0);return c;}

/* ===== 카드용 상반신 (240×336) ===== */
function illChar(g,P){
  const L=P.look,u=P.uni,sk=SKINS[L.skin]||SKINS[0];const st=hairLeg(L);
  const body=L.body||'std';const SW={kid:98,slim:100,std:114,muscle:136,big:148,elder:104}[body]||114;const kid=body==='kid';
  const cx=118,hcx=114,hcy=kid?110:114,hs=kid?1.13:1,ry=HRY*hs;
  const uc=u.c,ua=u.c2,us=shade(uc,.66),uh=mixc(uc,'#ffffff',.22);const ln=lnc;
  const labels=[];const H={L,u,expr:P.expr||'fire',lk:1};
  const armW=body==='muscle'||body==='big'?28:kid?20:23;
  const ty=hcy+ry+16,tL=cx-SW/2,tR=cx+SW/2;
  g.save();g.translate(hcx,hcy);g.scale(hs,hs);hairBehind(g,H);g.restore();
  const torso=()=>{g.beginPath();g.moveTo(tL,ty+34);g.quadraticCurveTo(tL+2,ty+2,cx-26,ty-6);g.lineTo(cx+26,ty-6);g.quadraticCurveTo(tR-2,ty+2,tR,ty+34);g.lineTo(tR-8,IL_H+20);g.lineTo(tL+8,IL_H+20);g.closePath();};
  torso();g.fillStyle=lgr(g,tL,0,tR,0,[[0,uh],[.32,uc],[.7,uc],[1,us]]);g.fill();
  g.save();torso();g.clip();shirtPattern(g,u,tL,tR,cx,ty,IL_H+20,1);
  g.strokeStyle='rgba(0,0,20,.22)';g.lineWidth=3;g.lineCap='round';
  for(const [a,b,c,d,e,f] of [[cx-SW*.32,ty+26,cx-SW*.2,ty+70,cx-SW*.12,ty+130],[cx+SW*.3,ty+20,cx+SW*.22,ty+80,cx+SW*.26,ty+140],[cx-10,ty+90,cx+4,ty+110,cx+2,ty+150]]){g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(c,d,e,f);g.stroke();}
  g.fillStyle=lgr(g,0,ty,0,ty+40,[[0,'rgba(0,0,30,.32)'],[1,'rgba(0,0,30,0)']]);g.fillRect(cx-30,ty-6,60,40);g.restore();
  torso();g.strokeStyle=ln(uc);g.lineWidth=2;g.stroke();
  if(!['sailor','tie','coat','dobok'].includes(u.pat)){g.strokeStyle=ua;g.lineWidth=6;g.beginPath();g.moveTo(cx-26,ty-4);g.quadraticCurveTo(cx,ty+18,cx+26,ty-4);g.stroke();}
  g.fillStyle=ua===uc?'#ffffff':ua;ell(g,cx-SW*.26,ty+40,10,10);g.fill();g.strokeStyle=ln(uc);g.lineWidth=1.5;g.stroke();
  if(u.sp){g.fillStyle='#ffffff';rrect(g,cx+SW*.08,ty+30,46,17,3);g.fill();g.strokeStyle=ln(uc);g.lineWidth=1.2;g.stroke();labels.push({x:cx+SW*.08+23,y:ty+38,t:String(u.sp).slice(0,5)});}
  g.fillStyle=lgr(g,0,hcy+ry-16,0,ty+6,[[0,shade(sk[1],.8)],[.5,sk[1]],[1,sk[0]]]);g.beginPath();g.moveTo(hcx-15,hcy+ry-18);g.lineTo(hcx-16,ty+4);g.quadraticCurveTo(hcx,ty+12,hcx+16,ty+4);g.lineTo(hcx+15,hcy+ry-18);g.closePath();g.fill();
  // 왼팔 (가드)
  const S1=[tL+16,ty+16],E1=[tL-8,ty+76],A1=[cx-34,ty+100];
  limb(g,S1[0],S1[1],E1[0],E1[1],armW+2,sk[1]);limb(g,E1[0],E1[1],A1[0],A1[1],armW-2,sk[0]);limb(g,E1[0]+3,E1[1]+3,A1[0]+3,A1[1]+3,4,rgba(sk[1],.7));
  limb(g,S1[0],S1[1],(S1[0]+E1[0])/2+2,(S1[1]+E1[1])/2,armW+10,uc);
  g.fillStyle=sk[0];ell(g,A1[0],A1[1],13,12,.4);g.fill();g.strokeStyle=ln(sk[1]);g.lineWidth=1.4;g.stroke();
  if(L.acc==='wrist')limb(g,A1[0]+6,A1[1]-12,A1[0]+12,A1[1]-20,10,accCol(u));
  g.save();g.translate(hcx,hcy);g.scale(hs,hs);headFront(g,H);g.restore();
  // 라켓 팔
  const rr=Math.min(tR,178);const S2=[rr-16,ty+16],E2=[rr+18,ty-18],A2=[rr+12,ty-76];
  limb(g,S2[0],S2[1],E2[0],E2[1],armW+2,sk[1]);limb(g,E2[0],E2[1],A2[0],A2[1],armW-2,sk[0]);limb(g,E2[0]-3,E2[1],A2[0]-3,A2[1],4,rgba('#ffffff',.25));
  limb(g,S2[0],S2[1],(S2[0]+E2[0])/2,(S2[1]+E2[1])/2+2,armW+10,uc);
  if(L.acc==='wrist')limb(g,A2[0]+1,A2[1]+16,A2[0]+3,A2[1]+8,armW,accCol(u));
  const ang=.3;const bl=[A2[0]+Math.sin(ang)*48,A2[1]-Math.cos(ang)*48];
  g.save();g.translate(A2[0],A2[1]);g.rotate(ang);g.fillStyle=lgr(g,-6,0,6,0,[[0,'#8a5a2a'],[.5,'#f0c080'],[1,'#8a5a2a']]);g.fillRect(-6,-26,12,34);g.restore();
  ell(g,bl[0],bl[1],27,31,ang);g.fillStyle='#c89050';g.fill();g.strokeStyle='#6a4018';g.lineWidth=1.6;g.stroke();
  const rub=P.rubber||'inv';ell(g,bl[0],bl[1],24,28,ang);g.fillStyle=lgr(g,bl[0]-20,bl[1]-26,bl[0]+20,bl[1]+26,[[0,'#ff6a7a'],[.5,'#e8203a'],[1,'#9a0a22']]);g.fill();
  if(rub!=='inv'){g.save();ell(g,bl[0],bl[1],24,28,ang);g.clip();g.fillStyle=rub==='long'?'rgba(255,200,210,.7)':'rgba(255,170,180,.5)';const sp=rub==='long'?5:4;for(let y=-30;y<30;y+=sp)for(let x=-26;x<26;x+=sp){g.beginPath();g.arc(bl[0]+x+((y/sp)%2)*sp/2,bl[1]+y,rub==='long'?1.6:1,0,7);g.fill();}g.restore();}
  g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=3;g.beginPath();g.ellipse(bl[0],bl[1],18,22,ang,Math.PI*1.1,Math.PI*1.5);g.stroke();
  g.fillStyle=sk[0];ell(g,A2[0],A2[1]+2,12,13,ang);g.fill();g.strokeStyle=ln(sk[1]);g.lineWidth=1.4;g.stroke();
  const col=STYLE_COL[P.style]||'#ffd23f';const ball=[64,44];
  g.lineCap='round';for(const [w,al] of [[12,.18],[6,.4],[2.4,.9]]){g.strokeStyle=rgba(w<3?'#ffffff':col,al);g.lineWidth=w;g.beginPath();g.moveTo(bl[0]-24,bl[1]-6);g.quadraticCurveTo(120,4,ball[0]+10,ball[1]+2);g.stroke();}
  g.fillStyle=rgr(g,ball[0]-3,ball[1]-3,1,10,[[0,'#ffffff'],[.7,'#f4f0e8'],[1,'#c8c0b0']]);ell(g,ball[0],ball[1],9,9);g.fill();g.strokeStyle='#5a5060';g.lineWidth=1.2;g.stroke();
  return labels;
}
// 셔츠 무늬 (카드·스프라이트 공용, s=크기 배율)
function shirtPattern(g,u,tL,tR,cx,ty,bot,s){
  const ua=u.c2,SW=tR-tL;const R=rng(7+u.c.length);
  switch(u.pat){
    case 'stripe':g.fillStyle=ua;for(let y=ty+18*s;y<bot;y+=28*s)g.fillRect(tL,y,SW,10*s);break;
    case 'check':g.fillStyle=rgba(ua,.6);for(let y=ty;y<bot;y+=18*s)for(let x=tL;x<tR;x+=18*s)if((Math.round((x-tL)/(18*s))+Math.round((y-ty)/(18*s)))%2===0)g.fillRect(x,y,18*s,18*s);break;
    case 'dot':g.fillStyle=ua;for(let y=ty+14*s;y<bot;y+=20*s)for(let x=tL+8*s;x<tR;x+=20*s){ell(g,x,y,4*s,4*s);g.fill();}break;
    case 'hawaii':for(let i=0;i<14;i++){const x=tL+R()*SW,y=ty+20*s+R()*150*s;g.fillStyle=i%2?ua:'#ffe24a';for(let p=0;p<5;p++){const a=p/5*Math.PI*2;ell(g,x+Math.cos(a)*6*s,y+Math.sin(a)*6*s,5*s,5*s);g.fill();}g.fillStyle='#ff7a2a';ell(g,x,y,3*s,3*s);g.fill();}break;
    case 'flame':g.fillStyle=lgr(g,0,bot-110*s,0,bot,[[0,'#ffe24a'],[.5,'#ff8a2a'],[1,'#e8302a']]);g.beginPath();g.moveTo(tL,bot);for(let x=tL;x<=tR;x+=14*s){g.lineTo(x+7*s,bot-80*s-((x*7)%30)*s);g.lineTo(x+14*s,bot-48*s);}g.lineTo(tR,bot);g.fill();break;
    case 'sailorB':g.fillStyle='#ffffff';g.fillRect(cx-34*s,ty-6*s,68*s,52*s);g.fillStyle=ua;g.fillRect(cx-30*s,ty+34*s,60*s,5*s);g.fillRect(cx-30*s,ty-6*s,5*s,44*s);g.fillRect(cx+25*s,ty-6*s,5*s,44*s);break;
    case 'sailor':g.fillStyle='#ffffff';g.beginPath();g.moveTo(cx-40*s,ty-6*s);g.lineTo(cx+40*s,ty-6*s);g.lineTo(cx+44*s,ty+30*s);g.lineTo(cx,ty+70*s);g.lineTo(cx-44*s,ty+30*s);g.closePath();g.fill();g.strokeStyle=ua;g.lineWidth=4*s;g.beginPath();g.moveTo(cx-36*s,ty+26*s);g.lineTo(cx,ty+60*s);g.lineTo(cx+36*s,ty+26*s);g.stroke();g.fillStyle='#ff4a5a';g.beginPath();g.moveTo(cx-10*s,ty+58*s);g.lineTo(cx+10*s,ty+58*s);g.lineTo(cx+4*s,ty+90*s);g.lineTo(cx-4*s,ty+90*s);g.fill();break;
    case 'tie':g.fillStyle='#ffffff';g.beginPath();g.moveTo(cx-22*s,ty-6*s);g.lineTo(cx+22*s,ty-6*s);g.lineTo(cx,ty+50*s);g.closePath();g.fill();g.fillStyle='#ff4a6a';g.beginPath();g.moveTo(cx-6*s,ty+2*s);g.lineTo(cx+6*s,ty+2*s);g.lineTo(cx+9*s,ty+90*s);g.lineTo(cx,ty+100*s);g.lineTo(cx-9*s,ty+90*s);g.closePath();g.fill();break;
    case 'coat':g.fillStyle='#f4f6ff';g.fillRect(tL,ty-10*s,30*s,400*s);g.fillRect(tR-30*s,ty-10*s,30*s,400*s);g.fillStyle='#c8ccd8';g.fillRect(tL+28*s,ty,3*s,400*s);g.fillRect(tR-31*s,ty,3*s,400*s);break;
    case 'dobok':g.fillStyle='#f4f6ff';g.fillRect(tL,ty-10*s,SW,400*s);g.strokeStyle=ua;g.lineWidth=9*s;g.beginPath();g.moveTo(cx-34*s,ty-4*s);g.lineTo(cx+10*s,ty+80*s);g.moveTo(cx+34*s,ty-4*s);g.lineTo(cx-4*s,ty+70*s);g.stroke();break;
    case 'v':g.strokeStyle=ua;g.lineWidth=8*s;for(let k=0;k<2;k++){g.beginPath();g.moveTo(tL,ty+10*s+k*22*s);g.lineTo(cx,ty+60*s+k*22*s);g.lineTo(tR,ty+10*s+k*22*s);g.stroke();}break;
    case 'side':g.fillStyle=ua;g.fillRect(tL+10*s,ty,8*s,400*s);g.fillRect(tR-18*s,ty,8*s,400*s);break;
    case 'wave':g.strokeStyle=ua;g.lineWidth=8*s;g.beginPath();for(let x=tL;x<=tR;x+=4*s)g.lineTo(x,ty+70*s+Math.sin(x/(9*s))*6*s);g.stroke();break;
  }
}

/* ===== 도트 배경 (타이틀 레퍼런스: 보라 하늘 · 픽셀 구름 · 하트 버스트) ===== */
function pixHeart(g,cx,cy,sz,col){g.fillStyle=col;for(let y=-sz;y<=sz;y++)for(let x=-sz;x<=sz;x++){const X=x/sz*1.25,Y=-(y/sz)*1.25+.25;if((X*X+Y*Y-1)**3-X*X*Y*Y*Y<=0)g.fillRect(cx+x,cy+y,1,1);}}
function pixCloud(g,x,y,w,c1,c2){g.fillStyle=c1;g.fillRect(x+2,y,w-4,2);g.fillRect(x,y+2,w,3);g.fillRect(x+w*.3,y-2,w*.4,2);g.fillStyle=c2;g.fillRect(x,y+5,w,1);}
function pixBG(g,W,H,tint,seed=1){
  const R=rng(seed);const b=['#2a1a6a','#3a2290','#4a2ab0','#5a34c0','#6a40c8'].map(c=>tint?mixc(c,tint,.28):c);
  for(let y=0;y<H;y++){const t=y/H*(b.length-1);const i=Math.min(b.length-2,Math.floor(t));g.fillStyle=(t-i)>((y%2)?.6:.4)?b[i+1]:b[i];g.fillRect(0,y,W,1);}
  for(let i=0;i<5;i++)pixCloud(g,Math.round(R()*W*.9),Math.round(8+R()*H*.4),Math.round(10+R()*14),'#c8b8ff','#9a86e8');
  for(let x=0;x<W;){const w=4+Math.floor(R()*8),h=Math.round(H*.1+R()*H*.14);g.fillStyle='#7a5ad8';g.fillRect(x,H-h,w,h);g.fillStyle='#8a6ae8';g.fillRect(x,H-h,w,1);x+=w;}
}

/* ===== 도트 카드 (120×168) ===== */
const TALENT_STARS={S:5,A:4,B:3,C:2,ACE:4};
const RARE={S:['#fff6c0','#ffd23f','#b87a08'],A:['#ffffff','#c8d8ff','#6a7ab0'],B:['#d8f4ff','#7fd3f7','#2a7ab0'],C:['#f6dcc0','#c08a5a','#6a3a1a'],ACE:['#ffd8e4','#ff5a7a','#9a1a3a']};
const CW=120,CH2=168;
function pixelCard(info){
  const img=info.pid!=null?getPImg(info.pid):null;
  const key=JSON.stringify([info.look,info.uni,info.name,info.style,info.hand,info.lv,info.talent,info.expr,info.team,info.rubber,img?info.pid:'']);
  let c0=illCache.get(key);if(c0)return c0;
  const u=info.uni,col=STYLE_COL[info.style]||'#ffd23f';const [c,g]=cvs(CW,CH2);
  pixBG(g,CW,CH2,u.c,(info.name||'x').length*7+3);
  const hc=mixc('#5ee8c8',u.c,.22);for(const [s,k] of [[46,.0],[38,.25],[30,.5],[22,.75]])pixHeart(g,60,74,s,mixc(hc,'#ffffff',k));
  if(img){const sc=Math.max(CW/img.width,CH2/img.height);g.imageSmoothingEnabled=true;g.drawImage(img,(CW-img.width*sc)/2,(CH2-img.height*sc)/2,img.width*sc,img.height*sc);}
  else{const [cc,cg]=cvs(IL_W,IL_H);cg.save();const mir=info.hand!=='L';if(mir){cg.translate(IL_W,0);cg.scale(-1,1);}cg.translate(120,220);cg.rotate(-.06);cg.translate(-120,-220);
    const labels=illChar(cg,{look:info.look,uni:u,expr:info.expr,style:info.style,rubber:info.rubber});cg.restore();
    const px=pixelize(cc,CW,CH2,charPal(info.look,u));g.drawImage(px,0,0);
    for(const lb of labels){const x=Math.round((mir?IL_W-lb.x:lb.x)/2),y=Math.round(lb.y/2);drawText3(g,lb.t,x,y-2,shade(u.c,.6),1,'center');}}
  // 프레임
  const rare=RARE[info.talent]||RARE.B;
  g.fillStyle='rgba(8,4,30,.82)';g.fillRect(0,CH2-34,CW,34);g.fillStyle=col;g.fillRect(4,CH2-35,40,2);
  g.fillStyle=rare[2];g.fillRect(0,0,CW,2);g.fillRect(0,CH2-2,CW,2);g.fillRect(0,0,2,CH2);g.fillRect(CW-2,0,2,CH2);
  g.fillStyle=rare[1];g.fillRect(2,2,CW-4,1);g.fillRect(2,CH2-3,CW-4,1);g.fillRect(2,2,1,CH2-4);g.fillRect(CW-3,2,1,CH2-4);
  const ns=TALENT_STARS[info.talent]||3;for(let i=0;i<ns;i++){const x=6+i*8,y=6;g.fillStyle='#5a2a08';g.fillRect(x+1,y-1,3,7);g.fillRect(x-1,y+1,7,3);g.fillStyle='#ffd23f';g.fillRect(x+2,y,1,5);g.fillRect(x,y+2,5,1);g.fillRect(x+1,y+1,3,3);g.fillStyle='#fff6c0';g.fillRect(x+2,y+1,1,1);}
  g.fillStyle='#120a24';g.fillRect(CW-30,4,26,9);g.fillStyle=col;g.fillRect(CW-29,5,24,7);drawText3(g,(STYLE_CODE[info.style]||'').slice(0,5),CW-17,6,'#120a24',1,'center');
  g.font='bold 11px Galmuri11, "Do Hyeon", sans-serif';g.textBaseline='alphabetic';g.fillStyle='#05031a';g.fillText(info.name||'',6,CH2-18);g.fillStyle='#ffffff';g.fillText(info.name||'',5,CH2-19);
  g.font='9px Galmuri11, sans-serif';g.fillStyle='#dfe6ff';g.fillText(`${info.lv?'Lv.'+info.lv:'ACE'} · ${(STYLES[info.style]||{}).ko||''}`,5,CH2-7);
  drawText3(g,(info.team||'').slice(0,9),CW-5,CH2-28,mixc(u.c2==='#ffffff'?'#bff4ff':u.c2,'#ffffff',.3),1,'right');
  illCache.set(key,c);if(illCache.size>60)illCache.delete(illCache.keys().next().value);return c;
}
const cardInfoP=(p,expr='fire')=>({pid:p.id,look:p.look,uni:uniMe(),name:p.name,style:p.style,hand:p.hand,lv:p.lv,talent:p.talent,expr,team:CITY[S.city].en,rubber:p.rubber,grip:p.grip,arch:p.arch||(p.custom?'연습생':TRAITS[p.trait]?.ko),trait:p.trait,ace:p.ace?p.name:null,custom:!!p.custom,city:S.city});
const cardInfoAce=(ace,oi,expr='fire')=>({look:ace.look,uni:clubUni(oi),name:ace.name,style:ace.style,hand:ace.hand,lv:0,talent:ace.rival?(ace.talent||'B'):'ACE',expr,team:clubCity(oi).en,rubber:ace.rubber,grip:ace.grip,arch:ace.arch||(TRAITS[ace.trait]||{}).ko,trait:ace.trait,ace:ace.rival?null:ace.name,pid:ace.rival?ace.id:null,city:clubCity(oi).k});
const cardInfoCity=(k,expr='fire')=>{const c=CITY[k],a=c.ace;return {look:a.look,uni:{c:c.c,c2:c.c2,pat:c.pat},name:a.name,style:a.style,hand:a.hand,lv:0,talent:a.talent,expr,team:c.en,rubber:a.rubber,grip:a.grip,arch:a.arch,trait:a.trait,ace:a.name,city:k};};
const cardHTML=(info,cls='')=>`<canvas class="card ${cls}" width="360" height="504" data-card="${esc(JSON.stringify(info))}" role="img" aria-label="${esc(info.name)} 카드"></canvas>`;

/* ===== 도트 초상화 (64px · 상반신) ===== */
const pixPorCache=new Map();
function pixPortrait(look,uni,expr='normal',N=64,vs=false){
  const key=JSON.stringify([look,uni,expr,N,vs]);if(pixPorCache.has(key))return pixPorCache.get(key);
  const [v,g]=cvs(256,256);const sk=SKINS[look.skin]||SKINS[0];const hs=look.body==='kid'?1.12:1,sc=1.55*hs;const H={L:look,u:uni,expr,lk:1.5};
  const bw={kid:150,slim:156,std:176,muscle:206,big:218,elder:160}[look.body]||176;
  g.save();g.translate(128,112);g.scale(sc,sc);hairBehind(g,H);g.restore();
  g.fillStyle=lgr(g,128-bw/2,0,128+bw/2,0,[[0,mixc(uni.c,'#ffffff',.22)],[.4,uni.c],[1,shade(uni.c,.66)]]);g.beginPath();g.moveTo(128-bw/2,256);g.quadraticCurveTo(128-bw/2+6,200,128-30,192);g.lineTo(128+30,192);g.quadraticCurveTo(128+bw/2-6,200,128+bw/2,256);g.closePath();g.fill();
  g.save();g.clip();shirtPattern(g,uni,128-bw/2,128+bw/2,128,196,256,1.3);g.restore();
  if(!['sailor','tie','coat','dobok'].includes(uni.pat)){g.strokeStyle=uni.c2;g.lineWidth=10;g.beginPath();g.moveTo(98,194);g.quadraticCurveTo(128,222,158,194);g.stroke();}
  g.fillStyle=lgr(g,0,150,0,200,[[0,shade(sk[1],.8)],[1,sk[0]]]);g.fillRect(104,150,48,44);
  g.save();g.translate(128,112);g.scale(sc,sc);headFront(g,H);g.restore();
  if(vs){const hx=212,hy=176;g.lineCap='round';const OC='#120a24';const fin=(x0,y0,x1,y1,w)=>{g.strokeStyle=OC;g.lineWidth=w+5;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.strokeStyle=sk[0];g.lineWidth=w;g.stroke();};
    fin(hx+18,hy+60,hx+6,hy+18,22);fin(hx-2,hy+12,hx-12,hy-30,10);fin(hx+10,hy+10,hx+16,hy-32,10);g.fillStyle=sk[0];ell(g,hx+2,hy+20,16,15);g.fill();g.strokeStyle=OC;g.lineWidth=3;g.stroke();
    g.strokeStyle=sk[1];g.lineWidth=3;g.beginPath();g.moveTo(hx-8,hy+18);g.lineTo(hx+8,hy+16);g.stroke();}
  const px=pixelize(v,N,N,charPal(look,uni));pixPorCache.set(key,px);if(pixPorCache.size>120)pixPorCache.delete(pixPorCache.keys().next().value);return px;}

/* ===== 이미지 슬롯 (선수별 사용자 일러스트) ===== */
const IMGS=new Map();
const imgKeyOf=pid=>'pm.img.'+pid;
function getPImg(pid,onload){let e=IMGS.get(pid);if(e){if(!e.ok&&onload&&!e.none)e.cbs.push(onload);return e.ok?e.img:null;}
  let d=null;try{d=localStorage.getItem(imgKeyOf(pid));}catch(_){}
  if(!d){IMGS.set(pid,{ok:false,none:true,cbs:[]});return null;}
  const img=new Image();e={img,ok:false,cbs:onload?[onload]:[]};IMGS.set(pid,e);img.onload=()=>{e.ok=true;illCache.clear();if(typeof artCache!=='undefined')artCache.clear();if(typeof PX_CACHE!=='undefined')PX_CACHE.clear();e.cbs.forEach(f=>f());e.cbs=[];};img.src=d;return null;}
function hasPImg(pid){try{return !!localStorage.getItem(imgKeyOf(pid));}catch(_){return false;}}
function setPImg(pid,file,done){const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const W2=240,H2=336;const [c,g]=cvs(W2,H2);const sc=Math.max(W2/im.width,H2/im.height);g.drawImage(im,(W2-im.width*sc)/2,(H2-im.height*sc)/2,im.width*sc,im.height*sc);
    let ok=true;try{localStorage.setItem(imgKeyOf(pid),c.toDataURL('image/jpeg',.85));}catch(_){ok=false;}IMGS.delete(pid);illCache.clear();if(typeof artCache!=='undefined')artCache.clear();if(typeof PX_CACHE!=='undefined')PX_CACHE.clear();done(ok);};im.onerror=()=>done(false);im.src=fr.result;};fr.readAsDataURL(file);}
function clearPImg(pid){try{localStorage.removeItem(imgKeyOf(pid));}catch(_){}IMGS.delete(pid);illCache.clear();if(typeof artCache!=='undefined')artCache.clear();if(typeof PX_CACHE!=='undefined')PX_CACHE.clear();}

/* ================= 리그 스프라이트 엔진 (4~5등신 · 관절 키프레임 → 벡터 → 도트) =================
   단위: 발 중심 원점 · 위쪽 음수 · 표준 체형 키 ≈ 94 · 정준좌표 +x = 라켓 쪽 */
const RIG_BODY={
  std:{L:42,T:28,sh:12.5,wa:9.5,hip:5.2,ua:15,fa:14,arm:3.9,leg:5.2,head:1},
  slim:{L:45,T:29,sh:11.5,wa:8.5,hip:4.8,ua:16,fa:15,arm:3.5,leg:4.8,head:1},
  muscle:{L:42,T:29,sh:16.5,wa:10,hip:5.8,ua:15,fa:14,arm:5.9,leg:6.4,head:.95},
  big:{L:36,T:32,sh:17.5,wa:16.5,hip:7.6,ua:14,fa:13,arm:6.6,leg:7.8,head:.9,belly:4.5},
  kid:{L:33,T:22,sh:10,wa:8,hip:4.4,ua:12,fa:11.5,arm:3.3,leg:4.4,head:1.12},
  elder:{L:40,T:27,sh:11.5,wa:10,hip:5,ua:15,fa:14,arm:3.4,leg:4.6,head:1,stoop:3},
};
const RFPS=16;
const RDY2={c:8,w:13,hd:1.5,R:[5,10,9,17],L:[-5,10,-8,17],p:[.45,-1]};
const PREP={c:6,w:12,hd:1,R:[6,8,10,13],L:[-4,5,-4,1],p:[.6,-.6]};
const TOSS={c:4,w:12,hd:0,R:[6,6,10,10],L:[-3,-8,-2,-20],p:[.6,-.6]};
const RIG_ANIM={
  idle:{loop:1,k:[[0,RDY2],[.5,{...RDY2,c:10,sq:.1,R:[5,11,9,18],L:[-5,11,-8,18]}],[1,RDY2]]},
  run:{loop:1,k:[[0,{...RDY2,w:16,step:1}],[.12,{...RDY2,w:10,j:2,c:7,sq:-.15}],[.24,{...RDY2,w:16,step:1}]]},
  fh:{k:[[0,RDY2],[.07,{c:12,w:15,hd:1.5,lean:3,tw:.6,R:[8,10,16,18],L:[-6,4,-11,2],p:[1,.5],e:'fire',sq:.3}],[.17,{c:9,w:14,lean:1,R:[9,4,15,6],L:[-6,6,-9,6],p:[.8,-.8],e:'fire',hit:1}],[.3,{c:6,w:14,lean:-3,tw:-.5,R:[2,-6,-5,-15],L:[-6,8,-6,14],p:[-.8,-1],e:'fire',sq:-.2}],[.5,RDY2]]},
  bh:{k:[[0,RDY2],[.07,{c:12,w:14,hd:1.5,lean:-3,tw:-.5,R:[1,8,-9,11],L:[-6,8,-10,12],p:[-1,.1],bf:1,rb:1,e:'fire',sq:.3}],[.16,{c:9,w:14,R:[4,7,4,6],L:[-6,9,-8,15],p:[0,-1],bf:1,rb:1,e:'fire',hit:1}],[.27,{c:9,w:14,lean:2,R:[7,2,13,-6],L:[-6,9,-8,15],p:[.6,-1],bf:1}],[.45,{...RDY2,bf:1}]]},
  cut:{k:[[0,RDY2],[.1,{c:7,w:14,R:[7,-1,12,-9],L:[-6,8,-9,12],p:[.8,-.6]}],[.22,{c:12,w:15,R:[8,8,13,13],L:[-6,8,-9,12],p:[1,.5],e:'fire',hit:1,sq:.3}],[.34,{c:13,w:15,hd:2,R:[5,13,3,22],L:[-6,8,-9,13],p:[.2,1]}],[.52,RDY2]]},
  block:{k:[[0,RDY2],[.06,{...RDY2,R:[6,7,10,4],p:[.2,-1],e:'fire',hit:1}],[.28,RDY2]]},
  bblock:{k:[[0,RDY2],[.06,{...RDY2,R:[2,7,-5,5],p:[-.2,-1],bf:1,rb:1,e:'fire'}],[.28,{...RDY2,bf:1}]]},
  smash:{k:[[0,RDY2],[.1,{c:15,w:15,tw:-.5,R:[4,-4,2,-14],L:[-5,-4,-7,-13],p:[-.2,-1],e:'fire',sq:.6}],[.2,{j:9,c:2,w:10,R:[4,-11,4,-22],L:[-6,-2,-9,6],p:[0,-1],e:'roar',st:1,sq:-.7}],[.3,{j:6,c:4,w:12,lean:3,tw:.4,R:[9,0,14,8],L:[-6,4,-8,10],p:[1,1],e:'roar',hit:1}],[.42,{c:15,w:17,R:[3,9,-4,17],L:[-6,9,-8,15],p:[-1,1],sq:.9,land:1,e:'fire'}],[.62,{...RDY2,sq:.2}],[.72,RDY2]]},
  win:{loop:1,k:[[0,{c:5,w:9,R:[3,-9,4,-20],L:[-3,-9,-4,-20],p:[0,-1],e:'win',sq:.4}],[.14,{j:7,c:0,w:8,R:[4,-9,6,-21],L:[-4,-9,-6,-21],p:[0,-1],e:'win',st:1,sq:-.5}],[.3,{j:3,c:1,w:9,R:[4,-9,6,-21],L:[-4,-9,-6,-21],p:[0,-1],e:'win'}],[.42,{c:6,w:9,R:[3,-9,4,-20],L:[-3,-9,-4,-20],p:[0,-1],e:'win',sq:.4,land:1}],[.6,{c:5,w:9,R:[3,-9,4,-20],L:[-3,-9,-4,-20],p:[0,-1],e:'win'}]]},
  stomp:{loop:1,k:[[0,{c:5,w:13,R:[9,3,18,8],L:[-9,3,-18,8],p:[1,.6],e:'roar'}],[.2,{c:1,w:9,fL:[3,-13],lean:-2,R:[6,-8,10,-18],L:[-9,0,-16,-4],p:[.4,-1],e:'roar',sq:-.3}],[.34,{c:13,w:16,R:[9,4,18,9],L:[-9,4,-18,9],p:[1,.6],e:'roar',sq:.9,stomp:1,hit:1}],[.62,{c:6,w:14,R:[9,1,18,4],L:[-9,1,-18,4],p:[1,.3],e:'roar',st:1}],[1,{c:5,w:13,R:[9,3,18,8],L:[-9,3,-18,8],p:[1,.6],e:'roar'}]]},
  hop:{loop:1,k:[[0,{c:9,w:10,R:[3,-9,4,-20],L:[-3,-9,-4,-20],p:[0,-1],e:'win',sq:.5}],[.12,{j:11,c:0,w:7,R:[4,-10,6,-22],L:[-4,-10,-6,-22],p:[0,-1],e:'win',sq:-.6}],[.26,{j:5,c:1,w:8,R:[4,-10,6,-22],L:[-4,-10,-6,-22],p:[0,-1],e:'win'}],[.36,{c:9,w:10,R:[3,-9,4,-20],L:[-3,-9,-4,-20],p:[0,-1],e:'win',sq:.5,land:1}],[.44,{c:9,w:10,R:[3,-9,4,-20],L:[-3,-9,-4,-20],p:[0,-1],e:'win',sq:.5}]]},
  bow:{loop:1,k:[[0,{c:2,w:9,R:[3,9,1,15],L:[-3,9,-1,15],p:[0,1],e:'win'}],[.45,{c:4,w:9,hd:6,lean:2,R:[3,10,1,16],L:[-3,10,-1,16],p:[0,1],e:'win'}],[1,{c:4,w:9,hd:6,lean:2,R:[3,10,1,16],L:[-3,10,-1,16],p:[0,1],e:'win'}],[1.45,{c:2,w:9,R:[3,9,1,15],L:[-3,9,-1,15],p:[0,1],e:'win'}],[1.9,{c:2,w:9,R:[3,9,1,15],L:[-3,9,-1,15],p:[0,1],e:'win'}]]},
  lose:{loop:1,k:[[0,{c:5,w:9,hd:4,R:[2,11,2,23],L:[-2,11,-2,23],p:[0,1],e:'sad'}],[.8,{c:7,w:9,hd:5,lean:1,R:[3,11,3,24],L:[-2,11,-1,24],p:[0,1],e:'sad'}],[1.6,{c:5,w:9,hd:4,R:[2,11,2,23],L:[-2,11,-2,23],p:[0,1],e:'sad'}]]},
  fist:{loop:1,k:[[0,{c:4,w:11,R:[6,0,7,-12],L:[-3,11,-4,22],p:[0,-1],e:'fire'}],[.18,{c:9,w:13,R:[6,6,7,0],L:[-3,11,-4,22],p:[0,-1],e:'roar'}],[.36,{c:4,w:11,R:[6,0,7,-12],L:[-3,11,-4,22],p:[0,-1],e:'fire'}]]},
  roar:{loop:1,k:[[0,{c:6,w:14,R:[9,3,18,8],L:[-9,3,-18,8],p:[1,.6],e:'roar',st:1}],[.2,{c:7,w:14,j:1,R:[9,1,18,4],L:[-9,1,-18,4],p:[1,.3],e:'roar',st:1}],[.4,{c:6,w:14,R:[9,3,18,8],L:[-9,3,-18,8],p:[1,.6],e:'roar',st:1}]]},
  wave:{loop:1,k:[[0,{c:2,w:10,R:[4,-9,7,-20],L:[-3,11,-3,22],p:[0,-1],e:'win'}],[.18,{c:2,w:10,R:[6,-8,12,-18],L:[-3,11,-3,22],p:[.6,-1],e:'win'}],[.36,{c:2,w:10,R:[4,-9,7,-20],L:[-3,11,-3,22],p:[0,-1],e:'win'}]]},
  vsign:{loop:1,k:[[0,{c:3,w:10,R:[3,11,4,22],L:[-5,-1,-3,-13],p:[0,1],e:'win',lv:1}],[.3,{j:3,c:1,w:9,R:[3,11,4,22],L:[-5,-2,-3,-14],p:[0,1],e:'win',lv:1}],[.6,{c:3,w:10,R:[3,11,4,22],L:[-5,-1,-3,-13],p:[0,1],e:'win',lv:1}]]},
};
// 시그니처 서브 (백스윙 · 임팩트 · 팔로스루)
const SERVE_POSE={
  pendulum:[{R:[8,2,15,-2],p:[1,-.3]},{R:[5,6,-1,10],p:[-.6,.8],c:8},{R:[2,6,-8,6],p:[-1,.3]}],
  reverse:[{R:[3,4,-6,4],p:[-1,-.2]},{R:[6,6,8,10],p:[.6,.8],c:8},{R:[8,2,15,-2],p:[1,-.2]}],
  tomahawk:[{R:[6,-7,8,-15],p:[.2,1],c:9},{R:[6,0,3,4],p:[-.2,1],c:10},{R:[4,6,-5,10],p:[-.8,.6],c:10}],
  hightoss:[{R:[8,4,14,6],p:[1,.2],c:2},{R:[6,4,6,0],p:[0,1],c:12},{R:[2,8,-6,10],p:[-1,.4],c:12}],
  squat:[{R:[6,-4,9,-12],p:[.5,-1],c:5},{R:[6,8,2,12],p:[-.5,.8],c:18},{R:[2,8,-6,10],p:[-1,.3],c:16}],
  backhand:[{R:[2,8,-8,9],p:[-1,0],bf:1,rb:1},{R:[5,6,4,4],p:[.2,-1],bf:1,c:8},{R:[7,2,12,-4],p:[.7,-1],bf:1}],
  chopserve:[{R:[7,-3,11,-10],p:[.8,-.6]},{R:[7,7,11,11],p:[1,.4],c:12},{R:[5,12,3,20],p:[.2,1],c:12}],
  knuckle:[{R:[8,3,14,0],p:[1,-.6]},{R:[5,7,0,10],p:[-.3,-1],c:8},{R:[2,6,-7,6],p:[-1,-.3]}],
  ghost:[{R:[7,6,12,8],p:[1,.3],c:13},{R:[5,9,0,12],p:[-.5,.7],c:14},{R:[2,9,-6,10],p:[-1,.3],c:14}],
};
for(const [k,[bk,ct,fo]] of Object.entries(SERVE_POSE)){const toss=k==='hightoss'?{...TOSS,c:1,L:[-2,-10,-1,-23]}:TOSS;
  RIG_ANIM['sv_'+k]={k:[[0,{...PREP,sq:.3}],[.12,toss],[.3,{...toss,...bk,e:'fire',sq:k==='tomahawk'||k==='squat'?.4:0}],[.45,{...toss,L:[-5,6,-8,10],...ct,e:'fire',hit:1}],[.6,{...RDY2,...fo}],[.85,RDY2]]};
  RIG_ANIM['sh_'+k]={loop:1,k:[[0,toss],[.35,{...toss,c:(toss.c||0)+1}],[.7,toss]]};}
const SERVE_HIT=.3; // 놓는 순간 재생 시작 지점 (임팩트까지 0.15초)

function ik2(a,b,l1,l2,side){const dx=b[0]-a[0],dy=b[1]-a[1];const d=Math.hypot(dx,dy)||.01;const mid=[a[0]+dx*l1/(l1+l2),a[1]+dy*l1/(l1+l2)];if(d>=l1+l2-.01)return mid;
  const ca=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1);const ang=Math.atan2(dy,dx),t=Math.acos(ca);
  const k1=[a[0]+Math.cos(ang+t)*l1,a[1]+Math.sin(ang+t)*l1],k2=[a[0]+Math.cos(ang-t)*l1,a[1]+Math.sin(ang-t)*l1];const k=(k1[0]-k2[0])*side>0?k1:k2;
  return [mid[0]+(k[0]-mid[0])*.42,mid[1]+(k[1]-mid[1])*.42];}
function lerpPose(a,b,f){const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const va=a[k],vb=b[k];
  if(Array.isArray(va)||Array.isArray(vb)){const A2=va||vb,B2=vb||va;o[k]=A2.map((x,i)=>x+(B2[i]-x)*f);}
  else if(typeof va==='number'||typeof vb==='number')o[k]=(va||0)+((vb||0)-(va||0))*f;else o[k]=f<.5?(va??vb):(vb??va);}return o;}
function poseAt(A,t){const K=A.k;const dur=K[K.length-1][0];t=A.loop?t%dur:Math.min(t,dur);let i=0;while(i<K.length-2&&t>K[i+1][0])i++;
  const [t0,a]=K[i],[t1,b]=K[i+1];let f=t1>t0?clamp((t-t0)/(t1-t0),0,1):0;f=f*f*(3-2*f);return lerpPose(a,b,f);}
const rigFrames=A=>{const d=A.k[A.k.length-1][0];return A.loop?Math.max(1,Math.round(d*RFPS)):Math.floor(d*RFPS)+1;};

function rigSkel(B,P){
  const j=P.j||0,c=P.c||0,lean=P.lean||0,tw=P.tw||0,w=P.w??12,stoop=B.stoop||0;const sc=B.ua/15;
  const hipY=-(B.L-c*.6)-j,hipX=lean*.35;
  const shY=hipY-B.T*(1-c*.004)+(P.hd||0)*.5+stoop*.6-(P.st?1:0),shX=hipX+lean*.65+tw*1.5;const shw=B.sh*(1-.2*Math.abs(tw));
  const sL=[shX-shw,shY+1.5],sR=[shX+shw,shY+1.5];
  const head=[shX+lean*.15+tw,shY-2.6-9.3*B.head+(P.hd||0)*.8+stoop];
  const fl=P.fL||[0,0],fr=P.fR||[0,0];const fL=[-w+fl[0]+hipX*.2,-j+fl[1]],fR=[w+fr[0]+hipX*.2,-j+fr[1]];
  const hL=[hipX-B.hip,hipY],hR=[hipX+B.hip,hipY];const th=B.L*.5+1,sh2=B.L*.5+.5;
  const kL=ik2(hL,fL,th,sh2,-1),kR=ik2(hR,fR,th,sh2,1);
  const arm=(s,sp)=>{let e=[s[0]+sp[0]*sc,s[1]+sp[1]*sc];let d=Math.hypot(e[0]-s[0],e[1]-s[1]);if(d>B.ua){e=[s[0]+(e[0]-s[0])*B.ua/d,s[1]+(e[1]-s[1])*B.ua/d];}
    let h=[s[0]+sp[2]*sc,s[1]+sp[3]*sc];d=Math.hypot(h[0]-e[0],h[1]-e[1]);if(d>B.fa){h=[e[0]+(h[0]-e[0])*B.fa/d,e[1]+(h[1]-e[1])*B.fa/d];}return [e,h];};
  const [eR,hRr]=arm(sR,P.R||RDY2.R),[eL,hLl]=arm(sL,P.L||RDY2.L);
  return {hipY,hipX,shY,shX,sL,sR,head,fL,fR,hL,hR,kL,kR,eR,hRr,eL,hLl};
}
// 이음매 없는 관절 튜브 + 셀 명암 (광원: 좌상단)
const LDIR=[-.6,-.8];
function tubePath(g,pts,rs){const n=pts.length;const N=[];for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const m=Math.hypot(dx,dy)||1;N.push([-dy/m,dx/m]);}
  g.beginPath();g.moveTo(pts[0][0]+N[0][0]*rs[0],pts[0][1]+N[0][1]*rs[0]);
  for(let i=1;i<n;i++){const p=pts[i],q=pts[i-1];const mx=(p[0]+q[0])/2+(N[i][0]*rs[i]+N[i-1][0]*rs[i-1])/2,my=(p[1]+q[1])/2+(N[i][1]*rs[i]+N[i-1][1]*rs[i-1])/2;g.quadraticCurveTo(q[0]+N[i-1][0]*rs[i-1],q[1]+N[i-1][1]*rs[i-1],mx,my);g.lineTo(p[0]+N[i][0]*rs[i],p[1]+N[i][1]*rs[i]);}
  const e=n-1,ae=Math.atan2(N[e][1],N[e][0]);g.arc(pts[e][0],pts[e][1],rs[e],ae,ae+Math.PI,true);
  for(let i=n-2;i>=0;i--)g.lineTo(pts[i][0]-N[i][0]*rs[i],pts[i][1]-N[i][1]*rs[i]);
  const a0=Math.atan2(-N[0][1],-N[0][0]);g.arc(pts[0][0],pts[0][1],rs[0],a0,a0+Math.PI,true);g.closePath();return N;}
function celTube(g,pts,rs,col,OL,OC,opt={}){
  const N=tubePath(g,pts,rs);g.fillStyle=col;g.fill();g.save();g.clip();const lt=mixc(col,'#ffffff',.3),dk=shade(col,.68);
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];let nx=N[i][0],ny=N[i][1];if(nx*LDIR[0]+ny*LDIR[1]<0){nx=-nx;ny=-ny;}const ra=rs[i]*1.15,rb=rs[i+1]*1.15;
    g.fillStyle=dk;g.beginPath();g.moveTo(a[0]-nx*ra,a[1]-ny*ra);g.lineTo(b[0]-nx*rb,b[1]-ny*rb);g.lineTo(b[0]-nx*rb*.2,b[1]-ny*rb*.2);g.lineTo(a[0]-nx*ra*.2,a[1]-ny*ra*.2);g.fill();
    if(!opt.noLight){g.fillStyle=lt;g.beginPath();g.moveTo(a[0]+nx*ra,a[1]+ny*ra);g.lineTo(b[0]+nx*rb,b[1]+ny*rb);g.lineTo(b[0]+nx*rb*.55,b[1]+ny*rb*.55);g.lineTo(a[0]+nx*ra*.55,a[1]+ny*ra*.55);g.fill();}}
  if(opt.inner)opt.inner();g.restore();tubePath(g,pts,rs);g.strokeStyle=OC;g.lineWidth=OL;g.stroke();}
const lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function drawRigVec(g,def,P,view,OL,lk){
  const L=def.look,u=def.uni,B=def.body||RIG_BODY[L.body]||RIG_BODY.std,K=rigSkel(B,P);
  const sk=SKINS[L.skin]||SKINS[0],uc=u.c,us=shade(uc,.66),uh=mixc(uc,'#ffffff',.22),ua=u.c2,SH=u.sh||'#26306a',OC='#120a24';
  const musc=L.body==='muscle'||L.body==='big';const rsc=P.rs||1;
  g.lineCap='round';g.lineJoin='round';
  const seg=(a,b,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();};
  const H={L,u,expr:P.e||'normal',lk};const hs=8.6*B.head/37;
  const headAt=fn=>{g.save();g.translate(K.head[0],K.head[1]);g.scale(hs,hs);fn(g,H);g.restore();};
  const legs=()=>{for(const [h,k,f] of [[K.hL,K.kL,K.fL],[K.hR,K.kR,K.fR]]){const an=[f[0],f[1]-2.2];const rt=B.leg*.86;
      const pts=[[h[0],h[1]-1],lerp2(h,k,.5),k,lerp2(k,an,.35),an];const rs=[rt,rt*1.04,rt*.74,rt*(musc?.86:.8),rt*.5];celTube(g,pts,rs,sk[0],OL,OC);
      celTube(g,[[an[0],an[1]-2.4],[an[0],an[1]-.2]],[rt*.62,rt*.6],'#f4f6ff',OL,OC,{noLight:1});
      const sw=B.leg*.85+2.4;g.fillStyle=u.shoe||'#ff5a6a';rrect(g,f[0]-sw,f[1]-3.6,sw*2,3.8,1.6);g.fill();g.save();g.clip();g.fillStyle=shade(u.shoe||'#ff5a6a',.66);g.fillRect(f[0],f[1]-3.6,sw,4);g.fillStyle='#ffffff';g.fillRect(f[0]-sw,f[1]-1.1,sw*2,1.1);g.fillStyle=mixc(u.shoe||'#ff5a6a','#ffffff',.4);g.fillRect(f[0]-sw*.7,f[1]-3.3,sw*.6,.8);g.restore();
      rrect(g,f[0]-sw,f[1]-3.6,sw*2,3.8,1.6);g.strokeStyle=OC;g.lineWidth=OL;g.stroke();}
    const tR=lerp2(K.hR,K.kR,.6),tL=lerp2(K.hL,K.kL,.6);
    const sp=()=>{g.beginPath();g.moveTo(K.hipX-B.wa-1,K.hipY-1.5);g.lineTo(K.hipX+B.wa+1,K.hipY-1.5);g.lineTo(tR[0]+B.leg*1.08,tR[1]+.5);g.lineTo(tR[0]-B.leg*.8,tR[1]+.8);g.lineTo(K.hipX,K.hipY+5);g.lineTo(tL[0]+B.leg*.8,tL[1]+.8);g.lineTo(tL[0]-B.leg*1.08,tL[1]+.5);g.closePath();};
    sp();g.fillStyle=SH;g.fill();g.save();g.clip();g.fillStyle=shade(SH,.62);g.fillRect(K.hipX+B.wa*.35,K.hipY-3,30,30);g.fillRect(K.hipX-1.2,K.hipY+1,2.4,10);g.fillStyle=mixc(SH,'#ffffff',.25);g.fillRect(K.hipX-B.wa-2,K.hipY-2,B.wa*.5,4);
    g.fillStyle=ua;g.beginPath();g.moveTo(K.hipX-B.wa-1.2,K.hipY-1);g.lineTo(tL[0]-B.leg*1.1,tL[1]+.5);g.lineTo(tL[0]-B.leg*.8,tL[1]+.5);g.lineTo(K.hipX-B.wa+.3,K.hipY-1);g.fill();g.beginPath();g.moveTo(K.hipX+B.wa+1.2,K.hipY-1);g.lineTo(tR[0]+B.leg*1.1,tR[1]+.5);g.lineTo(tR[0]+B.leg*.8,tR[1]+.5);g.lineTo(K.hipX+B.wa-.3,K.hipY-1);g.fill();
    g.restore();sp();g.strokeStyle=OC;g.lineWidth=OL;g.stroke();};
  const torso=()=>{const bel=B.belly||0,mid=(K.shY+K.hipY)/2+3;const path=()=>{g.beginPath();g.moveTo(K.sL[0]-1.6,K.sL[1]+.6);g.quadraticCurveTo(K.shX,K.shY-3.4,K.sR[0]+1.6,K.sR[1]+.6);g.lineTo(K.sR[0]+1.1,K.sR[1]+7);
      g.quadraticCurveTo(K.hipX+B.wa+1.5+bel,mid,K.hipX+B.wa+.6,K.hipY+1.5);g.lineTo(K.hipX-B.wa-.6,K.hipY+1.5);g.quadraticCurveTo(K.hipX-B.wa-1.5-bel,mid,K.sL[0]-1.1,K.sL[1]+7);g.closePath();};
    const tL=K.sL[0]-2,tR=K.sR[0]+2;path();g.fillStyle=uc;g.fill();
    g.save();path();g.clip();shirtPattern(g,view==='back'?{...u,pat:{sailor:'sailorB',tie:'plain',dobok:'coat'}[u.pat]||u.pat}:u,tL,tR,K.shX,K.shY-1,K.hipY+2,(tR-tL)/114);
    // 셀 명암: 우측 그림자 · 가슴 아래 그림자 · 좌상단 하이라이트 · 옷 주름
    g.fillStyle='rgba(10,0,40,.34)';g.beginPath();g.moveTo(K.shX+B.sh*.45,K.shY-4);g.quadraticCurveTo(K.shX+B.sh*.2,mid,K.hipX+B.wa*.3,K.hipY+3);g.lineTo(tR+20,K.hipY+3);g.lineTo(tR+20,K.shY-4);g.fill();
    g.fillStyle='rgba(10,0,40,.22)';g.beginPath();g.ellipse(K.shX,K.shY+(view==='front'?B.T*.42:B.T*.55),B.sh*.9,1.6,0,0,Math.PI*2);g.fill();
    g.fillStyle='rgba(255,255,255,.24)';g.beginPath();g.moveTo(K.sL[0]-1,K.sL[1]+1);g.quadraticCurveTo(K.shX-B.sh*.4,K.shY-1.5,K.shX-1,K.shY-1);g.lineTo(K.shX-B.sh*.35,K.shY+B.T*.35);g.quadraticCurveTo(K.sL[0],K.shY+B.T*.3,K.sL[0]-1,K.sL[1]+1);g.fill();
    g.strokeStyle='rgba(10,0,40,.4)';g.lineWidth=.7;g.beginPath();
    if(view==='front'&&musc){g.moveTo(K.shX-B.sh*.55,K.shY+B.T*.3);g.quadraticCurveTo(K.shX,K.shY+B.T*.4,K.shX+B.sh*.55,K.shY+B.T*.3);g.moveTo(K.shX,K.shY+B.T*.32);g.lineTo(K.shX,K.shY+B.T*.55);}
    else if(view==='back'){g.moveTo(K.shX-B.sh*.5,K.shY+3);g.quadraticCurveTo(K.shX-B.sh*.25,K.shY+B.T*.35,K.shX-B.sh*.05,K.shY+B.T*.4);g.moveTo(K.shX+B.sh*.5,K.shY+3);g.quadraticCurveTo(K.shX+B.sh*.25,K.shY+B.T*.35,K.shX+B.sh*.05,K.shY+B.T*.4);}
    g.moveTo(K.hipX-B.wa*.6,K.hipY-1);g.quadraticCurveTo(K.hipX-B.wa*.2,K.hipY-3.5,K.hipX+B.wa*.2,K.hipY-1.2);g.stroke();
    if(bel){g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.ellipse(K.hipX-B.wa*.25,mid+1,B.wa*.45,B.T*.18,0,0,Math.PI*2);g.fill();}
    g.restore();
    path();g.strokeStyle=OC;g.lineWidth=OL;g.stroke();
    if(view==='back'){if(!['coat','suit'].includes(u.pat)){g.strokeStyle=ua;g.lineWidth=1.4;g.beginPath();g.moveTo(K.shX-3.6,K.shY-1.2);g.quadraticCurveTo(K.shX,K.shY+.6,K.shX+3.6,K.shY-1.2);g.stroke();}}
    else{if(!['sailor','tie','coat','dobok'].includes(u.pat)){g.strokeStyle=ua;g.lineWidth=1.3;g.beginPath();g.moveTo(K.shX-3.4,K.shY-1.6);g.quadraticCurveTo(K.shX,K.shY+2.6,K.shX+3.4,K.shY-1.6);g.stroke();}
      if(u.sp){g.fillStyle='#ffffff';g.fillRect(K.shX+2.4,K.shY+4.2,5.4,2.6);g.fillStyle=ua===uc?'#2a2a34':ua;g.fillRect(K.shX+3,K.shY+5,4.2,1);}}};
  const neck=()=>{const nb=[K.shX,K.shY+.8],nt=[K.head[0],K.head[1]+6.5*B.head];const r=(musc?2.7:2.1)*B.head;g.fillStyle=view==='back'?sk[1]:sk[0];g.beginPath();g.moveTo(nb[0]-r,nb[1]);g.lineTo(nt[0]-r*.9,nt[1]);g.lineTo(nt[0]+r*.9,nt[1]);g.lineTo(nb[0]+r,nb[1]);g.closePath();g.fill();
    g.fillStyle=shade(sk[1],.82);g.fillRect(nt[0]-r,nt[1],r*2,2.2);g.strokeStyle=OC;g.lineWidth=OL*.8;g.beginPath();g.moveTo(nb[0]-r,nb[1]);g.lineTo(nt[0]-r*.9,nt[1]);g.moveTo(nb[0]+r,nb[1]);g.lineTo(nt[0]+r*.9,nt[1]);g.stroke();};
  const hand=(h,v,scl=1)=>{const r=(B.arm*.62+.8)*scl;g.fillStyle=sk[0];ell(g,h[0],h[1],r,r*.95);g.fill();g.save();ell(g,h[0],h[1],r,r*.95);g.clip();g.fillStyle=shade(sk[0],.72);g.fillRect(h[0]+r*.15,h[1]-r,r,r*2);g.fillStyle=mixc(sk[0],'#ffffff',.3);g.fillRect(h[0]-r,h[1]-r,r*.7,r*.6);g.restore();
    ell(g,h[0],h[1],r,r*.95);g.strokeStyle=OC;g.lineWidth=OL;g.stroke();
    if(B.ill){for(let i=0;i<4;i++){const fx=h[0]-r*.62+i*r*.42,fy=h[1]-r*.62-(i===1||i===2?r*.08:0);g.fillStyle=sk[0];ell(g,fx,fy,r*.26,r*.32);g.fill();g.lineWidth=OL*.7;g.stroke();}
      g.fillStyle=sk[0];ell(g,h[0]-r*.85,h[1]+r*.05,r*.32,r*.42,.5);g.fill();g.stroke();g.strokeStyle=shade(sk[1],.8);g.lineWidth=OL*.5;g.beginPath();g.moveTo(h[0]-r*.3,h[1]+r*.25);g.lineTo(h[0]+r*.5,h[1]+r*.2);g.stroke();}
    else{g.lineWidth=OL*.6;g.beginPath();g.moveTo(h[0]-r*.5,h[1]-r*.15);g.lineTo(h[0]+r*.5,h[1]-r*.15);g.stroke();}
    if(v){for(const dx of [-.55,.6]){celTube(g,[[h[0]+dx*r,h[1]-r*.4],[h[0]+dx*r*2.2,h[1]-r*2.5]],[r*.32,r*.28],sk[0],OL,OC,{noLight:1});}}};
  const armV=(s,e,h,isR)=>{const ru=B.arm*.82;const hh=lerp2(e,h,.92);
    celTube(g,[s,lerp2(s,e,.5),e,lerp2(e,hh,.45),hh],[ru,ru*(musc?1.18:1.04),ru*.8,ru*(musc?.92:.84),ru*.58],sk[0],OL,OC);
    if(musc){g.strokeStyle=shade(sk[0],.7);g.lineWidth=OL*.6;g.beginPath();const m=lerp2(s,e,.5);g.arc(m[0],m[1],ru*.6,0,Math.PI*.9);g.stroke();}
    const sm=lerp2(s,e,.44);celTube(g,[lerp2(s,e,-.04),sm],[ru*1.28,ru*1.2],uc,OL,OC);
    if(L.acc==='wrist'){celTube(g,[lerp2(e,h,.74),lerp2(e,h,.86)],[ru*.72,ru*.72],accCol(u),OL,OC,{noLight:1});}
    if(isR)racket(h);hand(h,!isR&&P.lv>.5,isR?(P.hs||1):1);};
  const racket=h=>{const pd=P.p||[1,-1];let m=Math.hypot(pd[0],pd[1])||1,dx=pd[0]/m,dy=pd[1]/m;if(def.grip==='pen'){const t=dx;dx=dx*.6-dy*.4;dy=dy*.6+t*.4+.35;m=Math.hypot(dx,dy);dx/=m;dy/=m;}
    const hl=(def.grip==='pen'?2.2:3.4)*rsc;celTube(g,[h,[h[0]+dx*hl,h[1]+dy*hl]],[.85*rsc,.8*rsc],'#c08a48',OL,OC,{noLight:1});
    const bc=[h[0]+dx*(hl+4.3*rsc),h[1]+dy*(hl+4.3*rsc)];const ang=Math.atan2(dy,dx)+Math.PI/2;const back=P.bf>.5;const rub=def.rubber||'inv';
    ell(g,bc[0],bc[1],4.6*rsc,5.1*rsc,ang);g.fillStyle='#d8a060';g.fill();g.strokeStyle=OC;g.lineWidth=OL;g.stroke();
    const fc=back?'#26262e':rub==='short'?'#ff4a62':'#e8203a';ell(g,bc[0],bc[1],3.9*rsc,4.4*rsc,ang);g.fillStyle=fc;g.fill();g.save();g.clip();g.fillStyle=shade(fc,.6);g.beginPath();g.ellipse(bc[0]+1.4*rsc,bc[1]+1.4*rsc,3.9*rsc,4.4*rsc,ang,0,Math.PI*2);g.fill();
    g.fillStyle=fc;g.beginPath();g.ellipse(bc[0]-.3*rsc,bc[1]-.3*rsc,3.6*rsc,4*rsc,ang,0,Math.PI*2);g.fill();g.fillStyle=mixc(fc,'#ffffff',.4);g.beginPath();g.ellipse(bc[0]-1.6*rsc,bc[1]-1.8*rsc,1.3*rsc,1.7*rsc,ang,0,Math.PI*2);g.fill();
    if(rub==='long'&&!back){g.fillStyle='rgba(255,210,220,.9)';for(let a=0;a<10;a++){const t=a/10*Math.PI*2;ell(g,bc[0]+Math.cos(t)*2.3*rsc,bc[1]+Math.sin(t)*2.6*rsc,.45*rsc,.45*rsc);g.fill();}}g.restore();K.blade=bc;};
  if(view==='front'){headAt(hairBehind);if(P.rb>.5)armV(K.sR,K.eR,K.hRr,true);legs();torso();neck();headAt(headFront);armV(K.sL,K.eL,K.hLl,false);if(!(P.rb>.5))armV(K.sR,K.eR,K.hRr,true);}
  else{if(P.rb>.5)armV(K.sR,K.eR,K.hRr,true);legs();torso();neck();armV(K.sL,K.eL,K.hLl,false);headAt(headBack);if(!(P.rb>.5))armV(K.sR,K.eR,K.hRr,true);}
  return K;
}
// 크기 설정 (네이티브 픽셀 = 논리 ×2)
const RSZ={near:{s:1.3,w:160,h:200,fy:194,m:3,ol:.95,lk:1.7},far:{s:.62,w:80,h:100,fy:97,m:4,ol:1.7,lk:3.2},ui:{s:.62,w:80,h:100,fy:97,m:4,ol:1.7,lk:3.2}};
const BODY_SCALE={big:1.36,muscle:1.15,kid:.86,elder:.97,slim:1.02,std:1};
const rigCache=new Map();
const rigDef=p=>({look:p.look,uni:p.uni,hand:p.hand,grip:p.grip,rubber:p.rubber,style:p.style,who:typeof artWho==='function'&&p.name?artWho(p):null,key:JSON.stringify([p.look,p.uni,p.hand,p.grip,p.rubber])});
function rigSprite(def,view,size,anim,fi){
  const key=def.key+view+size+anim+'|'+fi;let r=rigCache.get(key);if(r)return r;
  const A=RIG_ANIM[anim]||RIG_ANIM.idle;const z=RSZ[size];const P=poseAt(A,fi/RFPS);
  const [vc,vg]=cvs(z.w*z.m,z.h*z.m);const mirror=(view==='front')!==(def.hand==='L');
  const bs=BODY_SCALE[def.look.body]||1;const zs=z.s*bs;
  vg.translate(z.w*z.m/2,z.fy*z.m);vg.scale(zs*z.m*(mirror?-1:1),zs*z.m);
  const K=drawRigVec(vg,def,P,view,z.ol/zs,z.lk/Math.sqrt(bs));
  const img=pixelize(vc,z.w,z.h,charPal(def.look,def.uni));
  const N=pt=>[z.w/2+(mirror?-1:1)*pt[0]*zs,z.fy+pt[1]*zs];
  if(view==='back'&&def.uni.sp&&size==='near'){const g=img.getContext('2d');const t=String(def.uni.sp).slice(0,5).toUpperCase();const c=N([K.shX,K.shY+4.2]);const tw=t.length*4-1;
    g.fillStyle=shade(def.uni.c,.55);g.fillRect(Math.round(c[0]-tw/2)-1,Math.round(c[1])-1,tw+2,7);textGrid2(g,t,Math.round(c[0]-tw/2),Math.round(c[1]),'#ffffff');}
  r={img,w:z.w,h:z.h,fy:z.fy,blade:K.blade?N(K.blade):null,lh:N(K.hLl),rh:N(K.hRr)};
  rigCache.set(key,r);if(rigCache.size>900){const it=rigCache.keys();for(let i=0;i<200;i++)rigCache.delete(it.next().value);}
  return r;}
function textGrid2(g,txt,x,y,col){g.fillStyle=col;for(let n=0;n<txt.length;n++){const f=FONT3[txt[n]]||FONT3[' '];for(let i=0;i<15;i++)if(f[i]==='1')g.fillRect(x+n*4+(i%3),y+Math.floor(i/3),1,1);}}
// 액터 상태 → 프레임
function rigFrame(ch){const A=RIG_ANIM[ch.anim]||RIG_ANIM.idle;const nf=rigFrames(A);let fi=Math.max(0,Math.floor((CLOCK-(ch.at||0))*RFPS));
  if(!A.loop&&fi>=nf){ch.anim=ch.moving?'run':'idle';ch.at=CLOCK;return 0;}return A.loop?fi%nf:fi;}
function drawRigActor(g,ch,def,view,size,foot,dx=0,anim=null,fi=null){
  let an=anim||ch.anim||'idle';if(!RIG_ANIM[an])an='idle';const body=def.look.body;const tm=TEMPO_ANIMS.has(an)?(BODY_TEMPO[body]||1):1;
  let t=fi!=null?fi/RFPS:(CLOCK-(ch.at||0));let idx=pxFrameAt(an,t,tm);
  if(idx<0){if(!anim){ch.anim=ch.moving?'run':'idle';ch.at=CLOCK;}an=anim||ch.anim;t=0;idx=0;}
  if(typeof pupOn==='function'&&pupOn(def,view)){const r=drawPuppet(g,ch,def,view,size,foot,dx,an,t/tm);if(r){ch._pa=an;ch._pi=idx;return r;}}
  if(def.who&&typeof ART!=='undefined'&&ART.map.has(def.who+'|sheet')){const x0=Math.round((ch.x+dx)*2)/2;const sw0=(size==='near'?13:7)*(BODY_SCALE[body]||1);actorShadow(g,x0,foot,sw0/.22,'std');const r=sheetDraw(g,def,view,size,an,t/tm,x0,foot);if(r)return r;}
  const bl=an==='idle'&&((CLOCK*.7+(def.key.length%7))%4.2)<.16;
  let sp=PXR_ON?(pxrGet(def,view,size,an,idx,bl)||pxrGet(def,view,size,an,idx,false)):null;
  if(!sp){if(PXR_ON){pxrQueue(def,view,size,an,idx,false);if(bl)pxrQueue(def,view,size,an,idx,true);}
    const A=RIG_ANIM[an];const nf=rigFrames(A);let of=Math.floor(t/tm*RFPS);of=A.loop?of%nf:Math.min(of,nf-1);sp=rigSprite(def,view,size,an,of);}
  const x=Math.round((ch.x+dx)*2)/2;
  if(sp.px&&(ch._pa!==an||ch._pi!==idx)){const fr=pxAnimFrames(an)[idx];const fl=fr&&fr.flags||{};const heavy=body==='big'||body==='muscle';
    if(fl.stomp||(fl.land&&heavy))pxrFxAdd(x,foot,'stomp',STYLE_COL[def.style]||'#ffd23f',heavy,ch);else if(fl.land)pxrFxAdd(x,foot,'land','#ffffff',false,ch);
    if(fl.step&&heavy)pxrFxAdd(x,foot,'dust',null,heavy,ch);}
  ch._pa=an;ch._pi=idx;
  const sw=(size==='near'?13:7)*(BODY_SCALE[body]||1);actorShadow(g,x,foot,sw/.22,'std');
  pxrFxDraw(g,ch);
  if(WS!==1){const s=typeof actorH==='function'&&TB.k!==1?actorH(size,'std')/(size==='near'?112:52):WS;g.drawImage(sp.img,x-sp.w/4*s,foot-sp.fy/2*s,sp.w/2*s,sp.h/2*s);return {...sp,_x:x-sp.w/4*s,_y:foot-sp.fy/2*s,lh:sp.lh?[sp.lh[0]*s,sp.lh[1]*s]:sp.lh};}
  g.drawImage(sp.img,x-sp.w/4,foot-sp.fy/2,sp.w/2,sp.h/2);sp._x=x-sp.w/4;sp._y=foot-sp.fy/2;return sp;}
// 백그라운드 사전 생성 (경기 시작 컷신 동안)
let warmQ=[];
function prewarmRig(list){if(PXR_ON){for(const [d,v,s,a] of list)pxrWarm(d,v,s,[a]);return;}warmQ=list;const step=()=>{const t0=performance.now();while(warmQ.length&&performance.now()-t0<12){const [d,v,s,a]=warmQ.shift();const nf=rigFrames(RIG_ANIM[a]);for(let i=0;i<nf;i++)rigSprite(d,v,s,a,i);}if(warmQ.length)setTimeout(step,4);};setTimeout(step,30);}
function warmList(def,view,size,extra=[]){return ['idle','run','fh','bh','block','bblock','cut','smash',...extra].map(a=>[def,view,size,a]);}
let rigHTML=(def,cls='')=>`<canvas class="px rigspr ${cls}" width="80" height="100" data-rig="${esc(JSON.stringify({look:def.look,uni:def.uni,hand:def.hand,grip:def.grip,rubber:def.rubber}))}" aria-hidden="true"></canvas>`;

const winAnimOf=look=>{const b=look&&look.body;return b==='big'||b==='muscle'?'stomp':b==='kid'?'hop':b==='elder'?'bow':'win';};

/* ================= 애니 셀화 일러스트 (KOF 키아트 화풍 참고 · 오리지널 캐릭터) =================
   관절 리그를 6등신 일러스트 비율로 그림 → 3단 셀 명암으로 포스터화 → 굵은 펜선 → 회화풍 배경 · 소품 · 효과 · 카드 프레임
   장면: card(선수 카드) · special(필살기) · win(승리) · lose(위기·패배) */
const ART_W=360,ART_H=504;
const artCache=new Map();
function illBody(look){const B=RIG_BODY[look.body]||RIG_BODY.std;const k=look.body==='kid'?{L:1.15,T:1.08,a:1.12}:{L:1.36,T:1.18,a:1.3};
  return {...B,L:B.L*k.L,T:B.T*k.T,ua:B.ua*k.a,fa:B.fa*k.a,sh:B.sh*1.12,wa:B.wa*1.06,leg:B.leg*1.34,arm:B.arm*1.5,ill:1};}
const ART_G={
  card:{c:2,w:10,R:[5,-6,8,-14],L:[-6,8,-9,15],p:[.3,-1],e:'smirk',rs:1.5,hs:1.15},
  special:{c:9,w:16,lean:3,tw:.35,R:[10,-2,17,3],L:[-8,1,-14,-3],p:[1,-.15],e:'roar',rs:1.95,hs:1.35},
  win:{c:1,w:9,R:[4,-10,6,-21],L:[-4,-10,-6,-21],p:[0,-1],e:'win',st:1,rs:1.4},
  lose:{c:5,w:11,hd:2,R:[5,9,8,16],L:[-5,9,-7,14],p:[.3,1],e:'grit',rs:1.3},
};
// 캐릭터별 전용 포즈 · 소품 (pre=몸 뒤, post=몸 앞, fx=효과)
const ACE_ART={
  한강빈:{card:{pose:{c:1,w:9,R:[4,-6,5,-15],L:[-5,5,-1,1],p:[.1,-1],e:'smirk',rs:1.45},post:['notebook'],fx:['holo']},
    special:{pose:{e:'fire'},fx:['holo']},win:{pose:{e:'win',R:[4,-9,6,-20],L:[-5,5,-1,1]},post:['notebook'],fx:['holo']}},
  마파도:{card:{pose:{c:3,w:15,R:[6,-5,3,-12],L:[-9,5,-5,12],p:[-.8,-.8],e:'fire',rs:1.4},post:['net']},
    special:{pose:{c:10,w:17,R:[6,-11,3,-23],L:[-8,0,-12,6],p:[-.15,1],e:'roar',rs:2},fx:['waves']},
    win:{pose:{e:'roar',R:[3,-10,3,-21],L:[-3,-10,-3,-21]},post:['anchor'],fx:['waves']}},
  윤비행:{card:{pose:{c:2,w:11,R:[6,8,10,14],L:[-7,-6,-13,-13],p:[.5,1],e:'smirk',rs:1.4},pre:['contrail']},
    special:{pose:{j:10,c:3,w:10,R:[4,-11,6,-22],L:[-7,-2,-10,6],p:[.2,-1],e:'roar',rs:1.9},pre:['contrail']},
    win:{pose:{e:'win',R:[4,-9,7,-20],L:[-3,10,-3,20],p:[.6,-1]},pre:['contrail']}},
  능금아:{card:{pose:{c:2,w:10,j:2,R:[4,-9,6,-20],L:[-5,-1,-3,-13],lv:1,p:[.2,-1],e:'win',rs:1.4},post:['apples']},
    special:{pose:{e:'fire'},fx:['flames']},win:{pose:{j:5,R:[4,-9,6,-20],L:[-5,-1,-3,-13],lv:1,e:'win'},post:['apples'],fx:['flames']}},
  정밀한:{card:{pose:{c:1,w:9,R:[7,6,10,10],L:[-3,-2,1,-10],p:[.6,.6],e:'normal',rs:1.4},fx:['circuit']},
    special:{pose:{R:[6,2,12,-4],p:[.6,-1],bf:1,e:'fire'},fx:['circuit']},win:{pose:{e:'win',L:[-3,-2,1,-10],R:[4,-9,6,-20]},fx:['circuit']}},
  '백커트 옹':{card:{pose:{c:2,w:10,R:[5,9,8,14],L:[-5,7,-2,4],p:[.4,1],e:'normal',rs:1.35},post:['tea'],fx:['leaves']},
    special:{pose:{c:12,w:16,R:[9,6,15,12],L:[-8,0,-13,-4],p:[1,.5],e:'fire',rs:1.9},fx:['leaves','wind']},
    win:{pose:{c:1,w:9,R:[4,-9,6,-20],L:[-3,4,0,-2],p:[0,-1],e:'win'},fx:['leaves']}},
  파도연:{card:{pose:{c:1,w:10,R:[6,8,8,14],L:[-8,-2,-12,-8],p:[.5,1],e:'win',rs:1.35},pre:['surf']},
    special:{pose:{R:[6,4,11,0],p:[.2,-1],e:'smirk',rs:1.9},fx:['waves']},win:{pose:{e:'win',R:[4,-9,7,-20],L:[-8,-2,-12,-8]},pre:['surf'],fx:['waves']}},
  고바람:{card:{pose:{c:2,w:12,R:[6,9,9,16],L:[-9,-2,-7,-13],p:[.4,1],e:'fire',rs:1.35},post:['mask']},
    special:{pose:{e:'roar'},fx:['waves']},win:{pose:{e:'roar',R:[9,3,18,8],L:[-5,4,-3,-4]},post:['mask','taewak'],fx:['waves']}},
};
const STYLE_ART={loop:{special:{}},speed:{special:{pose:{j:6}}},chop:{special:{pose:{c:12,R:[9,6,15,12],p:[1,.5]}}},all:{special:{}},trick:{special:{pose:{R:[6,4,11,0],p:[.2,-1]}}}};
const sceneOf=info=>info.scene||({win:'win',sad:'lose',special:'special'}[info.expr]||'card');

/* ----- 소품 ----- */
function drawProp(g,name,K,B,OC,ol){
  const ink=(f,w=ol)=>{g.strokeStyle=OC;g.lineWidth=w;g.stroke();if(f){g.fillStyle=f;}};
  const hL=K.hLl,hR=K.hRr;
  switch(name){
    case 'notebook':{g.save();g.translate(hL[0]+1,hL[1]-3);g.rotate(-.18);g.fillStyle='#24346a';rrect(g,-6,-7,12,14,1);g.fill();ink();g.fillStyle='#f4f6ff';rrect(g,-5.2,-6.2,10.4,12.4,.8);g.fill();
      g.fillStyle='#38c8f0';for(let i=0;i<5;i++)g.fillRect(-4,-4.5+i*2.2,6+(i%2)*1.5,.5);g.fillStyle='#e8203a';g.fillRect(-4,5,3,.6);g.restore();break;}
    case 'net':{const a=[K.sL[0]+1,K.sL[1]-1],b=[K.hipX-B.wa*.3,K.hipY+4];g.save();g.strokeStyle='#c8a46a';g.lineWidth=.6;
      for(let i=0;i<=6;i++){const t=i/6;g.beginPath();g.moveTo(a[0]-6+t*4,a[1]+t*2);g.quadraticCurveTo((a[0]+b[0])/2-8,(a[1]+b[1])/2,b[0]-10+t*14,b[1]-2+t*2);g.stroke();}
      for(let i=0;i<=5;i++){const t=i/5;const p=[a[0]+(b[0]-a[0])*t-8,a[1]+(b[1]-a[1])*t];g.beginPath();g.moveTo(p[0]-3,p[1]-2);g.lineTo(p[0]+9,p[1]+3);g.stroke();}
      g.fillStyle='#ff8a2a';for(const t of [.25,.6,.9]){ell(g,a[0]+(b[0]-a[0])*t-9,a[1]+(b[1]-a[1])*t+2,1.6,1.6);g.fill();ink();}g.restore();break;}
    case 'anchor':{const c=[(hL[0]+hR[0])/2,(hL[1]+hR[1])/2-2];g.save();g.translate(c[0],c[1]);g.fillStyle='#8a92aa';
      rrect(g,-1.2,-2,2.4,24,1);g.fill();ink();rrect(g,-8,1,16,2.4,1);g.fill();ink();g.beginPath();g.arc(0,16,9,0,Math.PI);g.lineWidth=2.6;g.strokeStyle=OC;g.stroke();g.lineWidth=1.6;g.strokeStyle='#9aa4bd';g.stroke();
      g.beginPath();g.arc(0,-4,2.6,0,Math.PI*2);g.lineWidth=1.4;g.strokeStyle=OC;g.stroke();g.restore();break;}
    case 'apples':{for(const [dx,dy,r] of [[-14,-36,3.4],[13,-40,2.8],[-10,-12,2.6]]){const x=K.shX+dx,y=K.shY+dy;g.fillStyle='#e8203a';ell(g,x,y,r,r);g.fill();ink();g.fillStyle='#ff9aa8';ell(g,x-r*.35,y-r*.35,r*.3,r*.25);g.fill();g.fillStyle='#3aa04a';ell(g,x+r*.4,y-r*1.05,r*.55,r*.25,-.5);g.fill();}break;}
    case 'tea':{g.save();g.translate(hL[0],hL[1]-2.5);g.fillStyle='#f4f6ff';g.beginPath();g.moveTo(-3.4,-2);g.lineTo(3.4,-2);g.quadraticCurveTo(3,3,0,3.4);g.quadraticCurveTo(-3,3,-3.4,-2);g.closePath();g.fill();ink();g.fillStyle='#7aa04a';ell(g,0,-2,3.2,.8);g.fill();
      g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=.5;g.beginPath();g.moveTo(-1,-3);g.quadraticCurveTo(-2,-6,0,-8);g.moveTo(1,-3);g.quadraticCurveTo(2.5,-6,1,-9);g.stroke();g.restore();break;}
    case 'surf':{const x=K.shX-B.sh*1.2,y=K.shY-12;g.save();g.translate(x,y);g.rotate(-.12);g.fillStyle='#14b3a8';g.beginPath();g.ellipse(0,20,7,30,0,0,Math.PI*2);g.fill();ink();g.fillStyle='#ffffff';g.fillRect(-1,-9,2,58);g.fillStyle='#ffd23f';g.fillRect(-7,14,14,2);g.restore();break;}
    case 'mask':{const h=K.head;g.save();g.translate(h[0],h[1]-6.5);g.fillStyle='#2a2a34';rrect(g,-8,-2.6,16,5.4,2.4);g.fill();ink();g.fillStyle='#8adcf8';rrect(g,-6.6,-1.6,13.2,3.4,1.6);g.fill();g.fillStyle='#ffffff';g.fillRect(-5,-1.2,2,.8);g.restore();break;}
    case 'taewak':{const p=[hL[0]-4,hL[1]+2];g.fillStyle='#ff7a1a';ell(g,p[0],p[1],6,5.4);g.fill();ink();g.fillStyle='#ffffff';g.fillRect(p[0]-6,p[1]-.6,12,1.2);g.fillStyle='#ffb070';ell(g,p[0]-2,p[1]-2.4,1.6,1);g.fill();break;}
  }
}
function drawFx(g,name,W,H,col,t=0){
  const R=rng(name.length*31+7);
  switch(name){
    case 'holo':for(let i=0;i<4;i++){const x=30+R()*280,y=60+R()*250,w=44+R()*30,h=26+R()*16;g.save();g.globalAlpha=.75;g.strokeStyle='#7fe8ff';g.lineWidth=2;g.fillStyle='rgba(60,200,255,.16)';g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h);
      g.beginPath();g.moveTo(x+4,y+h-6);for(let k=1;k<7;k++)g.lineTo(x+4+k*(w-8)/6,y+h-6-R()*(h-12));g.stroke();g.restore();}break;
    case 'circuit':g.save();g.globalAlpha=.7;g.strokeStyle='#7ef0ff';g.lineWidth=2.4;for(let i=0;i<9;i++){const y=40+i*50,x0=R()<.5?0:W;const dir=x0?-1:1;g.beginPath();g.moveTo(x0,y);g.lineTo(x0+dir*(40+R()*50),y);g.lineTo(x0+dir*(60+R()*60),y+24);g.lineTo(x0+dir*(110+R()*30),y+24);g.stroke();g.fillStyle='#ffffff';ell(g,x0+dir*(110+R()*30),y+24,3.4,3.4);g.fill();}g.restore();break;
    case 'flames':g.save();for(let i=0;i<14;i++){const x=R()*W,h=60+R()*110;const gr=g.createLinearGradient(0,H-h,0,H);gr.addColorStop(0,'rgba(255,230,80,0)');gr.addColorStop(.4,'rgba(255,140,40,.75)');gr.addColorStop(1,'rgba(232,40,30,.9)');g.fillStyle=gr;g.beginPath();g.moveTo(x-22,H);g.quadraticCurveTo(x-14,H-h*.5,x+R()*10-5,H-h);g.quadraticCurveTo(x+14,H-h*.5,x+22,H);g.fill();}g.restore();break;
    case 'waves':g.save();for(let k=0;k<3;k++){const y=H-60+k*22;g.fillStyle=['rgba(40,120,220,.85)','rgba(30,90,190,.9)','rgba(20,60,150,.95)'][k];g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=12)g.lineTo(x,y+Math.sin(x/34+k)*10);g.lineTo(W,H);g.fill();g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=4;g.beginPath();for(let x=0;x<=W;x+=12)g.lineTo(x,y+Math.sin(x/34+k)*10);g.stroke();}g.restore();break;
    case 'leaves':for(let i=0;i<22;i++){const x=R()*W,y=R()*H,s=5+R()*7;g.save();g.translate(x,y);g.rotate(R()*6);g.fillStyle=['#e8402a','#ff8a2a','#ffd23f'][i%3];g.beginPath();for(let k=0;k<5;k++){const a=-Math.PI/2+(k-2)*.6;g.moveTo(0,0);g.lineTo(Math.cos(a-.2)*s*.5,Math.sin(a-.2)*s*.5);g.lineTo(Math.cos(a)*s,Math.sin(a)*s);g.lineTo(Math.cos(a+.2)*s*.5,Math.sin(a+.2)*s*.5);}g.fill();g.restore();}break;
    case 'wind':g.save();g.strokeStyle='rgba(255,255,255,.8)';g.lineCap='round';for(let i=0;i<7;i++){const y=60+R()*380,x=R()*W*.5;g.lineWidth=2+R()*3;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+60,y-20,x+140,y+20,x+200+R()*60,y-10);g.stroke();}g.restore();break;
    case 'contrail':g.save();for(let i=0;i<3;i++){g.strokeStyle=`rgba(255,255,255,${.5-i*.12})`;g.lineWidth=14-i*4;g.lineCap='round';g.beginPath();g.moveTo(-20,H*.7-i*30);g.quadraticCurveTo(W*.5,H*.35-i*40,W+20,40-i*20);g.stroke();}g.restore();break;
  }
}
/* ----- 배경 (회화풍 · 팀 컬러 · 도시 원경) ----- */
function artBG(g,info,scene,col){
  const u=info.uni,k=info.city||S?.city||'seoul';const W=ART_W,H=ART_H;const R=rng((info.name||'x').length*13+scene.length);
  const dark=shade(u.c,.28),mid=shade(u.c,.6);
  if(scene==='lose'){g.fillStyle=lgr(g,0,0,0,H,[[0,'#0a0e2a'],[1,'#1c1840']]);g.fillRect(0,0,W,H);g.drawImage(panorama(k),0,0,160,140,-20,40,W+40,315);g.fillStyle='rgba(8,10,40,.72)';g.fillRect(0,0,W,H);
    g.strokeStyle='rgba(160,190,255,.35)';g.lineWidth=1.4;for(let i=0;i<90;i++){const x=R()*W,y=R()*H;g.beginPath();g.moveTo(x,y);g.lineTo(x-6,y+22);g.stroke();}
    g.strokeStyle='rgba(220,230,255,.8)';g.lineWidth=3;g.beginPath();g.moveTo(W*.8,0);g.lineTo(W*.72,90);g.lineTo(W*.8,110);g.lineTo(W*.68,220);g.stroke();return;}
  g.fillStyle=lgr(g,0,0,0,H,[[0,dark],[.55,mid],[1,shade(u.c,.18)]]);g.fillRect(0,0,W,H);
  g.save();g.globalAlpha=scene==='special'?.35:.8;g.imageSmoothingEnabled=true;g.drawImage(panorama(k),0,0,160,140,-30,scene==='card'?120:150,W+60,330);g.restore();
  g.fillStyle=lgr(g,0,0,0,H,[[0,'rgba(10,6,40,.55)'],[.5,'rgba(10,6,40,0)'],[1,'rgba(10,6,40,.6)']]);g.fillRect(0,0,W,H);
  const cx=W*.52,cy=H*.42;
  if(scene==='special'||scene==='win'){const n=scene==='special'?70:28;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+R()*.05,w=.012+R()*.03;g.fillStyle=scene==='win'?`rgba(255,226,120,${.14+R()*.2})`:rgba(i%3?col:'#ffffff',.12+R()*.22);
    g.beginPath();g.moveTo(cx+Math.cos(a)*40,cy+Math.sin(a)*40);g.lineTo(cx+Math.cos(a-w)*700,cy+Math.sin(a-w)*700);g.lineTo(cx+Math.cos(a+w)*700,cy+Math.sin(a+w)*700);g.closePath();g.fill();}}
  // KOF풍 붓 터치 스플래시 (팀 컬러 → 불꽃)
  g.save();g.translate(cx,cy);const splash=(rad,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<=40;i++){const a=i/40*Math.PI*2;const r=rad*(.72+.28*Math.sin(a*5+1.3)+(i%3===0?.35*R():0));const sp=i%4===0?1.35:1;g.lineTo(Math.cos(a)*r*sp*1.15,Math.sin(a)*r*sp*.9);}g.closePath();g.fill();};
  splash(scene==='card'?150:170,rgba(u.c2==='#ffffff'?'#ffffff':u.c2,.22));splash(scene==='card'?120:140,rgba(col,.38));splash(scene==='card'?88:100,rgba(mixc(col,'#ffffff',.4),.3));g.restore();
  // 하프톤 점
  g.fillStyle='rgba(255,255,255,.08)';for(let y=0;y<H;y+=9)for(let x=(y/9)%2*4.5;x<W;x+=9){const d=Math.hypot(x-cx,y-cy)/400;const r=1+d*2.2;if(d>.55){g.beginPath();g.arc(x,y,r,0,7);g.fill();}}
  if(scene==='win'){const cf=['#ff5a6a','#ffd23f','#4cc3ee','#41e08f','#ffffff'];for(let i=0;i<70;i++){g.save();g.translate(R()*W,R()*H);g.rotate(R()*6);g.fillStyle=cf[i%5];g.fillRect(-3,-1.5,6,3);g.restore();}}
}
function celPal(L,u,extra=[]){
  const sk=SKINS[L.skin]||SKINS[0],hr=HAIRS[L.hairC]||HAIRS[0];
  const base=[sk[0],sk[1],hr[0],hr[1],u.c,u.c2==='#ffffff'?'#eef2fa':u.c2,irisOf(L),'#e8203a','#c89050','#26306a','#ff5a6a','#26262e','#ffd23f','#ff6aa0','#7fe0ff','#9aa4bd','#3aa04a','#ff9a1a','#f0d27a','#7a4a2a','#2a3a8a','#c8a46a','#14b3a8','#8a92aa','#f4e0c4',...extra];
  const out=['#ffffff','#160c22','#ffd0d8','#ff8a9a','#7a1a2a','#5a1424','#a04a50'];for(const b of base){out.push(shade(b,.62),b,mixc(b,'#ffffff',.32));}
  return [...new Set(out)].map(h=>{const n=parseInt(h.slice(1),16);return [n>>16,(n>>8)&255,n&255];});}
function posterize(c,pal){const g=c.getContext('2d');const im=g.getImageData(0,0,c.width,c.height),d=im.data;const memo=new Map();
  for(let i=0;i<d.length;i+=4){const a=d[i+3];if(a<20){d[i+3]=0;continue;}const r=d[i],gg=d[i+1],b=d[i+2];const k=((r>>3)<<10)|((gg>>3)<<5)|(b>>3);let p=memo.get(k);
    if(!p){let best=0,bd=1e9;for(let j=0;j<pal.length;j++){const q=pal[j];const dr=r-q[0],dg=gg-q[1],db=b-q[2];const dd=dr*dr*.3+dg*dg*.59+db*db*.11;if(dd<bd){bd=dd;best=j;}}p=pal[best];memo.set(k,p);}
    d[i]=p[0];d[i+1]=p[1];d[i+2]=p[2];d[i+3]=a>140?255:a;}g.putImageData(im,0,0);}
const tintC=(src,colr)=>{const [t,tg]=cvs(src.width,src.height);tg.drawImage(src,0,0);tg.globalCompositeOperation='source-in';tg.fillStyle=colr;tg.fillRect(0,0,t.width,t.height);return t;};
/* ----- 장면 렌더 ----- */
function artScene(info,scene){
  const A=info.ace&&ACE_ART[info.ace]?ACE_ART[info.ace][scene]:null;const SA=(STYLE_ART[info.style]||{})[scene]||{};
  const pose={...ART_G[scene],...(SA.pose||{}),...(A?.pose||{})};const col=STYLE_COL[info.style]||'#ffd23f';
  const L=info.look;const B=illBody(L);const def={look:L,uni:info.uni,hand:info.hand,grip:info.grip,rubber:info.rubber,body:B};
  const K=rigSkel(B,pose);const top=K.head[1]-12;const bs=(BODY_SCALE[L.body]||1);
  const sc={card:3.75,special:4.1,win:3.55,lose:4.7}[scene]*(L.body==='kid'?1.1:1)*Math.sqrt(bs);const topY={card:70,special:78,win:62,lose:46}[scene];
  const mir=info.hand!=='L';
  const [c,g]=cvs(ART_W,ART_H);artBG(g,info,scene,col);
  const fxs=[...(A?.fx||[])];const pre=A?.pre||[],post=A?.post||[];
  for(const f of pre.filter(x=>x==='contrail'))drawFx(g,f,ART_W,ART_H,col);
  // 캐릭터 레이어
  const [cc,cg]=cvs(ART_W,ART_H);cg.save();cg.translate(ART_W/2,topY-top*sc);if(scene==='special')cg.rotate(mir?.1:-.1);cg.scale(sc*(mir?-1:1),sc);cg.translate(-K.shX,0);
  const OL=2.6/sc,OC='#160c22';cg.lineCap='round';cg.lineJoin='round';
  for(const p of pre.filter(x=>x!=='contrail'))drawProp(cg,p,K,B,OC,OL);
  const K2=drawRigVec(cg,def,pose,'front',OL,1.25);
  for(const p of post)drawProp(cg,p,K2,B,OC,OL);
  cg.restore();
  posterize(cc,celPal(L,info.uni));
  // 오라 · 펜선 실루엣 · 본체 · 림라이트
  g.save();g.shadowColor=col;g.shadowBlur=30;g.globalAlpha=.8;g.drawImage(tintC(cc,col),0,0);g.restore();
  const oc=tintC(cc,OC);for(const [dx,dy] of [[-3,0],[3,0],[0,-3],[0,3],[-2,-2],[2,2],[-2,2],[2,-2]])g.drawImage(oc,dx,dy);
  g.drawImage(cc,0,0);
  const [rc,rgc]=cvs(ART_W,ART_H);rgc.drawImage(cc,0,0);rgc.globalCompositeOperation='destination-out';rgc.drawImage(cc,mir?6:-6,5);rgc.globalCompositeOperation='source-in';rgc.fillStyle=mixc(col,'#ffffff',.6);rgc.fillRect(0,0,ART_W,ART_H);
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=.8;g.drawImage(rc,0,0);g.restore();
  // 전경 효과
  for(const f of fxs)drawFx(g,f,ART_W,ART_H,col);
  if(scene==='special'){g.save();g.globalCompositeOperation='screen';const bx=mir?70:290,by=110;g.fillStyle=rgr(g,bx,by,2,70,[[0,'rgba(255,255,255,.95)'],[.3,rgba(col,.7)],[1,rgba(col,0)]]);g.fillRect(bx-80,by-80,160,160);g.restore();
    g.fillStyle='#ffffff';ell(g,bx,by,11,11);g.fill();g.strokeStyle=OC;g.lineWidth=3;g.stroke();}
  if(scene==='win'){for(let i=0;i<10;i++){const R=rng(i+5);star4(g,20+R()*320,20+R()*300,6+R()*10,i%2?'#ffffff':'#ffe24a');}}
  return c;
}
/* ----- 카드 프레임 (KOF 타이틀풍 이름 로고) ----- */
function artFrame(g,info){
  const W=ART_W,H=ART_H,col=STYLE_COL[info.style]||'#ffd23f';const rare=RARE[info.talent]||RARE.B;
  g.fillStyle=lgr(g,0,H-150,0,H,[[0,'rgba(6,4,30,0)'],[.45,'rgba(6,4,30,.75)'],[1,'rgba(6,4,30,.95)']]);g.fillRect(0,H-150,W,150);
  g.lineWidth=10;g.strokeStyle=lgr(g,0,0,W,H,[[0,rare[0]],[.45,rare[1]],[.6,rare[0]],[1,rare[2]]]);rrect(g,5,5,W-10,H-10,16);g.stroke();
  g.lineWidth=2;g.strokeStyle='#160c22';rrect(g,11,11,W-22,H-22,11);g.stroke();
  const ns=TALENT_STARS[info.talent]||3;for(let i=0;i<ns;i++){const x=32+i*22,y=36;g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?4.4:10;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}g.closePath();g.fillStyle=lgr(g,0,y-10,0,y+10,[[0,'#fff6c0'],[1,'#ffb020']]);g.fill();g.strokeStyle='#4a1a04';g.lineWidth=2;g.stroke();}
  g.fillStyle=col;ell(g,W-44,44,26,26);g.fill();g.lineWidth=4;g.strokeStyle='#ffffff';g.stroke();g.lineWidth=2;g.strokeStyle='#160c22';ell(g,W-44,44,29,29);g.stroke();
  g.fillStyle='#160c22';g.font='8px "Press Start 2P"';g.textAlign='center';g.textBaseline='middle';g.fillText(STYLE_CODE[info.style]||'',W-44,45);
  // 이름 로고
  g.textAlign='left';g.textBaseline='alphabetic';const nm=info.name||'';g.font='44px "Do Hyeon", Galmuri11, sans-serif';g.lineJoin='round';
  const nx=24,ny=H-56;g.lineWidth=12;g.strokeStyle='#0a0a3a';g.strokeText(nm,nx+3,ny+4);g.strokeText(nm,nx,ny);g.lineWidth=5;g.strokeStyle='#ffffff';g.strokeText(nm,nx,ny);
  g.fillStyle=lgr(g,0,ny-38,0,ny,[[0,'#fff8a0'],[.45,'#ffc81a'],[.7,'#ff7a1a'],[1,'#e8301a']]);g.fillText(nm,nx,ny);
  if(info.arch){g.font='bold 13px Galmuri11, sans-serif';const tw=g.measureText(info.arch).width;g.fillStyle=col;g.beginPath();g.moveTo(nx,ny-58);g.lineTo(nx+tw+20,ny-58);g.lineTo(nx+tw+12,ny-40);g.lineTo(nx-6,ny-40);g.closePath();g.fill();g.fillStyle='#160c22';g.fillText(info.arch,nx+5,ny-44);}
  g.font='bold 13px Galmuri11, sans-serif';g.fillStyle='#dfe6ff';g.fillText(`${info.lv?'Lv.'+info.lv:'ACE'} · ${(STYLES[info.style]||{}).ko||''} · ${info.hand==='L'?'왼손':'오른손'}`,nx,H-28);
  g.font='9px "Press Start 2P"';g.textAlign='right';g.fillStyle=mixc(info.uni.c2==='#ffffff'?'#bff4ff':info.uni.c2,'#ffffff',.3);g.fillText(info.team||'',W-24,H-26);g.textAlign='left';
  g.fillStyle=lgr(g,0,0,W,H,[[0,'rgba(255,255,255,0)'],[.44,'rgba(255,255,255,0)'],[.5,'rgba(255,255,255,.14)'],[.56,'rgba(255,255,255,0)'],[1,'rgba(255,255,255,0)']]);g.fillRect(0,0,W,H);
}
/* ----- 포토카드 (직접 만든 선수 · 폴라로이드) ----- */
function photoCard(info,img){
  const [c,g]=cvs(ART_W,ART_H);const R=rng((info.name||'x').length*7);
  g.fillStyle=lgr(g,0,0,ART_W,ART_H,[[0,'#ffd6e8'],[1,'#c8d8ff']]);g.fillRect(0,0,ART_W,ART_H);
  for(let i=0;i<40;i++){g.fillStyle=['rgba(255,255,255,.5)','rgba(255,160,200,.4)','rgba(150,190,255,.4)'][i%3];const x=R()*ART_W,y=R()*ART_H;star4(g,x,y,3+R()*5,g.fillStyle);}
  g.save();g.translate(ART_W/2,ART_H/2);g.rotate(-.035);g.translate(-ART_W/2,-ART_H/2);
  g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=14;g.shadowOffsetY=6;g.fillStyle='#fdfcf8';g.fillRect(26,24,308,448);g.shadowColor='transparent';
  const px=42,py=40,pw=276,ph=330;g.fillStyle='#22263a';g.fillRect(px,py,pw,ph);
  g.save();g.beginPath();g.rect(px,py,pw,ph);g.clip();
  if(img){const sc=Math.max(pw/img.width,ph/img.height);g.imageSmoothingEnabled=true;g.drawImage(img,px+(pw-img.width*sc)/2,py+(ph-img.height*sc)/2,img.width*sc,img.height*sc);}
  else{const a=artScene(info,'card');g.drawImage(a,20,20,320,430,px,py,pw,ph);}
  g.restore();
  g.fillStyle='#2a2a3a';g.font='bold 24px Galmuri11, sans-serif';g.fillText(info.name||'',px,py+ph+40);
  g.font='11px Galmuri11, sans-serif';g.fillStyle='#6a6a7a';g.fillText(`${info.team||''} TRAINEE · ${(STYLES[info.style]||{}).ko||''}`,px,py+ph+62);
  g.fillStyle='#e8402a';g.font='10px "Press Start 2P"';g.textAlign='right';g.fillText('2026.10',px+pw,py+ph+40);g.textAlign='left';
  for(const [x,y,r] of [[60,22,-.5],[300,22,.45]]){g.save();g.translate(x,y);g.rotate(r);g.fillStyle='rgba(240,220,160,.75)';g.fillRect(-28,-9,56,18);g.restore();}
  g.fillStyle='#ff6aa0';g.beginPath();const hx=px+pw-18,hy=py+ph+56;g.moveTo(hx,hy+6);g.bezierCurveTo(hx-12,hy-4,hx-6,hy-12,hx,hy-4);g.bezierCurveTo(hx+6,hy-12,hx+12,hy-4,hx,hy+6);g.fill();
  g.restore();return c;}
/* 공개 API(illustCard)는 v8 도트 엔진(29-pxart.js)으로 이전됨 */

/* ================= v8 도트 셀 일러스트 엔진 (PX) =================
   180×252 네이티브 도트(디자인 좌표 120×168 × k1.5)에 직접 그림 → ×2 정수 확대
   부드러움: 외곽·안쪽 계단 모서리 안티앨리어싱 + 명암 경계 스무딩
   ① 파트 라벨맵(4× 슈퍼샘플 다수결) ② 실린더+캐스트 셀 명암(색조 이동 램프) ③ 셀아웃 외곽선 ④ 도트 클린업
   ⑤ 품질 결정 부위(눈·입·눈썹·손가락·안경)는 픽셀 단위 템플릿으로 직접 찍음 */
const PXW=120,PXH=168,PXS=4,PXK=1.5,PX_INK='#1a0e2a';
const mix32=(a,b,t,al=255)=>{const f=(s)=>Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t);return ((al<<24)|(f(16)<<16)|(f(8)<<8)|f(0))>>>0;};
const pxN=h=>{const n=parseInt(h.slice(1),16);return ((255<<24)|((n&255)<<16)|(n&0xff00)|(n>>16))>>>0;};
const pxHex=v=>'#'+[v&255,(v>>8)&255,(v>>16)&255].map(x=>x.toString(16).padStart(2,'0')).join('');
// 색조 이동 램프: d(딥) s(그림자) b(기본) h(하이라이트) l(선)
function pxRamp(base,kind='cloth'){
  if(kind==='skin')return {d:mixc(shade(base,.74),'#6a1a46',.36),s:mixc(shade(base,.92),'#c4486a',.26),b:base,h:mixc(base,'#fff6ec',.5),l:mixc(shade(base,.42),'#3a0a2a',.5)};
  if(kind==='hair')return {d:mixc(shade(base,.5),'#140a3a',.4),s:mixc(shade(base,.72),'#2a1a6a',.22),b:base,h:mixc(base,'#f4f0ff',.42),l:mixc(shade(base,.3),'#0c0618',.6)};
  if(kind==='white')return {d:'#8a86b8',s:'#c4c4e4',b:base,h:'#ffffff',l:'#4a4278'};
  if(kind==='metal')return {d:mixc(shade(base,.45),'#1a1040',.3),s:mixc(shade(base,.7),'#3a2a6a',.2),b:base,h:'#ffffff',l:mixc(shade(base,.3),'#0c0618',.6)};
  return {d:mixc(shade(base,.5),'#1a0a4a',.32),s:mixc(shade(base,.74),'#3a1a7a',.2),b:base,h:mixc(base,'#fffbe8',.32),l:mixc(shade(base,.32),'#140828',.55)};
}
// 재질별 명암 임계값: s(그림자 시작) d(딥 시작) dw(딥 폭) h(하이라이트 끝) hw(하이 폭) cast(캐스트 거리)
const PX_MAT={skin:{s:.7,d:2,dw:0,h:0,hw:0,cast:5},cloth:{s:.6,d:.86,dw:1,h:.14,hw:1,cast:4},hair:{s:.6,d:.84,dw:1,h:0,hw:0,cast:3},
  gloss:{s:.62,d:.9,dw:1,h:.22,hw:2,cast:3},flat:{s:.66,d:2,dw:0,h:0,hw:0,cast:3},white:{s:.64,d:.9,dw:1,h:0,hw:0,cast:4},none:{s:9,d:9,dw:0,h:0,hw:0,cast:0}};
class PXL{
  constructor(w=PXW,h=PXH,mir=false,k=1,o={}){this.w=w;this.h=h;this.mir=mir;this.k=k;this.ox=o.ox||0;this.oy=o.oy||0;this.ss=o.ss||PXS;const SS=this.ss;this.parts=[null];this.mats={};this.grps=['_'];
    {const mk=()=>{const c=document.createElement('canvas');c.width=Math.round(w*SS);c.height=Math.round(h*SS);return [c,c.getContext('2d',{willReadFrequently:true})];};[this.c,this.g]=mk();[this.oc,this.og]=mk();} // 픽셀을 바로 읽어 오므로 CPU 캔버스로 만듦 (기기에서 굽는 시간 단축)
    for(const g of [this.g,this.og]){g.setTransform(mir?-SS*k:SS*k,0,0,SS*k,mir?(w-this.ox)*SS:this.ox*SS,this.oy*SS);g.lineJoin='round';g.lineCap='round';}
    this.stamps=[];}
  mat(name,base,kind,cls){this.mats[name]={...pxRamp(base,kind),cls:cls||({skin:'skin',hair:'hair',white:'white',metal:'gloss'}[kind]||'cloth')};return name;}
  gi(n){let i=this.grps.indexOf(n);if(i<0){i=this.grps.length;this.grps.push(n);}return i;}
  part(mat,grp,fn,o={}){const id=this.parts.length;this.parts.push({id,mat,grp:this.gi(grp),...o});const g=this.g;const c=`rgb(${id},${(id*53+17)&255},211)`;g.fillStyle=c;g.strokeStyle=c;g.save();fn(g);g.restore();return id;}
  // 명암 오버레이: k=1 그림자 2 딥 3 하이 4 기본 5 림 · grp 지정 시 해당 그룹에만
  ovl(k,grp,fn){const gi=grp?this.gi(grp):0;const g=this.og;const c=`rgb(${k*50},${gi*4},99)`;g.fillStyle=c;g.strokeStyle=c;g.save();fn(g);g.restore();}
  stamp(fn){this.stamps.push(fn);}
  // 슈퍼샘플 다수결
  resolve(){
    const {w,h}=this,PXS=this.ss,W=w*PXS;const d=this.g.getImageData(0,0,W,h*PXS).data,od=this.og.getImageData(0,0,W,h*PXS).data;
    const lab=new Uint8Array(w*h),ov=new Uint8Array(w*h),ovg=new Uint8Array(w*h);const cnt=new Uint16Array(256),oc=new Uint16Array(6),seen=[];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){let bg=0;seen.length=0;oc.fill(0);let ovG=0;
      for(let sy=0;sy<PXS;sy++)for(let sx=0;sx<PXS;sx++){const i=((y*PXS+sy)*W+x*PXS+sx)*4;
        const a=d[i+3];if(a===0)bg++;else if(a===255&&d[i+2]===211){const id=d[i];if(((id*53+17)&255)===d[i+1]){if(!cnt[id])seen.push(id);cnt[id]++;}}
        if(od[i+3]===255&&od[i+2]===99&&od[i]%50===0&&od[i+1]%4===0){oc[od[i]/50]++;ovG=od[i+1]/4;}}
      let best=0,bc=0;for(const id of seen){if(cnt[id]>bc||(cnt[id]===bc&&id>best)){bc=cnt[id];best=id;}cnt[id]=0;}
      const j=y*w+x;lab[j]=bc>=bg&&bc>0?best:0;let k=0,kc=0;for(let q=1;q<6;q++)if(oc[q]>kc){kc=oc[q];k=q;}if(kc>=PXS*PXS/2-1){ov[j]=k;ovg[j]=ovG;}}
    // 외톨이 픽셀 정리
    const l2=lab.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const j=y*w+x,v=lab[j];const n=[lab[j-1],lab[j+1],lab[j-w],lab[j+w]];if(n.includes(v))continue;
      const m=new Map();for(const q of n)m.set(q,(m.get(q)||0)+1);for(const [q,c] of m)if(c>=3)l2[j]=q;}
    this.lab=l2;this.ov=ov;this.ovg=ovg;return this;}
  // 셀 명암
  shadeTones(L={x:-.6,y:-.8},rim=null){
    const {w,h,lab,parts}=this;let lx=L.x,ly=L.y;if(this.mir)lx=-lx;const n=Math.hypot(lx,ly);lx/=n;ly/=n;
    const GA=new Int16Array(w*h);for(let i=0;i<w*h;i++)GA[i]=lab[i]?parts[lab[i]].grp:0;const tone=new Int8Array(w*h).fill(-1);this.tone=tone;
    const march=(x,y,dx,dy,G,max)=>{let fx=x+.5,fy=y+.5;for(let k=1;k<=max;k++){fx+=dx;fy+=dy;const xi=fx|0,yi=fy|0;if(fx<0||fy<0||xi>=w||yi>=h)return k+24;if(GA[yi*w+xi]!==G)return k;}return max+1;};
    const marchP=(x,y,dx,dy,id,max)=>{let fx=x+.5,fy=y+.5;for(let k=1;k<=max;k++){fx+=dx;fy+=dy;const xi=Math.floor(fx),yi=Math.floor(fy);if(xi<0||yi<0||xi>=w||yi>=h)return k+24;if(lab[yi*w+xi]!==id)return k;}return max+1;};
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,id=lab[i];if(!id)continue;const P=parts[id];const cls=P.cls||this.mats[P.mat].cls;const M=PX_MAT[cls]||PX_MAT.cloth;const G=P.grp;
      const d1=march(x,y,lx,ly,G,60),d2=march(x,y,-lx,-ly,G,60);const t=d1/(d1+d2);
      let cast=false;if(M.cast&&!P.nocast){let fx=x+.5,fy=y+.5;for(let k=1;k<=M.cast*this.k;k++){fx+=lx;fy+=ly;const xi=Math.floor(fx),yi=Math.floor(fy);if(xi<0||yi<0||xi>=w||yi>=h)break;const q=lab[yi*w+xi];if(q>id&&parts[q].grp!==G&&!parts[q].nocastby){cast=true;break;}}}
      let tn=2;if(t>M.s||cast)tn=1;
      if(P.lock&&tn===2){const e1=marchP(x,y,lx,ly,id,30),e2=marchP(x,y,-lx,-ly,id,30),tp=e1/(e1+e2);if(tp>.68)tn=1;else if(tp<.3&&e1<=Math.round(this.k)&&t<.5)tn=3;}if(t>M.d&&d2<=M.dw)tn=0;if(cast&&t>M.s+.12&&cls!=='skin')tn=0;if(!cast&&M.h&&t<M.h&&d1<=Math.round(M.hw*this.k))tn=3;
      if(P.flat)tn=P.flat;
      const o=this.ov[i];if(o&&(!this.ovg[i]||this.ovg[i]===G)){tn=o===1?1:o===2?0:o===3?3:o===4?2:tn;if(o===5)tn=5;}
      tone[i]=tn;}
    // 명암 경계 스무딩 (같은 파트 3×3 다수결 · 2회)
    let src=tone;for(let pass=0;pass<2;pass++){const t2=src.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;const tv=src[i];if(tv<0||tv===5)continue;const id=lab[i];
      const cnt=[0,0,0,0,0,0];let same=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const j=i+dy*w+dx;if(lab[j]!==id)continue;same++;const q=src[j];if(q>=0&&q<6)cnt[q]++;}
      if(same<5||cnt[tv]>=2)continue;let b=tv,bc=0;for(let q=0;q<5;q++)if(cnt[q]>bc){bc=cnt[q];b=q;}if(bc>=5)t2[i]=b;}src=t2;}
    const t2=src;
    this.tone=t2;this.L={x:lx,y:ly};this.rim=rim;return this;}
  // 색 합성 + 셀아웃
  compose(){
    const {w,h,lab,parts,tone}=this;const col=new Uint32Array(w*h);const ink=pxN(PX_INK);const {x:lx,y:ly}=this.L;
    const MC={};for(const [k,m] of Object.entries(this.mats))MC[k]={t:[pxN(m.d),pxN(m.s),pxN(m.b),pxN(m.h),0,pxN(this.rim||m.h)],l2:pxN(mixc(m.l,PX_INK,.35)),l1:pxN(m.d),ol:pxN(mixc(m.l,PX_INK,.25))};
    const PM=parts.map(P=>P?MC[P.mat]:null);
    for(let i=0;i<w*h;i++){const id=lab[i];if(!id)continue;col[i]=PM[id].t[tone[i]<0?2:tone[i]];}
    // 내부선: 위 파트(z 높음)의 가장자리에 그림
    const out=col.slice();const olm=new Uint8Array(w*h);this.olm=olm;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,id=lab[i];if(!id)continue;const P=parts[id];if(P.noline)continue;let line=0;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const q=lab[yy*w+xx];if(!q||q>=id)continue;const Q=parts[q];
        if(Q.grp!==P.grp){if(!P.soft){line=2;break;}line=Math.max(line,1);}else if(P.edge&&(Q.mat!==P.mat||P.edge===2))line=Math.max(line,1);}
      if(line===2){out[i]=PM[id].l2;olm[i]=2;}else if(line===1){out[i]=PM[id].l1;olm[i]=3;}}
    // 외곽선: 배경 픽셀 쪽에 1px (밝은 쪽은 재질 선색, 그늘 쪽은 잉크)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(lab[i])continue;let best=0,bd=-9;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const q=lab[yy*w+xx];if(!q||parts[q].nooutline)continue;const dd=-(dx*lx+dy*ly);if(dd>bd){bd=dd;best=q;}}
      if(best){out[i]=bd>.35?PM[best].ol:ink;olm[i]=1;}}
    this.col=out;
    // 림 라이트 (뒤쪽 역광 1px)
    if(this.rimDir){const [rx,ry]=this.rimDir;const rdx=this.mir?-rx:rx;const rc=pxN(this.rim||'#ffffff');for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!lab[i]||parts[lab[i]].norim)continue;const xx=x+rdx,yy=y+ry;if(xx<0||yy<0||xx>=w||yy>=h)continue;if(!lab[yy*w+xx]&&out[yy*w+xx]===ink)out[i]=rc;}}
    if(this.smooth!==false)this.aa();
    for(const s of this.stamps)s(this);
    return this;}
  // 계단 모서리 안티앨리어싱: ①배경 쪽 반투명 선 ②안쪽 채움 모서리 혼합 ③명암 경계 모서리 혼합
  aa(){const {w,h,lab,olm}=this;const c=this.col,out=c.slice();const P=[[0,-1,-1,0],[0,-1,1,0],[0,1,-1,0],[0,1,1,0]];
    const at=(x,y)=>x<0||y<0||x>=w||y>=h?-1:y*w+x;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;
      for(const [ax,ay,bx,by] of P){const a=at(x+ax,y+ay),b=at(x+bx,y+by),o1=at(x-ax,y-ay),o2=at(x-bx,y-by);if(a<0||b<0)continue;
        if(!c[i]){ // ① 배경 픽셀이 선 두 개에 L자로 끼임
          if(olm[a]&&olm[b]&&olm[a]!==3&&olm[b]!==3&&(o1<0||!c[o1])&&(o2<0||!c[o2])){out[i]=mix32(c[a],c[b],.5,110);break;}continue;}
        if(olm[i]||!lab[i])continue;
        if(olm[a]&&olm[b]&&olm[a]===olm[b]&&o1>=0&&o2>=0&&!olm[o1]&&!olm[o2]&&lab[o1]===lab[i]&&lab[o2]===lab[i]){out[i]=mix32(c[i],c[a],.42);break;} // ②
        if(lab[a]===lab[i]&&lab[b]===lab[i]&&!olm[a]&&!olm[b]&&c[a]===c[b]&&c[a]!==c[i]&&o1>=0&&o2>=0&&c[o1]===c[i]&&c[o2]===c[i]){out[i]=mix32(c[i],c[a],.45);break;} // ③
      }}
    this.col=out;}
  // 픽셀 직접 찍기 (논리 좌표 → 미러 반영)
  X(x){return this.mir?this.w-1-x:x;}
  D(x,y){return [this.ox+x*this.k,this.oy+y*this.k];}
  at(x,y){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=this.w||y>=this.h)return -1;return y*this.w+this.X(x);}
  pset(x,y,c,cond){const i=this.at(x,y);if(i<0)return;if(cond&&!cond(this.lab[i],i))return;this.col[i]=typeof c==='number'?c:pxN(c);}
  isMat(...ms){return (id)=>id&&ms.includes(this.parts[id].mat);}
  map(rows,x0,y0,pal,cond,flip=false){rows.forEach((r,j)=>{const n=r.length;for(let i=0;i<n;i++){const ch=r[i];const c=pal[ch];if(!c)continue;this.pset(x0+(flip?n-1-i:i),y0+j,c,cond);}});}
  line(x0,y0,x1,y1,c,cond){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;for(let n=0;n<300;n++){this.pset(x0,y0,c,cond);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx;}if(e2<=dx){e+=dx;y0+=sy;}}}
  toCanvas(){const [c,g]=cvs(this.w,this.h);const im=g.createImageData(this.w,this.h);new Uint32Array(im.data.buffer).set(this.col);g.putImageData(im,0,0);return c;}
}
/* ----- 라벨 도형 헬퍼 (네이티브 픽셀 단위) ----- */
function crSpline(pts,n=6){if(pts.length<3)return pts.flatMap((p,i)=>i<pts.length-1?Array.from({length:n},(_,k)=>{const t=k/n,q=pts[i+1];return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,(p[2]??0)+((q[2]??0)-(p[2]??0))*t];}):[p]);
  const out=[];for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
    for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;const f=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);out.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1]),p1[2]+(p2[2]-p1[2])*t]);}}
  out.push(pts[pts.length-1]);return out;}
// 굵기 변화 튜브 (점: [x,y,r])
function pxTube(g,pts,n=6){const s=crSpline(pts,n);const L=[],R=[];
  for(let i=0;i<s.length;i++){const a=s[Math.max(0,i-1)],b=s[Math.min(s.length-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const m=Math.hypot(dx,dy)||1;dx/=m;dy/=m;const r=s[i][2];L.push([s[i][0]-dy*r,s[i][1]+dx*r]);R.push([s[i][0]+dy*r,s[i][1]-dx*r]);}
  g.beginPath();L.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));for(let i=R.length-1;i>=0;i--)g.lineTo(R[i][0],R[i][1]);g.closePath();g.fill();
  g.beginPath();g.arc(s[0][0],s[0][1],s[0][2],0,7);g.fill();const e=s[s.length-1];g.beginPath();g.arc(e[0],e[1],e[2],0,7);g.fill();}
// 머리카락 락: 뿌리 → 제어점 → 끝 (뾰족)
function pxLock(g,r,c,t,w0,w1=0,curve=.8){const pts=[];for(let i=0;i<=10;i++){const u=i/10;const x=(1-u)*(1-u)*r[0]+2*(1-u)*u*c[0]+u*u*t[0],y=(1-u)*(1-u)*r[1]+2*(1-u)*u*c[1]+u*u*t[1];pts.push([x,y,w0*Math.pow(1-u,curve)+w1*u]);}
  const L=[],R=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(10,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const m=Math.hypot(dx,dy)||1;dx/=m;dy/=m;const q=pts[i][2];L.push([pts[i][0]-dy*q,pts[i][1]+dx*q]);R.push([pts[i][0]+dy*q,pts[i][1]-dx*q]);}
  g.beginPath();L.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));for(let i=R.length-1;i>=0;i--)g.lineTo(R[i][0],R[i][1]);g.closePath();g.fill();}
function pxPoly(g,pts){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}
function pxEll(g,x,y,rx,ry,rot=0){g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot,0,7);g.fill();}
// 좌표 변환기 (머리 로컬 → 캔버스)
const pxXf=(ox,oy,s=1,rot=0)=>(x,y)=>[ox+(x*Math.cos(rot)-y*Math.sin(rot))*s,oy+(x*Math.sin(rot)+y*Math.cos(rot))*s];

/* ================= v8 도트 캐릭터 빌더: 얼굴 · 헤어 · 몸 · 팔 · 라켓 ================= */
// 체형 파라미터 (sh 어깨 반폭 · arm 위팔 반경 · fa 아래팔 반경 · nk 목 폭 · wa 허리 반폭 · hs 머리 배율 · trap 승모근 · nl 목 길이)
const PXBODY={slim:{sh:25,arm:6,fa:5,nk:9,wa:18,hs:1,trap:2,nl:7,ua:42,fl:36},std:{sh:28,arm:7,fa:5.8,nk:10,wa:21,hs:1,trap:3,nl:6,ua:44,fl:38},
  big:{sh:41,arm:13,fa:11,nk:17,wa:38,hs:.86,trap:9,nl:1,belly:1,ua:46,fl:40},muscle:{sh:36,arm:11.6,fa:9.4,nk:14,wa:23,hs:.93,trap:6,nl:3,ua:45,fl:39},
  kid:{sh:20,arm:5.2,fa:4.5,nk:8,wa:17,hs:1.06,trap:1,nl:5,ua:36,fl:31},elder:{sh:25,arm:5.8,fa:5,nk:9,wa:21,hs:1,trap:2,nl:6,ua:42,fl:36}};
/* ----- 눈 생성기 (픽셀 규칙 · 손작업 방식) -----
   K 속눈썹 · L 아랫속눈썹 · W 흰자 · w 흰자그늘 · I/i/j 홍채(기본/어둠/반사) · P 동공 · H 하이라이트 */
function pxEyeRows({w=8,h=7,type='round',ex='normal',far=false,lx=0,ly=0,masc=false}){
  const lt=Math.max(masc?1:2,Math.round(h/(masc?6:4.2))),O=lt;const W=w+3,HH=h+lt+5,g=Array.from({length:HH},()=>Array(W).fill('.'));const set=(x,y,c)=>{x+=1;y+=O-2;if(x>=0&&y>=0&&x<W&&y<HH)g[y][x]=c;};
  const rows=()=>{const r=g.map(r=>r.join(''));r.off=O-2;return r;};
  if(ex==='win'||ex==='blink'){for(let x=0;x<w;x++){const u=(x+.5)/w,s=Math.sin(Math.PI*u);
      if(ex==='win'){const y=2+Math.round(2.4*(1-s));set(x,y,'K');if(u>.18&&u<.85)set(x,y-1,'K');}
      else{const y=Math.round(h*.55)+Math.round(1.2*s);set(x,y,'K');if(u>.5)set(x,y+0,'K');}}
    if(ex==='blink'){const y=Math.round(h*.55);set(w,y,'K');set(w,y-1,'K');}else{set(w,4,'K');}
    return rows();}
  const top=[],bot=[];
  const q=Math.max(1,h/8);
  for(let x=0;x<w;x++){const u=(x+.5)/w,s=Math.sin(Math.PI*u);let t=2+Math.round(1.7*q*(1-s)),b=h+1-Math.round(1.5*q*(1-s));
    if(type==='sharp'){t+=Math.round((.9-1.6*u)*q);b-=Math.round((.4+.9*u)*q);}
    if(type==='sleepy'){t=2+Math.round(h*.36)+Math.round(.8*q*(1-s));}
    if(ex==='fire'||ex==='roar')t+=Math.round((2.3*(1-u)*(1-u)+.2)*q*(q>1?1.5:1));
    if(ex==='smirk')t+=Math.round(q);if(ex==='sad'||ex==='lose')t+=Math.round(2.2*u*u*q);if(ex==='grit')t+=Math.round((1.8*(1-u)*(1-u)+.4)*q);
    if(ex==='shock'){t-=1;b+=0;}
    top.push(t);bot.push(Math.max(t+1,b));}
  const ymin=Math.min(...top),ymax=Math.max(...bot);
  const small=ex==='roar'||ex==='shock';
  const cx=(w-1)/2+lx+(far?.2:-.2),cy=(ymin+ymax)/2+.4+ly+(ex==='sad'||ex==='lose'?1:0);const rx=w*(small?.2:masc?.29:.34),ry=h*(small?.24:masc?.46:.43);
  for(let x=0;x<w;x++)for(let y=top[x];y<=bot[x];y++){const dx=(x-cx)/rx,dy=(y-cy)/ry;let c;
    if(dx*dx+dy*dy<=1.05){const rel=(y-(cy-ry))/(2*ry);c=rel<.34||y===top[x]?'i':rel>.7?'j':'I';const px=(x-cx)/(rx*.44),py=(y-cy+.3)/(ry*.46);if(px*px+py*py<=1&&!small)c='P';if(small&&dx*dx+dy*dy<.35)c='P';}
    else c=y===top[x]?'w':'W';set(x,y,c);}
  // 속눈썹 (2줄 · 바깥쪽 두껍게 + 꼬리)
  for(let x=0;x<w;x++){const u=(x+.5)/w;set(x,top[x]-1,'K');if(masc?u>.55:u>.12)for(let k=2;k<=lt;k++)set(x,top[x]-k,'K');if(masc&&u>.55&&lt>1)set(x,top[x]-2,'K');}
  const tl=top[w-1];set(w,tl-1,'K');set(w,tl,'K');if(type!=='sleepy'&&!masc){set(w+1,tl-2,'K');if(!far)set(w,tl-2,'K');}
  set(-1,top[0],'K');
  // 아랫속눈썹
  for(let x=Math.floor(w*(masc?.7:.42));x<w;x++)set(x,bot[x]+1,'L');if(!masc)set(w,bot[w-1],'L');
  // 하이라이트 (빛 방향 = 왼쪽 위)
  if(!small){const hx=Math.round(cx-rx*.5)+(far?1:0),hy=Math.max(Math.round(cy-ry*.5),top[Math.max(0,Math.min(w-1,hx))]+1);
    const hl=w>=14?[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2]]:masc?[[0,0],[0,1]]:[[0,0],[1,0],[0,1],[1,1]];for(const [a,b] of hl){const xx=hx+a,yy=hy+b;if(xx>=0&&xx<w&&yy>=top[xx]&&yy<=bot[xx])set(xx,yy,'H');}
    const sx=Math.round(cx+rx*.55),sy=Math.round(cy+ry*.5);if(sx>=0&&sx<w&&sy<=bot[sx]&&sy>=top[sx])set(sx,sy,'H');}
  return rows();}
// 입 템플릿 (K 선 · M 입안 · T 혀 · W 이 · w 이그늘 · S 입술그늘)
const PX_MOUTH_L={
  m_smile:['K.....K','.KKKKK.','...S...'],m_pout:['..KKK..','...S...'],m_open:['.KKKKK.','.KMMMK.','..KKK..'],m_grin:['KKKKKKK','KWWWWWK','.KKKKK.'],
  normal:['.KKKKK.','...S...'],smirk:['......K','.KKKKK.','...SS..'],
  fire:['.KKKKKKK.','KWWwWWwWK','.KKKKKKK.'],grit:['.KKKKKKK.','KWWwWWwWK','KwWWwWWwK','.KKKKKKK.'],
  roar:['..KKKKKK..','.KWWWWWWK.','KMWWWWWWMK','KMMMMMMMMK','KMMMTTMMMK','.KMMTTMMK.','..KMMMMK..','...KKKK...'],
  win:['KKKKKKKKK','KWWWWWWWK','.KMMMMMK.','.KMMTTMK.','..KTTTK..','...KKK...'],
  sad:['..KKKK..','.K....K.'],lose:['..KKKK..','.K....K.'],shock:['.KKK.','KMMMK','KMTMK','.KKK.'],
};
const PX_MOUTH={
  m_smile:['K...K','.KKK.','..S..'],m_pout:['.KK.','..S.'],m_open:['.KKK.','.KMK.','.KKK.'],m_grin:['KKKKK','KWWWK','.KKK.'],
  normal:['.KKK.','..S..'],smirk:['....K','.KKK.','..S..'],
  fire:['.KKKKK.','KWwWwWK','.KKKKK.'],grit:['.KKKKK.','KWwWwWK','.KKKKK.'],
  roar:['.KKKKKK.','KWWWWWWK','KMMMMMMK','KMMTTMMK','.KMMMMK.','..KKKK..'],
  win:['KKKKKKK','KWWWWWK','.KMMMK.','.KMTTK.','..KKK..'],
  sad:['..KK.','.K..K'],lose:['..KK.','.K..K'],shock:['.KK.','KMMK','KMMK','.KK.'],
};
// 눈썹 (눈 기준 상대 · 표정별 기울기)
function pxBrow(ex,brow){if(ex==='fire'||ex==='roar'||ex==='grit')return [2.2,-1.4];if(ex==='sad'||ex==='lose')return [-1.6,1];if(ex==='shock')return [-1.8,-1.4];if(ex==='win')return [-1,-.4];if(brow==='angry')return [1.4,-.8];if(ex==='smirk')return [.4,-.8];return [0,-.6];}
/* ----- 캐릭터 컨텍스트 ----- */
function pxCtx(P,info){
  const L=info.look,u=info.uni;const sk=SKINS[L.skin]||SKINS[0],hr=hairPair(L);
  P.mat('skin',sk[0],'skin');P.mat('hair',hr[0],'hair');P.mats.hair.h=mixc(hr[1],'#ffffff',.32);P.mats.hair.s=mixc(shade(hr[0],.74),'#2a1a6a',.2);P.mat('shirt',u.c,'cloth');P.mat('acc',u.c2==='#ffffff'?'#f4f6ff':u.c2,u.c2==='#ffffff'?'white':'cloth');
  P.mat('white','#f4f4fc','white');P.mat('pants',u.sh||'#26306a','cloth');P.mat('rub',PAD_C[L.pc|0]||'#e0263a','metal');P.mat('hb',HB_COL[L.hb|0]||'#f4f6ff','cloth');P.mat('rubk','#26262e','metal');P.mat('edge','#3a2418','cloth');
  P.mat('wood','#e0b070','cloth');P.mat('mouth','#5a1428','none');P.mat('dark','#2a2436','metal');P.mat('gold','#ffc83a','metal');P.mat('navy','#1d2a6b','cloth');
  P.mat('paper','#f4f6ff','white');P.mat('orange','#ff7a1a','cloth');P.mat('leaf','#3aa04a','cloth');P.mat('glass','#8adcf8','metal');P.mat('metal2','#9aa4c4','metal');P.mat('book','#24346a','cloth');P.mat('red','#e8203a','cloth');P.mat('yel','#ffd23f','cloth');
  return {L,u,B:PXBODY[L.body]||PXBODY.std,sk:P.mats.skin,hr:P.mats.hair,iris:irisOf(L),fem:L.fem??['long','twin','pony','bob','perm','bun','wave'].includes(L.hair)};}
/* ----- 머리 ----- */
// H: {x,y,s(배율),rot,ex(표정)}
function pxHeadBack(P,C,H){
  const T=pxXf(H.x,H.y,H.s,H.rot||0);H.T=T;const st=C.L.hair||'sports';
  pxHairBack(P,C,H,T,st,H.sway||0);
  P.part('skin','neck',g=>{const a=T(3,10),b=[a[0]+(H.neckDx||0),a[1]+(H.neckLen||24)];pxTube(g,[[a[0],a[1],C.B.nk/2],[b[0],b[1],C.B.nk/2*1.08]]);},{flat:1});}
function pxHeadFront(P,C,H){
  const T=H.T;const L=C.L;const st=L.hair||'sports';const pts=a=>a.map(([x,y])=>T(x,y));const sway=H.sway||0;
  if(st!=='long'||H.earShow){P.part('skin','head',g=>{const e=T(14.6,4);pxEll(g,e[0],e[1],3.3*H.s,4.8*H.s,(H.rot||0)+.15);},{});P.ovl(1,'head',g=>{const e=T(15.4,4.2);g.lineWidth=1;g.beginPath();g.arc(e[0],e[1],1.6*H.s,-1.2,1.8);g.stroke();});}
  P.part('skin','head',g=>{const c=T(0,-3);pxEll(g,c[0],c[1],15*H.s,15.6*H.s,H.rot||0);
    const jaw=C.B.belly||C.L.body==='muscle'?[[-14.6,-2],[-14.6,3],[-13.8,8],[-12.4,12.5],[-9.5,17],[-5.6,19.6],[-1.5,20.2],[3,19.2],[8,16.2],[12.2,12],[14.3,6.5],[15,1],[15,-3]]
      :[[-14.6,-2],[-14.4,3],[-13.2,7.5],[-11.4,11.6],[-8.4,16],[-5.2,19.2],[-2.6,19.9],[1,18.9],[6,16],[10.6,11.6],[13.5,6.5],[14.7,1],[14.8,-3]];
    const fs=L.face||'std';const jw=fs==='std'?jaw:jaw.map(([x,y])=>{if(y<=3)return [x,y];const t=clamp((y-3)/17,0,1);
      if(fs==='round')return [x*(1+.09*Math.sin(t*Math.PI)),y*(1-.05*t)];if(fs==='sharp')return [x*(1-.17*t*t),y*(1+.045*t)];if(fs==='square')return [x*(1+.16*t*(1-t)*2+.06*t),y*(1-.03*t)];return [x,y];});
    pxPoly(g,pts(jw));},{edge:2,face:1});
  if(L.beard==='full')P.part('hair','beard',g=>{pxPoly(g,pts([[-13,8],[-10,16],[-6,24],[-2,27],[3,24],[9,18],[12.5,10],[8,13],[2,15.5],[-4,15.5],[-9,12]]));});
  pxHairFront(P,C,H,T,st,sway);
  pxGear(P,C,H,T);
  P.stamp(Q=>pxFaceStamp(Q,C,H,T));}
function pxHairBack(P,C,H,T,st,sw){
  const s=H.s;const lock=(r,c,t,w,k=.8)=>P.part('hair','hairB',g=>{const a=T(...r),b=T(c[0]+sw*.5,c[1]),d=T(t[0]+sw,t[1]);pxLock(g,a,b,d,w*s,0,k);},{edge:2,lock:1});
  const skull=(rx=16.4,ry=17,y=-3)=>P.part('hair','hairB',g=>{const c=T(0,y);pxEll(g,c[0],c[1],rx*s,ry*s,H.rot||0);});
  if(st==='long'){skull();for(const a of [[[-15,-2],[-26,26],[-27,48],5.5],[[14,-6],[26,20],[27,58],7],[[-12,-8],[-23,22],[-21,62],7.5],[[10,-10],[19,26],[17,68],8],[[-5,-12],[-15,26],[-11,70],8.5],[[3,-12],[-1,32],[3,72],8.5]])lock(...a);}
  if(st==='pony'){skull(16,16.6);lock([12,-12],[30,0],[27,36],7.5,.7);lock([13,-10],[24,8],[20,30],5,.7);}
  if(st==='twin'){skull(16,16.6);lock([-14,-10],[-30,6],[-24,40],7.5,.7);lock([14,-10],[30,6],[26,40],7.5,.7);}
  if(st==='bob'){skull(17,18,-2);for(const x of [-16,-8,8,16])lock([x*.8,0],[x*1.1,12],[x*1.05,20],5.5);}
  if(st==='wave'){skull();for(const a of [[[-15,-2],[-27,14],[-21,34],6.5],[[14,-6],[27,10],[21,36],7],[[-10,-8],[-22,18],[-25,40],7],[[9,-10],[22,20],[25,42],7.5],[[-3,-12],[-12,22],[-15,44],7.5],[[3,-12],[10,26],[14,46],7.5]])lock(...a,.6);}
  if(st==='bun'){skull(16,16.6);P.part('hair','hairB',g=>{const p=T(3,-23);pxEll(g,p[0],p[1],8.4*s,7.6*s);},{edge:2,lock:1});}
  if(st==='perm'){for(let i=0;i<14;i++){const a=i/14*Math.PI*2;P.part('hair','hairB',g=>{const p=T(Math.cos(a)*15,-4+Math.sin(a)*15);pxEll(g,p[0],p[1],6.4*s,6.4*s);},{edge:2,lock:1});}}
}
function pxHairFront(P,C,H,T,st,sw){
  const s=H.s;const lock=(r,c,t,w,k=.8,grp='hair')=>P.part('hair',grp,g=>{const a=T(...r),b=T(c[0]+sw*.4,c[1]),d=T(t[0]+sw*.8,t[1]);pxLock(g,a,b,d,w*s,0,k);},{edge:2,lock:1});
  const cap=(rx=16.4,ry=17,y0=-4,lowF=-1,lowN=-2)=>P.part('hair','hair',g=>{const pts=[];for(let i=0;i<=24;i++){const a=Math.PI+i/24*Math.PI;pts.push(T(Math.cos(a)*rx,y0+Math.sin(a)*ry));}
    pts.push(T(rx-.4,lowN),T(9,-8),T(-2,-9.5),T(-rx+.4,lowF));pxPoly(g,pts);});
  // 엔젤링: 가닥 방향 짧은 하이라이트 획 (톱니)
  const ring=(r0=12.8,a0=3.7,a1=5.2,cy=-3,n=16)=>P.ovl(3,'hair',g=>{const o=[],z=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;o.push(T(Math.cos(a)*(r0+1),cy+Math.sin(a)*(r0+1)));const rr=r0-(i%2?3.6:1.2)-(i%4===1?1.2:0);z.push(T(Math.cos(a)*rr,cy+Math.sin(a)*rr));}
    pxPoly(g,[...o,...z.reverse()]);});
  switch(st){
    case 'long':cap();for(const a of [[[10,-15],[14,-7],[12.6,0],3.8],[[8,-16],[9,-7],[5.5,-1],4],[[7,-16],[3,-7],[-1.5,0],4.4],[[5,-17],[-2,-9],[-8.5,1],4.6],[[6,-17],[-6,-12],[-15.5,7],5.6]])lock(...a);
      lock([13,-8],[18.5,10],[14+sw*.3,40],4.6,.55,'hairS');lock([-13.5,-5],[-18,12],[-15.5+sw*.3,34],4,.55,'hairS');ring();break;
    case 'buzz':cap(15.6,16.2,-3.4,-3,-4);P.ovl(1,'hair',g=>{for(let i=0;i<6;i++){const p=T(-13+i*5.2,-11.5-(i%2)*1.5);g.beginPath();g.arc(p[0],p[1],.55,0,7);g.fill();}});
      P.part('hair','hair',g=>{const a=T(12.4,-5),b=T(13.2,4);pxTube(g,[[a[0],a[1],1.7*s],[b[0],b[1],1.1*s]]);});break;
    case 'sports':cap();for(const a of [[[10,-16],[12,-9],[10,-3],4.2],[[6,-18],[5,-10],[2,-4],4.8],[[2,-18],[-3,-10],[-6,-3],5],[[-2,-18],[-10,-12],[-14,-1],5.2]])lock(...a);ring();break;
    case 'spiky':cap(16,16.6);for(const a of [[[-12,-8],[-22,-12],[-27,-10],5],[[14,-6],[24,-12],[29,-11],5],[[11,-12],[20,-24],[26,-29],6],[[6,-16],[8,-30],[10,-37],6.4],[[0,-16],[-4,-30],[-6,-37],6.4],[[-6,-14],[-16,-24],[-22,-31],6.2]])lock(...a,.6);
      for(const a of [[[8,-14],[8,-7],[6,-1],3.8],[[4,-14],[0,-6],[-3,-1],4.2],[[0,-14],[-8,-8],[-12,1],4.8]])lock(...a);ring(12,3.6,5.3,-7);break;
    case 'bowl':P.part('hair','hair',g=>{const pts=[];for(let i=0;i<=24;i++){const a=Math.PI*.95+i/24*Math.PI*1.1;pts.push(T(Math.cos(a)*17.4,-2+Math.sin(a)*17.6));}pts.push(T(17,0),T(-17,0));pxPoly(g,pts);});
      for(let i=-3;i<=3;i++)lock([i*4.4,-10],[i*4.6,-5],[i*4.8,0],2.8,.4);ring(12,3.7,5.4,-6);break;
    case 'pony':case 'twin':cap();for(const a of [[[8,-16],[10,-8],[8,-2],4.2],[[4,-17],[0,-9],[-4,-2],4.8],[[2,-17],[-8,-10],[-14,0],5.2]])lock(...a);
      P.part(st==='pony'?'red':'yel','hairT',g=>{const p=T(st==='pony'?13:-13,-11);pxEll(g,p[0],p[1],2.6*s,2.6*s);if(st==='twin'){const q=T(13,-11);pxEll(g,q[0],q[1],2.6*s,2.6*s);}});ring();break;
    case 'bob':cap(17,17.6,-3,2,2);for(let i=0;i<6;i++){const x=-13+i*5;lock([x+2,-15],[x,-8],[x-1.5,-1],4.6);}lock([-14,-6],[-17.5,6],[-15.5,15],4.8);lock([14,-6],[17.5,6],[15.5,15],4.8);ring();break;
    case 'perm':for(let i=0;i<9;i++){const a=Math.PI*1.02+i/8*Math.PI*.96;P.part('hair','hair',g=>{const p=T(Math.cos(a)*14,-5+Math.sin(a)*13);pxEll(g,p[0],p[1],5.6*s,5.4*s);},{edge:2,lock:1});}
      for(const x of [-10,-4,2,8])P.part('hair','hair',g=>{const p=T(x,-6);pxEll(g,p[0],p[1],3.8*s,3.6*s);},{edge:2,lock:1});break;
    case 'mohawk':for(let i=0;i<7;i++)lock([-2+i*.5,-14],[-3+i*1.5,-24],[-4+i*2.6,-30+i*1.4],4,.6);break;
    case 'side':cap();for(const a of [[[11,-15],[13,-8],[12,-2],3.8],[[10,-17],[2,-13],[-9,-7],5.4],[[8,-18],[-4,-15],[-15,-5],5.8],[[4,-18],[-8,-15],[-16,1],5.2]])lock(...a);ring(12.4,3.6,5.1,-5);break;
    case 'under':cap(15.8,16.6,-3.6,-7,-8);for(const a of [[[10,-17],[12,-11],[10,-6],4.6],[[6,-19],[4,-12],[1,-7],5.4],[[2,-19],[-5,-13],[-9,-7],5.6],[[-3,-18],[-11,-14],[-14,-6],5.2]])lock(...a);
      P.ovl(1,'hair',g=>{for(let i=0;i<5;i++){const p=T(11.5+(i%2)*1.6,-6+i*2.2);g.beginPath();g.arc(p[0],p[1],.55,0,7);g.fill();}});ring(11.6,3.7,5.2,-8);break;
    case 'bun':cap();for(const a of [[[8,-16],[10,-8],[8,-2],4.2],[[4,-17],[0,-9],[-4,-2],4.8],[[2,-17],[-8,-10],[-14,0],5.2]])lock(...a);
      P.part('hair','hairT',g=>{const p=T(3,-23);pxEll(g,p[0],p[1],7.6*s,6.8*s);},{edge:2,lock:1});P.part('red','hairT',g=>{const p=T(3,-17.4);pxEll(g,p[0],p[1],4.2*s,1.5*s);},{edge:1});ring();break;
    case 'wave':cap();for(const a of [[[10,-15],[14,-7],[12.6,0],3.8],[[8,-16],[6,-8],[1,-2],4.4],[[6,-17],[-4,-10],[-12,0],5],[[5,-17],[-9,-12],[-15.5,6],5.2]])lock(...a);
      lock([13,-8],[21,6],[13+sw*.3,20],5,.5,'hairS');lock([14,12],[21,22],[14+sw*.3,34],4.4,.5,'hairS');lock([-13.5,-5],[-20,8],[-14+sw*.3,20],4.4,.5,'hairS');lock([-14,12],[-20,22],[-15+sw*.3,32],3.8,.5,'hairS');ring();break;
    case 'bald':P.ovl(3,'head',g=>{const p=T(-6,-12);g.beginPath();g.ellipse(p[0],p[1],3.4*s,1.8*s,-.5,0,7);g.fill();});break;
  }
}
function pxGear(P,C,H,T){const L=C.L,s=H.s;const gear=L.gear||'none';
  if(gear==='sailorhat'){ // 선장 모자
    P.part('white','cap',g=>{pxPoly(g,[T(-17.6,-9),T(-21,-19),T(-15,-26),T(-2,-29),T(12,-28),T(21.5,-22),T(19,-10)]);});
    P.part('navy','cap',g=>{pxPoly(g,[T(-17.6,-9.5),T(-18.4,-14.5),T(19.4,-14.5),T(19,-9.5)]);},{edge:1});
    P.part('dark','visor',g=>{pxPoly(g,[T(-21,-8.5),T(-9,-10.4),T(4,-10),T(3,-6.6),T(-8,-5.6),T(-19,-6.4)]);},{});
    P.part('gold','cap',g=>{const p=T(-4,-17.5);pxEll(g,p[0],p[1],3.2*s,3*s);},{edge:1,flat:2});
    P.ovl(1,'cap',g=>{g.lineWidth=1;const a=T(-12,-24),b=T(-14,-16);g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo(a[0]-2,(a[1]+b[1])/2,b[0],b[1]);g.stroke();});}
  if(gear==='cap'){P.part('acc','cap',g=>{const pts=[];for(let i=0;i<=16;i++){const a=Math.PI+i/16*Math.PI;pts.push(T(Math.cos(a)*16.8,-6+Math.sin(a)*15));}pxPoly(g,pts);});P.part('acc','visor',g=>{pxPoly(g,[T(-22,-7),T(-6,-8),T(2,-6.5),T(-6,-4),T(-20,-4.6)]);});}
  if(gear==='goggles'){P.part('dark','gear',g=>{const a=T(-15,-12),b=T(15,-12);g.lineWidth=2.4*s;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();});P.part('acc','gear',g=>{for(const x of [-6,6]){const p=T(x,-13);pxEll(g,p[0],p[1],4.6*s,3.6*s);}},{edge:1});}
  if(gear==='flame'||L.acc==='band'||L.hb){P.part(gear==='flame'?'red':L.hb?'hb':'white','gear',g=>{pxPoly(g,[T(-15.2,-9),T(15.6,-11),T(15.6,-7.4),T(-15,-5.6)]);});}
  if(gear==='antenna'){P.part('dark','gear',g=>{const a=T(6,-17),b=T(10,-28);g.lineWidth=1.2;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();});P.part('red','gear',g=>{const p=T(10,-29);pxEll(g,p[0],p[1],2*s,2*s);});}
  if(gear==='shades'||H.shadesOn){const y=H.shadesOn?4:-14;P.part('dark','gear',g=>{for(const x of [-8,6]){const p=T(x,y);pxEll(g,p[0],p[1],5.4*s,3.6*s,(H.rot||0));}const a=T(-3,y-.5),b=T(1,y-.5);g.lineWidth=1.4*s;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();},{edge:1});
    P.ovl(3,'gear',g=>{for(const x of [-10,4]){const p=T(x,y-1.2);g.beginPath();g.ellipse(p[0],p[1],1.6*s,.8*s,-.4,0,7);g.fill();}});}
  if(H.mask){P.part('dark','gear',g=>{const p=T(0,-12);pxEll(g,p[0],p[1],15.5*s,4.4*s,H.rot||0);});P.part('glass','gear',g=>{for(const x of [-6,6]){const p=T(x,-12.4);pxEll(g,p[0],p[1],5*s,2.8*s,H.rot||0);}},{edge:1});
    P.ovl(3,'gear',g=>{const p=T(-8,-13.4);g.beginPath();g.ellipse(p[0],p[1],1.8*s,.7*s,0,0,7);g.fill();});}
}
/* ----- 얼굴 스탬프: 눈 · 눈썹 · 코 · 입 · 볼터치 · 수염 · 안경 · 땀 ----- */
function pxFaceStamp(Q,C,H,T0){
  const KK=Q.k||1;const T=(x,y)=>{const p=T0(x,y);return Q.D(p[0],p[1]);};
  const L=C.L,s=H.s*KK,ex=H.ex||'normal';
  if(s<.62){const fc=id=>id&&Q.parts[id].face;const d=pxN(mixc(C.hr.l,'#1c1028',.4));const near=T(4.4,4.6),far=T(-9.8,4.6),m=T(-3.4,15);const big=s>=.42;
    const ey=(x,y,w)=>{if(ex==='win'||ex==='blink'){for(let i=0;i<w;i++)Q.pset(x+i,y,d,fc);return;}for(let i=0;i<w;i++){Q.pset(x+i,y,d,fc);if(big)Q.pset(x+i,y+1,i===0?pxN('#ffffff'):pxN(C.iris),fc);}};
    ey(Math.round(near[0])-1,Math.round(near[1])-1,big?3:2);ey(Math.round(far[0]),Math.round(far[1])-1,big?2:1);
    if(big){const bc=pxN(mixc(C.hr.d,'#1c1028',.3));const ang=ex==='fire'||ex==='roar'||ex==='grit';Q.pset(Math.round(near[0])-1,Math.round(near[1])-3+(ang?1:0),bc,fc);Q.pset(Math.round(near[0]),Math.round(near[1])-3,bc,fc);Q.pset(Math.round(near[0])+1,Math.round(near[1])-3-(ang?1:0),bc,fc);}
    const mc=pxN(ex==='roar'||ex==='win'?'#6a1830':mixc(C.sk.l,'#1c1028',.3));Q.pset(Math.round(m[0]),Math.round(m[1]),mc,fc);if(big||ex==='roar'||ex==='win')Q.pset(Math.round(m[0])+1,Math.round(m[1]),mc,fc);if(ex==='roar'&&big)Q.pset(Math.round(m[0]),Math.round(m[1])+1,mc,fc);
    if(C.L.beard==='stubble'||GLASSES.includes(C.L.acc)){if(GLASSES.includes(C.L.acc)&&big){const gc=pxN('#3a4ab0');Q.pset(Math.round(near[0])-2,Math.round(near[1])-2,gc,fc);Q.pset(Math.round(near[0])+2,Math.round(near[1])-2,gc,fc);}}
    return;}const ARMG=['armF','armN','prop','racket','racketH'].map(n=>Q.grps.indexOf(n));const front=id=>id&&!ARMG.includes(Q.parts[id].grp);const face=id=>id&&Q.parts[id].face;const skinOnly=id=>id&&(Q.parts[id].face||Q.parts[id].mat==='skin');
  const ink=pxN('#1c1028');const hrL=pxN(mixc(C.hr.l,'#1c1028',.4));const sk=C.sk;
  const eyeType=L.eye||'round';const masc=!C.fem;const ew=Math.round((masc?8.4:9)*s),eh=Math.round((masc?6.2:8)*s);
  const iris=C.iris;const pal={K:hrL,L:pxN(mixc(sk.l,'#1c1028',.2)),W:pxN('#ffffff'),w:pxN('#cfcbee'),I:pxN(iris),i:pxN(mixc(shade(iris,.5),'#20103a',.3)),j:pxN(mixc(iris,'#ffffff',.5)),P:pxN('#120a1e'),H:pxN('#ffffff')};
  if(H.shadowEyes){pal.W=pxN(sk.s);pal.w=pxN(sk.d);pal.I=pxN(sk.d);pal.i=pxN(sk.d);pal.j=pxN(sk.s);pal.P=pxN(sk.l);pal.H=pxN(mixc(sk.h,'#9adfff',.4));}
  // 그림자 드리운 눈 (패배)
  if(H.shadowEyes){const a=T(-15,-9),b=T(15,6);for(let y=Math.round(Math.min(a[1],b[1]));y<=Math.round(Math.max(a[1],b[1]));y++)for(let x=Math.round(a[0])-2;x<=Math.round(b[0])+2;x++){const i=Q.at(x,y);if(i>=0&&face(Q.lab[i])&&Q.col[i]!==ink)Q.col[i]=pxN(y>b[1]-3&&((x+y)%2)?sk.s:sk.d);}}
  const near=T(4.4,4.4),far=T(-9.8,4.4);
  const eN=pxEyeRows({w:ew,h:eh,type:eyeType,ex,lx:-.3,masc}),eF=pxEyeRows({w:Math.max(4,Math.round(ew*.68)),h:eh,type:eyeType,ex,far:true,lx:.2,masc});
    Q.map(eN,Math.round(near[0]-ew/2-1),Math.round(near[1]-eh/2-2-eN.off),pal,id=>face(id)&&front(id),false);
  Q.map(eF,Math.round(far[0]-eF[0].length/2+1),Math.round(far[1]-eh/2-2-eF.off),pal,id=>face(id)&&front(id),true);
  // 눈썹
  const browOk=id=>id&&front(id)&&(Q.parts[id].face||Q.parts[id].mat==='hair'&&Q.grps[Q.parts[id].grp]==='hair');let [k0,k1]=pxBrow(ex,L.brow);const bS=L.browS||'std';if(ex==='normal'||ex==='blink'||ex==='smirk'){if(bS==='up'){k0+=.9;k1-=.7;}else if(bS==='down'){k0-=1.1;k1+=.8;}}const bArch=bS==='flat'?.15:bS==='arch'?2:1.1;const bw=Math.max(1,Math.round(((masc?1.7:1.2)+((L.browT??1)-1)*.75)*s));const hl=(()=>{const n=parseInt(C.hr.b.slice(1),16);return ((n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11)/255;})();const bc=pxN(hl>.6?mixc(C.hr.s,'#6a6a8a',.2):mixc(C.hr.d,'#1c1028',.3));const bcH=pxN(mixc(C.hr.h,'#ffffff',.2));
  for(const [cx,w,inner] of [[4.4,ew/KK*.5,-1],[-9.8,ew/KK*.36,1]]){const yb=near[1]-eh/2-3.2*s;const xi=cx+inner*w,xo=cx-inner*w;const p0=T(xi,0),p1=T(xo,0);
    const y0=yb+k0*s,y1=yb+k1*s;const nst=Math.ceil(Math.hypot(p1[0]-p0[0],y1-y0)*1.6)+2;for(let q=0;q<=nst;q++){const t=q/nst;const x=p0[0]+(p1[0]-p0[0])*t,y=y0+(y1-y0)*t-Math.sin(Math.PI*t)*bArch*s;for(let k=0;k<bw;k++)Q.pset(x,y+k,bc,browOk);}}
  // 코 (3/4 · 그늘 2px)
  const n=T(-5.6,10.4);if(s>=1.5){Q.pset(n[0]+1,n[1]-1,pxN(sk.s),face);Q.pset(n[0]+1,n[1],pxN(sk.d),face);Q.pset(n[0],n[1]+1,pxN(sk.s),face);Q.pset(n[0]+1,n[1]+1,pxN(sk.s),face);Q.pset(n[0]-1,n[1]-2,pxN(sk.h),face);Q.pset(n[0]-1,n[1]-1,pxN(sk.h),face);}else{Q.pset(n[0]+1,n[1],pxN(sk.d),face);Q.pset(n[0],n[1]+1,pxN(sk.s),face);Q.pset(n[0]+1,n[1]+1,pxN(sk.s),face);Q.pset(n[0]-1,n[1]-1,pxN(sk.h),face);}
  // 입
  const MS=s>=1.5?PX_MOUTH_L:PX_MOUTH;const mk=((ex==='normal'||ex==='blink')&&L.mouth&&MS['m_'+L.mouth])||MS[ex]||MS.normal;const m=T(-3.4,15.2);const mp={K:pxN(mixc(sk.l,'#1c1028',.3)),M:pxN('#6a1830'),T:pxN('#e8607a'),W:pxN('#ffffff'),w:pxN('#d4d0ec'),S:pxN(sk.s)};
  Q.map(mk,Math.round(m[0]-mk[0].length/2),Math.round(m[1]-1),mp,id=>id&&front(id)&&(face(id)||Q.grps[Q.parts[id].grp]==='beard'));
  // 볼터치
  if(ex==='win'||L.body==='kid'||H.blush){for(const [cx,cy] of [[6,9.4],[-11,9.4]]){const p=T(cx,cy);for(let k=0;k<3;k++){Q.pset(p[0]+k*2-2,p[1]+1,pxN(mixc(sk.b,'#ff4a7a',.45)),face);Q.pset(p[0]+k*2-1,p[1],pxN(mixc(sk.b,'#ff4a7a',.45)),face);}}}
  // 주근깨 · 점 · 주름
  if(L.mark==='freckle')for(const [cx,cy] of [[3,9],[6,8.5],[8,10],[-10,9],[-12,10]]){const p=T(cx,cy);Q.pset(p[0],p[1],pxN(sk.d),face);}
  if(L.mark==='mole'){const p=T(-1,13);Q.pset(p[0],p[1],pxN(sk.l),face);}
  if(L.wrinkle||L.body==='elder'){for(const [a,b] of [[[-9,-8],[-3,-8.6]],[[1,-8.6],[8,-8]],[[-1,11],[1,15]],[[-8,11],[-9,15]]]){const p=T(...a),q=T(...b);Q.line(p[0],p[1],q[0],q[1],pxN(sk.s),face);}}
  // 수염 (거뭇)
  if(L.beard==='stubble'){const seen=new Set();const tint=mixc(sk.s,'#30305a',.3);for(let y=-40;y<60;y++)for(let x=-40;x<40;x++){const lx=x/s,ly=y/s;if(ly<11.5||Math.abs(lx+3)<4.6&&ly<18&&ly>12.6)continue;const p=T(lx,ly);const i=Q.at(p[0],p[1]);
      if(i<0||seen.has(i)||!face(Q.lab[i])||Q.olm&&Q.olm[i])continue;seen.add(i);const v=Q.col[i];if([ink,mp.K,mp.W,mp.M,mp.w,mp.T].includes(v))continue;Q.col[i]=pxN(mixc(pxHex(v),tint,((x*7+y*3)%5===0)?.75:.32));}}
  // 반창고
  if(L.acc==='bandaid'||L.pl){const p=T(9.6,10.6);Q.map(['.ppp.','pPpPp','.ppp.'],Math.round(p[0]-2),Math.round(p[1]-1),{p:pxN('#f2cc96'),P:pxN('#d29a6a')});}
  // 안경
  if(GLASSES.includes(L.acc)){const fc=pxN(L.acc==='sportg'?'#2a2a36':'#1a2050'),fc2=pxN(L.acc==='sportg'?'#4a4a5a':'#5a6ac0');const sq=L.acc!=='glasses';
    const lens=(cx,cy,w,h)=>{const x0=Math.round(cx-w/2),y0=Math.round(cy-h/2),x1=x0+w,y1=y0+h;
      for(let y=y0+1;y<y1;y++)for(let x=x0+1;x<x1;x++){const i=Q.at(x,y);if(i<0||!front(Q.lab[i]))continue;if(H.glare){Q.col[i]=pxN(((x+y)%5===0)?'#ffffff':(y-y0<h/2?'#e8f6ff':'#a8d0f4'));}else{const v=Q.col[i];Q.col[i]=pxN(mixc(pxHex(v),'#bfe4ff',.14));}}
      for(let x=x0+(sq?0:1);x<=x1-(sq?0:1);x++){Q.pset(x,y0,fc,front);Q.pset(x,y1,fc2,front);}for(let y=y0+(sq?0:1);y<=y1-(sq?0:1);y++){Q.pset(x0,y,y<y0+2?fc:fc2,front);Q.pset(x1,y,y<y0+2?fc:fc2,front);}
      // 반사광
      for(let k=0;k<3;k++){Q.pset(x0+2+k,y0+1+k>y1-1?y1-1:y0+1+k,pxN('#ffffff'),front);}Q.pset(x1-2,y1-2,pxN('#ffffff'),front);
      return [x0,y0,x1,y1];};
    const a=lens(near[0]+.5,near[1]-.5,ew+5,eh+3);const b=lens(far[0],far[1]-.5,Math.round(ew*.68)+4,eh+3);
    const xa=Math.min(a[0],b[2]),xb=Math.max(a[0],b[2]);for(let x=xa;x<=xb;x++)Q.pset(x,a[1]+1,fc,front);
    Q.line(a[2],a[1]+1,Math.round(T(14,0)[0]),Math.round(T(14,0)[1]),fc,front);
    if(H.glint){const gx=a[2]-1,gy=a[1]+1;for(let k=-3;k<=3;k++){Q.pset(gx+k,gy,pxN(Math.abs(k)<2?'#ffffff':'#fff6a0'));Q.pset(gx,gy+k,pxN(Math.abs(k)<2?'#ffffff':'#fff6a0'));}Q.pset(gx-1,gy-1,pxN('#ffffff'));Q.pset(gx+1,gy+1,pxN('#ffffff'));Q.pset(gx+1,gy-1,pxN('#ffffff'));Q.pset(gx-1,gy+1,pxN('#ffffff'));}}
  // 컷인: 이마 그늘 + 눈빛 섬광
  if(H.cutin){const yE=Math.round(near[1]-eh*.75);for(let y=0;y<yE;y++)for(let x=0;x<Q.w;x++){const i=y*Q.w+x;const id=Q.lab[i];if(!id||!front(id))continue;if(y>yE-4&&((x+y)&1))continue;const v=Q.col[i];Q.col[i]=pxN(mixc(pxHex(v),'#120826',.5));}
    const gx=Math.round(near[0]+ew*.55),gy=Math.round(near[1]-eh*.3);const gc=pxN('#ffffff'),gc2=pxN(mixc(H.glow||'#ffe24a','#ffffff',.3));for(let k=-9;k<=9;k++){Q.pset(gx+k,gy,Math.abs(k)<4?gc:gc2);}for(let k=-4;k<=4;k++)Q.pset(gx,gy+k,Math.abs(k)<2?gc:gc2);}
  // 눈물
  if(H.tears){const tc=pxN('#7fd0ff'),tw=pxN('#ffffff');for(const [ex0,len] of [[near[0]-ew*.2,10],[far[0]+2,7]]){for(let k=0;k<len*KK;k++){const x=Math.round(ex0+Math.sin(k*.4)*.6),y=Math.round(near[1]+eh*.45+k);Q.pset(x,y,k%5===0?tw:tc,front);Q.pset(x+1,y,tc,front);}}}
  // 땀
  if(H.sweat){for(const [cx,cy,big] of [[15,-6,1],[-15,2,0]]){const p=T(cx,cy);const x=Math.round(p[0]),y=Math.round(p[1]);Q.map(big?['..K..','.KbK.','KbbbK','KbWbK','.KKK.']:['.K.','KbK','KWK','.K.'],x-2,y-2,{K:pxN('#2a4a8a'),b:pxN('#9adcff'),W:pxN('#ffffff')});}}
}

/* ================= v8 도트 장면: 몸통 · 팔 · 손 · 라켓 · 소품 · 포즈 ================= */
const v2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const nrm=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1;return [dx/m,dy/m];};
function pxTorsoPath(g,C,N,SF,SN,o){const B=C.B,bot=o.bot||PXH+12,lean=o.lean||0;const ar=B.arm;
  const wF=[N[0]-B.wa+lean,bot],wN=[N[0]+B.wa*1.05+lean,bot];
  g.beginPath();g.moveTo(N[0]-B.nk*.5,N[1]-4);g.quadraticCurveTo(N[0]-B.nk*.7,SF[1]-ar*.9-B.trap*.3,SF[0]+ar*.3,SF[1]-ar*.9);g.quadraticCurveTo(SF[0]-ar*.9,SF[1]-ar*.6,SF[0]-ar*.7,SF[1]+ar*.6);
  if(B.belly){g.quadraticCurveTo(wF[0]-18,(SF[1]+bot)/2+14,wF[0]-4,bot);g.lineTo(wN[0]+4,bot);g.quadraticCurveTo(wN[0]+20,(SN[1]+bot)/2+14,SN[0]+ar*.7,SN[1]+ar*.6);}
  else{g.quadraticCurveTo(SF[0]-ar*.2,(SF[1]+bot)/2,wF[0],bot);g.lineTo(wN[0],bot);g.quadraticCurveTo(SN[0]+ar*.2,(SN[1]+bot)/2,SN[0]+ar*.7,SN[1]+ar*.6);}
  g.quadraticCurveTo(SN[0]+ar*.9,SN[1]-ar*.6,SN[0]-ar*.3,SN[1]-ar*.9);g.quadraticCurveTo(N[0]+B.nk*.7,SN[1]-ar*.9-B.trap*.3,N[0]+B.nk*.5,N[1]-4);g.closePath();}
function pxTorso(P,C,N,SF,SN,o={}){
  const B=C.B,u=C.u,pat=u.pat;const clip=g=>{pxTorsoPath(g,C,N,SF,SN,o);g.clip();};
  P.part('shirt','torso',g=>{pxTorsoPath(g,C,N,SF,SN,o);g.fill();});
  const cx=N[0]+(o.lean||0)*.3,y0=N[1];
  // 옷 주름 (오버레이 그림자)
  P.ovl(1,'torso',g=>{g.lineWidth=1;g.beginPath();g.moveTo(SF[0]+B.arm*.2,SF[1]+B.arm*1.2);g.quadraticCurveTo(cx-B.wa*.5,y0+30,cx-B.wa*.25,y0+44);g.stroke();
    g.beginPath();g.moveTo(SN[0]-B.arm*.2,SN[1]+B.arm*1.2);g.quadraticCurveTo(cx+B.wa*.5,y0+34,cx+B.wa*.3,y0+50);g.stroke();
    if(B.belly){g.lineWidth=1.4;g.beginPath();g.ellipse(cx+3,y0+86,B.wa*.8,9,0,.15,Math.PI-.15);g.stroke();}
    g.lineWidth=1;g.beginPath();g.moveTo(cx-B.wa*.7,y0+70);g.lineTo(cx-B.wa*.4,y0+64);g.stroke();
    if(C.L.body==='muscle'||C.L.body==='big'){g.lineWidth=1.2;g.beginPath();g.moveTo(cx-B.sh*.62,y0+22);g.quadraticCurveTo(cx-B.sh*.2,y0+34,cx-2,y0+26);g.moveTo(cx+2,y0+26);g.quadraticCurveTo(cx+B.sh*.2,y0+34,cx+B.sh*.62,y0+22);g.stroke();}
    if(C.L.body==='muscle'){g.lineWidth=1;for(let i=0;i<3;i++){g.beginPath();g.moveTo(cx-6,y0+44+i*9);g.lineTo(cx+6,y0+44+i*9);g.stroke();}g.beginPath();g.moveTo(cx,y0+38);g.lineTo(cx,y0+70);g.stroke();}
    g.beginPath();g.moveTo(cx+B.wa*.2,y0+62);g.quadraticCurveTo(cx+B.wa*.5,y0+70,cx+B.wa*.85,y0+66);g.stroke();
    g.beginPath();g.moveTo(cx-B.wa*.15,y0+40);g.lineTo(cx-B.wa*.05,y0+52);g.stroke();});
  P.ovl(3,'torso',g=>{g.lineWidth=1;g.beginPath();g.moveTo(SF[0]+B.arm*.9,SF[1]+B.arm*1.4);g.quadraticCurveTo(cx-B.wa*.55,y0+26,cx-B.wa*.42,y0+34);g.stroke();});
  const W=u.c2==='#ffffff'?'white':'acc';
  switch(pat){
    case 'tie':P.part('white','torso',g=>{pxPoly(g,[[N[0]-B.nk*.6,y0-5],[N[0]-1,y0+8],[N[0]-B.nk*.4-6,y0+7]]);pxPoly(g,[[N[0]+B.nk*.6,y0-5],[N[0]+1,y0+8],[N[0]+B.nk*.4+8,y0+8]]);},{edge:1});
      P.part('navy','torso',g=>{pxPoly(g,[[N[0]-2.6,y0+3],[N[0]+2.6,y0+3],[N[0]+1.8,y0+8],[N[0]-1.8,y0+8]]);pxPoly(g,[[N[0]-2,y0+8],[N[0]+2,y0+8],[N[0]+4.6,y0+58],[N[0]+.6,y0+64],[N[0]-3.4,y0+58]]);},{edge:1});
      P.ovl(3,'torso',g=>{g.lineWidth=.9;g.beginPath();g.moveTo(N[0]-.6,y0+12);g.lineTo(N[0]+.4,y0+54);g.stroke();});break;
    case 'sailor':P.part('skin','torso',g=>{pxPoly(g,[[N[0]-B.nk*.5,y0-3],[N[0]+B.nk*.5,y0-3],[N[0]+2,y0+20],[N[0]-1,y0+22]]);},{edge:1});
      P.part(W,'torso',g=>{clip(g);pxPoly(g,[[N[0]-B.nk*.55,y0-4],[N[0]-1,y0+24],[N[0]-B.sh*.95,SF[1]+12],[N[0]-B.sh*1.1,y0-12]]);pxPoly(g,[[N[0]+B.nk*.55,y0-4],[N[0]+1,y0+24],[N[0]+B.sh*1.05,SN[1]+12],[N[0]+B.sh*1.2,y0-12]]);},{edge:1});
      P.part('white','torso',g=>{clip(g);g.lineWidth=1.3;for(const k of [3.5]){g.beginPath();g.moveTo(N[0]-B.nk*.55-k,y0-4);g.lineTo(N[0]-1-k*.2,y0+24-k*1.4);g.lineTo(N[0]-B.sh*.95+k*.5,SF[1]+12-k*1.2);g.stroke();
        g.beginPath();g.moveTo(N[0]+B.nk*.55+k,y0-4);g.lineTo(N[0]+1+k*.2,y0+24-k*1.4);g.lineTo(N[0]+B.sh*1.05-k*.5,SN[1]+12-k*1.2);g.stroke();}},{edge:1,noline:1});
      P.part('red','torso',g=>{pxPoly(g,[[N[0]-5,y0+20],[N[0]+5,y0+20],[N[0]+2,y0+27],[N[0]-2,y0+27]]);pxPoly(g,[[N[0]-2,y0+26],[N[0]-7,y0+40],[N[0]-3,y0+41],[N[0],y0+28]]);pxPoly(g,[[N[0]+1,y0+26],[N[0]+6,y0+39],[N[0]+9,y0+37],[N[0]+3,y0+26]]);},{edge:1});break;
    case 'v':P.part(W,'torso',g=>{clip(g);g.lineWidth=6;g.beginPath();g.moveTo(N[0]-B.sh,y0+6);g.lineTo(N[0],y0+30);g.lineTo(N[0]+B.sh*1.1,y0+6);g.stroke();},{edge:1});break;
    case 'stripe':P.part(W,'torso',g=>{clip(g);for(let y=y0+10;y<PXH+10;y+=12)g.fillRect(0,y,PXW,5);},{edge:1});break;
    case 'flame':P.part('yel','torso',g=>{clip(g);g.beginPath();g.moveTo(0,PXH+10);for(let x=0;x<=PXW;x+=8)g.lineTo(x,y0+60-((x/8)%2?18:4));g.lineTo(PXW,PXH+10);g.fill();},{edge:1});break;
    case 'coat':case 'dobok':P.part('white','torso',g=>{clip(g);pxPoly(g,[[N[0]-B.nk*.6,y0-5],[N[0]+4,y0+40],[N[0]-2,PXH+10],[N[0]-B.sh*1.2,PXH+10],[N[0]-B.sh*1.2,y0-10]]);},{edge:1});break;
    case 'hawaii':P.part('white','torso',g=>{clip(g);const R=rng(5);for(let i=0;i<10;i++){const x=N[0]-B.sh+R()*B.sh*2.2,y=y0+8+R()*70;for(let k=0;k<5;k++){const a=k/5*Math.PI*2;g.beginPath();g.arc(x+Math.cos(a)*2.4,y+Math.sin(a)*2.4,1.9,0,7);g.fill();}}},{edge:1,flat:2});break;
  }
}
// 팔: 어깨 S · 팔꿈치 E · 손목 W
function pxArm(P,C,grp,S,E,W,o={}){
  const B=C.B,k=o.k||1;const ar=B.arm*k,fa=B.fa*k;const m=v2(S,E,.45),f=v2(E,W,.32);
  const z=o.z||[];
  const ps=o.persp||1;P.part('skin',grp,g=>{pxTube(g,[[S[0],S[1],ar*1.08],[m[0],m[1],ar*(o.flex?1.2:1)],[E[0],E[1],ar*.8*(1+(ps-1)*.4)],[f[0],f[1],fa*(1+(ps-1)*.7)],[W[0],W[1],fa*.68*ps]],5);});
  if(o.flex){P.ovl(3,grp,g=>{const p=v2(S,E,.45);g.beginPath();g.arc(p[0]-ar*.3,p[1]-ar*.4,1,0,7);g.fill();});}
  // 해부학 음영: 삼각근 경계 · 이두 하이라이트 · 팔꿈치 주름 · 전완근 결
  if(ar>=5.5){P.ovl(1,grp,g=>{g.lineWidth=Math.max(.8,ar*.12);const a=v2(S,E,.3),n=[-(E[1]-S[1]),E[0]-S[0]],nl=Math.hypot(n[0],n[1])||1;const q=[n[0]/nl*ar*.7,n[1]/nl*ar*.7];g.beginPath();g.moveTo(a[0]+q[0],a[1]+q[1]);g.quadraticCurveTo(a[0]+(E[0]-S[0])*.08,a[1]+(E[1]-S[1])*.08,a[0]-q[0]*.4,a[1]-q[1]*.4);g.stroke();
      const f2=v2(E,W,.45);g.beginPath();g.moveTo(E[0],E[1]);g.quadraticCurveTo(f2[0]+q[0]*.3,f2[1]+q[1]*.3,W[0],W[1]);g.stroke();});
    P.ovl(3,grp,g=>{const m2=v2(S,E,.55);g.beginPath();g.ellipse(m2[0],m2[1],ar*.32,ar*.18,Math.atan2(E[1]-S[1],E[0]-S[0]),0,7);g.fill();});}
  P.ovl(1,grp,g=>{g.lineWidth=.8;const e2=v2(E,W,.06);g.beginPath();g.arc(e2[0],e2[1],ar*.35,0,1.4);g.stroke();});
  if(C.u.pat==='coat'||C.u.pat==='dobok'||o.long)P.part('shirt',grp,g=>{pxTube(g,[[S[0],S[1],ar*1.25],[m[0],m[1],ar*1.18],[E[0],E[1],ar*1.02],[f[0],f[1],fa*1.15],[W[0],W[1],fa*1.02]],5);},{edge:1});
  else{const s2=v2(S,E,o.sleeve||.5);const sk=C.B.belly?1.08:1.16;P.part('shirt',o.sleeveGrp||grp,g=>{pxTube(g,[[S[0],S[1],ar*sk*1.02],[m[0],m[1],ar*sk],[s2[0],s2[1],ar*sk]],5);},{edge:1});
    P.ovl(1,grp,g=>{const a=v2(S,E,.28);g.lineWidth=1;g.beginPath();g.moveTo(a[0]-ar*.4,a[1]+ar*.5);g.lineTo(s2[0]-ar*.2,s2[1]-ar*.2);g.stroke();});}
  if(C.L.acc==='wrist'||C.L.wb||o.band)P.part('acc',grp,g=>{const p=v2(E,W,.86);pxTube(g,[[p[0],p[1],fa*.85],[W[0],W[1],fa*.8]],2);},{edge:1});
  const dir=o.dir||nrm(E,W);
  const und=o.racket&&(o.racket.under??(o.hand==='grip'));
  const RK=o.racketFn||pxRacket;if(und)RK(P,C,o.hc||pxHandC(C,W,dir,k),o.racket);
  if(o.hand!=='none')pxHand(P,C,grp,W,dir,o.hand||'fist',k,o);
  if(o.racket&&!und)RK(P,C,o.hc||pxHandC(C,W,dir,k),o.racket);
}
const pxHandC=(C,W,dir,k=1)=>{const hr=C.B.fa*1.08*k;return [W[0]+dir[0]*hr*.85,W[1]+dir[1]*hr*.85];};
function pxHand(P,C,grp,W,dir,type,k=1,o={}){
  const hr=C.B.fa*1.08*k;const n=[-dir[1],dir[0]];const sg=o.thumb||1;const c=[W[0]+dir[0]*hr*.85,W[1]+dir[1]*hr*.85];const ang=Math.atan2(dir[1],dir[0]);
  const at=(a,b)=>[c[0]+dir[0]*a*hr+n[0]*b*hr*sg,c[1]+dir[1]*a*hr+n[1]*b*hr*sg];
  if(type==='gripB'){ // 뒷모습 그립: 주먹 등 + 관절 라인만
    P.part('skin',grp,g=>{pxEll(g,c[0]-dir[0]*hr*.1,c[1]-dir[1]*hr*.1,hr*.98,hr*.9,ang);});
    P.ovl(1,grp,g=>{g.lineWidth=Math.max(.7,hr*.14);const a=at(.55,-.7),b=at(.55,.7);g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo(at(.75,0)[0],at(.75,0)[1],b[0],b[1]);g.stroke();});
    P.ovl(3,grp,g=>{g.lineWidth=Math.max(.7,hr*.12);const a=at(.2,-.6),b=at(.2,.4);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();});return;}
  if(type==='fist'||type==='grip'){
    P.part('skin',grp,g=>{pxEll(g,c[0]-dir[0]*hr*.15,c[1]-dir[1]*hr*.15,hr*.95,hr*.92,ang);});
    // 손가락 4마디 (손잡이를 감싼 모양)
    for(let i=0;i<4;i++){const q=-.62+i*.41;P.part('skin',grp,g=>{const a=at(.38,q),b=at(.78,q);pxTube(g,[[a[0],a[1],hr*.27],[b[0],b[1],hr*.25]],2);},{edge:2});}
    P.part('skin',grp,g=>{const a=at(-.25,.78),b=at(.5,.72);pxTube(g,[[a[0],a[1],hr*.34],[b[0],b[1],hr*.27]],3);},{edge:2});
    P.ovl(3,grp,g=>{g.lineWidth=Math.max(.7,hr*.12);const a=at(.85,-.6),b=at(.85,.5);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();});}
  else if(type==='open'||type==='hold'||type==='point'){
    P.part('skin',grp,g=>{pxEll(g,c[0],c[1],hr*.92,hr*.9,ang);});
    const fing=type==='point'?[[.05,1.5]]:type==='hold'?[[-.45,.75],[-.15,.85],[.15,.85],[.45,.75]]:[[-.55,1.15],[-.18,1.3],[.18,1.25],[.52,1.05]];
    P.part('skin',grp,g=>{fing.forEach(([q,l],i)=>{const sp=type==='open'?q*.5:0;const a=at(.5,q),b=at(.5+l,q+sp);pxTube(g,[[a[0],a[1],hr*.3],[b[0],b[1],hr*.25]],3);});},{edge:2});
    if(type==='point')P.part('skin',grp,g=>{for(const q of [-.45,-.1,.25]){const a=at(.4,q*-1-.1),b=at(.75,q*-1-.15);pxTube(g,[[a[0],a[1],hr*.32],[b[0],b[1],hr*.3]],2);}},{edge:2});
    P.part('skin',grp,g=>{const a=at(-.2,.75),b=at(.6,1.1);pxTube(g,[[a[0],a[1],hr*.34],[b[0],b[1],hr*.26]],3);},{edge:2});}
  else if(type==='vsign'||type==='thumb'||type==='shaka'){
    P.part('skin',grp,g=>{pxEll(g,c[0]-dir[0]*hr*.1,c[1]-dir[1]*hr*.1,hr*.95,hr*.9,ang);});
    const td=o.tdir?nrm([0,0],o.tdir):[n[0]*sg,n[1]*sg];
    if(type==='vsign'){for(const [q,sp] of [[-.28,-.32],[.18,.3]])P.part('skin',grp,g=>{const a=at(.55,q),b=[a[0]+(dir[0]+n[0]*sp*sg)*hr*1.45,a[1]+(dir[1]+n[1]*sp*sg)*hr*1.45];pxTube(g,[[a[0],a[1],hr*.29],[b[0],b[1],hr*.24]],3);},{edge:2});
      P.part('skin',grp,g=>{for(const q of [.5,.82]){const a=at(.35,q),b=at(.7,q-.05);pxTube(g,[[a[0],a[1],hr*.27],[b[0],b[1],hr*.25]],2);}},{edge:2});}
    else{for(let i=0;i<4;i++){const q=-.62+i*.41;if(type==='shaka'&&i===0)continue;P.part('skin',grp,g=>{const a=at(.38,q),b=at(.78,q);pxTube(g,[[a[0],a[1],hr*.27],[b[0],b[1],hr*.25]],2);},{edge:2});}
      if(type==='shaka')P.part('skin',grp,g=>{const a=at(.4,-.6),b=[a[0]-td[0]*hr*1.4+dir[0]*hr*.4,a[1]-td[1]*hr*1.4+dir[1]*hr*.4];pxTube(g,[[a[0],a[1],hr*.26],[b[0],b[1],hr*.22]],3);},{edge:2});}
    if(type!=='vsign')P.part('skin',grp,g=>{const a=[c[0]+td[0]*hr*.5,c[1]+td[1]*hr*.5],b=[c[0]+td[0]*hr*1.75,c[1]+td[1]*hr*1.75];pxTube(g,[[a[0],a[1],hr*.36],[b[0],b[1],hr*.29]],3);},{edge:2});}
  else if(type==='flat'){
    P.part('skin',grp,g=>{pxEll(g,c[0],c[1],hr*.95,hr*.82,ang);});
    P.part('skin',grp,g=>{const a=at(.45,0),b=at(1.7,0);pxTube(g,[[a[0],a[1],hr*.62],[b[0],b[1],hr*.5]],3);},{edge:2});
    P.ovl(2,grp,g=>{g.lineWidth=.6;for(const q of [-.2,.2]){const a=at(1,q),b=at(1.9,q);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}});
    P.part('skin',grp,g=>{const a=at(-.1,.7),b=at(.7,.95);pxTube(g,[[a[0],a[1],hr*.32],[b[0],b[1],hr*.26]],3);},{edge:2});}
}
// 라켓: 손 중심 G · 방향 dir(손잡이→헤드) · s 배율 · fr 원근(1=정면)
function pxRacket(P,C,G,o){const s=o.s||1,fr=o.fr??.9;const d=nrm([0,0],o.dir);const n=[-d[1],d[0]];const ang=Math.atan2(d[1],d[0]);
  const pl=o.pl||1;const hb=[G[0]-d[0]*5*s*pl,G[1]-d[1]*5*s*pl],ht=[G[0]+d[0]*8*s*pl,G[1]+d[1]*8*s*pl];const bc=[G[0]+d[0]*(8+12)*s*pl,G[1]+d[1]*(8+12)*s*pl];const th=(o.th??1.6)*s;
  P.part('wood','racketH',g=>{pxTube(g,[[hb[0],hb[1],1.9*s],[G[0],G[1],1.5*s],[ht[0],ht[1],1.6*s]],3);});
  P.part('edge','racket',g=>{pxEll(g,bc[0]+n[0]*th,bc[1]+n[1]*th,12.6*s,11.4*s*fr+th*.6,ang);pxTube(g,[[ht[0],ht[1],2.4*s],[ht[0]+d[0]*4*s,ht[1]+d[1]*4*s,3.4*s]],2);},{});
  P.part(o.black?'rubk':'rub','racket',g=>{pxEll(g,bc[0],bc[1],12*s,10.8*s*fr,ang);},{edge:1});
  P.ovl(3,'racket',g=>{g.lineWidth=1.2;g.beginPath();g.ellipse(bc[0],bc[1],12*s*.66,10.8*s*fr*.66,ang,Math.PI*1.05,Math.PI*1.45);g.stroke();});
  return bc;}
// 인게임 라켓 (크게 과장 · 깔끔한 링 · 평면 러버 + 광택)
function pxRacketG(P,C,G,o){const s=o.s||1,fr=o.fr??.9;const d=nrm([0,0],o.dir);const n=[-d[1],d[0]];const ang=Math.atan2(d[1],d[0]);
  const hb=[G[0]-d[0]*6*s,G[1]-d[1]*6*s],ht=[G[0]+d[0]*9*s,G[1]+d[1]*9*s];const bc=[G[0]+d[0]*(9+11.5)*s,G[1]+d[1]*(9+11.5)*s];const R1=12*s,R2=10.8*s*fr;
  P.mats.wood2||P.mat('wood2','#d89a52','cloth');
  P.part('wood2','racketH',g=>{pxTube(g,[[hb[0],hb[1],2.6*s],[hb[0]+d[0]*2*s,hb[1]+d[1]*2*s,2.1*s],[ht[0],ht[1],2.2*s]],3);},{flat:2});
  P.ovl(1,'racketH',g=>{g.lineWidth=Math.max(.7,1*s);g.beginPath();g.moveTo(hb[0]+n[0]*s,hb[1]+n[1]*s);g.lineTo(ht[0]+n[0]*s,ht[1]+n[1]*s);g.stroke();});
  P.part('wood2','racket',g=>{pxEll(g,bc[0]+n[0]*.9*s,bc[1]+n[1]*.9*s,R1+1.3*s,R2+1.3*s,ang);},{flat:2});
  P.part(o.black?'rubk':'rub','racket',g=>{pxEll(g,bc[0],bc[1],R1,R2,ang);},{edge:1,flat:2});
  P.ovl(1,'racket',g=>{g.lineWidth=Math.max(1,2.2*s);g.beginPath();g.ellipse(bc[0],bc[1],R1*.78,R2*.78,ang,.15,1.35);g.stroke();});
  P.ovl(3,'racket',g=>{g.lineWidth=Math.max(1,1.6*s);g.beginPath();g.ellipse(bc[0],bc[1],R1*.66,R2*.66,ang,Math.PI*1.08,Math.PI*1.5);g.stroke();});
  return bc;}
// 소품
function pxProp(P,C,name,at,o={}){
  switch(name){
    case 'notebook':case 'tablet':{if(name==='tablet')o.tablet=1;const a=o.ang||-.2;P.part(o.tablet?'dark':'book','prop',g=>{g.translate(at[0],at[1]);g.rotate(a);g.fillRect(-9,-12,18,23);});
      P.part('paper','prop',g=>{g.translate(at[0],at[1]);g.rotate(a);g.fillRect(-9.6,-11.4,1.6,22);},{edge:1});
      P.stamp(Q=>{const ca=Math.cos(a),sa=Math.sin(a),K=Q.k||1;const p=(x,y)=>Q.D(at[0]+x*ca-y*sa,at[1]+x*sa+y*ca);const c=pxN(o.tablet?'#7ef0ff':'#5ae0ff'),c2=pxN('#ffd23f');
        for(let i=0;i<4;i++){const q0=p(-5,-7+i*3.6),q1=p(4-(i%2)*3,-7+i*3.6);Q.line(q0[0],q0[1],q1[0],q1[1],i===3?c2:c,Q.isMat('book','dark'));}});break;}
    case 'surf':{P.part('white','prop',g=>{g.translate(at[0],at[1]);g.rotate(o.ang||-.18);g.beginPath();g.ellipse(0,0,9,44,0,0,7);g.fill();});
      P.part('acc','prop',g=>{g.translate(at[0],at[1]);g.rotate(o.ang||-.18);g.beginPath();g.ellipse(0,0,9,44,0,0,7);g.clip();g.fillRect(-10,-6,20,5);g.fillRect(-1,-44,2,88);},{edge:1});break;}
    case 'tea':{P.part('white','prop',g=>{g.translate(at[0],at[1]);g.beginPath();g.moveTo(-6,-5);g.lineTo(6,-5);g.quadraticCurveTo(5.4,5,0,5.6);g.quadraticCurveTo(-5.4,5,-6,-5);g.fill();});
      P.part('acc','prop',g=>{g.translate(at[0],at[1]);g.beginPath();g.ellipse(0,-5,5.8,1.5,0,0,7);g.fill();},{flat:2});
      P.stamp(Q=>{const K=Q.k||1;const c=pxN('#ffffff');for(const dx of [-2,2]){for(let i=0;i<8;i++){const [x,y]=Q.D(at[0]+dx+Math.sin(i*.9+dx)*1.4,at[1]-8-i*1.2);if(i%3!==2)Q.pset(x,y,c);}}});break;}
    case 'taewak':{P.part('orange','prop',g=>{pxEll(g,at[0],at[1],11,10);});P.part('white','prop',g=>{g.beginPath();g.ellipse(at[0],at[1],11,10,0,0,7);g.clip();g.fillRect(at[0]-12,at[1]-1.6,24,3.2);},{edge:1});
      P.ovl(3,'prop',g=>{g.beginPath();g.ellipse(at[0]-4,at[1]-5,3,1.6,-.5,0,7);g.fill();});break;}
    case 'apple':{P.part('red','prop',g=>{pxEll(g,at[0],at[1],5,4.6);});P.part('leaf','prop',g=>{pxEll(g,at[0]+2,at[1]-5,2.6,1.2,-.5);},{edge:1});P.ovl(3,'prop',g=>{pxEll(g,at[0]-2,at[1]-2,1.2,1);});break;}
    case 'anchor':{P.part('metal2','prop',g=>{g.translate(at[0],at[1]);g.rotate(o.ang||0);g.fillRect(-1.8,-20,3.6,36);g.fillRect(-10,-14,20,3.4);g.lineWidth=3.4;g.beginPath();g.arc(0,8,13,.1,Math.PI-.1);g.stroke();g.beginPath();g.arc(0,-23,3.6,0,7);g.lineWidth=2.4;g.stroke();});break;}
  }
}

/* ================= v8 도트 일러스트: 포즈 · 배경 · 효과 · 프레임 · 컷인 · 공개 API =================
   디자인 좌표 120×168 → 네이티브 180×252 (k=1.5) → 출력 ×2 = 360×504 */
const PXK_=1.5,PXNW=180,PXNH=252;
// 캐릭터별 장면 연출 (fx: 전용 효과)
const PX_ACE={
  한강빈:{fx:'holo',card:{pose:'notebook',ex:'smirk'},special:{pose:'smash',ex:'fire'},win:{pose:'glasses',ex:'smirk'},lose:{pose:'notebook',ex:'grit',glare:1}},
  마파도:{fx:'waves',card:{pose:'cross',ex:'fire'},special:{pose:'smash',ex:'roar'},win:{pose:'flex',ex:'roar'},lose:{pose:'wipe',ex:'grit'}},
  윤비행:{fx:'contrail',card:{pose:'salute',ex:'smirk'},special:{pose:'drive',ex:'fire'},win:{pose:'vsign',ex:'win'},lose:{pose:'hang',ex:'grit'}},
  능금아:{fx:'flames',card:{pose:'shoulder',ex:'fire'},special:{pose:'smash',ex:'roar'},win:{pose:'jump',ex:'win'},lose:{pose:'cry',ex:'sad'}},
  정밀한:{fx:'circuit',card:{pose:'tablet',ex:'normal'},special:{pose:'drive',ex:'fire'},win:{pose:'thumb',ex:'smirk'},lose:{pose:'hang',ex:'grit',glare:1}},
  '백커트 옹':{fx:'leaves',card:{pose:'beard',ex:'smirk'},special:{pose:'chop',ex:'fire'},win:{pose:'tea',ex:'win'},lose:{pose:'hang',ex:'grit'}},
  파도연:{fx:'waves',card:{pose:'shaka',ex:'smirk'},special:{pose:'smash',ex:'smirk'},win:{pose:'shaka2',ex:'win'},lose:{pose:'hang',ex:'sad'}},
  고바람:{fx:'waves',card:{pose:'cross',ex:'fire',mask:1},special:{pose:'smash',ex:'roar'},win:{pose:'flex',ex:'roar',mask:1},lose:{pose:'wipe',ex:'grit'}},
};
const PX_STYLE={loop:{special:'smash',win:'fistpump'},all:{special:'smash',win:'fistpump'},speed:{special:'drive',win:'vsign'},chop:{special:'chop',win:'thumb'},trick:{special:'smash',win:'vsign'}};
const PX_TRAIT_EX={hard:'fire',clutch:'smirk',mood:'win',nervy:'normal'};
function pxPlan(info,scene){
  const A0=PX_ACE[info.ace]||{};const A={...(A0[scene]||{})};const st=PX_STYLE[info.style]||PX_STYLE.all;const seed=(info.name||'').length+(info.pid||0);
  if(!A.pose)A.pose=scene==='card'?'hip':scene==='special'?st.special:scene==='win'?(seed%2?st.win:'fistpump'):'hang';
  if(!A.ex)A.ex=scene==='card'?(info.expr==='normal'?'normal':PX_TRAIT_EX[info.trait]||'smirk'):scene==='special'?(seed%2?'roar':'fire'):scene==='win'?'win':(seed%2?'grit':'sad');
  A.fx=A0.fx||null;return A;}
/* ----- 포즈 ----- */
function pxFigure(P,C,info,scene,f=0){
  const A=pxPlan(info,scene);
  const Z=({card:1.16,special:1.12,win:1.12,lose:1.16}[scene]||1)*(C.B.belly&&(scene==='win'||scene==='special')?.86:1);const B0=C.B;C.B={...B0};for(const k of ['sh','arm','fa','nk','wa','trap','nl','ua','fl'])C.B[k]=B0[k]*Z;C.B.hs=B0.hs*Z;
  const B=C.B,hs=B.hs;const ph=f/4*Math.PI*2;const br=Math.sin(ph)*.6;
  const sway=Math.sin(ph)*1.2+(scene==='special'?4:0);const blink=f===2&&scene!=='special';
  const head=(n,rot,ex,o={})=>({x:n[0]-2+(o.dx||0),y:n[1]-B.nl-21*hs+(o.dy||0),s:hs,rot,ex:blink&&!['win','roar','grit'].includes(ex)?'blink':ex,sway,mask:A.mask,shadesOn:false,...o});
  const sh=(n,lf=0,ln=0)=>[[n[0]-B.sh*.86,n[1]+3+B.trap*.25-lf],[n[0]+B.sh*1.02,n[1]+4+B.trap*.25-ln]];
  const out={scene,A};let N,H,SF,SN;const ex=A.ex;
  const body=(o={})=>{pxHeadBack(P,C,H);pxTorso(P,C,N,SF,SN,o);pxHeadFront(P,C,H);};
  const T=()=>pxXf(H.x,H.y,H.s,H.rot||0);
  const racketUp=()=>{const E=[SF[0]-B.arm*1.6,SF[1]+B.ua*.62],W=[SF[0]-B.arm*1.2,SF[1]-2];pxArm(P,C,'armF',SF,E,W,{hand:'grip',racket:{dir:[-.28,-1],s:1,fr:.92},dir:[-.1,-1]});};
  const racketLow=()=>{const E=[SF[0]-B.arm*.8,SF[1]+B.ua*.95],W=[SF[0]+2,SF[1]+B.ua*1.6];pxArm(P,C,'armF',SF,E,W,{hand:'grip',racket:{dir:[-.1,1],s:1,fr:.6}});};
  const fistUp=()=>{const E=[SF[0]-B.arm*1.4,SF[1]-B.ua*.3],W=[SF[0]-B.arm*.6,SF[1]-B.ua*.95];pxArm(P,C,'armF',SF,E,W,{hand:'fist',dir:[.1,-1],racket:{dir:[-.4,-1],s:1,fr:.9,under:1}});};
  const P_=pose=>pose;
  if(scene==='card'){
    const pz=A.pose;N=[61,(pz==='cross'?84:92)+br];[SF,SN]=sh(N);H=head(N,-.05,ex,{shadesOn:false});
    if(pz==='shaka')pxProp(P,C,'surf',[N[0]+B.sh*.9,N[1]+8],{ang:.16});
    if(pz==='shoulder'){const E=[SF[0]-B.arm*1.7,SF[1]+B.ua*.48],W=[SF[0]+2,SF[1]-6];pxRacket(P,C,pxHandC(C,W,nrm(E,W)),{dir:[-.55,-.85],s:1,fr:.9});}
    body();
    if(pz==='cross'){const Ef=[SF[0]-2,SF[1]+B.ua*.68],Wf=[N[0]+B.sh*.5,SF[1]+B.ua*.5];const En=[SN[0]+3,SN[1]+B.ua*.64],Wn=[N[0]-B.sh*.55,SN[1]+B.ua*.42];
      pxArm(P,C,'armF',SF,Ef,Wf,{hand:'none'});pxArm(P,C,'armN',SN,En,Wn,{hand:'grip',dir:[-.95,-.3],racket:{dir:[-.12,-1],s:1,fr:.8}});}
    else if(pz==='beard'){racketLow();const t=T();const ch=t(-3,21);const En=[SN[0]+B.arm*1.3,SN[1]+B.ua*.7],Wn=[ch[0]+6,ch[1]+9];pxArm(P,C,'armN',SN,En,Wn,{hand:'hold',dir:nrm(Wn,ch),k:.95});}
    else if(pz==='salute'){racketUp();const t=T();const br2=t(9,-6);const En=[SN[0]+B.arm*1.6+4,SN[1]+B.ua*.35],Wn=[br2[0]+11,br2[1]+9];pxArm(P,C,'armN',SN,En,Wn,{hand:'flat',dir:nrm(Wn,br2),k:.95});}
    else if(pz==='shoulder'){const E=[SF[0]-B.arm*1.7,SF[1]+B.ua*.48],W=[SF[0]+2,SF[1]-6];pxArm(P,C,'armF',SF,E,W,{hand:'grip',dir:nrm(E,W)});
      const En=[SN[0]+B.arm*1.5,SN[1]+B.ua*.55],Wn=[SN[0]-6,SN[1]+B.ua*.22];pxArm(P,C,'armN',SN,En,Wn,{hand:'fist',dir:[-.6,-.8]});}
    else if(pz==='shaka'){racketUp();const t=T();const p=t(22,14);const En=[SN[0]+B.arm*1.6+2,SN[1]+B.ua*.62],Wn=[p[0]+4,p[1]+10];pxArm(P,C,'armN',SN,En,Wn,{hand:'shaka',dir:[-.4,-.9],tdir:[-1,-.2]});}
    else{racketUp();
      if(pz==='notebook'||pz==='tablet'){const En=[SN[0]+5,SN[1]+B.ua*.9],Wn=[SN[0]-14,SN[1]+B.ua*.62];pxProp(P,C,pz,[Wn[0]-8,Wn[1]-6],{ang:-.25});pxArm(P,C,'armN',SN,En,Wn,{hand:'hold',dir:[-.6,-.8]});}
      else{const En=[SN[0]+B.arm*1.5,SN[1]+B.ua*.85],Wn=[SN[0]+2,SN[1]+B.ua*1.4];pxArm(P,C,'armN',SN,En,Wn,{hand:'fist'});}}}
  if(scene==='special'){const pz=A.pose;
    if(pz==='drive'){ // 카메라 쪽으로 내지르는 드라이브 (원근 단축)
      N=[80,106];SF=[N[0]-B.sh*.82,N[1]+5];SN=[N[0]+B.sh,N[1]+7+B.trap*.2];H=head(N,-.04,ex,{dx:-5,dy:2});
      const En=[SN[0]+B.arm*1.5+2,SN[1]+B.ua*.5],Wn=[SN[0]+B.arm*.8+6,SN[1]+B.ua*.95];pxArm(P,C,'armN',SN,En,Wn,{hand:'fist',dir:[-.2,1]});body({lean:-5});
      const E=[SF[0]-B.ua*.3,SF[1]+B.ua*.22],W=[E[0]-B.fl*.32,E[1]-B.fl*.08];const rd=nrm([0,0],[-.55,-.84]),rs=1.6,pl=.36;const bc=pxRacketPre(C,W,rd,rs,pl);out.ball=[bc[0]+15,bc[1]-12];out.blade=bc;out.trail='h';
      pxArm(P,C,'armF',SF,E,W,{hand:'grip',k:1.06,persp:1.45,racket:{dir:rd,s:rs,fr:.95,pl,under:0},dir:nrm(E,W)});}
    else if(pz==='chop'){ // 낮게 깎아 내리는 커트
      N=[84,108];SF=[N[0]-B.sh*.8,N[1]+5];SN=[N[0]+B.sh*.98,N[1]+3];H=head(N,.06,ex,{dx:-3,dy:5});
      const En=[SN[0]+B.arm*1.6+4,SN[1]-2],Wn=[SN[0]+B.arm*1.2+14,SN[1]-B.ua*.36];pxArm(P,C,'armN',SN,En,Wn,{hand:'flat',dir:[.4,-.9]});body({lean:-3});
      const E=[SF[0]-B.ua*.24,SF[1]+B.ua*.46],W=[E[0]-B.fl*.28,E[1]+B.fl*.22];const rd=nrm([0,0],[-.85,.3]),rs=1.35,pl=.62;const bc=pxRacketPre(C,W,rd,rs,pl);out.ball=[bc[0]+2,bc[1]-20];out.blade=bc;out.trail='low';
      pxArm(P,C,'armF',SF,E,W,{hand:'grip',racket:{dir:rd,s:rs,fr:.5,pl},dir:nrm(E,W)});}
    else{N=[70,110-(B.belly?6:0)];SF=[N[0]-B.sh*.8,N[1]+1];SN=[N[0]+B.sh*.98,N[1]+7+B.trap*.2];H=head(N,-.1,ex,{dx:-3,dy:2});
      const En=[SN[0]+B.arm*1.2+4,SN[1]+B.ua*.6],Wn=[SN[0]+B.arm*.4,SN[1]+B.ua*1.1];pxArm(P,C,'armN',SN,En,Wn,{hand:'fist',dir:[-.3,1]});body({lean:4});
      const E=[SF[0]-B.ua*.44,SF[1]-B.ua*.5],W=[E[0]-B.fl*.24,E[1]-B.fl*.8];const rd=nrm([0,0],[.62,-.78]),rs=1.4;const bc=pxRacketPre(C,W,rd,rs);out.ball=[bc[0]-17,bc[1]+3];out.blade=bc;out.trail='up';
      pxArm(P,C,'armF',SF,E,W,{hand:'grip',racket:{dir:rd,s:rs,fr:.8,under:1},dir:nrm(E,W)});}}
  if(scene==='win'){const pz=A.pose;
    if(pz==='flex'||pz==='jump'){N=[60,(pz==='jump'?92:100)+br];[SF,SN]=sh(N,2,2);H=head(N,0,ex,{dy:2});body();
      for(const [S,sg,g2] of [[SF,-1,'armF'],[SN,1,'armN']]){const E=pz==='flex'?[S[0]+sg*B.ua*.72,S[1]-B.ua*.08]:[S[0]+sg*B.arm*1.6,S[1]-B.ua*.35];const W=pz==='flex'?[E[0]-sg*B.fl*.18,E[1]-B.fl*.78]:[S[0]+sg*B.arm*.6,S[1]-B.ua*.98];
        pxArm(P,C,g2,S,E,W,{hand:'fist',flex:pz==='flex',dir:[sg*-.15,-1],racket:g2==='armF'?{dir:[-.5,-.9],s:.95,fr:.6,under:1}:null});}}
    else if(pz==='glasses'){N=[61,94+br];[SF,SN]=sh(N);H=head(N,-.08,ex,{glint:1});body();racketLow();
      const tip=T()(-2.8,4.6);const En=[SN[0]+4,SN[1]+B.ua*.8],Wn=[tip[0]+8,tip[1]+15];pxArm(P,C,'armN',SN,En,Wn,{hand:'point',dir:nrm(Wn,tip),k:.82});}
    else{N=[61,94+br];[SF,SN]=sh(N,1);H=head(N,-.04,ex,{});
      body();if(pz==='taewak')pxProp(P,C,'taewak',[N[0]+8,N[1]+44]);
      if(pz==='tea'||pz==='thumb')racketLow();else fistUp();
      const t=T();
      if(pz==='vsign'){const p=t(18,10);const En=[SN[0]+B.arm*1.6,SN[1]+B.ua*.5],Wn=[p[0]+5,p[1]+12];pxArm(P,C,'armN',SN,En,Wn,{hand:'vsign',dir:[-.25,-1]});}
      else if(pz==='thumb'){const En=[SN[0]+B.arm*1.4,SN[1]+B.ua*.75],Wn=[SN[0]-10,SN[1]+B.ua*.48];pxArm(P,C,'armN',SN,En,Wn,{hand:'thumb',dir:[-1,.05],tdir:[0,-1]});}
      else if(pz==='tea'){const En=[SN[0]+B.arm*1.2,SN[1]+B.ua*.75],Wn=[SN[0]-10,SN[1]+B.ua*.42];pxArm(P,C,'armN',SN,En,Wn,{hand:'open',dir:[-.3,-1]});pxProp(P,C,'tea',[Wn[0]-3,Wn[1]-11]);}
      else if(pz==='shaka2'){const En=[SN[0]+B.arm*1.6+6,SN[1]+2],Wn=[SN[0]+B.arm*.8+4,SN[1]-B.ua*.6];pxArm(P,C,'armN',SN,En,Wn,{hand:'shaka',dir:[-.2,-1],tdir:[-1,0]});}
      else if(pz==='taewak'){const En=[SN[0]+B.arm*1.3,SN[1]+B.ua*.75],Wn=[N[0]+20,N[1]+40];pxArm(P,C,'armN',SN,En,Wn,{hand:'hold',dir:[-.9,-.3]});}
      else{const En=[SN[0]+B.arm*1.6,SN[1]+B.ua*.6],Wn=[SN[0]-4,SN[1]+B.ua*.5];pxArm(P,C,'armN',SN,En,Wn,{hand:'fist',dir:[-.7,-.7]});}}}
  if(scene==='lose'){const pz=A.pose;
    N=[60,98];[SF,SN]=sh(N,-3,-3);H=head(N,.13,ex,{dy:9,dx:-1,sweat:pz!=='cry',tears:pz==='cry',shadowEyes:!A.glare&&pz!=='cry',glare:A.glare});
    body();
    if(pz==='wipe'){racketLow();const fh=T()(-6,-8);const En=[SN[0]+B.arm*1.2,SN[1]+B.ua*.55],Wn=[fh[0]+10,fh[1]+2];pxArm(P,C,'armN',SN,En,Wn,{hand:'fist',dir:[-1,-.15]});}
    else if(pz==='cry'){racketLow();const ey=T()(5,4);const En=[SN[0]+B.arm*1.4,SN[1]+B.ua*.55],Wn=[ey[0]+6,ey[1]+10];pxArm(P,C,'armN',SN,En,Wn,{hand:'fist',dir:nrm(Wn,ey)});}
    else{const E=[SF[0]-B.arm*.5,SF[1]+B.ua*.95],W=[SF[0]+2,SF[1]+B.ua*1.7];pxArm(P,C,'armF',SF,E,W,{hand:'grip',racket:{dir:[.08,1],s:1,fr:.5}});
      if(pz==='notebook'){const En=[SN[0]+3,SN[1]+B.ua*.85],Wn=[SN[0]-16,SN[1]+B.ua*.5];pxProp(P,C,'notebook',[Wn[0]-7,Wn[1]-2],{ang:-.05});pxArm(P,C,'armN',SN,En,Wn,{hand:'hold',dir:[-.8,-.6]});}
      else{const En=[SN[0]+B.arm*.6,SN[1]+B.ua*.95],Wn=[SN[0]-2,SN[1]+B.ua*1.7];pxArm(P,C,'armN',SN,En,Wn,{hand:'fist'});}}}
  Object.assign(out,{N,H,SF,SN});return out;
}
const pxRacketPre=(C,W,dir,s,pl=1)=>{const d=nrm([0,0],dir);const hr=C.B.fa*1.08;const G=[W[0]+d[0]*hr*.85,W[1]+d[1]*hr*.85];return [G[0]+d[0]*20*s*pl,G[1]+d[1]*20*s*pl];};
/* ----- 도트 그리기 유틸 (깔끔한 밴드 그라데이션 · ImageData 버퍼) ----- */
class PXB{constructor(g,W,H){this.g=g;this.W=W;this.H=H;this.im=g.getImageData(0,0,W,H);this.d=new Uint32Array(this.im.data.buffer);this.cc=new Map();}
  c(hex){let v=this.cc.get(hex);if(v===undefined){v=pxN(hex);this.cc.set(hex,v);}return v;}
  set(x,y,hex){x|=0;y|=0;if(x<0||y<0||x>=this.W||y>=this.H)return;this.d[y*this.W+x]=this.c(hex);}
  put(){this.g.putImageData(this.im,0,0);}}
function pxBands(Bf,x0,y0,w,h,cols,tf){const n=cols.length;const cv=cols.map(c=>Bf.c(c));for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){if(x<0||y<0||x>=Bf.W||y>=Bf.H)continue;const t=clamp(tf(x,y),0,.9999);const f=t*n;let k=f|0;if(f-k>.86&&((x+y)&1)&&k<n-1)k++;Bf.d[y*Bf.W+x]=cv[k];}}
function pxStar(g,x,y,r,c,c2='#ffffff'){x=Math.round(x);y=Math.round(y);g.fillStyle=c;g.fillRect(x-r,y,r*2+1,1);g.fillRect(x,y-r,1,r*2+1);if(r>1)g.fillRect(x-1,y-1,3,3);g.fillStyle=c2;g.fillRect(x,y,1,1);}
function pxRecolor(src,fn){const [c,g]=cvs(src.width,src.height);g.drawImage(src,0,0);const im=g.getImageData(0,0,c.width,c.height),d=im.data;for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const o=fn(d[i],d[i+1],d[i+2]);d[i]=o[0];d[i+1]=o[1];d[i+2]=o[2];}g.putImageData(im,0,0);return c;}
const hexRGB=h=>{const n=parseInt(h.slice(1),16);return [n>>16,(n>>8)&255,n&255];};
const pxPanoCache=new Map();
function pxPano(g,k,y,cA,cB){const key=k+cA+cB;let pano=pxPanoCache.get(key);if(!pano){pano=pxRecolor(panorama(k),(r,gg,b)=>{const l=(r*.3+gg*.59+b*.11)/255;return hexRGB(l>.55?cB:cA);});pxPanoCache.set(key,pano);if(pxPanoCache.size>40)pxPanoCache.delete(pxPanoCache.keys().next().value);}
  g.drawImage(pano,0,58,160,82,10,y,160,82);g.drawImage(pano,0,58,10,82,0,y,10,82);g.drawImage(pano,150,58,10,82,170,y,10,82);}
/* ----- 배경 ----- */
function pxBG(g,info,scene,f=0,fig={}){
  const W=PXNW,H=PXNH,K=PXK_;const u=info.uni,col=STYLE_COL[info.style]||'#ffd23f';const k=info.city||'seoul';const R=rng((info.name||'x').length*17+f*3);
  const tc=u.c,dk=mixc(shade(tc,.2),'#0a0420',.5),md=mixc(shade(tc,.42),'#1a0a4a',.25),m2=mixc(shade(tc,.66),'#1a0a4a',.1),lt=mixc(tc,'#ffffff',.12);
  const hx=fig.H?fig.H.x*K:90,hy=fig.H?fig.H.y*K:76;const fx=fig.A?fig.A.fx:null;
  if(scene==='lose'){
    let Bf=new PXB(g,W,H);pxBands(Bf,0,0,W,H,['#05061a','#0a0e2e','#121640','#1c1e52'],(x,y)=>y/H);Bf.put();
    pxPano(g,k,H-112,'#0a0c26','#2a3a76');
    for(let i=0;i<80;i++){const x=Math.floor(R()*W),y=Math.floor((R()*H+f*14)%H);g.fillStyle=i%3?'#3a4a8a':'#8aa0e0';g.fillRect(x,y,1,4+(i%3)*2);}
    if(f%4===1||f===0){let x=144,y=0;g.fillStyle='#d8e4ff';for(let i=0;i<9;i++){const nx=x+(i%2?-7:6),ny=y+11;for(let t=0;t<11;t++)g.fillRect(Math.round(x+(nx-x)*t/11),y+t,2,1);x=nx;y=ny;}}
    return;}
  if(scene==='special'){
    const cx=fig.ball?fig.ball[0]*K:46,cy=fig.ball?fig.ball[1]*K:60;const Bf=new PXB(g,W,H);
    pxBands(Bf,0,0,W,H,['#ffffff',mixc(col,'#ffffff',.5),mixc(md,col,.35),m2,md,dk,mixc(dk,'#000000',.3)],(x,y)=>Math.pow(Math.hypot(x-cx,y-cy)/220,.62));
    const NL=64,lines=[];for(let i=0;i<NL;i++)lines.push({a:i/NL*Math.PI*2+(R()-.5)*.04,w:.5+R()*2.2,r0:34+R()*36,c:Bf.c(i%4?mixc(md,col,.42):mixc(col,'#ffffff',.6))});
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=x-cx,dy=y-cy,r=Math.hypot(dx,dy);if(r<34)continue;const a=Math.atan2(dy,dx);const bi=Math.round((a<0?a+Math.PI*2:a)/(Math.PI*2)*NL);
      for(let o=-1;o<=1;o++){const L=lines[((bi+o)%NL+NL)%NL];const d=Math.abs(((a-L.a)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI);if(r>L.r0&&d*r<Math.min(L.w,(r-L.r0)*.05)+.3){Bf.d[y*W+x]=L.c;break;}}}
    Bf.put();
    if(fx==='circuit'||fx==='holo')pxFxBack(g,fx,W,H,R,f,col,scene);
    return;}
  // 카드 · 승리: 세로 밴드 + 도시 실루엣 + 헤일로
  let Bf=new PXB(g,W,H);pxBands(Bf,0,0,W,H,[dk,md,m2,mixc(tc,'#1a0a4a',.05),lt],(x,y)=>y/H*.92);Bf.put();
  pxPano(g,k,H-122,mixc(dk,'#000010',.25),mixc(md,'#ffffff',.06));
  if(fx&&fx!=='waves'&&fx!=='flames')pxFxBack(g,fx,W,H,R,f,col,scene);
  Bf=new PXB(g,W,H);
  const rad=scene==='win'?96:74;const cols=(scene==='win'?['#fff6c0','#ffe26a','#ffc23a','#ff9a3a',mixc(col,'#ff7a3a',.4)]:[mixc(col,'#ffffff',.45),mixc(col,'#ffffff',.2),col,mixc(col,tc,.4),mixc(col,dk,.55)]);
  const cv=cols.map(c=>Bf.c(c)),cvL=cols.map(c=>Bf.c(mixc(c,'#ffffff',.1)));
  for(let y=Math.max(0,Math.floor(hy-rad));y<Math.min(H,hy+rad);y++)for(let x=Math.max(0,Math.floor(hx-rad));x<Math.min(W,hx+rad);x++){const d=Math.hypot(x-hx,(y-hy)*1.04)/rad;if(d>1||d>.97&&((x+y)&1))continue;
    const ci=Math.min(4,Math.floor(d*d*5.2+(d>.5&&((x+y)&1)?.08:0)));Bf.d[y*W+x]=(scene==='card'&&d>.3&&d<.9&&((x+y)>>3)&1)?cvL[ci]:cv[ci];}
  const ringC=scene==='win'?'#fff6c0':mixc(col,'#ffffff',.55);for(let a=0;a<Math.PI*2;a+=.004)Bf.set(Math.round(hx+Math.cos(a)*(rad+3)),Math.round(hy+Math.sin(a)*(rad+3)*.96),ringC);
  if(scene==='win'){for(let i=0;i<20;i++){const a=i/20*Math.PI*2+.1;for(let r=rad+6;r<240;r++){if((r>>2)%2)continue;Bf.set(Math.round(hx+Math.cos(a)*r),Math.round(hy+Math.sin(a)*r),'#ffe26a');}}}
  if(scene==='card'&&fx==='waves'){for(let kk=0;kk<3;kk++){const y0=H-96+kk*10;const c0=['#2a7ae0','#1e5ab8','#143a8a'][kk];for(let x=0;x<W;x++){const y=Math.round(y0+Math.sin(x/14+kk*1.7+f*.8)*4);for(let yy=y;yy<H;yy++)Bf.set(x,yy,c0);if(kk===0||((x+kk)%3))Bf.set(x,y,'#e8f6ff');}}}
  if(scene==='card'&&fx==='flames'){for(let x=0;x<W;x++){const h=30+Math.round(20*Math.abs(Math.sin((x>>1)*.26+f*1.3))+14*Math.abs(Math.sin((x>>1)*.1-f)));for(let j=0;j<h;j++){const t=j/h;if(((x+j)&1)&&t>.85)continue;Bf.set(x,H-62-j,t<.4?'#e8301a':t<.75?'#ff8a1a':'#ffe24a');}}}
  Bf.put();
  if(scene==='card'){const t=(info.team||'').toUpperCase();g.globalAlpha=.35;for(let i=0;i<t.length;i++)drawText3(g,t[i],W-12,40+i*8,mixc(lt,'#ffffff',.3),1);g.globalAlpha=1;}
  for(let i=0;i<12;i++){pxStar(g,R()*W,R()*H*.55,i%3?1:2,i%2?'#ffffff':mixc(col,'#ffffff',.5));}
}
// 배경 전용 효과 (홀로그램 · 회로 · 비행운)
function pxFxBack(g,fx,W,H,R,f,col,scene){
  if(fx==='holo'){for(let i=0;i<5;i++){const x=Math.floor(8+R()*(W-60)),y=Math.floor(20+R()*(H*.5)),w=30+Math.floor(R()*20),h=16+Math.floor(R()*10);g.fillStyle='rgba(90,224,255,.16)';g.fillRect(x,y,w,h);g.fillStyle='#5ae0ff';g.fillRect(x,y,w,1);g.fillRect(x,y+h-1,w,1);g.fillRect(x,y,1,h);g.fillRect(x+w-1,y,1,h);
    let py=y+h-4;for(let k=0;k<w-6;k+=3){const ny=y+4+Math.floor(R()*(h-8));g.fillStyle=k%2?'#ffd23f':'#9af0ff';g.fillRect(x+3+k,Math.min(py,ny),1,Math.abs(ny-py)+1);py=ny;}}}
  if(fx==='circuit'){for(let i=0;i<10;i++){const y=12+i*22+Math.floor(R()*6);const left=R()<.5;let x=left?0:W-1;const L=30+Math.floor(R()*40);g.fillStyle='#7ef0ff';for(let s=0;s<L;s++){g.fillRect(left?x+s:x-s,y,1,1);}const x2=left?L:W-1-L;for(let s=0;s<10;s++)g.fillRect(x2,y+s,1,1);g.fillStyle='#ffffff';g.fillRect(x2-1,y+10,3,3);}}
  if(fx==='leaves'){const Rl=rng(11);for(let i=0;i<18;i++){const x=Math.round((Rl()*W+f*4)%W),y=Math.round((Rl()*H*.7+f*6)%(H*.7));const c=['#e8402a','#ff8a2a','#ffd23f'][i%3];g.fillStyle=c;g.fillRect(x,y,3,2);g.fillRect(x+1,y-1,1,4);}}
  if(fx==='contrail'){for(let k=0;k<3;k++){for(let x=0;x<W;x++){const y=Math.round(150-x*.62-k*9+Math.sin(x/18)*2);if(y<0)continue;g.fillStyle=k?'#e8f4ff':'#ffffff';g.fillRect(x,y,1,k?1:2);}}}
}
/* ----- 전경 효과 ----- */
function pxFX(g,info,scene,f,fig){const W=PXNW,H=PXNH,K=PXK_;const col=STYLE_COL[info.style]||'#ffd23f';const R=rng(f*7+3);const fx=fig.A?fig.A.fx:null;
  if(scene==='special'&&fig.ball){const bx=Math.round(fig.ball[0]*K),by=Math.round(fig.ball[1]*K);
    // 스윙 궤적
    if(fig.blade){const [cx,cy]=[fig.blade[0]*K,fig.blade[1]*K];const tr=fig.trail;const sg=info.hand==='L'?-1:1;
      for(let k=0;k<5;k++){const rr=60+k*5;const [a0,a1,ox,oy]=tr==='h'?[.4,1.5,cx+sg*8,cy-60]:tr==='low'?[-1.6,-.4,cx+sg*20,cy-56]:[-1.5,-.3,cx+sg*8,cy+64];
        for(let a=a0;a<a1;a+=.006){const x=Math.round(ox+Math.cos(a)*rr*sg*(tr==='low'?-1:1)),y=Math.round(oy+Math.sin(a)*rr*(tr==='h'?1:1));if(x<0||y<0||x>=W||y>=H)continue;const fade=(a-a0)/(a1-a0);if(((x*7+y*3)%11)/11>fade*(1-k*.15))continue;g.fillStyle=k<2?'#ffffff':mixc(col,'#ffffff',.3);g.fillRect(x,y,1,1);}}}
    for(let i=7;i>0;i--){const x=bx+i*6*(info.hand==='L'?-1:1),y=by+i*5;g.fillStyle=i>4?mixc(col,'#ffffff',.3):'#ffffff';g.fillRect(x-1,y-1,3,3);}
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2+f*.25,r0=9,r1=i%2?20:28;for(let r=r0;r<r1;r++){const x=Math.round(bx+Math.cos(a)*r),y=Math.round(by+Math.sin(a)*r);g.fillStyle=r>r1-4?col:'#ffffff';g.fillRect(x,y,1,1);}}
    const ball=['..KKKK..','.KWWWWK.','KWWWWWhK','KWWWWWhK','KWWWWhhK','KWWWhhhK','.KhhhhK.','..KKKK..'];ball.forEach((r,j)=>{for(let i=0;i<8;i++){const c={K:PX_INK,W:'#ffffff',h:'#ffd8b0'}[r[i]];if(c){g.fillStyle=c;g.fillRect(bx-4+i,by-4+j,1,1);}}});}
  if(fx==='waves'&&(scene==='special'||scene==='win')){for(let k=0;k<3;k++){const y0=H-30+k*9;for(let x=0;x<W;x++){const y=Math.round(y0+Math.sin(x/14+k*1.7+f*.8)*4);g.fillStyle=['#2a7ae0','#1e5ab8','#143a8a'][k];g.fillRect(x,y,1,H-y);g.fillStyle='#e8f6ff';if(k===0||((x+k)%3))g.fillRect(x,y,1,1);}}}
  if(fx==='flames'&&(scene==='special'||scene==='win')){for(let x=0;x<W;x+=2){const h=26+Math.round(18*Math.abs(Math.sin(x*.13+f*1.3))+12*Math.abs(Math.sin(x*.05-f)));for(let j=0;j<h;j++){const t=j/h;const c=t<.4?'#e8301a':t<.75?'#ff8a1a':'#ffe24a';if(((x+j)&1)&&t>.85)continue;g.fillStyle=c;g.fillRect(x,H-j,2,1);}}}
  if(false){const Rl=rng(11);for(let i=0;i<10;i++){const x=Math.round((Rl()*W+f*5)%W),y=Math.round((Rl()*H+f*9)%H);const c=['#e8402a','#ff8a2a','#ffd23f'][i%3];g.fillStyle=PX_INK;g.fillRect(x-1,y-1,5,4);g.fillStyle=c;g.fillRect(x,y,3,2);g.fillRect(x+1,y-1,1,4);}}
  if(scene==='win'){const cf=['#ff5a6a','#ffd23f','#4cc3ee','#41e08f','#ffffff','#c08aff'];for(let i=0;i<60;i++){const x=Math.floor(R()*W),y=Math.floor((R()*H+f*6*(1+i%3))%H);g.fillStyle=cf[i%6];if(i%2)g.fillRect(x,y,3,2);else g.fillRect(x,y,2,3);}
    for(let i=0;i<8;i++)pxStar(g,R()*W,R()*110,(i+f)%3?1:3,'#fff6a0');}
}
/* ----- 텍스트 (Galmuri · 도트 외곽) ----- */
function pxText(g,txt,x,y,o={}){const size=o.size||11,bold=o.bold!==false;const tw=Math.ceil(String(txt).length*size*1.1)+12,th=Math.ceil(size*1.6)+4;const [c,t]=cvs(tw,th);t.font=`${bold?'bold ':''}${size}px Galmuri11`;t.textBaseline='top';t.fillStyle='#fff';t.fillText(txt,2,2);
  const w=Math.min(tw-2,Math.ceil(t.measureText(txt).width)+4),d=t.getImageData(0,0,tw,th).data;const on=(i,j)=>i>=0&&j>=0&&i<tw&&j<th&&d[(j*tw+i)*4+3]>110;
  const grad=o.grad||['#ffffff'];let top=th,bot=0;for(let j=0;j<th;j++)for(let i=0;i<w;i++)if(on(i,j)){top=Math.min(top,j);bot=Math.max(bot,j);}
  const ox=o.align==='right'?x-w+4:o.align==='center'?Math.round(x-w/2+2):x;const ow=o.ow||1;
  if(o.ol)for(let j=-ow;j<th+ow;j++)for(let i=-ow;i<=w+ow;i++){if(on(i,j))continue;let hit=false;for(let dy=-ow;dy<=ow&&!hit;dy++)for(let dx=-ow;dx<=ow;dx++){if(!o.ol2&&dx&&dy)continue;if(on(i+dx,j+dy)){hit=true;break;}}if(hit){g.fillStyle=o.ol;g.fillRect(ox+i-2,y+j-2,1,1);}}
  for(let j=0;j<th;j++)for(let i=0;i<w;i++)if(on(i,j)){const tt=bot>top?(j-top)/(bot-top+1):0;g.fillStyle=grad[Math.min(grad.length-1,Math.floor(tt*grad.length))];g.fillRect(ox+i-2,y+j-2,1,1);}
  return w-4;}
/* ----- 카드 프레임 ----- */
const PX_RARE={S:['#fff6c0','#ffd23f','#b87a08','#5a3204'],A:['#ffffff','#c8d8ff','#6a7ab0','#2a3260'],B:['#d8f4ff','#7fd3f7','#2a7ab0','#0a2a50'],C:['#f6dcc0','#c08a5a','#6a3a1a','#2a1408'],ACE:['#ffd8e4','#ff5a7a','#9a1a3a','#3a0614']};
function pxFrame(g,info){
  const W=PXNW,H=PXNH,col=STYLE_COL[info.style]||'#ffd23f';const rr=PX_RARE[info.talent]||PX_RARE.B;const u=info.uni;const plate=info.custom?'#1a0a2a':'#0a0626';
  for(let y=H-66;y<H;y++)for(let x=0;x<W;x++){const t=(y-(H-66))/12;if(t<1&&(((x+y)&1)||t<.5)&&(t<.5||((x>>1)+(y>>1))&1))continue;g.fillStyle=plate;g.fillRect(x,y,1,1);}
  g.fillStyle=col;g.fillRect(5,H-54,W-10,1);g.fillStyle=mixc(col,'#000000',.45);g.fillRect(5,H-53,W-10,1);
  if(info.arch){const [tc,tg]=cvs(180,20);const tw=pxText(tg,info.arch,4,3,{size:11,bold:false,grad:['#160c22']});g.fillStyle=col;g.fillRect(7,H-50,tw+6,13);for(let k=0;k<7;k++)g.fillRect(tw+13+k,H-50,1,13-k*2);g.drawImage(tc,6,H-50);}
  pxText(g,info.name||'',9,H-35,{size:22,grad:['#fffbd0','#fff06a','#ffd21a','#ffb01a','#ff7a1a','#f04a1a'],ol:'#2a0a3a',ol2:1,ow:2});
  drawText3(g,`${info.lv?'LV'+info.lv:info.custom?'TRAINEE':'ACE'} ${(STYLE_CODE[info.style]||'').slice(0,6)} ${info.hand==='L'?'LH':'RH'}`,9,H-10,'#c9d3f5',1);
  drawText3(g,(info.team||'').slice(0,12),W-8,H-10,mixc(u.c2==='#ffffff'?'#bff4ff':u.c2,'#ffffff',.35),1,'right');
  // 레어도 베벨 테두리
  g.fillStyle=rr[3];g.fillRect(0,0,W,1);g.fillRect(0,H-1,W,1);g.fillRect(0,0,1,H);g.fillRect(W-1,0,1,H);
  g.fillStyle=rr[1];g.fillRect(1,1,W-2,3);g.fillRect(1,H-4,W-2,3);g.fillRect(1,1,3,H-2);g.fillRect(W-4,1,3,H-2);
  g.fillStyle=rr[0];g.fillRect(1,1,W-2,1);g.fillRect(1,1,1,H-2);g.fillStyle=rr[2];g.fillRect(1,H-2,W-2,1);g.fillRect(W-2,1,1,H-2);
  g.fillStyle=rr[3];g.fillRect(4,4,W-8,1);g.fillRect(4,H-5,W-8,1);g.fillRect(4,4,1,H-8);g.fillRect(W-5,4,1,H-8);
  for(const [x,y] of [[1,1],[W-8,1],[1,H-8],[W-8,H-8]]){g.fillStyle=rr[3];g.fillRect(x,y,7,7);g.fillStyle=rr[0];g.fillRect(x+1,y+1,5,5);g.fillStyle=rr[1];g.fillRect(x+2,y+2,3,3);g.fillStyle='#ffffff';g.fillRect(x+2,y+2,1,1);}
  const ns=TALENT_STARS[info.talent]||3;for(let i=0;i<ns;i++){const x=15+i*11,y=15;g.fillStyle='#4a1a04';g.fillRect(x-1,y-5,3,11);g.fillRect(x-5,y-1,11,3);g.fillRect(x-3,y-3,7,7);g.fillStyle='#ffd23f';g.fillRect(x,y-4,1,9);g.fillRect(x-4,y,9,1);g.fillRect(x-2,y-2,5,5);g.fillStyle='#fff6c0';g.fillRect(x-1,y-2,2,2);}
  const bx=W-21,by=20;for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++){const d=Math.hypot(x,y);if(d>12.4)continue;g.fillStyle=d>11.2?PX_INK:d>9.6?'#ffffff':d>8.4?mixc(col,'#000000',.2):col;g.fillRect(bx+x,by+y,1,1);}
  drawText3(g,(STYLE_CODE[info.style]||'').slice(0,4),bx+1,by-2,PX_INK,1,'center');
}
/* ----- 장면 렌더 ----- */
function pxSceneNative(info,scene='card',f=0){
  const mir=info.hand==='L';const P=new PXL(PXNW,PXNH,mir,PXK_);const C=pxCtx(P,info);
  const fig=pxFigure(P,C,info,scene,f);
  const light=scene==='lose'?{x:.2,y:-1}:scene==='special'?{x:-.8,y:-.5}:{x:-.6,y:-.8};
  if(scene==='special'){P.rimDir=[1,0];P.rim=mixc(STYLE_COL[info.style]||'#ffd23f','#ffffff',.45);}
  if(scene==='lose'){P.rimDir=[1,-1];P.rim='#7a9ae8';}
  P.resolve().shadeTones(light).compose();
  const [c,g]=cvs(PXNW,PXNH);const fg={...fig};const mx=v=>PXW-v;if(mir){if(fg.H)fg.H={...fg.H,x:mx(fg.H.x)};if(fg.ball)fg.ball=[mx(fg.ball[0]),fg.ball[1]];if(fg.blade)fg.blade=[mx(fg.blade[0]),fg.blade[1]];}
  pxBG(g,info,scene,f,fg);g.drawImage(P.toCanvas(),0,0);pxFX(g,info,scene,f,fg);
  if(scene==='lose'){const im=g.getImageData(0,0,PXNW,PXNH),d=im.data;for(let i=0;i<d.length;i+=4){d[i]=d[i]*.84;d[i+1]=d[i+1]*.88;d[i+2]=Math.min(255,d[i+2]*1.02+8);}g.putImageData(im,0,0);}
  return c;}
function pxCardNative(info,f=0){const c=pxSceneNative(info,'card',f);pxFrame(c.getContext('2d'),info);return c;}
function pxUp(c,k=2){const [o,g]=cvs(c.width*k,c.height*k);g.imageSmoothingEnabled=false;g.drawImage(c,0,0,o.width,o.height);return o;}
const pxScene=pxSceneNative;
/* ----- KOF풍 필살기 컷인 (눈 클로즈업 띠 · 네이티브 240×96) ----- */
const PXC_W=240,PXC_H=96;
function pxCutin(info,f=0,ppl=null){
  const mir=info.hand==='L';const P=new PXL(PXC_W,PXC_H+60,mir,PXK_);const C=pxCtx(P,info);const s=2.15;
  const H={x:98,y:26-4.4*s+2,s,rot:-.06,ex:'fire',sway:2+f,neckLen:40,cutin:1,glow:STYLE_COL[info.style]};
  pxHeadBack(P,C,H);pxHeadFront(P,C,H);
  P.resolve().shadeTones({x:-.7,y:-.7});P.rimDir=[1,0];P.rim=mixc(STYLE_COL[info.style]||'#ffd23f','#ffffff',.5);P.compose();
  const col=STYLE_COL[info.style]||'#ffd23f',u=info.uni;const [c,g]=cvs(PXC_W,PXC_H);const R=rng(9+f);
  {const Bf=new PXB(g,PXC_W,PXC_H);pxBands(Bf,0,0,PXC_W,PXC_H,[mixc(shade(u.c,.22),'#000010',.35),shade(u.c,.38),shade(u.c,.55),mixc(u.c,col,.3)],(x,y)=>(mir?PXC_W-x:x)/PXC_W);Bf.put();}
  for(let i=0;i<26;i++){const y=Math.floor(R()*PXC_H),x=Math.floor((R()*PXC_W*1.4-f*40)%(PXC_W*1.4)),l=14+Math.floor(R()*60);g.fillStyle=i%3?mixc(col,'#ffffff',.3):'#ffffff';g.fillRect(x,y,l,1);}
  g.drawImage(P.toCanvas(),0,0,PXC_W,PXC_H,0,0,PXC_W,PXC_H);
  g.fillStyle=PX_INK;g.fillRect(0,0,PXC_W,3);g.fillRect(0,PXC_H-3,PXC_W,3);g.fillStyle=col;g.fillRect(0,3,PXC_W,1);g.fillRect(0,PXC_H-4,PXC_W,1);
  if(ppl)pxPPL(g,ppl,mir?PXC_W-70:6,PXC_H-20);
  return c;}
// 스폰서 PPL 명판 (컷인 · 필살기)
function pxPPL(g,en,x,y){const b=typeof BRAND!=='undefined'&&BRAND[en];const bg=b?b[1]:'#ffd23f',fg=b?b[2]:'#160c22';const w=Math.max(textW3('SPONSORED',1),textW3(en,1))+(b?20:8);
  g.fillStyle=PX_INK;g.fillRect(x-1,y-1,w+2,16);g.fillStyle=bg;g.fillRect(x,y,w,14);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x,y,w,1);
  drawText3(g,'SPONSORED',x+3,y+1,mixc(fg,bg,.35),1);drawText3(g,en,x+3,y+8,fg,1);
  if(b&&typeof drawIcon==='function'){try{drawIcon(g,b[3],x+w-11,y+3,fg,bg,1);}catch(e){}}}
/* ----- 공개 API: 캐시 · 큐 · 애니메이션 ----- */
const PX_CACHE=new Map();
function pxKey(info,scene,f){return JSON.stringify([info.look,info.uni,info.name,info.style,info.hand,info.lv,info.talent,scene,info.team,info.ace,info.custom,info.arch,info.trait,info.pid,info.expr==='normal',f]);}
function pxIllust(info,scene,f=0){const key=pxKey(info,scene,f);let c=PX_CACHE.get(key);if(c){PX_CACHE.delete(key);PX_CACHE.set(key,c);return c;}
  c=pxUp(scene==='card'?pxCardNative(info,f):pxSceneNative(info,scene,f),2);PX_CACHE.set(key,c);while(PX_CACHE.size>90)PX_CACHE.delete(PX_CACHE.keys().next().value);return c;}
const pxHas=(info,scene,f=0)=>PX_CACHE.has(pxKey(info,scene,f));
const PXQ=[];let pxQT=0;
function pxQueue(fn){PXQ.push(fn);if(!pxQT)pxQT=setTimeout(pxPump,16);}
function pxPump(){pxQT=0;const t0=performance.now();while(PXQ.length&&performance.now()-t0<14){try{PXQ.shift()();}catch(e){}}const dt=performance.now()-t0;if(PXQ.length)pxQT=setTimeout(pxPump,dt>30?Math.min(90,dt*.6):16);}
// 4프레임 루프 (눈 깜빡임 · 머리 흔들림 · 호흡 · 효과): 화면에 붙어 있는 동안만
const PX_SEQ=[0,1,0,3,0,1,0,3,2,0,1,0,3];const PX_ANIMS=new Set();let pxTick=0;
function pxAnimate(cv,info,scene){for(const b of PX_ANIMS)if(b.cv===cv)PX_ANIMS.delete(b);const a={cv,info,scene,fr:[]};PX_ANIMS.add(a);pxQueue(()=>{if(cv.isConnected)a.fr[0]=pxIllust(info,scene,0);});for(let f=1;f<4;f++)pxQueue(()=>{if(cv.isConnected)a.fr[f]=pxIllust(info,scene,f);});a.fr[0]=pxHas(info,scene,0)?pxIllust(info,scene,0):null;return a;}
setInterval(()=>{pxTick++;const f=PX_SEQ[pxTick%PX_SEQ.length];for(const a of PX_ANIMS){if(!a.cv.isConnected){PX_ANIMS.delete(a);continue;}if(matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)continue;const fr=a.fr[f]||a.fr[0];if(fr){const g=a.cv.getContext('2d');g.imageSmoothingEnabled=a.cv.width>=fr.width;g.clearRect(0,0,a.cv.width,a.cv.height);g.drawImage(fr,0,0,a.cv.width,a.cv.height);}}},240);
/* ----- 게임 연동: 카드 · 장면 공개 API ----- */
// 사용자 사진 카드 (일반 선수): 도트 배경 + 사진(도트화) + 도트 프레임
function pxPhotoNative(info,img){const [c,g]=cvs(PXNW,PXNH);pxBG(g,info,'card',0,{});const pw=PXNW-12,ph=PXNH-74,sc=Math.max(pw/img.width,ph/img.height);
  g.save();g.beginPath();g.rect(6,8,pw,ph);g.clip();g.imageSmoothingEnabled=true;g.drawImage(img,6+(pw-img.width*sc)/2,8+(ph-img.height*sc)/2,img.width*sc,img.height*sc);g.restore();
  g.fillStyle=PX_INK;g.fillRect(6,8,pw,1);g.fillRect(6,8+ph-1,pw,1);g.fillRect(6,8,1,ph);g.fillRect(6+pw-1,8,1,ph);pxFrame(g,info);return c;}
function illustCard(info){
  const scene=sceneOf(info);if(typeof artCardFor==='function'){const a=artCardFor(info,scene);if(a)return a;}
  const img=info.pid!=null?getPImg(info.pid):null;
  if(img&&scene==='card'){const key='img|'+pxKey(info,scene,0);let c=PX_CACHE.get(key);if(c)return c;
    c=info.custom?photoCard(info,img):pxUp(pxPhotoNative(info,img),2);PX_CACHE.set(key,c);return c;}
  return pxIllust(info,scene,0);}
// 캔버스에 카드 그리기 (캐시에 없으면 자리표시 후 큐에서 렌더 · anim=true면 4프레임 루프)
function drawCardTo(cv,info,o={}){const g=cv.getContext('2d');const scene=sceneOf(info);const img=info.pid!=null?getPImg(info.pid):null;
  const paint=()=>{g.imageSmoothingEnabled=cv.width<360;g.clearRect(0,0,cv.width,cv.height);g.drawImage(illustCard(info),0,0,cv.width,cv.height);};
  const art=typeof ART!=='undefined'&&artHas(artWhoInfo(info),scene);
  if(o.sync||art||(img&&scene==='card')||pxHas(info,scene,0))paint();
  else{const u=info.uni||{c:'#2a3a8a'};g.fillStyle=shade(u.c,.3);g.fillRect(0,0,cv.width,cv.height);g.fillStyle=shade(u.c,.5);g.fillRect(cv.width*.08,cv.height*.06,cv.width*.84,cv.height*.7);
    pxQueue(()=>{if(cv.isConnected||o.force)paint();});}
  if(art&&o.anim){artAnimate(cv,info,scene);return;}
  if(o.anim&&o.anim!=='art'&&!art&&!(img&&scene==='card'))pxAnimate(cv,info,scene);}
// 매치 시작 시 미리 그리기 (프레임 분산)
function pxPrewarm(list){for(const [info,scene] of list)pxQueue(()=>{pxIllust(info,scene,0);});}
const PX_CUT=new Map();
function pxCutFrames(info,ppl){const key=JSON.stringify([info.look,info.uni,info.style,info.hand,ppl]);let fr=PX_CUT.get(key);if(fr)return fr;fr=[];for(let f=0;f<4;f++)fr.push(pxUp(pxCutin(info,f,ppl),2));PX_CUT.set(key,fr);if(PX_CUT.size>6)PX_CUT.delete(PX_CUT.keys().next().value);return fr;}

/* ================= v9 인게임 도트 스프라이트 (도트 셀 엔진 · 리미티드 애니메이션) =================
   관절 포즈 → 파트 라벨맵 → 셀 명암 · 셀아웃 · 계단 보정 → 미리 굽기(bake)
   · 키프레임만 굽고 2~4틱 유지 (KOF식) · 큰 전환은 중간 1장 · 스윙 잔상 · 착지 충격 플래그
   · 앞모습(상대) / 뒷모습(내 선수) · near 160×200 / far 80×100 네이티브 */
const PXR_HS=.47; // 머리 로컬(높이 39) → 리그 단위 배율 (약 6등신)
const PXR_EX={fire:'fire',win:'win',sad:'lose',roar:'roar',normal:'normal',grit:'grit',smirk:'smirk',shock:'shock'};
// 리그 몸 → 도트 빌더용 치수
function pxRigC(P,def,B){const C=pxCtx(P,{look:def.look,uni:def.uni});C.B={...C.B,arm:B.arm*.86,fa:B.arm*.66,nk:B.arm*(B.belly?1.05:1.3),belly:B.belly||0,wa:B.wa,sh:B.sh};return C;}
// 스쿼시 · 스트레치 (발 기준)
function pxSquash(K,sx,sy){const f=p=>p&&[p[0]*sx,p[1]*sy];const o={...K};for(const k of ['sL','sR','head','fL','fR','hL','hR','kL','kR','eR','hRr','eL','hLl'])o[k]=f(K[k]);o.hipY=K.hipY*sy;o.shY=K.shY*sy;o.hipX=K.hipX*sx;o.shX=K.shX*sx;return o;}
/* ----- 뒷모습 머리 ----- */
function pxHeadBackView(P,C,H){
  const T=pxXf(H.x,H.y,H.s,H.rot||0);H.T=T;const L=C.L,st=L.hair||'sports',s=H.s;
  P.part('skin','neck',g=>{const a=T(0,8),b=[a[0],a[1]+(H.neckLen||10)];pxTube(g,[[a[0],a[1],C.B.nk/2],[b[0],b[1],C.B.nk/2*1.08]]);},{});
  P.part('skin','head',g=>{for(const x of [-15.2,15.2]){const e=T(x,3);pxEll(g,e[0],e[1],3*s,4.4*s);}});
  P.part('skin','head',g=>{const c=T(0,-3);pxEll(g,c[0],c[1],15.2*s,16.4*s,H.rot||0);},{edge:2});
  if(st!=='bald'){const nape=st==='buzz'?7:st==='bowl'||st==='under'?5:11;
    P.part('hair','hair',g=>{const c=T(0,-3.5);g.beginPath();g.ellipse(c[0],c[1],16.4*s,17.6*s,H.rot||0,0,7);g.clip();const a=T(-30,nape),b=T(30,nape);g.beginPath();g.moveTo(a[0],a[1]-200);g.lineTo(b[0],b[1]-200);g.lineTo(b[0],b[1]);g.lineTo(a[0],a[1]);g.fill();},{lock:1});
    if(st==='under')P.ovl(1,'hair',g=>{for(let j=0;j<3;j++)for(let i=0;i<8;i++){const p=T(-13+i*3.7+(j%2)*1.8,-1+j*2.4);g.beginPath();g.arc(p[0],p[1],.5,0,7);g.fill();}});
    if(st==='bun')P.part('hair','hair',g=>{const p=T(0,-22);pxEll(g,p[0],p[1],8*s,7.2*s);},{edge:2,lock:1});
    if(st==='side')P.ovl(1,'hair',g=>{g.lineWidth=.9;const a=T(6,-19),b=T(8,-4);g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo(a[0]+3*s,(a[1]+b[1])/2,b[0],b[1]);g.stroke();});
    if(st==='buzz')P.ovl(1,'hair',g=>{for(let i=0;i<7;i++){const p=T(-12+i*4,-4-(i%2)*4);g.beginPath();g.arc(p[0],p[1],.5,0,7);g.fill();}});
    if(st==='spiky')for(const a of [[[-6,-14],[-14,-24],[-19,-30],6],[[0,-16],[-2,-30],[-3,-36],6],[[6,-16],[8,-30],[10,-35],6],[[12,-10],[20,-20],[25,-24],5],[[-12,-8],[-20,-12],[-24,-10],4.6]])P.part('hair','hair',g=>{const A=T(...a[0]),Bc=T(...a[1]),D=T(...a[2]);pxLock(g,A,Bc,D,a[3]*s,0,.6);},{edge:2,lock:1});
    if(st==='perm')for(let i=0;i<12;i++){const a=i/12*Math.PI*2;P.part('hair','hair',g=>{const p=T(Math.cos(a)*14,-4+Math.sin(a)*14);pxEll(g,p[0],p[1],6*s,6*s);},{edge:2,lock:1});}
    if(st==='mohawk')for(let i=0;i<6;i++)P.part('hair','hair',g=>{const A=T(0,-12+i*3),D=T(0,-30+i*4);pxLock(g,A,[A[0],(A[1]+D[1])/2],D,3.4*s,0,.6);},{edge:2,lock:1});
    // 뒤로 늘어지는 머리 (몸 위에 그림)
    const lock=(r,c,t,w,k=.8)=>P.part('hair','hairBk',g=>{const a=T(...r),b=T(c[0]+H.sway*.4,c[1]),d=T(t[0]+H.sway,t[1]);pxLock(g,a,b,d,w*s,0,k);},{edge:2,lock:1});
    if(st==='long')for(const a of [[[-12,-6],[-17,20],[-15,52],7.5],[[12,-6],[17,20],[15,52],7.5],[[-5,-8],[-7,24],[-5,58],8.5],[[5,-8],[7,24],[5,58],8.5]])lock(...a);
    if(st==='pony'){P.part('red','hairT',g=>{const p=T(0,2);pxEll(g,p[0],p[1],2.8*s,2.6*s);});lock([0,2],[2,18],[1,40],6.5,.7);}
    if(st==='twin'){for(const x of [-12,12]){P.part('yel','hairT',g=>{const p=T(x,-4);pxEll(g,p[0],p[1],2.6*s,2.6*s);});lock([x,-4],[x*1.6,12],[x*1.4,34],6.5,.7);}}
    if(st==='bob')for(const x of [-14,-6,2,10])lock([x,0],[x,8],[x+1,14],5.5);
    if(st==='wave')for(const a of [[[-12,-6],[-19,12],[-13,30],7],[[12,-6],[19,12],[13,30],7],[[-5,-8],[-9,16],[-4,34],8],[[5,-8],[9,16],[4,34],8]])lock(...a,.6);
    if(st==='bun')P.part('red','hairT',g=>{const p=T(0,-16.4);pxEll(g,p[0],p[1],4.6*s,1.5*s);},{edge:1});
  }
  // 장비 뒷모습
  const gear=L.gear||'none';
  if(gear==='sailorhat'){P.part('white','cap',g=>{pxPoly(g,[T(-18,-9),T(-20,-19),T(-14,-26),T(0,-29),T(14,-26),T(20,-19),T(18,-9)]);});P.part('navy','cap',g=>{pxPoly(g,[T(-18,-9.5),T(-18.6,-14.5),T(18.6,-14.5),T(18,-9.5)]);},{edge:1});}
  if(gear==='cap'){P.part('acc','cap',g=>{const pts=[];for(let i=0;i<=16;i++){const a=Math.PI+i/16*Math.PI;pts.push(T(Math.cos(a)*16.8,-6+Math.sin(a)*15));}pxPoly(g,pts);});}
  if(gear==='flame'||L.acc==='band'||L.hb||gear==='goggles'||H.mask){P.part(gear==='flame'?'red':gear==='goggles'||H.mask?'dark':L.hb?'hb':'white','gear',g=>{pxPoly(g,[T(-16,-9),T(16,-9),T(16,-6),T(-16,-6)]);});}
  if(gear==='antenna'){P.part('dark','gear',g=>{const a=T(4,-17),b=T(8,-28);g.lineWidth=1.2;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();});P.part('red','gear',g=>{const p=T(8,-29);pxEll(g,p[0],p[1],2*s,2*s);});}
}
/* ----- 전신 몸통 · 다리 ----- */
function pxRigTorsoPath(g,K,B,bel){const mid=(K.shY+K.hipY)/2+3;g.beginPath();g.moveTo(K.sL[0]-1.6,K.sL[1]+.4);g.quadraticCurveTo(K.shX,K.shY-3.2,K.sR[0]+1.6,K.sR[1]+.4);g.lineTo(K.sR[0]+1.2,K.sR[1]+6);
  g.quadraticCurveTo(K.hipX+B.wa+1.5+bel*1.4,mid+bel*.8,K.hipX+B.wa+.8,K.hipY+1.5);g.lineTo(K.hipX-B.wa-.8,K.hipY+1.5);g.quadraticCurveTo(K.hipX-B.wa-1.5-bel*1.4,mid+bel*.8,K.sL[0]-1.2,K.sL[1]+6);g.closePath();}
function pxRigBody(P,C,K,B,view,u){
  const bel=B.belly||0;const shoe=SHOE_C[C.L.shoeC|0]||u.shoe||'#ff5a6a';P.mats.shoe||P.mat('shoe',shoe,'cloth');P.mats.sock||(SOCK_C[C.L.sockC|0]?P.mat('sock',SOCK_C[C.L.sockC|0],'cloth'):P.mat('sock','#f4f6ff','white'));
  // 다리
  for(const [h,k,f,gn,sg] of [[K.hL,K.kL,K.fL,'legL',-1],[K.hR,K.kR,K.fR,'legR',1]]){const an=[f[0],f[1]-2.6];const rt=B.leg*.88;const big=!!B.belly;
    // 허벅지: 엉덩이 → 대퇴 볼륨 → 무릎 (앞쪽 볼록)
    const t1=v2(h,k,.38),t1o=[t1[0]+sg*rt*.08,t1[1]];
    P.part('skin',gn,g=>pxTube(g,[[h[0],h[1]-1.5,rt*1.08],[t1o[0],t1o[1],rt*(big?1.16:1.1)],[k[0],k[1],rt*.8]],5));
    // 종아리: 무릎 → 종아리 근육(위 1/3 볼록) → 발목
    const c1=v2(k,an,.32),cO=[c1[0]-sg*rt*(view==='back'?.16:.08),c1[1]];
    P.part('skin',gn,g=>pxTube(g,[[k[0],k[1]-.4,rt*.78],[cO[0],cO[1],rt*(view==='back'?.98:.9)],[v2(k,an,.72)[0],v2(k,an,.72)[1],rt*.6],[an[0],an[1],rt*.5]],5));
    P.ovl(1,gn,g=>{g.lineWidth=.8;g.beginPath();g.arc(k[0]+sg*rt*.2,k[1]+.6,rt*.42,.3,2.2);g.stroke();});
    if(view==='back')P.ovl(1,gn,g=>{g.lineWidth=.8;g.beginPath();g.moveTo(k[0],k[1]+rt*.6);g.quadraticCurveTo(cO[0]-sg*rt*.3,cO[1]+rt*.4,v2(k,an,.62)[0],v2(k,an,.62)[1]);g.stroke();});
    P.part('sock',gn,g=>pxTube(g,[[an[0],an[1]-1.6,rt*.5],[an[0],an[1]+.4,rt*.48]],2),{edge:1});
    const sw=B.leg*.7+1.6;P.part('shoe',gn,g=>{rrect(g,f[0]-sw,f[1]-3.4,sw*2,3.6,1.6);g.fill();});
    P.ovl(2,gn,g=>{g.fillRect(f[0]-sw,f[1]-.8,sw*2,.8);});P.ovl(3,gn,g=>{g.fillRect(f[0]-sw*.6,f[1]-3,sw*.7,.8);});}
  // 반바지
  const tR=v2(K.hR,K.kR,.6),tL=v2(K.hL,K.kL,.6);
  P.part('pants','shorts',g=>{g.beginPath();g.moveTo(K.hipX-B.wa-1,K.hipY-2);g.lineTo(K.hipX+B.wa+1,K.hipY-2);g.lineTo(tR[0]+B.leg*1.1,tR[1]+.5);g.lineTo(tR[0]-B.leg*.8,tR[1]+.8);g.lineTo(K.hipX,K.hipY+4.5);g.lineTo(tL[0]+B.leg*.8,tL[1]+.8);g.lineTo(tL[0]-B.leg*1.1,tL[1]+.5);g.closePath();g.fill();});
  P.part('acc','shorts',g=>{for(const [t,sg] of [[tL,-1],[tR,1]]){g.beginPath();g.moveTo(K.hipX+sg*(B.wa+1.2),K.hipY-1.6);g.lineTo(t[0]+sg*B.leg*1.12,t[1]+.4);g.lineTo(t[0]+sg*B.leg*.78,t[1]+.4);g.lineTo(K.hipX+sg*(B.wa-.4),K.hipY-1.6);g.fill();}},{edge:1});
  // 몸통
  P.part('shirt','torso',g=>{pxRigTorsoPath(g,K,B,bel);g.fill();});
  const clip=g=>{pxRigTorsoPath(g,K,B,bel);g.clip();};const cx=K.shX,y0=K.shY,sw=B.sh;const W=u.c2==='#ffffff'?'white':'acc';
  if(view==='front'){
    switch(u.pat){
      case 'stripe':P.part(W,'torso',g=>{clip(g);for(let y=y0+4;y<K.hipY+4;y+=4.6)g.fillRect(cx-40,y,80,2);},{edge:1});break;
      case 'v':P.part(W,'torso',g=>{clip(g);g.lineWidth=2.2;g.beginPath();g.moveTo(cx-sw,y0+2);g.lineTo(cx,y0+B.T*.45);g.lineTo(cx+sw,y0+2);g.stroke();},{edge:1});break;
      case 'flame':P.part('yel','torso',g=>{clip(g);g.beginPath();g.moveTo(cx-40,K.hipY+4);for(let x=-40;x<=40;x+=3)g.lineTo(cx+x,K.hipY-5-((x/3)%2?6:1));g.lineTo(cx+40,K.hipY+4);g.fill();},{edge:1});break;
      case 'coat':case 'dobok':P.part('white','torso',g=>{clip(g);pxPoly(g,[[cx-2.4,y0-2],[cx+2,y0+B.T*.6],[cx-1,K.hipY+4],[cx-40,K.hipY+4],[cx-40,y0-4]]);},{edge:1});break;
      case 'hawaii':P.part('white','torso',g=>{clip(g);const R=rng(5);for(let i=0;i<9;i++){const x=cx-sw+R()*sw*2,y=y0+2+R()*B.T*.9;g.beginPath();g.arc(x,y,1.3,0,7);g.fill();}},{edge:1,flat:2});break;
      case 'sailor':P.part(W,'torso',g=>{clip(g);pxPoly(g,[[cx-3,y0-2],[cx,y0+7],[cx+3,y0-2],[cx+sw+3,y0-1],[cx+sw,y0+5],[cx,y0+11],[cx-sw,y0+5],[cx-sw-3,y0-1]]);},{edge:1});P.part('red','torso',g=>{pxPoly(g,[[cx-1.6,y0+7],[cx+1.6,y0+7],[cx+1,y0+12],[cx-1,y0+12]]);},{edge:1});break;
      case 'tie':P.part('white','torso',g=>{pxPoly(g,[[cx-3,y0-2],[cx,y0+3],[cx-4,y0+3]]);pxPoly(g,[[cx+3,y0-2],[cx,y0+3],[cx+4,y0+3]]);},{edge:1});P.part('navy','torso',g=>{pxPoly(g,[[cx-1,y0+2],[cx+1,y0+2],[cx+1.6,y0+B.T*.7],[cx,y0+B.T*.78],[cx-1.6,y0+B.T*.7]]);},{edge:1});break;
      default:P.part(W,'torso',g=>{clip(g);g.lineWidth=1.4;g.beginPath();g.moveTo(cx-3.4,y0-1.4);g.quadraticCurveTo(cx,y0+2.6,cx+3.4,y0-1.4);g.stroke();},{edge:1});}
    if(u.sp)P.part('white','torso',g=>{g.fillRect(cx+2.2,y0+4,5.2,2.4);},{edge:1,flat:2});
    if(bel)P.ovl(1,'torso',g=>{g.lineWidth=.9;g.beginPath();g.ellipse(K.hipX,K.hipY-1,B.wa*.9,3,0,.2,Math.PI-.2);g.stroke();});
    if(C.L.body==='muscle')P.ovl(1,'torso',g=>{g.lineWidth=.8;g.beginPath();g.moveTo(cx-sw*.55,y0+B.T*.3);g.quadraticCurveTo(cx,y0+B.T*.42,cx+sw*.55,y0+B.T*.3);g.moveTo(cx,y0+B.T*.34);g.lineTo(cx,y0+B.T*.6);g.stroke();});}
  else{ // 뒷모습: 등판 · 견갑골 주름
    if(u.pat==='stripe')P.part(W,'torso',g=>{clip(g);for(let y=y0+4;y<K.hipY+4;y+=4.6)g.fillRect(cx-40,y,80,2);},{edge:1});
    if(u.pat==='sailor')P.part(W,'torso',g=>{clip(g);g.fillRect(cx-sw*.9,y0-2,sw*1.8,9);},{edge:1});
    P.ovl(1,'torso',g=>{g.lineWidth=.8;g.beginPath();g.moveTo(cx-sw*.5,y0+3);g.quadraticCurveTo(cx-sw*.25,y0+B.T*.35,cx-sw*.05,y0+B.T*.42);g.moveTo(cx+sw*.5,y0+3);g.quadraticCurveTo(cx+sw*.25,y0+B.T*.35,cx+sw*.05,y0+B.T*.42);g.stroke();});}
  P.ovl(1,'torso',g=>{g.lineWidth=.8;g.beginPath();g.moveTo(K.hipX-B.wa*.6,K.hipY-1);g.quadraticCurveTo(K.hipX-B.wa*.2,K.hipY-3.5,K.hipX+B.wa*.2,K.hipY-1.2);g.stroke();});
}
/* ----- 한 프레임 굽기 ----- */
const PXR_SZ={near:{s:1.3,w:200,h:236,fy:228},far:{s:.62,w:96,h:112,fy:108},ui:{s:.62,w:80,h:100,fy:97}};
function pxRigBake(def,view,size,P0,meta={}){
  const z=PXR_SZ[size]||PXR_SZ.near;const mirror=(view==='front')!==(def.hand==='L');const B=def.body||RIG_BODY[def.look.body]||RIG_BODY.std;
  const bs=BODY_SCALE[def.look.body]||1;const zs=z.s*bs;
  const sq=P0.sq||0;const sx=1+sq*.12,sy=1-sq*.14;
  const K=pxSquash(rigSkel(B,P0),sx,sy);const Bq={...B,sh:B.sh*sx,wa:B.wa*sx,arm:B.arm*sx,leg:B.leg*sx,belly:(B.belly||0)*sx};
  const P=new PXL(z.w,z.h,mirror,zs,{ox:z.w/2,oy:z.fy,ss:3});const C=pxRigC(P,def,Bq);
  const ex=PXR_EX[P0.e]||'normal';const hs=PXR_HS*B.head*(B.belly?1.02:1);
  const H={x:K.head[0],y:K.head[1]+1.5,s:hs,rot:(P0.hd||0)*.03+(P0.lean||0)*.02,ex:meta.blink?'blink':ex,sway:(P0.lean||0)*.5,mask:false,tiny:z.tiny!=null?z.tiny:size!=='near'};
  const neckTop=pxXf(H.x,H.y,H.s,H.rot)(3,10);H.neckLen=Math.max(2,K.shY+2-neckTop[1]);
  const rsc=(P0.rs||1)*.64;const pd=P0.p||[1,-1];let dx=pd[0],dy=pd[1];if(def.grip==='pen'){const t=dx;dx=dx*.6-dy*.4;dy=dy*.6+t*.4+.35;}
  const back=view==='back';const rk={dir:[dx,dy],s:rsc,fr:.85,black:P0.bf>.5,under:true};
  const armR=()=>pxArm(P,C,'armR',K.sR,K.eR,K.hRr,{hand:def.fan?(P0.lv>.5?'vsign':'fist'):back?'gripB':'grip',racket:def.fan?null:rk,racketFn:pxRacketG,dir:nrm(K.eR,K.hRr),k:1,sleeveGrp:'torso'});
  const armL=()=>pxArm(P,C,'armL',K.sL,K.eL,K.hLl,{hand:P0.lv>.5?'vsign':back?'gripB':'fist',dir:nrm(K.eL,K.hLl),k:1,sleeveGrp:'torso'});
  if(view==='front'){
    pxHairBack(P,C,H,pxXf(H.x,H.y,H.s,H.rot),def.look.hair||'sports',H.sway);
    if(P0.rb>.5)armR();
    pxRigBody(P,C,K,Bq,view,def.uni);
    {const T=pxXf(H.x,H.y,H.s,H.rot);H.T=T;P.part('skin','neck',g=>{const a=T(3,10),b=[a[0],a[1]+H.neckLen];pxTube(g,[[a[0],a[1],C.B.nk/2],[b[0],b[1],C.B.nk/2*1.08]]);},{flat:1});}
    pxHeadFront(P,C,H);armL();if(!(P0.rb>.5))armR();}
  else{if(P0.rb>.5)armR();pxRigBody(P,C,K,Bq,view,def.uni);armL();pxHeadBackView(P,C,H);if(!(P0.rb>.5))armR();}
  P.resolve().shadeTones({x:-.6,y:-.8}).compose();
  const img=P.toCanvas();const N=pt=>[z.w/2+(mirror?-1:1)*pt[0]*zs,z.fy+pt[1]*zs];
  // 스윙 잔상 (이전 프레임 라켓 → 현재 라켓)
  if(meta.prev){const Kp=rigSkel(B,meta.prev);const a=N(Kp.hRr),b=N(K.hRr);const g=img.getContext('2d');const col=meta.smear||'#ffffff';const r0=Math.max(1.6,3.6*zs);const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2-Math.hypot(b[0]-a[0],b[1]-a[1])*.25;
    for(let t=0;t<=1;t+=.025){const u=1-t;const x=u*u*a[0]+2*u*t*mx+t*t*b[0],y=u*u*a[1]+2*u*t*my+t*t*b[1];const r=r0*(.25+.75*t);g.fillStyle=t>.7?'#ffffff':col;g.globalAlpha=.12+.5*t;g.beginPath();g.arc(Math.round(x),Math.round(y),r,0,7);g.fill();}g.globalAlpha=1;}
  if(view==='back'&&def.uni.sp&&(size==='near'||z.sp)){const g=img.getContext('2d');const t=String(def.uni.sp).slice(0,5).toUpperCase();const c=N([K.shX,K.shY+4.4]);const tw=t.length*4-1;
    g.fillStyle=shade(def.uni.c,.55);g.fillRect(Math.round(c[0]-tw/2)-1,Math.round(c[1])-1,tw+2,7);textGrid2(g,t,Math.round(c[0]-tw/2),Math.round(c[1]),'#ffffff');}
  if(view==='back'&&z.sp&&!def.fan&&def.look.num){const g=img.getContext('2d');const t=String(def.look.num).slice(0,2);const k=Math.max(1,Math.round(zs*1.15));const c=N([K.shX,(K.shY*1.55+K.hipY)/2.55+(def.uni.sp?2.5:0)]);const tw=(t.length*4-1)*k;const x0=Math.round(c[0]-tw/2),y0=Math.round(c[1]-2.5*k);
    const lum=(()=>{const n=parseInt(def.uni.c.slice(1),16);return ((n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11)/255;})();const col=lum>.72?'#1d2a6b':'#ffffff';
    for(let n=0;n<t.length;n++){const f=FONT3[t[n]]||FONT3[' '];for(let i=0;i<15;i++)if(f[i]==='1'){g.fillStyle=col;g.fillRect(x0+(n*4+(i%3))*k,y0+Math.floor(i/3)*k,k,k);}}}
  // 발밑 접지 계산용
  return {img,w:z.w,h:z.h,fy:z.fy,blade:null,lh:N(K.hLl),rh:N(K.hRr),px:1,zs};
}
/* ----- 리미티드 애니메이션 프레임 목록 ----- */
const PXR_FR=new Map();
function pxAnimFrames(name){let L=PXR_FR.get(name);if(L)return L;const A=RIG_ANIM[name]||RIG_ANIM.idle;const K=A.k;L=[];
  for(let i=0;i<K.length-1;i++){const [t0,a]=K[i],[t1,b]=K[i+1];const dt=t1-t0;const hold=(a.hit?1.7:1);
    if(dt>.13&&!a.snap){L.push({t0,t1:t0+dt*.5,pose:a,flags:a});L.push({t0:t0+dt*.5,t1,pose:lerpPose(a,b,.55),flags:{},prev:a});}
    else L.push({t0,t1,pose:a,flags:a,prev:i?K[i-1][1]:null});}
  if(!A.loop){const [tl,last]=K[K.length-1];L.push({t0:tl,t1:tl+.08,pose:last,flags:last});}
  // 임팩트 정지(hit) 프레임 유지 시간 늘리기 → 타임라인 재배치
  let acc=0;for(const f of L){const d=(f.t1-f.t0)*(f.flags&&f.flags.hit?1.6:1);f.a=acc;acc+=d;f.b=acc;}L.dur=acc;L.loop=!!A.loop;
  // 스윙 잔상: 라켓 각도가 크게 바뀌는 프레임
  for(let i=1;i<L.length;i++){const p=L[i-1].pose,q=L[i].pose;if(p.R&&q.R&&Math.hypot(q.R[2]-p.R[2],q.R[3]-p.R[3])>12)L[i].smear=p;}
  PXR_FR.set(name,L);return L;}
function pxFrameAt(name,t,tm=1){const L=pxAnimFrames(name);let x=t/tm;if(L.loop)x=x%L.dur;else if(x>=L.dur)return -1;for(let i=0;i<L.length;i++)if(x<L[i].b)return i;return L.length-1;}
/* ----- 캐시 · 큐 ----- */
const PXR_CACHE=new Map();let PXR_ON=true;
function pxrKey(def,view,size,anim,i,bl){return def.key+'|'+view+size+anim+'|'+i+(bl?'b':'');}
function pxrGet(def,view,size,anim,i,bl){return PXR_CACHE.get(pxrKey(def,view,size,anim,i,bl));}
function pxrMake(def,view,size,anim,i,bl){const k=pxrKey(def,view,size,anim,i,bl);let r=PXR_CACHE.get(k);if(r)return r;const L=pxAnimFrames(anim);const f=L[Math.max(0,Math.min(L.length-1,i))];
  r=pxRigBake(def,view,size,f.pose,{prev:f.smear,smear:STYLE_COL[def.style]?mixc(STYLE_COL[def.style],'#ffffff',.5):'#ffffff',blink:bl});PXR_CACHE.set(k,r);
  if(PXR_CACHE.size>1400){const it=PXR_CACHE.keys();for(let n=0;n<300;n++)PXR_CACHE.delete(it.next().value);}return r;}
const PXRQ=[];const PXRQS=new Set();let pxrT=0;
function pxrQueue(def,view,size,anim,i,bl){const k=pxrKey(def,view,size,anim,i,bl);if(PXR_CACHE.has(k)||PXRQS.has(k))return;PXRQS.add(k);PXRQ.push([def,view,size,anim,i,bl,k]);if(!pxrT)pxrT=setTimeout(pxrPump,8);}
function pxrPump(){pxrT=0;const t0=performance.now();while(PXRQ.length&&performance.now()-t0<10){const [d,v,s,a,i,bl,k]=PXRQ.shift();PXRQS.delete(k);try{pxrMake(d,v,s,a,i,bl);}catch(e){console.warn(e);}}if(PXRQ.length)pxrT=setTimeout(pxrPump,performance.now()-t0>24?28:6);}
function pxrWarm(def,view,size,anims){for(const a of anims){const L=pxAnimFrames(a);for(let i=0;i<L.length;i++)pxrQueue(def,view,size,a,i);if(a==='idle')pxrQueue(def,view,size,a,0,true);}}
/* ----- 체형별 리듬 · 무게 연출 ----- */
const BODY_TEMPO={big:1.25,muscle:1.08,kid:.85,elder:1.18,slim:.95,std:1};
const TEMPO_ANIMS=new Set(['idle','run','win','lose','fist','roar','wave','vsign','stomp','hop','kneel','bow']);
const PXR_FX=[];
function pxrFxAdd(x,y,kind,col,big,owner){PXR_FX.push({x,y,kind,col,t0:CLOCK,big,owner});if(PXR_FX.length>24)PXR_FX.shift();
  if(typeof M!=='undefined'&&M&&(kind==='stomp'||kind==='land'))M.shake=Math.max(M.shake||0,big?.35:.15);}
function pxrFxDraw(g,owner){for(let i=PXR_FX.length-1;i>=0;i--){const f=PXR_FX[i];if(owner&&f.owner!==owner)continue;const a=(CLOCK-f.t0)/(f.kind==='dust'?.35:.5);if(a>1){PXR_FX.splice(i,1);continue;}
  if(f.kind==='dust'){g.fillStyle=`rgba(230,220,200,${.7*(1-a)})`;for(const s of [-1,1]){const x=f.x+s*(3+a*8),y=f.y-a*3;g.fillRect(Math.round(x)-1,Math.round(y)-1,3,2);}continue;}
  const rw=(f.big?26:16)*(.3+a),rh=rw*.24;g.strokeStyle=f.col||'#ffd23f';g.globalAlpha=1-a;g.lineWidth=a<.4?2:1;g.beginPath();g.ellipse(f.x,f.y,rw,rh,0,0,Math.PI*2);g.stroke();
  if(a<.5){g.fillStyle='#ffffff';for(let k=0;k<8;k++){const an=k/8*Math.PI*2;g.fillRect(Math.round(f.x+Math.cos(an)*rw*1.1),Math.round(f.y+Math.sin(an)*rh*1.1-a*6),1,2);}}g.globalAlpha=1;}}

/* ================= 상태 / 저장 ================= */
const KEY='pingmaster.v6',V5_KEY='pingmaster.v5',V4_KEY='pingmaster.v4',OLD_KEY='spinmaster.v3';
let S=null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
function migrateSponsors(s){const TS={1:'led',2:'banner',3:'floor'};(s.sponsors||[]).forEach(x=>{if(!x.slot)x.slot=TS[x.tier]||'led';});(s.spOffers||[]).forEach(x=>{if(!x.slot)x.slot=TS[x.tier]||'led';});}
function load(){try{let t=localStorage.getItem(KEY);let s=t?JSON.parse(t):null;
  if(!s){const o5=localStorage.getItem(V5_KEY);const v5=o5?JSON.parse(o5):null;if(v5&&v5.v===5&&!v5.over){s=v5;}}
  if(!s){const o4=localStorage.getItem(V4_KEY);const v4=o4?JSON.parse(o4):null;if(v4&&v4.v===4&&!v4.over){s=v4;}}
  if(!s){const o=localStorage.getItem(OLD_KEY);const v3=o?JSON.parse(o):null;if(v3&&v3.v===3&&!v3.over){s=v3;s.players.forEach(p=>{if(!p.look.gear&&Math.random()<.5)p.look.gear=CITY[s.city].gear;});}}
  if(s&&s.v>=3){s.v=6;migrateSponsors(s);s.players.forEach(p=>{if(!p.look.eye)p.look.eye=pick(EYES);});return s;}return null;}catch(e){return null;}}
function clearSave(){try{localStorage.removeItem(KEY);}catch(e){}}

function makeSchedule(){
  const arr=[0,1,2,3,4,5,6,7];const half=[];
  for(let r=0;r<7;r++){const pairs=[];for(let i=0;i<4;i++){const a=arr[i],b=arr[7-i];pairs.push((r+i)%2?[b,a]:[a,b]);}half.push(pairs);arr.splice(1,0,arr.pop());}
  return [...half,...half.map(ps=>ps.map(([a,b])=>[b,a]))];
}
const rndName=()=>pick(SURNAMES)+pick(GIVEN);
function randLook(){return {body:pick(Object.keys(BODY)),hair:pick(HAIRSTYLES),hairC:weighted([[0,4],[1,3],[2,1],[3,1],[4,1],[5,2],[6,1],[7,.6],[8,.6],[9,.8],[10,.8],[11,1]]),skin:weighted([[0,3],[1,3],[2,2],[3,1.4],[4,1]]),
  acc:pick(['none','band','glasses','squareg','sportg','bandaid','wrist','none','none']),brow:pick(['angry','calm','calm']),eye:pick(EYES),mark:weighted([['none',6],['freckle',1.5],['mole',1]]),ht:irand(-1,1),
  gear:pick(['none','none','cap','ribbon',...CITIES.map(c=>c.gear)])};}
const ovr=p=>sum(Object.values(p.stats))/6;
const STYLE_SERVE={loop:'pendulum',speed:'backhand',chop:'chopserve',all:'pendulum',trick:'knuckle'};
const serveOf=p=>p.serve||STYLE_SERVE[p.style]||'pendulum';
const askSalary=p=>Math.round(3+ovr(p)*1.9+({S:3,A:1.5,B:0,C:-.5}[p.talent]||0)+p.lv*.25);
function mkPlayer(o){const p={lv:1,exp:0,pts:0,cond:100,inj:0,w:0,l:0,sw:0,sl:0,morale:70,lastPlayed:0,age:18,contract:2,...o};p.base={...p.stats};if(!p.salary)p.salary=askSalary(p);if(!p.special)p.special=STYLES[p.style].sp;return p;}
function genPlayer({lvl=0,youth=false,acad=0}={}){
  const style=weighted([['loop',.3],['speed',.2],['chop',.15],['all',.25],['trick',.1]]);
  const hand=Math.random()<.15?'L':'R',grip=Math.random()<.2?'pen':'shake';
  const rubber=style==='trick'?'long':style==='chop'?(Math.random()<.3?'long':'inv'):style==='speed'?(Math.random()<.4?'short':'inv'):'inv';
  const talent=youth?weighted([['S',.08+acad*.05],['A',.25+acad*.04],['B',.4],['C',.27]]):weighted([['S',.06],['A',.22],['B',.42],['C',.3]]);
  const base=youth?2.3:2.7+lvl*.5;const st=()=>r1(clamp(rand(base-.6,base+.8),1,TALENT_CAP[talent]));
  const stats={spd:st(),pow:st(),ctl:st(),spn:st(),men:st(),sta:st()};
  const emph={loop:'pow',speed:'spd',chop:'ctl',all:'men',trick:'spn'}[style];stats[emph]=r1(Math.min(TALENT_CAP[talent],stats[emph]+1));
  const look=randLook();
  if(youth){look.gear='none';look.acc=pick(['none','none','band']);}
  const serve=Math.random()<.6?STYLE_SERVE[style]:pick(Object.keys(SERVES));
  return mkPlayer({id:0,name:rndName(),look,hand,grip,rubber,style,talent,serve,trait:pick(Object.keys(TRAITS)),age:youth?irand(13,15):irand(17,31),lv:youth?1:irand(1,3+lvl),stats,contract:youth?3:2});
}
function newGame(cityKey,name){
  const clubs=[{city:cityKey,name,style:'me',me:true},...CITIES.filter(c=>c.k!==cityKey).map(c=>({city:c.k,name:c.club,style:c.ai}))].map(c=>({...c,w:0,l:0,gw:0,gl:0,pts:0}));
  const A=CITY[cityKey].ace;
  const players=[mkPlayer({id:1,name:A.name,look:JSON.parse(JSON.stringify(A.look)),hand:A.hand,grip:A.grip,rubber:A.rubber,style:A.style,talent:A.talent,trait:A.trait,serve:A.serve,ace:true,story:A.story,arch:A.arch,lv:5,age:A.age,salary:14,contract:3,stats:{...A.stats}})];
  for(let i=0;i<2;i++){const p=genPlayer({youth:true});p.id=2+i;p.age=irand(15,17);p.lv=irand(1,2);p.salary=4;players.push(p);}
  const sp1=SPONSOR_POOL.led[0];
  S={v:6,city:cityKey,club:{name},season:1,week:1,trainLeft:2,lv:0,budget:500,fans:300,startFans:300,fanMood:60,ticket:8,trust:60,fame:0,
     fac:{stand:0,train:0,med:0,acad:0},staff:{},sponsors:[{name:sp1[0],en:sp1[1],slot:'led',weekly:10,left:1,cond:null}],spOffers:[],merch:{stock:0,sold:0},
     players,nextId:4,fa:[],offers:[],clubs,sched:makeSchedule(),results:[],fin:{inc:{},exp:{}},hist:[],attHist:[],streak:0,warned:false,
     goals:null,record:{titles:0,advWins:0,wins:0,losses:0,seasons:[]},lastMode:'basic',flags:{},tab:'home',over:false};
  S.goals=genGoals();refreshFA();genSponsorOffers();save();
}
const myClub=()=>S.clubs[0];
const clubCity=i=>CITY[S.clubs[i].city];
const clubUni=i=>{const c=clubCity(i);const u={c:c.c,c2:c.c2,pat:c.pat};if(i===0){const k=S.sponsors.find(x=>x.slot==='kit');if(k)u.sp=k.en;}else if(AI_SPON[c.k]&&AI_SPON[c.k].kit)u.sp=AI_SPON[c.k].kit;return u;};
const uniMe=()=>clubUni(0);
// 플레이용 외형: 전형·그립·러버를 스프라이트에 반영
const _AL=new WeakMap();
const actorLook=p=>{let e=_AL.get(p);if(!e||e.src!==p.look||e.st!==p.style){e={src:p.look,st:p.style,v:{...p.look,st:p.style,gr:p.grip,rb:p.rubber}};_AL.set(p,e);}return e.v;};
// 아레나 스폰서 배치 (홈 구단 기준)
function sponsorLayout(k){if(S&&k===S.city){const by=sl=>S.sponsors.filter(x=>x.slot===sl).map(x=>x.en||(SPONSOR_POOL[sl]||[]).find(p=>p[0]===x.name)?.[1]).filter(Boolean);const t=by('title')[0]||null;return {led:by('led'),banner:by('banner'),floor:by('floor')[0]||null,title:t,mine:true};}
  const a=AI_SPON[k]||{};return {led:a.led||[],banner:a.banner||[],floor:a.floor||null,title:null};}
const leagueName=()=>{const t=S&&S.sponsors.find(x=>x.slot==='title');return t?t.en+' PING LEAGUE':'PING LEAGUE';};
function oppOf(oi){return clubCity(oi).ace;}
function myMatch(week=S.week){const pr=S.sched[week-1].find(p=>p.includes(0));return {opp:pr[0]===0?pr[1]:pr[0],home:pr[0]===0,homeIdx:pr[0]};}
const isWindow=()=>S.week<=2||(S.week>=7&&S.week<=8);
function standings(){return S.clubs.map((c,i)=>({...c,i})).sort((a,b)=>b.pts-a.pts||(b.gw-b.gl)-(a.gw-a.gl)||b.gw-a.gw);}
const myRank=()=>standings().findIndex(c=>c.i===0)+1;

/* ================= 능력 / 성장 ================= */
function eff(pl){const s={...pl.stats};const m=BODY[pl.look.body].mod;for(const k in m)s[k]+=m[k];for(const k in s)s[k]=Math.max(.5,s[k]);return s;}
function moveSpeed(pl,game3=false){const st=eff(pl);let v=60+st.spd*9;if(game3)v*=1-(10-st.sta)*.03;if(pl.cond<50)v*=.9;return v;}
const capOf=pl=>TALENT_CAP[pl.talent];
function addStat(pl,k,v){pl.stats[k]=r1(clamp(pl.stats[k]+v,1,capOf(pl)));}
function growMul(stat){let m=1;if(CITY[S.city].bonus===stat)m*=1.3;if(S.staff.coach)m*=1.2;m*=1+S.fac.train*.15;return m;}
const expNeed=lv=>25+lv*10;
function gainExp(pl,n){const msgs=[];pl.exp+=Math.round(n);
  while(pl.exp>=expNeed(pl.lv)&&pl.lv<20){pl.exp-=expNeed(pl.lv);pl.lv++;pl.pts+=2;msgs.push(`${pl.name} Lv${pl.lv} 달성! 능력치 포인트 +2`);
    if(pl.lv===5)msgs.push(`필살기 「${SPECIALS[pl.special].ko}」 습득!`);if(pl.lv===8&&!pl.special2)msgs.push('두 번째 필살기를 고를 수 있음 (선수단 화면)');if(pl.lv===10)msgs.push(`필살기 각성 「진(眞) ${SPECIALS[pl.special].ko}」!`);}
  return msgs;}
const spName=(pl,k)=>(pl.lv>=10?'진(眞) ':'')+SPECIALS[k&&SPECIALS[k]?k:pl.special].ko;
const condBar=c=>c<50?'bad':'good';

/* ================= 재무 ================= */
function money(cat,amt,label){amt=Math.round(amt);if(!amt)return;S.budget+=amt;const f=S.fin;if(amt>0)f.inc[cat]=(f.inc[cat]||0)+amt;else f.exp[cat]=(f.exp[cat]||0)-amt;if(S._wk)S._wk.push([label||cat,amt]);}
const INC_KO={ticket:'관중 수입',sponsor:'스폰서',prize:'상금',merch:'굿즈 판매',transfer:'이적료 수입',bonus:'보너스'};
const EXP_KO={salary:'선수 연봉',staff:'스태프 급여',facility:'시설 유지·투자',travel:'원정 이동비',merch:'굿즈 생산',transfer:'영입·방출',medical:'의료비',other:'기타'};
const capacity=()=>CAPACITY[S.fac.stand];
function interest(){const me=S.clubs[0];const g=me.w+me.l;const wr=g?me.w/g:.5;return clamp(.34+(wr-.5)*.5+(S.fanMood-50)/180-(S.ticket-8)*.035+(S.staff.marketer?.05:0),.06,1);}
const forecastAtt=()=>Math.min(capacity(),Math.round(S.fans*interest()));
const ticketRev=att=>Math.round(att*S.ticket/10*(S.city==='seoul'?1.1:1));
const payroll=()=>sum(S.players.map(p=>p.salary));
const staffCost=()=>sum(Object.keys(S.staff).filter(k=>S.staff[k]).map(k=>STAFF[k].salary));
const facMaint=()=>4*sum(Object.values(S.fac));
const sponsorWeekly=()=>sum(S.sponsors.map(s=>s.weekly));
const revTotal=()=>sum(Object.values(S.fin.inc));
const expTotal=()=>sum(Object.values(S.fin.exp));

/* ================= 이사회 목표 ================= */
function genGoals(){const s=S.season;return {rank:Math.max(1,5-(s-1)-S.lv),profit:s===1?0:50*(s-1),fans:Math.round(S.fans*1.35/10)*10};}
function goalStatus(){const g=S.goals;const profit=revTotal()-expTotal();return [
  {ko:'리그 순위',tgt:`${g.rank}위 이내`,cur:`${myRank()}위`,ok:myRank()<=g.rank},
  {ko:'시즌 손익',tgt:`${won(g.profit)} 이상`,cur:won(profit),ok:profit>=g.profit},
  {ko:'팬 수',tgt:`${fmt(g.fans)}명`,cur:`${fmt(S.fans)}명`,ok:S.fans>=g.fans}];}

/* ================= 이적시장 · 스폰서 ================= */
function refreshFA(){const n=5;S.fa=[];for(let i=0;i<n;i++){const p=genPlayer({lvl:S.lv+(Math.random()<.3?1:0)});p.id=S.nextId++;p.fee=p.salary*4+Math.round(ovr(p)*10);p.needFame=ovr(p)>5.2?Math.round((ovr(p)-5)*20):0;S.fa.push(p);}}
const slotUsed=sl=>S.sponsors.filter(x=>x.slot===sl).length;
function slotOpen(sl){const lr=S.lastRank||9;switch(sl){case 'led':return {ok:true,ko:'조건 없음'};
  case 'banner':return {ok:S.fans>=600||S.fame>=10||!!S.staff.marketer,ko:'팬 600명 또는 명성 10'};
  case 'floor':return {ok:S.fans>=1400&&S.fame>=25,ko:'팬 1,400명 + 명성 25'};
  case 'kit':return {ok:S.fame>=15||lr<=4||S.record.titles>0,ko:'명성 15 또는 직전 시즌 4위 이내'};
  case 'title':return {ok:S.record.titles>=1&&S.fame>=50,ko:'리그 우승 경력 + 명성 50'};}return {ok:false,ko:''};}
function genSponsorOffers(){
  const have=new Set(S.sponsors.map(s=>s.name));const keep=(S.spOffers||[]).filter(o=>o.renewal);S.spOffers=keep;
  const mk=sl=>{const pool=SPONSOR_POOL[sl].filter(x=>!have.has(x[0])&&!S.spOffers.some(o=>o.name===x[0]));if(!pool.length)return;const [name,en]=pick(pool);const D=SLOTS[sl];
    let cond=null;if(sl==='banner'||sl==='floor')cond=pick([{type:'rank',target:sl==='floor'?2:4,bonus:sl==='floor'?240:160,ko:`시즌 ${sl==='floor'?2:4}위 이내`},{type:'adv',target:sl==='floor'?9:6,bonus:sl==='floor'?180:120,ko:`어드밴스드 승리 ${sl==='floor'?9:6}회`},{type:'att',target:.7,bonus:sl==='floor'?150:100,ko:'관중 점유율 70% 이상'}]);
    if(sl==='kit')cond={type:'rank',target:4,bonus:150,ko:'시즌 4위 이내'};if(sl==='title')cond={type:'rank',target:1,bonus:600,ko:'리그 우승'};
    S.spOffers.push({name,en,slot:sl,weekly:irand(D.min,D.max),left:D.left,cond});};
  for(const sl of SLOT_ORDER){if(slotUsed(sl)>=SLOTS[sl].cap||!slotOpen(sl).ok)continue;mk(sl);if(sl==='led'&&SLOTS.led.cap-slotUsed('led')>1)mk('led');}
  S.spOffers=S.spOffers.slice(0,6);}

/* ================= 회전 상성표 ================= */
const NEU={drive:{e:.07,p:.07},cut:{e:.06,p:.02},block:{e:.05,p:.02},smash:{e:.22,p:.15}};
const AFF={
  top:{drive:{e:.07,p:.10},cut:{e:.14,p:-.04,pop:.55,kind:'out'},block:{e:.04,p:.03},smash:{e:.26,p:.18,kind:'out'}},
  back:{drive:{e:.15,p:.08,kind:'net'},cut:{e:.04,p:.03},block:{e:.36,p:0,kind:'net'},smash:{e:.48,p:.12,kind:'net'}},
  side:{drive:{e:.12,p:.06,kind:'side'},cut:{e:.09,p:.03,kind:'side'},block:{e:.22,p:.01,kind:'side'},smash:{e:.38,p:.10,kind:'side'}},
  none:{drive:{e:.26,p:.02,kind:'out',pop:.3},cut:{e:.26,p:0,kind:'net'},block:{e:.08,p:.03},smash:{e:.08,p:.22,kind:'out'}},
  chance:{drive:{e:.05,p:.14},cut:{e:.18,p:-.05,pop:.5,kind:'out'},block:{e:.08,p:.01},smash:{e:.03,p:.36,kind:'out'}},
};
const SHOTS=['drive','cut','block','smash'];
function respEval(inc,type,judge,prof,side){
  const k=inc.chance?'chance':inc.spin.k;let s=inc.chance?1:inc.spin.s;
  if(prof.rubber==='short')s*=.6;if(prof.rubber==='long'&&(type==='block'||type==='cut'))s*=.35;
  const a=AFF[k][type],n=NEU[type];
  let e=k==='chance'?a.e:n.e+(a.e-n.e)*s,p=k==='chance'?a.p:n.p+(a.p-n.p)*s,pop=(a.pop||0)*(k==='chance'?1:s);
  if(judge==='P'){e*=.45;p+=.08;}
  switch(prof.style){case 'loop':if(type==='drive'){e*=.8;p+=.05;}break;case 'speed':if(type==='block'||type==='smash'){p+=.05;e*=.95;}break;case 'chop':if(type==='cut'){e*=.55;pop*=.5;}break;case 'all':e*=.9;break;}
  if(prof.grip==='pen'){if(side==='bh')e+=.07;else if(type==='drive'||type==='smash')p+=.04;}
  e+=(inc.pressure||0)*.6;e*=clamp(1.18-prof.ctl*.05,.6,1.2);if(prof.aff)e*=clamp(1-prof.aff*.12,.7,1.3);
  return {e:clamp(e,.01,.9),p,pop,kind:a.kind||'net'};
}
function bestCounter(inc,prof,side){let best='block',bv=9;for(const t of SHOTS){const r=respEval(inc,t,'G',prof,side);const v=r.e+r.pop*.5-r.p*.8;if(v<bv){bv=v;best=t;}}return best;}
function outSpin(type,inc,prof){const spn=prof.spn;let sp;const ik=inc.chance?'top':inc.spin.k;
  switch(type){case 'drive':sp={k:'top',s:.35+spn*.06+(prof.style==='loop'?.15:0)};break;
    case 'cut':sp={k:'back',s:.35+spn*.06+(prof.style==='chop'?.25:0)};break;
    case 'smash':sp={k:'top',s:.3};break;
    default:sp=ik==='top'?{k:'top',s:inc.spin.s*.5}:ik==='back'?{k:'back',s:inc.spin.s*.5}:{k:'none',s:.1};}
  if(prof.rubber==='long'&&(type==='block'||type==='cut'))sp=ik==='top'?{k:'back',s:Math.min(1,inc.spin.s*.9+.15)}:ik==='back'?{k:'top',s:inc.spin.s*.7}:ik==='side'?{k:'side',s:inc.spin.s*.6,dir:-(inc.spin.dir||1)}:{k:'none',s:0};
  if(prof.rubber==='short')sp.s*=.7;sp.s=clamp(sp.s,0,1);if(sp.k==='side'&&!sp.dir)sp.dir=1;return sp;}
const SHOT_ARC={serve:[6,8],drive:[10,9],smash:[5,6],cut:[12,6],block:[14,10]};
const DEPTH_P={drive:.22,smash:.2,cut:.34,block:.3},DEPTH_O={drive:.78,smash:.8,cut:.66,block:.7};
const SPD={drive:1.65,smash:2.4,cut:1.2,block:1.3,serve:1.25};
const fhSign=(view,hand)=>((view==='front')!==(hand==='L'))?-1:1;
function profOf(p){const s=eff(p);return {style:p.style,grip:p.grip,rubber:p.rubber||'inv',hand:p.hand,ctl:s.ctl,spn:s.spn,pow:s.pow,aff:M&&M.pl===p?M.aff.total:0};}

const CLUB_STR={seoul:.8,daejeon:.7,busan:.6,incheon:.5,gwangju:.5,jeju:.4,daegu:.3,gangneung:.3};
/* ================= 공 ================= */
function makeBall(from,type,u0,u1,vb,speed,spin,opt={}){
  const v0=from==='p'?P_V:O_V;let v1=from==='p'?O_V:P_V;const [A,B]=SHOT_ARC[type]||SHOT_ARC.drive;
  const b={from,type,u0,u1,v0,v1,vb,t0:CLOCK,spin,A:A*(opt.chance?1.9:1),B:B*(opt.chance?2.2:1),err:opt.err||null,chance:!!opt.chance,pressure:opt.pressure||0,fake:!!opt.fake,wob:!!opt.wob,bounced:false,resolved:false,sideDrift:spin.k==='side'?(spin.dir||1)*.16*spin.s:0};
  if(b.err){if(b.err==='net'){b.v1=.5;b.u1=u0+(u1-u0)*.5;}else if(b.err==='out'){b.v1=from==='p'?O_V-.4:P_V+.25;b.A*=1.4;}else{b.u1=u1<.5?-.22:1.22;b.v1=from==='p'?.05:.95;}
    b.preT=b.dur=Math.abs(b.v1-v0)/speed;return b;}
  const post={top:1.15,back:.78}[spin.k]||1;
  b.preT=Math.abs(vb-v0)/speed;b.dur=b.preT+Math.abs(v1-vb)/(speed*post);
  b.uMid=u0+(u1-u0)*((vb-v0)/(v1-v0))-b.sideDrift;return b;
}
function ballPos(b,now){
  const t=now-b.t0;let u,v,h;
  if(b.err){const p=clamp(t/b.dur,0,1.1);u=b.u0+(b.u1-b.u0)*p;v=b.v0+(b.v1-b.v0)*p;h=HIT_H*(1-p)+4*b.A*p*(1-p)+(b.err==='net'?3:p*6);}
  else if(t<b.preT){const q=t/b.preT;v=b.v0+(b.vb-b.v0)*q;u=b.u0+(b.uMid-b.u0)*q;h=HIT_H*(1-q)+4*b.A*q*(1-q);}
  else{const q=clamp((t-b.preT)/(b.dur-b.preT),0,b.gone?2.2:1.2);v=b.vb+(b.v1-b.vb)*q;u=b.uMid+(b.u1-b.uMid)*q;h=HIT_H*q+4*b.B*q*(1-q);}
  return {x:XU(u,v),y:VY(v),h:Math.max(0,h),u,v};
}

/* ================= 경기 ================= */
// 랠리 균형값: p = 내가 받을 때, a = 상대가 받을 때
const RL={w0:.03,w1:.0035,g0:.145,g1:.008,esc:.016,   // 판정 구간
  pE:.04,pEr:.5,pEp:.4,pPop:.18,pPopP:1,pRun:.28, // GOOD으로 받았을 때의 범실 · 뜬공, 뛰어가며 칠 때 판정 축소
  aE:.3,aEr:.2,aEp:.15,aEs:.1,aPop:.01,aPopP:.4,aPopS:.35,aSm:.35,aSmt:.1, // 상대 범실 · 뜬공
  spd:.74,spdT:4.5,lean:8,leanR:.15,wrong:1.1,open:.55};
let M=null,T=null,mode=null,raf=0,lastFrame=0;
const CUT={on:false,panels:[],i:0,t0:0,done:null};
let P_FOOT=Math.round(VY(P_V)),O_FOOT=Math.round(VY(O_V));
// 경기장별 탁구대 원근 적용 (생성 경기장이 준비돼 있으면 그 원근 · 아니면 기본값)
function applyArenaTB(k){TB.cam=false;if(k&&typeof camApply==='function'&&camApply(k))return true;
  const A=k&&typeof ART_BI!=='undefined'&&ART.bi&&ART_BI.arena&&ART_BI.arena[k];const hd=!!(A&&imgOK(A.play));
  if(hd){TB.yF=A.p.yF;TB.hwF=A.p.hwF;TB.k=A.p.k;}else{TB.yF=88;TB.hwF=46;TB.k=1;}
  NET_Y=VY(.5);WS=(TB.yN-TB.yF)/108;P_FOOT=Math.min(Math.round(VY(P_V)),TB.yN+30);O_FOOT=Math.round(VY(O_V));
  // 타점 = 선수 키의 45% (라켓을 쥔 허리 높이) · 선수 키는 탁구대 폭 × 1.1 (내 선수는 화면 안에 들어오도록 고정 105)
  if(hd){HK_O=.45*(2*HWv(O_V)*1.1)/HIT_H;HK_P=.45*105/HIT_H;}
  P_BASE=P_FOOT;return hd;}
function startMatch(pid,gmode,ox={}){
  const pl=S.players.find(p=>p.id===pid);const mm=myMatch();const oi=mm.opp;const oc=clubCity(oi);const ace=ox.ace||oppOf(oi);const fl=AIF[ox.ai||oc.ai]||AIF[oc.ai];const tier=S.lv+(CLUB_STR[oc.k]||0)+(S.flags.provoke?.5:0)+(ox.tier||0)+(ox.watch?0:diffOf().t);
  if(!ox.watch){S.lastMode=gmode;S.flags.provoke=false;}ARENA_TRAIN=false;
  const ast=5+tier*.8;const HDA=applyArenaTB(clubCity(mm.homeIdx).k);
  M={pl,oi,oc,ace,mode:gmode,home:mm.home,arena:clubCity(mm.homeIdx).k,hd:HDA,oUni:clubUni(oi),
    ai:{d:Math.max(.1,fl.d-tier*.03),e:Math.max(.02,fl.e-tier*.012),s:fl.s*RL.spd+tier*RL.spdT,mul:(fl.mul||1)*(1.03+tier*.045),smart:clamp(fl.smart+tier*.07,0,.92),pr:Math.max(0,tier*.022),w:fl.w,corner:fl.corner,late:fl.late,vary:fl.vary,smash:ace.style==='loop'?.85:.6},
    aprof:{style:ace.style,grip:ace.grip,rubber:ace.rubber,hand:ace.hand,ctl:ast,spn:ast,pow:ast},
    p:{x:80,tx:80,anim:'idle',at:0,moving:false},o:{x:80,tx:80,anim:'idle',at:0,moving:false,react:0},
    fhP:fhSign('back',pl.hand),fhO:fhSign('front',ace.hand),oReach:9+tier*.4,
    ball:null,score:[0,0],games:[0,0],gameNo:1,tgt:ptsTarget(),log:[],state:'intro',until:0,pops:[],fx:null,gauge:0,perfects:0,combos:0,rally:0,serverP:true,
    serveSpin:'back',serveLen:'short',charging:false,chargeT0:0,serveAt:0,lock:0,shake:0,hype:1,hypeT:0,cutDone:{},tut:S.season===1&&S.week===1,won:false,
    bg:buildArena(clubCity(mm.homeIdx).k,sponsorLayout(clubCity(mm.homeIdx).k),HDA),spon:sponsorLayout(clubCity(mm.homeIdx).k),keyDir:0,rec:null,spinShown:'',aff:affinity(pl,ace),serveT:null,song:null,
    pLook:actorLook(pl),oLook:actorLook(ace),trail:[],ripples:[],swings:[],mev:[],run:{who:null,n:0},celeb:null,camx:0,lastHit:null,pdx:0,hypeSide:null};
  M.no=ox.no||0;if(ox.watch){M.watch=ox.watch;M.auto=true;M.tut=false;}if(ox.noTut)M.tut=false;
  M.p.x=M.p.tx=80;M.p.sv=serveOf(pl);M.o.sv=ace.serve||serveOf(ace);
  M.pDef=rigDef({...pl,uni:uniMe()});M.oDef=rigDef({...ace,uni:M.oUni});
  M.pp=pixPortrait(pl.look,uniMe(),'normal');M.opp=pixPortrait(ace.look,M.oUni,'fire');M.jumbo=null;M.adIx=0;M.waveT=0;M.t0=CLOCK;M.expo={};M.specials=0;M.longRallies=0;
  const ct=CELEB[pl.trait]||CELEB.hard;
  prewarmRig([...warmList(M.pDef,'back','near',['sv_'+M.p.sv,'sh_'+M.p.sv,'lose']),[M.pDef,'front','near',ct.a],[M.pDef,'front','near','win'],...warmList(M.oDef,'front','far',['sv_'+M.o.sv,'sh_'+M.o.sv,'roar','fist','win','lose'])]);
  try{pxPrewarm([[cardInfoP(pl,'fire'),'card'],[cardInfoAce(ace,oi,'fire'),'card'],[cardInfoP(pl,'special'),'special'],[cardInfoP(pl,'sad'),'lose'],[cardInfoAce(ace,oi,'special'),'special'],[cardInfoP(pl,'win'),'win'],[cardInfoAce(ace,oi,'sad'),'lose']]);pxQueue(()=>{try{pxCutFrames(cardInfoP(pl,'special'),typeof sponPPL==='function'?sponPPL():null);}catch(e){}});}catch(e){}
  $('#hL').textContent=pl.name;$('#hR').textContent=ace.name;{const fL=artFace(artWho(pl)),fR=artFace(artWho(ace));const a=$('#hLf'),b=$('#hRf');a.hidden=!fL;b.hidden=!fR;if(fL)a.src=fL.src;if(fR)b.src=fR.src;}
  $('#hMode').textContent=gmode==='adv'?'ADVANCED':'BASIC';$('#hMode').classList.toggle('adv',gmode==='adv');
  document.documentElement.classList.toggle('mode-adv',gmode==='adv'&&!ox.watch);openPlay('match');matchHud();setCtrl(ox.watch?'watch':gmode==='adv'?'pads':'shots');buildServeBar();
  M.song=M.arena;Music.play(M.song);
  if(ox.watch){watchBegin(ox);return;}
  playCut([...(ox.noFly?[]:cutFly()),...cutIntro()],()=>{M.state='ready';M.until=CLOCK+1.1;document.documentElement.classList.toggle('hinton',!!M.tut);hint.textContent=gmode==='adv'?'왼쪽 드래그 이동 · 오른쪽 스와이프 타격':'고리가 모일 때 같은 색 버튼을 톡';});
}
// 난이도: 상대 수준 · 판정 폭 · 보상에 함께 적용
const DIFF={easy:{ko:'편하게',d:'판정이 넉넉함 · 보상 ×0.8',t:-1.2,w:1.25,r:.8},norm:{ko:'보통',d:'기본',t:0,w:1,r:1},hard:{ko:'매섭게',d:'상대가 강해짐 · 보상 ×1.3',t:1.4,w:.92,r:1.3}};
const diffOf=()=>DIFF[(S&&S.opt&&S.opt.diff)||'norm']||DIFF.norm;
const ptsTarget=()=>{const v=S&&S.opt&&S.opt.pts;return [5,7,11].includes(v)?v:7;};
function adBoards(k){return sponsorLayout(k);}
function windows(){const st=eff(M.pl);let f=diffOf().w;if(M.tut)f*=1.4;
  if(Math.max(...M.score)>=M.tgt-2){f*=.78+st.men*.022;if(M.pl.trait==='clutch')f*=1.15;if(M.pl.trait==='nervy')f*=.85;}
  if(M.pl.cond<50)f*=.85;if(M.pl.morale<30)f*=.9;else if(M.pl.morale>80)f*=1.05;
  {const b=M.ball;if(b&&b.from==='o'&&!b.err)f*=clamp(.45+.7*b.dur,.7,1.12)*(1-Math.min(.25,(b.pressure||0)*.6));}
  if(M.ball&&M.ball.from==='o')f*=1-RL.pRun*clamp((M.ball.pload||0)-.35,0,1);
  let perf=(RL.w0+st.ctl*RL.w1)*f,good=(RL.g0+st.ctl*RL.g1)*f;if(M.mode==='adv'){perf*=.6;good*=.75;}return {perf,good};}
const reach=()=>11+eff(M.pl).ctl*.5+BODY[M.pl.look.body].reach+(M.pl.style==='chop'?2:M.pl.style==='speed'?-1:0);
function curServer(){const first=M.gameNo%2===1?'p':'o';const tot=M.score[0]+M.score[1];const D=(M.tgt-1)*2,idx=tot<D?Math.floor(tot/2):Math.floor(D/2)+tot-D;return idx%2===0?first:(first==='p'?'o':'p');}
function setAnim(ch,a){if(a==='serve')a='sv_'+(ch.sv||'pendulum');if(a==='win'&&M)a=winAnimOf((ch===M.p?M.pl:M.ace).look);if(!RIG_ANIM[a])a='idle';ch.anim=a;ch.at=CLOCK;}
function animFrame(ch){return rigFrame(ch);}
function swingAnim(type,side){return type==='smash'?'smash':type==='cut'?'cut':type==='block'?(side==='bh'?'bblock':'block'):(side==='bh'?'bh':'fh');}

function setupServe(){
  M.serveAt=CLOCK+1.0;M.charging=false;M.ball=null;M.rec=null;
  const me=curServer()==='p';
  setAnim(M.p,'idle');setAnim(M.o,me?'idle':'sh_'+M.o.sv);M.p.tx=me?80+M.fhP*-6:80;M.o.tx=80;
  if(me){const cross=M.p.tx<80?.78:.22;M.serveT={u:cross,v:.36};buildServeBar();}else M.serveT=null;
  $('#serveBar').hidden=!me||M.mode==='adv';meter.hidden=true;refit();
  if(me){if(M.mode==='adv'){setCtrl('pads');padLabels(true);}else setCtrl('serve');setServeGauge(0);
    hint.textContent='상대 코트를 눌러 서브 목표를 정함';}
  else{setCtrl(M.mode==='adv'?'pads':'shots');if(M.mode==='adv')padLabels(false);hint.textContent='상대 서브';}
}
function serveDown(){if(M.state==='serve'&&curServer()==='p'&&!M.charging&&!CUT.on){M.charging=true;M.chargeT0=CLOCK;setAnim(M.p,'sh_'+M.p.sv);}}
function serveUp(kind,dir){if(!M.charging||M.state!=='serve')return;M.charging=false;playerServe(tri(CLOCK-M.chargeT0),kind||M.serveSpin,dir||1);}
function tri(t){const x=(t%1.4)/.7;return x<=1?x:2-x;}
function playerServe(c,kind,dir){
  const st=eff(M.pl);let err=null;let q=c>=.72&&c<=.97?1:clamp(.3+c*.6,.3,.9);if(c>.97)err='net';
  let bonus=0,fake=false;
  if(M.fx&&M.fx.kind==='tornado'){err=null;q=1;bonus=M.fx.b;kind='side';M.fx=null;addPop(M.pops,'회오리 서브!',80,166,'#ff5a6a');}
  else if(M.fx&&M.fx.kind==='mega'){err=null;q=1;bonus=M.fx.b*.7;M.fx=null;M.shake=.4;addPop(M.pops,'메가 서브!',80,166,'#ff5a6a');}
  else if(M.fx&&M.fx.kind==='phantom'){fake=true;bonus=M.fx.b;kind='none';if(--M.fx.n<=0)M.fx=null;addPop(M.pops,'환영 너클',80,166,'#c08aff');}
  else if(M.fx&&M.fx.kind==='flip'){fake=true;err=null;q=Math.max(q,.92);bonus=M.fx.b;if(--M.fx.n<=0)M.fx=null;addPop(M.pops,'회전 반전!',80,166,'#c08aff');}
  const spin={k:kind,s:kind==='none'?0:q*(.45+st.spn*.06),dir};
  const T0=M.serveT||{u:M.o.x<80?.75:.25,v:M.serveLen==='short'?.38:.12};const short=T0.v>.26;const jit=(10-st.ctl)*.008;const u1=clamp(T0.u+rand(-jit,jit),.04,.96);
  const oxU=UX(M.o.x,O_V);const toBh=(u1-oxU)*(-M.fhO)>0.05;let tBonus=0;if(u1<.16||u1>.84){tBonus+=.06;if(Math.random()<.04&&!bonus)err=err||'side';}
  if(toBh){tBonus+=.04+(M.aprof.grip==='pen'?.04:0);}
  const SV=SERVES[M.p.sv]||SERVES.pendulum;let sig=false;if(kind===SV.best&&!fake){sig=true;tBonus+=.06;spin.s=Math.min(1,spin.s+.08);}if(M.p.sv==='knuckle'&&kind==='none'&&Math.random()<.35)fake=true;
  meter.hidden=true;$('#serveBar').hidden=true;refit();setCtrl(M.mode==='adv'?'pads':'shots');if(M.mode==='adv')padLabels(false);
  hint.textContent=M.mode==='adv'?'왼쪽 드래그 이동 · 오른쪽 스와이프 ↑드라이브 ↑↑스매시 ↓커트 · 탭 블록':'톡 누르거나, 미리 누르고 있다가 떼면 강타';
  if(!bonus&&!fake&&(q===1||sig))addPop(M.pops,q===1?'PERFECT 서브':'좋은 서브',80,172,'#ffd23f');else if(c<.3&&!bonus)addPop(M.pops,'약한 서브',80,172,'#aab7e3');
  if(q===1){sfx('perfect');addGauge(10);}
  M.state='rally';M.rally=1;M.serverP=true;setAnim(M.p,'serve');M.p.at=CLOCK-SERVE_HIT;M.lastHit={type:'serve',judge:q===1?'P':'G',combo:false,fx:!!(bonus||fake)};M.oLast=null;
  M.serveLen=short?'short':'long';M.ball=makeBall('p','serve',UX(M.p.x,P_V),u1,clamp(T0.v,.06,.46),(short?1.15:1.5)*(1+st.pow*.01)*(M.p.sv==='hightoss'?1.1:1),spin,{err,pressure:(q===1?.12:0)+tBonus,fake});M.ball.sp=bonus;if(err)M.why='serveErr';M.cs=(M.cs||[]);M.cs.push(u1>.5?1:-1);M.serveT=null;
  aiPlan(M.ball);sfx('hit');
}
function aiServe(){
  const ace=M.ace;const SV=SERVES[M.o.sv]||SERVES.pendulum;const sig=Math.random()<.45;const k=sig?SV.best:weighted(Object.entries(ace.habit));const s=clamp(.45+M.ai.smart*.3+rand(-.1,.1)+(sig?.08:0),0,1);const short=Math.random()<.6;
  M.state='rally';M.rally=1;M.serverP=false;setAnim(M.o,'serve');M.o.at=CLOCK-SERVE_HIT;M.lastHit=null;M.oLast={type:'serve',side:'fh'};
  M.ball=makeBall('o','serve',UX(M.o.x,O_V),rand(.15,.85),short?.62:.88,(short?1.15:1.5)*M.ai.mul,{k,s:k==='none'?0:s,dir:pick([-1,1])},{pressure:.03+(sig?.04:0),fake:sig&&M.o.sv==='knuckle'&&Math.random()<.35});
  playerPlan(M.ball);sfx('hit');
}
function playerPlan(b){M.pReact=CLOCK+.12;const ax=XU(b.u1,P_V);M.pPlan=clamp(ax-M.fhP*5,12,148);b.pload=Math.max(0,Math.abs(M.pPlan-M.p.x)-4)/(moveSpeed(M.pl,M.gameNo===3)*1.25*Math.max(.1,b.dur-.12));
  M.rec=b.err?null:bestCounter(b,profOf(M.pl),(ax-M.pPlan)*M.fhP>=0?'fh':'bh');
  if(b.chance&&!b.err)addPop(M.pops,'찬스 볼!',80,150,'#ffd23f');aiLean();}
function aiPlan(b){const ax=XU(b.u1,O_V),side=b.u1>.5?1:-1,far=Math.abs(b.u1-.5)>.1;
  // 역동작: 상대가 지키던 쪽의 반대로 보냄 · 읽힘: 지키던 쪽으로 보냄
  b.wrong=!!(far&&M.o.lean&&M.o.lean!==side);b.read=!!(far&&M.o.lean&&M.o.lean===side);
  M.o.react=b.t0+M.ai.d*(b.wrong?RL.wrong:b.read?.7:1);M.o.planX=b.err?80:clamp(ax-M.fhO*3,24,136);
  const av=Math.max(.05,b.t0+b.dur-M.o.react);b.load=b.err?0:Math.max(0,Math.abs(ax-M.o.x)-M.oReach*.5)/(M.ai.s*av);}
// 내가 최근에 보낸 코스를 보고 한쪽을 미리 지킴 (화면에서 상대 위치로 보임)
function aiLean(){const h=M.cs||(M.cs=[]),n=h.length;let l=0;if(n>=2&&h[n-1]===h[n-2])l=Math.random()<.45+M.ai.smart*.55?h[n-1]:0;else if(n&&Math.random()<.3)l=h[n-1];
  if(!l&&Math.random()<RL.leanR)l=pick([-1,1]);M.o.lean=l;}
function onShot(type,aim=null,opt={}){
  if(mode!=='match'||M.state!=='rally'||CLOCK<M.lock||CUT.on)return;
  const b=M.ball;if(!b||b.from!=='o'||b.resolved||b.err)return;
  const dt=CLOCK-(b.t0+b.dur),w=windows();
  if(dt<-w.good){if(dt>-.8){addPop(M.pops,'빠름',80,172,'#aab7e3');M.lock=CLOCK+.18;}return;}
  if(dt>w.good)return;
  b.resolved=true;const ax=XU(b.u1,P_V);const side=(ax-M.p.x)*M.fhP>=0?'fh':'bh';let lunge=false;
  if(Math.abs(M.p.x-ax)>reach()){
    if(M.mode==='adv'){setAnim(M.p,swingAnim(type,side));swingFx('p',type,side);M.why='far';pointTo('o','');return;}
    lunge=true;M.p.x+=(ax-M.p.x)*.55;M.p.tx=M.p.x;}
  playerHit(type,!opt.auto&&Math.abs(dt)<=w.perf?'P':'G',{aim,chg:opt.auto?0:(opt.chg||0),lunge});
}
function playerHit(type,judge,opts={}){
  const inc=M.ball,prof=profOf(M.pl);const ax=XU(inc.u1,P_V);const side=(ax-M.p.x)*M.fhP>=0?'fh':'bh';
  let noErr=!!opts.noErr,bonus=0,fake=false,flip=false,drop=false,curve=false;
  if(!opts.fromFx&&M.fx){
    if(M.fx.kind==='mega'){type='smash';judge='P';noErr=true;bonus=M.fx.b;M.shake=.45;addPop(M.pops,'메가톤!',80,166,'#ff5a6a');M.fx=null;sfx('impact');}
    else if(M.fx.kind==='tornado'){noErr=true;bonus=M.fx.b;addPop(M.pops,'회오리!',80,166,'#ff5a6a');M.fx=null;}
    else if(M.fx.kind==='phantom'){fake=true;bonus=M.fx.b;addPop(M.pops,'환영 너클',80,166,'#c08aff');if(--M.fx.n<=0)M.fx=null;}
    else if(M.fx.kind==='counter'){judge='P';noErr=true;bonus=M.fx.b+(inc.type==='smash'?.25:inc.type==='drive'?.1:0);M.shake=.25;addPop(M.pops,'거울 카운터!',80,166,'#7fe0ff');if(--M.fx.n<=0)M.fx=null;}
    else if(M.fx.kind==='drop'){type='cut';judge='P';noErr=true;drop=true;bonus=M.fx.b;addPop(M.pops,'깃털 드롭',80,166,'#9af0c0');M.fx=null;}
    else if(M.fx.kind==='curve'){if(type==='cut'||type==='block')type='drive';noErr=true;curve=true;bonus=M.fx.b;addPop(M.pops,'초승달!',80,166,'#ffd23f');if(--M.fx.n<=0)M.fx=null;}
    else if(M.fx.kind==='flip'){flip=true;bonus=M.fx.b;addPop(M.pops,'회전 반전!',80,166,'#c08aff');if(--M.fx.n<=0)M.fx=null;}
    else if(M.fx.kind==='zone'){bonus=M.fx.b;addPop(M.pops,'슬로 존',80,166,'#7fe0ff');if(--M.fx.n<=0)M.fx=null;}
  }
  const P=judge==='P',r=respEval(inc,type,judge,prof,side);const fit=type===M.rec||r.e<=(P?.045:.09)||(type==='smash'&&inc.chance);
  // 범실: 맞는 타법 + PERFECT는 없음 · 맞는 타법 + GOOD은 강한 공에 밀릴 때만 조금 · 안 맞는 타법은 위험
  const hard=RL.pE+Math.max(0,M.rally-6)*RL.esc*.6+(inc.type==='smash'?.12:0)+(inc.pressure||0)*RL.pEp;
  let e=noErr?0:fit?(P?0:clamp(r.e*RL.pEr+hard+(opts.lunge?.1:0),0,.4)):P?r.e*1.7:r.e*1.35;
  let kind=r.kind,why=fit?'push':'spin';
  const manual=opts.aim!=null&&Math.abs(opts.aim)>.04;const A=manual?clamp(opts.aim,-1,1):0;
  if(!noErr&&!P&&manual&&Math.abs(A)>.8&&Math.random()<.12){e=1;kind='side';why='aim';}
  const err=Math.random()<e?kind:null;if(err)M.why=why;
  const popP=noErr?0:fit&&P?0:clamp((fit?0:r.pop)+(P?0:RL.pPop+Math.max(0,M.rally-6)*RL.esc+(inc.pressure||0)*RL.pPopP+(inc.type==='smash'?.3:0)+(opts.lunge?.45:0)),0,.8);
  const chance=!err&&Math.random()<popP;
  const combo=!err&&M.serverP&&M.rally===2&&P&&(type==='drive'||type==='smash')&&(inc.spin.k==='back'||inc.chance);
  if(combo){M.combos++;addGauge(20);sfx('combo');}
  // PERFECT 연속: 3번째부터 불꽃 타구
  if(P)M.pc=(M.pc||0)+1;const pc=P?M.pc:0,fire=pc>=3;M.maxPc=Math.max(M.maxPc||0,pc);
  const chg=(opts.chg||0)*(P?1:.5);
  const pressure=r.p+(P?.05:0)+(M.mode==='adv'?.04:0)+(combo?.2:0)+(M.pl.hand==='L'?.03:0)+(S.staff.analyst?.02:0)+chg*.12+Math.min(.12,Math.max(0,pc-1)*.03);
  const out=outSpin(type,inc,prof);if(fake){out.k='none';out.s=0;}
  if(flip){out.k=out.k==='top'?'back':out.k==='back'?'top':out.k;out.s=Math.min(1,out.s+.3);}if(drop){out.k='back';out.s=Math.max(out.s,.7);}
  let u1;const open=M.o.x<78?1:M.o.x>82?-1:pick([-1,1]);
  if(M.mode==='adv')u1=.5+A*.44+rand(-.03,.03);
  else if(manual)u1=.5+A*.44+(P?rand(-.02,.02):rand(-.07,.07));
  else if(S.staff.analyst&&M.aprof.grip==='pen'&&Math.random()<.7)u1=UX(M.o.x-M.fhO*18,O_V);
  else u1=.5+(Math.random()<RL.open?open:-open)*(type==='smash'?rand(.2,.36):rand(.12,.29));
  u1=clamp(u1,.05,.95);if(curve||drop)u1=open>0?.93:.07;
  M.cs=(M.cs||[]);M.cs.push(u1>.5?1:-1);if(M.cs.length>6)M.cs.shift();
  let speed=SPD[type]+(type==='drive'?prof.pow*.05:type==='smash'?prof.pow*.07:0);if(P)speed*=1.08;if(prof.style==='speed')speed*=1.08;if(drop)speed*=.85;speed*=1+chg*.2+(fire?.05:0);if(opts.lunge)speed*=.82;
  setAnim(M.p,swingAnim(type,side));if(opts.held)M.p.at=CLOCK-.1;swingFx('p',type,side);M.lastHit={type,judge,combo,chg,fire,fx:!!(bonus||fake||opts.fromFx)};
  if(!opts.fromFx&&!bonus&&!fake&&P&&typeof vfxAdd==='function')vfxAdd('perfect',M.p.x,HIT_YP(),fire?46:34,.4);
  if(!opts.fromFx&&!bonus&&!fake)addPop(M.pops,opts.lunge?'겨우 받음':(P?'PERFECT':'GOOD')+(pc>=2?' ×'+pc:''),80,172,opts.lunge?'#aab7e3':fire?'#ff8a3a':P?'#ffd23f':'#7fdcff');
  if(combo)addPop(M.pops,'3구 공격!',80,156,'#ff9a5a');else if(chg>.55&&!bonus)addPop(M.pops,'강타!',80,156,'#ff9a5a');
  if(P){if(!opts.fromFx)sfx('perfect');addGauge(18);M.perfects++;}else addGauge(7);
  M.rally++;
  M.ball=makeBall('p',type,UX(M.p.x,P_V),u1,drop?.42:DEPTH_P[type]*(1+rand(-.15,.15)),speed,out,{err,chance,pressure,fake:fake||flip,wob:prof.rubber==='long'&&(type==='block'||type==='cut')});
  M.ball.sp=bonus;M.ball.drop=drop;M.ball.fire=fire;M.ball.chg=chg;M.ball.auto=!manual;
  if(curve&&!M.ball.err&&M.ball.uMid!=null)M.ball.uMid+=u1>.5?-.17:.17;
  aiPlan(M.ball);sfx(type==='smash'?'smash':type==='cut'?'cut':'hit');vfxAdd('impact',M.p.x+M.pdx,HIT_YP(),type==='smash'?54:30+chg*16,.3);
}
function aiRespond(inc){
  const ai=M.ai,prof=M.aprof;const ax=XU(inc.u1,O_V),load=inc.load||0;const side=(ax-M.o.x)*M.fhO>=0?'fh':'bh';
  if(Math.abs(M.o.x-ax)>M.oReach){M.why=inc.type==='serve'?'ace':inc.type==='smash'?'smash':inc.drop?'drop':inc.wrong?'wrong':Math.abs(inc.u1-.5)>.26?'corner':'speed';setAnim(M.o,swingAnim('block',side));pointTo('p','');return;}
  let type;
  if(inc.chance)type=Math.random()<ai.smash?'smash':'drive';
  else if(Math.random()<ai.smart)type=bestCounter(inc,prof,side);
  else type=weighted(ai.w);
  if(!inc.chance&&type==='smash'&&Math.random()<.75)type='drive';
  if(inc.type==='serve'&&M.serveLen==='short'&&type==='drive'&&Math.random()<.5)type='cut';
  if(inc.type==='smash'&&type!=='block'&&Math.random()<.7)type='block';
  const r=respEval(inc,type,'G',prof,side);const str=clamp((load-.4)/.6,0,1),weak=M.ace.weak===inc.spin.k&&inc.type!=='smash';
  let miss=ai.e*RL.aE+(inc.chance?0:r.e*RL.aEr)+inc.pressure*RL.aEp+(inc.sp||0)*.42+str*RL.aEs+M.aff.total*.02+(inc.fake?.22:0)+(weak?.04:0)+(inc.type==='smash'?.14:0)+(side==='bh'&&prof.grip==='pen'?.04:0)-(inc.read?.05:0);
  if(ai.late&&M.gameNo===3)miss-=.04;const long=Math.max(0,M.rally-6)*RL.esc;miss=clamp(miss+long*.6,.015,.92);
  setAnim(M.o,swingAnim(type,side));swingFx('o',type,side);
  const err=Math.random()<miss?r.kind:null;if(err)M.why=(inc.sp||0)>0?'sp':inc.type==='serve'?'serve':weak?'weak':str>.35?'run':inc.pressure>.16?'force':'miss';
  const chance=!err&&Math.random()<clamp(RL.aPop+long+(inc.chance?0:r.pop*.5)+str*RL.aPopS+inc.pressure*RL.aPopP+(inc.type==='smash'?RL.aSm:0)+(weak?.08:0)-(ai.smart-.5)*RL.aSmt,0,.85);
  const out=outSpin(type,inc,prof);
  let u1;if(ai.corner)u1=M.p.x<80?rand(.74,.92):rand(.08,.26);else if(M.pl.grip==='pen'&&Math.random()<ai.smart*.6)u1=UX(M.p.x-M.fhP*20,P_V);else u1=M.p.x<80?rand(.55,.9):rand(.1,.45);
  u1=clamp(u1,.06,.94);
  const speed=SPD[type]*ai.mul*(ai.vary?rand(.8,1.25):rand(.95,1.05))*(chance?.82:1)*(1+Math.min(.16,Math.max(0,M.rally-6)*.012));
  if(type==='smash')addPop(M.pops,'상대 스매시!',80,150,'#ff5a6a');
  M.rally++;
  M.ball=makeBall('o',type,UX(M.o.x,O_V),u1,DEPTH_O[type]*(1+rand(-.06,.06)),speed,out,{err,chance,pressure:r.p+(ai.pr||0),wob:prof.rubber==='long'&&(type==='block'||type==='cut')});M.oLast={type,side};
  playerPlan(M.ball);sfx(type==='smash'?'smash':type==='cut'?'cut':'hit');vfxAdd('impact',M.o.x,(TB.cam?VY(O_V):O_FOOT)-Math.round(HIT_H*hkOf(O_V)),type==='smash'?30:18,.3);
}
function addGauge(n){M.gauge=Math.min(100,M.gauge+n);}
function pointTo(w,label){
  if(M.rally>=8)M.longRallies=(M.longRallies||0)+1;
  if(typeof ghostSet==='function')ghostSet(M.ball);if(w==='o')M.pc=0;
  M.ball=null;M.rec=null;const i=w==='p'?0:1;M.score[i]++;
  if(typeof ptBanner==='function')ptBanner(w,label);else if(label)addPop(M.pops,label,80,140,w==='p'?'#ffd23f':'#ff5a6a');
  sfx(w==='p'?'point':'lose');addGauge(w==='p'?5:3);M.hypeSide=(w==='p')===M.home?'home':'away';M.hype=M.hypeSide==='home'?2:1;M.hypeT=CLOCK+1.2;
  M.state='point';M.until=CLOCK+1.1;M.p.tx=M.p.x;
  {const ads=[...(M.spon.title?[M.spon.title]:[]),...(M.spon.floor?[M.spon.floor]:[]),...(M.spon.banner||[]),...(M.spon.led||[])];const ad=ads.length?ads[(M.adIx++)%ads.length]:'PING';
   M.jumbo={mode:'ad',ad,until:CLOCK+2.2};if(typeof sponExpose==='function')sponExpose(ad,'jumbo',2.2);if(M.hypeSide==='home'){M.waveT=CLOCK;}}
  if(M.run.who===w)M.run.n++;else M.run={who:w,n:1};
  // 3연속 실점한 쪽 머리 위에 땀방울
  if(M.run.n>=3&&typeof vfxAdd==='function'&&TB.cam){if(w==='p')vfxAdd('sweat',M.o.x+8,O_FOOT-CAMB.hF*.9,16,.9);else vfxAdd('sweat',M.p.x+10,P_FOOT-CAMB.hN*.88,26,.9);}
  const mk=w==='p'?S.city:M.oc.k,ms=w==='p'?-1:1;
  const [a,b]=M.score;let gameWon=false;
  if((a>=M.tgt||b>=M.tgt)&&Math.abs(a-b)>=2){gameWon=true;const gw=a>b?0:1;M.games[gw]++;M.log.push([a,b]);
    if(M.games[gw]===2){M.tEnd=CLOCK;M.state='end';M.until=CLOCK+2.2;M.won=gw===0;sfx(M.won?'win':'lose');setAnim(M.p,M.won?'win':'lose');setAnim(M.o,M.won?'lose':'win');mascotEvent(mk,ms,'VICTORY!',2.2);}
    else{M.nextGame=true;M.until=CLOCK+1.9;mascotEvent(mk,ms,'GAME!',1.8);}}
  else{ // 컷신 트리거
    if(a===M.tgt-1&&b===M.tgt-1&&!M.cutDone['d'+M.gameNo]){M.cutDone['d'+M.gameNo]=1;mascotEvent(S.city,-1,'FIGHT!',1.6);mascotEvent(M.oc.k,1,'DEUCE!',1.6);M.pendingCut=cutCloseup(M.pl,uniMe(),'sad',M.pl.name,'듀스! 여기서부터가 진짜 승부다.',true);}
    else if(M.games[0]===1&&a>=M.tgt-1&&a>b&&!M.cutDone.mp){M.cutDone.mp=1;M.pendingCut=cutCloseup(M.pl,uniMe(),'special',M.pl.name,'매치 포인트… 이 한 구로 끝낸다!',true);}
    else if(M.games[1]===1&&b>=M.tgt-1&&b>a&&!M.cutDone.omp){M.cutDone.omp=1;M.pendingCut=cutCloseup(M.ace,M.oUni,'special',M.ace.name,'이걸로 끝이다!',false,M.oi);}
    else if(M.run.n===3||M.run.n===5)mascotEvent(mk,ms,M.run.n+' STRAIGHT!',1.7);
  }
  // 세리머니: 임팩트 득점 · 게임 획득
  const lh=M.lastHit;
  if(M.score[0]===M.tgt-1&&M.score[1]===M.tgt-1)M.jumbo={mode:'event',text:'DEUCE!',until:CLOCK+1.6};
  if(gameWon)M.jumbo={mode:'event',text:M.state==='end'?(M.won?'VICTORY':'DEFEAT'):'GAME!',until:CLOCK+2.4};
  if(w==='p'&&M.state!=='end'&&(gameWon||(lh&&((lh.judge==='P'&&lh.type==='smash')||lh.combo||lh.fx)))){startCeleb(gameWon?'game':lh.combo?'combo':lh.fx?'special':'smash');if(!gameWon)M.jumbo={mode:'event',text:'NICE SHOT!',until:CLOCK+1.6};M.until=Math.max(M.until,CLOCK+1.9);}
  if(w==='o'&&M.state!=='end'&&(gameWon||(M.oLast&&M.oLast.type==='smash'))){setAnim(M.o,M.ace.style==='chop'?'fist':'roar');M.until=Math.max(M.until,CLOCK+1.3);}
  M.lastHit=null;
  {const [x,y]=M.score;const q=M.tgt-1,mp=(M.games[0]===1&&x>=q&&x>y)||(M.games[1]===1&&y>=q&&y>x)||(M.games[0]===1&&M.games[1]===1&&Math.max(x,y)>=q-1);if(M.state!=='end')Music.play(mp&&!M.nextGame?'tension':M.song);}
  matchHud();
}
const CELEB={hard:{a:'fist',l:['좋았어!!','이 한 방을 위해 연습했지!','그래, 이거야!']},clutch:{a:'roar',l:['이게 바로 나다!','승부는 지금부터!','우오오오!!']},
  mood:{a:'wave',l:['응원 고마워요~!','다들 봤어요?!','같이 소리 질러~!']},nervy:{a:'vsign',l:['휴… 됐다! 브이!','심장 터지는 줄…!','해, 해냈어!']}};
function startCeleb(why){const c=CELEB[M.pl.trait]||CELEB.hard;const line=why==='game'?'게임 가져왔다!':pick(c.l);
  M.celeb={t0:CLOCK,anim:c.a,line};sfx('combo');M.hype=2;M.hypeT=CLOCK+1.6;
  const el=$('#celeb');el.innerHTML=`${faceHTML(artWho(M.pl))||porHTML(M.pl.look,uniMe(),'win')}<div class="col"><b>${esc(M.pl.name)}</b><span>${esc(line)}</span></div>`;hydrateArt(el);el.hidden=false;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');
  clearTimeout(startCeleb.tm);startCeleb.tm=setTimeout(()=>{el.hidden=true;},1700);}
function mascotEvent(k,side,label,dur=1.8){M.mev=M.mev.filter(e=>e.side!==side);M.mev.push({k,side,label,t0:CLOCK,dur});}
function swingFx(who,type,side){const kind=type==='smash'?'smash':type==='cut'?'cut':type==='block'?'block':side;
  M.swings.push({who,kind,side,type,t0:CLOCK});if(M.swings.length>4)M.swings.shift();}
function matchHud(){
  $('#hLs').textContent=M.score[0];$('#hRs').textContent=M.score[1];
  const dots=n=>[0,1].map(i=>`<i class="${i<n?'on':''}"></i>`).join('');
  $('#hLg').innerHTML=dots(M.games[0]);$('#hRg').innerHTML=dots(M.games[1]);$('#hMid').textContent='GAME '+M.gameNo;
}
function spUI(){
  const unlocked=M.pl.lv>=5,full=M.gauge>=100;
  $('#gFill').style.width=M.gauge+'%';$('#gauge').classList.toggle('full',full&&unlocked);
  const b=$('#btnSp');const can=unlocked&&full&&!M.fx&&(M.state==='rally'||M.state==='serve')&&!CUT.on;
  b.disabled=!can;b.classList.toggle('ready',can);b.textContent=!unlocked?'필살기 Lv5':M.fx?'발동 중':'필살기';
  // 회전 표시
  let txt='';const bl=M.ball;
  if(bl&&bl.from==='o'&&!bl.resolved&&!bl.err&&M.state==='rally'){
    if(M.mode==='basic'){const k=bl.chance?'chance':bl.spin.k;const st=bl.chance?'':' '+'●'.repeat(Math.ceil(bl.spin.s*3)).padEnd(3,'○');txt=`<span style="color:${bl.chance?'#ff5a6a':SPIN_COL[k]||'#fff'}">${SPIN_KO[k]}${st}</span> → 추천 <b>${SHOT_KO[M.rec]||'-'}</b>`;}
    else txt='<span style="color:#aab7e3">회전을 읽어라</span>';}
  if(txt!==M.spinShown){M.spinShown=txt;$('#spinLbl').innerHTML=txt;
    ctrl.querySelectorAll('.cbtn').forEach(x=>x.classList.toggle('rec',M.mode==='basic'&&!!txt&&x.dataset.a===M.rec));}
}
$('#btnSp').addEventListener('pointerdown',e=>{e.preventDefault();activateSpecial();});
{const b2=$('#btnSp2');if(b2)b2.addEventListener('pointerdown',e=>{e.preventDefault();activateSpecial(M&&M.pl&&M.pl.special2);});}
function activateSpecial(k){
  if(mode!=='match'||!M||M.pl.lv<5||M.gauge<100||M.fx||CUT.on)return;if(M.state!=='rally'&&M.state!=='serve')return;
  const kind=(k&&hasSp2(M.pl)&&k===M.pl.special2)?k:M.pl.special;M.spKind=kind;
  const sp=SPECIALS[kind],up=M.pl.lv>=10;M.gauge=0;M.specials=(M.specials||0)+1;
  const fx={kind,n:up?(sp.n2||0):(sp.n||0),b:up?(sp.b2||0):(sp.b||0)};
  M.charging=false;
  playCut(cutSpecial(),()=>{M.fx=fx;mascotEvent(S.city,-1,'GO GO!',1.6);if(fx.kind==='tornado'&&M.state==='serve'&&curServer()==='p')playerServe(.85,'side',1);});
}
function matchUpdate(dt){
  const now=CLOCK;if(M.hypeT&&now>M.hypeT){M.hype=1;M.hypeT=0;}
  // 내 선수 이동
  if(M.mode==='basic'){if(M.ball&&M.ball.from==='o'&&now>=M.pReact&&!M.ball.resolved)M.p.tx=M.pPlan;}
  else if(M.keyDir)M.p.tx=clamp(M.p.tx+M.keyDir*moveSpeed(M.pl)*dt*1.2,12,148);
  const ms=moveSpeed(M.pl,M.gameNo===3)*(M.mode==='basic'?1.25:1);const d=M.p.tx-M.p.x,stp=ms*dt;M.p.x+=Math.abs(d)<=stp?d:Math.sign(d)*stp;
  const pm=Math.abs(d)>.6;if(pm!==M.p.moving){M.p.moving=pm;if(M.p.anim==='idle'||M.p.anim==='run')setAnim(M.p,pm?'run':'idle');}
  // 상대 이동
  const b=M.ball;let otx=80,ospd=M.ai.s*.5;
  if(b&&b.from==='p'&&now>=M.o.react){otx=M.o.planX;ospd=M.ai.s;}else if(b&&b.from==='p')otx=M.o.x;else if(b&&b.from==='o'){otx=80+(M.o.lean||0)*RL.lean;ospd=M.ai.s*.62;}
  const od=otx-M.o.x,os=ospd*dt;M.o.x+=Math.abs(od)<=os?od:Math.sign(od)*os;
  const om=Math.abs(od)>.6;if(om!==M.o.moving){M.o.moving=om;if(M.o.anim==='idle'||M.o.anim==='run')setAnim(M.o,om?'run':'idle');}
  M.shake=Math.max(0,M.shake-dt);
  if(M.charging)setServeGauge(tri(now-M.chargeT0));
  switch(M.state){
    case 'ready':if(now>=M.until){M.state='serve';setupServe();sfx('go');}break;
    case 'serve':if(curServer()==='o'&&now>=M.serveAt)aiServe();break;
    case 'rally':rallyUpdate(now);break;
    case 'point':if(now>=M.until){
      if(M.pendingCut){const pc=M.pendingCut;M.pendingCut=null;playCut(pc,()=>{});break;}
      if(M.nextGame){M.nextGame=false;M.gameNo++;M.score=[0,0];matchHud();addPop(M.pops,'GAME '+M.gameNo,80,140,'#4cc3ee');}
      M.state='serve';setupServe();}break;
    case 'end':if(now>=M.until){M.state='done';playCut(cutResult(),finishMatch);}break;
  }
}
function rallyUpdate(now){
  const b=M.ball;if(!b)return;
  if(!b.bounced&&!b.err&&now-b.t0>=b.preT){b.bounced=true;sfx('bounce');M.ripples.push({x:XU(b.uMid,b.vb),y:VY(b.vb),v:b.vb,t0:now,col:trailCol(b)[0]});if(M.ripples.length>4)M.ripples.shift();}
  const tArr=b.t0+b.dur;
  if(b.from==='o'){
    if(b.resolved)return;
    if(b.err){if(now>=tArr){b.resolved=true;pointTo('p',b.err==='net'?'NET!':b.err==='side'?'SIDE OUT!':'OUT!');}return;}
    if(M.fx&&(M.fx.kind==='step'||M.fx.kind==='wall')&&now>=tArr-.03){
      b.resolved=true;const ax=XU(b.u1,P_V);
      if(M.fx.kind==='step'){M.p.x=M.p.tx=clamp(ax-M.fhP*5,12,148);addPop(M.pops,'FLASH!',ax,P_BASE-44,'#ffd23f');playerHit('drive','P',{noErr:true,fromFx:true});}
      else{M.p.x=M.p.tx=clamp(ax-M.fhP*5,12,148);addPop(M.pops,'IRON WALL',80,200,'#4cc3ee');playerHit('cut','P',{noErr:true,fromFx:true});}
      if(M.fx&&--M.fx.n<=0)M.fx=null;return;}
    if(now>tArr+windows().good){b.resolved=true;M.why='late';pointTo('o','');}
  }else if(now>=tArr){
    if(b.err){pointTo('o',b.err==='net'?'NET!':b.err==='side'?'SIDE OUT!':'OUT!');return;}
    b.resolved=true;aiRespond(b);}
}
function drawActor(g,ch,view,look,uni,hand,foot,res=1,dx=0){const def=ch===M?.p?M.pDef:M.oDef;return drawRigActor(g,ch,def,view,res>1?'near':'far',foot,dx);}
const silCache=new WeakMap();
function silhouette(img,col='#ffffff'){let c=silCache.get(img);if(c)return c;const [cv2,g]=mkCanvas(img.width,img.height);g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,img.width,img.height);silCache.set(img,cv2);return cv2;}
const hkOf=v=>{if(TB.cam)return camHK(v);if(TB.k===1)return (v<=1?.8+.4*v:1.2+(v-1)*2.8)*WS;const f0=PF(O_V),f1=PF(P_V);return HK_O+(HK_P-HK_O)*(PF(v)-f0)/(f1-f0);};
const HIT_YP=()=>TB.cam?Math.round(VY(P_V)-HIT_H*hkOf(P_V)):P_FOOT-Math.round(HIT_H*hkOf(P_V));
const SWING_COL={drive:'#ff3a4a',smash:'#ffd23f',cut:'#3a8aff',block:'#ffffff',serve:'#ffffff'};
function drawSwings(g,now){
  for(let i=M.swings.length-1;i>=0;i--){const s=M.swings[i];const a=(now-s.t0)/.26;if(a>1){M.swings.splice(i,1);continue;}
    const near=s.who==='p',sc=near?2:1,dir=near?M.fhP:M.fhO;const x=near?M.p.x+M.pdx:M.o.x,y=near?P_BASE-40:O_FOOT-19;const col=SWING_COL[s.type]||'#ffffff';const p=Math.min(1,a*2.6);
    g.save();g.translate(x,y);g.scale(dir,1);g.lineCap='round';
    const arc=(r,a0,a1,ccw)=>{for(const [w,al,c] of [[2.2*sc*.5+.5,.22,col],[1,.85,'#ffffff']]){g.globalAlpha=(1-a*a)*al;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,0,r,a0,a0+(a1-a0)*p,ccw);g.stroke();}};
    if(s.kind==='fh')arc(15*sc,.6,-2.6,true);else if(s.kind==='smash')arc(17*sc,-.3,2.4,false);else if(s.kind==='cut')arc(11*sc,-1.4,1.0,false);
    else if(s.kind==='bh'){for(const [w,al,c] of [[1.6*sc,.3,'#8aa0ff'],[.8,.9,'#ffffff']]){g.globalAlpha=(1-a*a)*al;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(-9*sc,5*sc);g.lineTo(-9*sc+16*sc*p,5*sc-11*sc*p);g.stroke();}}
    g.restore();}
}
function star4px(g,x,y,r,c){g.fillStyle=c;g.fillRect(x-r,y,r*2+.5,.5);g.fillRect(x,y-r,.5,r*2+.5);g.fillRect(x-.5,y-.5,1.5,1.5);}
// 구질별 궤적 색 [외곽, 심]
function trailCol(b){if(b.fire&&b.from==='p')return ['#ff4a12','#ffe88a'];if(b.chance)return ['#ff6ab0','#ffd0e8'];if(b.type==='smash')return ['#ffb020','#fff6c0'];if(b.fake||b.wob)return ['#a060ff','#e8d8ff'];
  return {top:['#ff5a2a','#ffd27a'],back:['#2a7aff','#bfe0ff'],side:['#5ad040','#e8ffb0'],none:['#d8dce8','#ffffff']}[b.spin.k]||['#ffffff','#ffffff'];}
function drawTrail(g,b,now){const tr=M.trail;if(!b||tr.length<2)return;const [c1,c2]=trailCol(b);const life=.6;const wob=b.fake||b.wob;const hot=b.fire?1.7:b.chg>.5?1.4:1;
  g.lineCap='round';g.lineJoin='round';
  for(let i=1;i<tr.length;i++){const p0=tr[i-1],p1=tr[i];const a=(now-p1.t)/life;if(a>=1)continue;const k=1-a;const dw=(.8+.9*clamp(p1.v,-.2,1.3))*hot;
    let ox=0,oy=0;if(wob){ox=Math.sin(i*1.3+now*30)*1.2;}if(b.type==='smash'){ox=(i%2?1:-1)*.8;oy=(i%2?-.8:.8);}
    g.globalAlpha=k*.35;g.strokeStyle=c1;g.lineWidth=(b.type==='smash'?3.4:2.4)*dw*k+.5;g.beginPath();g.moveTo(p0.x+ox,p0.y+oy);g.lineTo(p1.x-ox,p1.y-oy);g.stroke();
    g.globalAlpha=k*.95;g.strokeStyle=c2;g.lineWidth=Math.max(.5,1*dw*k);g.beginPath();g.moveTo(p0.x,p0.y);g.lineTo(p1.x,p1.y);g.stroke();
    if(i%3===0&&b.spin&&!b.chance&&b.type!=='smash'){const ang=now*18+i;const r=1.6*dw;g.globalAlpha=k*.8;g.fillStyle=c2;const dir=b.spin.k==='back'?-1:1;g.fillRect(p1.x+Math.cos(ang*dir)*r,p1.y+Math.sin(ang*dir)*r*.7,.5,.5);}}
  g.globalAlpha=1;}
function drawRipples(g,now){for(let i=M.ripples.length-1;i>=0;i--){const r=M.ripples[i];const a=(now-r.t0)/.4;if(a>1){M.ripples.splice(i,1);continue;}const s=.6+.7*r.v;
  g.globalAlpha=(1-a)*.85;g.strokeStyle=r.col;g.lineWidth=.5;g.beginPath();g.ellipse(r.x,r.y,(2+a*7)*s,(1+a*3)*s,0,0,Math.PI*2);g.stroke();g.globalAlpha=1;}}
function drawMascotEvents(g,now){
  for(let i=M.mev.length-1;i>=0;i--){const e=M.mev[i];const a=now-e.t0;if(a>e.dur){M.mev.splice(i,1);continue;}
    const inT=Math.min(1,a/.28),outT=Math.max(0,(a-(e.dur-.32))/.32);const edge=e.side<0?-28:188,home=e.side<0?20:140;const x=edge+(home-edge)*inT+(edge-home)*outT;
    const foot=TB.cam?Math.round(O_FOOT+14):218;drawMascotAt(g,e.k,x,foot,now,true,1.6);
    if(inT>=1&&outT<=0){const tw=textW3(e.label)+6;const bx=Math.round(clamp(x-tw/2,2,158-tw)),by=foot-56;g.fillStyle=INK;g.fillRect(bx-1,by-1,tw+2,9);g.fillStyle='#ffffff';g.fillRect(bx,by,tw,7);g.fillRect(Math.round(x)-1,by+7,3,2);drawText3(g,e.label,bx+tw/2,by+1,e.side<0?shade(CITY[e.k].c,.7):'#c4202f',1,'center');}}}
let CAMX=0;
function matchDraw(){
  const g=ctx,now=CLOCK;g.save();
  const wy=Math.round(WOY);const b=M.ball;let bp=null;if(b)bp=ballPos(b,now);
  const tgt=bp&&M.state==='rally'?clamp((bp.x-80)*.07,-4,4):0;M.camx+=(tgt-M.camx)*.08;const cx=Math.round(M.camx*RES)/RES;CAMX=cx;if(M.shake>0){const k=Math.min(1,M.shake*4)*1.7;g.translate(Math.sin(now*71)*k,Math.cos(now*83)*k);}
  if(TB.cam&&CAM_Z<1){camWorld(g,cx);camWorldBG(g,M.bg);}else{blitBG(g,M.bg,wy,cx);g.translate(-cx,wy);}
  const homeHype=M.hypeSide==='home'?M.hype:1,awayHype=M.hypeSide==='away'&&M.hype>1?2:0;
  const wv=M.waveT&&now-M.waveT<1.8?now-M.waveT:0;
  if(M.hd)drawAdBoards(g,M.arena,M.spon,now,M.jumbo&&now<M.jumbo.until&&M.jumbo.mode==='event'?M.jumbo.text:null);
  if(TB.cam)drawCrowdB(g,M.arena,now,{hype:homeHype,wave:wv});
  else{drawCrowd(g,M.arena,now,homeHype,{opp:M.home?M.oc.k:S.city,awayHype,spon:M.spon,wave:wv});
  drawRibbon(g,now,M.spon,M.arena);
  drawLED(g,now,M.spon,M.arena);}
  const dz=Math.abs(M.score[0]-M.score[1])<2&&Math.min(...M.score)>=M.tgt-1;
  const jm=M.jumbo&&now<M.jumbo.until?M.jumbo:{mode:'score'};
  if(!M.hd)drawJumbo2(g,now,{mode:jm.mode,ad:jm.ad,text:jm.text,pp:M.pp,op:M.opp,s:M.score,sub:dz?'DEUCE':'GAME '+M.gameNo,ticker:`${leagueName()} · ${CITY[S.city].ko} vs ${M.oc.ko} · ${ARENA_NAME[M.arena]}`});
  (TB.cam?drawFlipBoardB:drawFlipBoard)(g,M.score[0],M.score[1],uniMe().c,M.oUni.c);
  if(M.hypeT&&now<M.hypeT){g.save();g.globalCompositeOperation='lighter';for(const [sx,dir] of [[10,1],[150,-1]]){const a=Math.sin(now*2.4)*.35*dir;const bg=g.createLinearGradient(0,-40,0,150);bg.addColorStop(0,'rgba(255,246,200,.12)');bg.addColorStop(1,'rgba(255,246,200,0)');g.fillStyle=bg;g.beginPath();g.moveTo(sx-3,-40);g.lineTo(sx+3,-40);g.lineTo(sx+dir*60+a*140+18,170);g.lineTo(sx+dir*60+a*140-18,170);g.closePath();g.fill();}g.restore();}
  if(!M.hd)decoDynamic(g,M.arena,now);
  // 원경 상대
  const oFoot=O_FOOT+(M.ace.style==='chop'?-5:M.ace.style==='speed'?3:0);
  const osp=drawRigActor(g,M.o,M.oDef,'front','far',oFoot);
  if(TB.cam)drawTableOverB(g,M.arena,M.spon);
  if(M.state==='serve'&&curServer()==='o'&&!M.ball){const lh=osp.lh;const toss=(SERVES[M.o.sv]||SERVES.pendulum).toss*.25;const tb=Math.abs(Math.sin(now*3))*toss;drawBall(g,osp._x+lh[0]/2,osp._y+lh[1]/2,tb+1,false,null,now,false,O_V);}
  if(bp){if(M.trailBall!==b){M.trail=[];M.trailBall=b;}M.trail.push({x:bp.x,y:bp.y-bp.h*hkOf(bp.v),v:bp.v,t:now});if(M.trail.length>40)M.trail.shift();}
  const spinOf=b=>b.fake?{k:pick(['top','back','side']),s:1,dir:1}:b.spin;
  drawRipples(g,now);if(typeof aimFx23==='function')aimFx23(g,now);if(typeof ghostFx23==='function')ghostFx23(g,now,0);
  if(bp&&bp.v<.55){drawTrail(g,b,now);drawBall(g,bp.x,bp.y,bp.h,bp.v>=0&&bp.v<=1&&bp.u>=0&&bp.u<=1,spinOf(b),now,b.chance&&b.from==='o',bp.v);}
  if(bp&&M.hd)spinFx(g,b,bp,now);
  const ringFx=()=>{if(typeof ringFx23==='function'&&ringFx23(g,b,now))return;if(b&&b.from==='o'&&!b.err&&!b.resolved){const remain=b.t0+b.dur-now,w=windows();
    if(remain<.95){const ax=XU(b.u1,P_V),ay=HIT_YP();const r=4+Math.max(0,remain)*26;const col=Math.abs(remain)<=w.perf?'#ffd23f':Math.abs(remain)<=w.good?'#4cc3ee':'#ffffff';ring(g,ax,ay,r,col);ring(g,ax,ay,4,'rgba(255,255,255,.6)');}}};
  // 서브 목표 (터치 지정)
  if(M.state==='serve'&&curServer()==='p'&&M.serveT){const tx=XU(M.serveT.u,M.serveT.v),ty=VY(M.serveT.v);const pulse=1+Math.sin(now*6)*.15;
    g.strokeStyle='#ffd23f';g.lineWidth=.5;g.beginPath();g.ellipse(tx,ty,5*pulse,2.4*pulse,0,0,Math.PI*2);g.stroke();g.fillStyle='rgba(255,210,63,.35)';g.beginPath();g.ellipse(tx,ty,3,1.4,0,0,Math.PI*2);g.fill();
    g.fillStyle='rgba(255,255,255,.5)';const sx=M.p.x-M.fhP*10,sy=HIT_YP();for(let i=1;i<14;i++){const q=i/14;if(i%2)g.fillRect(sx+(tx-sx)*q,sy+(ty-sy)*q-Math.sin(q*Math.PI)*16,.5,.5);}}
  // 근경 우리 선수
  const pa=M.p.anim;const odx=['bh','bblock'].includes(pa)?M.fhP*5:['fh','block','smash','cut'].includes(pa)||pa.startsWith('sv_')?-M.fhP*7:-M.fhP*3;M.pdx+=(odx-M.pdx)*.25;
  const ce=M.celeb&&now-M.celeb.t0<1.8?M.celeb:null;let psp=null;
  if(M.fx){g.fillStyle=Math.floor(now*10)%2?'#ffd23f':'#ff5a6a';const x=M.p.x+M.pdx;g.fillRect(x-20,P_BASE+1,40,.5);drawAura(g,Math.round(x-18),P_BASE-30,36,26,now);}
  if(ce){const a=now-ce.t0;const x=M.p.x+M.pdx;
    const gl=g.createRadialGradient(x,P_BASE-40,2,x,P_BASE-40,44);gl.addColorStop(0,'rgba(255,240,180,.55)');gl.addColorStop(1,'rgba(255,240,180,0)');g.fillStyle=gl;g.fillRect(x-48,P_BASE-92,96,96);
    for(let k=0;k<10;k++){const an=k/10*Math.PI*2+a*2;const r=26+a*18;star4px(g,x+Math.cos(an)*r,P_BASE-42+Math.sin(an)*r*.6,1+(k%2),k%2?'#ffffff':'#ffe24a');}
    const tr=typeof drawCelebTurn==='function'?drawCelebTurn(g,a,ce,x):null;if(tr)psp=tr;
    else if(a<.12)psp=drawRigActor(g,M.p,M.pDef,'back','near',P_FOOT,M.pdx,'idle',0);
    else if(a<.22){const sp=rigSprite(M.pDef,'front','near','idle',0);g.drawImage(silhouette(sp.img),x-sp.w/4,P_FOOT-sp.fy/2,sp.w/2,sp.h/2);}
    else{const fi=Math.floor((a-.22)*RFPS);psp=drawRigActor(g,M.p,M.pDef,'front','near',P_FOOT,M.pdx,ce.anim,fi);}}
  else if(M.state==='end'||M.state==='done'){if(M.won){const ea=now-(M.tEnd||now);const pup=typeof pupOn==='function'&&pupOn(M.pDef,'back');const wa=winAnimOf(M.pl.look);psp=drawRigActor(g,M.p,M.pDef,'back','near',P_FOOT,M.pdx,wa,Math.floor(ea*RFPS));}else psp=drawRigActor(g,M.p,M.pDef,'back','near',P_FOOT,M.pdx);}
  else if(M.hd&&M.state==='rally'){const L=occLayer(g);psp=drawRigActor(L,M.p,M.pDef,'back','near',P_FOOT,M.pdx);occFlush(g,L,b&&bp&&bp.v<.55?{x:bp.x,y:bp.y-bp.h*hkOf(bp.v),v:bp.v}:null,b);}
  else psp=drawRigActor(g,M.p,M.pDef,'back','near',P_FOOT,M.pdx);
  ringFx();
  if(M.state==='serve'&&!M.ball&&curServer()==='p'&&psp&&!(psp.back&&psp.pup&&!M.charging)){const lh=psp.lh;const SV=SERVES[M.p.sv]||SERVES.pendulum;const toss=M.charging?tri(now-M.chargeT0)*SV.toss*.55:Math.abs(Math.sin(now*4))*2;drawBall(g,psp._x+lh[0]/2,psp._y+lh[1]/2,toss+1,false,null,now,false,1.0);}
  if(bp&&bp.v>=.55){drawTrail(g,b,now);drawBall(g,bp.x,bp.y,bp.h,bp.v>=0&&bp.v<=1&&bp.u>=0&&bp.u<=1,spinOf(b),now,b.chance&&b.from==='o',bp.v);}
  if(typeof ghostFx23==='function')ghostFx23(g,now,1);
  drawSwings(g,now);
  drawMascotEvents(g,now);
  g.save();g.setTransform(RES,0,0,RES,0,0);drawGrade(g,M.arena,wy,CH);g.restore();
  vfxDraw(g);
  drawPops(g,M.pops);
  if(M.state==='ready')bigText(g,M.tut?'TUTORIAL':'READY');
  if(M.state==='end'||M.state==='done')bigText(g,M.won?'YOU WIN!':'YOU LOSE',M.won?'#ffd23f':'#ff5a6a');
  g.restore();
}

/* ================= 컷신 (전체 화면 · 일러스트 카드 오버레이) ================= */
const CUT_OFF=()=>Math.round((CH-256)/2);
function SL(g,c1,c2,seed){g.drawImage(speedLines(c1,c2,seed,80,CH/2,160,CH),0,-CUT_OFF());}
function FILL(g,c){g.fillStyle=c;g.fillRect(0,-CUT_OFF(),160,CH);}
function setCutArt(arr){const box=$('#cutArt');box.innerHTML='';if(!arr||!arr.length){box.hidden=true;return;}box.hidden=false;
  arr.forEach(a=>{const c=document.createElement('canvas');c.className='cart '+a.pos;
    if(a.band){c.width=a.band[0].width;c.height=a.band[0].height;const g=c.getContext('2d');let i=0;g.drawImage(a.band[0],0,0);const tick=()=>{if(!c.isConnected)return;g.drawImage(a.band[++i%a.band.length],0,0);setTimeout(tick,80);};setTimeout(tick,80);}
    else{c.width=IL_W*IL_K;c.height=IL_H*IL_K;try{drawCardTo(c,a.info,{sync:true,anim:'art'});}catch(e){}}box.appendChild(c);});}
function playCut(panels,done){CUT.on=true;CUT.panels=panels;CUT.i=0;CUT.t0=nowS();CUT.done=done;cutText(panels[0]);setCutArt(panels[0].art);$('#skipHint').hidden=false;sfx(panels[0].sfx||'cut-in');}
function cutText(p){const box=$('#cutText');if(p&&p.line){box.hidden=false;$('#cutWho').textContent=p.who||'';$('#cutLine').textContent=p.line;}else box.hidden=true;}
function endCut(){CUT.on=false;$('#cutText').hidden=true;$('#skipHint').hidden=true;setCutArt(null);const d=CUT.done;CUT.done=null;if(d)d();}
function cutTick(){const p=CUT.panels[CUT.i];if(nowS()-CUT.t0>=p.dur){CUT.i++;if(CUT.i>=CUT.panels.length){endCut();return;}CUT.t0=nowS();const np=CUT.panels[CUT.i];cutText(np);if(np.art!==p.art)setCutArt(np.art);if(np.sfx)sfx(np.sfx);}}
function drawCut(){if(!CUT.on)return;const p=CUT.panels[CUT.i];ctx.save();ctx.translate(0,CUT_OFF());p.draw(ctx,nowS()-CUT.t0);ctx.restore();}
function sparkles(g,t,n=10,seed=3,col='#ffffff'){const R=rng(seed);for(let i=0;i<n;i++){const x=R()*160,y=R()*256-CUT_OFF()+R()*CUT_OFF()*2;const ph=(t*1.6+R())%1;if(ph>.6)continue;g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y)-1,1,3);g.fillRect(Math.round(x)-1,Math.round(y),3,1);}}
// 오프닝: 도시 랜드마크 하늘 → 아레나 코트로 카메라 하강
function cutFly(){
  const k=M.arena,city=CITY[k],pano=panorama(k);
  return [{dur:2.7,who:`${city.ko} · ${ARENA_NAME[k]}`,line:ARENA_LINE[k],sfx:'go',draw:(g,t)=>{
    g.save();g.translate(0,-CUT_OFF());const PH=140;const target=PH+A_TOP-Math.round(WOYT);
    const p=clamp((t-.6)/1.9,0,1);const e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;const cam=Math.round(e*target);
    g.fillStyle='#000';g.fillRect(0,0,160,CH);g.drawImage(pano,0,-cam);g.drawImage(M.bg,0,0,M.bg.width,M.bg.height,0,PH-cam,160,A_H);
    g.save();g.translate(0,PH-cam+A_TOP);if(M.hd){g.save();g.translate(0,O_FOOT-62);drawLED(g,t,M.spon,k);g.restore();}else{drawCrowd(g,k,t,2,{opp:M.home?M.oc.k:S.city,awayHype:1,spon:M.spon});drawLED(g,t,M.spon,k);decoDynamic(g,k,t);}
    drawRigActor(g,M.o,M.oDef,'front','far',O_FOOT);drawRigActor(g,M.p,M.pDef,'back','near',P_FOOT);g.restore();
    if(e>0){g.save();g.globalAlpha=e;drawGrade(g,k,Math.round(WOYT)+(target-cam),CH);g.restore();}
    if(t<1.7){const a=Math.min(1,t/.3);g.globalAlpha=t>1.4?(1.7-t)/.3:1;drawText3(g,'WELCOME TO',80,26,'#ffffff',1,'center');bigText(g,city.en,'#ffd23f',44-Math.round((1-a)*20),16);drawText3(g,ARENA_NAME[k]?'ARENA':'',80,58,'#c9d3f5',1,'center');g.globalAlpha=1;
      const my=Math.round(130-Math.abs(Math.sin(t*6))*8-(1-a)*40);drawMascotAt(g,k,132,my,t,true,1.6);}
    g.restore();}}];
}
function cutIntro(){
  const a=uniMe().c,b=M.oUni.c;
  return [{dur:2.6,who:M.ace.name+' · '+M.oc.club,line:M.ace.line,sfx:'cut-in',art:[{info:cardInfoP(M.pl,'fire'),pos:'tl'},{info:cardInfoAce(M.ace,M.oi,'fire'),pos:'br'}],draw:(g,t)=>{
    SL(g,shade(b,.4),shade(b,.62),Math.floor(t*10)%2+1);
    const VS=typeof ART_BI!=='undefined'&&ART_BI.arena&&ART_BI.arena[M.arena]&&ART_BI.arena[M.arena].vs;if(imgOK(VS)){const o=CUT_OFF(),sc=Math.max(160/VS.naturalWidth,CH/VS.naturalHeight)*(1.04+t*.02);const w=VS.naturalWidth*sc,h=VS.naturalHeight*sc;g.save();g.imageSmoothingEnabled=true;g.drawImage(VS,80-w/2,CH/2-o-h/2,w,h);g.restore();g.globalAlpha=.45;}
    g.fillStyle=shade(a,.4);g.beginPath();g.moveTo(0,-CUT_OFF());g.lineTo(160,-CUT_OFF());g.lineTo(160,92);g.lineTo(0,172);g.closePath();g.fill();
    g.globalAlpha=1;
    g.fillStyle='#ffffff';g.beginPath();g.moveTo(0,170);g.lineTo(160,90);g.lineTo(160,96);g.lineTo(0,176);g.closePath();g.fill();
    g.drawImage(mascPic(S.city,Math.floor(t*6)%2),112,96,40,40);g.drawImage(mascPic(M.oc.k,Math.floor(t*6)%2),8,128,40,40);
    drawText3(g,M.home?'HOME':'AWAY',152,8,'#ffd23f',1,'right');drawText3(g,M.oc.en,8,244,'#ffd23f',1);
    if(t>.35){const sc=t<.5?24:16;bigText(g,'VS','#ffd23f',128,sc);}sparkles(g,t,12,5);}}];
}
function cutCloseup(who,uni,expr,name,line,mine,oi){
  const c=uni.c;const info=mine?cardInfoP(who,expr):cardInfoAce(who,oi,expr);
  return [{dur:1.5,who:name,line,sfx:'cut-in',art:[{info,pos:mine?'left':'right'}],draw:(g,t)=>{SL(g,shade(c,.32),shade(c,.7),Math.floor(t*12)%2+3);sparkles(g,t,10,9);}}];
}
function cutSpecial(){
  const pl=M.pl,kind=M.spKind&&SPECIALS[M.spKind]?M.spKind:pl.special,sp=SPECIALS[kind];const u=uniMe();const name=spName(pl,kind);sfx('special');if(typeof BGM!=='undefined')BGM.sting('jingle_special',4.2);
  const ppl=typeof sponPPL==='function'?sponPPL():null;if(ppl&&typeof sponExpose==='function')sponExpose(ppl,'ppl',1.1);
  let band=null;try{const ci=cardInfoP(pl,'special');band=artCutFrames(ci,ppl)||pxCutFrames(ci,ppl);}catch(e){}
  return [
    ...(band?[{dur:1.1,who:pl.name,line:name+'!!',art:[{band,pos:'band'}],draw:(g,t)=>{FILL(g,'#05040f');if(t<.07){FILL(g,'#ffffff');return;}g.fillStyle=shade(u.c,.35);for(let i=0;i<14;i++){const y=Math.round((i*37+t*400)%CH)-CUT_OFF();g.fillRect(0,y,160,1);}bigText(g,sp.en,'#ffd23f',214,8);}}]:[]),
    {dur:1.15,who:pl.name,line:name+'!!',art:[{info:cardInfoP(pl,'special'),pos:'center'}],draw:(g,t)=>{SL(g,'#160a32',shade(u.c,.8),Math.floor(t*12)%2+5);
      drawAura(g,10,40,140,190,t);g.drawImage(mascPic(S.city,Math.floor(t*8)%2),112,196,40,40);bigText(g,sp.en,'#ffd23f',236,8);sparkles(g,t,16,7,'#ffe24a');}},
    {dur:.55,sfx:'smash',draw:(g,t)=>{SL(g,'#05070f','#2a3a8a',7+Math.floor(t*10)%2);const x=-20+t/.55*200,y=200-t/.55*150;
      const col=SPIN_COL[SP_SPIN[kind]||'side']||'#c08aff';
      for(let i=1;i<10;i++){g.fillStyle=col;g.fillRect(Math.round(x-i*9),Math.round(y+i*7),6-Math.floor(i/2),6-Math.floor(i/2));}
      g.fillStyle=INK;g.fillRect(x-7,y-7,14,14);g.fillStyle='#fcfcfc';g.fillRect(x-5,y-5,10,10);g.fillStyle=col;g.fillRect(x-5+Math.floor(t*30)%8,y-1,3,3);}},
    {dur:.45,sfx:'impact',draw:(g,t)=>{if(t<.1){FILL(g,'#ffffff');return;}SL(g,'#ffd23f','#ff5a6a',9);bigText(g,'IMPACT!','#ffffff',128,16);}},
    {dur:.95,who:M.ace.name,line:'에엣?! 뭐, 뭐야 지금 거?!',art:[{info:cardInfoAce(M.ace,M.oi,'sad'),pos:'right'}],draw:(g,t)=>{SL(g,shade(M.oUni.c,.28),'#5a6488',11+Math.floor(t*10)%2);}},
  ];
}
function cutResult(){
  const pl=M.pl;
  return [{dur:2.4,who:pl.name,line:M.won?'해냈다! 우리 클럽의 승리!':'으앙… 다음엔 꼭 이길 거야!',sfx:M.won?'win':'lose',art:[{info:cardInfoP(pl,M.won?'win':'sad'),pos:'center'}],draw:(g,t)=>{const R=rng(7);const o=CUT_OFF();
    if(M.won){SL(g,'#2a1a5a','#ffd23f',13);const cf=['#ff5a6a','#ffd23f','#4cc3ee','#41e08f','#fff'];for(let i=0;i<70;i++){g.fillStyle=cf[i%5];g.fillRect(Math.round(R()*160+Math.sin(t*3+i)*4),Math.round((R()*CH+t*60*(1+i%3))%CH)-o,2,2);}}
    else{FILL(g,'#0a0f2a');g.fillStyle='#3a5ab8';for(let i=0;i<60;i++)g.fillRect(Math.round(R()*160),Math.round((R()*CH+t*160)%CH)-o,1,5);}
    g.drawImage(mascPic(S.city,M.won?Math.floor(t*8)%2:0),114,190,40,40);bigText(g,M.won?'VICTORY':'DEFEAT',M.won?'#ffd23f':'#ff5a6a',40,16);}}];
}

/* ================= 플레이 화면 · 컨트롤러 ================= */
const cv=$('#cv'),ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=true;
const ctrl=$('#ctrl'),meter=$('#meter'),meterFill=$('#meterFill'),hint=$('#hint');
let ctrlMode='';
function setCtrl(kind){
  if(ctrlMode===kind)return;ctrlMode=kind;M&&(M.spinShown='~');
  ctrl.className='ctrl'+({serve:' c1',servetrain:' c1',foot:' c1',lanes:' c3',pads:' pads'}[kind]||'');
  if(kind==='serve')ctrl.innerHTML=`<button class="cbtn serve" data-a="serve" id="svBtn"><span class="sg"><i class="sweet"></i><i class="fill" id="svFill"></i></span><b>서브</b><small>꾹 눌러 충전 · 노란 구간에서 떼기</small></button>`;
  else if(kind==='shots')ctrl.innerHTML=`<button class="cbtn drive" data-a="drive">드라이브<small>1·Z 상회전</small></button><button class="cbtn cut" data-a="cut">커트<small>2·X 하회전</small></button><button class="cbtn block" data-a="block">블록<small>3·C 안정</small></button><button class="cbtn smash" data-a="smash">스매시<small>4·V 결정타</small></button>`;
  else if(kind==='servetrain')ctrl.innerHTML=`<button class="cbtn serve" data-a="serve">서브: 꾹 눌러 충전 · 떼면 발사<small>SPACE</small></button>`;
  else if(kind==='lanes')ctrl.innerHTML=`<button class="cbtn lane" data-a="l0">◀<small>LEFT · 1</small></button><button class="cbtn lane" data-a="l1">●<small>CENTER · 2</small></button><button class="cbtn lane" data-a="l2">▶<small>RIGHT · 3</small></button>`;
  else if(kind==='pads')ctrl.innerHTML=`<div class="pad move" data-pad="move">◀ 이동 ▶<small>좌우로 드래그</small></div><div class="pad hit" data-pad="hit" id="padHit">스와이프 타격<small>↑ 드라이브 · 빠른↑ 스매시<br>↓ 커트 · 탭 블록 · 좌우 = 코스</small></div>`;
  else ctrl.innerHTML=`<div class="hint" style="align-self:center">경기장을 탭한 위치로 달려감</div>`;
}
function padLabels(serve){const p=$('#padHit');if(!p)return;p.innerHTML=serve?'서브<small>꾹 누른 뒤 방향으로 떼기<br>↑상회전 ↓하회전 ←→횡회전 · 그대로 떼면 너클</small>':'스와이프 타격<small>↑ 드라이브 · 빠른↑ 스매시<br>↓ 커트 · 탭 블록 · 좌우 = 코스</small>';}
function setServeGauge(v){const f=document.getElementById('svFill');if(f)f.style.width=(v*100).toFixed(1)+'%';}
// 서브 바: 회전 아이콘 한 줄만 (목표 = 상대 코트 터치 · 위치 = 내 코트 드래그)
function buildServeBar(){
  const sb=$('#serveBar');const SV=SERVES[M.p.sv]||SERVES.pendulum;
  const kinds=[['back','하회전','#3a8aff'],['top','상회전','#ff5a2a'],['side','횡회전','#5ad040'],['none','너클','#d8dce8']];
  sb.innerHTML=`<div class="spinrow">${kinds.map(([k,ko,c])=>`<button class="schip" data-spin="${k}" aria-pressed="${M.serveSpin===k}" style="--sc:${c}"><i class="sdot"></i>${ko}${k===SV.best?'<em>★</em>':''}</button>`).join('')}</div><div class="svname">${esc(SV.ko)} · ★ 주특기 회전</div>`;
  sb.querySelectorAll('[data-spin]').forEach(b=>b.onclick=()=>{M.serveSpin=b.dataset.spin;sb.querySelectorAll('[data-spin]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
}
const PAD={move:null,hit:null};
ctrl.addEventListener('pointerdown',e=>{
  const pad=e.target.closest('[data-pad]');
  if(pad){e.preventDefault();try{pad.setPointerCapture(e.pointerId);}catch(_){}pad.classList.add('on');
    if(pad.dataset.pad==='move')PAD.move={id:e.pointerId,x:e.clientX,w:pad.getBoundingClientRect().width};
    else{PAD.hit={id:e.pointerId,x:e.clientX,y:e.clientY,t:nowS(),fired:false};if(mode==='match'&&M.state==='serve')serveDown();}
    return;}
  const b=e.target.closest('[data-a]');if(!b)return;e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch(_){}b.classList.add('on');if(typeof shotDown==='function'&&shotDown(b,e))return;press(b.dataset.a);});
ctrl.addEventListener('pointermove',e=>{if(typeof shotMove==='function')shotMove(e);
  if(PAD.move&&e.pointerId===PAD.move.id&&mode==='match'){const dx=e.clientX-PAD.move.x;PAD.move.x=e.clientX;M.p.tx=clamp(M.p.tx+dx*(160/Math.max(120,PAD.move.w))*1.5,12,148);}
  if(PAD.hit&&e.pointerId===PAD.hit.id&&!PAD.hit.fired&&mode==='match'&&M.state==='rally'){const dx=e.clientX-PAD.hit.x,dy=e.clientY-PAD.hit.y;const d=Math.hypot(dx,dy);
    if(d>26){PAD.hit.fired=true;const sp=d/Math.max(.01,nowS()-PAD.hit.t);let type;
      if(Math.abs(dx)>Math.abs(dy)*1.4)type='drive';else if(dy<0)type=sp>1100?'smash':'drive';else type='cut';
      onShot(type,clamp(dx/60,-1,1));}}});
function padUp(e){
  const pad=e.target.closest('[data-pad]');if(pad)pad.classList.remove('on');
  if(PAD.move&&e.pointerId===PAD.move.id)PAD.move=null;
  if(PAD.hit&&e.pointerId===PAD.hit.id){const h=PAD.hit;PAD.hit=null;if(mode!=='match'||h.fired)return;const dx=e.clientX-h.x,dy=e.clientY-h.y,d=Math.hypot(dx,dy);
    if(M.state==='serve'&&M.charging){let k='none',dir=1;if(d>=16){if(Math.abs(dx)>Math.abs(dy)){k='side';dir=Math.sign(dx)||1;}else k=dy<0?'top':'back';}serveUp(k,dir);}
    else if(M.state==='rally'&&d<16)onShot('block',0);}
  const b=e.target.closest('[data-a]');if(b)b.classList.remove('on');if(typeof shotUp==='function'&&shotUp(e))return;if(b)release(b.dataset.a);}
ctrl.addEventListener('pointerup',padUp);ctrl.addEventListener('pointercancel',padUp);
ctrl.addEventListener('contextmenu',e=>e.preventDefault());
function press(a){
  if(mode==='match'){if(a==='serve')serveDown();else if(SHOTS.includes(a))onShot(a,0);}
  else if(mode==='train'){if(a==='serve')trainServeDown();else if(a[0]==='l')laneTap(+a[1]);}
}
function release(a){if(a!=='serve')return;if(mode==='match')serveUp();else if(mode==='train')trainServeUp();}
const KEYS={'1':'drive',z:'drive','2':'cut',x:'cut','3':'block',c:'block','4':'smash',v:'smash'};
let keySpin='back';
document.addEventListener('keydown',e=>{
  if(!mode||e.repeat)return;const k=e.key.length===1?e.key.toLowerCase():e.key;
  if(CUT.on&&(k===' '||k==='Enter')){e.preventDefault();endCut();return;}
  if(k==='q'){activateSpecial();return;}
  if(mode==='train'&&T&&T.kind==='multi'){const l={'1':0,'2':1,'3':2,ArrowLeft:0,ArrowDown:1,ArrowRight:2}[k];if(l!==undefined){e.preventDefault();laneTap(l);}return;}
  if(k===' '){e.preventDefault();press('serve');return;}
  if(mode==='match'){
    if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();M.keyDir=k==='ArrowLeft'?-1:1;keySpin='side';return;}
    if(k==='ArrowUp'){keySpin='top';e.preventDefault();return;}if(k==='ArrowDown'){keySpin='back';e.preventDefault();return;}
    if(KEYS[k]){e.preventDefault();onShot(KEYS[k],M.keyDir*.6);}}
});
document.addEventListener('keyup',e=>{if(!mode)return;const k=e.key;
  if(k===' '){if(mode==='match'){if(M.mode==='adv')serveUp(keySpin,M.keyDir||1);else serveUp();}else release('serve');}
  if(mode==='match'&&(k==='ArrowLeft'||k==='ArrowRight'))M.keyDir=0;});
$('#stage').addEventListener('pointerdown',e=>{
  if(CUT.on){endCut();return;}
  const r=cv.getBoundingClientRect();const [lx,ly]=scr2world((e.clientX-r.left)/r.width*160,(e.clientY-r.top)/r.height*CH,mode==='match'?CAMX:0);
  if(mode==='train'&&T&&T.kind==='foot'){T.p.tx=clamp(lx,14,146);return;}
  if(mode==='match'&&M.state==='serve'&&curServer()==='p'&&!M.charging){
    if(ly>=TB.yF-12&&ly<=NET_Y+4){const v=clamp(VYinv(ly),.06,.46);M.serveT={u:clamp(UX(lx,v),.04,.96),v};M.serveLen=v>.26?'short':'long';sfx('bounce');}
    else if(ly>NET_Y+10){SDRAG={id:e.pointerId};M.p.tx=clamp(lx,20,140);try{$('#stage').setPointerCapture(e.pointerId);}catch(_){}}}});
let SDRAG=null;
$('#stage').addEventListener('pointermove',e=>{if(!SDRAG||e.pointerId!==SDRAG.id||mode!=='match'||M.state!=='serve')return;const r=cv.getBoundingClientRect();const [lx]=scr2world((e.clientX-r.left)/r.width*160,(e.clientY-r.top)/r.height*CH,CAMX);M.p.tx=clamp(lx,20,140);});
$('#stage').addEventListener('pointerup',e=>{if(SDRAG&&e.pointerId===SDRAG.id)SDRAG=null;});
$('#stage').addEventListener('pointercancel',()=>{SDRAG=null;});

let WOY=0;
// 기기 픽셀 기준 캔버스 배율: 화면 폭에 맞춘 실제 픽셀 수만큼 (2~4배)
function calcRES(){const vw=window.innerWidth,vh=window.innerHeight;const ch=clamp(Math.round(160*vh/vw),300,400);const scale=Math.min(vw/160,vh/ch);RES=clamp(Math.round(scale*(window.devicePixelRatio||1)),2,(Math.min(screen.width||vw,screen.height||vh)<700?3:4));return RES;}
calcRES();window.addEventListener('resize',calcRES);
function fitCanvas(){
  const vw=window.innerWidth,vh=window.innerHeight;const ch=clamp(Math.round(160*vh/vw),300,400);const scale=Math.min(vw/160,vh/ch);calcRES();
  CH=ch;if(cv.width!==160*RES)cv.width=160*RES;if(cv.height!==CH*RES)cv.height=CH*RES;ctx.setTransform(RES,0,0,RES,0,0);ctx.imageSmoothingEnabled=true;cv.style.width=Math.round(160*scale)+'px';cv.style.height=Math.round(CH*scale)+'px';
  const pb=document.querySelector('.pbot');const rb=(pb?pb.offsetHeight:150)/scale;
  // B안: 상대 머리가 HUD 아래로 보이도록 패널 위 경계(월드 y)를 화면 높이에 맞춰 고름 (짧은 화면은 내 선수를 더 잘라냄)
  let ypt=236;if(TB.cam){const hud=($('#play .hud')||{}).offsetHeight||60;ypt=clamp(Math.round(CAMB.oHead-4+(CH-rb-hud/scale)),222,262);if(typeof camZoomFit==='function'){const pb=$('#play .pbot');const ct=pb||$('#ctrl');const cr=cv.getBoundingClientRect(),tr=ct?ct.getBoundingClientRect():null;const cb=tr&&tr.height?(tr.top-cr.top+(pb?12:-46))/scale:CH-rb;camZoomFit(CH,CH-cb,hud/scale);}}
  WOYT=Math.round(clamp(CH-rb-ypt,-40,A_TOP));if(A_TOP-WOYT+CH>A_H)WOYT=A_TOP+CH-A_H;if(!mode||Math.abs(WOY-WOYT)>200)WOY=WOYT;if(typeof camBgRefresh==='function')camBgRefresh();
}
let WOYT=0;const refit=()=>requestAnimationFrame(fitCanvas);
function openPlay(m){
  mode=m;$('#play').hidden=false;meter.hidden=true;$('#cutText').hidden=true;$('#serveBar').hidden=true;$('#spinLbl').innerHTML='';ctrlMode='';
  $('#sprow').hidden=m!=='match';$('#hMode').hidden=m!=='match';
  const q=$('#btnQuit');q.hidden=m!=='match';q.classList.remove('arm');q.textContent='기권';
  fitCanvas();requestAnimationFrame(fitCanvas);lastFrame=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
}
function stopPlay(){mode=null;cancelAnimationFrame(raf);$('#play').hidden=true;CUT.on=false;PAD.move=PAD.hit=null;}
function loop(ts){
  if(!mode)return;const dt=clamp((ts-lastFrame)/1000,0,.05);lastFrame=Math.max(lastFrame,ts);
  const wt=WOYT+(typeof camExtra==='function'?camExtra():0);WOY+=(wt-WOY)*Math.min(1,dt*(wt===WOYT?7:5));if(Math.abs(wt-WOY)<.5)WOY=wt;
  ctx.setTransform(RES,0,0,RES,0,0);ctx.imageSmoothingEnabled=true;
  try{
  if(CUT.on){cutTick();if(CUT.on)drawCut();}
  else{const sdt=typeof feelDt==='function'?feelDt(dt):dt;CLOCK+=sdt;if(mode==='match')matchUpdate(sdt);else if(mode==='train')trainUpdate(sdt);
    if(!CUT.on){if(mode==='match')matchDraw();else if(mode==='train')trainDraw();}}
  if(mode==='match')spUI();
  }catch(e){if(typeof diagLog==='function')diagLog(e,'loop');try{if(ctx.reset)ctx.reset();ctx.setTransform(RES,0,0,RES,0,0);ctx.imageSmoothingEnabled=true;}catch(_){}}
  if(mode)raf=requestAnimationFrame(loop);
}
window.addEventListener('resize',()=>{if(mode)fitCanvas();});
document.addEventListener('fullscreenchange',()=>{if(mode)setTimeout(fitCanvas,60);});
{const fb=$('#btnFull');fb.hidden=true;fb.remove&&fb.style.setProperty('display','none','important');fb.addEventListener('click',()=>{try{if(!document.fullscreenElement)document.documentElement.requestFullscreen().catch(()=>{});else document.exitFullscreen().catch(()=>{});}catch(e){}});}
let quitTimer=0;
$('#btnQuit').addEventListener('click',()=>{
  const q=$('#btnQuit');
  if(!q.classList.contains('arm')){q.classList.add('arm');q.textContent='한 번 더 탭';clearTimeout(quitTimer);quitTimer=setTimeout(()=>{q.classList.remove('arm');q.textContent='기권';},2200);return;}
  clearTimeout(quitTimer);M.games=[0,2];M.won=false;M.log.push([M.score[0],M.score[1]]);M.forfeit=true;finishMatch();
});

/* ================= 훈련 미니게임 ================= */
const LANES=[.2,.5,.8].map(u=>XU(u,P_V));
const COACH_LOOK={body:'std',hair:'buzz',hairC:6,skin:1,acc:'glasses',brow:'calm',eye:'sleepy'},COACH_UNI={c:'#3a3f63',c2:'#c7cde0',pat:'plain'};
function startTraining(kind,pid,intensity){
  const pl=S.players.find(p=>p.id===pid);ARENA_TRAIN=true;const HDT=applyArenaTB(S.city);LANES.splice(0,3,...[.2,.5,.8].map(u=>XU(u,P_V)));
  T={kind,pl,intensity,p:{x:80,tx:80,anim:'idle',at:0,moving:false},coach:{x:80,anim:'idle',at:0,moving:false},pops:[],state:'ready',until:CLOCK+1.5,score:0,
     balls:[],next:0,start:0,end:0,target:null,shots:0,maxShots:8,fly:null,charging:false,chargeT0:0,bg:buildArena(S.city,sponsorLayout(S.city),HDT),hd:HDT};
  T.pDef=rigDef({...pl,uni:uniMe()});T.cDef=rigDef({look:COACH_LOOK,uni:COACH_UNI,hand:'R',grip:'shake',rubber:'inv'});if(typeof artBIOf==='function'&&artBIOf('staff:coach'))T.cDef.who='staff:coach';T.p.sv=serveOf(pl);
  prewarmRig([...warmList(T.pDef,'back','near',['sv_'+T.p.sv,'sh_'+T.p.sv]),[T.cDef,'front','far','fh']]);
  if(kind==='foot')T.target={x:rand(24,136)};if(kind==='serve')newServeTarget();
  $('#hL').textContent=pl.name;$('#hR').textContent=TRAINS[kind].name;$('#hMid').textContent='TRAINING';$('#hLg').innerHTML='';$('#hRg').innerHTML='';
  openPlay('train');setCtrl(kind==='multi'?'lanes':kind==='serve'?'servetrain':'foot');trainHud();hint.textContent=TRAINS[kind].desc;document.documentElement.classList.add('hinton');Music.play('training');
}
function newServeTarget(){T.target={u:rand(.15,.85),v:rand(.08,.4)};}
function trainHud(){$('#hLs').textContent=T.score;$('#hRs').textContent=T.kind==='serve'?T.shots+'/'+T.maxShots:(T.state==='go'?Math.max(0,Math.ceil(T.end-CLOCK)):30);}
function tWin(){const c=eff(T.pl).ctl;return {perf:.06+c*.006,good:.15+c*.01};}
function laneTap(l){
  if(!T||T.state!=='go'||T.kind!=='multi')return;T.p.x=T.p.tx=LANES[l]-6;setAnim(T.p,'fh');
  let best=null,bd=9;for(const b of T.balls){if(b.lane!==l)continue;const d=Math.abs(CLOCK-(b.t0+b.dur));if(d<bd){bd=d;best=b;}}
  const w=tWin();if(best&&bd<=w.good){const P=bd<=w.perf;T.balls.splice(T.balls.indexOf(best),1);T.score+=P?2:1;addPop(T.pops,P?'PERFECT':'GOOD',LANES[l],P_BASE-46,P?'#ffd23f':'#4cc3ee');sfx(P?'perfect':'hit');trainHud();}
}
function trainServeDown(){if(T&&T.kind==='serve'&&T.state==='go'&&!T.fly&&!T.charging){T.charging=true;T.chargeT0=CLOCK;meter.hidden=false;setAnim(T.p,'sh_'+T.p.sv);}}
function trainServeUp(){if(!T||!T.charging||T.state!=='go')return;T.charging=false;meter.hidden=true;const c=tri(CLOCK-T.chargeT0);const jit=(10-eff(T.pl).spn)*.012;
  T.fly={u0:UX(T.p.x,P_V),u1:clamp(T.target.u+rand(-jit,jit),.02,.98),v1:.46-c*.4,t0:CLOCK,dur:.6};setAnim(T.p,'serve');T.p.at=CLOCK-SERVE_HIT;sfx('hit');}
function trainUpdate(dt){
  const now=CLOCK;
  if(T.kind==='serve'&&!T.fly)T.p.tx=clamp(XU(T.target.u,P_V)+6,14,146);
  if(T.kind!=='multi'){const d=T.p.tx-T.p.x,stp=moveSpeed(T.pl)*dt;T.p.x+=Math.abs(d)<=stp?d:Math.sign(d)*stp;const m=Math.abs(d)>.6;if(m!==T.p.moving){T.p.moving=m;if(['idle','run'].includes(T.p.anim))setAnim(T.p,m?'run':'idle');}}
  if(T.charging)meterFill.style.width=(tri(now-T.chargeT0)*100).toFixed(1)+'%';
  if(T.state==='ready'){if(now>=T.until){T.state='go';T.start=now;T.end=now+30;sfx('go');addPop(T.pops,'GO!',80,128,'#ffd23f');}return;}
  if(T.state==='done'){if(now>=T.until)finishTraining();return;}
  if(T.kind!=='serve'){trainHud();if(now>=T.end){T.state='done';T.until=now+1.2;sfx('win');return;}}
  if(T.kind==='multi'){const el=now-T.start;
    if(now>=T.next){const lane=irand(0,2);T.balls.push({lane,t0:now,dur:Math.max(.62,1-el*.012)});T.next=now+Math.max(.42,.85-el*.014);T.coach.x=80+(lane-1)*14;setAnim(T.coach,'fh');}
    for(let i=T.balls.length-1;i>=0;i--){const b=T.balls[i];if(now>b.t0+b.dur+tWin().good){T.balls.splice(i,1);addPop(T.pops,'MISS',LANES[b.lane],P_BASE-46,'#ff5a6a');}}}
  else if(T.kind==='foot'){if(Math.abs(T.p.x-T.target.x)<6){T.score++;sfx('coin');addPop(T.pops,'+1',T.target.x,P_BASE-40,'#ffd23f');let nx;do{nx=rand(22,138);}while(Math.abs(nx-T.p.x)<46);T.target.x=nx;trainHud();}}
  else if(T.kind==='serve'&&T.fly&&now>=T.fly.t0+T.fly.dur){
    const lx=XU(T.fly.u1,T.fly.v1),ly=VY(T.fly.v1),tx=XU(T.target.u,T.target.v),ty=VY(T.target.v);const dd=Math.hypot(lx-tx,ly-ty);
    if(dd<5){T.score+=3;addPop(T.pops,'PERFECT',lx,ly-10,'#ffd23f');sfx('perfect');}else if(dd<10){T.score+=1;addPop(T.pops,'GOOD',lx,ly-10,'#4cc3ee');sfx('bounce');}else{addPop(T.pops,'MISS',lx,ly-10,'#ff5a6a');sfx('bounce');}
    T.lastLand={x:lx,y:ly,t:now};T.fly=null;T.shots++;trainHud();if(T.shots>=T.maxShots){T.state='done';T.until=now+1.2;}else newServeTarget();}
}
function trainDraw(){
  const g=ctx,now=CLOCK;g.save();const wy=Math.round(WOY);if(TB.cam&&CAM_Z<1){camWorld(g,0);camWorldBG(g,T.bg);}else{blitBG(g,T.bg,wy,0);g.translate(0,wy);}if(T.hd)drawAdBoards(g,S.city,sponsorLayout(S.city),now,null);else{drawCrowd(g,S.city,now,0,{spon:sponsorLayout(S.city)});drawLED(g,now,sponsorLayout(S.city),S.city);decoDynamic(g,S.city,now);}
  if(T.kind==='multi'){drawRigActor(g,T.coach,T.cDef,'front','far',O_FOOT);if(TB.cam)drawTableOverB(g,S.city,sponsorLayout(S.city));
    for(const x of LANES){ring(g,x,HIT_YP(),6,'rgba(255,210,63,.9)');}
    for(const b of T.balls){const p=clamp((now-b.t0)/b.dur,0,1.1);const pb=.62;const u=.5+(([.2,.5,.8][b.lane])-.5)*p;let v,h;
      if(p<pb){const q=p/pb;v=O_V+(.75-O_V)*q;h=HIT_H*(1-q)+40*q*(1-q);}else{const q=(p-pb)/(1-pb);v=.75+(P_V-.75)*q;h=HIT_H*q+36*q*(1-q);}
      const rem=b.t0+b.dur-now;if(rem<.8&&rem>-.2){const w=tWin();ring(g,LANES[b.lane],HIT_YP(),3+Math.max(0,rem)*20,Math.abs(rem)<=w.perf?'#ffd23f':Math.abs(rem)<=w.good?'#4cc3ee':'#ffffff');}
      drawBall(g,XU(u,v),VY(v),h,v>=0&&v<=1,{k:'top',s:.6},now,false,v);}}
  if(T.kind==='serve'&&T.target){const x=Math.round(XU(T.target.u,T.target.v)),y=Math.round(VY(T.target.v));g.fillStyle=Math.floor(now*4)%2?'#ffd23f':'#ff5a6a';g.fillRect(x-9,y,19,1);g.fillRect(x,y-6,1,13);ring(g,x,y,5,'#ffd23f');ring(g,x,y,10,'rgba(255,255,255,.6)');
    if(T.lastLand&&now-T.lastLand.t<1){g.fillStyle='#ffffff';g.fillRect(Math.round(T.lastLand.x)-1,Math.round(T.lastLand.y)-1,3,3);}}
  if(T.kind==='foot'&&T.target){const x=Math.round(T.target.x),y=P_BASE-22;g.fillStyle=INK;g.fillRect(x,y,1,22);g.fillStyle=Math.floor(now*4)%2?'#ffd23f':'#ff5a6a';g.fillRect(x+1,y,9,6);g.fillStyle='#ffffff';g.fillRect(x-3,y+21,7,2);}
  // 공 가림 투시 창: 공이 날아오는 동안 내 선수 85% + 공 주변 투명
  {const ob=T.hd&&T.state==='go'?trainOccBall(now):null;if(ob){const L=occLayer(g);drawRigActor(L,T.p,T.pDef,'back','near',P_FOOT);occFlush(g,L,ob.v<1.35?ob:null,null);}else drawRigActor(g,T.p,T.pDef,'back','near',P_FOOT);}
  if(T.state==='done')drawMascotAt(g,S.city,T.p.x<80?136:24,TB.cam?Math.round(P_FOOT-CAMB.hN*.35):218,now,true,1.7);
  if(T.kind==='serve'){if(T.fly){const p=clamp((now-T.fly.t0)/T.fly.dur,0,1);const v=P_V+(T.fly.v1-P_V)*p,u=T.fly.u0+(T.fly.u1-T.fly.u0)*p;drawBall(g,XU(u,v),VY(v),HIT_H*(1-p)+30*p*(1-p),true,{k:'side',s:.8,dir:1},now,false,v);}
    else if(T.state==='go')drawBall(g,T.p.x+(T.pl.hand==='L'?10:-10),TB.cam?VY(P_V):P_FOOT,HIT_H+4+Math.abs(Math.sin(now*4))*6,false,null,now,false,P_V);}
  g.save();g.setTransform(RES,0,0,RES,0,0);drawGrade(g,S.city,wy,CH);g.restore();drawPops(g,T.pops);if(T.state==='ready')bigText(g,'READY');if(T.state==='done')bigText(g,'FINISH!');g.restore();
}

/* ================= 모달 ================= */
const modal=$('#modal'),mbox=$('#mbox');let modalOnClose=null;
function showModal(html,bind,opt={}){mbox.innerHTML=html;modal.hidden=false;modal.dataset.closable=opt.closable===false?'':'1';modalOnClose=opt.onClose||null;hydrateArt(mbox);mbox.scrollTop=0;
  mbox.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeModal());if(bind)bind();const f=mbox.querySelector('button:not(:disabled)');if(f)f.focus({preventScroll:true});}
function closeModal(){modal.hidden=true;mbox.innerHTML='';const f=modalOnClose;modalOnClose=null;if(f)f();}
modal.addEventListener('click',e=>{if(e.target===modal&&modal.dataset.closable)closeModal();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden&&modal.dataset.closable)closeModal();});
function runSteps(steps){const f=steps.shift();if(f)f(()=>runSteps(steps));}
const ledgerHTML=rows=>`<div class="scroll-x"><table class="tbl"><tbody>${rows.map(([l,a])=>`<tr><td class="l">${esc(l)}</td><td class="r ${a>=0?'pos':'neg'}">${a>=0?'+':''}${won(a)}</td></tr>`).join('')}<tr class="sum"><td class="l">주간 손익</td><td class="r ${sum(rows.map(r=>r[1]))>=0?'pos':'neg'}">${won(sum(rows.map(r=>r[1])))}</td></tr></tbody></table></div>`;

/* ================= 경기 종료 ================= */
function simGame(h,a){const H=S.clubs[h],A=S.clubs[a];const hw=Math.random()<.55;const three=Math.random()<.4;const [w,l]=hw?[H,A]:[A,H];w.w++;l.l++;w.pts+=3;w.gw+=2;w.gl+=three?1:0;l.gw+=three?1:0;l.gl+=2;return `${w.name} ${three?'2-1':'2-0'} ${l.name}`;}
function weekFinance(m,w){
  const R=MODE_REW[m.mode],adv=m.mode==='adv';let att=0;
  if(m.home){att=Math.min(capacity(),Math.round(forecastAtt()*rand(.9,1.1)));S.attHist.push(att/capacity());money('ticket',ticketRev(att),`홈 관중 수입 (${fmt(att)}명)`);}
  else money('travel',-15,'원정 이동비');
  money('prize',30*(w?R.prizeW:0)+(w?0:5*R.prizeL),w?(adv?'승리 상금 (어드밴스드 ×1.6)':'승리 상금'):(adv?'참가 수당 (어드밴스드 ×0.6)':'참가 수당'));
  if(S.sponsors.length)money('sponsor',sponsorWeekly(),'스폰서 후원금');
  money('salary',-payroll(),'선수 연봉');
  if(staffCost())money('staff',-staffCost(),'스태프 급여');
  if(facMaint())money('facility',-facMaint(),'시설 유지비');
  if(S.merch.stock>0){const sold=Math.min(S.merch.stock,Math.round(S.fans*.018*(1+Math.max(0,S.streak)*.1)*(S.staff.marketer?1.25:1)*(m.home?1.3:1)));S.merch.stock-=sold;S.merch.sold+=sold;if(sold)money('merch',sold*1.5,`굿즈 ${sold}개 판매`);}
  let df=w?14*R.fans:3;if(S.staff.marketer)df*=1.3;if(m.home)df+=att*.03;df+=(S.fanMood-50)/10;df=Math.round(df);S.fans=Math.max(50,S.fans+df);
  S.fanMood=clamp(S.fanMood+(w?4:-3)+(S.ticket>12?-2:S.ticket<7?1:0),0,100);
  return {att,df};
}
function finishMatch(){
  const m=M;if(!m)return;stopPlay();Music.play(m.won?'win':'lose');
  const me=S.clubs[0],op=S.clubs[m.oi];const w=m.won;const [gw,gl]=m.games;const R=MODE_REW[m.mode];const adv=m.mode==='adv';
  me.gw+=gw;me.gl+=gl;op.gw+=gl;op.gl+=gw;if(w){me.w++;op.l++;me.pts+=3;}else{me.l++;op.w++;op.pts+=3;}
  const pl=m.pl;if(w){pl.w++;pl.sw++;}else{pl.l++;pl.sl++;}pl.lastPlayed=S.week;pl.morale=clamp(pl.morale+(w?6:-4),0,100);
  const before={...pl.stats};const g=w?.3:.15;addStat(pl,'pow',g*growMul('pow'));addStat(pl,'sta',g*growMul('sta'));addStat(pl,'men',(w?.25:.15)*growMul('men'));
  const exp=m.forfeit?0:Math.round(((w?40:25)+Math.min(20,m.perfects)+m.combos*3)*R.exp*(m.auto?.85:diffOf().r));const msgs=exp?gainExp(pl,exp):[];
  pl.cond=Math.max(10,pl.cond-(S.staff.physio?15:20));
  S.record[w?'wins':'losses']++;if(w&&adv){S.record.advWins++;S.seasonAdvWins=(S.seasonAdvWins||0)+1;}
  const fame=w?R.fame:0;S.fame+=fame;
  const others=S.sched[S.week-1].filter(p=>!p.includes(0)).map(([h,a])=>simGame(h,a));
  S._wk=[];const fin=weekFinance(m,w);const SX=sponSettleMatch(m,fin.att);const MS=checkSpMission(m,w);const wk=S._wk;S._wk=null;
  S.streak=w?Math.max(1,S.streak+1):Math.min(-1,S.streak-1);
  const notes=[];
  if(S.flags.promise){if(w){S.trust+=4;notes.push('공언한 승리 달성: 이사회 신임 +4');}else{S.trust-=6;notes.push('공언한 승리 실패: 이사회 신임 -6');}S.flags.promise=false;}
  if(S.streak<=-5&&!S.warned){S.warned=true;S.trust-=8;S.flags.boardWarn=true;}
  if(S.streak>0)S.warned=false;
  if(S.streak===5){S.trust+=4;notes.push('5연승: 이사회 신임 +4');}
  if(S.budget<0){const d=S.budget<-300?12:4;S.trust-=d;notes.push(`${S.budget<-300?'파산 위기':'예산 적자'}: 이사회 신임 -${d}`);}
  S.trust=clamp(S.trust,0,100);
  S.hist.push(sum(wk.map(x=>x[1])));
  S.results.push({week:S.week,opp:m.oi,home:m.home,won:w,games:[gw,gl],log:m.log,pid:pl.id,mode:m.mode,forfeit:!!m.forfeit});
  save();renderAll();if(msgs.length)setTimeout(()=>sfx('lvup'),300);
  const gains=['pow','sta','men'].map(k=>`${STAT_KO[k]} +${r1(pl.stats[k]-before[k]).toFixed(1)}`).join(' · ');
  showModal(`<span class="lbl">WEEK ${S.week} · ${m.home?'HOME':'AWAY'} · ${CITY[m.arena].ko} · ${adv?'ADVANCED':'BASIC'}</span>
    <div class="big ${w?'win':'lose'}">${w?'VICTORY':'DEFEAT'}</div>
    <div class="vs"><div class="col">${pfHTML(pl,uniMe(),w?'win':'sad','lg')}<span class="nm">${esc(pl.name)}</span></div><div class="x">${gw} : ${gl}</div><div class="col">${pfHTML(m.ace,m.oUni,w?'sad':'win','lg')}<span class="nm">${esc(m.ace.name)}</span></div></div>
    <div class="small muted" style="text-align:center">${m.log.map(s=>s.join('-')).join(' / ')}${m.forfeit?' (기권)':''} · PERFECT ${m.perfects} · 3구 공격 ${m.combos}</div>
    <div class="box flat small"><span class="lbl">REWARD${adv?' · ADVANCED BONUS':''}</span>
      <div>EXP +${exp}${adv?' (×1.4)':''} · 팬 ${fin.df>=0?'+':''}${fin.df}명${adv&&w?' (×1.5)':''}${fame?` · 명성 +${fame}`:''}</div><div class="muted">${esc(pl.name)} 성장: ${gains} · 컨디션 ${pl.cond}</div></div>
    ${SX.rows.length?`<div class="box flat small"><span class="lbl">SPONSOR EXPOSURE · 노출 리포트</span>
      <div class="tiny muted">시청자 ${fmt(SX.A.aud)}명 (관중+중계) × ${SX.A.mult}${SX.A.why.length?' · '+SX.A.why.join(' · '):''} · 경기 ${SX.dur}초</div>
      <div class="scroll-x"><table class="tbl"><tbody>${SX.rows.map(r=>{const P=kpiPace(r.s);const sg=kpiSig(P.pace);return `<tr><td class="l">${esc(r.s.name)} <span class="tiny muted">${SLOTS[r.s.slot].ko}${r.on?'':' · 원정 미노출'}</span></td><td class="r">+${r.e}만 뷰${r.ev?` <span class="tiny muted">(이벤트 +${r.ev})</span>`:''}</td><td class="r"><span class="pill ${sg[3]}">${Math.round(P.ach*100)}%</span></td></tr>`;}).join('')}</tbody></table></div></div>`:''}
    ${MS?`<div class="notice ${MS.ok?'':'bad'}">스폰서 미션 · ${esc(MS.sm.name)} "${esc(MS.sm.ko)}" ${MS.ok?`<span class="pos">달성 +${MS.sm.bonus}만</span>`:`미달 (${MS.v}/${MS.sm.n})`}</div>`:''}
    <span class="lbl">THIS WEEK P&amp;L</span>${ledgerHTML(wk)}
    ${notes.map(n=>`<div class="notice">${esc(n)}</div>`).join('')}
    ${msgs.map(x=>`<div class="lvup">★ ${esc(x)}</div>`).join('')}
    <div class="tiny muted">다른 경기: ${others.map(esc).join(' · ')}</div>
    <button class="btn block" data-close>${S.week>=14?'시즌 결산으로':'다음'}</button>`,null,{closable:false,onClose:()=>{Music.play('office');
      const steps=[];if(S.week<14&&!m.forfeit&&Math.random()<.4)steps.push(next=>mediaInterview(w,next));if(S.flags.boardWarn)steps.push(boardWarning);steps.push(advanceWeek);runSteps(steps);}});
}
function mediaInterview(w,next){
  const opts=w?[['겸손','"선수들이 잘해준 덕분입니다."','이사회 신임 +3, 선수 사기 +3',()=>{S.trust+=3;S.players.forEach(p=>p.morale=clamp(p.morale+3,0,100));}],
    ['도발','"다음 상대도 우리 상대가 안 됩니다."','팬 +25, 다음 상대 AI 강화',()=>{S.fans+=25;S.flags.provoke=true;}],
    ['팬 서비스','"이 승리를 팬 여러분께 바칩니다."','팬 만족도 +8, 팬 +10',()=>{S.fanMood=clamp(S.fanMood+8,0,100);S.fans+=10;}]]
   :[['책임 인정','"패배의 책임은 감독인 제게 있습니다."','이사회 신임 +2, 선수 사기 +4',()=>{S.trust+=2;S.players.forEach(p=>p.morale=clamp(p.morale+4,0,100));}],
    ['선수 지적','"선수들의 집중력이 부족했습니다."','이사회 신임 -1, 선수 사기 -8, 팬 -5',()=>{S.trust-=1;S.fans-=5;S.players.forEach(p=>p.morale=clamp(p.morale-8,0,100));}],
    ['승리 공언','"다음 경기에서 반드시 증명하겠습니다."','팬 +8 · 다음 경기 승리 시 신임 +4, 패배 시 -6',()=>{S.fans+=8;S.flags.promise=true;}]];
  showModal(`<span class="lbl">PRESS CONFERENCE</span><h2 class="h">경기 후 기자회견</h2>${sceneHTML('press',{club:CITY[S.city].en,c:uniMe().c,sp:(S.sponsors.find(x=>x.slot==='title')||S.sponsors.find(x=>x.slot==='floor')||S.sponsors[0]||{}).en||'LEAGUE',city:S.city})}
    <p class="small" style="margin:0">기자: "${w?'오늘 승리의 비결은 무엇입니까?':'오늘 패배를 어떻게 보십니까?'}"</p>
    ${opts.map((o,i)=>`<button class="pick" data-i="${i}"><div class="col"><b>${o[0]} · ${esc(o[1])}</b><span class="small muted">${o[2]}</span></div></button>`).join('')}`,()=>{
    mbox.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{opts[+b.dataset.i][3]();S.trust=clamp(S.trust,0,100);save();closeModal();});},{closable:false,onClose:next});
}
function boardWarning(next){
  S.flags.boardWarn=false;sfx('warn');save();
  showModal(`<span class="lbl">BOARD WARNING</span><h2 class="h">이사회 긴급 소집</h2>${sceneHTML('board',{city:S.city,mood:'angry'})}
    <div class="notice bad">5연패로 이사회 신임도가 8 하락함 (현재 ${S.trust}). 신임도가 0이 되면 감독 해임됨.</div>
    <p class="small muted" style="margin:0">회장: "다음 몇 경기가 감독의 거취를 결정할 걸세."</p>
    <button class="btn block" data-close>각오하겠습니다</button>`,null,{closable:false,onClose:next});
}
function advanceWeek(next){
  if(S.trust<=0){fired();return;}
  if(S.week>=14){seasonEnd();return;}
  S.week++;S.trainLeft=2;
  const moodP=S.players.some(p=>p.trait==='mood'&&p.inj===0);
  const rec=25+S.fac.med*5+(S.staff.physio?10:0)+(S.city==='gangneung'?10:0)+(moodP?5:0);
  S.players.forEach(p=>{p.cond=Math.min(100,p.cond+rec);if(p.inj>0){p.inj--;if(S.staff.medic&&Math.random()<.4)p.inj=0;}
    if(S.week-p.lastPlayed>2)p.morale=clamp(p.morale-2,0,100);if(moodP)p.morale=clamp(p.morale+2,0,100);if(p.salary<askSalary(p)*.8)p.morale=clamp(p.morale-1,0,100);});
  if(!isWindow())S.offers=[];
  if(S.week===7){refreshFA();toast('이적시장 개방 (W7~W8)');}
  if([2,7,8].includes(S.week)&&Math.random()<.5)genBid();
  if(S.week===5||S.week===9)genSponsorOffers();
  genSpMission();
  save();renderAll();
  if(Math.random()<.45)triggerEvent(next);else if(next)next();
}
function genBid(){if(S.players.length<=3)return;const p=[...S.players].sort((a,b)=>ovr(b)-ovr(a))[Math.random()<.6?0:irand(0,S.players.length-1)];
  const club=pick(S.clubs.slice(1));S.offers.push({id:Date.now()+irand(0,999),pid:p.id,club:club.name,fee:Math.round(ovr(p)**2*12+S.lv*20+rand(0,40))});toast(`${club.name}에서 ${p.name} 영입 제안`);}

/* ================= 이벤트 카드 ================= */
function triggerEvent(next){
  const city=CITY[S.city];const pool=[];const healthy=S.players.filter(p=>p.inj===0);const ace=[...S.players].sort((a,b)=>ovr(b)-ovr(a))[0];
  pool.push({t:`${city.ko} 지역 신문 인터뷰`,d:'동네 신문에서 클럽 취재를 요청함.',a:['클럽 홍보 집중 (팬 +30)',()=>{S.fans+=30;}],b:[`에이스 인터뷰 (${ace.name} EXP +30)`,()=>gainExp(ace,30)]});
  if(healthy.length>1){const p=pick(healthy);pool.push({t:'부상 위기',d:`${p.name} 선수가 훈련 중 발목을 접질림.`,a:[`즉시 치료 (-${S.staff.medic?15:30}만)`,()=>money('medical',-(S.staff.medic?15:30),'긴급 치료비')],b:['휴식 (이번 주 출전·훈련 불가)',()=>{p.inj=1;}]});}
  {const p=pick(S.players);pool.push({t:'슬럼프',d:`${p.name} 선수의 컨디션이 급격히 떨어짐 (컨디션 -25).`,pre:()=>{p.cond=Math.max(10,p.cond-25);},a:['특별 휴가 (훈련 1회 차감, 컨디션 +40)',()=>{S.trainLeft=Math.max(0,S.trainLeft-1);p.cond=Math.min(100,p.cond+40);}],b:['개인 상담 (-20만, 사기 +10, 컨디션 +15)',()=>{money('other',-20,'선수 상담');p.morale=clamp(p.morale+10,0,100);p.cond=Math.min(100,p.cond+15);}]});}
  const low=S.players.find(p=>p.morale<30);
  if(low&&S.players.length>3){const fee=Math.round(ovr(low)**2*10+30);pool.push({t:'이적 요청',d:`사기가 떨어진 ${low.name} 선수가 이적을 요청함. ${pick(S.clubs.slice(1)).name}에서 ${fee}만 제시.`,a:[`이적 허용 (+${fee}만)`,()=>{money('transfer',fee,`${low.name} 이적료`);S.players=S.players.filter(x=>x!==low);}],b:['설득 (연봉 +2만, 사기 +25)',()=>{low.salary+=2;low.morale=clamp(low.morale+25,0,100);}]});}
  if(S.sponsors.length)pool.push({t:'스폰서 홍보 행사',d:`${S.sponsors[0].name}에서 선수단의 매장 사인회 참석을 요청함.`,a:['참석 (전원 컨디션 -10, +40만)',()=>{S.players.forEach(p=>p.cond=Math.max(10,p.cond-10));money('sponsor',40,'홍보 행사 수당');}],b:['정중히 거절 (팬 만족도 -3)',()=>{S.fanMood=clamp(S.fanMood-3,0,100);}]});
  pool.push({t:`${city.ko} 시민 응원단 방문`,d:'동네 주민들이 응원 플래카드를 들고 체육관을 찾아옴.',a:['팬 서비스 (전원 컨디션 +15)',()=>S.players.forEach(p=>p.cond=Math.min(100,p.cond+15))],b:['공개 훈련 (전원 EXP +15, 팬 +15)',()=>{S.players.forEach(p=>gainExp(p,15));S.fans+=15;}]});
  if(S.streak<=-3)pool.push({t:'악성 기사',d:'"추락하는 구단" 제목의 기사가 포털 메인에 걸림.',a:['홍보 대응 (-30만, 신임 +3)',()=>{money('other',-30,'언론 대응');S.trust=clamp(S.trust+3,0,100);}],b:['무대응 (팬 만족도 -6)',()=>{S.fanMood=clamp(S.fanMood-6,0,100);}]});
  if(S.players.length<6)pool.push({t:'유망주 입단 신청',d:'근처 학교 유망주가 입단을 희망함. 재능은 입단 후 공개됨.',a:['입단 승인 (-60만, 연봉 4만)',()=>{money('transfer',-60,'유망주 계약금');const p=genPlayer({youth:true,acad:S.fac.acad});p.id=S.nextId++;p.salary=4;S.players.push(p);}],b:['직접 만들기 (-60만, 아바타 연습생)',()=>{setTimeout(()=>openAvatarEditor({title:'AVATAR · 입단 연습생',onSave:d=>{money('transfer',-60,'연습생 계약금');S.players.push(makeCustomPlayer(d,S.nextId++));save();renderAll();}}),50);}]});
  pool.push({t:'시설 고장',d:'탁구대 1대가 고장 남.',a:['즉시 수리 (-40만)',()=>money('facility',-40,'긴급 수리')],b:['그냥 진행 (이번 주 훈련 1회 축소)',()=>{S.trainLeft=Math.max(0,S.trainLeft-1);}]});
  const ev=pick(pool);if(ev.pre)ev.pre();save();renderAll();
  showModal(`<span class="lbl">EVENT · WEEK ${S.week}</span><div class="ev-card"><h2 class="h">${esc(ev.t)}</h2><p style="margin:0">${esc(ev.d)}</p></div>
    <button class="btn block" id="evA">${esc(ev.a[0])}</button><button class="btn ghost block" id="evB">${esc(ev.b[0])}</button>`,()=>{
    $('#evA').onclick=()=>{ev.a[1]();sfx('coin');save();closeModal();};$('#evB').onclick=()=>{ev.b[1]();save();closeModal();};},{closable:false,onClose:()=>{renderAll();if(next)next();}});
}

/* ================= 감독 해임 ================= */
function fired(){
  S.over=true;save();Music.play('fired');const r=S.record;
  showModal(`<span class="lbl">GAME OVER</span><h2 class="h">감독 해임</h2>${sceneHTML('fired')}
    <div class="notice bad">이사회 신임도가 0이 되어 ${esc(S.club.name)} 감독직에서 해임됨.</div>
    <div class="scroll-x"><table class="tbl"><tbody>
      <tr><td class="l">재임 기간</td><td class="r">${seaNo(S.season,S.week)}</td></tr>
      <tr><td class="l">통산 전적</td><td class="r">${r.wins}승 ${r.losses}패</td></tr>
      <tr><td class="l">리그 우승</td><td class="r">${r.titles}회</td></tr>
      <tr><td class="l">어드밴스드 승리</td><td class="r">${r.advWins}회</td></tr>
      <tr><td class="l">최종 팬 수 · 예산</td><td class="r">${fmt(S.fans)}명 · ${won(S.budget)}</td></tr></tbody></table></div>
    <button class="btn block" id="btnRestart">새 구단 창단</button>`,()=>{$('#btnRestart').onclick=()=>{clearSave();S=null;closeModal();Music.play('title');renderAll();};},{closable:false});
}

/* ================= 시즌 결산 위저드 ================= */
const ST_KO={ok:'정상',warn:'주의',bad:'경고',na:'집계 전'};
function kpis(){
  const me=S.clubs[0];const g=me.w+me.l;const wr=g?me.w/g*100:null;const att=S.attHist.length?sum(S.attHist)/S.attHist.length*100:null;
  const rev=revTotal(),ex=expTotal();const margin=rev?(rev-ex)/rev*100:null;const fg=(S.fans-S.startFans)/S.startFans*100;
  const pay=(S.fin.exp.salary||0)+(S.fin.exp.staff||0);const ratio=rev?pay/rev*100:null;const wk=Math.max(1,S.results.length)/14;
  const st=(v,ok,warn,inv)=>v===null?'na':inv?(v<=ok?'ok':v<=warn?'warn':'bad'):(v>=ok?'ok':v>=warn?'warn':'bad');
  return [{k:'승률',v:wr,t:'목표 50%',s:st(wr,50,40)},{k:'관중 점유율',v:att,t:'목표 70%',s:st(att,70,50)},{k:'영업이익률',v:margin,t:'목표 10%',s:st(margin,10,0)},
    {k:'팬 증가율',v:S.results.length?fg:null,t:'시즌 +35%',s:S.results.length?st(fg,35*wk,10*wk):'na'},{k:'연봉 비율',v:ratio,t:'매출 대비 ≤50%',s:st(ratio,50,60,true)}];
}
const kpiHTML=()=>`<div class="kpis">${kpis().map(k=>`<div class="kpi ${k.s}"><span>${k.k}</span><b>${k.v===null?'-':(k.v>0&&k.k==='팬 증가율'?'+':'')+Math.round(k.v)+'%'}</b><span>${ST_KO[k.s]} · ${k.t}</span></div>`).join('')}</div>`;
function briefing(){const K=Object.fromEntries(kpis().map(k=>[k.k,k]));const out=[];
  if(S.trust<35)out.push(['bad',`이사회 신임 ${S.trust}, 위험 구간. 시즌 목표 중 달성 가능한 항목에 집중 필요`]);
  if(K['연봉 비율'].s==='bad')out.push(['bad','연봉 비율 경고: 매출 대비 인건비 과다. 스폰서 확대 또는 고연봉 선수 정리 검토']);
  if(K['영업이익률'].s==='bad')out.push(['bad','적자 운영 중: 시설·스태프 투자 속도 조절 필요']);
  if(K['관중 점유율'].s!=='ok'&&K['관중 점유율'].s!=='na')out.push(['warn','관중 점유율 저조: 티켓가 인하 또는 마케터 고용으로 수요 확대']);
  if(K['관중 점유율'].v!==null&&K['관중 점유율'].v>=92&&S.fac.stand<3)out.push(['ok','관중석 만석 근접: 증설 시 홈경기 수입 확대 여지 큼']);
  const tired=S.players.filter(p=>p.cond<50||p.inj).length;if(tired)out.push(['warn',`컨디션 저하·부상 ${tired}명: 강훈련 자제, 물리치료 검토`]);
  const exp=S.players.filter(p=>p.contract<=1).length;if(exp)out.push(['warn',`계약 만료 예정 ${exp}명: 시즌 종료 시 재계약 협상`]);
  const lowM=S.players.filter(p=>p.morale<35).length;if(lowM)out.push(['warn',`사기 저하 ${lowM}명: 출전 기회 부여 또는 연봉 조정 필요 (이적 요청 위험)`]);
  if(!out.length)out.push(['ok','모든 지표가 안정적임. 지금처럼 이어 가면 됨']);return out.slice(0,4);}
function seasonEnd(){
  const st=standings();const rank=st.findIndex(c=>c.i===0)+1;const champ=rank===1;const me=S.clubs[0];
  if(S.merch.stock>0){money('merch',S.merch.stock*.6,'굿즈 재고 처분');S.merch.stock=0;}
  const profit=revTotal()-expTotal();
  if(champ){S.record.titles++;S.fame+=10;}
  S.record.seasons.push({season:S.season,rank,w:me.w,l:me.l,profit,fans:S.fans});
  S.lastRank=rank;save();
  const mvp=[...S.players].sort((a,b)=>b.sw-a.sw||ovr(b)-ovr(a))[0];
  if(champ)Music.play('champion');
  showModal(`<span class="lbl">SEASON ${S.season} FINAL</span><div class="big ${champ?'win':''}">${champ?'전국 제패!':rank+'위'}</div>
    ${champ?sceneHTML('champ',{team:[...S.players].sort((a,b)=>ovr(b)-ovr(a)),uni:uniMe(),city:S.city}):''}
    <div class="scroll-x"><table class="tbl"><thead><tr><th>#</th><th class="l">클럽</th><th>승</th><th>패</th><th>득실</th><th>승점</th></tr></thead><tbody>
    ${st.map((c,i)=>`<tr class="${c.i===0?'me':''}"><td class="rk">${i+1}</td><td class="l">${esc(c.name)}</td><td>${c.w}</td><td>${c.l}</td><td>${c.gw-c.gl>0?'+':''}${c.gw-c.gl}</td><td>${c.pts}</td></tr>`).join('')}</tbody></table></div>
    <span class="lbl">CLUB KPI</span>${kpiHTML()}
    <div class="row end">${cardHTML(cardInfoP(mvp,'win'),'md')}<div class="col g4"><span class="lbl">SEASON MVP</span><b>${esc(mvp.name)}</b><span class="small muted">시즌 ${mvp.sw}승 ${mvp.sl}패 · Lv${mvp.lv}</span></div></div>
    <button class="btn block" data-close>이사회 평가로</button>`,null,{closable:false,onClose:()=>runSteps([boardEval,sponsorSettle,contractStep,draftStep,newSeasonStep])});
  if(champ)S.lv=Math.min(5,S.lv+1);save();
}
function boardEval(next){
  const gs=goalStatus();let dT=0,dB=0;gs.forEach(g=>{if(g.ok){dT+=10;dB+=100;}else dT-=15;});if(gs.every(g=>!g.ok))dB=-150;
  if(S.lastRank===1)dT+=10;S.trust=clamp(S.trust+dT,0,100);if(dB)money(dB>0?'bonus':'other',dB,dB>0?'이사회 목표 보너스':'예산 삭감');save();
  Music.play('office');
  showModal(`<span class="lbl">BOARD REVIEW</span><h2 class="h">이사회 시즌 평가</h2>${sceneHTML('board',{city:S.city,mood:dT<0?'angry':''})}
    <div class="scroll-x"><table class="tbl"><thead><tr><th class="l">목표</th><th>기준</th><th>실적</th><th>결과</th></tr></thead><tbody>
    ${gs.map(g=>`<tr><td class="l">${g.ko}</td><td>${g.tgt}</td><td>${g.cur}</td><td><span class="pill ${g.ok?'good':'hot'}">${g.ok?'달성':'미달'}</span></td></tr>`).join('')}</tbody></table></div>
    <div class="notice ${dT<0?'bad':''}">이사회 신임 ${dT>=0?'+':''}${dT} → ${S.trust}${S.lastRank===1?' (우승 보너스 포함)':''} · 예산 ${dB>=0?'+':''}${won(dB)}</div>
    ${S.trust<=0?'<div class="notice bad">신임도 0: 해임 통보</div>':''}
    <button class="btn block" data-close>${S.trust<=0?'결과 확인':'다음'}</button>`,null,{closable:false,onClose:()=>{if(S.trust<=0)fired();else next();}});
}
function sponsorSettle(next){
  const avgAtt=S.attHist.length?sum(S.attHist)/S.attHist.length:0;const rows=[...kpiSeasonRows()];
  S.sponsors.forEach(s=>{if(s.cond&&!s._quit){const met=s.cond.type==='rank'?S.lastRank<=s.cond.target:s.cond.type==='adv'?(S.seasonAdvWins||0)>=s.cond.target:avgAtt>=s.cond.target;
      if(met)money('bonus',s.cond.bonus,`${s.name} 조건 보너스`);rows.push(`${esc(s.name)}: ${s.cond.ko}, ${met?`<span class="pos">달성 +${s.cond.bonus}만</span>`:'<span class="neg">미달</span>'}`);}
    if(s._quit)return;s.left--;if(s.left<=0){const R=kpiRenewal(s);if(R.drop){rows.push(`${esc(s.name)}: 계약 만료, <span class="neg">노출 실적 부족으로 재계약 거절</span>`);return;}
      const ef=Math.round(R.f*(S.lastRank<=3?1.05:1)*(S.record.titles?1.05:1)*100)/100;const nw=Math.round(s.weekly*ef);
      S.spOffers=(S.spOffers||[]).filter(o=>o.name!==s.name);S.spOffers.unshift({name:s.name,en:s.en,slot:s.slot,cond:s.cond,weekly:nw,left:SLOTS[s.slot].left,renewal:true,ef});rows.push(`${esc(s.name)}: 계약 만료, <b>재계약 제안 주 ${nw}만</b> (달성률 반영 ×${ef})`);
      if(R.up){const u=kpiUpgradeOffer(s);if(u)rows.push(`<span class="pos">${esc(u)}</span>`);}}});
  S.sponsors=S.sponsors.filter(s=>s.left>0&&!s._quit);kpiResetSeason();save();
  showModal(`<span class="lbl">SPONSOR SETTLEMENT</span><h2 class="h">스폰서 정산 · 노출 목표 대비 달성률</h2>${rows.length?rows.map(r=>`<div class="notice">${r}</div>`).join(''):'<p class="muted">정산할 스폰서 계약 없음</p>'}
    <p class="small muted" style="margin:0">달성률 130%↑ 보너스·승격 제안 · 100~130% 인상 · 60~100% 동결~소폭 인하 · 60%↓ 해지·재계약 거절 위험. 구단 탭에서 제안 수락 가능.</p><button class="btn block" data-close>다음</button>`,null,{closable:false,onClose:next});
}
function contractStep(next){
  const notes=[];
  S.players.forEach(p=>{p.age++;p.contract--;
    if(p.age>=29){const k=pick(['spd','sta']);const d=r1(rand(.2,.4));p.stats[k]=r1(Math.max(1,p.stats[k]-d));notes.push(`${p.name} (${p.age}세) ${STAT_KO[k]} -${d}`);}
    else if(p.age<=19){const k=pick(Object.keys(STAT_KO));addStat(p,k,.3);notes.push(`${p.name} (${p.age}세) 성장기 ${STAT_KO[k]} +0.3`);}});
  const expiring=S.players.filter(p=>p.contract<=0);const choice={};expiring.forEach(p=>choice[p.id]='renew');
  const render=()=>{const keep=S.players.length-Object.values(choice).filter(v=>v==='release').length;
    showModal(`<span class="lbl">CONTRACTS</span><h2 class="h">계약 만료 · 나이 변화</h2>
      ${notes.length?`<div class="small muted">${notes.map(esc).join('<br>')}</div>`:''}
      ${expiring.length?expiring.map(p=>{const ask=Math.round(askSalary(p)*(p.morale<30?1.3:1));return `<div class="item"><div class="row">${pfHTML(p,uniMe())}<div class="col g4"><b>${esc(p.name)}</b><span class="small muted">현재 ${p.salary}만/주 → 요구 ${ask}만/주${p.morale<30?' (사기 저하로 인상 요구)':''}</span></div></div>
        <div class="seg" style="--n:2"><button data-id="${p.id}" data-v="renew" aria-pressed="${choice[p.id]==='renew'}">재계약</button><button data-id="${p.id}" data-v="release" aria-pressed="${choice[p.id]==='release'}">방출</button></div></div>`;}).join(''):'<p class="muted" style="margin:0">계약 만료 선수 없음</p>'}
      ${keep<3?'<div class="notice bad">선수단은 최소 3명이 필요함</div>':''}
      <button class="btn block" id="ctOk" ${keep<3?'disabled':''}>확정</button>`,()=>{
      mbox.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{choice[b.dataset.id]=b.dataset.v;render();});
      $('#ctOk').onclick=()=>{expiring.forEach(p=>{if(choice[p.id]==='renew'){p.salary=Math.round(askSalary(p)*(p.morale<30?1.3:1));p.contract=2;p.morale=clamp(p.morale+10,0,100);}else S.players=S.players.filter(x=>x!==p);});save();closeModal();};},{closable:false,onClose:next});};
  render();
}
function draftStep(next){
  if(!S.fac.acad||S.players.length>=6){next();return;}
  const pros=[];for(let i=0;i<S.fac.acad;i++){const p=genPlayer({youth:true,acad:S.fac.acad});p.id=S.nextId++;p.salary=4;pros.push(p);}
  showModal(`<span class="lbl">YOUTH DRAFT</span><h2 class="h">유소년 아카데미 드래프트</h2><p class="small muted" style="margin:0">아카데미 Lv${S.fac.acad} 유망주. 1명 지명 가능 (연봉 4만, 계약 3시즌).</p>
    ${pros.map((p,i)=>`<button class="pick" data-i="${i}">${pfHTML(p,uniMe())}<div class="col"><b>${esc(p.name)} · ${p.age}세</b><span class="small muted">${STYLES[p.style].ko} · ${BODY[p.look.body].ko} · ${p.hand==='L'?'왼손':'오른손'} · 재능 ${p.talent}</span></div></button>`).join('')}
    <button class="btn block" id="drMk">직접 만들기 (아바타 연습생)</button><button class="btn ghost block" data-close>지명 안 함</button>`,()=>{mbox.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{S.players.push(pros[+b.dataset.i]);save();closeModal();});
      $('#drMk').onclick=()=>{modalOnClose=null;openAvatarEditor({title:'AVATAR · 드래프트 연습생',onCancel:()=>draftStep(next),onSave:d=>{S.players.push(makeCustomPlayer(d,S.nextId++));save();next();}});};},{closable:false,onClose:next});
}
function newSeasonStep(){
  S.season++;S.week=1;S.trainLeft=2;S.results=[];S.fin={inc:{},exp:{}};S.hist=[];S.attHist=[];S.startFans=S.fans;S.seasonAdvWins=0;S.streak=0;S.warned=false;S.offers=[];
  S.clubs=S.clubs.map(c=>({...c,w:0,l:0,gw:0,gl:0,pts:0}));S.sched=makeSchedule();
  S.players.forEach(p=>{p.base={...p.stats};p.sw=0;p.sl=0;p.cond=100;p.inj=0;p.lastPlayed=0;});
  S.goals=genGoals();refreshFA();genSponsorOffers();S.tab='home';save();renderAll();
  const g=S.goals;
  showModal(`<span class="lbl">SEASON ${S.season}</span><h2 class="h">새 시즌 이사회 목표</h2>${sceneHTML('board',{city:S.city})}
    <div class="scroll-x"><table class="tbl"><tbody><tr><td class="l">리그 순위</td><td class="r">${g.rank}위 이내</td></tr><tr><td class="l">시즌 손익</td><td class="r">${won(g.profit)} 이상</td></tr><tr><td class="l">팬 수</td><td class="r">${fmt(g.fans)}명</td></tr></tbody></table></div>
    <p class="small muted" style="margin:0">${S.lv?`상대 구단 전력 강화 단계 ${S.lv}. `:''}이적시장은 1~2주차에 열림.</p>
    <button class="btn block" data-close>시즌 시작</button>`,null,{closable:false});
}

/* ================= 훈련 결과 ================= */
function finishTraining(){
  const t=T;stopPlay();Music.play('office');
  const def=TRAINS[t.kind],it=INTENS[t.intensity];const trait=t.pl.trait==='hard'?1.3:t.pl.trait==='nervy'?1.15:1;const ratio=clamp(t.score/def.norm,.2,1);
  const ageMul=t.pl.age<=19?1.15:t.pl.age>=29?.85:1;const gain=ratio*.8*it.mul*trait*ageMul*growMul(def.stat);
  const before=t.pl.stats[def.stat];addStat(t.pl,def.stat,gain);const msgs=gainExp(t.pl,(12+ratio*18)*it.mul);t.pl.cond=Math.max(10,t.pl.cond-it.cond);
  const injP=it.inj*(S.staff.physio?.5:1)*(1-S.fac.med*.2);let injured=false;if(Math.random()<injP){t.pl.inj=1;injured=true;}
  S.trainLeft=Math.max(0,S.trainLeft-1);save();renderAll();if(msgs.length)sfx('lvup');const after=t.pl.stats[def.stat];
  showModal(`<span class="lbl">TRAINING RESULT</span><h2 class="h">${def.name} · 강도 ${it.ko}</h2>
    <div class="row end">${pfHTML(t.pl,uniMe(),ratio>.7?'win':'normal','lg')}<div class="col g4">
      <div class="big" style="text-align:left">${t.score}<span class="small muted" style="font-family:var(--f-body)"> 점</span></div>
      <div><b>${STAT_KO[def.stat]}</b> ${before.toFixed(1)} → <b class="pos">${after.toFixed(1)}</b> ${after>=capOf(t.pl)?'<span class="pill hot">재능 한계</span>':`<span class="pill good">+${r1(after-before).toFixed(1)}</span>`}</div>
      <div class="small muted">컨디션 -${it.cond} → ${t.pl.cond}${S.fac.train?` · 훈련장 +${S.fac.train*15}%`:''}${S.staff.coach?' · 수석코치 ×1.2':''}</div></div></div>
    ${injured?'<div class="notice bad">강훈련 중 부상 발생: 이번 주 출전·훈련 불가</div>':''}${msgs.map(m=>`<div class="lvup">★ ${esc(m)}</div>`).join('')}
    <button class="btn block" data-close>확인</button>`);
}

/* ================= 경영 액션 ================= */
function signFA(id){const p=S.fa.find(x=>x.id===id);if(!p||!isWindow()||S.players.length>=6||S.budget<p.fee||S.fame<p.needFame)return;
  money('transfer',-p.fee,`${p.name} 영입 계약금`);p.contract=2;p.morale=75;delete p.fee;delete p.needFame;S.players.push(p);S.fa=S.fa.filter(x=>x!==p);sfx('coin');toast(`${p.name} 영입 완료`);save();renderAll();}
function releasePlayer(id){const p=S.players.find(x=>x.id===id);if(!p||S.players.length<=3)return;money('transfer',-p.salary*2,`${p.name} 방출 위약금`);S.players=S.players.filter(x=>x!==p);toast(`${p.name} 방출`);save();renderAll();}
function answerBid(oid,ok){const o=S.offers.find(x=>x.id===oid);if(!o)return;const p=S.players.find(x=>x.id===o.pid);S.offers=S.offers.filter(x=>x!==o);
  if(ok&&p&&S.players.length>3){money('transfer',o.fee,`${p.name} 이적료`);S.players=S.players.filter(x=>x!==p);sfx('coin');toast(`${p.name} → ${o.club} 이적`);}else if(p&&p.morale<40)p.morale=clamp(p.morale-10,0,100);save();renderAll();}
function hireStaff(k){const s=STAFF[k];if(S.staff[k]||S.budget<s.salary*2)return;money('staff',-s.salary*2,`${s.ko} 계약금`);S.staff[k]=true;if(k==='marketer')genSponsorOffers();sfx('coin');save();renderAll();}
function fireStaff(k){const s=STAFF[k];if(!S.staff[k])return;money('staff',-s.salary*2,`${s.ko} 해지 위약금`);S.staff[k]=false;save();renderAll();}
function upgradeFac(k){const lv=S.fac[k];if(lv>=3)return;const c=FAC_COST[lv];if(S.budget<c)return;money('facility',-c,`${FAC[k].ko} Lv${lv+1} 투자`);S.fac[k]++;arenaCache.clear();sfx('coin');save();renderAll();}
function acceptSponsor(i){const o=S.spOffers[i];if(!o||slotUsed(o.slot)>=SLOTS[o.slot].cap)return;const c={...o};delete c.renewal;delete c.ef;delete c.upgrade;c.kpi=null;kpiInit(c);S.sponsors.push(c);S.spOffers.splice(i,1);arenaCache.clear();sfx('coin');toast(`${o.name}: ${SLOTS[o.slot].ko} 계약 · 경기장에 즉시 반영`);save();renderAll();}
function dropSponsor(i){const s=S.sponsors[i];if(!s)return;money('other',-s.weekly*3,`${s.name} 중도 해지 위약금`);S.sponsors.splice(i,1);arenaCache.clear();save();renderAll();}
function produceMerch(n){const c=n*.5;if(S.budget<c)return;money('merch',-c,`굿즈 ${n}개 생산`);S.merch.stock+=n;sfx('coin');save();renderAll();}
function setTicket(v){S.ticket=clamp(v,5,20);save();renderClub();}
function healPlayer(id){const p=S.players.find(x=>x.id===id);const c=S.staff.medic?15:30;if(!p||S.budget<c)return;money('medical',-c,`${p.name} 물리치료`);p.cond=Math.min(100,p.cond+40);p.inj=0;sfx('coin');save();renderAll();}
function spendPoint(id,k){const p=S.players.find(x=>x.id===id);if(!p||p.pts<=0||p.stats[k]>=capOf(p))return;p.pts--;addStat(p,k,.5);sfx('hit');save();const y=$('#main').scrollTop;renderSquad();$('#main').scrollTop=y;}

/* ================= 스폰서 노출량 · 목표 대비 달성률(KPI) · 재계약 · 미션 =================
   노출량(만 뷰) = Σ(슬롯 가중치 × 화면 노출 시간) × √(시청자/600) × 이벤트 배수 ÷ 20
   상시: 코트 LED ×2(동시 노출 패널 수에 따라 1/√n 분할) · 펜스 리본 ×1(분할) · 바닥 ×1.5 · 유니폼 ×1.5 · 타이틀 ×3
   이벤트: 전광판 광고 ×3(득점 후 2.2초) · 필살기 컷인 PPL ×5 */
const SLOT_W={led:2,banner:1,floor:1.5,kit:1.5,title:3};
const SLOT_HOME={led:1,banner:1,floor:1,kit:0,title:0};
const KIND_W={jumbo:3,ppl:5};
const SLOT_TGT={led:40,banner:45,floor:150,kit:200,title:520};
const KPI_SIG=[[1.3,'great','초과','gold'],[1,'good','달성','good'],[.6,'warn','주의','warn'],[0,'bad','경보','hot']];
const kpiSig=a=>KPI_SIG.find(x=>a>=x[0]);
function kpiInit(s){if(!s.kpi){const w=S?S.week:1;s.kpi={target:Math.round(SLOT_TGT[s.slot]*clamp((15-w)/14,.2,1)),exp:0,log:[],startW:w};}if(!s.kpi.startW)s.kpi.startW=1;return s.kpi;}
// 현재까지 기대 노출량 대비 진척률 (경기 소화 비율 기준)
function kpiPace(s){const k=kpiInit(s);const span=Math.max(1,15-k.startW);const done=clamp((S.week-k.startW)+(S.results.some(r=>r.week===S.week)?1:0),0,span);const exp=k.target*done/span;return {k,ach:k.exp/Math.max(1,k.target),pace:done?k.exp/Math.max(.1,exp):1,done,span};}
const kpiFactor=a=>a>=1.3?1.3:a>=1?1.1+(a-1)*.667:a>=.6?.9+(a-.6)*.25:.7;
function sponPPL(){if(!S)return null;for(const sl of ['title','kit','floor','banner','led']){const s=S.sponsors.find(x=>x.slot===sl);if(s)return s.en;}return null;}
function sponExpose(en,kind,sec){if(!M||!en||!S)return;if(!S.sponsors.some(s=>s.en===en))return;M.expo=M.expo||{};M.expo[en]=(M.expo[en]||0)+(KIND_W[kind]||1)*sec;}
function audienceOf(m,att){const aud=(m.home?att:forecastAtt()*.6)+S.fans*.5;let mult=1;const why=[];
  if(S.week>=13){mult*=1.5;why.push('시즌 막판 ×1.5');}
  if(Object.keys(m.cutDone||{}).some(k=>k[0]==='d')){mult*=1.2;why.push('듀스 명승부 ×1.2');}
  const op=S.clubs[m.oi],me=S.clubs[0];if(op&&op.pts>me.pts){mult*=1.25;why.push('강팀 상대 언더독 ×1.25');}
  if(m.mode==='adv'){mult*=1.15;why.push('어드밴스드 중계 ×1.15');}
  return {f:Math.sqrt(Math.max(50,aud)/600)*mult,aud:Math.round(aud),mult:Math.round(mult*100)/100,why};}
function sponSettleMatch(m,att){
  const dur=clamp((m.tEnd||CLOCK)-(m.t0||0),20,900);const A=audienceOf(m,att);const rows=[];const cnt=sl=>Math.max(1,S.sponsors.filter(x=>x.slot===sl).length);
  for(const s of S.sponsors){const k=kpiInit(s);const on=!SLOT_HOME[s.slot]||m.home;const ws=on?dur/(s.slot==='led'||s.slot==='banner'?Math.sqrt(cnt(s.slot)):1)*SLOT_W[s.slot]:0;
    const extra=(m.expo&&m.expo[s.en])||0;const e=Math.round((ws+extra)*A.f/20*10)/10;k.exp=Math.round((k.exp+e)*10)/10;k.log.push(e);if(k.log.length>14)k.log.shift();rows.push({s,e,ev:Math.round(extra*A.f/20*10)/10,on});}
  return {rows,A,dur:Math.round(dur)};}
// 시즌 종료 정산: 달성률로 보너스 · 경고 · 해지 · 재계약 금액 결정
function kpiSeasonRows(){const out=[];
  for(const s of S.sponsors){const k=kpiInit(s);const a=k.exp/Math.max(1,k.target);const sg=kpiSig(a);s._ach=a;
    out.push(`${esc(s.name)} · ${SLOTS[s.slot].ko}: 노출 ${k.exp}/${k.target}만 뷰 (<b>${Math.round(a*100)}%</b>) <span class="pill ${sg[3]}">${sg[2]}</span>`);
    if(s.left>1){if(a>=1.3){money('bonus',s.weekly*2,`${s.name} 노출 초과 보너스`);out.push(`→ 목표 130% 초과: <span class="pos">보너스 +${s.weekly*2}만</span>`);}
      else if(a<.6){if(Math.random()<.35){s.left=0;s._quit=true;out.push(`→ <span class="neg">노출 부족으로 계약 해지 통보</span>`);}else out.push('→ <span class="neg">노출 부족 경고 · 다음 시즌 미달 시 해지 위험</span>');}}}
  return out;}
function kpiRenewal(s){const a=s._ach??1;return {f:kpiFactor(a),drop:a<.6&&Math.random()<.5,up:a>=1.3};}
function kpiResetSeason(){for(const s of S.sponsors){s.kpi={target:SLOT_TGT[s.slot],exp:0,log:[],startW:1};delete s._ach;}}
// 상위 슬롯 승격 제안 (달성률 130% 이상)
function kpiUpgradeOffer(s){const i=SLOT_ORDER.indexOf(s.slot);for(let j=i+1;j<SLOT_ORDER.length;j++){const sl=SLOT_ORDER[j];if(slotUsed(sl)>=SLOTS[sl].cap)continue;const pool=SPONSOR_POOL[sl].filter(x=>!S.sponsors.some(y=>y.name===x[0])&&!(S.spOffers||[]).some(o=>o.name===x[0]));if(!pool.length)continue;
  const [name,en]=pick(pool);const D=SLOTS[sl];S.spOffers.unshift({name,en,slot:sl,weekly:D.max,left:D.left,cond:null,upgrade:true});return `${name}(${D.ko}) 승격 제안 도착: 노출 실적 인정`;}return null;}
/* ----- 주간 스폰서 미션 ----- */
const SP_MISSIONS=[{type:'special',n:1,ko:'필살기 1회 이상 발동'},{type:'rally',n:3,ko:'8구 이상 랠리 3회'},{type:'perfect',n:6,ko:'PERFECT 판정 6회'},{type:'win',n:1,ko:'승리'}];
function genSpMission(){S.spMission=null;if(!S.sponsors.length||Math.random()<.45)return;const s=pick(S.sponsors);const m=pick(SP_MISSIONS);S.spMission={...m,name:s.name,en:s.en,bonus:Math.round(15+s.weekly*1.5),week:S.week};}
function checkSpMission(m,w){const sm=S.spMission;if(!sm||sm.week!==S.week||m.forfeit)return null;const v=sm.type==='special'?(m.specials||0):sm.type==='rally'?(m.longRallies||0):sm.type==='perfect'?m.perfects:(w?1:0);
  const ok=v>=sm.n;if(ok){money('bonus',sm.bonus,`${sm.name} 미션 보너스`);const s=S.sponsors.find(x=>x.en===sm.en);if(s){kpiInit(s).exp=Math.round((s.kpi.exp+3)*10)/10;}}S.spMission=null;return {sm,ok,v};}
/* ----- UI 조각 ----- */
function sparkHTML(log){if(!log||!log.length)return '<span class="tiny muted">기록 없음</span>';const mx=Math.max(...log,1);return `<span class="spark" aria-label="주차별 노출량">${log.map(v=>`<i style="height:${Math.max(8,Math.round(v/mx*100))}%"></i>`).join('')}</span>`;}
function kpiRowHTML(s){const P=kpiPace(s);const sg=kpiSig(P.pace);const pct=Math.round(P.ach*100);const exp=P.k.exp;
  const proj=P.done?P.k.exp/(P.done/P.span)/Math.max(1,P.k.target):1;const ren=s.left<=1?`<span class="tiny">재계약 예상 주 <b>${Math.round(s.weekly*kpiFactor(proj))}만</b></span>`:'';
  return `<div class="kpi"><div class="row sb"><span class="tiny"><b>${exp}</b> / ${P.k.target}만 뷰 · 시즌 ${pct}%</span><span class="pill ${sg[3]}">${sg[2]} · 페이스 ${Math.round(P.pace*100)}%</span></div>
    <div class="bar ${sg[1]==='bad'?'bad':sg[1]==='warn'?'warn':'good'}"><i style="width:${Math.min(100,pct)}%"></i><b class="tick" style="left:${Math.round(P.done/P.span*100)}%"></b></div>
    <div class="row sb">${sparkHTML(P.k.log)}${ren}</div></div>`;}

/* ================= v12 외부 에셋 목록 =================
   · 게임 파일과 같은 위치의 img/ · aud/ 폴더에서 불러옴 (단일 HTML 16MB 한계 해소)
   · 새 원화·영상·음악이 오면 이 목록과 폴더에 추가 → 없으면 자동으로 도트 엔진·코드 음악으로 대체 */
const ASSET_BASE='';
const ART_MAN={
  // 캐릭터 ID → 에이스 이름 · 보유 원화 (card 전신 · front/back 인게임 기준 · portrait 초상 · cutin 컷인)
  ids:{hangang:'한강빈',mapado:'마파도',yoonbi:'윤비행',neunggeum:'능금아',jeongmil:'정밀한',baekcut:'백커트 옹',padoyeon:'파도연',gobaram:'고바람'},
  have:['card','front','back','portrait','cutin'],
  // 영상에서 뽑은 프레임 시퀀스 (장면별 · fps · 장수)
  // 장면 프레임 묶음 (한 장에 8열 · 프레임 크기)
  seqSheet:{"hangang":{"n":64,"fw":248,"fh":440,"cols":8},"mapado":{"n":64,"fw":248,"fh":440,"cols":8},"baekcut":{"n":64,"fw":248,"fh":440,"cols":8},"padoyeon":{"n":64,"fw":248,"fh":440,"cols":8},"jeongmil":{"n":64,"fw":248,"fh":440,"cols":8},"neunggeum":{"n":64,"fw":248,"fh":440,"cols":8},"yoonbi":{"n":64,"fw":248,"fh":440,"cols":8},"gobaram":{"n":64,"fw":248,"fh":440,"cols":8}},
  seq:{"hangang":{"special":{"fps":8,"file":"scene","from":0,"to":28},"win":{"fps":8,"file":"scene","from":28,"to":44},"lose":{"fps":8,"file":"scene","from":44,"to":64}},"mapado":{"special":{"fps":8,"file":"scene","from":0,"to":28},"win":{"fps":8,"file":"scene","from":28,"to":44},"lose":{"fps":8,"file":"scene","from":44,"to":64}},"baekcut":{"special":{"fps":8,"file":"scene","from":0,"to":28},"win":{"fps":8,"file":"scene","from":28,"to":44},"lose":{"fps":8,"file":"scene","from":44,"to":64}},"padoyeon":{"special":{"fps":8,"file":"scene","from":4,"to":28},"win":{"fps":8,"file":"scene","from":28,"to":44},"lose":{"fps":8,"file":"scene","from":44,"to":64}},"jeongmil":{"special":{"fps":8,"file":"scene","from":0,"to":28},"win":{"fps":8,"file":"scene","from":28,"to":44},"lose":{"fps":8,"file":"scene","from":44,"to":64}},"neunggeum":{"special":{"fps":8,"file":"scene","from":0,"to":28},"win":{"fps":8,"file":"scene","from":28,"to":44},"lose":{"fps":8,"file":"scene","from":44,"to":64}},"yoonbi":{"special":{"fps":8,"file":"scene","from":0,"to":21},"win":{"fps":8,"file":"scene","from":21,"to":37},"lose":{"fps":8,"file":"scene","from":38,"to":64}},"gobaram":{"special":{"fps":8,"file":"scene","from":0,"to":32},"win":{"fps":8,"file":"scene","from":32,"to":50},"lose":{"fps":8,"file":"scene","from":51,"to":64}}},
  // 인게임 동작 영상 시트 (10초 · 10fps · 구간: 대기 0-10 · 포핸드 10-20 · 백핸드 20-30 · 블록 30-40 · 스매시 40-55 · 커트 55-65 · 서브 65-80 · 오른쪽 스텝 80-90 · 왼쪽 스텝 90-100)
  mot:{"hangang":{"front":{"n":100,"fps":10,"cols":10,"fw":198,"fh":354,"ref":330.0,"foot":348.8,"cx":102.4,"per":50},"back":{"n":100,"fps":10,"cols":10,"fw":272,"fh":509,"ref":450.0,"foot":506.0,"cx":138.2,"per":50}},"mapado":{"front":{"n":100,"fps":10,"cols":10,"fw":199,"fh":350,"ref":330.0,"foot":348.4,"cx":100.1,"per":50},"back":{"n":100,"fps":10,"cols":10,"fw":296,"fh":510,"ref":450.0,"foot":508.1,"cx":149.4,"per":50}},"baekcut":{"front":{"n":100,"fps":10,"cols":10,"fw":200,"fh":361,"ref":330.0,"foot":359.1,"cx":102.2,"per":50},"back":{"n":100,"fps":10,"cols":10,"fw":300,"fh":529,"ref":450.0,"foot":527.5,"cx":155.8,"per":50}},"padoyeon":{"front":{"n":100,"fps":10,"cols":10,"fw":201,"fh":352,"ref":330.0,"foot":350.6,"cx":100.2,"per":50},"back":{"n":100,"fps":10,"cols":10,"fw":266,"fh":471,"ref":450.0,"foot":470.0,"cx":133.9,"per":50}},"neunggeum":{"front":{"n":100,"fps":10,"cols":10,"fw":230,"fh":406,"ref":330.0,"foot":398.9,"cx":114.7,"per":50},"back":{"n":100,"fps":10,"cols":10,"fw":302,"fh":524,"ref":450.0,"foot":518.7,"cx":158.3,"per":50}},"jeongmil":{"front":{"n":100,"fps":10,"cols":10,"fw":192,"fh":347,"ref":330.0,"foot":341.6,"cx":99.5,"per":50},"back":{"n":100,"fps":10,"cols":10,"fw":267,"fh":476,"ref":450.0,"foot":470.2,"cx":137.2,"per":50,"seg":{"stepR":[0,10,"pp"],"stepL":[0,10,"pp"]}}},"yoonbi":{"front":{"n":100,"fps":10,"cols":10,"fw":196,"fh":334,"ref":330.0,"foot":332.1,"cx":97.4,"per":50},"back":{"n":100,"fps":10,"cols":10,"fw":265,"fh":469,"ref":450.0,"foot":462.7,"cx":135.9,"per":50,"seg":{"stepR":[0,10,"pp"],"stepL":[0,10,"pp"]}}},"gobaram":{"front":{"n":100,"fps":10,"cols":10,"fw":198,"fh":350,"ref":330.0,"foot":342.3,"cx":95.8,"per":50},"back":{"n":100,"fps":10,"cols":10,"fw":256,"fh":452,"ref":450.0,"foot":451.0,"cx":126.9,"per":50,"seg":{"stepR":[0,10,"pp"],"stepL":[0,10,"pp"]}}}},
  // 생성 경기장 (탁구대 위치 보정 완료 · 월드 좌표 160×446 · 4배) · yF/hwF/k = 탁구대 원근
  arena:{"seoul":{"yF":118.3,"hwF":31.3,"k":1.726,"fx":80.0,"ads":[{"q":[[26.52,94.95],[51.81,94.95],[51.86,103.63],[26.62,103.68]],"side":false},{"q":[[53.01,94.95],[78.29,94.95],[78.29,103.58],[53.06,103.63]],"side":false},{"q":[[80.5,94.95],[105.59,94.95],[105.59,103.58],[80.5,103.58]],"side":false},{"q":[[106.79,94.95],[131.87,94.95],[131.87,103.58],[106.79,103.58]],"side":false}]},"busan":{"yF":120.0,"hwF":35.6,"k":1.43,"fx":79.9,"ads":[{"q":[[18.75,86.34],[47.17,86.34],[47.29,98.31],[19.0,98.18]],"side":false},{"q":[[49.91,86.34],[78.57,86.34],[78.57,98.18],[50.03,98.18]],"side":false},{"q":[[81.31,86.34],[109.85,86.34],[109.73,98.18],[81.44,98.31]],"side":false},{"q":[[112.72,86.34],[141.13,86.34],[140.88,98.18],[112.72,98.31]],"side":false},{"q":[[3.18,95.19],[13.77,88.09],[14.52,99.68],[4.05,108.78]],"side":true},{"q":[[146.12,88.21],[156.09,94.07],[155.96,108.9],[148.98,104.04]],"side":true}]},"incheon":{"yF":121.9,"hwF":29.6,"k":1.649,"fx":80.0,"ads":[{"q":[[29.65,94.75],[53.57,94.75],[53.57,104.04],[29.76,104.04]],"side":false},{"q":[[55.39,94.75],[79.2,94.75],[79.2,104.04],[55.39,104.04]],"side":false},{"q":[[81.02,94.86],[104.73,94.86],[104.73,104.04],[81.02,104.04]],"side":false},{"q":[[106.65,94.86],[130.36,94.86],[130.36,104.04],[106.65,104.04]],"side":false},{"q":[[12.67,105.64],[26.87,96.57],[26.87,105.11],[12.67,114.61]],"side":true},{"q":[[133.24,96.46],[147.23,105.43],[147.45,114.61],[133.46,105.32]],"side":true}]},"daegu":{"yF":133.5,"hwF":31.0,"k":1.799,"fx":79.7,"ads":[{"q":[[31.99,109.31],[61.34,109.31],[61.34,119.55],[31.9,119.55]],"side":false},{"q":[[63.36,109.31],[96.37,109.31],[96.37,119.55],[63.36,119.55]],"side":false},{"q":[[98.47,109.31],[127.64,109.31],[127.74,119.55],[98.47,119.55]],"side":false},{"q":[[13.24,114.25],[27.88,109.95],[28.06,120.65],[13.43,128.42]],"side":true},{"q":[[131.76,109.86],[146.21,114.16],[146.02,128.24],[131.67,120.65]],"side":true}]},"daejeon":{"yF":111.0,"hwF":30.6,"k":1.96,"fx":80.1,"ads":[{"q":[[0.79,75.41],[17.18,75.51],[17.28,90.04],[0.79,90.25]],"side":false},{"q":[[19.76,75.51],[58.2,75.61],[58.31,90.04],[19.76,90.15]],"side":false},{"q":[[60.99,75.51],[98.92,75.51],[99.02,90.04],[61.09,90.25]],"side":false},{"q":[[101.5,75.51],[140.15,75.41],[140.25,90.15],[101.5,90.25]],"side":false},{"q":[[142.73,75.51],[159.01,75.41],[159.01,90.25],[142.83,90.25]],"side":false}]},"gwangju":{"yF":136.7,"hwF":30.5,"k":1.863,"fx":79.9,"ads":[{"q":[[24.93,113.79],[59.56,113.79],[59.56,126.51],[24.93,126.51]],"side":false},{"q":[[62.29,113.79],[97.6,113.79],[97.6,126.51],[62.29,126.51]],"side":false},{"q":[[100.44,113.79],[135.07,113.68],[135.07,126.39],[100.44,126.51]],"side":false},{"q":[[8.01,121.85],[22.21,114.92],[22.21,127.19],[7.9,136.72]],"side":true},{"q":[[137.68,114.81],[151.99,121.96],[151.99,136.72],[138.25,127.64]],"side":true}]},"gangneung":{"yF":125.0,"hwF":33.5,"k":1.538,"fx":80.0,"ads":[{"q":[[19.39,99.88],[58.26,99.88],[58.05,112.48],[19.71,112.59]],"side":false},{"q":[[60.61,99.88],[99.49,99.88],[99.27,112.48],[60.93,112.59]],"side":false},{"q":[[101.84,99.88],[140.71,99.88],[140.5,112.48],[102.16,112.59]],"side":false}]},"jeju":{"yF":109.4,"hwF":39.1,"k":1.318,"fx":79.9,"ads":[{"q":[[3.96,65.24],[51.37,65.24],[51.74,82.02],[4.5,82.02]],"side":false},{"q":[[55.56,65.24],[105.17,65.24],[104.98,82.02],[55.75,82.02]],"side":false},{"q":[[109.36,65.06],[157.5,65.06],[156.95,82.02],[109.36,82.02]],"side":false},{"q":[[177.74,84.02],[192.15,96.06],[196.34,119.22],[189.6,119.22]],"side":true}]}},
  // B안 경기장 배경 (관중석 · 벽만 · arena_{k}_bg): 받은 경기장 이름을 추가하면 자동 전환 ('training' = 훈련장)
  bgB:['seoul','busan','incheon','daegu','daejeon','gwangju','gangneung','jeju','training'],
  bgFit:{seoul:{base:.43,stand:.38},busan:{base:.41,stand:.37},incheon:{base:.495,stand:.46},daegu:{base:.445,stand:.41},daejeon:{base:.44,stand:.38},gwangju:{base:.52,stand:.47},gangneung:{base:.555,stand:.49},jeju:{base:.495,stand:.45},training:{base:.37,stand:.30}},
  // 일반 선수 · 연습생 원화 풀 (gen_{성별}_{체형}_01 → img/pool/{성별}_{체형}_{front|back|portrait}.webp)
  pool:['f_average','f_big','f_elder','f_kid','f_muscular','f_slim','m_average','m_big','m_elder','m_kid','m_muscular','m_slim'],
  // v18: 풀 선수 뒷모습 라켓 팔 분리 마스크(img/pool/{key}_back_arm.webp) · 어깨 회전축 [x,y] (그림 비율)
  poolArm:{"f_average": [0.5457, 0.226], "f_big": [0.7004, 0.226], "f_elder": [0.489, 0.226], "f_kid": [0.5915, 0.2614], "f_slim": [0.6199, 0.2233], "m_average": [0.5866, 0.2142, 0.3], "m_elder": [0.5707, 0.1978, 0.3], "m_kid": [0.5739, 0.2633], "m_muscular": [0.707, 0.1969, 0.3], "m_slim": [0.5641, 0.2196]},
  // 스태프 초상 (img/staff/{k}.webp) · coach_full = 연습 상대 전신
  staff:['analyst','chairman','coach','scout','sponsor','trainer'],
  // 오프닝 영상 (img/../vid/opening.mp4 · 로고는 게임이 찍어 넣음)
  op:{src:'vid/opening.mp4',logoAt:53.1,dur:59},
  // 이벤트 장면 배경 (scene_press 등 · 받으면 이름 추가)
  scene:['press','board','fired','champ'],
  mascot:['seoul','busan','incheon','daegu','daejeon','gwangju','gangneung','jeju'],
  vfx:['impact','shockwave','spin_top','spin_back','spin_side','perfect','sweat'],
  ui:['title_bg','arena_bg','logo','bg_home','bg_club','bg_squad','bg_market','bg_league','trophy'],
  aud:['bgm_title','bgm_office','bgm_match','bgm_clutch','bgm_market','bgm_champion','jingle_special','jingle_win','jingle_lose',
       'bgm_team_seoul','bgm_team_busan','bgm_team_incheon','bgm_team_daegu','bgm_team_daejeon','bgm_team_gwangju','bgm_team_gangneung','bgm_team_jeju']};
const assetURL=p=>ASSET_BASE+p;

/* ================= 아트 팩: 외부 원화 · 스프라이트 시트 교체 + 원화 제작 프롬프트 =================
   · 선수별 슬롯: card(선수 카드) · special(필살기) · win(승리) · lose(위기) · sheet(동작 스프라이트 시트)
   · 저장: 이 기기 IndexedDB (용량 큼) · 원화가 있으면 도트 엔진 대신 사용
   · 스프라이트 시트 규격: 6열 × 10행 (idle · run · forehand · backhand · chop · block · smash · serve · win · lose), 투명 배경, 발끝을 칸 바닥에 맞춤 */
const ART={map:new Map(),ver:0,pix:false,ok:false,bi:true,ig:true};
try{ART.pix=localStorage.getItem('pm.art.pix')==='1';ART.bi=localStorage.getItem('pm.art.bi')!=='0';ART.ig=localStorage.getItem('pm.art.ig')!=='0';}catch(e){}
/* 내장 원화 (img/ 폴더 → Image) · 사용자 업로드 원화가 있으면 그쪽이 우선 */
const ART_BI={ready:false,ace:{},bg:{},byId:{}};
function artBILoad(){if(typeof ART_MAN==='undefined')return;const ps=[];const mk=src=>{const im=new Image();ps.push(new Promise(r=>{im.onload=r;im.onerror=r;}));im.decoding='async';im.src=assetURL(src);return im;};
  for(const [id,name] of Object.entries(ART_MAN.ids)){const A={id,name,seq:{}};for(const k of ART_MAN.have)A[k]=mk(`img/char/${id}_${k}.webp`);
    A.seqDef=(ART_MAN.seq||{})[id]||{};A.motDef=(ART_MAN.mot||{})[id]||{};A.mot={};
    ART_BI.ace['ace:'+name]=A;ART_BI.byId[id]=A;}
  for(const k of ART_MAN.ui||[]){const im=mk(`img/ui/${k}.webp`);ART_BI.bg[k.replace(/_bg$/,'')]=im;}
  // 경기장 · 마스코트 · 이펙트: 첫 화면을 막지 않도록 따로 불러옴 (준비되면 경기에서 사용)
  const lazy=src=>{const im=new Image();im.decoding='async';im.src=assetURL(src);return im;};
  const BGB=ART_MAN.bgB||[];ART_BI.arena={};for(const k of Object.keys(ART_MAN.arena||{}))ART_BI.arena[k]={play:lazy(`img/arena/${k}_play.webp`),vs:lazy(`img/arena/${k}_vs.webp`),p:ART_MAN.arena[k],bg:BGB.includes(k)?lazy(`img/arena/${k}_bg.webp`):null};
  if(BGB.includes('training'))ART_BI.trainBG=lazy('img/arena/training_bg.webp');
  ART_BI.masc={};for(const k of ART_MAN.mascot||[])ART_BI.masc[k]=lazy(`img/masc/${k}.webp`);
  // 스태프 초상 · 연습 상대(수석코치 전신)
  ART_BI.staff={};for(const k of ART_MAN.staff||[])ART_BI.staff[k]=lazy(`img/staff/${k}.webp`);
  if((ART_MAN.staff||[]).includes('coach')){const cf=lazy('img/staff/coach_full.webp');ART_BI.ace['staff:coach']={id:'coach',name:'김지도',card:cf,front:cf,back:cf,portrait:ART_BI.staff.coach,seq:{},seqDef:{},motDef:{},mot:{}};}
  ART_BI.vfx={};for(const k of ART_MAN.vfx||[])ART_BI.vfx[k]=lazy(`img/vfx/${k}.webp`);
  Promise.all(ps).then(()=>{
    ART_BI.ready=true;document.documentElement.classList.toggle('hasbg',!!(ART_BI.bg.bg_home&&ART_BI.bg.bg_home.naturalWidth));artBump();
    if(typeof renderAll==='function'&&typeof S!=='undefined'&&S)renderAll();else if(typeof renderTitle==='function'&&!$('#scr-title').hidden)renderTitle();});}
const imgOK=im=>!!(im&&(im.naturalWidth||im.tagName==='CANVAS'&&im.width));
// 장면 영상 프레임: 처음 필요할 때 불러옴 → 다 받으면 다시 그림
function ensureSeq(A,sc){const q=A.seqDef&&A.seqDef[sc];if(!q||A.seq[sc]||A['_sq'+sc])return;A['_sq'+sc]=1;
  // 묶음 한 장에서 필요한 장면 프레임만 잘라 씀 (파일 수 · 요청 수 절감)
  const SS=typeof ART_MAN!=='undefined'&&ART_MAN.seqSheet&&ART_MAN.seqSheet[A.id];
  if(SS){const load=A._seqSheet||(A._seqSheet=new Promise(r=>{const im=new Image();im.decoding='async';im.onload=()=>r(im);im.onerror=()=>r(null);im.src=assetURL(`img/seq/${A.id}_${q.file}.webp`);}));
    load.then(im=>{if(!im||!im.naturalWidth)return;const f=[];for(let i=q.from;i<Math.min(q.to,SS.n);i++){const [c,g]=cvs(SS.fw,SS.fh);c.naturalWidth=SS.fw;c.naturalHeight=SS.fh;g.drawImage(im,(i%SS.cols)*SS.fw,Math.floor(i/SS.cols)*SS.fh,SS.fw,SS.fh,0,0,SS.fw,SS.fh);f.push(c);}
      if(f.length>2){A.seq[sc]={fps:q.fps,f};artBump();}});return;}
  const f=Array.from({length:q.to-q.from},(_,i)=>{const im=new Image();im.decoding='async';im.src=assetURL(`img/seq/${A.id}_${q.file}_${String(q.from+i).padStart(2,'0')}.webp`);return im;});
  Promise.all(f.map(im=>new Promise(r=>{if(im.complete)r();else{im.onload=r;im.onerror=r;}}))).then(()=>{const ok=f.filter(im=>im.naturalWidth);if(ok.length>2){A.seq[sc]={fps:q.fps,f:ok};artBump();}});}
// 인게임 동작 시트: 경기에 나올 때 불러옴
// 시트는 50프레임씩 나눠 받음 (모바일 최대 텍스처 크기 대비)
function ensureMot(A,view){const d=A.motDef&&A.motDef[view];if(!d||A.mot[view])return A.mot[view]&&A.mot[view].ok?A.mot[view]:null;
  const np=d.per?Math.ceil(d.n/d.per):1;const m={...d,imgs:[],ok:false};A.mot[view]=m;let left=np;
  for(let p=0;p<np;p++){const im=new Image();im.decoding='async';im.onload=()=>{if(A.motPaint){try{const pc=A.motPaint(im,d);if(pc)m.imgs[m.imgs.indexOf(im)]=pc;m.img=m.imgs[0];}catch(e){}}if(--left===0)m.ok=true;};im.src=assetURL(d.per?`img/mot/${A.id}_${view}_${p}.webp`:`img/mot/${A.id}_${view}.webp`);m.imgs.push(im);}m.img=m.imgs[0];return null;}
const artBIOf=who=>{if(!(ART.bi&&ART_BI.ready&&who))return null;const A=ART_BI.ace[who];if(A&&A.card.naturalWidth)return A;if(String(who).startsWith('p:')&&typeof poolArtOf==='function')return poolArtOf(+String(who).slice(2));return null;};
const artFace=who=>{const A=artBIOf(who);return A&&imgOK(A.portrait)?A.portrait:null;};
const pfHTML=(p,uni,expr='normal',cls='')=>faceHTML(artWho(p),cls)||(typeof poolFaceHTML==='function'&&poolFaceHTML(p,uni,cls))||porHTML(p.look,uni,expr,cls);
const faceHTML=(who,cls='')=>{const f=artFace(who);return f?`<img class="por face ${cls}" src="${f.src}" alt="" draggable="false">`:'';};
const ART_SLOTS=[['card','선수 카드'],['special','필살기'],['win','승리'],['lose','위기'],['sheet','동작 시트']];
const SHEET_ROWS=['idle','run','fh','bh','cut','block','smash','serve','win','lose'];
const artWho=p=>p.ace===true?'ace:'+p.name:p.id!=null?'p:'+p.id:'ace:'+p.name;
const artWhoInfo=info=>info.ace?'ace:'+info.ace:info.pid!=null?'p:'+info.pid:null;
function artDB(){return new Promise((res,rej)=>{try{const r=indexedDB.open('pingmaster-art',1);r.onupgradeneeded=()=>r.result.createObjectStore('a');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}catch(e){rej(e);}});}
function artBump(){ART.ver++;if(typeof PUP!=='undefined')PUP.clear();if(typeof ART_L!=='undefined')ART_L.clear();if(typeof PX_CACHE!=='undefined')PX_CACHE.clear();if(typeof illCache!=='undefined')illCache.clear();}
async function artLoadAll(){try{const db=await artDB();const keys=await new Promise((res,rej)=>{const out=[];const rq=db.transaction('a').objectStore('a').openCursor();rq.onsuccess=()=>{const c=rq.result;if(c){out.push([c.key,c.value]);c.continue();}else res(out);};rq.onerror=()=>rej(rq.error);});
    await Promise.all(keys.map(([k,v])=>artImg(v).then(im=>{ART.map.set(k,im);}).catch(()=>{})));ART.ok=true;if(keys.length){artBump();if(typeof renderAll==='function'&&S)renderAll();}}catch(e){ART.ok=false;}}
function artImg(blob){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=URL.createObjectURL(blob);});}
async function artPut(key,blob){const db=await artDB();await new Promise((res,rej)=>{const tx=db.transaction('a','readwrite');tx.objectStore('a').put(blob,key);tx.oncomplete=res;tx.onerror=()=>rej(tx.error);});const im=await artImg(blob);ART.map.set(key,im);artBump();}
async function artDel(key){try{const db=await artDB();await new Promise((res)=>{const tx=db.transaction('a','readwrite');tx.objectStore('a').delete(key);tx.oncomplete=res;tx.onerror=res;});}catch(e){}ART.map.delete(key);artBump();}
// 업로드 이미지 → 크로마키(#00FF00) 자동 제거 → 적정 크기 PNG Blob
function artKey(c){const g=c.getContext('2d');const im=g.getImageData(0,0,c.width,c.height),d=im.data,W=c.width,H=c.height;
  const grG=i=>d[i+1]-Math.max(d[i],d[i+2]),grM=i=>Math.min(d[i],d[i+2])-d[i+1];const cs=[0,(W-1)*4,((H-1)*W)*4,((H-1)*W+W-1)*4];
  const mode=cs.filter(i=>grG(i)>60&&d[i+1]>120).length>=3?'g':cs.filter(i=>grM(i)>60&&d[i]>120&&d[i+2]>120).length>=3?'m':null;if(!mode)return false;const gr=mode==='g'?grG:grM;
  // 우하단 생성 AI 워터마크(반짝이 로고) 제거: 배경색 위의 밝은 점만 지움
  const x0=Math.floor(W*.89),x1=Math.ceil(W*.985),y0=Math.floor(H*.91),y1=Math.ceil(H*.995);
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*W+x)*4;if(Math.min(d[i],d[i+1],d[i+2])>120||gr(i)>25){d[i+3]=0;}}
  for(let i=0;i<d.length;i+=4){const k=gr(i);if(k>70){d[i+3]=0;continue;}if(k>18){d[i+3]=Math.round(d[i+3]*clamp(1-(k-18)/52,0,1));if(mode==='g')d[i+1]=Math.max(d[i],d[i+2]);else{d[i]=Math.min(d[i],d[i+1]+40);d[i+2]=Math.min(d[i+2],d[i+1]+40);}}}
  g.putImageData(im,0,0);return true;}
function artPrep(file,slot){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const max=slot==='sheet'?[1536,2560]:[720,1008];const sc=Math.min(1,max[0]/im.width,max[1]/im.height);
  const [c,g]=cvs(im.width*sc,im.height*sc);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);const keyed=artKey(c);c.toBlob(b=>b?res({b,keyed}):rej(new Error('blob')),'image/png');};im.onerror=rej;im.src=fr.result;};fr.onerror=rej;fr.readAsDataURL(file);});}
/* ----- 원화 카드: 레이어 (도트 배경 · 원화 프레임 · 카드 프레임) ----- */
const ART_FR={card:['기본','눈 감기','숨쉬기'],special:['예비 동작','임팩트','마무리'],win:['기본','동작 정점'],lose:['기본','고개 숙임']};
const artKeyOf=(who,scene,f)=>who+'|'+scene+(f?'#'+(f+1):'');
function artFrames(who,scene){const out=[];for(let f=0;f<3;f++){const im=ART.map.get(artKeyOf(who,scene,f));if(im)out[f]=im;}
  if(out[0])return {fr:out};const B=artBIOf(who);if(!B)return null;
  ensureSeq(B,scene);const q=B.seq[scene];if(q&&q.f.length)return {fr:q.f,fps:q.fps,seq:true,bi:true};
  return {fr:[B.card],still:true,bi:true};}
const artHas=(who,scene)=>!!(who&&(ART.map.has(who+'|'+scene)||artBIOf(who)));
const ART_L=new Map();
function artLayers(info,scene){const who=artWhoInfo(info);const F=artFrames(who,scene);if(!F||!F.fr[0])return null;const key=[ART.ver,ART.pix,ART.bi,who,scene,info.lv||0,info.team||'',info.talent,info.city,ART_BI.ready].join('|');let L=ART_L.get(key);if(L)return L;
  let bg=typeof cardBgHD==='function'?cardBgHD(info,scene):null;if(!bg){const [bgc,bgg]=cvs(PXNW,PXNH);pxBG(bgg,info,scene,0,{H:{x:60,y:52},A:pxPlan(info,scene)});bg=pxUp(bgc,2);}
  const W=PXNW*2,H=PXNH*2-(scene==='card'?40:0);
  const fit=im=>{if(!im)return null;const sc=F.seq?H*.98/im.height:Math.min(W/im.width,H/im.height);const w=Math.round(im.width*sc),h=Math.round(im.height*sc);const [c,g]=cvs(w,h);
    if(ART.pix){const [p2,pg]=cvs(Math.max(1,Math.round(w/2)),Math.max(1,Math.round(h/2)));pg.imageSmoothingEnabled=true;pg.drawImage(im,0,0,p2.width,p2.height);g.imageSmoothingEnabled=false;g.drawImage(p2,0,0,w,h);}
    else{g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(im,0,0,w,h);}return {c,x:Math.round((W-w)/2),y:H-h+(scene==='card'?10:0)};};
  const chars=F.fr.map(fit);
  let dim=null;if(scene==='lose'&&F.still){const c0=chars[0].c;const [d,dg]=cvs(c0.width,c0.height);dg.drawImage(c0,0,0);dg.globalCompositeOperation='source-atop';dg.fillStyle='rgba(20,30,90,.38)';dg.fillRect(0,0,d.width,d.height);dim={c:d,x:chars[0].x,y:chars[0].y};}
  let ov=null;if(scene==='card'){ov=typeof cardFrameHD==='function'&&ART_BI.ready?cardFrameHD(info):null;if(!ov){const [f,fg]=cvs(PXNW,PXNH);pxFrame(fg,info);ov=pxUp(f,2);}}
  L={bg,chars,ov,scene,seq:!!F.seq,fps:F.fps||10,still:!!F.still,dim};ART_L.set(key,L);if(ART_L.size>40)ART_L.delete(ART_L.keys().next().value);return L;}
// 장면별 재생 타임라인 [프레임, 초, 효과]
const ART_TL={card:[[0,2.6],[1,.12],[0,1.6],[2,.6]],special:[[0,.32],[1,.16,'impact'],[2,1.5]],win:[[0,.42],[1,.42]],lose:[[0,1.1],[1,1.1]]};
function artTL(L,t){
  if(L.seq){const n=L.chars.length,d=n/L.fps,hold=L.scene==='special'?.7:.25;const x=t%(d+hold);return [Math.min(n-1,Math.floor(x*L.fps)),null,x];}
  if(L.still){if(L.scene==='special'){const x=t%2;return [0,x>=.34&&x<.5?'impact':null,x-.34];}return [0,null,t];}
  const tl=ART_TL[L.scene].filter(e=>L.chars[e[0]]);if(!tl.length)return [0,null,0];const tot=tl.reduce((a,e)=>a+e[1],0);let x=t%tot;for(const e of tl){if(x<e[1])return [e[0],e[2]||null,x];x-=e[1];}return [tl[0][0],null,0];}
// 정지 원화 1장으로 만드는 코드 동작 (예비 동작 → 임팩트 → 여운 · 점프 · 고개 숙임)
function artStillMotion(sc,t){const m={dx:0,dy:0,rot:0,sx:1,sy:1};
  if(sc==='special'){const x=t%2;if(x<.34){const k=x/.34;m.sx=1-.05*k;m.sy=1-.05*k;m.rot=-.05*k;m.dx=-10*k;m.dy=6*k;}
    else if(x<.5){const k=(x-.34)/.16;m.sx=m.sy=1.14-.04*k;m.rot=.06;m.dx=10;m.dy=-8;}
    else{const k=Math.min(1,(x-.5)/1.2),e=1-Math.pow(1-k,3);m.sx=m.sy=1.1-.1*e;m.rot=.06*(1-e);m.dx=10*(1-e);m.dy=-8*(1-e);}}
  else if(sc==='win'){const ph=(t*1.9)%1;const h=Math.sin(ph*Math.PI);m.dy=-h*22;if(ph<.12||ph>.9){m.sx=1.06;m.sy=.93;}else{m.sx=.98;m.sy=1.03;}}
  else if(sc==='lose'){m.dy=6+Math.sin(t*1.6)*2;m.sy=.97+Math.sin(t*1.6)*.006;m.rot=.015;}
  else{const b=Math.sin(t*2.4)*.008;m.sx=1-b*.4;m.sy=1+b;}
  return m;}
function artPaint(g,L,t,W=360,H=504){const R=rng(7);const [fi,fx,ft]=artTL(L,t);let ch=L.chars[fi]||L.chars[0];const sc=L.scene;let sx=0,sy=0;
  if(L.still&&L.dim)ch=L.dim;
  if(fx==='impact'&&ft<.12){sx=Math.round((Math.random()-.5)*10);sy=Math.round((Math.random()-.5)*10);}
  g.save();g.translate(sx,sy);g.imageSmoothingEnabled=false;g.drawImage(L.bg,0,0,W,H);
  if(sc==='special'){g.save();g.globalAlpha=L.seq?.35:.55;g.strokeStyle='#ffffff';for(let i=0;i<26;i++){const a=R()*Math.PI*2+Math.floor(t*12)*.07;const r0=60+R()*80;g.lineWidth=1+R()*2;g.beginPath();g.moveTo(W/2+Math.cos(a)*r0,H*.45+Math.sin(a)*r0);g.lineTo(W/2+Math.cos(a)*420,H*.45+Math.sin(a)*420);g.stroke();}g.restore();}
  g.imageSmoothingEnabled=true;
  if(L.still){const m=artStillMotion(sc,t);g.save();g.translate(ch.x+ch.c.width/2+m.dx,ch.y+ch.c.height+m.dy);g.rotate(m.rot);g.scale(m.sx,m.sy);
    if(sc==='special'&&fx==='impact'){g.globalAlpha=.35;g.drawImage(ch.c,-ch.c.width/2-14,-ch.c.height);g.globalAlpha=1;}
    g.drawImage(ch.c,-ch.c.width/2,-ch.c.height);g.restore();}
  else{const br=L.seq?0:sc==='lose'?Math.sin(t*1.6)*.006:Math.sin(t*2.4)*(sc==='win'?.012:.008);const bob=!L.seq&&sc==='lose'?Math.sin(t*1.6)*1.5:0;
    g.save();g.translate(ch.x+ch.c.width/2,ch.y+ch.c.height);g.scale(1-br*.4,1+br);g.drawImage(ch.c,-ch.c.width/2,-ch.c.height+bob);g.restore();}
  g.imageSmoothingEnabled=false;
  if(sc==='win'){const cf=['#ff5a6a','#ffd23f','#4cc3ee','#41e08f','#ffffff'];for(let i=0;i<40;i++){g.fillStyle=cf[i%5];const x=(R()*W+Math.sin(t*2+i)*8)%W,y=(R()*H+t*70*(1+i%3))%H;g.fillRect(Math.round(x),Math.round(y),i%2?6:4,i%2?3:6);}}
  if(sc==='lose'){g.fillStyle='rgba(10,14,50,.22)';g.fillRect(0,0,W,H);g.fillStyle='rgba(160,190,255,.6)';for(let i=0;i<70;i++){const x=R()*W,y=(R()*H+t*420)%H;g.fillRect(Math.round(x),Math.round(y),2,12);}}
  if(sc==='card'){for(let i=0;i<8;i++){const x=R()*W,y=R()*H*.5;const tw=(Math.sin(t*3+i*1.7)+1)/2;if(tw<.5)continue;g.fillStyle='#ffffff';g.globalAlpha=tw;g.fillRect(Math.round(x)-4,Math.round(y),9,1);g.fillRect(Math.round(x),Math.round(y)-4,1,9);g.globalAlpha=1;}}
  if(fx==='impact'){const a=clamp(1-ft/.16,0,1);g.fillStyle=`rgba(255,255,255,${.85*a})`;g.fillRect(0,0,W,H);}
  if(L.ov)g.drawImage(L.ov,0,0,W,H);g.restore();}
function artCardFor(info,scene){const L=artLayers(info,scene);if(!L)return null;const key='artS|'+ART.ver+'|'+ART.pix+'|'+ART.bi+'|'+artWhoInfo(info)+scene+(info.lv||0)+(info.team||'');let c=PX_CACHE.get(key);if(!c){[c]=cvs(360,504);const g=c.getContext('2d');artPaint(g,L,L.still&&scene==='special'?.6:L.seq&&scene==='special'?L.chars.length*.6/L.fps:0);PX_CACHE.set(key,c);}return c;}
// 움직이는 원화 (requestAnimationFrame · 화면에 붙어 있는 동안)
const ART_ANIMS=new Set();let artRaf=0;
function artAnimate(cv,info,scene){const L=artLayers(info,scene);if(!L)return false;for(const a of ART_ANIMS)if(a.cv===cv)ART_ANIMS.delete(a);ART_ANIMS.add({cv,L,t0:performance.now()});if(!artRaf)artRaf=requestAnimationFrame(artLoop);return true;}
function artLoop(now){artRaf=0;const red=matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;for(const a of ART_ANIMS){if(!a.cv.isConnected){ART_ANIMS.delete(a);continue;}if(red)continue;const g=a.cv.getContext('2d');g.clearRect(0,0,a.cv.width,a.cv.height);g.save();g.scale(a.cv.width/360,a.cv.height/504);artPaint(g,a.L,(now-a.t0)/1000);g.restore();}if(ART_ANIMS.size)artRaf=requestAnimationFrame(artLoop);}
// 스프라이트 시트 → 인게임
function sheetRow(an){if(an.startsWith('sv_')||an.startsWith('sh_'))return 7;if(['win','stomp','hop','bow','wave','vsign','fist','roar'].includes(an))return 8;if(an==='lose')return 9;if(an==='bblock')return 5;const i=SHEET_ROWS.indexOf(an);return i<0?0:i;}
function sheetDraw(g,def,view,size,an,t,x,foot){const im=ART.map.get(def.who+'|sheet');if(!im)return null;const cw=im.width/6,ch=im.height/10;const row=sheetRow(an);const L=pxAnimFrames(an);
  const col=L.loop?Math.floor(t*8)%6:Math.min(5,Math.floor(t/Math.max(.1,L.dur)*6));const bs=BODY_SCALE[def.look.body]||1;const hh=(size==='near'?62:30)*bs,ww=hh*cw/ch;
  const flip=(view==='back')===(def.hand==='L');g.save();g.imageSmoothingEnabled=true;if(flip){g.translate(x,0);g.scale(-1,1);g.translate(-x,0);}g.drawImage(im,col*cw,row*ch,cw,ch,x-ww/2,foot-hh,ww,hh);g.restore();
  return {img:null,w:ww*2,h:hh*2,fy:hh*2,lh:[ww*.6,hh*1.1],rh:[ww*1.4,hh*1.1],_x:x-ww/2,_y:foot-hh,sheet:1};}
/* ----- 원화 제작 프롬프트 (이미지 생성 AI용 · 오리지널 캐릭터) ----- */
const PR_BODY={big:'huge heavyweight build, barrel chest, big round belly, very thick forearms, short sturdy legs, small head relative to the massive body',muscle:'muscular athletic build, broad shoulders, defined arms and back, inverted-triangle torso',slim:'slim lanky build, long limbs',kid:'young teenage athlete, small compact build, energetic',elder:'elderly master in his seventies, slightly stooped but steady',std:'average athletic build'};
const PR_HAIR={sports:'short sporty hair',spiky:'tall spiky hair',bowl:'bowl-cut hair',pony:'long ponytail',buzz:'buzz cut',bob:'bob cut',twin:'twin tails',long:'long straight hair with side-swept bangs',perm:'big curly perm',mohawk:'mohawk',bald:'shaved bald head'};
const PR_HC=['black','brown','dark navy','crimson red','charcoal grey','golden orange','silver white','green','violet','pink','teal','platinum blonde'];
const PR_SKIN=['fair','light','tan','brown','dark brown'];
const PR_PAT={tie:'collared jersey with a navy necktie',sailor:'sailor-collar jersey with a red scarf knot',v:'jersey with a bold chevron stripe',flame:'jersey with flame pattern on the hem',coat:'white lab-coat style jersey',dobok:'martial-arts wrap style jersey',hawaii:'hawaiian floral jersey',stripe:'horizontally striped jersey'};
const PR_GEAR={sailorhat:"white ship captain's cap",goggles:'pilot goggles on the forehead',flame:'red headband',antenna:'small antenna gadget on the head',shades:'sunglasses pushed up on the head',cap:'sports cap',leaf:'maple leaf hairpin',ribbon:'hair ribbon',phones:'headphones around the neck',strawhat:'straw hat',tangerine:'tangerine hairpin'};
const PR_SCENE={card:'character select key art, confident 3/4 pose, waist-up to full body',special:'super-move key art, explosive dynamic action pose swinging the paddle, speed lines, impact flash',win:'victory pose, triumphant expression',lose:'defeat pose, exhausted, head down, sweat'};
const PR_ACE={한강빈:{card:'holding a data notebook, cool smirk',special:'overhead smash',win:'pushing up glasses with a glint',lose:'glasses glare hiding the eyes'},마파도:{card:'arms crossed, ship anchor on a chain resting on the shoulder',special:'massive overhead smash, ground shockwave of sea spray',win:'double-biceps flex, roaring',lose:'wiping sweat with a thick forearm'},
  윤비행:{card:'pilot salute',special:'lightning-fast forehand drive toward the viewer, contrails',win:'V sign',lose:'head down, shadowed eyes'},능금아:{card:'fighting stance with fists up, flames behind',special:'flaming smash',win:'jumping cheer with both fists',lose:'wiping tears'},
  정밀한:{card:'holding a tablet with circuit holograms',special:'precision drive with circuit lines',win:'thumbs up',lose:'goggle glare'},'백커트 옹':{card:'stroking a white beard, falling maple leaves',special:'low backspin chop swing, swirling wind',win:'calmly sipping green tea',lose:'sweating, head bowed'},
  파도연:{card:'shaka sign with a surfboard behind',special:'smash riding a wave',win:'shaka with both hands',lose:'head down'},고바람:{card:"arms crossed, diving mask on the forehead",special:'powerful smash with ocean spray',win:'double-biceps flex',lose:'wiping sweat'}};
const PR_SP={한강빈:['crouched, paddle drawn back, eyes locked on the ball, holographic data graphs around','overhead smash connecting with a glowing ball, glasses flashing, explosive impact','follow-through, paddle swung down across the body, data shards scattering'],
  마파도:['huge crouch, paddle raised high with both hands like a hammer','slamming smash, ball crushed against the paddle, sea-spray shockwave from the floor','landing with a heavy stomp, anchor chain swinging, water splashing'],
  윤비행:['low stance, left-handed paddle pulled back, goggles down','lightning forehand drive thrust toward the viewer, ball blazing, contrail streaks','follow-through, body spinning, contrails curling'],
  능금아:['coiled crouch, penhold paddle cocked, fire rising','flaming smash at the ball, explosion of flames','landing pose shouting, embers floating'],
  정밀한:['calculating stance, tablet hologram targeting the ball','precision drive, laser-like trajectory lines, impact spark','calm follow-through, circuit lines fading'],
  '백커트 옹':['low stance, paddle open below the ball, wind gathering','backspin chop slicing under the ball, swirling wind and maple leaves','serene follow-through, beard and sleeves flowing'],
  파도연:['surfer crouch, paddle drawn back, a wave rising behind','smash riding the crest of a wave, spray burst','follow-through spin, shaka with the free hand, foam spray'],
  고바람:['powerful crouch, left-handed paddle pulled back, diving mask on forehead','smash with ocean spray shockwave, muscles tensed','victorious follow-through, water droplets glittering']};
const PR_STYLE='2D Japanese fighting-game key art, anime cel shading with painterly gradients, bold ink outlines, strong anatomy, dynamic foreshortening';
function artDesc(p,uni){const L=p.look;const age=p.age?`${p.age}-year-old`:'';
  return [`${age} ${PR_BODY[L.body]||PR_BODY.std}`,`${PR_HC[L.hairC]||'black'} ${PR_HAIR[L.hair]||'short hair'}`,`${PR_SKIN[L.skin]||'light'} skin`,
    L.beard==='full'?'long white beard':L.beard==='stubble'?'stubble beard':'',GLASSES.includes(L.acc)?'glasses':'',L.acc==='bandaid'?'bandage on the cheek':'',PR_GEAR[L.gear]||'',
    `${PR_PAT[uni.pat]||'table tennis jersey'} in team colors ${uni.c} and ${uni.c2}`,'navy shorts, red sneakers',`red table tennis paddle (${p.grip==='pen'?'penhold':'shakehand'} grip)${p.hand==='L'?', left-handed':''}`].filter(Boolean).join(', ');}
const PR_KEYS=[['base','① 기준 캐릭터 시트'],['card','선수 카드 · 1 기본'],['card#2','선수 카드 · 2 눈 감기'],['card#3','선수 카드 · 3 숨쉬기'],['special','필살기 · 1 예비 동작'],['special#2','필살기 · 2 임팩트'],['special#3','필살기 · 3 마무리'],['win','승리 · 1 기본'],['win#2','승리 · 2 동작 정점'],['lose','위기 · 1 기본'],['lose#2','위기 · 2 고개 숙임'],['sheet','동작 스프라이트 시트']];
function artPrompt(p,uni,key){const A=PR_ACE[p.name]||{};const SP=PR_SP[p.name]||['crouched wind-up, paddle drawn back','smash connecting with a glowing ball, bright impact flash','follow-through, paddle swung across the body'];
  const D=artDesc(p,uni);const tail='Solid flat #00FF00 green background (for chroma key), no text, no logos, 3:4 portrait, full body visible.';const col=STYLE_COL[p.style]||'#ffd23f';
  const ref='Use the attached character reference sheet: keep the exact same face, hairstyle, body shape, outfit and colors.';
  const edit=(chg)=>`Edit the attached image (frame 1). Keep everything identical: character, outfit, colors, camera angle, framing, lighting and background, and change only this: ${chg}. Output the same resolution and composition so the frames line up.`;
  switch(key){
    case 'base':return `Character reference sheet for an original Korean table-tennis fighting-game character: ${D}. Front view, neutral standing pose, arms slightly away from the body, full body from head to shoes, even lighting. ${PR_STYLE}. ${tail} Original design, not based on any existing character.`;
    case 'card':return `${ref} Character-select key art: confident 3/4 pose, ${A.card||'holding the paddle up'}. Rim light in ${col}. ${PR_STYLE}. ${tail}`;
    case 'card#2':return edit('the eyes are closed in a natural blink (eyelids down), nothing else moves');
    case 'card#3':return edit('a subtle breathing pose: shoulders raised by a few pixels, hair and clothes slightly lifted as if by a breeze');
    case 'special':return `${ref} Super-move key art, frame 1 of 3 (wind-up): ${SP[0]}. Speed lines, rim light in ${col}. ${PR_STYLE}. ${tail}`;
    case 'special#2':return edit(`frame 2 of 3 (impact): ${SP[1]}`);
    case 'special#3':return edit(`frame 3 of 3 (follow-through): ${SP[2]}`);
    case 'win':return `${ref} Victory key art: ${A.win||'triumphant pose'}, joyful expression, rim light in ${col}. ${PR_STYLE}. ${tail}`;
    case 'win#2':return edit('the peak of the victory motion: arms and pose pushed further, mouth open shouting, hair bouncing');
    case 'lose':return `${ref} Defeat / crisis key art: ${A.lose||'exhausted, head down'}, sweat, cold blue lighting. ${PR_STYLE}. ${tail}`;
    case 'lose#2':return edit('head lowered a little more, shoulders slumped further, a sweat drop falling');
    case 'sheet':return `${ref} Pixel-art sprite sheet of this character: 6 columns x 10 rows, rows in order: idle, run, forehand, backhand, chop, block, smash, serve, victory, defeat. 3/4 front view facing the camera, same scale in every cell, feet on the bottom edge of each cell, limited animation with strong anticipation and impact poses. Solid flat #00FF00 background, no text.`;}
  return '';}
/* ----- 아트 팩 화면 ----- */
function openArtPack(sel){
  const roster=[...S.players.map(p=>({p,uni:uniMe(),who:artWho(p),ko:p.name+(p.ace?' (에이스)':'')})),...CITIES.filter(c=>c.k!==S.city).map(c=>({p:c.ace,uni:{c:c.c,c2:c.c2,pat:c.pat},who:'ace:'+c.ace.name,ko:c.ace.name+' · '+c.ko}))];
  let cur=roster.find(r=>r.who===sel)||roster[0];let pk='base';
  const slot=(k,label)=>{const im=ART.map.get(cur.who+'|'+k);return `<div class="artslot"><span class="tiny"><b>${label}</b></span>${im?`<img src="${im.src}" alt="" class="artthumb">`:(()=>{const B=artBIOf(cur.who);const q=B&&(k==='card'?B.card:B.seq[k.split('#')[0]]&&!k.includes('#')?B.seq[k].f[0]:null);return q?`<img src="${q.src}" alt="" class="artthumb"><span class="tiny muted">내장</span>`:`<span class="artthumb empty">${k.includes('#')?'선택':B?'내장 원화':'도트 엔진'}</span>`;})()}<label class="btn ghost sm">선택<input type="file" accept="image/*" data-ap="${k}" hidden></label>${im?`<button class="btn ghost sm" data-apdel="${k}">삭제</button>`:''}</div>`;};
  const render=()=>{showModal(`<span class="lbl" data-nopage>ART PACK · 원화 교체</span><h2 class="h">아트 팩</h2>
      <p class="small muted" style="margin:0">원화를 넣으면 도트 엔진 대신 사용함. 녹색(#00FF00) 배경은 자동으로 지움. 장면마다 프레임을 2~3장 넣으면 움직이는 일러스트가 됨(1장만 넣어도 숨쉬기·효과는 적용). 이 기기에만 저장됨.</p>
      <label class="small" for="apWho">선수</label><select id="apWho" class="txt">${roster.map(r=>`<option value="${esc(r.who)}" ${r===cur?'selected':''}>${esc(r.ko)}</option>`).join('')}</select>
      ${Object.entries(ART_FR).map(([sc,fl])=>`<span class="small"><b>${{card:'선수 카드',special:'필살기',win:'승리',lose:'위기'}[sc]}</b></span><div class="artgrid">${fl.map((ko,i)=>slot(i?sc+'#'+(i+1):sc,`${i+1} ${ko}`)).join('')}</div>`).join('')}
      <span class="small"><b>인게임 동작 시트</b> (선택 · 6열×10행)</span><div class="artgrid">${slot('sheet','동작 시트')}</div>
      <label class="row small" style="gap:8px"><input type="checkbox" id="apPix" ${ART.pix?'checked':''}> 원화에 도트 필터 적용 (게임 화풍과 통일)</label>
      <label class="row small" style="gap:8px"><input type="checkbox" id="apBi" ${ART.bi?'checked':''}> 내장 원화 사용 (에이스 8명 · 카드 · 컷인 · 타이틀 · 선택 화면)</label>
      <label class="row small" style="gap:8px"><input type="checkbox" id="apIg" ${ART.ig?'checked':''}> 경기 화면에 원화 캐릭터 사용 (내 선수 뒷모습 · 상대 선수 앞모습)</label>
      <span class="lbl">PROMPT SHEET · 제미나이용</span>
      <div class="tiny muted">순서: ① 기준 캐릭터 시트를 먼저 생성 → 장면 1번 프레임은 시트를 첨부해서 생성 → 2·3번 프레임은 1번 결과를 첨부해서 "편집"으로 생성</div>
      <select id="apPk" class="txt" aria-label="프롬프트 종류">${PR_KEYS.map(([k,ko])=>`<option value="${k}" ${k===pk?'selected':''}>${ko}</option>`).join('')}</select>
      <textarea id="apPrompt" class="txt" rows="8" readonly aria-label="원화 프롬프트">${esc(artPrompt(cur.p,cur.uni,pk))}</textarea>
      <button class="btn ghost block" id="apCopy">프롬프트 복사</button>
      <button class="btn block" data-close>닫기</button>`,()=>{
      $('#apWho').onchange=e=>{cur=roster.find(r=>r.who===e.target.value)||cur;render();};
      $('#apPk').onchange=e=>{pk=e.target.value;$('#apPrompt').value=artPrompt(cur.p,cur.uni,pk);};
      $('#apBi').onchange=e=>{ART.bi=e.target.checked;try{localStorage.setItem('pm.art.bi',ART.bi?'1':'0');}catch(_){}artBump();renderAll();render();};
      $('#apIg').onchange=e=>{ART.ig=e.target.checked;try{localStorage.setItem('pm.art.ig',ART.ig?'1':'0');}catch(_){}};
      $('#apPix').onchange=e=>{ART.pix=e.target.checked;try{localStorage.setItem('pm.art.pix',ART.pix?'1':'0');}catch(_){}artBump();renderAll();};
      mbox.querySelectorAll('[data-ap]').forEach(inp=>inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f)return;try{const r=await artPrep(f,inp.dataset.ap);await artPut(cur.who+'|'+inp.dataset.ap,r.b);toast(r.keyed?'녹색 배경 제거 후 등록 완료':'원화 등록 완료');renderAll();render();}catch(e){toast('저장 실패: 이미지 형식이나 저장 공간을 확인');}});
      mbox.querySelectorAll('[data-apdel]').forEach(b=>b.onclick=async()=>{await artDel(cur.who+'|'+b.dataset.apdel);toast('삭제됨');renderAll();render();});
      $('#apCopy').onclick=()=>{const ta=$('#apPrompt');try{navigator.clipboard.writeText(ta.value).then(()=>toast('프롬프트 복사됨'),()=>{ta.select();toast('텍스트를 길게 눌러 복사');});}catch(e){ta.select();}};});};
  render();}
artBILoad();artLoadAll();

/* ================= v12 원화 연동: 인게임 원화 캐릭터(앞·뒤) · 컷인 띠 · 타이틀 · 얼굴 아이콘 =================
   · 인게임 기준 원화(앞모습 = 상대 · 세리머니, 뒷모습 = 내 선수)가 있으면 원화 캐릭터로 그림
   · 리그 애니메이션 타이밍(RIG_ANIM)의 예비 동작 · 타격 · 여운을 그대로 따라 기울기 · 찌그러짐 · 스윙 잔상으로 표현
   · 영상 프레임이 들어오면 같은 타이밍에 프레임을 넘기는 방식으로 확장 */
const PUP=new Map();
const PUP_H={far:76,near:162};
const PUP_BODY={kid:.84,elder:.93,slim:1,std:1,muscle:1.04,big:1.06};
const PUP_FOOT=.996;
// 선수 키: 생성 경기장에서는 그 위치의 탁구대 폭 × 1.1 (실제 키 1.7m ÷ 탁구대 폭 1.525m) · 내 선수는 화면을 덮지 않도록 105로 고정
const ACT_NEAR=105;
function actorH(size,body){const b=PUP_BODY[body]||1;const h=TB.cam&&(size==='near'||size==='far')?(size==='near'?CAMB.hN:CAMB.hF):size==='near'?ACT_NEAR:TB.k!==1?2*HWv(O_V)*1.1:58;return h*b;}
const pupSrc=(A,view)=>{const im=view==='back'?A.back:A.front;return imgOK(im)?im:null;};
const pupOn=(def,view='front')=>{if(!(ART.ig&&def&&def.who)||ART.map.has(def.who+'|sheet'))return false;const A=artBIOf(def.who);return !!(A&&pupSrc(A,view));};
function pupImg(who,size,body,kind,view='front'){const AH=Math.round(actorH(size,body)*RES);const key=who+'|'+size+'|'+body+'|'+kind+'|'+view+'|'+AH;let c=PUP.get(key);if(c)return c;const A=artBIOf(who);const src=A&&pupSrc(A,view);if(!src)return null;
  const H=AH,W=Math.round(H*src.naturalWidth/src.naturalHeight);
  // 2단계 축소로 선을 살림 (큰 축소에서 선이 뭉개지는 것 방지)
  const [m,mg]=cvs(W*2,H*2);mg.imageSmoothingEnabled=true;mg.imageSmoothingQuality='high';mg.drawImage(src,0,0,W*2,H*2);
  let g;[c,g]=cvs(W,H);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(m,0,0,W,H);
  if(kind==='dim'){g.globalCompositeOperation='source-atop';g.fillStyle='rgba(20,30,90,.35)';g.fillRect(0,0,W,H);}
  if(kind==='hit'){g.globalCompositeOperation='source-atop';g.fillStyle='rgba(255,255,255,.55)';g.fillRect(0,0,W,H);}
  PUP.set(key,c);return c;}
const PUP_T=new Map();
function pupTiming(an){let r=PUP_T.get(an);if(r)return r;const A=RIG_ANIM[an]||RIG_ANIM.idle;const dur=A.k[A.k.length-1][0]||.5;const h=A.k.find(k=>k[1]&&k[1].hit);r={dur,hit:h?h[0]:dur*.4,loop:!!A.loop};PUP_T.set(an,r);return r;}
const ease3=k=>1-Math.pow(1-clamp(k,0,1),3);
// 동작 → 변형값 (dx · dy 논리 px, rot 라디안, sx · sy 배율, sm 스윙 잔상)
function pupMotion(an,t,side){const m={dx:0,dy:0,rot:0,sx:1,sy:1,sm:null,hit:false};const T=pupTiming(an);const p=t;const ht=T.hit;
  const lean=(dir,k)=>{m.rot+=dir*.09*k;m.dx+=dir*3.2*k;};
  const swing=(kind,dir,big)=>{const w0=ht-.06,w1=ht+.1;if(p>=w0&&p<=w1+.12)m.sm={q:clamp((p-w0)/(w1-w0),0,1),fade:p>w1?1-(p-w1)/.12:1,kind,dir,big};if(p>=ht-.02&&p<ht+.06)m.hit=true;};
  switch(an){
    case 'idle':{const b=Math.sin(t*2.6)*.012;m.sx=1-b*.5;m.sy=1+b;break;}
    case 'run':{m.dy=-Math.abs(Math.sin(t*11))*2.6;m.rot=Math.sin(t*11)*.035;break;}
    case 'fh':case 'bh':case 'cut':case 'block':case 'bblock':case 'serve':{
      const dir=an==='bh'||an==='bblock'?-side:side;const pre=clamp(p/ht,0,1),post=clamp((p-ht)/(T.dur-ht),0,1);
      if(p<ht){lean(dir,.8*ease3(pre));m.sx=1-.03*pre;m.sy=1-.03*pre;if(an==='cut')m.dy=3*pre;}
      else{const k=1-ease3(post);lean(-dir,k);if(p<ht+.08){m.sx=1.07;m.sy=.94;}if(an==='cut')m.dy=3*k;}
      if(an==='block'||an==='bblock'){m.rot*=.5;m.dx*=.5;}
      swing(an==='cut'?'low':an==='block'||an==='bblock'?'short':'mid',dir,false);break;}
    case 'smash':{const pre=clamp(p/ht,0,1),post=clamp((p-ht)/(T.dur-ht),0,1);
      if(p<ht){m.dy=-12*ease3(pre);m.sx=1-.05*pre;m.sy=1+.08*pre;lean(side,.6*pre);}
      else{m.dy=-12*(1-ease3(post*1.6));lean(-side,1-post);if(post>.45&&post<.7){m.sx=1.12;m.sy=.88;}}
      swing('top',side,true);break;}
    // v18.5 승리 동작: 웅크림 → 도약 → 착지의 3박자 · 세 번 뛰며 점점 낮아지고 이후엔 숨 고르듯 가볍게 흔들림 (기계적으로 계속 튀던 것 교체)
    case 'win':case 'stomp':case 'hop':case 'bow':{const D=an==='stomp'?.7:an==='bow'?.8:.6,J=an==='bow'?6:an==='stomp'?11:16,n=Math.floor(t/D),ph=(t%D)/D;const amp=n<3?[1,.7,.42][n]:0;
      if(amp>0){if(ph<.2){const k=ease3(ph/.2);m.sy=1-.07*k*amp;m.sx=1+.05*k*amp;m.dy=1.5*k*amp;}
        else if(ph<.84){const q=(ph-.2)/.64;m.dy=-J*amp*Math.sin(q*Math.PI);m.sy=1+.05*amp*Math.cos(q*Math.PI);m.sx=1-.03*amp*Math.cos(q*Math.PI);m.rot=.035*amp*Math.sin(q*Math.PI*2)*side;}
        else{const k=1-(ph-.84)/.16;m.sy=1-.08*k*amp;m.sx=1+.06*k*amp;m.dy=1.5*k*amp;}}
      else{const u=t-D*3,b=Math.sin(u*3.2);m.sy=1+b*.014;m.sx=1-b*.007;m.rot=Math.sin(u*1.6)*.018;m.dy=-Math.abs(b)*1.1;}break;}
    case 'lose':{m.dy=2+Math.sin(t*1.6);m.sy=.97;m.rot=.02;break;}
    default:{const b=Math.sin(t*2.6)*.012;m.sy=1+b;}}
  return m;}
// 스윙 잔상: 몸 중심을 축으로 라켓 위치에서 반대편으로 휘어지는 초승달
function pupSmear(g,sm,w,h,rk,col){const cx=0,cy=-h*.5;const rx=(rk[0]-.5)*w,ry=(rk[1]-PUP_FOOT)*h;
  const R=Math.max(Math.hypot(rx-cx,ry-cy),w*.32)*1.08*(sm.big?1.15:1);let a0=Math.atan2(ry-cy,rx-cx),a1;
  if(sm.kind==='top'){a0=rx<0?-Math.PI*.8:-Math.PI*.2;a1=rx<0?Math.PI*.15:Math.PI*.85;}
  else if(sm.kind==='low'){a1=Math.PI-a0+(a0>0?.3:-.3);}
  else if(sm.kind==='short'){a1=a0+(rx<0?.9:-.9);}
  else{a1=Math.PI-a0;}
  if(sm.dir!==(rx<0?-1:1)&&sm.kind!=='top'){const tmp=a0;a0=a1;a1=tmp;}
  const lead=a0+(a1-a0)*ease3(sm.q),trail=lead-(a1-a0)*.55;
  g.save();g.lineCap='round';
  const lw=w*(sm.big?.075:.055);for(let i=0;i<4;i++){const f=i/3;g.globalAlpha=sm.fade*(.7-f*.45);g.strokeStyle=i===0?'#ffffff':col;g.lineWidth=lw*(1-f*.55);g.beginPath();const s0=trail+(lead-trail)*f*.5;
    g.arc(cx,cy,R-i*lw*.35,Math.min(s0,lead),Math.max(s0,lead));g.stroke();}
  g.globalAlpha=sm.fade;g.fillStyle='#ffffff';const lx=cx+Math.cos(lead)*R,ly=cy+Math.sin(lead)*R;g.beginPath();g.arc(lx,ly,lw*.6,0,Math.PI*2);g.fill();
  g.restore();}
function drawPuppet(g,ch,def,view,size,foot,dx,an,t){const A=artBIOf(def.who);const body=def.look.body;
  const lose=an==='lose';const im=pupImg(def.who,size,body,'',view);if(!im)return null;
  // 라켓 쪽: 앞모습은 오른손이 화면 왼쪽, 뒷모습은 오른손이 화면 오른쪽 (왼손잡이는 반대)
  const side=((view==='back')===(def.hand!=='L'))?1:-1;const rk=[side>0?.8:.2,.55];const x=Math.round((ch.x+dx)*2)/2;
  // 이동 방향 기억 (사이드 스텝 구간 선택용)
  if(ch._px!=null&&Math.abs(ch.x-ch._px)>.05)ch._mdir=Math.sign(ch.x-ch._px);ch._px=ch.x;
  // 동작 영상 시트가 있으면 해당 구간 프레임으로 그림
  {let seg=motSeg(an,ch,view);const so=A&&A.motDef&&A.motDef[view]&&A.motDef[view].seg;if(seg&&so){const k=an==='run'?(seg===MOT_SEG.stepR?'stepR':'stepL'):an.startsWith('sv_')?'serve':an;if(so[k])seg=so[k];}const mm=seg&&ensureMot(A,view);if(mm){const r=drawMot(g,mm,seg,an,t,x,foot,size,body,side,view,ch,def);if(r)return r;}
   // 승리 동작: 동작 영상이 있는 캐릭터는 대기 프레임 그대로 뛰게 함 (정지 원화로 바뀌며 그림체가 튀던 문제)
   if(!seg&&(an==='win'||an==='hop'||an==='stomp'||an==='bow'||an==='lose'||(A&&A.mix&&view==='front'))&&A&&A.motDef&&A.motDef[view]){const sg=(so&&so.idle)||MOT_SEG.idle;const m2=sg&&ensureMot(A,view);if(m2){const pm=pupMotion(an,t,side);g.save();g.translate(x,foot+pm.dy);g.rotate(pm.rot);g.scale(pm.sx,pm.sy);g.translate(-x,-foot);const r=drawMot(g,m2,sg,'idle',t,x,foot,size,body,side,view,ch,def);g.restore();if(r){r._y+=pm.dy;return r;}}}}
  const m=pupMotion(an,t,side);const w=im.width/RES,h=im.height/RES;
  // 착지 · 타격 효과 (기존 FX 재사용)
  const T=pupTiming(an);const key=an+'|'+Math.floor(t*RFPS);if(ch._pk!==key){if(an==='smash'&&t>=T.hit+.12&&(ch._pt||0)<T.hit+.12)pxrFxAdd(x,foot,'stomp',STYLE_COL[def.style]||'#ffd23f',body==='big'||body==='muscle',ch);ch._pk=key;ch._pt=t;}
  const ms=actorH(size,body)/70;actorShadow(g,x+m.dx*ms*.4,foot,actorH(size,body),body,-m.dy/14);
  pxrFxDraw(g,ch);
g.save();g.translate(x+m.dx*ms,foot+m.dy*ms);g.rotate(m.rot);g.scale(m.sx,m.sy);g.imageSmoothingEnabled=true;
  if(A&&A.pool&&typeof poolWarpDraw==='function')poolWarpDraw(g,im,w,h,an,t,side,ch,A,view);else g.drawImage(im,-w/2,-h*PUP_FOOT,w,h);
  if(m.hit&&!(A&&A.arm&&view==='back')){const hi=pupImg(def.who,size,body,'hit',view);g.globalAlpha=.5;g.drawImage(hi,-w/2,-h*PUP_FOOT,w,h);g.globalAlpha=1;}
  if(m.sm)pupSmear(g,m.sm,w,h,rk,STYLE_COL[def.style]||'#5fd0ff');
  g.restore();g.imageSmoothingEnabled=true;
  // 공을 쥔 손 위치: 앞모습 = 반대손(허리 높이) · 뒷모습 = 손이 몸 앞에 가려지므로 반대쪽 어깨 바깥 위로 들어 올린 위치
  const lh=view==='back'?[w*2*(side>0?.12:.88),h*2*.22]:[w*2*(side>0?.22:.78),h*2*.5];
  return {img:im,w:w*2,h:h*2,fy:h*2*PUP_FOOT,_x:x-w/2,_y:foot-h*PUP_FOOT,lh,pup:true,back:view==='back'};}

/* ----- 필살기 컷인 띠: 원화 얼굴 클로즈업 (480×192 · 4프레임) ----- */
const ART_CUT=new Map();
function artCutFrames(info,ppl){const who=artWhoInfo(info);const A=artBIOf(who);if(!A)return null;if(imgOK(A.cutin))return artCutFramesImg(info,ppl,A);if(!imgOK(A.portrait))return null;A.face=A.portrait;const key=who+'|'+ppl+'|'+(info.uni&&info.uni.c);let fr=ART_CUT.get(key);if(fr)return fr;
  const W=PXC_W*2,H=PXC_H*2,mir=info.hand==='L';const col=STYLE_COL[info.style]||'#ffd23f',u=info.uni||{c:'#2a3a8a'};const F=A.face,S=F.naturalWidth;fr=[];
  for(let f=0;f<4;f++){const [c,g]=cvs(W,H);const R=rng(9+f);
    const gr=g.createLinearGradient(mir?W:0,0,mir?0:W,0);gr.addColorStop(0,mixc(shade(u.c,.22),'#000010',.35));gr.addColorStop(.55,shade(u.c,.45));gr.addColorStop(1,mixc(u.c,col,.35));g.fillStyle=gr;g.fillRect(0,0,W,H);
    for(let i=0;i<30;i++){const y=Math.floor(R()*H),x=Math.floor((R()*W*1.4-f*80)%(W*1.4)),l=30+Math.floor(R()*120);g.fillStyle=i%3?mixc(col,'#ffffff',.3):'#ffffff';g.fillRect(x,y,l,2);}
    // 눈높이 띠: 얼굴 크롭의 22~70% 구간을 띠 높이에 맞춤 · 프레임마다 미세하게 밀어 넣음
    const sy=S*.2,sh=S*.5,sc=H/sh,dw=S*sc,dx=(mir?W*.04:W-dw-W*.04)+(mir?1:-1)*f*3;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.save();g.beginPath();g.rect(0,6,W,H-12);g.clip();g.drawImage(F,0,sy,S,sh,dx,0,dw,H);
    const sh2=g.createLinearGradient(0,0,0,H*.45);sh2.addColorStop(0,'rgba(0,0,20,.55)');sh2.addColorStop(1,'rgba(0,0,20,0)');g.fillStyle=sh2;g.fillRect(dx,0,dw,H*.45);
    if(f%2===0){g.fillStyle='rgba(255,255,255,.85)';const gx=dx+dw*(mir?.66:.34),gy=H*.52;g.fillRect(gx-14,gy,28,2);g.fillRect(gx,gy-10,2,22);}
    g.restore();
    g.fillStyle=PX_INK;g.fillRect(0,0,W,6);g.fillRect(0,H-6,W,6);g.fillStyle=col;g.fillRect(0,6,W,2);g.fillRect(0,H-8,W,2);
    if(ppl){g.save();g.scale(2,2);g.imageSmoothingEnabled=false;pxPPL(g,ppl,mir?PXC_W-70:6,PXC_H-20);g.restore();}
    fr.push(c);}
  ART_CUT.set(key,fr);if(ART_CUT.size>6)ART_CUT.delete(ART_CUT.keys().next().value);return fr;}

// 생성 컷인 이미지(가로 16:9) → 띠 비율로 가운데 자르고 4프레임 줌·흔들림·섬광
function artCutFramesImg(info,ppl,A){const key=A.id+'|img|'+ppl;let fr=ART_CUT.get(key);if(fr)return fr;const W=PXC_W*2,H=PXC_H*2;const col=STYLE_COL[info.style]||'#ffd23f';const I=A.cutin,iw=I.naturalWidth,ih=I.naturalHeight;fr=[];
  for(let f=0;f<4;f++){const [c,g]=cvs(W,H);const z=1+f*.018,sw=iw/z,shh=sw*H/W;const sx=(iw-sw)/2+(f%2?-6:6),sy=(ih-shh)/2;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.drawImage(I,sx,sy,sw,shh,0,0,W,H);
    if(f===1){g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,0,W,H);}
    g.fillStyle=PX_INK;g.fillRect(0,0,W,6);g.fillRect(0,H-6,W,6);g.fillStyle=col;g.fillRect(0,6,W,2);g.fillRect(0,H-8,W,2);
    if(ppl){g.save();g.scale(2,2);g.imageSmoothingEnabled=false;pxPPL(g,ppl,info.hand==='L'?PXC_W-70:6,PXC_H-20);g.restore();}
    fr.push(c);}
  ART_CUT.set(key,fr);if(ART_CUT.size>6)ART_CUT.delete(ART_CUT.keys().next().value);return fr;}
/* ----- 타이틀: 원화 배경 + 8인 라인업 + 코드 로고 (360×540) ----- */
const LOGO_FONT={P:['111110','110011','110011','111110','110000','110000','110000'],I:['11','11','11','11','11','11','11'],N:['110011','111011','111111','110111','110011','110011','110011'],
  G:['011110','110011','110000','110111','110011','110011','011111'],M:['1100011','1110111','1111111','1101011','1100011','1100011','1100011'],A:['011110','110011','110011','111111','110011','110011','110011'],
  S:['011111','110000','110000','011110','000011','000011','111110'],T:['111111','001100','001100','001100','001100','001100','001100'],E:['111111','110000','110000','111110','110000','110000','111111'],R:['111110','110011','110011','111110','111100','110110','110011']};
function logoMask(word,c){const ws=[...word].map(ch=>LOGO_FONT[ch][0].length);const W=ws.reduce((a,b)=>a+b,0)+(ws.length-1);const [m,g]=cvs(W*c,7*c);g.fillStyle='#000';let x=0;
  for(const ch of word){const L=LOGO_FONT[ch];L.forEach((row,y)=>{[...row].forEach((v,i)=>{if(v==='1')g.fillRect((x+i)*c,y*c,c,c);});});x+=L[0].length+1;}return m;}
function tintOf(m,fill){const [c,g]=cvs(m.width,m.height);g.drawImage(m,0,0);g.globalCompositeOperation='source-in';g.fillStyle=fill;g.fillRect(0,0,c.width,c.height);return c;}
function stamp(g,src,x,y,r){for(let a=0;a<16;a++){const t=a/16*Math.PI*2;g.drawImage(src,Math.round(x+Math.cos(t)*r),Math.round(y+Math.sin(t)*r));}for(let rr=r-1;rr>0;rr--)for(let a=0;a<8;a++){const t=a/8*Math.PI*2;g.drawImage(src,Math.round(x+Math.cos(t)*rr),Math.round(y+Math.sin(t)*rr));}g.drawImage(src,x,y);}
function logoWord(word,c){const m=logoMask(word,c);const pad=Math.round(c*1.4)+8;const [o,g]=cvs(m.width+pad*2,m.height+pad*2);
  const dep=Math.max(4,Math.round(c*.7));const ext=tintOf(m,'#051766'),blk=tintOf(m,'#05040f'),gold=tintOf(m,'#ffd23f'),gold2=tintOf(m,'#b8790f');
  for(let i=dep;i>0;i--)stamp(g,blk,pad+i*.6,pad+i,Math.round(c*.42)+2);
  for(let i=dep;i>0;i--)g.drawImage(ext,pad+i*.6,pad+i);
  stamp(g,blk,pad,pad,Math.round(c*.42)+2);stamp(g,gold2,pad,pad,Math.round(c*.24)+1);stamp(g,gold,pad-1,pad-1,Math.max(1,Math.round(c*.16)));
  const body=tintOf(m,'#00a1de');{const bg=body.getContext('2d');bg.globalCompositeOperation='source-in';const g2=bg.createLinearGradient(0,0,0,m.height);[[0,'#c9f5ff'],[.2,'#5fd0ff'],[.47,'#00a1de'],[.5,'#0b52bd'],[.82,'#0a2a8a'],[1,'#061c78']].forEach(([s,cc])=>g2.addColorStop(s,cc));bg.fillStyle=g2;bg.fillRect(0,0,m.width,m.height);
    bg.globalCompositeOperation='source-atop';bg.fillStyle='rgba(255,255,255,.22)';for(let i=-2;i<8;i++){bg.beginPath();bg.moveTo(i*c*5,0);bg.lineTo(i*c*5+c*1.6,0);bg.lineTo(i*c*5-c*2.4,m.height);bg.lineTo(i*c*5-c*4,m.height);bg.closePath();bg.fill();}
    bg.fillStyle='rgba(255,255,255,.75)';bg.fillRect(0,Math.round(c*.25),m.width,Math.max(1,Math.round(c*.18)));}
  g.drawImage(body,pad,pad);return {c:o,pad};}
let TLOGO=null;
function buildTLogo(){if(TLOGO)return TLOGO;const top=logoWord('PING',11),bot=logoWord('MASTER',7);const W=360,H=200;const [c,g]=cvs(W,H);
  // 뒤 폭발 광채
  g.save();g.translate(W/2,H*.48);for(let i=0;i<18;i++){g.rotate(Math.PI*2/18);g.fillStyle=i%2?'rgba(255,210,63,.85)':'rgba(255,255,255,.75)';g.beginPath();g.moveTo(0,-20);g.lineTo(9,-(i%3?120:150));g.lineTo(-9,-(i%3?120:150));g.closePath();g.fill();}g.restore();
  // 라켓 (PING 뒤 대각선)
  g.save();g.translate(W*.8,H*.3);g.rotate(.55);g.fillStyle='#05040f';g.fillRect(-9,14,18,52);g.fillStyle='#c98a4a';g.fillRect(-6,16,12,48);g.fillStyle='#8a5a2a';g.fillRect(-6,40,12,3);
  g.fillStyle='#05040f';g.beginPath();g.ellipse(0,-14,36,38,0,0,Math.PI*2);g.fill();g.fillStyle='#e8394a';g.beginPath();g.ellipse(0,-14,32,34,0,0,Math.PI*2);g.fill();g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.ellipse(-10,-26,10,14,-.5,0,Math.PI*2);g.fill();g.restore();
  const ty=14;g.drawImage(top.c,Math.round((W-top.c.width)/2),ty);g.drawImage(bot.c,Math.round((W-bot.c.width)/2),ty+Math.round(top.c.height-top.pad*1.35));
  TLOGO=c;return c;}
const TITLE={t0:0,city:null,cityAt:0,rk:0};
const TITLE_ORDER=['seoul','busan','incheon','daegu','daejeon','gwangju','gangneung','jeju'];
function titleSlots(sel){const o=TITLE_ORDER.filter(k=>k!==sel);
  // 뒤에서 앞으로: {도시, x, 발 y, 높이, 어둡게}
  return [[o[6],180,392,176,.5],[o[4],72,402,188,.42],[o[5],288,402,188,.42],[o[2],126,420,206,.3],[o[3],234,420,206,.3],[o[0],40,474,236,.14],[o[1],320,474,236,.14],[sel,180,528,300,0]]
    .map(a=>({k:a[0],x:a[1],y:a[2],h:a[3],dim:a[4]}));}
const TT_IMG=new Map();
function titleImg(k,h,dim){const A=artBIOf('ace:'+CITY[k].ace.name);if(!A||!A.card.naturalWidth)return null;const key=k+'|'+h+'|'+dim;let c=TT_IMG.get(key);if(c)return c;
  const w=Math.round(h*A.card.naturalWidth/A.card.naturalHeight);let g;[c,g]=cvs(w,h);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(A.card,0,0,w,h);
  if(dim){g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(5,12,50,${dim})`;g.fillRect(0,0,w,h);}TT_IMG.set(key,c);return c;}
const titleHD=()=>!!(ART.bi&&ART_BI.ready&&ART_BI.bg.title&&ART_BI.bg.title.naturalWidth);
function drawTitleHD(g,t,city){const W=360,H=540;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  if(TITLE.city!==city){TITLE.city=city;TITLE.cityAt=t;}
  const bg=ART_BI.bg.title;const bs=W/bg.naturalWidth,bh=bg.naturalHeight*bs;g.drawImage(bg,0,-Math.round(bh-H)+Math.round(Math.sin(t*.4)*4)-28,W,bh);
  // 조명 깜빡임
  for(let i=0;i<4;i++){const a=.1+.12*Math.max(0,Math.sin(t*1.3+i*1.7));const x=[40,110,250,330][i],y=[70,140,140,70][i];const rg=g.createRadialGradient(x,y,0,x,y,90);rg.addColorStop(0,`rgba(190,230,255,${a})`);rg.addColorStop(1,'rgba(190,230,255,0)');g.fillStyle=rg;g.fillRect(x-90,y-90,180,180);}
  const fl=g.createLinearGradient(0,H*.55,0,H);fl.addColorStop(0,'rgba(5,10,40,0)');fl.addColorStop(1,'rgba(5,10,40,.75)');g.fillStyle=fl;g.fillRect(0,H*.55,W,H*.45);
  // 캐릭터 라인업 (순차 등장 → 숨쉬기)
  const sl=titleSlots(city);sl.forEach((s,n)=>{const im=titleImg(s.k,s.h,s.dim);if(!im)return;const front=s.k===city;const st=front?TITLE.cityAt+.15:.25+n*.09;const k=ease3((t-st)/.45);if(k<=0)return;
    const from=s.x<180?-1:1;const x=s.x+(1-k)*from*(front?0:160),y=s.y+(front?(1-k)*60:0);const br=Math.sin(t*2.2+n)*.008;
    g.save();g.globalAlpha=front?k:Math.min(1,k*1.3);g.translate(x,y);g.scale(1-br*.4,1+br);g.drawImage(im,-im.width/2,-im.height*PUP_FOOT);g.restore();});
  // 로고: 쾅 박힘 → 흔들 → 주기적 광택
  const L=imgOK(ART_BI.bg.logo)?ART_BI.bg.logo:buildTLogo();const lw=L.naturalWidth?330:L.width,lh=L.naturalWidth?Math.round(330*L.naturalHeight/L.naturalWidth):L.height;const lt=t-.9;if(lt>0){const k=lt<.22?2.4-1.4*ease3(lt/.22):1;const sh=lt>.22&&lt<.4?(Math.random()-.5)*6:0;const fy=Math.sin(t*1.8)*2;
    g.save();g.translate(W/2+sh,104+fy);g.scale(k,k);g.globalAlpha=Math.min(1,lt/.12);g.drawImage(L,-lw/2,-lh/2,lw,lh);g.restore();
    if(lt<.35){g.fillStyle=`rgba(255,255,255,${.8*(1-lt/.35)})`;g.fillRect(0,0,W,H);}
    const sp=(t*.45)%1;if(sp<.3){const sx=-60+sp/.3*(W+120);g.save();g.globalCompositeOperation='lighter';const lg=g.createLinearGradient(sx-30,0,sx+30,0);lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,'rgba(255,240,200,.35)');lg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=lg;g.fillRect(sx-30,20,60,170);g.restore();}
    // 공 궤적
    const bp=(t*.33)%1;if(bp<.25){const q=bp/.25,bx=-20+q*(W+40),by=190-q*120;g.save();g.lineCap='round';for(let i=0;i<6;i++){g.strokeStyle=`rgba(190,235,255,${.5-i*.08})`;g.lineWidth=7-i;g.beginPath();g.moveTo(bx-20-i*12,by+11+i*6.6);g.lineTo(bx,by);g.stroke();}g.fillStyle='#ffffff';g.beginPath();g.arc(bx,by,6,0,Math.PI*2);g.fill();g.restore();}
    g.save();g.font='700 15px "Black Han Sans","Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=4;g.strokeStyle='#05040f';g.strokeText('핑마스터 · 탁구 구단 매니저',W/2+sh,204+fy);g.fillStyle='#ffd23f';g.fillText('핑마스터 · 탁구 구단 매니저',W/2+sh,204+fy);g.restore();}
  // 하단 시작 안내
  const ac=CITY[city].ace;g.fillStyle='rgba(5,8,30,.72)';g.fillRect(0,H-40,W,40);g.fillStyle=CITY[city].c;g.fillRect(0,H-40,W,2);
  g.save();g.font='700 15px "Black Han Sans","Noto Sans KR",sans-serif';g.textBaseline='middle';g.fillStyle='#ffffff';g.textAlign='left';g.fillText(`${CITY[city].ko} · ${ac.name}`,12,H-19);
  if(Math.floor(t*2)%2===0){g.fillStyle='#ffd23f';g.textAlign='right';g.fillText('▶ GAME START',W-12,H-19);}g.restore();}

/* ================= v14 동작 영상 프레임 · 생성 경기장 · 마스코트 · 이펙트 ================= */
// 10초 동작 시트 구간 (10fps 프레임 번호): 프롬프트의 시간표와 같음
const MOT_SEG={idle:[0,10,'pp'],fh:[10,20],bh:[20,30],block:[30,40],bblock:[30,40],smash:[40,55],cut:[55,65],serve:[65,80],stepR:[80,90,'loop'],stepL:[90,100,'loop']};
function motSeg(an,ch,view){if(an==='run'){const d=ch._mdir||1;const right=view==='back'?d>0:d<0;return MOT_SEG[right?'stepR':'stepL'];}
  if(an.startsWith('sv_'))return MOT_SEG.serve;return MOT_SEG[an]||null;}
function drawMot(g,mm,seg,an,t,x,foot,size,body,side,view,ch,def){const [a,b,mode]=seg;const n=b-a;let fi;if(!(t>=0))t=0;
  if(mode==='pp'){const k=Math.floor(t*mm.fps)%(n*2-2);fi=a+(k<n?k:n*2-2-k);}
  else if(mode==='loop'){fi=a+Math.floor(t*mm.fps*1.4)%n;}
  else{const T=pupTiming(an.startsWith('sv_')?an:an);const p=clamp(t/Math.max(.2,T.dur),0,.999);fi=a+Math.floor(p*n);}
  fi=clamp(fi|0,0,mm.n-1);const pi=mm.per?Math.floor(fi/mm.per):0,li=mm.per?fi%mm.per:fi;const sheet=mm.imgs?mm.imgs[pi]:mm.img;if(!sheet||!(sheet.naturalWidth||sheet.width))return null;const sx=(li%mm.cols)*mm.fw,sy=Math.floor(li/mm.cols)*mm.fh;
  const sc=actorH(size,body)/mm.ref;const dw=mm.fw*sc,dh=mm.fh*sc;const X=x-mm.cx*sc,Y=foot-mm.foot*sc;
  actorShadow(g,x,foot,actorH(size,body),body);
  pxrFxDraw(g,ch);
  const T=pupTiming(an);if(an==='smash'&&ch._ms!==ch.at&&t>=T.hit+.12){ch._ms=ch.at;pxrFxAdd(x,foot,'stomp',STYLE_COL[def.style]||'#ffd23f',body==='big'||body==='muscle',ch);vfxAdd('shockwave',x,foot,size==='near'?60:30,.45,true);}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(sheet,sx,sy,mm.fw,mm.fh,X,Y,dw,dh);g.restore();g.imageSmoothingEnabled=true;
  const lh=view==='back'?[dw*2*(side>0?.12:.88),dh*2*.22]:[dw*2*(side>0?.22:.78),dh*2*.5];
  return {w:dw*2,h:dh*2,fy:mm.foot*sc*2,_x:X,_y:Y,lh,pup:true,back:view==='back'};}

// 생성 경기장 → 월드 좌표 배경 (오프라인에서 탁구대 위치 보정 완료)
const ARENA_HD=new Map();
function buildArenaHD(k,spon){const A=typeof ART_BI!=='undefined'&&ART_BI.arena&&ART_BI.arena[k];if(!A||!imgOK(A.play))return null;
  const key=k+'|'+JSON.stringify(spon&&spon.title||'')+'|'+RES;if(ARENA_HD.has(key))return ARENA_HD.get(key);
  const [c,g]=mkCanvas(W*RES,A_H*RES);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(A.play,0,0,W*RES,A_H*RES);
  // 타이틀 스폰서: 탁구대 앞면 명판
  const sp=normSpon(spon,k);if(sp.title){g.save();g.scale(RES,RES);g.translate(0,A_TOP);g.fillStyle='rgba(255,210,63,.92)';g.fillRect(60,TB.yN+1,40,4);drawText3(g,sp.title.slice(0,10),80,TB.yN+.5,'#05070f',1,'center');g.restore();}
  ARENA_HD.set(key,c);return c;}
// 마스코트 원화 (없으면 도트)
const mascPic=(k,f)=>mascImg(k)||mascotSprite(k,f);
const mascImg=k=>{const m=typeof ART_BI!=='undefined'&&ART_BI.masc&&ART_BI.masc[k];return imgOK(m)?m:null;};
// 이펙트: 검은 배경 원화를 밝게 더하기(가산)로 얹음
const VFX=[];
function vfxAdd(kind,x,y,size,dur=.35,flat=false){const im=typeof ART_BI!=='undefined'&&ART_BI.vfx&&ART_BI.vfx[kind];if(!imgOK(im))return;VFX.push({im,x,y,size,dur,flat,t0:CLOCK});if(VFX.length>16)VFX.shift();}
function vfxDraw(g){if(!VFX.length)return;g.save();g.globalCompositeOperation='lighter';g.imageSmoothingEnabled=true;
  for(let i=VFX.length-1;i>=0;i--){const f=VFX[i];const a=(CLOCK-f.t0)/f.dur;if(a>=1||a<0){VFX.splice(i,1);continue;}
    const s=f.size*(.55+a*.7);g.globalAlpha=Math.min(1,(1-a)*1.6);const hh=f.flat?s*.38:s;g.drawImage(f.im,f.x-s/2,f.y-hh/2,s,hh);}
  g.restore();g.imageSmoothingEnabled=true;}

// 회전 이펙트: 강한 상·하회전 공에 소용돌이
function spinFx(g,b,bp,now){const sp=b.spin;if(!sp||b.fake||!(sp.k==='top'||sp.k==='back'||sp.k==='side')||(sp.s||0)<.6)return;const im=ART_BI.vfx&&ART_BI.vfx[sp.k==='top'?'spin_top':sp.k==='side'?'spin_side':'spin_back'];if(!imgOK(im))return;
  const y=bp.y-bp.h*hkOf(bp.v),s=(10+6*(sp.s||1))*WS*(.7+bp.v*.5);g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.55;g.translate(bp.x,y);g.rotate(now*(sp.k==='top'?-14:14));g.imageSmoothingEnabled=true;g.drawImage(im,-s/2,-s/2,s,s);g.restore();g.imageSmoothingEnabled=false;}
// 경기 중 마스코트 응원 이벤트도 원화로
{const _dm=drawMascotAt;drawMascotAt=function(g,k,x,foot,t,cheer,s=1){const im=mascImg(k);if(!im)return _dm(g,k,x,foot,t,cheer,s);const j=cheer?-Math.abs(Math.sin(t*10))*4*s:0;const z=26*s;
  g.fillStyle='rgba(0,0,0,.3)';g.fillRect(Math.round(x-7*s),foot-1,Math.round(14*s),2);g.save();g.imageSmoothingEnabled=true;g.drawImage(im,x-z/2,foot-z+j,z,z);g.restore();g.imageSmoothingEnabled=false;};}

/* ================= v12 생성 음악 재생 (aud/ 폴더) =================
   · 기존 코드 음악(Music)을 감싸서, 같은 이름의 생성 곡이 있으면 파일로 재생 · 없으면 코드 음악 유지
   · 곡 전환은 0.6초 교차 페이드 · 짧은 효과음악은 배경음을 잠시 낮추고 위에 겹침 */
const BGM_FILE={title:'bgm_title',office:'bgm_office',training:'bgm_match',tension:'bgm_clutch',champion:'bgm_champion',market:'bgm_market',
  win:'jingle_win',lose:'jingle_lose',seoul:'bgm_team_seoul',busan:'bgm_team_busan',incheon:'bgm_team_incheon',daegu:'bgm_team_daegu',
  daejeon:'bgm_team_daejeon',gwangju:'bgm_team_gwangju',gangneung:'bgm_team_gangneung',jeju:'bgm_team_jeju'};
const BGM_ONCE=new Set(['win','lose']);
const BGM={el:null,name:null,want:null,vol:.55,bad:new Set(),duck:1,fades:new Set(),
  has(name){const f=BGM_FILE[name];return !!(f&&typeof ART_MAN!=='undefined'&&ART_MAN.aud.includes(f)&&!this.bad.has(f));},
  fade(el,to,ms,done){const from=el.volume,t0=performance.now();const tick=()=>{const k=Math.min(1,(performance.now()-t0)/ms);el.volume=Math.max(0,Math.min(1,from+(to-from)*k));if(k<1)requestAnimationFrame(tick);else if(done)done();};requestAnimationFrame(tick);},
  play(name){this.want=name;if(!musicOn)return this.stop();if(this.name===name&&this.el&&!this.el.paused)return;
    const f=BGM_FILE[name];const el=new Audio(assetURL('aud/'+f+'.mp3'));el.loop=!BGM_ONCE.has(name);el.volume=0;el.preload='auto';
    el.onerror=()=>{if(this.el!==el)return;this.bad.add(f);this.el=null;this.name=null;if(this.want===name)Music._play(name);};
    Music._stopTimer();const old=this.el;this.el=el;this.name=name;if(old)this.kill(old,600);
    const p=el.play();if(p&&p.catch)p.catch(()=>{this.pending=true;});this.fade(el,this.vol*this.duck,600);},
  // 정리: 오류 핸들러를 먼저 떼고 멈춤 (src 비우기가 오류 이벤트를 일으켜 코드 음악이 같이 켜지던 문제 수정)
  kill(o,ms){o.onerror=null;this.fade(o,0,ms,()=>{o.pause();o.removeAttribute('src');try{o.load();}catch(_){}});},
  stop(){this.want=null;if(this.el){const o=this.el;this.el=null;this.name=null;this.kill(o,400);}},
  resume(){if(this.pending&&this.el&&musicOn){this.pending=false;const p=this.el.play();if(p&&p.catch)p.catch(()=>{this.pending=true;});}},
  // 효과음악: 배경음 0.25로 낮췄다가 복귀
  sting(f,dur=4){if(!musicOn||typeof ART_MAN==='undefined'||!ART_MAN.aud.includes(f))return;const s=new Audio(assetURL('aud/'+f+'.mp3'));s.volume=.8;const p=s.play();if(p&&p.catch)p.catch(()=>{});
    if(this.el){this.duck=.25;this.fade(this.el,this.vol*.25,200);clearTimeout(this._dk);this._dk=setTimeout(()=>{this.duck=1;if(this.el)this.fade(this.el,this.vol,800);},dur*1000);}}
};
// 기존 Music 감싸기
Music._play=Music.play.bind(Music);Music._start=Music.start.bind(Music);Music._stopTimer=Music.stopTimer.bind(Music);
Music.play=function(name){if(BGM.has(name)){this.want=name;this._stopTimer();BGM.play(name);return;}BGM.stop();this._play(name);};
Music.start=function(){if(this.want&&BGM.has(this.want)){this._stopTimer();BGM.play(this.want);return;}if(BGM.el){const o=BGM.el;BGM.el=null;BGM.name=null;BGM.kill(o,300);}this._start();};
Music.stopTimer=function(){this._stopTimer();if(!musicOn)BGM.stop();};
Music.stop=function(){this.want=null;this._stopTimer();BGM.stop();};
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>BGM.resume(),{passive:true}));
// 효과음 중 멜로디성 소리는 생성 효과음악이 있으면 생략 (음악이 두 겹으로 들리는 문제 방지)
const _sfx=sfx;sfx=function(k){if((k==='win'||k==='special'||k==='lvup')&&musicOn&&typeof ART_MAN!=='undefined'&&ART_MAN.aud.includes(k==='special'?'jingle_special':'jingle_win')&&k!=='lvup'){if(k==='special')noise(.25,.05,0,null,2500);return;}return _sfx(k);};

/* ================= v15 생성 미디어 통합 마감 =================
   · 공 가림 투시 창 (랠리 중 내 선수 85% + 공 주변만 투명)
   · 생성 경기장 광고판: 판마다 좌표 고정 + 원근 맞춤 광고
   · 도트 잔재 교체: 미리보기 장면 · 작은 선수 · 마스코트 · 이벤트 장면 · 경기 시작 비행 장면
   · 컷인 재구성: VS · 위기 클로즈업 · 필살기 · 결과 (매끈한 연출 + 원화 · 영상 프레임)
   · 카드 배경 · 테두리 벡터화 · 경기 중 문구 글꼴 */
const FONT_D='"Black Han Sans","Noto Sans KR",sans-serif',FONT_B='"Noto Sans KR",sans-serif',FONT_N='Teko,"Do Hyeon",sans-serif';
const HD_CACHES=[];const hdCache=()=>{const m=new Map();HD_CACHES.push(m);return m;};
// 글꼴이 늦게 도착하면 캔버스에 구운 글자를 다시 그림
if(document.fonts&&document.fonts.load){Promise.all(['40px "Black Han Sans"','600 30px Teko','900 20px "Noto Sans KR"'].map(f=>document.fonts.load(f).catch(()=>{}))).then(()=>{HD_CACHES.forEach(m=>m.clear());if(typeof artBump==='function')artBump();});}
const ez=k=>1-Math.pow(1-clamp(k,0,1),3);
const qlerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function strokeText(g,txt,x,y,size,fill,o={}){g.save();g.font=`${o.weight||''} ${size}px ${o.font||FONT_D}`.trim();g.textAlign=o.align||'center';g.textBaseline=o.base||'middle';
  if(o.max){const w=g.measureText(txt).width;if(w>o.max){g.translate(x,y);g.scale(o.max/w,1);x=0;y=0;}}
  g.lineJoin='round';g.lineWidth=o.sw??Math.max(1.5,size*.16);g.strokeStyle=o.stroke||'#05040f';g.strokeText(txt,x,y);
  if(o.grad){const gr=g.createLinearGradient(0,y-size/2,0,y+size/2);o.grad.forEach((c,i)=>gr.addColorStop(i/(o.grad.length-1),c));g.fillStyle=gr;}else g.fillStyle=fill;g.fillText(txt,x,y);g.restore();}
function drawFitV(g,img,cx,footY,h){if(!img)return;const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;if(!iw)return;const w=h*iw/ih;g.drawImage(img,cx-w/2,footY-h,w,h);}
function coverImgV(g,img,x,y,w,h,z=1,fy=.5){const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;const s=Math.max(w/iw,h/ih)*z;const dw=iw*s,dh=ih*s;g.drawImage(img,x+(w-dw)/2,y+(h-dh)*fy,dw,dh);}

/* ----- 1. 공 가림 투시 창 ----- */
const OCC={c:null,g:null};
function occLayer(g){const cv=g.canvas;if(!OCC.c||OCC.c.width!==cv.width||OCC.c.height!==cv.height){OCC.c=document.createElement('canvas');OCC.c.width=cv.width;OCC.c.height=cv.height;OCC.g=OCC.c.getContext('2d');}
  const L=OCC.g;L.setTransform(1,0,0,1,0,0);L.clearRect(0,0,OCC.c.width,OCC.c.height);L.setTransform(g.getTransform());L.imageSmoothingEnabled=false;return L;}
function occFlush(g,L,ball){
  if(ball){const R=11+8*clamp(ball.v,0,1);L.save();L.globalCompositeOperation='destination-out';const gr=L.createRadialGradient(ball.x,ball.y,0,ball.x,ball.y,R);
    gr.addColorStop(0,'rgba(0,0,0,.92)');gr.addColorStop(.5,'rgba(0,0,0,.75)');gr.addColorStop(1,'rgba(0,0,0,0)');L.fillStyle=gr;L.fillRect(ball.x-R,ball.y-R,R*2,R*2);L.restore();}
  g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(OCC.c,0,0);g.restore();}

/* ----- 2. 광고판: 원근 맞춤 ----- */
const AD_PANEL=hdCache();
function adPanel(en,mode,w){const key=en+'|'+mode+'|'+w;let c=AD_PANEL.get(key);if(c)return c;const H=72;const B=en==='AD'?null:brandOf(en);let g;
  if(mode==='sl'){const [m,mg]=cvs(10,10);mg.font=`46px ${FONT_D}`;const tw=Math.ceil(mg.measureText(B.sl).width);[c,g]=cvs(tw+w*2,H);g.fillStyle='#07091a';g.fillRect(0,0,c.width,H);
    g.font=`46px ${FONT_D}`;g.textBaseline='middle';g.fillStyle=B.fg==='#ffffff'||B.fg==='#f4f6ff'?(B.bg==='#f4f6ff'?'#2a6ae0':mixc(B.bg,'#ffffff',.4)):B.fg;g.fillText(B.sl,w,H/2+3);}
  else{[c,g]=cvs(w,H);
    if(mode==='ad'){g.fillStyle='#0b1020';g.fillRect(0,0,w,H);g.font=`700 34px ${FONT_B}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#6a76a0';g.fillText('광고 문의',w/2,H/2+2);}
    else if(mode.startsWith('ev:')){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#fff3a0');gr.addColorStop(1,'#ffb800');g.fillStyle=gr;g.fillRect(0,0,w,H);
      g.font=`48px ${FONT_D}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#1a0a00';const tx=mode.slice(3);const tw=g.measureText(tx).width;if(tw>w*.92){g.translate(w/2,0);g.scale(w*.92/tw,1);g.fillText(tx,0,H/2+3);}else g.fillText(tx,w/2,H/2+3);}
    else{g.fillStyle=B.bg;g.fillRect(0,0,w,H);const ix=Math.max(8,w*.05);drawIcon(g,B.ic,ix,12,B.fg,B.bg,6);g.font=`50px ${FONT_D}`;g.textBaseline='middle';g.fillStyle=B.fg;
      const tx=B.ko,avail=w-ix-60;const tw=g.measureText(tx).width;g.save();g.translate(ix+58,H/2+3);if(tw>avail)g.scale(avail/tw,1);g.fillText(tx,0,0);g.restore();}}
  // LED 도트 질감
  g.fillStyle='rgba(0,0,0,.22)';for(let x=0;x<c.width;x+=4)g.fillRect(x,0,1,H);for(let y=0;y<H;y+=4)g.fillRect(0,y,c.width,1);
  const hl=g.createLinearGradient(0,0,0,H);hl.addColorStop(0,'rgba(255,255,255,.22)');hl.addColorStop(.45,'rgba(255,255,255,0)');g.fillStyle=hl;g.fillRect(0,0,c.width,H);
  AD_PANEL.set(key,c);if(AD_PANEL.size>80)AD_PANEL.delete(AD_PANEL.keys().next().value);return c;}
// 사각형 이미지를 임의의 사각형(원근)에 붙임: 세로 띠로 나눠 각각 아핀 변환
function drawQuad(g,img,q,n=10){const iw=img.width,ih=img.height;const sw=iw/n;
  for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n;const P0=qlerp(q[0],q[1],t0),P1=qlerp(q[0],q[1],t1),Q0=qlerp(q[3],q[2],t0),Q1=qlerp(q[3],q[2],t1);
    const BL=[(Q0[0]+Q1[0]-P1[0]+P0[0])/2,(Q0[1]+Q1[1]-P1[1]+P0[1])/2];
    const a=(P1[0]-P0[0])/sw,b=(P1[1]-P0[1])/sw,c=(BL[0]-P0[0])/ih,d=(BL[1]-P0[1])/ih;const sx=sw*i;
    g.save();g.transform(a,b,c,d,P0[0]-a*sx,P0[1]-b*sx);g.drawImage(img,sx,0,Math.min(sw+1,iw-sx),ih,sx,0,Math.min(sw+1,iw-sx),ih);g.restore();}}
const AD_TMP=[];
function adBoardsOf(k){const A=typeof ART_MAN!=='undefined'&&ART_MAN.arena&&ART_MAN.arena[k];return A&&A.ads||null;}
function drawAdBoards(g,k,spon,t,ev){const BD=adBoardsOf(k);if(!BD)return;const sp=normSpon(spon,k);
  const fronts=[...(sp.led||[])];const sides=(sp.banner&&sp.banner.length?[...sp.banner]:[...fronts]);
  const nf=BD.filter(b=>!b.side).length;const base=['PING','MASTER'];
  while(fronts.length<nf)fronts.push(sp.mine&&fronts.length<nf&&(sp.led||[]).length<4?'AD':base[fronts.length%2]);if(!sides.length)sides.push('PING','MASTER');
  let fi=0,si=0;g.save();g.imageSmoothingEnabled=true;
  BD.forEach((b,i)=>{const q=b.q;const w=Math.max(24,Math.round(72*Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])/Math.max(1,Math.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1]))));const W=Math.min(400,w);
    let img;if(ev){img=Math.floor(t*4+i)%2?adPanel('PING','ev:'+ev,W):adPanel('PING','ev:'+ev,W);if(Math.floor(t*6+i)%3===0)img=adPanel(b.side?sides[0]:fronts[0],'logo',W);}
    else{const list=b.side?sides:fronts;const ph=(t+i*1.3)%7;const en=list[((b.side?si++:fi++)+Math.floor((t+i*1.3)/7))%list.length];
      if(en==='AD')img=adPanel('AD','ad',W);
      else if(ph<4||b.side)img=adPanel(en,'logo',W);
      else{const strip=adPanel(en,'sl',W);let T=AD_TMP[i];const h0=strip.height,w0=Math.round(W*h0/72);if(!T||T.width!==w0||T.height!==h0){T=document.createElement('canvas');T.width=w0;T.height=h0;AD_TMP[i]=T;}const tg=T.getContext('2d');tg.clearRect(0,0,w0,h0);
        const off=((ph-4)/3)*(strip.width-w0);tg.drawImage(strip,-off,0);img=T;}}
    g.globalAlpha=.97;drawQuad(g,img,q,b.side?14:8);
    g.globalAlpha=.16;g.globalCompositeOperation='lighter';drawQuad(g,img,q,4);g.globalCompositeOperation='source-over';g.globalAlpha=1;});
  g.restore();g.imageSmoothingEnabled=true;}

/* ----- 3. 경기 중 문구 · 큰 글씨: 굵은 외곽선 글꼴 ----- */
drawPops=function(g,list){for(let i=list.length-1;i>=0;i--){const p=list[i];const a=CLOCK-p.t0;if(a>1){list.splice(i,1);continue;}
  const yy=p.y-a*14;const sc=a<.12?1.4-a*3.3:1;g.save();g.font=`9px ${FONT_D}`;const tw=g.measureText(p.txt).width;const x=clamp(p.x,tw/2+3,W-tw/2-3);g.translate(x,yy);g.scale(sc,sc);
  g.globalAlpha=a>.75?(1-a)*4:1;strokeText(g,p.txt,0,0,9,p.col,{sw:2.6});g.restore();}};
bigText=function(g,txt,col='#ffd23f',y=H/2,size=16){const s=size*1.5;strokeText(g,txt,W/2,y,s,col,{sw:s*.2,max:150,grad:col==='#ffd23f'?['#fffbd0','#ffd23f','#ff8a1a']:null});};

/* ----- 4. 대사창: 말하는 사람 초상 · 팀 컬러 이름표 ----- */
function speakerOf(who){const tok=(who||'').split(' · ')[0].trim();let img=null,col='#00a1de';
  if(typeof ART_BI!=='undefined'&&ART_BI.ready){const A=Object.values(ART_BI.ace).find(x=>x.name===tok);if(A&&imgOK(A.portrait))img=A.portrait;}
  const ac=CITIES.find(c=>c.ace.name===tok);if(ac)col=ac.c;
  const mine=typeof S!=='undefined'&&S&&S.players&&S.players.find(p=>p.name===tok);if(mine){col=uniMe().c;if(!img){const f=artFace(artWho(mine));if(f)img=f;}}
  const cc=CITIES.find(c=>c.ko===tok);if(cc){col=cc.c;if(!img)img=mascImg(cc.k);}
  return {img,col};}
cutText=function(p){const box=$('#cutText');if(p&&p.line){box.hidden=false;$('#cutWho').textContent=p.who||'';$('#cutLine').textContent=p.line;const sp=speakerOf(p.who);
    box.style.setProperty('--tc',sp.col);const f=$('#cutFace');if(f){f.hidden=!sp.img;if(sp.img)f.src=sp.img.src;}box.classList.remove('pop');void box.offsetWidth;box.classList.add('pop');}else box.hidden=true;};

/* ----- 5. 도트 잔재 교체: 작은 선수 · 마스코트 · 미리보기 장면 · 이벤트 장면 ----- */
{const _rig=rigHTML;rigHTML=(def,cls='')=>{const A=typeof ART_BI!=='undefined'&&artBIOf(artWho(def));return A&&imgOK(A.front)?`<img class="rigspr hdspr ${cls}" src="${A.front.src}" alt="" draggable="false">`:_rig(def,cls);};}
{const _m=mascotHTML;mascotHTML=(k,cls='')=>{const im=mascImg(k);return im?`<img class="masc hdmasc ${cls}" src="${im.src}" alt="" draggable="false">`:_m(k,cls);};}
const SCN_BG={press:'bg_club',board:'bg_club',fired:'bg_home',champ:null};
function sceneImg(name){const L=typeof ART_MAN!=='undefined'&&ART_MAN.scene||[];if(L.includes(name)){ART_BI.scn=ART_BI.scn||{};let im=ART_BI.scn[name];if(!im){im=new Image();im.src=assetURL(`img/scene/${name}.webp`);ART_BI.scn[name]=im;}return im;}return null;}
{const _sc=sceneHTML;sceneHTML=(name,o={},cls='scene',h=90)=>{
  if(typeof ART_BI==='undefined'||!ART_BI.ready||!ART.bi)return _sc(name,o,cls,h);
  if(name==='office')return '';
  const ok=['matchup','arenaview'].includes(name)?!!(ART_BI.arena&&ART_BI.arena[o.arena]):['press','board','fired','champ'].includes(name);
  if(!ok)return _sc(name,o,cls,h);
  if(['press','board','fired','champ'].includes(name))return `<canvas class="evbg hdcv" width="540" height="960" data-hds="${esc(JSON.stringify({n:name,o,h}))}" aria-hidden="true"></canvas>`;
  return `<canvas class="${cls} hdcv" width="640" height="${h*4}" data-hds="${esc(JSON.stringify({n:name,o,h}))}" aria-hidden="true"></canvas>`;};}
function arenaGeom(k){const p=ART_MAN.arena[k];const PFk=v=>v>=0&&v<=1?v/(v+p.k*(1-v)):v>1?1+(v-1)*p.k:v/p.k;const VYk=v=>p.yF+(196-p.yF)*PFk(v);const HWk=v=>p.hwF+(62-p.hwF)*PFk(v);
  return {oFoot:VYk(O_V),farH:2*HWk(O_V)*1.1,tableTop:p.yF};}
function bestArtPlayers(n=3){return [...S.players].sort((a,b)=>ovr(b)-ovr(a)).filter(p=>{const A=artBIOf(artWho(p));return A&&imgOK(A.front);}).slice(0,n);}
function drawHDScene(cv){const d=JSON.parse(cv.dataset.hds);const g=cv.getContext('2d');const W2=cv.width,H2=cv.height;const n=d.n,o=d.o;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  const need=[];const want=im=>{if(im&&!im.complete)need.push(im);return im;};
  if(n==='matchup'||n==='arenaview'){const A=ART_BI.arena[o.arena];want(A.play);if(need.length){need[0].addEventListener('load',()=>drawHDScene(cv),{once:true});return;}
    if(!imgOK(A.play))return;const geo=arenaGeom(o.arena);const sc=4;const hW=d.h;const y0=n==='matchup'?geo.oFoot-hW*.62:geo.oFoot-hW*.42;
    const p=A.p;const oldTB={...TB};TB.yF=p.yF;TB.hwF=p.hwF;TB.k=p.k;
    g.drawImage(A.play,0,(A_TOP+y0)/A_H*A.play.naturalHeight,A.play.naturalWidth,hW/A_H*A.play.naturalHeight,0,0,W2,H2);
    g.save();g.setTransform(sc,0,0,sc,0,-y0*sc);drawAdBoards(g,o.arena,o.spon,1.2,null);
    if(n==='matchup'&&o.oWho){const OA=artBIOf(o.oWho);if(OA&&imgOK(OA.front)){g.imageSmoothingEnabled=true;actorShadow(g,80,geo.oFoot,geo.farH,'std');drawFitV(g,OA.front,80,geo.oFoot,geo.farH);}}
    g.restore();Object.assign(TB,oldTB);return;}
  // 이벤트 장면: 생성 장면 이미지 → 없으면 화면 배경으로 임시 대체
  let bg=sceneImg(n);if(!bg||(bg.complete&&!bg.naturalWidth)){bg=n==='champ'?(ART_BI.arena[o.city||S.city]||{}).vs:ART_BI.bg[SCN_BG[n]];}
  want(bg);const ps=n==='champ'?bestArtPlayers(3):[];ps.forEach(p=>want(artBIOf(artWho(p)).front));
  if(need.length){need[0].addEventListener('load',()=>drawHDScene(cv),{once:true});return;}
  if(imgOK(bg))coverImgV(g,bg,0,0,W2,H2,1,.45);else{g.fillStyle='#0b1442';g.fillRect(0,0,W2,H2);}
  const tint={board:o.mood==='angry'?'rgba(120,10,20,.38)':'rgba(5,10,40,.35)',fired:'rgba(20,30,60,.5)',press:'rgba(5,10,40,.25)',champ:'rgba(5,10,40,.15)'}[n];g.fillStyle=tint;g.fillRect(0,0,W2,H2);
  if(n==='fired'){g.globalCompositeOperation='saturation';g.fillStyle='#808080';g.globalAlpha=.7;g.fillRect(0,0,W2,H2);g.globalAlpha=1;g.globalCompositeOperation='source-over';
    g.strokeStyle='rgba(180,200,255,.35)';g.lineWidth=2;const R=rng(5);for(let i=0;i<60;i++){const x=R()*W2,y=R()*H2;g.beginPath();g.moveTo(x,y);g.lineTo(x-6,y+26);g.stroke();}}
  if(n==='press'){const R=rng(9);for(let i=0;i<7;i++){const x=R()*W2,y=R()*H2*.7;const gr=g.createRadialGradient(x,y,0,x,y,40);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x-40,y-40,80,80);}}
  if(n==='board'){const gr=g.createRadialGradient(W2/2,H2/2,H2*.2,W2/2,H2/2,W2*.7);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=gr;g.fillRect(0,0,W2,H2);
    g.fillStyle='rgba(5,8,25,.85)';for(let i=0;i<6;i++){const x=W2*(.12+i*.15),y=H2*.78;g.beginPath();g.arc(x,y-H2*.16,H2*.07,0,Math.PI*2);g.fill();g.fillRect(x-H2*.1,y-H2*.08,H2*.2,H2*.3);}
    g.fillStyle='#2a1a10';g.fillRect(0,H2*.86,W2,H2*.14);}
  const tall=H2>W2;ps.forEach((p,i)=>{const A=artBIOf(artWho(p));const cx=ps.length===1?W2*.5:W2*(.25+i*.25);const h=(tall?H2*.42:H2*(ps.length===1?1.15:.95))*(i===1?1.08:1);drawFitV(g,A.front,cx,tall?H2*.66+(i===1?12:0):H2*(ps.length===1?1.22:1.04),h);});
  // 기자회견: 생성 장면에 이미 단상 · 마이크가 있어 덧그리지 않음 (감독 = 플레이어 본인)
  if(n==='champ'){const R=rng(3);const cf=['#ff5a6a','#ffd23f','#4cc3ee','#41e08f','#ffffff'];for(let i=0;i<90;i++){g.save();g.translate(R()*W2,R()*H2);g.rotate(R()*6);g.fillStyle=cf[i%5];g.fillRect(-6,-3,12,6);g.restore();}
    const tr=ART_BI.bg.trophy;if(imgOK(tr))drawFitV(g,tr,W2/2,H2>W2?H2*.4:H2*.5,H2>W2?H2*.22:H2*.45);}}
{const _h=hydrateArt;hydrateArt=function(root){_h(root);if(!root||!root.querySelectorAll)return;root.querySelectorAll('canvas[data-hds]').forEach(cv=>{try{drawHDScene(cv);}catch(e){}});};}

/* ----- 6. 카드: 매끈한 배경 · 벡터 테두리 ----- */
const CARD_BG=hdCache(),CARD_FR=hdCache();
function cardBgHD(info,scene){if(typeof ART_BI==='undefined'||!ART_BI.ready)return null;const key=[info.city,info.uni&&info.uni.c,info.style,scene].join('|');let c=CARD_BG.get(key);if(c)return c;
  const W2=360,H2=504;let g;[c,g]=cvs(W2,H2);const u=info.uni||{c:'#2a3a8a'};const col=STYLE_COL[info.style]||'#ffd23f';
  const gr=g.createLinearGradient(0,0,0,H2);gr.addColorStop(0,shade(u.c,.55));gr.addColorStop(.6,shade(u.c,.25));gr.addColorStop(1,'#05081e');g.fillStyle=gr;g.fillRect(0,0,W2,H2);
  const A=ART_BI.arena&&ART_BI.arena[info.city];if(A&&imgOK(A.play)){g.save();g.globalAlpha=.55;try{g.filter='blur(2px)';}catch(e){}g.imageSmoothingEnabled=true;coverImgV(g,A.play,0,0,W2,H2*.75,1.15,.28);g.restore();g.filter='none';
    const fd=g.createLinearGradient(0,H2*.35,0,H2*.78);fd.addColorStop(0,'rgba(5,8,30,0)');fd.addColorStop(1,'rgba(5,8,30,.9)');g.fillStyle=fd;g.fillRect(0,H2*.35,W2,H2*.43);}
  const rg=g.createRadialGradient(W2/2,H2*.5,10,W2/2,H2*.5,W2*.62);rg.addColorStop(0,mixc(col,'#ffffff',.3)+'aa');rg.addColorStop(1,'rgba(0,0,0,0)');g.globalCompositeOperation='lighter';g.globalAlpha=.45;g.fillStyle=rg;g.fillRect(0,0,W2,H2);
  g.globalAlpha=.07;g.fillStyle='#ffffff';for(let i=0;i<4;i++){g.beginPath();const x=40+i*95;g.moveTo(x,0);g.lineTo(x+40,0);g.lineTo(x-80,H2);g.lineTo(x-120,H2);g.closePath();g.fill();}
  g.globalAlpha=1;g.globalCompositeOperation='source-over';CARD_BG.set(key,c);if(CARD_BG.size>30)CARD_BG.delete(CARD_BG.keys().next().value);return c;}
function cardFrameHD(info){const key=JSON.stringify([info.name,info.lv,info.talent,info.style,info.hand,info.team,info.arch,info.custom,info.uni&&info.uni.c]);let c=CARD_FR.get(key);if(c)return c;
  const W2=360,H2=504;let g;[c,g]=cvs(W2,H2);const rr=PX_RARE[info.talent]||PX_RARE.B;const u=info.uni||{c:'#2a3a8a',c2:'#ffffff'};const col=STYLE_COL[info.style]||'#ffd23f';
  const pl=g.createLinearGradient(0,H2-170,0,H2);pl.addColorStop(0,'rgba(5,6,24,0)');pl.addColorStop(.45,'rgba(5,6,24,.82)');pl.addColorStop(1,'rgba(5,6,24,.97)');g.fillStyle=pl;g.fillRect(0,H2-170,W2,170);
  // 팀 컬러 사선 띠
  g.fillStyle=u.c;g.beginPath();g.moveTo(0,H2-108);g.lineTo(W2,H2-128);g.lineTo(W2,H2-122);g.lineTo(0,H2-102);g.closePath();g.fill();
  if(info.arch){g.save();g.font=`900 19px ${FONT_B}`;const tw=g.measureText(info.arch).width;g.translate(20,H2-104);g.transform(1,0,-.25,1,0,0);g.fillStyle=col;g.fillRect(0,0,tw+22,30);g.strokeStyle='#05040f';g.lineWidth=3;g.strokeRect(0,0,tw+22,30);
    g.fillStyle='#120a1a';g.textBaseline='middle';g.fillText(info.arch,11,16);g.restore();}
  strokeText(g,info.name||'',22,H2-50,46,'#fff',{align:'left',sw:6,grad:['#ffffff','#fff3a0','#ffc93a'],max:W2-44});
  g.font=`700 17px ${FONT_B}`;g.textBaseline='middle';g.fillStyle='#c9d3f5';g.textAlign='left';
  g.fillText(`${info.lv?'Lv.'+info.lv:info.custom?'연습생':'에이스'} · ${(STYLES[info.style]||{}).ko||''} · ${info.hand==='L'?'왼손':'오른손'}`,22,H2-18);
  g.font=`600 26px ${FONT_N}`;g.textAlign='right';g.fillStyle=mixc(u.c2==='#ffffff'?'#bff4ff':u.c2,'#ffffff',.3);g.fillText((info.team||'').slice(0,12),W2-20,H2-16);
  // 레어도 테두리
  const bw=8;const bg=g.createLinearGradient(0,0,W2,H2);bg.addColorStop(0,rr[0]);bg.addColorStop(.35,rr[1]);bg.addColorStop(.7,rr[2]);bg.addColorStop(1,rr[1]);
  g.lineWidth=bw;g.strokeStyle=bg;g.strokeRect(bw/2,bw/2,W2-bw,H2-bw);g.lineWidth=2;g.strokeStyle='#05040f';g.strokeRect(1,1,W2-2,H2-2);g.strokeRect(bw+1,bw+1,W2-bw*2-2,H2-bw*2-2);
  for(const [x,y] of [[0,0],[W2,0],[0,H2],[W2,H2]]){g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle=rr[1];g.strokeStyle='#05040f';g.lineWidth=2;g.fillRect(-11,-11,22,22);g.strokeRect(-11,-11,22,22);g.restore();}
  const ns=TALENT_STARS[info.talent]||3;for(let i=0;i<ns;i++){const x=30+i*25,y=32;g.save();g.translate(x,y);g.beginPath();for(let k=0;k<10;k++){const r=k%2?5:11,a=-Math.PI/2+k*Math.PI/5;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();
    g.fillStyle='#ffd23f';g.strokeStyle='#4a1a04';g.lineWidth=2.5;g.fill();g.stroke();g.restore();}
  CARD_FR.set(key,c);if(CARD_FR.size>40)CARD_FR.delete(CARD_FR.keys().next().value);return c;}

/* ----- 7. 컷인 재구성 (생성 경기장일 때) ----- */
const CUTU=()=>({top:-CUT_OFF(),y0:-CUT_OFF()+30,y1:-CUT_OFF()+CH-98});
const vsImg=()=>{const A=ART_BI.arena&&ART_BI.arena[M.arena];return A&&imgOK(A.vs)?A.vs:null;};
function fullArt(info){const A=artBIOf(artWhoInfo(info));return A&&imgOK(A.card)?A.card:illustCard(info);}
function sceneFrame(info,scene,t,loop){const A=artBIOf(artWhoInfo(info));if(A){ensureSeq(A,scene);const q=A.seq[scene];if(q&&q.f.length){const n=q.f.length;let i=Math.floor(t*q.fps);i=loop?(i%(n*2-2)<n?i%(n*2-2):n*2-2-i%(n*2-2)):Math.min(i,n-1);return {img:q.f[i],seq:true};}
  if(imgOK(A.card))return {img:A.card,seq:false};}return {img:illustCard(info),seq:false,card:true};}
function raysV(g,cx,cy,col,t,n=26,alpha=.5){const R=rng(11);g.save();g.globalAlpha=alpha;g.fillStyle=col;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+t*.4+R()*.1;const w=.025+R()*.05;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a-w)*400,cy+Math.sin(a-w)*400);g.lineTo(cx+Math.cos(a+w)*400,cy+Math.sin(a+w)*400);g.closePath();g.fill();}g.restore();}
function bgVS(g,t,dim=.4){const U=CUTU();const V=vsImg();g.imageSmoothingEnabled=true;if(V)coverImgV(g,V,0,U.top,160,CH,1.05+t*.03);else{g.fillStyle='#0b1442';g.fillRect(0,U.top,160,CH);}g.fillStyle=`rgba(5,8,30,${dim})`;g.fillRect(0,U.top,160,CH);}
function confettiV(g,t,n=60){const U=CUTU();const R=rng(7);const cf=['#ff5a6a','#ffd23f','#4cc3ee','#41e08f','#ffffff'];for(let i=0;i<n;i++){const x=(R()*170+Math.sin(t*2+i)*6)%170-5,y=U.top+((R()*CH+t*(40+i%3*25))%CH);g.save();g.translate(x,y);g.rotate(t*(3+i%4)+i);g.fillStyle=cf[i%5];g.fillRect(-2,-1,4,2);g.restore();}}
function rainV(g,t){const U=CUTU();const R=rng(4);g.strokeStyle='rgba(170,200,255,.55)';g.lineWidth=.7;for(let i=0;i<70;i++){const x=R()*170,y=U.top+((R()*CH+t*220)%CH);g.beginPath();g.moveTo(x,y);g.lineTo(x-2,y+9);g.stroke();}}
function star4v(g,x,y,r,col){g.fillStyle=col;g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.25,y-r*.25);g.lineTo(x+r,y);g.lineTo(x+r*.25,y+r*.25);g.lineTo(x,y+r);g.lineTo(x-r*.25,y+r*.25);g.lineTo(x-r,y);g.lineTo(x-r*.25,y-r*.25);g.closePath();g.fill();}
function twinklesV(g,t,n=14,col='#ffffff'){const U=CUTU();const R=rng(21);for(let i=0;i<n;i++){const x=R()*160,y=U.y0+R()*(U.y1-U.y0);const k=(Math.sin(t*5+i*1.7)+1)/2;if(k<.3)continue;g.globalAlpha=k;star4v(g,x,y,1.5+k*2.5,col);}g.globalAlpha=1;}
{const _intro=cutIntro;cutIntro=function(){if(!M.hd)return _intro();const a=uniMe().c,b=M.oUni.c;const PI=cardInfoP(M.pl,'fire'),AI=cardInfoAce(M.ace,M.oi,'fire');
  const PA=artBIOf(artWhoInfo(PI)),OA=artBIOf(artWhoInfo(AI));const pImg=PA&&imgOK(PA.front)?PA.front:fullArt(PI),oImg=OA&&imgOK(OA.front)?OA.front:fullArt(AI);
  return [{dur:2.6,who:M.ace.name+' · '+M.oc.club,line:M.ace.line,sfx:'cut-in',draw:(g,t)=>{const U=CUTU();bgVS(g,t,.25);const mid=U.top+CH*.46;
    g.save();g.globalAlpha=.5;g.fillStyle=b;g.beginPath();g.moveTo(0,U.top);g.lineTo(160,U.top);g.lineTo(160,mid-22);g.lineTo(0,mid+22);g.closePath();g.fill();
    g.fillStyle=a;g.beginPath();g.moveTo(0,mid+22);g.lineTo(160,mid-22);g.lineTo(160,U.top+CH);g.lineTo(0,U.top+CH);g.closePath();g.fill();g.restore();
    const sl=ez((t-.05)/.35);g.save();g.globalCompositeOperation='lighter';g.strokeStyle='#ffffff';g.lineWidth=2+Math.sin(t*20);g.globalAlpha=sl;g.beginPath();g.moveTo(0,mid+22);g.lineTo(160*sl,mid+22-44*sl);g.stroke();g.restore();
    g.imageSmoothingEnabled=true;const eo=ez((t-.12)/.32),ep=ez((t-.3)/.32);
    g.save();g.globalAlpha=Math.min(1,eo*1.5);drawFitV(g,oImg,210-eo*96,mid-6,(U.y1-U.y0)*.5);g.restore();
    g.save();g.globalAlpha=Math.min(1,ep*1.5);drawFitV(g,pImg,-60+ep*104,U.y1+4,(U.y1-U.y0)*.68);g.restore();
    strokeText(g,M.oc.en,150,U.y0+30,13,b,{align:'right',font:FONT_N,sw:3,max:90});strokeText(g,CITY[S.city].en,10,U.y1-8,13,a,{align:'left',font:FONT_N,sw:3,max:90});
    if(t>.5){const k=t<.62?2.2-(t-.5)*10:1;g.save();g.translate(80,mid);g.scale(k,k);strokeText(g,'VS',0,0,34,'#ffd23f',{sw:6,grad:['#fffbd0','#ffd23f','#ff7a1a']});g.restore();if(t<.6){g.fillStyle=`rgba(255,255,255,${(.6-t)*6})`;g.fillRect(0,U.top,160,CH);}}
    twinklesV(g,t,10);}}];};}
{const _cl=cutCloseup;cutCloseup=function(who,uni,expr,name,line,mine,oi){if(!M.hd)return _cl(who,uni,expr,name,line,mine,oi);const info=mine?cardInfoP(who,expr):cardInfoAce(who,oi,expr);
  const A=artBIOf(artWhoInfo(info));const img=A&&imgOK(A.portrait)?A.portrait:null;if(!img)return _cl(who,uni,expr,name,line,mine,oi);const c=uni.c;
  return [{dur:1.5,who:name,line,sfx:'cut-in',draw:(g,t)=>{const U=CUTU();bgVS(g,t,.6);raysV(g,mine?40:120,U.y0+60,mixc(c,'#ffffff',.2),t,22,.28);
    const e=ez(t/.3);g.imageSmoothingEnabled=true;const w=150;const x=mine?-40+e*100:200-e*100;g.save();g.globalAlpha=Math.min(1,e*1.4);g.drawImage(img,x-w/2,U.y1-w,w,w);g.restore();
    g.fillStyle=mixc(c,'#000000',.2);g.fillRect(0,U.y1-2,160,4);twinklesV(g,t,8);}}];};}
{const _sp=cutSpecial;cutSpecial=function(){if(!M.hd)return _sp();const panels=_sp();const pl=M.pl,kind=M.spKind&&SPECIALS[M.spKind]?M.spKind:pl.special,sp=SPECIALS[kind],u=uniMe(),name=spName(pl,kind);const info=cardInfoP(pl,'special');const A=artBIOf(artWhoInfo(info));if(A)ensureSeq(A,'special');
  const col=SPIN_COL[SP_SPIN[kind]||'side']||'#c08aff';
  const band=panels.find(p=>p.art&&p.art[0]&&p.art[0].band);
  if(band)band.draw=(g,t)=>{const U=CUTU();g.fillStyle='#05040f';g.fillRect(0,U.top,160,CH);if(t<.07){g.fillStyle='#fff';g.fillRect(0,U.top,160,CH);return;}
    g.save();g.globalAlpha=.6;for(let i=0;i<16;i++){const y=U.top+((i*37+t*420)%CH);const gr=g.createLinearGradient(0,y,160,y);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.5,shade(u.c,.8));gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,y,160,1);}g.restore();
    strokeText(g,name,80,U.top+CH*.62,15,'#fff',{sw:3,grad:['#ffffff','#ffd23f'],max:150});strokeText(g,sp.en,80,U.top+CH*.62+15,10,'#5fd0ff',{font:FONT_N,sw:2.5,max:150});};
  const p2=panels.find(p=>p.art&&p.art[0]&&p.art[0].info);if(p2){delete p2.art;p2.draw=(g,t)=>{const U=CUTU();
    const rg=g.createRadialGradient(80,U.top+CH*.42,6,80,U.top+CH*.42,CH*.7);rg.addColorStop(0,mixc(u.c,'#ffffff',.45));rg.addColorStop(.45,shade(u.c,.6));rg.addColorStop(1,'#05040f');g.fillStyle=rg;g.fillRect(0,U.top,160,CH);
    raysV(g,80,U.top+CH*.42,'#ffffff',t*3,30,.18);const fr=sceneFrame(info,'special',t,false);g.imageSmoothingEnabled=true;const sh=t<.5?(Math.random()-.5)*2:0;
    const h=(U.y1-U.y0)*(fr.card?.8:1.02)*(1+(1-ez(t/.4))*.15);drawFitV(g,fr.img,80+sh,U.y1+(fr.card?-10:6),h);
    strokeText(g,name,80,U.y0+30,17,'#fff',{sw:3.6,grad:['#ffffff','#fff3a0','#ffb300'],max:150});twinklesV(g,t,16,'#ffe24a');}}
  const p3=panels.find(p=>p.sfx==='smash');if(p3){p3.dur=.45;p3.draw=(g,t)=>{const U=CUTU();g.fillStyle='#05070f';g.fillRect(0,U.top,160,CH);raysV(g,80,U.top+CH/2,shade(u.c,.9),t*4,24,.35);
    const k=t/.45,x=-20+k*200,y=U.top+CH*.72-k*CH*.45;g.save();g.lineCap='round';for(let i=0;i<8;i++){g.strokeStyle=col;g.globalAlpha=.6-i*.07;g.lineWidth=8-i*.8;g.beginPath();g.moveTo(x-i*9,y+i*6);g.lineTo(x-(i+1)*9,y+(i+1)*6);g.stroke();}g.restore();
    const V=ART_BI.vfx&&ART_BI.vfx[SP_SPIN[kind]==='back'?'spin_back':'spin_top'];if(imgOK(V)){g.save();g.globalCompositeOperation='lighter';g.translate(x,y);g.rotate(t*30);g.imageSmoothingEnabled=true;g.drawImage(V,-16,-16,32,32);g.restore();}
    g.fillStyle='#ffffff';g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill();g.strokeStyle='#05040f';g.lineWidth=1.2;g.stroke();}}
  const p4=panels.find(p=>p.sfx==='impact');if(p4)p4.draw=(g,t)=>{const U=CUTU();if(t<.08){g.fillStyle='#fff';g.fillRect(0,U.top,160,CH);return;}
    const rg=g.createRadialGradient(80,U.top+CH*.45,4,80,U.top+CH*.45,CH*.6);rg.addColorStop(0,'#fff6c0');rg.addColorStop(.4,'#ff9a1a');rg.addColorStop(1,'#5a0a14');g.fillStyle=rg;g.fillRect(0,U.top,160,CH);
    const V=ART_BI.vfx&&ART_BI.vfx.impact;if(imgOK(V)){g.save();g.globalCompositeOperation='lighter';g.imageSmoothingEnabled=true;const s=60+t*120;g.drawImage(V,80-s/2,U.top+CH*.45-s/2,s,s);g.restore();}
    const k=t<.16?1.8-t*5:1;g.save();g.translate(80,U.top+CH*.45);g.scale(k,k);strokeText(g,'IMPACT!',0,0,26,'#fff',{sw:5,grad:['#ffffff','#fff3a0','#ffb300']});g.restore();};
  const p5=panels.find(p=>p.who===M.ace.name&&p.art);if(p5){const OI=cardInfoAce(M.ace,M.oi,'sad');const OA=artBIOf(artWhoInfo(OI));if(OA&&imgOK(OA.portrait)){delete p5.art;p5.draw=(g,t)=>{const U=CUTU();bgVS(g,t,.7);
    g.fillStyle='rgba(40,70,160,.35)';g.fillRect(0,U.top,160,CH);g.imageSmoothingEnabled=true;const e=ez(t/.25),w=140;g.save();g.globalAlpha=e;g.drawImage(OA.portrait,220-e*80-w/2,U.y1-w,w,w);
    g.globalCompositeOperation='source-atop';g.restore();g.fillStyle='#bfe6ff';for(let i=0;i<3;i++){const x=110+i*9,y=U.y1-w*.75+((t*40+i*13)%30);g.beginPath();g.moveTo(x,y-5);g.quadraticCurveTo(x+3,y,x,y+3);g.quadraticCurveTo(x-3,y,x,y-5);g.fill();}}}}
  return panels;};}
{const _res=cutResult;cutResult=function(){if(!M.hd)return _res();const pl=M.pl;const info=cardInfoP(pl,M.won?'win':'sad');const sc=M.won?'win':'lose';const A=artBIOf(artWhoInfo(info));if(A)ensureSeq(A,sc);
  return [{dur:2.4,who:pl.name,line:M.won?'해냈다! 우리 클럽의 승리!':'으앙… 다음엔 꼭 이길 거야!',sfx:M.won?'win':'lose',draw:(g,t)=>{const U=CUTU();bgVS(g,t,M.won?.35:.62);
    if(M.won){raysV(g,80,U.top+CH*.4,'#ffd23f',t,24,.22);}else{g.fillStyle='rgba(20,40,110,.35)';g.fillRect(0,U.top,160,CH);}
    const fr=sceneFrame(info,sc,t,true);g.imageSmoothingEnabled=true;const bob=fr.seq?0:M.won?-Math.abs(Math.sin(t*5))*8:Math.sin(t*1.5)*1.5;drawFitV(g,fr.img,80,U.y1+bob+(fr.card?-8:4),(U.y1-U.y0)*(fr.card?.78:.98));
    if(M.won)confettiV(g,t);else rainV(g,t);
    const k=t<.2?1.6-t*3:1;g.save();g.translate(80,U.y0+36);g.scale(k,k);strokeText(g,M.won?'VICTORY':'DEFEAT',0,0,26,'#fff',{font:FONT_N,sw:5,grad:M.won?['#fffbd0','#ffd23f','#ff7a1a']:['#ffd0d6','#ff5a6a','#8a0a1a']});g.restore();}}];};}
{const _fly=cutFly;cutFly=function(){if(!M.hd)return _fly();const k=M.arena,city=CITY[k];
  return [{dur:2.7,who:`${city.ko} · ${ARENA_NAME[k]}`,line:ARENA_LINE[k],sfx:'go',draw:(g,t)=>{const U=CUTU();g.save();g.translate(0,U.top);
    const p=ez((t-.3)/2.1);const z=1.7-.7*p;const xmB=M.bg.xm||0;const bs=M.bg.width/(160+2*xmB);const sy0=0,sy1=(A_TOP-Math.round(WOYT))*bs;const sy=sy0+(sy1-sy0)*p;const sw=160*bs/z,sh=CH*bs/z;const sx=(160*bs-sw)/2+xmB*bs;
    g.fillStyle='#000';g.fillRect(0,0,160,CH);g.imageSmoothingEnabled=true;g.drawImage(M.bg,sx,Math.max(0,sy),sw,sh,0,0,160,CH);
    g.save();g.scale(z,z);g.translate(-(sx/bs-xmB),-(Math.max(0,sy))/bs+A_TOP);drawAdBoards(g,k,M.spon,t,null);if(t>1.6){g.globalAlpha=Math.min(1,(t-1.6)*2);drawRigActor(g,M.o,M.oDef,'front','far',O_FOOT);if(TB.cam)drawTableOverB(g,k,M.spon);drawRigActor(g,M.p,M.pDef,'back','near',P_FOOT);g.globalAlpha=1;}g.restore();
    const vg=g.createLinearGradient(0,0,0,CH);vg.addColorStop(0,'rgba(0,0,0,.35)');vg.addColorStop(.25,'rgba(0,0,0,0)');g.fillStyle=vg;g.fillRect(0,0,160,CH*.3);
    if(t<.35){g.fillStyle=`rgba(0,0,0,${1-t/.35})`;g.fillRect(0,0,160,CH);}g.restore();}}];};}

/* ----- 8. 타격 버튼 아이콘 (SVG) ----- */
const ICO={
  drive:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 24 Q14 4 27 9" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M28 8 l-8.5-1.6 4.4 6.8z" fill="#fff"/><circle cx="6" cy="24" r="3.4" fill="#fff"/></svg>',
  cut:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 7 L25 21" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><path d="M6 23 Q15 30 27 26" fill="none" stroke="#bfe2ff" stroke-width="3.2" stroke-linecap="round"/><path d="M27 26 l-6 3 1-5z" fill="#bfe2ff"/></svg>',
  block:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3 L27 7.5 V16 Q27 25 16 29 Q5 25 5 16 V7.5Z" fill="#fff"/><path d="M16 8 V24 M10 14 H22" stroke="#118a62" stroke-width="3" stroke-linecap="round"/></svg>',
  smash:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M18 2 L7 18 H15 L12 30 L25 12 H17Z" fill="#fff" stroke="#3a1600" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  serve:'<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="21" cy="7" r="4" fill="#fff"/><path d="M21 13 V20" stroke="#fff" stroke-width="2" stroke-dasharray="2 2.5"/><path d="M6 27 Q12 18 22 22" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>'};
{const _sc=setCtrl;setCtrl=function(kind){const same=ctrlMode===kind;_sc(kind);if(same)return;
  if(kind==='shots'){ctrl.innerHTML=[['drive','드라이브','1·Z','상회전'],['cut','커트','2·X','하회전'],['block','블록','3·C','안정'],['smash','스매시','4·V','결정타']]
    .map(([k,ko,key,en])=>`<button class="cbtn ${k}" data-a="${k}">${ICO[k]}<b>${ko}</b><small>${matchMedia('(pointer:coarse)').matches?'':key+' · '}${en}</small></button>`).join('');}
  else if(kind==='serve'){const b=$('#svBtn');if(b&&!b.querySelector('svg'))b.insertAdjacentHTML('afterbegin',ICO.serve);}};}

/* ================= v16 · 경기장 B안: 실측 카메라 + 벡터 탁구대 · 코트 · 광고판 · 관중 연출 =================
   · 카메라: 높이 3 m · 탁구대 끝에서 3 m 뒤 · 35도 내려다봄 (가까운 끝 폭은 기존 물리 좌표 124와 같게 맞춤)
   · 실측: 탁구대 2.74 × 1.525 m · 높이 0.76 m · 네트 15.25 cm · 선수 1.7 m · 코트 12 × 6 m (뒤 광고판은 탁구대 끝에서 4.63 m)
   · 배경은 관중석 · 벽만 사용 (arena_{k}_bg 도착 전에는 기존 경기장 이미지의 관중석 부분을 임시로 씀)
   · 탁구대 · 네트 · 코트 매트 · 광고판은 굵은 선 + 셀 셰이딩 벡터로 그림 → 비율이 항상 맞음 */
const CAMB={};
(function(){const th=35*Math.PI/180,Hc=3.0,Dn=3.0,TW=1.525,TL=2.74,TH=.76;const ct=Math.cos(th),st=Math.sin(th);
  const raw=(X,Y,Z)=>{const d=Y*ct+(Hc-Z)*st,e=Y*st+(Z-Hc)*ct;return [X/d,e/d,d];};
  const n=raw(TW/2,Dn,TH);const F=62/n[0],cy=196+F*n[1];
  const P=(X,Y,Z)=>{const r=raw(X,Y,Z);return [80+F*r[0],cy-F*r[1]];};
  const Yv=v=>Dn+(1-v)*TL;
  Object.assign(CAMB,{th,Hc,Dn,TW,TL,TH,F,cy,P,Yv,HM:.015,BODY:.12,
    pt:(u,v,z)=>P((u-.5)*TW,Yv(v),z),
    sc:(Y,Z=0)=>F/raw(0,Y,Z)[2],                       // 그 깊이에서 1 m = 몇 월드 단위
    hAt:Y=>P(0,Y,0)[1]-P(0,Y,1.7)[1],
    courtHW:3.0,courtBack:Dn+TL/2+6});
  CAMB.yF=P(0,Yv(0),TH)[1];CAMB.hwF=P(TW/2,Yv(0),TH)[0]-80;CAMB.k=62/CAMB.hwF;
  CAMB.barH=.75;CAMB.barTop=P(0,CAMB.courtBack,.75)[1];CAMB.barBot=P(0,CAMB.courtBack,0)[1];CAMB.wallY=CAMB.barTop-3;CAMB.barTop0=CAMB.barTop;})();
let P_BASE=P_FOOT;                                  // 효과 · 팝 기준 (B안에서는 엉덩이 높이)
// 경기장 배경 출처: 생성 배경(bg) → 없으면 기존 경기장 이미지의 관중석 부분(임시)
let ARENA_TRAIN=false;
function arenaSrcB(k){if(!(ART.bi&&typeof ART_BI!=='undefined'&&ART_BI.arena))return null;
  if(ARENA_TRAIN&&imgOK(ART_BI.trainBG))return {img:ART_BI.trainBG,mode:'train'};
  const A=ART_BI.arena[k];if(!A)return null;if(imgOK(A.bg))return {img:A.bg,mode:'bg'};if(imgOK(A.play))return {img:A.play,mode:'old',A};return null;}
function camApply(k){const src=arenaSrcB(k);if(!src)return false;
  TB.yF=CAMB.yF;TB.hwF=CAMB.hwF;TB.k=CAMB.k;TB.cam=true;
  NET_Y=VY(.5);WS=(TB.yN-TB.yF)/108;
  const vP=P_V+CAMB.BODY,vO=O_V-CAMB.BODY;
  P_FOOT=Math.round(CAMB.pt(.5,vP,0)[1]);O_FOOT=Math.round(CAMB.pt(.5,vO,0)[1]);
  CAMB.hN=CAMB.hAt(CAMB.Yv(vP));CAMB.hF=CAMB.hAt(CAMB.Yv(vO));
  P_BASE=Math.round(CAMB.pt(.5,vP,.95)[1]);CAMB.oHead=O_FOOT-CAMB.hF;
  return true;}
// 공 높이 → 화면 배율 (실측 카메라로 직접 계산)
function camHK(v){const y0=VY(v),y1=CAMB.pt(.5,v,CAMB.TH+HIT_H*CAMB.HM)[1];return (y0-y1)/HIT_H;}

/* ----- 정적 합성: 배경 + 코트 + 광고판 틀 + 탁구대 ----- */
const ARENA_B=new Map(),TABLE_B=new Map();
const TABLE_COL={top:'#1d58bf',top2:'#2a6bd6',face:'#0f2f73',ink:'#060a1c',leg:'#1b2033'};
// XM: 화면을 축소(줌아웃)해 볼 때를 대비한 좌우 여백 (월드 단위)
let XM=0;
function buildArenaB(k,spon,res=RES,xm=XM){const src=arenaSrcB(k);if(!src)return null;setBarB(k,src,xm);const sp=normSpon(spon,k);
  const key=[k,src.mode,res,sp.title||'',xm].join('|');if(ARENA_B.has(key))return ARENA_B.get(key);
  const [c,g]=cvs((160+2*xm)*res,A_H*res);c.xm=xm;g.scale(res,res);g.translate(xm,A_TOP);const XM0=XM;XM=xm;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  drawBackdropB(g,k,src);drawCourtB(g,k,src);drawBarrierB(g,k);drawTableB(g,k,sp);XM=XM0;
  ARENA_B.set(key,c);if(ARENA_B.size>6)ARENA_B.delete(ARENA_B.keys().next().value);return c;}
// 탁구대만 (상대 선수 다리를 가리는 덧그림용 · 탁구대가 있는 띠만)
function tableLayerB(k,spon,res=RES){const sp=normSpon(spon,k);const key=[k,res,sp.title||''].join('|');let L=TABLE_B.get(key);if(L)return L;
  const y0=Math.floor(Math.min(CAMB.yF,CAMB.pt(.5,.5,CAMB.TH+.2)[1]))-4,y1=Math.ceil(CAMB.P(0,CAMB.Yv(1),0)[1])+6;
  const [c,g]=cvs(160*res,(y1-y0)*res);g.scale(res,res);g.translate(0,-y0);g.imageSmoothingEnabled=true;drawTableB(g,k,sp,true);
  L={c,y0,y1};TABLE_B.set(key,L);if(TABLE_B.size>6)TABLE_B.delete(TABLE_B.keys().next().value);return L;}
function drawTableOverB(g,k,spon){const L=tableLayerB(k,spon);g.drawImage(L.c,0,L.y0,160,L.y1-L.y0);}
function polyB(g,pts){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();}

function drawBackdropB(g,k,src){const top=-A_TOP;
  const gr=g.createLinearGradient(0,top,0,CAMB.barBot);gr.addColorStop(0,'#020309');gr.addColorStop(.7,'#0a0f2c');gr.addColorStop(1,'#121a44');g.fillStyle=gr;g.fillRect(-XM,top,160+2*XM,A_H);
  let imTop=top;
  if(src.mode==='bg'||src.mode==='train'){const im=src.img,iw=im.naturalWidth,ih=im.naturalHeight;const fit=bgFitOf(src.mode==='train'?'training':k);
    // 세 구간으로 잘라 맞춤: ① 관중석(0~stand) → 광고판 위까지 · ② 배경의 낮은 벽(stand~base) → 광고판 자리(가려짐) · ③ 바닥(base~1) → 광고판 아래 ~ 화면 끝
    // 관중석 + 낮은 벽: 원래 비율 그대로 (눌리거나 잘리지 않음) · 벽 띠 = 광고판 자리 · 바닥만 아래로 늘림
    const hImg=ih*160/iw;const bb=CAMB.barBot;const z=bgZB(fit,hImg,XM);const w=160*z,x0=80-w/2,hU=fit.base*hImg*z,y0=bb-hU;
    g.drawImage(im,0,0,iw,ih*fit.base,x0,y0,w,hU);
    g.drawImage(im,0,ih*fit.base,iw,ih*(1-fit.base),x0,bb,w,A_H-A_TOP-bb);imTop=y0;}
  else{const A=src.A;const ads=((A.p&&A.p.ads)||[]).filter(b=>!b.side);const oldTop=ads.length?Math.min(...ads.map(b=>Math.min(b.q[0][1],b.q[1][1]))):95;
    const dy=CAMB.barTop+1-oldTop;g.drawImage(A.play,0,top+dy,160,A_H);imTop=top+dy;}
  // 이미지 위쪽이 비면 천장 어둠으로 자연스럽게 이어 붙임
  if(imTop>top){const f=g.createLinearGradient(0,imTop,0,imTop+16);f.addColorStop(0,'rgba(2,3,9,1)');f.addColorStop(1,'rgba(2,3,9,0)');g.fillStyle=f;g.fillRect(-XM,imTop,160+2*XM,16);}
  // 천장 조명
  const R=rng(k.length*31+5);for(let i=0;i<7;i++){const x=10+i*23.3+R()*4,y=Math.max(top+6,imTop-6)-R()*10;const lg=g.createRadialGradient(x,y,0,x,y,9);lg.addColorStop(0,'rgba(255,250,230,.9)');lg.addColorStop(.25,'rgba(255,240,200,.35)');lg.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=lg;g.fillRect(x-9,y-9,18,18);}
  // 무대 조명: 탁구대 쪽으로 떨어지는 빛기둥
  g.save();g.globalCompositeOperation='lighter';for(const [sx,dir] of [[24,1],[136,-1]]){const lg=g.createLinearGradient(0,top+20,0,CAMB.barBot);lg.addColorStop(0,'rgba(190,220,255,.10)');lg.addColorStop(1,'rgba(190,220,255,0)');g.fillStyle=lg;
    g.beginPath();g.moveTo(sx-2,top+20);g.lineTo(sx+2,top+20);g.lineTo(80+dir*10,CAMB.barBot);g.lineTo(80-dir*30,CAMB.barBot);g.closePath();g.fill();}g.restore();}

// 생성 배경 맞춤값: base = 바닥이 시작되는 높이(이미지 비율) · stand = 관중석이 끝나는 높이
const BG_FIT_DEF={seoul:{base:.43,stand:.38},busan:{base:.41,stand:.37},incheon:{base:.495,stand:.46},daegu:{base:.445,stand:.41},daejeon:{base:.44,stand:.38},gwangju:{base:.52,stand:.47},gangneung:{base:.555,stand:.49},jeju:{base:.495,stand:.45},training:{base:.37,stand:.30}};
const bgFitOf=k=>(typeof ART_MAN!=='undefined'&&ART_MAN.bgFit&&ART_MAN.bgFit[k])||BG_FIT_DEF[k]||{base:.375,stand:.3};
function drawCourtB(g,k,src){const C=CAMB,P=C.P,Yb=C.courtBack;const city=CITY[k]||CITY[S&&S.city]||CITY.seoul;const art=src&&(src.mode==='bg'||src.mode==='train');const X=C.courtHW;if(art){drawFloorLightB(g);return;} // 생성 바닥을 그대로 씀 (매트 없음)
  const base=mixc(city.c,'#090b1c',art?.5:.6),far=mixc(city.c,'#1a2050',art?.35:.45);
  const q=[P(-X,Yb,0),P(X,Yb,0),P(X,.7,0),P(-X,.7,0)];
  const gr=g.createLinearGradient(0,q[0][1],0,A_H-A_TOP);gr.addColorStop(0,far);gr.addColorStop(.35,base);gr.addColorStop(1,shade(base,.7));g.fillStyle=gr;polyB(g,q);g.fill();
  g.save();polyB(g,q);g.clip();
  // 고무 매트 결 (원근 가로줄)
  g.strokeStyle='rgba(255,255,255,.035)';g.lineWidth=.4;for(let Y=1;Y<Yb;Y+=.5){const a=P(-X,Y,0),b=P(X,Y,0);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}
  // 탁구대 위 조명 웅덩이
  const c0=P(0,C.Yv(.5),0);const lg=g.createRadialGradient(c0[0],c0[1],4,c0[0],c0[1],120);lg.addColorStop(0,'rgba(255,248,225,.22)');lg.addColorStop(.5,'rgba(255,248,225,.07)');lg.addColorStop(1,'rgba(255,248,225,0)');
  g.globalCompositeOperation='lighter';g.fillStyle=lg;g.fillRect(-60,c0[1]-130,280,300);g.restore();
  // 생성 배경 위에 깐 경기 매트: 테두리 흰 선 + 두께 그림자
  if(art){g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=.5;polyB(g,[P(-X+.06,Yb,0),P(X-.06,Yb,0),P(X-.06,.7,0),P(-X+.06,.7,0)]);g.stroke();
    g.strokeStyle='rgba(0,0,12,.55)';g.lineWidth=1.1;polyB(g,q);g.stroke();}
  // 광고판 그림자
  const XS=C.courtHW;const s0=P(-XS-1,Yb,0),s1=P(XS+1,Yb,0),s2=P(XS+1,Yb-.5,0),s3=P(-XS-1,Yb-.5,0);const sg=g.createLinearGradient(0,s0[1],0,s2[1]);sg.addColorStop(0,'rgba(0,0,10,.45)');sg.addColorStop(1,'rgba(0,0,10,0)');g.fillStyle=sg;polyB(g,[s0,s1,s2,s3]);g.fill();}

// 매트 없이 생성 바닥을 그대로 쓸 때: 탁구대 주변 조명만
function drawFloorLightB(g){const C=CAMB;const c0=C.P(0,C.Yv(.5),0);const lg=g.createRadialGradient(c0[0],c0[1],4,c0[0],c0[1],110);lg.addColorStop(0,'rgba(255,248,225,.16)');lg.addColorStop(1,'rgba(255,248,225,0)');g.save();g.globalCompositeOperation='lighter';g.fillStyle=lg;g.fillRect(-60,c0[1]-120,280,280);g.restore();
  const vg=g.createLinearGradient(0,C.barBot,0,A_H-A_TOP);vg.addColorStop(0,'rgba(0,0,12,.25)');vg.addColorStop(.3,'rgba(0,0,12,0)');vg.addColorStop(1,'rgba(0,0,12,.35)');g.fillStyle=vg;g.fillRect(-XM,C.barBot,160+2*XM,A_H-A_TOP-C.barBot);
  const X=C.courtHW+1.5,a0=C.P(-X,C.courtBack,0),a1=C.P(X,C.courtBack,0);const sh=g.createLinearGradient(0,a0[1],0,a0[1]+9);sh.addColorStop(0,'rgba(0,0,10,.55)');sh.addColorStop(1,'rgba(0,0,10,0)');g.fillStyle=sh;g.fillRect(a0[0],a0[1],a1[0]-a0[0],9);
  const rf=g.createLinearGradient(0,a0[1],0,a0[1]+16);rf.addColorStop(0,'rgba(150,200,255,.10)');rf.addColorStop(1,'rgba(150,200,255,0)');g.save();g.globalCompositeOperation='lighter';g.fillStyle=rf;g.fillRect(a0[0],a0[1]+1,a1[0]-a0[0],16);g.restore();}
// 뒤 광고판: 2.4 m 세 칸 (가운데 칸이 탁구대 바로 뒤) (광고 내용은 매 프레임 drawAdBoards가 그림)
function adQuadsB(h){const P=CAMB.P,Y=CAMB.courtBack;const out=[];const zt=h-.05*h/.75,zb=.06*h/.75;
  // v18: 기본 화면 폭(160)에 광고판 4칸이 잘리지 않고 딱 들어가게 칸 너비를 맞춤 (글자가 화면 끝에서 잘리던 문제)
  const per=Math.max(.01,P(1,Y,0)[0]-P(0,Y,0)[0]);const w=clamp(80/per/2,.9,2.4);
  for(const i of [-2,-1,0,1,-3,2,-4,3]){const a=i*w+.03,b=(i+1)*w-.03;out.push({q:[P(a,Y,zt),P(b,Y,zt),P(b,Y,zb),P(a,Y,zb)].map(p=>[+p[0].toFixed(2),+p[1].toFixed(2)]),side:false});}return out;}
let AD_B=adQuadsB(.75);
// 광고판 높이를 구장 그림의 낮은 벽 띠에 맞춤: 그림은 원래 비율로 확대하고, 벽 띠가 끝나는 곳(바닥 시작)을 광고판 아래선에 맞춤
const bgZB=(fit,hImg,xm)=>Math.max(1,(160+2*xm)/160,Math.min(1.3,(CAMB.barBot+A_TOP-12)/(fit.base*hImg)));
function setBarB(k,src,xm=XM){let h=.75;
  if(src&&(src.mode==='bg'||src.mode==='train')&&src.img&&src.img.naturalWidth){const im=src.img;const fit=bgFitOf(src.mode==='train'?'training':k);const hImg=im.naturalHeight*160/im.naturalWidth;const z=bgZB(fit,hImg,xm);
    const bb=CAMB.barBot;const target=clamp(bb-(fit.base-fit.stand)*hImg*z,bb-24,bb-16);let lo=.1,hi=2.5;for(let i=0;i<30;i++){const m=(lo+hi)/2;if(CAMB.P(0,CAMB.courtBack,m)[1]>target)lo=m;else hi=m;}h=(lo+hi)/2;}
  if(Math.abs(h-CAMB.barH)<1e-4&&AD_B)return;CAMB.barH=h;CAMB.barTop=CAMB.P(0,CAMB.courtBack,h)[1];CAMB.wallY=CAMB.barTop-3;AD_B=adQuadsB(h);}
function drawBarrierB(g,k){const P=CAMB.P,Y=CAMB.courtBack,X=CAMB.courtHW+1.5;
  const bh=CAMB.barH;const tl=P(-X,Y,bh),tr=P(X,Y,bh),br=P(X,Y,0),bl=P(-X,Y,0);g.fillStyle='#0b0f26';polyB(g,[tl,tr,br,bl]);g.fill();
  const t2=P(-X,Y+.08,bh),t3=P(X,Y+.08,bh);g.fillStyle='#39457a';polyB(g,[t2,t3,tr,tl]);g.fill();
  g.strokeStyle=TABLE_COL.ink;g.lineWidth=.6;polyB(g,[t2,t3,tr,br,bl,tl]);g.stroke();
  for(const b of AD_B){g.fillStyle='#05071a';polyB(g,b.q);g.fill();}}

function drawTableB(g,k,sp,only=false){const C=CAMB,P=C.P,pt=C.pt,TH=C.TH,ink=TABLE_COL.ink;
  // 바닥 그림자
  if(!only){for(const [e,a] of [[.12,.18],[.05,.25]]){g.fillStyle=`rgba(0,0,12,${a})`;polyB(g,[pt(-e,-e*.5,0),pt(1+e,-e*.5,0),pt(1+e,1+e*.6,0),pt(-e,1+e*.6,0)]);g.fill();}}
  // 가까운 쪽 다리 (바퀴 달린 받침)
  const Yl=C.Yv(1)+.3;
  for(const sx of [-1,1]){const X=sx*.6;const a=P(X,Yl,TH-.08),b=P(X,Yl,.07);const w=C.sc(Yl)*.05;
    g.fillStyle=TABLE_COL.leg;g.fillRect(a[0]-w/2,a[1],w,b[1]-a[1]);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(a[0]-w/2+w*.15,a[1],w*.2,b[1]-a[1]);
    g.strokeStyle=ink;g.lineWidth=.45;g.strokeRect(a[0]-w/2,a[1],w,b[1]-a[1]);
    const wh=P(X,Yl,.04);g.fillStyle='#090b14';g.beginPath();g.ellipse(wh[0],wh[1],w*.9,w*.55,0,0,Math.PI*2);g.fill();}
  {const a=P(-.6,Yl,.32),b=P(.6,Yl,.32);const h=C.sc(Yl)*.035;g.fillStyle=TABLE_COL.leg;g.fillRect(a[0],a[1]-h/2,b[0]-a[0],h);g.strokeStyle=ink;g.lineWidth=.4;g.strokeRect(a[0],a[1]-h/2,b[0]-a[0],h);}
  // 앞면 (상판 두께 + 에이프런)
  const f=[pt(0,1,TH),pt(1,1,TH),pt(1,1,TH-.07),pt(0,1,TH-.07)];g.fillStyle=TABLE_COL.face;polyB(g,f);g.fill();
  g.fillStyle='rgba(255,255,255,.85)';polyB(g,[pt(0,1,TH),pt(1,1,TH),pt(1,1,TH-.012),pt(0,1,TH-.012)]);g.fill();
  if(sp&&sp.title){const m=pt(.5,1,TH-.04);const w=C.sc(C.Yv(1))*.5,h=C.sc(C.Yv(1))*.045;g.fillStyle='#ffd23f';g.fillRect(m[0]-w/2,m[1]-h/2,w,h);strokeText(g,sp.title.slice(0,10),m[0],m[1]+.2,h*.92,'#120a00',{sw:0,max:w*.92});}
  // 상판
  const T=[pt(0,0,TH),pt(1,0,TH),pt(1,1,TH),pt(0,1,TH)];const tg=g.createLinearGradient(0,T[0][1],0,T[2][1]);tg.addColorStop(0,TABLE_COL.top2);tg.addColorStop(1,TABLE_COL.top);g.fillStyle=tg;polyB(g,T);g.fill();
  g.save();polyB(g,T);g.clip();g.fillStyle='rgba(255,255,255,.09)';polyB(g,[pt(.06,0,TH),pt(.36,0,TH),pt(.12,1,TH),pt(-.18,1,TH)]);g.fill();
  g.fillStyle='rgba(255,255,255,.05)';polyB(g,[pt(.42,0,TH),pt(.5,0,TH),pt(.3,1,TH),pt(.22,1,TH)]);g.fill();
  // 네트 그림자
  g.fillStyle='rgba(0,0,20,.22)';polyB(g,[pt(0,.5,TH),pt(1,.5,TH),pt(1,.535,TH),pt(0,.535,TH)]);g.fill();g.restore();
  // 흰 선 (가장자리 2 cm · 가운데 선)
  const eu=.02/C.TW*1.3,ev=.02/C.TL*1.6;g.fillStyle='#f4f7ff';
  for(const r of [[0,0,1,ev],[0,1-ev,1,1],[0,0,eu,1],[1-eu,0,1,1],[.5-eu*.35,0,.5+eu*.35,1]])polyB(g,[pt(r[0],r[1],TH),pt(r[2],r[1],TH),pt(r[2],r[3],TH),pt(r[0],r[3],TH)]),g.fill();
  g.strokeStyle=ink;g.lineWidth=.7;g.lineJoin='round';polyB(g,[T[0],T[1],T[2],f[2],f[3],T[3]]);g.stroke();g.lineWidth=.4;g.beginPath();g.moveTo(T[3][0],T[3][1]);g.lineTo(T[2][0],T[2][1]);g.stroke();
  // 네트 · 지지대
  const Yn=C.Yv(.5),NH=.1525,NX=.915;
  for(const sx of [-1,1]){const a=P(sx*NX,Yn,TH+NH+.01),b=P(sx*NX,Yn,TH-.03),w=C.sc(Yn)*.022;g.fillStyle='#1a1f30';g.fillRect(a[0]-w/2,a[1],w,b[1]-a[1]);
    const c0=P(sx*.7625,Yn,TH+.01),c1=P(sx*NX,Yn,TH-.035);g.fillRect(Math.min(c0[0],c1[0]),c0[1],Math.abs(c1[0]-c0[0]),c1[1]-c0[1]);g.strokeStyle=ink;g.lineWidth=.35;g.strokeRect(a[0]-w/2,a[1],w,b[1]-a[1]);}
  const N=[P(-NX,Yn,TH+NH),P(NX,Yn,TH+NH),P(NX,Yn,TH),P(-NX,Yn,TH)];g.fillStyle='rgba(6,10,28,.55)';polyB(g,N);g.fill();
  g.save();polyB(g,N);g.clip();g.strokeStyle='rgba(200,215,255,.22)';g.lineWidth=.22;for(let x=-NX;x<=NX;x+=.05){const a=P(x,Yn,TH+NH),b=P(x,Yn,TH);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}
  for(const z of [TH+NH*.35,TH+NH*.7]){const a=P(-NX,Yn,z),b=P(NX,Yn,z);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}g.restore();
  g.fillStyle='#f4f7ff';polyB(g,[P(-NX,Yn,TH+NH),P(NX,Yn,TH+NH),P(NX,Yn,TH+NH-.018),P(-NX,Yn,TH+NH-.018)]);g.fill();
  g.strokeStyle=ink;g.lineWidth=.35;polyB(g,N);g.stroke();}

/* ----- 관중 움직임 덧칠: 응원봉 · 깃발 · 수건 · 플래시 · 득점 파도 ----- */
const CROWD_B=new Map();
function crowdItemsB(k){const src=arenaSrcB(k);const ck=k+'|'+(src&&src.mode)+'|'+CAMB.barTop.toFixed(1);let L=CROWD_B.get(ck);if(L)return L;const R=rng(k.length*977+13);const city=CITY[k]||CITY.seoul;L=[];
 let y1=CAMB.barTop-10;if(src&&src.mode==='bg')y1=CAMB.barTop-4;const y0=-A_TOP+18;
  for(let i=0;i<74;i++){const y=y0+Math.pow(R(),.7)*(y1-y0);const d=(y-y0)/(y1-y0);const r=R();
    L.push({x:R()*164-2,y,s:.55+d*.75,ph:R()*6.28,sp:.8+R()*1.4,ty:r<.5?'stick':r<.72?'flag':r<.9?'towel':'flash',c:R()<.75?city.c:R()<.5?city.c2:'#ffffff'});}
  CROWD_B.set(ck,L);return L;}
function drawCrowdB(g,k,t,o={}){const L=crowdItemsB(k);const hype=o.hype||1,wv=o.wave||0;drawStandsB(g,k,t,hype,wv);const amp=.45+(hype-1)*.6;
  const wx=wv>0?-20+wv/1.8*200:-999;
  g.save();g.lineCap='round';
  for(const it of L){const near=Math.abs(it.x-wx)<16;const lift=near?-3*it.s:0;const a=Math.sin(t*it.sp*(hype>1?2:1)+it.ph);const x=it.x,y=it.y+lift;
    if(it.ty==='stick'){const len=4.2*it.s,ang=a*.5*amp+(near?0:0);const ex=x+Math.sin(ang)*len,ey=y-Math.cos(ang)*len;
      g.globalCompositeOperation='lighter';g.strokeStyle=rgba(it.c,near?.95:.55+.25*amp);g.lineWidth=.75*it.s;g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.stroke();
      g.fillStyle=rgba(it.c,.22);g.beginPath();g.arc(ex,ey,1.6*it.s,0,Math.PI*2);g.fill();g.globalCompositeOperation='source-over';}
    else if(it.ty==='flag'){if(hype<1.5&&!near&&(it.ph>4.5))continue;const w=5*it.s,h=3.4*it.s;const px=x,py=y-6*it.s;g.strokeStyle='rgba(20,20,30,.8)';g.lineWidth=.35;g.beginPath();g.moveTo(px,y);g.lineTo(px,py);g.stroke();
      g.fillStyle=it.c;g.beginPath();g.moveTo(px,py);for(let j=0;j<=4;j++){const q=j/4;g.lineTo(px+q*w,py+Math.sin(t*5+it.ph+q*3)*.8*it.s*amp);}for(let j=4;j>=0;j--){const q=j/4;g.lineTo(px+q*w,py+h+Math.sin(t*5+it.ph+q*3)*.8*it.s*amp);}g.closePath();g.fill();
      g.strokeStyle='rgba(5,5,15,.7)';g.lineWidth=.3;g.stroke();}
    else if(it.ty==='towel'){if(hype<1.5&&!near)continue;g.save();g.translate(x,y-3*it.s);g.rotate(a*.9);g.fillStyle=it.c;g.fillRect(-2.6*it.s,-.8*it.s,5.2*it.s,1.6*it.s);g.strokeStyle='rgba(5,5,15,.6)';g.lineWidth=.3;g.strokeRect(-2.6*it.s,-.8*it.s,5.2*it.s,1.6*it.s);g.restore();}
    else{const f=(t*.7+it.ph)%4;if(f<.06||(hype>1&&f%1<.05)){g.globalCompositeOperation='lighter';const lg=g.createRadialGradient(x,y,0,x,y,4*it.s);lg.addColorStop(0,'rgba(255,255,255,.95)');lg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=lg;g.fillRect(x-4*it.s,y-4*it.s,8*it.s,8*it.s);g.globalCompositeOperation='source-over';}}}
  if(wv>0){g.globalCompositeOperation='lighter';const lg=g.createLinearGradient(wx-20,0,wx+20,0);lg.addColorStop(0,'rgba(255,240,200,0)');lg.addColorStop(.5,'rgba(255,240,200,.16)');lg.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=lg;g.fillRect(wx-20,-A_TOP,40,CAMB.barTop+A_TOP);}
  g.restore();drawFansB(g,k,t,hype,wv);}

/* ----- 점수 넘김판 (탁구대 옆 바닥) ----- */
function drawFlipBoardB(g,a,b,c1,c2){const C=CAMB;const Y=C.Yv(.5),X=-1.0;const s=C.sc(Y);const base=C.P(X,Y,0),top=C.P(X,Y,.95);
  const w=.4*s,h=.27*s;g.fillStyle='#1b2033';g.fillRect(base[0]-.015*s,top[1],.03*s,base[1]-top[1]);
  const x0=top[0]-w/2,y0=top[1]-h;g.fillStyle='#0b0f22';g.fillRect(x0,y0,w,h);g.strokeStyle=TABLE_COL.ink;g.lineWidth=.4;g.strokeRect(x0,y0,w,h);
  for(const [i,v,c] of [[0,a,c1],[1,b,c2]]){const cx=x0+w*.04+i*w*.48,cw=w*.44;g.fillStyle=c;g.fillRect(cx,y0+h*.06,cw,h*.14);g.fillStyle='#f4f6ff';g.fillRect(cx,y0+h*.24,cw,h*.7);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(cx,y0+h*.58,cw,h*.03);
    strokeText(g,String(v),cx+cw/2,y0+h*.6,h*.62,'#120a24',{font:FONT_N,sw:0});}}

/* ----- 매끈한 공 (B안) ----- */
function drawBallB(g,x,y,h,shadow,spin,t,chance,v){const hk=hkOf(v);const d=clamp(2*HWv(clamp(v,-.4,1.6))/124*10,4,16)/2;const by=y-h*hk;
  if(shadow){g.fillStyle='rgba(0,0,10,.38)';g.beginPath();g.ellipse(x,y+.3,d*.55,d*.2,0,0,Math.PI*2);g.fill();}
  else if(v>1.02||v<-.02){const u=UX(x,v);const f=CAMB.pt(u,v,0);g.fillStyle='rgba(0,0,10,.3)';g.beginPath();g.ellipse(f[0],f[1],d*.6,d*.22,0,0,Math.PI*2);g.fill();}
  const r=d/2;const gr=g.createRadialGradient(x-r*.35,by-r*.4,r*.1,x,by,r);gr.addColorStop(0,'#ffffff');gr.addColorStop(.6,'#f1ede4');gr.addColorStop(1,'#bdb3a2');
  g.fillStyle=gr;g.beginPath();g.arc(x,by,r,0,Math.PI*2);g.fill();g.strokeStyle=chance&&Math.floor(t*12)%2?'#ff3a4a':'rgba(10,10,30,.85)';g.lineWidth=Math.max(.3,r*.28);g.stroke();
  const sc=spin&&SPIN_COL[spin.k];
  if(sc&&spin.s>.15){const ph=(t*(8+spin.s*14))%1;g.strokeStyle=sc;g.lineWidth=Math.max(.25,r*.3);g.beginPath();
    if(spin.k==='top'){const yy=by+r-ph*2*r;const w=Math.sqrt(Math.max(0,r*r-(yy-by)**2));g.moveTo(x-w,yy);g.lineTo(x+w,yy);}
    else if(spin.k==='back'){const yy=by-r+ph*2*r;const w=Math.sqrt(Math.max(0,r*r-(yy-by)**2));g.moveTo(x-w,yy);g.lineTo(x+w,yy);}
    else{const xx=x+(spin.dir>0?-r+ph*2*r:r-ph*2*r);const hh=Math.sqrt(Math.max(0,r*r-(xx-x)**2));g.moveTo(xx,by-hh);g.lineTo(xx,by+hh);}g.stroke();}}
{const _db=drawBall;drawBall=function(g,x,y,h,shadow,spin,t,chance,v=.5){if(TB.cam)return drawBallB(g,x,y,h,shadow,spin,t,chance,v);return _db(g,x,y,h,shadow,spin,t,chance,v);};}

/* ----- 광고판 좌표 · 경기장 그리기 연결 ----- */
{const _ab=adBoardsOf;adBoardsOf=function(k){if(TB.cam&&arenaSrcB(k))return AD_B;return _ab(k);};}
{const _b=buildArena;buildArena=function(k,spon,hd=false){if(hd&&TB.cam){const c=buildArenaB(k,spon);if(c)return c;}return _b(k,spon,hd);};}

/* ----- 미리보기 장면 (매치업 · 경기장 소개) ----- */
{const _d=drawHDScene;drawHDScene=function(cv){let d;try{d=JSON.parse(cv.dataset.hds);}catch(e){return _d(cv);}const n=d.n,o=d.o;
  if(!((n==='matchup'||n==='arenaview')&&o&&o.arena))return _d(cv);
  const A=ART_BI.arena&&ART_BI.arena[o.arena];if(!A)return _d(cv);const im=imgOK(A.bg)?A.bg:A.play;if(im&&!im.complete){im.addEventListener('load',()=>drawHDScene(cv),{once:true});return;}
  if(!arenaSrcB(o.arena))return _d(cv);
  const g=cv.getContext('2d');const W2=cv.width,H2=cv.height;const sc=W2/160;const hW=H2/sc;const oF=Math.round(CAMB.pt(.5,O_V-CAMB.BODY,0)[1]);const hF=CAMB.hAt(CAMB.Yv(O_V-CAMB.BODY));
  const y0=n==='matchup'?oF-hW*.68:oF-hW*.5;const bg=buildArenaB(o.arena,o.spon,Math.min(4,Math.ceil(sc)),0);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';const bs=bg.width/160;g.drawImage(bg,0,(A_TOP+y0)*bs,160*bs,hW*bs,0,0,W2,H2);
  const oldTB={...TB};TB.cam=true;g.save();g.setTransform(sc,0,0,sc,0,-y0*sc);drawAdBoards(g,o.arena,o.spon,1.2,null);drawCrowdB(g,o.arena,1.3,{hype:1.4});
  if(n==='matchup'&&o.oWho){const OA=artBIOf(o.oWho);if(OA&&imgOK(OA.front)){actorShadow(g,80,oF,hF,'std');drawFitV(g,OA.front,80,oF,hF);drawTableOverB(g,o.arena,o.spon);}}
  g.restore();Object.assign(TB,oldTB);};}

/* ----- 세리머니: 뒤 → 앞으로 도는 모습을 원화 그대로 (고해상도) ----- */
function drawCelebTurn(g,a,ce,x){const def=M.pDef;const can=typeof pupOn==='function'&&pupOn(def,'front')&&pupOn(def,'back');if(!can)return null;
  const T1=.13,T2=.26;
  if(a<T2){const back=a<T1;const k=back?1-a/T1:(a-T1)/(T2-T1);g.save();g.translate(x,0);g.scale(Math.max(.04,k),1);g.translate(-x,0);
    const r=drawRigActor(g,M.p,def,back?'back':'front','near',P_FOOT,M.pdx,'idle',0);g.restore();
    if(!back){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=(1-k)*.8;const gl=g.createRadialGradient(x,P_BASE-30,1,x,P_BASE-30,40);gl.addColorStop(0,'#ffffff');gl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gl;g.fillRect(x-40,P_BASE-70,80,80);g.restore();}
    return r;}
  const fi=Math.floor((a-T2)*RFPS);return drawRigActor(g,M.p,def,'front','near',P_FOOT,M.pdx,ce.anim,fi);}

/* ----- 공 가림 투시 창 대상 공 (연습 모드) ----- */
function trainOccBall(now){if(!T)return null;
  if(T.kind==='multi'){let best=null,bv=-9;for(const b of T.balls){const p=clamp((now-b.t0)/b.dur,0,1.1);const pb=.62;const u=.5+(([.2,.5,.8][b.lane])-.5)*p;let v,h;
      if(p<pb){const q=p/pb;v=O_V+(.75-O_V)*q;h=HIT_H*(1-q)+40*q*(1-q);}else{const q=(p-pb)/(1-pb);v=.75+(P_V-.75)*q;h=HIT_H*q+36*q*(1-q);}
      if(v>bv){bv=v;best={x:XU(u,v),y:VY(v)-h*hkOf(v),v};}}return best;}
  if(T.kind==='serve'&&T.fly){const p=clamp((now-T.fly.t0)/T.fly.dur,0,1);const v=P_V+(T.fly.v1-P_V)*p,u=T.fly.u0+(T.fly.u1-T.fly.u0)*p;const h=HIT_H*(1-p)+30*p*(1-p);return {x:XU(u,v),y:VY(v)-h*hkOf(v),v};}
  return null;}

/* ----- 타이밍 링: 매끈한 타원 (B안) ----- */
{const _rg=ring;ring=function(g,x,y,r,col){if(!TB.cam)return _rg(g,x,y,r,col);g.save();g.strokeStyle=col;g.lineWidth=.7;g.beginPath();g.ellipse(x,y,r,r*.55,0,0,Math.PI*2);g.stroke();g.restore();};}

/* ----- 세리머니 · 승리 포즈 때는 카메라를 살짝 내려 내 선수 상반신이 보이게 ----- */
function camExtra(){if(!TB.cam||mode!=='match'||!M||CAM_Z<1)return 0;const ce=M.celeb&&CLOCK-M.celeb.t0<1.7;const win=(M.state==='end'||M.state==='done')&&M.won;return ce||win?-Math.round(CAMB.hN*.36):0;}

/* ----- 발까지 보기(줌아웃) 모드: 월드 전체를 CAM_Z로 줄여 상대 머리 ~ 내 발끝이 HUD와 조작 패널 사이에 들어가게 ----- */
let CAM_Z=1,CAM_T=0;CAMB.feet=true;try{CAMB.feet=localStorage.getItem('pm.feet')!=='0';}catch(e){}
function camZoomFit(CH0,rb,hudW){document.documentElement.classList.toggle('feet',!!(TB.cam&&CAMB.feet));if(!(TB.cam&&CAMB.feet)){CAM_Z=1;XM=0;return false;}const top=hudW+3,bot=CH0-rb-3;const w0=CAMB.oHead-6,w1=P_FOOT+5;
  CAM_Z=clamp((bot-top)/(w1-w0),.6,1);CAM_T=bot-CAM_Z*w1;XM=CAM_Z<1?Math.ceil(80/CAM_Z-80)+2:0;return CAM_Z<1;}
function camWorld(g,cx){g.translate(80-cx,CAM_T+(WOY-WOYT));g.scale(CAM_Z,CAM_Z);g.translate(-80,0);}
function camWorldBG(g,bg){const xm=bg.xm||0;g.save();g.imageSmoothingEnabled=true;g.drawImage(bg,-xm,-A_TOP,160+2*xm,A_H);g.restore();}
const scr2world=(sx,sy,cx)=>CAM_Z<1&&TB.cam?[80+(sx-80+cx)/CAM_Z,(sy-CAM_T-(WOY-WOYT))/CAM_Z]:[sx+cx,sy-Math.round(WOY)];
function camBgRefresh(){if(!TB.cam)return;if(mode==='match'&&M&&M.hd&&M.bg&&(M.bg.xm||0)!==XM){const c=buildArenaB(M.arena,M.spon);if(c)M.bg=c;}
  if(mode==='train'&&T&&T.hd&&T.bg&&(T.bg.xm||0)!==XM){const c=buildArenaB(S.city,sponsorLayout(S.city));if(c)T.bg=c;}}

/* ----- 관중 움직임 (v17.1): 그림은 그대로 두고 그 위에 얹음 · 조명 훑기 + 앞줄 응원단 + 득점 색종이 ----- */
const STANDS_B=new Map();
function drawStandsB(g,k,t,hype,wv){const src=arenaSrcB(k);if(!src)return;const bt=CAMB.barTop;
  g.save();const sw=(t*.16)%1;g.globalCompositeOperation='lighter';const lx=-40+sw*240,ly=bt-26;const lg=g.createRadialGradient(lx,ly,0,lx,ly,34);lg.addColorStop(0,'rgba(255,245,210,'+(.10+(hype-1)*.07).toFixed(3)+')');lg.addColorStop(1,'rgba(255,245,210,0)');g.fillStyle=lg;g.fillRect(lx-34,ly-34,68,60);g.restore();}
// 앞줄 응원단 (v17.2): 초기 도트 선수 엔진으로 만든 관중 · 관절 애니메이션(손 흔들기 · 주먹 · 만세 · 점프) · 광고판 위로 상반신만
const FANS_B=new Map();const FAN_ANIMS=['idle','wave','fist','vsign','win','hop','roar'];
function fanDefsB(k){const key='defs|'+k;let D=FANS_B.get(key);if(D)return D;const city=CITY[k]||CITY.seoul;D=[];
  for(let i=0;i<6;i++){const look=randLook();look.body=['std','slim','std','muscle','slim','std'][i];look.hairC=[0,1,5,0,2,1][i];look.gear=i%3===0?'cap':'none';look.acc='none';const uni={c:i%3===2?mixc(city.c,'#ffffff',.55):city.c,c2:city.c2||'#ffffff',pat:i%2?'plain':(city.pat||'plain')};
    const d={look,uni,hand:i%2?'L':'R',grip:'shake',rubber:'inv',style:'all',who:null,fan:true};d.key='fan|'+k+'|'+i+'|'+JSON.stringify([look,uni]);D.push(d);}
  // 미리 굽기 (프레임 사이 여유 시간에 조금씩)
  for(const d of D)pxrWarm(d,'front','far',['idle']);setTimeout(()=>{for(const d of D)pxrWarm(d,'front','far',FAN_ANIMS.slice(1));},400);
  FANS_B.set(key,D);return D;}
function fansOfB(k){const key=k+'|'+CAMB.barTop.toFixed(1);let L=FANS_B.get(key);if(L)return L;const R=rng(k.length*131+7);const D=fanDefsB(k);L=[];
  for(let x=-50;x<212;x+=11+R()*6){if(R()<.15)continue;L.push({x:x+R()*2,s:.92+R()*.16,ph:R()*6.28,sp:.7+R()*.7,d:D[Math.floor(R()*D.length)],ch:{x:0,anim:'idle',at:0},fav:FAN_ANIMS[1+Math.floor(R()*3)],hot:R()<.5?'win':R()<.5?'hop':'roar',row:R()<.35?1:0});}
  L.sort((a,b)=>b.row-a.row);FANS_B.set(key,L);return L;}
function fanFrame(d,anim,t){const i=pxFrameAt(anim,t);const idx=i<0?0:i;let r=pxrGet(d,'front','far',anim,idx);if(r)return r;pxrQueue(d,'front','far',anim,idx);r=pxrGet(d,'front','far','idle',0);if(!r)pxrQueue(d,'front','far','idle',0);return r;}
function drawFansB(g,k,t,hype,wv){const src=arenaSrcB(k);if(!src||!(src.mode==='bg'||src.mode==='train'))return;if(typeof pxrGet!=='function')return;const L=fansOfB(k);
  const s=CAMB.sc(CAMB.courtBack);const bt=CAMB.barTop;const wx=wv>0?-20+wv/1.8*200:-999;const natH=PXR_SZ.far.s*94;const city=CITY[k]||CITY.seoul;
  g.save();g.beginPath();g.rect(-80,-A_TOP,320,bt+A_TOP+.2);g.clip();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  for(const f of L){const near=Math.abs(f.x-wx)<18;let anim='idle';const cy=(t*.2*f.sp+f.ph)%5;
    if(hype>1.4||near)anim=f.hot;else if(cy<1.3)anim=f.fav;
    if(f.ch.anim!==anim){f.ch.anim=anim;f.ch.at=t;}
    const r=fanFrame(f.d,anim,Math.max(0,t-f.ch.at));if(!r)continue;
    const sc=s*1.6*.78*f.s/natH*(f.row?.88:1);const foot=bt+natH*sc*.52-(f.row?natH*sc*.16:0);const w=r.w*sc,h=r.h*sc;
    g.drawImage(r.img,f.x-w/2,foot-r.fy*sc,w,h);}
  g.restore();
  // 득점 색종이 (홈 관중 쪽 득점 직후 2초)
  if(typeof M!=='undefined'&&M&&M.hypeT&&M.hypeSide==='home'){const t0=M.hypeT-1.2,e=CLOCK-t0;if(e>0&&e<2.4){const cols=[city.c,city.c2||'#ffffff','#ffd23f','#ffffff'];g.save();
    for(let i=0;i<46;i++){const x0=((i*37)%200)-20,sp=26+(i%5)*7;const y=-A_TOP+40+e*sp+(i%7)*6-20;if(y>bt+30)continue;const x=x0+Math.sin(e*4+i)*4;g.globalAlpha=Math.min(1,(2.4-e)*1.5);g.fillStyle=cols[i%4];g.save();g.translate(x,y);g.rotate(e*6+i);g.fillRect(-.9,-.45,1.8,.9);g.restore();}g.restore();}}}

/* ================= v16 · 일반 선수 · 연습생 원화 풀 =================
   · 12명(남녀 × 6체형) 앞 · 뒤 · 초상 원화를 회색 유니폼으로 받아 팀 컬러로 다시 칠함
   · 성별 · 체형으로 자동 배정 (연습생은 직접 고름) · 머리색 · 등번호 · 라켓 색만 바꿔 개성을 줌
   · 원화가 오기 전(ART_MAN.pool 비어 있음)에는 기존 도트 캐릭터 그대로 */
const POOL_BODY={kid:'kid',slim:'slim',std:'average',muscle:'muscular',elder:'elder',big:'big'};
const POOL_BODY_R=Object.fromEntries(Object.entries(POOL_BODY).map(([a,b])=>[b,a]));
const POOL_BODY_KO={kid:'꼬마',slim:'슬림',average:'표준',muscular:'근육',elder:'노장',big:'거구'};
const HAIR_TINT=[null,'#5a3418','#2e1c10','#c9a35a','#8e2a18','#8a8f9a','#2a3a6a'];
const HAIR_TINT_KO=['기본','갈색','흑갈색','금발','적갈색','애쉬','남색'];
// v18.5 꾸미기: 반바지 · 운동화 · 헤어밴드 색 (0=기본)
const SHORTS_COL=[null,'#15161c','#f2f3f7','#b3202a','#1f7a4a','#6a3ab0','#c98a1a'],SHOE_COL=[null,'#f4f5f8','#17181e','#2a6ad8','#1e9a5a','#f0c21a','#e0428e'],BAND_COL=[null,'#f4f5f8','#d8262e','#00a1de','#f0c21a','#17181e','#1e9a5a'];
const PADDLE_COL=['#d8262e','#2a5ad8','#e0428e','#7a3ad0','#1e9a5a','#f08a1a'];
const PADDLE_KO=['빨강','파랑','분홍','보라','초록','주황'];
const POOL_SRC={};let POOL_PARTS=new WeakMap();
// v19: 생성 선수는 도트로 통일 (일러스트 풀은 꺼 둠 · true로 바꾸면 예전 방식)
const POOL_USE=false;
const poolOn=()=>POOL_USE&&typeof ART_MAN!=='undefined'&&ART.bi&&(ART_MAN.pool||[]).length>0;
const poolKO=k=>`${k[0]==='f'?'여':'남'} · ${POOL_BODY_KO[k.slice(2)]||k.slice(2)}`;
function poolLoad(){if(typeof ART_MAN==='undefined')return;for(const key of (ART_MAN.pool||[])){if(POOL_SRC[key])continue;POOL_SRC[key]={};
  if((ART_MAN.poolArm||{})[key]){const am=new Image();am.decoding='async';am.onload=()=>{POOL_ART.clear();POOL_PARTS=new WeakMap();};am.src=assetURL(`img/pool/${key}_back_arm.webp`);POOL_SRC[key].arm=am;}
  for(const v of ['front','back','portrait']){const im=new Image();im.decoding='async';im.onload=()=>{POOL_ART.clear();if(typeof artBump==='function')artBump();};im.src=assetURL(`img/pool/${key}_${v}.webp`);POOL_SRC[key][v]=im;}}}
const hashS=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
function poolSex(look){if(look.sex)return look.sex;return ['pony','bob','twin','long'].includes(look.hair)?'f':look.hair==='perm'?((look.skin|0)%2?'f':'m'):'m';}
function poolKeyOf(look){const L=ART_MAN.pool||[];if(!L.length)return null;if(look.pool&&L.includes(look.pool))return look.pool;const sx=poolSex(look);const k=sx+'_'+(POOL_BODY[look.body]||'average');if(L.includes(k))return k;
  const same=L.filter(x=>x[0]===sx);const any=same.length?same:L;return any[hashS(JSON.stringify([look.hair,look.skin,look.body]))%any.length];}
// 회색 유니폼 → 팀 컬러 · 머리 · 라켓 다시 칠하기 (+ 뒷모습 등번호)
function poolPaint(im,o){const W=im.naturalWidth,H=im.naturalHeight;const [c,g]=cvs(W,H);if(o.flip){g.translate(W,0);g.scale(-1,1);}g.drawImage(im,0,0);g.setTransform(1,0,0,1,0,0);
  c.naturalWidth=W;c.naturalHeight=H;
  let d=null;try{d=g.getImageData(0,0,W,H);}catch(e){}
  if(d){const a=d.data;let top=H,bot=0;for(let y=0;y<H;y+=2){for(let x=0;x<W;x+=3){if(a[(y*W+x)*4+3]>40){if(y<top)top=y;if(y>bot)bot=y;break;}}}
    const fh=Math.max(1,bot-top),v=o.view;
    const tb0=v==='portrait'?top+fh*.55:top+fh*.17,tb1=v==='portrait'?H:top+fh*.58,hb1=v==='portrait'?top+fh*.42:top+fh*.2;
    const T=o.uni?hexRGB(o.uni.c):null,HT=o.ht&&HAIR_TINT[o.ht]?hexRGB(HAIR_TINT[o.ht]):null,PC=o.pc&&v!=='portrait'?hexRGB(PADDLE_COL[o.pc]):null;
    const SH=o.sh&&SHORTS_COL[o.sh]&&v!=='portrait'?hexRGB(SHORTS_COL[o.sh]):null,SN=o.sn&&SHOE_COL[o.sn]&&v!=='portrait'?hexRGB(SHOE_COL[o.sn]):null,BD=o.bd&&BAND_COL[o.bd]?hexRGB(BAND_COL[o.bd]):null;
    // 머리 중심 · 폭 (긴 머리 · 헤어밴드 범위용)
    let hx=0,hn=0,hl=W,hr=0;for(let y=top;y<top+fh*(v==='portrait'?.3:.1);y+=2)for(let x=0;x<W;x+=2)if(a[(y*W+x)*4+3]>60){hx+=x;hn++;if(x<hl)hl=x;if(x>hr)hr=x;}
    const hcx=hn?hx/hn:W/2,hhw=hn?(hr-hl)/2:fh*.08;const hz1=v==='portrait'?top+fh*.62:top+fh*.4;let fy=-1,frow=0;
    const JM=(o.num&&v==='back'&&T)?new Uint8Array(W*H):null;let jx=0,jn=0,jl=W,jr=0;const nb0=top+fh*.24,nb1=top+fh*.36;
    if(T||HT||PC||SH||SN||BD)for(let y=top;y<=Math.min(H-1,bot+2);y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(a[i+3]<20)continue;const r=a[i],gg=a[i+1],b=a[i+2];const mx=Math.max(r,gg,b),mn=Math.min(r,gg,b);const L=(mx+mn)/510,s=(mx-mn)/255;
      const skin=r>gg&&gg>b&&s>.16&&L>.26;
      if(BD&&fy<0&&v!=='back'&&skin&&y<top+fh*(v==='portrait'?.45:.14)&&Math.abs(x-hcx)<hhw*.45){if(++frow>hhw*.25)fy=y;}
      if(T&&y>=tb0&&y<=tb1&&s<.11&&L>.2&&L<.86){if(JM){JM[y*W+x]=1;if(y>=nb0&&y<=nb1){jx+=x;jn++;if(x<jl)jl=x;if(x>jr)jr=x;}}const f=L/.54;for(let k=0;k<3;k++)a[i+k]=f<=1?T[k]*f:T[k]+(255-T[k])*Math.min(1,(f-1)*1.4);}
      // (유니폼 분기 뒤) 머리색: 어두운 머리의 명암을 0~1로 펴서 새 색에 입힘 (검은 머리에도 금발 · 애쉬가 제대로 보임) · 백발(노장)도 지원
      else if(HT&&!skin&&((y<hb1&&((L>.045&&L<.45&&s<.5)||(s<.1&&L>=.45&&L<.93)))||(y<hz1&&Math.abs(x-hcx)<hhw*1.9&&L>.075&&L<.2&&s<.3))){
        const t=L>=.45?(.55+(L-.45)*.9):clamp((L-.045)/.3,0,1);const f=.32+t*.95;for(let k=0;k<3;k++){const c=HT[k]*f;a[i+k]=Math.min(255,c>255?255:c+(t>.8?(255-c)*(t-.8)*1.6:0));}}
      else if(SH&&y>top+fh*.36&&y<top+fh*.76&&b>r*1.2&&b>gg*1.02&&L<.5&&L>.06){const f=L/.2;for(let k=0;k<3;k++)a[i+k]=Math.min(255,SH[k]*Math.min(1.25,.35+f*.6));}
      else if(SN&&y>top+fh*.84&&r>gg*1.6&&r>b*1.5&&s>.3){const f=L/.36;for(let k=0;k<3;k++)a[i+k]=Math.min(255,SN[k]*Math.min(1.15,.3+f*.7));}
      else if(PC&&y>top+fh*.25&&y<top+fh*.86&&s>.5&&r>gg*1.8&&r>b*1.6){const f=L/.5;for(let k=0;k<3;k++)a[i+k]=Math.min(255,PC[k]*f);}}
    if(BD){ // 헤어밴드: 앞 · 초상은 이마 시작 줄, 뒤는 머리 위에서 같은 비율 위치에 띠를 두름 (머리 윤곽 안쪽만)
      const by=v==='back'?Math.round(top+fh*.062):fy;if(by>0){const bh=Math.max(3,Math.round(fh*(v==='portrait'?.05:.021)));const y0=by-Math.round(bh*.35);
        for(let y=y0;y<y0+bh&&y<H;y++){const e=(y-y0)/(bh-1);for(let x=Math.max(0,Math.floor(hcx-hhw*1.25));x<Math.min(W,hcx+hhw*1.25);x++){const i=(y*W+x)*4;if(a[i+3]<120)continue;const L0=(Math.max(a[i],a[i+1],a[i+2])+Math.min(a[i],a[i+1],a[i+2]))/510;if(L0<.04)continue;
          const sh=(e<.14||e>.86)?.45:(.82+.18*Math.cos((x-hcx)/(hhw*1.25)*1.4));for(let k=0;k<3;k++)a[i+k]=Math.min(255,BD[k]*sh);}}}}
    g.putImageData(d,0,0);
    if(o.num&&v==='back'){
      // v18: 등번호를 몸통(유니폼) 가운데에 맞춤 · 유니폼 위에만 찍혀 머리카락 · 팔에 가려짐
      const cx=jn>200?jx/jn:W/2,jw=jn>200?jr-jl:fh*.3,cy=top+fh*.31,sz=Math.min(fh*.115,jw*.42);const [nc,ng]=cvs(W,H);
      ng.font=`${sz}px ${FONT_N}`;ng.textAlign='center';ng.textBaseline='middle';ng.lineJoin='round';ng.lineWidth=sz*.14;ng.strokeStyle='#05040f';ng.strokeText(String(o.num),cx,cy);ng.fillStyle=(o.uni&&o.uni.c2&&o.uni.c2!==o.uni.c)?o.uni.c2:'#ffffff';ng.fillText(String(o.num),cx,cy);
      if(JM){try{const nd=ng.getImageData(0,0,W,H),na=nd.data;const x0=Math.max(0,Math.floor(cx-sz*1.6)),x1=Math.min(W,Math.ceil(cx+sz*1.6)),y0=Math.max(0,Math.floor(cy-sz)),y1=Math.min(H,Math.ceil(cy+sz));
        for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){if(!JM[y*W+x]){let near=0;for(let k=1;k<=2&&!near;k++)if(JM[y*W+x-k]||JM[y*W+x+k]||JM[(y-k)*W+x]||JM[(y+k)*W+x])near=1;if(!near)na[(y*W+x)*4+3]=0;}}ng.putImageData(nd,0,0);}catch(e){}}
      g.save();g.globalCompositeOperation='source-atop';g.drawImage(nc,0,0);g.restore();}}
  // HTML 초상용 주소 (보안 제한이면 원본 주소)
  let url=null;Object.defineProperty(c,'src',{get(){if(url)return url;try{url=c.toDataURL('image/webp',.9);}catch(e){url=im.src;}return url;}});
  return c;}
const POOL_ART=new Map();
function poolArtLook(look,uni,hand,num){if(!poolOn())return null;const key=poolKeyOf(look||{});if(!key)return null;poolLoad();const S0=POOL_SRC[key];if(!S0||!imgOK(S0.front)||!imgOK(S0.back))return null;
  // 지정하지 않은 꾸미기 값은 외형 정보로 정해 둠 → 같은 원화를 쓰는 생성 선수끼리도 머리색 · 헤어밴드 · 운동화가 달라짐
  const hv=hashS(JSON.stringify([look.hair,look.hairC,look.skin,look.eye,look.num,look.acc]));const eld=key.includes('elder');
  const ht=look.hairT!=null?look.hairT|0:(eld?0:[0,0,0,1,2,5,4][hv%7]),pc=look.pc|0,sh=look.sh|0,sn=look.sn!=null?look.sn|0:[0,0,1,2,3,0][(hv>>4)%6],bd=look.bd!=null?look.bd|0:((hv>>7)%4===0?1+(hv>>9)%6:0),flip=hand==='L';const ck=[key,uni&&uni.c,uni&&uni.c2,flip,ht,num,pc,sh,sn,bd].join('|');let A=POOL_ART.get(ck);if(A)return A;
  A={id:'pool_'+key,pool:key,seq:{},seqDef:{},motDef:{},mot:{}};
  A.front=poolPaint(S0.front,{uni,ht,pc,sh,sn,bd,flip,view:'front'});A.back=poolPaint(S0.back,{uni,ht,pc,sh,sn,bd,flip,view:'back',num});
  A.motDef=((ART_MAN.poolMot||{})[key])||{};if(A.motDef.back||A.motDef.front)A.motPaint=(im,d)=>poolSheetPaint(im,d,{uni,ht,pc,sh,sn,bd});
  if(S0.arm&&imgOK(S0.arm)&&ART_MAN.poolArm[key]){const pv=ART_MAN.poolArm[key];A.arm={mask:S0.arm,flip,px:flip?1-pv[0]:pv[0],py:pv[1],amp:pv[2]||1};}
  A.portrait=imgOK(S0.portrait)?poolPaint(S0.portrait,{uni,ht,pc,sh,sn,bd,flip:false,view:'portrait'}):A.front;A.card=A.front;
  POOL_ART.set(ck,A);if(POOL_ART.size>40)POOL_ART.delete(POOL_ART.keys().next().value);return A;}
// 이름으로 성별 추정 (원화 풀 배정용) · 직접 고른 원화가 있으면 그대로
const NAME_M=new Set(['민준','서준','도윤','예준','시우','하준','지호','주원','지훈','현우','태양','건우','우진','선우','은찬','로운']),NAME_F=new Set(['서연','서윤','하은','민서','수아','지아','다은','채원','윤서','유나','소율']);
const nameSex=n=>{const g=String(n||'').slice(1);return NAME_M.has(g)?'m':NAME_F.has(g)?'f':null;};
function poolArtOf(id){if(!poolOn()||typeof S==='undefined'||!S)return null;const p=(S.players||[]).find(q=>q.id===id)||(S.fa||[]).find(q=>q.id===id)||(typeof POOL_EXTRA!=='undefined'&&POOL_EXTRA.get(id));if(!p||p.ace)return null;
  const look=p.look.pool||p.look.sex?p.look:{...p.look,sex:nameSex(p.name)||undefined};
  return poolArtLook(look,uniMe(),p.hand,p.look.num||((p.id|0)%89)+1);}
poolLoad();

// 생성된 풀 동작 시트(회색 유니폼)를 칸마다 팀 컬러로 다시 칠함
function poolSheetPaint(im,d,o){const W=im.naturalWidth,H=im.naturalHeight;if(!W||!d.fw)return null;const [c,g]=cvs(W,H);c.naturalWidth=W;c.naturalHeight=H;
  const [tc,tg]=cvs(d.fw,d.fh);tc.naturalWidth=d.fw;tc.naturalHeight=d.fh;const cols=d.cols||Math.floor(W/d.fw),rows=Math.ceil(H/d.fh);
  for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){tg.clearRect(0,0,d.fw,d.fh);tg.drawImage(im,q*d.fw,r*d.fh,d.fw,d.fh,0,0,d.fw,d.fh);const p=poolPaint(tc,{...o,flip:false,view:'back'});g.drawImage(p,q*d.fw,r*d.fh);}
  return c;}
/* ----- 원화 풀 선수 코드 애니메이션: 가로 띠로 나눠 상체 비틀기 · 호흡 · 발 디딤 ----- */
// v18: 뒷모습 라켓 팔을 원화에서 떼어 어깨 축으로 돌림 (기존 원화 활용 · 스윙이 실제로 보임)
function poolParts(im,arm){let P=POOL_PARTS.get(im);if(P)return P;const W=im.width,H=im.height;const mk=()=>{const [c,g]=cvs(W,H);g.drawImage(im,0,0);return [c,g];};
  const dm=(g)=>{g.save();if(arm.flip){g.translate(W,0);g.scale(-1,1);}g.drawImage(arm.mask,0,0,W,H);g.restore();};
  const [b,bg]=mk();bg.globalCompositeOperation='destination-out';dm(bg);const [a,ag]=mk();ag.globalCompositeOperation='destination-in';dm(ag);P={body:b,arm:a};POOL_PARTS.set(im,P);return P;}
function poolArmAng(an,t,side){const T=pupTiming(an),ht=T.hit,D=Math.max(.2,T.dur);const e=k=>k*k*(3-2*k);let a=0,sc=1;
  const ph=(a0,a1,a2)=>{if(t<ht){return a0+(a1-a0)*e(clamp(t/ht,0,1));}const k=clamp((t-ht)/Math.max(.05,D-ht),0,1);return k<.35?a1+(a2-a1)*e(k/.35):a2+(0-a2)*e((k-.35)/.65);};
  switch(an){case 'idle':a=Math.sin(t*2.6)*.05;break;case 'run':a=Math.sin(t*11)*.16;break;
    case 'fh':a=ph(0,.35,-1.9);break;case 'bh':a=ph(0,.9,-.75);break;case 'block':case 'bblock':a=ph(0,-.5,-.65);break;
    case 'smash':a=ph(0,-2.5,.5);break;case 'cut':a=ph(0,-1.3,.45);break;case 'win':a=-2.4+Math.sin(t*9)*.25;break;
    default:if(an.startsWith('sv_')||an==='serve')a=ph(0,.5,-1.5);}
  return a*side;}
function poolWarpDraw(g,im0,w,h,an,t,side,ch,A,view){let im=im0,armP=null;if(A&&A.arm&&view==='back'){try{const P=poolParts(im0,A.arm);im=P.body;armP=P.arm;}catch(e){armP=null;im=im0;}}
  poolWarpBody(g,im,w,h,an,t,side,ch);
  if(armP){const T=pupTiming(an),ht=T.hit;let twist=0;if(['fh','bh','block','bblock','cut','serve','smash'].includes(an)){const dir=(an==='bh'||an==='bblock'?-side:side)*(an==='smash'?1.4:1);twist=t<ht?-dir*Math.sin(clamp(t/ht,0,1)*Math.PI/2):dir*(1-clamp((t-ht)/Math.max(.05,T.dur-ht),0,1));if(an==='block'||an==='bblock')twist*=.45;}
    const u=1-A.arm.py;const tw=twist*w*.07*Math.pow(u,1.4);const px=-w/2+A.arm.px*w+tw,py=-h*PUP_FOOT+A.arm.py*h;const ang=poolArmAng(an,t,side)*A.arm.amp;
    g.save();g.translate(px,py);g.rotate(ang);g.drawImage(armP,-A.arm.px*w,-A.arm.py*h,w,h);g.restore();}}
function poolWarpBody(g,im,w,h,an,t,side,ch){const N=12,iw=im.width,ih=im.height,y0=-h*PUP_FOOT;const T=pupTiming(an),ht=T.hit;
  let twist=0,breath=0,step=0,crouch=0;
  switch(an){
    case 'idle':breath=Math.sin(t*2.6);step=Math.sin(t*1.3)*.25;break;
    case 'run':step=Math.sin(t*11);breath=Math.sin(t*22)*.4;break;
    case 'fh':case 'bh':case 'block':case 'bblock':case 'cut':case 'serve':case 'smash':{const dir=(an==='bh'||an==='bblock'?-side:side)*(an==='smash'?1.4:1);
      if(t<ht){const k=clamp(t/ht,0,1);twist=-dir*Math.sin(k*Math.PI/2);crouch=k*.6;}else{const k=clamp((t-ht)/Math.max(.05,T.dur-ht),0,1);twist=dir*(1-k)*(t<ht+.1?1.2:1);crouch=(1-k)*.6;}
      if(an==='block'||an==='bblock')twist*=.45;break;}
    case 'win':breath=Math.sin(t*6)*1.6;break;
    case 'lose':breath=Math.sin(t*1.6)*.4;crouch=.5;break;}
  const sx=w/iw;for(let i=0;i<N;i++){const f0=i/N,f1=(i+1)/N;const u=1-(f0+f1)/2;// 위쪽일수록 1
    const tw=twist*w*.07*Math.pow(u,1.4)+breath*w*.008*Math.max(0,u-.4);
    const mid=(f0+f1)/2,q=mid>.62?(mid-.62)/.38:0;
    const sq=1-crouch*.05*Math.max(0,u-.3);
    const syS=Math.floor(f0*ih),shS=Math.ceil(f1*ih)-syS;const dy=y0+f0*h+(1-sq)*h*.35*(1-f0),dh=(f1-f0)*h*sq+.6;
    if(!q||!step){g.drawImage(im,0,syS,iw,shS,-w/2+tw,dy,iw*sx,dh);continue;}
    // 다리 구간: 좌우 반쪽을 번갈아 들어 올림 (발 디딤)
    const lf=h*.035*q,hw=Math.floor(iw/2);
    g.drawImage(im,0,syS,hw,shS,-w/2+tw,dy-Math.max(0,step)*lf,hw*sx,dh);
    g.drawImage(im,hw,syS,iw-hw,shS,-w/2+tw+hw*sx,dy-Math.max(0,-step)*lf,(iw-hw)*sx,dh);}}

// 우리 선수단 밖의 생성 선수(자유계약 · 아카데미 · 입단 신청)도 같은 원화 · 영입해도 그림이 그대로
const POOL_EXTRA=new Map();
function poolLookOf(p){return p.look.pool||p.look.sex?p.look:{...p.look,sex:nameSex(p.name)||undefined};}
function poolFaceHTML(p,uni,cls=''){if(!p||p.ace===true||(p.custom&&!(p.look&&p.look.pool))||!poolOn())return '';try{const inSquad=S&&(S.players||[]).some(q=>q.id===p.id);
  const A=poolArtLook(poolLookOf(p),inSquad?uniMe():(uni||{c:'#5a6488',c2:'#c7cde0',pat:'plain'}),p.hand,p.look.num||((p.id|0)%89)+1);
  if(!A||!imgOK(A.portrait))return '';if(p.id!=null&&!inSquad)POOL_EXTRA.set(p.id,p);return `<img class="por face ${cls}" src="${A.portrait.src}" alt="" draggable="false">`;}catch(e){return '';}}
// 생성 순간 성별을 정해 둠 → 이후 원화 배정이 바뀌지 않음
{const _gp=genPlayer;genPlayer=function(){const p=_gp.apply(this,arguments);try{if(p&&p.look&&!p.look.sex)p.look.sex=nameSex(p.name)||poolSex(p.look);}catch(e){}return p;};}

/* ================= 화면 렌더 ================= */
const SCR=['title','home','squad','club','market','league'];
function show(name){
  SCR.forEach(s=>$('#scr-'+s).hidden=s!==name);$('#tabs').hidden=name==='title';
  $('#main').dataset.bg=({home:'home',club:'club',squad:'squad',market:'market',league:'league'})[name]||'';
  if(S&&name!=='title'&&$('#play').hidden)Music.play(name==='market'?'market':'office');
  document.querySelectorAll('#tabs button').forEach(b=>{b.setAttribute('aria-current',b.dataset.tab===name?'page':'false');});
  if(S){const mk=document.querySelector('#tabs [data-tab="market"]');mk.querySelector('.dot')?.remove();if(S.offers.length||(isWindow()&&S.fa.length&&S.players.length<6))mk.insertAdjacentHTML('beforeend','<i class="dot" aria-hidden="true"></i>');}
  $('#main').scrollTop=0;renderChips();
}
function renderChips(){const c=$('#chips');if(!S||!$('#scr-title').hidden){c.innerHTML='';return;}
  c.innerHTML=`<span class="chip">S${S.season} W${S.week}/14</span><span class="chip ${S.budget<0?'bad':'gold'}">₩${fmt(S.budget)}만</span>`;}
function renderAll(){if(!S||S.over){if(S&&S.over){S=null;}renderTitle();show('title');Music.play('title');return;}
  renderHome();renderSquad();renderClub();renderMarket();renderLeague();show(S.tab||'home');}
const tagsHTML=p=>`<div class="tags"><span class="pill sky">${STYLES[p.style].ko}</span><span class="pill mut">${BODY[p.look.body].ko}</span><span class="pill ${p.hand==='L'?'gold':'mut'}">${p.hand==='L'?'왼손잡이':'오른손'}</span><span class="pill mut">${GRIPS[p.grip].ko}</span><span class="pill mut">${RUBBERS[p.rubber].ko}</span></div>`;
const tierOf=v=>v>=6?'gold':v>=4.5?'good':'mut';

/* ===== 타이틀 · 팀 선택 (KOF식 캐릭터 셀렉트) ===== */
const titleAnim={raf:0,city:'seoul',t0:0,base:null,bk:''};
let KLOGO=null;
// 한글 도트 로고 "핑마스터": 갈무리 글꼴 → 임계 → 3배 블록 → 외곽선 · 입체 그림자 · 두 톤 그라데이션
function buildKLogo(){if(KLOGO)return KLOGO;const txt='핑마스터';const [m,mg]=cvs(80,18);mg.font='bold 16px Galmuri11, "Do Hyeon", sans-serif';mg.textBaseline='top';mg.fillStyle='#000';mg.fillText(txt,0,1);
  const tw=Math.min(80,Math.ceil(mg.measureText(txt).width)+1),fw=Math.ceil(mg.measureText('핑').width);const d=mg.getImageData(0,0,80,18).data;const S2=3,PAD=4;
  const W2=(tw+PAD*2)*S2,H2=(18+PAD*2)*S2;const [c,g]=cvs(W2,H2);const on=(x,y)=>x>=0&&y>=0&&x<tw&&y<18&&d[(y*80+x)*4+3]>110;
  const blk=(x,y,col)=>{g.fillStyle=col;g.fillRect((x+PAD)*S2,(y+PAD)*S2,S2,S2);};
  for(let y=-3;y<21;y++)for(let x=-3;x<tw+3;x++){if(on(x,y))continue;let near=false,ext=false;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(on(x+dx,y+dy))near=true;for(const [dx,dy] of [[-1,-1],[-2,-2],[-1,-2],[-2,-1],[0,-2],[-2,0]])if(on(x+dx,y+dy))ext=true;
    if(near)blk(x,y,'#2a0a6a');else if(ext)blk(x,y,'#5a2ab0');}
  for(let y=0;y<18;y++)for(let x=0;x<tw;x++){if(!on(x,y))continue;const t=y/16;let col;if(x<fw){col=t<.25?'#fffbb0':t<.5?'#fff36a':t<.75?'#c8f04a':'#8fe04a';}else{col=t<.25?'#ffffff':t<.5?'#f0e0ff':t<.75?'#d4bcff':'#b89aff';}
    if(!on(x,y-1))col='#ffffff';if(!on(x+1,y)&&on(x-1,y))col=x<fw?'#6ab83a':'#9a7ae8';blk(x,y,col);}
  KLOGO=c;return c;}
function titleBase(k){const key=k;if(titleAnim.bk===key&&titleAnim.base)return titleAnim.base;const ct=CITY[k],a=ct.ace;const u={c:ct.c,c2:ct.c2,pat:ct.pat};
  const [c,g]=cvs(320,240);pixBG(g,320,240,null,3);
  const hc='#5ee8c8';for(const [sz,f] of [[86,0],[72,.22],[58,.45],[44,.7]])pixHeart(g,160,150,sz,mixc(hc,'#ffffff',f));
  const por=pixPortrait(a.look,u,'win',128,true);g.drawImage(por,96,104);
  g.fillStyle='#2a1a6a';g.fillRect(0,232,320,8);
  titleAnim.base=c;titleAnim.bk=key;return c;}
function drawTitleArt(g,t,k){g.drawImage(titleBase(k),0,0);const L=buildKLogo();const lx=Math.round(160-L.width/2),ly=6+Math.round(Math.sin(t*2)*2);g.drawImage(L,lx,ly);
  const sx=((t*90)%(L.width+80))-40;g.save();g.globalCompositeOperation='source-atop';g.restore();
  for(let i=0;i<4;i++){const x=((t*14+i*91)%360)-30,y=20+i*22;pixCloud(g,Math.round(x),y,16+i*3,'rgba(220,210,255,.7)','rgba(160,140,230,.6)');}
  g.save();g.scale(2,2);drawText3(g,'PING MASTER',80,ly/2+L.height/2-4,'#ffffff',1,'center');g.restore();
  for(let i=0;i<6;i++){const ph=(t*1.4+i*.31)%1;if(ph>.55)continue;const x=40+((i*97)%240),y=40+((i*53)%150);g.fillStyle='#ffffff';g.fillRect(x,y-2,1,5);g.fillRect(x-2,y,5,1);}
  if(Math.floor(t*2)%2===0){g.save();g.scale(2,2);drawText3(g,'> GAME START',80,111,'#ffffff',1,'center');g.restore();}}
function startTitleAnim(){cancelAnimationFrame(titleAnim.raf);titleAnim.t0=performance.now();const step=()=>{const cv2=$('#titleArt');if(!cv2||$('#scr-title').hidden){titleAnim.raf=0;return;}
  const g=cv2.getContext('2d');const tt=(performance.now()-titleAnim.t0)/1000;if(cv2.width===360&&titleHD())drawTitleHD(g,tt,titleAnim.city||'seoul');else{g.imageSmoothingEnabled=false;drawTitleArt(g,tt,titleAnim.city);}titleAnim.raf=requestAnimationFrame(step);};titleAnim.raf=requestAnimationFrame(step);}
const advOf=st=>{const A=STYLE_ADV[st]||{};const up=Object.keys(A).filter(k=>A[k]>0).map(k=>STYLES[k].ko),dn=Object.keys(A).filter(k=>A[k]<0).map(k=>STYLES[k].ko);return {up,dn};};
function renderTitle(){
  const saved=load();const el=$('#scr-title');let city=titleAnim.city||'seoul';
  const nameFor=k=>CITY[k].club;
  el.innerHTML=`<h1 class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">핑마스터 Ping Master</h1>
    <button class="titlebtn" id="btnTitle" aria-label="게임 시작, 팀 선택으로 이동">${titleHD()?'<canvas class="title-art hd" id="titleArt" width="360" height="540"></canvas>':'<canvas class="px title-art" id="titleArt" width="320" height="240"></canvas>'}</button>
    ${saved&&!saved.over?`<div class="box" id="saveBox"><span class="lbl">SAVE DATA</span><b>${esc(saved.club.name)}</b><span class="small muted">${CITY[saved.city].ko} · 시즌 ${saved.season} · WEEK ${saved.week}/14 · 예산 ${fmt(saved.budget)}만 · 신임 ${saved.trust}</span>
      <button class="btn block" id="btnCont">이어하기</button></div>`:''}
    <p class="tapnote" id="tapNote">화면을 누르면 팀 선택으로 이동</p>
    <div class="box selbox" id="selBox" hidden><div class="row sb"><span class="lbl">SELECT YOUR TEAM · 팀 선택</span><button class="btn ghost sm" id="btnBackTitle" type="button">타이틀로</button></div>
      <div class="selgrid">${CITIES.map(c=>`<button class="seltile" data-k="${c.k}" aria-pressed="${c.k===city}" style="--tc:${c.c}">${faceHTML('ace:'+c.ace.name,'sel')||porHTML(c.ace.look,{c:c.c,c2:c.c2,pat:c.pat},'normal','sel')}<span>${c.ko}</span></button>`).join('')}</div>
      <div id="selInfo"></div>
      <label for="clubName" class="small">클럽 이름</label><input class="txt" id="clubName" maxlength="14" autocomplete="off">
      <button class="btn block startbtn ${saved&&!saved.over?'ghost':''}" id="btnNew">${saved&&!saved.over?'새 클럽 창단 (기존 저장 삭제)':'&gt; GAME START'}</button>
      <div class="small muted" id="newNote"></div></div>
    <details class="box small howbox" id="howBox" hidden><summary class="lbl">HOW TO PLAY · 조작 방법</summary>
      <div>· 경기마다 <b>베이직</b>(자동 이동 + 4버튼) / <b>어드밴스드</b>(드래그 이동 + 스와이프, 보상 ×1.6) 선택</div>
      <div>· 공 궤적 색으로 회전 판단: <span style="color:#ff7a4a">주황 = 상회전</span>, <span style="color:#6aaaff">파랑 = 하회전</span>, <span style="color:#7ae04a">연두 = 횡회전</span>, 흰색 = 무회전</div>
      <div>· 서브: 상대 코트를 탭해 목표 지정 · 내 코트를 드래그해 위치 이동 · 버튼을 꾹 눌러 노란 구간에서 떼기</div>
      <div>· 선수마다 시그니처 서브가 있음: ★ 주특기 회전으로 넣으면 보너스</div>
      <div>· PERFECT 스매시·3구 공격·게임 획득 시 선수가 돌아서서 세리머니</div>
      <div>· 이사회 목표(순위·손익·팬)를 지키지 못해 신임도가 0이 되면 해임</div>
      <div class="muted">PC: 1~4 타격 · SPACE 서브 · Q 필살기 · ←→ 이동(어드밴스드)</div></details>`;
  const info=()=>{const c=CITY[city],a=c.ace;const av=advOf(a.style);const SV=SERVES[a.serve];
    $('#selInfo').innerHTML=`<div class="selinfo">${cardHTML(cardInfoCity(city,'fire'),'sel')}<div class="col g4">
      <span class="lbl">${c.en} · ${esc(c.club)}</span><b class="selname">${esc(a.name)}</b><span class="pill gold" style="align-self:flex-start">${esc(a.arch)} · ${a.age}세</span>
      <span class="small">"${esc(a.story)}"</span>
      <span class="tiny muted">${STYLES[a.style].ko} · ${a.hand==='L'?'왼손':'오른손'} · ${GRIPS[a.grip].ko} · ${RUBBERS[a.rubber].ko} · ${BODY[a.look.body].ko}</span></div></div>
      <div class="stats mini">${Object.keys(STAT_KO).map(k=>`<span>${STAT_KO[k]}</span><div class="bar"><i style="width:${a.stats[k]*10}%"></i></div><b>${a.stats[k].toFixed(1)}</b>`).join('')}</div>
      <div class="notice"><b>시그니처 서브</b> ${esc(SV.ko)}: ${esc(SV.desc)}</div>
      <div class="tiny"><span class="pos">강함: ${av.up.join(', ')||'없음'}</span> · <span class="neg">약함: ${av.dn.join(', ')||'없음'}</span></div>
      <div class="tiny muted">팀 보너스: ${BONUS_KO[c.bonus]} · 홈: ${ARENA_NAME[c.k]} · 마스코트 ${MASCOTS[c.k].name}</div>`;
    titleAnim.city=city;hydrateArt(el);};
  $('#clubName').value=nameFor(city);info();hydrateArt(el);startTitleAnim();
  el.querySelectorAll('.seltile').forEach(b=>b.onclick=()=>{const auto=$('#clubName').value===nameFor(city);city=b.dataset.k;el.querySelectorAll('.seltile').forEach(x=>x.setAttribute('aria-pressed',x===b));if(auto)$('#clubName').value=nameFor(city);sfx('hit');info();});
  const phase=ph=>{titleAnim.phase=ph;const sel=ph==='select';$('#btnTitle').hidden=sel;$('#tapNote').hidden=sel;const sv=$('#saveBox');if(sv)sv.hidden=sel;$('#selBox').hidden=!sel;$('#howBox').hidden=!sel;$('#main').scrollTop=0;if(sel){hydrateArt(el);}};
  $('#btnTitle').onclick=()=>{sfx('go');phase('select');};
  $('#btnBackTitle').onclick=()=>{phase('title');startTitleAnim();};
  if(titleAnim.phase==='select')phase('select');
  let armed=false;
  $('#btnNew').onclick=()=>{if(saved&&!saved.over&&!armed){armed=true;$('#newNote').textContent='기존 저장 데이터가 삭제됨. 한 번 더 누르면 창단 진행.';$('#btnNew').textContent='확인 · 새로 창단';return;}
    titleAnim.phase='title';clearSave();newGame(city,$('#clubName').value.trim()||nameFor(city));sfx('coin');Music.play('office');renderAll();rookieSetup();};
  if(saved&&!saved.over)$('#btnCont').onclick=()=>{titleAnim.phase='title';S=saved;S.tab='home';Music.play('office');renderAll();};
}
function alertsHTML(){const a=[];
  if(S.budget<0)a.push(['bad',`예산 적자 ${won(S.budget)}, 매주 이사회 신임 하락`]);
  if(S.trust<30)a.push(['bad',`이사회 신임 ${S.trust}, 해임 위험`]);
  if(S.offers.length)a.push(['',`이적 제안 ${S.offers.length}건 도착 (시장 탭)`]);
  if(isWindow()&&S.players.length<6)a.push(['',`이적시장 개방 중 (${S.week<=2?'1~2':'7~8'}주차)`]);
  const inj=S.players.filter(p=>p.inj).map(p=>p.name);if(inj.length)a.push(['bad',`부상: ${inj.join(', ')}`]);
  if(S.spOffers.length)a.push(['',`스폰서 제안 ${S.spOffers.length}건 도착. 구단 탭 (광고판·바닥·유니폼 등 노출 위치별)`]);
  return a.slice(0,2).map(([c,t])=>`<div class="notice ${c}">${esc(t)}</div>`).join('')+(a.length>2?`<div class="tiny muted">외 알림 ${a.length-2}건 (구단 · 시장 탭 확인)</div>`:'');}
function renderHome(){
  const mm=myMatch();const oi=mm.opp;const op=S.clubs[oi];const oc=CITY[op.city];const me=S.clubs[0];const last=S.results[S.results.length-1];
  const arena=clubCity(mm.homeIdx);const rank=myRank();const best=[...S.players].filter(p=>p.inj===0).sort((a,b)=>ovr(b)-ovr(a))[0]||S.players[0];const ace=oppOf(oi);const aff=affinity(best,ace);
  const el=$('#scr-home');
  el.innerHTML=`
  <div class="row sb"><div class="col g4"><span class="lbl">${CITY[S.city].ko} 연고 · SEASON ${S.season}</span><h2 class="h">${esc(S.club.name)}</h2></div>
    <div class="col g4" style="align-items:flex-end"><span class="pill sky">${rank}위 · ${me.w}승 ${me.l}패</span><span class="tiny muted">팬 ${fmt(S.fans)}명 · 명성 ${S.fame}</span></div></div>
  <div class="box" data-tab="경기">
    <div class="row sb"><span class="lbl">WEEK ${S.week} MATCH</span><span class="pill ${mm.home?'good':'gold'}">${mm.home?'HOME':'AWAY'} · ${arena.ko} 아레나</span></div>
    <div class="vs"><div class="col">${cardHTML(cardInfoP(best,'normal'),'sm')}<span class="nm">${esc(S.club.name)}</span></div><div class="x">VS</div>
      <div class="col">${cardHTML(cardInfoAce(ace,oi,'fire'),'sm')}<span class="nm">${esc(op.name)}</span></div></div>
    <button class="btn block pulse" id="btnMatch">경기 시작 ▶</button>
    ${S.trainLeft>0?`<div class="tiny muted">경기를 시작하면 남은 훈련 ${S.trainLeft}회는 소멸됨</div>`:''}
    ${sceneHTML('matchup',{arena:arena.k,spon:sponsorLayout(arena.k),oLook:ace.look,oWho:artWho(ace),oUni:clubUni(oi),oHand:ace.hand,pLook:best.look,pUni:uniMe(),pHand:best.hand},'arena-card',100)}
    <span class="tiny muted" style="text-align:center">상대 출전 ${esc(ace.name)} · ${STYLES[ace.style].ko} · ${ace.hand==='L'?'왼손':'오른손'} ${GRIPS[ace.grip].ko} · ${RUBBERS[ace.rubber].ko}</span>
    <div class="row sb"><div class="roster">${rigHTML({...ace,uni:clubUni(oi)})}<div class="col g4"><b>${esc(ace.name)} <span class="tiny muted">${esc(ace.arch)} · ${ace.age}세</span></b><span class="tiny">"${esc(ace.story)}"</span><span class="tiny muted">시그니처 서브: ${SERVES[ace.serve].ko}</span></div></div>
      <div class="col g4" style="align-items:flex-end"><span class="tiny muted">${oc.concept} · ${MASCOTS[oc.k].name}</span>${affPill(aff)}</div></div>
    ${S.staff.analyst?`<div class="notice"><b>전력분석 리포트</b> 약점: <b>${SPIN_KO[ace.weak]}</b> 처리 미숙 · 서브 습관: ${Object.entries(ace.habit).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k,v])=>`${SPIN_KO[k]} ${Math.round(v*100)}%`).join(', ')}${ace.grip==='pen'?' · 펜홀더 백핸드 약점 (자동 공략)':''}${ace.rubber==='long'?' · 롱핌플: 회전 반전 주의':''}</div>`:'<div class="tiny muted">전력분석관을 고용하면 상대 약점과 서브 습관이 공개됨</div>'}
    ${S.spMission&&S.spMission.week===S.week?`<div class="notice"><b>스폰서 미션</b> · ${esc(S.spMission.name)}: "${esc(S.spMission.ko)}" 달성 시 <b>+${S.spMission.bonus}만</b> · 노출량 +3</div>`:''}
  </div>
  <div class="box" data-tab="훈련"><div class="row sb"><span class="lbl">THIS WEEK TRAINING</span><div class="dots">${[0,1].map(i=>`<i class="${i<S.trainLeft?'on':''}"></i>`).join('')}</div></div>
    <div class="trains">${Object.entries(TRAINS).map(([k,t])=>`<button class="btn ghost" data-train="${k}" ${S.trainLeft<=0?'disabled':''}>${t.name}<small>${STAT_KO[t.stat]} UP</small></button>`).join('')}</div>
    <div class="tiny muted">강도 약·중·강 선택 (강: 성장 ×1.4, 부상 위험) · 주가 바뀌면 컨디션 회복</div></div>
  <div class="row small" data-tab="소식"><span>이사회 신임</span><div class="bar ${S.trust<30?'bad':S.trust<50?'warn':'good'} grow"><i style="width:${S.trust}%"></i></div><b style="font-family:var(--f-pixel);font-size:9px">${S.trust}</b></div>
  <div class="col g6" data-tab="소식">${alertsHTML()}${typeof missionsHTML==='function'?missionsHTML():''}</div>
  ${last?`<div class="box small" data-tab="소식"><span class="lbl">LAST MATCH</span><div><span class="pill ${last.won?'good':'hot'}">${last.won?'승':'패'}</span> W${last.week} vs ${esc(S.clubs[last.opp].name)} · ${last.games.join(':')} (${last.log.map(s=>s.join('-')).join(', ')}) · ${last.mode==='adv'?'어드밴스드':'베이직'}</div></div>`:''}`;
  hydrateArt(el);
  const tip={allround:'빈틈 적은 균형형: PERFECT 비율이 승부',attack:'상회전 강타가 많음: 블록으로 안정 후 역습',speed:'왼손 속공, 공이 빠름: 링을 일찍 주시',defense:'펜홀더 포핸드 강타: 백핸드 쪽 공략',control:'구석을 집요하게 공략: 리치·스피드 높은 선수 추천',cut:'강한 하회전 커트: 커트로 버티다 PERFECT 드라이브',tricky:'롱핌플이 회전을 뒤집음: 회전 무늬를 끝까지 확인',stamina:'3게임째 강해짐: 2:0 승부 노리기'}[op.style];
  $('#btnMatch').onclick=()=>chooseMatch(op,ace,tip,oi);
  el.querySelectorAll('[data-train]').forEach(b=>b.onclick=()=>chooseTraining(b.dataset.train));
}
function playerPickHTML(p,sel){return `<button class="pick" data-pid="${p.id}" aria-pressed="${sel}" ${p.inj>0?'disabled':''}>${pfHTML(p,uniMe(),p.cond<50?'sad':'normal')}
  <div class="col"><div class="row sb"><b>${esc(p.name)} <span class="tiny muted">Lv${p.lv}</span></b>${p.inj>0?'<span class="pill hot">부상</span>':p.cond<50?'<span class="pill hot">컨디션 저하</span>':p.lv>=5?`<span class="pill gold">${esc(spName(p))}</span>`:''}</div>
  <span class="tiny muted">${STYLES[p.style].ko} · ${BODY[p.look.body].ko} · ${p.hand==='L'?'왼손':'오른손'} · ${GRIPS[p.grip].ko} · ${RUBBERS[p.rubber].ko}</span>
  <div class="bar ${condBar(p.cond)}"><i style="width:${p.cond}%"></i></div>
  <span class="tiny muted">스피드 ${p.stats.spd.toFixed(1)} · 파워 ${p.stats.pow.toFixed(1)} · 컨트롤 ${p.stats.ctl.toFixed(1)} · 스핀 ${p.stats.spn.toFixed(1)} · 사기 ${p.morale}</span></div></button>`;}
const affPill=a=>`<span class="aff ${a.total>.2?'up':a.total<-.2?'down':'even'}">${a.total>.2?'▲ 유리':a.total<-.2?'▼ 불리':'＝ 호각'} ${a.total>0?'+':''}${a.total}</span>`;
function chooseMatch(op,ace,tip,oi){
  let sel=([...S.players].filter(p=>!p.inj).sort((a,b)=>ovr(b)-ovr(a))[0]||{}).id,gm=S.lastMode||'basic';
  const render=()=>{showModal(`<span class="lbl">MATCH SETUP</span><h2 class="h">vs ${esc(op.name)}</h2><div class="notice">${esc(ace.name)}: ${tip}</div>
    <span class="small">경기 모드</span>
    <div class="seg" style="--n:2"><button data-m="basic" aria-pressed="${gm==='basic'}">베이직<small>자동 이동 · 4버튼 · 추천 버튼 표시</small></button><button data-m="adv" aria-pressed="${gm==='adv'}">어드밴스드<small>드래그·스와이프 · 판정 좁음<br>승리 상금 ×1.6 · EXP ×1.4 · 팬 ×1.5 · 명성 +2</small></button></div>
    ${gm==='adv'?'<div class="tiny muted">어드밴스드 패배 시 참가 수당 ×0.6</div>':''}
    <div class="row">${pfHTML(ace,clubUni(oi),'fire')}<div class="col g4"><b>상대 출전: ${esc(ace.name)}</b><span class="tiny muted">${STYLES[ace.style].ko} · ${ace.hand==='L'?'왼손':'오른손'} · ${GRIPS[ace.grip].ko} · ${RUBBERS[ace.rubber].ko}</span></div></div>
    <span class="small">출전 선수 · 상성</span><div class="col">${S.players.map(p=>{const a=affinity(p,ace);return playerPickHTML(p,p.id===sel).replace('</div></button>',`<div class="row wrap" style="gap:4px">${affPill(a)}${a.why.map(w=>`<span class="tiny ${w[0]==='▲'?'pos':'neg'}">${esc(w)}</span>`).join(' ')}</div></div></button>`);}).join('')}</div>
    <button class="btn block" id="go" ${sel?'':'disabled'}>시작</button><button class="btn ghost block" data-close>취소</button>`,()=>{
    mbox.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{gm=b.dataset.m;render();});
    mbox.querySelectorAll('[data-pid]').forEach(b=>b.onclick=()=>{sel=+b.dataset.pid;render();});
    $('#go').onclick=()=>{const id=sel;closeModal();startMatch(id,gm);};});};
  render();
}
function chooseTraining(kind){
  let inten='mid',sel=([...S.players].filter(p=>!p.inj).sort((a,b)=>b.cond-a.cond)[0]||{}).id;
  const render=()=>{showModal(`<span class="lbl">TRAINING</span><h2 class="h">${TRAINS[kind].name}</h2><div class="notice">${TRAINS[kind].desc} · ${STAT_KO[TRAINS[kind].stat]} 성장</div>
    <span class="small">훈련 강도</span><div class="seg">${Object.entries(INTENS).map(([k,v])=>`<button data-i="${k}" aria-pressed="${k===inten}">${v.ko}<small>×${v.mul} · 컨디션 -${v.cond}${v.inj>.05?' · 부상↑':''}</small></button>`).join('')}</div>
    <span class="small">참가 선수</span><div class="col">${S.players.map(p=>playerPickHTML(p,p.id===sel)).join('')}</div>
    <button class="btn block" id="go" ${sel?'':'disabled'}>훈련 시작</button><button class="btn ghost block" data-close>취소</button>`,()=>{
    mbox.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{inten=b.dataset.i;render();});mbox.querySelectorAll('[data-pid]').forEach(b=>b.onclick=()=>{sel=+b.dataset.pid;render();});
    $('#go').onclick=()=>{const id=sel;closeModal();startTraining(kind,id,inten);};});};
  render();
}
function renderSquad(){
  const el=$('#scr-squad');
  el.innerHTML=`<div class="row sb"><h2 class="h">선수단</h2><span class="pill sky">${S.players.length}/6명 · 주급 합계 ${payroll()}만</span></div>`+
  S.players.map(p=>{const cap=capOf(p);const sp=SPECIALS[p.special];return `<div class="box">
    <div class="row end"><button class="cardbtn" data-card-open="${p.id}" aria-label="${esc(p.name)} 카드 크게 보기">${cardHTML(cardInfoP(p,p.inj?'sad':'fire'),'sq')}</button>${rigHTML({...p,uni:uniMe()})}<div class="col grow g4">
      <div class="row sb"><span class="nm">${esc(p.name)}</span><span class="pill gold">Lv${p.lv}</span></div>
      <span class="tiny muted">${p.age}세 · 재능 ${p.talent} · ${TRAITS[p.trait].ko}</span>
      ${p.story?`<span class="tiny">${p.arch?esc(p.arch)+' · ':''}"${esc(p.story)}"</span>`:''}<span class="tiny muted">시그니처 서브: ${SERVES[serveOf(p)].ko}</span>
      <span class="tiny">주급 <b>${p.salary}만</b> · 계약 ${p.contract}시즌${p.contract<=1?' <span class="pill warn">만료 임박</span>':''}</span></div></div>
    ${tagsHTML(p)}
    <div class="stats" style="grid-template-columns:auto 1fr auto">
      <span>EXP</span><div class="bar gold"><i style="width:${Math.round(p.exp/expNeed(p.lv)*100)}%"></i></div><span class="tiny muted">${p.exp}/${expNeed(p.lv)}</span>
      <span>컨디션</span><div class="bar ${condBar(p.cond)}"><i style="width:${p.cond}%"></i></div><span class="tiny muted">${p.cond}</span>
      <span>사기</span><div class="bar ${p.morale<35?'bad':p.morale<60?'warn':'good'}"><i style="width:${p.morale}%"></i></div><span class="tiny muted">${p.morale}</span></div>
    <div class="spbox"><span class="tiny muted">필살기 1</span><b>${p.lv>=5?esc(spName(p)):esc(sp.ko)}</b>${p.lv>=5?'':'<span class="pill mut">Lv5에 습득</span>'}<span class="small muted">${esc(sp.desc)}</span></div>
    <div class="spbox"><span class="tiny muted">필살기 2</span>${p.special2&&SPECIALS[p.special2]?`<b>${esc(spName(p,p.special2))}</b>${p.lv>=8?'':'<span class="pill mut">Lv8에 사용</span>'}<span class="small muted">${esc(SPECIALS[p.special2].desc)}</span>`:p.lv>=8?`<button class="btn sm" data-sp2="${p.id}">두 번째 필살기 고르기</button><span class="small muted">전형에 맞는 기술 셋 중 하나를 고름</span>`:'<b class="muted">잠김</b><span class="pill mut">Lv8에 선택</span><span class="small muted">경기 중 게이지가 차면 두 기술 중 하나를 골라 씀</span>'}</div>
    <dl class="traits">${[['전형',STYLES[p.style].ko,STYLES[p.style].desc],['그립',GRIPS[p.grip].ko,GRIPS[p.grip].desc],['러버',RUBBERS[p.rubber].ko,RUBBERS[p.rubber].desc],['체형','',BODY[p.look.body].desc]].concat(p.hand==='L'?[['손','왼손잡이','상대 실수 +4%']]:[]).map(([k,n,d])=>`<dt>${k}</dt><dd>${n?`<b>${n}</b> `:''}${d}</dd>`).join('')}</dl>
    ${p.inj>0?'<span class="pill hot" style="align-self:flex-start">부상 · 이번 주 출전 불가</span>':''}
    <div class="row sb"><span class="lbl">STATS · 재능 한계 ${cap.toFixed(1)}</span>${p.pts>0?`<span class="pill gold">포인트 ${p.pts}</span>`:''}</div>
    <div class="stats">${Object.keys(STAT_KO).map(k=>`<span>${STAT_KO[k]}</span><div class="bar"><i style="width:${p.stats[k]*10}%"></i><i class="cap" style="left:${cap*10-1}%"></i></div><b>${p.stats[k].toFixed(1)}</b><button class="plus" data-pt="${p.id}|${k}" ${p.pts<=0||p.stats[k]>=cap?'disabled':''} aria-label="${STAT_KO[k]} 0.5 올리기">+</button>`).join('')}</div>
    <div class="row wrap">${(p.cond<100||p.inj>0)?`<button class="btn ghost sm" data-heal="${p.id}" ${S.budget<(S.staff.medic?15:30)?'disabled':''}>물리치료 (-${S.staff.medic?15:30}만 · 컨디션 +40)</button>`:''}
      <button class="btn ghost sm" data-rel="${p.id}" ${S.players.length<=3?'disabled':''}>방출 (위약금 ${p.salary*2}만)</button>
      ${p.ace?'':`<button class="btn ghost sm" data-av="${p.id}">외형 편집</button>`}${p.ace?'':`<label class="btn ghost sm">포토카드 사진 넣기<input type="file" accept="image/*" data-img="${p.id}" hidden></label>`}${hasPImg(p.id)?`<button class="btn ghost sm" data-imgclr="${p.id}">기본 일러스트로</button>`:''}</div>
  </div>`;}).join('')+(DEV?`<button class="btn ghost block" id="btnArt">[개발] 아트 팩</button>`:'');
  hydrateArt(el);
  el.querySelectorAll('[data-heal]').forEach(b=>b.onclick=()=>healPlayer(+b.dataset.heal));
  el.querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>{const [id,k]=b.dataset.pt.split('|');spendPoint(+id,k);});
  el.querySelectorAll('[data-rel]').forEach(b=>{let armed=false;b.onclick=()=>{if(!armed){armed=true;b.textContent='한 번 더 누르면 방출';return;}releasePlayer(+b.dataset.rel);};});
  {const ba=$('#btnArt');if(ba)ba.onclick=()=>openArtPack();}
  el.querySelectorAll('[data-img]').forEach(inp=>inp.onchange=()=>{const f=inp.files&&inp.files[0];if(!f)return;setPImg(+inp.dataset.img,f,ok=>{toast(ok?'사진 등록 완료. 카드와 컷신에 반영됨':'사진 저장 실패 (저장 공간 부족)');renderSquad();});});
  el.querySelectorAll('[data-av]').forEach(b=>b.onclick=()=>{const p=S.players.find(x=>x.id===+b.dataset.av);if(!p)return;openAvatarEditor({player:p,statsLocked:true,title:'AVATAR · 외형 편집',onSave:d=>{Object.assign(p,{name:d.name,look:d.look,style:p.style,hand:d.hand,grip:d.grip,rubber:d.rubber,serve:d.serve});save();renderAll();S.tab='squad';show('squad');}});});
  el.querySelectorAll('[data-imgclr]').forEach(b=>b.onclick=()=>{clearPImg(+b.dataset.imgclr);toast('기본 일러스트로 복원');renderSquad();});
  el.querySelectorAll('[data-card-open]').forEach(b=>b.onclick=()=>{const p=S.players.find(x=>x.id===+b.dataset.cardOpen);if(!p)return;
    showModal(`<span class="lbl">PLAYER CARD</span>${cardHTML(cardInfoP(p,'fire'),'lg')}<div class="row wrap" style="justify-content:center" role="group" aria-label="장면 선택">${[['card','선수 카드'],['special','필살기'],['win','승리'],['lose','위기']].map(([e,ko],i)=>`<button class="btn ghost sm" data-sc="${e}" aria-pressed="${i===0}">${ko}</button>`).join('')}</div><div class="tiny muted">도트 일러스트 4장면 · 카드는 4프레임으로 움직임. 선수단 탭에서 이미지를 등록하면 선수 카드에 그 이미지가 사용됨</div><button class="btn block" data-close>닫기</button>`,()=>{
      mbox.querySelectorAll('[data-sc]').forEach(x=>x.onclick=()=>{mbox.querySelectorAll('[data-sc]').forEach(y=>y.setAttribute('aria-pressed',String(y===x)));const cv=mbox.querySelector('canvas.card');drawCardTo(cv,{...cardInfoP(p,'fire'),scene:x.dataset.sc},{anim:true});});});});
}
function renderClub(){
  const el=$('#scr-club');const gs=goalStatus();const rev=revTotal(),ex=expTotal();const att=forecastAtt();
  const inc=Object.entries(S.fin.inc),exps=Object.entries(S.fin.exp);const mx=Math.max(10,...S.hist.map(Math.abs));
  el.innerHTML=`<h2 class="h">구단 경영</h2>
  <div class="box"><div class="row sb"><span class="lbl">BOARD · 이사회</span><span class="pill ${S.trust<30?'hot':S.trust<50?'warn':'good'}">신임 ${S.trust}</span></div>
    <div class="bar ${S.trust<30?'bad':S.trust<50?'warn':'good'}"><i style="width:${S.trust}%"></i></div>
    <div class="scroll-x"><table class="tbl"><thead><tr><th class="l">시즌 목표</th><th>기준</th><th>현재</th><th>상태</th></tr></thead><tbody>${gs.map(g=>`<tr><td class="l">${g.ko}</td><td>${g.tgt}</td><td>${g.cur}</td><td><span class="pill ${g.ok?'good':'warn'}">${g.ok?'달성권':'미달'}</span></td></tr>`).join('')}</tbody></table></div>
    <div class="tiny muted">시즌 종료 평가: 달성 +10 · 미달 -15 · 5연패 -8 · 적자 매주 -4 · 신임 0 = 해임</div></div>
  <div class="box"><span class="lbl">KPI DASHBOARD</span>${kpiHTML()}<span class="lbl">단장 브리핑</span><div class="brief">${briefing().map(([c,t])=>`<div class="${c}">${esc(t)}</div>`).join('')}</div></div>
  <div class="box"><span class="lbl">SEASON P&amp;L · 시즌 손익</span>
    <div class="spark" aria-label="주간 손익 추이">${S.hist.length?S.hist.map(v=>`<i class="${v>=0?'p':'n'}" style="height:${Math.max(2,Math.abs(v)/mx*100)}%" title="${won(v)}"></i>`).join(''):'<span class="tiny muted">경기 후 주간 손익이 표시됨</span>'}</div>
    <div class="scroll-x"><table class="tbl"><tbody>
      ${inc.map(([k,v])=>`<tr><td class="l">${INC_KO[k]||k}</td><td class="r pos">+${won(v)}</td></tr>`).join('')}
      ${exps.map(([k,v])=>`<tr><td class="l">${EXP_KO[k]||k}</td><td class="r neg">-${won(v)}</td></tr>`).join('')}
      <tr class="sum"><td class="l">순이익</td><td class="r ${rev-ex>=0?'pos':'neg'}">${won(rev-ex)}</td></tr></tbody></table></div>
    <div class="tiny muted">고정 주간 지출: 연봉 ${payroll()}만 · 스태프 ${staffCost()}만 · 시설 유지 ${facMaint()}만 / 고정 수입: 스폰서 ${sponsorWeekly()}만</div></div>
  <div class="box"><span class="lbl">TICKETING · 티켓 정책</span>
    <div class="stepper"><button class="btn ghost sm" id="tkDown">−</button><b>${(S.ticket*1000).toLocaleString('ko-KR')}원</b><button class="btn ghost sm" id="tkUp">+</button></div>
    <div class="small">다음 홈경기 예상 관중 <b>${fmt(att)}</b> / ${fmt(capacity())}석 (${Math.round(att/capacity()*100)}%) · 예상 수입 <b>${won(ticketRev(att))}</b></div>
    <div class="tiny muted">팬 ${fmt(S.fans)}명 · 팬 만족도 ${S.fanMood} · 티켓가 12,000원 초과 시 만족도 하락</div></div>
  <div class="box"><span class="lbl">SPONSORS · 노출 위치별 계약</span>
    <div class="tiny muted">주간 후원금 합계 <b>${sponsorWeekly()}만</b> · 비싼 슬롯일수록 좋은 위치에 노출 (LED → 펜스 → 바닥 → 유니폼 → 탁구대·리그 명명권)</div>
    ${S.sponsors.length?`<div class="kpisum"><span class="lbl">EXPOSURE KPI · 목표 대비 달성률</span><div class="row wrap" style="gap:6px">${KPI_SIG.map(x=>`<span class="pill ${x[3]}">${x[2]} ${x[0]?Math.round(x[0]*100)+'%↑':'60%↓'}</span>`).join('')}</div>
      <div class="tiny muted">노출량 = 슬롯 가중치 × 화면 노출 시간 × 시청자(관중+중계). 긴 랠리·듀스·시즌 막판·강팀 상대 경기에서 크게 늘고, 필살기 컷인 PPL(×5)과 득점 후 전광판 광고(×3)가 가산됨. 세로 눈금은 현재 시점 기대치.</div></div>`:''}
    ${sceneHTML('arenaview',{arena:S.city,spon:sponsorLayout(S.city)},'arena-view',200)}
    ${SLOT_ORDER.map(sl=>{const D=SLOTS[sl];const cur=S.sponsors.map((s,i)=>[s,i]).filter(([s])=>s.slot===sl);const op=slotOpen(sl);
      return `<div class="slot ${op.ok?'':'locked'}"><div class="row sb"><b>${D.ko} <span class="pill ${sl==='title'?'gold':sl==='floor'||sl==='kit'?'sky':'mut'}">${D.tier}</span></b><span class="tiny muted">${cur.length}/${D.cap} · 주 ${D.min}~${D.max}만</span></div>
        <span class="tiny muted">${D.where}${op.ok?'':` · 잠김: ${op.ko}`}</span>
        ${cur.map(([s,i])=>`<div class="item"><div class="col g4" style="min-width:0"><b>${esc(s.name)} <span class="tiny muted">"${s.en}"</span></b><span class="tiny muted">주 ${s.weekly}만 · 잔여 ${s.left}시즌${s.cond?` · 조건: ${s.cond.ko} → +${s.cond.bonus}만`:''}</span>${kpiRowHTML(s)}</div><button class="btn ghost sm" data-drop="${i}">해지</button></div>`).join('')}</div>`;}).join('')}
    ${S.spOffers.length?'<span class="small">새 제안</span>':''}
    ${S.spOffers.map((o,i)=>`<div class="item"><div class="col g4"><b>${esc(o.name)} <span class="pill ${o.slot==='title'?'gold':o.slot==='floor'||o.slot==='kit'?'sky':'mut'}">${SLOTS[o.slot].ko}</span>${o.renewal?' <span class="pill good">재계약</span>':''}</b><span class="tiny muted">주 ${o.weekly}만 · ${o.left}시즌 · 표기 "${o.en}"${o.cond?` · 조건부 보너스: ${o.cond.ko} → +${o.cond.bonus}만`:''}</span></div><button class="btn sm" data-sp="${i}" ${slotUsed(o.slot)>=SLOTS[o.slot].cap?'disabled':''}>계약</button></div>`).join('')}
    <div class="tiny muted">재계약 금액은 시즌 종료 시 노출가치(팬 수·순위·어드밴스드 승리·우승)로 재산정됨</div></div>
  <div class="box"><span class="lbl">STAFF · 스태프</span>
    ${Object.entries(STAFF).map(([k,s])=>`<div class="item"><div class="row" style="min-width:0">${staffFace(k)}<div class="col g4" style="min-width:0"><b>${s.ko} <span class="tiny muted">${s.name}</span></b><span class="tiny muted">${s.desc} · 주급 ${s.salary}만</span></div></div>
      ${S.staff[k]?`<button class="btn ghost sm" data-fire="${k}">해고</button>`:`<button class="btn sm" data-hire="${k}" ${S.budget<s.salary*2?'disabled':''}>고용 ${s.salary*2}만</button>`}</div>`).join('')}</div>
  <div class="box"><span class="lbl">FACILITIES · 시설</span>
    ${Object.entries(FAC).map(([k,f])=>{const lv=S.fac[k];return `<div class="item"><div class="col g4"><b>${f.ko} <span class="pill gold">Lv${lv}</span></b><span class="tiny muted">${f.desc(lv)}${lv<3?` → Lv${lv+1}: ${f.desc(lv+1)}`:''}</span></div>
      ${lv<3?`<button class="btn sm" data-fac="${k}" ${S.budget<FAC_COST[lv]?'disabled':''}>${FAC_COST[lv]}만</button>`:'<span class="pill good">MAX</span>'}</div>`;}).join('')}
    <div class="tiny muted">시설 레벨 합계 × 4만 = 주간 유지비</div></div>
  <div class="box"><span class="lbl">MERCHANDISE · 굿즈</span>
    <div class="small">재고 <b>${S.merch.stock}</b>개 · 시즌 판매 ${S.merch.sold}개 · 개당 원가 5천원 / 판매가 1만5천원</div>
    <div class="row wrap"><button class="btn ghost sm" data-mer="100" ${S.budget<50?'disabled':''}>100개 생산 (50만)</button><button class="btn ghost sm" data-mer="300" ${S.budget<150?'disabled':''}>300개 생산 (150만)</button></div>
    <div class="tiny muted">판매량 = 팬 수 × 연승 열기 · 홈경기 주간 1.3배 · 시즌 종료 재고는 60%로 처분</div></div>`;
  hydrateArt(el);
  $('#tkDown').onclick=()=>setTicket(S.ticket-1);$('#tkUp').onclick=()=>setTicket(S.ticket+1);
  el.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>acceptSponsor(+b.dataset.sp));
  el.querySelectorAll('[data-drop]').forEach(b=>{let a=false;b.onclick=()=>{if(!a){a=true;b.textContent=`위약금 ${S.sponsors[+b.dataset.drop].weekly*3}만, 한 번 더 눌러 확인`;return;}dropSponsor(+b.dataset.drop);};});
  el.querySelectorAll('[data-hire]').forEach(b=>b.onclick=()=>hireStaff(b.dataset.hire));
  el.querySelectorAll('[data-fire]').forEach(b=>{let a=false;b.onclick=()=>{if(!a){a=true;b.textContent=`위약금 ${STAFF[b.dataset.fire].salary*2}만, 한 번 더 눌러 확인`;return;}fireStaff(b.dataset.fire);};});
  el.querySelectorAll('[data-fac]').forEach(b=>b.onclick=()=>upgradeFac(b.dataset.fac));
  el.querySelectorAll('[data-mer]').forEach(b=>b.onclick=()=>produceMerch(+b.dataset.mer));
}
function renderMarket(){
  const el=$('#scr-market');const open=isWindow();
  el.innerHTML=`<h2 class="h">이적시장</h2>${sceneHTML('office',{city:S.city})}
  <div class="row sb"><span class="pill ${open?'good':'mut'}">${open?`개방 중 · ${S.week<=2?'1~2':'7~8'}주차`:`닫힘 · 다음 개방 ${S.week<7?wkNo(7):`다음 시즌 ${wkNo(1)}`}`}</span><span class="tiny muted">선수단 ${S.players.length}/6 · 명성 ${S.fame}</span></div>
  ${S.offers.length?`<div class="box"><span class="lbl">INCOMING BIDS · 영입 제안</span>${S.offers.map(o=>{const p=S.players.find(x=>x.id===o.pid);if(!p)return '';return `<div class="item"><div class="row">${pfHTML(p,uniMe())}<div class="col g4"><b>${esc(p.name)}</b><span class="tiny muted">${esc(o.club)} 제시 이적료 <b>${o.fee}만</b> · 주급 ${p.salary}만 절감</span></div></div>
    <div class="col g4"><button class="btn sm" data-bid="${o.id}" data-ok="1" ${S.players.length<=3?'disabled':''}>수락</button><button class="btn ghost sm" data-bid="${o.id}" data-ok="0">거절</button></div></div>`;}).join('')}<div class="tiny muted">거절 시 사기가 낮은 선수는 사기 -10</div></div>`:''}
  <div class="box"><span class="lbl">FREE AGENTS · 자유계약 선수</span>
    ${S.fa.map(p=>{const reveal=!!S.staff.analyst;const can=open&&S.players.length<6&&S.budget>=p.fee&&S.fame>=p.needFame;return `<div class="item" style="grid-template-columns:1fr">
      <div class="row">${pfHTML(p,{c:'#5a6488',c2:'#c7cde0',pat:'plain'})}<div class="col g4 grow"><div class="row sb"><b>${esc(p.name)} <span class="tiny muted">${p.age}세 · Lv${p.lv}</span></b><span class="pill ${tierOf(ovr(p))}">종합 ${ovr(p).toFixed(1)}</span></div>
        <span class="tiny muted">재능 ${reveal?p.talent:'? (분석관 필요)'} · ${TRAITS[p.trait].ko} · 필살기 ${SPECIALS[p.special].ko}</span></div></div>
      ${tagsHTML(p)}
      <div class="tiny">스피드 ${p.stats.spd} · 파워 ${p.stats.pow} · 컨트롤 ${p.stats.ctl} · 스핀 ${p.stats.spn} · 멘탈 ${p.stats.men} · 체력 ${p.stats.sta}</div>
      <div class="row sb"><span class="small">계약금 <b>${p.fee}만</b> · 주급 ${p.salary}만${p.needFame?` · <span class="${S.fame>=p.needFame?'pos':'neg'}">명성 ${p.needFame} 필요</span>`:''}</span><button class="btn sm" data-sign="${p.id}" ${can?'':'disabled'}>영입</button></div></div>`;}).join('')||'<p class="muted" style="margin:0">자유계약 선수 없음</p>'}
    <div class="tiny muted">명단은 W1·W7에 갱신 · 연봉 비율 KPI에 주의</div></div>`;
  hydrateArt(el);
  el.querySelectorAll('[data-sign]').forEach(b=>b.onclick=()=>signFA(+b.dataset.sign));
  el.querySelectorAll('[data-bid]').forEach(b=>b.onclick=()=>answerBid(+b.dataset.bid,b.dataset.ok==='1'));
}
function renderLeague(){
  const el=$('#scr-league');const st=standings();
  const sched=S.sched.map((_,i)=>{const w=i+1;const mm=myMatch(w);const r=S.results.find(x=>x.week===w);
    return `<tr class="${w===S.week&&!r?'me':''}"><td class="rk">${w}</td><td class="l">${esc(S.clubs[mm.opp].name)}</td><td>${mm.home?'H':'A'}</td><td>${r?`<span class="pill ${r.won?'good':'hot'}">${r.won?'승':'패'} ${r.games.join(':')}</span>${r.mode==='adv'?' <span class="pill gold">ADV</span>':''}`:w===S.week?'NEXT':'-'}</td></tr>`;}).join('');
  const rec=S.record;
  el.innerHTML=`<h2 class="h">8도시 리그</h2><span class="lbl">${esc(leagueName())}</span>
  <div class="box"><div class="scroll-x"><table class="tbl"><thead><tr><th>#</th><th class="l">클럽</th><th>승</th><th>패</th><th>득실</th><th>승점</th></tr></thead><tbody>
  ${st.map((c,i)=>`<tr class="${c.i===0?'me':''}"><td class="rk">${i+1}</td><td class="l">${esc(c.name)}${c.me?'':` <span class="tiny muted">${STYLES[CITY[c.city].ace.style].ko}</span>`}</td><td>${c.w}</td><td>${c.l}</td><td>${c.gw-c.gl>0?'+':''}${c.gw-c.gl}</td><td>${c.pts}</td></tr>`).join('')}
  </tbody></table></div><div class="tiny muted">승리 3점 · 동률 시 게임 득실 → 다득 게임 · 14주 종료 1위 = 전국 제패</div></div>
  <div class="box"><span class="lbl">TEAMS · 8도시 구단</span>
    ${S.clubs.map((c,i)=>{const ct=CITY[c.city];const u=clubUni(i);return `<div class="item" style="grid-template-columns:auto 1fr"><div class="col g4" style="align-items:center">${mascotHTML(ct.k)}<span class="tiny">${MASCOTS[ct.k].name}</span></div>
      <div class="col g4"><b>${esc(c.name)}${c.me?' <span class="pill sky">MY</span>':''}</b><span class="tiny muted">${c.me?'우리 구단':ct.concept+' · 홈 장식: '+ct.deco}</span>
      ${c.me?'':`<div class="roster">${rigHTML({...ct.ace,uni:u})}<div class="col g4"><b>${esc(ct.ace.name)}</b><span class="tiny muted">${esc(ct.ace.arch)} · ${STYLES[ct.ace.style].ko} · ${SERVES[ct.ace.serve].ko}</span><span class="tiny">"${esc(ct.ace.story)}"</span></div></div>`}</div></div>`;}).join('')}</div>
  <div class="box"><span class="lbl">SCHEDULE</span><div class="scroll-x"><table class="tbl"><thead><tr><th>WK</th><th class="l">상대</th><th>H/A</th><th>결과</th></tr></thead><tbody>${sched}</tbody></table></div></div>
  <div class="box"><span class="lbl">MANAGER RECORD · 감독 통산</span>
    <div class="kpis"><div class="kpi na"><span>통산 전적</span><b>${rec.wins}-${rec.losses}</b></div><div class="kpi na"><span>리그 우승</span><b>${rec.titles}</b></div><div class="kpi na"><span>어드밴스드 승</span><b>${rec.advWins}</b></div></div>
    ${rec.seasons.length?`<div class="scroll-x"><table class="tbl"><thead><tr><th>시즌</th><th>순위</th><th>전적</th><th>손익</th><th>팬</th></tr></thead><tbody>${rec.seasons.map(s=>`<tr><td>${s.season}</td><td>${s.rank}위</td><td>${s.w}-${s.l}</td><td class="${s.profit>=0?'pos':'neg'}">${won(s.profit)}</td><td>${fmt(s.fans)}</td></tr>`).join('')}</tbody></table></div>`:''}</div>`;
  hydrateArt(el);
}

/* ================= 헤더 · 부트 ================= */
function applyTheme(t){document.documentElement.setAttribute('data-theme',t);const b=$('#btnTheme');b.setAttribute('aria-checked',t==='dark');b.querySelector('span').textContent=t==='dark'?'DARK':'LIGHT';}
let theme='dark';try{theme=localStorage.getItem('sm3.theme')||'dark';}catch(e){}
applyTheme(theme);
$('#btnTheme').onclick=()=>{theme=theme==='dark'?'light':'dark';applyTheme(theme);try{localStorage.setItem('sm3.theme',theme);}catch(e){}};
function applyAudioBtns(){$('#btnSound').setAttribute('aria-pressed',soundOn);$('#btnMusic').setAttribute('aria-pressed',musicOn);}
applyAudioBtns();
$('#btnSound').onclick=()=>{soundOn=!soundOn;applyAudioBtns();try{localStorage.setItem('sm3.snd',soundOn?'1':'0');}catch(e){}if(soundOn){ensureAudio();sfx('coin');}};
$('#btnMusic').onclick=()=>{musicOn=!musicOn;applyAudioBtns();try{localStorage.setItem('sm3.mus',musicOn?'1':'0');}catch(e){}ensureAudio();if(musicOn)Music.start();else Music.stopTimer();};
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{if(!S)return;S.tab=b.dataset.tab;save();show(S.tab);});
(document.fonts&&document.fonts.load?Promise.all([document.fonts.load('8px "Press Start 2P"'),document.fonts.load('16px "Do Hyeon"'),document.fonts.load('11px Galmuri11'),document.fonts.load('bold 11px Galmuri11')]).catch(()=>{}):Promise.resolve()).then(()=>{KLOGO=null;illCache.clear();
  arenaCache.clear();S=null;renderTitle();show('title');Music.play('title');
});

/* ================= 아바타 편집기 (연습생 직접 만들기 · 포토카드) ================= */
const HAIR_KO={sports:'스포츠',side:'옆가르마',under:'투블럭',spiky:'삐침',bowl:'바가지',buzz:'짧은머리',mohawk:'모히칸',perm:'파마',pony:'포니테일',bun:'올림머리',bob:'단발',wave:'웨이브',twin:'트윈테일',long:'긴머리',bald:'민머리'};
const AV_OPTS={
  body:Object.keys(RIG_BODY).map(k=>[k,BODY[k]?.ko||k]),
  hair:Object.entries(HAIR_KO),
  eye:[['round','동글'],['sharp','날카로움'],['sleepy','졸린']],
  acc:[['none','없음'],['glasses','동그란 안경'],['squareg','각진 안경'],['sportg','스포츠 고글']],
  sex:[['','자동'],['M','남'],['F','여']],
  face:[['std','기본'],['round','둥근형'],['sharp','갸름한형'],['square','각진형']],fem:[['auto','자동'],['big','크게'],['small','작게']],
  browS:[['std','기본'],['up','치켜올림'],['down','처짐'],['flat','일자'],['arch','아치']],browT:[['0','얇게'],['1','보통'],['2','짙게']],
  mouth:[['','기본'],['smile','미소'],['pout','새침'],['open','살짝 벌림'],['grin','활짝']],onoff:[['0','없음'],['1','있음']],
  gear:[['none','없음'],['cap','캡'],['ribbon','리본'],['goggles','고글'],['flame','불꽃띠'],['leaf','단풍핀'],['shades','선글라스'],['tangerine','귤핀'],['phones','헤드폰'],['strawhat','밀짚모자'],['sailorhat','세일러모'],['antenna','안테나']],
  mark:[['none','없음'],['freckle','주근깨'],['mole','점']],
  beard:[['none','없음'],['stubble','거뭇'],['full','풍성']],
  style:Object.entries(STYLES).map(([k,v])=>[k,v.ko]),hand:[['R','오른손'],['L','왼손']],grip:Object.entries(GRIPS).map(([k,v])=>[k,v.ko]),rubber:Object.entries(RUBBERS).map(([k,v])=>[k,v.ko]),
  serve:Object.entries(SERVES).map(([k,v])=>[k,v.ko]),
};
const AV_POINTS=20,AV_MIN=2,AV_MAX=5;
function avRandom(){const L=randLook();L.gear='none';if(L.body==='elder')L.body='std';if(['band','wrist','bandaid'].includes(L.acc))L.acc='none';Object.assign(L,{face:pick(['std','round','sharp','square']),browS:pick(['std','up','down','flat','arch']),browT:irand(0,2),mouth:pick(['','','smile','pout','grin']),hb:Math.random()<.7?0:irand(1,HB_COL.length-1),wb:Math.random()<.75?0:1,shoeC:irand(0,SHOE_C.length-1),sockC:Math.random()<.7?0:irand(1,SOCK_C.length-1),pc:Math.random()<.6?0:irand(1,PAD_C.length-1),num:irand(2,99)});return {name:rndName(),look:{...L,beard:'none'},style:pick(Object.keys(STYLES)),hand:Math.random()<.2?'L':'R',grip:Math.random()<.2?'pen':'shake',rubber:'inv',serve:'pendulum',stats:{spd:3,pow:3,ctl:4,spn:3,men:3,sta:4}};}
// opts: {player(편집 대상), statsLocked, title, onSave(draft)}
function openAvatarEditor(opts){
  const src=opts.player;const d=src?{name:src.name,look:{beard:'none',mark:'none',...JSON.parse(JSON.stringify(src.look))},style:src.style,hand:src.hand,grip:src.grip,rubber:src.rubber,serve:serveOf(src),stats:{...src.stats}}:avRandom();
  const uni=uniMe();const locked=!!opts.statsLocked;let saved=false;const L0=d.look;
  // 예전 저장의 소품 한 칸(acc)을 안경 · 머리띠 · 손목밴드 · 반창고로 나눔
  if(L0.acc==='band'){L0.hb=L0.hb||1;L0.acc='none';}if(L0.acc==='wrist'){L0.wb=1;L0.acc='none';}if(L0.acc==='bandaid'){L0.pl=1;L0.acc='none';}
  if(!L0.num)L0.num=irand(2,99);delete L0.pool;
  const chips=(key,list,sub)=>`<div class="avsec"><span class="small">${sub}</span><div class="avchips">${list.map(([v,ko])=>`<button class="avchip" data-k="${key}" data-v="${v}">${ko}</button>`).join('')}</div></div>`;
  const sw=(key,list,sub,extra='')=>`<div class="avsec"><span class="small">${sub}</span><div class="avchips">${list.map((c,i)=>`<button class="avsw${c?'':' none'}" data-k="${key}" data-v="${i}" style="background:${c||'transparent'}" aria-label="${sub} ${i+1}"></button>`).join('')}${extra}</div></div>`;
  showModal(`<span class="lbl">${esc(opts.title||'AVATAR · 연습생 만들기')}</span>
    <div class="avprev av2" data-nopage><canvas id="avDot" width="300" height="212" role="img" aria-label="경기 모습 미리보기"></canvas><div class="col g4" style="align-items:center"><canvas class="px por lg" id="avPor" width="128" height="128"></canvas><canvas class="avcard" id="avCard" width="180" height="252" role="img" aria-label="카드 미리보기"></canvas></div></div>
    <div class="avname"><label class="small" for="avName">이름</label><input class="txt" id="avName" maxlength="8" value="${esc(d.name)}"><button class="btn ghost sm" id="avRnd">무작위</button></div>
    <div class="segtabs" role="tablist"><button type="button" role="tab" data-avt="face" aria-selected="true">얼굴</button><button type="button" role="tab" data-avt="hair" aria-selected="false">머리</button><button type="button" role="tab" data-avt="body" aria-selected="false">몸·장비</button><button type="button" role="tab" data-avt="play" aria-selected="false">플레이</button>${locked?'':'<button type="button" role="tab" data-avt="stat" aria-selected="false">능력치</button>'}</div>
    <div class="avpane" data-pane="face">${chips('look.face',AV_OPTS.face,'얼굴형')}${sw('look.skin',SKINS.map(s=>s[0]),'피부톤')}${chips('look.eye',AV_OPTS.eye,'눈매')}${chips('look.fem',AV_OPTS.fem,'눈 크기')}${sw('look.iris',IRIS,'눈동자')}
      ${chips('look.browS',AV_OPTS.browS,'눈썹 모양')}${chips('look.browT',AV_OPTS.browT,'눈썹 굵기')}${chips('look.mouth',AV_OPTS.mouth,'입')}${chips('look.mark',AV_OPTS.mark,'점·주근깨')}${chips('look.beard',AV_OPTS.beard,'수염')}${chips('look.pl',AV_OPTS.onoff,'반창고')}</div>
    <div class="avpane" data-pane="hair" hidden>${chips('look.hair',AV_OPTS.hair,'머리 모양')}${sw('look.hairC',HAIRS.map(h=>h[0]),'머리색',`<label class="avsw pickc" title="직접 고르기"><input type="color" id="avHairX" value="${L0.hairX||'#8a5a2a'}" aria-label="머리색 직접 고르기"></label>`)}
      ${chips('look.gear',AV_OPTS.gear,'모자·장식')}${sw('look.hb',HB_COL,'머리띠')}</div>
    <div class="avpane" data-pane="body" hidden>${chips('look.sex',AV_OPTS.sex,'성별 체형')}${chips('look.body',AV_OPTS.body,'체형')}${chips('look.acc',AV_OPTS.acc,'안경')}${chips('look.wb',AV_OPTS.onoff,'손목밴드')}${sw('look.shoeC',SHOE_C,'운동화')}${sw('look.sockC',SOCK_C.map((c,i)=>i?c:'#f4f6ff'),'양말')}${sw('look.pc',PAD_C.map((c,i)=>i?c:'#e0263a'),'라켓 색')}
      <div class="avsec"><label class="small" for="avNum">등번호</label><input class="txt" id="avNum" type="number" inputmode="numeric" min="1" max="99" value="${L0.num||7}" style="width:90px"></div></div>
    <div class="avpane" data-pane="play" hidden>${chips('style',AV_OPTS.style,'전형')}${chips('hand',AV_OPTS.hand,'손잡이')}${chips('grip',AV_OPTS.grip,'그립')}${chips('rubber',AV_OPTS.rubber,'러버')}${chips('serve',AV_OPTS.serve,'시그니처 서브')}</div>
    ${locked?'':`<div class="avpane" data-pane="stat" hidden><span class="small">재능 B · 총 ${AV_POINTS}점 (항목당 ${AV_MIN}~${AV_MAX})</span><div class="stats" id="avStats"></div><div class="small" id="avLeft"></div></div>`}
    <div class="row avfoot"><button class="btn ghost" data-close style="flex:1">취소</button><button class="btn" id="avOk" style="flex:2">완성</button></div>`,()=>{
    const NUMK=['look.skin','look.hairC','look.iris','look.hb','look.shoeC','look.sockC','look.pc','look.browT','look.wb','look.pl'];
    const get=k=>k.startsWith('look.')?d.look[k.slice(5)]:d[k];const set=(k,v)=>{if(k.startsWith('look.'))d.look[k.slice(5)]=v;else d[k]=v;};
    // 경기 모습 미리보기: 앞 · 뒤를 나란히 두고 대기 → 드라이브 → 백핸드 → 스매시를 되풀이
    let pdef=null;const SEQ=[['idle',1.4],['fh',.6],['idle',.5],['bh',.55],['idle',.5],['smash',.7],['idle',.9],['win',1.3]];const TT=SEQ.reduce((a,x)=>a+x[1],0);const t00=performance.now();
    const tick=()=>{const cv=$('#avDot');if(!cv||!cv.isConnected)return;requestAnimationFrame(tick);if(!pdef||typeof dotDrawAt!=='function')return;const g=cv.getContext('2d');g.clearRect(0,0,300,212);
      let t=((performance.now()-t00)/1000)%TT,an='idle';for(const [a,du] of SEQ){if(t<du){an=a;break;}t-=du;}
      g.fillStyle='rgba(0,0,10,.28)';for(const x of [82,218]){g.beginPath();g.ellipse(x,200,34,7,0,0,7);g.fill();}
      try{dotDrawAt(g,pdef,'front',an,t,82,200,172);dotDrawAt(g,pdef,'back',an,t,218,200,172);}catch(e){}};
    const sync=()=>{mbox.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k;let v=get(k);if(k==='look.fem')v=v===true?'big':v===false?'small':'auto';if(k==='look.hairC'&&d.look.hairX)v=-1;
        b.setAttribute('aria-pressed',String(v)===b.dataset.v||(v==null&&['none','std','0','','auto','1x'].includes(b.dataset.v==='1'&&k==='look.browT'?'1x':b.dataset.v)));});
      const pk=mbox.querySelector('.pickc');if(pk){pk.setAttribute('aria-pressed',String(!!d.look.hairX));pk.style.background=d.look.hairX||'conic-gradient(#f55,#fd5,#5d5,#5df,#55f,#f5f,#f55)';}
      const lk={...d.look};
      try{const pg=$('#avPor').getContext('2d');pg.imageSmoothingEnabled=false;pg.clearRect(0,0,128,128);pg.drawImage(pixPortrait(lk,uni,'normal',128),0,0);}catch(e){}
      pdef=rigDef({look:lk,uni,hand:d.hand,grip:d.grip,rubber:d.rubber,style:d.style});
      clearTimeout(sync.tm);sync.tm=setTimeout(()=>{const cv=$('#avCard');if(!cv)return;try{const info={look:{...d.look},uni,name:d.name||'연습생',style:d.style,hand:d.hand,lv:1,talent:'B',team:CITY[S.city].en,arch:'연습생',custom:true,trait:'hard',city:S.city};const c=pxCardNative(info,0);const g=cv.getContext('2d');g.clearRect(0,0,180,252);g.drawImage(c,0,0);}catch(e){}},160);
      if(!locked){const left=AV_POINTS-sum(Object.values(d.stats));$('#avStats').innerHTML=Object.keys(STAT_KO).map(k=>`<span>${STAT_KO[k]}</span><div class="bar"><i style="width:${d.stats[k]*10}%"></i></div><b>${d.stats[k]}</b><span class="row" style="gap:4px"><button class="plus" data-st="${k}" data-d="-1" ${d.stats[k]<=AV_MIN?'disabled':''} aria-label="${STAT_KO[k]} 내리기">−</button><button class="plus" data-st="${k}" data-d="1" ${d.stats[k]>=AV_MAX||left<=0?'disabled':''} aria-label="${STAT_KO[k]} 올리기">+</button></span>`).join('');
        $('#avLeft').innerHTML=`남은 포인트 <b>${left}</b>`;$('#avStats').querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{d.stats[b.dataset.st]+=+b.dataset.d;sync();});$('#avOk').disabled=left!==0;}};
    mbox.querySelectorAll('[data-avt]').forEach(b=>b.onclick=()=>{mbox.querySelectorAll('[data-avt]').forEach(x=>x.setAttribute('aria-selected',String(x===b)));mbox.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==b.dataset.avt);});
    {const n=$('#avNum');if(n)n.oninput=()=>{const v=clamp(parseInt(n.value)||0,0,99);if(v>0){d.look.num=v;sync();}};}
    {const hx=$('#avHairX');if(hx)hx.oninput=()=>{d.look.hairX=hx.value;sync();};}
    mbox.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;let v=b.dataset.v;if(NUMK.includes(k))v=+v;if(k==='look.fem')v=v==='big'?true:v==='small'?false:undefined;if(k==='look.hairC')delete d.look.hairX;
      if(v===undefined&&k.startsWith('look.'))delete d.look[k.slice(5)];else set(k,v);if(k==='style'&&!src)d.serve=STYLE_SERVE[v]||d.serve;sfx('hit');sync();});
    $('#avName').oninput=()=>{d.name=$('#avName').value.trim();};
    $('#avRnd').onclick=()=>{const r=avRandom();Object.assign(d,{look:{...r.look,num:d.look.num},style:r.style,hand:r.hand,grip:r.grip,name:locked?d.name:r.name});$('#avName').value=d.name;sync();};
    $('#avOk').onclick=()=>{if(!d.name){$('#avName').focus();return;}const res={...d,look:{...d.look,_v19:1}};saved=true;closeModal();sfx('coin');opts.onSave&&opts.onSave(res);};
    sync();requestAnimationFrame(tick);},{closable:true,onClose:()=>{if(!saved&&opts.onCancel)opts.onCancel();}});
}
function makeCustomPlayer(d,id){return mkPlayer({id,name:d.name,look:d.look,hand:d.hand,grip:d.grip,rubber:d.rubber,style:d.style,serve:d.serve,talent:'B',trait:pick(Object.keys(TRAITS)),lv:1,age:irand(14,17),stats:{...d.stats},salary:4,contract:3,custom:true});}
// 창단 직후: 연습생 2명 구성
function rookieSetup(){
  const ids=S.players.filter(p=>!p.ace).map(p=>p.id);
  const render=()=>{const ps=ids.map(id=>S.players.find(p=>p.id===id));
    showModal(`<span class="lbl">TRAINEES · 연습생 구성</span><h2 class="h">함께할 연습생 2명</h2><p class="small muted" style="margin:0">마음에 드는 얼굴이 나올 때까지 후보를 바꿔 보거나, 내 손으로 직접 만들 수 있음.</p>
      ${ps.map(p=>`<div class="item" style="grid-template-columns:1fr"><div class="row">${pfHTML(p,uniMe())}<div class="col g4"><b>${esc(p.name)} ${p.custom?'<span class="pill gold">직접 제작</span>':'<span class="pill mut">연습생</span>'}</b><span class="tiny muted">${STYLES[p.style].ko} · ${BODY[p.look.body].ko} · ${p.hand==='L'?'왼손':'오른손'} · ${SERVES[serveOf(p)].ko}</span></div></div>
        <div class="row wrap"><button class="btn ghost sm" data-re="${p.id}">다른 후보</button><button class="btn sm" data-mk="${p.id}">직접 만들기</button></div></div>`).join('')}
      <button class="btn block" id="rkOk">이대로 시작</button>`,()=>{
      mbox.querySelectorAll('[data-re]').forEach(b=>b.onclick=()=>{const id=+b.dataset.re;const i=S.players.findIndex(p=>p.id===id);const np=genPlayer({youth:true});np.id=id;np.age=irand(15,17);np.salary=4;S.players[i]=np;save();render();});
      mbox.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>{const id=+b.dataset.mk;openAvatarEditor({title:'AVATAR · 연습생 만들기',onCancel:()=>render(),onSave:d=>{const i=S.players.findIndex(p=>p.id===id);S.players[i]=makeCustomPlayer(d,id);save();renderAll();render();}});});
      $('#rkOk').onclick=()=>{closeModal();renderAll();};},{closable:false});};
  render();
}

/* ================= v16 · 첫 화면 흐름 + 스크롤 없는 화면 =================
   · 오프닝 영상(있을 때 · 터치로 건너뜀) → 타이틀(아무 곳이나 터치) → 메인 메뉴 → 팀 선택(한 화면) → 클럽 이름 → 창단
   · 모든 화면 · 팝업: 내용을 화면 높이에 맞춰 페이지로 나누고 '다음 ▶' 또는 좌우 밀기로 넘김 (세로 스크롤 없음) */

/* ----- 1. 페이지 넘김 엔진 ----- */
{const b=document.createElement('div');b.className='pgbar main';b.id='pgMain';b.hidden=true;b.innerHTML=`<button type="button" class="pgprev" aria-label="이전 페이지">◀ 이전</button><div class="pgmid"><div class="pgnow"></div><div class="pgdots" aria-hidden="true"></div></div><button type="button" class="pgnext" aria-label="다음 페이지">다음 ▶</button>`;document.getElementById('app').insertBefore(b,document.getElementById('tabs'));}
const PG_UNIT='.item,.pick,button,canvas,img,.card,.cardbtn,.slot,.kpi,.kpis,.notice,.vs,.stats,.tags,.roster,.seltile,.row,.seg,.stepper,.spark,.brief,.dots,.trains,.avprev,label,input,select,textarea,h1,h2,h3,p,.lbl,.pill,thead,tr';
function pgAtoms(el,H,chain,out){const h=el.getBoundingClientRect().height;const kids=[...el.children];
  const hasText=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
  if(h<=H||!kids.length||hasText||el.matches(PG_UNIT)){out.push({n:el,chain});return out;}
  for(const k of kids){if(k.tagName==='THEAD')continue;pgAtoms(k,H,chain.concat([el]),out);}return out;}
function pgBuild(box,H){const blocks=[...box.children];const atoms=[];for(const b of blocks)pgAtoms(b,H,[],atoms);
  const keep=document.createDocumentFragment();blocks.forEach(b=>keep.appendChild(b));
  const pages=[];let pg=null,map=null,cnt=0;const seen=new Set();
  const newPage=()=>{pg=document.createElement('div');pg.className='pg';box.appendChild(pg);map=new Map();pages.push(pg);cnt=0;};
  const place=a=>{let parent=pg;const made=[];for(const w of a.chain){let c=map.get(w);if(!c){c=w.cloneNode(false);if(seen.has(w))c.removeAttribute('id');seen.add(w);
      if(w.tagName==='TABLE'){const th=w.querySelector(':scope>thead');if(th)c.appendChild(th.cloneNode(true));}parent.appendChild(c);map.set(w,c);made.push(w);}parent=c;}
    parent.appendChild(a.n);cnt++;return made;};
  const undo=(a,made)=>{a.n.remove();cnt--;for(const w of made.reverse()){const c=map.get(w);if(c)c.remove();map.delete(w);}};
  newPage();for(const a of atoms){const made=place(a);if(pg.scrollHeight>H+1&&cnt>1){undo(a,made);newPage();place(a);}if(pg.scrollHeight>H+1){pg.classList.add('tall');pg.style.maxHeight=H+'px';}}
  return pages;}
const PG={idx:{},cur:null};
function pgLabel(p){const l=p.querySelector('h2')||p.querySelector('.lbl');return l?l.textContent.replace(/\s+/g,' ').replace(/^[A-Z][A-Z0-9 &'.:/!-]*\s·\s(?=\S)/,'').trim().slice(0,22):'';}
function pgShow(box,pages,i,bar){i=clamp(i,0,pages.length-1);pages.forEach((p,j)=>p.hidden=j!==i);box._pi=i;
  if(bar){bar.hidden=pages.length<2;bar.querySelector('.pgprev').disabled=i===0;bar.querySelector('.pgnext').disabled=i===pages.length-1;
    bar.querySelector('.pgnow').innerHTML=`<b>${esc(pgLabel(pages[i])||'')}</b><span>${i+1} / ${pages.length}</span>`;
    bar.querySelector('.pgdots').innerHTML=pages.map((_,j)=>`<i class="${j===i?'on':''}"></i>`).join('');}
  return i;}
function pgBar(cls){const b=document.createElement('div');b.className='pgbar '+(cls||'');b.innerHTML=`<button type="button" class="pgprev" aria-label="이전 페이지">◀ 이전</button><div class="pgmid"><div class="pgnow"></div><div class="pgdots" aria-hidden="true"></div></div><button type="button" class="pgnext" aria-label="다음 페이지">다음 ▶</button>`;return b;}
// 화면(섹션) 페이지 나누기
function pageScreen(name){const sec=$('#scr-'+name);if(!sec||sec.hidden||name==='title')return;const main=$('#main');const bar=$('#pgMain');
  bar.hidden=false;main.classList.add('paged');const cs=getComputedStyle(main);const H=main.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-2;
  const pages=pgBuild(sec,H);sec._pages=pages;sec.dataset.pg='1';
  const i=pgShow(sec,pages,PG.idx[name]||0,bar);PG.idx[name]=i;PG.cur=name;
  bar.querySelector('.pgprev').onclick=()=>{PG.idx[name]=pgShow(sec,pages,sec._pi-1,bar);sfx('hit');};
  bar.querySelector('.pgnext').onclick=()=>{PG.idx[name]=pgShow(sec,pages,sec._pi+1,bar);sfx('hit');};
  hydrateArt(sec);}
function pageStep(d){const name=PG.cur;const sec=name&&$('#scr-'+name);if(!sec||!sec._pages||sec.hidden)return;const n=pgShow(sec,sec._pages,sec._pi+d,$('#pgMain'));if(n!==PG.idx[name]){PG.idx[name]=n;sfx('hit');}}
// 좌우 밀기
{let sx=0,sy=0,id=null;const m=$('#main');
  m.addEventListener('pointerdown',e=>{if(e.target.closest('.scroll-x,input,textarea,.noswipe'))return;id=e.pointerId;sx=e.clientX;sy=e.clientY;});
  m.addEventListener('pointerup',e=>{if(e.pointerId!==id)return;id=null;const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)>56&&Math.abs(dx)>Math.abs(dy)*1.6)pageStep(dx<0?1:-1);});
  m.addEventListener('pointercancel',()=>{id=null;});
  document.addEventListener('keydown',e=>{if(!modal.hidden||!$('#play').hidden)return;if(e.key==='PageDown'||e.key==='ArrowRight'&&e.altKey)pageStep(1);if(e.key==='PageUp'||e.key==='ArrowLeft'&&e.altKey)pageStep(-1);});}
// 화면 렌더 · 전환에 연결
{const RN={home:'renderHome',squad:'renderSquad',club:'renderClub',market:'renderMarket',league:'renderLeague'};
  const wrap=(name,fn)=>function(){const r=fn.apply(this,arguments);const sec=$('#scr-'+name);if(sec){sec.dataset.pg='';sec._pages=null;if(!sec.hidden)pageScreen(name);}return r;};
  renderHome=wrap('home',renderHome);renderSquad=wrap('squad',renderSquad);renderClub=wrap('club',renderClub);renderMarket=wrap('market',renderMarket);renderLeague=wrap('league',renderLeague);
  const _show=show;show=function(name){const prev=PG.cur;_show(name);const bar=$('#pgMain');
    if(name==='title'||!S){bar.hidden=true;$('#main').classList.remove('paged');PG.cur=null;return;}
    if(prev!==name)PG.idx[name]=0;const sec=$('#scr-'+name);if(sec&&sec.dataset.pg!=='1')pageScreen(name);else if(sec&&sec._pages){PG.cur=name;bar.hidden=sec._pages.length<2;pgShow(sec,sec._pages,PG.idx[name]||0,bar);
      bar.querySelector('.pgprev').onclick=()=>{PG.idx[name]=pgShow(sec,sec._pages,sec._pi-1,bar);};bar.querySelector('.pgnext').onclick=()=>{PG.idx[name]=pgShow(sec,sec._pages,sec._pi+1,bar);};}};
  let rt=0;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(!S||!PG.cur||!$('#play').hidden)return;const fn={home:renderHome,squad:renderSquad,club:renderClub,market:renderMarket,league:renderLeague}[PG.cur];if(fn)fn();},250);});}
// 팝업 페이지 나누기
{const _sm=showModal;let sig=null,pi=0;
  showModal=function(html,bind,opt={}){_sm(html,bind,opt);const old=mbox.querySelector(':scope>.pgbar');if(old)old.remove();
    const ev=mbox.querySelector('canvas.evbg');mbox.classList.toggle('evm',!!ev);if(ev)ev.remove();
    if(opt.nopage||mbox.querySelector('[data-nopage]')){mbox.classList.remove('paged');if(ev)mbox.prepend(ev);return;}
    const s=(mbox.querySelector('.lbl')||{}).textContent+'|'+(mbox.querySelector('h2')||{}).textContent;if(s!==sig){sig=s;pi=0;}
    mbox.classList.add('paged');const bar=pgBar('in');mbox.appendChild(bar);bar.hidden=false;
    const mh=modal.clientHeight-parseFloat(getComputedStyle(modal).paddingTop)*2;const cs=getComputedStyle(mbox);
    const H=Math.min(mh*.94,mh-8)-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-parseFloat(cs.borderTopWidth)*2-bar.offsetHeight-parseFloat(cs.rowGap||0)-6;
    bar.remove();const pages=pgBuild(mbox,H);mbox.appendChild(bar);if(ev)mbox.prepend(ev);
    const go=i=>{pi=pgShow(mbox,pages,i,bar);};go(pi);
    bar.querySelector('.pgprev').onclick=()=>go(mbox._pi-1);bar.querySelector('.pgnext').onclick=()=>{go(mbox._pi+1);sfx('hit');};
    if(pages.length<2)bar.hidden=true;};
  const _cm=closeModal;closeModal=function(){sig=null;pi=0;mbox.classList.remove('paged');return _cm.apply(this,arguments);};}

/* ----- 2. 오프닝 영상 ----- */
const opAvail=()=>!!(typeof ART_MAN!=='undefined'&&ART_MAN.op&&ART_MAN.op.src&&ART.bi);
function playOpening(done){const O=ART_MAN.op;let fin=false;const ov=document.createElement('div');ov.id='opening';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','오프닝 영상');
  ov.innerHTML=`<video playsinline autoplay preload="auto"></video><div class="opeyes" hidden></div><div class="oplogo" hidden></div><div class="opflash"></div><button type="button" class="opskip">건너뛰기 ▶</button><button type="button" class="opsnd" hidden aria-label="소리 켜기">🔇 소리 켜기</button>`;
  document.body.appendChild(ov);const v=ov.querySelector('video');v.src=assetURL(O.src);v.volume=O.music?.35:1;if(!O.music&&!musicOn)v.muted=true;
  let bgm=null;if(O.music){bgm=new Audio(assetURL(O.music));bgm.volume=musicOn?.9:0;}
  try{Music.stop&&Music.stop();}catch(e){}
  const end=()=>{if(fin)return;fin=true;try{v.pause();}catch(e){}if(bgm)try{bgm.pause();}catch(e){}ov.classList.add('out');setTimeout(()=>{ov.remove();done&&done();},380);try{sessionStorage.setItem('pm.op','1');}catch(e){}};
  const snd=ov.querySelector('.opsnd');let blocked=false;
  const unmute=()=>{if(!blocked)return;blocked=false;snd.hidden=true;if(musicOn||O.music){v.muted=false;}if(bgm){bgm.volume=musicOn?.9:0;bgm.currentTime=v.currentTime;bgm.play().catch(()=>{});}};
  ov.querySelector('.opskip').addEventListener('click',e=>{e.stopPropagation();ensureAudio&&ensureAudio();end();});
  ov.addEventListener('click',()=>{ensureAudio&&ensureAudio();unmute();});v.onended=end;v.onerror=end;
  const eyes=ov.querySelector('.opeyes'),lg=ov.querySelector('.oplogo');
  let ims=null;
  const tick=()=>{if(fin)return;const t=v.currentTime;if(!ims&&O.eyes&&typeof ART_BI!=='undefined'&&ART_BI.ready)ims=Object.values(ART_BI.byId||{}).map(A=>A.cutin).filter(imgOK);
    if(O.eyes&&ims&&ims.length){const on=t>=O.eyes[0]&&t<O.eyes[1];eyes.hidden=!on;if(on){const i=Math.floor((t-O.eyes[0])/((O.eyes[1]-O.eyes[0])/Math.min(8,ims.length)));const im=ims[i%ims.length];if(eyes.dataset.i!==String(i)){eyes.dataset.i=i;eyes.innerHTML=`<img src="${im.src}" alt="">`;}}}
    if(O.logoAt!=null&&t>=O.logoAt&&lg.hidden){const logo=typeof ART_BI!=='undefined'&&ART_BI.bg&&ART_BI.bg.logo;lg.innerHTML=imgOK(logo)?`<img src="${logo.src}" alt="핑마스터">`:'<b>핑마스터</b>';lg.hidden=false;ov.classList.add('slam');}
    requestAnimationFrame(tick);};
  const go=()=>{const p=v.play();if(bgm){bgm.currentTime=0;bgm.play().catch(()=>{});}if(p&&p.catch)p.catch(()=>{blocked=true;snd.hidden=false;v.muted=true;if(bgm)bgm.volume=0;v.play().catch(end);});requestAnimationFrame(tick);};
  go();}

/* ----- 3. 타이틀 · 메인 메뉴 · 팀 선택 · 클럽 이름 ----- */
const TF={phase:'title'};
function renderTitle(){
  const saved=load();const el=$('#scr-title');let city=titleAnim.city||'seoul';const has=saved&&!saved.over;const nameFor=k=>CITY[k].club;
  el.classList.add('tf');
  el.innerHTML=`<h1 class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">핑마스터 Ping Master</h1>
  <div class="tf-title" id="tfTitle"><button class="titlebtn tf-art" id="btnTitle" aria-label="시작, 메인 메뉴 열기">${titleHD()||titleWait()?'<canvas class="title-art hd" id="titleArt" width="360" height="540"></canvas>':'<canvas class="px title-art" id="titleArt" width="320" height="240"></canvas>'}</button>
    <p class="tapnote" id="tapNote">TAP TO START · 화면을 누르세요</p></div>
  <div class="tf-menu" id="tfMenu" hidden>
    <div class="tf-mlogo">${titleHD()?'':'<b>PING MASTER</b>'}<span>8도시 탁구 리그 · 구단 매니저</span></div>
    ${has?`<button type="button" class="mbtn hero" id="btnCont"><b>이어하기</b><small>${esc(saved.club.name)} · ${CITY[saved.city].ko} · 시즌 ${saved.season} · ${wkNo(saved.week)}</small></button>`:''}
    <button type="button" class="mbtn ${has?'':'hero'}" id="mNew"><b>새 클럽 창단</b><small>${has?'기존 저장은 창단 확정 때 삭제됨':'8개 도시 중 연고지 선택'}</small></button>
    <div class="mrow"><button type="button" class="mbtn sm" id="mHow"><b>조작 방법</b></button><button type="button" class="mbtn sm" id="mSnd"><b>설정</b></button></div></div>
  <div class="tf-sel" id="tfSel" hidden>
    <div class="row sb"><span class="lbl">SELECT YOUR TEAM · 팀 선택</span><button class="btn ghost sm" id="btnBackTitle" type="button">메뉴</button></div>
    <div class="selgrid">${CITIES.map(c=>`<button class="seltile" data-k="${c.k}" aria-pressed="${c.k===city}" style="--tc:${c.c}">${faceHTML('ace:'+c.ace.name,'sel')||porHTML(c.ace.look,{c:c.c,c2:c.c2,pat:c.pat},'normal','sel')}<span>${c.ko}</span></button>`).join('')}</div>
    <div class="selmini" id="selInfo"></div>
    <button class="btn block startbtn" id="selNext" type="button">다음 ▶ 클럽 이름</button></div>
  <div class="tf-name" id="tfName" hidden>
    <div class="row sb"><span class="lbl">CLUB NAME · 클럽 이름</span><button class="btn ghost sm" id="nmBack" type="button">◀ 팀 선택</button></div>
    <div class="nmcard" id="nmCard"></div>
    <label for="clubName" class="small">클럽 이름 (최대 14자)</label><input class="txt" id="clubName" maxlength="14" autocomplete="off">
    <button class="btn block startbtn" id="btnNew">${has?'창단하기 (기존 저장 삭제)':'&gt; 창단하기 · GAME START'}</button>
    <div class="small muted" id="newNote">${has?'기존 저장이 있음: 한 번 더 눌러야 창단이 진행됨':'창단 후 연습생 2명을 고르고 시즌을 시작함'}</div></div>`;
  const info=()=>{const c=CITY[city],a=c.ace;const top=Object.entries(a.stats).sort((x,y)=>y[1]-x[1]).slice(0,3);
    $('#selInfo').innerHTML=`${faceHTML('ace:'+a.name,'selface')||porHTML(a.look,{c:c.c,c2:c.c2,pat:c.pat},'normal','selface')}
      <div class="col g4" style="min-width:0"><span class="lbl">${c.en} · ${esc(c.club)}</span><b class="selname">${esc(a.name)} <small>${esc(a.arch)}</small></b>
        <div class="row wrap" style="gap:4px"><span class="pill sky">${STYLES[a.style].ko}</span><span class="pill mut">${a.hand==='L'?'왼손':'오른손'} · ${GRIPS[a.grip].ko}</span><span class="pill gold">${esc(BONUS_KO[c.bonus].split(' ')[0])}</span></div>
        <span class="tiny muted">강점 ${top.map(([k,v])=>`${STAT_KO[k]} ${v.toFixed(1)}`).join(' · ')}</span>
        <button type="button" class="btn ghost sm" id="selMore" style="align-self:flex-start">자세히</button></div>`;
    titleAnim.city=city;hydrateArt($('#selInfo'));$('#selMore').onclick=()=>openTeamInfo(city);};
  const nmCard=()=>{const c=CITY[city];$('#nmCard').innerHTML=`${faceHTML('ace:'+c.ace.name,'selface')||porHTML(c.ace.look,{c:c.c,c2:c.c2,pat:c.pat},'normal','selface')}<div class="col g4"><span class="lbl">${c.en} · 연고지 ${c.ko}</span><b>${esc(c.ace.name)}</b><span class="tiny muted">홈: ${ARENA_NAME[c.k]} · 마스코트 ${MASCOTS[c.k].name}</span><span class="tiny muted">${BONUS_KO[c.bonus]}</span></div>`;hydrateArt($('#nmCard'));};
  $('#clubName').value=nameFor(city);info();hydrateArt(el);startTitleAnim();
  el.querySelectorAll('.seltile').forEach(b=>b.onclick=()=>{const auto=$('#clubName').value===nameFor(city);city=b.dataset.k;el.querySelectorAll('.seltile').forEach(x=>x.setAttribute('aria-pressed',x===b));if(auto)$('#clubName').value=nameFor(city);sfx('hit');info();});
  const phase=ph=>{if(ph==='title')ph='menu';TF.phase=ph;titleAnim.phase=ph;$('#tfTitle').hidden=ph!=='title'&&ph!=='menu';$('#tfMenu').hidden=ph!=='menu';$('#tfSel').hidden=ph!=='select';$('#tfName').hidden=ph!=='name';
    el.dataset.ph=ph;$('#main').scrollTop=0;if(ph==='name')nmCard();if(ph==='select'||ph==='name')hydrateArt(el);};
  $('#btnTitle').onclick=()=>{ensureAudio&&ensureAudio();sfx('go');phase('menu');};
  $('#mNew').onclick=()=>{sfx('hit');phase('select');};
  $('#btnBackTitle').onclick=()=>phase('menu');
  $('#selNext').onclick=()=>{sfx('hit');phase('name');};
  $('#nmBack').onclick=()=>phase('select');
  $('#mHow').onclick=()=>openHowTo();
  $('#mSnd').onclick=()=>openSoundSet();
  if($('#mOp'))$('#mOp').onclick=()=>playOpening(()=>{Music.play('title');});
  phase(['menu','select','name'].includes(TF.phase)?TF.phase:'title');
  let armed=false;
  $('#btnNew').onclick=()=>{if(has&&!armed){armed=true;$('#newNote').textContent='기존 저장 데이터가 삭제됨. 한 번 더 누르면 창단 진행.';$('#btnNew').textContent='확인 · 새로 창단';return;}
    TF.phase='title';titleAnim.phase='title';clearSave();newGame(city,$('#clubName').value.trim()||nameFor(city));sfx('coin');Music.play('office');renderAll();rookieSetup();};
  if(has)$('#btnCont').onclick=()=>{TF.phase='title';titleAnim.phase='title';S=saved;S.tab='home';Music.play('office');renderAll();};
}
function openTeamInfo(k){const c=CITY[k],a=c.ace;const av=advOf(a.style);const SV=SERVES[a.serve];
  showModal(`<span class="lbl">${c.en} · ${esc(c.club)}</span><h2 class="h">${esc(a.name)} <small class="tiny muted">${esc(a.arch)} · ${a.age}세</small></h2>
    <div class="selinfo">${cardHTML(cardInfoCity(k,'fire'),'sel')}<div class="col g4"><span class="small">"${esc(a.story)}"</span>
      <span class="tiny muted">${STYLES[a.style].ko} · ${a.hand==='L'?'왼손':'오른손'} · ${GRIPS[a.grip].ko} · ${RUBBERS[a.rubber].ko} · ${BODY[a.look.body].ko}</span></div></div>
    <div class="stats mini">${Object.keys(STAT_KO).map(s=>`<span>${STAT_KO[s]}</span><div class="bar"><i style="width:${a.stats[s]*10}%"></i></div><b>${a.stats[s].toFixed(1)}</b>`).join('')}</div>
    <div class="notice"><b>시그니처 서브</b> ${esc(SV.ko)}: ${esc(SV.desc)}</div>
    <div class="tiny"><span class="pos">강함: ${av.up.join(', ')||'없음'}</span> · <span class="neg">약함: ${av.dn.join(', ')||'없음'}</span></div>
    <div class="tiny muted">팀 보너스: ${BONUS_KO[c.bonus]} · 홈: ${ARENA_NAME[c.k]} · 마스코트 ${MASCOTS[c.k].name}</div>
    <button class="btn block" data-close>닫기</button>`);}
function openHowTo(){showModal(`<span class="lbl">HOW TO PLAY · 조작 방법</span>
  <div class="box howpg"><b>경기 모드</b><div class="small">· <b>베이직</b>: 자동 이동 + 4버튼 (드라이브 · 커트 · 블록 · 스매시)</div><div class="small">· <b>어드밴스드</b>: 드래그 이동 + 스와이프 타격 · 보상 ×1.6</div><div class="small">· 공이 링 안에 들어올 때 누르면 PERFECT</div></div>
  <div class="box howpg"><b>회전 읽기</b><div class="small">공 궤적 색으로 회전을 판단함</div><div class="small"><span style="color:#ff7a4a">주황 = 상회전</span> → 블록 · 드라이브</div><div class="small"><span style="color:#6aaaff">파랑 = 하회전</span> → 커트 · 드라이브</div><div class="small"><span style="color:#7ae04a">연두 = 횡회전</span> · 흰색 = 무회전</div></div>
  <div class="box howpg"><b>서브</b><div class="small">· 상대 코트를 탭해 목표 지정 · 내 코트를 드래그해 위치 이동</div><div class="small">· 버튼을 꾹 눌러 노란 구간에서 떼기</div><div class="small">· 선수마다 시그니처 서브: ★ 주특기 회전으로 넣으면 보너스</div></div>
  <div class="box howpg"><b>구단 운영</b><div class="small">· 매주 훈련 2회 → 경기 1회</div><div class="small">· 이사회 목표(순위 · 손익 · 팬)를 지키지 못해 신임도가 0이 되면 해임</div><div class="small">· 스폰서 · 티켓 · 시설 · 스태프로 수입과 성적을 함께 관리</div></div>
  <div class="box howpg"><b>PC 단축키</b><div class="small">1~4 타격 · SPACE 서브 · Q 필살기 · ←→ 이동(어드밴스드) · PageUp/Down 화면 넘김</div></div>
  <button class="btn block" data-close>닫기</button>`);}
function openSoundSet(){const draw=()=>showModal(`<span class="lbl">SETTINGS · 설정</span>
  <span class="small">소리</span>
  <div class="seg" style="--n:2"><button type="button" data-snd="mus" aria-pressed="${musicOn}">배경음악<small>${musicOn?'켜짐':'꺼짐'}</small></button><button type="button" data-snd="sfx" aria-pressed="${soundOn}">효과음<small>${soundOn?'켜짐':'꺼짐'}</small></button></div>
  <span class="small">경기 카메라</span>
  <div class="seg" style="--n:2"><button type="button" data-cam="1" aria-pressed="${CAMB.feet}">발까지 보기<small>경기장 전체 · 내 선수 전신</small></button><button type="button" data-cam="0" aria-pressed="${!CAMB.feet}">가까이 보기<small>크게 · 내 선수 상반신</small></button></div>
  ${langRow()}${verRow()}<div class="tiny muted">상단 ♫ · ♪ 버튼으로도 소리를 바꿀 수 있음</div><button class="btn block" data-close>닫기</button>`,()=>{
  mbox.querySelectorAll('[data-snd]').forEach(b=>b.onclick=()=>{if(b.dataset.snd==='mus')$('#btnMusic').click();else $('#btnSound').click();draw();});
  mbox.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>{CAMB.feet=b.dataset.cam==='1';try{localStorage.setItem('pm.feet',CAMB.feet?'1':'0');}catch(e){}sfx('hit');draw();});});draw();}
// 오프닝 재생 중에는 배경음악이 겹치지 않게 막음(종료 후 Music.play로 이어짐)
const opOn=()=>{const o=document.getElementById('opening');return !!(o&&!o.classList.contains('out'));};
{const _mp=Music.play,_ms=Music.start,_br=BGM.resume;
  Music.play=function(n){if(opOn()){this.want=n;return;}return _mp.apply(this,arguments);};
  Music.start=function(){if(opOn())return;return _ms.apply(this,arguments);};
  BGM.resume=function(){if(opOn())return;return _br.apply(this,arguments);};}
// 부팅: 탭 안내 없이 곧바로 오프닝 영상 → 건너뛰기/종료 시 메뉴(게임 선택)
function bootOpening(){if(!opAvail())return;let seen=false;try{seen=sessionStorage.getItem('pm.op')==='1';}catch(e){}if(seen)return;
  playOpening(()=>{Music.play('title');});}
bootOpening();

/* ----- 스태프 초상 ----- */
const STAFF_IMG={coach:'coach',physio:'trainer',analyst:'analyst',marketer:'sponsor',medic:'scout'};
function staffFace(k){const im=typeof ART_BI!=='undefined'&&ART_BI.staff&&ART_BI.staff[STAFF_IMG[k]];return im&&ART.bi?`<img class="por face staff" src="${im.src}" alt="" draggable="false">`:'';}

/* ----- 원화가 로딩되는 동안은 도트 타이틀 대신 로딩 화면 ----- */
const titleWait=()=>!!(typeof ART!=='undefined'&&ART.bi&&typeof ART_MAN!=='undefined'&&!(ART_BI.ready&&ART_BI.bg.title&&ART_BI.bg.title.complete));
function drawTitleWait(g,t){const W=360,H=540;const gr=g.createRadialGradient(W/2,H*.42,20,W/2,H*.42,W*.9);gr.addColorStop(0,'#123a9a');gr.addColorStop(1,'#020514');g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.save();g.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const a=t*1.4+i*2.1;const x=W/2+Math.cos(a)*90,y=H*.42+Math.sin(a)*40;const lg=g.createRadialGradient(x,y,0,x,y,70);lg.addColorStop(0,'rgba(0,161,222,.25)');lg.addColorStop(1,'rgba(0,161,222,0)');g.fillStyle=lg;g.fillRect(x-70,y-70,140,140);}g.restore();
  strokeText(g,'PING MASTER',W/2,H*.4,44,'#fff',{font:FONT_N,sw:6,grad:['#fffbd0','#ffd23f','#ff9a1a']});
  g.fillStyle='rgba(255,255,255,.18)';g.fillRect(W*.25,H*.52,W*.5,6);g.fillStyle='#00A1DE';const p=(t*.6)%1;g.fillRect(W*.25,H*.52,W*.5*Math.min(1,.15+p*.85),6);
  g.save();g.font=`700 14px ${FONT_B}`;g.textAlign='center';g.fillStyle='#c9d3f5';g.fillText('불러오는 중…',W/2,H*.52+28);g.restore();}
{const _st=startTitleAnim;startTitleAnim=function(){cancelAnimationFrame(titleAnim.raf);titleAnim.t0=performance.now();const step=()=>{const cv2=$('#titleArt');if(!cv2||$('#scr-title').hidden){titleAnim.raf=0;return;}
  const g=cv2.getContext('2d');const tt=(performance.now()-titleAnim.t0)/1000;g.imageSmoothingEnabled=true;
  if(cv2.width===360){if(titleHD())drawTitleHD(g,tt,titleAnim.city||'seoul');else drawTitleWait(g,tt);}else{g.imageSmoothingEnabled=false;drawTitleArt(g,tt,titleAnim.city);}
  titleAnim.raf=requestAnimationFrame(step);};titleAnim.raf=requestAnimationFrame(step);};}

/* ----- 상단 설정 버튼 (언제든 소리 · 카메라) ----- */
{const b=document.createElement('button');b.className='icon-btn';b.id='btnSet';b.setAttribute('aria-label','설정');b.title='설정';b.textContent='⚙';const m=document.getElementById('btnMusic');if(m)m.parentNode.insertBefore(b,m);b.onclick=()=>openSoundSet();}

/* ================= v17 · 위쪽 탭 + 옆으로 넘기기 · 게임 연출 패키지 ================= */

/* ----- 1. 화면: 위쪽 탭(섹션) + 좌우 밀기 · 탭 안 내용이 길면 그 탭만 스크롤 ----- */
const TAB_MAP={'BOARD':'이사회','KPI DASHBOARD':'KPI','SEASON P&L':'손익','TICKETING':'티켓','SPONSORS':'스폰서','STAFF':'스태프','FACILITIES':'시설','MERCHANDISE':'굿즈',
  'FREE AGENTS':'자유계약','INCOMING BIDS':'영입 제안','TEAMS':'8도시 구단','SCHEDULE':'일정','MANAGER RECORD':'감독 기록','THIS WEEK TRAINING':'훈련','LAST MATCH':'최근 경기'};
function tabLabel(el){if(el.dataset.tab)return el.dataset.tab;const nm=el.querySelector('.nm');if(nm)return nm.textContent.trim().slice(0,6);
  const l=el.querySelector('.lbl');if(l){const tx=l.textContent.replace(/\s+/g,' ').trim();const en=tx.split('·')[0].trim();if(TAB_MAP[en])return TAB_MAP[en];if(/^WEEK \d+ MATCH/.test(en))return '경기';if(tx.includes('·'))return tx.split('·').pop().trim().slice(0,8);return tx.slice(0,8);}
  if(el.querySelector('table'))return '순위';return '정보';}
function pageScreen(name){const sec=$('#scr-'+name);if(!sec||sec.hidden||name==='title')return;const main=$('#main');$('#pgMain').hidden=true;main.classList.remove('paged');PG.cur=name;sec._tabs=null;
  const kids=[...sec.children];const head=[];const groups=new Map();let cur=null;
  for(const k of kids){let lab=k.dataset.tab||null;if(!lab&&k.classList.contains('box'))lab=tabLabel(k);
    if(lab){if(!groups.has(lab))groups.set(lab,[]);groups.get(lab).push(k);cur=lab;}else if(cur)groups.get(cur).push(k);else head.push(k);}
  sec.dataset.pg='1';if(groups.size<2){if(typeof hydrateArt==='function')hydrateArt(sec);return;}
  sec.innerHTML='';head.forEach(h=>sec.appendChild(h));
  const strip=document.createElement('div');strip.className='tabstrip noswipe';strip.setAttribute('role','tablist');strip.setAttribute('aria-label','화면 구역');
  const view=document.createElement('div');view.className='tabview';const labs=[...groups.keys()];
  labs.forEach((lab,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.textContent=lab;b.dataset.i=i;strip.appendChild(b);
    const pane=document.createElement('div');pane.className='tabpane';pane.setAttribute('role','tabpanel');groups.get(lab).forEach(n=>pane.appendChild(n));view.appendChild(pane);
    if(pane.querySelector('.notice.bad,[data-bid],[data-sp]'))b.classList.add('dot');});
  sec.appendChild(strip);sec.appendChild(view);sec._tabs={labs,strip,view};
  strip.onclick=e=>{const b=e.target.closest('[data-i]');if(b)tabGo(name,+b.dataset.i);};
  tabGo(name,PG.idx[name]||0,0);if(typeof hydrateArt==='function')hydrateArt(sec);}
function tabGo(name,i,dir){const sec=$('#scr-'+name);const T=sec&&sec._tabs;if(!T)return;i=clamp(i,0,T.labs.length-1);const prev=sec._ti;sec._ti=i;PG.idx[name]=i;
  [...T.strip.children].forEach((b,j)=>{b.setAttribute('aria-selected',String(j===i));});
  const sb=T.strip.children[i];if(sb){const L=sb.offsetLeft-T.strip.clientWidth/2+sb.offsetWidth/2;T.strip.scrollTo({left:L,behavior:dir===0?'auto':'smooth'});}
  [...T.view.children].forEach((p,j)=>{p.hidden=j!==i;});
  const p=T.view.children[i];if(prev!=null&&prev!==i&&dir!==0){p.classList.remove('in-l','in-r');void p.offsetWidth;p.classList.add(i>prev?'in-r':'in-l');sfx('hit');}
  $('#main').scrollTop=0;}
function pageStep(d){const name=PG.cur;const sec=name&&$('#scr-'+name);if(!sec||!sec._tabs||sec.hidden)return;tabGo(name,(sec._ti||0)+d,d);}
{const _s=show;show=function(n){_s(n);$('#pgMain').hidden=true;$('#main').classList.remove('paged');if(!S||n==='title')return;PG.cur=n;const sec=$('#scr-'+n);if(sec&&sec._tabs)tabGo(n,PG.idx[n]||0,0);
  const m=$('#main');m.classList.remove('wipe');void m.offsetWidth;m.classList.add('wipe');};}

/* ----- 2. 경기 손맛: 히트스톱 · 흔들림 · 속도선 · 랠리 카운터 · 매치포인트 슬로모 · 회전별 타구음 · 관중 함성 ----- */
const FEEL={stopUntil:0,ts:1,speedUntil:0,r:0,tutOpen:false,slowShown:0};
function isMatchPoint(){if(!M)return false;const [a,b]=M.score;const q=M.tgt-1;return (M.games[0]===1&&a>=q&&a>b)||(M.games[1]===1&&b>=q&&b>a);}
function crowdRoar(k){if(!soundOn||!AC)return;k=clamp(k,0,1);noise(.5+k*.9,.025+k*.06,0,null,500);noise(.35+k*.6,.02+k*.04,.06,null,1600);}
function feelDt(dt){if(mode!=='match'||!M)return dt;
  if(FEEL.tutOpen)return 0;
  if(performance.now()<FEEL.stopUntil)return 0;
  const b=M.ball;let tgt=1;
  if(M.state==='rally'&&b&&b.from==='o'&&!b.resolved&&!b.err&&isMatchPoint()){const rem=(b.t0+b.dur-CLOCK)/b.dur;if(rem<.38&&rem>-.08)tgt=.5;}
  FEEL.ts+=(tgt-FEEL.ts)*Math.min(1,dt*14);
  // 랠리 카운터
  if(M.rally!==FEEL.r){FEEL.r=M.rally;M.maxRally=Math.max(M.maxRally||0,M.rally);
    if([5,8,10,15,20,30].includes(M.rally)){addPop(M.pops,M.rally+'구 랠리!',80,112,M.rally>=10?'#ff9b3f':'#7fdcff');crowdRoar(M.rally/20);if(M.rally>=10)M.shake=Math.max(M.shake,.12);}}
  // 첫 경기 손가락 안내
  if(M.state==='ready'&&S&&!S.flags.tutDone&&!FEEL.tutOpen&&!$('#tut'))tutStart();
  return dt*FEEL.ts;}
{const _on=onShot;onShot=function(type,aim){const r0=M?M.rally:0;const out=_on.apply(this,arguments);
  if(M&&M.rally>r0&&M.lastHit){const lh=M.lastHit,t=lh.type;
    if(t==='smash'&&M.ball&&M.ball.from==='p'){FEEL.stopUntil=performance.now()+(lh.judge==='P'?110:70);M.shake=Math.max(M.shake,lh.judge==='P'?.3:.18);FEEL.speedUntil=CLOCK+.55;}
    if(soundOn&&AC){if(t==='drive')tone(1500,.04,'triangle',.035,2400);else if(t==='cut')tone(420,.07,'sine',.05,190);else if(t==='block')tone(1900,.02,'square',.022);}}
  return out;};}
{const _pt=pointTo;pointTo=function(w,label){if(M){const lh=M.lastHit;if(w==='p'&&lh&&lh.type==='smash')M.smashPts=(M.smashPts||0)+1;}
  const r=M?M.rally:0;const out=_pt.apply(this,arguments);
  if(M){if(w==='p')crowdRoar(.25+Math.min(.6,r*.04)+(isMatchPoint()?.2:0));M.maxRun=Math.max(M.maxRun||0,M.run&&M.run.who==='p'?M.run.n:0);}
  return out;};}
{const _md=matchDraw;matchDraw=function(){_md.apply(this,arguments);if(!M)return;const g=ctx;const W=cv.width/RES,H=cv.height/RES;g.save();g.setTransform(RES,0,0,RES,0,0);
  // 속도선 (스매시) · 화면 가장자리에서 안쪽으로 뾰족한 흰 쐐기
  if(CLOCK<FEEL.speedUntil){const k=Math.min(1,(FEEL.speedUntil-CLOCK)/.55);g.globalAlpha=.7*k;const cx=W/2,cy=H*.45;
    for(let i=0;i<34;i++){const a=i/34*Math.PI*2+((i*37)%11)*.02;const k0=.5+((i*53)%17)/60,bw=1.2+((i*29)%7)*.45;const ca=Math.cos(a),sa=Math.sin(a);
      const ox=cx+ca*W*.75,oy=cy+sa*H*.75,tx=cx+ca*W*.5*k0,ty=cy+sa*H*.5*k0;g.fillStyle=i%4?'#ffffff':'#fff2a0';g.beginPath();g.moveTo(tx,ty);g.lineTo(ox-sa*bw*2,oy+ca*bw*2);g.lineTo(ox+sa*bw*2,oy-ca*bw*2);g.closePath();g.fill();}}
  // 매치포인트 슬로모 비네트
  if(FEEL.ts<.95){const k=(1-FEEL.ts)*2;const gr=g.createRadialGradient(W/2,H*.48,Math.min(W,H)*.25,W/2,H*.48,Math.max(W,H)*.7);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(10,0,40,'+(.9*k).toFixed(3)+')');g.globalAlpha=1;g.fillStyle=gr;g.fillRect(0,0,W,H);}
  g.restore();};}

/* ----- 3. 첫 경기 손가락 안내 (3단계 · 끝날 때까지 시간 정지) ----- */
function tutStart(){if(window.__noTut){S.flags.tutDone=true;return;}const play=$('#play');if(!play||play.hidden)return;FEEL.tutOpen=true;const adv=M&&M.mode==='adv';
  const steps=adv?[['#ctrl .pad.move,#ctrl','왼쪽 패드를 좌우로 끌면 선수가 이동함'],['#ctrl .pad.hit,#ctrl','오른쪽 패드를 위로 스와이프 = 드라이브 · 아래 = 커트 · 탭 = 블록'],['#sprow,#gauge','PERFECT로 게이지를 채우면 Lv5부터 필살기 발동']]
    :[['#cv','코트를 탭하면 선수가 그 자리로 달려감'],['#ctrl','공 위 링이 작아져 공과 겹칠 때 버튼 탭: 상회전엔 드라이브 · 하회전엔 커트'],['#sprow,#gauge','PERFECT를 모으면 게이지가 참 → Lv5부터 필살기']];
  const el=document.createElement('div');el.id='tut';el.setAttribute('role','dialog');el.setAttribute('aria-label','조작 안내');play.appendChild(el);let i=0;
  const draw=()=>{const [sel,msg]=steps[i];const t=sel.split(',').map(s=>$(s)).find(x=>x&&x.offsetParent);const pr=play.getBoundingClientRect();const r=t?t.getBoundingClientRect():{left:pr.left+pr.width/2-40,top:pr.top+pr.height/2,width:80,height:40};
    const hx=r.left-pr.left+r.width/2,hy=r.top-pr.top+(sel==='#cv'?r.height*.62:r.height/2);
    el.innerHTML=`<div class="tutRing" style="left:${hx}px;top:${hy}px"></div><div class="tutHand" style="left:${hx}px;top:${hy}px">👆</div>
      <div class="tutMsg" style="${hy>pr.height*.55?'top:18%':'bottom:22%'}"><span class="lbl">조작 안내 ${i+1} / 3</span><p>${msg}</p><button type="button" class="btn block" id="tutNext">${i<2?'다음 ▶':'시작!'}</button></div>`;
    $('#tutNext').onclick=e=>{e.stopPropagation();sfx('hit');i++;if(i>=steps.length){el.remove();FEEL.tutOpen=false;S.flags.tutDone=true;save();}else draw();};};
  draw();}

/* ----- 4. 주간 미션 · 시즌 업적 ----- */
const MISSIONS={win:{ko:'경기 승리',n:1,rew:40},perfect:{ko:'PERFECT 8회',n:8,rew:25},rally:{ko:'8구 이상 랠리 1회',n:1,rew:20},smash:{ko:'스매시 득점 2회',n:2,rew:30},
  combo:{ko:'3구 공격 성공 1회',n:1,rew:30},train:{ko:'훈련 2회 완료',n:2,rew:20},adv:{ko:'어드밴스드 모드로 출전',n:1,rew:25},run:{ko:'3점 연속 득점',n:1,rew:25}};
const ACHS={first_win:'첫 승리',streak3:'3연승',rally10:'10구 랠리',rally20:'20구 랠리',perf100:'PERFECT 100번',smash20:'스매시 득점 누적 20',lv5:'필살기 습득 (Lv5)',adv_win:'어드밴스드 승리',sweep:'2:0 완승',champ:'리그 우승'};
function ensureMissions(){if(!S)return null;const key=S.season+'-'+S.week;if(S.missions&&S.missions.key===key)return S.missions;
  let seed=S.season*97+S.week*13;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280;};const ks=Object.keys(MISSIONS);const pick3=[];while(pick3.length<3){const k=ks[Math.floor(rnd()*ks.length)];if(!pick3.includes(k))pick3.push(k);}
  S.missions={key,list:pick3.map(k=>({k,v:0,done:false}))};return S.missions;}
function missionAdd(k,v,set){const ms=ensureMissions();if(!ms)return [];const out=[];for(const m of ms.list){if(m.k!==k||m.done)continue;const D=MISSIONS[k];m.v=set?Math.max(m.v,v):m.v+v;if(m.v>=D.n){m.v=D.n;m.done=true;money('bonus',D.rew,'주간 미션 · '+D.ko);out.push(D);}}return out;}
function achGet(k){S.ach=S.ach||{};if(S.ach[k])return false;S.ach[k]=S.season;S.fame+=2;setTimeout(()=>{toast('업적 달성 · '+ACHS[k]+' (명성 +2)');sfx('combo');},900);return true;}
function missionsHTML(){const ms=ensureMissions();if(!ms)return '';const A=S.ach||{};const got=Object.keys(ACHS).filter(k=>A[k]);
  return `<div class="box mission"><div class="row sb"><span class="lbl">WEEKLY MISSION · 주간 미션</span><span class="tiny muted">달성 시 즉시 보상</span></div>
    ${ms.list.map(m=>{const D=MISSIONS[m.k];return `<div class="msn ${m.done?'done':''}"><div class="row sb"><b>${m.done?'✔ ':''}${D.ko}</b><span class="tiny ${m.done?'pos':'muted'}">+${D.rew}만</span></div><div class="bar ${m.done?'good':''}"><i style="width:${Math.round(m.v/D.n*100)}%"></i></div><span class="tiny muted">${m.v} / ${D.n}</span></div>`;}).join('')}
    <div class="row sb" style="margin-top:4px"><span class="lbl">ACHIEVEMENT · 업적 ${got.length}/${Object.keys(ACHS).length}</span></div>
    <div class="achs">${Object.entries(ACHS).map(([k,ko])=>`<span class="ach ${A[k]?'on':''}" title="${ko}">${A[k]?'🏆':'🔒'} ${ko}</span>`).join('')}</div></div>`;}
{const _ft=finishTraining;finishTraining=function(){const done=missionAdd('train',1);const out=_ft.apply(this,arguments);if(done.length)setTimeout(()=>{toast('미션 달성 · '+done.map(d=>d.ko).join(', '));sfx('coin');},400);return out;};}

/* ----- 5. 경기 결과 연출: MVP 카드 뒤집기 · EXP 게이지 · 레벨업 · 금액 카운트업 ----- */
let RES_FX=null;
{const _fm=finishMatch;finishMatch=function(){const m=M;if(!m)return _fm.apply(this,arguments);
  const pl=m.pl;RES_FX={lv0:pl.lv,e0:pl.exp,b0:S.budget,f0:S.fans,pl,won:m.won,done:[]};
  if(!m.forfeit){const D=RES_FX.done;const add=a=>D.push(...a);
    if(m.won)add(missionAdd('win',1));add(missionAdd('perfect',m.perfects||0));add(missionAdd('rally',m.longRallies||0));add(missionAdd('smash',m.smashPts||0));add(missionAdd('combo',m.combos||0));
    if(m.mode==='adv')add(missionAdd('adv',1));if((m.maxRun||0)>=3)add(missionAdd('run',1));}
  S.stat=S.stat||{perf:0,smash:0};S.stat.perf+=m.perfects||0;S.stat.smash+=m.smashPts||0;
  const out=_fm.apply(this,arguments);
  if(m.won)achGet('first_win');if(S.streak>=3)achGet('streak3');if((m.maxRally||0)>=10)achGet('rally10');if((m.maxRally||0)>=20)achGet('rally20');
  if(S.stat.perf>=100)achGet('perf100');if(S.stat.smash>=20)achGet('smash20');if(pl.lv>=5)achGet('lv5');if(m.won&&m.mode==='adv')achGet('adv_win');if(m.won&&m.games[1]===0)achGet('sweep');save();
  return out;};}
{const _sm=showModal;showModal=function(html,bind,opt){const R=RES_FX;
  if(R&&typeof html==='string'&&/class="big (win|lose)"/.test(html)){RES_FX=null;const pl=R.pl;const need=expNeed(R.lv0);const stars={S:5,A:4,B:3,C:2}[pl.talent]||3;
    const fx=`<div class="resfx" data-nopage-keep><div class="mvp ${stars>=5?'g5':stars>=4?'g4':''}"><div class="flip"><div class="fc back"><b>MVP</b></div><div class="fc front">${cardHTML(cardInfoP(pl,R.won?'win':'normal'),'sm')}</div></div><span class="tiny ${R.won?'pos':'muted'}">${R.won?'MATCH MVP':'BEST EFFORT'}</span></div>
      <div class="col g6 resnum"><div class="row sb"><b>Lv.<span class="rlv">${R.lv0}</span></b><span class="tiny muted rexp">${R.e0} / ${need}</span></div>
        <div class="bar xp"><i style="width:${Math.round(R.e0/need*100)}%"></i></div>
        <div class="row sb small"><span>이번 주 수지</span><b class="cnt" data-to="${S.budget-R.b0}" data-unit="만">0</b></div>
        <div class="row sb small"><span>팬</span><b class="cnt" data-to="${S.fans-R.f0}" data-unit="명">0</b></div>
        ${R.done.map(d=>`<div class="notice good tiny">미션 달성 · ${d.ko} <b class="pos">+${d.rew}만</b></div>`).join('')}</div></div>`;
    html=html.replace(/(<div class="big (?:win|lose)">[^<]*<\/div>)/,'$1'+fx);
    const _b=bind;bind=function(){if(_b)_b.apply(this,arguments);setTimeout(()=>resAnimate(R),60);};}
  return _sm.call(this,html,bind,opt);};}
function resAnimate(R){const box=mbox.querySelector('.resfx');if(!box)return;const pl=R.pl;const red=matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(()=>{box.querySelector('.mvp').classList.add('on');sfx('cut-in');},red?0:250);
  // 카운트업
  box.querySelectorAll('.cnt').forEach(el=>{const to=+el.dataset.to,u=el.dataset.unit;const t0=performance.now();const D=red?1:900;const step=()=>{const k=Math.min(1,(performance.now()-t0)/D);const v=Math.round(to*(1-Math.pow(1-k,3)));el.textContent=(v>0?'+':'')+fmt(v)+u;el.classList.toggle('pos',to>0);el.classList.toggle('neg',to<0);if(k<1)requestAnimationFrame(step);else if(to>0)sfx('coin');};setTimeout(step,500);});
  // EXP 게이지 (레벨업마다 번쩍)
  const bar=box.querySelector('.bar.xp i'),lvEl=box.querySelector('.rlv'),xpEl=box.querySelector('.rexp');let lv=R.lv0,e=R.e0;const segs=[];
  while(lv<pl.lv){segs.push([lv,1]);lv++;}segs.push([pl.lv,pl.exp/expNeed(pl.lv)]);
  let i=0;const run=()=>{if(i>=segs.length||!bar.isConnected)return;const [l,k]=segs[i];lvEl.textContent=l;bar.style.transition=red?'none':'width .6s cubic-bezier(.3,.8,.3,1)';bar.style.width=Math.round(k*100)+'%';
    xpEl.textContent=k>=1?'LEVEL UP!':`${pl.exp} / ${expNeed(pl.lv)}`;
    setTimeout(()=>{if(!bar.isConnected)return;if(k>=1){box.classList.remove('lvfx');void box.offsetWidth;box.classList.add('lvfx');sfx('lvup');lvEl.textContent=l+1;bar.style.transition='none';bar.style.width='0%';void bar.offsetWidth;}i++;run();},red?10:700);};
  setTimeout(run,700);}

/* ----- 6. 로비 대기 동작 · 다음 경기 원화 미리 불러오기 ----- */
{const _rh=renderHome;renderHome=function(){const out=_rh.apply(this,arguments);
  setTimeout(()=>{try{const mm=myMatch();const best=S.players.find(p=>!p.inj)||S.players[0];const ace=oppOf(mm.opp);const A=artBIOf(artWho(best)),B=artBIOf(artWho(ace));
    if(A&&A.motDef){ensureMot(A,'back');ensureSeq&&ensureSeq(A,'special');ensureSeq&&ensureSeq(A,'win');}if(B&&B.motDef)ensureMot(B,'front');}catch(e){}},1200);
  return out;};}

/* ================= v17.1 · 안정화 ================= */
/* ----- 1. 오류 기록 (설정 화면에서 확인) · 선수 그리기 실패 시 도트로 대체 · 메모리 줄이기 ----- */
const DIAG={list:[],seen:new Set()};try{DIAG.list=JSON.parse(localStorage.getItem('pm.err')||'[]');}catch(e){}
function diagLog(e,where){const msg=(e&&e.message||String(e)).slice(0,160);const key=where+'|'+msg;if(DIAG.seen.has(key))return;DIAG.seen.add(key);
  const st=(e&&e.stack||'').split('\n').slice(1,3).map(s=>s.trim().replace(/^at /,'').replace(/\(?(https?|file):[^)]*\//,'').slice(0,90)).join(' ← ');
  DIAG.list.unshift({t:new Date().toISOString().slice(5,16).replace('T',' '),w:where,m:msg,s:st,mode:mode||'',ver:'v17.1'});DIAG.list=DIAG.list.slice(0,8);
  try{localStorage.setItem('pm.err',JSON.stringify(DIAG.list));}catch(_){}try{console.error('[PM]',where,e);}catch(_){}}
window.addEventListener('error',ev=>diagLog(ev.error||ev.message,'window'));
window.addEventListener('unhandledrejection',ev=>diagLog(ev.reason,'promise'));
{const _dra=drawRigActor;drawRigActor=function(g,ch,def,view,size,foot,dx,anim,fi){
  try{return _dra.apply(this,arguments);}catch(e){diagLog(e,'actor:'+(def&&def.who||'?')+':'+view);
    // 원화 대신 도트 선수로 다시 그림 (이후로도 이 선수는 도트로)
    if(def&&def.who&&!def._noArt){def._who0=def.who;def.who=null;def._noArt=true;}try{return _dra.apply(this,arguments);}catch(e2){diagLog(e2,'actor-fallback');return null;}}};}
// 경기·훈련이 끝나면 경기장·선수 큰 캔버스 캐시를 비움 (휴대폰 메모리)
function memDiet(){for(const m of [typeof ARENA_B!=='undefined'&&ARENA_B,typeof TABLE_B!=='undefined'&&TABLE_B,typeof CROWD_B!=='undefined'&&CROWD_B,typeof STANDS_B!=='undefined'&&STANDS_B,typeof ARENA_HD!=='undefined'&&ARENA_HD,typeof arenaCache!=='undefined'&&arenaCache,typeof PUP!=='undefined'&&PUP,typeof PXR_CACHE!=='undefined'&&PXR_CACHE,typeof PX_CUT!=='undefined'&&PX_CUT,typeof ART_CUT!=='undefined'&&ART_CUT,typeof FANS_B!=='undefined'&&FANS_B])if(m&&m.clear)m.clear();}
{const _sp=stopPlay;stopPlay=function(){const out=_sp.apply(this,arguments);setTimeout(memDiet,0);return out;};}
// 훈련 화면: 직전 경기 상대 얼굴 숨기고 내 선수 얼굴만
{const _st=startTraining;startTraining=function(kind,pid,intensity){const out=_st.apply(this,arguments);try{const pl=S.players.find(p=>p.id===pid);const fL=pl&&artFace(artWho(pl));const a=$('#hLf'),b=$('#hRf');a.hidden=!fL;if(fL)a.src=fL.src;b.hidden=true;}catch(e){}return out;};}
// 설정 화면에 오류 기록 표시
function diagHTML(){const L=DIAG.list;if(!DEV)return '';return `<div class="diag box flat small"><span class="lbl">[개발] 오류 기록</span>${L.length?L.map(x=>`<div class="tiny"><b>${esc(x.t)} · ${esc(x.w)}</b> ${esc(x.m)}<br><span class="muted">${esc(x.s)}</span></div>`).join('')+'<button type="button" class="btn ghost" id="diagClr">기록 지우기</button>':'<div class="tiny muted">기록 없음</div>'}</div>`;}
{const _sm=showModal;showModal=function(html,bind,opt){if(typeof html==='string'&&html.startsWith('<span class="lbl">SETTINGS')){html=html.replace('<button class="btn block" data-close>',diagHTML()+'<button class="btn block" data-close>');
  const _b=bind;bind=function(){if(_b)_b.apply(this,arguments);const cl=$('#diagClr');if(cl)cl.onclick=()=>{DIAG.list=[];DIAG.seen.clear();try{localStorage.removeItem('pm.err');}catch(e){}const d=mbox.querySelector('.diag');if(d)d.innerHTML='<span class="lbl">오류 기록</span><div class="tiny muted">기록 없음</div>';};};}
  return _sm.call(this,html,bind,opt);};}

/* ================= v17.3 · 세리머니: 돌아서지 않음 · 큰 순간 = 애니 컷인(B) · 작은 순간 = 전광판 리플레이(C) ================= */
// 코트 위 선수는 뒷모습 그대로 점프 · 주먹 (종이 뒤집기 회전 제거)
drawCelebTurn=function(g,a,ce,x){const def=M.pDef;const pup=typeof pupOn==='function'&&pupOn(def,'back');const an=pup?'hop':(ce.anim||'fist');
  return drawRigActor(g,M.p,def,'back','near',P_FOOT,M.pdx,an,Math.floor(a*RFPS));};
// 앞모습 소스: 승리 장면 영상 프레임 → 카드 원화 → 도트 엔진 앞모습 승리 동작
function celebSrc(){const A=typeof artBIOf==='function'?artBIOf(M.pDef.who||artWho(M.pl)):null;
  if(A){if(A.seqDef&&A.seqDef.win)ensureSeq(A,'win');const s=A.seq&&A.seq.win;if(s&&s.f&&s.f.length)return {kind:'seq',f:s.f,fps:s.fps||8,cy:[.06,.56]};
    const c=imgOK(A.card)?A.card:imgOK(A.front)?A.front:null;if(c)return {kind:'img',im:c,cy:[0,.5]};}
  return {kind:'pix',cy:[0,.62]};}
function celebFrame(src,a){if(src.kind==='seq'){const im=src.f[Math.floor(a*src.fps)%src.f.length];return imgOK(im)?{im,w:im.naturalWidth,h:im.naturalHeight}:null;}
  if(src.kind==='img')return {im:src.im,w:src.im.naturalWidth||src.im.width,h:src.im.naturalHeight||src.im.height};
  const i=Math.max(0,pxFrameAt('win',a));const r=(typeof pxrGet==='function'&&(pxrGet(M.pDef,'front','near','win',i)||pxrGet(M.pDef,'front','near','win',0)))||null;if(!r){try{pxrQueue(M.pDef,'front','near','win',i);}catch(e){}return null;}
  return {im:r.img,w:r.img.width,h:r.img.height,fy:r.fy/r.h};}
// 사각 창에 앞모습을 채워 그림 (위쪽 상반신 위주 · 천천히 확대)
function celebBlit(g,src,a,x,y,w,h,zoom){const fr=celebFrame(src,a);if(!fr)return;const [c0,c1]=src.cy;const sh=fr.h*(c1-c0);let sw=sh*w/h;let sx=(fr.w-sw)/2,sy=fr.h*c0;
  if(sw>fr.w){sw=fr.w;const sh2=sw*h/w;sy=fr.h*c0;g.drawImage(fr.im,0,sy,sw,Math.min(sh2,fr.h-sy),x,y,w,h*Math.min(1,(fr.h-sy)/sh2));return;}
  const z=1/zoom;const cw=sw*z,ch=sh*z;g.drawImage(fr.im,sx+(sw-cw)/2,sy+(sh-ch)*.3,cw,ch,x,y,w,h);}
function hudBottomL(){const hud=$('#play .hud');const r=cv.getBoundingClientRect();if(!hud||!r.width)return 40;const s=r.width/(cv.width/RES);return clamp((hud.getBoundingClientRect().bottom-r.top)/s,20,90);}
function txtOut(g,s,x,y,px,col,al='left',font=FONT_D){g.font=`${px}px ${font}`;g.textAlign=al;g.textBaseline='alphabetic';g.lineJoin='round';g.lineWidth=px*.28;g.strokeStyle='#05040f';g.strokeText(s,x,y);g.fillStyle=col;g.fillText(s,x,y);}
const easeO=p=>1-Math.pow(1-clamp(p,0,1),3);
{const _sc=startCeleb;startCeleb=function(why){_sc.apply(this,arguments);try{const el=$('#celeb');el.hidden=true;clearTimeout(startCeleb.tm);}catch(e){}
  if(!M||!M.celeb)return;M.celeb.why=why;M.celeb.fx=(why==='game'||why==='special'||why==='win')?'cut':'jumbo';M.celeb.src=celebSrc();if(M.celeb.fx==='cut')sfx('cut-in');};
  startCeleb.tm=0;}
{const _sm=startMatch;startMatch=function(){const out=_sm.apply(this,arguments);try{const A=artBIOf(M.pDef.who);if(A&&A.seqDef&&A.seqDef.win)ensureSeq(A,'win');}catch(e){}return out;};}
function drawCelebFx(g,W,H){const ce=M&&M.celeb;if(!ce||!ce.src)return;const a=CLOCK-ce.t0;const city=CITY[S.city]||CITY.seoul;const col=uniMe().c||city.c;
  if(ce.fx==='cut'){if(a>1.5)return;
    // v18.5 연출 보강: 등장 순간 화면 흔들림 · 금색 테두리 띠 · 빛 훑기 · 글자 내려찍기 · 불꽃 · (승리) 색종이
    if(a<.24){const k=(1-a/.24)*1.7;g.translate(Math.sin(a*95)*k,Math.cos(a*71)*k*.6);}
    // 화면 번쩍 → 사선 띠가 오른쪽에서 들어와 머문 뒤 왼쪽으로 빠짐
    if(a<.14){g.fillStyle=`rgba(255,255,255,${(.85*(1-a/.14)).toFixed(3)})`;g.fillRect(0,0,W,H);}
    const top=hudBottomL()+6,bh=Math.min(H*.3,W*.62),sl=bh*.32;const pin=easeO((a-.06)/.16),pout=a>1.26?easeO((a-1.26)/.2):0;const ox=(1-pin)*(W+sl)-pout*(W+sl);
    g.save();g.fillStyle=`rgba(3,6,24,${(.35*Math.min(pin,1-pout)).toFixed(3)})`;g.fillRect(0,0,W,H);
    {const o2=(1-easeO((a-.02)/.13))*(W+sl)-(a>1.2?easeO((a-1.2)/.2):0)*(W+sl);g.save();g.translate(o2,0);g.fillStyle='#ffd23f';const e=sl*3.5/bh;
      g.beginPath();g.moveTo(sl+e,top-3.5);g.lineTo(W+sl+e,top-3.5);g.lineTo(W+sl+e*.3,top-1);g.lineTo(sl+e*.3,top-1);g.closePath();g.fill();
      g.beginPath();g.moveTo(-sl-e*.3,top+bh+1);g.lineTo(W-e*.3,top+bh+1);g.lineTo(W-e,top+bh+3.5);g.lineTo(-sl-e,top+bh+3.5);g.closePath();g.fill();g.restore();}
    g.translate(ox,0);g.beginPath();g.moveTo(sl,top);g.lineTo(W+sl,top);g.lineTo(W,top+bh);g.lineTo(-sl,top+bh);g.closePath();
    g.save();g.clip();const gr=g.createLinearGradient(0,top,W,top+bh);gr.addColorStop(0,'#051766');gr.addColorStop(.55,mixc(col,'#051766',.35));gr.addColorStop(1,col);g.fillStyle=gr;g.fillRect(-sl,top,W+2*sl,bh);
    g.globalAlpha=.35;g.fillStyle='#ffffff';for(let i=0;i<18;i++){const yy=top+((i*37)%100)/100*bh,len=20+(i*13)%30,xx=((i*53+a*420)%(W+80))-40;g.fillRect(W-xx,yy,len,.6+(i%3)*.3);}g.globalAlpha=1;
    const iw=bh*.92,ix=W*.5-iw*.05;celebBlit(g,ce.src,a,ix,top,iw*1.05,bh,1+a*.06);
    const fg=g.createLinearGradient(ix,0,ix+iw*.35,0);fg.addColorStop(0,mixc(col,'#051766',.35));fg.addColorStop(1,'rgba(5,23,102,0)');g.fillStyle=fg;g.fillRect(ix-1,top,iw*.35,bh);
    if(a>.26&&a<.66){const q=(a-.26)/.4,sx=-W*.3+q*(W*1.6);const lg=g.createLinearGradient(sx-22,0,sx+22,0);lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,'rgba(255,255,255,.42)');lg.addColorStop(1,'rgba(255,255,255,0)');g.save();g.transform(1,0,-.32,1,0,0);g.globalCompositeOperation='lighter';g.fillStyle=lg;g.fillRect(sx-22+top*.32,top,44+bh*.32,bh);g.restore();}
    g.restore();
    g.strokeStyle='#ffffff';g.lineWidth=1.4;g.stroke();g.strokeStyle='#05040f';g.lineWidth=.6;g.stroke();
    const tx=10+sl*.4,ttl=ce.why==='win'?'승리!':ce.why==='game'?'게임 획득!':'필살기!';
    if(a>.13){const k=1+(1-easeO((a-.13)/.15))*.9;g.save();g.translate(tx,top+bh*.36);g.scale(k,k);g.globalAlpha=clamp((a-.13)/.06,0,1);txtOut(g,ttl,0,0,Math.round(bh*.19),'#ffd23f','left',LANG==='ko'?FONT_D:FONT_N);g.restore();
      const sp=a-.27;if(sp>0&&sp<.5){g.fillStyle='#fff3b0';for(let i=0;i<12;i++){const an2=i*.524+.3,r=sp*(60+(i*17)%40),z=1.6*(1-sp/.5);g.globalAlpha=1-sp/.5;g.fillRect(tx+bh*.3+Math.cos(an2)*r,top+bh*.28+Math.sin(an2)*r*.55,z,z);}g.globalAlpha=1;}}
    {const k1=easeO((a-.24)/.18),k2=easeO((a-.32)/.18);if(k1>0){g.globalAlpha=k1;txtOut(g,M.pl.name,tx-(1-k1)*26,top+bh*.62,Math.round(bh*.13),'#ffffff');}if(k2>0){g.globalAlpha=k2;txtOut(g,ce.line||'',tx-(1-k2)*26,top+bh*.84,Math.max(6,Math.round(bh*.085)),'#bfe9ff');}g.globalAlpha=1;}
    g.restore();
    if(ce.why==='win'){const cs=['#ffd23f','#ffffff',col,'#ff7a9a','#7ae04a'];for(let i=0;i<46;i++){const sp=38+(i*29)%50,x0=(i*61)%W,yy=((a*sp+(i*37)%H)%(H*.9)),sw=Math.sin(a*5+i)*5;g.fillStyle=cs[i%5];g.globalAlpha=clamp(1.5-a,0,1)*.9;g.save();g.translate(x0+sw,yy);g.rotate(a*6+i);g.fillRect(-1.3,-.7,2.6,1.4);g.restore();}g.globalAlpha=1;}
    return;}
  // 전광판 리플레이 (작은 창 · 2.4초)
  if(a>2.2)return;const ww=Math.round(W*.29),wh=Math.round(ww*1.02),top=hudBottomL()+13;const pin=easeO(a/.22),pout=a>2.1?easeO((a-2.1)/.3):0;const y=top,x=5-(1-pin)*(ww+14)-pout*(ww+14);
  g.save();g.fillStyle='#0b0f22';g.fillRect(x-3,y-3,ww+6,wh+14);g.strokeStyle=col;g.lineWidth=1;g.strokeRect(x-3,y-3,ww+6,wh+14);
  g.save();g.beginPath();g.rect(x,y,ww,wh);g.clip();g.fillStyle=mixc(col,'#051766',.5);g.fillRect(x,y,ww,wh);celebBlit(g,ce.src,a,x,y,ww,wh,1.04+a*.05);
  g.globalAlpha=.16;g.fillStyle='#000';for(let yy=y;yy<y+wh;yy+=1.2)g.fillRect(x,yy,ww,.5);g.globalAlpha=1;
  const vg=g.createRadialGradient(x+ww/2,y+wh/2,wh*.3,x+ww/2,y+wh/2,ww*.7);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=vg;g.fillRect(x,y,ww,wh);g.restore();
    {const sx=x-ww*.4+((a*.9)%1.6)*ww*1.5;const lg=g.createLinearGradient(sx-14,0,sx+14,0);lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,'rgba(255,255,255,.16)');lg.addColorStop(1,'rgba(255,255,255,0)');g.save();g.beginPath();g.rect(x,y,ww,wh);g.clip();g.fillStyle=lg;g.fillRect(sx-14,y,28,wh);g.restore();
      g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=.8;const cl=5;for(const [cx,cy,dx,dy] of [[x+2,y+2,1,1],[x+ww-2,y+2,-1,1],[x+2,y+wh-2,1,-1],[x+ww-2,y+wh-2,-1,-1]]){g.beginPath();g.moveTo(cx+dx*cl,cy);g.lineTo(cx,cy);g.lineTo(cx,cy+dy*cl);g.stroke();}
      if((a*2.2)%1<.6){g.fillStyle='#ff3b4a';g.beginPath();g.arc(x+6,y+6.5,1.5,0,Math.PI*2);g.fill();}txtOut(g,'LIVE',x+9.5,y+8.6,5.5,'#ffffff','left',FONT_N);}
    {const k=1+(1-easeO((a-.2)/.16))*.6;g.save();g.translate(x+ww-3,y+wh-3);g.scale(k,k);g.globalAlpha=clamp((a-.2)/.06,0,1);txtOut(g,ce.why==='combo'?'3구 공격':'나이스',0,0,6.4,'#ffd23f','right',FONT_D);g.restore();}
  g.font=`6px ${FONT_D}`;txtOut(g,M.pl.name,x+ww/2,y+wh+8.5,5.8,'#ffffff','center');g.restore();}
{const _md=matchDraw;matchDraw=function(){_md.apply(this,arguments);if(!M||!M.celeb)return;const g=ctx;g.save();g.setTransform(RES,0,0,RES,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  try{drawCelebFx(g,cv.width/RES,cv.height/RES);}catch(e){diagLog(e,'celeb');}g.restore();};}

// 경기 승리: 정면으로 돌아 방방 뛰던 연출 대신 뒷모습 한 번 점프 + VICTORY 컷인
{const _pt=pointTo;pointTo=function(w){const out=_pt.apply(this,arguments);try{if(M&&M.state==='end'&&M.won&&!(M.celeb&&M.celeb.why==='win')){startCeleb('win');M.celeb.line=M.celeb.line||'승리!';}}catch(e){diagLog(e,'win-celeb');}return out;};}

/* ================= v18 · 완성도 패치 =================
   1) 필살기 밸런스(A안): 충전량 절반 · 사용 후 3점 재충전 잠금 · 열세 보너스 · 상대 에이스도 같은 규칙('에이스 타임')
   2) 트레이닝: 콤보 · 황금 공 · 폭탄 공 · 보너스 깃발 · 등급(S~C) · 최고 기록 · 코치 한마디 + 신규 3종(회전 읽기 · 랠리 버티기 · 스매시 특훈)
   3) 육성: 훈련 등급 누적으로 배우는 '특기' (경기 수치에 직접 반영) */

/* ---------- 1. 필살기 밸런스 ---------- */
const SPB={k:.5,lock:3,trail:1.5,oPoint:16,oLose:6,oShots:3};
const hasPerk=(p,k)=>!!(p&&p.perks&&p.perks.includes(k));
addGauge=function(n){if(!M)return;if(M.gLock>0)return;let k=SPB.k;const d=M.score[1]-M.score[0];if(d>=2)k*=SPB.trail;if(M.games&&M.games[1]>M.games[0])k*=1.15;if(hasPerk(M.pl,'smash'))k*=1.15;
  // 한 점 안에서 찰 수 있는 양에 상한(기본 16 · 열세 24) → 랠리가 길어도 최소 5~6점은 걸림
  const cap=d>=2?24:16;const add=Math.min(n*k,Math.max(0,cap-(M.gPt||0)));M.gPt=(M.gPt||0)+add;M.gauge=Math.min(100,M.gauge+add);};
{const _sm=startMatch;startMatch=function(){const r=_sm.apply(this,arguments);try{if(M){M.gLock=0;M.oG=0;M.oLock=0;M.oFx=0;if(hasPerk(M.pl,'serve'))M.gauge=Math.max(M.gauge,20);}}catch(e){}return r;};}
{const _as=activateSpecial;activateSpecial=function(){const n=M?(M.specials||0):0;const r=_as.apply(this,arguments);if(M&&(M.specials||0)>n)M.gLock=SPB.lock;return r;};}
{const _pt=pointTo;pointTo=function(w,label){if(M){M.gPt=0;if(M.gLock>0)M.gLock--;if(M.oLock>0)M.oLock--;}
    const r=_pt.apply(this,arguments);
    try{if(M&&!M.tut&&!M.over){const before=M.oG||0;if(!(M.oLock>0)&&!(M.oFx>0)){const lead=M.score[0]-M.score[1];M.oG=Math.min(100,before+(w==='o'?SPB.oPoint:SPB.oLose)*(lead>=2?SPB.trail:1));}
      if(before<70&&M.oG>=70&&M.oG<100)addPop(M.pops,'상대 기세 상승!',80,96,'#ff8a5a');
      if(M.oG>=100&&!(M.oFx>0)&&!(M.oLock>0)&&M.state==='point'&&!M.pendingCut)oSpFire(true);}}catch(e){}
    return r;};}
/* 상대 에이스 필살기: 공통 버프 대신 에이스 본인의 기술 두 가지를 번갈아 씀
   n 타구 수 · mul 구속 · e 실수 배율 · win 내 판정 배율 · spin 회전 최대 · hide 회전 표시 가림 · corner 코너 공략 · w 구질 고정 · smash 스매시 고정 */
const OSP={step:{n:3,mul:1.12,e:.3,win:.9},tornado:{n:2,mul:1.05,e:.45,win:.82,spin:1},wall:{n:4,mul:1,e:.08,win:1,w:[['cut',1]]},mega:{n:1,mul:1.3,e:.15,win:.8,smash:1},phantom:{n:2,mul:1.05,e:.45,win:.92,hide:1},
  zone:{n:3,mul:1.08,e:.25,win:.9},counter:{n:2,mul:1.22,e:.2,win:.88},drop:{n:1,mul:.82,e:.15,win:.84,w:[['cut',1]]},curve:{n:2,mul:1.1,e:.4,win:.9,corner:1},flip:{n:2,mul:1.05,e:.45,win:.9,hide:1,spin:1}};
function aceSpecials(a){const st=(a&&STYLES[a.style])?a.style:(M&&M.aprof&&STYLES[M.aprof.style]?M.aprof.style:'all');const main=STYLES[st].sp;const pool=(SP2_POOL[st]||SP2_POOL.all).filter(k=>k!==main);let h=0;for(const c of String(a&&a.name||''))h=(h*31+c.charCodeAt(0))>>>0;return [main,pool[h%pool.length]];}
function oSpFire(cut){const ks=aceSpecials(M.ace);M.oN=(M.oN||0)+1;const k=ks[(M.oN-1)%2];const o=OSP[k]||OSP.step;M.oG=0;M.oSp=k;M.oFx=o.n;M.oLock=SPB.lock+1;M.oSpShow=1;
  const nm=SPECIALS[k].ko;try{sfx('special');mascotEvent(M.oc&&M.oc.k||S.city,1,SPECIALS[k].en+'!',1.6);}catch(e){}
  if(cut){try{M.pendingCut=cutCloseup(M.ace,M.oUni,'special',M.ace.name,'「'+nm+'」!!',false,M.oi);}catch(e){}}}
{const _ar=aiRespond;aiRespond=function(inc){
    if(M&&!M.tut&&M.oG>=100&&!(M.oFx>0)&&!(M.oLock>0))oSpFire(false);
    if(M&&M.oFx>0){const o=OSP[M.oSp]||OSP.step;const ai=M.ai;if(M.oSpShow){M.oSpShow=0;addPop(M.pops,(SPECIALS[M.oSp]?SPECIALS[M.oSp].ko:'ACE TIME')+'!',80,110,'#ff5a6a');if(o.hide)addPop(M.pops,'회전 표시가 가려짐',80,124,'#c08aff');}
      M.ai={...ai,mul:ai.mul*o.mul,e:ai.e*o.e,smart:o.w?0:Math.max(ai.smart,.9)};if(o.corner)M.ai.corner=1;if(o.w)M.ai.w=o.w;if(o.smash)M.ai.smash=1;const ch=inc.chance;if(o.smash)inc.chance=true;
      try{return _ar.apply(this,arguments);}finally{inc.chance=ch;M.ai=ai;M.oFx--;const b=M.ball;if(b&&b.from==='o'&&!b.err){if(o.spin)b.spin.s=1;if(o.hide)b.hide=1;}}}
    return _ar.apply(this,arguments);};}
{const _w=windows;windows=function(){const w=_w.apply(this,arguments);let f=1,g=1;try{if(M.oFx>0){const k=(OSP[M.oSp]||{win:.86}).win;f*=k;g*=k;}const p=M.pl;if(hasPerk(p,'multi'))f*=1.08;if(hasPerk(p,'spin'))g*=1.08;if(hasPerk(p,'foot')&&M.score[1]>M.score[0]){f*=1.06;g*=1.06;}}catch(e){}
    return {perf:w.perf*f,good:w.good*g};};}
{const _su=spUI;spUI=function(){const r=_su.apply(this,arguments);try{const b=$('#btnSp'),ga=$('#gauge');const lk=M&&M.gLock>0&&M.pl.lv>=5;ga.classList.toggle('lock',!!lk);if(lk&&!M.fx){b.disabled=true;b.classList.remove('ready');b.textContent='재충전 '+M.gLock;}
      let og=$('#oGauge');if(!og){og=document.createElement('div');og.id='oGauge';og.innerHTML='<i></i>';og.title='상대 에이스 기세';$('#sprow').appendChild(og);}
      og.hidden=!!M.tut;og.firstChild.style.width=(M.oFx>0?100:(M.oG||0))+'%';og.classList.toggle('on',M.oFx>0);}catch(e){}return r;};}

/* ---------- 2. 트레이닝 ---------- */
Object.assign(TRAINS,{
  spin:{name:'회전 읽기',stat:'men',norm:34,desc:'공 색을 보고 맞는 버튼: 주황=블록 · 파랑=커트 · 연두=드라이브',base:'multi'},
  rally:{name:'랠리 버티기',stat:'sta',norm:48,desc:'점점 빨라지는 공을 45초 동안 받아내기 · 3번 놓치면 종료',base:'multi'},
  smash:{name:'스매시 특훈',stat:'pow',norm:42,desc:'PERFECT 타이밍만 득점(+3) · 빗맞으면 0점',base:'multi'}});
TRAINS.multi.norm=48;TRAINS.foot.norm=26;TRAINS.serve.norm=18;
const TR_COL=['#ff7a4a','#6aaaff','#7ae04a'],TR_ANS=['블록','커트','드라이브'];
const trSub=()=>T&&T.sub||(T&&T.kind);
const trMult=()=>!T?1:T.combo>=10?2:T.combo>=5?1.5:1;
function trCombo(ok,x,y){if(!T)return;if(ok){T.combo=(T.combo||0)+1;T.maxCombo=Math.max(T.maxCombo||0,T.combo);if(T.combo===5||T.combo===10||(T.combo>10&&T.combo%10===0)){addPop(T.pops,T.combo>=10?'FEVER ×2':'COMBO ×1.5',80,150,'#ff9ad0');sfx('combo');}}
  else{if((T.combo||0)>=5)addPop(T.pops,'COMBO BREAK',80,150,'#aab7e3');T.combo=0;}}
{const _st=startTraining;startTraining=function(kind,pid,intensity){const def=TRAINS[kind];const base=def&&def.base||kind;const r=_st.call(this,base,pid,intensity);
    try{if(T){T.sub=kind;T.combo=0;T.maxCombo=0;T.lives=3;T.frac=0;T.goldN=0;$('#hR').textContent=def.name;hint.textContent=def.desc;
      if(kind==='spin'){const bs=ctrl.querySelectorAll('.cbtn.lane');bs.forEach((b,i)=>{b.innerHTML=`${TR_ANS[i]}<small>${['주황 · 상회전','파랑 · 하회전','연두 · 횡회전'][i]}</small>`;b.style.setProperty('box-shadow',`inset 0 -6px 0 ${TR_COL[i]}`);});}}}catch(e){}
    return r;};}
// 다구 계열: 새 공에 종류 부여 · 놓침/폭탄 처리 · 콤보
function trAssign(now){const sub=T.sub,el=now-T.start;for(const b of T.balls){if(b.k)continue;b.k='n';
    if(sub==='spin'){b.sp=irand(0,2);}
    else if(sub==='rally'){b.dur=Math.max(.48,b.dur*(1-el*.008));}
    if(sub==='multi'||sub==='rally'){const r=Math.random();if(r<.1)b.k='gold';else if(el>5&&r<.19)b.k='bomb';}}}
{const _tu=trainUpdate;trainUpdate=function(dt){
    if(!T)return _tu.apply(this,arguments);const now=CLOCK;
    if(T.kind==='multi'&&T.state==='go'){const w=tWin();let missed=0;
      for(let i=T.balls.length-1;i>=0;i--){const b=T.balls[i];if(now>b.t0+b.dur+w.good){if(b.k==='bomb'){T.balls.splice(i,1);}else missed++;}}
      if(missed){trCombo(false);if(T.sub==='rally'){T.lives-=missed;sfx('lose');if(T.lives<=0){T.lives=0;T.end=Math.min(T.end,now);addPop(T.pops,'체력 소진!',80,128,'#ff5a6a');}}}}
    const st0=T.state,sc0=T.score,sh0=T.shots;
    const r=_tu.apply(this,arguments);if(!T)return r;
    if(st0==='ready'&&T.state==='go'&&T.sub==='rally')T.end=T.start+45;
    if(T.kind==='multi'&&T.state==='go')trAssign(now);
    if(T.kind==='foot'&&T.state==='go'&&T.target){const tg=T.target;
      if(T.score>sc0){const fast=tg.t1&&now-tg.t1<1.5;trCombo(true);let add=0;if(tg.gold){add+=2;addPop(T.pops,'BONUS +3',T.p.x,P_BASE-54,'#ffd23f');sfx('perfect');}
        const m=trMult();T.frac+=(T.score-sc0+add)*(m-1);const ex=Math.floor(T.frac);T.frac-=ex;T.score+=add+ex;tg.t1=now;tg.gold=Math.random()<.24;tg.exp=tg.gold?now+2.1:now+3.2;trainHud();}
      else if(tg.exp&&now>tg.exp){if(tg.gold){tg.gold=false;addPop(T.pops,'놓침',tg.x,P_BASE-40,'#aab7e3');}trCombo(false);let nx;do{nx=rand(22,138);}while(Math.abs(nx-T.p.x)<40);tg.x=nx;tg.exp=now+3.2;}
      else if(!tg.exp)tg.exp=now+3.2;}
    if(T.kind==='serve'&&T.shots>sh0){const got=T.score-sc0;if(got>0){trCombo(true);if(T.combo>=2){T.score+=1;addPop(T.pops,'연속 명중 +1',80,150,'#ff9ad0');}}else trCombo(false);trainHud();}
    return r;};}
{const _lt=laneTap;laneTap=function(l){if(!T||T.state!=='go'||T.kind!=='multi')return _lt.apply(this,arguments);
    const w=tWin(),sub=T.sub;let best=null,bd=9;
    if(sub==='spin'){for(const b of T.balls){const d=Math.abs(CLOCK-(b.t0+b.dur));if(d<bd){bd=d;best=b;}}
      if(!best||bd>w.good){return _lt.call(this,l);}
      if(best.sp!==l){T.balls.splice(T.balls.indexOf(best),1);T.p.x=T.p.tx=LANES[best.lane]-6;setAnim(T.p,'bh');addPop(T.pops,'틀림: '+TR_ANS[best.sp],LANES[best.lane],P_BASE-46,'#ff5a6a');sfx('lose');trCombo(false);return;}
      l=best.lane;}
    else{for(const b of T.balls){if(b.lane!==l)continue;const d=Math.abs(CLOCK-(b.t0+b.dur));if(d<bd){bd=d;best=b;}}}
    if(best&&bd<=w.good&&best.k==='bomb'){T.balls.splice(T.balls.indexOf(best),1);T.p.x=T.p.tx=LANES[l]-6;setAnim(T.p,'block');T.score=Math.max(0,T.score-2);addPop(T.pops,'폭탄! -2',LANES[l],P_BASE-46,'#ff5a6a');sfx('lose');trCombo(false);trainHud();return;}
    const sc0=T.score;const r=_lt.call(this,l);const got=T.score-sc0;
    if(got>0){let add=0;
      if(sub==='smash'){if(got>=2){add+=1;setAnim(T.p,'smash');}else{add-=1;addPop(T.pops,'빗맞음',LANES[l],P_BASE-58,'#aab7e3');}}
      if(sub==='spin'){setAnim(T.p,best.sp===0?'block':best.sp===1?'cut':'fh');}
      if(best&&best.k==='gold'){add+=3;addPop(T.pops,'GOLD +3',LANES[l],P_BASE-58,'#ffd23f');}
      if(sub==='smash'&&got<2)trCombo(false);else trCombo(true);
      const m=trMult();T.frac+=(got+add)*(m-1);const ex=Math.floor(Math.max(0,T.frac));T.frac-=ex;T.score=Math.max(0,T.score+add+ex);trainHud();}
    return r;};}
// 화면 덧그림: 공 종류 표시 · 콤보 · 목숨 · 보너스 깃발
{const _td=trainDraw;trainDraw=function(){const r=_td.apply(this,arguments);if(!T)return r;try{const g=ctx,now=CLOCK;g.save();if(TB.cam&&CAM_Z<1)camWorld(g,0);else g.translate(0,Math.round(WOY));
      if(T.kind==='multi')for(const b of T.balls){const p=clamp((now-b.t0)/b.dur,0,1.1),pb=.62;const u=.5+(([.2,.5,.8][b.lane])-.5)*p;let v,h;
        if(p<pb){const q=p/pb;v=O_V+(.75-O_V)*q;h=HIT_H*(1-q)+40*q*(1-q);}else{const q=(p-pb)/(1-pb);v=.75+(P_V-.75)*q;h=HIT_H*q+36*q*(1-q);}
        const x=XU(u,v),y=VY(v)-h*hkOf(v);const rr=2.2+3.2*clamp(v,0,1);let col=null;
        if(T.sub==='spin')col=TR_COL[b.sp|0];else if(b.k==='gold')col='#ffd23f';else if(b.k==='bomb')col='#22161c';
        if(col){g.fillStyle=col;g.globalAlpha=b.k==='bomb'?.95:.85;g.beginPath();g.arc(x,y,rr,0,Math.PI*2);g.fill();g.globalAlpha=1;
          if(b.k==='bomb'){g.strokeStyle='#ff5a6a';g.lineWidth=.8;g.beginPath();g.moveTo(x-rr*.5,y-rr*.5);g.lineTo(x+rr*.5,y+rr*.5);g.moveTo(x+rr*.5,y-rr*.5);g.lineTo(x-rr*.5,y+rr*.5);g.stroke();}
          else{g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=.6;g.beginPath();g.arc(x,y,rr+.6+Math.sin(now*14)*.5,0,Math.PI*2);g.stroke();}}}
      if(T.kind==='foot'&&T.target&&T.target.gold){const x=Math.round(T.target.x),y=P_BASE-30;g.fillStyle='#ffd23f';const s=2+Math.sin(now*10);g.fillRect(x+4-s,y,s*2,1.4);g.fillRect(x+3.4,y-s,1.4,s*2);
        const left=clamp((T.target.exp-now)/2.1,0,1);g.fillStyle='rgba(0,0,10,.5)';g.fillRect(x-6,P_BASE+2,14,2);g.fillStyle='#ffd23f';g.fillRect(x-6,P_BASE+2,14*left,2);}
      g.restore();
      // HUD (화면 고정)
      if(T.state==='go'){if((T.combo||0)>=2)strokeText(g,'COMBO '+T.combo+(trMult()>1?'  ×'+trMult():''),80,34,trMult()>1?11:9,trMult()>=2?'#ff9ad0':'#ffd23f',{font:FONT_N,sw:2.5});
        if(T.sub==='rally'){for(let i=0;i<3;i++){g.fillStyle=i<T.lives?'#ff5a6a':'rgba(255,255,255,.25)';g.fillRect(8+i*9,30,6,6);}}}}catch(e){}
    return r;};}
// 결과: 등급 · 최고 기록 · 코치 한마디 · 등급 보너스 · 특기
const TR_GRADE=[['S',1.25,.3,'#ffd23f'],['A',.95,.15,'#7ae04a'],['B',.6,0,'#4cc3ee'],['C',0,0,'#aab7e3']];
const PERKS={multi:['정밀 타격','PERFECT 판정 구간 +8%'],spin:['회전 감각','GOOD 판정 구간 +8%'],rally:['강철 체력','훈련 컨디션 소모 -30%'],smash:['한 방','필살기 게이지 충전 +15%'],serve:['서브 장인','경기 시작 시 필살기 게이지 20'],foot:['끈질긴 수비','지고 있을 때 판정 구간 +6%']};
const PERK_NEED=3;
const TR_SAY={S:['완벽해. 이 감각을 경기에서도 그대로!','오늘 훈련은 교본에 실어도 되겠어.'],A:['좋아, 확실히 늘고 있어.','이 흐름이면 곧 한 단계 올라간다.'],B:['나쁘지 않아. 집중이 끊기는 구간만 줄이자.','기본은 됐어. 타이밍을 조금 더 기다려 봐.'],C:['몸이 무거워 보이는군. 컨디션부터 챙기자.','괜찮아, 안 되는 날도 있지. 다음엔 강도를 낮춰 보자.']};
let TR_FIN=null;
{const _ft=finishTraining;finishTraining=function(){const t=T;if(!t)return _ft.apply(this,arguments);const kind=t.sub||t.kind,def=TRAINS[kind],pl=t.pl;const ratio=t.score/def.norm;const G=TR_GRADE.find(x=>ratio>=x[1]);
    S.trainRec=S.trainRec||{};const best=S.trainRec[kind]||0;const isNew=t.score>best;if(isNew)S.trainRec[kind]=t.score;
    const cond0=pl.cond;TR_FIN={t,kind,def,pl,G,best,isNew,before:pl.stats[def.stat],cond0};t.kind=kind;
    try{return _ft.apply(this,arguments);}finally{TR_FIN=null;}};}
{const _sh=showModal;showModal=function(html,bind,opt){const F=TR_FIN;if(F&&typeof html==='string'&&html.includes('TRAINING RESULT')){TR_FIN=null;try{const {pl,def,G,kind,t}=F;let extra='';
      const delta=pl.stats[def.stat]-F.before;let bonus=0;if(G[2]>0&&delta>0){const b0=pl.stats[def.stat];addStat(pl,def.stat,Math.max(.1,delta*G[2]));bonus=r1(pl.stats[def.stat]-b0);}
      if(hasPerk(pl,'rally')){const lost=F.cond0-pl.cond;if(lost>0)pl.cond=Math.min(100,pl.cond+Math.round(lost*.3));}
      pl.tp=pl.tp||{};pl.perks=pl.perks||[];let learned='';
      if((G[0]==='S'||G[0]==='A')&&PERKS[kind]&&!pl.perks.includes(kind)){pl.tp[kind]=(pl.tp[kind]||0)+(G[0]==='S'?2:1);if(pl.tp[kind]>=PERK_NEED){pl.perks.push(kind);learned=`<div class="lvup">★ 특기 습득: <b>${PERKS[kind][0]}</b>: ${PERKS[kind][1]}</div>`;}}
      const prog=PERKS[kind]?(pl.perks.includes(kind)?`<span class="pill gold">특기 ${PERKS[kind][0]}</span>`:`<span class="pill mut">특기 '${PERKS[kind][0]}' ${Math.min(PERK_NEED,pl.tp[kind]||0)}/${PERK_NEED}</span>`):'';
      extra=`<div class="trgrade"><b class="trg" style="--gc:${G[3]}">${G[0]}</b><div class="col g4"><div class="row wrap" style="gap:4px">${F.isNew?'<span class="pill hot">NEW RECORD</span>':`<span class="pill mut">최고 ${F.best}점</span>`}${(t.maxCombo||0)>=5?`<span class="pill sky">최대 콤보 ${t.maxCombo}</span>`:''}${bonus>0?`<span class="pill good">등급 보너스 +${bonus.toFixed(1)}</span>`:''}${prog}</div>
        <div class="small">코치: "${pick(TR_SAY[G[0]])}"</div></div></div>${learned}`;
      html=html.replace('<span class="lbl">TRAINING RESULT</span>','<span class="lbl">TRAINING RESULT</span>'+extra);save();if(learned)setTimeout(()=>{try{sfx('lvup');}catch(e){}},300);}catch(e){}}
    return _sh.call(this,html,bind,opt);};}
// 선수단 화면에 특기 표시
{const _rs=renderSquad;renderSquad=function(){const r=_rs.apply(this,arguments);try{for(const p of S.players){if(!p.perks||!p.perks.length)continue;const b=document.querySelector(`#scr-squad [data-card-open="${p.id}"]`);const box=b&&b.closest('.box');if(!box)continue;
      const d=document.createElement('div');d.className='row wrap perkrow';d.innerHTML='<span class="tiny muted">특기</span>'+p.perks.map(k=>`<span class="pill gold" title="${PERKS[k]?PERKS[k][1]:''}">${PERKS[k]?PERKS[k][0]:k}</span>`).join('');box.appendChild(d);}}catch(e){}return r;};}

/* ---------- 4. 육성 · 경영 (v18.1) ---------- */
// 성장 유형: 선수마다 고정 (조숙형 · 대기만성형 · 꾸준형) → 훈련 성장에 반영
const GROW={early:['조숙형','20세까지 훈련 성장 +25% · 26세부터 -20%'],late:['대기만성형','20세까지 -10% · 24세부터 +25%'],steady:['꾸준형','나이와 관계없이 성장 +8%']};
function growOf(p){if(!p.grow){const h=hashS(String(p.name)+'|'+(p.id|0))%10;p.grow=h<3?'early':h<6?'late':'steady';}return p.grow;}
function growAge(p){const g=growOf(p);return g==='early'?(p.age<=20?1.25:p.age>=26?.8:1):g==='late'?(p.age<=20?.9:p.age>=24?1.25:1):1.08;}
// 기세(폼): -2 슬럼프 ~ +2 절정 · 매주 사기 · 컨디션 · 출전에 따라 움직임 → 경기 판정 구간과 훈련 성장에 반영
const FORM_KO={'-2':['슬럼프','#ff5a6a','▼▼'],'-1':['부진','#ff9a6a','▼'],'0':['보통','#aab7e3','●'],'1':['호조','#7ae04a','▲'],'2':['절정','#ffd23f','▲▲']};
const formOf=p=>clamp(p.form|0,-2,2);
function formWeekly(){const out=[];for(const p of S.players){const f0=formOf(p);let tgt=(p.morale-50)/25+(p.cond-60)/45;if(p.inj>0)tgt-=1;if(S.week-(p.lastPlayed||0)>3)tgt-=.5;tgt=clamp(Math.round(tgt+rand(-.6,.6)),-2,2);
    let f=f0;if(tgt!==f0&&Math.random()<.6)f+=Math.sign(tgt-f0);const r=Math.random();if(r<.06)f--;else if(r>.94)f++;p.form=clamp(f,-2,2);if(p.form!==f0)out.push([p,f0,p.form]);}return out;}
{const _gm=growMul;growMul=function(stat){let m=_gm.apply(this,arguments);try{const p=TR_FIN&&TR_FIN.pl||(typeof M!=='undefined'&&M&&mode==='match'&&M.pl)||null;if(p){m*=1+formOf(p)*.06;if(TR_FIN)m*=growAge(p);}}catch(e){}return m;};}
{const _w2=windows;windows=function(){const w=_w2.apply(this,arguments);try{const f=1+formOf(M.pl)*.03;return {perf:w.perf*f,good:w.good*f};}catch(e){return w;}};}
// 주간 보고 + 추가 이벤트(면담 · 도발 · 팬 미팅 · 특훈)
let V18_EV=false,V18_SNAP=null;
{const _te=triggerEvent;triggerEvent=function(){V18_EV=true;return _te.apply(this,arguments);};}
function v18Report(changes,snap,done){const dB=S.budget-snap.budget,dF=S.fans-snap.fans;const need=S.players.filter(p=>p.cond<50||p.inj>0);const hot=S.players.filter(p=>formOf(p)>=1),cold=S.players.filter(p=>formOf(p)<=-1);
  const row=p=>{const F=FORM_KO[formOf(p)];return `<div class="row sb wkrow"><span><b>${esc(p.name)}</b> <small class="muted">${GROW[growOf(p)][0]}</small></span><span><span class="pill" style="color:${F[1]};border-color:${F[1]}">${F[2]} ${F[0]}</span> <small class="muted">컨디션 ${p.cond} · 사기 ${p.morale}</small></span></div>`;};
  const tip=need.length?`${need.map(p=>p.name).join(', ')}: 휴식 또는 약한 강도의 훈련을 권함.`:cold.length?`${cold[0].name}의 기세가 떨어져 있음. 면담이나 출전 기회로 사기를 올려 볼 것.`:hot.length?`${hot[0].name}의 기세가 좋음. 이번 주 경기에 내보내기 좋은 시점.`:'선수단 상태 양호. 강한 훈련으로 밀어붙여도 됨.';
  showModal(`<span class="lbl">WEEKLY REPORT · WEEK ${S.week}</span><h2 class="h">주간 보고</h2>
    <div class="kpis3"><div><small>지난주 손익</small><b class="${dB>=0?'pos':'neg'}">${dB>=0?'+':''}${dB}만</b></div><div><small>보유 자금</small><b>${S.budget}만</b></div><div><small>팬</small><b class="${dF>=0?'pos':'neg'}">${dF>=0?'+':''}${dF}</b></div></div>
    <div class="box" style="padding:8px">${S.players.map(row).join('')}</div>
    ${changes.length?`<div class="tiny muted">기세 변화: ${changes.map(([p,a,b])=>`${esc(p.name)} ${FORM_KO[a][0]}→${FORM_KO[b][0]}`).join(' · ')}</div>`:''}
    <div class="notice">코치: ${esc(tip)}</div><button class="btn block" data-close>확인</button>`,null,{onClose:()=>{done&&done();}});}
function v18Event(next){const ps=S.players.filter(p=>!p.inj);if(!ps.length){next&&next();return;}const pool=[];const slump=ps.find(p=>formOf(p)<0)||null;const star=[...ps].sort((a,b)=>ovr(b)-ovr(a))[0];const young=ps.find(p=>p.age<=19)||pick(ps);
  if(slump)pool.push({t:'선수 면담',d:`${slump.name} 선수가 요즘 뜻대로 안 풀린다며 면담을 청함.`,o:[['끝까지 믿는다고 말한다 (기세 +1 · 사기 +8)',()=>{slump.form=clamp(formOf(slump)+1,-2,2);slump.morale=clamp(slump.morale+8,0,100);}],['따끔하게 지적한다 (멘탈 +0.2 · 사기 -6)',()=>{addStat(slump,'men',.2);slump.morale=clamp(slump.morale-6,0,100);}],['이번 주는 쉬게 한다 (컨디션 +30 · 훈련 1회 차감)',()=>{slump.cond=Math.min(100,slump.cond+30);S.trainLeft=Math.max(0,S.trainLeft-1);}]]});
  pool.push({t:'라이벌의 도발',d:`다음 상대 에이스가 인터뷰에서 "${star.name}? 5분이면 충분하지"라고 말함.`,o:[['맞받아친다 (팬 +25 · 사기 +6 · 지면 신임 부담)',()=>{S.fans+=25;star.morale=clamp(star.morale+6,0,100);S.fanMood=clamp(S.fanMood+2,0,100);}],['경기로 답하겠다 (멘탈 +0.2 · 기세 +1)',()=>{addStat(star,'men',.2);star.form=clamp(formOf(star)+1,-2,2);}]]});
  pool.push({t:'팬 미팅 요청',d:'팬클럽에서 주말 팬 미팅을 열어 달라고 요청함.',o:[['전원 참석 (팬 +40 · 전원 컨디션 -8)',()=>{S.fans+=40;S.players.forEach(p=>p.cond=Math.max(10,p.cond-8));}],[`${star.name}만 보낸다 (팬 +20 · 사기 +4)`,()=>{S.fans+=20;star.morale=clamp(star.morale+4,0,100);star.cond=Math.max(10,star.cond-8);}],['훈련에 집중한다 (팬 만족도 -2 · 전원 EXP +10)',()=>{S.fanMood=clamp(S.fanMood-2,0,100);S.players.forEach(p=>gainExp(p,10));}]]});
  pool.push({t:'새벽 특훈 요청',d:`${young.name} 선수가 새벽 개인 특훈을 하게 해 달라고 함.`,o:[['허락한다 (가장 낮은 능력 +0.3 · 컨디션 -15)',()=>{const k=Object.entries(young.stats).sort((a,b)=>a[1]-b[1])[0][0];addStat(young,k,.3);young.cond=Math.max(10,young.cond-15);}],['코치를 붙여 준다 (-15만 · 능력 +0.3 · 컨디션 -5)',()=>{money('other',-15,'특훈 수당');const k=Object.entries(young.stats).sort((a,b)=>a[1]-b[1])[0][0];addStat(young,k,.3);young.cond=Math.max(10,young.cond-5);}],['말린다 (컨디션 +10 · 사기 -3)',()=>{young.cond=Math.min(100,young.cond+10);young.morale=clamp(young.morale-3,0,100);}]]});
  pool.push({t:'유소년 탁구 교실',d:`${CITY[S.city].ko} 교육청에서 초등학생 탁구 교실 강사를 부탁함.`,o:[['구단 행사로 연다 (+25만 · 팬 +15)',()=>{money('other',25,'탁구 교실 수익');S.fans+=15;}],['무료로 봉사한다 (명성 +1 · 팬 만족도 +4)',()=>{S.fame=(S.fame||0)+1;S.fanMood=clamp(S.fanMood+4,0,100);}]]});
  const ev=pick(pool);showModal(`<span class="lbl">CLUB STORY · WEEK ${S.week}</span><div class="ev-card"><h2 class="h">${esc(ev.t)}</h2><p style="margin:0">${esc(ev.d)}</p></div>
    ${ev.o.map((o,i)=>`<button class="btn ${i?'ghost ':''}block" data-ev="${i}">${esc(o[0])}</button>`).join('')}`,()=>{mbox.querySelectorAll('[data-ev]').forEach(b=>b.onclick=()=>{try{ev.o[+b.dataset.ev][1]();}catch(e){}sfx('coin');save();closeModal();});},{closable:false,onClose:()=>{renderAll();next&&next();}});}
{const _aw=advanceWeek;advanceWeek=function(next){const w0=S.week,s0=S.season;const snap=S.wkSnap||{budget:S.budget,fans:S.fans};V18_EV=false;
    return _aw.call(this,()=>{try{if(!S||S.over||S.season!==s0||S.week===w0){next&&next();return;}const changes=formWeekly();S.wkSnap={budget:S.budget,fans:S.fans};save();
        const after=()=>{if(!V18_EV&&Math.random()<.5)v18Event(next);else next&&next();};v18Report(changes,snap,after);}catch(e){next&&next();}});};}
// 시즌 시상식 (우리 구단): MVP · 성장왕 · 훈련왕
{const _se=seasonEnd;seasonEnd=function(){const self=this,args=arguments;try{const ps=S.players;if(ps.length&&!S._awarded){S._awarded=true;
      const gain=p=>p.base?sum(Object.values(p.stats))-sum(Object.values(p.base)):0;
      const mvp=[...ps].sort((a,b)=>(b.sw||0)-(a.sw||0)||ovr(b)-ovr(a))[0],gr=[...ps].sort((a,b)=>gain(b)-gain(a))[0],tr=[...ps].sort((a,b)=>((b.perks||[]).length-(a.perks||[]).length)||sum(Object.values(b.tp||{}))-sum(Object.values(a.tp||{})))[0];
      mvp.morale=clamp(mvp.morale+10,0,100);S.fans+=30;addStat(gr,'men',.2);
      const card=(ttl,p,sub)=>`<div class="awd"><span class="lbl">${ttl}</span>${pfHTML(p,uniMe(),'win','lg')}<b>${esc(p.name)}</b><small class="muted">${sub}</small></div>`;
      showModal(`<span class="lbl">SEASON ${S.season} AWARDS</span><h2 class="h">구단 시상식</h2><div class="awds">${card('MVP',mvp,`${mvp.sw||0}승 ${mvp.sl||0}패`)}${card('성장왕',gr,`능력 합계 +${gain(gr).toFixed(1)}`)}${card('훈련왕',tr,`특기 ${(tr.perks||[]).length}개`)}</div>
        <div class="notice">MVP 사기 +10 · 팬 +30 · 성장왕 멘탈 +0.2</div><button class="btn block" data-close>시즌 결산 보기</button>`,null,{onClose:()=>{S._awarded=false;_se.apply(self,args);}});try{sfx('win');}catch(e){}return;}}catch(e){}
    S._awarded=false;return _se.apply(self,args);};}
// 선수단 화면: 성장 유형 · 기세 표시
{const _rs2=renderSquad;renderSquad=function(){const r=_rs2.apply(this,arguments);try{for(const p of S.players){const b=document.querySelector(`#scr-squad [data-card-open="${p.id}"]`);const box=b&&b.closest('.box');if(!box)continue;const F=FORM_KO[formOf(p)];
      const d=document.createElement('div');d.className='row wrap perkrow';d.innerHTML=`<span class="pill" style="color:${F[1]};border-color:${F[1]}" title="경기 판정 구간과 성장에 반영">기세 ${F[2]} ${F[0]}</span><span class="pill mut" title="${GROW[growOf(p)][1]}">${GROW[growOf(p)][0]}</span>`;box.appendChild(d);}}catch(e){}return r;};}

/* ================= v19 · 생성 선수 도트 통일 =================
   생성 선수(연습생 · 영입 · 상대 일반 선수)는 경기 · 초상 · 카드를 모두 도트로 그림.
   경기 화면: 등신을 키운 리그를 화면 해상도의 절반으로 굽고 2배 점으로 찍음 (동작마다 자세를 새로 그림)
   · 중간 프레임을 넣어 동작을 촘촘하게 · 구운 프레임은 내용 부분만 잘라 보관 · 다음 경기에서 재사용 */
const RIG_TALL={
  std:{L:54,T:30,sh:12.5,wa:9.5,hip:5.2,ua:16,fa:15,arm:3.9,leg:5.2,head:.9},
  slim:{L:57,T:31,sh:11.5,wa:8.5,hip:4.8,ua:17,fa:16,arm:3.5,leg:4.8,head:.9},
  muscle:{L:54,T:31,sh:16,wa:10.5,hip:5.8,ua:16,fa:15,arm:5.6,leg:6.2,head:.88},
  big:{L:48,T:34,sh:17,wa:16,hip:7.4,ua:15,fa:14,arm:6.2,leg:7.4,head:.86,belly:4.5},
  kid:{L:41,T:25,sh:10,wa:8,hip:4.4,ua:13,fa:12,arm:3.3,leg:4.4,head:1.04},
  elder:{L:50,T:29,sh:11.5,wa:10,hip:5,ua:15.5,fa:14.5,arm:3.4,leg:4.6,head:.92,stoop:3},
};
const DOT={on:true,frac:.5,cache:new Map(),bytes:0,cap:150e6,q:[],qs:new Set(),tm:0,defs:new WeakMap(),stat:{n:0,ms:0}};
const dotStand=B=>B.L+B.T+5+18.5*B.head;
function dotOn(def,view,size){if(!DOT.on||!def||def.fan||!(size==='near'||size==='far')||typeof actorH!=='function')return false;
  if(typeof pupOn==='function'&&pupOn(def,view))return false;if(def.who&&typeof ART!=='undefined'&&ART.map.has(def.who+'|sheet'))return false;return true;}
function dotDef(def){let d=DOT.defs.get(def);if(d&&d._k===def.key)return d;const b=def.look.body;d={...def,body:RIG_TALL[b]||RIG_TALL.std,key:def.key+'|T',_k:def.key};DOT.defs.set(def,d);return d;}
// 굽는 크기: 화면에 그릴 키(기기 픽셀)의 절반 · 8px 단위로 묶어 변형 수를 줄임
function dotSizeT(tgt,body){const B=RIG_TALL[body]||RIG_TALL.std;tgt=Math.max(40,Math.round(tgt/8)*8);const k='d'+tgt+body;
  if(!PXR_SZ[k]){const zs=tgt/dotStand(B);const bs=BODY_SCALE[body]||1;const w=Math.ceil(tgt*1.5/2)*2,h=Math.ceil(tgt*1.42/2)*2+10;PXR_SZ[k]={s:zs/bs,w,h,fy:h-6,tiny:zs<1.25,sp:zs>=1.5,tgt};}
  return k;}
function dotSize(size,body){return dotSizeT(actorH(size,body)*RES*DOT.frac,body);}
/* ----- 프레임 목록: 키 자세 사이를 0.075초 간격으로 나눔 ----- */
const DOT_FR=new Map();
function dotFrames(name){let L=DOT_FR.get(name);if(L)return L;const A=RIG_ANIM[name]||RIG_ANIM.idle;const K=A.k;L=[];
  const slow=name==='idle'||name==='lose'||name==='bow'||name.startsWith('sh_');const STEP=slow?.17:.075;
  for(let i=0;i<K.length-1;i++){const [t0,a]=K[i],[t1,b]=K[i+1];const dt=t1-t0;const n=clamp(Math.round(dt/STEP),1,5);
    for(let q=0;q<n;q++){const f=q/n;L.push({t0:t0+dt*f,t1:t0+dt*(q+1)/n,pose:q?lerpPose(a,b,f):a,flags:q?{}:a});}}
  if(!A.loop){const [tl,last]=K[K.length-1];L.push({t0:tl,t1:tl+.08,pose:last,flags:last});}
  let acc=0;for(const f of L){const d=(f.t1-f.t0)*(f.flags&&f.flags.hit?1.5:1);f.a=acc;acc+=d;f.b=acc;}L.dur=acc;L.loop=!!A.loop;
  for(let i=1;i<L.length;i++){const p=L[i-1].pose,q=L[i].pose;if(p.R&&q.R&&Math.hypot(q.R[2]-p.R[2],q.R[3]-p.R[3])>7)L[i].smear=p;}
  DOT_FR.set(name,L);return L;}
function dotFrameAt(name,t,tm=1){const L=dotFrames(name);let x=t/tm;if(L.loop)x=x%L.dur;else if(x>=L.dur)return -1;for(let i=0;i<L.length;i++)if(x<L[i].b)return i;return L.length-1;}
/* ----- 굽기 · 보관 ----- */
const dotKey=(d,view,sk,an,i,bl)=>d.key+'|'+view+sk+an+'|'+i+(bl?'b':'');
function dotCrop(r,z){ // 내용이 있는 부분만 잘라 보관 (메모리 절약)
  try{const g=r.img.getContext('2d',{willReadFrequently:true});const W=r.w,H=r.h;const a=new Uint32Array(g.getImageData(0,0,W,H).data.buffer);let x0=W,y0=H,x1=-1,y1=-1;
    for(let y=0;y<H;y++){const o=y*W;for(let x=0;x<W;x++)if(a[o+x]>>>24){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}
    if(x1<0)return {...r,ox:0,oy:0,cw:1,ch:1};
    const cw=x1-x0+1,ch=y1-y0+1;const [c,cg]=cvs(cw,ch);cg.drawImage(r.img,x0,y0,cw,ch,0,0,cw,ch);return {img:c,w:W,h:H,fy:r.fy,ox:x0,oy:y0,cw,ch,lh:r.lh,rh:r.rh,px:1,tgt:z.tgt};}catch(e){return {...r,ox:0,oy:0,cw:r.w,ch:r.h,tgt:z.tgt};}}
function dotMake(d,view,sk,an,i,bl){const k=dotKey(d,view,sk,an,i,bl);let r=DOT.cache.get(k);if(r){DOT.cache.delete(k);DOT.cache.set(k,r);return r;}
  const L=dotFrames(an);const f=L[clamp(i,0,L.length-1)];const t0=performance.now();
  r=dotCrop(typeof aniBake==='function'?aniBake(d,view,sk,f.pose,bl):pxRigBake(d,view,sk,f.pose,{prev:f.smear,smear:STYLE_COL[d.style]?mixc(STYLE_COL[d.style],'#ffffff',.5):'#ffffff',blink:bl}),PXR_SZ[sk]);
  DOT.stat.n++;DOT.stat.ms+=performance.now()-t0;r.bytes=r.cw*r.ch*4;DOT.cache.set(k,r);DOT.bytes+=r.bytes;
  if(DOT.bytes>DOT.cap){for(const [kk,v] of DOT.cache){if(DOT.bytes<DOT.cap*.75)break;DOT.cache.delete(kk);DOT.bytes-=v.bytes;}}
  return r;}
function dotGet(d,view,sk,an,i,bl){return DOT.cache.get(dotKey(d,view,sk,an,i,bl));}
function dotQueue(d,view,sk,an,i,bl,front){const k=dotKey(d,view,sk,an,i,bl);if(DOT.cache.has(k)||DOT.qs.has(k))return;DOT.qs.add(k);const it=[d,view,sk,an,i,bl,k];if(front)DOT.q.unshift(it);else DOT.q.push(it);if(!DOT.tm)DOT.tm=setTimeout(dotPump,4);}
function dotPump(){DOT.tm=0;const t0=performance.now();let n=0;
  // 랠리 중에는 한 번에 한 장만 (조작 타이밍 보호) · 그 외에는 한 번에 24ms까지
  const busy=typeof mode!=='undefined'&&mode==='match'&&typeof M!=='undefined'&&M&&M.state==='rally';
  while(DOT.q.length&&(n===0||(!busy&&performance.now()-t0<24))){const [d,v,s,a,i,bl,k]=DOT.q.shift();DOT.qs.delete(k);try{dotMake(d,v,s,a,i,bl);}catch(e){try{diagLog(e,'dot-bake');}catch(_){}}n++;}
  if(DOT.q.length)DOT.tm=setTimeout(dotPump,busy?40:10);}
function dotWarm(def,view,size,anims){const d=dotDef(def),sk=dotSize(size,def.look.body);for(const a of anims){if(!RIG_ANIM[a])continue;const L=dotFrames(a);for(let i=0;i<L.length;i++)dotQueue(d,view,sk,a,i,false);}}
/* ----- 그리기 ----- */
function drawDotActor(g,ch,def,view,size,foot,dx,anim,fi){
  let an=anim||ch.anim||'idle';if(!RIG_ANIM[an])an='idle';const body=def.look.body;const tm=TEMPO_ANIMS.has(an)?(BODY_TEMPO[body]||1):1;
  let t=fi!=null?fi/RFPS:(CLOCK-(ch.at||0));let idx=dotFrameAt(an,t,tm);
  if(idx<0){if(!anim){ch.anim=ch.moving?'run':'idle';ch.at=CLOCK;}an=anim||ch.anim;if(!RIG_ANIM[an])an='idle';t=0;idx=0;}
  const d=dotDef(def),sk=dotSize(size,body);const bl=view==='front'&&an==='idle'&&((CLOCK*.7+(def.key.length%7))%4.2)<.16;
  let sp=(bl&&dotGet(d,view,sk,an,idx,true))||dotGet(d,view,sk,an,idx,false);
  if(!sp){dotQueue(d,view,sk,an,idx,false,true);
    // 아직 굽지 못한 프레임: 같은 동작의 가까운 프레임 → 대기 자세 → 그 자리에서 한 장 굽기
    const L=dotFrames(an);for(let k=1;k<L.length&&!sp;k++)sp=dotGet(d,view,sk,an,idx-k,false)||dotGet(d,view,sk,an,idx+k,false);
    if(!sp)sp=dotGet(d,view,sk,'idle',0,false)||dotMake(d,view,sk,'idle',0,false);}
  else if(bl&&!dotGet(d,view,sk,an,idx,true))dotQueue(d,view,sk,an,idx,true);
  const H=actorH(size,body);const ds=H/sp.tgt;const x=Math.round((ch.x+dx)/ds)*ds;
  if(ch._pa!==an||ch._pi!==idx){const fr=dotFrames(an)[idx];const fl=fr&&fr.flags||{};const heavy=body==='big'||body==='muscle';
    if(fl.stomp||(fl.land&&heavy))pxrFxAdd(x,foot,'stomp',STYLE_COL[def.style]||'#ffd23f',heavy,ch);else if(fl.land)pxrFxAdd(x,foot,'land','#ffffff',false,ch);
    if(fl.step&&heavy)pxrFxAdd(x,foot,'dust',null,heavy,ch);}
  ch._pa=an;ch._pi=idx;
  const P0=dotFrames(an)[idx].pose;actorShadow(g,x,foot,H,body,clamp((P0.j||0)/12,0,1));
  pxrFxDraw(g,ch);
  const X=x-sp.w/2*ds,Y=foot-sp.fy*ds;const sm=g.imageSmoothingEnabled;g.imageSmoothingEnabled=false;
  g.drawImage(sp.img,X+sp.ox*ds,Y+sp.oy*ds,sp.cw*ds,sp.ch*ds);g.imageSmoothingEnabled=sm;
  return {img:sp.img,w:sp.w,h:sp.h,fy:sp.fy,px:1,dot:1,_x:X,_y:Y,lh:[sp.lh[0]*ds*2,sp.lh[1]*ds*2],rh:[sp.rh[0]*ds*2,sp.rh[1]*ds*2]};}
{const _dra=drawRigActor;drawRigActor=function(g,ch,def,view,size,foot,dx=0,anim=null,fi=null){
    if(dotOn(def,view,size)){try{return drawDotActor(g,ch,def,view,size,foot,dx,anim,fi);}catch(e){try{diagLog(e,'dot-draw');}catch(_){}}}
    return _dra.call(this,g,ch,def,view,size,foot,dx,anim,fi);};}
{const _pw=prewarmRig;prewarmRig=function(list){const rest=[];for(const it of list){const [d,v,s,a]=it;if(dotOn(d,v,s)){if(a==='idle'){try{dotMake(dotDef(d),v,dotSize(s,d.look.body),'idle',0,false);}catch(e){}}dotWarm(d,v,s,[a]);}else rest.push(it);}
    if(rest.length)return _pw.call(this,rest);};}

// 화면 밖(편집 화면 미리보기 등)에서 원하는 키로 한 프레임 그리기 · 굽지 못한 프레임은 가까운 프레임으로 대신함
function dotDrawAt(g,def,view,an,t,x,foot,Hpx){if(!RIG_ANIM[an])an='idle';const body=def.look.body;const tm=TEMPO_ANIMS.has(an)?(BODY_TEMPO[body]||1):1;let idx=dotFrameAt(an,t,tm);if(idx<0){an='idle';idx=0;}
  const d=dotDef(def),sk=dotSizeT(Hpx*(PUP_BODY[body]||1)/2,body);let sp=dotGet(d,view,sk,an,idx,false);
  if(!sp){dotQueue(d,view,sk,an,idx,false,true);const L=dotFrames(an);for(let k=1;k<L.length&&!sp;k++)sp=dotGet(d,view,sk,an,idx-k,false)||dotGet(d,view,sk,an,idx+k,false);if(!sp)sp=dotGet(d,view,sk,'idle',0,false)||dotMake(d,view,sk,'idle',0,false);}
  const ds=2;const sm=g.imageSmoothingEnabled;g.imageSmoothingEnabled=false;g.drawImage(sp.img,Math.round(x-sp.w/2*ds+sp.ox*ds),Math.round(foot-sp.fy*ds+sp.oy*ds),sp.cw*ds,sp.ch*ds);g.imageSmoothingEnabled=sm;}
/* ----- 초상: 카드 · 경기와 같은 도트 얼굴 엔진으로 그림 (얼굴 꾸미기가 어디서나 똑같이 보임) ----- */
const DOT_POR=new Map();
function dotPortrait(look,uni,expr='normal',N=64){const key=JSON.stringify([look,uni,expr,N]);let c=DOT_POR.get(key);if(c)return c;
  const k=1.05*N/64;const P=new PXL(N,N,false,k,{ox:N*.53,oy:N*.85,ss:3});const C=pxCtx(P,{look,uni});const B=C.B,hs=B.hs;const Nk=[0,0];
  const SF=[Nk[0]-B.sh*.86,Nk[1]+3+B.trap*.25],SN=[Nk[0]+B.sh*1.02,Nk[1]+4+B.trap*.25];
  const H={x:Nk[0]-2,y:Nk[1]-B.nl-21*hs,s:hs,rot:-.05,ex:PXR_EX[expr]||expr||'normal',sway:0,mask:false,shadesOn:false};
  pxHeadBack(P,C,H);pxTorso(P,C,Nk,SF,SN,{bot:(N-N*.85)/k+8});pxHeadFront(P,C,H);
  P.resolve().shadeTones({x:-.6,y:-.8}).compose();c=P.toCanvas();DOT_POR.set(key,c);if(DOT_POR.size>260){const it=DOT_POR.keys();for(let n=0;n<60;n++)DOT_POR.delete(it.next().value);}return c;}
{const _pp=pixPortrait;pixPortrait=function(look,uni,expr='normal',N=64,vs=false){try{return dotPortrait(look,uni,expr,N);}catch(e){try{diagLog(e,'dot-por');}catch(_){}return _pp.apply(this,arguments);}};}
/* ----- 생성 선수 외형 보정: 이름과 머리 모양을 맞추고 얼굴 요소 · 등번호를 채움 ----- */
const DOT_HF=['pony','bob','twin','long','bun','wave'],DOT_HM=['sports','spiky','bowl','buzz','mohawk','side','under','perm'];
function dotLookFill(p){const L=p&&p.look;if(!L||L._v19||p.ace)return;let sx=L.sex;try{sx=sx||(typeof nameSex==='function'&&nameSex(p.name))||null;}catch(e){}
  if(sx==='m'&&DOT_HF.includes(L.hair))L.hair=pick(DOT_HM);if(sx==='f'&&!DOT_HF.includes(L.hair)&&L.hair!=='perm')L.hair=pick(DOT_HF);
  if(!L.face)L.face=pick(['std','std','round','sharp','square']);if(!L.browS)L.browS=pick(['std','std','up','down','flat','arch']);if(L.browT==null)L.browT=irand(0,2);if(L.mouth==null)L.mouth=pick(['','','smile','pout']);
  if(!L.num)L.num=irand(2,99);if(L.shoeC==null)L.shoeC=Math.random()<.5?0:irand(1,SHOE_C.length-1);L._v19=1;}
{const _gp=genPlayer;genPlayer=function(){const p=_gp.apply(this,arguments);try{dotLookFill(p);}catch(e){}return p;};}
{const _sm=startMatch;startMatch=function(pid){try{const p=S.players.find(x=>x.id===pid);if(p&&!p.ace&&!p.look.num){p.look.num=((p.id*7)%89)+2;}}catch(e){}return _sm.apply(this,arguments);};}
/* ----- 세리머니 컷인: 생성 선수는 도트 승리 일러스트를 씀 ----- */
{const _cs=celebSrc;celebSrc=function(){const s=_cs.apply(this,arguments);if(s&&s.kind==='pix'){try{const info=cardInfoP(M.pl,'win');return {kind:'pxill',info,cy:[.1,.62]};}catch(e){}}return s;};
 const _cf=celebFrame;celebFrame=function(src,a){if(src.kind!=='pxill')return _cf.apply(this,arguments);const f=PX_SEQ[Math.floor(a*6)%PX_SEQ.length];
    const c=(pxHas(src.info,'win',f)?pxIllust(src.info,'win',f):null)||(pxHas(src.info,'win',0)?pxIllust(src.info,'win',0):null);if(!c){pxQueue(()=>{pxIllust(src.info,'win',0);});return null;}
    if(!pxHas(src.info,'win',f)&&!src['q'+f]){src['q'+f]=1;pxQueue(()=>{pxIllust(src.info,'win',f);});}return {im:c,w:c.width,h:c.height,px:1};};
 const _cb=celebBlit;celebBlit=function(g,src,a,x,y,w,h,zoom){if(src.kind!=='pxill')return _cb.apply(this,arguments);const sm=g.imageSmoothingEnabled;g.imageSmoothingEnabled=false;try{_cb.call(this,g,src,a,x,y,w,h,1);}finally{g.imageSmoothingEnabled=sm;}};}

/* ================= v19 필살기 확장 =================
   · 필살기 10종 · 선수당 2개 (Lv5 주 기술 + Lv8에 전형별 후보 셋 중 하나)
   · 경기 중 게이지가 차면 버튼 두 개 중 골라서 발동
   · 슬로 존: 날아오는 공이 느려지고 판정이 넓어짐 */
{const _w=windows;windows=function(){const w=_w.apply(this,arguments);try{if(M&&M.fx&&M.fx.kind==='zone'){w.perf*=1.9;w.good*=1.5;}}catch(e){}return w;};}
{const slow=()=>{try{const b=M.ball;if(M.fx&&M.fx.kind==='zone'&&b&&b.from==='o'&&!b.err&&!b.zs){b.zs=1;b.preT*=1.4;b.dur*=1.4;}}catch(e){}};
  const _ar=aiRespond;aiRespond=function(){const r=_ar.apply(this,arguments);slow();return r;};
  const _sv=aiServe;aiServe=function(){const r=_sv.apply(this,arguments);slow();return r;};}
// 버튼 두 개 · 상대 기술로 회전 표시가 가려지는 동안은 추천 표시를 끔
{const _s=spUI;const setT=(b,t)=>{if(b._t!==t){b._t=t;b.textContent=t;}};
  spUI=function(){const bl=M.ball;const hide=bl&&bl.hide&&bl.from==='o'&&!bl.resolved;let r;if(hide){M.ball=null;try{r=_s.apply(this,arguments);}finally{M.ball=bl;}}else r=_s.apply(this,arguments);
    try{const p=M.pl,b1=$('#btnSp'),b2=$('#btnSp2');if(!b2)return r;const two=hasSp2(p);b2.hidden=!two;$('#sprow').classList.toggle('two',two);b1._t=b1.textContent;
      if(two){if(p.lv>=5&&!M.fx&&!(M.gLock>0))setT(b1,SP_SHORT[p.special]||'필살기');b2.disabled=b1.disabled;b2.classList.toggle('ready',b1.classList.contains('ready'));setT(b2,M.fx?'발동 중':M.gLock>0?'재충전 '+M.gLock:(SP_SHORT[p.special2]||'필살기'));}}catch(e){}
    return r;};}
// 두 번째 필살기 고르기 (선수단 화면)
function pickSpecial2(p){const pool=sp2Pool(p);
  showModal(`<span class="lbl">SECOND SPECIAL · 두 번째 필살기</span><h3>${esc(p.name)}</h3><p class="small muted">경기 중 게이지가 차면 두 기술 중 하나를 골라 씀. 고른 기술은 시즌이 끝나면 다시 정할 수 있음.</p>`
    +pool.map(k=>`<button class="box sp2opt" data-pk="${k}"><b>${SPECIALS[k].ko}</b><span class="tiny muted">${SPECIALS[k].en}</span><span class="small">${SPECIALS[k].desc}</span></button>`).join('')
    +`<button class="btn ghost" data-close style="width:100%">나중에 고르기</button>`,
    ()=>{mbox.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{p.special2=b.dataset.pk;p.sp2S=S.season;save();closeModal();sfx('lvup');toast(`${p.name} 「${SPECIALS[p.special2].ko}」 습득`);try{renderSquad();}catch(e){}});},{closable:true});}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-sp2]');if(!b)return;const p=S.players.find(x=>x.id===+b.dataset.sp2);if(p&&p.lv>=8)pickSpecial2(p);});
// 시즌이 바뀌면 다시 고를 수 있음 · 선수단 카드에 '다시 고르기' 버튼
{const _rs=renderSquad;renderSquad=function(){const r=_rs.apply(this,arguments);try{S.players.forEach(p=>{if(p.special2&&p.lv>=8&&p.sp2S!==S.season){const b=document.querySelector(`[data-av="${p.id}"]`);if(b&&!b.parentNode.querySelector('[data-sp2]')){const n=document.createElement('button');n.className='btn ghost sm';n.dataset.sp2=p.id;n.textContent='필살기 2 다시 고르기';b.after(n);}}});}catch(e){}return r;};}

/* ================= v19 언어 =================
   · 언어별 빌드(한국어 · English · 中文)가 따로 있고, 이 값은 빌드할 때 바뀜
   · 설치형 웹앱에서는 설정에서 언어를 바꾸면 해당 언어 파일로 이동함 */
const LANG='ko';/*LANGTAG*/
const APP_VER='v23.0';
function verRow(){let b='';try{b=window.__BUILD?' · '+window.__BUILD:'';}catch(e){}return `<div class="tiny muted" id="verRow">버전 ${APP_VER}${b}</div>`;}
const LANG_FILES=(typeof window!=='undefined'&&window.__LF&&typeof window.__LF==='object')?window.__LF:null;
function setLang(l){try{localStorage.setItem('pm.lang',l);}catch(e){}if(LANG_FILES&&LANG_FILES[l]&&l!==LANG)location.replace(LANG_FILES[l]);}
function langRow(){if(!LANG_FILES)return '';const B=(k,t)=>`<button type="button" data-lang="${k}" aria-pressed="${LANG===k}">${t}</button>`;
  return `<span class="small">언어 · Language</span><div class="seg" style="--n:3">${B('ko','한국어')}${B('en','English')}${B('zh','中文')}</div>`;}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lang]');if(b)setLang(b.dataset.lang);});
try{document.documentElement.lang=LANG==='zh'?'zh-Hans':LANG;}catch(e){}

/* ================= v20 애니풍 생성 선수 =================
   · 뼈대(rigSkel)와 동작 키프레임은 그대로 쓰고, 몸 · 머리 · 얼굴을 애니 일러스트 선으로 다시 그림
   · 성별 × 체형 비율표 · 굵은 먹선 + 2단 셀 음영 · 매끈한 선(도트 확대 아님) */
const ANI={ink:'#1b1630',lw:.6,lx:.55,ly:.8};
// 다리 L · 몸통 T · 어깨 반폭 sh · 허리 wa · 골반 hp · 위팔 ua · 아래팔 fa · 팔 굵기 ar · 다리 굵기 lg · 머리 배율 hd
const ANI_B={
  std:{L:59,T:28,sh:12,wa:8.4,hp:9,ua:16,fa:15,ar:3,lg:4.9,hd:1},
  slim:{L:62,T:28,sh:11,wa:7.4,hp:8.3,ua:17,fa:16,ar:2.6,lg:4.3,hd:.98},
  muscle:{L:58,T:29.5,sh:14.4,wa:9.4,hp:9.6,ua:16,fa:15,ar:4.3,lg:5.9,hd:.99},
  big:{L:53,T:31,sh:13.6,wa:13,hp:12.2,ua:15.5,fa:14.5,ar:4.3,lg:6.5,hd:1.04,belly:1},
  kid:{L:41,T:22.5,sh:8.4,wa:6.8,hp:7.2,ua:12,fa:11.2,ar:2.5,lg:4,hd:1.2},
  elder:{L:53,T:27,sh:11,wa:9.2,hp:8.9,ua:15.5,fa:14.5,ar:2.7,lg:4.2,hd:1.02,stoop:4},
};
const aniFem=L=>L.sex?/^(f|w|여)/i.test(L.sex):['pony','bob','twin','long','bun','wave'].includes(L.hair);
function aniBody(L){const b={...(ANI_B[L.body]||ANI_B.std)};b.kid=L.body==='kid';b.old=L.body==='elder';
  if(aniFem(L)){b.fem=1;b.sh*=.86;b.wa*=.8;b.hp*=1.04;b.ar*=.82;b.lg*=.93;b.T*=.96;b.hd*=1.03;}
  b.hr=6.4*b.hd;b.hip=b.hp*.5;b.head=.25+.84*b.hd;return b;}
const aLp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const aShade=c=>mixc(c,'#2a1f58',.3);
// 굵기가 변하는 매끈한 관(팔 · 다리 · 소매)
function aTube(g,pts,rs,flat){const n=pts.length,A=[],B=[];
  for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const m=Math.hypot(dx,dy)||1;dx/=m;dy/=m;A.push([pts[i][0]-dy*rs[i],pts[i][1]+dx*rs[i]]);B.push([pts[i][0]+dy*rs[i],pts[i][1]-dx*rs[i]]);}
  const sm=Q=>{for(let i=1;i<Q.length-1;i++)g.quadraticCurveTo(Q[i][0],Q[i][1],(Q[i][0]+Q[i+1][0])/2,(Q[i][1]+Q[i+1][1])/2);g.lineTo(Q[Q.length-1][0],Q[Q.length-1][1]);};
  g.moveTo(A[0][0],A[0][1]);sm(A);const e=pts[n-1],e0=pts[n-2],a1=Math.atan2(e[1]-e0[1],e[0]-e0[0]);if(flat)g.lineTo(B[n-1][0],B[n-1][1]);else g.arc(e[0],e[1],rs[n-1],a1+Math.PI/2,a1-Math.PI/2,true);
  sm(B.slice().reverse());const s=pts[0],s1=pts[1],a0=Math.atan2(s[1]-s1[1],s[0]-s1[0]);if(flat===2)g.lineTo(A[0][0],A[0][1]);else g.arc(s[0],s[1],rs[0],a0+Math.PI/2,a0-Math.PI/2,true);g.closePath();}
// 먹선 + 2단 셀 음영: 그림자색으로 칠한 뒤, 같은 모양을 빛 쪽으로 밀어 밝은색을 덮음
function aCel(A,fn,col,o={}){const g=A.g,k=A.u1||1;g.beginPath();fn(g);
  if(o.ink!==0){g.lineWidth=(o.lw||ANI.lw)*2*k;g.strokeStyle=o.inkC||ANI.ink;g.stroke();}
  const d=(o.d==null?1.2:o.d)*k;if(!d){g.fillStyle=col;g.fill();return;}
  g.fillStyle=o.sh||aShade(col);g.fill();g.save();g.clip();g.translate(-A.lx*d,-ANI.ly*d);g.beginPath();fn(g);
  if(A.rim&&o.rim!==0){g.fillStyle=mixc(col,'#ffffff',.3);g.fill();g.clip();const h=A.rim*k;g.translate(A.lx*(d+h),ANI.ly*(d+h));g.beginPath();fn(g);g.fillStyle=col;g.fill();}else{g.fillStyle=col;g.fill();}g.restore();}
function aLine(A,fn,w,al=1,col){const g=A.g;g.save();g.globalAlpha=al;g.beginPath();fn(g);g.lineWidth=w;g.strokeStyle=col||ANI.ink;g.stroke();g.restore();}

/* ----- 몸 ----- */
function aLeg(A,hj,k,f,sd){const lg=A.B.lg,g=A.g;const an=[f[0],f[1]-4.4];
  aCel(A,g=>aTube(g,[hj,aLp(hj,k,.48),k,aLp(k,an,.3),an],[lg*1.2,lg*1.12,lg*.8,lg*.98,lg*.5]),A.skin);
  // 무릎 · 종아리 선
  if(A.back){aLine(A,g=>{const c=aLp(k,an,.34);g.moveTo(c[0]-lg*.2,c[1]-lg*.9);g.quadraticCurveTo(c[0]+sd*lg*.3,c[1],c[0]-lg*.05,c[1]+lg*1.3);},.35,.45);}
  else aLine(A,g=>{g.moveTo(k[0]-lg*.42,k[1]+lg*.25);g.quadraticCurveTo(k[0],k[1]+lg*.6,k[0]+lg*.42,k[1]+lg*.25);},.35,.5);
  aCel(A,g=>aTube(g,[aLp(k,an,.7),[an[0],an[1]+1]],[lg*.62,lg*.58],1),A.sock,{d:.7});
  // 운동화
  const x=f[0]+sd*.5,y=f[1],w=A.back?3.9:4.3,h=A.back?6:5.6;const up=g=>{g.moveTo(x-w,y-.9);g.lineTo(x-w*.92,y-h+1.6);g.quadraticCurveTo(x-w*.8,y-h,x-w*.3,y-h-.3);g.lineTo(x+w*.3,y-h-.3);g.quadraticCurveTo(x+w*.8,y-h,x+w*.92,y-h+1.6);g.lineTo(x+w,y-.9);g.closePath();};
  aCel(A,g=>{g.rect(x-w-.35,y-1.6,w*2+.7,2.1);up(g);},'#f4f5fa',{d:0});aCel(A,up,A.shoe,{ink:0,d:.9});aLine(A,g=>{g.moveTo(x-w,y-1.5);g.lineTo(x+w,y-1.5);},.4,.9);
  if(!A.back){aLine(A,g=>{g.moveTo(x-w*.5,y-h+1.4);g.lineTo(x+w*.5,y-h+1.4);g.moveTo(x-w*.55,y-h+2.6);g.lineTo(x+w*.55,y-h+2.6);},.4,.9,'#f4f5fa');}
  else aLine(A,g=>{g.moveTo(x,y-h+.2);g.lineTo(x,y-2);},.5,.8,'#f4f5fa');}
function aShorts(A){const {K,B,g}=A,lg=B.lg,hx=K.hipX,hy=K.hipY,ww=B.hp+(B.belly?1.6:.4),ty=hy-6.5,r=lg*1.32;
  const leg=(hj,k)=>g=>aTube(g,[[hj[0],hj[1]-1],aLp(hj,k,.28),aLp(hj,k,.55)],[r,r*1.03,r*1.02],1);
  const fn=g=>{g.moveTo(hx+ww,ty);g.lineTo(hx-ww,ty);g.quadraticCurveTo(hx-ww-.9,hy,K.hL[0]-r*.96,hy+2.5);g.lineTo(hx,hy+lg);g.lineTo(K.hR[0]+r*.96,hy+2.5);g.quadraticCurveTo(hx+ww+.9,hy,hx+ww,ty);g.closePath();leg(K.hL,K.kL)(g);leg(K.hR,K.kR)(g);};
  aCel(A,fn,A.shorts);aLine(A,g=>{g.moveTo(hx,hy-2.5);g.lineTo(hx,hy+lg*.9);},.35,.5);
  g.save();g.beginPath();fn(g);g.clip();for(const [hj,k,sd] of [[K.hL,K.kL,-1],[K.hR,K.kR,1]]){const c=aLp(hj,k,.58),d=[k[0]-hj[0],k[1]-hj[1]],m=Math.hypot(d[0],d[1])||1;let n=[-d[1]/m,d[0]/m];if(n[0]*sd<0)n=[-n[0],-n[1]];
    aLine(A,g=>{g.moveTo(hx+sd*(ww-.4),ty);g.quadraticCurveTo(hx+sd*(ww+.6),hy+1,c[0]+n[0]*(r-.9),c[1]+n[1]*(r-.9));},1.3,.95,A.jersey);}g.restore();
  for(const [hj,k] of [[K.hL,K.kL],[K.hR,K.kR]])aLine(A,g=>{const a=aLp(hj,k,.5),d=[k[0]-hj[0],k[1]-hj[1]],m=Math.hypot(d[0],d[1])||1,n=[-d[1]/m*r*.8,d[0]/m*r*.8];g.moveTo(a[0]-n[0],a[1]-n[1]);g.lineTo(a[0]+n[0],a[1]+n[1]);},.3,.35);}
function aTorsoPath(g,A){const {K,B}=A,sx=K.shX,sy=K.shY,hx=K.hipX,hy=K.hipY,nk=B.fem?2.5:3.1;const wy=sy+(hy-sy)*.62,hemY=hy-1.2,hw=B.hp+(B.belly?1.8:B.fem?.5:.2),wa=B.wa,ar=B.ar,sL=K.sL,sR=K.sR,bl=B.belly?2.2:0;
  g.moveTo(sx-nk,sy-1.7);g.quadraticCurveTo((sx+sL[0])/2-1,sy-1.5,sL[0]-ar*.45,sL[1]-ar*.8);g.quadraticCurveTo(sL[0]-ar*.1,sL[1]+ar*1.3,sL[0]+ar*.5,sy+7.5);
  g.bezierCurveTo(sL[0]+ar*.55-bl,sy+14,hx-wa-bl,wy-5,hx-wa-bl*.6,wy);g.quadraticCurveTo(hx-wa-bl*.4,hemY-3,hx-hw,hemY);g.quadraticCurveTo(hx,hemY+1.8+bl*.5,hx+hw,hemY);
  g.quadraticCurveTo(hx+wa+bl*.4,hemY-3,hx+wa+bl*.6,wy);g.bezierCurveTo(hx+wa+bl,wy-5,sR[0]-ar*.55+bl,sy+14,sR[0]-ar*.5,sy+7.5);g.quadraticCurveTo(sR[0]+ar*.1,sR[1]+ar*1.3,sR[0]+ar*.45,sR[1]-ar*.8);g.quadraticCurveTo((sx+sR[0])/2+1,sy-1.5,sx+nk,sy-1.7);g.closePath();}
function aJersey(A){const {K,B,g,L}=A,ar=B.ar,sx=K.shX,sy=K.shY,nk=B.fem?2.5:3.1;const sl=(s,e)=>g=>aTube(g,[s,aLp(s,e,.25),aLp(s,e,.5)],[ar*1.2+.7,ar*1.3+.6,ar*1.22+.75],1);
  aCel(A,g=>{aTorsoPath(g,A);sl(K.sL,K.eL)(g);sl(K.sR,K.eR)(g);},A.jersey,{d:1.5});
  for(const [s,e] of [[K.sL,K.eL],[K.sR,K.eR]])aCel(A,g=>aTube(g,[aLp(s,e,.43),aLp(s,e,.52)],[ar*1.24+.72,ar*1.22+.8],2),A.trim,{d:.5});
  aLine(A,g=>{g.moveTo(sx-nk-.8,sy-1.2);g.quadraticCurveTo(K.sL[0]+ar*.9,sy+2.5,K.sL[0]+ar*.55,sy+7);g.moveTo(sx+nk+.8,sy-1.2);g.quadraticCurveTo(K.sR[0]-ar*.9,sy+2.5,K.sR[0]-ar*.55,sy+7);},.3,.3);
  const cx=(sx+K.hipX)/2,cy=sy+(K.hipY-sy)*.5;
  if(A.back){aLine(A,g=>{g.moveTo(sx,sy+4);g.quadraticCurveTo(cx+.4,cy,K.hipX,K.hipY-5);},.4,.22);
    aLine(A,g=>{g.moveTo(sx-nk-.6,sy-1.6);g.quadraticCurveTo(sx,sy+.4,sx+nk+.6,sy-1.6);},2.9,1);aLine(A,g=>{g.moveTo(sx-nk-.4,sy-1.6);g.quadraticCurveTo(sx,sy+.4,sx+nk+.4,sy-1.6);},1.7,1,A.trim);}
  else{g.beginPath();g.moveTo(sx-nk+.2,sy-1.9);g.lineTo(sx,sy+3);g.lineTo(sx+nk-.2,sy-1.9);g.closePath();g.fillStyle=A.skinS;g.fill();
    aLine(A,g=>{g.moveTo(sx-nk-.3,sy-1.9);g.lineTo(sx,sy+3.4);g.lineTo(sx+nk+.3,sy-1.9);},2.6,1);aLine(A,g=>{g.moveTo(sx-nk-.3,sy-1.9);g.lineTo(sx,sy+3.4);g.lineTo(sx+nk+.3,sy-1.9);},1.4,1,A.trim);}
  // 등번호
  const n=L.num;if(n){g.save();g.translate(cx,cy+(A.back?-.5:-3));g.rotate(Math.atan2(K.hipX-sx,K.hipY-sy)*-.8);g.scale(A.mir?-1:1,1);const fs=A.back?B.T*.34:B.T*.17;if(!A.back)g.translate(B.wa*.45,0);g.font=`italic 900 ${fs}px "Arial Black",Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=fs*.16;g.strokeStyle=aShade(A.jersey);g.strokeText(n,0,0);g.fillStyle='#fdfdff';g.fillText(n,0,0);if(A.back&&A.u.sp){g.font=`900 ${fs*.3}px Arial,sans-serif`;g.fillText(String(A.u.sp).slice(0,9).toUpperCase(),0,-fs*.78);}g.restore();}}
function aArm(A,s,e,h,rk,cut){const ar=A.B.ar,g=A.g;const d=[h[0]-e[0],h[1]-e[1]],m=Math.hypot(d[0],d[1])||1,u=[d[0]/m,d[1]/m],hc=[h[0]+u[0]*1.3,h[1]+u[1]*1.3],hr2=1.85+ar*.3;
  if(rk){const p=A.P.p||[.45,-1],pm=Math.hypot(p[0],p[1])||1,q=[p[0]/pm,p[1]/pm],bc=[hc[0]+q[0]*10.2,hc[1]+q[1]*10.2],an=Math.atan2(q[1],q[0]);
    aCel(A,g=>aTube(g,[hc,[hc[0]+q[0]*5,hc[1]+q[1]*5]],[1,1.25]),'#d9a866',{d:.5});
    const red=A.back?!!A.P.rb:!A.P.rb;aCel(A,g=>{g.ellipse(bc[0],bc[1],6.1,5.5,an,0,7);},red?A.pad:'#2a2833',{d:1});aLine(A,g=>{g.ellipse(bc[0],bc[1],4.4,3.9,an,3.6,5.2);},.5,.35,'#ffffff');}
  if(cut)aCel(A,g=>aTube(g,[aLp(s,e,.46),e,aLp(e,h,.36),h],[ar*1.1,ar*.86,ar*.94,ar*.68]),A.skin);
  else aCel(A,g=>aTube(g,[s,aLp(s,e,.5),e,aLp(e,h,.36),h],[ar*1.12,ar*1.1,ar*.86,ar*.94,ar*.68]),A.skin);
  if(rk&&A.L.wb)aCel(A,g=>aTube(g,[aLp(e,h,.8),aLp(e,h,.93)],[ar*.8,ar*.76],2),'#f4f6ff',{d:.4});
  {const an=Math.atan2(u[1],u[0]);aCel(A,g=>{g.ellipse(hc[0],hc[1],hr2*1.2,hr2*.92,an,0,7);g.moveTo(hc[0]-u[1]*hr2*.8+hr2*.5,hc[1]+u[0]*hr2*.8);g.arc(hc[0]-u[1]*hr2*.8-u[0]*hr2*.1,hc[1]+u[0]*hr2*.8-u[1]*hr2*.1,hr2*.45,0,7);},A.skin,{d:.7});}aLine(A,g=>{g.moveTo(hc[0]-u[1]*hr2*.5,hc[1]+u[0]*hr2*.5);g.lineTo(hc[0]-u[1]*hr2*.5+u[0]*hr2*.7,hc[1]+u[0]*hr2*.5+u[1]*hr2*.7);g.moveTo(hc[0],hc[1]);g.lineTo(hc[0]+u[0]*hr2*.8,hc[1]+u[1]*hr2*.8);},.3,.5);}

/* ----- 머리카락 ----- */
const ANI_HAIR={sports:{c:1.07,bang:'swept'},side:{c:1.07,bang:'part'},under:{c:1.09,bang:'swept',under:1},spiky:{c:1.06,bang:'spike',sp:.2},bowl:{c:1.1,bang:'flat'},
  buzz:{c:1.03,bang:'none',buzz:1},mohawk:{c:1.03,bang:'none',buzz:1,crest:1},perm:{c:1.12,bang:'curl',curl:1},pony:{c:1.06,bang:'swept',tail:1},bun:{c:1.06,bang:'part',bun:1},
  bob:{c:1.1,bang:'flat',len:1.2},wave:{c:1.1,bang:'part',len:2.2,wavy:1},twin:{c:1.07,bang:'flat',twin:1},long:{c:1.08,bang:'swept',len:3.2},bald:{bald:1}};
const ANI_BANG={swept:[[.99,.1],[.8,-.36],[.52,-.16],[.3,-.5],[.02,-.2],[-.34,-.52],[-.6,-.16],[-.82,-.4],[-.99,.1]],part:[[.99,.14],[.82,-.3],[.5,-.6],[.22,-.74],[-.08,-.32],[-.48,-.14],[-.8,-.1],[-.99,.2]],
  flat:[[.99,.2],[.9,-.14],[.6,-.2],[.32,-.12],[0,-.2],[-.3,-.12],[-.6,-.2],[-.9,-.14],[-.99,.2]],spike:[[.99,.04],[.76,-.5],[.56,-.08],[.3,-.56],[.1,-.1],[-.16,-.6],[-.4,-.12],[-.66,-.54],[-.99,.04]],
  curl:[[.99,.1],[.84,-.34],[.6,-.16],[.4,-.4],[.16,-.2],[-.06,-.42],[-.3,-.2],[-.52,-.4],[-.76,-.16],[-.99,.1]],none:[[.94,-.34],[.6,-.7],[0,-.8],[-.6,-.7],[-.94,-.34]]};
function aCapPath(g,H,back,old){const c=H.c,n=26;for(let i=0;i<=n;i++){const t=Math.PI*(.97+1.06*i/n);let r=c;if(H.sp)r*=1+H.sp*Math.abs(((i*.5)%1)-.5)*2*(i>2&&i<n-2?1:0);if(H.curl)r*=1+.07*Math.abs(Math.sin(i*1.2));const x=Math.cos(t)*r,y=Math.sin(t)*r*1.07-.06;i?g.lineTo(x,y):g.moveTo(x,y);}
  if(back){const lo=H.under?.5:H.buzz?.86:.92;if(H.buzz||H.under){g.bezierCurveTo(c*.98,.6,c*.62,lo,0,lo+.04);g.bezierCurveTo(-c*.62,lo,-c*.98,.6,-c*.99,-.02);}else for(const [x,y] of [[.96,.45],[.74,lo+.06],[.5,lo-.1],[.26,lo+.12],[0,lo-.06],[-.26,lo+.12],[-.5,lo-.1],[-.74,lo+.06],[-.96,.45]])g.lineTo(x*c,y);}
  else{const Bp=ANI_BANG[old&&H.bang!=='none'?'part':H.bang]||ANI_BANG.swept;const up=old?-.2:0;for(const p of Bp)g.lineTo(p[0]*c/1.1*1.02,p[1]+(Math.abs(p[0])<.9?up:0));}g.closePath();}
function aHairBack(A,H){const g=A.g,c=H.c;if(H.bald)return; // 머리 뒤로 늘어지는 부분 (앞모습에서는 몸보다 먼저, 뒷모습에서는 나중에)
  if(H.len){const l=H.len,w=H.wavy?c*1.12:c*(l>2?1.02:1.06);aCel(A,g=>{g.moveTo(-c*.96,-.3);g.bezierCurveTo(-c*1.12,.5,-w*1.06,l*.6,-w*.86,l);
      if(H.wavy){for(let i=0;i<5;i++){const x0=-w*.86+w*1.72*i/5,x1=-w*.86+w*1.72*(i+1)/5;g.quadraticCurveTo((x0+x1)/2,l+.26,x1,l);}}else g.quadraticCurveTo(0,l+(l>2?.34:.12),w*.86,l);
      g.bezierCurveTo(w*1.06,l*.6,c*1.12,.5,c*.96,-.3);g.closePath();},A.hair,{d:1.1});
    if(A.back)aLine(A,g=>{for(const x of [-.45,-.1,.3])if(1){g.moveTo(x*c,.2);g.quadraticCurveTo(x*c*1.15,l*.5,x*c*.95,l-.15);}},.045,.35);}
  if(H.tail){const P=A.back?[[0,-.5],[.22,.5],[.16,1.7],[-.02,2.5]]:[[.7,-.5],[1.34,.1],[1.42,1],[1.16,1.9]];aCel(A,g=>aTube(g,P,[.3,.46,.36,.1]),A.hair,{d:1});if(A.back)aCel(A,g=>{g.ellipse(0,-.5,.34,.2,0,0,7);},A.L.hb?HB_COL[A.L.hb]:'#e8203a',{d:.5});}
  if(H.twin)for(const s of [-1,1])aCel(A,g=>aTube(g,[[s*.92,-.25],[s*1.42,.5],[s*1.36,1.4],[s*1.1,2.2]],[.26,.42,.34,.1]),A.hair,{d:1});
  if(H.bun)aCel(A,g=>{g.arc(0,A.back?-.92:-1.16,.44,0,7);},A.hair,{d:1});}
function aHairCap(A,H){const g=A.g,c=H.c,back=A.back;if(H.bald){aLine(A,g=>{g.arc(-.3,-.62,.34,3.5,4.6);},.09,.5,'#ffffff');return;}
  const col=H.buzz?mixc(A.hair,A.skin,.3):A.hair;aCel(A,g=>aCapPath(g,H,back,A.B.old),col,{d:1.2,sh:aShade(col)});
  if(H.crest)aCel(A,g=>{if(back){g.moveTo(-.2,.8);g.lineTo(-.26,-1);for(let i=0;i<4;i++){g.lineTo(-.2+i*.13,-1.5+((i%2)?.12:0));}g.lineTo(.26,-1);g.lineTo(.2,.8);}else{g.moveTo(-.3,-.78);g.lineTo(-.36,-1.3);g.lineTo(-.16,-1.18);g.lineTo(-.04,-1.62);g.lineTo(.1,-1.2);g.lineTo(.3,-1.38);g.lineTo(.3,-.78);}g.closePath();},A.hair,{d:.8});
  if(H.under&&back){g.save();g.beginPath();g.ellipse(0,0,1,1.12,0,0,7);g.clip();g.fillStyle=mixc(A.hair,A.skin,.45);g.fillRect(-1.2,.5,2.4,.8);g.restore();aLine(A,g=>{g.moveTo(-1.04,.5);g.quadraticCurveTo(0,.62,1.04,.5);},.07,.9);}
  // 머릿결 광택
  if(!H.buzz){g.save();g.beginPath();aCapPath(g,H,back,A.B.old);g.clip();aLine(A,g=>{g.ellipse(0,-.1,c*.74,c*.78,0,3.5,5.25);},.13,.75,A.hairL);aLine(A,g=>{g.ellipse(0,-.1,c*.74,c*.78,0,5.45,5.8);},.1,.6,A.hairL);
    if(back)aLine(A,g=>{for(const x of [-.62,-.3,0,.3,.62]){g.moveTo(x*.3,-1);g.quadraticCurveTo(x*1.4,-.2,x*1.12,.9);}},.045,.38);
    else if(H.bang!=='none')aLine(A,g=>{const Bp=ANI_BANG[H.bang]||ANI_BANG.swept;for(let i=1;i<Bp.length-1;i+=2){g.moveTo(Bp[i][0]*.35,-1.02);g.quadraticCurveTo(Bp[i][0]*.9,-.8,Bp[i][0]*c/1.1*1.02,Bp[i][1]+.04);}},.04,.4);g.restore();}
  if(A.L.hb&&HB_COL[A.L.hb]){const hc=HB_COL[A.L.hb];const band=g=>{g.moveTo(-c*1.02,-.34);g.quadraticCurveTo(0,back?-.2:-.62,c*1.02,-.34);g.lineTo(c*1.02,-.12);g.quadraticCurveTo(0,back?.02:-.4,-c*1.02,-.12);g.closePath();};aCel(A,band,hc,{d:.5});if(back)aCel(A,g=>aTube(g,[[.3,-.14],[.5,.3],[.42,.62]],[.09,.11,.04]),hc,{d:.4});}}

/* ----- 얼굴 ----- */
function aFacePath(g,f,B){const jw=({std:.56,round:.7,sharp:.46,square:.74}[f]||.56)+(B.kid?.1:0),ch=({std:1.3,round:1.2,sharp:1.36,square:1.26}[f]||1.3)-(B.kid?.16:0)-(B.fem?.03:0),cw=({std:.16,round:.26,sharp:.08,square:.34}[f]||.16)*(B.fem?.75:1);
  g.moveTo(-1,-.05);g.bezierCurveTo(-1.02,-1.5,1.02,-1.5,1,-.05);g.bezierCurveTo(1,.52,jw+.12,.95,cw,ch);g.quadraticCurveTo(0,ch+.05,-cw,ch);g.bezierCurveTo(-jw-.12,.95,-1,.52,-1,-.05);g.closePath();}
function aEye(A,cx,cy,sx,ew,eh,ex){const g=A.g,L=A.L,fem=A.B.fem,sh=L.eye==='sharp',sl=L.eye==='sleepy';
  if(ex==='win'||ex==='blink'){aLine(A,g=>{g.moveTo(cx-ew,cy+eh*.3);g.quadraticCurveTo(cx,cy+eh*(ex==='win'?-1:.9),cx+ew,cy+eh*.3);},.1);return;}
  const inn=cx-sx*ew,out=cx+sx*ew,ti=sh?.4:0,top=cy-eh*(sl?.5:1),yi=cy+eh*(.15+ti*.4),yo=cy-eh*(.3+ti);
  const lid=g=>{g.moveTo(inn,yi);g.bezierCurveTo(inn+sx*ew*.5,top-eh*.15+eh*ti*.5,out-sx*ew*.5,top-eh*.2-eh*ti*.3,out,yo);};
  g.beginPath();lid(g);g.bezierCurveTo(out-sx*ew*.08,cy+eh*.9,cx+sx*ew*.2,cy+eh*1.05,cx-sx*ew*.3,cy+eh);g.quadraticCurveTo(inn+sx*ew*.2,cy+eh*.85,inn,yi);g.fillStyle='#fdfdff';g.fill();g.save();g.clip();
  const ix=cx+sx*ew*.04,ir=ew*.68,ic=IRIS[L.iris|0]||IRIS[0];const gr=g.createLinearGradient(0,cy-eh,0,cy+eh);gr.addColorStop(0,mixc(ic,'#0a0818',.6));gr.addColorStop(.55,ic);gr.addColorStop(1,mixc(ic,'#ffffff',.4));
  g.beginPath();g.ellipse(ix,cy+eh*.08,ir,eh*1.1,0,0,7);g.fillStyle=gr;g.fill();g.beginPath();g.ellipse(ix,cy+eh*.14,ir*.42,eh*.5,0,0,7);g.fillStyle='#0c0a1a';g.fill();
  g.fillStyle='rgba(20,16,48,.2)';g.fillRect(cx-ew,cy-eh*1.4,ew*2,eh*.62);g.restore();
  g.fillStyle='#fff';g.beginPath();g.arc(ix-ir*.4,cy-eh*.32,ew*.21,0,7);g.fill();g.beginPath();g.arc(ix+ir*.36,cy+eh*.5,ew*.09,0,7);g.fill();
  aLine(A,g=>{lid(g);if(fem)g.lineTo(out+sx*ew*.24,yo-eh*.36);},fem?.13:.105);aLine(A,g=>{g.moveTo(out-sx*ew*.04,cy+eh*.45);g.quadraticCurveTo(cx+sx*ew*.55,cy+eh*1.08,cx,cy+eh*1.03);},.045,.8);
  if(sl)aLine(A,g=>{g.moveTo(inn+sx*ew*.2,top-eh*.42);g.quadraticCurveTo(cx,top-eh*.62,out-sx*ew*.1,top-eh*.5);},.04,.6);}
function aFace(A,ex){const g=A.g,L=A.L,B=A.B,big=L.fem===true?1.15:L.fem===false?.88:1;const ew=(B.kid?.29:B.fem?.26:.235)*big,eh=(B.kid?.25:B.fem?.185:.135)*big*(B.old?.8:1),ey=B.kid?.3:.2,exx=.44;
  // 볼터치
  if(B.fem||B.kid||L.mouth==='smile'){g.fillStyle='rgba(255,110,110,.26)';for(const s of [-1,1]){g.beginPath();g.ellipse(s*.56,ey+.42,.19,.09,0,0,7);g.fill();}}
  for(const s of [-1,1])aEye(A,s*exx,ey,s,ew,eh,ex);
  // 눈썹
  let yi=0,yo=0,ar=.07;const bs=L.browS||'std';if(bs==='up'){yi=.07;yo=-.09;}else if(bs==='down'){yi=-.07;yo=.07;}else if(bs==='flat')ar=0;else if(bs==='arch')ar=.15;if(ex==='fire'||ex==='roar'||ex==='grit'){yi+=.1;yo-=.05;}if(ex==='sad'||ex==='lose'){yi-=.09;yo+=.08;}
  const bw=[.055,.085,.125][Math.min(2,(L.browT==null?1:L.browT|0)+(B.old?1:0))]*(B.fem?.8:1),by=ey-eh*1.45-.13;for(const s of [-1,1])aLine(A,g=>{g.moveTo(s*(exx-ew*1.1),by+yi);g.quadraticCurveTo(s*exx,by-ar+(yi+yo)/2,s*(exx+ew*1.15),by+yo);},bw,1,A.browC);
  aLine(A,g=>{g.moveTo(.03,ey+.3);g.quadraticCurveTo(.1,ey+.44,.08,ey+.5);g.lineTo(-.01,ey+.52);},.045,.6);
  // 입
  const my=B.kid?.84:.92,m=L.mouth||'';const dark='#7a2030';
  if(ex==='win'||m==='grin'&&ex!=='fire'&&ex!=='sad'){g.beginPath();g.moveTo(-.25,my-.05);g.lineTo(.25,my-.05);g.quadraticCurveTo(.2,my+.2,0,my+.2);g.quadraticCurveTo(-.2,my+.2,-.25,my-.05);g.fillStyle=dark;g.fill();g.fillStyle='#fff';g.fillRect(-.19,my-.05,.38,.06);aLine(A,g=>{g.moveTo(-.25,my-.05);g.lineTo(.25,my-.05);g.quadraticCurveTo(.2,my+.2,0,my+.2);g.quadraticCurveTo(-.2,my+.2,-.25,my-.05);},.045);}
  else if(ex==='fire'||ex==='roar'){g.beginPath();g.moveTo(-.15,my-.04);g.lineTo(.15,my-.04);g.lineTo(.1,my+.14);g.lineTo(-.1,my+.14);g.closePath();g.fillStyle=dark;g.fill();aLine(A,g=>{g.moveTo(-.15,my-.04);g.lineTo(.15,my-.04);g.lineTo(.1,my+.14);g.lineTo(-.1,my+.14);g.closePath();},.045);}
  else if(ex==='sad'||ex==='lose')aLine(A,g=>{g.moveTo(-.14,my+.06);g.quadraticCurveTo(0,my-.03,.14,my+.06);},.055);
  else if(m==='open'){g.beginPath();g.ellipse(0,my+.02,.09,.07,0,0,7);g.fillStyle=dark;g.fill();}
  else if(m==='pout')aLine(A,g=>{g.moveTo(-.08,my+.02);g.quadraticCurveTo(0,my-.05,.08,my+.02);},.055);
  else aLine(A,g=>{const w=m==='smile'?.21:.14;g.moveTo(-w,my-.01);g.quadraticCurveTo(0,my+(m==='smile'?.12:.07),w,my-.01);},.055);
  if(B.old){aLine(A,g=>{for(const s of [-1,1]){g.moveTo(s*(exx-ew),ey+eh*1.5);g.quadraticCurveTo(s*exx,ey+eh*1.9,s*(exx+ew*.9),ey+eh*1.4);g.moveTo(s*.2,ey+.42);g.quadraticCurveTo(s*.34,my-.1,s*.3,my+.04);}g.moveTo(-.3,-.42);g.quadraticCurveTo(0,-.47,.3,-.42);},.035,.45);}
  if(L.mark==='mole'){g.fillStyle=ANI.ink;g.beginPath();g.arc(.4,my-.14,.035,0,7);g.fill();}
  if(L.mark==='freckle'||L.mark==='freckles'){g.fillStyle='rgba(150,80,50,.55)';for(const [x,y] of [[-.5,.5],[-.36,.56],[-.22,.5],[.22,.5],[.36,.56],[.5,.5]]){g.beginPath();g.arc(x,ey+y-.28,.028,0,7);g.fill();}}
  if(L.beard&&L.beard!=='none'){const full=L.beard!=='stubble'&&L.beard!=='shadow';const bp=g=>{g.moveTo(-.86,.4);g.bezierCurveTo(-.8,1,-.4,1.34,0,1.36);g.bezierCurveTo(.4,1.34,.8,1,.86,.4);g.quadraticCurveTo(.6,.72,.3,my-.12);g.quadraticCurveTo(0,my-.2,-.3,my-.12);g.quadraticCurveTo(-.6,.72,-.86,.4);g.closePath();};
    if(full){aCel(A,bp,A.hair,{d:.8,lw:.5});}else{g.save();g.globalAlpha=.22;g.beginPath();bp(g);g.fillStyle=A.hair;g.fill();g.restore();}
    if(full)aLine(A,g=>{g.moveTo(-.12,my+.02);g.quadraticCurveTo(0,my+.08,.12,my+.02);},.05);}
  if(L.pl){g.save();g.translate(.52,.72);g.rotate(-.4);aCel(A,g=>{g.rect(-.16,-.06,.32,.12);},'#f2d6ae',{d:0,lw:.4});g.restore();}
  const ac=L.acc;if(ac==='glasses'||ac==='squareg'){for(const s of [-1,1]){g.beginPath();if(ac==='glasses')g.arc(s*exx,ey+.02,.31,0,7);else g.rect(s*exx-.32,ey-.22,.64,.46);g.fillStyle='rgba(190,225,255,.2)';g.fill();g.lineWidth=.07;g.strokeStyle=ANI.ink;g.stroke();}aLine(A,g=>{g.moveTo(-exx+.31,ey);g.lineTo(exx-.31,ey);},.06);}
  if(ac==='sportg'){aCel(A,g=>{g.moveTo(-.9,ey-.22);g.quadraticCurveTo(0,ey-.34,.9,ey-.22);g.lineTo(.84,ey+.2);g.quadraticCurveTo(.4,ey+.34,.08,ey+.1);g.lineTo(-.08,ey+.1);g.quadraticCurveTo(-.4,ey+.34,-.84,ey+.2);g.closePath();},'#ffb02a',{d:.6,lw:.5});}}
function aHead(A,ex){const g=A.g,K=A.K,B=A.B,H=ANI_HAIR[A.L.hair]||ANI_HAIR.sports,hr=B.hr;g.save();g.translate(K.head[0],K.head[1]);g.rotate((A.P.lean||0)*.012);g.scale(hr,hr);const u0=A.u1;A.u1=u0/hr;
  if(A.back){for(const s of [-1,1])aCel(A,g=>{g.ellipse(s*1,.2,.14,.24,0,0,7);},A.skin,{d:.5});aCel(A,g=>{g.ellipse(0,0,1,1.12,0,0,7);},A.skin,{d:1});aHairCap(A,H);aHairBack(A,H);aGear(A,H);}
  else{for(const s of [-1,1])aCel(A,g=>{g.ellipse(s*.99,.3,.15,.25,0,0,7);},A.skin,{d:.5});aCel(A,g=>aFacePath(g,A.L.face,B),A.skin,{d:1.4});if(!H.bald){g.save();g.beginPath();aFacePath(g,A.L.face,B);g.clip();g.translate(0,.11);g.beginPath();aCapPath(g,H,false,B.old);g.fillStyle='rgba(60,30,80,.2)';g.fill();g.restore();}aFace(A,ex);aHairCap(A,H);aGear(A,H);}
  A.u1=u0;g.restore();}
function aHairBehind(A){const g=A.g,K=A.K,B=A.B,H=ANI_HAIR[A.L.hair]||ANI_HAIR.sports;g.save();g.translate(K.head[0],K.head[1]);g.rotate((A.P.lean||0)*.012);g.scale(B.hr,B.hr);const u0=A.u1;A.u1=u0/B.hr;aHairBack(A,H);A.u1=u0;g.restore();}

/* ----- 한 사람 그리기: (ox, oy) = 두 발 사이 바닥, s = 배율 ----- */
function aniDraw(g,def,P,view,s,ox,oy,opt={}){const L=def.look,u=def.uni||{},B=aniBody(L),K=rigSkel(B,P),back=view==='back',mir=(view==='front')!==(def.hand==='L');
  const sk=SKINS[L.skin|0]||SKINS[0];let hp=hairPair(L);if(B.old&&!L.hairX)hp=[mixc(hp[0],'#c8c8d4',.62),mixc(hp[1],'#f4f4fa',.6)];
  const A={g,L,u,B,K,P,back,mir,u1:opt.px?1.2:1,rim:opt.px?.75:0,lx:(mir?-1:1)*ANI.lx,skin:sk[0],skinS:sk[1],hair:hp[0],hairL:hp[1],browC:mixc(hp[0],ANI.ink,.45),jersey:u.c||'#2f8fe8',trim:u.c2||'#1c2a66',shorts:'#27346e',
    sock:SOCK_C[L.sockC|0]||'#f4f5fa',shoe:SHOE_C[L.shoeC|0]||'#c8283a',pad:PAD_C[L.pc|0]||'#d8283a'};
  // 정면 · 후면에서는 무릎이 옆으로 벌어지지 않게 다리 선 쪽으로 당김 (굽힘은 다리 길이로 표현)
  for(const [h,k,f] of [['hL','kL','fL'],['hR','kR','fR']]){const H=K[h],F=K[f],N=K[k],d=[F[0]-H[0],F[1]-H[1]],m2=d[0]*d[0]+d[1]*d[1]||1,t=((N[0]-H[0])*d[0]+(N[1]-H[1])*d[1])/m2;K[k]=aLp(N,[H[0]+d[0]*t,H[1]+d[1]*t],.62);}
  {const e0=K.eL[0],t=.7;K.eL=[K.sL[0]+(e0-K.sL[0])*t,K.eL[1]];K.hLl=[K.eL[0]+(K.hLl[0]-e0)*t,K.hLl[1]];}
  if(opt.bust)opt={...opt,at:[opt.bust/2,opt.bust*.4]};if(opt.at){ox=opt.at[0]-K.head[0]*s*(mir?-1:1);oy=opt.at[1]-K.head[1]*s;}
  g.save();g.translate(ox,oy);g.scale(mir?-s:s,s);g.lineJoin='round';g.lineCap='round';
  const ex=opt.expr||P.e||'normal',neck=()=>aCel(A,g=>aTube(g,[[K.shX,K.shY+1],[K.head[0],K.head[1]+B.hr*.75]],[B.fem?2.2:B.kid?2:2.9,B.fem?2:B.kid?1.9:2.7]),A.skin,{sh:A.skinS});
  if(!back)aHairBehind(A);
  aLeg(A,K.hL,K.kL,K.fL,-1);aLeg(A,K.hR,K.kR,K.fR,1);aShorts(A);
  if(back){aArm(A,K.sL,K.eL,K.hLl,0);aArm(A,K.sR,K.eR,K.hRr,1);neck();aJersey(A);aHead(A,ex);}
  else{neck();aJersey(A);aHead(A,ex);aArm(A,K.sL,K.eL,K.hLl,0,1);aArm(A,K.sR,K.eR,K.hRr,1,1);
    for(const [s0,e0] of [[K.sL,K.eL],[K.sR,K.eR]])aCel(A,g=>aTube(g,[aLp(s0,e0,.43),aLp(s0,e0,.52)],[B.ar*1.24+.72,B.ar*1.22+.8],2),A.trim,{d:.5});}
  g.restore();return K;}
function aniPortrait(look,uni,expr='normal',N=128){const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');const B=aniBody(look);aniDraw(g,{look,uni,hand:'R'},{...RDY2,R:[4,12,2,22],L:[-4,12,-2,22]},'front',N/(B.hr*3.9),0,0,{bust:N,expr});return c;}

/* ----- 소품(모자 · 장식) : 머리 반지름 단위 ----- */
function aGear(A,H){const k=A.L.gear,back=A.back,c=H.c||1.03;if(!k||k==='none')return;const red='#e8203a';
  if(k==='cap'||k==='sailorhat'){const col=k==='cap'?A.trim:'#f4f6ff';
    aCel(A,g=>{g.moveTo(-c*1.03,-.3);g.bezierCurveTo(-c*1.05,-1.55,c*1.05,-1.55,c*1.03,-.3);g.quadraticCurveTo(0,back?-.12:-.52,-c*1.03,-.3);g.closePath();},col,{d:1});
    if(k==='cap'&&!back)aCel(A,g=>{g.moveTo(-.95,-.42);g.quadraticCurveTo(0,-.92,.95,-.42);g.quadraticCurveTo(0,-.2,-.95,-.42);g.closePath();},mixc(col,'#000000',.25),{d:.5});
    if(k==='sailorhat')aLine(A,g=>{g.moveTo(-c,-.42);g.quadraticCurveTo(0,back?-.26:-.64,c,-.42);},.14,1,A.trim);}
  else if(k==='strawhat'){aCel(A,g=>{g.ellipse(0,-.5,1.85,.36,0,0,7);},'#e9c877',{d:.6});aCel(A,g=>{g.moveTo(-.95,-.5);g.bezierCurveTo(-.95,-1.6,.95,-1.6,.95,-.5);g.closePath();},'#e9c877',{d:1});aLine(A,g=>{g.moveTo(-.93,-.62);g.quadraticCurveTo(0,-.5,.93,-.62);},.16,1,red);}
  else if(k==='ribbon'){const x=back?0:.55,y=back?-.2:-1;aCel(A,g=>{g.moveTo(x,y);g.lineTo(x-.5,y-.3);g.lineTo(x-.5,y+.3);g.closePath();g.moveTo(x,y);g.lineTo(x+.5,y-.3);g.lineTo(x+.5,y+.3);g.closePath();},red,{d:.5});aCel(A,g=>{g.arc(x,y,.12,0,7);},red,{d:0});}
  else if(k==='goggles'||k==='flame'){const col=k==='flame'?red:'#22242e';aCel(A,g=>{g.moveTo(-c*1.02,-.4);g.quadraticCurveTo(0,back?-.26:-.7,c*1.02,-.4);g.lineTo(c*1.02,-.18);g.quadraticCurveTo(0,back?-.04:-.48,-c*1.02,-.18);g.closePath();},col,{d:.5});
    if(k==='goggles'&&!back)for(const s of [-1,1])aCel(A,g=>{g.ellipse(s*.4,-.52,.3,.2,0,0,7);},'#7fd0ff',{d:.5});
    if(k==='flame'&&back)aCel(A,g=>aTube(g,[[.3,-.2],[.62,.3],[.5,.8]],[.1,.14,.03]),red,{d:.4});}
  else if(k==='leaf'||k==='tangerine'){const x=back?.5:.66,y=-.6;aCel(A,g=>{if(k==='leaf'){for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?.1:.24;i?g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}g.closePath();}else g.arc(x,y,.19,0,7);},k==='leaf'?'#f0642a':'#ff9a1a',{d:.4});}
  else if(k==='shades'&&!back){for(const s of [-1,1])aCel(A,g=>{g.ellipse(s*.44,.22,.34,.22,0,0,7);},'#1c1c26',{d:0});aLine(A,g=>{g.moveTo(-.12,.18);g.lineTo(.12,.18);},.07);}
  else if(k==='phones'){const arc=g=>{g.ellipse(0,-.1,c*1.02,c*1.12,0,Math.PI*1.08,Math.PI*1.92);};aLine(A,arc,.34);aLine(A,arc,.2,1,'#3a3f63');for(const s of [-1,1])aCel(A,g=>{g.ellipse(s*1.06,.22,.2,.34,0,0,7);},red,{d:.5});}
  else if(k==='antenna'){for(const s of [-1,1]){aLine(A,g=>{g.moveTo(s*.3,-1.05);g.quadraticCurveTo(s*.4,-1.5,s*.6,-1.7);},.07);aCel(A,g=>{g.arc(s*.62,-1.74,.13,0,7);},'#ffd23f',{d:.4});}}}

/* ----- 게임 연결: 경기 프레임 굽기 · 초상 · 카드/장면 · 컷인 ----- */
const ANI_ON=true;const aniStand=B=>B.L+B.T+3.2+B.hr*2.2;
function aniBake(def,view,sk,pose,bl){const z=PXR_SZ[sk],B=aniBody(def.look),s=z.tgt/aniStand(B);const sk2=z.w+'x'+z.h;let c=ANI_SCR[sk2];if(!c){c=ANI_SCR[sk2]=document.createElement('canvas');c.width=z.w;c.height=z.h;}const g=c.getContext('2d',{willReadFrequently:true});g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,z.w,z.h);const mir=(view==='front')!==(def.hand==='L');
  const K=aniDraw(g,def,pose,view,s,z.w/2,z.fy,bl?{expr:'blink',px:1}:{px:1});
  try{const id=g.getImageData(0,0,z.w,z.h),dd=id.data;for(let i=3;i<dd.length;i+=4)dd[i]=dd[i]<110?0:255;g.putImageData(id,0,0);}catch(e){}const N=pt=>[z.w/2+(mir?-1:1)*pt[0]*s,z.fy+pt[1]*s];return {img:c,w:z.w,h:z.h,fy:z.fy,lh:N(K.hLl),rh:N(K.hRr)};}
const ANI_SCR={};try{DOT.frac=.5;DOT.cap=64e6;}catch(e){}
const ANI_POR=new Map();
{const _pp=pixPortrait;pixPortrait=function(look,uni,expr='normal',N=64){const key=JSON.stringify([look,uni,expr,N]);let c=ANI_POR.get(key);if(c)return c;
    try{c=aniPortrait(look,uni,expr==='special'?'fire':expr,N);}catch(e){try{diagLog(e,'ani-por');}catch(_){}return _pp.apply(this,arguments);}
    ANI_POR.set(key,c);if(ANI_POR.size>260){const it=ANI_POR.keys();for(let n=0;n<60;n++)ANI_POR.delete(it.next().value);}return c;};}
function aniScene(info,scene,f,k,W0=180,H0=252){const W=W0*k,H=H0*k;const [c,g]=cvs(W,H);const u=info.uni||{},col=u.c||'#2f8fe8',sc=(typeof STYLE_COL!=='undefined'&&STYLE_COL[info.style])||'#ffd23f';
  const bg=g.createRadialGradient(W*.5,H*.4,8,W*.5,H*.4,H*.85);
  if(scene==='lose'){bg.addColorStop(0,'#3d4878');bg.addColorStop(1,'#0c1026');}else if(scene==='win'){bg.addColorStop(0,'#fff6b0');bg.addColorStop(.5,'#ffb800');bg.addColorStop(1,mixc(col,'#05061a',.45));}
  else if(scene==='special'){bg.addColorStop(0,mixc(sc,'#ffffff',.35));bg.addColorStop(.55,mixc(sc,'#200a40',.6));bg.addColorStop(1,'#0a0618');}else{bg.addColorStop(0,mixc(col,'#ffffff',.5));bg.addColorStop(.6,col);bg.addColorStop(1,mixc(col,'#05061a',.6));}
  g.fillStyle=bg;g.fillRect(0,0,W,H);
  if(scene!=='lose'){g.save();g.translate(W*.5,H*.42);g.rotate(f*.07);g.globalAlpha=scene==='card'?.14:.24;g.fillStyle='#ffffff';for(let i=0;i<12;i++){g.rotate(Math.PI/6);g.beginPath();g.moveTo(0,0);g.lineTo(-W*.08,-H);g.lineTo(W*.08,-H);g.closePath();g.fill();}g.restore();}
  else{g.strokeStyle='rgba(160,180,255,.25)';g.lineWidth=k;for(let i=0;i<14;i++){const x=(i*53+f*17)%W,y=(i*97+f*40)%H;g.beginPath();g.moveTo(x,y);g.lineTo(x-4*k,y+16*k);g.stroke();}}
  const def={look:info.look,uni:u,hand:info.hand||'R'};let P,s,fy,ex;const e0=info.expr==='special'?'fire':info.expr;
  if(scene==='win'){P=poseAt(RIG_ANIM.win,[0,.14,.3,.14][f%4]);s=1.75*k;fy=H*.9;ex='win';}
  else if(scene==='special'){P=poseAt(RIG_ANIM.fh,[.07,.17,.17,.3][f%4]);s=1.95*k;fy=H*.95;ex='fire';}
  else if(scene==='lose'){P={c:12,w:10,hd:5,lean:2,R:[3,12,1,22],L:[-3,12,-1,22],p:[.2,1]};s=1.95*k;fy=H*.95;ex='sad';}
  else{P={c:3+(f%2),w:11,R:[7,4,9,-8],L:[-6,9,-2,15],p:[.3,-1]};s=2.9*k;fy=H*1.36;ex=f===1?'blink':(e0&&e0!=='normal'?e0:'normal');}
  aniDraw(g,def,P,'front',s,W*.5,fy,{expr:ex});
  if(scene==='special'){g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1.5*k;for(let i=0;i<9;i++){const y=(i*61+f*23)%H,x=(i*37)%W;g.beginPath();g.moveTo(x,y);g.lineTo(x+W*.3,y-H*.05);g.stroke();}}
  return c;}
{const _sn=pxSceneNative;const SZ={};const size=(info,scene)=>{if(!SZ[scene]){try{const o=_sn(info,scene,0);SZ[scene]=[o.width,o.height];}catch(e){SZ[scene]=[180,252];}}return SZ[scene];};
  pxSceneNative=function(info,scene='card',f=0){try{const z=size(info,scene);return aniScene(info,scene,f,1,z[0],z[1]);}catch(e){try{diagLog(e,'ani-scene');}catch(_){}return _sn.apply(this,arguments);}};
  const _il=pxIllust;pxIllust=function(info,scene,f=0){try{const key=pxKey(info,scene,f);let c=PX_CACHE.get(key);if(c){PX_CACHE.delete(key);PX_CACHE.set(key,c);return c;}
      const z=size(info,scene);c=aniScene(info,scene,f,2,z[0],z[1]);if(scene==='card'){const g=c.getContext('2d');g.save();g.scale(2,2);pxFrame(g,info);g.restore();}
      PX_CACHE.set(key,c);while(PX_CACHE.size>36)PX_CACHE.delete(PX_CACHE.keys().next().value);return c;}catch(e){try{diagLog(e,'ani-ill');}catch(_){}return _il.apply(this,arguments);}};
  const _pc=pxCutin;pxCutin=function(info,f=0,ppl=null){const o=_pc.apply(this,arguments);try{const W=o.width,H=o.height;const [c,g]=cvs(W,H);const sc=(typeof STYLE_COL!=='undefined'&&STYLE_COL[info.style])||'#3ad0e0';
      const gr=g.createLinearGradient(0,0,W,0);gr.addColorStop(0,mixc(sc,'#06102a',.7));gr.addColorStop(1,mixc(sc,'#ffffff',.15));g.fillStyle=gr;g.fillRect(0,0,W,H);
      g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1;for(let i=0;i<16;i++){const y=(i*29+f*13)%H,x=(i*71+f*37)%W;g.beginPath();g.moveTo(x,y);g.lineTo(x+W*.22,y);g.stroke();}
      const B=aniBody(info.look);aniDraw(g,{look:info.look,uni:info.uni,hand:info.hand||'R'},{...RDY2,lean:-2},'front',H*1.05/B.hr,0,0,{expr:'fire',at:[W*.62+f,H*.34]});
      if(ppl)g.drawImage(o,0,Math.round(H*.76),Math.round(W*.34),Math.round(H*.24),0,Math.round(H*.76),Math.round(W*.34),Math.round(H*.24));return c;}catch(e){try{diagLog(e,'ani-cut');}catch(_){}return o;}};}

/* ----- 생성 선수는 경기 중 이벤트 컷을 쓰지 않음 (에이스 전용 일러스트 연출과 섞이지 않게) -----
   필살기는 코트 위 효과와 이름 표시로, 게임 획득은 코트 위 세리머니로 대신함 */
const aniGen=()=>!!(M&&M.pl&&!M.pl.ace);
{const _pc2=playCut;playCut=function(panels,done){if(!panels||!panels.length||!panels[0]){try{done&&done();}catch(e){}return;}return _pc2.apply(this,arguments);};
  const _cl=cutCloseup;cutCloseup=function(who,uni,expr,name,line,mine,oi){if(mine&&aniGen())return null;return _cl.apply(this,arguments);};
  const _cs=cutSpecial;cutSpecial=function(){if(aniGen()){try{const k=M.spKind&&SPECIALS[M.spKind]?M.spKind:M.pl.special;sfx('special');M.shake=.45;addPop(M.pops,spName(M.pl,k)+'!',80,150,'#ffd23f');}catch(e){}return null;}return _cs.apply(this,arguments);};
  const _ce=celebSrc;celebSrc=function(){if(aniGen())return null;return _ce.apply(this,arguments);};
  const _cr=cutResult;cutResult=function(){if(aniGen())return null;return _cr.apply(this,arguments);};}

