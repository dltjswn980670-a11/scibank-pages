import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
THREE.ColorManagement.enabled=false;
/* 게임 속 날짜·시간 바꾸기 (설정): S.cfg.toff(ms)는 시계(zoneNow)에만 더해요 → 낮밤·날씨·계절·생일만 바뀌고, 출석·수리·이사 같은 진행은 실제 날짜(Date.now·kday) 그대로 (12-09 사용자) */
const REALNOW=Date.now.bind(Date);let TOFF=0;Date.now=()=>REALNOW()+TOFF;
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
function hash(a,b,c){let h=(a*374761393+b*668265263+c*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
const rnd=Math.random;

/* ═════ 저장 ═════ */
/* ── 행성 곡률 눈속임(curved world): 실제 반지름 PR은 그대로, 화면에서만 캐릭터 주변을 K배 큰 구처럼 펴서 그림 ──
   카메라 높이에 맞춰 K를 바꿔, 확대/축소해도 지평선이 살짝만 휘고 좌우는 땅만 보이게 함 */
const BEND={U:{value:new THREE.Vector3(0,1,0)},K:{value:1},R:{value:110}};
THREE.ShaderChunk.common+=`
uniform vec3 uBU;uniform float uBK,uBR;
vec3 bendW(vec3 p){if(uBK<=1.001)return p;float r=length(p);if(r<1.||r>uBR*2.4)return p;vec3 n=p/r;float c=clamp(dot(n,uBU),-1.,1.);vec3 t=n-uBU*c;float tl=length(t);float d=uBR*(uBK-1.);
  if(tl<1e-6)return c>0.?p:p;t/=tl;float g=acos(c)/uBK;return -uBU*d+(r+d)*(uBU*cos(g)+t*sin(g));}`;
THREE.ShaderChunk.project_vertex=THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;','{vec4 wpB=modelMatrix*mvPosition;wpB.xyz=bendW(wpB.xyz);mvPosition=viewMatrix*wpB;}');
THREE.ShaderChunk.worldpos_vertex=THREE.ShaderChunk.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;','worldPosition = modelMatrix * worldPosition;worldPosition.xyz=bendW(worldPosition.xyz);');
const bendHook=sh=>{sh.uniforms.uBU=BEND.U;sh.uniforms.uBK=BEND.K;sh.uniforms.uBR=BEND.R;};
THREE.Material.prototype.onBeforeCompile=function(sh){bendHook(sh);};
function bendP(p){const K=BEND.K.value;if(K<=1.001)return p.clone();const R=BEND.R.value,U=BEND.U.value,r=p.length();if(r<1||r>R*2.4)return p.clone();const n=p.clone().divideScalar(r),c=Math.max(-1,Math.min(1,n.dot(U))),t=n.clone().addScaledVector(U,-c),tl=t.length();if(tl<1e-6)return p.clone();t.divideScalar(tl);const g=Math.acos(c)/K,d=R*(K-1);
  return U.clone().multiplyScalar(-d).add(U.clone().multiplyScalar(Math.cos(g)).addScaledVector(t,Math.sin(g)).multiplyScalar(r+d));}
function unbendP(q){const K=BEND.K.value;if(K<=1.001)return q.clone();const R=BEND.R.value,U=BEND.U.value,d=R*(K-1),v=q.clone().addScaledVector(U,d),rho=v.length(),n=v.divideScalar(rho),c=Math.max(-1,Math.min(1,n.dot(U))),t=n.clone().addScaledVector(U,-c),tl=t.length(),r=rho-d;if(tl<1e-6)return U.clone().multiplyScalar(r);t.divideScalar(tl);const g=Math.acos(c)*K;
  return U.clone().multiplyScalar(Math.cos(g)).addScaledVector(t,Math.sin(g)).multiplyScalar(r);}
const KEY='dot-planet-v1';
const DEF={coins:30,el:{C:4,H:4,O:4},items:{sprout:2,rock:1},deco:null,look:{name:'도트',skin:'#ffe2cc',hair:'#5a3a2a',shirt:'#4a7fd0',pants:'#5a3a2a',hat:'none',hatC:'#ff6a4a',eye:'#b07a3a',hs:'twin',fit:'overall'},
  pick:1,sword:1,layer:1,fr:{},kills:0,area:0,hplace:'field',seed:0,made:{}};
/* 계정: 지금은 이 컴퓨터에 저장(LOCALAPI). 나중에 Sci-Bank 서버(Supabase RPC: pg_login·pg_me·pg_load·pg_save·pg_name_claim)로 NET.online만 켜면 됨 */
/* Sci-Bank에 로그인돼 있으면(sb_tok · my-planet-token) 그 계정으로 바로 로딩 · 아니면 매번 로그인(이 탭에서만 기억) */
const hashStr=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(36);};
/* 선생님 화면 '게임 열기 (GM)'(#gm)로 열면 이 탭은 선생님 토큰 우선 · 이 탭에서 직접 로그인했으면 그 계정 우선(학생 sb_tok이 덮지 않게) */
const SBTOK=(()=>{try{const ss=sessionStorage;const gh=location.hash.match(/(?:^#|&)gm(?:=(t_[0-9a-f]+))?(?:&|$)/);if(gh){if(gh[1])localStorage.setItem('my-planet-token',gh[1]);ss.setItem('dp-gm','1');ss.removeItem('dp-cur');ss.removeItem('dp-nosb');history.replaceState(null,'',location.pathname+location.search);}
  if(ss.getItem('dp-nosb'))return null;const mt=localStorage.getItem('my-planet-token');if(ss.getItem('dp-gm'))return /^t_/.test(mt||'')?mt:null;if(ss.getItem('dp-cur'))return null;return localStorage.getItem('sb_tok')||mt;}catch(e){return null;}})();
let CUR=SBTOK?{lid:'sb_'+hashStr(SBTOK),token:SBTOK,sb:1}:(()=>{try{return JSON.parse(sessionStorage.getItem('dp-cur')||'null');}catch(e){return null;}})();
/* P2-SERVER: 테라포밍 플래닛2 ↔ Sci-Bank 서버(Supabase) · 기능은 전부 p2_api(토큰, 이름, 값) 하나로 부름 · 계정은 플래닛1과 같음 */
const SV={url:'https://rltgdzwwakvjjvpotpsi.supabase.co',key:'sb_publishable_GzUR51uT4V0HuXVpWcuiAQ_95EaC9iY'};
let SV_ON=/^https?:$/.test(location.protocol)&&!/[?&]offline\b/.test(location.search);
async function svRaw(fn,body,keep){const r=await fetch(SV.url+'/rest/v1/rpc/'+fn,{method:'POST',keepalive:!!keep,headers:{'Content-Type':'application/json',apikey:SV.key},body:JSON.stringify(body)});const t=await r.text();if(!r.ok)throw new Error(t||String(r.status));return t?JSON.parse(t):null;}
const svApi=(fn,a,keep)=>svRaw('p2_api',{t:(CUR&&CUR.token)||'',fn,a:a||{}},keep);
const svMissing=e=>/p2_api|PGRST202|schema cache|Could not find the function/i.test(String((e&&e.message)||e));
let SVME=null,SV_ERR='',SV_DATA=null;
const svForget=()=>{try{sessionStorage.removeItem('dp-cur');sessionStorage.removeItem('dp-gm');if(CUR&&CUR.sb)sessionStorage.setItem('dp-nosb','1');}catch(e){}CUR=null;};
if(SV_ON&&CUR&&CUR.token&&CUR.lid!=='__local'){
  try{SVME=await svApi('boot');}
  catch(e){const m=String(e.message||e);
    if(svMissing(e))SV_ON=false;               /* 서버 준비(update24) 전: 예전처럼 이 컴퓨터에만 */
    else if(/not logged in/.test(m)){SV_ERR='expired';svForget();}
    else if(/closed/.test(m)){SV_ERR='closed';svForget();}
    else{SV_ERR='offline';let o=null;try{o=localStorage.getItem('dp-sv-o:'+hashStr(CUR.token));}catch(_){}if(o)CUR={lid:o,token:CUR.token,sb:CUR.sb,sv:1,off:1};else svForget();}}
  if(SVME){CUR={lid:SVME.o,token:CUR.token,sb:CUR.sb,sv:1,gm:!!SVME.gm,kind:SVME.kind,name:SVME.name};SV_DATA=SVME.data;try{localStorage.setItem('dp-sv-o:'+hashStr(CUR.token),SVME.o);}catch(e){}}
}
const LAST=(()=>{try{return JSON.parse(localStorage.getItem('dp-last')||'null');}catch(e){return null;}})();
const SKEY=CUR?(CUR.lid==='__local'?KEY:KEY+':'+CUR.lid):null;
let S;try{let L0=SKEY?JSON.parse(localStorage.getItem(SKEY)||'null'):null;
  /* 서버 기록과 이 기기 기록 중 더 최근 것 · 이 기기가 더 최근이면(끊긴 동안 한 것) 곧 서버로 올림 */
  if(CUR&&CUR.sv&&!CUR.off){const sd=SV_DATA&&typeof SV_DATA==='object'?SV_DATA:null;if(sd&&(sd.reset||!L0||(sd._t||0)>=(L0._t||0))){L0=sd.reset?null:sd;}else if(L0)setTimeout(()=>svQueue(800),3000);}
  S=Object.assign(JSON.parse(JSON.stringify(DEF)),L0||{});delete S.reset;}catch(e){S=JSON.parse(JSON.stringify(DEF));}
if(CUR&&CUR.lid==='__local'&&S.hello&&!S.onb)S.onb='done';
S.look=Object.assign({},DEF.look,S.look);S.sub=S.sub||{};S.dex=S.dex||{};S.bookDup=S.bookDup||{};S.mat=S.mat||{};if(!S.seed)S.seed=1+Math.floor(rnd()*99999);
let VISIT=null,NETUN=0,CHEDIT=false,IDBACK=false,RESET_ARM=0,CARD_ON=false;let saveT=0;const save=()=>{if(!SKEY||VISIT)return;clearTimeout(saveT);saveT=setTimeout(saveFlush,300);};
let NOSAVE=0;const saveFlush=()=>{if(NOSAVE||!SKEY||VISIT||!S)return;clearTimeout(saveT);{S._t=REALNOW();try{localStorage.setItem(SKEY,JSON.stringify(S));if(S.onb==='done')localStorage.setItem('dp-last',JSON.stringify({name:pName(),lid:CUR.sb||CUR.sv?'':CUR.lid,lv:planetLv(),seed:S.seed}));if(CUR.sv)svQueue();else if(CUR.lid!=='__local'&&S.onb==='done')NET.call('pg_pub_put',myPub()).catch(()=>{});return true;}catch(e){return false;}}};
async function saveNow(){const ok=saveFlush();if(ok&&CUR&&CUR.sv){toast('💾 서버에 저장하는 중…',1200);const sv=await svPush();toast(sv?'💾 서버에 저장했어요! 이제 꺼도 괜찮아요':'이 기기에는 저장했지만 서버에 올리지 못했어요<br><small>인터넷 연결을 확인하고 다시 눌러 주세요</small>',2600);return;}toast(ok?'💾 저장했어요! 이제 꺼도 괜찮아요':'저장하지 못했어요 · 저장 공간을 확인해 주세요',2000);}
/* 서버 저장: 바뀌면 5초 모아서 한 번 · 끄거나 숨길 때 바로 */
let svT=0,svBusy=0,svDirty=0,svFail=0;
function svQueue(ms){if(!(CUR&&CUR.sv))return;svDirty=1;clearTimeout(svT);svT=setTimeout(()=>svPush(),ms==null?5000:ms);}
async function svPush(keep){if(!(SV_ON&&CUR&&CUR.sv)||!S)return true;if(!svDirty&&!keep)return true;if(svBusy){svQueue(1500);return false;}svBusy=1;svDirty=0;clearTimeout(svT);
  try{/* 친구 행성에 놀러 가 있는 동안 S는 친구 것: 내 기록(VISIT.me)만 올리고 카드는 그대로 */const body=VISIT?{d:VISIT.me,code:myCode(CUR.lid)}:{d:S,pub:S.onb==='done'?myPub():{},code:myCode(CUR.lid)},js=JSON.stringify(body);await svApi('save',body,keep&&js.length<60000);svFail=0;if(CUR.off){CUR.off=0;}return true;}
  catch(e){svDirty=1;svFail++;const m=String(e.message||e);if(/not logged in|closed/.test(m)){if(!svPush.warned){svPush.warned=1;toast(/closed/.test(m)?'서버 이용이 닫혀 있어요 · 이 기기에만 저장해요':'로그인이 만료되었어요 · 다시 로그인해 주세요',3200);}}else if(!keep)svQueue(Math.min(60000,5000*svFail));return false;}
  finally{svBusy=0;}}
addEventListener('pagehide',()=>{try{saveFlush();svPush(true);}catch(e){}});document.addEventListener('visibilitychange',()=>{if(document.hidden)try{saveFlush();svPush(true);}catch(e){}});

/* ═════ 원소·아이템 ═════ */
const EL={H:'수소',Li:'리튬',B:'붕소',C:'탄소',N:'질소',O:'산소',F:'플루오린',Na:'나트륨',Mg:'마그네슘',Al:'알루미늄',Si:'규소',P:'인',S:'황',Cl:'염소',K:'칼륨',Ca:'칼슘',Mn:'망가니즈',Fe:'철',Cu:'구리',Zn:'아연',Sr:'스트론튬',Ag:'은',I:'아이오딘',Ba:'바륨',Au:'금'};
/* 광산에서 나오는 원소 비율(원래 게임과 같음) · 은은 지하 4층, 금은 6층부터 */
const ELW={H:22,O:21,C:11,N:8,Na:5,Cl:6,Si:5,Fe:4,Ca:4,S:4,Mg:3,Al:3,K:3,Li:3,Cu:3,Sr:2,P:3,I:2,Zn:2,F:2,B:2,Mn:2,Ba:2,Ag:1,Au:1},DEEP_EL={Ag:4,Au:6};
function mineEl(lv){return pickW(Object.entries(ELW).filter(([k])=>!(DEEP_EL[k]>lv)));}
/* ═════ 3단계 데이터: 물질(조합) · 합성 아이템 · 레시피북 ═════ */
const RECIPES=[{"k":"H2O","n":"물","f":"H2O","a":{"H":2,"O":1},"u":"바다와 호수를 이루는 물질"},{"k":"O2","n":"산소","f":"O2","a":{"O":2},"u":"생물이 숨 쉴 때 필요한 기체"},{"k":"N2","n":"질소","f":"N2","a":{"N":2},"u":"공기의 약 78 %를 차지하는 기체"},{"k":"CO2","n":"이산화 탄소","f":"CO2","a":{"C":1,"O":2},"u":"열을 붙잡아 행성을 따뜻하게 하는 온실 기체"},{"k":"H2","n":"수소","f":"H2","a":{"H":2},"u":"가장 가벼운 기체, 별의 연료"},{"k":"NaCl","n":"염화 나트륨","f":"NaCl","a":{"Na":1,"Cl":1},"u":"바닷물에 녹아 있는 소금"},{"k":"CH4","n":"메테인","f":"CH4","a":{"C":1,"H":4},"u":"늪과 습지에서 생기는 기체"},{"k":"NH3","n":"암모니아","f":"NH3","a":{"N":1,"H":3},"u":"질소 비료의 원료"},{"k":"SiO2","n":"이산화 규소","f":"SiO2","a":{"Si":1,"O":2},"u":"모래와 암석의 주성분"},{"k":"Fe2O3","n":"산화 철(Ⅲ)","f":"Fe2O3","a":{"Fe":2,"O":3},"u":"붉은 녹, 화성이 붉게 보이는 까닭"},{"k":"CaCO3","n":"탄산 칼슘","f":"CaCO3","a":{"Ca":1,"C":1,"O":3},"u":"산호와 조개껍데기, 석회암의 성분"},{"k":"H2SO4","n":"황산","f":"H2SO4","a":{"H":2,"S":1,"O":4},"u":"화산 가스가 만드는 산성비의 성분"},{"k":"C6H12O6","n":"포도당","f":"C6H12O6","a":{"C":6,"H":12,"O":6},"u":"식물이 광합성으로 만드는 양분"},{"k":"O3","n":"오존","f":"O3","a":{"O":3},"u":"하늘 높이에서 자외선을 막아 주는 기체"},{"k":"HCl","n":"염화 수소","f":"HCl","a":{"H":1,"Cl":1},"u":"물에 녹으면 염산, 위액의 성분"},{"k":"NaOH","n":"수산화 나트륨","f":"NaOH","a":{"Na":1,"O":1,"H":1},"u":"비누를 만들 때 쓰는 염기"},{"k":"MgO","n":"산화 마그네슘","f":"MgO","a":{"Mg":1,"O":1},"u":"마그네슘이 탈 때 생기는 흰 가루"},{"k":"Al2O3","n":"산화 알루미늄","f":"Al2O3","a":{"Al":2,"O":3},"u":"루비와 사파이어의 주성분"},{"k":"KCl","n":"염화 칼륨","f":"KCl","a":{"K":1,"Cl":1},"u":"칼륨 비료의 원료"},{"k":"C2H5OH","n":"에탄올","f":"C2H5OH","a":{"C":2,"H":6,"O":1},"u":"발효로 만들어지는 알코올"},{"k":"H3PO4","n":"인산","f":"H3PO4","a":{"H":3,"P":1,"O":4},"u":"비료와 탄산음료에 쓰이는 산"},{"k":"CaF2","n":"플루오린화 칼슘","f":"CaF2","a":{"Ca":1,"F":2},"u":"형석의 주성분, 치약 속 플루오린의 원료"},{"k":"ZnO","n":"산화 아연","f":"ZnO","a":{"Zn":1,"O":1},"u":"자외선 차단제에 들어가는 흰 가루"},{"k":"KI","n":"아이오딘화 칼륨","f":"KI","a":{"K":1,"I":1},"u":"녹말 검출에 쓰는 아이오딘 용액의 재료"},{"k":"MnO2","n":"이산화 망가니즈","f":"MnO2","a":{"Mn":1,"O":2},"u":"과산화 수소를 분해해 산소를 만드는 촉매"},{"k":"BaSO4","n":"황산 바륨","f":"BaSO4","a":{"Ba":1,"S":1,"O":4},"u":"위 엑스선 사진을 찍을 때 마시는 조영제"},{"k":"H3BO3","n":"붕산","f":"H3BO3","a":{"H":3,"B":1,"O":3},"u":"약한 산, 소독약과 안약에 쓰여요"},{"k":"CuSO4","n":"황산 구리(Ⅱ)","f":"CuSO4","a":{"Cu":1,"S":1,"O":4},"u":"푸른 결정, 물에 녹이면 파란색"},{"k":"Ag","n":"은","f":"Ag","a":{"Ag":1},"u":"전기와 열이 가장 잘 통하는 귀금속"},{"k":"Au","n":"금","f":"Au","a":{"Au":1},"u":"녹슬지 않고 반짝이는 귀금속"}];const RC={};RECIPES.forEach(r=>RC[r.k]=r);
const SYN=[{"id":"grass","n":"풀","cat":"plant","base":["C6H12O6",1],"el":["N"],"h":"잎을 푸르게 키우는 영양소가 필요해요"},{"id":"flower","n":"꽃","cat":"plant","base":["C6H12O6",1],"el":["N","K"],"h":"잎을 키우는 영양소와 꽃·열매를 돕는 영양소"},{"id":"sunflower","n":"해바라기","cat":"plant","base":["C6H12O6",2],"el":["K"],"h":"꽃과 열매를 돕는 영양소를 좋아하는 키 큰 꽃"},{"id":"cactus","n":"선인장","cat":"plant","base":["C6H12O6",2],"el":["Na"],"h":"짠 사막 땅에서도 버텨요"},{"id":"bamboo","n":"대나무","cat":"plant","base":["C6H12O6",2],"el":["Si"],"h":"줄기를 단단하게 해요, 모래와 유리를 이루는 원소"},{"id":"tree","n":"나무","cat":"plant","base":["C6H12O6",3],"el":["N","Mg"],"h":"잎을 키우는 영양소와 엽록소의 중심 원소"},{"id":"pine","n":"소나무","cat":"plant","base":["C6H12O6",3],"el":["Mg","S"],"h":"엽록소의 중심 원소와 향기 물질에 든 노란 원소"},{"id":"apple","n":"사과나무","cat":"plant","base":["C6H12O6",4],"el":["K","Ca"],"h":"꽃·열매를 돕는 영양소와 단단한 열매를 만드는 원소"},{"id":"palm","n":"야자수","cat":"plant","base":["C6H12O6",4],"el":["Na","K"],"h":"바닷가 짠 바람에 강해요"},{"id":"tulip","n":"튤립","cat":"plant","base":["C6H12O6",1],"el":["P"],"h":"뿌리와 꽃을 키우는 영양소"},{"id":"moss","n":"이끼","cat":"plant","base":["C6H12O6",1],"el":["Mg"],"h":"작아도 엽록소로 광합성을 해요"},{"id":"seaweed","n":"미역","cat":"plant","base":["C6H12O6",1],"el":["I"],"h":"바닷물 속 갑상샘 호르몬 원소를 몸에 모아요","water":1},{"id":"lilypad","n":"연잎","cat":"plant","base":["C6H12O6",1],"el":["Mg","K"],"h":"넓은 잎의 엽록소 중심 원소와 물을 조절하는 영양소 · 개구리가 올라가요","water":3},{"id":"rose","n":"장미","cat":"plant","base":["C6H12O6",2],"el":["N","P"],"h":"잎을 키우는 영양소와 꽃을 키우는 영양소"},{"id":"corn","n":"옥수수","cat":"plant","base":["C6H12O6",2],"el":["N","Zn"],"h":"잎을 키우는 영양소와, 모자라면 잎이 하얗게 되는 금속 원소"},{"id":"lotus","n":"연꽃","cat":"plant","base":["C6H12O6",2],"el":["P","Mn"],"h":"꽃을 키우는 영양소와 광합성에서 물을 나누는 금속 원소","water":2},{"id":"cherry","n":"벚나무","cat":"plant","base":["C6H12O6",3],"el":["P","B"],"h":"꽃을 키우는 영양소와 꽃가루가 잘 자라게 돕는 원소"},{"id":"grape","n":"포도나무","cat":"plant","base":["C6H12O6",3],"el":["K","B"],"h":"열매를 달게 하는 영양소와 열매를 맺게 돕는 원소"},{"id":"kelp","n":"다시마","cat":"plant","base":["C6H12O6",2],"el":["I","K"],"h":"갑상샘 호르몬 원소와 물을 조절하는 영양소를 듬뿍 모아요","water":1},{"id":"laver","n":"김","cat":"plant","base":["C6H12O6",1],"el":["N","Fe"],"h":"단백질의 재료와 피를 만드는 금속 원소가 많은 바닷말","water":1},{"id":"sealettuce","n":"파래","cat":"plant","base":["C6H12O6",1],"el":["Fe","Mg"],"h":"피를 만드는 금속과 엽록소의 중심 원소로 초록빛","water":1},{"id":"agar","n":"우뭇가사리","cat":"plant","base":["C6H12O6",2],"el":["Ca","S"],"h":"우무(한천)를 이루는 물질에 든 노란 원소와 칼슘","water":1},{"id":"sargassum","n":"모자반","cat":"plant","base":["C6H12O6",2],"el":["Na","I"],"h":"짠 바닷물 원소와 갑상샘 호르몬 원소 · 공기주머니로 떠요","water":1},{"id":"hijiki","n":"톳","cat":"plant","base":["C6H12O6",1],"el":["Ca","Fe"],"h":"뼈를 튼튼하게 하는 원소와 피를 만드는 금속 원소","water":1},{"id":"eelgrass","n":"잘피","cat":"plant","base":["C6H12O6",2],"el":["N","Si"],"h":"잎을 키우는 영양소와 잎을 단단하게 하는 원소 · 바닷속에서 꽃이 피어요","water":1},{"id":"codium","n":"청각","cat":"plant","base":["C6H12O6",1],"el":["Zn"],"h":"모자라면 잘 자라지 못하는 금속 원소","water":1},{"id":"mangrove","n":"맹그로브","cat":"plant","base":["C6H12O6",3],"el":["Na","Cl"],"h":"바닷물의 소금 성분을 견디며 바다나 강에서 자라요","water":2},{"id":"cattail","n":"부들","cat":"plant","base":["C6H12O6",2],"el":["K","Si"],"h":"물을 조절하는 영양소와 줄기를 곧게 세우는 원소 · 강·호수에서 자라요","water":3},{"id":"duckweed","n":"개구리밥","cat":"plant","base":["C6H12O6",1],"el":["N","P"],"h":"잎을 키우는 영양소와 뿌리를 키우는 영양소 · 강·호수에 떠요","water":3},{"id":"waterlily","n":"수련","cat":"plant","base":["C6H12O6",2],"el":["Mg","P"],"h":"엽록소의 중심 원소와 꽃을 키우는 영양소 · 강·호수에 피어요","water":3},{"id":"rabbit","n":"토끼","cat":"animal","base":["C6H12O6",5],"el":["Ca"],"h":"뼈와 이빨의 재료"},{"id":"cat","n":"고양이","cat":"animal","base":["C6H12O6",5],"el":["Ca","N"],"h":"뼈의 재료와 근육 단백질의 재료"},{"id":"sheep","n":"양","cat":"animal","base":["C6H12O6",5],"el":["S"],"h":"양털 단백질에 든 노란 원소"},{"id":"chicken","n":"닭","cat":"animal","base":["C6H12O6",5],"el":["Ca","S"],"h":"달걀 껍데기의 재료와 깃털 단백질에 든 원소"},{"id":"fish","n":"물고기","cat":"animal","base":["C6H12O6",5],"el":["Na","Cl"],"h":"바닷물 속 소금 성분과 함께 살아요","water":2},{"id":"turtle","n":"거북","cat":"animal","base":["C6H12O6",5],"el":["Ca","C"],"h":"등딱지를 단단하게 하는 원소와 생명체의 뼈대 원소"},{"id":"cow","n":"소","cat":"animal","base":["C6H12O6",5],"el":["Ca","K"],"h":"우유에 많은 두 가지 원소"},{"id":"deer","n":"사슴","cat":"animal","base":["C6H12O6",5],"el":["Ca","Fe"],"h":"뼈의 재료와 피 속 헤모글로빈의 재료"},{"id":"penguin","n":"펭귄","cat":"animal","base":["C6H12O6",5],"el":["Na","P"],"h":"짠 바다 먹이의 소금을 몸 밖으로 내보내요"},{"id":"frog","n":"개구리","cat":"animal","base":["C6H12O6",5],"el":["N","I"],"h":"근육 단백질의 재료와 올챙이가 개구리로 변할 때 필요한 호르몬 원소"},{"id":"duck","n":"오리","cat":"animal","base":["C6H12O6",5],"el":["Ca","P"],"h":"뼈와 알껍데기를 이루는 두 가지 원소"},{"id":"pig","n":"돼지","cat":"animal","base":["C6H12O6",5],"el":["Zn","F"],"h":"성장을 돕는 금속 원소와 이빨을 단단하게 하는 원소"},{"id":"horse","n":"말","cat":"animal","base":["C6H12O6",5],"el":["Ca","P","Fe"],"h":"튼튼한 뼈와 피로 빨리 달려요"},{"id":"bear","n":"곰","cat":"animal","base":["C6H12O6",5],"el":["K","Fe"],"h":"근육을 돕는 원소와 피를 돕는 원소"},{"id":"butterfly","n":"나비","cat":"animal","base":["C6H12O6",5],"el":["N","Zn"],"h":"근육 단백질의 재료와 날개를 펼 때 필요한 금속 원소"},{"id":"whale","n":"고래","cat":"animal","base":["C6H12O6",5],"el":["Na","I"],"h":"바닷물 속 짠맛 원소와 갑상샘 호르몬 원소","water":1},{"id":"octopus","n":"문어","cat":"animal","base":["C6H12O6",5],"el":["Cu","N"],"h":"피를 파랗게 하는 금속 원소와 단백질의 재료","water":1},{"id":"crab","n":"게","cat":"animal","base":["C6H12O6",5],"el":["Ca","Cu"],"h":"껍데기의 재료와 피를 파랗게 하는 금속 원소","water":1},{"id":"jelly","n":"해파리","cat":"animal","base":["C6H12O6",5],"el":["N","Na"],"h":"몸의 대부분이 짠 물, 촉수의 독은 단백질로 되어 있어요","water":1},{"id":"starfish","n":"불가사리","cat":"animal","base":["C6H12O6",5],"el":["Ca","Mg"],"h":"몸속 작은 뼛조각을 이루는 두 가지 원소","water":1},{"id":"shark","n":"상어","cat":"animal","base":["C6H12O6",5],"el":["F","P"],"h":"이빨을 단단하게 하는 원소와 뼈의 재료 · 이빨이 계속 새로 나요","water":1},{"id":"dolphin","n":"돌고래","cat":"animal","base":["C6H12O6",5],"el":["Fe","O"],"h":"근육에 산소를 모아 두는 금속 원소와 기체 원소 · 오래 잠수해요","water":1},{"id":"seahorse","n":"해마","cat":"animal","base":["C6H12O6",5],"el":["Mg","P"],"h":"뼈 판으로 덮인 몸의 재료 두 가지","water":1},{"id":"ray","n":"가오리","cat":"animal","base":["C6H12O6",5],"el":["Na","Ca"],"h":"짠 바닷물 원소와 물렁뼈를 굳히는 원소","water":1},{"id":"squid","n":"오징어","cat":"animal","base":["C6H12O6",5],"el":["Cu","S"],"h":"피를 파랗게 하는 금속 원소와 단백질에 든 노란 원소","water":1},{"id":"shrimp","n":"새우","cat":"animal","base":["C6H12O6",5],"el":["Ca","Cu","N"],"h":"껍데기의 재료, 파란 피의 금속, 근육 단백질의 재료","water":1},{"id":"clam","n":"조개","cat":"animal","base":["C6H12O6",5],"el":["Ca","C","O"],"h":"탄산 칼슘 껍데기를 이루는 세 가지 원소","water":1},{"id":"urchin","n":"성게","cat":"animal","base":["C6H12O6",5],"el":["Mg","Na"],"h":"가시를 단단하게 하는 원소와 짠 바닷물 원소","water":1},{"id":"seal","n":"물개","cat":"animal","base":["C6H12O6",5],"el":["Na","Fe"],"h":"짠 바다 먹이의 원소와 피 속 산소를 나르는 금속","water":1},{"id":"clownfish","n":"흰동가리","cat":"animal","base":["C6H12O6",5],"el":["Na","Cl","Ca"],"h":"바닷물 소금 성분과 뼈의 재료 · 말미잘 속에 숨어 살아요","water":1},{"id":"c_pink","n":"분홍 산호초","cat":"coral","base":["CaCO3",1],"el":[],"h":"산호 뼈대 물질만으로 만들어요","col":"#ff7f9c","water":1},{"id":"c_purple","n":"보라 산호초","cat":"coral","base":["CaCO3",1],"el":["Mg"],"h":"엽록소의 중심 원소가 보랏빛을 내요","col":"#a86bd6","water":1},{"id":"c_orange","n":"주황 산호초","cat":"coral","base":["CaCO3",1],"el":["Fe"],"h":"녹스는 금속이 주황빛을 내요","col":"#ff9a3d","water":1},{"id":"c_yellow","n":"노란 산호초","cat":"coral","base":["CaCO3",1],"el":["Na"],"h":"소금 속 짠맛 원소와 함께 노랗게","col":"#ffd34d","water":1},{"id":"c_blue","n":"파란 산호초","cat":"coral","base":["CaCO3",1],"el":["K"],"h":"바나나에 많은 영양 원소와 함께 파랗게","col":"#4fa3ff","water":1},{"id":"r_red","n":"붉은 바위","cat":"rock","base":["Fe2O3",1],"el":[],"h":"녹슨 금속, 화성의 붉은 땅","col":"#b5523b"},{"id":"r_ocher","n":"황토 바위","cat":"rock","base":["Fe2O3",1],"el":["Al"],"h":"가볍고 은빛인 캔 금속의 흙과 섞인 황토","col":"#c9973f"},{"id":"r_orange","n":"주황 바위","cat":"rock","base":["Fe2O3",1],"el":["Ca"],"h":"석회암에 많은 원소와 섞여 밝은 주황","col":"#d9772f"},{"id":"r_brown","n":"갈색 바위","cat":"rock","base":["Fe2O3",1],"el":["Mg"],"h":"엽록소의 중심 원소와 섞여 짙은 갈색","col":"#7a5236"},{"id":"r_dark","n":"검붉은 바위","cat":"rock","base":["Fe2O3",1],"el":["S"],"h":"화산의 노란 원소와 만나 검붉게","col":"#6a2a25"},{"id":"g_white","n":"커런덤","cat":"gem","base":["Al2O3",1],"el":[],"h":"다른 원소 없이 순수한 결정","col":"#e8eef5"},{"id":"g_sapphire","n":"사파이어","cat":"gem","base":["Al2O3",1],"el":["Fe"],"h":"녹스는 금속이 섞여 파랗게 빛나요","col":"#3a6fe0"},{"id":"g_spinel","n":"스피넬","cat":"gem","base":["Al2O3",1],"el":["Mg"],"h":"엽록소의 중심 원소가 섞인 분홍 보석","col":"#ff6fa0"},{"id":"g_topaz","n":"토파즈","cat":"gem","base":["Al2O3",1],"el":["Si"],"h":"모래와 유리를 이루는 원소가 들어간 노란 보석","col":"#f2b632"},{"id":"g_violet","n":"자수정빛 보석","cat":"gem","base":["Al2O3",1],"el":["K"],"h":"바나나에 많은 영양 원소와 함께 보랏빛으로","col":"#9a5fd6"},{"id":"g_turq","n":"터키석","cat":"gem","base":["Al2O3",1],"el":["Cu"],"h":"푸른 녹이 스는 금속 원소가 들어간 청록 보석","col":"#3cc0b4"},{"id":"g_rhodo","n":"로도크로사이트","cat":"gem","base":["Al2O3",1],"el":["Mn"],"h":"건전지에 쓰는 금속 원소가 만든 장밋빛 보석","col":"#e06a8a"},{"id":"g_kunz","n":"쿤자이트","cat":"gem","base":["Al2O3",1],"el":["Li"],"h":"휴대폰 전지에 쓰는 가벼운 금속 원소가 든 연보라 보석","col":"#d9a0e0"},{"id":"g_tourm","n":"토르말린","cat":"gem","base":["Al2O3",1],"el":["B"],"h":"유리 그릇을 단단하게 하는 원소가 든 초록 보석","col":"#3a9a5a"},{"id":"r_jasper","n":"벽옥 바위","cat":"rock","base":["Fe2O3",1],"el":["Si"],"h":"모래 원소와 섞여 단단하고 매끈한 붉은 바위","col":"#a83a2a"},{"id":"r_mn","n":"흑망간 바위","cat":"rock","base":["Fe2O3",1],"el":["Mn"],"h":"건전지에 쓰는 금속 원소가 섞여 거무스름한 바위","col":"#3a2e2e"},{"id":"r_mala","n":"공작석 바위","cat":"rock","base":["Fe2O3",1],"el":["Cu"],"h":"푸른 녹이 스는 금속 원소가 초록 무늬를 만든 바위","col":"#3a9a6a"},{"id":"stroma","n":"스트로마톨라이트","cat":"paleo","base":["C6H12O6",1],"el":["Ca"],"h":"남세균이 층층이 쌓은 석회암에 많은 원소","water":1,"era":"pre"},{"id":"dickin","n":"디킨소니아","cat":"paleo","base":["C6H12O6",2],"el":["N"],"h":"납작한 몸을 이루는 단백질의 재료","water":1,"era":"pre"},{"id":"spriggina","n":"스프리기나","cat":"paleo","base":["C6H12O6",2],"el":["N","P"],"h":"단백질의 재료와 세포막을 이루는 영양소","water":1,"era":"pre"},{"id":"trilobite","n":"삼엽충","cat":"paleo","base":["C6H12O6",3],"el":["Ca"],"h":"단단한 껍데기를 만드는 석회암 원소 · 고생대의 표준 화석","water":1,"era":"pal"},{"id":"ostraco","n":"갑주어","cat":"paleo","base":["C6H12O6",3],"el":["Ca","P"],"h":"머리를 덮은 뼈 판을 만드는 두 원소","water":1,"era":"pal"},{"id":"fern","n":"고사리 나무","cat":"paleo","base":["C6H12O6",3],"el":["N","K"],"h":"잎을 키우는 영양소와 물을 조절하는 영양소","era":"pal"},{"id":"meganeura","n":"메가네우라","cat":"paleo","base":["C6H12O6",3],"el":["O"],"h":"그 시대 대기에 많던 기체 원소 덕에 날개가 70 cm까지","era":"pal"},{"id":"ammonite","n":"암모나이트","cat":"paleo","base":["C6H12O6",3],"el":["Ca"],"h":"나선 껍데기의 재료 · 중생대의 표준 화석","water":1,"era":"mes"},{"id":"trex","n":"티라노사우루스","cat":"paleo","base":["C6H12O6",5],"el":["Ca","P","Fe"],"h":"거대한 뼈의 재료 두 가지와 피 속 헤모글로빈의 재료","era":"mes"},{"id":"brachio","n":"브라키오사우루스","cat":"paleo","base":["C6H12O6",5],"el":["Ca","P","Mg"],"h":"긴 목뼈의 재료 두 가지와 먹이 식물의 엽록소 중심 원소","era":"mes"},{"id":"archaeo","n":"시조새","cat":"paleo","base":["C6H12O6",4],"el":["Ca","S"],"h":"뼈의 재료와 깃털 단백질에 든 노란 원소","era":"mes"},{"id":"pteranodon","n":"프테라노돈","cat":"paleo","base":["C6H12O6",4],"el":["Ca","O"],"h":"속이 빈 가벼운 뼈의 재료와 날갯짓 근육이 쓰는 기체 원소 · 익룡","era":"mes"},{"id":"quetzal","n":"케찰코아틀루스","cat":"paleo","base":["C6H12O6",5],"el":["Ca","P","O"],"h":"뼈의 재료 두 가지와 숨 쉬는 기체 원소 · 가장 큰 익룡","era":"mes"},{"id":"ichthyo","n":"이크티오사우루스","cat":"paleo","base":["C6H12O6",4],"el":["Na","Ca"],"h":"짠 바닷물 원소와 뼈의 재료 · 돌고래를 닮은 어룡(수룡)","water":1,"era":"mes"},{"id":"shoni","n":"쇼니사우루스","cat":"paleo","base":["C6H12O6",5],"el":["Na","Ca","Fe"],"h":"바닷물, 뼈, 피의 재료 · 15 m가 넘는 거대한 어룡(수룡)","water":1,"era":"mes"},{"id":"plesio","n":"플레시오사우루스","cat":"paleo","base":["C6H12O6",4],"el":["Ca","I"],"h":"긴 목뼈의 재료와 바다 먹이에 많은 원소 · 수장룡","water":1,"era":"mes"},{"id":"elasmo","n":"엘라스모사우루스","cat":"paleo","base":["C6H12O6",5],"el":["Ca","P","I"],"h":"목뼈 70여 개의 재료 두 가지와 바다 원소 · 수장룡","water":1,"era":"mes"},{"id":"tricera","n":"트리케라톱스","cat":"paleo","base":["C6H12O6",5],"el":["Ca","Mg","N"],"h":"뿔과 프릴의 뼈, 먹이 식물의 엽록소, 근육의 재료 · 뿔공룡","era":"mes"},{"id":"protocera","n":"프로토케라톱스","cat":"paleo","base":["C6H12O6",3],"el":["Ca","N"],"h":"작은 프릴의 뼈와 근육의 재료 · 작은 뿔공룡","era":"mes"},{"id":"stego","n":"스테고사우루스","cat":"paleo","base":["C6H12O6",5],"el":["Ca","P","K"],"h":"등의 골판 재료 두 가지와 근육을 돕는 원소 · 검룡","era":"mes"},{"id":"ankylo","n":"안킬로사우루스","cat":"paleo","base":["C6H12O6",5],"el":["Ca","Fe","S"],"h":"갑옷 같은 뼈 판, 피, 단단한 단백질의 재료 · 곡룡","era":"mes"},{"id":"raptor","n":"벨로키랍토르","cat":"paleo","base":["C6H12O6",4],"el":["N","S"],"h":"깃털 단백질에 든 두 원소 · 깃털 달린 작은 육식 공룡","era":"mes"},{"id":"spino","n":"스피노사우루스","cat":"paleo","base":["C6H12O6",5],"el":["Na","Cl","Ca"],"h":"물고기를 잡던 물가의 소금 성분과 뼈의 재료 · 등에 돛","era":"mes"},{"id":"mammoth","n":"매머드","cat":"paleo","base":["C6H12O6",5],"el":["Ca","S"],"h":"상아의 재료와 긴 털 단백질에 든 노란 원소","era":"cen"},{"id":"nummul","n":"화폐석","cat":"paleo","base":["C6H12O6",2],"el":["Ca"],"h":"동전 모양 껍데기의 재료 · 신생대의 표준 화석","water":1,"era":"cen"},{"id":"smilodon","n":"검치호랑이","cat":"paleo","base":["C6H12O6",5],"el":["Ca","F"],"h":"뼈의 재료와 긴 송곳니를 단단하게 하는 원소","era":"cen"}];
const GROUPS=[['plant','식물','🌿'],['animal','동물','🐾'],['paleo','지질시대 생물','🦕'],['coral','산호초','🪸'],['rock','바위','🪨'],['gem','보석','💎']];
const fmtF=f=>f.replace(/(\d+)/g,'<sub>$1</sub>');
const STARTER_DEX=['grass','flower','tree'];
const ITEMS={
  sprout:{n:'새싹',need:{C:1,H:1,O:1},v:1,d:'작은 초록 새싹'},
  flower:{n:'꽃',need:{C:1,H:1,N:1},v:2,d:'알록달록 꽃 한 송이'},
  rock:{n:'돌무더기',need:{Si:2,O:1},v:1,d:'동글동글 돌'},
  tree:{n:'둥근 나무',need:{C:3,H:2,O:2},v:4,d:'그늘을 만드는 나무'},
  pine:{n:'뾰족 나무',need:{C:3,H:2,O:1,Si:1},v:4,d:'추운 곳에도 자라요'},
  fence:{n:'울타리',need:{C:2,Fe:1},v:1,d:'나무 울타리 한 칸'},
  lamp:{n:'가로등',need:{Fe:2,Cu:1,Si:1},v:3,d:'밤에도 반짝'},
  crystal:{n:'소금 결정',need:{Na:2,Cl:2},v:5,d:'반짝이는 육면체 결정'},
  fountain:{n:'분수',need:{Si:3,Ca:2,H:2,O:2},v:6,d:'물이 퐁퐁'},
  house:{n:'작은 집',need:{Fe:2,Si:4,C:3},v:8,d:'주민이 놀러 와요'},
  statue:{n:'황금 동상',need:{Au:3,Si:2},v:10,d:'행성의 자랑'}};
const FURN=[{id:'chair',n:'나무 의자',c:{log:2}},{id:'table',n:'둥근 탁자',c:{log:3}},{id:'bed',n:'침대',c:{log:4,stone:1}},{id:'shelf',n:'책장',c:{log:4}},{id:'pot',n:'화분',c:{stone:1,soil:1}},{id:'rug',n:'동그란 러그',c:{log:1,fruit:2}},{id:'lampF',n:'스탠드 조명',c:{stone:2,coal:1}},{id:'wardrobe',n:'옷장',c:{log:5,stone:1}}];
FURN.push(...[{id:'snowman',n:'눈사람 ❄️',c:{snowflake:5},s:'winter'},{id:'sakuraPot',n:'벚꽃 화분 🌸',c:{petal:5},s:'spring'},{id:'sandcastle',n:'모래성 🐚',c:{shell:5},s:'summer'},{id:'scarecrow',n:'단풍 허수아비 🍁',c:{maple:5},s:'autumn'}]);FURN.push(...[{id:'sofa',n:'푹신 소파',c:{log:4,clay:2}},{id:'desk',n:'공부 책상',c:{log:4}},{id:'stool',n:'둥근 의자',c:{log:2}},{id:'clockF',n:'괘종시계',c:{log:3,flint:1}},{id:'piano',n:'피아노',c:{log:6,coal:2}},{id:'fireplace',n:'벽난로',c:{stone:8,coal:2}},
 {id:'kitchen',n:'조리대',c:{stone:4,log:3}},{id:'bathtub',n:'욕조',c:{stone:5,clay:2}},{id:'mirror',n:'전신 거울',c:{log:2,flint:2}},{id:'globe',n:'지구본',c:{log:1,stone:2}},{id:'aquarium',n:'어항',c:{stone:3,flint:1}},
 {id:'bigPlant',n:'큰 화분',c:{clay:3,leafG:2}},{id:'budPot',n:'새순 화분 🌱',c:{bud:3,clay:1}},{id:'candle',n:'수액 촛대 🍯',c:{sap:2,stone:1}},{id:'bugBox',n:'곤충 표본함 🦗',c:{cicada:3,log:2}},{id:'acornLamp',n:'도토리 램프 🌰',c:{acorn:3,log:1}},
 {id:'wreath',n:'솔방울 리스 🌲',c:{pinecone:4}},{id:'iceLamp',n:'고드름 샹들리에 🧊',c:{icicle:4,stone:1}},{id:'twigChair',n:'흔들의자 🥢',c:{twig:5,log:1}},{id:'sewing',n:'재봉틀 🧵 (탁자 위에)',c:{log:2,stone:2,flint:1}},
 {id:'fence',n:'울타리',c:{log:2},g:'prop'},{id:'lamp',n:'가로등',c:{stone:3,coal:1},g:'prop'},{id:'bench',n:'벤치',c:{log:3},g:'prop'},{id:'mailbox',n:'우체통',c:{log:2,stone:1},g:'prop'},{id:'signpost',n:'표지판',c:{log:2},g:'prop'},
 {id:'well',n:'우물',c:{stone:8,log:2},g:'prop'},{id:'campfire',n:'모닥불',c:{log:3,stone:3,coal:1},g:'prop'},{id:'swing',n:'그네',c:{log:5},g:'prop'},{id:'arch',n:'꽃 아치',c:{log:4,leafG:2},g:'prop'},{id:'birdhouse',n:'새집',c:{log:2,twig:2},g:'prop'},
 {id:'windmill',n:'풍차',c:{log:6,stone:4},g:'prop'},{id:'stoneLantern',n:'석등',c:{stone:5},g:'prop'},{id:'picnic',n:'피크닉 매트',c:{fruit:2,log:1},g:'prop'},{id:'tent',n:'캠핑 텐트',c:{log:3,leafG:3},g:'prop'}]);
var SEW=[{k:'sakura',g:'fit',n:'벚꽃 원피스',s:'spring',c:{petal:4,bud:2}},{k:'sprout',g:'hat',n:'새싹 머리띠',s:'spring',c:{bud:3}},{k:'flowerCrown',g:'hat',n:'꽃 화관',s:'spring',c:{petal:3,bud:1}},
 {k:'aloha',g:'fit',n:'알로하 셔츠',s:'summer',c:{leafG:4,shell:2}},{k:'straw',g:'hat',n:'밀짚모자',s:'summer',c:{leafG:2,sap:1}},{k:'sunglass',g:'acc',n:'선글라스',s:'summer',c:{shell:1},e:{Si:1}},
 {k:'sweater',g:'fit',n:'단풍 스웨터',s:'autumn',c:{maple:4,acorn:2}},{k:'acornH',g:'hat',n:'도토리 모자',s:'autumn',c:{acorn:3,pinecone:1}},{k:'cape',g:'acc',n:'단풍 망토',s:'autumn',c:{maple:3,twig:1}},
 {k:'padding',g:'fit',n:'눈꽃 패딩',s:'winter',c:{snowflake:4,icicle:2}},{k:'beanie',g:'hat',n:'방울 털모자',s:'winter',c:{snowflake:2,twig:1}},{k:'scarf',g:'acc',n:'털목도리',s:'winter',c:{snowflake:3}},
 {k:'stripeT',g:'fit',n:'줄무늬 티',c:{log:3},e:{Cu:1}},{k:'jean',g:'fit',n:'청멜빵',c:{log:3},e:{Cu:2}},{k:'labcoat',g:'fit',n:'실험 가운',c:{log:3},e:{Ca:1}},{k:'hanbok',g:'fit',n:'한복',c:{log:4},e:{Li:1,Cu:1}},{k:'spacesuit',g:'fit',n:'우주복',c:{log:2,stone:2},e:{Al:2}},{k:'pajama',g:'fit',n:'잠옷',c:{log:3},e:{K:1}},
 {k:'bucket',g:'hat',n:'벙거지',c:{log:2},e:{Na:1}},{k:'party',g:'hat',n:'고깔모자',c:{log:1},e:{Li:1}},{k:'catEar',g:'hat',n:'고양이 귀 머리띠',c:{log:1,stone:1}},
 {k:'glasses',g:'acc',n:'동그란 안경',c:{stone:1},e:{Si:2}},{k:'goggles',g:'acc',n:'탐험 고글',c:{stone:1,log:1},e:{Si:1}},{k:'backpack',g:'acc',n:'꼬마 배낭',c:{log:3},e:{Ca:1}},{k:'bowtie',g:'acc',n:'나비넥타이',c:{log:1},e:{K:1}}];
var SEW_FIT={sakura:{base:'dress',top:'#ffc0d8',pt:'#ff7aa8'},aloha:{base:'hoodie',top:'#3ab8a0',pt:'#f4ecd8'},sweater:{base:'hoodie',top:'#d8602a',pt:'#6a4a2a'},padding:{base:'hoodie',top:'#f4f8ff',pt:'#4a8fd8'},
 stripeT:{base:'hoodie',top:'#f4f4f0',pt:'#3a4a7a'},jean:{base:'overall',top:'#4a6aa8',pt:'#f4d060'},labcoat:{base:'dress',top:'#f8fbff',pt:'#6ac0f0'},hanbok:{base:'dress',top:'#ff8ab0',pt:'#4a6ad8'},spacesuit:{base:'hoodie',top:'#eef2f6',pt:'#ff8a3d'},pajama:{base:'hoodie',top:'#c8b8ff',pt:'#f4f4ff'}};
const SEW_G={fit:['👕','옷'],hat:['🎩','모자'],acc:['🎀','소품'],hand:['🌂','손에 들기']};
const _crewH=(sp,h)=>(S.crew||[]).some(v=>v.sp===sp&&((S.fr||{})[v.id]||{}).h>=h);
SEW.push(
 {k:'uniform',g:'fit',n:'견습생 제복',c:{log:3},e:{Na:1}},{k:'badge',g:'acc',n:'협회 배지 (등급 색)',c:{stone:1},e:{Cu:1}},
 {k:'pipiPin',g:'hat',n:'피피 홀로그램 머리핀',c:{stone:1},e:{Si:1},u:()=>!!(S.story||{}).end,uh:'엔딩을 보면 만들 수 있어요'},
 {k:'arcCape',g:'acc',n:'아르케 유물 망토',c:{relic:1,log:2},u:()=>arcPct()>=100,uh:'아르케 복원도 100%'},
 {k:'petalHat',g:'hat',n:'꽃바람 꽃잎 모자',c:{xm_petal:3,xm_seed:2}},{k:'sandScarf',g:'acc',n:'모래언덕 스카프',c:{xm_cactus:2,xm_sandglass:3}},{k:'pearlNeck',g:'acc',n:'산호섬 진주 목걸이',c:{xm_shell:2,xm_pearl:3}},
 {k:'earmuff',g:'hat',n:'눈꽃 빙하 귀마개',c:{xm_ice:3,xm_snow:2}},{k:'mushHat',g:'hat',n:'버섯숲 버섯 모자',c:{xm_spore:2,xm_mushcap:3}},{k:'lavaJacket',g:'fit',n:'불꽃 화산 용암 재킷',c:{xm_lava:3,xm_sulfur:2}},
 {k:'crysCrown',g:'hat',n:'수정굴 크리스탈 왕관',c:{xm_quartz:3,xm_prism:2}},{k:'cloudWing',g:'acc',n:'구름섬 구름 날개',c:{xm_fluff:3,xm_spark:2}},{k:'gearGoggle',g:'acc',n:'태엽 공장 톱니 고글',c:{xm_bolt:3,xm_chip:2}},
 {k:'elemT',g:'fit',n:'원소 티셔츠 (제일 많은 원소)',c:{log:3},e:{C:1}},
 {k:'digVest',g:'fit',n:'화석 발굴 조끼',c:{log:3,stone:1},u:()=>Object.keys(S.museum||{}).length>=FOSSILS.length,uh:'박물관 화석을 모두 복원'},{k:'pith',g:'hat',n:'탐험모',c:{log:2},u:()=>Object.keys(S.museum||{}).length>=FOSSILS.length,uh:'박물관 화석을 모두 복원'},
 {k:'starPJ',g:'fit',n:'별자리 잠옷',c:{log:3},e:{K:1},u:()=>Object.keys(S.stars||{}).length>=5,uh:'망원경으로 별 5개 관측'},
 {k:'diveSuit',g:'fit',n:'잠수복',c:{log:2},e:{C:2}},{k:'diveMask',g:'acc',n:'물안경',c:{stone:1},e:{Si:1}},
 {k:'apron',g:'acc',n:'앞치마',c:{log:2},u:()=>(S.crew||[]).some(v=>v.sp==='snow'&&((S.cq||{})[v.id]||{}).s>=3),uh:'펭귄 요리사 주민의 연속 부탁 완료'},
 {k:'shorts',g:'fit',n:'멜빵 반바지',c:{log:2},e:{Ca:1}},{k:'check',g:'fit',n:'체크 셔츠',c:{log:3},e:{Li:1}},{k:'zipup',g:'fit',n:'후드 집업',c:{log:3},e:{K:1}},{k:'raincoat',g:'fit',n:'우비와 장화',c:{log:2},e:{Na:1,C:1}},
 {k:'rabbitEar',g:'hat',n:'토끼 귀 머리띠',c:{log:1},u:()=>_crewH('leaf',3),uh:'토끼 주민과 ♥3'},{k:'bearEar',g:'hat',n:'곰 귀 머리띠',c:{log:1},u:()=>_crewH('horn',3),uh:'곰 주민과 ♥3'},{k:'foxEar',g:'hat',n:'여우 귀 머리띠',c:{log:1},u:()=>_crewH('fox',3),uh:'사막여우 주민과 ♥3'},
 {k:'partyGlasses',g:'acc',n:'파티 안경',c:{log:1},e:{Li:1},u:()=>!!S.party,uh:'생일 파티를 한 번 열기'},{k:'fwHat',g:'hat',n:'불꽃놀이 모자',c:{log:1},e:{Sr:1,Ba:1},u:()=>CNT('fw')>=20,uh:'폭죽 20번 터뜨리기'},
 {k:'couple',g:'fit',n:'커플 하트 티 (같은 옷 입고 방문하면 💕)',c:{log:2},e:{Li:1}},
 {k:'umbrella',g:'hand',n:'우산 (비·눈 오면 펼침)',c:{log:2},e:{C:1}},{k:'parasol',g:'hand',n:'레이스 양산',s:'summer',c:{leafG:2,shell:1}},{k:'cane',g:'hand',n:'나무 지팡이',c:{log:2}},
 {k:'wand',g:'hand',n:'마법 지팡이',c:{log:1},e:{Li:1,Cu:1}},{k:'starWand',g:'hand',n:'별 지팡이',c:{stone:1},e:{Na:1},u:()=>Object.keys(S.stars||{}).length>=10,uh:'별 10개 관측'},{k:'balloon',g:'hand',n:'수소 풍선',c:{log:1},e:{H:2}});
Object.assign(SEW_FIT,{uniform:{base:'hoodie',top:'#2a4a7a',pt:'#f4d060'},lavaJacket:{base:'hoodie',top:'#3a2a2a',pt:'#ff7a2a'},elemT:{base:'hoodie',top:'#ffffff',pt:'#4a8fe0'},digVest:{base:'overall',top:'#c8a060',pt:'#7a5a3a'},starPJ:{base:'hoodie',top:'#2a3a7a',pt:'#ffe070'},
 diveSuit:{base:'hoodie',top:'#1e2a3a',pt:'#3ad0e0'},shorts:{base:'overall',top:'#e5a040',pt:'#3a4a7a'},check:{base:'hoodie',top:'#d84a4a',pt:'#3a3a4a'},zipup:{base:'hoodie',top:'#7a8a9a',pt:'#3a3a4a',hood:1},raincoat:{base:'hoodie',top:'#ffd030',pt:'#ffd030',hood:1},couple:{base:'hoodie',top:'#ffffff',pt:'#ff5a7a'}});
FURN.push(...[
 {id:'petalWreath',n:'벚꽃 화환',c:{petal:4,twig:1},s:'spring',g:'deco',w:1},{id:'flowerGarland',n:'꽃 가랜드',c:{petal:2,bud:2},s:'spring',g:'deco',w:1},{id:'sakuraLantern',n:'벚꽃 등불',c:{petal:3,stone:2},s:'spring',g:'deco'},
 {id:'shellChime',n:'조개 풍경',c:{shell:3,twig:1},s:'summer',g:'deco',w:1},{id:'leafCurtain',n:'초록잎 발',c:{leafG:4},s:'summer',g:'deco',w:1},{id:'beachParasol',n:'비치 파라솔',c:{leafG:3,log:2},s:'summer',g:'deco'},
 {id:'mapleGarland',n:'단풍 가랜드',c:{maple:4},s:'autumn',g:'deco',w:1},{id:'acornWreath',n:'도토리 리스',c:{acorn:3,twig:1},s:'autumn',g:'deco',w:1},{id:'harvestBasket',n:'수확 바구니',c:{acorn:2,fruit:2,twig:1},s:'autumn',g:'deco'},
 {id:'snowWreath',n:'눈꽃 리스',c:{snowflake:3,twig:1},s:'winter',g:'deco',w:1},{id:'snowMobile',n:'눈송이 모빌',c:{snowflake:2,icicle:1},s:'winter',g:'deco',w:1},{id:'luminarie',n:'빛 아치 (루미나리에)',c:{icicle:3,stone:2,coal:1},s:'winter',g:'deco'}]);
/* ✨ 아르케 가구: 잠긴섬 세트 · 내핵 세트 (작업대 ✨ 아르케 탭, 상점에서 안 팔아요) */
FURN.push(...[{id:'sunkClock',n:'종탑 시계',c:{xm_bell:4,stone:4},g:'arche',set:'sunk'},{id:'coralLamp',n:'푸른 산호 등',c:{xm_bcoral:3,stone:1},g:'arche',set:'sunk'},{id:'sunkJar',n:'잠긴 마을 항아리',c:{xm_bcoral:1,xm_bell:1,stone:2},g:'arche',set:'sunk'},{id:'axoTank',n:'우파루파 수조',c:{xm_bcoral:2,log:3},g:'arche',set:'sunk'},{id:'octoStatue',n:'물길 문어 조각상',c:{xm_bell:3,xm_bcoral:3,stone:3},g:'arche',set:'sunk'},
 {id:'goldLamp',n:'금빛 조명',c:{pulse:2,stone:2},g:'arche',set:'core'},{id:'heartLamp',n:'심장 등불',c:{pulse:4,coreX:1},g:'arche',set:'core'},{id:'coreChair',n:'핵 결정 의자',c:{coreX:3,pulse:2,log:2},g:'arche',set:'core'},{id:'nineModel',n:'아홉 수호 기계 모형',c:{coreX:2,relic:1,stone:3},g:'arche',set:'core'}]);
const WALLD=new Set(FURN.filter(q=>q.w).map(q=>q.id));
FURN.forEach(q=>{ITEMS[q.id]={n:q.n,cat:'furn',v:q.g==='prop'?2:1,d:q.g==='prop'?'작업대에서 만든 행성 소품':q.g==='arche'?'아르케 재료로 만든 특별한 가구':q.g==='deco'?'계절 재료로 만든 장식'+(q.w?' (방에서는 벽에 걸려요)':''):'작업대에서 만든 가구',furn:1};});
SYN.forEach(i=>{ITEMS[i.id]=Object.assign({},ITEMS[i.id]||{},{n:i.n,cat:i.cat,base:i.base,el:i.el,h:i.h,col:i.col,water:i.water,fos:i.fos,syn:1,v:Math.max(1,(i.base?i.base[1]:1)+i.el.length+(i.fos?2:0)),d:i.h});});
/* 12-09 사용자 목록 수정: 빠진 아이템은 합성·도감에서만 빼고, 이미 가진/놓은 것은 그대로 보이게 ITEMS에는 남김 */
const SYN_DROP=['sunflower','moss','seaweed','corn','kelp','laver','sealettuce','agar','sargassum','hijiki','eelgrass','codium','mangrove','rabbit','cat','fish','turtle','cow','deer','penguin','bear','octopus','crab','seahorse','squid','shrimp'];
for(let i=SYN.length-1;i>=0;i--)if(SYN_DROP.includes(SYN[i].id)||SYN[i].cat==='paleo')SYN.splice(i,1);
/* 지질시대 탭은 화석 도감으로 씀 (renderDex) */
/* 사는 곳: 바다 · 바닷가 · 강/호수 · 연잎(개구리) */
const HAB={shark:'sea',whale:'sea',dolphin:'sea',ray:'sea',jelly:'sea',clownfish:'sea',seal:'sea',c_pink:'sea',c_purple:'sea',c_orange:'sea',c_yellow:'sea',c_blue:'sea',clam:'shore',urchin:'shore',starfish:'shore',duck:'fresh',frog:'frog',lilypad:'fresh',lotus:'fresh',cattail:'fresh',duckweed:'fresh',waterlily:'fresh'};
const HAB_N={sea:'🌊 바다',shore:'🏖 바닷가',fresh:'🏞 강·호수',frog:'🪷 연잎이나 호수·늪'};
const HAB_TIP={sea:'행성의 바다 위를 눌러 보세요',shore:'바다와 맞닿은 낮은 가장자리에 놓아요',fresh:'삽으로 땅을 파서 물을 채우면 호수가 돼요 (바다에는 못 살아요)',frog:'연잎·수련 위, 또는 땅을 파서 만든 호수에 놓아요'};
const LILY=['lilypad','waterlily'];
const WLIFT={dolphin:-.9,c_pink:-1.2,c_purple:-1.2,c_orange:-1.2,c_yellow:-1.2,c_blue:-1.2,frog:.12};
const CSPD={shark:3.2,whale:1.1,dolphin:3,ray:1.3,jelly:.35,clownfish:1.5,seal:1.7,duck:.9,frog:1.5,clam:.12,urchin:.08,starfish:.15,butterfly:2,horse:1.8};
const CRNG={sea:16,shore:3,fresh:6,frog:4};
const LV_NEED=[0,6,18,40,80,130,200,290,400,540];
STARTER_DEX.forEach(id=>{if(!S.dex[id])S.dex[id]=1;});
const score=()=>(S.deco||[]).reduce((a,d)=>a+(!d.w&&ITEMS[d.t]?ITEMS[d.t].v:0),0);
const planetLv=()=>{const s=score();let l=1;LV_NEED.forEach((n,i)=>{if(s>=n)l=i+1;});return Math.min(l,LV_NEED.length);};
const addEl=(k,n=1)=>{S.el[k]=(S.el[k]||0)+n;save();};
const hasNeed=need=>Object.entries(need).every(([k,n])=>(S.el[k]||0)>=n);
const payNeed=need=>Object.entries(need).forEach(([k,n])=>S.el[k]-=n);
const needHTML=need=>'<span class="need">'+Object.entries(need).map(([k,n])=>`<span class="el ${(S.el[k]||0)>=n?'':'no'}" title="${EL[k]||k}">${k}${n>1?'×'+n:''}</span>`).join('')+'</span>';

/* ═════ 화면 ═════ */
const cv=$('#gl'),R=new THREE.WebGLRenderer({canvas:cv,antialias:false});
R.outputColorSpace=THREE.LinearSRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=THREE.BasicShadowMap;R.setPixelRatio(1);
let PX=2,VW=1,VH=1;
const rt=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthTexture:new THREE.DepthTexture(4,4)});
/* 뒤처리: 깊이 외곽선 → 높이 안개 → 갓레이 → 색온도 → 4×4 디더링으로 색 단계 줄이기 (도트 그림 느낌) */
const post=new THREE.ShaderMaterial({uniforms:{tC:{value:rt.texture},tD:{value:rt.depthTexture},px:{value:new THREE.Vector2()},cn:{value:1},cf:{value:100},
    uIP:{value:new THREE.Matrix4()},uCW:{value:new THREE.Matrix4()},uPR:{value:0},uFBU:{value:new THREE.Vector3(0,1,0)},uFBD:{value:0},uH0:{value:0},uHF:{value:0},uHS:{value:3},uHC:{value:new THREE.Color(1,1,1)},
    uGR:{value:0},uSun:{value:new THREE.Vector2(.5,1.2)},uSunC:{value:new THREE.Color(1,.9,.7)},uTint:{value:new THREE.Vector3(1,1,1)},uDC:{value:1},uLV:{value:9}},
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`#include <packing>
    uniform sampler2D tC,tD;uniform vec2 px,uSun;uniform vec3 uFBU;uniform float uFBD;uniform float cn,cf,uPR,uH0,uHF,uHS,uGR,uDC,uLV;uniform mat4 uIP,uCW;uniform vec3 uHC,uSunC,uTint;varying vec2 vU;
    float Z(vec2 o){float d=texture2D(tD,vU+o*px).x;return d>=1.?-1e5:perspectiveDepthToViewZ(d,cn,cf);}
    float B2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
    float B4(vec2 a){return B2(.5*a)*.25+B2(a);}
    void main(){vec4 c=texture2D(tC,vU);float d=texture2D(tD,vU).x;float z=Z(vec2(0.));
      float n=max(max(Z(vec2(1.,0.)),Z(vec2(-1.,0.))),max(Z(vec2(0.,1.)),Z(vec2(0.,-1.))));
      if(n-z>.35+abs(z)*.045)c.rgb*=.45;
      if(d<1.&&uHF>0.){vec4 v=uIP*vec4(vU*2.-1.,d*2.-1.,1.);v/=v.w;vec3 w=(uCW*vec4(v.xyz,1.)).xyz;
        float h=uPR>0.?length(w+uFBU*uFBD)-uPR-uFBD:w.y-uH0;float f=uHF*exp(-max(h,0.)/uHS)*(1.-exp(-length(v.xyz)/38.));c.rgb=mix(c.rgb,uHC,clamp(f,0.,.88));}
      if(uGR>0.){vec2 asp=vec2(px.y/px.x,1.),dl=(vU-uSun)/40.,q=vU;float a=0.,dec=1.;
        for(int i=0;i<40;i++){q-=dl;float s=(q.x<0.||q.x>1.||q.y<0.||q.y>1.)?0.:step(1.,texture2D(tD,q).x);a+=s*dec*exp(-length((q-uSun)*asp)*1.5);dec*=.97;}
        c.rgb+=uSunC*(a/40.)*uGR*1.9;}
      c.rgb*=uTint;
      float b=B4(floor(gl_FragCoord.xy/uDC))-.5;c.rgb=floor(clamp(c.rgb,0.,1.)*uLV+.5+b*.9)/uLV;gl_FragColor=vec4(c.rgb,1.);}`,depthTest:false,depthWrite:false});
const pScene=new THREE.Scene(),pCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);{const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),post);q.frustumCulled=false;pScene.add(q);}
function resize(){const w=innerWidth,h=innerHeight;PX=S&&S.cfg?({high:1,mid:1.25,low:2})[GQ()]:1;VW=Math.ceil(w/PX);VH=Math.ceil(h/PX);R.setSize(VW,VH,false);rt.setSize(VW,VH);post.uniforms.px.value.set(1/VW,1/VH);post.uniforms.uDC.value=w>760?2:1;
  Object.values(SC).forEach(s=>{if(s.cam){s.cam.aspect=w/h;s.cam.updateProjectionMatrix();}});}
const tex=c=>{const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.colorSpace=THREE.NoColorSpace;return t;};
/* PBR 재질: 거칠기·금속성으로 빛을 받음 (명암은 뒤처리 디더링이 도트처럼 끊어 줌) */
const toonMat=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.86,metalness:0},o||{}));
/* 바람: 공통 시간·세기 + 높이에 따라 흔들림 (뿌리는 고정, 위로 갈수록 크게) */
const WU={uT:{value:0},uW:{value:1}};
function windMat(H,amp){const m=toonMat({vertexColors:true});m.onBeforeCompile=sh=>{bendHook(sh);sh.uniforms.uT=WU.uT;sh.uniforms.uW=WU.uW;sh.uniforms.uWH={value:H};sh.uniforms.uWA={value:amp};
  sh.vertexShader='uniform float uT,uW,uWH,uWA;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 wp0=modelMatrix[3].xyz;
    #ifdef USE_INSTANCING
      wp0+=instanceMatrix[3].xyz;
    #endif
    float ph=dot(wp0,vec3(.31,.27,.23)),k=pow(clamp(position.y/uWH,0.,1.4),2.)*uWA*uW;
    float sw=sin(uT*1.6+ph)*.65+sin(uT*3.3+ph*1.9)*.35*uW;
    transformed.x+=sw*k;transformed.z+=cos(uT*1.2+ph*1.3)*k*.45;`);};return m;}
/* 하늘도 매끈한 그라데이션 대신 몇 개의 띠로 */
function skyTex(top,bot,stars){const c=document.createElement('canvas');c.width=8;c.height=256;const g=c.getContext('2d'),A=col3(top),B=col3(bot),N=7;
  for(let i=0;i<N;i++){const t=Math.pow(i/(N-1),1.4),y0=Math.round(256*Math.pow(i/N,.8)),y1=Math.round(256*Math.pow((i+1)/N,.8));g.fillStyle=`rgb(${lerp(A[0],B[0],t)*255|0},${lerp(A[1],B[1],t)*255|0},${lerp(A[2],B[2],t)*255|0})`;g.fillRect(0,y0,8,y1-y0);}
  if(stars){const s2=document.createElement('canvas');s2.width=256;s2.height=256;const q=s2.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(c,0,0,256,256);for(let i=0;i<70;i++){q.fillStyle=i%7?'#e8eeff':'#ffe28a';q.fillRect(hash(i,1,3)*256|0,hash(i,2,3)*200|0,1,1);}return tex(s2);}
  return tex(c);}
function skyTexOld(top,bot,stars){const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,top);gr.addColorStop(1,bot);g.fillStyle=gr;g.fillRect(0,0,128,128);
  if(stars){for(let i=0;i<70;i++){g.fillStyle=i%7?'#e8eeff':'#ffe28a';g.fillRect(hash(i,1,3)*128|0,hash(i,2,3)*128|0,1,1);}}return tex(c);}

/* ═════ 복셀 모형 만들기: 칸마다 정육면체, 보이는 면만 ═════ */
const FACES=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],
  [[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]];
const col3=c=>{const n=typeof c==='number'?c:parseInt(c.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
/* f: 잘게 쪼개기 — 좌표는 그대로 쓰고 한 칸을 f×f×f 작은 블록으로 (둥근 모양이 덜 각짐) */
class Vox{constructor(f=1){this.m=new Map();this.f=f;}
  k(x,y,z){return x+'|'+y+'|'+z;}
  _s(x,y,z,c){if(c==null)this.m.delete(this.k(x,y,z));else this.m.set(this.k(x,y,z),[x,y,z,c]);}
  set(x,y,z,c){const f=this.f;for(let i=0;i<f;i++)for(let j=0;j<f;j++)for(let k=0;k<f;k++)this._s(x*f+i,y*f+j,z*f+k,c);return this;}
  has(x,y,z){return this.m.has(this.k(x,y,z));}
  box(x0,y0,z0,x1,y1,z1,c){const f=this.f;for(let x=x0*f;x<(x1+1)*f;x++)for(let y=y0*f;y<(y1+1)*f;y++)for(let z=z0*f;z<(z1+1)*f;z++)this._s(x,y,z,typeof c==='function'?c(Math.floor(x/f)+(x%f)*7,Math.floor(y/f),Math.floor(z/f)+(z%f)*5):c);return this;}
  ball(cx,cy,cz,r,c,sy=1){const f=this.f,X=(cx+.5)*f-.5,Y=(cy+.5)*f-.5,Z=(cz+.5)*f-.5,rf=r*f,R=Math.ceil(rf*Math.max(1,sy))+1;
    for(let x=Math.floor(X-R);x<=X+R;x++)for(let y=Math.floor(Y-R);y<=Y+R;y++)for(let z=Math.floor(Z-R);z<=Z+R;z++){const dx=x-X,dy=(y-Y)/sy,dz=z-Z;if(dx*dx+dy*dy+dz*dz<=rf*rf+.3*f)this._s(x,y,z,typeof c==='function'?c(Math.floor(x/f)+(x%f)*7,Math.floor(y/f),Math.floor(z/f)+(z%f)*5):c);}return this;}
  /* s: 한 칸 크기, piv: 원점이 될 칸 좌표(기본: 가운데 바닥) */
  build(s=1,piv){let mx=1e9,Mx=-1e9,my=1e9,mz=1e9,Mz=-1e9;this.m.forEach(([x,y,z])=>{mx=Math.min(mx,x);Mx=Math.max(Mx,x);my=Math.min(my,y);mz=Math.min(mz,z);Mz=Math.max(Mz,z);});
    const p=piv||[(mx+Mx+1)/2,my,(mz+Mz+1)/2],P=[],N=[],C=[];s/=this.f;
    this.m.forEach(([x,y,z,c])=>{const [r,g,b]=col3(c),v=.93+hash(x,y,z)*.1;
      FACES.forEach(([n,q])=>{if(this.has(x+n[0],y+n[1],z+n[2]))return;const k=n[1]>0?1.06:n[1]<0?.7:1;
        [0,1,2,0,2,3].forEach(i=>{const o=q[i];P.push((x+o[0]-p[0])*s,(y+o[1]-p[1])*s,(z+o[2]-p[2])*s);N.push(...n);C.push(r*v*k,g*v*k,b*v*k);});});});
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
    G.computeBoundingSphere();return G;}}
/* 앞뒤 감김 방향을 법선에 맞게 정리 (어느 면이든 바깥을 보게) */
function fixWinding(G){const p=G.attributes.position.array,n=G.attributes.normal.array,c=G.attributes.color.array;
  for(let i=0;i<p.length;i+=9){const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];
    const cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx;if(cx*n[i]+cy*n[i+1]+cz*n[i+2]<0){for(let k=0;k<3;k++){const t=p[i+3+k];p[i+3+k]=p[i+6+k];p[i+6+k]=t;const u=c[i+3+k];c[i+3+k]=c[i+6+k];c[i+6+k]=u;}}}return G;}
const VM=toonMat({vertexColors:true});
const WMAT={tree:windMat(16,.42),pine:windMat(18,.3),flower:windMat(1.4,.16),sprout:windMat(1.,.14),grass:windMat(1.,.16)};
const vmesh=(G,cast=true)=>{const m=new THREE.Mesh(G.userData.smooth?G:fixWinding(G),VM);m.castShadow=cast;m.receiveShadow=true;return m;};

/* ── 부드러운 모형 만들기: 공·원기둥·원뿔 등을 합쳐 한 덩어리로 (꼭짓점 색 + 살짝 얼룩) ── */
const _q=new THREE.Quaternion(),_e=new THREE.Euler();
class Geo{constructor(){this.P=[];this.N=[];this.C=[];}
  add(g,col,o={}){const G=g.index?g.toNonIndexed():g;const s=o.s==null?1:o.s;G.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...(o.p||[0,0,0])),_q.setFromEuler(_e.set(...(o.r||[0,0,0]))),new THREE.Vector3(...(typeof s==='number'?[s,s,s]:s))));
    const pa=G.attributes.position,na=G.attributes.normal,base=typeof col==='function'?null:col3(col),jt=o.j==null?.07:o.j;
    for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),ny=na.getY(i);this.P.push(x,y,z);this.N.push(na.getX(i),ny,na.getZ(i));
      const c=base||col3(col(x,y,z,ny)),v=(1+(hash(Math.round(x*9),Math.round(y*9),Math.round(z*9))-.5)*jt)*(o.ao?lerp(.78,1,clamp(ny*.5+.5,0,1)):1);this.C.push(c[0]*v,c[1]*v,c[2]*v);}
    return this;}
  build(){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));G.setAttribute('color',new THREE.Float32BufferAttribute(this.C,3));G.computeBoundingSphere();G.userData.smooth=true;return G;}}
/* 울퉁불퉁한 덩어리(나뭇잎·바위·구름): 둥근 공을 잡음으로 밀고 법선은 부드럽게 */
function blob(r,det,amp,seed,sy=1){const G=new THREE.IcosahedronGeometry(r,det),p=G.attributes.position,v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const d=v.clone().normalize(),k=1+(vnoise(d.x*2.2+seed,d.y*2.2,d.z*2.2)-.5)*2*amp;v.multiplyScalar(k);v.y*=sy;p.setXYZ(i,v.x,v.y,v.z);}
  return smoothN(G);}
function smoothN(G){G.computeVertexNormals();const p=G.attributes.position,n=G.attributes.normal,acc=new Map(),key=i=>Math.round(p.getX(i)*1e3)+','+Math.round(p.getY(i)*1e3)+','+Math.round(p.getZ(i)*1e3);
  for(let i=0;i<p.count;i++){const k=key(i),a=acc.get(k)||[0,0,0];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);acc.set(k,a);}
  for(let i=0;i<p.count;i++){const a=acc.get(key(i)),l=Math.hypot(a[0],a[1],a[2])||1;n.setXYZ(i,a[0]/l,a[1]/l,a[2]/l);}return G;}
const SPH=(r,w=14,h=10)=>new THREE.SphereGeometry(r,w,h),CYL=(a,b,h,s=10,hs=1,op=false)=>new THREE.CylinderGeometry(a,b,h,s,hs,op),CONE=(r,h,s=10,hs=1)=>new THREE.ConeGeometry(r,h,s,hs),BOX=(x,y,z)=>new THREE.BoxGeometry(x,y,z),CAP=(r,l)=>new THREE.CapsuleGeometry(r,l,4,10);
const CIRC_HOLE=()=>new THREE.CircleGeometry(1,20);
const leafC=(lo,mid,hi)=>(x,y,z,ny)=>ny>.55?hi:ny<-.2?lo:mid;

/* ── 모형들 (실제 비율: 1m = 2.6 · 사람 1.7m, 나무 약 6m, 집 5.5m, 꽃 0.35m) ── */
const M1=2.6,VS=M1*.2;
const MODELS={},MODEL_R={},MODEL_H={};
/* 바닥 타일: 흙더미 + 원소(불꽃 반응 색) · 흙 타일은 흙더미만 */
const FLAME=[['Li','빨간','#e0313f'],['Sr','진한 빨간','#b0122e'],['Ca','주황','#f0782a'],['Na','노란','#f5c518'],['Ba','황록','#9cc23a'],['B','초록','#2fa84a'],['Cu','청록','#22b59a'],['K','보라','#a46be0']];
ITEMS.tile_soil={n:'흙 타일',v:0,tile:1,col:null,d:'흙더미를 다져 만든 기본 타일'};FLAME.forEach(([e,cn,col])=>ITEMS['tile_'+e]={n:cn+' 타일',v:0,tile:1,col,el:e,d:`${EL[e]}(${e})의 불꽃 반응 색`});
const isTile=t=>!!(ITEMS[t]&&ITEMS[t].tile),TILE_W=2;
function flModel(g,t,pc){const st='#3f8f3a',lf='#5fb847',dk=shade(pc,-30),PI=Math.PI;
  if(t==='fl_rose'){g.add(CYL(.035,.045,.85,6),st,{p:[0,.42,0]});g.add(SPH(.14,8,6),lf,{p:[.12,.3,0],s:[1,.3,.55],r:[0,0,-.4]});g.add(SPH(.17,12,10),dk,{p:[0,.92,0],s:[1,.85,1]});for(let i=0;i<7;i++){const a=i/7*6.28,r=i%2?.13:.16;g.add(SPH(.12,10,6),pc,{p:[Math.cos(a)*r,.9+(i%2)*.04,Math.sin(a)*r],s:[1,.8,.6],r:[0,-a,0]});}}
  else if(t==='fl_tulip'){g.add(CYL(.035,.045,.8,6),st,{p:[0,.4,0]});g.add(SPH(.2,8,6),lf,{p:[.1,.28,0],s:[.35,1,.6],r:[0,0,-.3]});g.add(CYL(.17,.11,.3,10),pc,{p:[0,.95,0]});for(let i=0;i<3;i++){const a=i/3*6.28;g.add(SPH(.11,8,6),pc,{p:[Math.cos(a)*.11,1.1,Math.sin(a)*.11],s:[.8,1.3,.5],r:[0,-a,0]});}}
  else if(t==='fl_cosmos'){g.add(CYL(.022,.03,1,5),st,{p:[0,.5,0]});g.add(SPH(.07,8,6),'#ffd84a',{p:[0,1.02,0]});for(let i=0;i<8;i++){const a=i/8*6.28;g.add(SPH(.11,8,6),pc,{p:[Math.cos(a)*.15,1.01,Math.sin(a)*.15],s:[1.2,.25,.55],r:[0,-a,0]});}}
  else if(t==='fl_lily'){g.add(CYL(.035,.045,.9,6),st,{p:[0,.45,0]});g.add(SPH(.16,8,6),lf,{p:[-.12,.4,0],s:[.3,1,.5],r:[0,0,.4]});[0,2.1,4.2].forEach(a=>g.add(CONE(.13,.36,8),pc,{p:[Math.cos(a)*.12,.98,Math.sin(a)*.12],r:[Math.sin(a)*.9,0,-Math.cos(a)*.9]}));g.add(CYL(.012,.012,.25,4),'#d8a040',{p:[0,1.05,0]});}
  else if(t==='fl_sun'){g.add(CYL(.05,.07,1.6,7),st,{p:[0,.8,0]});[-1,1].forEach(sd=>g.add(SPH(.22,8,6),lf,{p:[sd*.18,.7,0],s:[1,.25,.7],r:[0,0,-sd*.4]}));g.add(CYL(.2,.2,.08,14),'#5a3a1a',{p:[0,1.65,.05],r:[1.2,0,0]});for(let i=0;i<12;i++){const a=i/12*6.28;g.add(SPH(.1,8,6),pc,{p:[Math.cos(a)*.27,1.65+Math.sin(a)*.27*.35,.05+Math.sin(a)*.27*.94],s:[1.4,.3,.6],r:[1.2,0,a]});}}
  else{/* pansy */g.add(CYL(.03,.035,.4,5),st,{p:[0,.2,0]});[-1,1].forEach(sd=>g.add(SPH(.15,8,6),lf,{p:[sd*.15,.1,0],s:[1,.25,.7]}));[[0,.12,.14],[-.14,0,.12],[.14,0,.12],[-.1,-.13,.1],[.1,-.13,.1]].forEach(([x,y,r])=>g.add(SPH(r,10,6),pc,{p:[x,.48+y,.05],s:[1,1,.3]}));g.add(SPH(.07,8,6),'#2a1a2e',{p:[0,.47,.09],s:[1,1,.4]});g.add(SPH(.03,6,4),'#ffd84a',{p:[0,.48,.12]});}}
const SEASONS=['spring','summer','autumn','winter'],SIDX=()=>SEASONS.indexOf(seasonNow());
const TREE_PAL=(sv,bv)=>sv==='spring'?(bv%3===0?['#ffd0e0','#f8a8c8','#d87aa0']:['#a8e870','#86d65a','#5aae46']):sv==='autumn'?[['#ffc040','#f09a2a','#c8661e'],['#ff7a4a','#e0503a','#a8342a'],['#ffe060','#e8c030','#b88a20']][bv%3]:sv==='winter'?['#f4f8ff','#cfdcea','#5a7a6a']:['#86d65a','#62b84a','#3f8f3a'];
const GRASS_PAL=sv=>sv==='spring'?[['#a8ec70','#9ee46c','#b4f07a','#94de62'],'#6cbc4c']:sv==='autumn'?[['#d8c060','#c8a848','#e0c870','#b89a40'],'#9a8a3a']:sv==='winter'?[['#e8f0f8','#dce6f0','#f4f8ff','#d0dcea'],'#b8c8d8']:[['#8ad860','#7ccc56','#9ce46c','#84d45a'],'#62ae48'];
const GROUND_PAL={spring:['#7cd05a','#64b84a'],summer:['#6cc04f','#58ae4a'],autumn:['#b8a850','#9a8a3a'],winter:['#e6ecf2','#d0dae4']};
const seasonVar=t=>['tree','pine','grass'].includes(t)?(SIDX()+1)*100:0;
function model(t,variant=0){const key=t+variant;if(MODELS[key])return MODELS[key];const g=new Geo(),sv=variant>=100?SEASONS[Math.floor(variant/100)-1]:null;variant=variant%100;const H=(a,b)=>hash(a,b,variant*31+7);
  if(isTile(t)){const c=ITEMS[t].col||planetSoil().c;g.add(BOX(TILE_W,.24,TILE_W),(x,y,z,ny)=>ny>.5?(Math.abs(x)>.86||Math.abs(z)>.86?shade(c,-14):c):shade(c,-30),{p:[0,.12,0]});}
  else if(t==='grass'){const [cs,gb]=GRASS_PAL(sv);for(let i=0;i<6;i++){const a=H(i,1)*6.28,r=H(i,2)*.3,h=.38+H(i,3)*.3;const tip=cs[(i+variant)%4];g.add(CONE(.28,h,4,2),(x,y)=>y<h*.35?gb:tip,{p:[Math.cos(a)*r,h/2,Math.sin(a)*r],r:[(H(i,4)-.5)*.6,a,(H(i,5)-.5)*.6],s:[1,1,.45],j:.12});}}
  else if(t==='sprout'){g.add(CYL(.05,.06,.55,6),'#4c9a3a',{p:[0,.27,0]});g.add(SPH(.2,10,6),'#7bd14f',{p:[-.17,.6,0],s:[1,.35,.6],r:[0,0,.5]});g.add(SPH(.2,10,6),'#6ac04a',{p:[.17,.62,0],s:[1,.35,.6],r:[0,0,-.5]});}
  else if((t||'').startsWith('fl_')){const pc=variant>=10&&FCOL[variant-10]?FCOL[variant-10].c:'#ff7aa8';flModel(g,t,pc);}
  else if(t==='flower'){const pc=variant>=10&&FCOL[variant-10]?FCOL[variant-10].c:['#ff7aa8','#ffd84a','#b49cff','#ff8a3d'][variant%4];g.add(CYL(.035,.045,.8,6),'#3f8f3a',{p:[0,.4,0]});g.add(SPH(.15,8,6),'#5fb847',{p:[.12,.25,0],s:[1,.3,.5],r:[0,0,-.4]});
    g.add(SPH(.1,10,8),'#ffe08a',{p:[0,.86,0],s:[1,.7,1]});for(let i=0;i<5;i++){const a=i/5*6.28;g.add(SPH(.13,10,6),pc,{p:[Math.cos(a)*.16,.84,Math.sin(a)*.16],s:[1,.45,.75],r:[0,-a,0]});}}
  else if(t==='rock'){const rc=(x,y,z,ny)=>ny>.6?'#a29d96':y<.3?'#6f6a66':'#8a8580';g.add(blob(1.55,3,.18,variant*3+1,.68),rc,{p:[0,.8,0],j:.1});g.add(blob(.8,2,.2,variant*3+5,.75),rc,{p:[1.45,.4,1],j:.1});}
  else if(t==='tree'){const bark=(x,y,z)=>hash(Math.round(y*3),Math.round(x*3),1)<.3?'#7a4a2a':'#8a5a32';g.add(CYL(.42,.72,9,9),bark,{p:[0,4.5,0]});g.add(CYL(.18,.3,2.8,7),bark,{p:[1.1,7.2,0],r:[0,0,-.9]});
    const TP=TREE_PAL(sv,variant),lc=(x,y,z,ny)=>{const k=clamp((y-7)/7,0,1)*.6+clamp(ny,0,1)*.4;return k>.62?TP[0]:k>.36?TP[1]:TP[2];};
    g.add(blob(3.3,3,.12,variant+2,.9),lc,{p:[0,10.4,0],j:.1});
    for(let i=0;i<10;i++){const a=i*2.4+variant,b=(i%3-1)*.55+.2,rr=1.7+H(i,7)*.9,d=3.1;g.add(blob(rr,2,.14,i+variant*5,.9),lc,{p:[Math.cos(a)*Math.cos(b)*d,10.4+Math.sin(b)*d*.85,Math.sin(a)*Math.cos(b)*d],j:.1});}
    g.add(blob(2,2,.12,variant+30,.9),lc,{p:[0,13.4,0],j:.1});
    [0,2.1,4.2].forEach(a=>g.add(CONE(.45,1.4,6),bark,{p:[Math.cos(a)*.6,.5,Math.sin(a)*.6],r:[Math.sin(a)*.5,0,-Math.cos(a)*.5]}));
    for(let i=0;i<7;i++){const a=H(i,1)*6.28,b=-.1+H(i,2)*.9,d=new THREE.Vector3(Math.cos(a)*Math.cos(b),Math.sin(b)*.85,Math.sin(a)*Math.cos(b));g.add(SPH(.26,8,6),planetFruit().c,{p:[d.x*4.75,10.4+d.y*4.75,d.z*4.75]});}}
  else if(t==='pine'){g.add(CYL(.35,.55,4.5,8),'#7a4a2a',{p:[0,2.2,0]});const lc=sv==='winter'?leafC('#3a5a4a','#cfdcea','#f4f8ff'):sv==='spring'?leafC('#2a6a3e','#3a8a52','#5ab06a'):leafC('#245e3a','#2f7a4a','#3f9a5a');for(let i=0;i<4;i++){const r=3.9-i*.85,h=5.4-i*.6;g.add(CONE(r,h,11),lc,{p:[0,3.3+i*3.1+h/2,0],r:[0,i,0],j:.12});}g.add(SPH(.3,8,6),'#ffe28a',{p:[0,17.4,0]});}
  else if(t==='fence'){[-2.7,0,2.7].forEach(x=>{g.add(CYL(.17,.2,3,7),'#b07a4a',{p:[x,1.5,0]});g.add(CONE(.2,.3,7),'#b07a4a',{p:[x,3.15,0]});});[1.2,2.3].forEach(y=>g.add(BOX(5.8,.26,.14),'#c48a58',{p:[0,y,0]}));}
  else if(t==='lamp'){g.add(CYL(.6,.75,.5,10),'#4a4a5a',{p:[0,.25,0]});g.add(CYL(.12,.16,8.2,8),'#5a5a6a',{p:[0,4.5,0]});g.add(CYL(.45,.35,.9,8),'#ffe9a0',{p:[0,9.05,0],j:0});g.add(CONE(.62,.55,8),'#3a3a4a',{p:[0,9.78,0]});g.add(SPH(.12,6,4),'#3a3a4a',{p:[0,10.1,0]});}
  else if(t==='mushBig'){const cc=['#e5483d','#c48aff','#ff9ac0','#ffb347'][variant%4];g.add(CYL(.45,.6,2.6,10),'#f4ecd8',{p:[0,1.3,0],j:.04});g.add(SPH(1.7,16,10),(x,y,z,ny)=>ny<-.2?'#f4e0c8':cc,{p:[0,2.7,0],s:[1,.55,1],j:.03});
    for(let i=0;i<6;i++){const a=i*1.05+H(i,1),r=.9+H(i,2)*.4;g.add(SPH(.2,8,6),'#ffffff',{p:[Math.cos(a)*r,3.25-r*.25,Math.sin(a)*r],j:0});}}
  else if(t==='iceRock'){const cc=(x,y,z,ny)=>ny>.4?'#ffffff':'#bfe6ff';[[0,0,0,1.2],[.9,0,.4,.7],[-.7,0,-.5,.6]].forEach(([x,y,z,s2])=>g.add(new THREE.DodecahedronGeometry(1*s2,0),cc,{p:[x,.7*s2,z],s:[1,1.1,1],r:[H(x*9,3),H(z*9,4)*3,0],j:.05}));}
  else if(t==='gearM'){const gc=['#a8adb5','#c89a5a','#8a9098'][variant%3],n=10,R0=1.5;g.add(CYL(R0,R0,.5,24),gc,{p:[0,1.2,0],r:[Math.PI/2,0,.3],j:.03});g.add(CYL(.5,.5,.6,12),shade(gc,-30),{p:[0,1.2,0],r:[Math.PI/2,0,0]});
    for(let i=0;i<n;i++){const a=i/n*6.28;g.add(BOX(.5,.5,.5),gc,{p:[Math.cos(a)*(R0+.2),1.2+Math.sin(a)*(R0+.2),0],r:[0,0,a],j:.03});}g.add(new THREE.DodecahedronGeometry(.9,0),'#6a6a6a',{p:[.4,.2,.4],s:[1.6,.5,1.2],j:.06});}
  else if(t==='scrapM'){[[0,.4,0,1.4,.8,1,'#8a9098'],[.5,1.05,.2,.9,.5,.7,'#c86a3a'],[-.6,.9,-.3,.7,.7,.7,'#6a7a8a']].forEach(([x,y,z,a,b,c,col],i)=>g.add(BOX(a,b,c),col,{p:[x,y,z],r:[H(i,1)*.5,H(i,2)*3,H(i,3)*.4],j:.06}));g.add(CYL(.18,.18,1.8,8),'#b0b8c0',{p:[.2,1.2,-.5],r:[.4,0,1.1]});g.add(SPH(.18,8,6),'#ffd84a',{p:[-.5,1.35,-.3],j:0});}
  else if(t==='lavaRock'){[[0,0,0,1.3],[1,0,.5,.7],[-.8,0,-.4,.8]].forEach(([x,y,z,s2],i)=>{g.add(new THREE.DodecahedronGeometry(1*s2,0),(px,py,pz,ny)=>H(i,Math.floor(px*7+pz*5))>.82?'#ff7a20':'#3a3034',{p:[x,.6*s2,z],s:[1,.85,1],r:[H(i,5),H(i,6)*3,0],j:.04});});}
  else if(t==='crystal'){const cc=(x,y,z,ny)=>ny>.3?'#ffffff':'#d6eeff';[[0,0,0,1.3,0],[.75,0,.5,.9,.35],[-.7,0,.45,.7,-.4],[.1,0,-.7,.6,.2]].forEach(([x,y,z,s,r])=>g.add(new THREE.OctahedronGeometry(.55*s,0),cc,{p:[x,1.3*s,z],s:[1,2.4,1],r:[r*.6,r,r],j:.05}));}
  else if(t==='fountain'){const st=(x,y,z,ny)=>ny>.5?'#c2bcb2':'#a8a298';g.add(CYL(4.4,4.6,1.3,24),st,{p:[0,.65,0]});g.add(CYL(3.9,3.9,.12,24),'#59b8f0',{p:[0,1.28,0],j:.02});g.add(CYL(.5,.65,3,10),'#c8c2b8',{p:[0,2.6,0]});
    g.add(CYL(1.7,1.1,.5,16),st,{p:[0,4.3,0]});g.add(CYL(1.45,1.45,.06,16),'#8fd8ff',{p:[0,4.56,0],j:0});g.add(SPH(.35,8,6),'#c8f0ff',{p:[0,5.1,0],s:[1,1.6,1]});}
  else if(t==='house'){const W=7.8,D=6,WH=7.2;g.add(BOX(W*2,WH,D*2),(x,y)=>Math.round(y*1.2)%4===0?'#f0e0c0':'#fff1d6',{p:[0,WH/2,0],j:.03});g.add(BOX(W*2+.4,.5,D*2+.4),'#c8b090',{p:[0,.25,0]});
    const rl=Math.hypot(D+1,4.6),ra=Math.atan2(4.6,D+1);[1,-1].forEach(sd=>g.add(BOX(W*2+1.4,.55,rl),(x,y,z)=>Math.round(z*1.4)%2?'#e5483d':'#c8302a',{p:[0,WH+2.3,sd*(D+1)/2],r:[sd*ra,0,0],j:.05}));
    const tri=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-D,0,0),new THREE.Vector3(D,0,0),new THREE.Vector3(0,4.5,0)]);tri.computeVertexNormals();[[W,1],[-W,-1]].forEach(([x,sd])=>{const t2=tri.clone();g.add(t2,'#f6e6c6',{p:[x*.998,WH,0],r:[0,sd*Math.PI/2,0]});g.add(tri.clone(),'#f6e6c6',{p:[x*.998,WH,0],r:[0,-sd*Math.PI/2,0]});});
    g.add(BOX(2.2,4.6,.3),'#8a5a32',{p:[0,2.55,D+.1]});g.add(SPH(.15,6,4),'#ffd84a',{p:[.7,2.6,D+.3]});[-4.4,4.4].forEach(x=>{g.add(BOX(2.2,1.8,.2),'#8fd8ff',{p:[x,3.8,D+.05],j:0});g.add(BOX(2.8,.25,.4),'#ffffff',{p:[x,2.8,D+.2]});});
    g.add(BOX(1.1,3,1.1),'#8a7a70',{p:[4.2,WH+3.5,-1.2]});}
  else if(t==='statue'){g.add(CYL(2.6,2.9,2.1,12),(x,y,z,ny)=>ny>.5?'#e6dece':'#d0c8b8',{p:[0,1.05,0]});const au='#f2c230';g.add(CAP(.95,2.2),au,{p:[0,4.4,0]});g.add(SPH(1.25,14,10),'#ffd84a',{p:[0,7.3,0]});
    g.add(CAP(.32,1.6),au,{p:[1.3,7.1,0],r:[0,0,-.35]});g.add(CAP(.32,1.4),au,{p:[-1.25,4.8,0],r:[0,0,.25]});g.add(SPH(.5,8,6),'#fff2a0',{p:[1.75,8.4,0]});}
  else if(t==='mfish'){/* 잠긴섬 작은 괴물: 통통한 물고기 (앞 = +z) */const c=['#ffb347','#ffd84a','#ff7a8a'][(variant-1)%3]||'#ffb347',lt=shade(c,36),dk=shade(c,-26);
    g.add(SPH(.9,16,12),(x,y,z,ny)=>ny<-.3?lt:c,{p:[0,1.1,0],s:[.78,.82,1.25],j:.03});[-.25,.3].forEach(z=>g.add(CYL(.74,.74,.16,14),'#ffffff',{p:[0,1.1,z],r:[Math.PI/2,0,0],s:[.98,1,1.06],j:0}));
    g.add(BOX(.12,.9,.8),dk,{p:[0,1.15,-1.35],r:[.0,0,0],j:.03});g.add(BOX(.12,.5,.5),dk,{p:[0,1.55,-1.5],r:[.6,0,0],j:0});g.add(BOX(.12,.5,.5),dk,{p:[0,.75,-1.5],r:[-.6,0,0],j:0});
    g.add(BOX(.1,.42,.7),dk,{p:[0,1.86,-.1],r:[-.3,0,0],j:0});[-1,1].forEach(sd=>{g.add(BOX(.08,.3,.42),dk,{p:[sd*.66,.95,.2],r:[0,sd*.5,sd*.5],j:0});g.add(SPH(.17,8,6),'#ffffff',{p:[sd*.52,1.3,.72],j:0});g.add(SPH(.1,8,6),'#2a2140',{p:[sd*.6,1.3,.8],j:0});});
    g.add(SPH(.14,8,6),dk,{p:[0,1.0,1.1],s:[1.2,.7,.6],j:0});}
  else if(t==='msquid'){/* 잠긴섬 큰 괴물: 서 있는 오징어 (세모 지느러미 + 다리 8개) */const c=['#ff8ab8','#b89aff','#e86a5a'][(variant-1)%3]||'#ff8ab8',lt=shade(c,32),dk=shade(c,-24);
    g.add(SPH(.78,14,12),(x,y,z,ny)=>ny>.5?lt:c,{p:[0,2.2,0],s:[1,1.55,1],j:.03});g.add(CONE(.7,.8,4),c,{p:[0,3.55,0],r:[0,Math.PI/4,0],j:.03});[-1,1].forEach(sd=>g.add(BOX(.12,.9,.9),dk,{p:[sd*.7,3.05,0],r:[0,0,sd*.5],j:0}));
    for(let i=0;i<5;i++)g.add(SPH(.1,6,5),dk,{p:[Math.sin(i*1.3)*.5,2.1+i*.28,Math.cos(i*1.3)*.62],j:0});
    g.add(SPH(.62,12,10),lt,{p:[0,1.3,0],s:[1,.75,1],j:.02});[-1,1].forEach(sd=>{g.add(SPH(.2,8,6),'#ffffff',{p:[sd*.3,1.42,.52],j:0});g.add(SPH(.11,8,6),'#2a2140',{p:[sd*.32,1.42,.66],j:0});g.add(SPH(.09,6,5),'#ff5a7a',{p:[sd*.5,1.18,.44],s:[1,.6,.5],j:0});});
    for(let i=0;i<8;i++){const a=i/8*6.28,L=i%4===0?7:5;for(let j=0;j<L;j++)g.add(BOX(.15,.3,.15),j%2?c:lt,{p:[Math.cos(a)*(.38+j*.05)+Math.sin(j*.8+i)*.06,.95-j*.27,Math.sin(a)*(.38+j*.05)],j:0});}}
  /* ── 잠긴섬 괴물 모양 (이름별 · 앞 = +z · 높이 약 2) — 나중에 Codex가 이 블록만 갈아 끼워도 돼요 ── */
  else if(t==='mturtle'){/* 이끼 거북: 납작한 등딱지 + 이끼 + 지느러미 4개 */const sh='#8a6a3a',mo='#5aa84a',sk='#c8d890';
    g.add(SPH(1.05,16,10),(x,y,z,ny)=>ny>.4&&vnoise(x*2,y*2,z*2)>.45?mo:sh,{p:[0,1.05,0],s:[1,.55,1.15],j:.05});g.add(CYL(1.08,1.12,.22,16),'#d8c890',{p:[0,.82,0],s:[1,1,1.12],j:.03});
    for(let i=0;i<6;i++)g.add(BOX(.36,.12,.36),'#6a5028',{p:[Math.cos(i)*.5,1.55,Math.sin(i)*.55],r:[0,i,0],j:0});
    for(let i=0;i<7;i++)g.add(SPH(.16,6,5),mo,{p:[(hash(i,1,7)-.5)*1.4,1.48+hash(i,2,7)*.12,(hash(i,3,7)-.5)*1.5],s:[1,.6,1],j:.1});
    g.add(SPH(.42,10,8),sk,{p:[0,1.0,1.3],s:[1,.85,1.1],j:.02});[-1,1].forEach(sd=>{g.add(SPH(.1,6,5),'#2a2140',{p:[sd*.2,1.12,1.65],j:0});g.add(BOX(.75,.12,.38),sk,{p:[sd*1.05,.85,.55],r:[0,sd*-.5,sd*.2],j:0});g.add(BOX(.45,.1,.3),sk,{p:[sd*.85,.82,-.8],r:[0,sd*.6,0],j:0});});g.add(CONE(.12,.35,4),sk,{p:[0,.85,-1.3],r:[-Math.PI/2,0,0],j:0});}
  else if(t==='meel'){/* 해초 장어: 길게 구불거리는 몸 + 등에 해초 */const c='#4a7a5a',bl='#c8e0a0',wd='#3ab86a';
    for(let i=0;i<9;i++){const z=1.2-i*.38,x=Math.sin(i*.9)*.35,r=.36-Math.abs(i-2)*.025;g.add(SPH(Math.max(.12,r),10,8),(X,Y,Z,ny)=>ny<-.2?bl:c,{p:[x,1.1,z],s:[1,.9,1.15],j:.02});if(i%2&&i<8)g.add(BOX(.08,.5,.12),wd,{p:[x,1.55,z],r:[.3,0,Math.sin(i)*.3],j:0});}
    g.add(BOX(.06,.5,.6),c,{p:[Math.sin(8*.9)*.35,1.1,-2.0],j:0});[-1,1].forEach(sd=>{g.add(SPH(.11,6,5),'#ffffff',{p:[sd*.2,1.28,1.42],j:0});g.add(SPH(.06,6,4),'#2a2140',{p:[sd*.22,1.28,1.5],j:0});});g.add(BOX(.3,.05,.12),'#2a2140',{p:[0,1.0,1.52],j:0});}
  else if(t==='mscare'){/* 잠긴 허수아비: 십자 막대 + 자루 얼굴 + 밀짚모자 + 해초가 걸친 옷 */const sack='#d8c08a',shirt='#6a8aa8',hat='#e0c060',wd='#3ab86a';
    g.add(BOX(.16,3.2,.16),'#7a5a3a',{p:[0,1.3,0],j:0});g.add(BOX(2.4,.14,.14),'#7a5a3a',{p:[0,2.1,0],j:0});
    g.add(BOX(1.2,1.1,.6),shirt,{p:[0,1.75,0],j:.06});[-1,1].forEach(sd=>{g.add(BOX(.55,.36,.4),shirt,{p:[sd*.85,2.08,0],j:.06});g.add(BOX(.2,.3,.2),'#e0c070',{p:[sd*1.22,1.95,0],j:.1});});
    g.add(SPH(.5,10,8),sack,{p:[0,2.65,0],j:.04});g.add(BOX(.3,.06,.06),'#3a2a20',{p:[0,2.5,.47],j:0});[-1,1].forEach(sd=>{g.add(BOX(.14,.04,.04),'#3a2a20',{p:[sd*.18,2.74,.47],r:[0,0,.78],j:0});g.add(BOX(.14,.04,.04),'#3a2a20',{p:[sd*.18,2.74,.47],r:[0,0,-.78],j:0});});
    g.add(CYL(.85,.85,.08,14),hat,{p:[0,3.0,0],j:.04});g.add(CYL(.4,.48,.4,12),hat,{p:[0,3.2,0],j:.04});g.add(CYL(.49,.49,.1,12),'#c84a4a',{p:[0,3.05,0],j:0});
    for(let i=0;i<5;i++)g.add(BOX(.1,.7+hash(i,1,9)*.5,.06),wd,{p:[-.5+i*.25,1.3,.32],r:[0,0,(hash(i,2,9)-.5)*.4],j:0});g.add(BOX(.08,.8,.06),wd,{p:[.95,1.75,.22],j:0});}
  else if(t==='mcrab'){/* 항아리 소라게: 옆으로 누운 항아리 집 + 집게 + 눈자루 */const pot='#c87a4a',pd='#a85a34',cr='#ff7a5a';
    g.add(CYL(.7,.55,1.4,14),(x,y,z,ny)=>Math.abs(z)<.12?pd:pot,{p:[0,1.15,-.35],r:[Math.PI/2,0,0],j:.03});g.add(CYL(.5,.62,.3,14),pd,{p:[0,1.15,.42],r:[Math.PI/2,0,0],j:.03});g.add(CYL(.8,.8,.1,14),'#e0a070',{p:[0,1.15,-.6],r:[Math.PI/2,0,0],j:0});
    g.add(SPH(.42,10,8),cr,{p:[0,1.0,.62],s:[1.1,.8,.8],j:.02});[-1,1].forEach(sd=>{g.add(BOX(.07,.45,.07),cr,{p:[sd*.18,1.45,.75],j:0});g.add(SPH(.1,6,5),'#2a2140',{p:[sd*.18,1.7,.75],j:0});
      g.add(BOX(.42,.3,.3),cr,{p:[sd*.62,.95,.95],r:[0,sd*.4,0],j:.02});g.add(BOX(.2,.12,.28),cr,{p:[sd*.78,1.12,1.12],r:[0,sd*.4,0],j:0});for(let k=0;k<3;k++)g.add(BOX(.08,.08,.5),cr,{p:[sd*(.35+k*.12),.62,.55-k*.2],r:[0,0,sd*.6],j:0});});}
  else if(t==='mbell'){/* 종탑 해파리: 청동 종처럼 생긴 갓 + 아래에 흔들이 + 촉수 */const bz='#c89a4a',lt='#ffe0a0',tc='#8affd8';
    g.add(SPH(.8,14,10),(x,y,z,ny)=>ny>.6?lt:bz,{p:[0,2.25,0],s:[1,.7,1],j:.02});g.add(CYL(.78,1.1,.85,16),bz,{p:[0,1.7,0],j:.02});g.add(CYL(1.12,1.14,.14,16),'#a87a34',{p:[0,1.28,0],j:0});g.add(BOX(.2,.3,.2),'#a87a34',{p:[0,2.85,0],j:0});
    g.add(SPH(.22,8,6),'#ffd84a',{p:[0,1.05,0],j:0});for(let i=0;i<8;i++){const a=i/8*6.28;for(let j=0;j<5;j++)g.add(BOX(.1,.3,.1),j%2?tc:'#dffff4',{p:[Math.cos(a)*.85+Math.sin(j+i)*.06,1.1-j*.28,Math.sin(a)*.85],j:0});}
    [-1,1].forEach(sd=>{g.add(SPH(.12,8,6),'#2a2140',{p:[sd*.3,1.8,.9],s:[1,1.3,.6],j:0});g.add(SPH(.04,6,4),'#ffffff',{p:[sd*.3+.03,1.86,.96],j:0});});}
  else if(t==='mangler'){/* 등불 아귀: 동그란 어두운 몸 + 큰 입 + 머리 위 등불 */const c='#3a4a6a';
    g.add(SPH(.9,14,10),c,{p:[0,1.1,0],s:[.9,.85,1],j:.04});g.add(BOX(1.1,.1,.2),'#ffffff',{p:[0,.85,.85],j:0});for(let i=0;i<5;i++)g.add(CONE(.06,.18,4),'#ffffff',{p:[-.4+i*.2,.95,.86],r:[Math.PI,0,0],j:0});
    g.add(BOX(.06,.9,.06),c,{p:[0,2.1,.4],r:[.6,0,0],j:0});g.add(SPH(.2,8,6),'#ffe86a',{p:[0,2.45,.85],j:0});[-1,1].forEach(sd=>g.add(SPH(.1,6,5),'#ffe86a',{p:[sd*.4,1.4,.75],j:0}));g.add(BOX(.08,.6,.6),c,{p:[0,1.1,-1.0],j:0});}
  else if(t==='moctopus'){/* 물길 대왕 문어 (우두머리): 큰 머리 + 둥글게 말린 다리 8개 */const c='#c84a6a',lt='#ff8aa0',sp='#ffd0d8';
    g.add(SPH(1.0,16,12),(x,y,z,ny)=>ny>.5?lt:c,{p:[0,2.0,-.1],s:[1,1.2,1.05],j:.03});for(let i=0;i<6;i++)g.add(SPH(.14,6,5),sp,{p:[Math.cos(i*1.1)*.7,2.3+Math.sin(i*2)*.4,Math.sin(i*1.1)*.7-.1],j:0});
    [-1,1].forEach(sd=>{g.add(SPH(.26,8,6),'#ffffff',{p:[sd*.38,1.75,.78],j:0});g.add(SPH(.14,8,6),'#2a2140',{p:[sd*.4,1.75,.98],j:0});g.add(BOX(.32,.06,.06),'#2a2140',{p:[sd*.38,2.08,.86],r:[0,0,sd*-.3],j:0});});g.add(CYL(.12,.16,.25,8),c,{p:[0,1.35,.95],r:[Math.PI/2,0,0],j:0});
    for(let i=0;i<8;i++){const a=i/8*6.28;for(let j=0;j<7;j++){const r=.75+j*.18,ca=a+j*.12;g.add(SPH(.2-j*.018,6,5),j%2?c:lt,{p:[Math.cos(ca)*r,Math.max(.15,1.0-j*.16+(j>4?(j-4)*.1:0)),Math.sin(ca)*r],j:0});}}}
  else if(t==='forgeHouse'){/* 곰 강화소: 돌벽 대장간 + 굴뚝 불빛 + 앞마당 모루 (앞 = +z) */const st='#8a8690',sd='#6c6762',wd='#7a5a3a',rf='#a8483a';
    g.add(BOX(5,3,4),(x,y,z)=>vnoise(x*.8,y*.8,z*.8)<.45?sd:st,{p:[0,1.5,-.6],j:.06});g.add(BOX(5.6,.3,4.6),wd,{p:[0,3.1,-.6]});g.add(CONE(3.9,1.8,4),rf,{p:[0,4.1,-.6],r:[0,Math.PI/4,0],s:[1,1,.82],j:.04});
    g.add(BOX(.9,2.4,.9),sd,{p:[1.6,4.4,-1.4],j:.05});g.add(BOX(1.0,.25,1.0),'#3a3438',{p:[1.6,5.65,-1.4]});g.add(SPH(.32,8,6),'#ff8a3a',{p:[1.6,5.85,-1.4],j:0});
    g.add(BOX(1.5,2,.12),'#4a3020',{p:[-1.0,1.0,1.42]});g.add(BOX(1.6,1.2,.1),'#ff9a4a',{p:[1.3,1.6,1.42]});g.add(BOX(1.8,.14,.2),wd,{p:[1.3,2.25,1.45]});
    g.add(BOX(1.4,.3,.6),'#4a4a52',{p:[1.4,.95,2.6]});g.add(BOX(.5,.6,.4),'#3a3a42',{p:[1.4,.5,2.6]});g.add(CONE(.3,.5,4),'#4a4a52',{p:[2.25,.95,2.6],r:[0,0,-Math.PI/2]});g.add(BOX(.12,.7,.12),wd,{p:[.9,1.4,2.7],r:[0,0,.5]});g.add(BOX(.36,.22,.22),'#6a6a72',{p:[.75,1.72,2.7]});
    g.add(CYL(.5,.55,.9,10),wd,{p:[-2.0,.45,2.3],j:.05});g.add(CYL(.52,.52,.08,10),'#5a5a62',{p:[-2.0,.7,2.3]});}
  else if(t==='slime'){const c=['#7bd14f','#ffb347','#8fd8ff','#c48aff'][variant%4];g.add(SPH(1.15,18,12),(x,y,z,ny)=>ny>.7?shade(c,30):c,{p:[0,.86,0],s:[1,.78,1],j:.04});g.add(SPH(.28,8,6),'#ffffff',{p:[-.45,1.4,.45],s:[1,.6,1],j:0});
    [-.38,.38].forEach(x=>g.add(SPH(.13,8,6),'#2a2140',{p:[x,1.0,1.02],s:[1,1.4,.6],j:0}));}
  else if(t==='mineGate'){/* 광산 입구: 돌무덤 같은 돌 언덕 + 앞쪽에 굴 입구 (임시 모양 · 디자인은 나중에) */
    const rc=(x,y,z,ny)=>ny>.65?'#a8a39c':y<.6?'#6c6762':'#86817b';
    g.add(blob(4.8,3,.16,11,.6),rc,{p:[0,.6,-.8],j:.08});
    /* 언덕 전체를 쌓인 돌로 덮음 (돌무덤) — 앞쪽 굴 자리만 비움 */
    const stc=[(x,y,z,ny)=>ny>.55?'#b4aea6':'#8e8881',(x,y,z,ny)=>ny>.55?'#a39d95':'#7c7670',(x,y,z,ny)=>ny>.55?'#c0bab0':'#98928a'];
    for(let i=0;i<70;i++){const th=H(i,1)*6.28,ph=Math.acos(1-H(i,2)*1.05),sx=Math.sin(ph)*Math.cos(th),sy=Math.cos(ph),sz=Math.sin(ph)*Math.sin(th);
      const x=sx*4.9,y=.6+sy*3.0,z=sz*4.9-.8;if(z>2&&Math.abs(x)<3.4&&y<3.6)continue;const r=.55+H(i,4)*.6;
      g.add(blob(r,2,.24,i+20,.72),stc[i%3],{p:[x,y,z],r:[H(i,5),H(i,6)*6,H(i,7)],j:.1});}
    g.add(blob(1.2,2,.2,40,.75),stc[2],{p:[.3,3.7,-1.1],j:.1});g.add(blob(.8,2,.2,41,.8),stc[0],{p:[-.5,4.5,-.9],j:.1});
    /* 굴 입구: 둥근 돌 테두리 + 안쪽 어둠 */
    const rim=(x,y,z,ny)=>ny>.4?'#c4beb4':'#a49e95';
    g.add(CIRC_HOLE(),'#050408',{p:[0,.3,4.3],s:[1.9,2.4,1],j:0});g.add(CYL(1.85,1.85,2.4,18,1,true),'#141016',{p:[0,.3,3.2],r:[Math.PI/2,0,0],s:[1,1,1.3],j:0});
    for(let i=0;i<11;i++){const a=i/10*Math.PI;g.add(blob(.7+H(i,9)*.2,2,.18,i+60,.85),rim,{p:[Math.cos(a)*2.45,.3+Math.sin(a)*2.85,4.35],j:.08});}
    g.add(BOX(5.6,.25,2.2),'#9a948a',{p:[0,.1,5.2],j:.06});[-3,3].forEach(x=>{g.add(CYL(.12,.14,2.2,6),'#7a4a2a',{p:[x,1.1,5.4]});g.add(BOX(.45,.5,.45),'#ffd070',{p:[x,2.4,5.4],j:0});});}
  else if(t==='shark'){g.add(CONE(.9,2.2,4),'#5a6a7a',{p:[0,.85,0],s:[.22,1,1.3],r:[-.35,0,0]});g.add(SPH(1,12,8),'#3a4a5a',{p:[0,-.9,0],s:[1,.55,3.2]});g.add(CONE(.5,1.2,4),'#5a6a7a',{p:[0,-.4,-2.9],s:[.2,1,1],r:[-.6,0,0]});}
  else if(t==='whale'){g.add(SPH(1.6,18,12),'#3a4a6a',{p:[0,-.5,0],s:[1.3,.5,3.6],j:.03});g.add(SPH(1.5,14,10),'#5a6a88',{p:[0,-.62,.3],s:[1.2,.3,3.2]});g.add(CONE(.35,.6,6),'#2e3c58',{p:[0,.38,-1.6],s:[.4,1,1.4],r:[-.5,0,0]});g.add(SPH(.12,6,4),'#141a2a',{p:[0,.3,2.2],j:0});[-1,1].forEach(x=>g.add(SPH(.1,6,4),'#141a2a',{p:[x*1.75,-.2,3.4],j:0}));}
  else if(t==='whaleTail'){g.add(CYL(.3,.5,1.5,10),'#3a4a6a',{p:[0,.75,0]});[-1,1].forEach(x=>g.add(SPH(.9,12,8),'#3a4a6a',{p:[x*.85,1.55,0],s:[1.3,.16,.55],r:[0,0,x*.3]}));}
  else if(t==='spout'){[[0,.4,.42],[.15,1.0,.36],[-.15,1.6,.3],[.1,2.1,.26],[-.35,2.4,.3],[.4,2.45,.28]].forEach(([x,y,r],i)=>g.add(SPH(r,8,6),'#eef8ff',{p:[x,y,0],j:.05}));}
  else if(t==='dolphin'){g.add(SPH(.8,14,10),'#7a8ea8',{p:[0,0,0],s:[.8,.75,2.6]});g.add(SPH(.6,10,8),'#d8e2ee',{p:[0,-.25,.2],s:[.75,.5,2.2]});g.add(CYL(.12,.22,.9,8),'#7a8ea8',{p:[0,-.05,2.3],r:[Math.PI/2,0,0]});g.add(CONE(.4,1,4),'#6a7e98',{p:[0,.9,-.2],s:[.25,1,1.2],r:[-.4,0,0]});g.add(SPH(.6,8,6),'#6a7e98',{p:[0,0,-2.3],s:[1.5,.15,.5]});[-1,1].forEach(x=>g.add(SPH(.07,6,4),'#141a2a',{p:[x*.45,.2,1.5],j:0}));}
  else if(t==='ray'){g.add(SPH(1,14,8),'#6a5a4a',{p:[0,-.25,0],s:[2.2,.14,1.5]});g.add(SPH(.9,10,6),'#e8dcc8',{p:[0,-.33,0],s:[2,.08,1.3]});g.add(CYL(.05,.12,2.6,6),'#5a4a3a',{p:[0,-.25,-2.6],r:[Math.PI/2,0,0]});[-1,1].forEach(x=>g.add(SPH(.1,6,4),'#141a2a',{p:[x*.35,-.08,.9],j:0}));}
  else if(t==='jelly'){g.add(SPH(.9,14,10,),'#f4a8d8',{p:[0,.15,0],s:[1,.75,1],j:.03});g.add(SPH(.6,10,8),'#ffd8f0',{p:[0,.2,0],s:[1,.7,1]});for(let i=0;i<7;i++){const a=i*.9;g.add(CYL(.04,.06,1.6,5),'#f8c0e4',{p:[Math.cos(a)*.5,-.75,Math.sin(a)*.5],r:[Math.sin(a)*.15,0,Math.cos(a)*.15]});}}
  else if(t==='clownfish'){g.add(SPH(.45,12,8),'#ff7a20',{p:[0,-.05,0],s:[.7,1,1.6]});[.35,-.15].forEach(z=>g.add(CYL(.47,.47,.12,12),'#ffffff',{p:[0,-.05,z],r:[Math.PI/2,0,0],s:[.72,1,1.05],j:0}));g.add(CONE(.35,.6,4),'#ff7a20',{p:[0,-.05,-.85],r:[-Math.PI/2,0,0],s:[.3,1,1.2]});g.add(CONE(.2,.5,4),'#ff7a20',{p:[0,.42,0],s:[.25,1,1.6]});[-1,1].forEach(x=>g.add(SPH(.07,6,4),'#141a2a',{p:[x*.22,.05,.5],j:0}));}
  else if(t==='seal'){g.add(SPH(1,14,10),'#8a8a94',{p:[0,-.25,-.4],s:[.9,.45,1.8]});g.add(SPH(.58,12,8),'#9a9aa6',{p:[0,.38,.75]});g.add(SPH(.28,8,6),'#c8c8d0',{p:[0,.26,1.22],s:[1.2,.8,.8]});g.add(SPH(.08,6,4),'#2a2030',{p:[0,.34,1.42],j:0});[-1,1].forEach(x=>g.add(SPH(.09,6,4),'#141418',{p:[x*.25,.55,1.2],j:0}));}
  else if(t==='duck'){g.add(SPH(.9,14,10),'#f6f4ee',{p:[0,.35,0],s:[.95,.6,1.25]});g.add(SPH(.7,10,8),'#e8e4da',{p:[0,.5,-.6],s:[1,.55,.9]});g.add(SPH(.45,12,8),'#2e8a5a',{p:[0,1.15,.75]});g.add(BOX(.32,.12,.42),'#ff9a2a',{p:[0,1.08,1.25]});[-1,1].forEach(x=>g.add(SPH(.07,6,4),'#141418',{p:[x*.3,1.25,.95],j:0}));}
  else if(t==='frog'){g.add(SPH(.8,14,10),'#5ab84a',{p:[0,.45,0],s:[1,.6,1.05]});g.add(SPH(.55,10,8),'#e8f0b0',{p:[0,.32,.35],s:[1,.5,.9]});[-1,1].forEach(x=>{g.add(SPH(.24,10,8),'#5ab84a',{p:[x*.34,.86,.42]});g.add(SPH(.12,8,6),'#141418',{p:[x*.36,.92,.6],j:0});g.add(SPH(.35,8,6),'#4aa83a',{p:[x*.62,.25,-.3],s:[.7,.5,1.3]});});}
  else if(t==='clam'){g.add(SPH(.6,12,8),'#e8d8c0',{p:[0,.15,0],s:[1.1,.4,.9]});g.add(SPH(.6,12,8),'#d8c4a4',{p:[0,.38,-.08],s:[1.1,.38,.9],r:[-.35,0,0]});}
  else if(t==='urchin'){g.add(SPH(.55,12,8),'#4a2a5a',{p:[0,.45,0]});for(let i=0;i<16;i++){const a=i*2.4,b=(i%4)*.35+.2;const v=new THREE.Vector3(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b));const q=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v));g.add(CONE(.07,.6,4),'#6a3a7a',{p:[v.x*.75,.45+v.y*.75,v.z*.75],r:[q.x,q.y,q.z],j:0});}}
  else if(t==='starfish'){for(let i=0;i<5;i++){const a=i*1.2566;g.add(SPH(.25,8,6),'#ff6a4a',{p:[Math.sin(a)*.42,.12,Math.cos(a)*.42],s:[.9,.45,2.2],r:[0,a,0]});}g.add(SPH(.3,8,6),'#ff7a5a',{p:[0,.14,0],s:[1,.5,1]});}
  else if(t==='lilypad'){g.add(CYL(1.3,1.3,.08,18),'#4aa83a',{p:[0,.04,0],j:.03});g.add(CYL(.9,.9,.09,14),'#5ab84a',{p:[.6,.05,.5],j:.03});}
  else if(t==='waterlily'){g.add(CYL(1.2,1.2,.08,18),'#4aa83a',{p:[0,.04,0],j:.03});for(let i=0;i<8;i++){const a=i*.785;g.add(SPH(.3,8,6),'#ffb8d8',{p:[Math.cos(a)*.3,.28,Math.sin(a)*.3],s:[.6,.4,1.4],r:[0,-a+Math.PI/2,.5]});}g.add(SPH(.18,8,6),'#ffe070',{p:[0,.35,0]});}
  else if(t==='lotus'){g.add(CYL(1.3,1.3,.08,18),'#3a9a4a',{p:[0,.04,0],j:.03});g.add(CYL(.06,.08,1.6,6),'#4a9a3a',{p:[.3,.8,0]});for(let i=0;i<8;i++){const a=i*.785;g.add(SPH(.35,8,6),'#ff8ab8',{p:[.3+Math.cos(a)*.3,1.8,Math.sin(a)*.3],s:[.5,1.2,.5],r:[Math.sin(a)*.5,0,-Math.cos(a)*.5]});}g.add(CYL(.2,.15,.2,10),'#ffd84a',{p:[.3,1.85,0]});}
  else if(t==='duckweed'){for(let i=0;i<14;i++){const a=i*2.4,r=.3+(i%5)*.35;g.add(CYL(.22,.22,.05,8),i%3?'#7ac84a':'#5aa83a',{p:[Math.cos(a)*r,.03,Math.sin(a)*r],j:0});}}
  else if(t==='cattail'){for(let i=0;i<6;i++){const a=i*1.05,r=.35+(i%2)*.25,h=2.4+(i%3)*.4;g.add(CYL(.05,.07,h,5),'#5a9a3a',{p:[Math.cos(a)*r,h/2-.3,Math.sin(a)*r]});g.add(CYL(.13,.13,.6,8),'#7a4a2a',{p:[Math.cos(a)*r,h-.2,Math.sin(a)*r]});}}
  else if(ITEMS[t]&&ITEMS[t].syn&&!['flower','tree','pine'].includes(t)){/* 임시 모양(카테고리별) — 디자인은 나중에 모델만 바꾸면 됨 */
    const it=ITEMS[t],c=it.col||'#'+new THREE.Color().setHSL(hash(t.length,t.charCodeAt(0),3),.55,.55).getHexString();
    if(it.cat==='plant'){const hgt=1.5+it.base[1]*1.6;g.add(CYL(.18,.26,hgt,8),'#6a4a2a',{p:[0,hgt/2,0]});g.add(blob(.9+it.base[1]*.45,2,.15,t.length,.85),'#5fb847',{p:[0,hgt+.5,0],j:.08});g.add(SPH(.35,8,6),c,{p:[.5,hgt+.9,.5]});}
    else if(it.cat==='animal'||it.cat==='paleo'){const sz=it.cat==='paleo'?1.8:1;g.add(SPH(1.1*sz,14,10),c,{p:[0,1.1*sz,0],s:[1.3,.9,1],j:.05});g.add(SPH(.7*sz,12,8),shade(c.length===7?c:'#c8a070',12),{p:[0,1.7*sz,1.1*sz]});[-.25,.25].forEach(x=>g.add(SPH(.12*sz,6,4),'#2a2140',{p:[x*sz,1.9*sz,1.7*sz],j:0}));[[-.6,-.5],[.6,-.5],[-.6,.5],[.6,.5]].forEach(([x,z])=>g.add(CYL(.18*sz,.18*sz,.6*sz,6),shade(c.length===7?c:'#c8a070',-20),{p:[x*sz,.3*sz,z*sz]}));}
    else if(it.cat==='coral'){for(let i=0;i<6;i++){const a=i*1.05,h=1.2+H(i,3)*1.4;g.add(CYL(.12,.22,h,6),c,{p:[Math.cos(a)*.6,h/2,Math.sin(a)*.6],r:[Math.sin(a)*.3,0,Math.cos(a)*.3]});g.add(SPH(.25,6,4),shade(c,20),{p:[Math.cos(a)*.6*(1+h*.25),h,Math.sin(a)*.6*(1+h*.25)]});}}
    else if(it.cat==='gem'){[[0,0,0,1.2],[.6,0,.4,.8],[-.6,0,.3,.7]].forEach(([x,y,z,k])=>g.add(new THREE.OctahedronGeometry(.6*k,0),c,{p:[x,1.1*k,z],s:[1,2,1],j:.04}));}
    else {g.add(blob(1.4,3,.2,t.length*3,.75),(x,y,z,ny)=>ny>.6?shade(c,15):c,{p:[0,.8,0],j:.08});}}
  else if(t==='labHouse'){/* 실험실(집 겸용): 임시 모양 · 디자인은 나중에 */const W=6.5,D=5.5,WH=6.4;
    g.add(BOX(W*2,WH,D*2),(x,y)=>Math.round(y*1.2)%4===0?'#e4ecf0':'#f4f8fa',{p:[0,WH/2,0],j:.03});g.add(BOX(W*2+.4,.5,D*2+.4),'#9aa4ac',{p:[0,.25,0]});
    const rl=Math.hypot(D+1,4.2),ra=Math.atan2(4.2,D+1);[1,-1].forEach(sd=>g.add(BOX(W*2+1.2,.5,rl),(x,y,z)=>Math.round(z*1.4)%2?'#3aa87a':'#2a8a62',{p:[0,WH+2.1,sd*(D+1)/2],r:[sd*ra,0,0],j:.05}));
    const tri=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-D,0,0),new THREE.Vector3(D,0,0),new THREE.Vector3(0,4.1,0)]);tri.computeVertexNormals();[[W,1],[-W,-1]].forEach(([x,sd])=>{g.add(tri.clone(),'#eaf2f4',{p:[x*.998,WH,0],r:[0,sd*Math.PI/2,0]});g.add(tri.clone(),'#eaf2f4',{p:[x*.998,WH,0],r:[0,-sd*Math.PI/2,0]});});
    g.add(BOX(2.4,4.4,.3),'#5a6a7a',{p:[0,2.45,D+.1]});g.add(SPH(.15,6,4),'#ffd84a',{p:[.8,2.5,D+.3]});g.add(new THREE.CircleGeometry(1.1,16),'#8fd8ff',{p:[-3.8,3.8,D+.06],j:0});g.add(new THREE.CircleGeometry(1.1,16),'#8fd8ff',{p:[3.8,3.8,D+.06],j:0});
    g.add(CYL(.6,.6,3,10),'#8a9aa4',{p:[3.6,WH+3.2,-1.4]});g.add(CYL(.9,.5,1.2,10),'#7ad8a0',{p:[0,WH+.9+5.4,D+.2],j:0});g.add(SPH(.9,10,8),'#7ad8a0',{p:[0,WH-.3+5.4,D+.2],j:0});
    g.add(BOX(3.6,.9,.2),'#2a3a4a',{p:[0,WH-.9,D+.12]});}
  else if(t==='warpGate'){/* 워프게이트: 돌 받침 + 세운 고리 + 안쪽 소용돌이 (임시 모양) */g.add(BOX(6.4,.6,2.6),'#8a8aa0',{p:[0,.3,0]});g.add(BOX(5.2,.4,2),'#a0a0b8',{p:[0,.8,0]});
    g.add(new THREE.TorusGeometry(2.6,.42,10,32),(x,y,z)=>Math.round(Math.atan2(y-3.6,x)*4)%2?'#6a5ad8':'#8a7af0',{p:[0,3.6,0],j:.04});[[-2.6,1],[2.6,1]].forEach(([x])=>g.add(BOX(.8,1.6,.9),'#7a7a90',{p:[x,1.6,0]}));g.add(SPH(.35,8,6),'#ffd84a',{p:[0,6.3,0],j:0});}
  else if(t==='cactusH'){g.add(CAP(.55,3.4,6,10),'#4a9a4a',{p:[0,2.2,0],j:.05});g.add(CAP(.32,1.2,4,8),'#4a9a4a',{p:[.8,2.4,0],r:[0,0,-.9]});g.add(CAP(.32,1.4,4,8),'#4a9a4a',{p:[.95,3.1,0]});g.add(CAP(.3,1,4,8),'#4a9a4a',{p:[-.75,2,0],r:[0,0,.9]});g.add(SPH(.18,6,4),'#ff8ac0',{p:[0,4.15,0]});}
  else if(t==='palmH'){for(let i=0;i<6;i++)g.add(CYL(.32-i*.03,.36-i*.03,1.2,8),i%2?'#a07848':'#b48a58',{p:[i*.12,.6+i*1.15,0],r:[0,0,-.06]});for(let i=0;i<6;i++){const a=i/6*6.28;g.add(BOX(3,.12,.8),'#5fb847',{p:[.7+Math.cos(a)*1.3,7.2,Math.sin(a)*1.3],r:[0,-a,-.45],j:.06});}g.add(SPH(.32,8,6),'#7a5030',{p:[.9,6.8,.3]});g.add(SPH(.32,8,6),'#7a5030',{p:[.5,6.8,-.3]});}
  else if(t==='museumHouse'){g.add(BOX(10,1,7),'#c8c0b0',{p:[0,.5,0],j:.03});g.add(BOX(9,5,6),'#e8e0d0',{p:[0,3.5,-.4],j:.02});[-3.6,-1.2,1.2,3.6].forEach(x=>g.add(CYL(.45,.5,5,10),'#f4f0e6',{p:[x,3.5,3]}));g.add(BOX(10,.6,7),'#b8b0a0',{p:[0,6.3,0]});
    const tri=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-5,0,0),new THREE.Vector3(5,0,0),new THREE.Vector3(0,2.4,0)]);tri.computeVertexNormals();g.add(tri.clone(),'#d8d0c0',{p:[0,6.6,3.5]});g.add(tri.clone(),'#d8d0c0',{p:[0,6.6,-3.5],r:[0,Math.PI,0]});[1,-1].forEach(sd=>g.add(BOX(Math.hypot(5,2.4)*1.02,.3,7.2),'#9a8a7a',{p:[sd*2.5,7.8,0],r:[0,0,-sd*Math.atan2(2.4,5)]}));g.add(BOX(2,3,.3),'#6a5040',{p:[0,2.5,2.65]});}
  else if(t==='telescope'){[0,2.09,4.19].forEach(a=>g.add(CYL(.08,.1,2.6,6),'#6a5040',{p:[Math.sin(a)*.6,1.2,Math.cos(a)*.6],r:[Math.cos(a)*.25,0,-Math.sin(a)*.25]}));g.add(BOX(.5,.4,.5),'#5a5a6a',{p:[0,2.5,0]});g.add(CYL(.32,.4,3,12),'#3a4a7a',{p:[0,3.1,.2],r:[-1,0,0]});g.add(CYL(.42,.42,.3,12),'#ffd84a',{p:[0,3.95,1.45],r:[-1,0,0]});}
  else if(t==='snowman'){g.add(SPH(1,12,10),'#ffffff',{p:[0,1,0]});g.add(SPH(.7,12,10),'#ffffff',{p:[0,2.4,0]});g.add(CONE(.12,.6,8),'#ff8a3d',{p:[0,2.4,.8],r:[Math.PI/2,0,0]});g.add(CYL(.5,.5,.6,10),'#2a2a3a',{p:[0,3.2,0]});}
  else if(t==='sakuraPot'){g.add(CYL(.7,.5,1,10),'#c8784a',{p:[0,.5,0]});g.add(CYL(.1,.12,1.6,6),'#7a5030',{p:[0,1.6,0]});g.add(blob(1,2,.15,4,.9),'#ffb0c8',{p:[0,2.7,0],j:.06});}
  else if(t==='sandcastle'){g.add(BOX(2.4,1,2.4),'#f0dca8',{p:[0,.5,0],j:.04});[[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]].forEach(([x,z])=>g.add(CYL(.4,.45,1.6,8),'#e8d098',{p:[x,1.3,z]}));g.add(CYL(.5,.6,1.4,8),'#f0dca8',{p:[0,1.7,0]});g.add(BOX(.05,.5,.3),'#e5483d',{p:[0,2.7,.15]});}
  else if(t==='scarecrow'){g.add(CYL(.1,.1,3,6),'#7a5030',{p:[0,1.5,0]});g.add(BOX(2.2,.15,.15),'#7a5030',{p:[0,2.2,0]});g.add(SPH(.45,10,8),'#f0d8a0',{p:[0,3.1,0]});g.add(CONE(.7,.6,10),'#c8603a',{p:[0,3.6,0]});g.add(BOX(1.2,1,.5),'#e08a3a',{p:[0,2,0]});}
  else if(t==='workbench'){/* 작업대: 두꺼운 나무 상판·모루·망치·톱 (임시 모양) */g.add(BOX(6,.6,3),(x,y,z)=>Math.round(x*1.2)%2?'#b07a48':'#a06c3c',{p:[0,2.7,0],j:.03});[[-2.6,-1.1],[2.6,-1.1],[-2.6,1.1],[2.6,1.1]].forEach(([x,z])=>g.add(BOX(.5,2.4,.5),'#7a5030',{p:[x,1.2,z]}));
    g.add(BOX(5.4,.3,2.4),'#8a5a32',{p:[0,.7,0]});g.add(BOX(1.4,.6,.8),'#6a7078',{p:[-1.4,3.3,0]});g.add(BOX(.6,.5,.6),'#5a6068',{p:[-1.4,2.95,0]});g.add(CYL(.08,.08,1.4,6),'#a0703a',{p:[1.2,3.1,.4],r:[0,0,Math.PI/2]});g.add(BOX(.35,.35,.6),'#8a929c',{p:[1.95,3.1,.4]});
    g.add(BOX(1.6,.06,.6),'#c8ccd4',{p:[.9,3.03,-.6]});g.add(BOX(.5,.25,.25),'#7a5030',{p:[1.85,3.05,-.6]});}
  else if(t==='storeHouse'){/* 창고: 붉은 나무 헛간 · 큰 문 (임시 모양) */const W=5.6,D=4.6,WH=5.4;g.add(BOX(W*2,WH,D*2),(x,y)=>Math.round(x*.9)%2?'#c0603a':'#b25634',{p:[0,WH/2,0],j:.03});g.add(BOX(W*2+.4,.5,D*2+.4),'#8a7a6a',{p:[0,.25,0]});
    const rl=Math.hypot(D+.8,3.4),ra=Math.atan2(3.4,D+.8);[1,-1].forEach(sd=>g.add(BOX(W*2+1,.45,rl),'#6a4a3a',{p:[0,WH+1.7,sd*(D+.8)/2],r:[sd*ra,0,0],j:.05}));
    const tri=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-D,0,0),new THREE.Vector3(D,0,0),new THREE.Vector3(0,3.4,0)]);tri.computeVertexNormals();[[W,1],[-W,-1]].forEach(([x,sd])=>{g.add(tri.clone(),'#b25634',{p:[x*.998,WH,0],r:[0,sd*Math.PI/2,0]});g.add(tri.clone(),'#b25634',{p:[x*.998,WH,0],r:[0,-sd*Math.PI/2,0]});});
    g.add(BOX(3.6,4.2,.3),'#f4ecd8',{p:[0,2.35,D+.1]});g.add(BOX(3.2,3.8,.32),'#8a4a2a',{p:[0,2.25,D+.12]});[[1,1],[1,-1]].forEach(([a,b])=>g.add(BOX(.25,4.6,.34),'#f4ecd8',{p:[0,2.3,D+.14],r:[0,0,b*.7]}));g.add(BOX(2.6,.8,.2),'#3a2a20',{p:[0,WH-.6,D+.12]});}
  else if(t==='shopHouse'){/* 상점: 하늘색 벽 · 줄무늬 차양 · 노란 간판 (임시 모양) */const W=5.6,D=4.6,WH=5.4;g.add(BOX(W*2,WH,D*2),(x,y)=>y>WH*.82?'#f4ecd8':'#8ad0e8',{p:[0,WH/2,0],j:.03});g.add(BOX(W*2+.4,.5,D*2+.4),'#8a7a6a',{p:[0,.25,0]});
    g.add(BOX(W*2+.8,.5,D*2+.8),'#f4ecd8',{p:[0,WH+.25,0]});g.add(BOX(W*2-1,1.6,D*2-1),'#e5483d',{p:[0,WH+1.3,0]});
    for(let i=0;i<8;i++)g.add(BOX(1.4,.18,2.2),i%2?'#ffffff':'#e5483d',{p:[-W+.7+i*1.4,4.6,D+1],r:[.42,0,0]});
    g.add(BOX(3.2,3.6,.3),'#f4ecd8',{p:[0,2,D+.1]});g.add(BOX(2.6,3.2,.32),'#3a6a9a',{p:[0,1.8,D+.12]});g.add(BOX(.9,.9,.34),'#bfe8ff',{p:[0,2.6,D+.14]});
    [[-3.6],[3.6]].forEach(([x])=>{g.add(BOX(2.2,1.8,.3),'#bfe8ff',{p:[x,2.6,D+.1]});g.add(BOX(2.5,.25,.4),'#f4ecd8',{p:[x,1.6,D+.15]});});
    g.add(BOX(4.2,1.1,.3),'#ffd84a',{p:[0,WH+1.3,D-.2]});g.add(SPH(.35,10,8),'#e5483d',{p:[-1.4,WH+1.3,D-.05],j:0});g.add(SPH(.35,10,8),'#4a8fe0',{p:[1.4,WH+1.3,D-.05],j:0});}
  else if(t==='chair'){g.add(BOX(1.6,.25,1.6),'#b07a48',{p:[0,1.3,0]});[[-.65,-.65],[.65,-.65],[-.65,.65],[.65,.65]].forEach(([x,z])=>g.add(BOX(.2,1.3,.2),'#8a5a32',{p:[x,.65,z]}));g.add(BOX(1.6,1.6,.2),'#a06c3c',{p:[0,2.2,-.7]});}
  else if(t==='table'){g.add(CYL(1.8,1.8,.3,16),'#c08a58',{p:[0,2.3,0]});g.add(CYL(.25,.35,2.2,8),'#8a5a32',{p:[0,1.1,0]});g.add(CYL(1,1,.15,12),'#8a5a32',{p:[0,.08,0]});}
  else if(t==='bed'){g.add(BOX(3,1,5),'#8a5a32',{p:[0,.5,0]});g.add(BOX(2.8,.5,4.6),'#f4f4f8',{p:[0,1.2,0]});g.add(BOX(2.8,.55,3),'#6aa8e8',{p:[0,1.35,.8]});g.add(BOX(1.8,.5,1),'#ffffff',{p:[0,1.6,-1.7]});g.add(BOX(3,2.2,.3),'#a06c3c',{p:[0,1.1,-2.5]});}
  else if(t==='shelf'){g.add(BOX(3.4,4.4,1.2),'#a06c3c',{p:[0,2.2,0]});[1.2,2.4,3.6].forEach((y,i)=>{g.add(BOX(3.1,.12,1.05),'#7a5030',{p:[0,y,.08]});for(let k=0;k<5;k++)g.add(BOX(.32,.8,.7),['#e5483d','#4a8fe0','#ffd84a','#5fd0a0','#c48aff'][(k+i)%5],{p:[-1.1+k*.5,y+.46,.15],r:[0,0,(k%3-1)*.08]});});}
  else if(t==='pot'){g.add(CYL(.7,.5,1,10),'#c8784a',{p:[0,.5,0]});g.add(CYL(.78,.78,.18,10),'#b0683e',{p:[0,1.05,0]});g.add(blob(.8,2,.15,3,.85),'#5fb847',{p:[0,1.7,0],j:.08});}
  else if(t==='rug'){g.add(CYL(2.6,2.6,.08,24),'#e86a6a',{p:[0,.04,0],s:[1.3,1,1]});g.add(CYL(1.9,1.9,.1,24),'#ffd8a0',{p:[0,.05,0],s:[1.3,1,1]});g.add(CYL(1,1,.12,20),'#e86a6a',{p:[0,.06,0],s:[1.3,1,1]});}
  else if(t==='lampF'){g.add(CYL(.5,.6,.2,10),'#5a4a3a',{p:[0,.1,0]});g.add(CYL(.08,.08,3.4,6),'#5a4a3a',{p:[0,1.8,0]});g.add(CYL(.5,.9,1,12,1,true),'#fff0c0',{p:[0,3.6,0],j:0});g.add(SPH(.25,8,6),'#fff6c8',{p:[0,3.4,0],j:0});}
  else if(t==='wardrobe'){/* 옷장 */g.add(BOX(3.4,5.4,1.8),'#b07a48',{p:[0,2.7,0]});g.add(BOX(1.6,4.8,.12),'#c48a58',{p:[-.82,2.8,.92]});g.add(BOX(1.6,4.8,.12),'#c48a58',{p:[.82,2.8,.92]});g.add(SPH(.13,6,4),'#ffd84a',{p:[-.2,2.8,1]});g.add(SPH(.13,6,4),'#ffd84a',{p:[.2,2.8,1]});g.add(BOX(3.6,.3,2),'#8a5a32',{p:[0,5.5,0]});}
  else if(t==='sewing'){g.add(BOX(1.8,.25,1),'#f4ecd8',{p:[0,.12,0]});g.add(BOX(.45,1.1,.7),'#e86a8a',{p:[.6,.75,0]});g.add(BOX(1.6,.4,.7),'#e86a8a',{p:[0,1.35,0]});g.add(BOX(.3,.5,.3),'#e86a8a',{p:[-.6,1.05,0]});g.add(CYL(.04,.04,.4,4),'#c8c8d0',{p:[-.6,.65,0]});g.add(CYL(.25,.25,.15,12),'#ffd84a',{p:[.85,1.35,0],r:[0,0,Math.PI/2]});g.add(CYL(.1,.1,.3,8),'#4a8fe0',{p:[.2,1.7,0]});}
  else if(t==='sofa'){g.add(BOX(4,1,2),'#6a8ad8',{p:[0,.9,0]});g.add(BOX(4,1.6,.6),'#5a7ac8',{p:[0,1.6,-.8]});[-1,1].forEach(sd=>g.add(BOX(.6,1.4,2),'#5a7ac8',{p:[sd*2,1.1,0]}));[-1,1].forEach(sd=>g.add(BOX(1.7,.4,1.5),'#8aa8f0',{p:[sd*.9,1.5,.1]}));[[-1.8,-.8],[1.8,-.8],[-1.8,.8],[1.8,.8]].forEach(([x,z])=>g.add(CYL(.12,.1,.4,6),'#5a3a22',{p:[x,.2,z]}));}
  else if(t==='desk'){g.add(BOX(3.4,.25,1.8),'#c08a58',{p:[0,2.2,0]});[[-1.5,-.7],[1.5,-.7],[-1.5,.7],[1.5,.7]].forEach(([x,z])=>g.add(BOX(.2,2.1,.2),'#8a5a32',{p:[x,1.05,z]}));g.add(BOX(1,.9,1.5),'#a06c3c',{p:[1,1.6,0]});g.add(BOX(.8,.6,.1),'#f4f4f4',{p:[-.6,2.4,0],r:[-.3,0,0]});g.add(CYL(.12,.12,.5,6),'#4a8fe0',{p:[-1.3,2.55,.4]});}
  else if(t==='stool'){g.add(CYL(.8,.8,.3,14),'#e86a6a',{p:[0,1.4,0]});[0,2.1,4.2].forEach(a=>g.add(CYL(.08,.1,1.3,6),'#8a5a32',{p:[Math.cos(a)*.5,.65,Math.sin(a)*.5]}));}
  else if(t==='clockF'){g.add(BOX(1.4,5,1),'#8a5a32',{p:[0,2.5,0]});g.add(CYL(.55,.55,.1,16),'#f4ecd8',{p:[0,4,.52],r:[Math.PI/2,0,0]});g.add(BOX(.06,.4,.04),'#2a2a2a',{p:[0,4.15,.58]});g.add(BOX(.3,.06,.04),'#2a2a2a',{p:[.12,4,.58]});g.add(BOX(.9,2,.1),'#ffe9a8',{p:[0,1.8,.5]});g.add(SPH(.22,8,6),'#ffd84a',{p:[0,1.2,.56]});}
  else if(t==='piano'){g.add(BOX(4,3,1.4),'#2a2a32',{p:[0,2.3,-.2]});g.add(BOX(4,.3,1.2),'#2a2a32',{p:[0,1.6,.8]});g.add(BOX(3.6,.1,.6),'#f8f8f8',{p:[0,1.8,.9]});for(let i=0;i<8;i++)g.add(BOX(.16,.12,.36),'#1a1a1a',{p:[-1.6+i*.46,1.88,.78]});[[-1.8],[1.8]].forEach(([x])=>g.add(BOX(.3,1.6,1.2),'#2a2a32',{p:[x,.8,.6]}));}
  else if(t==='fireplace'){g.add(BOX(4.4,3.6,1.6),(x,y,z)=>hash(Math.round(x*2),Math.round(y*3),2)<.5?'#b8a898':'#a89888',{p:[0,1.8,0]});g.add(BOX(2.4,1.8,1.7),'#2a1a1a',{p:[0,1.1,.05]});g.add(BOX(4.8,.35,1.9),'#8a5a32',{p:[0,3.7,0]});g.add(CONE(.45,1,8),'#ff8a2a',{p:[-.3,.9,.4],j:0});g.add(CONE(.35,.8,8),'#ffd84a',{p:[.3,.8,.4],j:0});}
  else if(t==='kitchen'){g.add(BOX(4,2.2,1.8),'#f4f0e8',{p:[0,1.1,0]});g.add(BOX(4.2,.25,2),'#8a8a94',{p:[0,2.3,0]});[-1,1].forEach(sd=>g.add(CYL(.45,.45,.06,12),'#2a2a32',{p:[sd*1.1,2.45,0]}));g.add(CYL(.4,.35,.5,10),'#e5483d',{p:[1.1,2.7,0]});[-1.3,0,1.3].forEach(x=>g.add(SPH(.08,6,4),'#c8a040',{p:[x,1.6,.92]}));}
  else if(t==='bathtub'){g.add(BOX(4,1.4,2.2),'#f8f8ff',{p:[0,.9,0],j:.02});g.add(BOX(3.5,.2,1.7),'#8ad0ff',{p:[0,1.45,0]});[[-1.7,-.9],[1.7,-.9],[-1.7,.9],[1.7,.9]].forEach(([x,z])=>g.add(SPH(.22,6,4),'#ffd84a',{p:[x,.15,z]}));g.add(SPH(.25,8,6),'#ffffff',{p:[.8,1.6,.2]});g.add(SPH(.2,8,6),'#ffffff',{p:[1.1,1.65,-.2]});}
  else if(t==='mirror'){g.add(BOX(1.8,4,.3),'#c8a040',{p:[0,2.4,0]});g.add(BOX(1.5,3.6,.32),'#cfeaff',{p:[0,2.4,0]});g.add(BOX(.5,.1,.3),'#ffffff',{p:[-.3,3.2,.18],r:[0,0,.6]});g.add(BOX(1.4,.3,1),'#a06c3c',{p:[0,.15,0]});}
  else if(t==='globe'){g.add(CYL(.6,.7,.3,12),'#8a5a32',{p:[0,.15,0]});g.add(CYL(.08,.08,1.6,6),'#c8a040',{p:[0,1,0]});g.add(SPH(.85,16,12),'#4a8fe0',{p:[0,2.2,0]});g.add(SPH(.87,16,12),(x,y,z)=>vnoise(x*2,y*2,z*2)>.5?'#5fb847':'#4a8fe0',{p:[0,2.2,0],s:[.98,.98,.98],j:0});}
  else if(t==='aquarium'){g.add(BOX(3,.6,1.6),'#5a4a3a',{p:[0,.3,0]});g.add(BOX(2.8,2,1.4),'#9ad8ff',{p:[0,1.6,0],j:0});g.add(BOX(2.6,.3,1.2),'#e8d8a8',{p:[0,.75,0]});[[-.6,1.6,'#ff8a2a'],[.5,1.9,'#ffd84a'],[.1,1.3,'#e5483d']].forEach(([x,y,c])=>{g.add(SPH(.2,8,6),c,{p:[x,y,.3],s:[1.4,1,.6]});g.add(CONE(.14,.25,4),c,{p:[x-.32,y,.3],r:[0,0,Math.PI/2]});});g.add(CONE(.15,.8,5),'#3ab86a',{p:[1,1.2,0]});}
  else if(t==='bigPlant'){g.add(CYL(.9,.7,1.4,12),'#f4f0e8',{p:[0,.7,0]});for(let i=0;i<7;i++){const a=i/7*6.28;g.add(SPH(.8,10,6),i%2?'#3a9a4a':'#4ab85a',{p:[Math.cos(a)*.9,2.4+(i%3)*.4,Math.sin(a)*.9],s:[1,.25,.7],r:[0,-a,.5]});}g.add(CYL(.06,.06,1.6,5),'#3a7a3a',{p:[0,1.9,0]});}
  else if(t==='budPot'){g.add(CYL(.6,.45,.8,10),'#c8784a',{p:[0,.4,0]});[-1,1].forEach(sd=>g.add(SPH(.3,8,6),'#8ad860',{p:[sd*.25,1.1,0],s:[1,.35,.6],r:[0,0,-sd*.5]}));g.add(CYL(.04,.05,.5,5),'#5a9a3a',{p:[0,.95,0]});}
  else if(t==='candle'){g.add(CYL(.5,.6,.2,10),'#c8a040',{p:[0,.1,0]});g.add(CYL(.1,.12,1.2,6),'#c8a040',{p:[0,.8,0]});[-1,0,1].forEach(x=>{g.add(CYL(.15,.15,.7,8),'#ffe8b0',{p:[x*.6,1.75,0]});g.add(CONE(.1,.3,6),'#ffb030',{p:[x*.6,2.25,0],j:0});});g.add(BOX(1.4,.12,.12),'#c8a040',{p:[0,1.4,0]});}
  else if(t==='bugBox'){g.add(BOX(2.4,1.8,.4),'#8a5a32',{p:[0,1.6,0]});g.add(BOX(2.1,1.5,.42),'#f4ecd8',{p:[0,1.6,0]});[[-.6,1.9],[.1,1.9],[.7,1.9],[-.4,1.3],[.4,1.3]].forEach(([x,y],i)=>{g.add(SPH(.14,6,4),['#c8a060','#5a8a3a','#3a3a8a','#c84a2a','#8a6a3a'][i],{p:[x,y,.22],s:[1,1.6,.4]});});g.add(BOX(1.2,.8,.6),'#8a5a32',{p:[0,.4,0]});}
  else if(t==='acornLamp'){g.add(CYL(.4,.5,.2,10),'#6a4a2a',{p:[0,.1,0]});g.add(CYL(.06,.06,1.6,6),'#6a4a2a',{p:[0,.9,0]});g.add(SPH(.7,12,10),'#fff0c0',{p:[0,2.2,0],s:[1,1.2,1],j:0});g.add(SPH(.75,12,8),'#8a5a2a',{p:[0,2.75,0],s:[1.05,.5,1.05]});g.add(CYL(.06,.06,.3,5),'#5a3a1a',{p:[0,3.15,0]});}
  else if(t==='sunkClock'){g.add(BOX(1.6,.4,1.6),'#7a8a88',{p:[0,.2,0]});g.add(BOX(1.3,3.2,1.3),'#9aa8a8',{p:[0,2,0]});g.add(CYL(.5,.5,.1,16),'#f4ecd8',{p:[0,2.9,.66],r:[Math.PI/2,0,0]});g.add(BOX(.06,.38,.06),'#2a2a3a',{p:[0,3.02,.72]});g.add(BOX(.28,.06,.06),'#2a2a3a',{p:[.12,2.9,.72]});g.add(CONE(1.1,1,4),'#3a7a8a',{p:[0,4.1,0],r:[0,.785,0]});g.add(SPH(.25,8,6),'#ffd84a',{p:[0,3.5,0]});[[.5,1.2,.66],[-.5,1.8,.66],[.66,2.4,-.3]].forEach(q=>g.add(SPH(.22,6,5),'#5a9a6a',{p:q,s:[1,.6,.5]}));}
  else if(t==='coralLamp'){g.add(CYL(.7,.8,.4,10),'#8a9a9a',{p:[0,.2,0]});[[0,0,1.6],[.45,.5,1.2],[-.4,-.5,1.1],[.1,.4,.9]].forEach(([r,z,h],i)=>{g.add(CYL(.12,.16,h,6),'#3a8ad8',{p:[Math.sin(r)*.5,.4+h/2,z*.4],r:[0,0,-r*.6]});g.add(SPH(.22,8,6),'#bff0ff',{p:[Math.sin(r)*.5+Math.sin(-r*.6)*h*-.5,.4+h,z*.4],j:0});});}
  else if(t==='sunkJar'){g.add(SPH(.9,12,10),'#c8a070',{p:[0,1,0],s:[1,1.15,1]});g.add(CYL(.45,.55,.5,10),'#b89060',{p:[0,2.1,0]});g.add(CYL(.55,.5,.15,10),'#a88050',{p:[0,2.38,0]});[[.6,.8,.5],[-.7,1.3,.3],[.2,1.6,.75]].forEach(q=>g.add(SPH(.12,6,5),'#e8e0d0',{p:q}));g.add(CONE(.2,1.2,5),'#4a9a5a',{p:[-.9,.6,0],r:[0,0,.3]});g.add(CONE(.16,.9,5),'#5ab86a',{p:[.95,.45,-.2],r:[0,0,-.3]});}
  else if(t==='axoTank'){g.add(BOX(3,.6,1.6),'#4a5a6a',{p:[0,.3,0]});g.add(BOX(2.8,2,1.4),'#8ae0f0',{p:[0,1.6,0],j:0});g.add(BOX(2.6,.3,1.2),'#e8d8a8',{p:[0,.75,0]});g.add(SPH(.32,10,8),'#ffb0c8',{p:[.2,1.4,.2],s:[1.5,.8,1]});g.add(SPH(.26,10,8),'#ffb0c8',{p:[-.3,1.5,.2]});[-1,1].forEach(sd=>[0,1,2].forEach(k=>g.add(BOX(.05,.22,.05),'#ff6a9a',{p:[-.3+sd*.24,1.62+k*.05,.2-k*.08],r:[0,0,sd*(.4+k*.3)]})));g.add(SPH(.04,6,4),'#2a2a3a',{p:[-.42,1.55,.42]});g.add(CONE(.15,.8,5),'#3ab86a',{p:[1,1.2,0]});g.add(CONE(.15,.6,5),'#3ab86a',{p:[-1,1.1,-.2]});}
  else if(t==='octoStatue'){g.add(CYL(1.2,1.3,.8,10),'#8a9a9a',{p:[0,.4,0]});g.add(SPH(.9,12,10),'#d86a8a',{p:[0,2.2,0],s:[1,1.25,1]});for(let i=0;i<8;i++){const a=i/8*6.28;g.add(CYL(.14,.2,1.2,6),'#c85a7a',{p:[Math.cos(a)*.75,1.1,Math.sin(a)*.75],r:[Math.sin(a)*.5,0,-Math.cos(a)*.5]});}[-1,1].forEach(sd=>g.add(SPH(.16,8,6),'#ffffff',{p:[sd*.35,2.35,.78]}));[-1,1].forEach(sd=>g.add(SPH(.08,6,4),'#2a2a3a',{p:[sd*.35,2.35,.9]}));g.add(CONE(.4,.6,8),'#ffd84a',{p:[0,3.4,0]});g.add(SPH(.1,6,4),'#ffd84a',{p:[0,3.05,0]});}
  else if(t==='goldLamp'){g.add(CYL(.5,.6,.2,10),'#c8a040',{p:[0,.1,0]});g.add(CYL(.07,.07,2.4,6),'#c8a040',{p:[0,1.3,0]});g.add(CONE(.55,.8,4),'#fff0a0',{p:[0,2.95,0],j:0});g.add(CONE(.55,.8,4),'#fff0a0',{p:[0,2.15,0],r:[Math.PI,0,0],j:0});}
  else if(t==='heartLamp'){g.add(CYL(.8,.9,.6,8),'#a8843c',{p:[0,.3,0]});g.add(CYL(.9,.9,.12,8),'#e8c060',{p:[0,.66,0]});g.add(CONE(.6,1,4),'#ffd870',{p:[0,2.4,0],j:0});g.add(CONE(.6,1,4),'#ffd870',{p:[0,1.4,0],r:[Math.PI,0,0],j:0});for(let i=0;i<10;i++){const a=i/10*6.28;g.add(SPH(.09,6,4),'#fff3c8',{p:[Math.cos(a)*1.1,1.9+Math.sin(a*2)*.1,Math.sin(a)*1.1],j:0});}}
  else if(t==='coreChair'){g.add(BOX(1.8,.3,1.6),'#e8c060',{p:[0,1.1,0]});g.add(BOX(1.8,2.6,.3),'#d8a848',{p:[0,2.3,-.7]});[-1,1].forEach(sd=>{g.add(BOX(.25,1.1,.25),'#c89838',{p:[sd*.75,.55,.6]});g.add(BOX(.25,1.1,.25),'#c89838',{p:[sd*.75,.55,-.6]});g.add(BOX(.25,.6,1.4),'#c89838',{p:[sd*.85,1.55,0]});});[[-.5,3.9,.2],[0,4.2,.3],[.5,3.9,.25]].forEach(([x,y,h])=>g.add(CONE(.25,1+h,5),'#ff9a3a',{p:[x,y,-.7]}));}
  else if(t==='nineModel'){g.add(CYL(1.6,1.7,.4,18),'#a8843c',{p:[0,.2,0]});g.add(CYL(.4,.4,.3,10),'#ffd870',{p:[0,.55,0]});for(let i=0;i<9;i++){const a=i/9*6.28,c=(typeof HPLACES!=='undefined'?HPLACES[i].col:'#ffd870');g.add(BOX(.32,.6+(i%3)*.15,.32),c,{p:[Math.cos(a)*1.15,.7+(i%3)*.08,Math.sin(a)*1.15]});}g.add(CONE(.3,.6,4),'#fff0a0',{p:[0,1,0],j:0});}
  else if(WALLD.has(t)||['sakuraLantern','beachParasol','harvestBasket','luminarie'].includes(t)){const wall=variant===50,Y=wall?0:2.2;
    if(!wall&&WALLD.has(t)){[-1.4,1.4].forEach(x=>g.add(BOX(.15,Y+2.2,.15),'#8a5a32',{p:[x,(Y+2.2)/2,-.2]}));g.add(BOX(3,.14,.14),'#8a5a32',{p:[0,Y+2.2,-.2]});}
    const ring=(cA,cB,r=.95)=>{for(let i=0;i<12;i++){const a=i/12*6.28;g.add(SPH(.28,8,6),i%2?cB:cA,{p:[Math.cos(a)*r,Y+1+Math.sin(a)*r,0],s:[1,1,.6]});}};
    const swag=cols=>{for(let i=0;i<=8;i++){const x=-1.3+i*.325,y=Y+2-Math.sin(i/8*Math.PI)*.55;g.add(SPH(.2,8,6),cols[i%cols.length],{p:[x,y,0]});}};
    if(t==='petalWreath'){ring('#ff9ac8','#ffd0e4');g.add(BOX(.5,.3,.2),'#ff5a8a',{p:[0,Y+.05,.2]});}
    else if(t==='acornWreath'){ring('#8a5a30','#c8843a');for(let i=0;i<4;i++)g.add(SPH(.16,6,5),'#5a3a1e',{p:[Math.cos(i*1.57+.4)*.95,Y+1+Math.sin(i*1.57+.4)*.95,.2]});}
    else if(t==='snowWreath'){ring('#ffffff','#bfe4ff');g.add(BOX(.5,.3,.2),'#4a8ae8',{p:[0,Y+.05,.2]});}
    else if(t==='flowerGarland')swag(['#ff9ac8','#ffd84a','#ffffff','#4ab85a']);
    else if(t==='mapleGarland')swag(['#e8542a','#ffa030','#c8302a','#ffd04a']);
    else if(t==='shellChime'){g.add(BOX(2,.12,.12),'#c89a62',{p:[0,Y+2.1,0]});[-.8,-.3,.2,.7].forEach((x,i)=>{g.add(CYL(.02,.02,.7+i%2*.3,4),'#eeeeee',{p:[x,Y+1.75-i%2*.15,0]});g.add(SPH(.18,8,6),i%2?'#ffe4c8':'#f4c8d8',{p:[x,Y+1.35-i%2*.3,0],s:[1,.6,1]});});}
    else if(t==='leafCurtain'){g.add(BOX(2.4,.14,.14),'#8a5a32',{p:[0,Y+2.2,0]});for(let i=0;i<7;i++)g.add(BOX(.26,1.8,.06),i%2?'#4ab85a':'#7ad06a',{p:[-1+i*.33,Y+1.25,0]});}
    else if(t==='snowMobile'){g.add(BOX(2,.1,.1),'#dfe8ff',{p:[0,Y+2.1,0]});[-.8,-.25,.3,.8].forEach((x,i)=>{g.add(CYL(.02,.02,.6+i%2*.4,4),'#ffffff',{p:[x,Y+1.75-i%2*.2,0]});const yy=Y+1.35-i%2*.4;g.add(BOX(.36,.08,.08),'#ffffff',{p:[x,yy,0]});g.add(BOX(.08,.36,.08),'#ffffff',{p:[x,yy,0]});g.add(BOX(.26,.08,.08),'#cfe8ff',{p:[x,yy,0],r:[0,0,.785]});});}
    else if(t==='sakuraLantern'){g.add(BOX(.5,1.6,.5),'#a8a8b0',{p:[0,.8,0]});g.add(BOX(1,.9,1),'#ffd0e4',{p:[0,2.05,0]});g.add(CONE(.85,.6,4),'#8a8a94',{p:[0,2.8,0],r:[0,.785,0]});for(let i=0;i<5;i++)g.add(SPH(.14,6,5),'#ff9ac8',{p:[Math.cos(i*1.26)*.6,2.6+Math.sin(i*2)*.1,Math.sin(i*1.26)*.6]});}
    else if(t==='beachParasol'){g.add(CYL(.06,.06,3.2,6),'#ffffff',{p:[0,1.6,0]});g.add(CONE(1.9,.9,8),'#ff5a4a',{p:[0,3.4,0]});g.add(CONE(1.1,.53,8),'#ffffff',{p:[0,3.59,0]});g.add(BOX(1.6,.08,1),'#7ad06a',{p:[1.2,.05,.6]});}
    else if(t==='harvestBasket'){g.add(CYL(.9,.7,.8,12),'#c8843a',{p:[0,.4,0]});[['#ff5a4a',0,.2],['#ffa030',.35,-.2],['#8a4ac8',-.35,-.1],['#5a3a1e',.1,.35],['#e8d870',-.2,.3]].forEach(([c,x,z])=>g.add(SPH(.3,8,6),c,{p:[x,.95,z]}));g.add(BOX(.12,.8,.12),'#a8702e',{p:[.8,1.1,0],r:[0,0,.3]});g.add(BOX(.12,.8,.12),'#a8702e',{p:[-.8,1.1,0],r:[0,0,-.3]});}
    else if(t==='luminarie'){[-1.8,1.8].forEach(x=>g.add(CYL(.12,.12,3.4,6),'#e8e8f0',{p:[x,1.7,0]}));for(let i=0;i<=14;i++){const a=i/14*Math.PI;g.add(SPH(.17,6,5),i%3?'#fff3a0':'#bfe4ff',{p:[Math.cos(a)*1.8,3.4+Math.sin(a)*1.3,0]});}for(let i=0;i<8;i++)g.add(SPH(.12,6,5),'#fff3a0',{p:[(i<4?-1:1)*1.8,.5+(i%4)*.75,.15]});}}
  else if(t==='wreath'){for(let i=0;i<12;i++){const a=i/12*6.28;g.add(SPH(.32,8,6),i%2?'#7a5030':'#3a7a3a',{p:[Math.cos(a)*1,2.4+Math.sin(a)*1,0],s:[1,1.2,.6]});}g.add(BOX(.5,.3,.2),'#e5483d',{p:[0,1.4,.2]});g.add(BOX(.15,1.8,.15),'#8a5a32',{p:[1.2,.9,-.2]});g.add(BOX(.15,1.8,.15),'#8a5a32',{p:[-1.2,.9,-.2]});}
  else if(t==='iceLamp'){g.add(CYL(.05,.05,1.6,5),'#9aa4b0',{p:[0,4.4,0]});g.add(CYL(1.2,1.2,.15,14),'#cfe8ff',{p:[0,3.6,0]});for(let i=0;i<8;i++){const a=i/8*6.28;g.add(CONE(.14,.9,6),'#e8f6ff',{p:[Math.cos(a)*1,3.1,Math.sin(a)*1],r:[Math.PI,0,0],j:0});}g.add(SPH(.3,8,6),'#fff6c8',{p:[0,3.3,0],j:0});g.add(CYL(.5,.6,.2,10),'#9aa4b0',{p:[0,.1,0]});g.add(CYL(.06,.06,3.3,5),'#9aa4b0',{p:[0,1.8,-0.0]});}
  else if(t==='twigChair'){g.add(BOX(1.6,.2,1.6),'#8a6a4a',{p:[0,1.2,0]});g.add(BOX(1.6,1.8,.2),'#7a5a3a',{p:[0,2.2,-.7],r:[-.15,0,0]});[-1,1].forEach(sd=>{g.add(CYL(.08,.08,2.4,6),'#6a4a2a',{p:[sd*.8,.2,0],r:[Math.PI/2,0,0],s:[1,1,1]});g.add(BOX(.15,1,.15),'#6a4a2a',{p:[sd*.8,.7,.6]});g.add(BOX(.15,1,.15),'#6a4a2a',{p:[sd*.8,.7,-.6]});});}
  else if(t==='bench'){g.add(BOX(4,.25,1.2),'#b07a48',{p:[0,1.2,0]});g.add(BOX(4,.9,.18),'#a06c3c',{p:[0,1.9,-.55]});[-1.7,1.7].forEach(x=>{g.add(BOX(.2,1.2,1),'#4a4a5a',{p:[x,.6,0]});});}
  else if(t==='mailbox'){g.add(CYL(.12,.14,2.2,6),'#8a5a32',{p:[0,1.1,0]});g.add(BOX(1.2,.9,1.6),'#e5483d',{p:[0,2.6,0]});g.add(CYL(.6,.6,1.6,10,1,false,0,Math.PI),'#e5483d',{p:[0,3.05,0],r:[Math.PI/2,0,Math.PI/2]});g.add(BOX(.08,.6,.3),'#ffd84a',{p:[.62,3.1,.4]});}
  else if(t==='signpost'){g.add(CYL(.14,.16,3.2,6),'#8a5a32',{p:[0,1.6,0]});g.add(BOX(2.2,.7,.15),'#c08a58',{p:[.5,2.7,0]});g.add(CONE(.38,.5,4),'#c08a58',{p:[1.75,2.7,0],r:[0,0,-Math.PI/2],s:[1,1,.3]});g.add(BOX(1.8,.6,.15),'#b07a48',{p:[-.4,2,0],r:[0,.4,0]});}
  else if(t==='well'){g.add(CYL(1.5,1.6,1.4,14),(x,y,z)=>hash(Math.round(Math.atan2(z,x)*4),Math.round(y*3),5)<.5?'#a8a29a':'#949088',{p:[0,.7,0]});g.add(CYL(1.2,1.2,.1,14),'#3a6a9a',{p:[0,1.3,0]});[-1,1].forEach(sd=>g.add(BOX(.2,3,.2),'#8a5a32',{p:[sd*1.3,2.5,0]}));g.add(CONE(2.2,1.4,4),'#b0503a',{p:[0,4.5,0],r:[0,Math.PI/4,0]});g.add(CYL(.1,.1,2.6,6),'#6a4a2a',{p:[0,3.4,0],r:[0,0,Math.PI/2]});g.add(CYL(.3,.25,.5,8),'#8a5a32',{p:[0,2.4,0]});}
  else if(t==='campfire'){for(let i=0;i<8;i++){const a=i/8*6.28;g.add(SPH(.4,6,4),'#8a8680',{p:[Math.cos(a)*1.2,.25,Math.sin(a)*1.2]});}[0,1.05,2.1].forEach(a=>g.add(CYL(.15,.15,1.8,6),'#7a4a2a',{p:[0,.35,0],r:[Math.PI/2-.3,a,0]}));g.add(CONE(.5,1.2,8),'#ff7a2a',{p:[0,.9,0],j:0});g.add(CONE(.3,.8,8),'#ffd84a',{p:[0,.85,0],j:0});}
  else if(t==='swing'){[-1,1].forEach(sd=>{g.add(CYL(.15,.15,4.4,6),'#8a5a32',{p:[sd*1.8,2,.8],r:[-.2,0,0]});g.add(CYL(.15,.15,4.4,6),'#8a5a32',{p:[sd*1.8,2,-.8],r:[.2,0,0]});g.add(CYL(.03,.03,2.6,4),'#d8c8a8',{p:[sd*.6,2.5,0]});});g.add(CYL(.15,.15,4,6),'#8a5a32',{p:[0,4.1,0],r:[0,0,Math.PI/2]});g.add(BOX(1.6,.15,.7),'#e5483d',{p:[0,1.2,0]});}
  else if(t==='arch'){[-1,1].forEach(sd=>g.add(CYL(.15,.15,3.4,6),'#f4f0e8',{p:[sd*1.6,1.7,0]}));for(let i=0;i<=10;i++){const a=i/10*Math.PI;g.add(SPH(.35,8,6),i%3===0?'#ff9ac8':i%3===1?'#ffd84a':'#4ab85a',{p:[Math.cos(a)*1.6,3.4+Math.sin(a)*1.2,0]});}for(let i=0;i<6;i++)g.add(SPH(.3,8,6),i%2?'#ff9ac8':'#4ab85a',{p:[(i<3?-1:1)*1.6,.6+(i%3)*.9,.2]});}
  else if(t==='birdhouse'){g.add(CYL(.12,.14,3,6),'#8a5a32',{p:[0,1.5,0]});g.add(BOX(1.1,1.1,1.1),'#ffd84a',{p:[0,3.4,0]});g.add(CONE(.95,.7,4),'#e5483d',{p:[0,4.25,0],r:[0,Math.PI/4,0]});g.add(CYL(.18,.18,.05,10),'#2a1a1a',{p:[0,3.5,.56],r:[Math.PI/2,0,0]});g.add(CYL(.04,.04,.3,4),'#6a4a2a',{p:[0,3.2,.7],r:[Math.PI/2,0,0]});}
  else if(t==='windmill'){g.add(CYL(1.2,1.8,6,8),'#f4ecd8',{p:[0,3,0]});g.add(CONE(1.6,1.6,8),'#b0503a',{p:[0,6.8,0]});g.add(CYL(.2,.2,.6,6),'#6a4a2a',{p:[0,5.4,1.4],r:[Math.PI/2,0,0]});for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;g.add(BOX(.6,3,.08),'#e8dcc0',{p:[Math.cos(a)*1.6,5.4+Math.sin(a)*1.6,1.7],r:[0,0,a-Math.PI/2]});}g.add(BOX(.9,1.4,.1),'#8a5a32',{p:[0,.7,1.45]});}
  else if(t==='stoneLantern'){g.add(CYL(.7,.8,.4,8),'#a8a29a',{p:[0,.2,0]});g.add(CYL(.25,.3,1.6,8),'#a8a29a',{p:[0,1.2,0]});g.add(BOX(1.2,1,1.2),'#b8b2aa',{p:[0,2.5,0]});g.add(BOX(.6,.5,1.25),'#fff0b0',{p:[0,2.5,0],j:0});g.add(CONE(1.2,.8,4),'#949088',{p:[0,3.4,0],r:[0,Math.PI/4,0]});}
  else if(t==='picnic'){g.add(BOX(3.6,.06,3),(x,y,z)=>(Math.floor((x+2)*1.6)+Math.floor((z+2)*1.6))%2?'#e5483d':'#ffffff',{p:[0,.03,0]});g.add(BOX(1,.6,.7),'#c8904a',{p:[.8,.3,.6]});g.add(SPH(.28,8,6),planetFruit().c,{p:[-.6,.25,-.4]});g.add(SPH(.25,8,6),'#ffd84a',{p:[-.2,.22,-.7]});}
  else if(t==='tent'){g.add(CONE(2.4,3,4),'#ff8a3d',{p:[0,1.5,0],r:[0,Math.PI/4,0]});g.add(BOX(1,1.6,.1),'#5a3a22',{p:[0,.8,1.2]});g.add(CYL(.05,.05,.6,4),'#5a4a3a',{p:[0,3.2,0]});g.add(BOX(.5,.3,.02),'#ffd84a',{p:[.25,3.4,0]});}
  else if(t==='crate'){g.add(BOX(2,2,2),(x,y,z)=>Math.abs(y)<.2||Math.abs(x)>.85?'#9a6a3a':'#c08a50',{p:[0,1,0],j:.05});}
  else if(t==='hammer'){g.add(CYL(.08,.1,1.6,6),'#a0703a',{p:[0,.7,0]});g.add(BOX(.75,.38,.38),'#8a929c',{p:[0,1.55,0]});}
  else if(t==='desk'){/* 작업책상: 플라스크·비커 */g.add(BOX(7,.4,3),'#a8784a',{p:[0,3,0]});[[-3.1,-1.2],[3.1,-1.2],[-3.1,1.2],[3.1,1.2]].forEach(([x,z])=>g.add(BOX(.35,3,.35),'#8a5a32',{p:[x,1.5,z]}));
    g.add(CYL(.45,.45,1.4,10),'#8fd8ff',{p:[-2,3.9,0],j:0});g.add(CONE(.8,1.4,10),'#ff9ad0',{p:[-.4,3.9,.2],j:0});g.add(CYL(.15,.15,1,6),'#ff9ad0',{p:[-.4,5,.2],j:0});g.add(SPH(.55,10,8),'#a0f0a0',{p:[1.2,3.75,-.3],j:0});g.add(CYL(.12,.12,.9,6),'#a0f0a0',{p:[1.2,4.5,-.3],j:0});
    g.add(BOX(1.6,.2,1.1),'#f4f0e0',{p:[2.4,3.3,.4],r:[0,.3,0]});g.add(BOX(.2,2.4,3),'#6a4a2a',{p:[0,4.4,-1.6],s:[35,1,.1]});}
  else if(t==='scroll'){/* 레시피북: 리본으로 묶은 두루마리 */g.add(CYL(.32,.32,1.5,12),'#f4e6c4',{r:[0,0,Math.PI/2],j:.03});[-.78,.78].forEach(x=>g.add(CYL(.38,.38,.12,12),'#c89a5a',{p:[x,0,0],r:[0,0,Math.PI/2]}));g.add(new THREE.TorusGeometry(.34,.07,6,14),'#e5483d',{r:[0,Math.PI/2,0],j:0});g.add(BOX(.12,.5,.08),'#e5483d',{p:[.05,-.5,.32],r:[0,0,.3],j:0});}
  else if(t==='cloud'){g.add(blob(4.7,2,.12,1,.5),'#ffffff',{j:.03,ao:1});g.add(blob(3.6,2,.12,4,.55),'#ffffff',{p:[4.6,-.2,1.5],j:.03,ao:1});g.add(blob(3.1,2,.12,7,.55),'#f4f8ff',{p:[-4.6,-.2,-1.4],j:.03,ao:1});}
  else if(t==='ship'){const hull=(x,y,z,ny)=>ny>.6?'#f4f6fa':'#d8dee8';g.add(CAP(1.6,5),hull,{p:[0,2,0],r:[Math.PI/2,0,0],s:[1,1,1]});g.add(CONE(1.6,2.4,16),'#e5483d',{p:[0,2,4.7],r:[Math.PI/2,0,0]});
    g.add(SPH(.9,14,10),'#5ac8f0',{p:[0,3.1,2.2],s:[1,.7,1.3],j:0});[[1,0],[-1,0],[0,1]].forEach(([sx,sy])=>g.add(BOX(.25,2.2,2.2),'#e5483d',{p:[sx*1.7,2+sy*1.7,-2.6],r:[0,0,sx?0:Math.PI/2],s:sx?[1,1,1]:[1,1,1]}));
    g.add(CYL(1.1,1.4,.9,14),'#5a5a6a',{p:[0,2,-4.1],r:[Math.PI/2,0,0]});g.add(BOX(.5,.25,3.2),'#ffd84a',{p:[0,3.55,0]});}
  else if(t==='shovel'){g.add(CYL(.08,.1,2.1,6),'#a0703a',{p:[0,.95,0]});g.add(BOX(.12,.1,.42),'#7a5530',{p:[0,-.1,0]});g.add(BOX(.08,.7,.62),'#b8c0cc',{p:[0,2.3,0]});g.add(CONE(.31,.34,4),'#cfd6e0',{p:[0,2.82,0],r:[0,Math.PI/4,0],s:[.26,1,1.4]});}
  else if(t==='pick'){g.add(CYL(.09,.11,1.8,6),'#a0703a',{p:[0,.9,0]});g.add(CYL(.1,.05,1.6,6),'#b8c0cc',{p:[0,1.75,0],r:[0,0,Math.PI/2],s:[1,1,1.2]});g.add(CONE(.09,.3,6),'#cfd6e0',{p:[-.92,1.68,0],r:[0,0,Math.PI/2+.3]});g.add(CONE(.09,.3,6),'#cfd6e0',{p:[.92,1.68,0],r:[0,0,-Math.PI/2-.3]});}
  else if(t==='sword'){g.add(CYL(.08,.08,.45,6),'#7a4a2a',{p:[0,.22,0]});g.add(BOX(.6,.1,.14),'#ffd84a',{p:[0,.48,0]});g.add(BOX(.2,1.5,.06),'#e0e8f0',{p:[0,1.28,0],j:.02});g.add(CONE(.1,.3,4),'#e0e8f0',{p:[0,2.17,0],r:[0,Math.PI/4,0],s:[1.4,1,.4]});}
  const G=g.build();G.computeBoundingBox();const b=G.boundingBox;MODEL_R[t]=Math.max(-b.min.x,b.max.x,-b.min.z,b.max.z);MODEL_H[t]=b.max.y;return MODELS[key]=G;}
const modelR=t=>{if(MODEL_R[t]==null)model(t);return MODEL_R[t];};
const objMesh=(t,variant)=>{const m=vmesh(model(t,variant).clone());const wm=WMAT[t]||(isFl(t)?WMAT.flower:null);if(wm)m.material=wm;return m;};

/* ── 캐릭터: 애니풍 3등신 (큰 눈 얼굴 그림 + 셀 셰이딩 + 겹쳐 입은 옷) · 부위별로 움직임 ── */
const CHB={by:1.0,hy:2.05};
const CGRAD=(()=>{const t=new THREE.DataTexture(new Uint8Array([168,168,168,255, 212,212,212,255, 240,240,240,255, 255,255,255,255]),4,1);t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;})();
const CM=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:CGRAD});
const cmesh=G=>{const m=new THREE.Mesh(G,CM);m.castShadow=true;m.receiveShadow=true;return m;};
/* 얼굴: 캔버스에 눈·눈썹·입·볼터치를 그려 머리 앞쪽에 붙임 */
const FACE={};
function faceTex(L){L=Object.assign({eye:'#7a4a2a'},L);const key=L.eye+L.hair+L.skin;if(FACE[key])return FACE[key];const c=document.createElement('canvas');c.width=256;c.height=192;const g=c.getContext('2d');
  const dk=shade(L.hair,-40),ey=L.eye;
  [[78,1],[178,-1]].forEach(([x,sd])=>{
    g.fillStyle=dk;g.beginPath();g.ellipse(x,62,22,5,sd*.12,Math.PI,0);g.lineWidth=5;g.strokeStyle=dk;g.stroke();                       /* 눈썹 */
    g.fillStyle='#2a1a24';g.beginPath();g.ellipse(x,108,21,29,0,0,Math.PI*2);g.fill();                                                 /* 눈 테두리 */
    const gr=g.createLinearGradient(0,82,0,134);gr.addColorStop(0,shade(ey,-50));gr.addColorStop(.55,ey);gr.addColorStop(1,shade(ey,60));
    g.fillStyle=gr;g.beginPath();g.ellipse(x,111,17,24,0,0,Math.PI*2);g.fill();                                                        /* 눈동자 */
    g.fillStyle='#1a0f18';g.beginPath();g.ellipse(x,111,8,12,0,0,Math.PI*2);g.fill();
    g.fillStyle='#ffffff';g.beginPath();g.ellipse(x-6*sd,98,7,9,0,0,Math.PI*2);g.fill();g.beginPath();g.arc(x+7*sd,124,3.5,0,Math.PI*2);g.fill();   /* 반짝이 */
    g.strokeStyle='#2a1a24';g.lineWidth=7;g.lineCap='round';g.beginPath();g.ellipse(x,108,23,30,0,Math.PI*1.12,Math.PI*1.88);g.stroke();  /* 윗속눈썹 */
    g.beginPath();g.moveTo(x+21*sd*-1,92);g.lineTo(x+29*sd*-1,86);g.lineWidth=4;g.stroke();
    g.fillStyle='rgba(255,130,140,.55)';g.beginPath();g.ellipse(x+(-10*sd),150,20,9,0,0,Math.PI*2);g.fill();                            /* 볼터치 */
    g.strokeStyle='rgba(230,90,100,.7)';g.lineWidth=2;for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(x-10*sd+i*8-3,154);g.lineTo(x-10*sd+i*8+3,146);g.stroke();}});
  g.strokeStyle='#8a3a3a';g.lineWidth=3.5;g.lineCap='round';g.beginPath();g.moveTo(118,150);g.quadraticCurveTo(123,156,128,151);g.quadraticCurveTo(133,156,138,150);g.stroke();  /* 입 ω */
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;return FACE[key]=t;}
/* 동물·로봇 주민: 구슬 눈 얼굴 그림 (입은 주둥이·부리 모형이 대신) */
function animFace(L){const key='an'+L.an+L.eye+(L.sex||'');if(FACE[key])return FACE[key];const c=document.createElement('canvas');c.width=256;c.height=192;const g=c.getContext('2d'),an=L.an;
  [[84,1],[172,-1]].forEach(([x,sd])=>{
    if(an==='bot'){g.shadowColor='#7af4ff';g.shadowBlur=18;g.fillStyle='#bff8ff';g.beginPath();g.roundRect(x-18,92,36,30,12);g.fill();g.shadowBlur=0;g.fillStyle='#ffffff';g.fillRect(x-8*sd-4,98,8,8);return;}
    if(an==='owl'){g.fillStyle='#2a1a24';g.beginPath();g.arc(x,106,30,0,7);g.fill();g.fillStyle=L.eye;g.beginPath();g.arc(x,106,25,0,7);g.fill();g.fillStyle='#1a0f18';g.beginPath();g.arc(x,106,14,0,7);g.fill();}
    else if(an==='cat'){g.fillStyle='#1e1418';g.beginPath();g.ellipse(x,106,17,20,0,0,7);g.fill();g.fillStyle=L.eye;g.beginPath();g.ellipse(x,107,14,17,0,0,7);g.fill();g.fillStyle='#1e1418';g.beginPath();g.ellipse(x,107,4,13,0,0,7);g.fill();}
    else{const r=an==='mole'?7:15;g.fillStyle='#1e1418';g.beginPath();g.ellipse(x,106,r,r*1.25,0,0,7);g.fill();}
    if(L.sex==='f'){const r=an==='owl'?30:an==='mole'?8:16,ry=an==='owl'?30:r*1.25;g.strokeStyle='#1e1418';g.lineWidth=4;g.lineCap='round';[0,1].forEach(k=>{const a=-Math.PI/2-sd*(.75+k*.38),ox=x+Math.cos(a)*r,oy=106+Math.sin(a)*ry;g.beginPath();g.moveTo(ox,oy);g.lineTo(ox+Math.cos(a)*9,oy+Math.sin(a)*9);g.stroke();});}
    g.fillStyle='#ffffff';g.beginPath();g.arc(x-5*sd,99,an==='mole'?2.5:5.5,0,7);g.fill();g.beginPath();g.arc(x+5*sd,114,2.5,0,7);g.fill();
    g.fillStyle='rgba(255,130,150,.5)';g.beginPath();g.ellipse(x-14*sd,146,19,9,0,0,7);g.fill();});
  if(an==='bot'){g.strokeStyle='#7af4ff';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(110,148);g.quadraticCurveTo(128,160,146,148);g.stroke();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;return FACE[key]=t;}
/* 머리 색: 얼굴 가면(펭귄·부엉이), 화면(로봇) */
const ANHEAD=(an,fur,mz,cy,L={})=>(x,y,z)=>{const v=y-cy;if(an==='cat'){const P=L.pat,sc=L.sc||shade(fur,-35);if(P==='point'){return Math.hypot(x*.9,v+.2,(z-.95)*1.1)<.62?L.pc:fur;}if(P==='calico'){const n=vnoise(x*1.8+3,y*1.8,z*1.8);return z>.45&&v<-.05?mz:n>.6?'#f0a050':n<.36?'#3a3438':fur;}if(P==='tabby'||P==='mack'){if(v>.3&&z>.15&&(Math.abs(x)<.09||Math.abs(Math.abs(x)-.32)<.07))return sc;if(P==='mack'&&z<.6&&Math.abs(x)>.55&&Math.sin(v*14)>.55)return sc;if(z<-.2&&Math.sin(v*11+Math.abs(x)*2)>.5)return sc;}if(L.fluff&&z>.4&&v<-.15)return mz;return fur;}if(an==='penguin')return z>.25&&v<.42-Math.abs(x)*.35?mz:fur;if(an==='owl')return z>.4&&v<.42-Math.abs(x)*.1?mz:fur;if(an==='cat')return v>.3&&z>.15&&(Math.abs(x)<.09||Math.abs(Math.abs(x)-.32)<.07)?shade(fur,-35):fur;if(an==='bot')return z>.5&&v>-.42&&v<.38&&Math.abs(x)<.78?'#1a2230':fur;return fur;};
function animalParts(hd,bd,an,fur,mz,cy,sex,rc,L={}){const ear=(geo,o)=>hd.add(geo,fur,Object.assign({j:.03,ao:1},o)),add=(geo,c,o)=>hd.add(geo,c,Object.assign({j:.02},o)),dk='#2a1a24',PI=Math.PI;
  const muz=(r,c,y=-.3)=>add(SPH(r,14,10),c,{p:[0,cy+y,.78],s:[1.3,.78,.72]}),nose=(r,c,y=-.16,z=1.08)=>add(SPH(r,10,8),c,{p:[0,cy+y,z],s:[1.3,.85,.85],j:0}),tail=(geo,c,o)=>bd.add(geo,c,Object.assign({j:.03},o));
  switch(an){
  case 'rabbit':[-1,1].forEach(sd=>{ear(CAP(.2,.95),{p:[sd*.36,cy+1.5,-.12],r:[-.15,0,-sd*.18],s:[1,1,.55]});add(CAP(.11,.75),'#ffb8c4',{p:[sd*.37,cy+1.5,-.04],r:[-.15,0,-sd*.18],s:[1,1,.4]});});muz(.28,mz);nose(.08,'#ff8aa0',-.17);tail(SPH(.2,10,8),mz,{p:[0,.32,-.58]});break;
  case 'fennec':[-1,1].forEach(sd=>{ear(CONE(.42,1.1,14),{p:[sd*.72,cy+1.15,-.1],r:[0,0,-sd*.55],s:[1,1,.35]});add(CONE(.28,.8,12),'#ffd8c8',{p:[sd*.7,cy+1.1,-.02],r:[0,0,-sd*.55],s:[1,1,.25]});});
    add(CONE(.3,.55,14),mz,{p:[0,cy-.28,1.02],r:[PI/2,0,0],s:[1.2,1,.8]});nose(.08,dk,-.28,1.3);tail(SPH(.3,12,8),fur,{p:[0,.35,-.7],s:[.8,.8,1.7],r:[-.7,0,0]});tail(SPH(.2,10,8),'#fff6e8',{p:[0,.72,-1.15],r:[-.7,0,0]});break;
  case 'axo':muz(.3,mz,-.34);[-1,1].forEach(sd=>[0,1,2].forEach(i=>hd.add(CONE(.07,.42,5),'#ff7a9a',{p:[sd*(.86+i*.02),cy+.25-i*.22,-.05],r:[0,0,sd*(-1.2+i*.35)],j:.03})));break;
  case 'seal':muz(.34,mz,-.32);nose(.1,dk,-.16,1.06);[-1,1].forEach(sd=>[0,1].forEach(i=>add(CYL(.012,.012,.5,4),'#ffffff',{p:[sd*.42,cy-.3-i*.08,.98],r:[0,0,PI/2+sd*(i?.12:-.12)]})));
    tail(CONE(.3,.5,10),fur,{p:[0,.1,-.55],r:[-1.6,0,0],s:[1.4,1,.4]});break;
  case 'penguin':add(CONE(.16,.4,10),'#ffa030',{p:[0,cy-.18,1.1],r:[PI/2,0,0],s:[1.2,1,.7]});add(SPH(.12,8,6),'#ffa030',{p:[0,cy-.25,1.0],s:[1.3,.5,1]});[-1,1].forEach(sd=>add(SPH(.12,8,6),'#ffffff',{p:[sd*.34,cy+.42,.86],s:[1.3,.6,.4],j:0}));tail(CONE(.25,.4,8),fur,{p:[0,.15,-.55],r:[-1.9,0,0],s:[1.3,1,.4]});break;
  case 'deer':[-1,1].forEach(sd=>{ear(SPH(.3,12,8),{p:[sd*1.0,cy+.45,-.1],r:[0,0,-sd*.5],s:[1.2,.6,.35]});add(SPH(.18,10,8),'#f8d0c8',{p:[sd*1.02,cy+.45,-.02],r:[0,0,-sd*.5],s:[1.2,.55,.25]});
      const an2='#d8b888';if(sex!=='f'){add(CYL(.06,.08,.7,6),an2,{p:[sd*.4,cy+1.15,-.05],r:[0,0,-sd*.3]});add(CYL(.05,.06,.35,6),an2,{p:[sd*.62,cy+1.4,-.05],r:[0,0,-sd*1.0]});add(CYL(.05,.06,.32,6),an2,{p:[sd*.42,cy+1.55,.05],r:[.5,0,-sd*.1]});}
      [[.55,.6],[.75,.25],[.6,-.05]].forEach(([y,xx])=>add(SPH(.07,6,4),'#fff6e8',{p:[sd*xx*.9,cy+y,-.65],s:[1,1,.4],j:0}));});
    muz(.26,mz,-.32);nose(.08,dk,-.2,1.05);tail(SPH(.16,8,6),mz,{p:[0,.35,-.56],s:[1,1.3,.7]});break;
  case 'bear':[-1,1].forEach(sd=>{ear(SPH(.3,12,8),{p:[sd*.7,cy+.75,-.05],s:[1,1,.55]});add(SPH(.17,10,8),mz,{p:[sd*.7,cy+.75,.06],s:[1,1,.4]});});muz(.34,mz);nose(.12,dk,-.15,1.1);tail(SPH(.16,8,6),fur,{p:[0,.3,-.56]});break;
  case 'mole':add(SPH(.22,12,8),'#ff9ab0',{p:[0,cy-.18,1.02],s:[1.25,.95,1],j:0});muz(.3,mz,-.36);[-1,1].forEach(sd=>add(SPH(.12,8,6),fur,{p:[sd*.97,cy+.05,-.05],s:[.5,1,.8]}));tail(CAP(.06,.3),'#ff9ab0',{p:[0,.2,-.55],r:[-1.2,0,0]});
    add(CYL(1.0,1.0,.1,22),'#4a3a30',{p:[0,cy+.42,0],r:[-.1,0,0],s:[1.08,1,1.04]});add(CYL(.17,.2,.2,12),'#fff4b0',{p:[0,cy+.55,.95],r:[1.4,0,0]});break;
  case 'cat':{const E=L.ear||'tri',pc=L.pc,eC=sd=>pc||(L.pat==='calico'?(sd<0?'#f0a050':'#3a3438'):L.pat==='mack'?L.sc:fur),tC=pc||(L.pat==='calico'?'#3a3438':fur);
    [-1,1].forEach(sd=>{const ec=eC(sd);
      if(E==='fold'){add(SPH(.26,10,8),ec,{p:[sd*.52,cy+.78,.2],s:[1,.55,.9],r:[.9,0,-sd*.3],j:.03});}
      else{const k=E==='big'?1.25:E==='small'?.7:E==='tuft'?1.15:1;add(CONE(.3*k,.55*k,12),ec,{p:[sd*.6,cy+.8+.08*k,-.05],r:[0,0,-sd*.4],s:[1,1,.45],j:.03});add(CONE(.18*k,.36*k,10),'#ffc8d0',{p:[sd*.59,cy+.78+.06*k,.04],r:[0,0,-sd*.4],s:[1,1,.3]});
        if(E==='tuft')add(CONE(.06,.28,6),ec,{p:[sd*(.6+.15),cy+.8+.09+.36,-.05],r:[0,0,-sd*.4]});}
      [0,1].forEach(i=>add(CYL(.012,.012,.5,4),'#ffffff',{p:[sd*.44,cy-.24-i*.08,.93],r:[0,0,PI/2+sd*(i?.15:-.1)]}));
      if(L.fluff)add(SPH(.32,10,8),mz,{p:[sd*.72,cy-.42,.38],s:[1,.8,.8],j:.05});});
    muz(.24,mz,-.28);nose(.07,L.pat==='point'?'#3a2a20':'#ff8aa0',-.18,1.0);
    const T=L.tl||'long';if(T==='bob')tail(SPH(.2,10,8),'#f0a050',{p:[0,.32,-.6]});else if(T==='fluffy'){tail(CAP(.2,.7),tC,{p:[0,.4,-.75],r:[-.8,0,0]});tail(CAP(.2,.4),tC,{p:[0,.92,-1.12],r:[-.2,0,0]});}
    else{const r=T==='thin'?.06:.09;tail(CAP(r,.7),tC,{p:[0,.35,-.7],r:[-.9,0,0]});tail(CAP(r,.4),tC,{p:[0,.85,-1.05],r:[-.2,0,0]});}
    if(L.fluff)bd.add(SPH(.42,12,8),mz,{p:[0,.92,.12],s:[1.1,.45,.9],j:.06});break;}
  case 'turtle':muz(.3,mz,-.32);nose(.06,'#3a4a2a',-.2,1.06);[-1,1].forEach(sd=>add(SPH(.14,10,6),'#f6f6f0',{p:[sd*.4,cy+.5,.84],s:[1.5,.45,.5],r:[0,0,sd*.25],j:0}));add(CONE(.2,.5,10),'#f6f6f0',{p:[0,cy-.72,.72],r:[Math.PI+.35,0,0],j:0});tail(SPH(.82,16,12),'#5a7a34',{p:[0,.85,-.42],s:[1.05,1.15,.62],j:.04});tail(SPH(.86,16,8),'#c8b070',{p:[0,.85,-.34],s:[1.08,1.2,.3]});[[0,1.15],[-.38,.75],[.38,.75],[0,.42]].forEach(([x,y])=>tail(SPH(.22,8,6),'#7a9a4a',{p:[x,y,-.82],s:[1,1,.35],j:0}));break;
  case 'owl':[-1,1].forEach(sd=>ear(CONE(.2,.55,8),{p:[sd*.62,cy+.95,0],r:[0,0,-sd*.4]}));add(CONE(.12,.32,8),'#ffb030',{p:[0,cy-.22,1.02],r:[PI/2+.6,0,0]});
    [-1,1].forEach(sd=>bd.add(SPH(.3,10,8),fur,{p:[sd*.36,.75,-.36],s:[.7,1.4,.4],r:[.2,0,sd*.2],j:.03}));tail(CONE(.3,.5,6),fur,{p:[0,.2,-.5],r:[-2,0,0],s:[1.3,1,.35]});break;
  case 'bot':add(CYL(.035,.035,.55,6),'#8a9098',{p:[0,cy+1.15,0]});add(SPH(.13,10,8),'#ff6a5a',{p:[0,cy+1.45,0],j:0});[-1,1].forEach(sd=>{add(CYL(.24,.24,.2,14),'#8a9098',{p:[sd*1.0,cy,0],r:[0,0,PI/2]});add(CYL(.12,.12,.24,10),'#ffd84a',{p:[sd*1.04,cy,0],r:[0,0,PI/2]});});
    add(BOX(.5,.08,.04),'#5ad0e0',{p:[0,cy-.62,.72],r:[-.5,0,0],j:0});bd.add(BOX(.36,.36,.12),'#3a4a5a',{p:[0,.95,-.36],j:.03});bd.add(SPH(.06,6,4),'#7aff9a',{p:[.1,1.02,-.43],j:0});break;}
  /* 암컷: 머리 리본 · 수컷: 나비넥타이 */
  const rx=an==='rabbit'?.62:an==='fennec'?.3:.5,ry=an==='rabbit'||an==='fennec'?.95:.82;
  if(sex==='f'){[-1,1].forEach(sd=>add(SPH(.22,10,8),rc,{p:[rx+sd*.22,cy+ry,.25],s:[1.1,.8,.5],r:[0,0,sd*.4]}));add(SPH(.09,8,6),'#ffffff',{p:[rx,cy+ry,.32],j:0});}
  else if(sex==='m'){[-1,1].forEach(sd=>bd.add(CONE(.16,.24,8),rc,{p:[sd*.13,.86,.4],r:[0,0,sd*Math.PI/2],s:[1,1,.5],j:.02}));bd.add(SPH(.07,8,6),shade(rc,-25),{p:[0,.86,.43],j:0});}}
function makeChar(L,tool){const g=new THREE.Group(),part=(geo,pos)=>{const m=cmesh(geo);m.position.set(...pos);g.add(m);return m;};
  if(SEW_FIT[L.fit]){const SF=SEW_FIT[L.fit];L=Object.assign({},L,{fit:SF.base,shirt:SF.top,pants:SF.pt,_sf:L.fit});}
  const hs=L.hs||'short',fit=L.fit||'overall',top=fit==='overall'?'#f6f2ea':L.shirt;
  /* 다리: 살 + 양말 + 큼직한 운동화 */
  const leg=()=>{const q=new Geo().add(CAP(.12,.6),fit==='hoodie'?L.skin:'#3a3040',{p:[0,-.4,0]}).add(CYL(.135,.14,.34,10),'#f4efe4',{p:[0,-.72,0]}).add(new THREE.TorusGeometry(.135,.03,5,12),'#d8cfc0',{p:[0,-.56,0],r:[Math.PI/2,0,0]});
    if(L._sf==='raincoat')q.add(CYL(.17,.19,.5,10),'#ffd030',{p:[0,-.72,0]});q.add(SPH(.21,14,10),L._sf==='raincoat'?'#ffd030':'#fff6e8',{p:[0,-.9,.06],s:[1,.72,1.45],ao:1}).add(CYL(.2,.21,.07,14),'#d8b070',{p:[0,-1.0,.06],s:[1,1,1.45]}).add(SPH(.08,6,4),L.pants,{p:[0,-.8,.25],s:[1.4,.5,.6]});return q.build();};
  const legL=part(leg(),[-.17,CHB.by,0]),legR=part(leg(),[.17,CHB.by,0]);
  /* 몸통 + 옷 */
  const bd=new Geo();bd.add(CYL(.12,.13,.2,10),L.skin,{p:[0,1.03,0]});
  if(fit==='overall'){bd.add(CYL(.33,.36,.75,16),top,{p:[0,.65,0]}).add(SPH(.34,14,8),top,{p:[0,1.0,0],s:[1.1,.4,.85]});
    bd.add(BOX(.42,.36,.06),L.shirt,{p:[0,.72,.33]}).add(CONE(.6,.62,18),L.shirt,{p:[0,.2,0],j:.04}).add(CYL(.37,.37,.12,16),L.shirt,{p:[0,.48,0]});
    [-1,1].forEach(sd=>bd.add(BOX(.07,.5,.04),L.shirt,{p:[sd*.17,.88,.3],r:[-.15,0,0]}).add(SPH(.04,6,4),'#ffd84a',{p:[sd*.17,.86,.36],j:0}));
    bd.add(BOX(.2,.12,.05),shade(L.shirt,-20),{p:[0,.64,.37]});bd.add(new THREE.TorusGeometry(.2,.045,5,14),L.pants,{p:[0,.98,.06],r:[Math.PI/2+.25,0,0]});}
  else if(fit==='hoodie'){bd.add(CYL(.36,.42,.82,16),top,{p:[0,.55,0]}).add(SPH(.37,14,8),top,{p:[0,.96,0],s:[1.1,.42,.85]}).add(CYL(.43,.43,.12,16),shade(top,-15),{p:[0,.14,0]});
    if(!L._sf||SEW_FIT[L._sf].hood)bd.add(SPH(.36,12,8),top,{p:[0,1.02,-.24],s:[1,.75,.6]});bd.add(BOX(.42,.2,.05),shade(top,-12),{p:[0,.38,.38]});[-1,1].forEach(sd=>bd.add(CYL(.015,.015,.28,4),'#ffffff',{p:[sd*.08,.82,.37]}));
    bd.add(CYL(.43,.47,.3,16),L.pants,{p:[0,-.02,0]});}
  else{bd.add(CYL(.31,.34,.5,16),top,{p:[0,.78,0]}).add(SPH(.32,14,8),top,{p:[0,1.0,0],s:[1.1,.4,.85]}).add(CONE(.75,.95,20),top,{p:[0,.1,0],j:.04}).add(CYL(.76,.76,.08,20),'#ffffff',{p:[0,-.36,0]});
    bd.add(CYL(.3,.33,.1,14,),L.pants,{p:[0,.55,0]});bd.add(SPH(.12,8,6),L.pants,{p:[-.1,.98,.27],s:[1,.7,.5]}).add(SPH(.12,8,6),L.pants,{p:[.1,.98,.27],s:[1,.7,.5]});
    bd.add(new THREE.CylinderGeometry(.34,.4,.08,16),'#ffffff',{p:[0,1.0,.02]});}
  if(L._sf==='sakura')for(let i=0;i<8;i++){const a=i/8*6.28;bd.add(SPH(.07,6,4),'#ffffff',{p:[Math.cos(a)*.62,.05+(i%2)*.18,Math.sin(a)*.62],s:[1,.6,.5],j:0});}
  else if(L._sf==='aloha')[[-.2,.75],[.18,.55],[-.1,.35],[.24,.88],[0,.6]].forEach(([x,y],i)=>bd.add(SPH(.08,6,4),i%2?'#ffffff':'#ffd84a',{p:[x,y,.38],s:[1.4,.8,.4],j:0}));
  else if(L._sf==='sweater'){[.35,.75].forEach(y=>bd.add(CYL(.43,.43,.1,16),'#ffc040',{p:[0,y,0]}));bd.add(SPH(.1,6,4),'#c83a2a',{p:[0,.55,.4],s:[1.2,1,.4],j:0});}
  else if(L._sf==='padding'){[.25,.5,.75].forEach(y=>bd.add(CYL(.45,.45,.06,16),'#cfe0f0',{p:[0,y,0]}));bd.add(CYL(.3,.34,.2,14),'#4a8fd8',{p:[0,1.0,0]});}
  else if(L._sf==='stripeT')[.3,.5,.7,.9].forEach(y=>bd.add(CYL(.43-(y-.3)*.08,.44-(y-.3)*.08,.08,16),'#3a5aa8',{p:[0,y,0]}));
  else if(L._sf==='jean')[-1,1].forEach(sd=>bd.add(SPH(.05,6,4),'#c0c8d0',{p:[sd*.17,.86,.37],j:0}));
  else if(L._sf==='labcoat'){[.95,.75,.55].forEach(y=>bd.add(SPH(.04,6,4),'#9aa4b0',{p:[0,y,.33],j:0}));bd.add(BOX(.16,.14,.04),'#dce8f0',{p:[.17,.82,.32]});bd.add(CYL(.012,.012,.16,4),'#3a7ad8',{p:[.15,.9,.35]});}
  else if(L._sf==='hanbok'){bd.add(BOX(.08,.32,.05),'#ffffff',{p:[-.05,.88,.32],r:[0,0,-.5]});bd.add(BOX(.08,.32,.05),'#ffffff',{p:[.05,.88,.32],r:[0,0,.5]});bd.add(BOX(.08,.4,.04),'#e5483d',{p:[.1,.62,.36],r:[0,0,.15]});bd.add(BOX(.08,.32,.04),'#e5483d',{p:[.18,.64,.35],r:[0,0,.35]});}
  else if(L._sf==='spacesuit'){bd.add(BOX(.36,.26,.08),'#9aa4b0',{p:[0,.72,.4]});[['#ff5a5a',-.1],['#5aff8a',0],['#5ac8ff',.1]].forEach(([c,x])=>bd.add(SPH(.035,6,4),c,{p:[x,.75,.45],j:0}));bd.add(CYL(.33,.35,.14,14),'#ff8a3d',{p:[0,1.02,0]});}
  else if(L._sf==='uniform'){bd.add(CYL(.33,.36,.1,14),'#ffffff',{p:[0,1.02,0]});[.88,.7,.52].forEach(y=>bd.add(SPH(.04,6,4),'#ffd84a',{p:[0,y,.42],j:0}));bd.add(BOX(.14,.14,.04),'#ffd84a',{p:[-.2,.82,.4]});}
  else if(L._sf==='lavaJacket')[[-.15,.7,.5],[.2,.5,-.4],[.05,.35,.3],[-.25,.45,-.3]].forEach(([x,y,r])=>bd.add(BOX(.04,.22,.03),'#ff7a2a',{p:[x,y,.41],r:[0,0,r],j:0}));
  else if(L._sf==='digVest'){[-1,1].forEach(sd=>{bd.add(BOX(.14,.12,.05),'#a07a40',{p:[sd*.15,.58,.37]});bd.add(BOX(.12,.1,.05),'#a07a40',{p:[sd*.15,.8,.36]});});}
  else if(L._sf==='starPJ')[[-.2,.75],[.18,.55],[-.12,.3],[.22,.85],[.02,.62],[-.25,.5],[.1,.4]].forEach(([x,y],i)=>bd.add(new THREE.OctahedronGeometry(.05,0),'#ffe070',{p:[x,y,.4],s:[1,1,.4],j:0}));
  else if(L._sf==='diveSuit'){bd.add(BOX(.08,.75,.04),'#3ad0e0',{p:[0,.55,.41]});[.3,.8].forEach(y=>bd.add(CYL(.44,.44,.05,16),'#3ad0e0',{p:[0,y,0]}));}
  else if(L._sf==='check'){[-.2,0,.2].forEach(x=>bd.add(BOX(.05,.8,.04),'#7a2a2a',{p:[x,.55,.4]}));[.3,.55,.8].forEach(y=>bd.add(CYL(.44-(y-.3)*.06,.44-(y-.3)*.06,.05,16),'#7a2a2a',{p:[0,y,0]}));}
  else if(L._sf==='zipup'){bd.add(BOX(.03,.82,.04),'#c0c8d0',{p:[0,.55,.42]});bd.add(BOX(.06,.08,.05),'#e0e4ea',{p:[0,.86,.43]});}
  else if(L._sf==='raincoat')[.85,.6,.35].forEach(y=>bd.add(SPH(.045,6,4),'#3a3a4a',{p:[0,y,.42],j:0}));
  else if(L._sf==='couple'){[-1,1].forEach(sd=>bd.add(SPH(.1,8,6),'#ff4a6a',{p:[sd*.07,.74,.4],s:[1,1,.4],j:0}));bd.add(CONE(.13,.17,4),'#ff4a6a',{p:[0,.62,.4],r:[Math.PI,0,0],s:[1,1,.4],j:0});}
  else if(L._sf==='pajama')[[-.2,.75],[.18,.55],[-.12,.3],[.22,.85],[.02,.62],[-.25,.5]].forEach(([x,y])=>bd.add(SPH(.05,6,4),'#ffe070',{p:[x,y,.39],s:[1,1,.4],j:0}));
  const body=part(bd.build(),[0,CHB.by,0]);
  /* 팔: 소매 + 팔 + 손목 + 손 */
  const arm=()=>{const q=new Geo(),long=fit==='hoodie'&&L._sf!=='aloha';q.add(SPH(.16,12,8),top,{p:[0,-.05,0],s:[1,1.1,1]});
    if(long){q.add(CAP(.12,.5),top,{p:[0,-.38,0]}).add(CYL(.12,.12,.08,10),shade(top,-15),{p:[0,-.7,0]});}else{q.add(CAP(.085,.45),L.skin,{p:[0,-.38,0]});}
    q.add(SPH(.11,10,8),L.skin,{p:[0,-.78,0],s:[1,1.1,.85]});return q.build();};
  const armL=part(arm(),[-.42,CHB.by+.95,0]),armR=part(arm(),[.42,CHB.by+.95,0]);armL.rotation.z=-.08;armR.rotation.z=.08;
  /* 머리 */
  const R=.95,cy=.92,AN=L.an,hd=new Geo().add(SPH(R,28,20),AN?ANHEAD(AN,L.skin,L.mz||L.skin,cy,L):L.skin,{p:[0,cy,0],s:[1.06,.97,1],j:.01});
  const bx=new Geo();if(AN){animalParts(hd,bx,AN,L.skin,L.mz||L.skin,cy,L.sex,L.hatC||'#ff5a8a',L);}else{
  [-1,1].forEach(sd=>hd.add(SPH(.14,8,6),L.skin,{p:[sd*1.0,cy-.05,0],s:[.55,1,.8]}));
  const H=L.hair,hair=(geo,o)=>hd.add(geo,H,Object.assign({j:.04,ao:1},o));
  hair(new THREE.SphereGeometry(R*1.08,28,12,0,Math.PI*2,0,1.15),{p:[0,cy+.03,0],s:[1.07,1.02,1.03]});
  hair(new THREE.SphereGeometry(R*1.07,28,14,Math.PI-.7,Math.PI+1.4,0,hs==='short'?2.15:2.35),{p:[0,cy,-.02],s:[1.07,1,1.03]});
  for(let i=0;i<7;i++){const a=(i-3)*.27,ln=i===3?.36:.42-Math.abs(i-3)*.02;hair(SPH(.26,10,8),{p:[Math.sin(a)*.86,cy+.52-Math.abs(i-3)*.03,Math.cos(a)*.73],s:[.95,ln*2.3,.5],r:[.35,a,0]});}   /* 앞머리 */
  [-1,1].forEach(sd=>hair(SPH(.17,10,8),{p:[sd*.97,cy-.2,.22],s:[.6,2.2,.6],r:[0,0,sd*.1]}));                                                                         /* 옆머리 */
  hair(SPH(.2,8,6),{p:[.12,cy+1.04,0],s:[.6,1.5,.6],r:[0,0,-.7]});hair(SPH(.14,8,6),{p:[-.05,cy+1.12,.05],s:[.6,1.4,.6],r:[0,0,.6]});                                   /* 삐친 머리 */
  if(hs==='twin'){[-1,1].forEach(sd=>{hd.add(SPH(.11,8,6),L.hatC,{p:[sd*.92,cy+.25,-.35]});for(let i=0;i<5;i++){const t=i/4,r=.32-t*.12;hair(SPH(r,12,8),{p:[sd*(1.12+Math.sin(t*5)*.12),cy+.1-i*.34,-.4+Math.cos(t*5)*.1],s:[1,1.15,1]});}});}
  else if(hs==='pony'){hd.add(SPH(.1,8,6),L.hatC,{p:[0,cy+.55,-1.0]});for(let i=0;i<5;i++){const t=i/4;hair(SPH(.34-t*.13,12,8),{p:[Math.sin(t*3)*.12,cy+.42-i*.33,-1.12-Math.sin(t*2.2)*.25],s:[1,1.2,1]});}}
  /* 모자 */
  if(L.hat==='cap'){hd.add(new THREE.SphereGeometry(R*1.15,26,10,0,Math.PI*2,0,1.25),L.hatC,{p:[0,cy+.07,0],s:[1.07,1,1.03]});hd.add(CYL(.62,.62,.07,18),L.hatC,{p:[0,cy+.42,.98],s:[1,1,.75],r:[.2,0,0]});hd.add(SPH(.1,6,4),L.hatC,{p:[0,cy+1.13,0]});}
  else if(L.hat==='helmet'){hd.add(new THREE.SphereGeometry(R*1.17,26,10,0,Math.PI*2,0,1.42),'#ffd030',{p:[0,cy+.02,0],s:[1.07,1,1.05]});hd.add(CYL(1.2,1.2,.12,22),'#e0a800',{p:[0,cy+.18,0]});hd.add(CYL(.2,.22,.2,10),'#fff4b0',{p:[0,cy+.8,.78],r:[1,0,0]});}
  else if(L.hat==='ribbon'){[-1,1].forEach(sd=>hd.add(SPH(.27,10,8),L.hatC,{p:[.52+sd*.27,cy+.95,0],s:[1.1,.8,.5],r:[0,0,sd*.4]}));hd.add(SPH(.11,8,6),'#ffffff',{p:[.52,cy+.95,0]});}
  else if(L.hat==='crown'){hd.add(CYL(.5,.45,.34,12),'#ffd84a',{p:[0,cy+1.1,0]});for(let i=0;i<6;i++){const a=i/6*6.28;hd.add(CONE(.11,.3,5),'#ffd84a',{p:[Math.cos(a)*.47,cy+1.4,Math.sin(a)*.47]});}hd.add(SPH(.1,6,4),'#ff5a7a',{p:[0,cy+1.12,.5]});}
  else if(L.hat==='sprout'){hd.add(CYL(1.0,1.0,.08,20),'#5fb847',{p:[0,cy+.55,0],s:[1,1,.9],r:[.1,0,0]});hd.add(CYL(.04,.05,.35,5),'#4c9a3a',{p:[0,cy+1.2,0]});[-1,1].forEach(sd=>hd.add(SPH(.18,8,6),'#8ad860',{p:[sd*.17,cy+1.42,0],s:[1,.35,.6],r:[0,0,-sd*.5]}));}
  else if(L.hat==='straw'){hd.add(CYL(1.25,1.25,.06,24),'#e8c870',{p:[0,cy+.62,0],r:[-.25,0,0]});hd.add(SPH(.85,16,10),'#e8c870',{p:[0,cy+.7,0],s:[1.1,.6,1.05]});hd.add(CYL(.94,.94,.16,20),'#e5483d',{p:[0,cy+.78,0]});}
  else if(L.hat==='acornH'){hd.add(SPH(1.05,20,10),(x,y,z)=>hash(Math.round(x*6),Math.round(z*6),Math.round(y*6))<.5?'#8a5a2a':'#7a4a22',{p:[0,cy+.5,0],s:[1.08,.62,1.05]});hd.add(CYL(.06,.08,.35,6),'#5a3a1a',{p:[0,cy+1.25,0]});}
  else if(L.hat==='beanie'){hd.add(SPH(1.04,22,12),(x,y)=>Math.floor((y-cy)*7)%2?'#4a8fd8':'#f4f8ff',{p:[0,cy+.35,0],s:[1.06,.85,1.04]});hd.add(CYL(1.06,1.06,.22,20),'#f4f8ff',{p:[0,cy+.4,0]});hd.add(SPH(.25,10,8),'#ffffff',{p:[0,cy+1.25,0]});}
  else if(L.hat==='pipiPin'){hd.add(new THREE.OctahedronGeometry(.16,0),'#7af0ff',{p:[.62,cy+.72,.55],j:0});hd.add(new THREE.OctahedronGeometry(.09,0),'#c0fbff',{p:[.78,cy+.6,.5],j:0});}
  else if(L.hat==='petalHat'){hd.add(SPH(.9,16,8),'#ff9ac0',{p:[0,cy+.85,0],s:[1.05,.4,1.02]});for(let i=0;i<5;i++){const a=i*1.26;hd.add(SPH(.18,8,6),'#ffd0e4',{p:[Math.cos(a)*.35,cy+1.18,Math.sin(a)*.35],s:[1,.4,1.6],r:[0,a,0]});}}
  else if(L.hat==='earmuff'){hd.add(CYL(1.02,1.02,.08,20,1,true),'#8ad0f0',{p:[0,cy+.3,0],r:[0,0,Math.PI/2],s:[1,1,1]});[-1,1].forEach(sd=>hd.add(SPH(.32,10,8),'#f4fbff',{p:[sd*1.02,cy,0]}));}
  else if(L.hat==='mushHat'){hd.add(SPH(1.15,20,10),'#e5483d',{p:[0,cy+.8,-.1],s:[.95,.5,.95]});[[.4,.3],[-.5,.1],[.1,-.5],[-.2,.55],[.6,-.3]].forEach(([x,z])=>hd.add(SPH(.13,8,6),'#ffffff',{p:[x,cy+1.25-Math.hypot(x,z)*.35,z],s:[1,.5,1],j:0}));}
  else if(L.hat==='crysCrown'){for(let i=0;i<7;i++){const a=i/7*6.28;hd.add(new THREE.OctahedronGeometry(.16+(i%2)*.06,0),i%2?'#c48aff':'#7ad8ff',{p:[Math.cos(a)*.55,cy+1.2,Math.sin(a)*.55],s:[1,2,1]});}}
  else if(L.hat==='pith'){hd.add(SPH(1.05,20,10),'#c8b070',{p:[0,cy+.45,0],s:[1.05,.75,1.05]});hd.add(CYL(1.15,1.15,.06,22),'#b89a60',{p:[0,cy+.42,0],r:[-.2,0,0]});hd.add(CYL(1.06,1.06,.12,20),'#7a5a3a',{p:[0,cy+.55,0]});}
  else if(L.hat==='rabbitEar'||L.hat==='bearEar'||L.hat==='foxEar'){const ec=L.hat==='rabbitEar'?'#f4f4f0':L.hat==='bearEar'?'#8a5a3a':'#e8883a';hd.add(CYL(1.0,1.0,.07,20,1,true),'#3a3040',{p:[0,cy+.6,-.05],r:[-.25,0,0]});
    [-1,1].forEach(sd=>{if(L.hat==='rabbitEar'){hd.add(SPH(.2,10,8),ec,{p:[sd*.35,cy+1.6,0],s:[1,3,.6],r:[0,0,-sd*.15]});hd.add(SPH(.11,8,6),'#ffc0d0',{p:[sd*.35,cy+1.6,.08],s:[1,2.6,.5],r:[0,0,-sd*.15]});}else if(L.hat==='bearEar'){hd.add(SPH(.26,10,8),ec,{p:[sd*.6,cy+1.15,0],s:[1,1,.6]});}else{hd.add(CONE(.3,.6,4),ec,{p:[sd*.55,cy+1.25,0],r:[0,0,-sd*.35]});hd.add(CONE(.12,.25,4),'#fff4e8',{p:[sd*.6,cy+1.42,.05],r:[0,0,-sd*.35]});}});}
  else if(L.hat==='fwHat'){hd.add(SPH(1.0,20,10),'#2a2a4a',{p:[0,cy+.5,0],s:[1.05,.6,1.03]});['#ff5a5a','#ffd84a','#5ad0ff','#a46be0','#5aff8a'].forEach((c,i)=>{const a=i*1.26;hd.add(CYL(.03,.03,.6,4),c,{p:[Math.cos(a)*.3,cy+1.25,Math.sin(a)*.3],r:[Math.sin(a)*.5,0,-Math.cos(a)*.5]});hd.add(SPH(.09,6,4),c,{p:[Math.cos(a)*.55,cy+1.5,Math.sin(a)*.55],j:0});});}
  else if(L.hat==='flowerCrown'){for(let i=0;i<9;i++){const a=i/9*6.28;hd.add(SPH(.14,8,6),['#ffb8d8','#fff6a0','#ffffff'][i%3],{p:[Math.cos(a)*.82,cy+.72,Math.sin(a)*.78],j:0});hd.add(SPH(.08,6,4),'#7ac84a',{p:[Math.cos(a+.35)*.84,cy+.68,Math.sin(a+.35)*.8],s:[1,.5,1.6],j:0});}}
  else if(L.hat==='bucket'){hd.add(SPH(1.02,20,10),L.hatC,{p:[0,cy+.45,0],s:[1.06,.7,1.04]});hd.add(CYL(1.14,1.1,.16,22),L.hatC,{p:[0,cy+.42,0],r:[-.2,0,0]});hd.add(CYL(1.06,1.06,.12,20),shade(L.hatC,-25),{p:[0,cy+.62,0]});}
  else if(L.hat==='party'){hd.add(CONE(.45,1.1,16),(x,y)=>Math.floor((y+.55)*5)%2?L.hatC:'#ffffff',{p:[.25,cy+1.35,0],r:[0,0,-.25]});hd.add(SPH(.14,8,6),'#ffd84a',{p:[.39,cy+1.9,0]});}
  else if(L.hat==='catEar'){hd.add(CYL(1.0,1.0,.07,20,1,true),'#3a3040',{p:[0,cy+.6,-.05],r:[-.25,0,0]});[-1,1].forEach(sd=>{hd.add(CONE(.28,.5,4),L.hatC,{p:[sd*.55,cy+1.2,0],r:[0,0,-sd*.3]});hd.add(CONE(.16,.3,4),'#ffc0d0',{p:[sd*.55,cy+1.17,.08],r:[0,0,-sd*.3]});});}
  else if(L.hat==='beret'){hd.add(SPH(1.0,20,10),L.hatC,{p:[-.12,cy+.78,-.05],s:[1.15,.38,1.1],r:[0,0,.18]});hd.add(SPH(.07,6,4),L.hatC,{p:[-.1,cy+1.18,0]});}}
  if(!AN){const A=L.acc;
    if(A==='glasses'||A==='sunglass'){const dk=A==='sunglass';[-1,1].forEach(sd=>{hd.add(new THREE.TorusGeometry(.2,.035,6,16),dk?'#2a2a30':'#6a4a2a',{p:[sd*.32,cy-.05,1.0]});if(dk)hd.add(CYL(.19,.19,.02,14),'#203040',{p:[sd*.32,cy-.05,1.0],r:[Math.PI/2,0,0]});});hd.add(BOX(.22,.04,.04),dk?'#2a2a30':'#6a4a2a',{p:[0,cy,1.02]});}
    else if(A==='gearGoggle'){hd.add(CYL(1.04,1.04,.12,22,1,true),'#6a4a2a',{p:[0,cy+.5,0],r:[-.12,0,0]});[-1,1].forEach(sd=>{hd.add(new THREE.TorusGeometry(.22,.06,6,8),'#c08a3a',{p:[sd*.3,cy+.58,.88],r:[-.3,0,0]});hd.add(CYL(.17,.17,.16,14),'#ffb050',{p:[sd*.3,cy+.59,.88],r:[Math.PI/2-.3,0,0]});});}
    else if(A==='diveMask'){hd.add(BOX(.85,.36,.2),'#3a8ad8',{p:[0,cy-.02,.93]});hd.add(BOX(.75,.26,.1),'#bfefff',{p:[0,cy-.02,1.03]});hd.add(CYL(.05,.05,.9,6),'#ffd030',{p:[.62,cy+.3,.55]});}
    else if(A==='partyGlasses'){[-1,1].forEach(sd=>{hd.add(new THREE.OctahedronGeometry(.22,0),'#ff6ab0',{p:[sd*.32,cy-.05,1.0],s:[1,1,.3]});});hd.add(BOX(.2,.04,.04),'#ff6ab0',{p:[0,cy,1.02]});}
    else if(A==='goggles'){hd.add(CYL(1.04,1.04,.12,22,1,true),'#5a4a3a',{p:[0,cy+.5,0],r:[-.12,0,0]});[-1,1].forEach(sd=>{hd.add(CYL(.22,.22,.14,14),'#c08a3a',{p:[sd*.3,cy+.58,.86],r:[Math.PI/2-.3,0,0]});hd.add(CYL(.17,.17,.16,14),'#7ad8ff',{p:[sd*.3,cy+.59,.88],r:[Math.PI/2-.3,0,0]});});}
    else if(A==='scarf'){bx.add(new THREE.TorusGeometry(.3,.11,8,18),'#e5483d',{p:[0,1.05,0],r:[Math.PI/2,0,0]});bx.add(BOX(.16,.45,.07),'#e5483d',{p:[.15,.82,.38],r:[0,0,.12]});bx.add(BOX(.17,.06,.08),'#ffffff',{p:[.13,.62,.39]});}
    else if(A==='backpack'){bx.add(BOX(.55,.6,.3),'#ff8a3d',{p:[0,.72,-.5]});bx.add(BOX(.56,.22,.32),shade('#ff8a3d',-20),{p:[0,.95,-.5]});bx.add(BOX(.3,.2,.06),'#ffd84a',{p:[0,.6,-.67]});}
    else if(A==='badge'){const rc=['#c08a5a','#c0c8d0','#ffd84a','#7af0ff'][Math.min(3,(S.story||{}).rank||0)];bx.add(CYL(.1,.1,.04,12),rc,{p:[.2,.88,.38],r:[Math.PI/2,0,0]});bx.add(SPH(.04,6,4),'#ffffff',{p:[.2,.88,.41],j:0});}
    else if(A==='arcCape'){bx.add(BOX(1.0,1.2,.05),'#2a7a8a',{p:[0,.48,-.46],r:[.18,0,0]});[.2,.55,.9].forEach(y=>bx.add(BOX(.9,.05,.06),'#ffd84a',{p:[0,y,-.43-(1.1-y)*.18],r:[.18,0,0]}));}
    else if(A==='sandScarf'){bx.add(new THREE.TorusGeometry(.3,.1,8,18),'#e8a050',{p:[0,1.05,0],r:[Math.PI/2,0,0]});bx.add(BOX(.5,.14,.06),'#e8a050',{p:[-.3,1.0,-.35],r:[0,.5,-.4]});}
    else if(A==='pearlNeck'){for(let i=0;i<12;i++){const a=i/12*6.28;bx.add(SPH(.045,6,4),'#f8f8f4',{p:[Math.cos(a)*.3,1.02-Math.max(0,Math.sin(a))*.06,Math.sin(a)*.3],j:0});}}
    else if(A==='cloudWing')[-1,1].forEach(sd=>{bx.add(SPH(.35,10,8),'#f8fbff',{p:[sd*.35,.85,-.5],s:[1.4,.8,.5]});bx.add(SPH(.25,8,6),'#f0f6ff',{p:[sd*.65,1.0,-.52],s:[1.2,.8,.5]});});
    else if(A==='apron'){bx.add(BOX(.5,.6,.05),'#fff0f4',{p:[0,.48,.42],r:[-.08,0,0]});bx.add(BOX(.2,.12,.06),'#ff9ac0',{p:[0,.4,.45]});[-1,1].forEach(sd=>bx.add(BOX(.05,.35,.04),'#fff0f4',{p:[sd*.16,.88,.37]}));}
    else if(A==='cape')bx.add(BOX(.95,1.15,.05),'#c8502a',{p:[0,.48,-.45],r:[.18,0,0]});
    else if(A==='bowtie'){[-1,1].forEach(sd=>bx.add(CONE(.12,.2,4),'#e5483d',{p:[sd*.1,1.0,.36],r:[0,0,sd*Math.PI/2],s:[1,1,.5]}));bx.add(SPH(.05,6,4),'#c83a2a',{p:[0,1.0,.38],j:0});}}
  if(bx.P.length)body.add(cmesh(bx.build()));const head=part(hd.build(),[0,CHB.hy,0]);head.receiveShadow=false;
  const face=new THREE.Mesh(new THREE.SphereGeometry(R*1.012,24,16,Math.PI/2-.82,1.64,.95,1.15),new THREE.MeshToonMaterial({map:AN?animFace(L):faceTex(L),gradientMap:CGRAD,transparent:true,alphaTest:.4,depthWrite:false}));
  face.position.y=cy;face.scale.set(1.06,.97,1);face.renderOrder=2;head.add(face);
  let hand=null;if(!AN&&L.hand&&L.hand!=='none'){const k=L.hand,H=new Geo();let open=null;
    if(k==='umbrella'){H.add(CYL(.04,.04,1.3,6),'#4a3a2a',{p:[0,-.55,.1]});H.add(CONE(.16,.9,8),'#4a8fe0',{p:[0,-.75,.1],r:[Math.PI,0,0]});const O=new Geo();O.add(CYL(.04,.04,2.4,6),'#4a3a2a',{p:[0,1.0,0]});O.add(CONE(1.5,.7,12),(x,y,z)=>Math.floor((Math.atan2(z,x)+3.15)/0.5236)%2?'#4a8fe0':'#f4f8ff',{p:[0,2.35,0]});open=vmesh(O.build());}
    else if(k==='parasol'){H.add(CYL(.035,.035,2.2,6),'#f4f4f0',{p:[0,.95,0]});H.add(CONE(1.15,.5,16),'#ffe0ec',{p:[0,2.15,0]});for(let i=0;i<16;i++){const a=i/16*6.28;H.add(SPH(.09,6,4),'#ffffff',{p:[Math.cos(a)*1.12,1.9,Math.sin(a)*1.12],j:0});}}
    else if(k==='cane'){H.add(CYL(.05,.05,1.05,6),'#8a5a2a',{p:[0,-.5,.15]});H.add(new THREE.TorusGeometry(.14,.05,6,10,Math.PI),'#8a5a2a',{p:[0,.02,.29],r:[0,Math.PI/2,0]});}
    else if(k==='wand'){H.add(CYL(.035,.045,.8,6),'#5a3a6a',{p:[0,-.1,.35],r:[1.1,0,0]});H.add(SPH(.12,8,6),'#ff9af0',{p:[0,.08,.72]});}
    else if(k==='starWand'){H.add(CYL(.035,.045,.8,6),'#f4f4f0',{p:[0,-.1,.35],r:[1.1,0,0]});for(let i=0;i<5;i++){const a=i*1.2566;H.add(CONE(.07,.2,4),'#ffd84a',{p:[Math.sin(a)*.12,.12+Math.cos(a)*.12,.72],r:[0,0,-a]});}H.add(SPH(.08,6,4),'#ffe070',{p:[0,.12,.72],j:0});}
    else if(k==='balloon'){H.add(CYL(.01,.01,2.6,3),'#ffffff',{p:[0,1.2,0]});H.add(SPH(.45,12,10),'#ff5a7a',{p:[0,2.75,0],s:[1,1.15,1]});H.add(CONE(.08,.12,6),'#ff5a7a',{p:[0,2.25,0],r:[Math.PI,0,0]});}
    const ox=['parasol','balloon'].includes(k)?-.35:0,hm=vmesh(H.build());hm.position.set(ox,-.78,0);armL.add(hm);if(open){open.position.set(-.35,-.78,0);open.visible=false;armL.add(open);}hand={k,m:hm,open,hold:['umbrella','parasol','balloon','wand','starWand'].includes(k)};}
  if(L._sf==='elemT'){const el=Object.entries(S.el||{}).sort((a,b)=>b[1]-a[1])[0],sym=el&&el[1]>0?el[0]:'H',cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d');x.fillStyle='#4a8fe0';x.fillRect(4,4,56,56);x.fillStyle='#ffffff';x.font='bold 34px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(sym,32,36);
    const pl=new THREE.Mesh(new THREE.PlaneGeometry(.36,.36),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv)}));pl.position.set(0,.68,.43);body.add(pl);}
  let toolM=null;if(tool){toolM=vmesh(model(tool).clone());toolM.position.set(0,-.78,.08);toolM.rotation.x=Math.PI/2;toolM.scale.setScalar(.85);armR.add(toolM);}
  return {g,legL,legR,armL,armR,head,body,toolM,hand,ph:0,swing:0};}
function animChar(c,dt,moving,speed=9){c.ph+=dt*(moving?speed:0);const a=moving?Math.sin(c.ph)*.7:c.legL.rotation.x*.8;c.legL.rotation.x=a;c.legR.rotation.x=-a;
  c.armL.rotation.x=c.hand&&c.hand.hold?-.35:-a*.8;if(c.hand&&c.hand.open){const wet=curTab!=='room'&&ENV.W&&((ENV.W.rain||0)+(ENV.W.snow||0)+(ENV.W.hail||0))>.5;c.hand.open.visible=wet;c.hand.m.visible=!wet;}if(c.swing>0){c.swing=Math.max(0,c.swing-dt*4);const k=Math.sin(c.swing*Math.PI);c.armR.rotation.x=-2.4*k;}else c.armR.rotation.x=a*.8;
  /* 곡괭이가 맞고 튕김: 팔이 뒤로 살짝 되돌아감 */if(c.recoil>0){c.recoil=Math.max(0,c.recoil-dt*5);c.armR.rotation.x-=Math.sin(c.recoil*Math.PI)*1.1;if(c.toolM)c.toolM.rotation.x=Math.PI/2-Math.sin(c.recoil*Math.PI)*.5;}else if(c.toolM)c.toolM.rotation.x=Math.PI/2;
  /* 멈추면 아이들: 숨쉬기(몸이 살짝 오르내림), 팔 흔들림, 잠시 뒤 고개를 좌우로 두리번 */
  c.t=(c.t||0)+dt;c.idle=moving||c.swing>0?0:(c.idle||0)+dt;const br=c.idle>0?Math.sin(c.t*2.4)*.035:0,ramp=clamp((c.idle-2)/1,0,1);
  c.body.position.y=CHB.by+(moving?Math.abs(Math.sin(c.ph))*.08:br);c.head.position.y=CHB.hy+(moving?Math.abs(Math.sin(c.ph))*.08:br*1.4);
  c.head.rotation.y=lerp(c.head.rotation.y,ramp*Math.sin(c.idle*.8)*.55,Math.min(1,dt*5));c.head.rotation.x=lerp(c.head.rotation.x,ramp*Math.max(0,Math.sin(c.idle*.37+1))*-.12,Math.min(1,dt*4));
  const sw=c.idle>0?.06+Math.sin(c.t*2.4)*.04:0;c.armL.rotation.z=lerp(c.armL.rotation.z,-sw,Math.min(1,dt*6));if(!(c.swing>0))c.armR.rotation.z=lerp(c.armR.rotation.z,sw,Math.min(1,dt*6));}
