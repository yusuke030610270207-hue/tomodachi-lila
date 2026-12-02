// リラの画面(試作版をそのまま持ってきたもの)。データの読み書きは main.js

document.querySelectorAll('[data-a]').forEach(e=>e.src=U(e.dataset.a));
const $=s=>document.querySelector(s), p2=n=>String(n).padStart(2,'0');
function h(tag,props,...kids){const e=document.createElement(tag);if(props)for(const k in props){const v=props[k];if(k==='class')e.className=v;else if(k==='style')e.style.cssText=v;else if(k.startsWith('on'))e[k]=v;else if(k==='html')e.innerHTML=v;else if(v!==false&&v!=null)e.setAttribute(k,v);}kids.flat(Infinity).forEach(c=>{if(c!=null&&c!==false)e.append(c.nodeType?c:document.createTextNode(c));});return e;}
const img=(a,props)=>h('img',Object.assign({src:U(a),alt:''},props||{}));

/* ---------- data ---------- */
const COLORS=['#f7b6c8','#f59a86','#ea6b6b','#f6a45a','#f6dc6a','#b9dc74','#9fdcc0','#4fbf9a','#9fd3ef','#5b8fe0','#3c4a9a','#c3b3ee','#9a7bd6','#f4f1ea','#e8c458','#d9a6e8','#fbd5e0','#f8c49a','#fff0b8','#d6eba6','#7fd1b9','#7fb8e6','#5560b8','#b08be0','#e58ab0','#b89270','#a9a9b8','#5a5670'];
const CORDER=[1,17,25,2,3,4,18,5,19,6,20,7,21,8,9,22,10,23,11,12,24,13,16,14,27,26,28,15];
function cnode(c,w){if(c<=16)return h('span',{class:'cdot',style:`width:${w}px`},img('cs'+p2(c)));const u=U('cs14');return h('span',{class:'cdot t',style:`width:${w}px;background:${COLORS[c-1]};-webkit-mask-image:url(${u});mask-image:url(${u})`},img('cs14'));}
const MOODS=[['run','るんるん',1,'up',1],['waku','わくわく',2,'spin',1],['poka','ぽかぽか',3,'sway',1],['love','らぶ',4,'up',1],['hana','ほんわか',11,'sway',1],['niji','はれやか',12,'up',1],['yotsu','しあわせ',16,'spin',1],['moe','やるき',10,'up',1.1],['shizu','しずか',5,'sway',.9],['nemu','ねむねむ',6,'up',.85],['bikku','びっくり',15,'spin',1],['hate','はてな',14,'sway',.9],['ase','あせあせ',13,'down',.85],['naki','なみだ',9,'down',.7],['doyo','どよーん',7,'down',.6],['moya','もやもや',8,'sway',.7]];
const MOOD=k=>MOODS.find(m=>m[0]===k)||MOODS[0];
const IT={9:[156,180],10:[165,170],11:[149,163],12:[155,163],13:[170,100],14:[170,129],15:[170,139],16:[156,170],17:[140,170],18:[170,166],19:[167,170],20:[170,121],21:[111,170],22:[170,136],23:[142,170],24:[170,163],25:[170,103],26:[170,70],27:[170,109],28:[170,108],29:[170,165],30:[170,154],31:[170,144],32:[170,139],33:[147,170],34:[150,170],35:[170,169],36:[170,147],37:[170,152],38:[170,170],39:[161,170],40:[136,170],41:[170,168],42:[170,155],43:[170,149],44:[170,133],45:[170,167],46:[128,170],47:[170,149],48:[141,170]};
const UFR=[0,.73,.76,.76,.75,.74,.76,.75,.7,.75,.7,.78,.83,.78,.78,.79,.78,.78,.79,.79,.79,.81,.79,.8,.79,0.87,0.87,0.87,0.85,0.88,0.9,0.9,0.87,0.91,0.93,0.91,0.92];
const mixin=(a,b)=>{const o=[];let j=0;a.forEach((x,i)=>{o.push(x);if(i%2===1&&j<b.length)o.push(b[j++]);});return o.concat(b.slice(j));};
const HEADS=mixin([1,25,26,2,27,28,7,30,3,5,29,31,8,11,32,33,4,6,9,10,34,35,12,36,13,14,15,16,17,18,19,20,21,22,23,24],[43,37,45,44,38,46,39,40,47,41,42,48]).filter(i=>window.A['h'+p2(i)+'c']);
const HANDS=[0,9,33,10,40,11,35,12,38,17,34,18,39,19,45,20,36,21,37,22,41,23,42,24,43,44,46,47,48], BACKS=[0,13,14,15,16,25,26,27,28,29,30,31,32];
const BGS=[['island','花のひろば'],['sea','海べ'],['field','草原と火山'],['night','よるの丘']].filter(b=>window.A[b[0]]);
const HUES=[['そのまま',''],['さくら','hue-rotate(-28deg) saturate(1.1)'],['そら','hue-rotate(32deg)'],['夕やけ','sepia(.35) hue-rotate(-18deg) saturate(1.35)'],['よる','brightness(.72) saturate(1.15) hue-rotate(18deg)'],['ミント','hue-rotate(95deg) saturate(.8)']];
const PEOPLE=[{id:'me',mood:'poka',name:'',skin:'c',h:1,b:1,hand:0,back:0,ufo:1,color:12,likes:'',wish:''}];
const GHOST={id:'?',mood:'poka',name:'だれか',skin:'c',h:1,b:1,hand:0,back:0,ufo:1,color:12,likes:'',wish:'',word:'',sound:0};
const P=id=>PEOPLE.find(p=>p.id===id)||GHOST;
const WORDS=['きょうは空がきれい','コーヒーがおいしい朝','ノートをひらく時間がすき','波の音をきいてる','クッキーやけた','ねこがひざにいる','山にいきたいな','星がよく見える夜','新しい曲ができそう','おどりたい気分'];
PEOPLE.forEach((p,i)=>{if(!p.fav)p.fav=[12,10,25,9,5,13,8,24,7,16][i];if(p.word==null)p.word=WORDS[i];if(p.sound==null)p.sound=i%6;});
Object.assign(P('me'),{intro:'',now:'',hobby:'',together:'',wantf:'',days:0,lvTest:0,sp:{}});
let myPhoto=null;
Object.assign(P('me'),{picks:0,pressed:0,friends:[],reqOut:[],reqMsg:{}});
let NEWS=[];
const newsN=()=>NEWS.filter(n=>n.new).length;
const isFriend=id=>P('me').friends.includes(id);
const SOUNDS=[['ぽろん',[523,659,784,1047],'sine',.16],['しゃらら',[1568,1319,1175,1047,880,784],'triangle',.09],['とんとん',[196,196,262,196],'square',.18],['ふわー',[330,392,494],'sine',.5],['きらきら',[1047,1319,1568,2093,1568,2093],'sine',.1],['ぼーん',[131,165],'triangle',.6],['るんるん',[523,587,659,523,659,784],'triangle',.13],['ぴこぴこ',[880,1175,880,1175,1568],'square',.08],['ゆらゆら',[392,440,392,349,392],'sine',.3],['どきどき',[110,110,0,110,110],'sine',.14],['はじまり',[262,330,392,523,659,784,1047],'triangle',.11],['おやすみ',[784,659,523,392,330,262],'sine',.34],['うちゅう',[220,277,330,415,330,277,220],'sawtooth',.2],['ことり',[2093,2349,2093,0,2637,2349],'sine',.07],['たいこ',[98,0,98,98,0,131],'square',.15],['ひらめき',[659,988,1319,1976],'sine',.09]];
let actx=null;function playSound(i){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const [n,fs,type,d]=SOUNDS[i];let t=actx.currentTime+.02;fs.forEach(f=>{if(!f){t+=d;return;}const o=actx.createOscillator(),g=actx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(type==='sine'?.18:.07,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+d*2.4);o.connect(g).connect(actx.destination);o.start(t);o.stop(t+d*2.5);t+=d;});}catch(e){}}
/* じぶんのレベル：実績でそだつ */
const LVT=Array.from({length:50},(_,i)=>Math.round(3.3*i*i));
const lvOfPts=n=>Math.max(1,LVT.filter(x=>x<=(n||0)).length);
const TIERS=['星の幼稚園生','星の若者','星の旅人','星の見習い魔法使い','星の魔法使い','光の魔法使い','銀河の案内人','銀河の賢者','星の長老','リラのマスター'];
const titleOf=l=>TIERS[Math.floor((Math.min(50,Math.max(1,l))-1)/5)];
function touchDay(type){try{const d=new Date().toDateString();let o=JSON.parse(localStorage.getItem('lila-picks')||'{}');if(o.d!==d)o={d,t:[]};if(!o.t.includes(type)){o.t.push(type);P('me').picks++;window.lilaPoint&&window.lilaPoint('today',new Date().toDateString()+':'+type);localStorage.setItem('lila-picks',JSON.stringify(o));save();}}catch(e){}}
function myStats(){const me=P('me'),mine=m=>m.f==='me';
  const talked=THREADS.filter(t=>t.msgs.some(mine)).length,sent=THREADS.reduce((a,t)=>a+t.msgs.filter(mine).length,0),j=joined().length;
  const F=typeof FEED==='undefined'?[]:FEED,posts=F.filter(mine).length;
  const reacts=THREADS.reduce((a,t)=>a+t.msgs.filter(m=>m.re&&Object.values(m.re).some(x=>x.includes('me'))).length,0)+F.filter(m=>m.re&&Object.values(m.re).some(x=>x.includes('me'))).length;
  const made=STARS.filter(s=>s.owner==='me'&&s.id.length>4).length,friends=me.friends.length;
  const seeds=STARS.reduce((a,s)=>a+(s.seeds||[]).filter(x=>x.by==='me').length,0),board=Object.values(RECS).reduce((a,l)=>a+l.filter(x=>x.by==='me').length,0);
  const rows=[['きょうのひとこと・色・マーク・音',me.picks,1,'1つえらぶごとに（1日4つまで）','ic07'],['星にはいる',j,1,'1つはいるごとに','ic03'],['ともだちができる',friends,2,'1人できるごとに','ic05'],['おはなしする相手がふえる',talked,1,'1人ふえるごとに','ic01'],['きもちをおくる',sent,1,'スタンプ・こえ・ひとこと 1こごとに','ic11'],['リアクションする',reacts,1,'1こごとに','mk04'],['つぶやく',posts,1,'1こごとに','ic13'],['星のスタンプをおす',me.pressed,1,'1日1回、星ごとに','cs05'],['けいじばんにはる',board,1,'1こごとに','ic12'],['たねをまく',seeds,2,'1つまくごとに','st01'],['星をつくる',made,3,'1つつくるごとに','ic16']];
  const pts=(window.LILA_PTS!=null?window.LILA_PTS:rows.reduce((a,r)=>a+r[1]*r[2],0)),auto=LVT.filter(x=>x<=pts).length,lv=me.lvTest||auto,base=LVT[auto-1],top=auto>=50?null:LVT[auto];
  return {rows,pts,auto,lv,title:titleOf(auto),next:top==null?null:top-pts,span:top==null?0:top-base,got:pts-base};}
function rallySheet(){const st=myStats();sheet(h('div',null,h('h2',{style:'margin:0;color:var(--purple);font-size:17px;text-align:center'},'星のあつめかた'),h('p',{style:'font-size:12px;text-align:center;margin:4px 0 8px'},'いろんなことをすると、星がたまるよ。いま '+st.pts+'こ'),
  st.rows.map(r=>h('div',{style:'display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid #f0e9f8'},img(r[4],{style:'width:34px;height:34px;object-fit:contain;flex:none'}),h('div',{style:'flex:1;min-width:0'},h('div',{style:'font-weight:700;font-size:13px;color:#55507a'},r[0]),h('div',{style:'font-size:11px'},r[3])),h('b',{style:'color:var(--purple);white-space:nowrap'},'★ +'+r[2]))),
  h('div',{class:'ttl',style:'margin-top:12px'},'称号 ',h('small',null,'レベルは50まで。5レベルごとに称号がかわるよ')),h('div',{style:'display:flex;flex-wrap:wrap;gap:6px'},TIERS.map((t,i)=>{const on=i===Math.floor((st.auto-1)/5);return h('span',{class:'chip'+(on?' on':''),style:'box-shadow:none;font-size:11px;padding:4px 10px;'+(on?'':'background:var(--soft);')+(i>Math.floor((st.auto-1)/5)?'opacity:.5':'')},'Lv'+(i*5+1)+'〜 '+t);}))));}
const myLv=()=>myStats().lv;
const LVF=[.12,.2,.3,.4,.5,.6,.7,.8,.9,1];
const need=(idx,total)=>{for(let l=1;l<=10;l++)if(idx<Math.max(l<3?3:4,Math.round(total*LVF[l-1])))return l;return 10;};
/* 星ごとのプロフィール */
const SQ={s1:['阿蘇のどこがすき？','阿蘇でやってみたいこと'],s2:['なんで馬がすき？','馬とくらす理想のイメージ'],s3:['手帳のどこがすき？','手帳でかなえたいこと'],s4:['どんな歌がすき？','うたでやってみたいこと']};
const sq=s=>s.q||SQ[s.id]||['この星のどこがすき？','この星でやってみたいこと'];
const spOf=(p,s)=>p.id==='me'?(p.sp||{})[s.id]:((window.LILA_ANSWERS||{})[s.id]||{})[p.id];
/* 星がそだつと、できることがふえる */
const BGLV={island:1,field:3,sea:5,night:7}, HUELV=[1,2,4,6,8,9], thLv=i=>i===0?1:Math.min(10,1+Math.ceil(i/1.5)), decoMax=s=>4+s.lv*2;
const SN1=['阿蘇','お馬さん','手帳','うた','ひかり','ねこ','海','パン','カフェ','山','ほしぞら','おどり','えほん','お茶','畑','おんせん','キャンプ','しゃしん','おえかき','ヨガ','ピアノ','ふね','さくら','ゆき','はちみつ','こけ','とり','ことば','ゆめ','たび'];
const SN2=['が大好きな人の星','と暮らしたい人の星','がすきな人の星','の星','をたのしむ星','なかまの星'];
function rnd(seed){let s=seed*9301+49297;return()=>{s=(s*9301+49297)%233280;return s/233280;};}
let STARS=[];
const ACTS={},ABOUT={};
const STAGES=['たね','め','つぼみ','はな'],STIMG=['st01','st04','st05','th03'];
const today=()=>new Date().toDateString();
const role=(s,id)=>s.owner===id?'owner':(s.subs||[]).includes(id)?'sub':s.mem.includes(id)?'member':null;
const isAdmin=s=>['owner','sub'].includes(role(s,'me'));
const GENRES=[['all','ぜんぶ',''],['nature','しぜん','hue-rotate(95deg) saturate(.8)'],['animal','いきもの','sepia(.3) hue-rotate(-18deg) saturate(1.3)'],['make','つくる','hue-rotate(-28deg) saturate(1.1)'],['music','おと','hue-rotate(18deg) brightness(.8) saturate(1.15)'],['food','たべもの','sepia(.45) saturate(1.5) hue-rotate(-30deg)'],['body','こころ・からだ','hue-rotate(32deg)'],['trip','たび','hue-rotate(60deg) saturate(.9)']];
const GW={nature:['阿蘇','海','山','ほしぞら','畑','さくら','ゆき','こけ'],animal:['お馬さん','ねこ','とり'],make:['手帳','えほん','しゃしん','おえかき','ことば'],music:['うた','おどり','ピアノ'],food:['パン','カフェ','お茶','はちみつ'],body:['ひかり','ヨガ','ゆめ'],trip:['おんせん','キャンプ','ふね','たび']};
const gName=k=>GENRES.find(g=>g[0]===k)[1];
const RECS={};
let THREADS=[];
const unreadStar=s=>(THREADS.find(t=>t.star===s.id&&s.mem.includes('me'))||{}).unread||0;
function badges(){const a=THREADS.filter(t=>t.kind!=='star').reduce((x,t)=>x+(t.unread||0),0),b=joined().reduce((x,s)=>x+unreadStar(s),0);[['bd-talks',a],['bd-home',b]].forEach(([id,n])=>{const e=document.getElementById(id);e.hidden=!n;e.style.display=n?'':'none';e.textContent=n;});}
const bdg=n=>n?h('span',{class:'bdg','aria-label':'未読'+n+'件'},n):null;
const hm=ts=>{const d=new Date(ts);return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');};
let DECO={};
/* persistence (this browser only) */
function save(){window.lilaSync&&window.lilaSync();}
const joined=()=>STARS.filter(s=>s.mem.includes('me'));
const count=s=>Math.max(s.n||0,s.mem.length);
const starImg=s=>s.th?'th'+p2(s.th):'st'+p2(s.lv);

/* ---------- はだの色（その場で色をのせる） ---------- */
const SKINS={c:['クリーム',[255,238,214]],m:['ミント',[216,243,226]],l:['ラベンダー',[231,224,250]],p:['さくら',[255,222,232]],s:['そら',[214,234,252]],y:['レモン',[255,246,196]],o:['もも',[255,214,190]],w:['しろ',[250,250,248]],t:['あさぎ',[190,236,232]],g:['わかば',[214,240,200]]};
const TC={};
function tintURL(im,base,k){const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;const cx=cv.getContext('2d');cx.drawImage(im,0,0);const d=cx.getImageData(0,0,cv.width,cv.height),a=d.data,t=SKINS[k][1],sk=[255,238,214];
  const head=base[0]==='h',n=+base.slice(1),useEll=head&&![1,25,26,27,28].includes(n),th=head?15:(n===13?15:9),W=cv.width,sx=204/W;
  for(let i=0;i<a.length;i+=4){if(a[i+3]<8)continue;const r=a[i],g=a[i+1],b=a[i+2],mx=Math.max(r,g,b,1);const dd=Math.max(Math.abs(r/mx-1),Math.abs(g/mx-sk[1]/255),Math.abs(b/mx-sk[2]/255))*255;let w=Math.min(1,Math.max(0,1.6-dd/th))*Math.min(1,Math.max(0,((r+g+b)/3-195)/25));
    if(w&&useEll){const px=(i/4)%W*sx,py=Math.floor(i/4/W)*sx;w*=Math.min(1,Math.max(0,(1.25-Math.hypot((px-102)/67.2,(py-135.6)/52.8))*4));}
    if(w){a[i]=r*(1-w)+r*t[0]/sk[0]*w;a[i+1]=g*(1-w)+g*t[1]/sk[1]*w;a[i+2]=b*(1-w)+b*t[2]/sk[2]*w;}}
  cx.putImageData(d,0,0);return cv.toDataURL('image/png');}
function simg(base,k,props){const el=img(base+'c',props);k=SKINS[k]?k:'c';if(k!=='c'){const key=base+k;if(TC[key])el.src=TC[key];else{const im=new Image();im.onload=()=>{TC[key]=TC[key]||tintURL(im,base,k);el.src=TC[key];};im.src=U(base+'c');}}return el;}
/* ---------- avatar ---------- */
function aura(p,w){const m=MOOD(p.mood),c=COLORS[p.color-1],dull=m[4]<.8;const out=[h('div',{class:'aura'+(dull?' slow':''),style:`background:radial-gradient(circle,${c}${dull?'cc':'dd'} 0%,${c}66 38%,transparent 68%);filter:saturate(${m[4]})${dull?' brightness(.82)':''}`})];
  [[-4,2,.3],[78,-4,.26],[88,34,.2]].forEach(([x,y,k],i)=>out.push(img('mk'+p2(m[2]),{class:'mk '+m[3],style:`left:${x}%;top:${y}%;width:${w*k}px;animation-delay:${-i*.7}s`})));return out;}
/* かおの表情（じぶんスタンプ用） */
const SKINC=k=>{const t=(SKINS[k]||SKINS.c)[1];return `rgb(${Math.round(254*t[0]/255)},${Math.round(244*t[1]/238)},${Math.round(232*t[2]/214)})`;};
function faceFx(ex,k){const sk=SKINC(k||'m'),ink='#5a4636';const patch=`<ellipse cx="71" cy="134" rx="11" ry="10" fill="${sk}"/><ellipse cx="132" cy="134" rx="11" ry="10" fill="${sk}"/>`;
  const st=`fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"`;
  const E={laugh:patch+`<path d="M63 137 L71 129 L79 137" ${st}/><path d="M124 137 L132 129 L140 137" ${st}/><ellipse cx="102" cy="147" rx="7" ry="6" fill="#e9837f"/>`,
   sleep:patch+`<path d="M63 133 Q71 140 79 133" ${st}/><path d="M124 133 Q132 140 140 133" ${st}/>`,
   love:patch+`<path d="M71 141 l-8 -8 a4.5 4.5 0 0 1 8 -4 a4.5 4.5 0 0 1 8 4 z" fill="#f0719a"/><path d="M132 141 l-8 -8 a4.5 4.5 0 0 1 8 -4 a4.5 4.5 0 0 1 8 4 z" fill="#f0719a"/>`,
   cry:`<path d="M66 142 q-5 12 0 22 q5 -10 0 -22z" fill="#8fd0f2"/><path d="M137 142 q-5 12 0 22 q5 -10 0 -22z" fill="#8fd0f2"/><path d="M95 150 Q102 144 109 150" ${st}/>`,
   wow:patch+`<circle cx="71" cy="134" r="8" fill="${ink}"/><circle cx="132" cy="134" r="8" fill="${ink}"/><circle cx="68" cy="131" r="3" fill="#fff"/><circle cx="129" cy="131" r="3" fill="#fff"/><ellipse cx="102" cy="149" rx="5" ry="6" fill="${ink}"/>`};
  return E[ex]||'';}
function avatar(p,w,noAura){const s=w/204,box=h('div',{class:'av',style:`width:${w}px;height:${270*s}px`});if(!noAura&&p.mood)box.append(...aura(p,w));
  const add=(a,x,y,ww)=>box.append(img(a,{style:`left:${x*s}px;top:${y*s}px;width:${ww*s}px`}));
  const k=p.skin||'m';
  if(p.back){const [bw,bh]=IT[p.back],big=[13,14,15,25,26,27,28].includes(p.back),k=big?1.12:.8,ww=bw*k;add('it'+p2(p.back),102-ww/2+({29:36,16:34}[p.back]||0),({32:100,29:212,30:215,31:218,16:200}[p.back]||188)-bh*k/2,ww);}
  box.append(simg('b'+p2(p.b),k,{style:`left:0;top:${167*s}px;width:${204*s}px`}),simg('h'+p2(p.h),k,{style:`left:0;top:0;width:${204*s}px`}));
  add('fx'+p2(exN(p.ex)),0,0,204);
  if(p.hand){const [hw,hh]=IT[p.hand],ww=hw*.3;add('it'+p2(p.hand),143-ww*.38,214-hh*.3*.62,ww);}
  return box;}
function face(p,size){const f=h('div',{class:'face',style:`width:${size}px;height:${size}px`});const st=`width:${size*1.12}px;top:${-size*.06}px`;f.append(simg('h'+p2(p.h),p.skin||'m',{style:st}),img('fx'+p2(exN(p.ex)),{style:st}));return f;}
function headNode(hd,k,ex,w){const d=h('div',{style:`position:relative;width:${w}px;height:${w*198/204}px;flex:none`});const st='position:absolute;left:0;top:0;width:100%';d.append(simg('h'+p2(hd),k,{style:st}),img('fx'+p2(exN(ex)),{style:st}));return d;}
function ufo(p,W,tag){const el=h('div',{class:'ufo',style:`width:${W}px`}),H=W*UFR[p.ufo],a='uf'+p2(p.ufo),inn=h('div',{class:'in'});
  if(p.mood){const c=COLORS[p.color-1],m=MOOD(p.mood);inn.append(h('div',{class:'aura'+(m[4]<.8?' slow':''),style:`top:30%;width:135%;background:radial-gradient(circle,${c}cc 0%,${c}55 40%,transparent 68%);filter:saturate(${m[4]})`}),img('mk'+p2(m[2]),{class:'mk '+m[3],style:`left:80%;top:-34%;width:${W*.28}px`}));}inn.append(img(a,{class:'base'}));
  const aw=W*.66,ah=aw*270/204,cut=H*.52,lift=Math.max(0,ah*.7-cut)+2,seat=h('div',{class:'seat',style:`top:${-lift}px;height:${lift+cut}px`});
  const av=avatar({skin:p.skin,h:p.h,b:p.b,ex:p.ex},aw,true);av.style.cssText+=`;position:absolute;left:${(W-aw)/2}px;top:${lift+cut-ah*.7}px`;seat.append(av);
  inn.append(seat,img(a,{class:'body'}),img(a,{class:'glass'}));if(tag)inn.append(h('span',{class:'tag'},tag));el.append(inn);return el;}
const EXS=[['','にっこり'],['laugh','わらう'],['wow','きらきら目'],['love','ハート目'],['sleep','すやすや'],['cry','うるうる'],['wink','ウインク'],['biku','びっくり'],['tere','てれる'],['pun','ぷんぷん'],['shobo','しょんぼり'],['niya','にやり'],['neko','ねこ目'],['onaki','おおなき'],['utto','うっとり'],['kiri','きりっ'],['cool','クール'],['bee','べー'],['odoro','おどろき'],['mogu','もぐもぐ'],['akubi','あくび'],['jii','じーっ'],['hige','おひげ'],['megane','メガネ']];
const exN=k=>Math.max(1,EXS.findIndex(e=>e[0]===(k||''))+1);
const SELF=[['yoro','よろこぶ','wow',2,'spin'],['wara','わらう','laugh',1,'up'],['naku','なく','onaki',9,'down'],['suki','だいすき','love',4,'up'],['nemu','ねむい','sleep',6,'up'],['biku','びっくり','biku',15,'spin'],['ari','ありがとう','wink',11,'sway'],['yaru','がんばる','niya',10,'up'],['shobo','しょんぼり','shobo',7,'down'],['hate','うーん','tere',14,'sway'],['pun','ぷんぷん','pun',10,'spin'],['tere','てれる','tere',4,'sway']];
function selfStamp(p,key,W){const d=SELF.find(x=>x[0]===key)||SELF[0];const box=h('div',{class:'sst',style:`width:${W*1.3}px;height:${W*1.25}px`});
  const u=ufo({skin:p.skin,h:p.h,b:p.b,ufo:p.ufo,ex:d[2]||p.ex},W);u.style.cssText+=`;left:50%;top:66%`;box.append(u);
  [[2,4,.3],[70,0,.34],[78,52,.24]].forEach(([x,y,k],i)=>box.append(img('mk'+p2(d[3]),{class:'fx mk '+d[4],style:`left:${x}%;top:${y}%;width:${W*k}px;animation-delay:${-i*.6}s`})));return box;}
function colorStar(c,w){const n=cnode(c,w);n.style.filter=`drop-shadow(0 0 ${w/5}px ${COLORS[c-1]})`;return n;}

/* ---------- navigation ---------- */
let cur='home',curStar=null,curThread=null,backTo='home';
function show(v){cur=v;document.querySelectorAll('.view').forEach(e=>e.classList.toggle('on',e.id==='v-'+v));
  const tab={home:'home',galaxy:'home',star:'home',talks:'talks',chat:'talks',me:'me',closet:'me',prof:'me',room:'me',feed:'feed',news:'talks'}[v];
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
  ({home:drawHome,galaxy:drawGalaxy,star:drawStar,talks:drawTalks,chat:drawChat,me:drawMe,closet:drawCloset,prof:drawProf,room:drawRoom,feed:drawFeed,news:drawNews})[v]();badges();}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>show(b.dataset.t));
function sheet(node){const s=$('#sheetin');s.innerHTML='';s.style.background='';setTimeout(()=>{s.scrollTop=0;},0);s.append(h('button',{class:'x',onclick:closeSheet,'aria-label':'とじる'},'×'),node);$('#sheet').classList.add('on');}
function closeSheet(){$('#sheet').classList.remove('on');}
$('#sheet').onclick=e=>{if(e.target.id==='sheet')closeSheet();};

/* ---------- きょうの色とマーク ---------- */
function moodPicker(onchange){const me=P('me'),wrap=h('div');
  const paint=()=>{wrap.innerHTML='';wrap.append(h('div',{class:'ttl'},'いろ'),h('div',{class:'rowx'},CORDER.map((c,i)=>lockBtn(h('button',{class:'tile-b'+(me.color===c?' on':''),style:'border-radius:50%','aria-label':'色'+c,onclick:()=>{me.color=c;me.todayD=new Date().toDateString();touchDay('color');save();paint();onchange&&onchange();}},cnode(c,40)),need(i,28),myLv()))),
    h('div',{class:'ttl'},'マーク（きもち）'),h('div',{class:'rowx'},MOODS.map((m,i)=>lockBtn(h('button',{class:'moodb'+(me.mood===m[0]?' on':''),onclick:()=>{me.mood=m[0];me.todayD=new Date().toDateString();touchDay('mood');save();paint();onchange&&onchange();}},img('mk'+p2(m[2])),m[1]),need(i,16),myLv()))));};paint();return wrap;}
function moodSheet(){const me=P('me'),stage=h('div',{style:'height:200px;display:flex;align-items:center;justify-content:center'});const draw=()=>{stage.innerHTML='';stage.append(avatar(me,120));};draw();
  sheet(h('div',null,h('h2',{style:'margin:0;color:var(--purple);font-size:17px;text-align:center'},'きょうのきもちは？'),h('p',{style:'margin:2px 0 0;font-size:12px;text-align:center'},'えらんだ色とマークが、あなたのオーラになるよ'),stage,moodPicker(draw),
    h('div',{style:'text-align:center;margin-top:12px'},h('button',{class:'btn',onclick:()=>{touchDay('color');touchDay('mood');P('me').todayD=new Date().toDateString();save();closeSheet();show(cur);}},'これにする'))));}
/* ---------- わたしの星 (home) ---------- */
const HOMEPOS=[[50,79,1],[19,67,.88],[81,67,.88],[15,44,.74],[85,44,.74],[28,25,.6],[72,25,.6],[50,17,.5],[11,21,.42],[89,21,.42],[37,11,.36],[63,11,.36]];
let busy=false;
const FARPOS=[[6,10],[94,10],[50,7],[22,13],[78,13],[5,32],[95,32],[4,56],[96,57]];
function drawHome(){const v=$('#v-home');v.innerHTML='';const me=P('me');
  v.append(h('div',{class:'bg',style:`background-image:url(${U('sky')})`}),
   h('div',{class:'top'},h('span',{class:'logo'},'Lila'),h('span',{class:'grow'}),h('button',{class:'chip',onclick:galaxyHelp,'aria-label':'銀河のせつめい'},'？'),h('button',{class:'chip gold',onclick:()=>show('galaxy')},'星をさがす')));
  try{if(!localStorage.getItem('lila-gx')&&!$('#sheet').classList.contains('on'))galaxyHelp();}catch(e){}
  STARS.filter(s=>!s.mem.includes('me')).slice(3,3+FARPOS.length).forEach((s,i)=>{const [x,y]=FARPOS[i];
    v.append(h('button',{class:'star far',style:`left:${x}%;top:${y}%;width:${22+(i%3)*5}px`,'aria-label':'遠くの星をみにいく',onclick:()=>show('galaxy')},h('div',{class:'fl',style:`animation-delay:${-i*.9}s`},img(starImg(s)))));});
  const act=s=>{const t=THREADS.find(t=>t.star===s.id);return t&&t.msgs.length?t.msgs[t.msgs.length-1].ts:0;};
  const js=joined().slice().sort((a,b)=>((unreadStar(b)?1:0)-(unreadStar(a)?1:0))||(act(b)-act(a)));
  js.slice(0,HOMEPOS.length).forEach((s,i)=>{const [x,y,k]=HOMEPOS[i],w=(64+s.lv*7)*k;
    const b=h('button',{class:'star mine'+(s.rest?' rest':''),style:`left:${x}%;top:${y}%;width:${w}px;z-index:${20-i};opacity:${Math.min(1,.55+k*.5)}`,'aria-label':s.name,onclick:()=>fly(s,x,y)},
      h('div',{class:'fl',style:`animation-delay:${-i*1.1}s;position:relative`},img(starImg(s)),bdg(unreadStar(s)),h('div',{class:'nm',style:`font-size:${Math.max(8,11*Math.min(1,k+.15))}px;max-width:${Math.max(84,150*k)}px`,html:s.name+(k>.55?'<br><small>'+count(s)+'人</small>':'')})));const bb=b.querySelector('.bdg');if(bb)bb.style.cssText='top:0;right:0';v.append(b);
    if(k>.7)s.mem.filter(m=>m!=='me').slice(0,1).forEach(m=>{const u=ufo(P(m),40*k);u.style.left=(x+(x<50?12:-12)*k)+'%';u.style.top=(y-9*k)+'%';u.style.zIndex=20-i;v.append(u);});});
  const u=ufo(me,84,me.name);u.classList.add('me');u.id='myufo';u.style.left='50%';u.style.top='48%';u.style.zIndex=30;u.setAttribute('role','button');u.setAttribute('aria-label','じぶんのページへ');u.onclick=()=>{if(!busy)show('me');};v.append(u);
  v.append(h('div',{class:'hint',style:'bottom:6px;line-height:1.5;font-size:10px',html:js.length?(js.length>HOMEPOS.length?'ほかに'+(js.length-HOMEPOS.length)+'この星は「星をさがす」から<br>':'')+'さいきんにぎやかな星ほど、近くに大きく見えるよ':'まだ星に入っていないよ。「星をさがす」で探してみよう'}));}
function fly(s,x,y){if(busy)return;busy=true;const u=$('#myufo');u.style.left=x+'%';u.style.top=(y-3)+'%';
  setTimeout(()=>{u.style.width='30px';u.style.opacity='0';},1150);setTimeout(()=>{busy=false;openStar(s,'home');},1750);}
function openStar(s,from){curStar=s;backTo=from||'home';starTab='info';editing=false;show('star');}

/* ---------- 大きな銀河 ---------- */
let gq='',gg='all',gs='all';
function drawGalaxy(){const v=$('#v-galaxy');v.innerHTML='';
  const scroll=h('div',{id:'gscroll'}),W=v.clientWidth||390,tileH=W*16/9;
  const paint=()=>{scroll.innerHTML='';const q=gq.trim();
    let list=STARS.filter(s=>(gg==='all'||s.genre===gg)&&(!q||s.name.includes(q)||s.wish.includes(q)||gName(s.genre).includes(q)));
    list=list.filter(s=>{const n=count(s);return gs==='all'||(gs==='s'&&n<=5)||(gs==='m'&&n>5&&n<=15)||(gs==='l'&&n>15);});
    const rowsH=Math.max(v.clientHeight||700,210+list.length*46),r=rnd(3),gin=h('div',{id:'gin',style:`height:${rowsH}px;overflow:hidden`});
    for(let i=0;i<Math.ceil(rowsH/tileH);i++){const tl=h('div',{class:'tile',style:`background-image:url(${U('sky')})`});tl.style.filter=GENRES.find(g=>g[0]===gg)[2]||'';gin.append(tl);}
    const gs_=h('div',{id:'gstars'});
    list.forEach((s,i)=>{const x=20+((i*37)%4)*18+r()*6,y=190+i*46,w=30+s.lv*6,mine=s.mem.includes('me');
      gs_.append(h('button',{class:'star'+(mine?' mine':'')+(s.rest?' rest':''),style:`left:${x}%;top:${y}px;width:${w}px`,'aria-label':s.name,onclick:()=>starSheet(s)},
        h('div',{class:'fl',style:`animation-delay:${-(i%7)}s`},img(starImg(s)),h('div',{class:'nm',html:(mine?'★ ':'')+s.name+'<br><small>'+count(s)+'人・'+gName(s.genre)+'</small>'}))));});
    if(!list.length)gs_.append(h('div',{class:'hint',style:'top:230px;font-size:13px;line-height:1.7',html:'その星はまだないみたい。<br>「＋星をつくる」でうまれさせよう'}));
    gin.append(gs_);scroll.append(gin);cnt.textContent=(gg==='all'?'':gName(gg)+'の銀河 ')+'星 '+list.length+'こ';
    chipsG.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===gg));chipsS.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===gs));};
  const cnt=h('span',{class:'chip',style:'background:rgba(109,95,201,.8);color:#fff'});
  const input=h('input',{class:'srch',type:'search',placeholder:'なまえ・ことばでさがす',value:gq,'aria-label':'星をさがす',oninput:e=>{gq=e.target.value;paint();}});
  const chipsG=h('div',{style:'flex-basis:100%;display:flex;gap:6px;overflow-x:auto;padding:2px 0'},GENRES.map(g=>h('button',{class:'chip','data-k':g[0],onclick:()=>{gg=g[0];paint();}},g[1])));
  const chipsS=h('div',{style:'flex-basis:100%;display:flex;gap:6px;overflow-x:auto;padding:2px 0;align-items:center'},[['all','人数ぜんぶ'],['s','〜5人'],['m','6〜15人'],['l','16人〜']].map(g=>h('button',{class:'chip','data-k':g[0],style:'font-size:11px;padding:5px 10px',onclick:()=>{gs=g[0];paint();}},g[1])),h('span',{class:'grow'}),cnt);
  v.append(scroll,h('div',{class:'top',style:'flex-wrap:wrap'},h('button',{class:'chip',onclick:()=>show('home'),'aria-label':'銀河へもどる'},'←'),input,chipsG,chipsS),
   h('button',{class:'chip gold fab',onclick:newStarSheet},'＋ 星をつくる'));paint();}
function starSheet(s){const mine=s.mem.includes('me');
  sheet(h('div',{class:'center'},img(starImg(s),{style:'width:120px'}),h('h2',{style:'margin:6px 0 2px;color:var(--purple);font-size:18px'},s.name),
    h('div',{style:'font-size:13px'},gName(s.genre)+'の銀河 ・ '+count(s)+'人 ・ そだち '+s.lv+' / 10'),h('p',{style:'font-size:13px;margin:8px 0'},'ねがい：'+s.wish),
    h('div',{class:'mlist',style:'justify-content:center;margin:6px 0 12px'},s.mem.slice(0,5).map(m=>h('div',null,face(P(m),40)))),
    h('div',{style:'display:flex;gap:8px'},h('button',{class:'btn ghost',onclick:()=>{closeSheet();openStar(s,'galaxy');}},'のぞいてみる'),
      mine?h('button',{class:'btn ghost',onclick:()=>{leave(s);closeSheet();drawGalaxy();}},'ぬける'):h('button',{class:'btn',onclick:()=>{join(s);closeSheet();openStar(s,'galaxy');}},'なかまになる'))));}
function leave(s){s.mem=s.mem.filter(m=>m!=='me');s.subs=(s.subs||[]).filter(m=>m!=='me');if(s.owner==='me')s.owner=s.subs[0]||s.mem[0]||null;save();}
function join(s){if(!s.mem.includes('me')){s.mem.unshift('me');if(s.n)s.n++;if(!THREADS.some(t=>t.star===s.id))THREADS.push({id:'s-'+s.id,kind:'star',star:s.id,msgs:[]});save();}}
function newStarSheet(){let th=0,ge='nature';const grow_=h('div',{class:'rowx'});const gp=()=>{grow_.innerHTML='';GENRES.slice(1).forEach(g=>grow_.append(h('button',{class:'chip'+(ge===g[0]?' on':''),style:'box-shadow:none;'+(ge===g[0]?'':'background:var(--soft)'),onclick:()=>{ge=g[0];gp();}},g[1])));};gp();const name=h('input',{class:'field',type:'text',placeholder:'たとえば：朝さんぽの星',maxlength:20}),wish=h('input',{class:'field',type:'text',placeholder:'この星のねがい',maxlength:30});
  const row=h('div',{class:'rowx'});const paint=()=>{row.innerHTML='';for(let i=0;i<=12;i++)row.append(h('button',{class:'tile-b'+(th===i?' on':''),onclick:()=>{th=i;paint();},'aria-label':'テーマ'+i},img(i?'th'+p2(i):'st01')));};paint();
  sheet(h('div',null,h('h2',{style:'margin:0 0 6px;color:var(--purple);font-size:17px'},'あたらしい星をつくる'),h('div',{class:'ttl'},'星のなまえ'),name,h('div',{class:'ttl'},'ねがい'),wish,h('div',{class:'ttl'},'ジャンル（どの銀河にうまれる？）'),grow_,h('div',{class:'ttl'},'星のテーマ'),row,
    h('div',{style:'text-align:center;margin-top:12px'},h('button',{class:'btn',onclick:()=>{const n=name.value.trim();if(!n){name.focus();return;}const s={id:'s'+Date.now(),name:n,genre:ge,th,lv:1,bg:BGS[0][0],hue:0,mem:['me'],owner:'me',subs:[],about:wish.value.trim()||'これからみんなでつくる星',welcome:'きょうみがある人ならだれでも',promise:'やさしいきもちで',act:'きょうもたのしんだよ',stamps:0,today:[],seeds:[],wish:wish.value.trim()||'これからみんなで決める',rest:false};STARS.unshift(s);THREADS.push({id:'s-'+s.id,kind:'star',star:s.id,msgs:[]});save();closeSheet();openStar(s,'home');}},'うまれる ✦'))));}

/* ---------- 星の中 ---------- */
let starTab='plaza',editing=false;
const SPOTS=[[50,69],[30,71],[70,71],[40,65],[60,65],[20,75],[80,75],[50,77],[34,79],[66,79]];
function drawStar(){const s=curStar,v=$('#v-star');v.innerHTML='';const mine=s.mem.includes('me');
  const big=['info','look'].includes(starTab);
  const scene=h('div',{id:'scene',class:editing?'edit':'',style:`height:${big?'56%':'30%'}`},h('div',{class:'bg',id:'sbg'}),
    h('div',{class:'top'},h('button',{class:'chip',onclick:()=>show(backTo)},'←'),h('span',{class:'chip',style:'overflow:hidden;text-overflow:ellipsis;max-width:62%'},s.name),h('span',{class:'grow'}),img(starImg(s),{style:'width:38px;filter:drop-shadow(0 0 6px #fff)'})),
    h('div',{id:'dlayer'}),h('div',{id:'mlayer'}));
  const sub=h('div',{class:'sub'},[['info','星のこと'],['talk','おはなし'],['recs','けいじばん'],['tree','みんなの木']].map(([k,l])=>h('button',{class:starTab===k?'on':'',style:'position:relative',onclick:()=>{starTab=k;editing=false;drawStar();}},l,k==='talk'&&unreadStar(s)?h('span',{class:'bdg',style:'top:4px;right:8px'},unreadStar(s)):null)));
  const panel=h('div',{id:'spanel'});v.append(scene,sub,panel);
  requestAnimationFrame(()=>{paintScene();({talk:panelTalk,recs:panelRecs,info:panelInfo,tree:panelTree,look:panelLook})[starTab](panel,s,mine);});}
const BGDY={sea:-14,field:-10,night:8,island:0};
function geo(){const sc=$('#scene'),W=sc.clientWidth,H=sc.clientHeight,ih=W*16/9,dy=BGDY[curStar.bg]||0,fr=.74+dy*.012,off=(ih-H)*fr;return {W,H,ih,off,dy,y:p=>(p+dy)/100*ih-off};}
function paintScene(){const s=curStar,g=geo(),bgEl=$('#sbg');
  bgEl.style.backgroundImage=`url(${U(window.A[s.bg]?s.bg:'island')})`;bgEl.style.backgroundSize='100% auto';bgEl.style.backgroundPosition=`center ${-g.off}px`;bgEl.style.filter=HUES[s.hue][1]+(s.rest?' saturate(.35) brightness(1.06)':'');
  const big=['info','look'].includes(starTab),k=big?1:.8;
  const ml=$('#mlayer');ml.innerHTML='';
  s.mem.slice(0,10).map((m,i)=>({p:P(m),sp:SPOTS[i]})).sort((a,b)=>a.sp[1]-b.sp[1]).forEach(({p,sp},i)=>{
    const w=g.W*(.105+(sp[1]-64)*.0022)*k;
    ml.append(h('button',{class:'member',style:`left:${sp[0]}%;top:${g.y(sp[1])}px;z-index:${Math.round(sp[1]*10)}`,'aria-label':p.name+'のプロフィール','data-id':p.id,onclick:()=>profile(p,curStar)},
      h('div',{class:'hop',style:`animation-delay:${-i*.4}s`},avatar(p,w)),h('span',{class:'nm'},p.id==='me'?'わたし':p.name)));});
  paintDeco();}
function paintDeco(){const s=curStar,g=geo(),dl=$('#dlayer');dl.innerHTML='';const list=DECO[s.id]||(DECO[s.id]=[]),k=['info','look'].includes(starTab)?1:.8;
  list.forEach((d,idx)=>{const w=g.W*(d.k==='an'?.1:.15)*(1+(d.y-64)*.02)*k;
    const el=h('div',{class:'deco',style:`width:${w}px;left:${d.x}%;top:${g.y(d.y)}px;z-index:${Math.round(d.y*10)}`},img(d.k+p2(d.i)));
    if(editing){let sx=null,sy,moved,last=0;
      el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);sx=e.clientX;sy=e.clientY;moved=false;};
      el.onpointermove=e=>{if(sx==null)return;if(Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>4)moved=true;if(!moved)return;const r=$('#scene').getBoundingClientRect(),ih=g.ih,off=g.off;
        d.x=Math.min(95,Math.max(5,(e.clientX-r.left)/g.W*100));d.y=Math.min(82,Math.max(55,(e.clientY-r.top+off+10)/ih*100-g.dy));el.style.left=d.x+'%';el.style.top=g.y(d.y)+'px';};
      el.onpointerup=()=>{sx=null;const now=Date.now();if(!moved&&now-last<380){list.splice(idx,1);save();paintDeco();return;}last=now;if(moved){save();paintDeco();}};}
    dl.append(el);});}
function panelPlaza(panel,s,mine){
  if(!editing){panel.append(h('div',{class:'ttl'},'きもちをおくる ',h('small',null,'アバターをタップするとプロフィール')),
    h('div',{class:'rowx'},Array.from({length:16},(_,i)=>h('button',{class:'tile-b',onclick:()=>pop(i+1),'aria-label':'スタンプ'+(i+1)},img('sp'+p2(i+1))))),
    mine?h('div',{style:'margin-top:8px'},isAdmin(s)?h('button',{class:'btn ghost',onclick:()=>{editing=true;drawStar();}},'ひろばをかざる'):h('span',{style:'font-size:12px'},'ひろばのかざりつけは、代表と副代表ができるよ')):h('div',{style:'margin-top:8px;display:flex;gap:8px;align-items:center'},h('span',{style:'font-size:12px'},'のぞいているところ'),h('button',{class:'btn',onclick:()=>{join(s);drawStar();}},'なかまになる')));}
  else{panel.append(h('div',{class:'ttl'},'どうぶつ ',h('small',null,'タップで置く・ドラッグで動かす・2回タップで片づける（'+decoMax(s)+'こまで）')),
    h('div',{class:'rowx'},Array.from({length:16},(_,i)=>h('button',{class:'tile-b',onclick:()=>addDeco('an',i+1),'aria-label':'どうぶつ'+(i+1)},img('an'+p2(i+1))))),
    h('div',{class:'ttl'},'かざり'),h('div',{class:'rowx'},Array.from({length:16},(_,i)=>h('button',{class:'tile-b',onclick:()=>addDeco('dc',i+1),'aria-label':'かざり'+(i+1)},img('dc'+p2(i+1))))),
    h('div',{style:'margin-top:6px'},h('button',{class:'btn',onclick:()=>{editing=false;drawStar();}},'できた')));}}
function addDeco(k,i){const l=DECO[curStar.id]||(DECO[curStar.id]=[]);if(l.length>=decoMax(curStar))return;l.push({k,i,x:20+Math.random()*60,y:60+Math.random()*8});save();paintDeco();}
function pop(i){const m=document.querySelector('.member[data-id="me"]')||document.querySelector('.member');if(!m)return;const d=h('div',{class:'pop',style:`left:${m.style.left};top:${parseFloat(m.style.top)-m.offsetHeight+10}px`},img('sp'+p2(i)));$('#mlayer').append(d);setTimeout(()=>d.remove(),2400);
  const t=THREADS.find(t=>t.star===curStar.id);if(t)t.msgs.push({f:'me',t:'stamp',v:i,ts:Date.now(),read:true});}
function panelTalk(panel,s,mine){const t=THREADS.find(t=>t.star===s.id)||{msgs:[]};t.unread=0;badges();panel.style.padding='0';chatUI(panel,t,mine);}
let bfil='all';
const BK={note:'メモ',place:'ばしょ',thing:'おすすめ',photo:'アルバム'};
function panelRecs(panel,s,mine){const list=RECS[s.id]||(RECS[s.id]=[]);
  panel.append(h('div',{class:'ttl'},'けいじばん ',h('small',null,'流れていかない、みんなで何度も見るページ')),
    h('div',{class:'rowx'},[['all','ぜんぶ'],['note','メモ'],['place','ばしょリスト'],['thing','おすすめ'],['photo','アルバム']].map(([k,l])=>h('button',{class:'chip'+(bfil===k?' on':''),style:'box-shadow:none;font-size:12px;padding:5px 11px;'+(bfil===k?'':'background:var(--soft)'),onclick:()=>{bfil=k;drawStar();}},l))));
  if(mine){const t=h('input',{class:'field',type:'text',placeholder:'タイトル（例：草千里ヶ浜／12月のあつまり）',maxlength:24,'aria-label':'タイトル'}),n=h('input',{class:'field',type:'text',placeholder:'ひとこと',maxlength:60,'aria-label':'ひとこと'});let kind=bfil==='all'?'note':bfil,ph=null;
    const kinds=h('div',{style:'display:flex;gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap'});const pk=()=>{kinds.innerHTML='';Object.keys(BK).forEach(k=>kinds.append(h('button',{class:'chip'+(kind===k?' on':''),style:'box-shadow:none;font-size:12px;padding:5px 10px;background:'+(kind===k?'':'var(--soft)'),onclick:()=>{kind=k;pk();}},BK[k])));
      const f=h('input',{type:'file',accept:'image/*',style:'display:none',onchange:e=>{const x=e.target.files[0];if(x){ph=URL.createObjectURL(x);if(kind==='note')kind='photo';pk();}}});kinds.append(f,h('button',{class:'chip',style:'box-shadow:none;font-size:12px;padding:5px 10px;background:var(--soft)',onclick:()=>f.click()},ph?'写真 ✓':'写真をつける'),h('span',{class:'grow'}),h('button',{class:'btn',style:'padding:6px 14px',onclick:()=>{if(!t.value.trim()&&!ph){t.focus();return;}list.unshift({k:kind,t:t.value.trim()||'しゃしん',n:n.value.trim(),by:'me',ph});save();bfil=bfil==='all'?'all':kind;drawStar();}},'はる'));};pk();
    panel.append(h('div',{class:'card'},t,n,kinds));}
  const show_=list.filter(r=>bfil==='all'||r.k===bfil||(bfil==='photo'&&r.ph));
  if(!show_.length)panel.append(h('p',{style:'font-size:13px'},'まだなにもないよ。'));
  if(bfil==='photo'){panel.append(h('div',{style:'display:grid;grid-template-columns:repeat(3,1fr);gap:6px'},show_.filter(r=>r.ph).map(r=>h('img',{src:r.ph,alt:r.t,style:'width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px'}))));if(!show_.some(r=>r.ph)&&show_.length)panel.append(h('p',{style:'font-size:13px'},'写真はまだないよ。'));return;}
  show_.forEach(r=>{const p=P(r.by);panel.append(h('div',{class:'card'},h('span',{class:'tag'},BK[r.k]||'メモ'),h('h3',{style:'display:inline'},r.t),r.n&&h('p',null,r.n),r.ph&&h('img',{class:'ph',src:r.ph,alt:''}),
    h('div',{class:'by'},face(p,22),p.id==='me'?'わたし':p.name,h('span',{class:'grow'}),r.k==='place'&&h('a',{href:'https://www.google.com/maps/search/'+encodeURIComponent(r.t),target:'_blank',rel:'noopener'},'地図でみる'))));});}
function panelInfo(panel,s,mine){const adm=mine&&isAdmin(s),own=role(s,'me')==='owner',me=P('me'),q=sq(s);
  const bd=id=>{const r=role(s,id);return r==='owner'?h('span',{class:'badge'},'代表'):r==='sub'?h('span',{class:'badge sub'},'副代表'):null;};
  panel.append(h('div',{class:'card'},h('h3',{style:'font-size:16px'},s.name),h('div',{style:'font-size:11px;margin-bottom:4px'},gName(s.genre)+'の銀河・なかま'+count(s)+'人'),
    [['どんな星？',s.about],['こんな人、かんげい',s.welcome],['星のやくそく',s.promise],['星のねがい',s.wish]].map(([l,t])=>[h('div',{class:'ttl',style:'margin:6px 0 0'},l),h('p',{style:'margin:0'},t)]),
    adm?h('div',{style:'margin-top:10px'},h('button',{class:'btn ghost',style:'padding:6px 14px;font-size:13px',onclick:()=>{starTab='look';editing=true;drawStar();}},'星のもようがえ')):null));
  panel.append(h('div',{class:'card'},h('div',{style:'display:flex;gap:10px;align-items:center'},img(starImg(s),{style:'width:64px'}),h('div',{style:'flex:1'},h('div',{class:'ttl',style:'margin:0'},'星のそだちぐあい '+s.lv+' / 10'),
     false?h('input',{type:'range',min:1,max:10,value:s.lv,style:'width:100%;accent-color:var(--purple)','aria-label':'星の段階（試作用）',oninput:e=>{s.lv=+e.target.value;},onchange:()=>{save();drawStar();}}):h('div',{class:'bar',style:'margin:4px 0'},h('i',{style:`width:${s.lv*10}%`})),
     null))),
   h('div',{class:'ttl'},'なかま '+count(s)+'人'),h('div',{class:'mlist'},s.mem.map(m=>{const p=P(m);return h('button',{onclick:()=>profile(p,s)},face(p,44),p.id==='me'?'わたし':p.name,bd(m));})));
  panel.append(panel.children[1]);
  const done=s.stampDay===today(),left=6-(s.stamps%6);
  panel.append(h('div',{class:'card',style:'margin-top:10px'},h('h3',null,'みんなのスタンプ'),h('p',{style:'font-size:11px'},'1日1回、みんなでスタンプをおして星をそだてよう'),
    h('div',{style:'display:flex;align-items:center;gap:10px;margin-top:8px'},h('div',{style:'flex:1;min-width:0'},h('div',{style:'font-weight:700;color:#55507a;font-size:14px'},'「'+s.act+'」'),h('div',{style:'display:flex;align-items:center;gap:4px;margin-top:4px;font-size:11px'},'きょう：',s.today.map(m=>face(P(m),24)),s.today.length?s.today.length+'人':'まだだれも')),
      mine?h('button',{class:'btn'+(done?' ghost':''),style:'flex:none',disabled:done?'':null,onclick:()=>{s.stampDay=today();if(!s.today.includes('me'))s.today.push('me');s.stamps++;P('me').pressed++;if(s.stamps%6===0&&s.lv<10)s.lv++;save();drawStar();}},done?'おしたよ ✓':'スタンプをおす'):null),
    h('div',{class:'rally',style:'margin-bottom:2px'},Array.from({length:6},(_,i)=>h('span',{class:i<s.stamps%6?'on':''},i<s.stamps%6?img('cs'+p2([5,1,9,7,12,4][i])):null)),h('span',{class:'goal'},s.lv<10?'そだつ':'MAX')),
    h('div',{style:'font-size:11px'},'これまでのスタンプ '+s.stamps+'こ。'+(s.lv<10?'あと'+left+'こで、星がそだち'+(s.lv+1)+'になるよ':'')),
    adm?[h('div',{class:'ttl'},'スタンプのことば（代表・副代表がきめる）'),h('input',{class:'field',type:'text',value:s.act,maxlength:20,'aria-label':'スタンプのことば',onchange:e=>{const v=e.target.value.trim();if(v){s.act=v;save();drawStar();}}})]:null));
  if(!mine){panel.append(h('div',{style:'margin-top:10px'},h('button',{class:'btn',onclick:()=>{join(s);drawStar();}},'なかまになる')));return;}
  me.sp=me.sp||{};const cur0=me.sp[s.id]||{};
  const spf=(label,key)=>[h('div',{class:'ttl'},label),h('input',{class:'field',type:'text',value:cur0[key]||'',maxlength:40,'aria-label':label,onchange:e=>{(me.sp[s.id]=me.sp[s.id]||{})[key]=e.target.value.trim();save();}})];
  panel.append(h('div',{class:'card',style:'margin-top:10px;background:#fff8e6'},h('h3',null,'この星でのわたし'),h('p',{style:'font-size:11px'},'この星のなかまにだけ見える、追加のプロフィール'),...spf(q[0],'why'),...spf(q[1],'ideal')));
  if(!adm){panel.append(h('p',{style:'font-size:12px;margin:10px 0 0'},'この星の背景・色あい・見た目・プロフィールの質問は、代表と副代表が決めるよ。'),
    h('div',{style:'margin-top:12px'},h('button',{class:'btn ghost',onclick:()=>{leave(s);show('home');}},'この星をぬける')));return;}
  panel.append(h('div',{class:'ttl',style:'margin-top:14px;font-size:14px'},'星の設定 ',h('span',{class:'badge'+(own?'':' sub')},own?'代表':'副代表'),h('small',null,' 代表と副代表だけが変えられるよ')));
  const qf=(label,i)=>[h('div',{class:'ttl'},label),h('input',{class:'field',type:'text',value:q[i],maxlength:24,'aria-label':label,onchange:e=>{const v=e.target.value.trim();if(!v)return;s.q=sq(s).slice();s.q[i]=v;save();drawStar();}})];
  const af=(label,key,max)=>[h('div',{class:'ttl'},label),h('input',{class:'field',type:'text',value:s[key]||'',maxlength:max,'aria-label':label,onchange:e=>{const v=e.target.value.trim();if(v){s[key]=v;save();drawStar();}}})];
  panel.append(h('div',{class:'card'},h('h3',null,'星のしょうかい'),...af('どんな星？','about',40),...af('こんな人、かんげい','welcome',40),...af('星のやくそく','promise',40),...af('星のねがい','wish',30)));
  panel.append(h('div',{class:'card'},h('h3',null,'「この星でのわたし」の質問'),...qf('質問1',0),...qf('質問2',1)));
  if(own)panel.append(h('div',{class:'ttl'},'副代表をえらぶ ',h('small',null,'タップでつける・はずす')),h('div',{class:'mlist'},s.mem.filter(m=>m!=='me').map(m=>{const p=P(m),on=s.subs.includes(m);const b=h('button',{style:on?'':'opacity:.45','aria-pressed':on?'true':'false',onclick:()=>{on?s.subs.splice(s.subs.indexOf(m),1):s.subs.push(m);save();drawStar();}},face(p,40),p.name);return b;})));
  panel.append(h('div',{style:'margin-top:12px;display:flex;gap:8px;flex-wrap:wrap'},h('button',{class:'btn',onclick:()=>{starTab='look';editing=true;drawStar();}},'星のもようがえ'),h('button',{class:'btn ghost',onclick:()=>{leave(s);show('home');}},'この星をぬける')));}
function panelLook(panel,s,mine){if(!(mine&&isAdmin(s))){starTab='info';editing=false;drawStar();return;}
  panel.append(h('div',{style:'display:flex;align-items:center;gap:8px'},h('div',{class:'ttl',style:'flex:1;font-size:15px;margin:0'},'星のもようがえ'),h('button',{class:'btn',style:'padding:6px 16px',onclick:()=>{starTab='info';editing=false;drawStar();}},'できた')));
  panel.append(h('p',{style:'font-size:12px;margin:10px 0 0'},'星がそだつほど、背景・色あい・見た目・かざれる数がふえるよ（いま：そだち'+s.lv+'、かざり'+decoMax(s)+'こまで）'));
  const row=(title,items,isOn,pick,render,req)=>{panel.append(h('div',{class:'ttl'},title),h('div',{class:'rowx'},items.map((it,i)=>lockBtn(h('button',{class:'tile-b'+(isOn(it,i)?' on':''),style:'width:auto;min-width:52px;padding:0 8px;font-size:12px;font-weight:700',onclick:()=>{pick(it,i);save();drawStar();}},render(it,i)),req(it,i),s.lv))));};
  row('けしき',BGS,b=>s.bg===b[0],b=>{s.bg=b[0];},b=>h('span',null,b[1]),b=>BGLV[b[0]]||1);
  row('色あい',HUES,(x,i)=>s.hue===i,(x,i)=>{s.hue=i;},x=>h('span',null,x[0]),(x,i)=>HUELV[i]);
  row('星の見た目',Array.from({length:13},(_,i)=>i),i=>s.th===i,i=>{s.th=i;},i=>img(i?'th'+p2(i):'st'+p2(s.lv)),i=>thLv(i));
  const tray=(title,k,n)=>{if(!window.A[k+'01'])return;panel.append(h('div',{class:'ttl'},title),h('div',{class:'rowx'},Array.from({length:n},(_,i)=>h('button',{class:'tile-b',onclick:()=>addDeco(k,i+1),'aria-label':title+(i+1)},img(k+p2(i+1))))));};
  panel.append(h('div',{class:'ttl',style:'margin-top:14px;font-size:14px'},'おくもの ',h('small',null,'タップで置く・ドラッグで動かす・2回タップで片づける（'+decoMax(s)+'こまで）')));
  tray('どうぶつ','an',16);tray('しょくぶつ','pl',16);tray('かざり','dc',16);
  panel.append(h('label',{style:'display:flex;gap:6px;align-items:center;font-size:13px;margin-top:10px'},h('input',{type:'checkbox',checked:s.rest?'':null,onchange:e=>{s.rest=e.target.checked;save();drawStar();}}),'しばらくお休み中（色がうすくなる）'));}
function panelTree(panel,s,mine){const adm=mine&&isAdmin(s),tot=s.seeds.reduce((a,x)=>a+x.stage+1,0),bloom=s.seeds.filter(x=>x.stage===3).length,w=70+Math.min(tot,14)*11;
  panel.append(h('div',{class:'center',style:`padding:10px 0 4px;background:linear-gradient(#eaf6e4,#fffaf2);border-radius:18px;margin-bottom:8px`},h('div',{style:'position:relative;display:inline-block'},img(tot?'dc05':'st04',{style:`width:${w}px;transition:width .5s`}),Array.from({length:Math.min(bloom,5)},(_,i)=>img('mk11',{style:`position:absolute;width:26px;left:${[20,62,40,8,74][i]}%;top:${[18,24,4,44,48][i]}%`}))),
    h('div',{class:'ttl',style:'margin:2px 0 0'},'みんなの木'),h('div',{style:'font-size:11px;padding:0 12px 6px'},tot?'たねが '+s.seeds.length+'こ。そだつほど木が大きくなって、花がさくよ':'まだ芽がでたところ。たねをまいて、みんなで木をそだてよう')));
  const seedCard=h('div',{class:'card'},h('h3',null,'みんなのたね'),h('p',{style:'font-size:11px'},'この星でいっしょにやってみたいこと。たねをまいて、みんなでそだてよう'));
  s.seeds.forEach(sd=>{const inn=sd.mem.includes('me'),can=sd.by==='me'||adm;seedCard.append(h('div',{style:'display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid #f0e9f8'},h('div',{class:'center',style:'flex:none;width:46px;font-size:10px;font-weight:700;color:var(--purple)'},img(STIMG[sd.stage],{style:'width:40px'}),STAGES[sd.stage]),
    h('div',{style:'flex:1;min-width:0'},h('b',{style:'color:#55507a;font-size:14px'},sd.t),sd.n&&h('p',null,sd.n),h('div',{style:'display:flex;align-items:center;gap:4px;margin-top:4px;flex-wrap:wrap'},sd.mem.map(m=>face(P(m),24)),h('span',{style:'font-size:11px'},sd.mem.length+'人'),h('span',{class:'grow'}),
      mine?h('button',{class:'chip'+(inn?' on':''),style:'box-shadow:none;font-size:12px;padding:4px 10px;'+(inn?'':'background:var(--soft)'),'aria-pressed':inn?'true':'false',onclick:()=>{inn?sd.mem.splice(sd.mem.indexOf('me'),1):sd.mem.push('me');save();drawStar();}},inn?'いっしょにやる ✓':'いっしょにやる'):null,
      mine&&can&&sd.stage<3?h('button',{class:'chip gold',style:'box-shadow:none;font-size:12px;padding:4px 10px',onclick:()=>{sd.stage++;save();drawStar();}},'そだった！'):null))));});
  if(!s.seeds.length)seedCard.append(h('p',null,'まだたねはないよ。'));
  if(mine){const st=h('input',{class:'field',type:'text',placeholder:'やってみたいこと（例：みんなで朝さんぽ）',maxlength:24,'aria-label':'たねのなまえ'}),sn=h('input',{class:'field',type:'text',placeholder:'ひとこと',maxlength:40,'aria-label':'たねのひとこと'});
    seedCard.append(h('div',{class:'ttl'},'たねをまく'),st,sn,h('div',{style:'text-align:right;margin-top:6px'},h('button',{class:'btn',style:'padding:6px 14px',onclick:()=>{if(!st.value.trim()){st.focus();return;}s.seeds.push({t:st.value.trim(),n:sn.value.trim(),by:'me',mem:['me'],stage:0});save();drawStar();}},'まく')));}
  panel.append(seedCard);
}
/* ---------- プロフィール ---------- */
function profile(p,star){setTimeout(()=>{const c=COLORS[(p.fav||p.color)-1];$('#sheetin').style.background=`linear-gradient(${c}aa,${c}33 150px,rgba(255,250,242,0) 300px),#fffaf2`;},0);
  const isMe=p.id==='me',stars=STARS.filter(s=>s.mem.includes(p.id)).slice(0,6),sp=star&&spOf(p,star),q=star&&sq(star);
  sheet(h('div',{class:'center'},h('div',{style:'height:190px;display:flex;align-items:center;gap:26px'},avatar(p,120),(()=>{const u=ufo({skin:p.skin,h:p.h,b:p.b,ufo:p.ufo,ex:p.ex},92);u.style.cssText+=';position:relative;transform:none;left:auto;top:auto;margin-top:30px';return u;})()),
    h('h2',{style:'margin:4px 0 0;color:var(--purple);font-size:18px'},p.name),h('span',{class:'chip',style:'box-shadow:none;background:var(--soft);font-size:11px;padding:2px 10px;margin:2px 0'},'★ '+(isMe?'Lv'+myStats().auto+' '+myStats().title:'Lv'+lvOfPts(p.pts)+' '+titleOf(lvOfPts(p.pts)))),star&&role(star,p.id)==='owner'&&h('span',{class:'badge'},'この星の代表'),star&&role(star,p.id)==='sub'&&h('span',{class:'badge sub'},'この星の副代表'),h('div',{style:'font-size:12px'},'きょうは「'+MOOD(p.mood)[1]+'」'),
    p.word&&h('div',{class:'bubble',style:'margin-top:8px'},p.word),
    h('div',{style:'margin-top:8px'},h('button',{class:'sndb',onclick:()=>playSound(p.sound)},'▶ きょうの音「'+SOUNDS[p.sound][0]+'」')),
    
    star&&h('div',{class:'card',style:'width:100%;text-align:left;margin-top:10px;background:#fff8e6'},h('div',{style:'display:flex;gap:6px;align-items:center'},img(starImg(star),{style:'width:28px'}),h('h3',{style:'font-size:13px'},'この星でのプロフィール')),
      sp?[h('div',{class:'ttl'},q[0]),h('p',null,sp.why||'—'),h('div',{class:'ttl'},q[1]),h('p',null,sp.ideal||'—')]:h('p',null,isMe?'まだ書いていないよ。「星のこと」から書けるよ':'まだ書いていないみたい')),
    h('div',{class:'card',style:'width:100%;text-align:left;margin-top:10px'},p.intro&&[h('div',{class:'ttl',style:'margin-top:0'},'自己紹介'),h('p',null,p.intro)],h('div',{class:'ttl',style:p.intro?'':'margin-top:0'},'すきなもの'),h('p',null,p.likes),h('div',{class:'ttl'},'ゆめ'),h('p',null,p.wish),p.now&&[h('div',{class:'ttl'},'いまやっていること'),h('p',null,p.now)],p.hobby&&[h('div',{class:'ttl'},'すきなこと'),h('p',null,p.hobby)],p.together&&[h('div',{class:'ttl'},'みんなでやりたいこと'),h('p',null,p.together)],p.wantf&&[h('div',{class:'ttl'},'こんなともだちがほしい'),h('p',null,p.wantf)],
      h('div',{class:'ttl'},'はいっている星'),h('div',{class:'rowx'},stars.map(s=>h('button',{class:'tile-b',title:s.name,'aria-label':s.name,onclick:()=>{closeSheet();openStar(s,cur==='star'?backTo:cur);}},img(starImg(s)))))),
    isMe?h('button',{class:'btn',onclick:()=>{closeSheet();show('prof');}},'プロフィールをなおす'):isFriend(p.id)?h('button',{class:'btn',onclick:()=>{closeSheet();openDM(p);}},'おはなしする'):P('me').reqOut.includes(p.id)?h('span',{class:'chip',style:'box-shadow:none;background:var(--soft)'},'ともだち申請中…'):h('button',{class:'btn',onclick:()=>reqSheet(p)},'ともだち申請する')));}
function openDM(p){let t=THREADS.find(t=>t.kind==='dm'&&t.who[0]===p.id);if(!t){t={id:'d-'+p.id,kind:'dm',who:[p.id],msgs:[]};THREADS.unshift(t);}curThread=t;show('chat');}

/* ---------- トーク ---------- */
function tName(t){return t.kind==='dm'?P(t.who[0]).name:t.kind==='group'?t.name:STARS.find(s=>s.id===t.star).name;}
function preview(m){if(!m)return h('span',null,'まだなにもないよ');const who=m.f==='me'?'':P(m.f).name+'：';
  if(m.t==='stamp')return h('span',{class:'p'},who,img('sp'+p2(m.v)));if(m.t==='color')return h('span',{class:'p'},who,cnode(m.v,20));
  return h('span',{class:'p'},who+({voice:'こえ',photo:'しゃしん',draw:'おえかき',self:'じぶんスタンプ'}[m.t]||m.v));}
let tmode='float';
function tIcon(t,sz){if(t.kind==='dm')return face(P(t.who[0]),sz);if(t.kind==='group'){const ic=h('div',{class:'stack',style:`width:${sz}px;height:${sz}px`}),k=sz/46;t.who.slice(0,3).forEach((w,i)=>{const f=face(P(w),28*k);f.style.left=[0,18,9][i]*k+'px';f.style.top=[0,0,18][i]*k+'px';ic.append(f);});return ic;}
  return h('div',{style:`width:${sz}px;height:${sz}px;display:flex;align-items:center;justify-content:center;flex:none`},img(starImg(STARS.find(s=>s.id===t.star)),{style:`max-width:${sz}px;max-height:${sz}px`}));}
let tfil='all';
function sayNode(t,m,k,mb){const fs=Math.max(9,12*k),S=Math.max(26,46*k);
  const who=m&&m.f!=='me'&&t.kind!=='dm'?h('span',{style:'flex:none'},P(m.f).name+'：'):null;let c,big=true;
  if(!m){c=h('span',null,'まだなにもないよ');big=false;}
  else if(m.t==='stamp')c=img('sp'+p2(m.v),{alt:'スタンプ',style:`height:${S}px;width:auto;display:block`});
  else if(m.t==='self'){c=selfStamp(P(m.f),m.v,S);c.style.flex='none';}
  else if(m.t==='color')c=cnode(m.v,S*.7);
  else if(m.t==='voice')c=h('span',{class:'vmark','aria-label':'こえ',style:`height:${S*.6}px`},[.5,.9,.6,1,.7,.4,.8].map((x,i)=>h('i',{style:`height:${S*.6*x}px;animation-delay:${-i*.17}s`})),h('span',{style:'margin-left:4px'},'こえ'));
  else if(m.t==='photo'||m.t==='draw')c=h('img',{src:m.v,alt:m.t==='photo'?'しゃしん':'おえかき',style:`height:${S}px;max-width:${S*1.3}px;object-fit:cover;border-radius:8px;display:block;background:#fff`});
  else{c=h('span',{style:'overflow:hidden;text-overflow:ellipsis'},m.v);big=false;}
  return h('div',{style:`display:flex;flex-direction:column;align-items:center;max-width:100%;margin-bottom:${mb}px`},h('div',{class:'say'+(big?' big':''),style:`font-size:${fs}px;margin-bottom:0;max-width:100%;`+(big?'':`height:${Math.max(20,28*k)}px`)},who,c),h('div',{class:'stail'}));}
const ago=ts=>{if(!ts)return '';const d=Math.floor((Date.now()-ts)/86400000);return d>=1?d+'日まえ':hm(ts);};
function drawTalks(){const v=$('#v-talks');v.innerHTML='';const open=t=>{curThread=t;show('chat');};
  const last=t=>t.msgs.length?t.msgs[t.msgs.length-1].ts:0;
  const all=THREADS.filter(t=>t.kind!=='star'||STARS.find(s=>s.id===t.star&&s.mem.includes('me')));
  const items=all.filter(t=>tfil==='all'||t.kind===tfil).sort((a,b)=>((b.unread?1:0)-(a.unread?1:0))||(last(b)-last(a)));
  const un=k=>all.filter(t=>k==='all'||t.kind===k).reduce((a,t)=>a+(t.unread||0),0);
  const hd=h('div',{class:'hd',style:'border-bottom:0'},h('h1',null,'おはなし'),h('button',{class:'chip',style:'box-shadow:none;background:var(--soft)',onclick:newGroup},'＋グループ'),h('button',{style:'position:relative;flex:none','aria-label':'おしらせ'+(newsN()?' '+newsN()+'件':''),onclick:()=>show('news')},img('ic14',{style:'height:34px;display:block'}),newsN()?h('span',{class:'bdg',style:'top:-4px;right:-6px'},newsN()):null));
  const fil=h('div',{class:'tfil'},[['all','ぜんぶ'],['dm','ともだち'],['group','グループ'],['star','星']].map(([k,l])=>h('button',{class:'chip'+(tfil===k?' on':''),style:'box-shadow:none;font-size:12px;padding:5px 12px;'+(tfil===k?'':'background:var(--soft)'),'aria-pressed':tfil===k?'true':'false',onclick:()=>{tfil=k;drawTalks();}},l+(un(k)?' '+un(k):''))));
  const seg=h('div',{class:'seg',role:'group','aria-label':'見えかたをきりかえる'},[['float','イラスト'],['list','リスト']].map(([k,l])=>h('button',{class:tmode===k?'on':'','aria-pressed':tmode===k?'true':'false',onclick:()=>{tmode=k;drawTalks();}},l)));
  const mini=(p,W)=>{const u=ufo({skin:p.skin,h:p.h,b:p.b,ufo:p.ufo,ex:p.ex},W);u.style.cssText+=';position:relative;transform:none;left:auto;top:auto';return h('div',{class:'mini',style:`width:${W+6}px;height:${W*1.05}px`},u);};
  const wrap=h('div',{style:`position:relative;flex:1;min-height:0;background:url(${U('sky')}) center/cover`});
  if(tmode==='list'){const list=h('div',{class:'list skyl',style:'position:absolute;inset:0;padding-bottom:64px'});
    items.forEach(t=>list.append(h('button',{class:'rowi'+(t.unread?' new':''),onclick:()=>open(t)},t.kind==='dm'?mini(P(t.who[0]),50):tIcon(t,50),h('div',{style:'min-width:0;flex:1'},h('div',{class:'n'},tName(t)),h('div',{class:'p'},preview(t.msgs[t.msgs.length-1]))),h('span',{style:'font-size:10px;color:#9a94b5;flex:none'},ago(last(t))),bdg(t.unread))));
    if(!items.length)list.append(h('div',{class:'hint',style:'top:40%'},'まだなにもないよ'));
    wrap.append(list,seg);v.append(hd,fil,wrap);return;}
  const vh=(v.clientHeight||700)-96,r=rnd(11),pos=[];let up=vh*.46;
  items.forEach((t,i)=>{const k=Math.max(.36,1-i*.1);if(i)up+=64*k+38;pos.push([i?50+(i%2?-1:1)*(21+r()*7):50,up,k]);});
  const H=Math.max(vh,up+130),fin=h('div',{id:'flin',style:`height:${H}px`});
  items.forEach((t,i)=>{const [x,u,k]=pos[i],W=112*k,bw=Math.max(104,170*k);
    const lm=t.msgs[t.msgs.length-1];let ic;
    if(t.kind==='dm'){ic=ufo(P(t.who[0]),W);ic.style.cssText+=';position:relative;transform:none;left:auto;top:auto';}
    else if(t.kind==='group'){ic=h('div',{style:`position:relative;width:${W*1.5}px;height:${W*1.05}px`});[[50,30],[27,66],[73,66]].forEach(([gx,gy],j)=>{const w=t.who[j];if(!w)return;const g=ufo(P(w),W*.6);g.style.left=gx+'%';g.style.top=gy+'%';g.querySelector('.in').style.animationDelay=(-j*.9)+'s';ic.append(g);});}
    else ic=img(starImg(STARS.find(s=>s.id===t.star)),{style:`width:${W}px;display:block;filter:drop-shadow(0 0 8px rgba(255,255,255,.6))`});
    fin.append(h('button',{class:'fb'+(t.unread?' new':''),style:`left:${x}%;top:${H-u-70*k}px;margin-left:${-bw/2}px;z-index:${100-i};width:${bw}px;animation-delay:${-i*.8}s`,'aria-label':tName(t)+(t.unread?' あたらしいおはなし'+t.unread+'件':''),onclick:()=>open(t)},
      sayNode(t,lm,k,t.kind==='dm'?W*.2:4),h('div',{class:'ic'},ic,bdg(t.unread)),h('div',{class:'n',style:`font-size:${Math.max(9,12*k)}px;margin-top:4px`},tName(t)+(t.kind==='group'?'（'+(t.who.length+1)+'人）':'')),h('div',{style:`font-size:${Math.max(8,10*k)}px;color:#fff;opacity:.9;text-shadow:0 1px 4px rgba(70,50,150,.95)`},ago(last(t)))));});
  if(!items.length)fin.append(h('div',{class:'hint',style:'top:40%'},tfil==='all'?'ともだちができると、ここにUFOがやってくるよ':'まだなにもないよ'));
  else fin.append(h('div',{class:'hint',style:`top:${H-74}px;position:absolute;font-size:10px`,html:'上にスクロールすると、遠くのみんなに会えるよ'}));
  const fl=h('div',{id:'fl'},fin);wrap.append(fl,seg);v.append(hd,fil,wrap);fl.scrollTop=fl.scrollHeight;}
function newGroup(){const pick=new Set(),name=h('input',{class:'field',type:'text',placeholder:'グループのなまえ',maxlength:16}),box=h('div',{class:'mlist',style:'margin-top:8px'});
  PEOPLE.filter(p=>isFriend(p.id)).forEach(p=>{const b=h('button',{onclick:()=>{pick.has(p.id)?pick.delete(p.id):pick.add(p.id);b.style.opacity=pick.has(p.id)?1:.4;}},face(p,44),p.name);b.style.opacity=.4;box.append(b);});
  sheet(h('div',null,h('h2',{style:'margin:0 0 6px;color:var(--purple);font-size:17px'},'グループをつくる'),name,h('div',{class:'ttl'},'だれと？'),box,h('div',{style:'text-align:center;margin-top:12px'},h('button',{class:'btn',onclick:()=>{if(!pick.size)return;const t={id:'g-'+Date.now(),kind:'group',name:name.value.trim()||'あたらしいグループ',who:[...pick],msgs:[]};THREADS.unshift(t);closeSheet();curThread=t;show('chat');save();}},'つくる'))));}
function drawChat(){const v=$('#v-chat'),t=curThread;v.innerHTML='';t.unread=0;let art=false;
  const body=h('div',{style:'flex:1;display:flex;flex-direction:column;min-height:0'});
  const artBtn=h('button',{class:'chip',style:'box-shadow:none;background:var(--soft)',onclick:()=>{art=!art;artBtn.classList.toggle('on',art);body.querySelector('#msgs').style.display=art?'none':'';const a=body.querySelector('#art');a.style.display=art?'flex':'none';if(art)paintArt(a,t);}},'アートでみる');
  v.append(h('div',{class:'hd',style:t.kind==='dm'?'border-bottom:0':''},h('button',{class:'chip',style:'box-shadow:none;background:var(--soft)',onclick:()=>show('talks')},'←'),h('h1',null,tName(t)),artBtn));
  if(t.kind==='dm'){const p=P(t.who[0]),u=ufo(p,58);u.style.cssText+=';position:relative;transform:none;left:auto;top:auto;flex:none;margin:14px 6px 0';
    v.append(h('button',{class:'who',style:'text-align:left','aria-label':p.name+'のプロフィール',onclick:()=>profile(p)},u,h('div',{style:'min-width:0'},h('div',{style:'font-size:11px'},'きょうは「'+MOOD(p.mood)[1]+'」'),p.word&&h('div',{class:'bubble'},p.word))));}
  v.append(body);chatUI(body,t,true);}
const vc=v=>Math.max(1,Math.min(COLORS.length,(v&&v.c)||(+v)||1));
function voiceNode(m,idx){const w=wave(vc(m.v),idx+3),url=m.v&&m.v.url;if(url){w.setAttribute('role','button');w.setAttribute('aria-label','こえをきく');w.style.cursor='pointer';w.lastChild.textContent='▶ こえ';w.onclick=e=>{e.stopPropagation();try{const a=new Audio(url);a.play();}catch(_){}};}return w;}
function wave(c,seed){const r=rnd(seed),v=h('div',{class:'voice'});for(let i=0;i<22;i++)v.append(h('i',{style:`height:${6+r()*26}px;background:${COLORS[c-1]}`}));v.append(h('span',null,'こえ'));return v;}
function mbody(m,idx,small){const p=P(m.f);
  if(m.t==='stamp')return img('sp'+p2(m.v),{class:'st',style:small?'height:20px;width:auto':''});
  if(m.t==='self')return small?h('span',null,'じぶんスタンプ'):selfStamp(p,m.v,124);
  if(m.t==='color')return small?cnode(m.v,20):h('div',{class:'colorb',style:`background:radial-gradient(circle,${COLORS[m.v-1]}66,transparent 70%)`},cnode(m.v,54));
  if(m.t==='voice')return small?h('span',null,'こえ'):voiceNode(m,idx);
  if(m.t==='photo'||m.t==='draw')return small?h('span',null,m.t==='photo'?'しゃしん':'おえかき'):h('img',{class:'ph',src:m.v,alt:m.t==='photo'?'しゃしん':'おえかき',style:m.t==='draw'?'background:#fff;max-width:220px':''});
  return small?h('span',null,m.v):h('div',{class:'bub text'},m.v);}
const REACTS=['4','2','1','11','12','16','9','10'];const rimg=(k,sz)=>img('mk'+p2(+k),{style:`height:${sz}px;width:${sz}px;object-fit:contain;vertical-align:middle`});
function msgNode(m,idx,t,api){const p=P(m.f),mine=m.f==='me';
  const bub=h('button',{class:'bub',style:'text-align:left','aria-label':'リアクションや返信',onclick:()=>api.toggle(m)},mbody(m,idx));
  const col=h('div',{class:'col'},!mine&&h('div',{class:'nm'},p.name),
    m.rp&&h('div',{class:'quote'},(m.rp.f==='me'?'わたし':P(m.rp.f).name)+'：',mbody(m.rp,0,true)),bub);
  if(m.re&&Object.keys(m.re).some(k=>m.re[k].length))col.append(h('div',{class:'res'},Object.keys(m.re).filter(k=>m.re[k].length).map(k=>h('button',{class:m.re[k].includes('me')?'mine':'','aria-label':k+' '+m.re[k].length,onclick:()=>api.react(m,k)},rimg(k,16),' '+m.re[k].length))));
  if(api.open===m)col.append(h('div',{class:'act'},REACTS.map(k=>h('button',{'aria-label':'リアクション','style':'display:flex;align-items:center;justify-content:center',onclick:()=>api.react(m,k)},rimg(k,22))),h('button',{class:'rp',onclick:()=>api.reply(m)},'返信')));
  const others=t.kind==='dm'?1:t.kind==='group'?t.who.length:Math.max(1,(STARS.find(s=>s.id===t.star)||{mem:[1,1]}).mem.length-1);
  col.append(h('div',{class:'meta'},mine&&m.read&&h('span',null,t.kind==='dm'?'既読':'既読 '+others),h('span',null,hm(m.ts))));
  const tb_=col.querySelector('.bub.text');if(tb_)tb_.style.borderColor=COLORS[p.color-1]+'aa';
  let av=null;if(!mine){const u=ufo({skin:p.skin,h:p.h,b:p.b,ufo:p.ufo,ex:p.ex},40);u.style.cssText+=';position:relative;transform:none;left:auto;top:auto';av=h('button',{class:'mini',style:'width:44px;height:46px;margin-top:6px',onclick:()=>profile(p),'aria-label':p.name+'のプロフィール'},u);}
  return h('div',{class:'msg'+(mine?' me':'')},av,col);}
function paintArt(a,t){a.innerHTML='';const r=rnd(t.msgs.length+5);t.msgs.forEach((m,i)=>{let n;const rot=`rotate(${(r()-.5)*24}deg)`;
  if(m.t==='stamp')n=img('sp'+p2(m.v),{style:`width:${70+r()*30}px;transform:${rot}`});else if(m.t==='self'){n=selfStamp(P(m.f),m.v,70);n.style.transform=rot;}else if(m.t==='color')n=h('div',{style:`width:${70+r()*50}px;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,${COLORS[m.v-1]},transparent 70%)`});
  else if(m.t==='voice'){n=wave(vc(m.v),i+3);n.style.transform=rot;n.style.background='transparent';n.style.boxShadow='none';n.lastChild.remove();}
  else if(m.t==='photo'||m.t==='draw')n=h('img',{src:m.v,alt:'',style:`width:${90+r()*40}px;border-radius:14px;transform:${rot}`});else n=h('div',{style:`font-size:12px;opacity:.6;transform:${rot}`},m.v);
  a.append(n);});if(!t.msgs.length)a.append(h('p',{style:'font-size:13px'},'やりとりが重なると、ここが1枚の絵になるよ'));}
function chatUI(root,t,canSend){const me=P('me');let replyTo=null,pending=null;
  const who_=t.kind==='star'?(STARS.find(s=>s.id===t.star)||{mem:['me']}).mem:['me'].concat(t.who||[]);let cols=[...new Set(who_.map(id=>COLORS[P(id).color-1]))];if(cols.length<2)cols=cols.concat(cols);
  const msgs=h('div',{id:'msgs',style:`background:linear-gradient(rgba(255,252,255,.5),rgba(255,250,252,.62)),linear-gradient(${t.kind==='dm'?180:135}deg,${cols.join(',')})`}),artEl=h('div',{id:'art'});
  const api={open:null,toggle(m){api.open=api.open===m?null:m;paint(true);},react(m,k){m.re=m.re||{};const a=m.re[k]=m.re[k]||[];const i=a.indexOf('me');i<0?a.push('me'):a.splice(i,1);api.open=null;paint(true);save();},reply(m){replyTo=m;api.open=null;paint(true);paintBars();}};
  const paint=(keep)=>{const st=msgs.scrollTop;msgs.innerHTML='';if(t.kind==='feed'){msgs.style.background='var(--cream)';t.msgs.slice().sort((a,b)=>b.ts-a.ts).forEach((m,i)=>msgs.append(feedNode(m,i,api)));msgs.scrollTop=keep?st:0;return;}if(t.msgs.length)msgs.append(h('div',{class:'daysep'},h('span',null,'☾ きょう')));t.msgs.forEach((m,i)=>msgs.append(msgNode(m,i,t,api)));if(!t.msgs.length)msgs.append(h('p',{style:'font-size:13px;text-align:center'},'スタンプや色で、きもちをおくってみよう'));msgs.scrollTop=keep?st:msgs.scrollHeight;};
  const send=(type,v)=>{const m={f:'me',t:type,v,ts:Date.now(),read:false};if(replyTo){m.rp=replyTo;replyTo=null;}t.msgs.push(m);pending=null;paintBars();paint();save();};
  root.append(msgs,artEl);window.lilaRepaint=()=>{if(msgs.isConnected){const stick=msgs.scrollHeight-msgs.scrollTop-msgs.clientHeight<160;paint(!stick);}};
  if(!canSend){root.append(h('div',{class:'comp',style:'font-size:12px;text-align:center'},'なかまになると、おはなしできるよ'));paint();return;}
  const pend=h('div',{class:'pend'}),rpbar=h('div',{class:'rpbar'});
  const paintBars=()=>{pend.innerHTML='';pend.classList.toggle('on',!!pending);if(pending){pend.append(h('div',{class:'pv'},mbody({f:'me',t:pending.t,v:pending.v},0)),h('span',{class:'grow',style:'font-size:12px'},'これをおくる？'),h('button',{class:'chip',style:'box-shadow:none;background:var(--soft)',onclick:()=>{pending=null;paintBars();}},'やめる'),h('button',{class:'btn',style:'padding:7px 14px',onclick:()=>send(pending.t,pending.v)},'おくる'));}
    rpbar.innerHTML='';rpbar.classList.toggle('on',!!replyTo);if(replyTo)rpbar.append(h('b',null,(replyTo.f==='me'?'わたし':P(replyTo.f).name)+'に返信：'),mbody(replyTo,0,true),h('span',{class:'grow'}),h('button',{'aria-label':'返信をやめる',onclick:()=>{replyTo=null;paintBars();}},'×'));msgs.scrollTop=msgs.scrollHeight;};
  const pick=(type,v)=>{pending={t:type,v};paintBars();};
  let open=null;const trayS=h('div',{class:'tray'}),trayM=h('div',{class:'tray',style:'grid-template-columns:repeat(3,1fr);max-height:270px'}),trayC=h('div',{class:'tray',style:'grid-template-columns:repeat(7,1fr)'}),draw=h('div',{class:'drawbox'});
  for(let i=1;i<=16;i++)trayS.append(h('button',{onclick:()=>pick('stamp',i),'aria-label':'スタンプ'+i},img('sp'+p2(i))));
  SELF.forEach(d=>{const b=h('button',{style:'aspect-ratio:auto;height:128px;overflow:hidden;flex-direction:column;font-size:10px;font-weight:700',onclick:()=>pick('self',d[0]),'aria-label':'じぶんスタンプ '+d[1]},selfStamp(me,d[0],78),d[1]);trayM.append(b);});
  CORDER.forEach(c=>trayC.append(h('button',{onclick:()=>pick('color',c),'aria-label':'色'+c},cnode(c,30))));
  const cv=h('canvas',{width:600,height:640}),ctx=cv.getContext('2d',{willReadFrequently:true});let pen=COLORS[me.color-1],drawing=false,dirty=false,tool='pen',lw=10;ctx.lineCap='round';ctx.lineJoin='round';
  const pos=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height];};
  const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
  const flood=(x0,y0)=>{x0|=0;y0|=0;const W=cv.width,H=cv.height,im=ctx.getImageData(0,0,W,H),d=im.data,[r,g,b]=hex(pen),s0=(y0*W+x0)*4,t=[d[s0],d[s0+1],d[s0+2],d[s0+3]];
    if(Math.abs(t[0]-r)+Math.abs(t[1]-g)+Math.abs(t[2]-b)<12&&t[3]>240)return;const ok=i=>Math.abs(d[i]-t[0])+Math.abs(d[i+1]-t[1])+Math.abs(d[i+2]-t[2])+Math.abs(d[i+3]-t[3])<90;
    const st=[x0,y0];while(st.length){const y=st.pop(),x=st.pop();let i=(y*W+x)*4;if(x<0||y<0||x>=W||y>=H||!ok(i))continue;let xl=x;while(xl>0&&ok((y*W+xl-1)*4))xl--;let xr=x;while(xr<W-1&&ok((y*W+xr+1)*4))xr++;
      for(let xx=xl;xx<=xr;xx++){i=(y*W+xx)*4;d[i]=r;d[i+1]=g;d[i+2]=b;d[i+3]=255;}
      for(const ny of [y-1,y+1]){if(ny<0||ny>=H)continue;let inrun=false;for(let xx=xl;xx<=xr;xx++){const o=ok((ny*W+xx)*4);if(o&&!inrun){st.push(xx,ny);inrun=true;}else if(!o)inrun=false;}}}
    ctx.putImageData(im,0,0);};
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);dirty=true;const q=pos(e);if(tool==='fill'){flood(q[0],q[1]);return;}drawing=true;ctx.globalCompositeOperation=tool==='erase'?'destination-out':'source-over';ctx.lineWidth=tool==='erase'?lw*2.2:lw;ctx.strokeStyle=pen;ctx.beginPath();ctx.moveTo(...q);ctx.lineTo(...q);ctx.stroke();};
  cv.onpointermove=e=>{if(drawing){ctx.lineTo(...pos(e));ctx.stroke();}};cv.onpointerup=()=>{drawing=false;ctx.globalCompositeOperation='source-over';};
  const pens=h('div',{class:'pens'});
  const paintPens=()=>{pens.innerHTML='';[['pen','ペン'],['fill','ぬる'],['erase','けしゴム']].forEach(([k,l])=>pens.append(h('button',{class:'tl'+(tool===k?' on':''),'aria-pressed':tool===k?'true':'false',onclick:()=>{tool=k;paintPens();}},l)));
    [5,10,20].forEach(z=>pens.append(h('button',{class:'sz'+(lw===z?' on':''),'aria-label':'ふとさ'+z,onclick:()=>{lw=z;paintPens();}},h('i',{style:`width:${z*.8}px;height:${z*.8}px`}))));
    pens.append(h('span',{class:'grow'}),h('button',{class:'chip',style:'box-shadow:none;background:var(--soft);font-size:12px;padding:5px 10px',onclick:()=>{ctx.clearRect(0,0,cv.width,cv.height);dirty=false;}},'ぜんぶけす'),h('button',{class:'btn',style:'padding:6px 14px',onclick:()=>{if(!dirty)return;send('draw',cv.toDataURL('image/png'));ctx.clearRect(0,0,cv.width,cv.height);dirty=false;}},'おくる'));
    const row=h('div',{style:'flex-basis:100%;display:flex;gap:5px;overflow-x:auto;padding:2px 0'});[1,25,3,4,5,19,6,7,8,9,10,11,12,13,26,28,14].forEach(c=>row.append(h('button',{class:'pen'+(COLORS[c-1]===pen?' on':''),style:`background:${COLORS[c-1]};flex:none`,'aria-label':'色',onclick:()=>{pen=COLORS[c-1];if(tool==='erase')tool='pen';paintPens();}})));pens.append(row);};
  paintPens();
  draw.append(cv,pens);
  const file=h('input',{type:'file',accept:'image/*',style:'display:none',onchange:e=>{const f=e.target.files[0];if(f)pick('photo',URL.createObjectURL(f));e.target.value='';}});
  const text=h('input',{type:'text',placeholder:'ひとこと',maxlength:60,'aria-label':'ひとこと',onkeydown:e=>{if(e.key==='Enter'&&!e.isComposing&&text.value.trim()){send('text',text.value.trim());text.value='';}}});
  let stab='s';const stabs=h('div',{style:'display:flex;gap:6px;padding:8px 2px 0'}),sbox=h('div',{class:'drawbox',style:'padding:0'});
  const setTab=k=>{stab=k;stabs.innerHTML='';[['s','スタンプ'],['m','じぶんスタンプ']].forEach(([x,l])=>stabs.append(h('button',{class:'chip'+(stab===x?' on':''),style:'box-shadow:none;font-size:12px;padding:5px 11px;'+(stab===x?'':'background:var(--soft)'),onclick:()=>setTab(x)},l)));trayS.classList.toggle('on',k==='s');trayM.classList.toggle('on',k==='m');trayC.classList.toggle('on',k==='c');};
  sbox.append(stabs,trayS,trayM,trayC);setTab('s');
  const tools=h('div',{class:'tools'});const trays={s:sbox,d:draw};
  const tb=(icon,label,fn,key)=>{const b=h('button',{class:'t','aria-label':label,title:label,onclick:()=>{if(key){open=open===key?null:key;for(const k in trays)trays[k].classList.toggle('on',open===k);tools.querySelectorAll('.t').forEach(x=>x.classList.remove('on'));if(open)b.classList.add('on');msgs.scrollTop=msgs.scrollHeight;}else fn();}},img(icon));tools.append(b);};
  tb('ic11','スタンプ',null,'s');tb('ic08','こえ',()=>window.lilaRecord&&window.lilaRecord(url=>pick('voice',{c:me.color,url})));tb('ic09','しゃしん',()=>file.click());tb('ic10','おえかき',null,'d');
  tools.append(h('div',{style:'flex:1;display:flex;gap:6px;min-width:0'},text,h('button',{class:'btn',style:'padding:7px 12px;flex:none','aria-label':'ひとことをおくる',onclick:()=>{if(text.value.trim()){send('text',text.value.trim());text.value='';}}},'↑')));
  root.append(h('div',{class:'comp'},rpbar,pend,tools,file,sbox,draw));paint();}

/* ---------- じぶん ---------- */
let dcat='skin';
function drawMe(){const v=$('#v-me'),me=P('me');v.innerHTML='';const body=h('div',{id:'mebody'});
  const u=ufo(me,120);u.style.cssText+=';position:relative;transform:none;left:auto;top:auto;margin-bottom:22px';
  const st=myStats();
  body.append(h('div',{class:'hero',style:'height:230px'},h('div',{class:'bg',style:`background-image:url(${U('sky')})`}),h('div',{style:'position:relative'},avatar(me,150)),h('div',{style:'position:relative'},u)),
    h('div',{style:'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px'},[['closet','ic06','きせかえ部屋',''],['room','ic02','わたしのお部屋','じゅんび中'],['prof','ic05','プロフィール','']].map(([k,ic,l,sub])=>h('button',{class:'card',style:'margin:0;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:12px;font-weight:700;color:var(--purple);padding:10px 4px',onclick:()=>show(k)},img(ic,{style:'height:40px'}),l,sub&&h('span',{class:'badge sub'},sub)))),
    h('div',{class:'ttl',style:'font-size:15px;margin-top:16px'},'きょうのじぶん ',h('small',null,'毎日かえられるよ')),
    h('div',{class:'ttl'},'きょうのひとこと'),h('input',{class:'field',type:'text',value:me.word,maxlength:30,'aria-label':'きょうのひとこと',onchange:e=>{me.word=e.target.value.trim();me.todayD=new Date().toDateString();touchDay('word');save();}}),
    moodPicker(()=>keep(drawMe)),
    h('div',{class:'ttl'},'きょうの音 ',h('small',null,'タップすると鳴るよ')),h('div',{class:'rowx'},SOUNDS.map((sd,i)=>h('button',{class:'sndb'+(me.sound===i?' on':''),onclick:()=>{me.sound=i;me.todayD=new Date().toDateString();touchDay('sound');save();playSound(i);keep(drawMe);}},'♪ '+sd[0]))),
    h('button',{class:'card',style:'margin-top:16px;width:100%;text-align:left;display:block','aria-label':'星のあつめかたをみる',onclick:rallySheet},h('div',{style:'display:flex;align-items:center;gap:8px'},img('cs15',{style:'width:34px'}),h('div',{style:'flex:1'},h('div',{style:'font-size:11px'},'いまの称号'),h('h3',{style:'font-size:17px'},st.title,h('span',{style:'font-size:13px;margin-left:8px;color:#8a6a1c;background:#fff3c9;border-radius:99px;padding:1px 10px'},'Lv '+st.auto))),h('span',{class:'chip',style:'box-shadow:none;background:var(--soft);font-size:11px;padding:4px 10px'},'あつめかた ›')),
      st.span?h('div',{class:'rally'},Array.from({length:Math.min(st.span,24)},(_,i)=>h('span',{class:i<Math.round(st.got/st.span*Math.min(st.span,24))?'on':''},i<Math.round(st.got/st.span*Math.min(st.span,24))?img('cs'+p2([1,5,7,9,12,4][i%6])):null))):null,
      h('div',{style:'font-size:12px'},st.next?['あと',h('b',{style:'color:var(--purple)'},' ★'+st.next+' '),'で Lv'+(st.auto+1)+(titleOf(st.auto+1)!==st.title?'「'+titleOf(st.auto+1)+'」':'')+' になるよ']:'いちばん上のレベルだよ！')));
  v.append(h('div',{class:'hd'},h('h1',null,'じぶん'),h('button',{class:'chip',style:'box-shadow:none;background:var(--soft)',onclick:()=>profile(me)},'みんなからの見えかた')),body);}
function reqSheet(p){const t=h('input',{class:'field',type:'text',maxlength:40,placeholder:'ひとこと（例：手帳のはなしがしたいです）','aria-label':'ひとこと'});
  sheet(h('div',{class:'center'},face(p,72),h('h2',{style:'margin:6px 0 2px;color:var(--purple);font-size:17px'},p.name+'さんに ともだち申請'),h('p',{style:'font-size:12px;margin:0 0 8px'},'ひとことそえて送ろう。OKがもらえたら、おはなしできるよ'),t,
    h('div',{style:'margin-top:12px'},h('button',{class:'btn',onclick:()=>{const me=P('me');me.reqOut.push(p.id);me.reqMsg=me.reqMsg||{};me.reqMsg[p.id]=t.value.trim();save();closeSheet();profile(p);}},'申請をおくる'))));}
function acceptReq(n){const me=P('me');if(!me.friends.includes(n.from))me.friends.push(n.from);n.done=1;n.new=0;let t=THREADS.find(t=>t.kind==='dm'&&t.who[0]===n.from);if(!t){t={id:'d-'+n.from,kind:'dm',who:[n.from],msgs:[],unread:0};THREADS.unshift(t);}save();}
function drawNews(){const v=$('#v-news');v.innerHTML='';const list=h('div',{id:'mebody',style:'padding-top:10px'});
  NEWS.forEach(n=>{const p=n.from&&P(n.from),st=n.star&&STARS.find(s=>s.id===n.star);
    const ic=p?h('button',{style:'flex:none',onclick:()=>profile(p),'aria-label':p.name+'のプロフィール'},face(p,44)):img(starImg(st),{style:'width:44px;flex:none'});
    let body;if(n.k==='req')body=[h('div',{style:'font-size:13px'},h('b',null,p.name),'さんから ともだち申請'),h('div',{class:'bubble',style:'margin:4px 0;font-size:12px'},n.msg),
        n.done?h('div',{style:'font-size:12px;color:var(--purple);font-weight:700'},'ともだちになったよ'):h('div',{style:'display:flex;gap:6px'},h('button',{class:'btn',style:'padding:5px 14px;font-size:13px',onclick:()=>{acceptReq(n);drawNews();badges();}},'ともだちになる'),h('button',{class:'btn ghost',style:'padding:5px 14px;font-size:13px',onclick:()=>{NEWS.splice(NEWS.indexOf(n),1);drawNews();badges();}},'あとで'))];
    else body=[h('div',{style:'font-size:13px;line-height:1.6'},p?h('b',null,p.name+'さんが、'):h('b',null,st.name+'：'),n.text),st&&h('button',{class:'chip',style:'box-shadow:none;background:var(--soft);margin-top:4px;font-size:12px;padding:4px 10px',onclick:()=>openStar(st,'home')},'星へいく')];
    list.append(h('div',{class:'card',style:'display:flex;gap:10px;align-items:flex-start'+(n.new?';background:#fff8e6':'')},ic,h('div',{style:'flex:1;min-width:0'},body)));});
  if(!NEWS.length)list.append(h('p',{style:'font-size:13px;text-align:center'},'おしらせはまだないよ'));
  v.append(h('div',{class:'hd'},h('button',{class:'chip',style:'box-shadow:none;background:var(--soft)',onclick:()=>show('talks'),'aria-label':'もどる'},'←'),h('h1',null,'おしらせ')),list);
  setTimeout(()=>{NEWS.forEach(n=>{if(n.k!=='req')n.new=0;});badges();},1200);}
function galaxyHelp(){try{localStorage.setItem('lila-gx','1');}catch(e){}
  const row=(a,t,d)=>h('div',{style:'display:flex;gap:10px;align-items:center;margin:10px 0;text-align:left'},img(a,{style:'width:52px;flex:none'}),h('div',null,h('b',{style:'color:var(--purple);font-size:14px'},t),h('div',{style:'font-size:12px;line-height:1.6'},d)));
  sheet(h('div',null,h('h2',{style:'margin:0;color:var(--purple);font-size:17px;text-align:center'},'銀河ってなに？'),h('p',{style:'font-size:12px;text-align:center;margin:4px 0'},'みんなの「すき」があつまる場所の地図だよ'),
    row('th07','星 ＝ おなじ「すき」のなかま','阿蘇がすき、馬がすき…おなじ気持ちの人があつまるグループ。活動するほど星がそだつよ'),row('uf01','まんなかのUFO ＝ あなた','タップすると、じぶんのページへ'),row('st08','近くの大きな星 ＝ はいっている星','タップするとUFOで降りて、ひろばやおはなしへ'),row('st02','遠くの小さな星 ＝ まだ知らない星','タップか「星をさがす」で、あたらしい星をさがせるよ'),
    h('div',{style:'text-align:center;margin-top:10px'},h('button',{class:'btn',onclick:closeSheet},'わかった'))));}
function drawRoom(){const v=$('#v-room'),me=P('me');v.innerHTML='';const u=ufo(me,170);u.style.cssText+=';position:relative;transform:none;left:auto;top:auto';
  v.append(h('div',{class:'hd'},h('button',{class:'chip',style:'box-shadow:none;background:var(--soft)',onclick:()=>show('me'),'aria-label':'もどる'},'←'),h('h1',null,'わたしのお部屋')),
    h('div',{id:'mebody',class:'center',style:'padding-top:70px'},u,h('h2',{style:'color:var(--purple);font-size:17px;margin:50px 0 4px'},'じゅんび中'),h('p',{style:'font-size:13px;line-height:1.8;max-width:280px'},'UFOの中の、じぶんのお部屋。家具や壁紙をえらんで、ともだちを呼べる場所にするよ。もうすこし待っててね。')));}
/* ---------- つぶやき（ひとりごとのフィード） ---------- */
let FEED=[];
const FEEDT={id:'feed',kind:'feed',who:[],msgs:FEED};
function feedNode(m,idx,api){const p=P(m.f);
  const res=m.re?Object.keys(m.re).filter(k=>m.re[k].length):[];
  return h('div',{class:'card',style:'display:flex;gap:10px'},h('button',{style:'flex:none;align-self:flex-start',onclick:()=>profile(p),'aria-label':p.name+'のプロフィール'},face(p,44)),
    h('div',{style:'flex:1;min-width:0'},h('div',{style:'display:flex;align-items:center;gap:6px;font-size:12px'},h('b',{style:'color:#55507a'},p.id==='me'?'わたし':p.name),img('mk'+p2(MOOD(p.mood)[2]),{style:'height:18px'}),h('span',{class:'grow'}),h('span',{style:'font-size:10px;color:#9a94b5'},ago(m.ts))),
      h('div',{style:'margin-top:4px'},m.t==='text'?h('p',{style:'white-space:pre-wrap;word-break:break-word;margin:0'},m.v):mbody(m,idx)),
      h('div',{class:'res',style:'margin-top:6px;align-items:center'},res.map(k=>h('button',{class:m.re[k].includes('me')?'mine':'',style:'background:var(--soft)','aria-label':'リアクション '+m.re[k].length,onclick:()=>api.react(m,k)},rimg(k,16),' '+m.re[k].length)),h('button',{style:'background:var(--soft);font-weight:700;color:var(--purple)','aria-label':'リアクションをつける',onclick:()=>api.toggle(m)},'＋')),
      api.open===m?h('div',{class:'act'},REACTS.map(k=>h('button',{'aria-label':'リアクション',style:'display:flex;align-items:center;justify-content:center',onclick:()=>api.react(m,k)},rimg(k,22)))):null));}
function drawFeed(){const v=$('#v-feed');v.innerHTML='';const body=h('div',{style:'flex:1;display:flex;flex-direction:column;min-height:0'});
  v.append(h('div',{class:'hd'},h('h1',null,'つぶやき'),h('span',{style:'font-size:11px'},'ひとりごとが、ながれ星みたいに流れていくよ')),body);chatUI(body,FEEDT,true);
  const tx=body.querySelector('.comp input[type=text]');if(tx)tx.placeholder='きょうは、どんな感じ？';}
function drawProf(){const v=$('#v-prof'),me=P('me');v.innerHTML='';
  const fld=(label,key,max,ph)=>[h('div',{class:'ttl'},label),h('input',{class:'field',type:'text',value:me[key]||'',maxlength:max,placeholder:ph||'','aria-label':label,onchange:e=>{me[key]=e.target.value.trim();save();}})];
  const body=h('div',{id:'mebody',style:'padding-top:6px'},h('div',{style:'display:flex;justify-content:center;align-items:flex-end;gap:24px;height:170px'},avatar(me,110,true),(()=>{const u=ufo({skin:me.skin,h:me.h,b:me.b,ufo:me.ufo,ex:me.ex},96);u.style.cssText+=';position:relative;transform:none;left:auto;top:auto;margin-bottom:24px';return u;})()),h('div',{style:'text-align:center;font-size:11px'},'アバターとUFOは「きせかえ部屋」でかえられるよ'),
    ...fld('なまえ','name',12),h('div',{class:'ttl'},'すきな色 ',h('small',null,'プロフィールの背景になるよ（きょうの色はオーラになる）')),h('div',{class:'rowx'},CORDER.map(c=>h('button',{class:'tile-b'+((me.fav||me.color)===c?' on':''),style:`border-radius:50%;background:${COLORS[c-1]};width:40px;height:40px`,'aria-label':'すきな色'+c,onclick:()=>{me.fav=c;save();keep(drawProf);}}))),...fld('自己紹介','intro',60,'どんな人？'),...fld('すきなもの','likes',40),...fld('ゆめ','wish',40),...fld('いまやっていること','now',40),...fld('すきなこと（やるのがすき）','hobby',40,'たとえば：さんぽ、うたう'),...fld('みんなでやりたいこと','together',40,'たとえば：阿蘇でピクニック'),...fld('こんなともだちがほしい','wantf',40,'たとえば：手帳のはなしができる人'),
    h('div',{class:'ttl'},'はいっている星 '+joined().length+'こ'),
    joined().map(s=>h('button',{class:'rowi',style:'padding:6px 0',onclick:()=>openStar(s,'home')},img(starImg(s),{style:'width:40px'}),h('div',{style:'flex:1;min-width:0'},h('div',{class:'n'},s.name),h('div',{style:'font-size:11px'},gName(s.genre)+'の銀河・'+count(s)+'人')),role(s,'me')==='owner'?h('span',{class:'badge'},'代表'):role(s,'me')==='sub'?h('span',{class:'badge sub'},'副代表'):null)),
    h('div',{style:'text-align:center;margin-top:14px'},h('button',{class:'btn ghost',onclick:()=>show('galaxy')},'あたらしい星をさがす')),
    h('div',{style:'display:flex;justify-content:center;gap:8px;margin:26px 0 10px'},h('button',{class:'chip',style:'box-shadow:none;background:var(--soft);font-size:12px',onclick:()=>window.lilaPush&&window.lilaPush()},'通知をオンにする'),h('button',{class:'chip',style:'box-shadow:none;background:var(--soft);font-size:12px',onclick:()=>window.lilaLogout&&window.lilaLogout()},'ログアウト')));
  v.append(h('div',{class:'hd'},h('button',{class:'chip',style:'box-shadow:none;background:var(--soft)',onclick:()=>show('me'),'aria-label':'もどる'},'←'),h('h1',null,'プロフィール'),h('button',{class:'chip',style:'box-shadow:none;background:var(--soft)',onclick:()=>profile(P('me'))},'見えかた')),body);}
function drawCloset(){const v=$('#v-closet'),me=P('me');v.innerHTML='';
  const u=ufo(me,110);u.style.cssText+=';position:relative;transform:none;left:auto;top:auto;margin-bottom:26px';
  const stage=h('div',{class:'hero',style:'flex:none;margin:0;height:230px'},h('div',{class:'bg',style:`background-image:url(${U('sky')})`}),h('div',{style:'position:relative'},avatar(me,150)),h('div',{style:'position:relative'},u));
  const num=n=>Array.from({length:n},(_,i)=>i+1);const BODS=mixin(num(24),[31,25,33,32,26,35,27,28,34,29,30,36]).filter(i=>window.A['b'+p2(i)+'c']),UFOL=mixin(num(24),[25,28,33,26,29,34,27,30,35,31,36,32]).filter(i=>window.A['uf'+p2(i)]);
  const CATS=[['skin','はだの色',Object.keys(SKINS),k=>h('div',{style:'display:flex;flex-direction:column;align-items:center;font-size:10px;font-weight:700'},headNode(1,k,me.ex,54),SKINS[k][0])],
   ['ex','ひょうじょう',EXS.map(e=>e[0]),k=>h('div',{style:'display:flex;flex-direction:column;align-items:center;font-size:10px;font-weight:700'},headNode(1,me.skin,k,54),EXS.find(e=>e[0]===k)[1])],
   ['h','あたま',HEADS,i=>headNode(i,me.skin,me.ex,62)],['b','ふく',BODS,i=>simg('b'+p2(i),me.skin)],['hand','もちもの',HANDS,i=>i?img('it'+p2(i)):'なし'],['back','せなか',BACKS,i=>i?img('it'+p2(i)):'なし'],['ufo','UFO',UFOL,i=>img('uf'+p2(i))]];
  const c=CATS.find(c=>c[0]===dcat)||CATS[0],lv=myLv();
  const body=h('div',{id:'mebody',style:'padding-top:4px'},h('p',{style:'font-size:11px;margin:0 0 6px'},'いまは Lv'+lv+'「'+titleOf(lv)+'」。星をあつめると、えらべるものがふえるよ'),h('div',{class:'grid'},c[2].map((i,idx)=>lockBtn(h('button',{class:(me[c[0]]||'')===i?'on':'','aria-label':c[1]+' '+(i||'なし'),onclick:()=>{me[c[0]]=i;save();keep(drawCloset);}},c[3](i)),need(idx,c[2].length),lv))));
  v.append(h('div',{class:'hd'},h('button',{class:'chip',style:'box-shadow:none;background:var(--soft)',onclick:()=>show('me')},'←'),h('h1',null,'きせかえ部屋'),h('button',{class:'btn',style:'padding:6px 14px',onclick:()=>show('me')},'できた')),stage,
    h('div',{class:'cats',style:'flex:none;padding:8px 12px'},CATS.map(c=>h('button',{class:dcat===c[0]?'on':'',onclick:()=>{dcat=c[0];drawCloset();}},c[1]))),body);}
function lockBtn(b,req,lv){if(req>lv){b.classList.add('lock');b.dataset.lv='Lv'+req+'から';b.onclick=null;b.setAttribute('aria-disabled','true');}return b;}
function keep(fn){const b=$('#mebody'),t=b?b.scrollTop:0;fn();const n=$('#mebody');if(n)n.scrollTop=t;}

function bootUI(){show('talks');if(P('me').todayD!==new Date().toDateString())moodSheet();}
