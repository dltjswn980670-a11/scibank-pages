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
const DEF={coins:30,el:{C:4,H:4,O:4},items:{sprout:2,rock:1},deco:null,look:{name:'도트',skin:'#ffe2cc',hair:'#5a3a2a',shirt:'#4a7fd0',pants:'#5a3a2a',hat:'none',hatC:'#ff6a4a',eye:'#b07a3a',hs:'roundBob',fit:'sageOverall'},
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
const FURN=[{id:'chair',n:'나무 의자',c:{log:2}},{id:'table',n:'둥근 탁자',c:{log:3}},{id:'bed',n:'침대',c:{log:4,stone:1}},{id:'nightstand',n:'원목 협탁',c:{log:3}},{id:'shelf',n:'책장',c:{log:4}},{id:'pot',n:'화분',c:{stone:1,soil:1}},{id:'rug',n:'동그란 러그',c:{log:1,fruit:2}},{id:'lampF',n:'스탠드 조명',c:{stone:2,coal:1}},{id:'wardrobe',n:'옷장',c:{log:5,stone:1}}];
FURN.push(...[{id:'snowman',n:'눈사람 ❄️',c:{snowflake:5},s:'winter'},{id:'sakuraPot',n:'벚꽃 화분 🌸',c:{petal:5},s:'spring'},{id:'sandcastle',n:'모래성 🐚',c:{shell:5},s:'summer'},{id:'scarecrow',n:'단풍 허수아비 🍁',c:{maple:5},s:'autumn'}]);FURN.push(...[{id:'sofa',n:'푹신 소파',c:{log:4,clay:2}},{id:'sewingTable',n:'재봉 작업대',c:{log:5,stone:2,flint:1}},{id:'desk',n:'공부 책상',c:{log:4}},{id:'stool',n:'둥근 의자',c:{log:2}},{id:'clockF',n:'괘종시계',c:{log:3,flint:1}},{id:'piano',n:'피아노',c:{log:6,coal:2}},{id:'fireplace',n:'벽난로',c:{stone:8,coal:2}},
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
 {k:'glasses',g:'acc',n:'호박색 둥근 안경',c:{stone:1},e:{Si:2}},
 {k:'sageGlasses',g:'acc',n:'세이지색 사각 안경',c:{stone:1},e:{Si:2}},{k:'blackGlasses',g:'acc',n:'검은 둥근 안경',c:{stone:1},e:{Si:2}},{k:'goggles',g:'acc',n:'탐험 고글',c:{stone:1,log:1},e:{Si:1}},{k:'backpack',g:'acc',n:'꼬마 배낭',c:{log:3},e:{Ca:1}},{k:'bowtie',g:'acc',n:'나비넥타이',c:{log:1},e:{K:1}}];
var SEW_FIT={sakura:{base:'dress',top:'#dfa394',pt:'#ad625b'},aloha:{base:'hoodie',top:'#3ab8a0',pt:'#f4ecd8'},sweater:{base:'hoodie',top:'#d8602a',pt:'#6a4a2a'},padding:{base:'hoodie',top:'#88a4bc',pt:'#4a6d88'},
 stripeT:{base:'hoodie',top:'#f4f4f0',pt:'#3a4a7a'},jean:{base:'overall',top:'#4a6aa8',pt:'#f4d060'},labcoat:{base:'dress',top:'#eee1c5',pt:'#9aa69c'},hanbok:{base:'dress',top:'#ff8ab0',pt:'#4a6ad8'},spacesuit:{base:'hoodie',top:'#f0eee5',pt:'#d4a05b'},pajama:{base:'hoodie',top:'#c8b8ff',pt:'#f4f4ff'}};
const RAIN_SET_COLORS={yellow:['#edbc54','노랑·크림'],blue:['#83a8c0','하늘색·크림'],rose:['#d58a88','장밋빛·크림']};
const SEW_G={hs:['💇','헤어'],fit:['👕','옷'],hat:['🎩','모자'],acc:['🎀','소품'],hand:['🌂','손에 들기'],shoes:['🥾','신발']};
const _crewH=(sp,h)=>(S.crew||[]).some(v=>v.sp===sp&&((S.fr||{})[v.id]||{}).h>=h);
SEW.push(
 {k:'uniform',g:'fit',n:'견습생 제복',c:{log:3},e:{Na:1}},{k:'badge',g:'acc',n:'협회 배지 (등급 색)',c:{stone:1},e:{Cu:1}},
 {k:'pipiPin',g:'hat',n:'피피 홀로그램 머리핀',c:{stone:1},e:{Si:1},u:()=>!!(S.story||{}).end,uh:'엔딩을 보면 만들 수 있어요'},
 {k:'arcCape',g:'acc',n:'아르케 유물 망토',c:{relic:1,log:2},u:()=>arcPct()>=100,uh:'아르케 복원도 100%'},
 {k:'petalHat',g:'hat',n:'꽃바람 꽃잎 모자',c:{xm_petal:3,xm_seed:2}},{k:'sandScarf',g:'acc',n:'모래언덕 스카프',c:{xm_cactus:2,xm_sandglass:3}},{k:'pearlNeck',g:'acc',n:'산호섬 진주 목걸이',c:{xm_shell:2,xm_pearl:3}},
 {k:'hedgehogMuffs',g:'hat',n:'고슴도치 귀마개',c:{log:1}},
 {k:'earmuff',g:'hat',n:'눈꽃 빙하 귀마개',c:{xm_ice:3,xm_snow:2}},{k:'mushHat',g:'hat',n:'버섯숲 버섯 모자',c:{xm_spore:2,xm_mushcap:3}},{k:'lavaJacket',g:'fit',n:'불꽃 화산 용암 재킷',c:{xm_lava:3,xm_sulfur:2}},
 {k:'crysCrown',g:'hat',n:'수정굴 크리스탈 왕관',c:{xm_quartz:3,xm_prism:2}},{k:'cloudWing',g:'acc',n:'구름섬 구름 날개',c:{xm_fluff:3,xm_spark:2}},{k:'gearGoggle',g:'acc',n:'태엽 공장 톱니 고글',c:{xm_bolt:3,xm_chip:2}},
 {k:'dropT',g:'fit',n:'물방울 티셔츠',c:{log:3}},
 {k:'sailor',g:'fit',n:'세일러 셔츠',c:{log:3}},
 {k:'elemT',g:'fit',n:'원소 티셔츠 (제일 많은 원소)',c:{log:3},e:{C:1}},
 {k:'digVest',g:'fit',n:'화석 발굴 조끼',c:{log:3,stone:1},u:()=>Object.keys(S.museum||{}).length>=FOSSILS.length,uh:'박물관 화석을 모두 복원'},{k:'pith',g:'hat',n:'탐험모',c:{log:2},u:()=>Object.keys(S.museum||{}).length>=FOSSILS.length,uh:'박물관 화석을 모두 복원'},
 {k:'starPJ',g:'fit',n:'별자리 잠옷',c:{log:3},e:{K:1},u:()=>Object.keys(S.stars||{}).length>=5,uh:'망원경으로 별 5개 관측'},
 {k:'diveSuit',g:'fit',n:'잠수복',c:{log:2},e:{C:2}},{k:'diveMask',g:'acc',n:'물안경',c:{stone:1},e:{Si:1}},
 {k:'apron',g:'acc',n:'앞치마',c:{log:2},u:()=>(S.crew||[]).some(v=>v.sp==='snow'&&((S.cq||{})[v.id]||{}).s>=3),uh:'펭귄 요리사 주민의 연속 부탁 완료'},
 {k:'shorts',g:'fit',n:'멜빵 반바지',c:{log:2},e:{Ca:1}},{k:'check',g:'fit',n:'체크 셔츠',c:{log:3},e:{Li:1}},{k:'zipup',g:'fit',n:'후드 집업',c:{log:3},e:{K:1}},{k:'raincoat',g:'fit',n:'우비와 장화',c:{log:2},e:{Na:1,C:1}},
 {k:'rabbitEar',g:'hat',n:'토끼 귀 머리띠',c:{log:1},u:()=>_crewH('leaf',3),uh:'토끼 주민과 ♥3'},{k:'bearEar',g:'hat',n:'곰 귀 머리띠',c:{log:1},u:()=>_crewH('horn',3),uh:'곰 주민과 ♥3'},{k:'foxEar',g:'hat',n:'여우 귀 머리띠',c:{log:1},u:()=>_crewH('fox',3),uh:'사막여우 주민과 ♥3'},
 {k:'partyGlasses',g:'acc',n:'파티 안경',c:{log:1},e:{Li:1},u:()=>!!S.party,uh:'생일 파티를 한 번 열기'},{k:'fwHat',g:'hat',n:'불꽃놀이 모자',c:{log:1},e:{Sr:1,Ba:1},u:()=>CNT('fw')>=20,uh:'폭죽 20번 터뜨리기'},
 {k:'rainPendant',g:'acc',n:'빗방울 목걸이',c:{log:1},e:{Si:1}},
 {k:'peachBag',g:'acc',n:'복숭아 크로스백',c:{log:2}},
 {k:'sproutGardenBelt',g:'acc',n:'새싹 정원 벨트',c:{log:2},e:{Cu:1}},
 {k:'whalePouch',g:'acc',n:'고래 허리 파우치',c:{log:2}},
 {k:'strawberryMilkCharm',g:'acc',n:'딸기우유 키링',c:{stone:1}},
 {k:'marmaladeCharm',g:'acc',n:'오렌지잼 병 참',c:{log:1},e:{Si:1}},
 {k:'snailBagCharm',g:'acc',n:'달팽이 가방 참',c:{stone:1}},
 {k:'pineWristWarmers',g:'acc',n:'솔잎 니트 손목워머',c:{log:1}},
 {k:'raindropKnitCape',g:'acc',n:'빗방울 니트 케이프',c:{log:2},e:{Si:1}},
 {k:'foxEmbroideredScarf',g:'acc',n:'여우 자수 목도리',c:{log:2}},
 {k:'snowdropNeckWarmer',g:'acc',n:'스노드롭 니트 넥워머',c:{log:1,snowflake:1}},
 {k:'crescentHairComb',g:'acc',n:'초승달 머리빗',c:{log:1,shell:1}},
 {k:'mushroomHairComb',g:'acc',n:'버섯 머리빗',c:{stone:1}},
 {k:'woodBeeClip',g:'acc',n:'나무 꿀벌 머리핀',c:{log:1,shell:1}},
 {k:'hydrangeaClip',g:'acc',n:'수국 머리핀',c:{stone:1,petal:1}},
 {k:'fullCurlyHair',g:'hs',n:'풍성한 곱슬머리',c:{}},
 {k:'bangsHighPony',g:'hs',n:'앞머리 있는 높은 포니테일',c:{}},
 {k:'bangsTopknot',g:'hs',n:'앞머리 있는 똥머리',c:{}},
 {k:'bluntBob',g:'hs',n:'앞머리 있는 턱선 칼단발',c:{}},
 {k:'longStraight',g:'hs',n:'앞머리 있는 긴 생머리',c:{}},
 {k:'lowBun',g:'hs',n:'로우번',c:{}},
 {k:'wavyBob',g:'hs',n:'짧은 곱슬 앞머리 웨이브 단발',c:{}},
 {k:'singleBraid',g:'hs',n:'한갈래 땋은 머리',c:{}},
 {k:'twinBraids',g:'hs',n:'양갈래 땋은 머리',c:{}},
 {k:'bangsHighBuns',g:'hs',n:'앞머리 있는 높은 만두머리',c:{}},
 {k:'bangsTwin',g:'hs',n:'앞머리 있는 양갈래',c:{}},
 {k:'shortSideWave',g:'hs',n:'짧은 옆가르마 웨이브',c:{}},
 {k:'longWave',g:'hs',n:'긴 웨이브',c:{}},
 {k:'ladybugClip',g:'acc',n:'무당벌레 머리핀',c:{stone:1}},
 {k:'squirrelMailBag',g:'acc',n:'다람쥐 우편 가방',c:{log:2}},
 {k:'feltMothBrooch',g:'acc',n:'펠트 나방 브로치',c:{log:1}},
 {k:'shellWhistle',g:'acc',n:'조개 호루라기',c:{stone:1}},
 {k:'strawberryQuiltHat',g:'hat',n:'딸기 누빔 모자',c:{log:1,petal:2}},
 {k:'hareKnitBeret',g:'hat',n:'토끼 자수 베레모',c:{log:2}},
 {k:'oatmealAviator',g:'hat',n:'오트밀 비행모',c:{log:2}},
 {k:'cloverVisor',g:'hat',n:'클로버 선바이저',c:{log:1,leafG:1}},
 {k:'cloudWateringCan',g:'hand',n:'구름 물뿌리개',c:{stone:1,shell:1}},
 {k:'duckWateringCan',g:'hand',n:'오리 물뿌리개',c:{stone:1}},
 {k:'cinnamonSlippers',g:'shoes',n:'시나몬롤 펠트 실내화',c:{log:1,petal:1}},
 {k:'suedeHikingBoots',g:'shoes',n:'스웨이드 등산화',c:{log:2}},
 {k:'swallowTambourine',g:'hand',n:'제비 탬버린',c:{log:1},e:{Cu:1}},
 {k:'amberLeafLens',g:'hand',n:'호박빛 잎사귀 돋보기',c:{log:1},e:{Si:1}},
 {k:'mapleCoinPurse',g:'hand',n:'단풍잎 동전지갑',c:{log:1,maple:1}},
 {k:'birdingBinoculars',g:'hand',n:'탐조 쌍안경',c:{log:1},e:{Si:1}},
 {k:'fieldCamera',g:'hand',n:'작은 탐험 카메라',c:{log:1},e:{Si:1}},
 {k:'mountainCampMug',g:'hand',n:'산 그림 캠핑 머그',c:{log:1},e:{Fe:1}},
 {k:'chamomileWristPouch',g:'hand',n:'캐모마일 손목 파우치',c:{log:1,petal:1}},
 {k:'cloudHandMirror',g:'hand',n:'구름 손거울',c:{log:1},e:{Si:1}},
 {k:'acornTeaFlask',g:'hand',n:'도토리 찻병',c:{log:1,stone:1}},
 {k:'smallBugNet',g:'hand',n:'작은 곤충 채집망',c:{log:1,leafG:1}},
 {k:'mapleHandbell',g:'hand',n:'단풍잎 손종',c:{log:1,stone:1}},
 {k:'wristCompass',g:'hand',n:'손목끈 나침반',c:{log:1},e:{Cu:1}},
 {k:'swallowKite',g:'hand',n:'제비 자수 린넨 연',c:{log:2}},
 {k:'starlightMushroomLantern',g:'hand',n:'별빛 버섯 랜턴',c:{log:1,shell:2}},
 {k:'waveOcarina',g:'hand',n:'물결 오카리나',c:{shell:2}},
 {k:'daisyTrowel',g:'hand',n:'데이지 모종삽',c:{log:1,stone:1}},
 {k:'picnicThermos',g:'hand',n:'피크닉 보온병',c:{shell:2,log:1}},
 {k:'morningGloryChime',g:'hand',n:'나팔꽃 풍경',c:{shell:2,petal:1}},
 {k:'birchSpyglass',g:'hand',n:'자작나무 손망원경',c:{log:2,shell:1}},
 {k:'lavenderJournal',g:'hand',n:'라벤더 압화 수첩',c:{log:1,petal:1}},
 {k:'paperPinwheel',g:'hand',n:'종이 바람개비',c:{log:1}},
 {k:'woodHourglass',g:'hand',n:'나무 모래시계',c:{log:1},e:{Si:1}},
 {k:'leafFan',g:'hand',n:'잎사귀 부채',c:{log:1,leafG:1}},
 {k:'bluebirdWhistle',g:'hand',n:'파랑새 호루라기',c:{stone:1}},
 {k:'forageBasket',g:'hand',n:'채집 바구니',c:{log:2}},
 {k:'fernNotebook',g:'hand',n:'고사리 수첩',c:{log:1}},
 {k:'fireflyLantern',g:'hand',n:'반딧불 랜턴',c:{log:1,stone:1},e:{Si:1}},
 {k:'mushPurse',g:'hand',n:'버섯 동전지갑',c:{log:1}},
 {k:'cloudBag',g:'acc',n:'구름 숄더백',c:{log:2}},
 {k:'acornBag',g:'acc',n:'도토리 크로스백',c:{log:2}},
 {k:'berryClip',g:'acc',n:'딸기 머리핀',c:{stone:1}},
 {k:'shellClip',g:'acc',n:'조개 머리핀',c:{stone:1}},
 {k:'ginkgoPin',g:'acc',n:'은행잎 브로치',c:{log:1,stone:1}},
 {k:'couple',g:'fit',n:'커플 하트 티 (같은 옷 입고 방문하면 💕)',c:{log:2},e:{Li:1}},
 {k:'walnutBeltPouch',g:'acc',n:'호두껍질 허리 파우치',c:{log:2}},
 {k:'kingfisherBrooch',g:'acc',n:'물총새 깃털 브로치',c:{shell:1,petal:1}},
 {k:'dandelionPendant',g:'acc',n:'민들레 홀씨 목걸이',c:{shell:1,petal:1}},
 {k:'bluebellCrossbody',g:'acc',n:'초롱꽃 크로스백',c:{log:2,petal:1}},
 {k:'rainPouch',g:'acc',n:'빗방울 파우치',c:{log:2}},
 {k:'panelUmbrella',g:'hand',n:'크림 배색 우산 (비·눈 오면 펼침)',c:{log:2},e:{C:1}},
 {k:'umbrella',g:'hand',n:'연잎 우산 (비·눈 오면 펼침)',c:{log:2},e:{C:1}},{k:'parasol',g:'hand',n:'레이스 양산',s:'summer',c:{leafG:2,shell:1}},{k:'cane',g:'hand',n:'나무 지팡이',c:{log:2}},
 {k:'wand',g:'hand',n:'마법 지팡이',c:{log:1},e:{Li:1,Cu:1}},{k:'starWand',g:'hand',n:'별 지팡이',c:{stone:1},e:{Na:1},u:()=>Object.keys(S.stars||{}).length>=10,uh:'별 10개 관측'},{k:'balloon',g:'hand',n:'수소 풍선',c:{log:1},e:{H:2}});
Object.assign(SEW_FIT,{uniform:{base:'hoodie',top:'#304a4a',pt:'#304a4a'},lavaJacket:{base:'hoodie',top:'#484141',pt:'#534940'},elemT:{base:'hoodie',top:'#eddbbc',pt:'#67758b'},dropT:{base:'hoodie',top:'#f1e6cf',pt:'#8298ae'},sailor:{base:'hoodie',top:'#f2e4cc',pt:'#646878'},digVest:{base:'overall',top:'#c8a060',pt:'#7a5a3a'},starPJ:{base:'hoodie',top:'#2a3a7a',pt:'#ffe070'},
 diveSuit:{base:'hoodie',top:'#275052',pt:'#275052'},shorts:{base:'hoodie',top:'#f4ede0',pt:'#b77d37'},check:{base:'hoodie',top:'#d84a4a',pt:'#3a3a4a'},zipup:{base:'hoodie',top:'#7a8a9a',pt:'#3a3a4a',hood:1},raincoat:{base:'hoodie',top:'#ffd030',pt:'#ffd030',hood:1},couple:{base:'hoodie',top:'#f0dfbf',pt:'#836968'}});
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
SYN.push({id:'orca',n:'범고래',cat:'animal',base:['C6H12O6',6],el:['Fe','O'],
  h:'검은 등과 흰 배, 눈 뒤에 흰 무늬가 있는 바다 포유류',water:1});
SYN.forEach(i=>{ITEMS[i.id]=Object.assign({},ITEMS[i.id]||{},{n:i.n,cat:i.cat,base:i.base,el:i.el,h:i.h,col:i.col,water:i.water,fos:i.fos,syn:1,v:Math.max(1,(i.base?i.base[1]:1)+i.el.length+(i.fos?2:0)),d:i.h});});
/* 12-09 사용자 목록 수정: 빠진 아이템은 합성·도감에서만 빼고, 이미 가진/놓은 것은 그대로 보이게 ITEMS에는 남김 */
const SYN_DROP=['sunflower','moss','seaweed','corn','kelp','laver','sealettuce','agar','sargassum','hijiki','eelgrass','codium','mangrove','rabbit','cat','fish','turtle','cow','deer','penguin','bear','octopus','crab','seahorse','squid','shrimp'];
for(let i=SYN.length-1;i>=0;i--)if(SYN_DROP.includes(SYN[i].id)||SYN[i].cat==='paleo')SYN.splice(i,1);
/* 지질시대 탭은 화석 도감으로 씀 (renderDex) */
/* 사는 곳: 바다 · 바닷가 · 강/호수 · 연잎(개구리) */
const HAB={shark:'sea',whale:'sea',dolphin:'sea',orca:'sea',ray:'sea',jelly:'sea',clownfish:'sea',seal:'sea',c_pink:'sea',c_purple:'sea',c_orange:'sea',c_yellow:'sea',c_blue:'sea',clam:'shore',urchin:'shore',starfish:'shore',duck:'fresh',frog:'frog',lilypad:'fresh',lotus:'fresh',cattail:'fresh',duckweed:'fresh',waterlily:'fresh'};
const HAB_N={sea:'🌊 바다',shore:'🏖 바닷가',fresh:'🏞 강·호수',frog:'🪷 연잎이나 호수·늪'};
const HAB_TIP={sea:'행성의 바다 위를 눌러 보세요',shore:'바다와 맞닿은 낮은 가장자리에 놓아요',fresh:'삽으로 땅을 파서 물을 채우면 호수가 돼요 (바다에는 못 살아요)',frog:'연잎·수련 위, 또는 땅을 파서 만든 호수에 놓아요'};
const LILY=['lilypad','waterlily'];
const WLIFT={dolphin:-.9,orca:-.87,c_pink:-1.2,c_purple:-1.2,c_orange:-1.2,c_yellow:-1.2,c_blue:-1.2,frog:.12};
const CSPD={shark:3.2,whale:1.1,dolphin:3,orca:2.65,ray:1.3,jelly:.35,clownfish:1.5,seal:1.7,duck:.9,frog:1.5,clam:.12,urchin:.08,starfish:.15,butterfly:2,horse:1.8};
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
R.outputColorSpace=THREE.LinearSRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.setPixelRatio(1);
let PX=2,VW=1,VH=1;
const rt=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthTexture:new THREE.DepthTexture(4,4)});
/* 뒤처리: 깊이 외곽선 → 높이 안개 → 갓레이 → 색온도 → 4×4 디더링으로 색 단계 줄이기 (도트 그림 느낌) */
const post=new THREE.ShaderMaterial({uniforms:{tC:{value:rt.texture},tD:{value:rt.depthTexture},px:{value:new THREE.Vector2()},cn:{value:1},cf:{value:100},
    uIP:{value:new THREE.Matrix4()},uCW:{value:new THREE.Matrix4()},uPR:{value:0},uFBU:{value:new THREE.Vector3(0,1,0)},uFBD:{value:0},uH0:{value:0},uHF:{value:0},uHS:{value:3},uHC:{value:new THREE.Color(1,1,1)},
    uGR:{value:0},uSun:{value:new THREE.Vector2(.5,1.2)},uSunC:{value:new THREE.Color(1,.9,.7)},uTint:{value:new THREE.Vector3(1,1,1)},uDC:{value:1},uLV:{value:256},uSat:{value:1.3}},
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`#include <packing>
    uniform sampler2D tC,tD;uniform vec2 px,uSun;uniform vec3 uFBU;uniform float uFBD;uniform float cn,cf,uPR,uH0,uHF,uHS,uGR,uDC,uLV,uSat;uniform mat4 uIP,uCW;uniform vec3 uHC,uSunC,uTint;varying vec2 vU;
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
      /* 12-10: 색을 더 진하고 선명하게 (uSat 1=예전) */
      {float lm=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(lm),c.rgb,uSat);}
      /* 12-10: 점무늬(디더링)·색 단계 끊기를 껐어요 (어지럽다는 의견) · 되살리려면 uLV<64로 */
      if(uLV<64.){float b=B4(floor(gl_FragCoord.xy/uDC))-.5;c.rgb=floor(clamp(c.rgb,0.,1.)*uLV+.5+b*.9)/uLV;}
      gl_FragColor=vec4(clamp(c.rgb,0.,1.),1.);}`,depthTest:false,depthWrite:false});
const pScene=new THREE.Scene(),pCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);{const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),post);q.frustumCulled=false;pScene.add(q);}
function resize(){const w=innerWidth,h=innerHeight;const dpr=Math.min(devicePixelRatio||1,2);/* 12-10: 휴대폰 화면 밀도만큼 더 촘촘히 그려 큰 네모 점이 덜 보이게 */PX=S&&S.cfg?({high:1/dpr,mid:1/Math.min(dpr,1.5),low:2})[GQ()]:1;VW=Math.ceil(w/PX);VH=Math.ceil(h/PX);R.setSize(VW,VH,false);rt.setSize(VW,VH);post.uniforms.px.value.set(1/VW,1/VH);post.uniforms.uDC.value=w>760?2:1;
  Object.values(SC).forEach(s=>{if(s.cam){s.cam.aspect=w/h;s.cam.updateProjectionMatrix();}});}
const tex=c=>{const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.colorSpace=THREE.NoColorSpace;return t;};
/* PBR 재질: 거칠기·금속성으로 빛을 받음 (명암은 뒤처리 디더링이 도트처럼 끊어 줌) */
/* 12-11 별자리 잠옷 자수 무늬 (망원경 별 도감 키와 같음) · p=별 자리(0~1, 위가 1) · e=이은 선 · big=밝은 별 */
const PJ_SIGNS={
  dipper:{p:[[0,.62],[.17,.66],[.32,.58],[.47,.55],[.55,.15],[.86,.05],[.97,.42]],e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]},
  cassio:{p:[[0,.85],[.25,.2],[.5,.62],[.75,.08],[1,.72]],e:[[0,1],[1,2],[2,3],[3,4]]},
  polaris:{p:[[.5,.55],[.18,.15],[.85,.9],[.12,.85],[.9,.18]],e:[],big:0,r:.012},
  orion:{p:[[.22,.95],[.8,1],[.38,.52],[.5,.49],[.62,.46],[.16,.02],[.86,.06]],e:[[0,2],[1,4],[2,3],[3,4],[2,5],[4,6]],big:0},
  gemini:{p:[[.22,1],[.27,.58],[.33,.12],[.62,.95],[.68,.55],[.75,.1]],e:[[0,1],[1,2],[3,4],[4,5],[0,3]],big:0},
  leo:{p:[[.12,.95],[.04,.68],[.18,.46],[.32,.4],[.7,.48],[.97,.3],[.66,.1]],e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]],big:3},
  virgo:{p:[[.05,.72],[.32,.62],[.5,.36],[.72,.52],[.97,.62],[.56,.02]],e:[[0,1],[1,2],[2,3],[3,4],[2,5]],big:5},
  cygnus:{p:[[.5,1],[.5,.6],[.5,.08],[.08,.72],[.92,.5]],e:[[0,1],[1,2],[3,1],[1,4]],big:0},
  lyra:{p:[[.5,1],[.36,.62],[.6,.58],[.42,.12],[.68,.08]],e:[[0,1],[0,2],[1,2],[1,3],[3,4],[4,2]],big:0},
  scorpius:{p:[[.05,.9],[.18,.72],[.33,.6],[.44,.44],[.5,.24],[.64,.06],[.84,.1],[.96,.32]],e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]],big:2},
  pegasus:{p:[[.2,.82],[.66,.82],[.66,.34],[.2,.34],[.96,1],[0,.02]],e:[[0,1],[1,2],[2,3],[3,0],[1,4],[3,5]]},
  andro:{p:[[.1,.4],[.3,.48],[.5,.55],[.7,.6],[.9,.66],[.5,.85],[.5,.25]],e:[[0,1],[1,2],[2,3],[3,4]],big:2,r:.011},
  arche:{p:[[.5,.5],...[0,1,2,3,4,5,6,7,8].map(i=>[.5+Math.cos(i*.698)*.42,.5+Math.sin(i*.698)*.46])],e:[[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,1]],big:0,r:.011},
  tenth:{p:[[.5,.5],[.15,.85],[.85,.15]],e:[],big:0,r:.013}};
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
const vmesh=(G,cast=true)=>{
  const m=new THREE.Mesh(G.userData.smooth?G:fixWinding(G),VM);
  m.castShadow=cast;m.receiveShadow=true;
  if(G.userData.mailboxFlag){
    const flag=vmesh(mailboxFlagGeometry,cast);
    flag.position.set(.69,2.80,.05);
    flag.rotation.x=-Math.PI/2;
    m.userData.mailboxFlag=flag;
    m.add(flag);
  }
  const aquariumDesign=G.userData.aquariumDesign;
  if(aquariumDesign!=null)for(const [geometry,material] of aquariumGlass[aquariumDesign]){
    m.add(new THREE.Mesh(geometry,material));
  }
  const candleFinish=G.userData.candleFinish;
  if(candleFinish!=null)m.add(new THREE.Mesh(candleShellGeometry,candleShellMaterials[candleFinish]));
  if(G.userData.iceLamp)m.add(new THREE.Mesh(iceLampCrystals,iceLampCrystalMaterial));
  if(G.userData.acornLamp)m.add(new THREE.Mesh(acornLampGlowGeometry,acornLampGlowMaterial));
  if(G.userData.bugBoxGlass)m.add(new THREE.Mesh(bugBoxGlassGeometry,bugBoxGlassMaterial));
  if(G.userData.labGlazing)m.add(new THREE.Mesh(labGlazingGeometry,labGlazingMaterial));
  return m;
};
const aquariumGlass=[];
const aquariumGlassMaterial=new THREE.MeshStandardMaterial({
  color:'#b2e4e7',transparent:true,opacity:.19,depthWrite:false,roughness:.18
});
const aquariumWaterMaterial=new THREE.MeshStandardMaterial({
  color:'#69c9cd',transparent:true,opacity:.34,depthWrite:false,roughness:.28
});
let candleShellGeometry;
const candleShellMaterials=['#f29a36','#a4af76','#bca4cf'].map(color=>new THREE.MeshStandardMaterial({
  color,transparent:true,opacity:.52,roughness:.19,depthWrite:false,side:THREE.DoubleSide
}));
let iceLampCrystals;
const iceLampCrystalMaterial=new THREE.MeshStandardMaterial({
  color:'#d8edff',transparent:true,opacity:.65,depthWrite:false,roughness:.22,flatShading:true
});
let acornLampGlowGeometry;
const acornLampGlowMaterial=new THREE.MeshStandardMaterial({
  color:'#f5aa37',emissive:'#ffaf3f',emissiveIntensity:.43,roughness:.24
});
let bugBoxGlassGeometry;
const bugBoxGlassMaterial=new THREE.MeshStandardMaterial({
  color:'#ecf7f7',transparent:true,opacity:.14,depthWrite:false,roughness:.16,side:THREE.DoubleSide
});
let labGlazingGeometry;
const labGlazingMaterial=new THREE.MeshStandardMaterial({
  color:'#88d5cc',transparent:true,opacity:.43,depthWrite:false,
  side:THREE.DoubleSide,roughness:.35
});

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

/* Trunk with a flared foot and a gradually tapered upper section. */
function taperedTreeTrunk(height,base,tip,bend=0){
  const profile=[[0,0],[base,0],[base*.86,height*.065],[base*.72,height*.23],
    [lerp(base,tip,.62),height*.58],[tip,height],[0,height]]
    .map(([radius,y])=>new THREE.Vector2(radius,y));
  const trunk=new THREE.LatheGeometry(profile,9);
  const {position,normal}=trunk.attributes,woodNormal=new THREE.Vector3();
  for(let i=0;i<position.count;i++){
    const angle=position.getY(i)/height*Math.PI*1.25;
    position.setX(i,position.getX(i)+bend*Math.sin(angle));
    woodNormal.fromBufferAttribute(normal,i);
    woodNormal.y-=woodNormal.x*bend*Math.PI*1.25/height*Math.cos(angle);
    woodNormal.normalize();
    normal.setXYZ(i,woodNormal.x,woodNormal.y,woodNormal.z);
  }
  return trunk;
}

/* Blend three foliage tones on the assembled mesh. */
function paintTreeFoliage(g,start,palette,normalAt,toneAt,blend){
  const tones=palette.map(col3),normal=new THREE.Vector3(),soft=new THREE.Vector3();
  for(let i=start;i<g.P.length;i+=3){
    const [x,y,z]=[g.P[i],g.P[i+1],g.P[i+2]];
    normal.set(g.N[i],g.N[i+1],g.N[i+2]);
    normalAt(soft,x,y,z,normal).normalize();
    normal.lerp(soft,blend).normalize();
    g.N[i]=normal.x;g.N[i+1]=normal.y;g.N[i+2]=normal.z;
    const wash=1+Math.sin(x*1.8+y*.7+Math.sin(z*1.3))*.024;
    const color=foliageColor(tones,toneAt(y,normal.y));
    for(let c=0;c<3;c++)g.C[i+c]=color[c]*wash;
  }
}

function foliageColor([light,mid,dark],tone){
  const level=clamp(tone,0,1)*2;
  const from=level<1?dark:mid,to=level<1?mid:light;
  const mix=level<1?level:level-1;
  return from.map((channel,i)=>lerp(channel,to[i],mix));
}

/* A folded leaf with both windings for the existing front-sided wind material. */
function addFoliageLeaf(g,base,tip,side,normal,width,fold,color,tint){
  const middle=base.clone().lerp(tip,.46);
  const vertices=[base,middle.clone().addScaledVector(side,width),tip,
    middle.clone().addScaledVector(side,-width),middle.addScaledVector(normal,fold)];
  const shades=[.87,.97,1.08,.94,1.03];
  // Both sides borrow the outward canopy normal to keep the fill light soft.
  for(const i of [0,1,4,1,2,4,2,3,4,3,0,4,4,1,0,4,2,1,4,3,2,4,0,3]){
    const p=vertices[i];
    g.P.push(p.x,p.y,p.z);
    g.N.push(normal.x,normal.y,normal.z);
    for(const channel of color)g.C.push(channel*tint*shades[i]);
  }
}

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
const TREE_PAL=(sv,bv)=>sv==='spring'?(bv%3===0?['#ffe1ea','#f6a1c3','#bd5e91']:['#d6ed8c','#91cb59','#398958']):sv==='autumn'?[['#ffd36d','#ed9b3d','#b85528'],['#ffa269','#df5d45','#953847'],['#ffe689','#e6bb44','#aa7025']][bv%3]:sv==='winter'?['#fffaf4','#d9eaf5','#487c78']:['#d4e67c','#80bc53','#30784e'];
const GRASS_PAL=sv=>sv==='spring'?['#6cbc4e','#a8dc6c']:sv==='autumn'?['#a89a46','#cdbb62']:sv==='winter'?['#dce5ed','#eef2f7']:['#5eae48','#9ad262'];
const GROUND_PAL={spring:['#7cd05a','#64b84a'],summer:['#6cc04f','#58ae4a'],autumn:['#b8a850','#9a8a3a'],winter:['#e6ecf2','#d0dae4']};
const seasonVar=t=>['tree','pine','grass'].includes(t)?(SIDX()+1)*100:0;
const HOUSE_SHAPES=['기본 집','삼각 지붕집','ㄱ자 집','둥근 집'];
const HOUSE_ROOFS=[['벽돌색','#bd634c'],['세이지','#78844e'],['푸른색','#536d89'],['황토색','#ba7846']];
const STREETLAMP_COLORS=[['기본 차콜','#494548'],['흰색','#edecea'],['짙은 초록','#444e3f'],['청회색','#536675']];
const SIGNPOST_SHAPES=['기본 양방향형','한 방향형'];
const signpostShape=variant=>variant===61?1:0;
const MAILBOX_SHAPES=['기본 둥근 지붕형','낮은 사각형','작은 집형','세로 타원형'];
const mailboxShape=variant=>Number.isInteger(variant)&&variant>=60&&variant<=63?variant-60:0;
let mailboxFlagGeometry;
const SWING_COLORS=[['기본 원목색','#c58a4b'],['흰색','#eee8de'],['월넛','#845332'],['세이지','#89936e']];
const WELL_COLORS=[['기본 원목색','#bd8148'],['아이보리','#e9d7b6'],['월넛','#795034']];
const BENCH_COLORS=[['기본 원목색','#c58a4b'],['흰색','#eee8de'],['월넛','#845332'],['세이지','#89936e']];
const BIRDHOUSE_COLORS=[['기본 빨간색','#e5483d'],['세이지','#78844e'],['푸른색','#536d89'],['황토색','#ba7846']];
const outdoorColorFinish=variant=>Number.isInteger(variant)&&variant>=60&&variant<=63?variant-60:0;
const ARCH_FLOWERS=[['크림 · 연분홍','#f5dfb0','#eeb2ac'],['연보라 · 아이보리','#c1a7d4','#f5e5c7'],['하늘색 · 연노랑','#a6cbe1','#f3da94']];
const ARCH_FRAMES=[['기본 원목색','#ca9355'],['흰색','#ede9e1'],['월넛','#815535']];
function flowerArchAppearance(variant){
  const index=Number.isInteger(variant)&&variant>=60&&variant<=68?variant-60:0;
  return {flower:Math.floor(index/3),color:index%3};
}
const FENCE_SHAPES=['기본 둥근 살대','가로대','마름모 격자','아치'];
const FENCE_COLORS=[['기본 원목색','#c68c50'],['아이보리','#e7d5b2'],['월넛','#885635'],['세이지','#899669']];
function fenceAppearance(variant){
  const index=Number.isInteger(variant)&&variant>=60&&variant<=75?variant-60:0;
  return {shape:Math.floor(index/4),color:index%4};
}
function houseAppearance(variant){
  const offset=Number(variant)-20;
  return Number.isInteger(offset)&&offset>=0&&offset<HOUSE_SHAPES.length*HOUSE_ROOFS.length
    ? {shape:Math.floor(offset/HOUSE_ROOFS.length),roof:offset%HOUSE_ROOFS.length}
    : {shape:0,roof:0};
}
const SHOP_PALETTES=[
  ['기본 하늘색','#83bdd2','#bd6048'],
  ['세이지·올리브','#a4b68e','#636b44'],
  ['장밋빛·자두색','#c68b89','#88495e'],
  ['버터색·밤색','#ebc678','#895a42']
];
const STORE_PALETTES=[
  ['기본 꿀빛·올리브','#bd8546','#676944'],
  ['크림·청회색','#e6d4b1','#566d80'],
  ['호두·벽돌색','#936039','#a95039']
];
const WORKBENCH_PALETTES=[
  ['기본 호두·꿀빛','#9d5533','#c38b4f','#65734e'],
  ['아이보리·청회색','#986035','#e5d4b2','#586e81'],
  ['세이지·흑연색','#65402e','#899265','#4d4d47']
];
const buildingPalettes={shop:SHOP_PALETTES,store:STORE_PALETTES,wb:WORKBENCH_PALETTES};
function model(t,variant=0){const key=t+variant;if(MODELS[key])return MODELS[key];const g=new Geo(),sv=variant>=100?SEASONS[Math.floor(variant/100)-1]:null;variant=variant%100;const H=(a,b)=>hash(a,b,variant*31+7);
  // Outdoor construction details share the existing vertex-colour mesh.
  function painted(part,color,p,r,s,shadow=Infinity){
    const start=g.C.length;
    g.add(part,color,{p,r,s,j:.09});
    for(let i=start;i<g.C.length;i+=3){
      const y=g.P[i+1],up=Math.max(0,g.N[i+1]);
      const tone=(.85+.15*clamp(y/.85,0,1))*(1-.13*clamp((y-shadow)/.65,0,1));
      g.C[i]*=tone*(1+.09*up);
      g.C[i+1]*=tone*(1+.055*up);
      g.C[i+2]*=tone*(1+.025*up);
    }
  }
  function trim(w,h,d,edge,color,p,r,shadow){
    const b=Math.min(edge,w*.24,h*.24,d*.24);
    const x=w/2-b,y=h/2-b;
    const shape=new THREE.Shape();
    shape.moveTo(-x,-y);shape.lineTo(x,-y);shape.lineTo(x,y);shape.lineTo(-x,y);shape.closePath();
    const form=new THREE.ExtrudeGeometry(shape,{
      depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:1
    });
    painted(form.translate(0,0,-d/2+b),color,p,r,undefined,shadow);
  }
  function plinth(w,d,color){
    trim(w,.5,d,.1,color,[0,.25,0]);
  }
  function siding(w,d,h,color,vertical=false){
    trim(w,h,d,.16,shade(color,-16),[0,h/2,0]);
    for(let face=0;face<4;face++){
      const yaw=face*Math.PI/2,side=face%2===1;
      const span=side?d:w,depth=side?w/2:d/2;
      // Close-set planks sit over a darker backing visible through the joints.
      const count=vertical?Math.ceil(span/.85):Math.ceil(h/.67);
      const step=(vertical?span:h)/count;
      for(let i=0;i<count;i++){
        const u=vertical?(i+.5)*step-span/2:0;
        const y=vertical?h/2:(i+.5)*step;
        const offset=depth-.005;
        trim(vertical?step-.045:span-.16,vertical?h-.19:step-.035,.15,.035,
          shade(color,Math.round((H(i,face+31)-.5)*17)),
          [Math.cos(yaw)*u+Math.sin(yaw)*offset,y,Math.cos(yaw)*offset-Math.sin(yaw)*u],
          [0,yaw,vertical?(H(i,face+40)-.5)*.007:0],h-.85);
      }
    }
  }
  function tiledRoof(width,run,rise,y,z,color,yaw=0){
    const angle=Math.atan2(rise,run),length=Math.hypot(run,rise);
    const place=(u,v,height)=>[u*Math.cos(yaw)+v*Math.sin(yaw),height,z+v*Math.cos(yaw)-u*Math.sin(yaw)];
    for(const side of [-1,1]){
      const turn=yaw+(side<0?Math.PI:0),rotation=[angle,turn,0,'YXZ'];
      trim(width,.34,length,.09,shade(color,-19),place(0,side*run/2,y+rise/2),rotation);
      const rows=6,cols=Math.max(4,Math.round(width/1.9)),pitch=width/cols;
      for(let row=0;row<rows;row++){
        const low=Math.max(0,(row-.13)/rows),high=(row+1)/rows;
        const mid=(low+high)/2,stagger=row%2*pitch*.5;
        for(let i=0;i<=cols;i++){
          const a=Math.max(-width/2,-width/2+i*pitch-stagger);
          const b=Math.min(width/2,-width/2+(i+1)*pitch-stagger);
          if(b-a<.05)continue;
          const roll=(H(i,row+47)-.5)*.026;
          painted(BOX(b-a-.035,.17,(high-low)*length),shade(color,Math.round(7*Math.sin(row*1.8)+(H(i,row+52)-.5)*20)),
            place((a+b)/2,side*(run*(1-mid)+.066),y+rise*mid+.18),[angle-.052,turn,roll,'YXZ']);
        }
      }
    }
    trim(width,.27,.52,.1,shade(color,27),place(0,0,y+rise+.18),[0,yaw,0]);
  }
  function gables(w,d,h,rise,color){
    const triangle=new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-d,0,0),new THREE.Vector3(d,0,0),new THREE.Vector3(0,rise,0)
    ]);
    triangle.computeVertexNormals();
    for(const side of [-1,1])painted(triangle.clone(),color,[side*w,h,0],[0,side*Math.PI/2,0]);
  }
  function door(x,y,z,w,h,color,frame){
    trim(w,h,.22,.08,frame,[x,y,z]);
    for(let i=0;i<5;i++){
      const pitch=w*.84/5;
      trim(pitch-.025,h-.28,.13,.032,shade(color,Math.round((H(i,62)-.5)*22)),
        [x+(i-2)*pitch,y,z+.1],[0,0,(H(i,63)-.5)*.008]);
    }
  }
  function windowPane(x,y,z,w,h,frame,glass,round=false){
    const backing=round?CYL(w*.55,w*.55,.22,16):BOX(w+.24,h+.24,.22);
    painted(backing,frame,[x,y,z],round?[Math.PI/2,0,0]:undefined);
    const pane=round?new THREE.CircleGeometry(w/2,16):new THREE.PlaneGeometry(w,h,1,2);
    painted(pane,(px,py)=>py>y?glass:shade(glass,-17),[x,y,z+.115]);
    painted(BOX(.075,h*.96,.035),frame,[x,y,z+.135]);
    painted(BOX(w*.96,.075,.035),frame,[x,y,z+.135]);
    painted(BOX(.065,h*.42,.024),'#eaf8ed',[x-w*.24,y+h*.21,z+.14],[0,0,-.48]);
    trim(w+.42,.16,.36,.055,frame,[x,y-h*.55,z+.045]);
  }
  function chimney(x,top,z,w,height,color){
    trim(w,height,w,.08,color,[x,top-height/2,z]);
    for(let i=1;i<=3;i++){
      painted(BOX(w+.017,.035,w+.017),shade(color,-19),[x,top-i*height/4,z]);
    }
    trim(w*1.17,.24,w*1.17,.055,shade(color,17),[x,top-.12,z]);
    painted(BOX(w*.64,.017,w*.64),shade(color,-40),[x,top+.009,z]);
  }
  function coneTiles(radius,height,bottom,z,color,sides,scale=1){
    // Each frustum overlaps the lower course just enough to catch light at the lip.
    for(let i=0;i<5;i++){
      const lower=radius*(1-i/5),upper=radius*(1-(i+1)/5);
      painted(CYL(upper,lower,height/5+.025,sides),shade(color,i===4?23:Math.round(10*Math.sin(i*2))),
        [0,bottom+(i+.5)*height/5,z],[0,Math.PI/4,0],[1,1,scale]);
    }
  }
  function masonryRing(radius,inner,y,height,count,color,stagger=0){
    // Four surfaces per block, plus the two exposed ends.
    const points=[];
    for(let i=0;i<count;i++){
      points.length=0;
      const start=(i+stagger+.025)*Math.PI*2/count,end=(i+stagger+.975)*Math.PI*2/count;
      const top=y+height+(H(i,71)-.5)*height*.07;
      const corner=(a,r,h)=>[Math.sin(a)*r,h,Math.cos(a)*r];
      const quad=(a,b,c,d)=>points.push(...a,...b,...c,...a,...c,...d);
      for(const [a,b] of [[start,(start+end)/2],[(start+end)/2,end]]){
        const lowerA=corner(a,radius,y),lowerB=corner(b,radius,y);
        const rimA=corner(a,radius,top-.045),rimB=corner(b,radius,top-.045);
        const upperA=corner(a,radius-.055,top),upperB=corner(b,radius-.055,top);
        const innerA=corner(a,inner,top),innerB=corner(b,inner,top);
        quad(lowerA,lowerB,rimB,rimA);
        quad(rimA,rimB,upperB,upperA);
        quad(upperA,upperB,innerB,innerA);
        quad(innerA,innerB,corner(b,inner,y),corner(a,inner,y));
      }
      quad(corner(start,inner,y),corner(start,radius,y),corner(start,radius,top-.045),corner(start,inner,top));
      quad(corner(end,radius,y),corner(end,inner,y),corner(end,inner,top),corner(end,radius,top-.045));
      const part=new THREE.BufferGeometry();
      part.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      part.computeVertexNormals();
      painted(part,shade(color,Math.round((H(i,75+stagger)-.5)*27)));
    }
  }
  function grain(x,y,z,w,h,color,top=false){
    // Tapered strokes stay flush with the wood face.
    const points=[];
    for(let i=0;i<4;i++){
      const u=x+(H(i,82)-.5)*w*.7,v=(i-1.5)*h*.2,len=w*(.12+.22*H(i,83));
      const dot=(a,b)=>top?[a,y,z-b]:[a,y+b,z];
      points.push(...dot(u-len/2,v),...dot(u,v-h*.033),...dot(u+len/2,v+h*.014),...dot(u,v+h*.037));
    }
    const triangles=[];
    for(let i=0;i<points.length;i+=12){
      for(const j of [0,1,2,0,2,3])triangles.push(...points.slice(i+j*3,i+j*3+3));
    }
    const part=new THREE.BufferGeometry();
    part.setAttribute('position',new THREE.Float32BufferAttribute(triangles,3));
    part.computeVertexNormals();
    painted(part,color);
  }
  if(isTile(t)){const c=ITEMS[t].col||planetSoil().c;g.add(BOX(TILE_W,.24,TILE_W),(x,y,z,ny)=>ny>.5?(Math.abs(x)>.86||Math.abs(z)>.86?shade(c,-14):c):shade(c,-30),{p:[0,.12,0]});}
  else if(t==='grass'){
    const [base,tip]=GRASS_PAL(sv),baseRGB=col3(base),tipRGB=col3(tip);
    const turn=H(0,6)*Math.PI*2;
    for(let i=0;i<9;i++){
      const inner=i>=7;
      const a=turn+i*Math.PI*2/7+(H(i,1)-.5)*.5;
      const x=Math.cos(a),z=Math.sin(a);
      const root=.015+H(i,2)*.07;
      const height=(inner?.78+H(i,3)*.12:.48+H(i,3)*.28)*1.3;
      const lean=(inner?.10+H(i,4)*.14:.22+H(i,4)*.25)*1.2;
      const width=.07+H(i,5)*.04;/* 12-10: 멀리서도 보이게 잎을 넓힘 */
      const curl=(H(i,7)-.5)*.18;
      const blade=[];
      for(const [level,taper] of [[0,.65],[.35,1],[.7,.55]]){
        const reach=root+lean*level*level,side=curl*level*level;
        const cx=x*reach-z*side,cz=z*reach+x*side,y=height*level;
        const halfWidth=width*taper,thickness=.012*taper;
        blade.push([cx+z*halfWidth,y,cz-x*halfWidth],
          [cx+x*thickness,y,cz+z*thickness],
          [cx-z*halfWidth,y,cz+x*halfWidth]);
      }
      blade.push([x*(root+lean)-z*curl,height,z*(root+lean)+x*curl]);
      // Join the three folded cross sections and taper the last one to a point.
      g.P.push(...blade[0],...blade[1],...blade[2]);
      for(let edge=0;edge<3;edge++){
        const next=(edge+1)%3;
        for(let ring=0;ring<6;ring+=3){
          const lower=blade[ring+edge],lowerNext=blade[ring+next];
          const upper=blade[ring+3+edge],upperNext=blade[ring+3+next];
          g.P.push(...lower,...upper,...lowerNext,...lowerNext,...upper,...upperNext);
        }
        g.P.push(...blade[6+edge],...blade[9],...blade[6+next]);
      }
    }
    for(let i=0;i<g.P.length;i+=3){
      const tint=clamp(g.P[i+1]/1.,0,1);
      for(let c=0;c<3;c++)g.C[i+c]=lerp(baseRGB[c],tipRGB[c],tint);
      // The instance rotation aligns grass normals with the planet's local up.
      g.N[i]=0;g.N[i+1]=1;g.N[i+2]=0;
    }
  }
  else if(t==='sprout'){g.add(CYL(.05,.06,.55,6),'#4c9a3a',{p:[0,.27,0]});g.add(SPH(.2,10,6),'#7bd14f',{p:[-.17,.6,0],s:[1,.35,.6],r:[0,0,.5]});g.add(SPH(.2,10,6),'#6ac04a',{p:[.17,.62,0],s:[1,.35,.6],r:[0,0,-.5]});}
  else if((t||'').startsWith('fl_')){const pc=variant>=10&&FCOL[variant-10]?FCOL[variant-10].c:'#ff7aa8';flModel(g,t,pc);}
  else if(t==='flower'){const pc=variant>=10&&FCOL[variant-10]?FCOL[variant-10].c:['#ff7aa8','#ffd84a','#b49cff','#ff8a3d'][variant%4];g.add(CYL(.035,.045,.8,6),'#3f8f3a',{p:[0,.4,0]});g.add(SPH(.15,8,6),'#5fb847',{p:[.12,.25,0],s:[1,.3,.5],r:[0,0,-.4]});
    g.add(SPH(.1,10,8),'#ffe08a',{p:[0,.86,0],s:[1,.7,1]});for(let i=0;i<5;i++){const a=i/5*6.28;g.add(SPH(.13,10,6),pc,{p:[Math.cos(a)*.16,.84,Math.sin(a)*.16],s:[1,.45,.75],r:[0,-a,0]});}}
  else if(t==='rock'){const rc=(x,y,z,ny)=>ny>.6?'#a29d96':y<.3?'#6f6a66':'#8a8580';g.add(blob(1.55,3,.18,variant*3+1,.68),rc,{p:[0,.8,0],j:.1});g.add(blob(.8,2,.2,variant*3+5,.75),rc,{p:[1.45,.4,1],j:.1});}
  else if(t==='tree'){
    g.add(taperedTreeTrunk(9.35,1.38,.37,.55),'#a3693e',{j:.06});
    g.add(CYL(.17,.43,4.35,7),'#996039',{p:[1.48,7.85,.26],r:[.2,0,-.75]});
    g.add(CYL(.14,.35,4,7),'#996039',{p:[-.65,8.05,-.45],r:[-.32,0,.65]});
    g.add(CYL(.12,.29,3.4,7),'#996039',{p:[.18,8.45,1.02],r:[.65,0,.08]});

    // Push overlapping lobes out of a continuous crown shell.
    const crownY=10.85,lobes=[];
    for(let i=0;i<20;i++){/* 12-10: 잎 더 풍성하게 */
      const angle=i*2.39996+variant*.8+(H(i,5)-.5)*.8;
      const y=-.55+1.5*(i+H(i,6))/20,span=Math.sqrt(1-y*y);
      lobes.push([Math.cos(angle)*span,y,Math.sin(angle)*span,.18+H(i,7)*.2]);
    }
    const crown=new THREE.IcosahedronGeometry(1,5),points=crown.attributes.position;
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
      let bulge=0;
      for(const [lx,ly,lz,strength] of lobes){
        const weight=clamp((x*lx+y*ly+z*lz-.78)/.22,0,1);
        bulge=Math.max(bulge,strength*weight*weight*(3-2*weight));
      }
      const ripple=(vnoise(x*5+variant,y*5,z*5)-.5)*.12;
      const radius=.94+bulge+ripple;
      points.setXYZ(i,5.9*x*radius,y*radius*(y<0?3.9:5.4),5.7*z*radius);/* 12-10: 위아래로 더 풍성하게 */
    }
    const foliageStart=g.P.length;
    g.add(smoothN(crown),'#ffffff',{p:[0,crownY,0],j:0});
    const palette=TREE_PAL(sv,variant),tones=palette.map(col3);
    const crownTone=(y,ny)=>.73*(y-6.8)/10.2+.27*(ny*.5+.5);
    paintTreeFoliage(g,foliageStart,palette,(out,x,y,z)=>out.set(x,y-crownY,z),crownTone,.72);
    for(let i=foliageStart;i<g.P.length;i+=3){
      const x=g.P[i],y=g.P[i+1],z=g.P[i+2];
      const cluster=vnoise(x*1.65+variant,y*1.65,z*1.65);
      const gap=1-clamp((cluster-.27)/.34,0,1);
      const tint=(.94+.12*vnoise(x*.78+variant,y*.78,z*.78))*(1-.19*gap*gap);
      for(let c=0;c<3;c++)g.C[i+c]*=tint;
    }

    const fruit=planetFruit().c,ray=new THREE.Ray(new THREE.Vector3(0,crownY,0));
    const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),hit=new THREE.Vector3();
    const foliageEnd=g.P.length;
    const shellNormal=new THREE.Vector3();
    function crownReach(end){
      let reach=0;
      for(let j=foliageStart;j<end;j+=9){
        a.fromArray(g.P,j);
        b.fromArray(g.P,j+3);
        c.fromArray(g.P,j+6);
        if(ray.intersectTriangle(a,b,c,false,hit)){
          const distance=hit.distanceTo(ray.origin);
          if(distance>reach){
            reach=distance;
            shellNormal.subVectors(b,a).cross(c.sub(a)).normalize();
          }
        }
      }
      return reach;
    }

    // Jitter a spiral of leaf pairs, using the actual lobed shell for their roots.
    const up=new THREE.Vector3(0,1,0),right=new THREE.Vector3(1,0,0),surface=new THREE.Vector3();
    const tangent=new THREE.Vector3(),across=new THREE.Vector3(),along=new THREE.Vector3();
    const side=new THREE.Vector3(),normal=new THREE.Vector3();
    for(let i=0;i<210;i++){
      const y=1-2*(i+H(i,8))/210,span=Math.sqrt(1-y*y);
      const angle=i*2.39996+(H(i,9)-.5)*.18;
      ray.direction.set(Math.cos(angle)*span,y,Math.sin(angle)*span);
      const reach=crownReach(foliageEnd);
      ray.at(reach,surface);
      tangent.crossVectors(Math.abs(shellNormal.y)<.95?up:right,shellNormal).normalize();
      across.crossVectors(shellNormal,tangent);
      normal.subVectors(surface,ray.origin).normalize().lerp(shellNormal,.22).normalize();
      const color=foliageColor(tones,crownTone(surface.y,normal.y));
      for(let j=0;j<2;j++){
        const leaf=i*2+j,turn=(H(i,10)+j*.38)*Math.PI*2;
        along.copy(tangent).multiplyScalar(Math.cos(turn)).addScaledVector(across,Math.sin(turn));
        if(along.y>.15)along.negate();
        side.crossVectors(shellNormal,along).normalize();
        const length=.72+H(leaf,11)*.36;
        const root=surface.clone().addScaledVector(side,(j-.5)*.34)
          .addScaledVector(along,-length*.35).addScaledVector(shellNormal,-.055);
        const tip=root.clone().addScaledVector(along,length).addScaledVector(shellNormal,.2+H(leaf,12)*.15);
        addFoliageLeaf(g,root,tip,side,normal,length*(.28+H(leaf,13)*.09),.09,color,.92+H(leaf,14)*.16);
      }
    }

    const leafEnd=g.P.length;
    for(let i=0;i<7;i++){
      const angle=H(i,1)*Math.PI*2,elevation=-.3+H(i,2)*.8;
      ray.direction.set(Math.cos(angle)*Math.cos(elevation),Math.sin(elevation),Math.sin(angle)*Math.cos(elevation));
      ray.at(crownReach(leafEnd)+.14,hit);
      g.add(SPH(.26,8,6),fruit,{p:hit.toArray()});
    }
  }
  else if(t==='pine'){
    g.add(taperedTreeTrunk(4.5,1,.35),'#a36b42');
    const palette=sv==='winter'?['#fffaf4','#c7e1ec','#326b58']:
      sv==='spring'?['#a7dc89','#559f61','#286644']:
      sv==='autumn'?['#b4cd77','#638d4d','#305f45']:['#a1cd77','#4c9155','#245e44'];
    const tones=palette.map(col3),segments=36,turn=Math.PI*2;
    // The lower skirt flares quickly, then curves inward under the next tier.
    const profile=[[.54,.06,.30],[1,0,1],[.90,.24,.65],[.69,.49,.32],[.38,.75,.10]];
    for(let i=0;i<8;i++){
      const taper=i/7,radius=lerp(3.7,.64,taper),height=lerp(4.45,1.60,taper);
      const base=3.25+i*1.82,rotation=turn*H(i,31),lobes=7+Math.floor(H(i,32)*4);
      const positions=[0,base+.16,0],faces=[];
      const surface=(angle,ring)=>{
        const [reach,rise,droop]=profile[ring];
        const wave=Math.cos((angle-rotation)*lobes+.32*Math.sin(angle*3+rotation));
        const ripple=Math.sin(angle*(lobes+3)+rotation)*.018;
        const spread=radius*reach*(1+droop*(.072*wave+ripple));
        const y=base+height*rise-droop*(1-.63*taper)*(.19+.28*wave);
        return new THREE.Vector3(Math.cos(angle)*spread,y,Math.sin(angle)*spread);
      };
      for(let ring=0;ring<profile.length;ring++){
        for(let j=0;j<segments;j++){
          positions.push(...surface(rotation+j*turn/segments,ring).toArray());
        }
      }
      const tipIndex=positions.length/3;
      positions.push(0,base+height,0);
      for(let j=0;j<segments;j++){
        const next=(j+1)%segments;
        faces.push(0,1+j,1+next);
        for(let ring=0;ring<profile.length-1;ring++){
          const offset=1+ring*segments,a=offset+j,b=offset+next;
          faces.push(a,a+segments,b,b,a+segments,b+segments);
        }
        faces.push(tipIndex-segments+j,tipIndex,tipIndex-segments+next);
      }
      const tier=new THREE.BufferGeometry();
      tier.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      tier.setIndex(faces);
      tier.computeVertexNormals();
      const start=g.P.length;
      g.add(tier,'#ffffff',{j:0});
      paintTreeFoliage(g,start,palette,
        (out,x,y,z,real)=>out.set(x/radius,.55,z/radius).normalize().lerp(real,clamp(-real.y*2,0,1)),
        (y,ny)=>clamp(.26+.34*(y-base)/height+.49*ny,0,1),.48);

      // Stagger the hanging fringe and surface tufts across four rings.
      for(const [ring,density] of [[1,9],[2,8],[3,5],[4,3]]){
        const count=Math.round(4+radius*density);
        for(let j=0;j<count;j++){
          const id=i*240+ring*50+j;
          const angle=rotation+(j+.12+.76*H(id,33))*turn/count;
          const normal=new THREE.Vector3(Math.cos(angle),.56,Math.sin(angle)).normalize();
          const side=new THREE.Vector3(-Math.sin(angle),0,Math.cos(angle));
          const length=(1.10+.48*H(id,34))*(1-.57*taper);
          const root=surface(angle,ring).addScaledVector(normal,.025+length*.035);
          root.y+=length*(ring===1?.28:.14);
          const tip=root.clone().addScaledVector(normal,length*(ring===1?.17:.49))
            .addScaledVector(side,length*(H(id,35)-.5)*.48);
          tip.y-=length*(ring===1?1.03:.91);
          const color=foliageColor(tones,.48+.31*H(id,36)+.028*ring);
          addFoliageLeaf(g,root,tip,side,normal,length*(.09+.063*H(id,37)),
            length*.072,color,.9+.17*H(id,38));
        }
      }
    }
  }
  else if(t==='fence'){
    const {shape,color}=fenceAppearance(variant),wood=FENCE_COLORS[color][1];
    for(const x of [-2.7,2.7]){
      painted(CYL(.28,.30,2.86,16),wood,[x,1.43,0]);
      g.add(SPH(1,16,10),shade(wood,6),{p:[x,2.86,0],s:[.35,.29,.34],j:.035});
    }
    const low=shape===0?.54:.55,high=shape===2?2.35:2.18;
    trim(5.12,.27,.25,.065,wood,[0,low,0]);
    if(shape!==3)trim(5.12,.27,.25,.065,wood,[0,high,0]);
    if(shape===0){
      for(const x of [-1.55,-.52,.52,1.55]){
        trim(.36,1.97,.17,.063,wood,[x,1.54,-.02]);
        g.add(SPH(1,12,8),wood,{p:[x,2.48,-.02],s:[.18,.18,.085]});
      }
    }else if(shape===2){
      const minX=-2.44,maxX=2.44,bottom=low+.08,top=high-.08;
      for(const slope of [-1,1])for(let i=-1;i<=5;i++){
        const origin=(i-2)*.91;
        const from=Math.max(0,slope>0?minX-origin:origin-maxX);
        const to=Math.min(top-bottom,slope>0?maxX-origin:origin-minX);
        if(to<=from)continue;
        const mid=(from+to)/2;
        trim(.21,(to-from)*Math.SQRT2,.095,.025,wood,
          [origin+slope*mid,bottom+mid,slope*.045],[0,0,-slope*Math.PI/4]);
      }
    }else if(shape===3){
      const arch=x=>2.15+.52*(1-(x/2.56)**2);
      const points=Array.from({length:17},(_,i)=>{
        const x=(i-8)*.32;
        return new THREE.Vector3(x,arch(x),0);
      });
      g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,.125,12,false),wood,{j:.035});
      for(const x of [-1.75,-.59,.59,1.75]){
        const tip=arch(x)-.29,length=tip-low;
        painted(CYL(.09,.13,length,14),wood,[x,low+length/2,0]);
        g.add(SPH(1,14,9),wood,{p:[x,tip,0],s:[.15,.23,.15],j:.035});
        painted(CYL(.145,.145,.095,14),wood,[x,tip-.25,0]);
      }
    }
  }
  else if(t==='lamp'){
    const metal=STREETLAMP_COLORS[outdoorColorFinish(variant)][1],bronze='#ad814b';
    const profile=[[0,0],[.68,0],[.73,.07],[.70,.32],[.61,.40],[.56,.48],[.53,.62],
      [.45,.68],[.33,.85],[.23,1.17],[.19,1.50],[0,1.50]];
    g.add(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),28),metal,{j:.045});
    painted(CYL(.123,.157,5.80,16),metal,[0,4.39,0]);
    for(const y of [1.53,7.28])painted(CYL(.198,.198,.14,16),bronze,[0,y,0]);
    const corners=[[-1,-1],[-1,1],[1,-1],[1,1]];
    for(const [x,z] of corners){
      const brace=new THREE.QuadraticBezierCurve3(new THREE.Vector3(x*.09,7.29,z*.09),
        new THREE.Vector3(x*.15,7.77,z*.15),new THREE.Vector3(x*.34,7.94,z*.34));
      g.add(new THREE.TubeGeometry(brace,10,.052,8,false),metal,{j:.024});
      const bar=new THREE.LineCurve3(new THREE.Vector3(x*.38,7.93,z*.38),
        new THREE.Vector3(x*.66,9.31,z*.66));
      g.add(new THREE.TubeGeometry(bar,1,.050,8,false),metal,{j:.02});
      g.add(SPH(.055,10,7),bronze,{p:[x*.405,7.94,z*.405]});
    }
    painted(CYL(.93,.54,1.36,4),(x,y)=>y>9.01?'#ffe7ac':'#ebbd72',[0,8.63,0],[0,Math.PI/4,0]);
    trim(.84,.18,.84,.065,metal,[0,7.94,0]);
    trim(1.46,.14,1.46,.064,metal,[0,9.34,0]);
    const cap=[[0,9.33],[1.04,9.33],[1.04,9.42],[.87,9.49],[.66,9.59],[.45,9.78],[.19,10.04],[0,10.04]];
    g.add(new THREE.LatheGeometry(cap.map(([r,y])=>new THREE.Vector2(r,y)),4),
      metal,{r:[0,Math.PI/4,0],j:.035});
    painted(CYL(.134,.158,.11,12),bronze,[0,10.09,0]);
    g.add(SPH(.105,12,8),bronze,{p:[0,10.21,0],s:[1,1.12,1]});
  }
  else if(t==='mushBig'){const cc=['#e5483d','#c48aff','#ff9ac0','#ffb347'][variant%4];g.add(CYL(.45,.6,2.6,10),'#f4ecd8',{p:[0,1.3,0],j:.04});g.add(SPH(1.7,16,10),(x,y,z,ny)=>ny<-.2?'#f4e0c8':cc,{p:[0,2.7,0],s:[1,.55,1],j:.03});
    for(let i=0;i<6;i++){const a=i*1.05+H(i,1),r=.9+H(i,2)*.4;g.add(SPH(.2,8,6),'#ffffff',{p:[Math.cos(a)*r,3.25-r*.25,Math.sin(a)*r],j:0});}}
  else if(t==='iceRock'){const cc=(x,y,z,ny)=>ny>.4?'#ffffff':'#bfe6ff';[[0,0,0,1.2],[.9,0,.4,.7],[-.7,0,-.5,.6]].forEach(([x,y,z,s2])=>g.add(new THREE.DodecahedronGeometry(1*s2,0),cc,{p:[x,.7*s2,z],s:[1,1.1,1],r:[H(x*9,3),H(z*9,4)*3,0],j:.05}));}
  else if(t==='gearM'){const gc=['#a8adb5','#c89a5a','#8a9098'][variant%3],n=10,R0=1.5;g.add(CYL(R0,R0,.5,24),gc,{p:[0,1.2,0],r:[Math.PI/2,0,.3],j:.03});g.add(CYL(.5,.5,.6,12),shade(gc,-30),{p:[0,1.2,0],r:[Math.PI/2,0,0]});
    for(let i=0;i<n;i++){const a=i/n*6.28;g.add(BOX(.5,.5,.5),gc,{p:[Math.cos(a)*(R0+.2),1.2+Math.sin(a)*(R0+.2),0],r:[0,0,a],j:.03});}g.add(new THREE.DodecahedronGeometry(.9,0),'#6a6a6a',{p:[.4,.2,.4],s:[1.6,.5,1.2],j:.06});}
  else if(t==='scrapM'){[[0,.4,0,1.4,.8,1,'#8a9098'],[.5,1.05,.2,.9,.5,.7,'#c86a3a'],[-.6,.9,-.3,.7,.7,.7,'#6a7a8a']].forEach(([x,y,z,a,b,c,col],i)=>g.add(BOX(a,b,c),col,{p:[x,y,z],r:[H(i,1)*.5,H(i,2)*3,H(i,3)*.4],j:.06}));g.add(CYL(.18,.18,1.8,8),'#b0b8c0',{p:[.2,1.2,-.5],r:[.4,0,1.1]});g.add(SPH(.18,8,6),'#ffd84a',{p:[-.5,1.35,-.3],j:0});}
  else if(t==='lavaRock'){[[0,0,0,1.3],[1,0,.5,.7],[-.8,0,-.4,.8]].forEach(([x,y,z,s2],i)=>{g.add(new THREE.DodecahedronGeometry(1*s2,0),(px,py,pz,ny)=>H(i,Math.floor(px*7+pz*5))>.82?'#ff7a20':'#3a3034',{p:[x,.6*s2,z],s:[1,.85,1],r:[H(i,5),H(i,6)*3,0],j:.04});});}
  else if(t==='crystal'){const cc=(x,y,z,ny)=>ny>.3?'#ffffff':'#d6eeff';[[0,0,0,1.3,0],[.75,0,.5,.9,.35],[-.7,0,.45,.7,-.4],[.1,0,-.7,.6,.2]].forEach(([x,y,z,s,r])=>g.add(new THREE.OctahedronGeometry(.55*s,0),cc,{p:[x,1.3*s,z],s:[1,2.4,1],r:[r*.6,r,r],j:.05}));}
  else if(t==='fountain'){
    painted(CYL(4.37,4.6,.29,24),'#9e958b',[0,.145,0]);
    painted(CYL(4.28,4.37,.66,24),'#877e77',[0,.52,0]);
    masonryRing(4.48,4.1,.24,.37,12,'#a8a298');
    masonryRing(4.42,4.03,.61,.34,12,'#b1aaa0',.5);
    masonryRing(4.43,3.74,.95,.38,12,'#c2bcb2');
    painted(CYL(3.99,3.99,.09,20),(x,y,z)=>Math.hypot(x,z)>3?'#64bce5':'#3d91c7',[0,1.235,0]);
    painted(CYL(.5,.65,3,10),'#c8c2b8',[0,2.6,0]);
    painted(CYL(.69,.57,.19,12),'#d8d0c2',[0,3.91,0]);
    painted(CYL(1.58,1.1,.42,12),'#a8a298',[0,4.25,0]);
    masonryRing(1.7,1.4,4.42,.15,8,'#ccc4b8');
    painted(CYL(1.46,1.46,.06,12),'#8fd8ff',[0,4.51,0]);
    painted(SPH(.35,8,6),'#c8f0ff',[0,5.1,0],undefined,[1,1.6,1]);
  }
  else if(t==='house'){
    const {shape,roof}=houseAppearance(variant);
    const color=HOUSE_ROOFS[roof][1],wall='#fff1d6',stone='#c8b090';
    const frame='#ffe9c3',glass='#8fc6d6';
    const arch=(x,z)=>{
      const draw=(w,h,depth,y,face,paint)=>{
        const outline=new THREE.Shape();
        outline.moveTo(-w/2,0);outline.lineTo(w/2,0);outline.lineTo(w/2,h-w/2);
        outline.absarc(0,h-w/2,w/2,0,Math.PI,false);
        outline.lineTo(-w/2,0);
        painted(new THREE.ExtrudeGeometry(outline,{depth,bevelEnabled:false,curveSegments:12}),
          paint,[x,y,z+face]);
      };
      draw(2.6,4.9,.19,0,.02,frame);
      draw(2.13,4.56,.13,.02,.20,'#ad713d');
      for(const offset of [-.66,-.33,0,.33,.66]){
        const h=3.45+Math.sqrt(1.03**2-offset**2);
        painted(BOX(.025,h-.22,.027),'#986037',[x+offset,h/2+.04,z+.339]);
      }
      painted(SPH(.145,10,7),'#e3ad4e',[x+.69,2.45,z+.38]);
    };
    if(shape===3){
      const r=5.7,y=6.1;
      painted(CYL(r,r,6.1,40),wall,[0,3.05,0]);
      masonryRing(r+.15,r-.06,.35,.64,26,stone);
      painted(CONE(r+1.02,4.7,48),shade(color,-14),[0,y+2.35,0]);
      for(let row=0;row<6;row++){
        const ring=(r+.98)*(1-(row+.44)/6),count=Math.max(5,Math.round(ring*4.7));
        for(let i=0;i<count;i++){
          const angle=(i+row*.5)*2*Math.PI/count;
          painted(SPH(1,12,8),shade(color,(i%3-1)*7),
            [Math.sin(angle)*ring,y+.37+row*.77,Math.cos(angle)*ring],
            [.77,.19,.70],[.62,angle,0,'YXZ']);
        }
      }
      painted(SPH(.46,16,10),color,[0,y+4.78,0],[0,0,0],[1,.72,1]);
      arch(0,r);
      for(const x of [-3.4,3.4])windowPane(x,3.3,Math.sqrt(r*r-x*x),1.32,1.35,frame,glass,true);
      chimney(3.2,11.5,-1.1,1.1,3.05,'#9c8270');
    }else{
      const peak=shape===1,wing=shape===2;
      const W=peak?5.4:wing?6.9:7.8,D=wing?4.5:6,WH=peak?4.8:7.2;
      siding(W*2,D*2,WH,wall,peak);
      plinth(W*2+.4,D*2+.4,stone);
      if(peak){
        const rise=6.7;
        tiledRoof(D*2+1.15,W+.7,rise,WH,0,color,Math.PI/2);
        const face=new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-W,0,0),new THREE.Vector3(W,0,0),new THREE.Vector3(0,rise,0)]);
        face.computeVertexNormals();
        painted(face,wall,[0,WH,D]);
        painted(face.clone(),wall,[0,WH,-D],[0,Math.PI,0]);
        windowPane(0,WH+2.38,D+.1,1.7,1.75,frame,glass,true);
      }else{
        tiledRoof(W*2+1.4,D+1,4.6,WH,0,color);
        gables(W,D,WH,4.5,'#f6e6c6');
      }
      arch(0,D+.09);
      for(const x of (wing?[4.15]:[-W*.57,W*.57]))
        windowPane(x,3.8,D+.16,peak?1.45:2.2,1.8,frame,glass);
      if(wing){
        const x=-4.62,z=D+1.35,h=5.48,w=4.45,depth=3.55;
        painted(BOX(w,h,depth),wall,[x,h/2,z]);
        for(let y=.9;y<h;y+=.63)painted(BOX(w+.04,.075,.07),'#dfcca8',[x,y,z+depth/2]);
        painted(BOX(w+.18,.64,depth+.16),stone,[x,.32,z]);
        const pitch=3.0;
        for(const side of [-1,1])
          trim(Math.hypot(w/2+.36,pitch),.29,4.25,.12,color,
            [x+side*(w/4+.18),h+pitch/2,z],[0,0,-side*Math.atan2(pitch,w/2+.36)]);
        trim(.36,.26,4.3,.09,shade(color,14),[x,h+pitch,z]);
        const face=new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-w/2,0,0),new THREE.Vector3(w/2,0,0),new THREE.Vector3(0,pitch,0)]);
        face.computeVertexNormals();
        painted(face,wall,[x,h,z+depth/2]);
        windowPane(x,3.12,z+depth/2+.07,1.9,1.65,frame,glass);
      }
      chimney(peak?3.15:4.2,WH+(peak?5.7:5),-1.2,1.1,3,'#9c8270');
    }
  }
  else if(t==='statue'){
    painted(CYL(2.77,2.9,.31,16),'#bfb4a5',[0,.155,0]);
    painted(CYL(2.51,2.68,1.65,24),'#a79c8d',[0,.98,0]);
    masonryRing(2.78,2.22,.29,.71,12,'#c9c0b2');
    masonryRing(2.7,2.16,1,.78,12,'#d0c8b8',.5);
    painted(CYL(2.6,2.73,.32,16),'#e1d8c7',[0,1.94,0]);
    const gold=(x,y,z,ny)=>ny>.35?'#ffd657':'#e8b630';
    painted(CAP(.95,2.2),gold,[0,4.4,0]);
    painted(SPH(1.25,14,10),'#ffd84a',[0,7.3,0]);
    painted(new THREE.CapsuleGeometry(.32,1.6,3,8),gold,[1.3,7.1,0],[0,0,-.35]);
    painted(new THREE.CapsuleGeometry(.32,1.4,3,8),gold,[-1.25,4.8,0],[0,0,.25]);
    painted(SPH(.5,8,6),'#fff2a0',[1.75,8.4,0]);
  }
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
  else if(t==='forgeHouse'){
    const W=3.12,D=2.66,h=3.18,stone='#5e5650',copper='#aa6540',iron='#443a33';
    const opening=-.42,face=D+.12;
    plinth(W*2+.25,D*2+.22,'#544b45');
    trim(W*2,h,D*2,.14,stone,[0,h/2,0]);
    for(let side=0;side<4;side++){
      const yaw=side*Math.PI/2,s=side%2===1,span=s?D*2:W*2,offset=s?W:D;
      for(let row=0;row<4;row++)for(let i=0;i<8;i++){
        const pitch=span/7,start=Math.max(-span/2,-span/2+(i-(row%2)*.5)*pitch);
        const end=Math.min(span/2,-span/2+(i+1-(row%2)*.5)*pitch);
        if(end-start<.08)continue;
        const u=(start+end)/2;
        trim(end-start-.035,.68,.16,.075,shade(stone,Math.floor((H(i,row+side*4)-.5)*24)),
          [Math.cos(yaw)*u+Math.sin(yaw)*offset,.43+row*.73,
            Math.cos(yaw)*offset-Math.sin(yaw)*u],[0,yaw,0]);
      }
    }
    const r=W+.30,rise=1.44,depth=D*2+.65;
    const barrel=new THREE.CylinderGeometry(r,r,depth,44,1,true,-Math.PI/2,Math.PI);
    barrel.rotateX(-Math.PI/2);
    painted(barrel,copper,[0,h,0],undefined,[1,rise/r,1]);
    for(const side of [-1,1]){
      const cap=new THREE.CircleGeometry(r,44,0,Math.PI);
      painted(cap,stone,[0,h,side*D],[0,side<0?Math.PI:0,0],[1,rise/r,1]);
    }
    for(const z of [-depth/2,-1.34,0,1.34,depth/2]){
      const rib=new THREE.TorusGeometry(r+.017,.061,9,44,Math.PI);
      painted(rib,shade(copper,12),[0,h,z],undefined,[1,rise/r,1]);
    }
    for(let i=0;i<=12;i++){
      const a=Math.PI*i/12;
      painted(SPH(.057,10,8),'#c88355',[r*Math.cos(a),h+rise*Math.sin(a),depth/2+.051]);
    }
    chimney(2.17,5.12,-1.06,1.01,2.15,stone);
    trim(1.23,.24,1.22,.073,copper,[2.17,5.06,-1.06]);
    const arch=(width,spring,z,color)=>{
      const s=new THREE.Shape(),r=width*.5;
      s.moveTo(-r,.12);s.lineTo(r,.12);s.lineTo(r,spring);
      s.absarc(0,spring,r,0,Math.PI,false);s.closePath();
      painted(new THREE.ExtrudeGeometry(s,{depth:.13,bevelEnabled:false,curveSegments:14}),color,[opening,0,z]);
    };
    arch(3.45,1.59,face,'#746961');
    arch(2.86,1.49,face+.145,'#986032');
    for(let i=0;i<10;i++){
      const a=(i+.5)*Math.PI/10;
      trim(.45,.17,.16,.044,shade(stone,13),[opening+1.58*Math.cos(a),1.59+1.58*Math.sin(a),face+.175],[0,0,a-Math.PI/2]);
    }
    for(const x of [-1.15,-.75,-.36,0,.36,.75,1.15]){
      const top=1.49+Math.sqrt(1.43**2-x*x);
      painted(BOX(x===0?.055:.022,top-.21,.025),'#6f472c',[opening+x,(top+.19)*.5,face+.282]);
    }
    for(const side of [-1,1]){
      for(const y of [.61,1.65]){
        trim(.90,.125,.095,.055,iron,[opening+side*.87,y,face+.31]);
        for(const offset of [-.31,.31])painted(SPH(.044,10,7),'#8d7767',[opening+side*.87+offset,y,face+.37]);
      }
      trim(.073,.35,.095,.031,iron,[opening+side*.15,1.27,face+.323]);
    }
    windowPane(2.12,1.57,face+.02,.84,.92,iron,'#f7aa4d');
    trim(1.35,.70,.16,.14,'#b97843',[opening,3.54,depth/2+.12]);
    const signZ=depth/2+.22;
    painted(SPH(.124,14,9),iron,[opening,3.63,signZ],undefined,[1,.72,.32]);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.104;
      painted(SPH(.052,10,8),iron,[opening+x,3.77+(i===1||i===2?.035:0),signZ]);
    }
    trim(.54,.068,.043,.027,iron,[opening,3.48,signZ]);
    trim(.26,.110,.04,.017,iron,[opening,3.41,signZ]);
    trim(.35,.062,.04,.016,iron,[opening,3.35,signZ]);
  }
  else if(t==='slime'){const c=['#7bd14f','#ffb347','#8fd8ff','#c48aff'][variant%4];g.add(SPH(1.15,18,12),(x,y,z,ny)=>ny>.7?shade(c,30):c,{p:[0,.86,0],s:[1,.78,1],j:.04});g.add(SPH(.28,8,6),'#ffffff',{p:[-.45,1.4,.45],s:[1,.6,1],j:0});
    [-.38,.38].forEach(x=>g.add(SPH(.13,8,6),'#2a2140',{p:[x,1.0,1.02],s:[1,1.4,.6],j:0}));}
  else if(t==='mineGate'){
    const stone=['#645f59','#757069','#817a70'],moss=['#6f7339','#85894a'];
    for(let tier=0;tier<4;tier++){
      const radius=4.35-tier*.86,count=15-tier*3;
      for(let i=0;i<count;i++){
        const theta=2*Math.PI*(i+tier*.39)/count;
        const x=Math.cos(theta)*radius,z=Math.sin(theta)*radius-.42,y=.63+tier*1.05;
        if(z>1.85&&Math.abs(x)<2.62&&y<3.55)continue;
        g.add(blob(1.13+H(i,tier)*.42,2,.18,30+i+tier*23,.76),stone[(i+tier)%3],
          {p:[x,y,z],s:[1.23,.74,1.02],j:.068});
        if((i+tier)%3!==1)g.add(SPH(1,12,8),moss[i%2],
          {p:[x+.12,y+.63,z-.11],s:[.66,.13,.52],j:.04});
      }
    }
    g.add(blob(1.48,2,.16,92,.8),stone[1],{p:[0,4.58,-.48],s:[1.36,.57,1.17],j:.07});
    g.add(SPH(1,16,9),moss[0],{p:[-.19,5.2,-.61],s:[1.07,.13,.84],j:.04});
    const opening=new THREE.Shape();
    opening.moveTo(-2.10,.07);opening.lineTo(2.10,.07);opening.lineTo(2.10,1.53);
    opening.absarc(0,1.53,2.10,0,Math.PI,false);opening.closePath();
    painted(new THREE.ShapeGeometry(opening,20),'#211b18',[0,0,2.13]);
    for(const side of [-1,1]){
      painted(BOX(.27,2.18,1.77),'#51463b',[side*1.99,1.18,3.05]);
      for(let i=0;i<6;i++){
        const a=i/10*Math.PI;
        g.add(blob(.55,2,.16,70+i+side*8,.83),stone[i%3],
          {p:[side*Math.cos(a)*2.25,1.23+Math.sin(a)*2.46,3.90],j:.05});
      }
    }
    const floor=new THREE.Shape();
    floor.moveTo(-1.93,-2.10);floor.lineTo(1.93,-2.10);floor.lineTo(2.42,-5.97);
    floor.quadraticCurveTo(0,-6.38,-2.42,-5.97);floor.closePath();
    const dirt=new THREE.ShapeGeometry(floor,14);
    dirt.rotateX(-Math.PI/2);
    painted(dirt,(x,y,z)=>z>4.2?'#af8963':'#806147',[0,.052,0]);
    const timber='#94613a',edge='#ad7748',metal='#473a32';
    trim(5.55,.81,.67,.18,edge,[0,4.04,4.38]);
    for(const side of [-1,1]){
      const x=side*2.37,z=4.44;
      trim(.75,3.88,.76,.15,timber,[x,1.97,z]);
      trim(.47,1.58,.49,.10,edge,[side*1.79,3.24,z+.01],[0,0,-side*.72]);
      for(const dx of [-.16,.14])painted(BOX(.024,3.43,.035),'#744828',[x+dx,1.99,z+.394]);
      painted(SPH(.11,10,8),metal,[x,4.05,4.73]);
      const ly=2.36,lz=4.92;
      painted(CYL(.255,.255,.50,16),'#ffd17c',[x,ly,lz]);
      painted(CONE(.32,.26,16),metal,[x,ly+.38,lz]);
      painted(CYL(.29,.25,.11,16),metal,[x,ly-.29,lz]);
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2;
        painted(CYL(.025,.025,.51,8),metal,[x+.248*Math.cos(a),ly,lz+.248*Math.sin(a)]);
      }
      painted(new THREE.TorusGeometry(.09,.023,8,14),metal,[x,ly+.57,lz]);
    }
    trim(1.88,1.03,.22,.23,'#bd8450',[0,4.33,4.80]);
    painted(BOX(.105,.68,.05),metal,[-.06,4.28,4.935],[0,0,-.66]);
    const pick=new THREE.CatmullRomCurve3([
      [-.32,4.56,4.95],[-.16,4.65,4.95],[.10,4.62,4.95],[.34,4.45,4.95]
    ].map(p=>new THREE.Vector3(...p)));
    painted(new THREE.TubeGeometry(pick,16,.053,8,false),metal,[0,0,0]);
  }
  else if(t==='shark'){
    const slate=0x4c596e,ivory=0xe7ded1,finColor='#4c596e';
    const profile=new THREE.CatmullRomCurve3([
      [.025,-3.10],[.19,-2.77],[.29,-2.19],[.52,-1.43],[.83,-.62],
      [.99,.25],[.97,1.20],[.80,1.94],[.57,2.49],[.30,2.86],[0,3.13]
    ].map(([r,z])=>new THREE.Vector3(r,z,0))).getPoints(83);
    const center=z=>-.78+.28*clamp((z-1.1)/2.04,0,1);
    const body=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(Math.max(0,p.x),p.y)),56);
    body.rotateX(Math.PI/2);
    const p=body.attributes.position;
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i);
      p.setY(i,center(z)+p.getY(i)*.73);
    }
    body.computeVertexNormals();
    g.add(body,(x,y,z)=>y<center(z)-.10+.044*Math.sin(z*5)?ivory:slate,{j:.006});
    const fin=(shape,p,r,s)=>{
      const geom=new THREE.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:true,bevelSize:.053,
        bevelThickness:.046,bevelSegments:4,curveSegments:16});
      g.add(geom,finColor,{p,r,s,j:.008});
    };
    const dorsal=new THREE.Shape();
    dorsal.moveTo(-.71,-.04);dorsal.quadraticCurveTo(-.28,.36,.14,1.46);
    dorsal.quadraticCurveTo(.30,1.74,.44,1.65);dorsal.quadraticCurveTo(.18,.47,.71,-.08);
    dorsal.closePath();
    fin(dorsal,[0,-.14,-.29],[0,Math.PI/2,0]);
    fin(dorsal,[0,-.56,-2.01],[0,Math.PI/2,0],[.29,.27,.48]);
    const tail=new THREE.Shape();
    tail.moveTo(-.22,0);tail.quadraticCurveTo(-.08,.30,.53,1.23);
    tail.quadraticCurveTo(.69,1.41,.79,1.34);tail.quadraticCurveTo(.38,.34,.33,.03);
    tail.quadraticCurveTo(.43,-.48,.67,-.94);tail.quadraticCurveTo(.42,-1.03,-.26,-.14);
    tail.closePath();
    fin(tail,[0,-.76,-2.88],[0,Math.PI/2,0]);
    const jaw=[];
    for(let i=0;i<=20;i++){
      const a=i*Math.PI/10;
      jaw.push(new THREE.Vector2(.54*Math.cos(a),.67*Math.sin(a)));
    }
    const mouthShape=new THREE.Shape(jaw);
    const mouth=new THREE.ShapeGeometry(mouthShape,20);
    g.add(mouth,'#342a2d',{p:[0,-.954,2.27],r:[-Math.PI/2+.13,0,0],j:0});
    g.add(SPH(1,28,16),ivory,{p:[0,-1.118,2.18],s:[.554,.166,.69],j:.009});
    const surface=(z,fraction)=>{
      let i=1;while(i<profile.length-1&&profile[i].y<z)i++;
      const a=profile[i-1],b=profile[i],radius=lerp(a.x,b.x,clamp((z-a.y)/(b.y-a.y),0,1));
      return [radius*Math.sqrt(1-fraction*fraction),center(z)+radius*.73*fraction];
    };
    const line=(points,color,radius)=>g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
      points.map(q=>new THREE.Vector3(...q))),20,radius,8,false),color,{j:.004});
    for(const side of [-1,1]){
      const f=new THREE.Shape();
      f.moveTo(0,.12);f.quadraticCurveTo(side*.62,-.00,side*1.37,-.88);
      f.quadraticCurveTo(side*1.57,-1.15,side*1.30,-1.16);f.quadraticCurveTo(side*.69,-1.02,0,-.37);
      f.closePath();
      fin(f,[side*.70,-.98,.82],[-Math.PI/2,0,-side*.21]);
      for(let slit=0;slit<5;slit++){
        const z=1.38-.142*slit;
        const points=[.41,.16,-.16,-.45].map((fraction,i)=>{
          const zz=z+.108*((i-1.5)/1.5)**2,[x,y]=surface(zz,fraction);
          return [side*(x+.009),y,zz];
        });
        line(points,'#394657',.020);
      }
      const [x,y]=surface(2.24,.23);
      g.add(SPH(.086,16,10),'#241f22',{p:[side*(x+.023),y,2.24],s:[.52,.79,1],j:0});
      line([[side*(x+.035),y+.032,2.34],[side*(x+.055),y+.064,2.23],
        [side*(x+.033),y+.105,2.10]],finColor,.031);
      line([[side*.183,-.890,2.82],[side*.416,-.920,2.59],[side*.562,-.977,2.29],
        [side*.514,-1.020,2.02]],'#3b3031',.048);
      for(let i=0;i<5;i++){
        const z=2.78-i*.144,xTooth=.238+.080*i;
        g.add(CONE(.052,.106,4),'#fff3dc',{p:[side*xTooth,-.969-.011*i,z],r:[0,0,Math.PI],j:0});
        if(i>0)g.add(CONE(.043,.087,4),'#fff3dc',{p:[side*(xTooth-.017),-1.040-.011*i,z-.049],j:0});
      }
    }
  }
  else if(t==='whale'){
    const blue=new THREE.Color('#495c7a'),pale=new THREE.Color('#d8dde0');
    const profile=new THREE.CatmullRomCurve3([
      [.03,-5.55],[.33,-4.76],[.55,-3.78],[.91,-2.68],[1.50,-1.23],
      [1.89,.32],[1.96,1.88],[1.81,3.15],[1.53,4.11],[.99,4.86],[.52,5.21],[0,5.39]
    ].map(([radius,z])=>new THREE.Vector3(radius,z,0))).getPoints(96);
    const center=z=>-.47-.43*clamp((-z-2)/3.55,0,1);
    const body=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(Math.max(0,p.x),p.y)),64);
    body.rotateX(Math.PI/2);
    const vertices=body.attributes.position;
    for(let i=0;i<vertices.count;i++){
      const z=vertices.getZ(i);
      vertices.setY(i,center(z)+.64*vertices.getY(i));
    }
    body.computeVertexNormals();
    g.add(body,(x,y,z)=>{
      const edge=-.89+.08*Math.sin(z*2.3);
      return blue.clone().lerp(pale,1-clamp((y-edge+.11)/.22,0,1)).getHex();
    },{j:.007});
    const surface=(z,angle)=>{
      let i=1;while(i<profile.length-1&&profile[i].y<z)i++;
      const a=profile[i-1],b=profile[i],r=lerp(a.x,b.x,clamp((z-a.y)/(b.y-a.y),0,1));
      return new THREE.Vector3(r*Math.sin(angle),center(z)-r*.64*Math.cos(angle),z);
    };
    for(let i=-3;i<=3;i++){
      const points=[];
      for(let n=0;n<=15;n++){
        const t=n/15,p=surface(4.97-5.53*t,i*.20*(.72+.28*t));
        points.push(p.add(new THREE.Vector3(.011*i,-.015,0)));
      }
      g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),28,.022,8,false),
        '#b0bac7',{j:.006});
    }
    for(const [z,count] of [[3.65,5],[4.05,5],[4.43,5],[4.78,3],[5.04,3]]){
      for(let i=0;i<count;i++){
        const p=surface(z,Math.PI+(i-(count-1)/2)*.37);
        g.add(SPH(.095,12,9),'#64758e',{p:p.toArray(),s:[1,.70,1],j:.006});
      }
    }
    for(const side of [-1,1]){
      const eye=surface(3.45,side*1.72);
      eye.x+=side*.046;
      g.add(SPH(.115,14,10),'#222b3a',{p:eye.toArray(),s:[.51,1,1.02],j:0});
      g.add(SPH(.026,10,8),'#eef5f6',{p:[eye.x+side*.052,eye.y+.037,eye.z+.025],j:0});
      const fin=new THREE.Shape();
      fin.moveTo(0,.27);fin.bezierCurveTo(side*.92,.55,side*2.82,.14,side*3.37,-.35);
      fin.bezierCurveTo(side*3.62,-.57,side*3.29,-.66,side*3.00,-.66);
      fin.bezierCurveTo(side*1.86,-.66,side*.72,-.60,0,-.30);fin.closePath();
      const shape=new THREE.ExtrudeGeometry(fin,{depth:.11,bevelEnabled:true,bevelSize:.066,
        bevelThickness:.065,bevelSegments:4,curveSegments:16});
      g.add(shape,(x,y,z)=>y<-.91?'#e2e6e6':'#516682',
        {p:[side*1.53,-.57,2.02],r:[-Math.PI/2,side*.20,-side*.34],j:.008});
      for(let i=0;i<5;i++)g.add(SPH(.074,12,8),'#d6dcdf',
        {p:[side*(2.0+i*.49),-.78-i*.045,2.04-i*.20],j:.006});
    }
    const dorsal=new THREE.Shape();
    dorsal.moveTo(-.54,-.06);dorsal.quadraticCurveTo(-.09,.18,.25,.46);
    dorsal.quadraticCurveTo(.48,.55,.48,.43);dorsal.quadraticCurveTo(.26,.22,.53,-.11);dorsal.closePath();
    g.add(new THREE.ExtrudeGeometry(dorsal,{depth:.11,bevelEnabled:true,bevelSize:.065,
      bevelThickness:.055,bevelSegments:3}), '#495d7c',{p:[-.054,.49,-1.67],r:[0,Math.PI/2,0],j:.007});
  }
  else if(t==='whaleTail'){
    g.add(CYL(.30,.47,1.43,24),'#495c7a',{p:[0,.73,0],j:.008});
    for(const side of [-1,1]){
      const f=new THREE.Shape();
      f.moveTo(0,.27);f.bezierCurveTo(side*.63,.61,side*1.38,.49,side*1.98,.21);
      f.quadraticCurveTo(side*2.08,.10,side*1.81,.06);
      f.quadraticCurveTo(side*1.09,-.52,side*.55,-.38);
      f.quadraticCurveTo(side*.16,-.31,0,-.15);f.closePath();
      const lobe=new THREE.ExtrudeGeometry(f,{depth:.12,bevelEnabled:true,bevelSize:.055,
        bevelThickness:.055,bevelSegments:4,curveSegments:16});
      g.add(lobe,(x,y,z)=>y<1.52?'#d2d8df':'#495c7a',{p:[0,1.54,0],r:[Math.PI/2,0,0],j:.008});
    }
  }
  else if(t==='spout'){[[0,.4,.42],[.15,1.0,.36],[-.15,1.6,.3],[.1,2.1,.26],[-.35,2.4,.3],[.4,2.45,.28]].forEach(([x,y,r],i)=>g.add(SPH(r,8,6),'#eef8ff',{p:[x,y,0],j:.05}));}
  else if(t==='orca'){
    const dark=0x262934,white=0xf1ece3;
    const outline=new THREE.CatmullRomCurve3([
      [0,-2.68],[.16,-2.46],[.32,-1.91],[.58,-1.24],[.86,-.55],
      [1.00,.15],[1.05,.82],[.98,1.45],[.84,1.94],[.65,2.27],
      [.36,2.54],[0,2.66]
    ].map(([r,z])=>new THREE.Vector3(r,z,0)));
    const profile=outline.getPoints(76).map(p=>new THREE.Vector2(Math.max(0,p.x),p.y));
    const body=new THREE.LatheGeometry(profile,56);
    body.rotateX(Math.PI/2);
    const p=body.attributes.position;
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i),tail=clamp((-z-1.40)/1.08,0,1);
      p.setXYZ(i,p.getX(i),p.getY(i)*.82-.15*tail,z);
    }
    body.computeVertexNormals();
    g.add(body,(x,y,z)=>{
      const patch=((z-1.41)/.46)**2+((y-.225-.12*(z-1.41))/.224)**2;
      if(Math.abs(x)>.52&&patch<1)return white;
      if(y<-.36+.18*Math.cos((z+1.35)*2)+.13*clamp(z-1.5,0,1))return white;
      if(y>.43&&z<-.62&&z>-1.31+Math.abs(x)*.27)return 0x515462;
      return dark;
    },{j:.007});
    const fin=(shape,position,rotation,scale)=>{
      const geo=new THREE.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:true,bevelSegments:4,
        bevelSize:.045,bevelThickness:.035,curveSegments:14});
      const [sx,sy,sz]=scale||[1,1,1];
      if(sx<0){
        geo.scale(-1,1,1);
        for(const attr of [geo.attributes.position,geo.attributes.normal]){
          for(let i=0;i<attr.count;i+=3){
            const x=attr.getX(i+1),y=attr.getY(i+1),z=attr.getZ(i+1);
            attr.setXYZ(i+1,attr.getX(i+2),attr.getY(i+2),attr.getZ(i+2));
            attr.setXYZ(i+2,x,y,z);
          }
        }
      }
      g.add(geo,dark,{p:position,r:rotation,s:[Math.abs(sx),sy,sz],j:.008});
    };
    const dorsal=new THREE.Shape();
    dorsal.moveTo(-.48,-.03);dorsal.quadraticCurveTo(-.17,.17,.21,.57);
    dorsal.quadraticCurveTo(.46,.77,.56,.68);dorsal.quadraticCurveTo(.25,.29,.53,-.06);
    dorsal.quadraticCurveTo(.03,-.14,-.48,-.03);
    fin(dorsal,[0,.76,-.27],[0,Math.PI/2,0],[1.05,1.85,1.1]);
    const flipper=new THREE.Shape();
    flipper.moveTo(0,0);flipper.quadraticCurveTo(.31,.01,1.04,-.43);
    flipper.quadraticCurveTo(1.33,-.61,1.16,-.69);flipper.quadraticCurveTo(.82,-.69,.07,-.29);
    flipper.quadraticCurveTo(-.09,-.12,0,0);
    const tail=new THREE.Shape();
    tail.moveTo(0,.07);tail.quadraticCurveTo(.44,.53,.99,.41);
    tail.quadraticCurveTo(1.19,.34,.96,.25);tail.quadraticCurveTo(.53,-.42,.28,-.32);
    tail.quadraticCurveTo(.09,-.16,0,-.23);tail.closePath();
    for(const side of [-1,1]){
      fin(flipper,[side*.84,-.27,.93],[Math.PI/2,0,-side*.24],[side*1.22,1.02,1]);
      fin(tail,[0,-.15,-2.48],[-Math.PI/2,0,0],[side,1,.75]);
      const eye=[side*.827,.125,1.99];
      g.add(SPH(.090,18,12),'#514337',{p:eye,s:[.53,1.05,1],j:0});
      g.add(SPH(.065,16,10),'#1b202a',{p:[side*.854,.135,2.00],s:[.48,1,1],j:0});
      g.add(SPH(.022,10,8),'#edf4f5',{p:[side*.877,.158,2.017],j:0});
      const smile=new THREE.CatmullRomCurve3([
        [side*.115,-.10,2.638],[side*.37,-.145,2.542],[side*.64,-.146,2.298],[side*.78,-.106,2.107]
      ].map(point=>new THREE.Vector3(...point)));
      g.add(new THREE.TubeGeometry(smile,20,.015,8,false),'#252733',{j:.003});
    }
  }
  else if(t==='dolphin'){
    const blue=new THREE.Color('#637d96'),belly=new THREE.Color('#b7cdd7');
    const outline=new THREE.CatmullRomCurve3([
      [0,-2.53],[.14,-2.35],[.24,-1.85],[.44,-1.30],[.67,-.65],
      [.79,.05],[.79,.65],[.68,1.18],[.48,1.60],[.25,1.77],
      [.23,2.09],[.16,2.44],[0,2.55]
    ].map(([r,z])=>new THREE.Vector3(r,z,0)));
    const profile=outline.getPoints(76).map(p=>new THREE.Vector2(Math.max(0,p.x),p.y));
    const body=new THREE.LatheGeometry(profile,56);
    body.rotateX(Math.PI/2);
    const p=body.attributes.position;
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i),beak=clamp((z-1.55)/.62,0,1),tail=clamp((-z-1.40)/1.08,0,1);
      p.setXYZ(i,p.getX(i),p.getY(i)*(1-.26*beak)-.23*beak-.13*tail,z);
    }
    body.computeVertexNormals();
    g.add(body,(x,y,z)=>blue.clone().lerp(belly,1-clamp((y+.46)/.46,0,1)).getHex(),{j:.006});
    const fin=(shape,position,rotation,scale)=>{
      const geo=new THREE.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:true,bevelSegments:4,
        bevelSize:.045,bevelThickness:.035,curveSegments:14});
      const [sx,sy,sz]=scale||[1,1,1];
      if(sx<0){
        geo.scale(-1,1,1);
        for(const attr of [geo.attributes.position,geo.attributes.normal]){
          for(let i=0;i<attr.count;i+=3){
            const x=attr.getX(i+1),y=attr.getY(i+1),z=attr.getZ(i+1);
            attr.setXYZ(i+1,attr.getX(i+2),attr.getY(i+2),attr.getZ(i+2));
            attr.setXYZ(i+2,x,y,z);
          }
        }
      }
      g.add(geo,'#657f98',{p:position,r:rotation,s:[Math.abs(sx),sy,sz],j:.008});
    };
    const dorsal=new THREE.Shape();
    dorsal.moveTo(-.48,-.03);dorsal.quadraticCurveTo(-.17,.17,.21,.57);
    dorsal.quadraticCurveTo(.46,.77,.56,.68);dorsal.quadraticCurveTo(.25,.29,.53,-.06);
    dorsal.quadraticCurveTo(.03,-.14,-.48,-.03);
    fin(dorsal,[0,.69,-.31],[0,Math.PI/2,0]);
    const flipper=new THREE.Shape();
    flipper.moveTo(0,0);flipper.quadraticCurveTo(.31,.01,1.04,-.43);
    flipper.quadraticCurveTo(1.33,-.61,1.16,-.69);flipper.quadraticCurveTo(.82,-.69,.07,-.29);
    flipper.quadraticCurveTo(-.09,-.12,0,0);
    const tail=new THREE.Shape();
    tail.moveTo(0,.07);tail.quadraticCurveTo(.44,.53,.99,.41);
    tail.quadraticCurveTo(1.19,.34,.96,.25);tail.quadraticCurveTo(.53,-.42,.28,-.32);
    tail.quadraticCurveTo(.09,-.16,0,-.23);tail.closePath();
    for(const side of [-1,1]){
      fin(flipper,[side*.59,-.20,.68],[Math.PI/2,0,-side*.24],[side,.95,.82]);
      fin(tail,[0,-.13,-2.33],[-Math.PI/2,0,0],[side,1,.75]);
      const eye=[side*.50,.17,1.43];
      g.add(SPH(.090,18,12),'#514337',{p:eye,s:[.53,1.05,1],j:0});
      g.add(SPH(.065,16,10),'#1b202a',{p:[side*.532,.178,1.439],s:[.48,1,1],j:0});
      g.add(SPH(.022,10,8),'#edf4f5',{p:[side*.555,.205,1.456],j:0});
      const smile=new THREE.CatmullRomCurve3([
        [side*.138,-.29,2.414],[side*.214,-.288,2.17],[side*.252,-.253,1.92],[side*.32,-.192,1.72]
      ].map(point=>new THREE.Vector3(...point)));
      g.add(new THREE.TubeGeometry(smile,20,.015,8,false),'#4f6575',{j:.003});
    }
  }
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
  else if(t==='duckweed'){for(let i=0;i<20;i++){/* 12-10: 잎 더 풍성하게 */const a=i*2.4,r=.3+(i%5)*.35;g.add(CYL(.22,.22,.05,8),i%3?'#7ac84a':'#5aa83a',{p:[Math.cos(a)*r,.03,Math.sin(a)*r],j:0});}}
  else if(t==='cattail'){for(let i=0;i<6;i++){const a=i*1.05,r=.35+(i%2)*.25,h=2.4+(i%3)*.4;g.add(CYL(.05,.07,h,5),'#5a9a3a',{p:[Math.cos(a)*r,h/2-.3,Math.sin(a)*r]});g.add(CYL(.13,.13,.6,8),'#7a4a2a',{p:[Math.cos(a)*r,h-.2,Math.sin(a)*r]});}}
  else if(ITEMS[t]&&ITEMS[t].syn&&!['flower','tree','pine'].includes(t)){/* 임시 모양(카테고리별) — 디자인은 나중에 모델만 바꾸면 됨 */
    const it=ITEMS[t],c=it.col||'#'+new THREE.Color().setHSL(hash(t.length,t.charCodeAt(0),3),.55,.55).getHexString();
    if(it.cat==='plant'){const hgt=1.5+it.base[1]*1.6;g.add(CYL(.18,.26,hgt,8),'#6a4a2a',{p:[0,hgt/2,0]});g.add(blob(.9+it.base[1]*.45,2,.15,t.length,.85),'#5fb847',{p:[0,hgt+.5,0],j:.08});g.add(SPH(.35,8,6),c,{p:[.5,hgt+.9,.5]});}
    else if(it.cat==='animal'||it.cat==='paleo'){const sz=it.cat==='paleo'?1.8:1;g.add(SPH(1.1*sz,14,10),c,{p:[0,1.1*sz,0],s:[1.3,.9,1],j:.05});g.add(SPH(.7*sz,12,8),shade(c.length===7?c:'#c8a070',12),{p:[0,1.7*sz,1.1*sz]});[-.25,.25].forEach(x=>g.add(SPH(.12*sz,6,4),'#2a2140',{p:[x*sz,1.9*sz,1.7*sz],j:0}));[[-.6,-.5],[.6,-.5],[-.6,.5],[.6,.5]].forEach(([x,z])=>g.add(CYL(.18*sz,.18*sz,.6*sz,6),shade(c.length===7?c:'#c8a070',-20),{p:[x*sz,.3*sz,z*sz]}));}
    else if(it.cat==='coral'){for(let i=0;i<6;i++){const a=i*1.05,h=1.2+H(i,3)*1.4;g.add(CYL(.12,.22,h,6),c,{p:[Math.cos(a)*.6,h/2,Math.sin(a)*.6],r:[Math.sin(a)*.3,0,Math.cos(a)*.3]});g.add(SPH(.25,6,4),shade(c,20),{p:[Math.cos(a)*.6*(1+h*.25),h,Math.sin(a)*.6*(1+h*.25)]});}}
    else if(it.cat==='gem'){[[0,0,0,1.2],[.6,0,.4,.8],[-.6,0,.3,.7]].forEach(([x,y,z,k])=>g.add(new THREE.OctahedronGeometry(.6*k,0),c,{p:[x,1.1*k,z],s:[1,2,1],j:.04}));}
    else {g.add(blob(1.4,3,.2,t.length*3,.75),(x,y,z,ny)=>ny>.6?shade(c,15):c,{p:[0,.8,0],j:.08});}}
  else if(t==='labHouse'){
    const D=5.5,stone='#e8d8bc',frame='#315a5c',glass='#93cbc1';
    const left=-6.5,join=.55,right=6.5,h=5.9,doorX=-1.16;
    const center=(join+right)/2,r=(right-join)/2,spring=4.60,base=.55;
    plinth(13.38,11.35,'#8b8984');
    trim(join-left,h,11,.14,stone,[(left+join)/2,h/2,0]);
    trim(join-left+.19,.27,11.24,.11,frame,[(left+join)/2,h+.11,0]);
    for(const y of [1.01,1.90,2.79,3.68]){
      painted(BOX(join-left,.045,.045),'#c8b596',[(left+join)/2,y,D+.015]);
      painted(BOX(.045,.045,11),'#c8b596',[left-.01,y,0]);
    }
    trim(6.19,.69,.15,.042,frame,[-3,5.17,D+.07]);
    for(const x of [-4.45,-1.48])
      painted(BOX(2.83,.47,.04),glass,[x,5.17,D+.17]);
    trim(2.86,4.12,.24,.12,'#f2e1c6',[doorX,2.06,D+.10]);
    for(const side of [-1,1]){
      const x=doorX+side*.63;
      trim(1.24,3.88,.16,.045,frame,[x,1.96,D+.24]);
      trim(.95,2.70,.067,.045,'#6ea89e',[x,2.03,D+.34]);
      trim(.07,.43,.10,.027,'#d5a664',[x-side*.30,1.73,D+.41]);
    }
    const sign=new THREE.Shape();
    sign.moveTo(-.18,.51);sign.lineTo(.18,.51);sign.lineTo(.18,.12);
    sign.lineTo(.49,-.38);sign.quadraticCurveTo(.52,-.48,.38,-.49);
    sign.lineTo(-.38,-.49);sign.quadraticCurveTo(-.52,-.48,-.49,-.38);
    sign.lineTo(-.18,.12);sign.closePath();
    const flask=new THREE.ExtrudeGeometry(sign,{depth:.075,bevelEnabled:false});
    painted(flask,'#fff1d7',[doorX,4.45,D+.28]);
    painted(flask.clone(),'#79b363',[doorX,4.42,D+.36],undefined,[.76,.79,.66]);
    for(const [x,y] of [[-.13,4.38],[.09,4.26]])
      painted(SPH(.065,10,7),'#d5edac',[doorX+x,y,D+.422]);
    const shell=new Geo();
    // Barrel roof, oriented along the depth of the lab.
    const roof=new THREE.CylinderGeometry(r,r,D*2,40,1,true,-Math.PI/2,Math.PI);
    roof.rotateX(-Math.PI/2);
    shell.add(roof,'#ffffff',{p:[center,spring,0],j:0});
    const sideHeight=spring-base;
    for(const x of [join,right])shell.add(BOX(.025,sideHeight,D*2),'#ffffff',
      {p:[x,base+sideHeight/2,0],j:0});
    for(const z of [-D,D]){
      shell.add(BOX(right-join,sideHeight,.025),'#ffffff',{p:[center,base+sideHeight/2,z],j:0});
      const pane=new THREE.CircleGeometry(r,40,0,Math.PI);
      shell.add(pane,'#ffffff',{p:[center,spring,z],j:0});
    }
    labGlazingGeometry=shell.build();
    for(const z of [-D,-D/2,0,D/2,D]){
      const ring=new THREE.TorusGeometry(r,.092,9,40,Math.PI);
      painted(ring,frame,[center,spring,z]);
      for(const x of [join,right])trim(.15,sideHeight,.15,.045,frame,[x,base+sideHeight/2,z]);
    }
    for(const z of [-D,D]){
      for(const x of [center-r*.36,center+r*.36]){
        const top=spring+Math.sqrt(r*r-(x-center)**2);
        trim(.13,top-base,.13,.04,frame,[x,(top+base)/2,z]);
      }
      trim(right-join,.13,.13,.04,frame,[center,spring,z]);
    }
    for(const x of [join,right])trim(.14,.18,11.12,.055,frame,[x,spring,0]);
    trim(right-join,.13,11.04,.048,frame,[center,base,0]);
    for(const y of [1.73,3.19]){
      painted(BOX(4.91,.18,1.10),'#bc9868',[center,y,-3.75]);
      for(let i=0;i<4;i++){
        const x=center-1.65+i*1.10;
        painted(CONE(.23,.39,14),'#83bfa6',[x,y+.31,-3.61]);
        painted(CYL(.08,.09,.19,12),'#a8d6be',[x,y+.55,-3.61]);
      }
    }
    for(const [x,z] of [[1.52,3.72],[3.60,4.24],[5.52,3.16]]){
      painted(CYL(.44,.35,.49,16),'#ad9466',[x,.81,z]);
      painted(CYL(.39,.39,.045,16),'#74694e',[x,1.06,z]);
      for(let i=0;i<5;i++){
        const theta=i*Math.PI*.4,dy=i%2*.24;
        painted(SPH(1,14,10),i%2?'#76a453':'#538755',
          [x+.27*Math.sin(theta),1.65+dy,z+.27*Math.cos(theta)],
          [.27,.62,.13],[-.42,theta,.20,'YXZ']);
      }
    }
  }
  else if(t==='warpGate'){
    const cy=3.60,outer=3.02,inner=2.36,stone='#6b7193',brass='#a98456',mark='#c6bddc';
    const depth=.73,count=12,sector=2*Math.PI/count;
    painted(CYL(3.20,3.34,.44,48),'#bcb0ad',[0,.22,.10]);
    masonryRing(3.22,2.92,.28,.33,14,'#cbbdb8');
    painted(CYL(3.04,3.04,.07,48),'#d9cbc4',[0,.465,.10]);
    trim(2.27,.21,.76,.13,'#d1c1b9',[0,.105,3.15]);
    for(const side of [-1,1])
      trim(.85,.48,.99,.14,stone,[side*1.54,.66,0],[0,0,side*.10]);
    const line=(points,color,radius)=>painted(new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'catmullrom',0),
      Math.max(12,(points.length-1)*4),radius,8,false),color,[0,0,0]);
    const motif=(kind,at)=>{
      const path=points=>line(points.map(([x,y])=>at(x,y)),mark,.015);
      const dot=(x,y,size)=>painted(SPH(size,10,8),mark,at(x,y));
      if(kind===0){
        const points=[];
        for(let i=0;i<=16;i++){
          const a=(.26+1.52*i/16)*Math.PI;
          points.push([.125*Math.cos(a),.125*Math.sin(a)]);
        }
        path(points);dot(.16,.13,.024);
      }else if(kind===1){
        const points=[];
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4,r=i%2?.045:i%4===0?.15:.19;
          points.push([r*Math.cos(a),r*Math.sin(a)]);
        }
        path([...points,points[0]]);
      }else{
        const points=[[-.15,-.10],[-.035,.07],[.10,.033],[.162,.13]];
        path(points);
        for(const [x,y] of points)dot(x,y,.027);
      }
    };
    for(let i=0;i<count;i++){
      const from=i*sector+.031,to=(i+1)*sector-.031,mid=(from+to)/2;
      const s=new THREE.Shape();
      s.absarc(0,0,outer,from,to,false);
      s.lineTo(inner*Math.cos(to),inner*Math.sin(to));
      s.absarc(0,0,inner,to,from,true);
      s.closePath();
      const segment=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.075,
        bevelThickness:.075,bevelSegments:4,curveSegments:14,steps:1});
      painted(segment,shade(stone,(i%3-1)*5),[0,cy,-depth/2]);
      const rad=(outer+inner)/2,kind=i%3;
      const atFront=(x,y,z)=>[Math.cos(mid)*(rad+y)-Math.sin(mid)*x,
        cy+Math.sin(mid)*(rad+y)+Math.cos(mid)*x,z];
      motif(kind,(x,y)=>atFront(x,y,depth/2+.08));
      motif(kind,(x,y)=>{
        const a=mid+y/outer;
        return [(outer+.08)*Math.cos(a),cy+(outer+.08)*Math.sin(a),x];
      });
    }
    for(const z of [-.18,.18])painted(new THREE.TorusGeometry(2.29,.052,10,72),
      '#c58cff',[0,cy,z]);
    for(const a of [0,Math.PI/4,3*Math.PI/4,Math.PI,5*Math.PI/4,7*Math.PI/4]){
      const x=2.70*Math.cos(a),y=cy+2.70*Math.sin(a);
      trim(.68,.22,.91,.087,brass,[x,y,0],[0,0,a]);
      if(a===0||a===Math.PI)
        for(const z of [-.52,.52])painted(SPH(.115,14,10),'#bc9765',[x,y,z]);
    }
    trim(.66,.39,.72,.11,brass,[0,6.56,0]);
    painted(CYL(.25,.16,.43,6),'#b187ea',[0,6.91,0]);
    painted(CONE(.25,.33,6),'#c8a1f5',[0,7.29,0]);
  }
  else if(t==='cactusH'){g.add(CAP(.55,3.4,6,10),'#4a9a4a',{p:[0,2.2,0],j:.05});g.add(CAP(.32,1.2,4,8),'#4a9a4a',{p:[.8,2.4,0],r:[0,0,-.9]});g.add(CAP(.32,1.4,4,8),'#4a9a4a',{p:[.95,3.1,0]});g.add(CAP(.3,1,4,8),'#4a9a4a',{p:[-.75,2,0],r:[0,0,.9]});g.add(SPH(.18,6,4),'#ff8ac0',{p:[0,4.15,0]});}
  else if(t==='palmH'){for(let i=0;i<6;i++)g.add(CYL(.32-i*.03,.36-i*.03,1.2,8),i%2?'#a07848':'#b48a58',{p:[i*.12,.6+i*1.15,0],r:[0,0,-.06]});for(let i=0;i<6;i++){const a=i/6*6.28;g.add(BOX(3,.12,.8),'#5fb847',{p:[.7+Math.cos(a)*1.3,7.2,Math.sin(a)*1.3],r:[0,-a,-.45],j:.06});}g.add(SPH(.32,8,6),'#7a5030',{p:[.9,6.8,.3]});g.add(SPH(.32,8,6),'#7a5030',{p:[.5,6.8,-.3]});}
  else if(t==='museumHouse'){
    const sand='#e3c49b',trimStone='#efd4ab',base='#a79b8d',band='#b9714d';
    const front=3.13;
    trim(10,.79,6.66,.095,base,[0,.395,-.23]);
    trim(9.45,5.26,6.58,.10,sand,[0,3.42,-.16]);
    for(let row=0;row<6;row++){
      const y=.83+(row+.5)*.78;
      for(let col=0;col<7;col++){
        const left=Math.max(-4.73,-4.73+(col-(row%2)*.5)*1.58);
        const right=Math.min(4.73,-4.73+(col+1-(row%2)*.5)*1.58);
        if(right-left>.08)trim(right-left-.035,.75,.13,.045,
          shade(sand,(col+row)%3*3-3),[(left+right)/2,y,front]);
      }
      for(const x of [-4.75,4.75])painted(BOX(.04,.028,6.57),'#c3a480',[x,y+.38,-.16]);
    }
    trim(9.66,.70,6.76,.055,band,[0,5.75,-.16]);
    for(const y of [5.42,6.03])trim(9.79,.16,6.88,.058,shade(band,8),[0,y,-.16]);
    for(let i=0;i<15;i++)trim(.095,.49,.075,.025,shade(band,13),[(i-7)*.63,5.73,3.27]);
    trim(10.05,.35,7.02,.09,trimStone,[0,6.21,-.17]);
    trim(9.59,.26,6.57,.075,sand,[0,6.48,-.17]);
    trim(5.23,1.46,.37,.10,trimStone,[0,6.31,3.32]);
    trim(3.50,.41,.45,.09,trimStone,[0,7.03,3.35]);
    for(let i=0;i<3;i++){
      const depth=1.59-i*.37;
      trim(5.75-i*.19,.26,depth,.075,base,[0,.13+i*.26,3.08+depth*.5]);
    }
    trim(5.42,.35,.86,.065,trimStone,[0,4.89,3.64]);
    for(const side of [-1,1]){
      const x=side*2.08,z=3.69;
      painted(CYL(.39,.47,3.44,24),trimStone,[x,2.72,z]);
      for(const [y,r] of [[.91,.58],[1.10,.51],[4.36,.50],[4.54,.56]])
        painted(CYL(r,r,.17,24),trimStone,[x,y,z]);
      const dx=side*.70;
      trim(1.38,3.58,.21,.058,'#684631',[dx,2.56,3.21]);
      trim(1.00,3.13,.085,.052,'#895b3d',[dx,2.56,3.34]);
      trim(.062,.54,.096,.023,'#d4a45e',[side*.16,2.65,3.41]);
      windowPane(side*3.57,2.81,3.22,.73,2.39,'#9c6f43','#f0b25e');
    }
    const fossil=[];
    for(let i=0;i<=64;i++){
      const t=i/64,theta=t*4.7*Math.PI,r=.051+.72*t;
      fossil.push(new THREE.Vector3(Math.cos(theta)*r,6.16+Math.sin(theta)*r,3.64));
    }
    const coil=new THREE.CatmullRomCurve3(fossil);
    const relief=new THREE.TubeGeometry(coil,72,.145,12,false);
    const p=relief.attributes.position,uv=relief.attributes.uv;
    for(let i=0;i<p.count;i++){
      const t=uv.getX(i),c=coil.getPointAt(t),w=(.29+.73*t)*(1+.105*Math.cos(112*t));
      p.setXYZ(i,c.x+(p.getX(i)-c.x)*w,c.y+(p.getY(i)-c.y)*w,
        c.z+(p.getZ(i)-c.z)*w*.63);
    }
    relief.computeVertexNormals();
    painted(relief,'#b98242',[0,0,0]);
  }
  else if(t==='telescope'){
    const base='#d1b58d',inlay='#ab8b61',wood='#98643e',navy='#283b61',brass='#ba9252';
    painted(CYL(1.55,1.60,.29,44),base,[0,.145,0]);
    masonryRing(1.576,1.40,.185,.20,14,'#d9bf98');
    painted(CYL(1.432,1.432,.058,44),'#e4c9a0',[0,.285,0]);
    trim(1.02,.15,.49,.09,base,[0,.075,1.63]);
    painted(new THREE.TorusGeometry(1.25,.010,7,48),inlay,[0,.317,0],[Math.PI/2,0,0]);
    const rose=new THREE.Shape();
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,r=i%2?.115:i%4===0?.38:.30;
      if(i===0)rose.moveTo(r*Math.cos(a),r*Math.sin(a));else rose.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    rose.closePath();
    painted(new THREE.ShapeGeometry(rose),inlay,[0,.320,.57],[-Math.PI/2,0,0]);
    const legBetween=(a,b,w,color)=>{
      const u=new THREE.Vector3(...a),v=new THREE.Vector3(...b),d=v.clone().sub(u);
      const rotation=new THREE.Euler().setFromQuaternion(new THREE.Quaternion()
        .setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()));
      trim(w,d.length(),w,.044,color,u.clone().lerp(v,.5).toArray(),
        [rotation.x,rotation.y,rotation.z]);
    };
    for(let i=0;i<3;i++){
      const a=(i+.5)*Math.PI*2/3,x=Math.sin(a),z=Math.cos(a);
      legBetween([x*.94,.34,z*.94],[x*.21,2.29,z*.21],.22,wood);
      legBetween([x*.94,.34,z*.94],[x*.87,.55,z*.87],.245,brass);
    }
    painted(CYL(.31,.32,.19,20),brass,[0,2.23,0]);
    painted(CYL(.18,.22,.29,20),brass,[0,2.43,0]);
    const pivot=new THREE.Vector3(0,2.72,.02);
    const direction=new THREE.Vector3(0,.48,.877).normalize();
    const tubeRotation=[Math.atan2(direction.z,direction.y),0,0];
    const along=t=>pivot.clone().addScaledVector(direction,t).toArray();
    for(const side of [-1,1]){
      legBetween([side*.15,2.40,0],[side*.32,2.70,0],.105,brass);
      painted(SPH(.128,14,9),brass,[side*.34,2.73,0]);
    }
    painted(CYL(.35,.235,2.27,32),navy,along(.22),tubeRotation);
    painted(CYL(.366,.359,.13,32),brass,along(1.39),tubeRotation);
    painted(CYL(.277,.273,.060,24),brass,along(-.46),tubeRotation);
    painted(CYL(.27,.265,.055,24),brass,along(-.87),tubeRotation);
    painted(CYL(.16,.18,.30,24),'#293244',along(-1.04),tubeRotation);
    painted(CYL(.173,.170,.07,24),brass,along(-1.20),tubeRotation);
    painted(CYL(.288,.288,.026,28),'#3576a4',along(1.469),tubeRotation);
    painted(new THREE.TorusGeometry(.326,.023,10,32),shade(brass,15),
      along(1.482),[-Math.asin(direction.y),0,0]);
    const glint=along(1.49);
    painted(SPH(.061,12,8),'#a4d9e9',[glint[0]-.09,glint[1]+.07,glint[2]-.04],undefined,[1,.64,.37]);
    painted(CYL(.053,.053,.31,12),brass,[.27,2.43,.14],[0,0,Math.PI/2]);
    painted(CYL(.11,.11,.081,16),brass,[.44,2.43,.14],[0,0,Math.PI/2]);
  }
  else if(t==='snowman'){g.add(SPH(1,12,10),'#ffffff',{p:[0,1,0]});g.add(SPH(.7,12,10),'#ffffff',{p:[0,2.4,0]});g.add(CONE(.12,.6,8),'#ff8a3d',{p:[0,2.4,.8],r:[Math.PI/2,0,0]});g.add(CYL(.5,.5,.6,10),'#2a2a3a',{p:[0,3.2,0]});}
  else if(t==='sakuraPot'){g.add(CYL(.7,.5,1,10),'#c8784a',{p:[0,.5,0]});g.add(CYL(.1,.12,1.6,6),'#7a5030',{p:[0,1.6,0]});g.add(blob(1,2,.15,4,.9),'#ffb0c8',{p:[0,2.7,0],j:.06});}
  else if(t==='sandcastle'){g.add(BOX(2.4,1,2.4),'#f0dca8',{p:[0,.5,0],j:.04});[[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]].forEach(([x,z])=>g.add(CYL(.4,.45,1.6,8),'#e8d098',{p:[x,1.3,z]}));g.add(CYL(.5,.6,1.4,8),'#f0dca8',{p:[0,1.7,0]});g.add(BOX(.05,.5,.3),'#e5483d',{p:[0,2.7,.15]});}
  else if(t==='scarecrow'){g.add(CYL(.1,.1,3,6),'#7a5030',{p:[0,1.5,0]});g.add(BOX(2.2,.15,.15),'#7a5030',{p:[0,2.2,0]});g.add(SPH(.45,10,8),'#f0d8a0',{p:[0,3.1,0]});g.add(CONE(.7,.6,10),'#c8603a',{p:[0,3.6,0]});g.add(BOX(1.2,1,.5),'#e08a3a',{p:[0,2,0]});}
  else if(t==='workbench'){
    const [,top,frame,vise]=WORKBENCH_PALETTES[variant]||WORKBENCH_PALETTES[0];
    const brass='#b89460',wood='#a16e42',pin='#8d5838',metal='#a8aba9';
    trim(6,.57,3,.17,top,[0,2.70,0]);
    for(const z of [-.77,0,.77])grain(0,2.99,z,5.60,.13,shade(top,-8),true);
    for(const side of [-1,1]){
      const x=side*2.38;
      for(const z of [-1.05,1.05])trim(.56,2.53,.54,.09,frame,[x,1.265,z]);
      for(const y of [.53,1.99])trim(.125,.13,.04,.019,pin,[x,y,1.34]);
      trim(.22,1.14,.23,.05,frame,[side*1.98,2.00,1.03],[0,0,-side*.66]);
      trim(.32,1.83,.34,.08,frame,[x,3.80,-1.12]);
    }
    trim(4.64,.22,2.44,.08,frame,[0,.66,0]);
    trim(4.68,1.57,.18,.055,frame,[0,3.80,-1.13]);
    for(let row=0;row<4;row++)for(let col=0;col<10;col++)
      painted(CYL(.041,.041,.018,10),shade(frame,-42),[(col-4.5)*.438,3.23+row*.35,-1.03],[Math.PI/2,0,0]);
    trim(1.38,.37,.59,.082,'#c38a52',[-.73,.96,.14],[0,.16,0]);
    trim(1.18,.27,.51,.07,'#d09b60',[.70,.91,.44],[0,.24,0]);
    painted(CYL(.16,.16,.75,16),'#c89a58',[-1.46,4.01,-.83],[0,0,Math.PI/2]);
    trim(.12,.58,.12,.043,wood,[-1.46,3.66,-.83]);
    const blade=new THREE.Shape();
    blade.moveTo(-.44,-.12);blade.lineTo(.94,-.12);blade.lineTo(.94,.23);blade.lineTo(-.44,.10);
    blade.closePath();
    painted(new THREE.ExtrudeGeometry(blade,{depth:.045,bevelEnabled:false}),metal,[.35,3.78,-.90],[0,0,.09]);
    for(let i=0;i<9;i++)painted(CONE(.062,.11,3),metal,
      [-.06+i*.139,3.623+i*.011,-.88],[0,0,Math.PI]);
    trim(.31,.44,.12,.09,'#a76544',[1.39,3.84,-.87],[0,0,.15]);
    trim(.14,.23,.05,.048,'#694934',[1.42,3.84,-.795],[0,0,.15]);
    trim(.76,.43,.73,.10,vise,[-2.25,2.81,1.35]);
    for(const z of [1.20,1.51])trim(.63,.09,.22,.035,brass,[-2.25,3.04,z]);
    painted(SPH(.14,12,8),brass,[-2.25,2.75,1.77]);
    painted(CYL(.046,.046,.50,12),brass,[-2.25,2.60,1.80]);
    for(const y of [2.34,2.85])painted(SPH(.072,12,8),brass,[-2.25,y,1.80]);
  }
  else if(t==='storeHouse'){
    const [,wall,roof]=STORE_PALETTES[variant]||STORE_PALETTES[0];
    const W=5.6,D=4.6,h=5.4,slope=.12;
    const height=x=>h-slope*x;
    siding(W*2,D*2,height(W),wall,true);
    plinth(W*2+.39,D*2+.39,'#a6927d');
    // Extend the planks up to the single sloping roof plane.
    for(let i=0;i<20;i++){
      const pitch=W*2/20,x=(i-9.5)*pitch,low=height(W)-.06;
      const end=height(x-pitch/2)+.08;
      for(const side of [-1,1])
        trim(pitch-.025,end-low,.12,.028,shade(wall,(i%3-1)*4),[x,(low+end)/2,side*(D+.05)]);
    }
    trim(.20,height(-W)-height(W),D*2,.055,wall,[-W,(height(-W)+height(W))/2,0]);
    trim(W*2+1.18,.33,D*2+1.1,.13,roof,[0,h+.20,0],[0,0,-Math.atan(slope)]);
    for(let i=0;i<9;i++){
      const x=(i-4)*1.34;
      trim(.087,.084,D*2+1.0,.032,shade(roof,14),[x,height(x)+.41,0],[0,0,-Math.atan(slope)]);
    }
    const z=D+.15,wood='#815433',doorColor='#68422e',iron='#4c4035';
    for(const side of [-1,1]){
      const x=side*(W-.26);
      trim(.44,height(x)-.63,.40,.06,shade(wall,-10),[x,(height(x)+.63)/2,z]);
      trim(.28,1.39,.20,.048,wall,[side*4.79,height(x)-.70,z+.12],[0,0,-side*.72]);
      const dx=side*1.13;
      trim(2.22,3.78,.25,.07,doorColor,[dx,1.89,z+.03]);
      for(let i=0;i<4;i++)trim(.024,3.56,.032,.009,shade(doorColor,-12),
        [dx+(i-1.5)*.39,1.87,z+.177]);
      for(const y of [.51,3.28]){
        trim(1.99,.22,.14,.048,wood,[dx,y,z+.19]);
        for(const off of [-.83,.83])painted(SPH(.062,10,7),iron,[dx+off,y,z+.277]);
      }
      trim(.22,2.84,.14,.05,wood,[dx,1.89,z+.195],[0,0,side*.62]);
      trim(.21,.67,.09,.05,iron,[side*.24,1.83,z+.25]);
      trim(.083,.48,.10,.029,'#81705c',[side*.24,1.83,z+.335]);
    }
    trim(4.85,.25,.39,.063,wood,[0,3.95,z+.09]);
    trim(1.31,.70,.19,.07,wood,[3.73,3.99,z]);
    trim(1.14,.53,.09,.039,iron,[3.73,3.99,z+.14]);
    for(const y of [3.81,3.98,4.15])trim(1.12,.071,.055,.022,'#ac754b',[3.73,y,z+.203]);
    trim(1.78,.85,.20,.14,'#ae7843',[0,4.55,z+.02]);
    const icon=[[-.37,4.61],[0,4.83],[.37,4.61],[.37,4.28],[0,4.08],[-.37,4.28],[-.37,4.61],[0,4.40],[.37,4.61]];
    const stroke=(points)=>painted(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
      points.map(([x,y])=>new THREE.Vector3(x,4.55+(y-4.45)*.86,z+.136)),
      false,'catmullrom',0),30,.026,8,false),doorColor,[0,0,0]);
    stroke(icon);stroke([[0,4.40],[0,4.08]]);
  }
  else if(t==='shopHouse'){
    const W=5.6,D=4.6,WH=5.4,frame='#fff0d2',glass='#91cdd4';
    const [,wall,accent]=SHOP_PALETTES[variant]||SHOP_PALETTES[0];
    siding(W*2,D*2,WH,wall);
    plinth(W*2+.4,D*2+.4,'#c4a17a');
    trim(W*2+.8,.33,D*2+.8,.10,frame,[0,WH+.16,0]);
    tiledRoof(W*2+.76,D+.32,1.34,WH+.30,0,accent);
    gables(W,D,WH+.3,1.3,'#b98658');
    for(let i=0;i<10;i++){
      const pitch=(W*2+.65)/10,x=(i-4.5)*pitch,color=i%2?accent:frame;
      trim(pitch,.15,1.83,.035,color,[x,4.91,D+.79],[.32,0,0]);
      painted(SPH(1,16,10),color,[x,4.62,D+1.65],undefined,[pitch/2,.28,.10]);
      painted(BOX(pitch,.20,.15),color,[x,4.70,D+1.65]);
    }
    door(0,1.97,D+.13,2.13,3.92,'#344661',frame);
    windowPane(0,2.84,D+.37,1.28,1.14,'#344661',glass);
    painted(SPH(.12,10,7),'#dca84b',[.67,1.87,D+.42]);
    for(const x of [-3.29,3.29])windowPane(x,2.71,D+.17,2.94,2.13,frame,glass);
    const sy=WH+1.13,z=D+.31;
    trim(3.12,.94,.26,.11,'#ab7448',[0,sy-.12,z]);
    painted(SPH(1,20,12),'#ab7448',[0,sy+.21,z],undefined,[1.38,.62,.14]);
    trim(2.83,.68,.12,.065,'#c48a52',[0,sy-.12,z+.13]);
    painted(SPH(1,20,12),'#c48a52',[0,sy+.20,z+.11],undefined,[1.24,.49,.09]);
    trim(.90,.38,.10,.07,frame,[0,sy-.02,z+.245]);
    for(const x of [-.22,0,.22])trim(.065,.21,.014,.01,'#95633e',[x,sy-.023,z+.304]);
    for(const side of [-1,1]){
      painted(BOX(.077,.29,.08),frame,[side*.26,sy+.225,z+.245],[0,0,side*.36]);
      painted(SPH(.095,10,8),'#d9aa58',[side*1.13,sy-.10,z+.22]);
    }
    painted(BOX(.43,.072,.08),frame,[0,sy+.35,z+.245]);
  }
  else if(t==='chair'){
    const wood=['#cd914a','#e9d6ae','#875134'][variant===80||variant===81?variant-79:0];
    function part(w,h,d,r,x,y,z,rotation=0,back=false){
      const s=new THREE.Shape(),a=w/2-r,b=h/2-r;
      s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);
      if(back)s.quadraticCurveTo(0,b-.14,-a,b);
      else s.lineTo(-a,b);
      s.closePath();
      const geom=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:4,curveSegments:10});
      g.add(geom.translate(0,0,r-d/2),wood,{p:[x,y,z],r:[rotation,0,0]});
    }
    for(const x of [-.57,.57]){
      part(.29,1.28,.29,.13,x,.66,.57,-.05);
      part(.29,2.55,.29,.13,x,1.28,-.60,-.06);
      part(.19,.19,1.08,.085,x,.54,0);
    }
    part(1.58,.28,1.58,.13,0,1.29,0);
    part(1.27,.20,.20,.09,0,.54,.56);
    part(1.54,.65,.31,.14,0,2.57,-.67,-.06,true);
  }
  else if(t==='table'){
    const wood=['#cd914a','#e9d6ae','#875134'][variant===80||variant===81?variant-79:0];
    // The tabletop stays at y=2.45 for decorations placed on top.
    const profile=[[0,2.10],[1.59,2.10],[1.71,2.13],[1.78,2.20],[1.8,2.28],
      [1.78,2.36],[1.71,2.42],[1.59,2.45],[0,2.45]];
    g.add(new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),32),wood);
    g.add(CYL(1.43,1.39,.27,28),shade(wood,-10),{p:[0,2,0]});
    for(const x of [-1,1])for(const z of [-1,1]){
      g.add(new THREE.CapsuleGeometry(.18,1.75,5,12),wood,
        {p:[x*.99,1.05,z*.99],r:[-z*.12,0,x*.12]});
    }
  }
  else if(t==='nightstand'){
    const wood=['#cd914a','#e9d6ae','#875134'][variant===80||variant===81?variant-79:0];
    function part(w,h,d,r,x,y,z,tone=0){
      const s=new THREE.Shape(),a=w/2-r,b=h/2-r;
      s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
      const geom=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:3});
      const color=shade(wood,tone);
      g.add(geom.translate(0,0,r-d/2),color,{p:[x,y,z]});
    }
    for(const x of [-.75,.75])for(const z of [-.60,.60])part(.34,1.65,.33,.145,x,.825,z);
    part(1.96,.27,1.65,.12,0,1.72,0,6);
    part(1.23,.20,1.33,.075,0,.38,0,-3);
    for(const x of [-.77,.77])part(.18,1.16,1.06,.05,x,.97,0,-6);
    part(1.34,1.14,.16,.055,0,.97,-.60,-12);
    part(1.32,.20,1.25,.06,0,1.08,0,-6);
    part(1.19,.44,.16,.075,0,1.36,.57,3);
    g.add(SPH(.115,14,10),wood,{p:[0,1.36,.71],s:[1,1,.84]});
  }
  else if(t==='bed'){
    const style=variant>=60&&variant<80?variant-60:0;
    const frame=Math.floor(style/5);
    const quilt=['#91975e','#c8af8a','#88abc2','#aa94b6','#bc765b'][style%5];
    const oak=frame===1?'#d6ab73':'#c68a45';
    const ivory='#eee0c5';
    function cushion(w,h,d,r,color,x,y,z,arch=0){
      const s=new THREE.Shape(),a=w/2-r,b=h/2-r;
      s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);
      s.quadraticCurveTo(0,b+arch,-a,b);s.closePath();
      const form=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:3,curveSegments:10});
      g.add(form.translate(0,0,r-d/2),color,{p:[x,y,z]});
    }
    const base=frame===1?.44:.64;
    for(const x of [-1.28,1.28])for(const z of [-2.16,2.16]){
      const h=frame===0?(z<0?2.55:1.28):frame===2&&z<0?2.44:base;
      cushion(.32,h,.32,.1,oak,x,h/2,z);
    }
    cushion(2.95,.39,4.85,.13,frame===3?ivory:oak,0,base,0);
    if(frame===1){
      for(let i=0;i<4;i++)cushion(2.87,.17,.19,.05,oak,0,1.04+i*.28,-2.3);
      for(const x of [-1.23,1.23])cushion(.18,1.56,.19,.05,oak,x,1.02,-2.38);
    }else if(frame===2){
      cushion(2.68,1.52,.30,.09,oak,0,1.70,-2.28,.48);
      cushion(2.28,1.23,.20,.07,'#b08a55',0,1.69,-2.08,.37);
      for(let i=-6;i<=6;i++)for(let j=0;j<5;j++){
        const y=1.22+j*.22;
        g.add(SPH(.105,7,5),(i+j)%2?'#e4be83':'#cda465',{p:[i*.16,y,-1.975],s:[1,.78,.25]});
      }
    }else{
      cushion(2.82,1.7,frame===3?.46:.3,frame===3?.19:.10,frame===3?'#e3ca9f':oak,0,1.65,-2.26,frame===0?.55:0);
      if(frame===0)cushion(2.82,.84,.3,.10,oak,0,.85,2.28,.34);
    }
    cushion(2.70,.43,4.52,.17,ivory,0,base+.35,0);
    cushion(2.73,.32,3.03,.14,quilt,0,base+.66,.67);
    for(const x of [-.69,0,.69])g.add(BOX(.014,.012,2.73),shade(quilt,-12),{p:[x,base+.826,.67]});
    for(const z of [-.30,.35,1,1.65])g.add(BOX(2.47,.012,.014),shade(quilt,-12),{p:[0,base+.827,z]});
    cushion(1.84,.34,.86,.15,'#fff0d4',0,base+.72,-1.55);
    cushion(.95,.24,.47,.10,quilt,0,base+.89,-1.18);
  }
  else if(t==='shelf'){
    const wood=['#cd914a','#e9d6ae','#875134'][variant===80||variant===81?variant-79:0];
    function board(w,h,d,r,x,y,z,tone=0){
      const s=new THREE.Shape(),a=w/2-r,b=h/2-r;
      s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
      const geom=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,
        bevelSize:r,bevelThickness:r,bevelSegments:4});
      g.add(geom.translate(0,0,r-d/2),shade(wood,tone),{p:[x,y,z]});
    }
    for(const x of [-1.32,1.32])for(const z of [-.40,.40]){
      board(.33,.46,.32,.14,x,.23,z);
    }
    for(const x of [-1.52,1.52])board(.32,3.75,1.18,.145,x,2.25,0);
    board(3.12,3.65,.19,.075,0,2.25,-.50,-14);
    board(3.4,.34,1.24,.15,0,4.23,0,5);
    board(3.29,.29,1.2,.13,0,.49,0,3);
    for(const y of [1.66,2.89])board(2.9,.19,1.11,.085,0,y,.02,2);
  }
  else if(t==='pot'||t==='bigPlant'||t==='budPot'){
    const finish=variant>=80&&variant<=82?variant-79:0;
    const clay=['#cb7449','#e9d2ac','#8eafc2','#b39ab8'][finish],ivory='#f1e1bd';
    const shape=[[0,.08],[.49,.08],[.56,.17],[.63,.40],[.67,.65],[.68,.88],
      [.71,.94],[.77,.98],[.78,1.04],[.75,1.10],[.69,1.11],[.63,1.07],[.60,.91],[0,.91]];
    const lathe=points=>new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),48);
    g.add(lathe(shape),clay,{j:.035});
    g.add(lathe([[0,0],[.59,0],[.66,.03],[.71,.12],[.72,.18],[.69,.21],
      [.64,.19],[.61,.09],[0,.09]]),shade(clay,-6),{j:.025});
    g.add(CYL(.59,.59,.065,28),'#61422b',{p:[0,.937,0],j:.12});
    function stamp(a,y,w,h,color){
      const radius=(y<.40?.56+(y-.17)*(.07/.23):y<.65?.63+(y-.40)*(.04/.25):.67+(y-.65)*(.01/.23))+.009;
      g.add(SPH(1,8,6),color,{p:[radius*Math.sin(a),y,radius*Math.cos(a)],
        r:[0,a,0],s:[w,h,.025],j:0});
    }
    if(finish===1){
      for(let i=0;i<9;i++){
        const a=i*Math.PI*2/9,y=.48+i%2*.21;
        for(let k=0;k<5;k++){
          const petal=k*Math.PI*2/5;
          stamp(a+.069*Math.sin(petal),y+.047*Math.cos(petal),.030,.030,'#d7a247');
        }
        stamp(a,y,.023,.023,'#977031');
        stamp(a+.25,.64-i%2*.21,.047,.018,'#83915e');
        stamp(a+.29,.66-i%2*.21,.019,.042,'#83915e');
      }
    }
    if(finish===2){
      for(const center of [.49,.61]){
        const points=Array.from({length:128},(_,i)=>{
          const a=i*Math.PI/64,y=center+.030*Math.sin(6*a);
          const r=.63+(y-.40)*(.04/.25)+.009;
          return new THREE.Vector3(r*Math.sin(a),y,r*Math.cos(a));
        });
        g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),128,.014,5,true),ivory,{j:0});
      }
    }
    if(finish===3){
      for(let row=0;row<3;row++)for(let i=0;i<12;i++){
        stamp((i+row*.5)*Math.PI/6,.37+row*.20,.027,.027,ivory);
      }
    }
    if(t==='budPot'){
      for(let i=0;i<g.P.length;i++)g.P[i]*=.76;
      g.add(CYL(.038,.065,.41,10),'#789536',{p:[0,.91,0]});
      for(const side of [-1,1])g.add(SPH(1,16,10),'#a1bb42',{
        p:[side*.20,1.13,0],s:[.25,.087,.145],r:[0,0,side*.30],j:.025
      });
      g.add(SPH(1,14,9),'#b5ca4d',{p:[.055,1.26,.015],s:[.057,.14,.042],r:[0,0,-.32],j:.025});
    }else if(t==='bigPlant'){
      for(let i=0;i<g.P.length;i++)g.P[i]*=1.48;
      for(let i=0;i<8;i++){
        const a=i*2.39996,r=.34+i%3*.18;
        const x=Math.sin(a)*r,z=Math.cos(a)*r, y=2.12+i%4*.43;
        const start=new THREE.Vector3(x*.22,1.37,z*.22);
        const end=new THREE.Vector3(x,y,z);
        const stem=new THREE.QuadraticBezierCurve3(start,new THREE.Vector3(x*.46,y-.35,z*.46),end);
        g.add(new THREE.TubeGeometry(stem,8,.046,6,false),'#648043');
        const length=.59+i%3*.07;
        if(finish===2){
          const leaf=new THREE.Shape();
          leaf.moveTo(0,-.66);
          leaf.bezierCurveTo(.23,-.61,.46,-.45,.49,-.25);
          leaf.lineTo(.18,-.32);
          leaf.quadraticCurveTo(.49,-.17,.49,.02);
          leaf.lineTo(.15,-.10);
          leaf.quadraticCurveTo(.53,.10,.43,.30);
          leaf.lineTo(.15,.13);
          leaf.quadraticCurveTo(.48,.43,.32,.58);
          leaf.quadraticCurveTo(.13,.78,0,.53);
          leaf.quadraticCurveTo(-.18,.76,-.37,.51);
          leaf.lineTo(-.13,.15);
          leaf.quadraticCurveTo(-.59,.39,-.44,.06);
          leaf.lineTo(-.14,-.10);
          leaf.quadraticCurveTo(-.52,.01,-.43,-.27);
          leaf.lineTo(-.17,-.31);
          leaf.quadraticCurveTo(-.37,-.45,0,-.66);
          const hole=new THREE.Path();
          hole.absellipse(.09,.33,.042,.097,0,Math.PI*2,true,-.26);
          leaf.holes.push(hole);
          const geometry=new THREE.ExtrudeGeometry(leaf,{depth:.021,bevelEnabled:false,curveSegments:12});
          const variegation=(px,py,pz)=>px-x+(.08*Math.sin(py*19)+.06*Math.sin(pz*20))>0
            ?(i%2?'#eee5bd':'#f6eed4'):(i%2?'#578942':'#759b4a');
          g.add(geometry,variegation,{p:[x,y,z],r:[-.40,a,.5],s:[length,length*1.22,length],j:.07});
        }else{
          const green=['#688c43','#83a550','#547b3a'][i%3];
          g.add(SPH(1,16,11),green,{p:[x*1.24,y,z*1.24],r:[-.45,a,.42],s:[.32,.095,length],j:.035});
        }
      }
    }else for(let i=0;i<10;i++){
      const a=i*2.39996,reach=.27+i%4*.085,y=1.57+i%3*.19;
      const x=Math.sin(a)*reach,z=Math.cos(a)*reach;
      g.add(SPH(1,9,7),'#657b35',{p:[x*.40,1.28,z*.40],s:[.032,.36,.032],
        r:[z*.9,0,-x*.9]});
      for(let tier=0;tier<2;tier++){
        const spread=tier?1.1:1.57;
        const color=['#8ca94f','#a7bb62','#769246'][(i+tier)%3];
        g.add(SPH(1,12,8),color,{p:[x*spread,y-tier*.29,z*spread],
          r:[.34,a,.25],s:[.23,.068,.34],j:.035});
      }
    }
  }
  else if(t==='rug'){
    const color=variant>=80&&variant<=82?variant-79:0;
    const yarn=['#92996a','#a68eba','#88a5bd','#ce939d'][color];
    const ivory='#ebd8ac';
    g.add(CYL(2.56,2.56,.06,64),shade(yarn,-8),{p:[0,.03,0],j:0});
    for(let ring=1;ring<=21;ring++){
      const radius=ring*.118,segments=Math.max(16,ring*5);
      const cord=new THREE.TorusGeometry(radius,.064,6,segments);
      g.add(cord,(x,y,z)=>{
        const angle=Math.atan2(z,x);
        const crossSection=Math.atan2((.062-y)/.49,Math.hypot(x,z)-radius);
        const twist=Math.sin(angle*Math.floor(segments/2)+7*crossSection);
        return shade(yarn,Math.round(twist*9));
      },{p:[0,.062,0],r:[Math.PI/2,0,0],s:[1,1,.49],j:0});
    }
    g.add(new THREE.TorusGeometry(2.55,.068,8,72),ivory,
      {p:[0,.062,0],r:[Math.PI/2,0,0],s:[1,1,.61],j:0});
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24;
      g.add(SPH(.055,8,6),'#f5e6c6',{p:[2.46*Math.cos(a),.098,2.46*Math.sin(a)],
        r:[0,-a,0],s:[.44,.32,1.28],j:0});
    }
  }
  else if(t==='lampF'){
    const finish=variant===80||variant===81?variant-79:0;
    const wood=['#cd914a','#e9d6ae','#875134'][finish];
    const fabric=['#f5e4be','#a5ae81','#d9c2a5'][finish];
    const profile=[[0,0],[.55,0],[.64,.05],[.65,.12],[.61,.24],[.51,.33],
      [.30,.38],[.15,.38],[.13,.52],[.14,.61],[.18,.64],[.19,.70],
      [.17,.77],[.13,.79],[.14,.89],[.20,1.10],[.21,1.24],[.17,1.43],
      [.13,1.59],[.17,1.64],[.19,1.71],[.16,1.79],[.13,1.82],
      [.14,1.92],[.20,2.14],[.21,2.29],[.17,2.47],[.13,2.67],
      [.17,2.70],[.19,2.77],[.16,2.84],[.13,2.87],[.12,3.37],[0,3.37]];
    g.add(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),28),wood,{j:0});
    g.add(CYL(.52,.83,1.05,32,1,true),fabric,{p:[0,3.58,0],j:0});
    g.add(CYL(.495,.805,1.01,32,1,true).scale(-1,1,1),shade(fabric,8),{p:[0,3.58,0],j:0});
    for(const [r,y] of [[.52,4.105],[.83,3.055]]){
      g.add(new THREE.TorusGeometry(r,.036,8,32),shade(fabric,-8),{p:[0,y,0],r:[Math.PI/2,0,0],j:0});
    }
    g.add(SPH(.19,12,8),'#fff3c9',{p:[0,3.39,0],j:0});
  }
  else if(t==='wardrobe'){
    const wood=['#cd914a','#e9d6ae','#875134'][variant===80||variant===81?variant-79:0];
    function board(w,h,d,r,x,y,z,tone=0){
      const s=new THREE.Shape(),a=w/2-r,b=h/2-r;
      s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
      const geom=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,
        bevelSize:r,bevelThickness:r,bevelSegments:4});
      g.add(geom.translate(0,0,r-d/2),shade(wood,tone),{p:[x,y,z]});
    }
    for(const x of [-1.37,1.37])for(const z of [-.67,.67]){
      board(.44,.52,.43,.19,x,.26,z);
    }
    board(3.36,4.66,1.76,.14,0,2.84,-.04,-9);
    board(3.60,.40,1.93,.17,0,.62,0,2);
    board(3.45,.25,1.84,.11,0,5.18,0,-5);
    board(3.60,.38,1.96,.17,0,5.46,0,4);
    for(const side of [-1,1]){
      const x=side*.70;
      board(1.36,4.15,.22,.095,x,2.91,.91);
      board(.98,3.58,.10,.043,x,2.91,1.01,-8);
      for(const edge of [-1,1]){
        board(.16,3.99,.14,.060,x+edge*.59,2.91,1.035,4);
        board(1.15,.25,.14,.060,x,2.91+edge*1.91,1.035,4);
      }
      g.add(SPH(.13,14,10),wood,{p:[side*.20,2.87,1.13],s:[1,1,.80]});
    }
  }
  else if(t==='sewingTable'||t==='sewing'){
    const standalone=t==='sewing';
    const style=!standalone&&variant>=80&&variant<=87?variant-80:0;
    const wood=['#cd914a','#cd914a','#e9d6ae','#e9d6ae','#e9d6ae','#875134','#875134','#875134'][style];
    const machine=['#f1deb6','#9ba676','#aa94b6','#88abc2','#cc8b98','#f1deb6','#88abc2','#536643'][style];
    const brass='#b18a4a';
    function block(w,h,d,r,x,y,z,color){
      const s=new THREE.Shape(),a=w/2-r,b=h/2-r;
      s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
      const g3=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,
        bevelSize:r,bevelThickness:r,bevelSegments:4});
      g.add(g3.translate(0,0,r-d/2),color,{p:[x,y,z],j:.02});
    }
    if(!standalone){
      for(const x of [-1.42,1.42])for(const z of [-.69,.69]){
        block(.34,2.11,.35,.13,x,1.055,z,wood);
        block(.40,.25,.41,.10,x,.125,z,shade(wood,-12));
      }
      block(3.45,.31,1.87,.14,0,2.24,0,wood);
      block(2.83,.49,1.48,.12,0,1.85,.03,shade(wood,-12));
      block(1.89,.36,.15,.07,.27,1.88,.78,wood);
      g.add(SPH(.103,12,8),'#a56b36',{p:[.30,1.88,.89]});
      block(2.96,.20,1.52,.085,0,.53,0,wood);
      g.add(CYL(.66,.56,.31,22),'#b67f43',{p:[.13,.79,.03],s:[1,1,.75]});
      for(const [i,c] of ['#d9ad55','#89925e','#ba7d69'].entries()){
        block(.27,.20,.51,.08,-.23+i*.31,.98,.03,c);
      }
    }
    const machineStart=g.P.length;
    block(1.88,.18,.90,.075,.45,2.49,-.10,machine);
    block(.46,.95,.57,.18,.95,3.04,-.13,machine);
    block(1.59,.34,.57,.155,.47,3.48,-.13,machine);
    block(.35,.54,.52,.155,-.25,3.30,-.13,machine);
    g.add(CYL(.017,.017,.42,8),'#b8abad',{p:[-.26,2.87,-.08]});
    g.add(BOX(.32,.026,.28),'#9b8c7f',{p:[-.26,2.595,-.08]});
    g.add(new THREE.TorusGeometry(.26,.035,8,24),brass,{p:[1.24,3.38,-.13],r:[0,Math.PI/2,0]});
    g.add(CYL(.06,.06,.21,10),brass,{p:[1.17,3.38,-.13],r:[0,0,Math.PI/2]});
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      g.add(BOX(.03,.24,.034),brass,{p:[1.24,3.38+.12*Math.cos(a),-.13+.12*Math.sin(a)],r:[a,0,0]});
      g.add(SPH(.051,9,6),'#e8b342',{p:[.87+.075*Math.sin(a),3.32+.075*Math.cos(a),.17],s:[1,1,.22]});
    }
    g.add(SPH(.038,9,6),'#bb7f36',{p:[.87,3.32,.18],s:[1,1,.25]});
    g.add(CYL(.10,.10,.20,14),'#c78978',{p:[.85,3.74,-.13]});
    for(const y of [3.64,3.84])g.add(CYL(.121,.121,.032,14),brass,{p:[.85,y,-.13]});
    if(standalone){
      for(let i=machineStart;i<g.P.length;i+=3){
        g.P[i]-=.45;
        g.P[i+1]-=2.40;
        g.P[i+2]+=.10;
      }
    }else{
      block(.52,.57,.28,.05,-.96,2.71,-.26,'#b47d49');
      for(const [i,c] of ['#899abb','#e1b95a','#a6a16c','#a181a9'].entries()){
        g.add(CYL(.080,.080,.17,12),c,{p:[-1.09+i%2*.22,2.61+Math.floor(i/2)*.23,-.09]});
      }
      g.add(SPH(.14,12,8),'#d29b83',{p:[-1.40,2.48,.02],s:[1,.64,1]});
      g.add(BOX(.49,.026,.69),'#f2dbac',{p:[-.26,2.57,.31]});
      g.add(BOX(.49,.026,.55),'#f2dbac',{p:[-.26,2.27,.94],r:[Math.PI*.44,0,0]});
      g.add(BOX(.18,.024,.18),'#d99278',{p:[-.26,2.275,.962],r:[Math.PI*.44,0,.78]});
    }
  }
  else if(t==='sofa'){
    const finish=variant>=80&&variant<=82?variant-79:0;
    const fabric=['#92996a','#a68eba','#88a5bd','#ce939d'][finish];
    function cushion(w,h,d,r,x,y,z,tone=0,tilt=0){
      const profile=new THREE.Shape(),a=w/2-r,b=h/2-r;
      profile.moveTo(-a,-b);profile.lineTo(a,-b);profile.lineTo(a,b);
      profile.lineTo(-a,b);profile.closePath();
      const form=new THREE.ExtrudeGeometry(profile,{depth:d-2*r,
        bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:5});
      g.add(form.translate(0,0,r-d/2),shade(fabric,tone),
        {p:[x,y,z],r:[tilt,0,0],j:.028});
    }
    cushion(4.52,.62,2.02,.24,0,.68,0,-9);
    cushion(4.08,1.80,.56,.24,0,1.57,-.70,-11,-.08);
    for(const side of [-1,1]){
      cushion(.67,1.39,2.06,.28,side*1.96,1.15,0,-3);
      cushion(1.60,.55,1.60,.245,side*.818,1.12,.17,4);
      cushion(1.59,1.42,.59,.27,side*.818,1.99,-.56,2,-.09);
      for(const z of [-.71,.71]){
        g.add(CYL(.16,.109,.44,12),'#cd914a',{p:[side*1.79,.211,z],r:[-z*.13,0,side*.09]});
      }
    }
  }
  else if(t==='desk'){
    const wood=['#cd914a','#e9d6ae','#875134'][variant===80||variant===81?variant-79:0];
    function board(w,h,d,r,x,y,z,tone=0){
      const s=new THREE.Shape(),a=w/2-r,b=h/2-r;
      s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
      const form=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,
        bevelSize:r,bevelThickness:r,bevelSegments:4});
      g.add(form.translate(0,0,r-d/2),shade(wood,tone),{p:[x,y,z],j:.025});
    }
    board(3.4,.28,1.8,.12,0,2.21,0,4);
    board(2.98,.25,.17,.075,0,2.43,-.77);
    board(2.93,.52,.13,.05,0,1.76,-.69,-12);
    board(2.86,.44,1.34,.09,0,1.86,0,-8);
    for(const side of [-1,1]){
      for(const z of [-.69,.69])board(.28,2.15,.28,.12,side*1.46,1.075,z);
      board(.12,.90,1.26,.05,side*1.46,1.57,0,-6);
      board(1.27,.37,.14,.062,side*.69,1.88,.755,2);
      g.add(SPH(.096,12,8),wood,{p:[side*.69,1.88,.852],s:[1,1,.84],j:0});
    }
  }
  else if(t==='stool'){
    const wood=['#cd914a','#e9d6ae','#875134'][variant===80||variant===81?variant-79:0];
    const profile=[[0,1.13],[.68,1.13],[.77,1.17],[.81,1.24],[.82,1.34],
      [.79,1.44],[.72,1.50],[.64,1.52],[0,1.52]];
    g.add(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),32),wood,{j:.02});
    for(const side of [-1,1]){
      for(const z of [-1,1]){
        g.add(new THREE.CapsuleGeometry(.132,.99,5,12),wood,
          {p:[side*.405,.61,z*.405],r:[-z*.15,0,side*.15],j:.02});
      }
      g.add(CYL(.075,.075,.87,14),shade(wood,-6),
        {p:[0,.48,side*.425],r:[0,0,Math.PI/2],j:0});
      g.add(CYL(.075,.075,.87,14),shade(wood,-6),
        {p:[side*.425,.48,0],r:[Math.PI/2,0,0],j:0});
    }
  }
  else if(t==='clockF'){
    const finish=variant>=80&&variant<=82?variant-79:0;
    const wood=['#cd914a','#e9d6ae','#875134','#587985'][finish],brass='#c59a50';
    function panel(w,h,d,r,x,y,z,color,arch=0){
      const s=new THREE.Shape(),a=w/2-r,b=h/2-r;
      s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b-arch);
      s.bezierCurveTo(a*.42,b-arch,a*.38,b,-0.02,b);
      s.bezierCurveTo(-a*.40,b,-a*.47,b-arch,-a,b-arch);
      s.closePath();
      const form=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,
        bevelSize:r,bevelThickness:r,bevelSegments:4,curveSegments:12});
      g.add(form.translate(0,0,r-d/2),color,{p:[x,y,z],j:.02});
    }
    for(const x of [-.59,.59])for(const z of [-.30,.30]){
      panel(.32,.33,.31,.10,x,.165,z,shade(wood,-10));
    }
    panel(1.69,.31,1.00,.13,0,.43,0,wood);
    panel(1.52,.19,.89,.08,0,.65,0,shade(wood,-6));
    panel(1.39,3.95,.84,.13,0,2.61,0,wood,.23);
    panel(1.76,.70,1.02,.15,0,4.75,0,wood,.33);
    panel(1.17,2.00,.17,.07,0,1.76,.438,shade(wood,6),.26);
    panel(.91,1.71,.09,.038,0,1.75,.520,'#665344',.23);
    g.add(BOX(.044,1.00,.029),brass,{p:[0,1.91,.587],j:0});
    g.add(CYL(.215,.215,.05,24),brass,{p:[0,1.37,.587],r:[Math.PI/2,0,0],j:0});
    g.add(BOX(.075,.65,.018),'#a0907b',{p:[.23,2.01,.576],r:[0,0,-.60],j:0});
    g.add(SPH(.062,12,8),brass,{p:[-.48,1.65,.57],j:0});
    for(const y of [1.18,2.27])g.add(CYL(.028,.028,.16,10),brass,{p:[.52,y,.55],j:0});
    const faceY=3.68;
    g.add(CYL(.61,.61,.13,32),shade(wood,8),{p:[0,faceY,.46],r:[Math.PI/2,0,0],j:0});
    g.add(CYL(.54,.54,.035,32),'#f1dfb9',{p:[0,faceY,.535],r:[Math.PI/2,0,0],j:0});
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      g.add(BOX(.033,.085,.020),'#704b34',{p:[.465*Math.sin(a),faceY+.465*Math.cos(a),.563],r:[0,0,-a],j:0});
    }
    for(const [a,length,width] of [[-.94,.31,.064],[.95,.42,.043]]){
      g.add(BOX(width,length,.026),'#573c2a',{p:[Math.sin(a)*length/2,faceY+Math.cos(a)*length/2,.58],r:[0,0,-a],j:0});
    }
    g.add(SPH(.064,12,8),'#624230',{p:[0,faceY,.59],s:[1,1,.45],j:0});
  }
  else if(t==='piano'){
    const finish=variant>=80&&variant<=84?variant-79:0;
    const wood=['#cd914a','#e9d6ae','#875134','#596e81','#7e9066','#3a3838'][finish];
    const textile=['#92996a','#a68eba','#d5c0a3','#88a5bd','#efe0c4','#ce939d'][finish];
    const gold='#cda14d';
    function panel(w,h,d,r,x,y,z,color){
      const s=new THREE.Shape(),a=w/2-r,b=h/2-r;
      s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
      const geom=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,
        bevelSize:r,bevelThickness:r,bevelSegments:4});
      g.add(geom.translate(0,0,r-d/2),color,{p:[x,y,z],j:.023});
    }
    panel(3.62,3.42,1.26,.16,0,1.91,-.64,wood);
    panel(3.91,.24,1.48,.11,0,3.68,-.61,shade(wood,5));
    panel(3.67,.25,1.39,.11,0,.25,-.55,wood);
    panel(3.14,.82,.15,.065,0,2.93,.06,shade(wood,-8));
    panel(3.06,.84,.19,.080,0,.83,.08,shade(wood,-8));
    panel(3.40,.20,1.01,.085,0,1.72,.42,wood);
    panel(3.31,.19,.28,.075,0,2.42,.19,wood);
    for(const side of [-1,1]){
      const a=new THREE.Shape();
      a.moveTo(-.59,.29);a.lineTo(.53,.29);a.lineTo(.53,1.54);
      a.quadraticCurveTo(.76,1.58,.76,1.81);a.lineTo(.76,2.02);
      a.bezierCurveTo(.76,2.24,.29,2.32,.25,2.74);a.lineTo(.25,3.53);
      a.lineTo(-.59,3.53);a.closePath();
      const cheek=new THREE.ExtrudeGeometry(a,{depth:.15,bevelEnabled:true,
        bevelSize:.075,bevelThickness:.075,bevelSegments:4});
      g.add(cheek.rotateY(-Math.PI/2),wood,{p:[side*1.75,0,.01],j:.022});
      panel(.32,.29,.49,.11,side*1.68,.145,.40,wood);
      panel(.14,.07,.28,.03,side*.20,.46,.32,gold);
      panel(.25,.074,.065,.026,side*.89,2.15,.20,gold);
    }
    for(let i=0;i<17;i++){
      const x=(i-8)*.176;
      panel(.169,.095,.63,.021,x,1.86,.46,'#f4e8cf');
      if(i<16&&![2,6].includes(i%7))panel(.102,.065,.34,.018,x+.088,1.93,.32,'#332e2a');
    }
    g.add(BOX(.018,.25,.016),gold,{p:[0,2.92,.151],j:0});
    for(const side of [-1,1])for(let i=0;i<3;i++){
      g.add(SPH(1,9,6),gold,{p:[side*(.095+i*.093),2.96+i*.04,.153],
        r:[0,0,-side*(.65+i*.16)],s:[.035,.090,.012],j:0});
    }
    g.add(SPH(1,9,6),gold,{p:[0,3.095,.152],s:[.036,.087,.012],j:0});
    for(const x of [-.57,.57])for(const z of [1.21,1.91]){
      panel(.20,.66,.22,.081,x,.33,z,wood);
    }
    panel(1.51,.20,.98,.095,0,.68,1.56,wood);
    panel(1.44,.30,.91,.14,0,.91,1.56,textile);
    for(const x of [-.24,.24]){
      g.add(SPH(.046,10,7),shade(textile,-17),{p:[x,1.056,1.56],s:[1,.29,1],j:0});
    }
  }
  else if(t==='fireplace'){
    const variantIndex=variant>=80&&variant<=82?variant-79:0;
    const stone=['#d6a36e','#deccad','#888f9b','#b87155'][variantIndex];
    const wood=['#cd914a','#e9d6ae','#875134','#875134'][variantIndex];
    function block(w,h,d,r,x,y,z,color){
      const outline=new THREE.Shape(),a=w/2-r,b=h/2-r;
      outline.moveTo(-a,-b);outline.lineTo(a,-b);outline.lineTo(a,b);outline.lineTo(-a,b);outline.closePath();
      const shape=new THREE.ExtrudeGeometry(outline,{depth:d-2*r,bevelEnabled:true,
        bevelSize:r,bevelThickness:r,bevelSegments:4});
      g.add(shape.translate(0,0,r-d/2),color,{p:[x,y,z],j:.045});
    }
    for(const x of [-1.52,0,1.52])block(1.49,.50,1.88,.17,x,.25,.02,stone);
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        block(.95,.78,1.54,.16,side*1.60,.90+i*.77,-.07,shade(stone,[-4,4,-7][i]));
      }
    }
    for(let i=0;i<3;i++)for(let j=-1;j<=1;j++){
      block(.97,.75,.30,.12,j*.95,.86+i*.73,-.68,shade('#6b432f',i*5+j*2));
    }
    block(4.16,.49,1.49,.17,0,3.08,-.05,shade(stone,-8));
    const archY=1.43,archZ=.77;
    for(let i=0;i<5;i++){
      const step=Math.PI/5,start=i*step+.015,end=(i+1)*step-.015;
      const outer=1.44,inner=1.00;
      const shape=new THREE.Shape();
      shape.moveTo(Math.cos(start)*outer,Math.sin(start)*outer+archY);
      shape.absarc(0,archY,outer,start,end,false);
      shape.lineTo(Math.cos(end)*inner,Math.sin(end)*inner+archY);
      shape.absarc(0,archY,inner,end,start,true);
      shape.closePath();
      const wedge=new THREE.ExtrudeGeometry(shape,{depth:.26,bevelEnabled:true,
        bevelSize:.045,bevelThickness:.045,bevelSegments:3,curveSegments:8});
      g.add(wedge,shade(stone,i%2?5:10),{p:[0,0,archZ-.22],j:.04});
    }
    for(const side of [-1,1]){
      block(.46,.89,.38,.10,side*1.25,.95,.70,shade(stone,5));
      block(.39,.43,.42,.115,side*1.46,3.09,.70,shade(wood,-7));
    }
    block(4.52,.43,1.82,.17,0,3.48,.01,wood);
    for(const side of [-1,1]){
      const pos=[side*.24,.68,.27];
      const rotation=[.26,0,side*1.10];
      g.add(CYL(.157,.148,.69,12),'#935a35',{p:pos,r:rotation});
      g.add(CYL(.130,.124,.704,12),'#c58c52',{p:pos,r:rotation,j:0});
    }
    function flame(x,y,z,w,h,color){
      const outline=new THREE.Shape();
      outline.moveTo(0,0);
      outline.bezierCurveTo(-w,.13,-w*.59,h*.63,0,h*.77);
      outline.quadraticCurveTo(w*.17,h*.87,w*.04,h);
      outline.bezierCurveTo(w*.84,h*.80,w*.22,h*.37,w*.76,h*.44);
      outline.quadraticCurveTo(w*.95,h*.07,0,0);
      const geom=new THREE.ExtrudeGeometry(outline,{depth:.045,bevelEnabled:true,
        bevelSize:.025,bevelThickness:.02,bevelSegments:2,curveSegments:10});
      g.add(geom,color,{p:[x,y,z],j:0});
    }
    flame(-.06,.62,.05,.49,1.35,'#f37529');
    flame(.08,.66,.12,.38,1.05,'#ffac38');
    flame(.01,.68,.19,.25,.78,'#ffdb70');
  }
  else if(t==='kitchen'){
    const finish=variant===80||variant===81?variant-79:0;
    const wood=['#cd914a','#e9d6ae','#859268'][finish];
    const top='#eee0c3',ceramic='#f3e6ca',brass='#be944d',iron='#393331';
    function outline(w,d,r,x=0,z=0){
      const s=new THREE.Shape(),a=w/2,b=d/2;
      s.moveTo(x-a+r,z-b);s.lineTo(x+a-r,z-b);s.quadraticCurveTo(x+a,z-b,x+a,z-b+r);
      s.lineTo(x+a,z+b-r);s.quadraticCurveTo(x+a,z+b,x+a-r,z+b);
      s.lineTo(x-a+r,z+b);s.quadraticCurveTo(x-a,z+b,x-a,z+b-r);
      s.lineTo(x-a,z-b+r);s.quadraticCurveTo(x-a,z-b,x-a+r,z-b);
      s.closePath();
      return s;
    }
    function block(w,h,d,r,x,y,z,c){
      const b=Math.min(r,h*.44);
      const geom=new THREE.ExtrudeGeometry(outline(w-2*b,d-2*b,Math.max(.015,r-b)),
        {depth:h-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:4});
      g.add(geom.translate(0,0,b-h/2).rotateX(Math.PI/2),c,{p:[x,y,z],j:.025});
    }
    for(const x of [-1.64,1.64])for(const z of [-.66,.66]){
      g.add(CYL(.16,.116,.34,14),wood,{p:[x,.17,z],j:.025});
    }
    block(3.92,1.74,1.76,.17,0,1.18,0,wood);
    block(4.02,.19,1.82,.095,0,.40,0,shade(wood,5));
    for(const side of [-1,1]){
      const x=side*.887;
      block(1.70,1.43,.15,.058,x,1.22,.864,shade(wood,7));
      block(1.39,1.12,.08,.032,x,1.22,.943,shade(wood,-5));
      for(let j=-1;j<=1;j++)g.add(BOX(.016,.98,.014),shade(wood,-11),{p:[x+j*.32,1.22,.987]});
      g.add(SPH(.101,14,9),wood,{p:[side*.174,1.27,1.03],s:[1,1,.81],j:.02});
      for(const y of [.88,1.60])g.add(CYL(.033,.033,.16,12),brass,{p:[side*1.69,y,.965],j:0});
    }
    const sinkX=-1.00,sinkZ=.14;
    const slab=outline(4.15,1.95,.20);
    slab.holes.push(outline(1.36,1.11,.16,sinkX,sinkZ));
    const worktop=new THREE.ExtrudeGeometry(slab,{depth:.17,bevelEnabled:true,bevelSize:.055,
      bevelThickness:.055,bevelSegments:3,curveSegments:9});
    g.add(worktop.rotateX(Math.PI/2),top,{p:[0,2.27,0],j:.015});
    const sink=outline(1.48,1.23,.21,sinkX,sinkZ);
    sink.holes.push(outline(1.23,.97,.15,sinkX,sinkZ));
    const rim=new THREE.ExtrudeGeometry(sink,{depth:.043,bevelEnabled:true,bevelSize:.022,
      bevelThickness:.022,bevelSegments:3,curveSegments:9});
    g.add(rim.rotateX(Math.PI/2),ceramic,{p:[0,2.287,0],j:.015});
    block(1.24,.065,.98,.12,sinkX,2.055,sinkZ,shade(ceramic,-10));
    for(const side of [-1,1]){
      block(.085,.22,.91,.034,sinkX+side*.58,2.15,sinkZ,ceramic);
      block(1.14,.22,.083,.034,sinkX,2.15,sinkZ+side*.45,ceramic);
    }
    g.add(CYL(.092,.092,.023,16),brass,{p:[sinkX,2.10,sinkZ-.04],j:0});
    const faucet=new THREE.CatmullRomCurve3([
      [-1,2.36,-.65],[-1,2.79,-.65],[-1,2.95,-.55],[-1,2.91,-.35],[-1,2.73,-.25]
    ].map(p=>new THREE.Vector3(...p)));
    g.add(new THREE.TubeGeometry(faucet,24,.060,10,false),brass,{j:0});
    g.add(CYL(.105,.125,.14,18),brass,{p:[-1,2.32,-.65],j:0});
    g.add(SPH(.071,12,8),brass,{p:[-.81,2.46,-.65],j:0});
    block(1.62,.10,1.21,.11,.94,2.30,.04,iron);
    for(const x of [.57,1.31]){
      g.add(CYL(.209,.209,.052,18),brass,{p:[x,2.36,-.13],j:0});
      g.add(CYL(.155,.162,.08,16),iron,{p:[x,2.408,-.13],j:0});
      for(let k=0;k<4;k++){
        const a=k*Math.PI/2+Math.PI/4;
        g.add(BOX(.075,.095,.16),iron,{p:[x+.212*Math.sin(a),2.415,-.13+.212*Math.cos(a)],r:[0,a,0],j:0});
      }
      g.add(CYL(.083,.09,.06,16),brass,{p:[x,2.37,.43],j:0});
    }
  }
  else if(t==='bathtub'){
    const style=variant>=60&&variant<72?variant-60:0;
    const design=Math.floor(style/4),brass='#c59a54';
    const palette=[['#efe0c6','#9ba881','#8eafc2','#d69ea3'],
      ['#f0e6d2','#b09abd','#687c90','#413e3f'],['#cd914a','#e9d6ae','#875134','#54817a']];
    const body=palette[design][style%4];
    function shell(points,color,sx,sz,rectangular=false){
      const part=new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),64);
      if(rectangular){
        const pos=part.attributes.position;
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i),z=pos.getZ(i),r=Math.hypot(x,z);
          if(!r)continue;
          const factor=1/Math.pow(Math.pow(x/r,8)+Math.pow(z/r,8),1/8);
          pos.setXYZ(i,x*factor,pos.getY(i),z*factor);
        }
        part.computeVertexNormals();
      }
      g.add(part,color,{s:[sx,1,sz],j:0});
    }
    let endX,height;
    if(design===0){
      shell([[0,.26],[.69,.26],[.79,.32],[.90,.50],[1.0,1.12],[1.04,1.21],
        [1.05,1.30],[1.02,1.38],[.98,1.40],[.93,1.37],[.91,1.28],
        [.86,.81],[.72,.49],[.57,.44],[0,.44]],body,1.96,1.06);
      for(const x of [-1.27,1.27])for(const z of [-.65,.65]){
        g.add(SPH(.20,14,10),'#cd914a',{p:[x,.182,z],s:[.83,1,.81],j:.018});
        g.add(SPH(.20,14,10),'#cd914a',{p:[x,.34,z],s:[1.10,.48,.96],j:.018});
      }
      endX=1.80;height=1.37;
    }else if(design===1){
      shell([[0,0],[.82,0],[.88,.06],[.88,.20],[0,.20]],shade(body,-9),2.02,1.05,true);
      shell([[0,.15],[.91,.15],[.99,.20],[1.02,.30],[1.02,1.30],[1.00,1.37],
        [.94,1.40],[.87,1.37],[.85,1.32],[.85,.48],[.80,.39],[.71,.34],[0,.34]],
        body,2.02,1.05,true);
      endX=1.89;height=1.37;
    }else{
      shell([[0,.24],[.81,.24],[.91,.31],[.94,.45],[1.01,1.61],[1.06,1.67],
        [1.08,1.77],[1.05,1.85],[.99,1.88],[.93,1.84],[.90,1.74],[.91,1.63],
        [.84,.50],[.78,.43],[0,.43]],body,1.28,1.28);
      for(let i=0;i<24;i++){
        const angle=i*Math.PI/12;
        const seam=new THREE.LineCurve3(
          new THREE.Vector3(1.20*Math.sin(angle),.39,1.20*Math.cos(angle)),
          new THREE.Vector3(1.298*Math.sin(angle),1.64,1.298*Math.cos(angle)));
        g.add(new THREE.TubeGeometry(seam,1,.009,5,false),shade(body,-22),{j:0});
      }
      for(const [r,y] of [[1.222,.55],[1.277,1.40]]){
        g.add(new THREE.TorusGeometry(r,.030,8,48),brass,{p:[0,y,0],r:[Math.PI/2,0,0],j:0});
      }
      for(const x of [-.71,.71])for(const z of [-.71,.71]){
        g.add(SPH(.20,14,10),body,{p:[x,.169,z],s:[.9,.91,.9],j:.018});
      }
      endX=1.29;height=1.82;
    }
    const faucet=new THREE.CatmullRomCurve3([
      [endX,height,0],[endX,height+.42,0],[endX-.13,height+.57,0],
      [endX-.31,height+.52,0],[endX-.38,height+.33,0]
    ].map(p=>new THREE.Vector3(...p)));
    g.add(new THREE.TubeGeometry(faucet,26,.055,10,false),brass,{j:0});
    g.add(CYL(.092,.11,.081,18),brass,{p:[endX,height+.025,0],j:0});
    g.add(CYL(.069,.067,.086,14),brass,{p:[endX-.38,height+.32,0],j:0});
    for(const z of [-.22,.22]){
      g.add(CYL(.067,.086,.10,14),brass,{p:[endX-.035,height+.04,z],j:0});
      g.add(SPH(.078,12,8),brass,{p:[endX-.035,height+.104,z],s:[1,.52,1],j:0});
    }
  }
  else if(t==='mirror'){
    const wood=['#cd914a','#e9d6ae','#875134'][variant===80||variant===81?variant-79:0];
    function arch(w,b,j,top){
      const a=w/2,s=new THREE.Shape();
      s.moveTo(-a+.13,b);s.lineTo(a-.13,b);
      s.quadraticCurveTo(a,b,a,b+.13);s.lineTo(a,j);
      s.bezierCurveTo(a,top-.32,a*.54,top,0,top);
      s.bezierCurveTo(-a*.54,top,-a,top-.32,-a,j);
      s.lineTo(-a,b+.13);s.quadraticCurveTo(-a,b,-a+.13,b);
      s.closePath();
      return s;
    }
    const tilt=-.14;
    const frame=arch(1.72,.075,3.34,4.18);
    const rim=new THREE.ExtrudeGeometry(frame,{depth:.15,bevelEnabled:true,
      bevelSize:.064,bevelThickness:.064,bevelSegments:4,curveSegments:14});
    g.add(rim,wood,{r:[tilt,0,0],j:.023});
    const pane=new THREE.ShapeGeometry(arch(1.38,.235,3.31,4.005),18);
    g.add(pane.translate(0,0,.167),'#c9c4b6',{r:[tilt,0,0],j:0});
    for(const [x,y,w,h] of [[-.22,3.43,.55,.079],[-.10,3.32,.40,.044],[.21,.93,.53,.070],[.24,.78,.38,.038]]){
      const streak=BOX(w,h,.006).rotateZ(.79).translate(x,y,.171);
      g.add(streak,'#e7ddca',{r:[tilt,0,0],j:0});
    }
    for(const x of [-.67,.67]){
      g.add(new THREE.CapsuleGeometry(.096,1.72,5,12),shade(wood,-9),
        {p:[x,.96,-.82],r:[.54,0,0],j:.02});
      g.add(CYL(.152,.152,.091,16),wood,{p:[Math.sign(x)*.868,1.77,-.22],r:[0,0,Math.PI/2],j:0});
    }
    g.add(BOX(1.25,.123,.098),shade(wood,-7),{p:[0,.69,-.97]});
  }
  else if(t==='globe'){
    const stand=['#cd914a','#f5f4ef','#222224'][variant===80||variant===81?variant-79:0];
    const brass='#bf9651',radius=.87,center=1.36,tilt=-.24;
    const profile=[[0,0],[.55,0],[.61,.035],[.62,.11],[.59,.19],[.52,.25],[.30,.28],
      [.28,.32],[.24,.39],[.16,.43],[.15,.49],[.19,.50],[.16,.55],[0,.55]];
    g.add(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),28),stand,{j:.021});
    const land=[
      [[-168,65],[-147,73],[-112,72],[-90,79],[-67,72],[-53,53],[-72,45],[-79,33],[-82,25],[-97,22],[-86,15],[-77,9],[-87,10],[-104,26],[-121,34],[-128,49],[-147,59]],
      [[-80,9],[-69,12],[-58,7],[-49,0],[-35,-7],[-41,-22],[-53,-31],[-66,-55],[-75,-50],[-71,-29],[-80,-7]],
      [[-73,62],[-62,81],[-39,83],[-20,73],[-38,59],[-54,60]],
      [[-11,36],[-10,44],[1,50],[4,57],[18,70],[39,68],[60,73],[93,76],[120,70],[158,68],[178,62],[161,51],[140,49],[131,35],[119,24],[106,10],[101,1],[95,8],[89,23],[79,7],[68,24],[56,26],[51,13],[45,12],[36,29],[31,40],[22,38],[9,44],[2,42],[-8,36]],
      [[-17,15],[-8,31],[9,37],[32,31],[34,20],[51,11],[43,1],[40,-17],[29,-33],[17,-35],[10,-18],[8,-1],[-4,5],[-15,8]],
      [[113,-22],[121,-16],[133,-13],[141,-17],[151,-24],[154,-36],[138,-39],[128,-33],[115,-35]],
      [[95,5],[105,3],[114,-7],[131,-9],[140,-5],[150,-9],[145,-2],[132,0],[118,6],[111,7],[103,9]],
      [[43,-14],[50,-13],[49,-23],[44,-26]],[[129,32],[134,36],[138,44],[145,45],[141,37],[135,32]],
      [[-10,50],[-6,59],[1,56],[2,50]],[[166,-36],[177,-38],[173,-47],[166,-44]]
    ];
    function isLand(x,y,z){
      const lat=Math.atan2(y,Math.hypot(x,z))*180/Math.PI;
      const lon=Math.atan2(x,z)*180/Math.PI-27;
      if(lat<-72-Math.sin(lon*.09)*4)return true;
      return land.some(p=>{
        let inside=false;
        const angle=lon<-180?lon+360:lon;
        for(let i=0,j=p.length-1;i<p.length;j=i++){
          const [a,b]=p[i],[c,d]=p[j];
          if((b>lat)!==(d>lat)&&angle<(c-a)*(lat-b)/(d-b)+a)inside=!inside;
        }
        return inside;
      });
    }
    const sphere=SPH(radius,88,52);
    const pos=sphere.attributes.position;
    const colors=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),dry=isLand(x,y,z);
      const raised=dry?1.012:1;
      pos.setXYZ(i,x*raised,y*raised,z*raised);
      colors.push(dry);
    }
    sphere.computeVertexNormals();
    const generated=sphere.toNonIndexed();
    const indices=sphere.index.array,start=g.C.length;
    g.add(generated,'#508799',{p:[0,center,0],r:[0,0,tilt],j:.018});
    const grass=col3('#93a84e');
    for(let i=0;i<indices.length;i++)if(colors[indices[i]]){
      for(let c=0;c<3;c++)g.C[start+i*3+c]=grass[c];
    }
    const arc=Array.from({length:33},(_,i)=>{
      const a=-Math.PI/2+i*Math.PI/32;
      return new THREE.Vector3(.992*Math.cos(a),.992*Math.sin(a),0);
    });
    const rail=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc),48,.048,10,false);
    g.add(rail,brass,{p:[0,center,0],r:[0,0,tilt],j:0});
    for(const side of [-1,1]){
      const x=-side*Math.sin(tilt),y=center+side*.945*Math.cos(tilt);
      g.add(CYL(.096,.11,.18,16),brass,{p:[x*.945,y,0],r:[0,0,tilt],j:0});
      if(side>0)g.add(SPH(.102,14,10),brass,{p:[x*1.025,y+.10,0],j:0});
    }
  }
  else if(t==='aquarium'){
    const index=variant>=60&&variant<=68?variant-60:0;
    const design=Math.floor(index/3),color=index%3;
    const frame=[['#c88439','#f1e9d6','#764929'],['#f5f3ed','#7f9b7c','#30353a'],['#d4a567','#597886','#25282b']][design][color];
    const top=[2.05,2.10,2.61][design],floor=[.35,.29,.31][design];
    const water=top-.22;
    if(!aquariumGlass[design]){
      let glass,surface;
      if(design===0){
        glass=BOX(2.66,top-floor,1.54).translate(0,(top+floor)/2,0);
        surface=BOX(2.64,.02,1.52).translate(0,water,0);
      }else if(design===1){
        const profile=[[.66,floor],[.85,.50],[1.02,.78],[1.10,1.06],[1.08,1.39],[.96,1.74],[.77,top]];
        glass=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),32);
        surface=CYL(.86,.86,.02,32).translate(0,water,0);
      }else{
        glass=CYL(1.03,1.03,top-floor,6,1,true).translate(0,(top+floor)/2,0);
        surface=CYL(1.02,1.02,.02,6).translate(0,water,0);
      }
      aquariumGlass[design]=[[glass,aquariumGlassMaterial],[surface,aquariumWaterMaterial]];
    }
    if(design===0){
      for(const y of [floor-.10,top]){
        for(const z of [-.76,.76])g.add(BOX(2.52,.20,.15),frame,{p:[0,y,z]});
        for(const x of [-1.32,1.32]){
          g.add(BOX(.14,.20,1.38),frame,{p:[x,y,0]});
          for(const z of [-.69,.69])g.add(CYL(.14,.14,.20,12),frame,{p:[x,y,z]});
        }
      }
      for(const x of [-1.10,1.10])for(const z of [-.55,.55]){
        g.add(SPH(.17),frame,{p:[x,.11,z],s:[1,.66,1]});
      }
      g.add(BOX(2.63,.14,1.50),'#e7c89a',{p:[0,floor,0]});
    }else{
      const sides=design===1?32:6,base=design===1?.73:1.11,rim=design===1?.79:1.09;
      g.add(CYL(base,base*1.02,.22,sides),frame,{p:[0,.11,0]});
      g.add(CYL(base*.97,base,.12,sides),frame,{p:[0,.25,0]});
      g.add(CYL(base*.90,base*.92,.11,sides),'#e7c89a',{p:[0,floor,0]});
      g.add(CYL(rim,rim,.11,sides,1,true),frame,{p:[0,top,0]});
      g.add(CYL(rim*1.015,rim*1.015,.034,sides,1,true),frame,{p:[0,top+.05,0]});
    }
    const fishY=(floor+water)/2+.17;
    g.add(SPH(.22),'#f39c49',{p:[.02,fishY,.12],s:[1.4,1,.78]});
    g.add(CONE(.16,.29,5),'#ffba69',{p:[-.35,fishY,.12],r:[0,0,-Math.PI/2],s:[.91,1,.45]});
    for(const side of [-1,1])g.add(SPH(.035),'#4c342a',{p:[.19,fishY+.04,.12+side*.143]});
    for(const x of [-.58,.56]){
      g.add(CYL(.021,.026,.72,8),'#70a057',{p:[x,floor+.35,-.13]});
      for(let i=0;i<5;i++){
        const dir=i%2?1:-1;
        g.add(SPH(.18),i%2?'#82b55c':'#51935e',{
          p:[x+dir*.085,floor+.19+i*.12,-.13],s:[.42,1,.33],r:[0,0,-dir*.60]
        });
      }
    }
    for(let i=0;i<9;i++){
      const angle=i*2.4;
      g.add(SPH(.10+(i%3)*.033),['#f4dfb7','#c8a881','#b7ab8e'][i%3],{
        p:[Math.cos(angle)*.62,floor+.075,Math.sin(angle)*.42],s:[1.25,.63,.9]
      });
    }
  }
  else if(t==='candle'){
    const finish=variant>=80&&variant<=81?variant-79:0;
    const resin=['#d97723','#8d9a65','#a98ebc'][finish];
    const lathe=points=>new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),40);
    g.add(lathe([[0,0],[.73,0],[.83,.05],[.88,.13],[.87,.25],[.79,.34],[0,.34]]),
      '#995a35',{j:.09});
    if(!candleShellGeometry){
      const shell=lathe([[.69,.31],[.80,.38],[.89,.61],[.87,.90],[.76,1.20],
        [.74,1.24],[.70,1.25],[.67,1.22],[.69,1.17],[.80,.89],[.82,.67],[.72,.43],[.62,.34]]);
      const position=shell.attributes.position;
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
        const angle=Math.atan2(x,z);
        const height=y+Math.max(0,(y-.31)/.94)*(-.34*Math.cos(angle)-.13*Math.sin(angle)+.073*Math.sin(angle*3));
        position.setY(i,height);
      }
      shell.computeVertexNormals();
      candleShellGeometry=shell;
    }
    for(const [x,z,h] of [[-.28,-.26,.87],[.31,-.08,.68],[-.11,.34,.43]]){
      const top=.34+h;
      g.add(CYL(.17,.18,h,20),'#ffedc4',{p:[x,.34+h/2,z]});
      g.add(SPH(1,16,8),'#f9deb0',{p:[x,top,z],s:[.17,.025,.17]});
      g.add(SPH(1,10,8),'#ffedc4',{p:[x+.072,top-.10,z+.146],s:[.045,.10,.026]});
      g.add(CYL(.013,.013,.07,8),'#6a4430',{p:[x,top+.041,z]});
      g.add(SPH(1,10,8),'#ffab3c',{p:[x,top+.165,z],s:[.056,.114,.052],j:0});
      g.add(SPH(1,10,8),'#fff0a1',{p:[x,top+.145,z+.008],s:[.034,.074,.035],j:0});
    }
    g.add(SPH(1,12,9),resin,{p:[.48,.71,.71],s:[.066,.13,.05]});
    g.add(SPH(1,10,8),resin,{p:[.46,.49,.75],s:[.036,.054,.038]});
  }
  else if(t==='bugBox'){
    const wood='#be854a',linen='#e7d1ae';
    const outline=(path,w,h,r)=>{
      path.moveTo(-w+r,-h);
      path.lineTo(w-r,-h);path.quadraticCurveTo(w,-h,w,-h+r);
      path.lineTo(w,h-r);path.quadraticCurveTo(w,h,w-r,h);
      path.lineTo(-w+r,h);path.quadraticCurveTo(-w,h,-w,h-r);
      path.lineTo(-w,-h+r);path.quadraticCurveTo(-w,-h,-w+r,-h);
      return path;
    };
    const border=outline(new THREE.Shape(),1.40,1.02,.22);
    border.holes.push(outline(new THREE.Path(),1.21,.83,.15));
    const pad=outline(new THREE.Shape(),1.235,.86,.16);
    g.add(new THREE.ExtrudeGeometry(border,{depth:.25,bevelSize:.04,bevelThickness:.04,bevelSegments:3,steps:1}),
      wood,{p:[0,1.08,-.12],j:.08});
    g.add(new THREE.ExtrudeGeometry(pad,{depth:.04,bevelEnabled:false}),linen,{p:[0,1.08,-.10],j:.05});
    if(!bugBoxGlassGeometry)bugBoxGlassGeometry=new THREE.ShapeGeometry(pad).translate(0,1.08,.119).rotateX(-.11).translate(0,.03,0);
    g.add(BOX(.86,1.12,.15),wood,{p:[0,.56,-.32],r:[-.41,0,0]});
    const oval=(x,y,w,h,d,color,z=.02,angle=0)=>g.add(SPH(1,12,8),color,{
      p:[x,y,z],s:[w,h,d],r:[0,0,angle],j:.025
    });
    function winged(x,y,color,accent,scale=1){
      for(const side of [-1,1]){
        oval(x+side*.15*scale,y+.06*scale,.18*scale,.10*scale,.025,color,.015,side*.47);
        oval(x+side*.12*scale,y-.10*scale,.12*scale,.095*scale,.027,color,.018,-side*.36);
        oval(x+side*.135*scale,y+.054*scale,.105*scale,.058*scale,.022,accent,.032,side*.47);
        oval(x+side*.11*scale,y-.102*scale,.058*scale,.052*scale,.023,accent,.033,-side*.36);
        oval(x+side*.058*scale,y+.174*scale,.014,.060*scale,.014,'#6d513c',.049,side*.43);
      }
      oval(x,y,.038*scale,.145*scale,.043,'#856348',.047);
    }
    winged(-.76,1.43,'#aa88b7','#f2dfb1');
    winged(.75,.67,'#b7744a','#eaba7e',.79);
    oval(0,1.01,.107,.35,.045,'#a16e3c');
    oval(0,1.39,.114,.097,.054,'#ac7945',.034);
    for(const side of [-1,1]){
      oval(side*.097,1.02,.079,.295,.026,'#dca765',.041,side*.11);
      oval(side*.075,1.43,.030,.043,.022,'#55382a',.07);
      oval(-.76+side*.054,.68,.066,.122,.050,'#cf5b3c',.028);
      oval(.77+side*.044,1.49,.059,.127,.046,'#7b8742',.023);
      for(const y of [.63,.72])oval(-.76+side*.064,y,.022,.026,.014,'#51372a',.074);
      for(let i=0;i<3;i++){
        oval(.77+side*.112,1.42+.061*i,.048,.011,.015,'#756143',.012,side*(i-1)*.56);
        oval(-.76+side*.119,.62+.053*i,.045,.01,.013,'#664437',.012,-side*(i-1)*.55);
      }
    }
    oval(-.76,.803,.063,.05,.037,'#624638',.030);
    oval(.77,1.62,.052,.055,.037,'#657338',.025);
    for(const [x,y] of [[-.76,1.71],[0,1.66],[.77,1.77],[-.76,.90],[.75,.90]]){
      oval(x,y,.022,.022,.022,'#c99e4d',.058);
    }
    const tilt=Math.cos(.11),slope=-Math.sin(.11);
    for(let i=0;i<g.P.length;i+=3){
      const y=g.P[i+1],z=g.P[i+2],ny=g.N[i+1],nz=g.N[i+2];
      g.P[i+1]=tilt*y-slope*z+.03;
      g.P[i+2]=slope*y+tilt*z;
      g.N[i+1]=tilt*ny-slope*nz;
      g.N[i+2]=slope*ny+tilt*nz;
    }
  }
  else if(t==='acornLamp'){
    const finish=variant===80?1:variant===81?2:0;
    const wood=['#a36437','#e8d6b1','#664027'][finish];
    const lathe=points=>new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),32);
    g.add(lathe([[0,0],[.79,0],[.85,.045],[.85,.14],[.79,.25],[.73,.27],[0,.27]]),
      wood,{j:.08});
    const branch=new THREE.CatmullRomCurve3([
      new THREE.Vector3(.58,.23,0),new THREE.Vector3(.69,1.00,0),new THREE.Vector3(.81,1.95,0),
      new THREE.Vector3(.60,2.76,0),new THREE.Vector3(.09,3.05,0),new THREE.Vector3(-.55,2.93,0)
    ]);
    g.add(new THREE.TubeGeometry(branch,36,.118,10,false),wood,{j:.06});
    g.add(SPH(.122,12,8),wood,{p:[-.55,2.93,0]});
    g.add(SPH(.18,14,10),wood,{p:[.58,.36,0],s:[.95,1.5,1]});
    g.add(CAP(.075,.30),wood,{p:[.88,1.80,0],r:[0,0,-.58]});
    g.add(new THREE.TorusGeometry(.126,.032,10,24),'#cb9b4b',{p:[-.46,2.78,0],s:[.79,1.12,1]});
    const bulb=[[0,1.02],[.10,1.10],[.23,1.16],[.37,1.30],[.45,1.50],[.47,1.75],[.44,1.91],[0,1.91]];
    g.add(lathe(bulb.map(([r,y])=>[r*.99,y])),'#ffbf5b',{p:[-.46,0,0],j:0});
    if(!acornLampGlowGeometry)acornLampGlowGeometry=lathe(bulb).translate(-.46,0,0);
    g.add(SPH(1,16,10),wood,{p:[-.46,1.99,0],s:[.51,.29,.51]});
    for(let row=0;row<3;row++){
      const radius=[.44,.36,.24][row],count=[10,9,7][row];
      for(let i=0;i<count;i++){
        const angle=(i+row*.5)*Math.PI*2/count;
        g.add(SPH(1,12,8),shade(wood,row*3-3),{
          p:[-.46+Math.sin(angle)*radius,1.93+row*.105,Math.cos(angle)*radius],
          r:[-.60-row*.19,angle,0],s:[.14,.078,.167],j:.04
        });
      }
    }
    g.add(CAP(.065,.31),wood,{p:[-.44,2.42,0],r:[0,0,-.17]});
  }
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
  else if(t==='wreath'){
    const center=2.22;
    const vineColors=['#8a592f','#a66d3c','#bc834d','#775033'];
    for(let strand=0;strand<vineColors.length;strand++){
      const points=Array.from({length:48},(_,i)=>{
        const a=i*Math.PI/24, phase=a*4+strand*Math.PI/2;
        const radius=.96+.09*Math.cos(phase)+.035*Math.sin(a*3+strand);
        return new THREE.Vector3(Math.cos(a)*radius,center+Math.sin(a)*radius,.064*Math.sin(phase));
      });
      g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),72,.055,7,true),
        vineColors[strand],{j:.08});
    }
    for(const side of [-1,1]){
      const x=side*.76,y=center-.59;
      for(let sprig=0;sprig<3;sprig++){
        const a=side*(.35+sprig*.90),dx=Math.sin(a),dy=Math.cos(a);
        for(let i=0;i<5;i++)for(const leafSide of [-1,1]){
          const t=.10+i*.074;
          g.add(SPH(1,9,7),['#7c8751','#69784b','#8b9461'][sprig],{
            p:[x+dx*t+dy*leafSide*.067,y+dy*t-dx*leafSide*.067,.12],
            r:[0,0,-a+leafSide*.56],s:[.038,.11,.023]
          });
        }
      }
      for(let cone=0;cone<2;cone++){
        const cx=x-side*cone*.23,cy=y-cone*.19,scale=cone?.71:1;
        g.add(SPH(1,10,8),'#815239',{p:[cx,cy,.16],s:[.127*scale,.18*scale,.085]});
        for(let row=0;row<3;row++)for(let k=-1;k<=1;k++){
          const spread=(1-row*.19)*scale;
          g.add(SPH(1,9,7),row%2?'#af774b':'#be8653',{
            p:[cx+k*.067*spread,cy+(row-1)*.076*scale,.218+.019*(1-Math.abs(k))],
            s:[.057*spread,.039*scale,.042],r:[-.42,0,k*.31]
          });
        }
      }
      for(let i=0;i<3;i++){
        g.add(SPH(.050,10,8),'#f0dab0',{p:[x+side*(i-1)*.072,y+.22+i%2*.074,.17]});
      }
    }
    g.add(new THREE.TorusGeometry(.105,.022,8,25),'#cfad76',{p:[0,center+1.22,.045],s:[.84,1.58,1]});
    for(let i=0;i<3;i++)g.add(CAP(.025,.11,3,8),'#c6a36b',{p:[(i-1)*.039,center+.987,.127]});
    for(const x of [-.68,.68])g.add(BOX(.095,1.62,.12),'#785333',{p:[x,.81,-.15]});
  }
  else if(t==='iceLamp'){
    const silver='#b7b9c7',ringY=3.57;
    g.add(CYL(.35,.31,.115,28),silver,{p:[0,5.16,0]});
    g.add(SPH(1,16,10),'#d5d8e0',{p:[0,5.08,0],s:[.29,.10,.29]});
    g.add(new THREE.TorusGeometry(1.03,.13,14,48),'#a5cee8',{p:[0,ringY,0],r:[Math.PI/2,0,0]});
    g.add(new THREE.TorusGeometry(1.10,.026,8,48),silver,{p:[0,ringY-.088,0],r:[Math.PI/2,0,0]});
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3;
      const start=new THREE.Vector3(Math.cos(a)*.19,5.07,Math.sin(a)*.19);
      const end=new THREE.Vector3(Math.cos(a)*1.02,3.69,Math.sin(a)*1.02);
      const direction=end.clone().sub(start).normalize();
      const tilt=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
      for(let j=0;j<16;j++){
        const pos=start.clone().lerp(end,(j+.5)/16);
        const link=new THREE.TorusGeometry(.043,.010,7,14).scale(1,1.43,1);
        link.rotateY(j%2*Math.PI/2+a).applyQuaternion(tilt);
        g.add(link,silver,{p:pos.toArray(),j:0});
      }
    }
    for(let i=0;i<6;i++){
      const a=(i+.5)*Math.PI/3,x=Math.cos(a)*1.03,z=Math.sin(a)*1.03;
      g.add(CYL(.074,.082,.03,14),silver,{p:[x,ringY+.125,z]});
      g.add(SPH(.073,14,8),'#fff3ca',{p:[x,ringY+.15,z],s:[1,.84,1],j:0});
    }
    if(!iceLampCrystals){
      const crystals=new Geo(),lengths=[.51,.72,.41,.88,.57,.68,.48,.77,.52,.64,.43,.91,.58,.69,.48,.79,.54,.64];
      lengths.forEach((length,i)=>{
        const a=i*Math.PI*2/lengths.length,r=1.025+(i%3-1)*.035;
        const profile=[[0,0],[.018,length*.035],[.055,length*.27],[.088,length*.64],
          [.105,length*.91],[.089,length],[0,length]];
        const ice=new THREE.LatheGeometry(profile.map(([radius,y])=>new THREE.Vector2(radius,y)),7);
        crystals.add(ice,'#d8edff',{p:[Math.cos(a)*r,ringY-.10-length,Math.sin(a)*r],
          r:[.036*Math.sin(a),i*.61,-.036*Math.cos(a)],j:0});
      });
      iceLampCrystals=crystals.build();
    }
  }
  else if(t==='twigChair'){
    const finish=variant>=80&&variant<=83?variant-79:0;
    const wood=['#b87d44','#e5d6b9','#795031','#7b8c91','#859272'][finish];
    const cloth=['#dfc5a2','#889470','#b79ab9','#eee0c5','#c48488'][finish];
    function branch(points,radius){
      const path=new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)));
      g.add(new THREE.TubeGeometry(path,18,radius,9,false),wood,{j:.065});
      for(const end of [points[0],points[points.length-1]])g.add(SPH(radius,10,7),wood,{p:end,j:.05});
    }
    for(const x of [-.68,.68]){
      branch([[x,.35,-1.17],[x,.14,-.72],[x,.10,0],[x,.14,.75],[x,.35,1.20]],.095);
      branch([[x,.15,-.66],[x,1.00,-.59],[x,1.86,-.67],[x,2.72,-.88]],.083);
      branch([[x,.15,.70],[x,.91,.56],[x,1.56,.59]],.078);
      branch([[x,1.59,-.68],[x,1.47,-.29],[x,1.57,.28],[x,1.55,.66]],.088);
      branch([[x,1.02,-.60],[x,1.01,0],[x,1.02,.56]],.071);
    }
    branch([[-.68,2.61,-.83],[-.36,2.76,-.88],[0,2.80,-.90],[.37,2.73,-.87],[.68,2.59,-.83]],.088);
    for(const x of [-.46,-.23,0,.23,.46]){
      branch([[x,1.10,-.63],[x+.035,1.72,-.66],[x-.024,2.13,-.76],[x,2.76-Math.abs(x)*.25,-.85]],.041);
    }
    branch([[-.68,.50,.67],[0,.52,.65],[.68,.50,.67]],.060);
    branch([[-.68,1.03,.58],[0,1.03,.62],[.68,1.03,.58]],.074);
    branch([[-.68,1.03,-.59],[0,1.03,-.61],[.68,1.03,-.59]],.072);
    const cushion=new THREE.Shape();
    cushion.moveTo(-.40,-.59);cushion.lineTo(.40,-.59);cushion.quadraticCurveTo(.59,-.59,.59,-.40);
    cushion.lineTo(.59,.40);cushion.quadraticCurveTo(.59,.59,.40,.59);
    cushion.lineTo(-.40,.59);cushion.quadraticCurveTo(-.59,.59,-.59,.40);
    cushion.lineTo(-.59,-.40);cushion.quadraticCurveTo(-.59,-.59,-.40,-.59);
    const padded=new THREE.ExtrudeGeometry(cushion,{depth:.09,bevelSize:.060,bevelThickness:.057,bevelSegments:4});
    g.add(padded,cloth,{p:[0,1.16,0],r:[-Math.PI/2,0,0],j:.05});
  }
  else if(t==='bench'){
    const wood=BENCH_COLORS[outdoorColorFinish(variant)][1],metal='#48464a';
    for(let i=0;i<4;i++){
      const z=(i-1.5)*.31;
      trim(3.86,.19,.295,.045,wood,[0,1.19,z]);
    }
    const backTop=x=>2.53+.25*(1-(x/1.83)**2);
    const top=Array.from({length:13},(_,i)=>{
      const x=(i-6)*.30;
      return new THREE.Vector3(x,backTop(x),-.72);
    });
    g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(top),24,.105,12,false),
      wood,{j:.045});
    trim(3.58,.14,.16,.040,wood,[0,1.43,-.56]);
    for(let i=-3;i<=3;i++){
      const x=i*.43,h=backTop(x)-1.43;
      trim(.34,h,.125,.046,wood,[x,1.43+h/2,-.64],[-.125,0,0]);
    }
    for(const side of [-1,1]){
      const x=side*1.76;
      const frame=[
        [[x,.085,.59],[x,.53,.51],[x,1.04,.46],[x,1.57,.49]],
        [[x,.085,-.64],[x,.57,-.58],[x,1.24,-.50],[x,2.57,-.72]],
        [[x,.44,-.55],[x,.69,0],[x,.48,.48]]
      ];
      for(const points of frame){
        const path=new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)));
        g.add(new THREE.TubeGeometry(path,18,.088,10,false),metal,{j:.036});
      }
      for(const z of [-.64,.59])trim(.26,.135,.25,.035,metal,[x,.065,z]);
      const arm=new THREE.CatmullRomCurve3([
        new THREE.Vector3(x,1.62,-.55),new THREE.Vector3(x,1.64,-.17),
        new THREE.Vector3(x,1.62,.28),new THREE.Vector3(x,1.57,.60)
      ]);
      g.add(new THREE.TubeGeometry(arm,16,.104,10,false),wood,{j:.045});
      for(const z of [-.55,.60])g.add(SPH(.105,12,8),wood,{p:[x,z>0?1.57:1.62,z]});
      for(const [y,z] of [[1.04,.48],[1.46,-.54],[2.51,-.71]]){
        g.add(SPH(.052,10,7),'#a97b4a',{p:[x+side*.077,y,z],s:[.43,1,1]});
      }
    }
  }
  else if(t==='mailbox'){
    const shape=mailboxShape(variant),red='#ac4c3f',wood='#b57e48',brass='#ba8c49';
    trim(.31,2.14,.36,.07,wood,[0,1.07,0]);
    for(const side of [-1,1]){
      const brace=new THREE.QuadraticBezierCurve3(new THREE.Vector3(side*.12,1.62,0),
        new THREE.Vector3(side*.19,2.08,0),new THREE.Vector3(side*.50,2.14,0));
      g.add(new THREE.TubeGeometry(brace,10,.085,10,false),wood,{j:.04});
    }
    const depth=1.36;
    if(shape===0){
      const arched=(w,h)=>{
        const profile=new THREE.Shape();
        profile.moveTo(-w,0);profile.lineTo(w,0);profile.lineTo(w,h);
        profile.bezierCurveTo(w,h+w*1.24,-w,h+w*1.24,-w,h);
        profile.closePath();
        return profile;
      };
      g.add(new THREE.ExtrudeGeometry(arched(.65,.66),{depth,bevelSize:.055,bevelThickness:.045,bevelSegments:3}),
        red,{p:[0,2.13,-depth/2]});
      g.add(new THREE.ExtrudeGeometry(arched(.54,.56),{depth:.032,bevelSize:.024,bevelThickness:.018,bevelSegments:3}),
        shade(red,-10),{p:[0,2.16,.72]});
      trim(1.51,.13,1.58,.055,red,[0,2.15,0]);
      g.add(SPH(.098,12,9),brass,{p:[.68,2.80,.05],s:[.40,1,1]});
      if(!mailboxFlagGeometry){
        const flag=new Geo();
        flag.add(CYL(.028,.028,.73,10),brass,{p:[0,.365,0]});
        const pennant=new THREE.Shape();
        pennant.moveTo(0,.51);pennant.lineTo(.28,.51);pennant.lineTo(.22,.63);
        pennant.lineTo(.28,.77);pennant.lineTo(0,.77);pennant.closePath();
        flag.add(new THREE.ExtrudeGeometry(pennant,{depth:.038,bevelSize:.015,bevelThickness:.013,bevelSegments:2}),
          brass,{p:[-.018,0,0],r:[0,Math.PI/2,0]});
        mailboxFlagGeometry=flag.build();
      }
    }else if(shape===1){
      trim(1.60,.88,1.40,.12,red,[0,2.57,0]);
      trim(1.74,.18,1.51,.075,shade(red,7),[0,3.03,0]);
      trim(1.39,.66,.055,.026,shade(red,-10),[0,2.56,.70]);
    }else if(shape===2){
      trim(1.37,1.01,1.40,.086,red,[0,2.62,0]);
      const gable=new THREE.Shape();
      gable.moveTo(-.69,0);gable.lineTo(.69,0);gable.lineTo(0,.62);gable.closePath();
      g.add(new THREE.ExtrudeGeometry(gable,{depth:1.32,bevelEnabled:false}),red,{p:[0,3.07,-.66]});
      for(const side of [-1,1])trim(.99,.135,1.61,.046,shade(red,7),[side*.35,3.37,0],[0,0,-side*.72]);
      trim(1.07,.73,.068,.032,shade(red,-10),[0,2.58,.70]);
      g.add(SPH(.13,12,9),brass,{p:[0,3.21,.68],s:[1,.68,.18]});
    }else{
      trim(1.17,1.52,1.34,.38,red,[0,2.78,0]);
      trim(.83,.64,.095,.044,shade(red,-8),[0,2.48,.63]);
    }
    if(shape===1||shape===3){
      const y=shape===1?2.80:3.10,z=shape===1?.742:.682;
      trim(.90,.15,.08,.039,brass,[0,y,z]);
      trim(.79,.075,.039,.017,'#55352e',[0,y,z+.034]);
    }
    if(shape!==1){
      const z=shape===0?.777:shape===2?.76:.691;
      g.add(SPH(.065,12,8),brass,{p:[.28,2.45,z],s:[1,1,.68]});
      for(const y of [2.32,2.60])painted(CYL(.036,.036,.14,10),brass,[-.40,y,z]);
      if(shape!==3){
        trim(.37,.23,.029,.013,shade(red,11),[-.04,2.70,z]);
        for(const side of [-1,1])g.add(BOX(.20,.019,.022),shade(red,-20),
          {p:[-.04+side*.080,2.72,z+.020],r:[0,0,side*.52]});
      }
    }
  }
  else if(t==='signpost'){
    const wood='#ba8045',lighter='#cc9251';
    g.add(CYL(.19,.24,3.12,16),wood,{p:[0,1.56,0],j:.055});
    g.add(SPH(1,16,10),lighter,{p:[0,3.10,0],s:[.28,.23,.28],j:.045});
    const arrows=signpostShape(variant)===0?[[1,2.55],[-1,1.76]]:[[1,2.55]];
    for(const [side,y] of arrows){
      const board=new THREE.Shape();
      board.moveTo(-.10,-.24);board.lineTo(1.01,-.24);
      board.quadraticCurveTo(1.08,-.24,1.14,-.19);
      board.lineTo(1.37,-.03);board.quadraticCurveTo(1.41,0,1.37,.035);
      board.lineTo(1.14,.21);board.quadraticCurveTo(1.09,.25,1.01,.25);
      board.lineTo(-.10,.25);board.quadraticCurveTo(-.17,.25,-.17,.18);
      board.lineTo(-.17,-.16);board.quadraticCurveTo(-.17,-.24,-.10,-.24);
      board.closePath();
      const mesh=new THREE.ExtrudeGeometry(board,{depth:.105,bevelSize:.034,bevelThickness:.028,bevelSegments:3});
      if(side<0)mesh.rotateY(Math.PI).translate(0,0,.105);
      g.add(mesh,lighter,{p:[0,y,.18],j:.045});
      g.add(SPH(.052,12,8),'#a67845',{p:[.03*side,y,.315],s:[1,1,.65]});
    }
    for(const side of [-1,1]){
      for(let i=0;i<4;i++)g.add(SPH(1,10,8),i%2?'#8f9b51':'#a4a758',{
        p:[side*(.28+i*.055),.12+i%2*.057,.11+(i%3)*.11],
        r:[.28,0,-side*(.22+i*.12)],s:[.046,.17,.04]
      });
      const x=side*.33,y=.26,z=.27;
      for(let i=0;i<5;i++){
        const angle=i*Math.PI*2/5;
        g.add(SPH(.047,8,7),'#f2e0b6',{p:[x+Math.cos(angle)*.052,y+Math.sin(angle)*.052,z],s:[1,1,.65]});
      }
      g.add(SPH(.038,9,7),'#d49a44',{p:[x,y,z+.027],s:[1,1,.65]});
    }
  }
  else if(t==='well'){
    const finish=WELL_COLORS[outdoorColorFinish(variant)]||WELL_COLORS[0];
    const wood='#b37a46',matched=finish[1],rope='#ba9766',metal='#625247';
    painted(CYL(1.38,1.49,.79,24),'#837e74',[0,.395,0]);
    masonryRing(1.60,1.15,0,.43,12,'#949088');
    masonryRing(1.55,1.16,.43,.44,12,'#a8a29a',.5);
    masonryRing(1.51,1.12,.87,.52,12,'#b3aa9d');
    painted(CYL(1.145,1.145,.055,32),'#528b9b',[0,.92,0]);
    for(let i=0;i<10;i++){
      const a=i*2.39996;
      g.add(SPH(1,9,7),i%2?'#798451':'#8d9260',{
        p:[1.48*Math.cos(a),.045+i%3*.21,1.48*Math.sin(a)],s:[.18,.065,.13],j:.08
      });
    }
    for(const side of [-1,1]){
      trim(.23,2.90,.25,.055,wood,[side*1.23,2.42,0]);
      trim(.21,.82,.17,.042,wood,[side*1.02,3.42,.04],[0,0,-side*.55]);
      trim(.18,1.56,.18,.042,wood,[side*1.22,4.03,0],[Math.PI/2,0,0]);
    }
    const pitch=.61;
    for(const side of [-1,1])for(let row=0;row<4;row++){
      const z=.18+row*.35,y=4.82-z*Math.tan(pitch);
      for(let col=0;col<7;col++){
        const x=(col-3)*.455;
        trim(.452,.095,.45,.035,shade(matched,((col+row*2)%4-1)*5),
          [x,y,side*z],[side*pitch,0,0]);
      }
    }
    for(let i=-3;i<=3;i++)trim(.463,.104,.25,.044,shade(matched,2),[i*.455,4.84,0]);
    painted(CYL(.115,.115,2.84,16),wood,[0,3.13,0],[0,0,Math.PI/2]);
    for(const x of [-1.22,1.22])painted(CYL(.175,.175,.10,16),wood,[x,3.13,0],[0,0,Math.PI/2]);
    for(let i=-3;i<=3;i++)g.add(new THREE.TorusGeometry(.135,.026,8,18),rope,
      {p:[i*.047,3.13,0],r:[0,Math.PI/2,0]});
    painted(CYL(.029,.029,.77,10),rope,[.14,2.75,.10]);
    painted(CYL(.045,.045,.32,10),metal,[1.44,2.99,0],[0,0,-.24]);
    painted(CYL(.064,.065,.24,12),wood,[1.56,2.84,0],[0,0,Math.PI/2]);
    const bx=.14,bz=.10;
    g.add(CYL(.276,.213,.48,20,1,true),matched,{p:[bx,1.95,bz]});
    g.add(CYL(.213,.213,.05,20),shade(matched,-15),{p:[bx,1.72,bz]});
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      trim(.10,.46,.047,.013,shade(matched,(i%3-1)*6),
        [bx+Math.sin(a)*.249,1.95,bz+Math.cos(a)*.249],[-.117,a,0,'YXZ']);
    }
    for(const [y,r] of [[1.81,.241],[2.09,.280]]){
      g.add(CYL(r,r,.045,24,1,true),metal,{p:[bx,y,bz]});
    }
    g.add(new THREE.TorusGeometry(.25,.021,8,20,Math.PI),metal,{p:[bx,2.19,bz]});
  }
  else if(t==='campfire'){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,r=1.16+(H(i,11)-.5)*.065;
      g.add(blob(.44,2,.15,i+91,.73),shade('#9e8a79',Math.round((H(i,12)-.5)*26)),{
        p:[Math.cos(a)*r,.30,Math.sin(a)*r],r:[0,-a,.12],s:[1.16,1,.96],j:.06
      });
    }
    g.add(CYL(.91,.87,.095,24),'#674032',{p:[0,.055,0]});
    for(let i=0;i<15;i++){
      const a=i*2.4,r=.17+.65*H(i,21);
      g.add(SPH(.088,8,6),i%3?'#bc482a':'#f79038',{p:[Math.cos(a)*r,.14,Math.sin(a)*r],s:[1.2,.6,1],j:.13});
    }
    for(let i=0;i<3;i++){
      const a=i*2.10+.20;
      const direction=new THREE.Vector3(Math.cos(a),-.40,Math.sin(a)).normalize();
      const center=new THREE.Vector3(Math.cos(a)*.25,.49+i*.095,Math.sin(a)*.25);
      const log=CYL(.18,.205,1.35,11);
      log.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction));
      g.add(log,'#995831',{p:center.toArray(),j:.14});
      for(const side of [-1,1]){
        const end=center.clone().addScaledVector(direction,side*.682);
        const cut=CYL(side>0?.178:.203,side>0?.178:.203,.024,16);
        cut.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction));
        g.add(cut,'#d99455',{p:end.toArray(),j:.035});
      }
    }
    const flameProfile=[[0,0],[.39,.08],[.54,.28],[.53,.51],[.39,.68],[.25,.81],[.13,.91],[0,1]];
    for(const [x,z,h,w,bend] of [[.05,-.11,1.76,.94,-.27],[-.35,.12,1.19,.57,.16],[.38,.14,1.07,.50,-.13]]){
      const flame=new THREE.LatheGeometry(flameProfile.map(([r,y])=>new THREE.Vector2(r*w,y*h)),20);
      const position=flame.attributes.position;
      for(let i=0;i<position.count;i++){
        const height=position.getY(i)/h;
        position.setX(i,position.getX(i)+bend*height*height);
      }
      flame.computeVertexNormals();
      g.add(flame,(px,py,pz)=>py>1.62?'#f47a33':Math.hypot(px-x,pz-z)<.20?'#ffe27c':'#ffac45',
        {p:[x,.48,z],s:[1,1,.90],j:0});
    }
    for(const [x,y,z,size] of [[-.45,1.94,.18,.047],[.25,2.36,-.20,.049],[.53,1.77,.09,.036],[-.12,2.50,.11,.034]]){
      g.add(new THREE.OctahedronGeometry(size),'#ffcf67',{p:[x,y,z],j:0});
    }
  }
  else if(t==='swing'){
    const wood=SWING_COLORS[outdoorColorFinish(variant)][1],rope='#ead7ad',binding='#89935f';
    for(const side of [-1,1]){
      for(const end of [-1,1]){
        trim(.32,4.12,.32,.076,wood,[side*1.76,2.03,end*.48],[-end*.20,0,-side*.095]);
      }
      trim(.22,.24,1.46,.055,wood,[side*1.86,1.02,0]);
      trim(.18,.93,.21,.045,wood,[side*1.36,3.55,0],[0,0,-side*.73]);
      for(const z of [-.70,.70])g.add(SPH(.086,12,8),shade(wood,5),{
        p:[side*2.01,1.04,z],s:[.40,1,1]
      });
    }
    g.add(CYL(.178,.178,4.20,21),wood,{p:[0,4.06,0],r:[0,0,Math.PI/2],j:.055});
    for(const x of [-2.09,2.09])g.add(SPH(.177,14,9),wood,{p:[x,4.06,0],s:[.58,1,1]});
    trim(1.88,.19,.66,.067,wood,[0,1.21,0]);
    for(const x of [-.70,.70]){
      for(const dx of [-.037,.037]){
        g.add(new THREE.TorusGeometry(.191,.032,8,24),rope,{p:[x+dx,4.06,0],r:[0,Math.PI/2,0]});
      }
      g.add(CYL(.035,.041,2.70,10),rope,{p:[x,2.69,0],j:.04});
      for(const z of [-.21,.21]){
        const line=new THREE.LineCurve3(new THREE.Vector3(x,1.56,0),new THREE.Vector3(x,1.29,z));
        g.add(new THREE.TubeGeometry(line,1,.031,8,false),rope,{j:.045});
      }
      for(let i=0;i<3;i++)g.add(CYL(.056,.054,.050,12),binding,{p:[x,1.53+i*.045,0]});
    }
  }
  else if(t==='arch'){
    const {flower,color}=flowerArchAppearance(variant);
    const wood=ARCH_FRAMES[color][1],petals=ARCH_FLOWERS[flower].slice(1);
    const radius=1.65,spring=2.82;
    for(const side of [-1,1]){
      for(const z of [-.43,.43]){
        trim(.24,spring,.24,.06,wood,[side*radius,spring/2,z]);
        trim(.35,.22,.34,.055,wood,[side*radius,.11,z]);
      }
      for(let i=1;i<=5;i++)trim(.16,.15,.99,.035,wood,[side*radius,i*.48,0]);
    }
    for(const z of [-.43,.43]){
      const points=Array.from({length:21},(_,i)=>{
        const a=i*Math.PI/20;
        return new THREE.Vector3(radius*Math.cos(a),spring+radius*Math.sin(a),z);
      });
      g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),38,.12,10,false),wood,{j:.035});
    }
    for(let i=1;i<8;i++){
      const a=i*Math.PI/8;
      trim(.18,.15,1.03,.034,wood,[radius*Math.cos(a),spring+radius*Math.sin(a),0]);
    }
    const vines=[-1,1].map(side=>Array.from({length:17},(_,i)=>{
      if(i<9)return new THREE.Vector3(side*(radius+.09*Math.sin(i*1.05)),.44+i*.30,.52+.11*Math.cos(i*1.16));
      const a=(i-8)*Math.PI/15;
      return new THREE.Vector3(side*(radius+.06)*Math.cos(a),spring+(radius+.06)*Math.sin(a),.52+.08*Math.cos(i));
    }));
    for(const points of vines){
      g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),44,.039,7,false),'#748147',{j:.04});
      for(let i=0;i<points.length;i++){
        const {x,y,z}=points[i];
        for(const side of [-1,1])g.add(SPH(1,10,7),side<0?'#899c52':'#788e4a',{
          p:[x+side*.125,y+.068,z+.035],s:[.070,.17,.035],r:[-.24,0,-side*.86],j:.045
        });
        if(i%2===0){
          const size=.081+.01*(i%3);
          for(let petal=0;petal<5;petal++){
            const a=petal*Math.PI*2/5;
            g.add(SPH(1,10,7),petals[(i/2+Number(points===vines[1]))%2],{
              p:[x+Math.cos(a)*.076,y+Math.sin(a)*.076,z+.10],s:[size,size,.041],j:.035
            });
          }
          g.add(SPH(.049,10,8),'#d69a42',{p:[x,y,z+.139],s:[1,1,.63],j:0});
        }
      }
    }
  }
  else if(t==='birdhouse'){g.add(CYL(.12,.14,3,6),'#8a5a32',{p:[0,1.5,0]});g.add(BOX(1.1,1.1,1.1),'#ffd84a',{p:[0,3.4,0]});g.add(CONE(.95,.7,4),BIRDHOUSE_COLORS[outdoorColorFinish(variant)][1],{p:[0,4.25,0],r:[0,Math.PI/4,0]});g.add(CYL(.18,.18,.05,10),'#2a1a1a',{p:[0,3.5,.56],r:[Math.PI/2,0,0]});g.add(CYL(.04,.04,.3,4),'#6a4a2a',{p:[0,3.2,.7],r:[Math.PI/2,0,0]});}
  else if(t==='windmill'){
    painted(CYL(1.2,1.8,6,8,6),'#f4ecd8',[0,3,0]);
    painted(CYL(1.71,1.8,.48,8),'#b2a18b',[0,.24,0]);
    painted(CYL(1.27,1.31,.18,8),'#d9c6a7',[0,5.87,0]);
    coneTiles(1.6,1.6,6,0,'#b0503a',8);
    painted(CYL(.2,.2,.6,6),'#6a4a2a',[0,5.4,1.4],[Math.PI/2,0,0]);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+.4,rotation=[0,0,a-Math.PI/2];
      const at=(v,z)=>[Math.cos(a)*v,5.4+Math.sin(a)*v,z];
      trim(.6,3,.08,.018,'#e8dcc0',at(1.6,1.7),rotation);
      for(const v of [.71,1.57,2.45,3.03]){
        painted(BOX(.57,.068,.038),'#b89d74',at(v,1.746),rotation);
      }
    }
    painted(CYL(.24,.24,.13,8),'#a27549',[0,5.4,1.76],[Math.PI/2,0,0]);
    door(0,.7,1.59,.9,1.4,'#8a5a32','#b48659');
    windowPane(0,3.24,1.36,.61,.66,'#b59770','#92bfd2');
  }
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
  const G=g.build();if(t==='labHouse')G.userData.labGlazing=true;if(t==='mailbox'&&mailboxShape(variant)===0)G.userData.mailboxFlag=true;if(t==='bugBox')G.userData.bugBoxGlass=true;if(t==='acornLamp')G.userData.acornLamp=true;if(t==='iceLamp')G.userData.iceLamp=true;if(t==='candle')G.userData.candleFinish=variant>=80&&variant<=81?variant-79:0;if(t==='aquarium')G.userData.aquariumDesign=variant>=60&&variant<=68?Math.floor((variant-60)/3):0;G.computeBoundingBox();const b=G.boundingBox;MODEL_R[t]=Math.max(-b.min.x,b.max.x,-b.min.z,b.max.z);MODEL_H[t]=b.max.y;return MODELS[key]=G;}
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
  if(L.fit==='starterShorts') L=Object.assign({},L,{fit:'hoodie',shirt:'#f4ede0',_sf:'starterShorts'});
  if(L.fit==='starterLong'){
    const shirts={sky:'#8099ac',ivory:'#f4ede0',sage:'#82875a'};
    const trousers={oat:'#d8bc98',charcoal:'#33302e',navy:'#3a4a7a'};
    L=Object.assign({},L,{fit:'hoodie',_sf:'starterLong',
      shirt:shirts[L.starterLongShirt]||shirts.sky,pants:trousers[L.starterLongPants]||trousers.oat});
  }
  if(SEW_FIT[L.fit]){const SF=SEW_FIT[L.fit];L=Object.assign({},L,{fit:SF.base,shirt:SF.top,pants:SF.pt,_sf:L.fit});}
  const hs=L.hs||DEF.look.hs,fit=L.fit||DEF.look.fit,garden=fit==='sageOverall',brickOveralls=fit==='brickOveralls';
  const labcoat=L._sf==='labcoat',rain=L._sf==='raincoat',sakura=L._sf==='sakura',cream='#f6e7c8';
  const rainColors={blue:['#8da8bf','#526e8a'],yellow:['#edc468','#be8c37'],
    sage:['#9da983','#68754d'],lavender:['#b59bb8','#84647f']};
  const [coat,bootColor]=rainColors[L.rainwearColor]||rainColors.blue;
  const aloha=L._sf==='aloha';
  const alohaColors={teal:['#6fa18b','#efc345'],yellow:['#eac76d','#bd453e'],red:['#b9483d','#f3dfb0']};
  const [alohaCloth,hibiscus]=alohaColors[L.alohaColor]||alohaColors.teal;
  const stripe=L._sf==='stripeT',navy='#414f66';
  const padding=L._sf==='padding',sweater=L._sf==='sweater',cinnamon='#a95d3a';
  const knitBase=L.sweaterColor==='cream'?'#f5e9d0':'#e6c99d';
  const spacesuit=L._sf==='spacesuit',spaceSage='#8b977e',spaceGold='#d2a05c';
  const hanbok=L._sf==='hanbok';
  const hanbokColors={sage:['#8a8e68','#cf937a','#c77762'],blue:['#91a8b8','#ebd4a1','#bf837d'],
    lilac:['#e9d6b6','#ad8da5','#783e57']};
  const [jacket,chima,goreum]=hanbokColors[L.hanbokColor]||hanbokColors.sage;
  const heartT=L._sf==='couple',roseTrim='#b87974';
  const elementT=L._sf==='elemT';
  const elementColors={navy:'#4e607e',sage:'#707f5e',brick:'#a05a48'};
  const elementTrim=elementColors[L.elementColor]||elementColors.navy;
  const sailor=L._sf==='sailor';
  const sailorColors={navy:['#46536c','#819ab5'],sage:['#68765a','#9ea76c'],brick:['#9e5144','#bd7e79']};
  const [sailorCollar,sailorScarf]=sailorColors[L.sailorColor]||sailorColors.navy;
  const starterLong=L._sf==='starterLong';
  const starterShorts=L._sf==='starterShorts',shorts=L._sf==='shorts'||starterShorts;
  const shortsColors={ochre:'#b77d37',ivory:'#e5d6b8',black:'#33302e'};
  const shortsCloth=starterShorts
    ? ({moss:'#7d8247',ochre:shortsColors.ochre,ivory:shortsColors.ivory,black:shortsColors.black}[L.starterShortsColor]||'#7d8247')
    : (shortsColors[L.shortsColor]||shortsColors.ochre);
  const zipup=L._sf==='zipup';
  const zipColors={periwinkle:'#8581b2',sage:'#87987b',rose:'#be8388',
    oatmeal:'#c6ad90',butter:'#e2bf73',navy:'#465675'};
  const zipCloth=zipColors[L.zipupColor]||zipColors.periwinkle;
  const gingham=L._sf==='check';
  const checkColors={brick:['#a54f3c','#cf9b7d'],sage:['#75835e','#aab18d'],
    blue:['#6485a2','#a3b4c1']};
  const [checkDark,checkMid]=checkColors[L.checkColor]||checkColors.brick;
  const checkCloth=(target,mesh,columns,rows,options)=>{
    const surface=mesh.index?mesh.toNonIndexed():mesh;
    const {position,normal,uv}=surface.attributes,tiles=[new Geo(),new Geo(),new Geo()];
    for(let i=0;i<position.count;i+=3){
      const x=(uv.getX(i)+uv.getX(i+1)+uv.getX(i+2))/3;
      const y=(uv.getY(i)+uv.getY(i+1)+uv.getY(i+2))/3;
      const tile=tiles[(Math.floor(x*columns)%2)+(Math.floor(y*rows)%2)];
      for(let j=i;j<i+3;j++){
        tile.P.push(position.getX(j),position.getY(j),position.getZ(j));
        tile.N.push(normal.getX(j),normal.getY(j),normal.getZ(j));
        tile.C.push(1,1,1);
      }
    }
    for(const [i,color] of [cream,checkMid,checkDark].entries()){
      if(tiles[i].P.length)target.add(tiles[i].build(),color,options);
    }
  };
  const dive=L._sf==='diveSuit';
  const diveColors={teal:['#275052','#a2c4b2'],navy:['#34435e','#9bb8d2'],
    plum:['#654356','#c4a5c7']};
  const maskColor=L.diveMaskColor&&L.diveMaskColor!=='match'?L.diveMaskColor:dive?L.diveColor:'teal';
  const [maskFrame,maskStrap]=diveColors[maskColor]||diveColors.teal;
  const [diveCloth,divePanel]=diveColors[L.diveColor]||diveColors.teal;
  const dropT=L._sf==='dropT',dropBlue='#8ba9c4',dropThread='#cba46d';
  const lava=L._sf==='lavaJacket',brick='#a84a38',lavaThread='#db8b47';
  const uniform=L._sf==='uniform',uniformGold='#c89d55';
  const constellationPJ=L._sf==='starPJ';
  const pajama=L._sf==='pajama'||constellationPJ;
  const pajamas={lavender:['#a48aa5',false],blue:['#89a7bf',false],sage:['#8e9c78',false],
    apricot:['#dba080',true],rose:['#ce929f',true],navy:['#424f71',true]};
  const [ordinaryPajamaCloth,pajamaStar]=pajamas[L.pajamaColor]||pajamas.lavender;
  const pajamaCloth=constellationPJ?(L.starPJColor==='lavender'?'#b5a2cc':'#35374c'):ordinaryPajamaCloth;
  const top=zipup?zipCloth:dive?diveCloth:pajama?pajamaCloth:hanbok?jacket:sweater?knitBase:aloha?alohaCloth:rain?coat:(garden||brickOveralls)?'#f6ebd3':fit==='overall'?'#f6f2ea':L.shirt;
  const denim=L._sf==='jean';
  const denimColors={dark:['#465e7c','#71869b'],light:['#91b2ce','#b1c9dd'],black:['#333841','#545b64']};
  const [denimCloth,denimCuff]=denimColors[L.denimColor]||denimColors.dark;
  const overalls=garden||denim||brickOveralls;
  const overallColors={brick:'#a85639',sage:'#82875a',navy:'#3a4a7a'};
  const sage=denim?denimCloth:brickOveralls?(overallColors[L.brickOverallsColor]||overallColors.brick):overallColors.sage;
  const pocket=denim?shade(denimCloth,8):brickOveralls?shade(sage,5):'#df9a59',boot='#a35636',denimThread='#d5a157';
  /* 다리: 살 + 양말 + 큼직한 운동화 */
  const finishFoot=(q,defaultFoot)=>{
    if(L.shoes==='cinnamonSlippers'){
      const brown='#774931',felt='#cf995c',ivory='#eee0c3',thread='#905335';
      const toeY=-.903,toeZ=.146;
      q.add(SPH(1,28,16),brown,{p:[0,-.992,.061],s:[.218,.044,.288],j:.025})
        .add(SPH(1,28,17),felt,{p:[0,-.927,.048],s:[.211,.075,.276],j:.030})
        .add(SPH(1,32,20),felt,{p:[0,toeY,toeZ],s:[.212,.112,.181],j:.027})
        .add(new THREE.TorusGeometry(.145,.026,12,36),ivory,
          {p:[0,-.850,-.051],r:[Math.PI/2,0,0],s:[1,1.14,1],j:.028});
      const point=t=>{
        const angle=t*3.72*Math.PI,r=.008+.130*t;
        const x=r*Math.cos(angle),dz=r*Math.sin(angle)*.81+.023;
        const height=.112*Math.sqrt(Math.max(0,1-(x/.212)**2-(dz/.181)**2));
        return new THREE.Vector3(x,toeY+height+.003,toeZ+dz);
      };
      for(let i=0;i<26;i++){
        const points=[point(i/26),point((i+.35)/26),point((i+.70)/26)];
        q.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),4,.0048,6,false),
          thread,{j:.014});
      }
      return q.build();
    }
    if(L.shoes!=='suedeHikingBoots'){
      defaultFoot(q);
      return q.build();
    }
    const suede='#c4955c',brick='#9d574b',sole='#654837',laces='#ede0c5';
    q.add(SPH(.222,24,14),sole,{p:[0,-.991,.071],s:[1,.20,1.33],j:.014})
      .add(SPH(.212,24,16),suede,{p:[0,-.901,.070],s:[1,.55,1.34],j:.020})
      .add(SPH(.195,20,14),suede,{p:[0,-.790,-.005],s:[1,.94,1.02],j:.018})
      .add(new THREE.TorusGeometry(.154,.037,10,24),brick,{p:[0,-.675,-.001],
        r:[Math.PI/2,0,0],s:[1,1.04,1],j:.018})
      .add(CAP(.022,.044),suede,{p:[0,-.658,-.173],s:[1,1,.55],j:.012});
    const lace=(points,r)=>q.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
      points.map(p=>new THREE.Vector3(...p))),14,r,7,false),laces,{j:.007});
    const rows=[[-.848,.244],[-.798,.218],[-.747,.190]];
    for(let i=0;i<rows.length;i++){
      const [y,z]=rows[i];
      for(const side of [-1,1]){
        q.add(new THREE.TorusGeometry(.011,.0035,7,12),'#ad8956',{p:[side*.065,y,z],j:.008});
        if(i<rows.length-1){
          const [nextY,nextZ]=rows[i+1];
          lace([[side*.065,y,z+.003],[0,(y+nextY)/2,(z+nextZ)/2+.017],[-side*.065,nextY,nextZ+.003]],.005);
        }
      }
    }
    for(const side of [-1,1]){
      lace([[0,-.735,.201],[side*.035,-.704,.193],[side*.057,-.715,.194],[0,-.735,.201]],.0055);
      lace([[0,-.735,.201],[side*.035,-.762,.216],[side*.043,-.782,.228]],.0045);
    }
    return q.build();
  };
  const leg=()=>{
    if(starterLong)return finishFoot(new Geo()
      .add(CAP(.17,.61),L.pants,{p:[0,-.34,0],s:[1,1,1.13],j:.012})
      .add(CYL(.166,.157,.085,24),shade(L.pants,-5),{p:[0,-.747,0],s:[1,1,1.13],j:.010}),
      q=>q.add(SPH(.21,20,12),'#a35636',{p:[0,-.90,.085],s:[1,.54,1.42],j:.015}));

    if(shorts)return finishFoot(new Geo()
      .add(CAP(.109,.56),L.skin,{p:[0,-.447,0],j:.012})
      .add(SPH(.207,18,12),shortsCloth,{p:[0,-.219,0],s:[1,1.61,1.08],j:.016})
      .add(CYL(.177,.168,.074,24),shade(shortsCloth,8),{p:[0,-.47,.001],s:[1,1,1.08],j:.014}),q=>q.add(SPH(.19,16,10),cream,{p:[0,-.91,.062],s:[1,.59,1.32],j:.014}));
    if(dive)return finishFoot(new Geo()
      .add(CAP(.108,.56),L.skin,{p:[0,-.454,0],j:.012})
      .add(SPH(.197,18,12),top,{p:[0,-.235,0],s:[1,1.49,1.02],j:.015})
      .add(CYL(.165,.159,.046,24),top,{p:[0,-.438,0],j:.012})
      .add(new THREE.TorusGeometry(.159,.006,8,24),cream,{p:[0,-.421,0],r:[Math.PI/2,0,0],j:0}),q=>q.add(SPH(.174,16,10),shade(top,-10),{p:[0,-.91,.059],s:[1,.48,1.29],j:.012}));
    if(uniform)return finishFoot(new Geo()
      .add(CAP(.115,.53),L.skin,{p:[0,-.454,0],j:.015})
      .add(SPH(.211,18,12),top,{p:[0,-.252,0],s:[1,1.67,1.08],j:.019})
      .add(CYL(.179,.173,.086,18),shade(top,9),{p:[0,-.522,0],s:[1,1,1.08],j:.016}),q=>q.add(SPH(.19,18,12),'#6d4936',{p:[0,-.89,.063],s:[1,.59,1.37],j:.014}));
    if(pajama)return finishFoot(new Geo()
      .add(CAP(.115,.54),L.skin,{p:[0,-.456,0],j:.016})
      .add(SPH(.213,18,12),pajamaCloth,{p:[0,-.258,0],s:[1,1.65,1.09],j:.018})
      .add(new THREE.TorusGeometry(.16,.024,8,22),cream,{p:[0,-.513,0],r:[Math.PI/2,0,0],s:[1,1.09,1],j:.012}),q=>q.add(SPH(.188,16,10),cream,{p:[0,-.909,.066],s:[1,.61,1.37],j:.014}));
    if(spacesuit)return finishFoot(new Geo()
      .add(CAP(.157,.48),top,{p:[0,-.366,0],j:.018})
      .add(SPH(.167,18,12),top,{p:[0,-.63,0],s:[1,1.04,1],j:.016})
      .add(SPH(.116,16,10),spaceSage,{p:[0,-.44,.154],s:[1,1.07,.46],j:.017}),q=>q.add(SPH(.20,18,12),top,{p:[0,-.867,.062],s:[1,.74,1.34],j:.017})
      .add(SPH(.203,18,12),spaceGold,{p:[0,-.981,.063],s:[1,.32,1.34],j:.016}));
    if(rain)return finishFoot(new Geo()
      .add(CAP(.12,.58),L.skin,{p:[0,-.41,0],j:.018}),q=>q.add(CYL(.152,.172,.32,18),bootColor,{p:[0,-.76,.018],j:.017})
      .add(SPH(.20,18,12),bootColor,{p:[0,-.91,.065],s:[1,.62,1.34],j:.017})
      .add(new THREE.TorusGeometry(.15,.026,8,20),bootColor,{p:[0,-.603,.018],r:[Math.PI/2,0,0],j:.014})
      .add(SPH(.205,18,12),cream,{p:[0,-.989,.067],s:[1,.26,1.34],j:.014}));
    if(overalls)return finishFoot(new Geo()
      .add(SPH(.25,18,12),sage,{p:[0,-.31,0],s:[1,2.1,1.13],j:.015})
      .add(brickOveralls?SPH(.192,24,12):CYL(.205,.195,.15,18),denim?denimCuff:shade(sage,-9),
        {p:[0,-.73,0],s:brickOveralls?[1,.45,1.13]:[1,1,1.13],j:.015}),q=>q.add(SPH(.23,18,12),boot,{p:[0,-.9,.085],s:[1,.54,1.42],j:.015}));
    const q=new Geo().add(CAP(.12,.6),fit==='hoodie'?L.skin:'#3a3040',{p:[0,-.4,0]}).add(CYL(.135,.14,.34,10),'#f4efe4',{p:[0,-.72,0]}).add(new THREE.TorusGeometry(.135,.03,5,12),'#d8cfc0',{p:[0,-.56,0],r:[Math.PI/2,0,0]});
    return finishFoot(q,q=>q.add(SPH(.21,14,10),'#fff6e8',{p:[0,-.9,.06],s:[1,.72,1.45],ao:1}).add(CYL(.2,.21,.07,14),'#d8b070',{p:[0,-1.0,.06],s:[1,1,1.45]}).add(SPH(.08,6,4),L.pants,{p:[0,-.8,.25],s:[1.4,.5,.6]}));};
  const legOffset=starterLong?.18:overalls?.23:pajama||uniform||dive||shorts?.197:rain?.20:.17;
  const legL=part(leg(),[-legOffset,CHB.by,0]),legR=part(leg(),[legOffset,CHB.by,0]);
  /* 몸통 + 옷 */
  const bd=new Geo();bd.add(CYL(.12,.13,.2,10),L.skin,{p:[0,1.03,0]});
  if(sakura||fit==='dress'&&!L._sf){
    const rose=sakura?'#b86e64':L.pants;
    bd.add(CYL(.31,.326,.47,24),top,{p:[0,.78,0],s:[1,1,.91],j:.018})
      .add(SPH(.31,18,12),top,{p:[0,.97,0],s:[1.09,.32,.87],j:.018})
      .add(CYL(.327,.346,.055,32),rose,{p:[0,.545,0],s:[1,1,.94],j:.015});
    const profile=[[0,-.33],[.48,-.33],[.58,-.305],[.621,-.25],[.616,-.186],
      [.545,.011],[.455,.229],[.336,.533],[0,.538]].map(([r,y])=>new THREE.Vector2(r,y));
    const skirt=new THREE.LatheGeometry(profile,64),p=skirt.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x);
      const hem=Math.max(0,1-(y+.33)/.86);
      p.setXYZ(i,x*(1+.044*hem*Math.cos(8*a)),y-.036*hem**3*Math.cos(8*a),
        .89*z*(1+.044*hem*Math.cos(8*a)));
    }
    bd.add(smoothN(skirt),top,{j:.016,ao:1});
    for(const side of [-1,1]){
      bd.add(SPH(.16,18,12),cream,{p:[side*.124,.99,.236],s:[1,.51,.43],r:[.20,0,side*.36],j:.012});
      bd.add(SPH(.115,14,10),cream,{p:[side*.101,1.0,-.241],s:[1,.43,.35],j:.012});
    }
    bd.add(SPH(.033,12,8),cream,{p:[0,.956,-.288],s:[1,1,.6],j:.01});
    const flowers=sakura?[[.288,.008,.44,.054],[.217,-.120,.502,.037],[.352,-.148,.446,.032]]:[];
    for(const [x,y,z,r] of flowers){
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5;
        bd.add(SPH(r*.60,10,7),cream,
          {p:[x+Math.cos(a)*r*.66,y+Math.sin(a)*r*.66,z],s:[1.2,.73,.37],r:[0,.29,a],j:.01});
      }
      bd.add(SPH(r*.36,9,6),rose,{p:[x,y,z+.014],s:[1,1,.5],j:.008});
    }
  }
  else if(hanbok){
    const skirtProfile=[[0,-.41],[.53,-.41],[.633,-.38],[.663,-.32],[.652,-.22],
      [.552,.13],[.448,.43],[.341,.704],[0,.705]].map(([r,y])=>new THREE.Vector2(r,y));
    const skirt=new THREE.LatheGeometry(skirtProfile,64),p=skirt.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x);
      const fold=1+.057*Math.cos(12*a)*Math.max(0,1-(y+.41)*.55);
      p.setXYZ(i,x*fold,y,z*.9*fold);
    }
    bd.add(smoothN(skirt),chima,{j:.020,ao:1})
      .add(CYL(.31,.371,.38,24),top,{p:[0,.845,0],s:[1,1,.88],j:.02})
      .add(SPH(.323,20,12),top,{p:[0,1.009,0],s:[1.01,.23,.88],j:.017})
      .add(CYL(.366,.364,.038,28),shade(top,-7),{p:[0,.657,0],s:[1,1,.89],j:.015});
    for(const side of [-1,1]){
      bd.add(SPH(.167,18,12),cream,{p:[side*.079,.958,.267],s:[1.05,.30,.37],
        r:[.18,0,side*.69],j:.014});
      bd.add(SPH(.067,14,10),goreum,{p:[-.068+side*.065,.844,.335],
        s:[1.33,.51,.47],r:[0,0,side*.18],j:.017});
      bd.add(SPH(.122,16,10),goreum,{p:[-.08+side*.044,.703+(side>0?.02:-.02),.359],
        s:[.28,1.17,.22],r:[0,.12,side*.17],j:.016});
    }
    bd.add(SPH(.042,12,8),goreum,{p:[-.069,.844,.363],s:[.83,1,.69],j:.016});
    const mark=([x,y,z])=>new THREE.Vector3(x,y,z);
    const branch=[[.081,-.235,.565],[.177,-.164,.549],[.255,-.069,.484],[.302,.035,.441]];
    bd.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(branch.map(mark)),18,.008,6,false),
      '#8f6d51',{j:.012});
    for(const [x,y,z,r] of [[.166,-.172,.554,.044],[.244,-.077,.496,.048],[.293,.017,.452,.026]]){
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5;
        bd.add(SPH(r*.62,10,7),cream,{p:[x+Math.cos(a)*r*.64,y+Math.sin(a)*r*.64,z],
          s:[1.02,.77,.44],r:[0,.44,a],j:.012});
      }
      bd.add(SPH(r*.3,9,6),'#d6ab72',{p:[x,y,z+.012],s:[1,1,.63],j:0});
    }
  }
  else if(labcoat){
    const profile=[[0,-.13],[.47,-.13],[.505,-.10],[.503,-.05],[.471,.184],
      [.423,.45],[.36,.78],[.32,.99],[.23,1.055],[0,1.055]].map(([r,y])=>new THREE.Vector2(r,y));
    bd.add(new THREE.LatheGeometry(profile,36),top,{s:[1,1,.86],j:.019,ao:1})
      .add(SPH(.246,16,12),top,{p:[0,1.0,-.143],s:[1,.32,.60],j:.014})
      .add(SPH(.108,16,10),shade(top,-8),{p:[0,.30,.36],s:[.55,3.65,.41],j:.013})
      .add(SPH(.204,16,10),shade(top,-6),{p:[0,.47,-.358],s:[1,.29,.24],j:.013});
    for(const side of [-1,1]){
      bd.add(SPH(.172,18,12),top,{p:[side*.123,.902,.264],s:[1.06,.53,.37],r:[.28,side*.18,side*.69],j:.013})
        .add(SPH(.133,16,12),shade(top,3),{p:[side*.235,.242,.352],s:[.96,.92,.37],r:[0,side*.44,0],j:.015})
        .add(SPH(.033,12,8),'#f2d7a2',{p:[side*.145,.472,-.397],s:[1,1,.48],j:.012});
    }
    for(const y of [.68,.43,.182]){
      bd.add(SPH(.041,12,8),'#f2d7a2',{p:[0,y,.391-.12*(y-.40)],s:[1,1,.57],j:.01});
    }
    bd.add(SPH(.106,16,12),shade(top,4),{p:[.192,.705,.315],s:[1,.9,.39],r:[0,.35,0],j:.015});
    const mark=(points,r,color)=>{
      const p=new THREE.CatmullRomCurve3(points.map(([x,y])=>new THREE.Vector3(.192+x,.697+y,.358)));
      bd.add(new THREE.TubeGeometry(p,15,r,6,false),color,{j:0});
    };
    mark([[-.015,.037],[-.014,.008],[-.036,-.025],[-.027,-.04],[.024,-.04],
      [.036,-.027],[.014,.008],[.014,.037],[-.015,.037]],.005,'#9a7658');
    mark([[0,.035],[0,.071]],.0045,'#7d925c');
    for(const side of [-1,1]){
      bd.add(SPH(.018,10,7),'#7d925c',{p:[.192+side*.016,.772,.36],s:[1.27,.53,.3],r:[0,0,side*.52],j:0});
    }
  }
  else if(stripe){
    const rings=[[.40,.12],[.431,.16],[.430,.27],[.415,.39],[.400,.51],[.386,.63],[.373,.75],[.354,.87],[.315,.986],[.225,1.045]];
    const shirt=new THREE.LatheGeometry(rings.map(([r,y])=>new THREE.Vector2(r,y)),40);
    const panels=shirt.toNonIndexed(),p=panels.attributes.position;
    const light=new Geo(),dark=new Geo();
    for(let i=0;i<p.count;i+=3){
      const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3;
      const target=y<.27||(y>=.39&&y<.51)||(y>=.63&&y<.75)?dark:light;
      for(let j=i;j<i+3;j++){
        target.P.push(p.getX(j),p.getY(j),p.getZ(j));
        const normal=panels.attributes.normal;
        target.N.push(normal.getX(j),normal.getY(j),normal.getZ(j));
        target.C.push(1,1,1);
      }
    }
    for(const [part,color] of [[light,cream],[dark,navy]])bd.add(part.build(),color,{s:[1,1,.90],j:.015});
    bd.add(CYL(.41,.41,.03,32),navy,{p:[0,.137,0],s:[1,1,.90],j:.01})
      .add(new THREE.TorusGeometry(.218,.038,9,32),navy,{p:[0,1.03,0],r:[Math.PI/2,0,0],s:[1,.85,1],j:.012})
      .add(CYL(.38,.405,.28,18),L.pants,{p:[0,-.035,0],j:.014});
    const star=new THREE.Shape();
    for(let i=0;i<10;i++){
      const a=Math.PI/2+i*Math.PI/5,r=i%2?.033:.061,x=r*Math.cos(a),y=r*Math.sin(a);
      if(i===0)star.moveTo(x,y);else star.lineTo(x,y);
    }
    star.closePath();
    bd.add(new THREE.ExtrudeGeometry(star,{depth:.009,bevelEnabled:true,bevelSize:.005,
      bevelThickness:.004,bevelSegments:2}),'#d9a65c',{p:[.217,.315,.348],r:[0,.44,0],j:.01});
  }
  else if(L._sf==='digVest'){
    const vest=L.shirt, edge=shade(vest,-13), flap=shade(vest,9);
    const profile=[[0,.17],[.393,.17],[.433,.207],[.43,.33],[.407,.58],
      [.375,.81],[.313,.982],[.224,1.027],[0,1.027]].map(([r,y])=>new THREE.Vector2(r,y));
    bd.add(new THREE.LatheGeometry(profile,36),vest,{s:[1,1,.88],j:.016})
      .add(CYL(.381,.377,.29,24),L.pants,{p:[0,.025,0],s:[1,1,.88],j:.014})
      .add(SPH(.113,16,10),top,{p:[0,.941,.206],s:[1,1.1,.93],j:.012})
      .add(SPH(.095,16,10),edge,{p:[0,.541,.34],s:[.16,3.55,.50],j:.012})
      .add(SPH(.152,16,10),edge,{p:[0,.368,-.353],s:[1.49,.30,.35],j:.012});
    for(const side of [-1,1]){
      const x=side*.222, rotation=[0,side*.43,0];
      bd.add(SPH(.138,18,12),edge,{p:[x,.36,.326],s:[1,.87,.43],r:rotation,j:.014})
        .add(SPH(.127,18,12),vest,{p:[x,.36,.344],s:[1,.86,.40],r:rotation,j:.014})
        .add(SPH(.135,18,12),flap,{p:[x,.419,.348],s:[1.03,.45,.44],r:rotation,j:.012});
    }
    bd.add(BOX(.09,.069,.027),cream,{p:[.133,.368,-.403],j:.009})
      .add(BOX(.058,.043,.029),edge,{p:[.133,.368,-.408],j:.009})
      .add(SPH(.074,16,10),edge,{p:[.195,.756,.302],s:[1,1,.53],r:[0,.42,0],j:.011});
    const spiral=Array.from({length:33},(_,i)=>{
      const t=i/32, angle=t*Math.PI*4.35, radius=.004+.052*t, x=radius*Math.cos(angle);
      return new THREE.Vector3(.195+x,.756+radius*Math.sin(angle),.344-x*.37);
    });
    bd.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral),40,.006,7,false),cream,{j:0});
  }
  else if(dive){
    const profile=[[.349,-.09],[.398,.04],[.425,.23],[.402,.42],
      [.380,.61],[.358,.80],[.311,.95],[.21,1.039]];
    const skin=(start,arc)=>new THREE.LatheGeometry(
      profile.map(([r,y])=>new THREE.Vector2(r,y)),24,start,arc);
    bd.add(skin(0,Math.PI*2),top,{s:[1,1,.89],j:.015});
    for(const side of [-1,1]){
      const panel=skin(side*Math.PI/2-.34,.68);
      const p=panel.attributes.position;
      for(let i=0;i<p.count;i++){
        const y=p.getY(i);
        const a=Math.atan2(p.getX(i),p.getZ(i)), direction=side*Math.PI/2;
        const radius=Math.hypot(p.getX(i),p.getZ(i))+.006;
        const angle=direction+(a-direction)*Math.min(1,Math.max(.05,(.86-y)*3));
        p.setXYZ(i,Math.sin(angle)*radius,y,Math.cos(angle)*radius);
      }
      panel.computeVertexNormals();
      bd.add(panel,divePanel,{s:[1,1,.89],j:.012});
    }
    bd.add(CYL(.206,.214,.085,24),top,{p:[0,1.045,0],s:[1,1,.89],j:.013})
      .add(CAP(.018,.293),shade(top,-16),{p:[0,.783,.318],r:[-.23,0,0],j:.011})
      .add(CAP(.014,.070),'#e48871',{p:[0,.891,.314],j:.012});
    for(let i=0;i<5;i++){
      const a=(i-2)*.36;
      bd.add(SPH(.025,12,8),cream,{p:[.183+Math.sin(a)*.025,.745+Math.cos(a)*.020,.315],
        s:[.68,1.5,.43],r:[0,.43,-a],j:.009});
    }
  }
  else if(sailor){
    const profile=[[0,.14],[.393,.14],[.425,.19],[.415,.33],[.394,.59],
      [.368,.82],[.315,.981],[.25,1.038],[0,1.038]].map(([r,y])=>new THREE.Vector2(r,y));
    bd.add(new THREE.LatheGeometry(profile,36),top,{s:[1,1,.90],j:.017})
      .add(CYL(.374,.398,.29,22),L.pants,{p:[0,-.02,0],s:[1,1,.89],j:.014})
      .add(SPH(.041,13,9),sailorScarf,{p:[0,.734,.372],s:[1,1,.63],j:.013});
    const line=(points)=>bd.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
      points.map(p=>new THREE.Vector3(...p))),18,.008,8,false),cream,{j:.008});
    const collar=new THREE.Shape();
    collar.moveTo(-.26,1.007);collar.lineTo(.26,1.007);
    collar.quadraticCurveTo(.34,.80,.281,.713);collar.quadraticCurveTo(0,.681,-.281,.713);
    collar.quadraticCurveTo(-.34,.80,-.26,1.007);
    bd.add(new THREE.ExtrudeGeometry(collar,{depth:.015,bevelEnabled:true,
      bevelSize:.010,bevelThickness:.007,bevelSegments:2}),sailorCollar,{p:[0,0,-.337],j:.016});
    for(const y of [.726,.749]){
      line([[-.262,.956,-.346],[-.286,.82,-.349],[-.247,y,-.347],
        [0,y-.012,-.347],[.247,y,-.347],[.286,.82,-.349],[.262,.956,-.346]]);
    }
    for(const side of [-1,1]){
      bd.add(SPH(.168,18,12),sailorCollar,{p:[side*.136,.916,.264],
        s:[1.27,.52,.46],r:[.14,side*.33,side*.65],j:.016})
        .add(SPH(.101,16,10),sailorScarf,{p:[side*.064,.647,.364],s:[.46,1.07,.35],
          r:[0,side*.21,side*.48],j:.014});
      for(const y of [0,.025]){
        line([[side*.282,.978+y,.263],[side*.229,.898+y,.311],
          [side*.125,.84+y,.344],[side*.029,.794+y,.345]]);
      }
    }
    for(const y of [.52,.39,.26]){
      bd.add(SPH(.029,10,7),cream,{p:[0,y,.363+( .52-y)*.06],s:[1,1,.54],j:.009});
    }
  }
  else if(starterLong){
    const profile=[[0,.28],[.381,.28],[.394,.31],[.382,.51],[.348,.82],
      [.302,.99],[.223,1.035],[0,1.035]].map(([radius,y])=>new THREE.Vector2(radius,y));
    bd.add(CYL(.359,.381,.37,32),L.pants,{p:[0,.12,0],s:[1,1,.91],j:.012})
      .add(new THREE.LatheGeometry(profile,44),top,{s:[1,1,.89],j:.010})
      .add(CYL(.388,.384,.042,36),shade(top,-4),{p:[0,.303,0],s:[1,1,.89],j:.008})
      .add(new THREE.TorusGeometry(.212,.015,8,28),shade(top,-6),
        {p:[0,1.03,0],r:[Math.PI/2,0,0],s:[1,.89,1],j:.006})
      .add(SPH(.090,20,12),shade(top,-6),{p:[.142,.762,.277],s:[.84,.94,.30],r:[0,.24,0],j:.008})
      .add(CAP(.009,.107),top,{p:[.14,.804,.298],r:[0,.24,Math.PI/2],j:.007});
  }
  else if(starterShorts){
    const profile=[[0,.29],[.385,.29],[.399,.34],[.389,.46],[.368,.69],
      [.338,.87],[.302,.99],[.225,1.035],[0,1.035]]
      .map(([r,y])=>new THREE.Vector2(r,y));
    bd.add(new THREE.LatheGeometry(profile,44),top,{s:[1,1,.89],j:.014})
      .add(CYL(.391,.385,.050,36),shade(top,-4),{p:[0,.315,0],s:[1,1,.89],j:.010})
      .add(CYL(.363,.399,.31,32),shortsCloth,{p:[0,.125,0],s:[1,1,.94],j:.015})
      .add(SPH(.091,20,12),shade(top,-6),{p:[.136,.768,.284],s:[.85,1,.32],r:[0,.26,0],j:.008})
      .add(CAP(.011,.111),top,{p:[.136,.814,.306],r:[0,.26,Math.PI/2],j:.008})
      .add(CAP(.006,.132),shade(shortsCloth,-8),{p:[0,.163,-.355],j:.006});
  }
  else if(shorts){
    bd.add(CYL(.309,.366,.70,28),top,{p:[0,.677,0],s:[1,1,.89],j:.016})
      .add(SPH(.321,18,12),top,{p:[0,1.0,0],s:[1,.19,.88],j:.013})
      .add(CYL(.363,.401,.327,28),shortsCloth,{p:[0,.125,0],s:[1,1,.94],j:.018})
      .add(CYL(.368,.379,.089,32),shade(shortsCloth,5),{p:[0,.267,0],s:[1,1,.95],j:.014})
      .add(SPH(.034,12,8),'#cca463',{p:[.018,.264,.365],s:[1,1,.51],j:.013});
    const backZ=-.365, pocketX=.197;
    bd.add(SPH(.110,16,12),shade(shortsCloth,7),{p:[pocketX,.091,backZ],
      s:[.94,.82,.40],r:[0,-.40,0],j:.013});
    for(const side of [-1,1]){
      bd.add(CAP(.010,.113),shade(shortsCloth,-15),{p:[side*.257,.15,.281],
        r:[0,side*.41,-side*.51],j:.009});
      bd.add(SPH(.029,11,8),cream,{p:[pocketX+side*.022,.091+side*.016,backZ-.041],
        s:[.49,.9,.30],r:[0,-.40,side*.71],j:.008});
    }
    for(let i=0;i<14;i++){
      const a=Math.PI*.59+i*Math.PI*.82/13;
      bd.add(CAP(.010,.046),shade(shortsCloth,9),{p:[.369*Math.sin(a),.265,.356*Math.cos(a)],
        r:[0,a,0],j:.012});
    }
  }
  else if(zipup){
    const profile=[[0,.15],[.386,.15],[.421,.20],[.437,.28],[.432,.41],
      [.404,.65],[.364,.86],[.305,1.01],[.226,1.044],[0,1.044]]
      .map(([r,y])=>new THREE.Vector2(r,y));
    bd.add(new THREE.LatheGeometry(profile,36),top,{s:[1,1,.89],j:.018})
      .add(CYL(.399,.389,.074,32),shade(top,-7),{p:[0,.176,0],s:[1,1,.88],j:.013})
      .add(CYL(.37,.394,.28,20),L.pants,{p:[0,-.02,0],s:[1,1,.89],j:.013})
      .add(SPH(.292,20,13),top,{p:[0,.953,-.213],s:[1.14,.85,.92],j:.018})
      .add(SPH(.228,20,13),cream,{p:[0,1.018,-.112],s:[1.05,.58,.99],j:.015})
      .add(CAP(.018,.68),shade(top,-12),{p:[0,.56,.365],r:[-.094,0,0],j:.012});
    for(let i=0;i<24;i++){
      const y=.21+i*.03;
      bd.add(BOX(.022,.009,.012),'#c7c5be',{p:[i%2?.003:-.003,y,.401-(y-.21)*.12],j:.004});
    }
    bd.add(SPH(.028,12,8),'#dedbd4',{p:[0,.863,.327],s:[.72,1.31,.51],j:.008});
    for(const side of [-1,1]){
      bd.add(SPH(.151,16,11),top,{p:[side*.163,.973,.237],s:[1.12,.60,.61],r:[0,side*.35,side*.53],j:.014})
        .add(SPH(.126,16,10),shade(top,4),{p:[side*.208,.335,.335],
          s:[1.02,.81,.34],r:[0,side*.45,0],j:.016});
      const path=[[side*.123,.934,.324],[side*.142,.805,.351],
        [side*.14,.697,.375],[side*.16,.623,.382]].map(p=>new THREE.Vector3(...p));
      bd.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),16,.012,8,false),cream,{j:.01})
        .add(SPH(.018,10,6),cream,{p:[side*.16,.623,.382],j:.009});
    }
  }
  else if(gingham){
    const profile=[[0,.14],[.397,.14],[.418,.18],[.415,.31],[.403,.44],[.391,.57],
      [.377,.70],[.360,.83],[.323,.953],[.237,1.035],[0,1.035]]
      .map(([r,y])=>new THREE.Vector2(r,y));
    checkCloth(bd,new THREE.LatheGeometry(profile,48),24,10,{s:[1,1,.90],j:.014});
    bd.add(CYL(.374,.397,.28,20),L.pants,{p:[0,0,0],s:[1,1,.89],j:.013})
      .add(SPH(.094,16,12),checkMid,{p:[0,.589,.337],s:[.36,4.63,.45],j:.01});
    for(const side of [-1,1]){
      checkCloth(bd,SPH(.156,24,12),8,6,{p:[side*.132,.946,.258],
        s:[1.11,.47,.37],r:[.16,side*.23,side*.57],j:.012});
    }
    checkCloth(bd,SPH(.111,24,12),8,6,{p:[.189,.679,.311],s:[.91,.97,.42],r:[0,.43,0],j:.013});
    for(const y of [.792,.58,.36]){
      bd.add(SPH(.039,12,8),cream,{p:[.016,y,.355+(.8-y)*.09],s:[1,1,.49],j:.011});
    }
  }
  else if(dropT||elementT||heartT){
    const profile=[[0,.15],[.391,.15],[.418,.18],[.421,.24],[.406,.45],
      [.383,.69],[.347,.89],[.278,1.01],[.196,1.042],[0,1.042]]
      .map(([r,y])=>new THREE.Vector2(r,y));
    bd.add(new THREE.LatheGeometry(profile,40),top,{s:[1,1,.89],j:.016})
      .add(CYL(.373,.398,.29,22),L.pants,{p:[0,-.015,0],s:[1,1,.89],j:.016})
      .add(new THREE.TorusGeometry(.204,.027,10,36),elementT?elementTrim:heartT?roseTrim:dropBlue,
        {p:[0,1.033,0],r:[Math.PI/2,0,0],s:[1,.88,1],j:.012});
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18;
      bd.add(CAP(.004,.031),dropThread,{p:[.418*Math.sin(a),.196,.375*Math.cos(a)],
        r:[0,a,-Math.PI/2],j:0});
    }
    if(dropT){
    const motif=new THREE.Shape();
    motif.moveTo(0,.062);
    motif.bezierCurveTo(-.021,.029,-.052,.003,-.05,-.020);
    motif.bezierCurveTo(-.044,-.073,.044,-.073,.05,-.020);
    motif.bezierCurveTo(.052,.003,.021,.029,0,.062);
    motif.closePath();
    bd.add(new THREE.ExtrudeGeometry(motif,{depth:.008,bevelEnabled:true,bevelSize:.006,
      bevelThickness:.004,bevelSegments:2}),dropBlue,
      {p:[.175,.763,.312],r:[0,.40,0],j:.012})
      .add(SPH(.015,10,7),'#e2edf3',{p:[.158,.744,.334],s:[.55,1.3,.24],r:[0,.40,-.35],j:0});
    }
  }
  else if(lava){
    const shell=(rings)=>new THREE.LatheGeometry(rings.map(([r,y])=>new THREE.Vector2(r,y)),40);
    const seam=(a)=>.76+.04*Math.cos(2*a);
    const lower=shell([[0,.16],[.39,.16],[.427,.22],[.421,.38],[.397,.60],[.374,.76]]);
    const upper=shell([[.374,.76],[.344,.92],[.255,1.02],[.205,1.04]]);
    for(const panel of [lower,upper]){
      const p=panel.attributes.position;
      for(let i=0;i<p.count;i++){
        if(Math.abs(p.getY(i)-.76)<.001)
          p.setY(i,seam(Math.atan2(p.getX(i),p.getZ(i))));
      }
      panel.computeVertexNormals();
    }
    bd.add(lower,top,{s:[1,1,.9],j:.017})
      .add(upper,brick,{s:[1,1,.9],j:.016})
      .add(CYL(.402,.399,.072,32),shade(top,-8),{p:[0,.172,0],s:[1,1,.90],j:.013})
      .add(CYL(.397,.378,.28,22),L.pants,{p:[0,.008,0],s:[1,1,.89],j:.014})
      .add(shell([[.18,1.02],[.211,1.02],[.204,1.112],[.18,1.112],[.18,1.02]]),top,
        {s:[1,1,.91],j:.014});
    for(let i=0;i<40;i++){
      const a=i*Math.PI/20;
      bd.add(CAP(.005,.032),lavaThread,{p:[.376*Math.sin(a),seam(a),.34*Math.cos(a)],
        r:[0,a,-Math.PI/2],j:0});
      bd.add(CAP(.004,.031),lavaThread,{p:[.404*Math.sin(a),.174,.365*Math.cos(a)],
        r:[0,a,-Math.PI/2],j:0});
    }
    for(let i=0;i<26;i++){
      const y=.17+i*.035;
      const z=y<.76?.384-(y-.22)*.083:.339-(y-.76)*.60;
      bd.add(BOX(.027,.009,.013),'#938473',{p:[i%2?.003:-.003,y,z],j:.005});
    }
    bd.add(SPH(.044,12,9),brick,{p:[0,.933,.258],s:[.61,1.28,.40],j:.012});
    for(const side of [-1,1]){
      bd.add(CAP(.019,.172),shade(top,-15),{p:[side*.235,.385,.314],r:[0,side*.47,-side*.46],j:.009});
      for(let i=0;i<6;i++){
        bd.add(SPH(.005,8,6),lavaThread,{p:[side*(.193+i*.014),.459-i*.026,.320],j:0});
      }
    }
  }
  else if(uniform){
    const profile=[[0,.21],[.40,.21],[.431,.24],[.419,.36],[.393,.58],
      [.365,.85],[.32,.99],[.24,1.057],[0,1.057]].map(([r,y])=>new THREE.Vector2(r,y));
    bd.add(new THREE.LatheGeometry(profile,36),top,{s:[1,1,.88],j:.018,ao:1})
      .add(CYL(.375,.395,.28,22),top,{p:[0,.065,0],s:[1,1,.90],j:.017})
      .add(CYL(.208,.208,.113,24),cream,{p:[0,1.017,0],s:[1,1,.91],j:.016})
      .add(SPH(.093,16,11),shade(top,6),{p:[0,.58,.326],s:[.57,3.96,.45],j:.015})
      .add(SPH(.104,14,10),shade(top,8),{p:[0,.31,-.354],s:[.53,.94,.41],j:.015})
      .add(SPH(.031,10,8),uniformGold,{p:[0,.331,-.397],s:[1,1,.48],j:.012});
    for(const y of [.76,.575,.391])bd.add(SPH(.038,11,8),uniformGold,
      {p:[.018,y,.360+.053*(1-y)],s:[1,1,.51],j:.012});
    for(const side of [-1,1]){
      bd.add(SPH(.102,16,10),shade(top,4),{p:[side*.216,.434,.313],s:[1.24,.67,.38],r:[0,side*.37,0],j:.017});
    }
    for(let i=0;i<30;i++){
      const a=i*Math.PI*2/30;
      bd.add(CAP(.005,.024),uniformGold,{p:[.424*Math.sin(a),.255,.377*Math.cos(a)],r:[0,a,-Math.PI/2],j:0});
    }
    bd.add(new THREE.TorusGeometry(.063,.007,8,24),uniformGold,{p:[.203,.806,.296],r:[0,.38,0],j:0});
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      bd.add(new THREE.OctahedronGeometry(.03),uniformGold,{p:[.203+Math.sin(a)*.035,.806+Math.cos(a)*.035,.306-Math.sin(a)*.013],
        s:[.48,1.30,.26],r:[0,.38,-a],j:0});
    }
  }
  else if(pajama){
    const profile=[[0,.13],[.38,.13],[.423,.18],[.424,.23],[.41,.42],[.383,.71],
      [.344,.94],[.26,1.053],[0,1.053]].map(([r,y])=>new THREE.Vector2(r,y));
    bd.add(new THREE.LatheGeometry(profile,36),top,{s:[1,1,.87],j:.019,ao:1})
      .add(CYL(.373,.403,.26,22),top,{p:[0,.02,0],s:[1,1,.88],j:.018})
      .add(new THREE.TorusGeometry(.413,.016,8,40),cream,
        {p:[0,.18,0],r:[Math.PI/2,0,0],s:[1,.87,1],j:.012});
    const piping=(path,r=.012)=>bd.add(new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(path.map(([x,y,z])=>new THREE.Vector3(x,y,z))),24,r,7,false),
      cream,{j:.012});
    for(const side of [-1,1]){
      bd.add(SPH(.158,16,10),top,{p:[side*.124,.943,.254],s:[1.12,.55,.42],
        r:[.19,0,side*.42],j:.016});
      piping([[side*.259,.968,.235],[side*.202,.876,.293],[side*.123,.881,.318],[0,.814,.343]]);
    }
    piping([[0,.81,.343],[-.029,.655,.356],[-.032,.44,.368],[-.026,.25,.38],[-.004,.182,.368]]);
    for(const y of constellationPJ?[.725,.55,.38,.25]:[.725,.55,.38])bd.add(SPH(.032,11,8),cream,{p:[.021,y,.358+(1-y)*.027],s:[1,1,.52],j:.012});
    if(constellationPJ){
      /* 12-11: 자수 무늬 = 망원경으로 관측한 별자리 중에서 고른 것(L.starPJSign) · 고르지 않으면 원래 다섯 별 */
      const sign=PJ_SIGNS[L.starPJSign]||null;
      const zAt=x=>{const Z=[[.081,.335],[.132,.327],[.184,.299],[.229,.284],[.276,.236]];if(x<=Z[0][0])return Z[0][1];for(let i=1;i<Z.length;i++)if(x<=Z[i][0]){const t=(x-Z[i-1][0])/(Z[i][0]-Z[i-1][0]);return Z[i-1][1]+(Z[i][1]-Z[i-1][1])*t;}return Z[Z.length-1][1]-(x-Z[Z.length-1][0])*.9;};
      const stars=sign?sign.p.map(([u,v])=>{const x=.088+u*.18,y=.69+v*.095;return new THREE.Vector3(x,y,zAt(x)+.004);}):[[.081,.754,.335],[.132,.701,.327],[.184,.739,.299],
        [.229,.709,.284],[.276,.772,.236]].map(p=>new THREE.Vector3(...p));
      const links=sign?sign.e:[[0,1],[1,2],[2,3],[3,4]];
      const starGeo=R0=>{const shape=new THREE.Shape();
      for(let i=0;i<10;i++){
        const a=Math.PI/2+i*Math.PI/5,r=i%2?R0*.45:R0;
        if(i===0)shape.moveTo(Math.cos(a)*r,Math.sin(a)*r);
        else shape.lineTo(Math.cos(a)*r,Math.sin(a)*r);
      }
      shape.closePath();
      return new THREE.ExtrudeGeometry(shape,{depth:.005,bevelEnabled:true,
        bevelSize:.002,bevelThickness:.002,bevelSegments:1});};
      const R0=sign?(sign.r||(stars.length>6?.014:.017)):.022,stitch=starGeo(R0),big=sign&&sign.big!=null?starGeo(R0*1.45):null;
      stars.forEach((p,i)=>bd.add(big&&i===sign.big?big:stitch,'#e6b866',{p:p.toArray(),r:[0,p.x*2,0],j:.009}));
      for(const [a,b] of links){
        const n=Math.max(2,Math.round(stars[a].distanceTo(stars[b])/.016));
        for(let k=1;k<=n;k++){
          const p=stars[a].clone().lerp(stars[b],k/(n+1));
          p.z+=.003;
          bd.add(SPH(.004,8,6),'#e6b866',{p:p.toArray(),j:0});
        }
      }
    }else{
      const pocketX=.202,pocketY=.695,pocketZ=.307;
      bd.add(SPH(.127,18,12),cream,{p:[pocketX,pocketY,pocketZ],s:[.98,.89,.38],r:[0,.49,0],j:.012})
        .add(SPH(.115,18,12),shade(top,7),{p:[pocketX,pocketY,pocketZ+.006],
          s:[.95,.87,.40],r:[0,.49,0],j:.015});
      const motif=new THREE.Shape(),r=.052;
      if(pajamaStar){
        for(let i=0;i<10;i++){
          const a=Math.PI/2+i*Math.PI/5,d=i%2?r*.48:r,x=d*Math.cos(a),y=d*Math.sin(a);
          if(i===0)motif.moveTo(x,y);else motif.lineTo(x,y);
        }
      }else{
        motif.moveTo(.017,.047);
        motif.bezierCurveTo(-.041,.061,-.063,.003,-.041,-.031);
        motif.bezierCurveTo(-.019,-.062,.029,-.055,.047,-.017);
        motif.bezierCurveTo(.007,-.035,-.026,.014,.017,.047);
      }
      motif.closePath();
      bd.add(new THREE.ExtrudeGeometry(motif,{depth:.007,bevelEnabled:true,bevelSize:.003,
        bevelThickness:.003,bevelSegments:2}),'#e6b866',{p:[pocketX,pocketY,pocketZ+.054],r:[0,.49,0],j:.01});
    }
  }
  else if(spacesuit){
    bd.add(SPH(.409,24,16),top,{p:[0,.567,0],s:[1,1.25,.89],j:.018})
      .add(SPH(.382,20,14),top,{p:[0,.164,0],s:[1,.65,.91],j:.016})
      .add(CYL(.403,.407,.082,24),shade(top,-10),{p:[0,.391,0],s:[1,1,.89],j:.015})
      .add(CYL(.215,.229,.116,22),top,{p:[0,1.018,0],j:.013})
      .add(CYL(.228,.235,.046,22),spaceGold,{p:[0,.98,0],j:.014});
    for(const side of [-1,1]){
      bd.add(SPH(.135,16,10),shade(top,-4),{p:[side*.245,.271,.293],s:[.9,.81,.39],
        r:[0,side*.51,0],j:.015});
      bd.add(SPH(.033,12,8),spaceGold,{p:[side*.25,.30,.337],s:[1,1,.55],j:.01});
    }
    bd.add(SPH(.205,18,12),shade(top,-6),{p:[0,.726,.346],s:[1.08,.68,.39],j:.015});
    for(const [x,color] of [[-.084,'#cb8059'],[0,'#e1b258'],[.084,spaceSage]]){
      bd.add(SPH(.033,12,8),color,{p:[x,.755,.426],s:[1,1,.51],j:0});
    }
    bd.add(SPH(.319,22,14),top,{p:[0,.654,-.39],s:[.88,1.1,.56],j:.018})
      .add(SPH(.242,18,12),shade(top,-6),{p:[0,.775,-.526],s:[1,.57,.30],j:.016})
      .add(SPH(.073,14,10),'#ce895e',{p:[0,.78,-.608],s:[1,1,.51],j:.012})
      .add(new THREE.TorusGeometry(.093,.012,8,24),spaceGold,
        {p:[0,.777,-.625],s:[1,.36,1],r:[0,0,-.42],j:.012});
  }
  else if(padding){
    bd.add(CYL(.34,.39,.81,20),shade(top,-16),{p:[0,.53,0],s:[1,1,.91],j:.017})
      .add(CYL(.37,.39,.27,20),L.pants,{p:[0,-.01,0],j:.015});
    for(const [y,r] of [[.284,.427],[.54,.421],[.789,.391]]){
      bd.add(SPH(r,24,14),top,{p:[0,y,0],s:[1,.38,.93],j:.021,ao:1});
    }
    bd.add(SPH(.369,20,12),shade(top,-9),{p:[0,.165,0],s:[1,.20,.95],j:.014})
      .add(SPH(.12,18,12),shade(top,-5),{p:[0,.561,.367],s:[.6,3.48,.37],j:.017})
      .add(new THREE.TorusGeometry(.218,.088,12,30,Math.PI*1.73),cream,
        {p:[0,1.006,-.029],r:[Math.PI/2,0,-.41],j:.04,ao:1});
    for(const side of [-1,1]){
      bd.add(SPH(.084,14,9),cream,{p:[side*.088,.972,.222],s:[1.1,1,.67],j:.035});
      bd.add(SPH(.141,16,12),shade(top,-4),{p:[side*.206,.334,.331],
        s:[.83,.81,.37],r:[0,side*.48,0],j:.017});
    }
    for(const y of [.31,.555,.80]){
      bd.add(SPH(.039,12,8),cream,{p:[0,y,.415],s:[1,1,.55],j:.01});
    }
    const flake=(a,b)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1];
      bd.add(CAP(.0065,Math.hypot(dx,dy)),cream,{p:[.185+(a[0]+b[0])*.5,.79+(a[1]+b[1])*.5,.335],
        r:[0,0,-Math.atan2(dx,dy)],j:0});
    };
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,x=Math.cos(a),y=Math.sin(a);
      flake([0,0],[x*.075,y*.075]);
      for(const side of [-1,1])flake([x*.047,y*.047],[x*.06-y*side*.021,y*.06+x*side*.021]);
    }
  }
  else if(sweater){
    const profile=[[0,.12],[.38,.12],[.42,.17],[.437,.24],[.433,.42],[.403,.73],
      [.35,.94],[.26,1.04],[0,1.08]].map(([r,y])=>new THREE.Vector2(r,y));
    const knit=(x,y,z)=>Math.cos(Math.atan2(z,x)*36+1.35*Math.sin(y*40))>.72
      ?shade(top,-9):top;
    bd.add(new THREE.LatheGeometry(profile,72),knit,{s:[1,1,.92],j:.015,ao:1})
      .add(CYL(.39,.397,.13,48),cinnamon,{p:[0,.144,0],s:[1,1,.91],j:.022})
      .add(new THREE.TorusGeometry(.183,.056,10,32),cinnamon,
        {p:[0,1.059,0],r:[Math.PI/2,0,0],s:[1,.89,1],j:.02})
      .add(CYL(.43,.47,.30,16),L.pants,{p:[0,-.02,0],j:.018});
    const leaf=new THREE.Shape();
    const outline=[[0,.253],[.05,.16],[.093,.15],[.086,.064],[.144,.104],[.166,.074],
      [.228,.087],[.212,.006],[.232,-.019],[.155,-.078],[.181,-.13],[.052,-.117],
      [.012,-.159],[.011,-.199],[-.011,-.199],[-.012,-.159],[-.052,-.117],
      [-.181,-.13],[-.155,-.078],[-.232,-.019],[-.212,.006],[-.228,.087],
      [-.166,.074],[-.144,.104],[-.086,.064],[-.093,.15],[-.05,.16]];
    outline.forEach(([x,y],i)=>i?leaf.lineTo(x,y):leaf.moveTo(x,y));
    leaf.closePath();
    const patch=new THREE.ExtrudeGeometry(leaf,{depth:.011,bevelEnabled:true,bevelSize:.008,
      bevelThickness:.006,bevelSegments:2});
    const p=patch.attributes.position;
    const depth=(x,y)=>.407-.60*x*x-.14*y;
    for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+depth(p.getX(i),p.getY(i)));
    bd.add(smoothN(patch),'#b85735',{p:[0,.56,0],j:.025});
    const stitch=coords=>{
      const path=new THREE.CatmullRomCurve3(coords.map(([x,y])=>new THREE.Vector3(x,.56+y,depth(x,y)+.02)));
      bd.add(new THREE.TubeGeometry(path,12,.009,6,false),'#d99e51',{j:.012});
    };
    stitch([[0,-.151],[0,-.035],[0,.063],[0,.187]]);
    for(const side of [-1,1]){
      stitch([[0,-.069],[side*.085,-.027],[side*.151,.042]]);
      stitch([[side*.074,-.032],[side*.094,.022]]);
      stitch([[0,.09],[side*.039,.136]]);
    }
  }
  else if(aloha){
    const honey='#dcb16a';
    const profile=[[0,.102],[.39,.102],[.432,.124],[.435,.17],[.414,.36],
      [.387,.60],[.366,.84],[.341,.99],[.22,1.055],[0,1.055]]
      .map(([r,y])=>new THREE.Vector2(r,y));
    bd.add(new THREE.LatheGeometry(profile,32),top,{p:[0,0,0],s:[1,1,.855],j:.021,ao:1})
      .add(CYL(.37,.40,.27,20),L.pants,{p:[0,.017,0],s:[1,1,.85],j:.015})
      .add(SPH(.104,16,12),shade(top,-8),{p:[0,.52,.337],s:[.38,3.65,.40],j:.013})
      .add(SPH(.24,18,10),shade(top,-5),{p:[0,1.0,-.147],s:[1,.35,.6],j:.013});
    for(const side of [-1,1]){
      bd.add(SPH(.145,16,10),top,{p:[side*.142,.94,.256],s:[1.04,.59,.36],r:[.35,side*.3,side*.51],j:.012});
    }
    for(const y of [.76,.585,.41,.24]){
      bd.add(SPH(.037,12,8),cream,{p:[0,y,.367-.09*(y-.40)],s:[1,1,.50],j:.01});
    }
    const blossoms=[[-.63,.77,.061],[.63,.67,.081],[-.66,.42,.065],[.61,.26,.073],
      [2.56,.78,.079],[-2.58,.53,.072],[2.55,.28,.066]];
    for(const [a,y,r] of blossoms){
      const x=(.45-.10*y)*Math.sin(a),z=.855*(.45-.10*y)*Math.cos(a);
      const petal=(dx,dy,d)=>[x+dx*Math.cos(a)+d*Math.sin(a),y+dy,z-dx*Math.sin(a)+d*Math.cos(a)];
      for(const angle of [-.75,-1.85]){
        bd.add(SPH(r*.74,10,7),'#456f61',{p:petal(Math.cos(angle)*r,Math.sin(angle)*r,.011),
          s:[1.45,.53,.31],r:[0,a,angle],j:.01});
      }
      for(let i=0;i<5;i++){
        const angle=i*Math.PI*2/5;
        bd.add(SPH(r*.58,10,8),hibiscus,{p:petal(Math.cos(angle)*r*.66,Math.sin(angle)*r*.66,.02),
          s:[1.14,.77,.33],r:[0,a,angle],j:.012});
      }
      bd.add(SPH(r*.26,10,7),'#dc8b36',{p:petal(0,0,.039),s:[1,1,.66],j:0});
    }
    for(let i=0;i<30;i++){
      const a=i*Math.PI*2/30;
      bd.add(CAP(.007,.032),honey,{p:[.437*Math.sin(a),.154,.375*Math.cos(a)],r:[Math.PI/2,a,Math.PI/2],j:0});
    }
  }
  else if(rain){
    const profile=[[0,.02],[.45,.02],[.5,.045],[.49,.10],[.43,.4],[.35,.79],[.29,1.0],[.22,1.06],[0,1.06]]
      .map(([r,y])=>new THREE.Vector2(r,y));
    bd.add(new THREE.LatheGeometry(profile,32),coat,{p:[0,0,0],s:[1,1,.85],j:.017})
      .add(SPH(.32,20,14),shade(coat,-8),{p:[0,.91,-.28],s:[1,.64,.49],r:[.18,0,0],j:.017})
      .add(new THREE.TorusGeometry(.225,.071,10,24,Math.PI*1.55),coat,
        {p:[0,1.01,-.045],r:[Math.PI/2,0,-.87],s:[1,.83,1],j:.016})
      .add(SPH(.1,16,12),shade(coat,-5),{p:[0,.54,.345],s:[.5,4.8,.4],j:.012});
    [.88,.67,.46,.25].forEach(y=>bd.add(SPH(.045,12,8),cream,{p:[0,y,.37-.15*(y-.45)],s:[1,1,.52],j:.012}));
    for(const side of [-1,1])bd.add(SPH(.155,16,12),shade(coat,-3),
      {p:[side*.235,.34,.328],s:[.83,.78,.31],r:[0,side*.51,side*.08],j:.017});
    bd.add(SPH(.035,12,8),cream,{p:[.229,.345,.374],s:[.72,1,.35],j:.01})
      .add(CONE(.022,.056,12),cream,{p:[.229,.385,.374],s:[1,1,.52],j:.01});
  }
  else if(overalls){
    bd.add(SPH(.37,20,14),top,{p:[0,.77,0],s:[1.07,1,.88],j:.015})
      .add(SPH(.43,24,16),sage,{p:[0,.24,0],s:[1.07,1.15,.87],j:.015})
      .add(SPH(.31,20,12),sage,{p:[0,.63,.16],s:[1.02,.77,.66],j:.015})
      .add(SPH(.24,20,12),pocket,{p:[0,.48,.347],s:[1,.65,.19],j:.015});
    [-1,1].forEach(sd=>{
      if(brickOveralls){
        bd.add(BOX(.097,.36,.048),sage,{p:[sd*.22,.96,.21],r:[-.49,0,0],j:.010});
        bd.add(BOX(.099,.65,.045),sage,{p:[0,.71,-.294+sd*.022],
          r:[.21,0,-sd*.62],j:.010});
      }else{
        bd.add(new THREE.TorusGeometry(.24,.04,8,24),sage,
          {p:[sd*.22,.8,0],r:[0,Math.PI/2,0],s:[1,1.25,1],j:.015});
      }
      bd.add(SPH(.045,12,8),denim?'#bf924e':'#f6e5bf',{p:[sd*.22,.83,.264],s:[1,1,.6],j:0});
      if(denim){
        bd.add(new THREE.TorusGeometry(.047,.012,8,16),'#c99b52',
          {p:[sd*.22,.87,.259],s:[1,.76,1],j:.01});
        bd.add(SPH(.116,16,10),pocket,{p:[sd*.186,.34,-.307],s:[1,.84,.31],r:[0,sd*-.36,0],j:.02});
        bd.add(CAP(.005,.117),denimThread,{p:[sd*.186,.383,-.34],r:[0,0,Math.PI/2],j:.012});
      }
    });
    if(denim){
      bd.add(SPH(.040,12,8),cream,{p:[0,.49,.396],s:[.58,1.14,.31],r:[0,0,-.57],j:.01});
      for(const y of [.593,.382]){
        for(let i=0;i<7;i++)bd.add(CAP(.004,.023),denimThread,
          {p:[(i-3)*.046,y,.377],r:[0,0,Math.PI/2],j:.01});
      }
    }
  }
  else if(fit==='overall'){bd.add(CYL(.33,.36,.75,16),top,{p:[0,.65,0]}).add(SPH(.34,14,8),top,{p:[0,1.0,0],s:[1.1,.4,.85]});
    bd.add(BOX(.42,.36,.06),L.shirt,{p:[0,.72,.33]}).add(CONE(.6,.62,18),L.shirt,{p:[0,.2,0],j:.04}).add(CYL(.37,.37,.12,16),L.shirt,{p:[0,.48,0]});
    [-1,1].forEach(sd=>bd.add(BOX(.07,.5,.04),L.shirt,{p:[sd*.17,.88,.3],r:[-.15,0,0]}).add(SPH(.04,6,4),'#ffd84a',{p:[sd*.17,.86,.36],j:0}));
    bd.add(BOX(.2,.12,.05),shade(L.shirt,-20),{p:[0,.64,.37]});bd.add(new THREE.TorusGeometry(.2,.045,5,14),L.pants,{p:[0,.98,.06],r:[Math.PI/2+.25,0,0]});}
  else if(fit==='hoodie'){bd.add(CYL(.36,.42,.82,16),top,{p:[0,.55,0]}).add(SPH(.37,14,8),top,{p:[0,.96,0],s:[1.1,.42,.85]}).add(CYL(.43,.43,.12,16),shade(top,-15),{p:[0,.14,0]});
    if(!L._sf||SEW_FIT[L._sf].hood)bd.add(SPH(.36,12,8),top,{p:[0,1.02,-.24],s:[1,.75,.6]});bd.add(BOX(.42,.2,.05),shade(top,-12),{p:[0,.38,.38]});[-1,1].forEach(sd=>bd.add(CYL(.015,.015,.28,4),'#ffffff',{p:[sd*.08,.82,.37]}));
    bd.add(CYL(.43,.47,.3,16),L.pants,{p:[0,-.02,0]});}
  else{bd.add(CYL(.31,.34,.5,16),top,{p:[0,.78,0]}).add(SPH(.32,14,8),top,{p:[0,1.0,0],s:[1.1,.4,.85]}).add(CONE(.75,.95,20),top,{p:[0,.1,0],j:.04}).add(CYL(.76,.76,.08,20),'#ffffff',{p:[0,-.36,0]});
    bd.add(CYL(.3,.33,.1,14,),L.pants,{p:[0,.55,0]});bd.add(SPH(.12,8,6),L.pants,{p:[-.1,.98,.27],s:[1,.7,.5]}).add(SPH(.12,8,6),L.pants,{p:[.1,.98,.27],s:[1,.7,.5]});
    bd.add(new THREE.CylinderGeometry(.34,.4,.08,16),'#ffffff',{p:[0,1.0,.02]});}
  if(heartT){
    const heart=new THREE.Shape();
    heart.moveTo(0,-.052);
    heart.bezierCurveTo(-.016,-.037,-.065,-.011,-.058,.021);
    heart.bezierCurveTo(-.053,.052,-.019,.055,0,.029);
    heart.bezierCurveTo(.019,.055,.053,.052,.058,.021);
    heart.bezierCurveTo(.065,-.011,.016,-.037,0,-.052);
    heart.closePath();
    const patch=new THREE.ExtrudeGeometry(heart,{depth:.007,bevelEnabled:true,
      bevelSize:.004,bevelThickness:.003,bevelSegments:2});
    for(const [x,y,z,angle,color] of [[.154,.784,.319,.20,roseTrim],[.216,.749,.313,-.22,'#a55446']]){
      bd.add(patch,color,{p:[x,y,z],r:[0,.48,angle],j:.014});
    }
  }
  const body=part(bd.build(),[0,CHB.by,0]);
  /* 팔: 소매 + 팔 + 손목 + 손 */
  const arm=()=>{const q=new Geo(),long=labcoat||(fit==='hoodie'&&L._sf!=='aloha'&&!stripe&&!dropT&&!dive&&!gingham&&!shorts&&!sailor&&!elementT&&!heartT);if(!gingham)q.add(SPH(.16,12,8),sakura||stripe?cream:lava?brick:elementT?elementTrim:top,{p:[0,-.05,0],s:sakura?[1.17,1.45,1.13]:[1,1.1,1]});
    if(stripe)q.add(CYL(.145,.141,.115,18),navy,{p:[0,-.144,0],j:.015})
      .add(CYL(.14,.136,.041,18),cream,{p:[0,-.217,0],j:.015});
    if(sailor){
      q.add(CYL(.152,.143,.065,20),sailorCollar,{p:[0,-.171,0],j:.013});
      for(const y of [-.158,-.182])q.add(new THREE.TorusGeometry(.149,.006,8,22),cream,
        {p:[0,y,0],r:[Math.PI/2,0,0],j:.008});
    }
    if(dive)q.add(CYL(.148,.144,.039,20),top,{p:[0,-.183,0],j:.012})
      .add(new THREE.TorusGeometry(.144,.005,8,20),cream,{p:[0,-.189,0],r:[Math.PI/2,0,0],j:0});
    if(gingham){
      checkCloth(q,SPH(.164,24,12),12,6,{p:[0,-.052,0],s:[1,1.12,1],j:.012});
      checkCloth(q,new THREE.CylinderGeometry(.153,.146,.054,24,2),12,2,
        {p:[0,-.183,0],j:.012});
    }
    if(starterShorts)q.add(CYL(.151,.144,.050,24),shade(top,-4),{p:[0,-.177,0],j:.011});
    if(heartT)q.add(CYL(.150,.142,.051,20),roseTrim,{p:[0,-.176,0],j:.013});
    if(elementT)q.add(CYL(.150,.142,.051,20),elementTrim,{p:[0,-.176,0],j:.013})
      .add(new THREE.TorusGeometry(.145,.005,8,20),cream,{p:[0,-.185,0],r:[Math.PI/2,0,0],j:.009});
    if(dropT)q.add(CYL(.149,.143,.049,20),dropBlue,{p:[0,-.176,0],j:.013});
    if(aloha)q.add(CYL(.146,.143,.036,16),shade(top,-12),{p:[0,-.205,0],j:.019});
    if(sakura)q.add(CYL(.13,.12,.08,16),cream,{p:[0,-.239,0],j:.014});
    if(spacesuit){
      q.add(CAP(.144,.48),top,{p:[0,-.358,0],j:.018})
        .add(SPH(.179,16,12),spaceSage,{p:[0,-.09,0],s:[1,1.16,.94],j:.015})
        .add(CYL(.149,.153,.041,18),spaceGold,{p:[0,-.615,0],j:.014})
        .add(CYL(.143,.142,.071,18),top,{p:[0,-.674,0],j:.015});
    }
    else if(lava){
      q.add(CAP(.137,.46),top,{p:[0,-.369,0],j:.015})
        .add(CYL(.126,.119,.088,20),shade(top,-8),{p:[0,-.677,0],j:.013});
      for(let i=0;i<18;i++){
        const a=i*Math.PI/9;
        q.add(CAP(.004,.025),lavaThread,{p:[.127*Math.sin(a),-.673,.127*Math.cos(a)],
          r:[0,a,-Math.PI/2],j:0});
      }
    }
    else if(padding){
      q.add(CAP(.122,.48),top,{p:[0,-.365,0],j:.019});
      for(const y of [-.205,-.448])q.add(SPH(.143,16,10),top,{p:[0,y,0],s:[1,1.14,1],j:.024,ao:1});
      q.add(new THREE.TorusGeometry(.115,.047,8,18),cream,{p:[0,-.669,0],r:[Math.PI/2,0,0],j:.035});
    }
    else if(hanbok){
      q.add(CYL(.139,.161,.64,18),top,{p:[0,-.367,0],j:.018})
        .add(CYL(.163,.163,.085,18),cream,{p:[0,-.655,0],j:.012});
    }
    else if(long){q.add(CAP(.12,.5),top,{p:[0,-.38,0]}).add(CYL(.12,.12,.08,10),sweater?cinnamon:pajama?cream:shade(top,-15),{p:[0,-.7,0]});}else{q.add(CAP(.085,.45),L.skin,{p:[0,-.38,0]});}
    q.add(SPH(.11,10,8),L.skin,{p:[0,-.78,0],s:[1,1.1,.85]});
    if(!L.an&&L.acc==='pineWristWarmers'){
      const moss='#747851',rib='#858760',thread='#ebdab4',y=-.699;
      const radius=(padding||hanbok) ? .170 : long ? .130 : .103;
      const profile=[[radius-.011,-.061],[radius+.004,-.065],[radius+.013,-.055],
        [radius+.014,-.042],[radius+.006,-.034],[radius+.006,.034],
        [radius+.014,.042],[radius+.013,.055],[radius+.004,.065],
        [radius-.011,.061],[radius-.011,-.061]];
      const stitches=(x,y,z)=>Math.cos(28*Math.atan2(x,z))>.56?rib:moss;
      q.add(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),112),stitches,
        {p:[0,y,0],j:.027});
      const z=radius+.010;
      const embroider=(points)=>q.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        points.map(p=>new THREE.Vector3(p[0],y+p[1],z))),12,.0027,6,false),thread,{j:.005});
      embroider([[0,-.030],[0,0],[0,.031]]);
      for(const side of [-1,1]){
        for(let i=0;i<3;i++){
          const at=.023-i*.015,width=.010+i*.006;
          embroider([[0,at],[side*width*.53,at-.008],[side*width,at-.012]]);
        }
      }
    }
    return q.build();};
  const armL=part(arm(),[-.42,CHB.by+.95,0]),armR=part(arm(),[.42,CHB.by+.95,0]);armL.rotation.z=-.08;armR.rotation.z=.08;
  /* 머리 */
  const R=.95,cy=.92,AN=L.an,hd=new Geo().add(SPH(R,28,20),AN?ANHEAD(AN,L.skin,L.mz||L.skin,cy,L):L.skin,{p:[0,cy,0],s:[1.06,.97,1],j:.01});
  const bx=new Geo();if(AN){animalParts(hd,bx,AN,L.skin,L.mz||L.skin,cy,L.sex,L.hatC||'#ff5a8a',L);}else{
  [-1,1].forEach(sd=>hd.add(SPH(.14,8,6),L.skin,{p:[sd*1.0,cy-.05,0],s:[.55,1,.8]}));
  const H=L.hair,hair=(geo,o)=>hd.add(geo,H,Object.assign({j:.04,ao:1},o));
  // Interweave three continuous strands along the path from the scalp.
  const addBraid=(points,radius,turns)=>{
    const center=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const steps=turns*24;
    const frames=center.computeFrenetFrames(steps,false);
    const taper=t=>1-.68*t*t;
    for(let strand=0;strand<3;strand++){
      const knots=frames.normals.map((normal,i)=>{
        const t=i/steps,angle=2*Math.PI*(turns*t+strand/3);
        const offset=radius*.54*taper(t)*Math.min(1,t*14);
        return center.getPointAt(t)
          .addScaledVector(normal,offset*Math.cos(angle))
          .addScaledVector(frames.binormals[i],offset*.76*Math.sin(angle));
      });
      const path=new THREE.CatmullRomCurve3(knots);
      const tube=new THREE.TubeGeometry(path,steps,radius*.64,12,false);
      const p=tube.attributes.position,uv=tube.attributes.uv;
      for(let i=0;i<p.count;i++){
        const t=uv.getX(i),c=path.getPointAt(t);
        const width=taper(t)*Math.sqrt(Math.max(.001,1-t**48));
        p.setXYZ(i,c.x+(p.getX(i)-c.x)*width,
          c.y+(p.getY(i)-c.y)*width,c.z+(p.getZ(i)-c.z)*width);
      }
      hair(smoothN(tube),{j:.008});
    }
    const t=.94,end=center.getPointAt(t),tie=new THREE.TorusGeometry(radius*.98*taper(t),.011,8,24);
    const rotation=new THREE.Euler().setFromQuaternion(new THREE.Quaternion()
      .setFromUnitVectors(new THREE.Vector3(0,0,1),center.getTangentAt(t)));
    hd.add(tie,'#936041',{p:end.toArray(),r:rotation.toArray().slice(0,3),j:.008});
  };
  if(hs==='fullCurlyHair'){
    const scalp=(a,t)=>{
      const x=Math.sin(a),z=Math.cos(a),front=Math.max(0,z);
      const rim=2.40+.12*Math.max(0,-z)-1.20*front*front
        +.05*Math.sin(a*11+.65)*front;
      const theta=t*rim,sin=Math.sin(theta);
      const texture=sin*(.018*Math.sin(13*a+18*t)+.014*Math.cos(17*a-14*t));
      const size=1.083+.066*sin+texture;
      return new THREE.Vector3(R*1.06*size*sin*x,
        R*.97*size*Math.cos(theta),R*size*sin*z);
    };
    const cap=new THREE.SphereGeometry(1,100,42,0,2*Math.PI,0,Math.PI/2);
    const position=cap.attributes.position,uv=cap.attributes.uv;
    for(let i=0;i<position.count;i++){
      const p=scalp(-Math.PI/2+uv.getX(i)*2*Math.PI,1-uv.getY(i));
      position.setXYZ(i,p.x,p.y,p.z);
    }
    hair(smoothN(cap),{p:[0,cy,0],j:.012});
    const rows=[[.14,6],[.29,11],[.44,15],[.60,18],[.75,20],[.90,21]];
    for(const [row,count] of rows){
      for(let i=0;i<count;i++){
        const a=2*Math.PI*(i+.42*Math.sin(row*19))/count;
        const p=scalp(a,row);
        const normal=new THREE.Vector3(p.x/1.06,p.y/.97,p.z).normalize();
        const across=new THREE.Vector3(Math.cos(a),0,-Math.sin(a));
        const down=new THREE.Vector3().crossVectors(normal,across).normalize();
        const radius=.066+.027*hash(i,Math.round(row*100),17);
        const spin=hash(i,Math.round(row*100),43)*Math.PI*2;
        const points=Array.from({length:15},(_,j)=>{
          const t=j/14,angle=spin+t*Math.PI*2.65,r=radius*(1-.83*t);
          return p.clone().addScaledVector(across,r*Math.cos(angle))
            .addScaledVector(down,r*Math.sin(angle))
            .addScaledVector(normal,.016+.041*Math.sin(Math.PI*t))
            .add(new THREE.Vector3(0,cy,0));
        });
        const curl=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),21,.030,8,false);
        hair(curl,{j:.013});
      }
    }
  }
  else if(hs==='bangsTwin'||hs==='bangsHighPony'||hs==='bangsHighBuns'||hs==='bangsTopknot'||hs==='twinBraids'){
    const cap=new THREE.SphereGeometry(1,88,32,0,2*Math.PI,0,Math.PI/2);
    const position=cap.attributes.position,uv=cap.attributes.uv;
    for(let i=0;i<position.count;i++){
      const a=uv.getX(i)*2*Math.PI,t=1-uv.getY(i);
      const x=-Math.cos(a),z=Math.sin(a);
      const front=Math.max(0,z),rear=Math.max(0,-z);
      const scallop=.058*Math.cos(19*x)*(front**5);
      const theta=t*(2.47+.12*rear-1.20*front*front+scallop);
      const centerPart=.013*rear*Math.exp(-66*x*x)*Math.sin(Math.PI*t);
      const size=1.054-centerPart;
      position.setXYZ(i,R*1.06*size*Math.sin(theta)*x,
        R*.97*size*Math.cos(theta),R*size*Math.sin(theta)*z);
    }
    hair(smoothN(cap),{p:[0,cy,0],j:.012});
    if(hs==='twinBraids'){
      for(const side of [-1,1]) addBraid([[side*.45,cy-.20,-.78],
        [side*.62,cy-.48,-.69],[side*.75,cy-.73,-.44],
        [side*.76,cy-.98,-.17],[side*.66,cy-1.18,.19],
        [side*.49,cy-1.44,.43],[side*.39,cy-1.68,.48]],.135,4);
    }
    else if(hs==='bangsTopknot'){
      const knot=SPH(1,48,30),position=knot.attributes.position;
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
        const a=Math.atan2(z,x),r=Math.hypot(x,z);
        const fold=1+.020*Math.cos(13*r-2*a)*r;
        position.setXYZ(i,.322*x*fold,.269*y*fold,.304*z*fold);
      }
      hair(smoothN(knot),{p:[0,cy+.984,-.296],r:[-.17,0,0],j:.012});
    }
    else if(hs==='bangsHighBuns'){
      for(const side of [-1,1]){
        const x=side*.705,y=cy+.823,z=-.220;
        const bun=SPH(1,44,28),p=bun.attributes.position;
        for(let i=0;i<p.count;i++){
          const u=p.getX(i),v=p.getY(i),w=p.getZ(i);
          const a=Math.atan2(v,u),r=Math.hypot(u,v);
          const fold=1+.026*Math.cos(14*r-2*a)*r;
          p.setXYZ(i,.279*u*fold,.271*v*fold,.251*w*fold);
        }
        hair(smoothN(bun),{p:[x,y,z],r:[-.24,side*.17,side*.19],j:.012});
      }
    }
    else if(hs==='bangsHighPony'){
      const rootY=cy+.969;
      const points=[
        [0,rootY,-.345],[0,cy+1.034,-.504],[0,cy+.733,-.835],
        [0,cy+.292,-1.020],[0,cy-.274,-1.041],[0,cy-.886,-.958]
      ].map(p=>new THREE.Vector3(...p));
      const path=new THREE.CatmullRomCurve3(points);
      const tail=new THREE.TubeGeometry(path,56,.168,16,false);
      const p=tail.attributes.position,uv=tail.attributes.uv;
      for(let i=0;i<p.count;i++){
        const t=uv.getX(i),c=path.getPointAt(t);
        const width=(.73+.23*Math.sin(Math.PI*t*.78))*
          Math.sqrt(Math.max(.0001,1-t**28));
        const groove=1-.023*Math.cos(uv.getY(i)*6*Math.PI);
        p.setXYZ(i,c.x+(p.getX(i)-c.x)*width*groove,
          c.y+(p.getY(i)-c.y)*width,c.z+(p.getZ(i)-c.z)*width*.84);
      }
      hair(smoothN(tail),{j:.012});
      hair(SPH(.108,20,14),{p:[0,rootY+.031,-.382],s:[1,.80,1.07],j:.012});
      const tie=new THREE.CatmullRomCurve3([[-.098,rootY-.012,-.382],
        [-.074,rootY-.003,-.299],[0,rootY,-.278],
        [.074,rootY-.003,-.299],[.098,rootY-.012,-.382]]
        .map(p=>new THREE.Vector3(...p)));
      hd.add(new THREE.TubeGeometry(tie,20,.015,8,false),'#936041',{j:.010});
    }
    else for(const side of [-1,1]){
      const path=new THREE.CatmullRomCurve3([[side*.71,cy-.58,-.51],
        [side*.83,cy-.71,-.54],[side*1.02,cy-.77,-.56],
        [side*1.14,cy-.73,-.54]].map(p=>new THREE.Vector3(...p)));
      const tail=new THREE.TubeGeometry(path,30,.12,12,false);
      const p=tail.attributes.position,tu=tail.attributes.uv;
      for(let i=0;i<p.count;i++){
        const t=tu.getX(i),c=path.getPointAt(t);
        const width=(.65+.55*Math.sin(Math.PI*t))*(1-t**3)+.008*t;
        p.setXYZ(i,c.x+(p.getX(i)-c.x)*width,c.y+(p.getY(i)-c.y)*width,
          c.z+(p.getZ(i)-c.z)*width*.87);
      }
      hair(smoothN(tail),{j:.015});
      const tie=new THREE.TorusGeometry(.079,.011,8,24);
      const root=path.getPointAt(.08);
      const rotation=new THREE.Euler().setFromQuaternion(new THREE.Quaternion()
        .setFromUnitVectors(new THREE.Vector3(0,0,1),path.getTangentAt(.08)));
      hd.add(tie,'#936041',{p:root.toArray(),r:[rotation.x,rotation.y,rotation.z],j:.010});
    }
  }
  else if(hs==='shortSideWave'||hs==='longWave'||hs==='singleBraid'||hs==='lowBun'){
    const long=hs==='longWave';
    const wave=new THREE.SphereGeometry(1,88,42,0,2*Math.PI,0,Math.PI/2);
    const position=wave.attributes.position,uv=wave.attributes.uv;
    for(let i=0;i<position.count;i++){
      const a=uv.getX(i)*2*Math.PI,t=1-uv.getY(i);
      const x=-Math.cos(a),z=Math.sin(a);
      const front=Math.max(0,z),rear=Math.max(0,-z);
      const rim=2.46+.10*rear-front*front*(1.26-.20*x);
      const theta=t*rim;
      const groove=.012*Math.sin(4*a+11*t+1.4*Math.sin(a));
      const size=1.065+groove*Math.sin(Math.PI*t);
      const fall=long?rear*Math.pow(t,3.4):0;
      const sweep=fall*.085*Math.sin(13*t+2*a);
      position.setXYZ(i,R*1.06*size*Math.sin(theta)*x+sweep,
        R*.97*size*Math.cos(theta)-1.03*fall,
        R*size*Math.sin(theta)*z-fall*(.18+.08*Math.sin(14*t+3*a)));
    }
    hair(smoothN(wave),{p:[0,cy,0],j:.012});
    if(hs==='lowBun'){
      const bun=SPH(1,48,30),position=bun.attributes.position;
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
        const angle=Math.atan2(y,x),radius=Math.hypot(x,y);
        const fold=1+.022*Math.cos(12*radius-2*angle)*radius;
        position.setXYZ(i,.33*x*fold,.275*y*fold,.285*z*fold);
      }
      hair(smoothN(bun),{p:[0,cy-.66,-.73],r:[.24,0,0],j:.008});
    }
    if(hs==='singleBraid') addBraid([[0,cy+.09,-.87],[0,cy-.24,-.99],
      [0,cy-.56,-.91],[0,cy-.87,-.72],[0,cy-1.19,-.53],
      [0,cy-1.57,-.43],[0,cy-1.96,-.40]],.159,5);
    if(long||hs==='singleBraid'||hs==='lowBun'){
      for(const side of [-1,1]){
        const strand=new THREE.CatmullRomCurve3([[side*.80,cy+.23,.55],
          [side*.91,cy-.06,.54],[side*.85,cy-.40,.48],[side*.92,cy-.63,.43],
          [side*.88,cy-.76,.38]].map(p=>new THREE.Vector3(...p)));
        const lock=new THREE.TubeGeometry(strand,26,.034,9,false);
        const p=lock.attributes.position;
        for(let i=0;i<p.count;i++){
          const t=lock.attributes.uv.getX(i),c=strand.getPointAt(t);
          const taper=1-.93*t*t*t;
          p.setXYZ(i,c.x+(p.getX(i)-c.x)*taper,c.y+(p.getY(i)-c.y)*taper,c.z+(p.getZ(i)-c.z)*taper);
        }
        hair(smoothN(lock),{j:.012});
      }
    }
  }
  else if(hs==='longStraight'){
    const cap=new THREE.SphereGeometry(1,112,54,0,2*Math.PI,0,Math.PI/2);
    const p=cap.attributes.position,uv=cap.attributes.uv;
    for(let i=0;i<p.count;i++){
      const angle=uv.getX(i)*2*Math.PI,t=1-uv.getY(i);
      const x=-Math.cos(angle),z=Math.sin(angle);
      const front=clamp((z-.54)/.28,0,1);
      const fringe=front*front*(3-2*front);
      const side=clamp((.19-z)/.30,0,1);
      const curtain=side*side*(3-2*side);
      const rim=lerp(2.52,1.33+.022*Math.cos(x*26),fringe);
      const theta=t*rim;
      const fall=clamp((theta-1.58)/.94,0,1)*curtain;
      const shapeAngle=lerp(theta,Math.min(theta,1.58),curtain);
      const volume=1.065+.012*Math.sin(shapeAngle)+.0025*Math.cos(angle*33)*Math.sin(shapeAngle);
      const hemCurl=1-.035*fall**18;
      const sideCurl=.09*t**12*(1-fringe)*(1-curtain);
      const radius=(volume+sideCurl)*Math.sin(shapeAngle)*hemCurl;
      const capY=R*.97*volume*Math.cos(shapeAngle);
      p.setXYZ(i,R*1.06*radius*x,lerp(capY,-1.95,fall),
        R*radius*z-.11*fall);
    }
    hair(smoothN(cap),{p:[0,cy,0],j:.007});
  }
  else if(hs==='wavyBob'){
    const cap=new THREE.SphereGeometry(1,112,48,0,2*Math.PI,0,Math.PI/2);
    const p=cap.attributes.position,uv=cap.attributes.uv;
    for(let i=0;i<p.count;i++){
      const a=uv.getX(i)*2*Math.PI,t=1-uv.getY(i);
      const x=-Math.cos(a),z=Math.sin(a),front=Math.max(0,z);
      const fringe=front**6,phase=15*a+2.0*Math.sin(10*t+a);
      const theta=t*(2.57-1.53*fringe+.070*Math.sin(phase));
      const crownLift=.10*Math.sin(Math.PI*t)*Math.abs(x);
      const backLift=.10*Math.max(0,-z)*Math.sin(Math.PI*t*.88);
      const waves=(.041*Math.cos(phase)+.012*Math.sin(2*phase))*Math.sin(theta);
      const width=1.085+crownLift+backLift+waves;
      p.setXYZ(i,R*1.06*width*Math.sin(theta)*x,
        R*.97*(1.072+waves)*Math.cos(theta),R*width*Math.sin(theta)*z);
    }
    hair(smoothN(cap),{p:[0,cy,0],j:.008});
    for(const offset of [-.39,-.16,.10,.34]){
      const curve=new THREE.CatmullRomCurve3([
        [offset-.13,cy+.69,.69],[offset+.005,cy+.57,.83],
        [offset+.064,cy+.44,.91],[offset+.015,cy+.37,.95],
        [offset-.064,cy+.40,.96],[offset-.086,cy+.47,.94]
      ].map(coords=>new THREE.Vector3(...coords)));
      const curl=new THREE.TubeGeometry(curve,28,.071,12,false);
      const position=curl.attributes.position,uv=curl.attributes.uv;
      for(let i=0;i<position.count;i++){
        const t=uv.getX(i),c=curve.getPointAt(t),width=1-.97*t*t*t;
        position.setXYZ(i,c.x+(position.getX(i)-c.x)*width,
          c.y+(position.getY(i)-c.y)*width,c.z+(position.getZ(i)-c.z)*width);
      }
      hair(smoothN(curl),{j:.008});
    }
  }
  else if(hs==='bluntBob'){
    const cap=new THREE.SphereGeometry(1,96,40,0,2*Math.PI,0,Math.PI/2);
    const p=cap.attributes.position,uv=cap.attributes.uv;
    for(let i=0;i<p.count;i++){
      const angle=uv.getX(i)*2*Math.PI,t=1-uv.getY(i);
      const x=-Math.cos(angle),z=Math.sin(angle);
      const front=clamp((z-.54)/.28,0,1);
      const fringe=front*front*(3-2*front);
      const rim=lerp(2.52,1.33+.022*Math.cos(x*26),fringe);
      const theta=t*rim,sin=Math.sin(theta);
      const edge=t**12*(1-fringe);
      const volume=1.065+.012*sin+.0025*Math.cos(angle*33)*sin;
      // Keep the jaw-level hem continuous and curve it inward near the cut.
      const width=volume+.16*edge-.09*t**32*(1-fringe);
      p.setXYZ(i,R*1.06*width*sin*x,
        R*.97*volume*Math.cos(theta),R*width*sin*z);
    }
    hair(smoothN(cap),{p:[0,cy,0],j:.007});
  }
  else if(hs==='short'||hs==='roundBob'){
    const bob=hs==='roundBob';
    // A single shell follows the skull. Its front rim sweeps to one side.
    const cap=new THREE.SphereGeometry(1,48,24,0,Math.PI*2,0,Math.PI/2);
    const positions=cap.attributes.position,uv=cap.attributes.uv;
    for(let i=0;i<positions.count;i++){
      const u=uv.getX(i),v=1-uv.getY(i),azimuth=u*Math.PI*2;
      const x=-Math.cos(azimuth),z=Math.sin(azimuth);
      const front=Math.max(0,z),back=Math.max(0,-z);
      const rim=(bob?2.48+.16*back-1.31*front*front:1.65+.83*back*back-.48*front*front)+.16*x*front;
      const angle=v*rim;
      const curl=bob?.18*v*v*(1-front*front):0;
      const thickness=1+.065*Math.pow(1-v,1.6)+.035*Math.sin(Math.PI*v)-.014*Math.pow(v,12)+curl;
      positions.setXYZ(i,R*1.06*thickness*Math.sin(angle)*x,
        R*.97*thickness*Math.cos(angle),R*thickness*Math.sin(angle)*z);
    }
    hair(smoothN(cap),{p:[0,cy,0],j:.012});
  }else{
    hair(new THREE.SphereGeometry(R*1.08,28,12,0,Math.PI*2,0,1.15),{p:[0,cy+.03,0],s:[1.07,1.02,1.03]});
    hair(new THREE.SphereGeometry(R*1.07,28,14,Math.PI-.7,Math.PI+1.4,0,2.35),{p:[0,cy,-.02],s:[1.07,1,1.03]});
    for(let i=0;i<7;i++){const a=(i-3)*.27,ln=i===3?.36:.42-Math.abs(i-3)*.02;hair(SPH(.26,10,8),{p:[Math.sin(a)*.86,cy+.52-Math.abs(i-3)*.03,Math.cos(a)*.73],s:[.95,ln*2.3,.5],r:[.35,a,0]});}   /* 앞머리 */
    [-1,1].forEach(sd=>hair(SPH(.17,10,8),{p:[sd*.97,cy-.2,.22],s:[.6,2.2,.6],r:[0,0,sd*.1]}));                                                                         /* 옆머리 */
    hair(SPH(.2,8,6),{p:[.12,cy+1.04,0],s:[.6,1.5,.6],r:[0,0,-.7]});hair(SPH(.14,8,6),{p:[-.05,cy+1.12,.05],s:[.6,1.4,.6],r:[0,0,.6]});                                   /* 삐친 머리 */
  }
  if(hs==='twin'){[-1,1].forEach(sd=>{hd.add(SPH(.11,8,6),L.hatC,{p:[sd*.92,cy+.25,-.35]});for(let i=0;i<5;i++){const t=i/4,r=.32-t*.12;hair(SPH(r,12,8),{p:[sd*(1.12+Math.sin(t*5)*.12),cy+.1-i*.34,-.4+Math.cos(t*5)*.1],s:[1,1.15,1]});}});}
  else if(hs==='pony'){hd.add(SPH(.1,8,6),L.hatC,{p:[0,cy+.55,-1.0]});for(let i=0;i<5;i++){const t=i/4;hair(SPH(.34-t*.13,12,8),{p:[Math.sin(t*3)*.12,cy+.42-i*.33,-1.12-Math.sin(t*2.2)*.25],s:[1,1.2,1]});}}
  /* 모자 */
  if(L.hat==='cap'){hd.add(new THREE.SphereGeometry(R*1.15,26,10,0,Math.PI*2,0,1.25),L.hatC,{p:[0,cy+.07,0],s:[1.07,1,1.03]});hd.add(CYL(.62,.62,.07,18),L.hatC,{p:[0,cy+.42,.98],s:[1,1,.75],r:[.2,0,0]});hd.add(SPH(.1,6,4),L.hatC,{p:[0,cy+1.13,0]});}
  else if(L.hat==='helmet'){hd.add(new THREE.SphereGeometry(R*1.17,26,10,0,Math.PI*2,0,1.42),'#ffd030',{p:[0,cy+.02,0],s:[1.07,1,1.05]});hd.add(CYL(1.2,1.2,.12,22),'#e0a800',{p:[0,cy+.18,0]});hd.add(CYL(.2,.22,.2,10),'#fff4b0',{p:[0,cy+.8,.78],r:[1,0,0]});}
  else if(L.hat==='ribbon'){[-1,1].forEach(sd=>hd.add(SPH(.27,10,8),L.hatC,{p:[.52+sd*.27,cy+.95,0],s:[1.1,.8,.5],r:[0,0,sd*.4]}));hd.add(SPH(.11,8,6),'#ffffff',{p:[.52,cy+.95,0]});}
  else if(L.hat==='crown'){hd.add(CYL(.5,.45,.34,12),'#ffd84a',{p:[0,cy+1.1,0]});for(let i=0;i<6;i++){const a=i/6*6.28;hd.add(CONE(.11,.3,5),'#ffd84a',{p:[Math.cos(a)*.47,cy+1.4,Math.sin(a)*.47]});}hd.add(SPH(.1,6,4),'#ff5a7a',{p:[0,cy+1.12,.5]});}
  else if(L.hat==='sprout'){hd.add(CYL(1.0,1.0,.08,20),'#5fb847',{p:[0,cy+.55,0],s:[1,1,.9],r:[.1,0,0]});hd.add(CYL(.04,.05,.35,5),'#4c9a3a',{p:[0,cy+1.2,0]});[-1,1].forEach(sd=>hd.add(SPH(.18,8,6),'#8ad860',{p:[sd*.17,cy+1.42,0],s:[1,.35,.6],r:[0,0,-sd*.5]}));}
  else if(L.hat==='strawberryQuiltHat'){
    const cream='#f0dec0',pink='#eab1bd',berry='#bc574a',leaf='#7f8b62';
    const crown=[[0,.57],[.98,.57],[.997,.65],[.965,.80],[.904,.98],
      [.800,1.04],[.62,1.075],[.36,1.094],[0,1.10]].map(p=>new THREE.Vector2(...p));
    const fabric=(x,y,z)=>{
      const a=Math.atan2(x,z),r=Math.hypot(x,z);
      const distance=r<.89?r:y-cy;
      const diagonals=Math.min(Math.abs(Math.sin(14*a+29*distance)),
        Math.abs(Math.sin(14*a-29*distance)));
      return diagonals<.16?'#dec8a7':cream;
    };
    hd.add(new THREE.LatheGeometry(crown,112),fabric,{p:[0,cy,0],j:.016});
    hd.add(new THREE.LatheGeometry([[.986,.590],[1.004,.606],[1.005,.656],
      [.993,.704],[.980,.708]].map(p=>new THREE.Vector2(...p)),80),pink,{p:[0,cy,0],j:.017});
    const brim=new THREE.LatheGeometry([[.976,.590],[1.06,.557],[1.21,.504],
      [1.37,.436],[1.49,.364],[1.51,.347],[1.50,.327],[1.37,.399],
      [1.19,.478],[.976,.561]].map(p=>new THREE.Vector2(...p)),112);
    const pos=brim.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      const a=Math.atan2(x,z),t=Math.max(0,(Math.hypot(x,z)-.976)/.534);
      pos.setY(i,pos.getY(i)+.047*t*t*Math.cos(8*a));
    }
    brim.computeVertexNormals();
    hd.add(brim,fabric,{p:[0,cy,0],j:.017});
    for(const [r,h,count,base,tilt] of [[.965,.827,9,.12,0],[1.322,.465,11,.38,-1.02]]){
      for(let i=0;i<count;i++){
        const a=base+2*Math.PI*i/count;
        const x=r*Math.sin(a),z=r*Math.cos(a),y=cy+h;
        hd.add(SPH(1,13,10),berry,{p:[x,y,z],s:[.047,.054,.014],r:[tilt,a,0],j:.010});
        hd.add(SPH(1,10,7),leaf,{p:[x,y+.042,z],s:[.035,.014,.017],r:[tilt,a,0],j:.010});
        for(const [du,dv] of [[-.016,-.005],[.016,-.005],[0,-.024]]){
          const nx=.015-dv*Math.sin(tilt);
          hd.add(SPH(.0055,8,6),cream,{p:[x+du*Math.cos(a)+nx*Math.sin(a),
            y+dv*Math.cos(tilt)-.015*Math.sin(tilt),z-du*Math.sin(a)+nx*Math.cos(a)],j:.003});
        }
      }
    }
  }
  else if(L.hat==='hareKnitBeret'){
    const colors={plum:'#74384d',sage:'#858c6c',oatmeal:'#bca487',blue:'#6a8197'};
    const wool=colors[L.hareBeretColor]||colors.plum,cream='#efe0c1',y=cy+.640;
    const cap=[[.808,-.066],[.932,-.070],[1.026,-.034],[1.109,.059],
      [1.131,.164],[1.064,.259],[.865,.321],[.600,.358],[.299,.379],[0,.383]]
      .map(p=>new THREE.Vector2(...p));
    const ribs=(x,y,z)=>Math.cos(76*Math.atan2(x-.04,z/.90))>.56?shade(wool,7):wool;
    hd.add(new THREE.LatheGeometry(cap,152),ribs,{p:[.04,y,0],s:[1,1,.90],j:.018});
    hd.add(new THREE.TorusGeometry(.918,.038,10,56),wool,
      {p:[.023,y-.064,0],r:[Math.PI/2,0,0],s:[1,.89,1],j:.017});
    hd.add(CAP(.039,.082),wool,{p:[.135,y+.426,-.014],r:[.10,0,-.37],j:.016});
    const x=.32,z=.962,markY=y+.113;
    const patch=(r,dx,dy,sx,sy,angle=0)=>hd.add(SPH(r,12,8),cream,
      {p:[x+dx,markY+dy,z-.26*dx],s:[sx,sy,.25],r:[-.20,.27,angle],j:.008});
    patch(.056,.012,0,1,.44,-.20);
    patch(.027,-.040,.024,1,.83,.28);
    patch(.029,-.020,.058,1,.24,.63);
    patch(.028,-.004,.050,1,.24,.40);
    patch(.011,.070,.002,1,.85,.10);
    patch(.024,-.044,-.015,1,.21,.28);
    patch(.024,.054,-.022,1,.24,-.69);
    hd.add(SPH(.0035,8,6),'#59463d',{p:[x-.052,markY+.029,z+.019],s:[1,1,.44],j:0});
  }
  else if(L.hat==='oatmealAviator'){
    const oat='#d7c1a2',lining='#6f918b',thread='#ecdbbf',walnut='#765037';
    const center=cy+.16,rx=1.073,ry=.882,rz=1.060,end=1.47;
    const dome=new THREE.SphereGeometry(1,48,22,0,Math.PI*2,0,end);
    hd.add(dome,oat,{p:[0,center,0],s:[rx,ry,rz],j:.021});
    const stitch=(a,b,color=thread,r=.007)=>hd.add(new THREE.TubeGeometry(
      new THREE.LineCurve3(a,b),1,r,6,false),color,{j:.004});
    const point=(a,b)=>new THREE.Vector3(rx*Math.sin(b)*Math.sin(a),
      center+ry*Math.cos(b),rz*Math.sin(b)*Math.cos(a));
    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
      for(let i=1;i<19;i++){
        const b=i*.075;
        stitch(point(a,b),point(a,b+.045));
      }
    }
    for(let i=0;i<72;i++){
      const a=i*Math.PI/36;
      stitch(point(a,end),point(a+.049,end));
    }
    for(const side of [-1,1]){
      const x=side*.968,y=cy+.012;
      hd.add(SPH(.313,22,16),lining,{p:[x-side*.025,y-.028,.025],
        s:[.21,1.09,.82],r:[0,0,side*.20],j:.016});
      hd.add(SPH(.301,22,16),oat,{p:[x+side*.020,y,.025],
        s:[.24,1.11,.82],r:[0,0,side*.20],j:.018});
    }
    hd.add(SPH(.565,28,16),oat,{p:[0,cy+.381,.967],s:[1.31,.31,.21],j:.021});
    for(const side of [-1,1]){
      const x=side*.505,y=cy+.409,z=1.056;
      hd.add(SPH(.067,16,10),walnut,{p:[x,y,z],s:[1,1,.31],r:[0,side*.32,0],j:.014});
      for(const d of [-1,1]){
        stitch(new THREE.Vector3(x-.017,y-d*.017,z+.022),
          new THREE.Vector3(x+.017,y+d*.017,z+.022),thread,.004);
      }
    }
  }
  else if(L.hat==='cloverVisor'){
    const lilac='#b6a3bf',oat='#e7d7be',cream='#f1e6d0',sage='#859269',top=cy+.562;
    const band=[[.938,-.105],[.965,-.106],[.977,-.091],[.942,.073],
      [.921,.087],[.901,.077],[.938,-.105]];
    hd.add(new THREE.LatheGeometry(band.map(p=>new THREE.Vector2(...p)),64),lilac,
      {p:[0,top,0],s:[1.08,1,1.04],j:.015});
    const tube=(points,r,color,closed=false)=>hd.add(new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points,closed),points.length*2,r,8,closed),color,{j:.009});
    const upper=Array.from({length:48},(_,i)=>{
      const a=i*Math.PI/24;
      return new THREE.Vector3(.997*Math.sin(a),top+.084,.961*Math.cos(a));
    });
    tube(upper,.010,oat,true);
    const brim=(t,u,dy=0)=>{
      const a=(t-.5)*1.94,bulge=Math.sin(Math.PI*t)**.60;
      const depth=u*bulge*(.43+.038*Math.cos((t-.5)*Math.PI*10));
      return new THREE.Vector3((1.055+depth*.40)*Math.sin(a),
        top-.098-depth*.33+dy,(1.01+depth)*Math.cos(a));
    };
    const vertices=[],indices=[],n=48;
    for(const dy of [0,-.016]){
      for(let i=0;i<=n;i++){
        vertices.push(...brim(i/n,0,dy).toArray(),...brim(i/n,1,dy).toArray());
      }
    }
    const bottom=(n+1)*2;
    for(let i=0;i<n;i++){
      const j=i*2,b=bottom+j;
      indices.push(j,j+1,j+2,j+1,j+3,j+2,b,b+2,b+1,b+1,b+2,b+3,
        j+1,b+1,j+3,j+3,b+1,b+3);
    }
    const panel=new THREE.BufferGeometry();
    panel.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    panel.setIndex(indices);
    panel.computeVertexNormals();
    hd.add(panel,lilac,{j:.014});
    tube(Array.from({length:n+1},(_,i)=>brim(i/n,1,-.006)),.012,oat);
    const stem=[brim(.69,.78,.011),brim(.706,.65,.011),brim(.717,.53,.011)];
    tube(stem,.005,sage);
    const flower=brim(.717,.50,.016);
    for(const side of [-1,1]){
      const leaf=brim(.706+side*.019,.64,.013);
      hd.add(SPH(.023,12,8),sage,{p:leaf.toArray(),s:[1,.28,.62],r:[0,side*.55,0],j:.008});
    }
    for(let i=0;i<7;i++){
      const a=i*2*Math.PI/7;
      hd.add(SPH(.022,12,8),cream,{p:[flower.x+.020*Math.sin(a),flower.y+.005,flower.z+.018*Math.cos(a)],
        s:[.65,.42,1],r:[0,a,0],j:.007});
    }
    hd.add(SPH(.016,12,8),cream,{p:[flower.x,flower.y+.012,flower.z],s:[1,.57,1],j:.007});
    hd.add(SPH(.038,14,10),oat,{p:[.808,top-.012,.586],s:[1,1,.52],r:[0,.53,0],j:.010});
  }
  else if(L.hat==='straw'){
    const hatY=cy+.55;
    const profile=[
      [0,.39],[.58,.38],[.86,.19],[.97,.02],[1.11,-.03],[1.29,-.105],
      [1.44,-.20],[1.49,-.195],[1.49,-.155],[1.42,-.09],[1.28,.01],
      [1.13,.09],[1.03,.14],[1.015,.25],[.975,.40],[.88,.54],
      [.74,.65],[.53,.73],[.28,.77],[0,.78]
    ].map(([x,y])=>new THREE.Vector2(x,y));
    const straw=(x,y,z)=>{
      const rings=Math.floor((Math.hypot(x,z)+Math.abs(y-hatY))*39);
      return rings%3===0?'#d9ab67':'#e8bd7b';
    };
    hd.add(new THREE.LatheGeometry(profile,48),straw,{p:[0,hatY,0],j:.022,ao:1});
    hd.add(CYL(1.02,1.06,.14,48,true),L.strawBand||'#818955',
      {p:[0,hatY+.205,0],j:.018,ao:1});
    const flowerX=-.69,flowerY=hatY+.22,flowerZ=.81;
    for(const angle of [.6,-.53]){
      hd.add(SPH(.14,12,8),'#858b5b',
        {p:[flowerX-.14,flowerY+Math.sin(angle)*.18,flowerZ-.06],s:[1.25,.48,.32],r:[0,.5,angle],j:.015});
    }
    for(let i=0;i<5;i++){
      const angle=i*Math.PI*2/5;
      hd.add(SPH(.103,12,8),'#fff0d0',
        {p:[flowerX+Math.cos(angle)*.1,flowerY+Math.sin(angle)*.1,flowerZ],s:[1.12,.75,.53],r:[0,.28,angle],j:.012});
    }
    hd.add(SPH(.065,12,8),'#e9ac52',{p:[flowerX,flowerY,flowerZ+.046],s:[1,1,.65],j:.01});
  }
  else if(L.hat==='acornH'){
    const rim=cy+.47,brown='#9b5032';
    const profile=[
      [1.02,-.014],[1.086,.015],[1.128,.095],[1.138,.19],[1.108,.29],
      [1.035,.40],[.91,.50],[.74,.59],[.55,.66],[.30,.71],[0,.728]
    ].map(([x,y])=>new THREE.Vector2(x,y));
    hd.add(new THREE.LatheGeometry(profile,48),brown,{p:[0,rim,0],s:[1,1,.98],j:0,ao:1})
      .add(new THREE.TorusGeometry(1.042,.049,10,48),'#eed6ad',
        {p:[0,rim+.008,0],r:[Math.PI/2,0,0],s:[1,.98,1],j:0});
    const curve=coords=>new THREE.CatmullRomCurve3(coords.map(([x,y,z])=>new THREE.Vector3(x,rim+y,z)));
    const stem=curve([[0,.676,0],[-.01,.785,0],[.034,.905,.005],[.126,.955,.018]]);
    hd.add(new THREE.TubeGeometry(stem,18,.047,10,false),'#783e27',{j:0})
      .add(SPH(.048,12,8),'#783e27',{p:[.126,rim+.955,.018],j:0});
    const leaf=new THREE.Shape();
    leaf.moveTo(0,0);
    leaf.bezierCurveTo(.061,.088,.142,.092,.157,.058);
    leaf.bezierCurveTo(.233,.14,.299,.101,.285,.062);
    leaf.bezierCurveTo(.373,.083,.422,.052,.422,.014);
    leaf.bezierCurveTo(.416,-.047,.348,-.059,.31,-.045);
    leaf.bezierCurveTo(.325,-.096,.253,-.111,.201,-.069);
    leaf.bezierCurveTo(.185,-.115,.095,-.093,0,0);
    const blade=new THREE.ExtrudeGeometry(leaf,{depth:.012,bevelEnabled:true,bevelSize:.009,
      bevelThickness:.009,bevelSegments:2,curveSegments:5});
    hd.add(smoothN(blade),'#858445',{p:[.035,rim+.71,.052],r:[-1.06,.16,.16],j:0});
    const vein=curve([[.077,.727,.061],[.193,.751,.069],[.321,.762,.077],[.423,.771,.08]]);
    hd.add(new THREE.TubeGeometry(vein,12,.0055,6,false),'#aca364',{j:0});
  }
  else if(L.hat==='beanie'){
    const wool=L.beanieColor||'#636fa8',cream='#f3e2bc',floss='#84925b';
    const cuffY=cy+.46;
    const knit=new THREE.SphereGeometry(1.04,72,20,0,2*Math.PI,0,Math.PI/2);
    const p=knit.attributes.position,uv=knit.attributes.uv;
    for(let i=0;i<p.count;i++){
      const a=uv.getX(i)*2*Math.PI,t=1-uv.getY(i);
      const ribs=1+.023*t*Math.cos(a*18+1.05*Math.sin(t*23));
      p.setXYZ(i,p.getX(i)*ribs,p.getY(i),p.getZ(i)*ribs);
    }
    hd.add(smoothN(knit),wool,{p:[0,cuffY,0],s:[1.06,.66,1.045],j:.026,ao:1});
    const cuff=(x,y,z)=>Math.cos(Math.atan2(z,x)*38)>.68?shade(cream,-11):cream;
    hd.add(CYL(1.115,1.10,.22,76,true),cuff,{p:[0,cuffY,0],s:[1.01,1,.99],j:.019});
    for(const y of [cuffY-.1,cuffY+.1]){
      hd.add(new THREE.TorusGeometry(1.106,.033,8,76),cuff,
        {p:[0,y,0],r:[Math.PI/2,0,0],s:[1.01,.99,1],j:.018});
    }
    hd.add(blob(.21,2,.22,17,.91),cream,{p:[0,cuffY+.75,0],j:.025,ao:1});
    const stitch=(x1,y1,x2,y2)=>{
      const z=1.11,dx=x2-x1,dy=y2-y1;
      hd.add(CAP(.009,Math.hypot(dx,dy)),floss,
        {p:[(x1+x2)/2,cuffY+(y1+y2)/2,z],r:[0,0,-Math.atan2(dx,dy)],j:0});
    };
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,x=Math.cos(a),y=Math.sin(a);
      stitch(0,0,x*.080,y*.080);
      for(const side of [-1,1]){
        stitch(x*.056,y*.056,x*.073-y*side*.022,y*.073+x*side*.022);
      }
    }
  }
  else if(L.hat==='pipiPin'){hd.add(new THREE.OctahedronGeometry(.16,0),'#7af0ff',{p:[.62,cy+.72,.55],j:0});hd.add(new THREE.OctahedronGeometry(.09,0),'#c0fbff',{p:[.78,cy+.6,.5],j:0});}
  else if(L.hat==='petalHat'){hd.add(SPH(.9,16,8),'#ff9ac0',{p:[0,cy+.85,0],s:[1.05,.4,1.02]});for(let i=0;i<5;i++){const a=i*1.26;hd.add(SPH(.18,8,6),'#ffd0e4',{p:[Math.cos(a)*.35,cy+1.18,Math.sin(a)*.35],s:[1,.4,1.6],r:[0,a,0]});}}
  else if(L.hat==='hedgehogMuffs'){
    const cocoa='#744632',oat='#e1bd8c',knit='#b58b60',ink='#593a29';
    for(const z of [-.062,-.035,-.008,.019,.046]){
      const points=Array.from({length:25},(_,i)=>{
        const angle=i*Math.PI/24;
        return new THREE.Vector3(1.036*Math.cos(angle),cy+.056+1.008*Math.sin(angle),z);
      });
      hd.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,.021,8,false),cocoa,{j:.013});
    }
    for(const side of [-1,1]){
      const x=side*1.061,y=cy+.011;
      hd.add(SPH(.229,20,13),oat,{p:[x,y,0],s:[.43,1,1],j:.018});
      for(let i=0;i<15;i++){
        const angle=i*Math.PI*2/15;
        hd.add(SPH(.064,12,8),knit,{p:[x+side*.058,y+.185*Math.cos(angle),.185*Math.sin(angle)],
          s:[.76,1.20,.76],r:[angle,0,0],j:.020});
      }
      hd.add(SPH(.154,18,12),oat,{p:[x+side*.080,y-.015,0],s:[.49,1,1],j:.019});
      for(const z of [-.104,.104]){
        hd.add(SPH(.046,12,8),oat,{p:[x+side*.105,y+.118,z],s:[.60,1,1],j:.016});
      }
      for(const z of [-.061,.061]){
        const line=[[-.032,.004],[0,-.013],[.032,.004]]
          .map(([dz,dy])=>new THREE.Vector3(x+side*.153,y+dy,z+dz));
        hd.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line),10,.006,7,false),ink,{j:0});
      }
      hd.add(SPH(.023,10,8),ink,{p:[x+side*.157,y-.040,0],s:[.65,.76,1],j:.01});
    }
  }
  else if(L.hat==='earmuff'){hd.add(CYL(1.02,1.02,.08,20,1,true),'#8ad0f0',{p:[0,cy+.3,0],r:[0,0,Math.PI/2],s:[1,1,1]});[-1,1].forEach(sd=>hd.add(SPH(.32,10,8),'#f4fbff',{p:[sd*1.02,cy,0]}));}
  else if(L.hat==='mushHat'){hd.add(SPH(1.15,20,10),'#e5483d',{p:[0,cy+.8,-.1],s:[.95,.5,.95]});[[.4,.3],[-.5,.1],[.1,-.5],[-.2,.55],[.6,-.3]].forEach(([x,z])=>hd.add(SPH(.13,8,6),'#ffffff',{p:[x,cy+1.25-Math.hypot(x,z)*.35,z],s:[1,.5,1],j:0}));}
  else if(L.hat==='crysCrown'){
    const brass='#b98950',relief='#845d36',baseY=cy+.779;
    const ring=[[.55,-.06],[.597,-.067],[.625,-.046],[.633,.044],
      [.615,.068],[.562,.065],[.55,.043],[.55,-.06]].map(([r,y])=>new THREE.Vector2(r,y));
    hd.add(new THREE.LatheGeometry(ring,48),brass,{p:[0,baseY,0],s:[1,1,.96],j:.018});
    const tube=(points,r,color)=>hd.add(new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),16,r,8,false),color,{j:.01});
    for(let i=-2;i<=2;i++){
      const a=i*.40,scale=1-Math.abs(i)*.20;
      const x=Math.sin(a)*.61,z=Math.cos(a)*.585,y=baseY+.062;
      const point=(u,v)=>[x+u*scale*Math.cos(a),y+v*scale,z-u*scale*Math.sin(a)];
      const peak=new THREE.Shape();
      peak.moveTo(0,.376);
      peak.quadraticCurveTo(-.106,.307,-.062,.252);
      peak.bezierCurveTo(-.156,.316,-.168,.216,-.107,.208);
      peak.quadraticCurveTo(-.127,.273,-.043,.191);
      peak.lineTo(0,.153);
      peak.lineTo(.043,.191);
      peak.quadraticCurveTo(.127,.273,.107,.208);
      peak.bezierCurveTo(.168,.216,.156,.316,.062,.252);
      peak.quadraticCurveTo(.106,.307,0,.376);
      hd.add(new THREE.ExtrudeGeometry(peak,{depth:.016,bevelEnabled:true,
        bevelSize:.010,bevelThickness:.009,bevelSegments:2}),brass,
        {p:[x,y,z],r:[0,a,0],s:[scale,scale,scale],j:.013});
      for(const side of [-1,1]){
        tube([point(side*.144,0),point(side*.09,.044),point(side*.038,.119),point(0,.194)],
          .018*scale,brass);
      }
      hd.add(new THREE.OctahedronGeometry(.047),i%2?'#c48cc6':'#d5a4d7',
        {p:point(0,.092),r:[0,a,0],s:[.78*scale,1.45*scale,.65*scale],j:.015});
    }
    for(const side of [-1,1]){
      hd.add(new THREE.IcosahedronGeometry(.032,0),'#a5cfc7',
        {p:[side*.196,baseY+.069,.579],j:.01});
      tube([[side*.075,baseY-.004,.608],[side*.167,baseY+.022,.588],
        [side*.238,baseY-.02,.559],[side*.303,baseY-.012,.525]],.007,relief);
    }
    hd.add(new THREE.OctahedronGeometry(.038),relief,
      {p:[0,baseY,.613],s:[.64,1,.22],j:.006});
  }
  else if(L.hat==='pith'){
    const bands={olive:'#676b42',navy:'#35435e',brick:'#a2563d'};
    const band=bands[L.pithBand]||bands.olive,sand='#d6ad76',brass='#9d793f';
    const profile=[[0,.39],[1.12,.39],[1.172,.42],[1.16,.46],[1.064,.54],
      [.96,.58],[.936,.76],[.845,.97],[.68,1.13],[.42,1.25],[.13,1.286],[0,1.29]]
      .map(([r,y])=>new THREE.Vector2(r,y));
    hd.add(new THREE.LatheGeometry(profile,48),sand,{p:[0,cy,0],s:[1,1,.96],j:.018})
      .add(CYL(.946,.987,.158,44),band,{p:[0,cy+.64,0],s:[1,1,.96],j:.016})
      .add(SPH(.118,16,9),sand,{p:[0,cy+1.29,0],s:[1,.42,1],j:.012});
    for(let i=0;i<60;i++){
      const a=i*Math.PI/30;
      hd.add(CAP(.006,.043),'#b58c58',{p:[1.127*Math.sin(a),cy+.455,1.083*Math.cos(a)],
        r:[0,a,-Math.PI/2],j:0});
    }
    for(const side of [-1,1]){
      hd.add(new THREE.TorusGeometry(.041,.013,8,18),brass,
        {p:[side*.727,cy+.886,.51],r:[0,side*.82,-side*.17],j:.011});
    }
    hd.add(new THREE.TorusGeometry(.067,.007,8,24),cream,{p:[0,cy+.642,.954],j:0});
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      hd.add(new THREE.OctahedronGeometry(.037),cream,{p:[Math.sin(a)*.045,cy+.642+Math.cos(a)*.045,.963],
        s:[.51,1.25,.35],r:[0,0,-a],j:0});
    }
  }
  else if(L.hat==='rabbitEar'||L.hat==='bearEar'||L.hat==='foxEar'){const ec=L.hat==='rabbitEar'?'#f4f4f0':L.hat==='bearEar'?'#8a5a3a':'#e8883a';hd.add(CYL(1.0,1.0,.07,20,1,true),'#3a3040',{p:[0,cy+.6,-.05],r:[-.25,0,0]});
    [-1,1].forEach(sd=>{if(L.hat==='rabbitEar'){hd.add(SPH(.2,10,8),ec,{p:[sd*.35,cy+1.6,0],s:[1,3,.6],r:[0,0,-sd*.15]});hd.add(SPH(.11,8,6),'#ffc0d0',{p:[sd*.35,cy+1.6,.08],s:[1,2.6,.5],r:[0,0,-sd*.15]});}else if(L.hat==='bearEar'){hd.add(SPH(.26,10,8),ec,{p:[sd*.6,cy+1.15,0],s:[1,1,.6]});}else{hd.add(CONE(.3,.6,4),ec,{p:[sd*.55,cy+1.25,0],r:[0,0,-sd*.35]});hd.add(CONE(.12,.25,4),'#fff4e8',{p:[sd*.6,cy+1.42,.05],r:[0,0,-sd*.35]});}});}
  else if(L.hat==='fwHat'){hd.add(SPH(1.0,20,10),'#2a2a4a',{p:[0,cy+.5,0],s:[1.05,.6,1.03]});['#ff5a5a','#ffd84a','#5ad0ff','#a46be0','#5aff8a'].forEach((c,i)=>{const a=i*1.26;hd.add(CYL(.03,.03,.6,4),c,{p:[Math.cos(a)*.3,cy+1.25,Math.sin(a)*.3],r:[Math.sin(a)*.5,0,-Math.cos(a)*.5]});hd.add(SPH(.09,6,4),c,{p:[Math.cos(a)*.55,cy+1.5,Math.sin(a)*.55],j:0});});}
  else if(L.hat==='flowerCrown'){
    const band=(a)=>new THREE.Vector3(.79*Math.sin(a),cy+.69+.065*Math.cos(a),.77*Math.cos(a));
    for(let strand=0;strand<2;strand++){
      const points=Array.from({length:64},(_,i)=>{
        const a=i*Math.PI/32,twist=16*a+strand*Math.PI;
        const p=band(a);
        p.x+=.016*Math.cos(twist)*Math.sin(a);
        p.z+=.016*Math.cos(twist)*Math.cos(a);
        p.y+=.016*Math.sin(twist);
        return p;
      });
      hd.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),96,.021,7,true),
        strand?'#878251':'#9b9259',{j:.018});
    }
    for(const [a,tilt] of [[-.96,-.6],[-.59,.45],[.49,.48],[.95,-.55],[1.67,.55],[2.45,-.53],[3.15,.63],[3.96,-.46],[4.55,.52]]){
      const p=band(a);
      p.x+=.035*Math.sin(a);p.z+=.035*Math.cos(a);p.y+=.035;
      hd.add(SPH(.084,12,8),'#90965b',{p:p.toArray(),s:[1.55,.55,.33],r:[0,a,tilt],j:.018});
    }
    const flower=(a,lift,size)=>{
      const p=band(a),out=new THREE.Vector3(Math.sin(a),0,Math.cos(a));
      p.addScaledVector(out,.061);p.y+=lift;
      for(let i=0;i<5;i++){
        const angle=i*Math.PI*2/5,side=Math.cos(angle)*size*.77;
        hd.add(SPH(size*.64,12,8),'#fff0d3',{
          p:[p.x+side*Math.cos(a),p.y+Math.sin(angle)*size*.77,p.z-side*Math.sin(a)],
          s:[1.2,.8,.47],r:[0,a,angle],j:.008
        });
      }
      p.addScaledVector(out,size*.28);
      hd.add(SPH(size*.48,12,8),'#e9ad53',{p:p.toArray(),s:[1,1,.63],r:[0,a,0],j:.006});
    };
    flower(0,.047,.127);
    flower(-1.04,-.075,.071);
    flower(.49,.032,.076);
    for(const [a,lift] of [[-.59,.133],[-.43,.108]]){
      const p=band(a);p.x+=.055*Math.sin(a);p.z+=.055*Math.cos(a);p.y+=lift;
      hd.add(SPH(.045,11,8),'#aec7cd',{p:p.toArray(),s:[.86,1.26,.79],r:[0,a,-.3],j:.012});
    }
  }
  else if(L.hat==='bucket'){hd.add(SPH(1.02,20,10),L.hatC,{p:[0,cy+.45,0],s:[1.06,.7,1.04]});hd.add(CYL(1.14,1.1,.16,22),L.hatC,{p:[0,cy+.42,0],r:[-.2,0,0]});hd.add(CYL(1.06,1.06,.12,20),shade(L.hatC,-25),{p:[0,cy+.62,0]});}
  else if(L.hat==='party'){hd.add(CONE(.45,1.1,16),(x,y)=>Math.floor((y+.55)*5)%2?L.hatC:'#ffffff',{p:[.25,cy+1.35,0],r:[0,0,-.25]});hd.add(SPH(.14,8,6),'#ffd84a',{p:[.39,cy+1.9,0]});}
  else if(L.hat==='catEar'){hd.add(CYL(1.0,1.0,.07,20,1,true),'#3a3040',{p:[0,cy+.6,-.05],r:[-.25,0,0]});[-1,1].forEach(sd=>{hd.add(CONE(.28,.5,4),L.hatC,{p:[sd*.55,cy+1.2,0],r:[0,0,-sd*.3]});hd.add(CONE(.16,.3,4),'#ffc0d0',{p:[sd*.55,cy+1.17,.08],r:[0,0,-sd*.3]});});}
  else if(L.hat==='beret'){hd.add(SPH(1.0,20,10),L.hatC,{p:[-.12,cy+.78,-.05],s:[1.15,.38,1.1],r:[0,0,.18]});hd.add(SPH(.07,6,4),L.hatC,{p:[-.1,cy+1.18,0]});}}
  if(!AN){const A=L.acc;
    if(A==='glasses'||A==='sageGlasses'||A==='blackGlasses'){
      const square=A==='sageGlasses',amber=A==='glasses';
      const color=square?'#768050':amber?'#a86026':'#252528';
      const tint=amber?(x,y,z)=>{
        const w=Math.sin(x*34+y*26+Math.sin(z*43)*1.2);
        return w>.45?'#cf8b3b':w<-.45?'#773b21':color;
      }:color;
      const y=cy-.05,z=1.015,spacing=.315;
      const tube=(points,thick,shade,closed=false)=>{
        const p=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)),closed);
        hd.add(new THREE.TubeGeometry(p,closed?44:16,thick,8,closed),shade,{j:.012});
      };
      for(const side of [-1,1]){
        const x=side*spacing;
        if(square){
          const rim=[
            [x+.237,y+.02,z],[x+.17,y+.169,z],[x,y+.183,z],
            [x-.17,y+.169,z],[x-.237,y+.02,z],[x-.17,y-.172,z],
            [x,y-.196,z],[x+.17,y-.172,z]
          ];
          tube(rim,.021,color,true);
          tube(rim.slice(0,5),.033,color);
        }else{
          hd.add(new THREE.TorusGeometry(.208,amber?.029:.027,9,36),tint,{p:[x,y,z],j:.012});
        }
        const outer=side*(spacing+(square?.237:.208));
        const hingeY=y+(square?.077:.032);
        tube([[outer-side*.017,hingeY,z],[outer+side*.126,hingeY,.93],
          [side*.93,hingeY,.51],[side*1.01,hingeY-.06,.09]],.023,tint);
        if(square||amber)hd.add(SPH(.019,10,6),square?'#eee0bb':'#dfb466',
          {p:[outer+side*.023,hingeY,z+.018],s:[1,1,.55],j:0});
      }
      const bridge=spacing-(square?.229:.202);
      tube([[-bridge,y+.034,z],[0,y+.086,z+.013],[bridge,y+.034,z]],.023,amber?'#b37a3f':color);
    }
    else if(A==='sunglass'){[-1,1].forEach(sd=>{hd.add(new THREE.TorusGeometry(.2,.035,6,16),'#2a2a30',{p:[sd*.32,cy-.05,1.0]});hd.add(CYL(.19,.19,.02,14),'#203040',{p:[sd*.32,cy-.05,1.0],r:[Math.PI/2,0,0]});});hd.add(BOX(.22,.04,.04),'#2a2a30',{p:[0,cy,1.02]});}
    else if(A==='gearGoggle'){
      const leather='#704631',brass='#b8894d',strap='#676b46',y=cy+.53,z=.886;
      const band=new THREE.CylinderGeometry(.912,.961,.115,48,1,true);
      hd.add(band,strap,{p:[0,y-.012,0],s:[1,1,.99],r:[-.13,0,0],j:.024})
        .add(SPH(.13,16,10),leather,{p:[0,y,z+.019],s:[1.22,.48,.45],j:.019})
        .add(new THREE.TorusGeometry(.063,.012,8,20),brass,
          {p:[-.204,y-.113,-.912],s:[1.11,.84,1],r:[.14,-.21,0],j:.011});
      for(const side of [-1,1]){
        const x=side*.287;
        hd.add(new THREE.TorusGeometry(.184,.058,12,36),leather,
          {p:[x,y,z],r:[-.17,side*.12,0],j:.020})
          .add(new THREE.TorusGeometry(.184,.034,12,36),brass,
            {p:[x,y+.009,z+.049],r:[-.17,side*.12,0],j:.016})
          .add(SPH(.176,24,16),'#d39142',{p:[x,y+.009,z+.051],
            s:[1,1,.24],r:[-.17,side*.12,0],j:.012})
          .add(SPH(.030,12,8),'#fce5ad',{p:[x-.052,y+.068,z+.089],s:[1.1,.63,.24],
            r:[-.17,side*.12,.42],j:0});
        for(let i=0;i<9;i++){
          const a=i*Math.PI*2/9;
          hd.add(SPH(.042,12,8),brass,{p:[x+.214*Math.sin(a),y+.214*Math.cos(a),z+.033-.035*Math.cos(a)],
            s:[.93,1.06,.69],r:[0,0,-a],j:.013});
        }
        for(let i=0;i<16;i++){
          const a=i*Math.PI/8;
          hd.add(SPH(.007,8,6),'#d2a36c',{p:[x+.215*Math.sin(a),y+.215*Math.cos(a),z-.008-.035*Math.cos(a)],
            s:[1.35,1,.52],r:[0,0,-a],j:0});
        }
      }
    }
    else if(A==='diveMask'){
      const y=cy-.035;
      for(const side of [-1,1]){
        hd.add(new THREE.TorusGeometry(.198,.053,12,36),maskFrame,
          {p:[side*.269,y,1.004],s:[1.13,.97,1.13],j:.018})
          .add(SPH(.064,14,8),maskFrame,{p:[side*.515,y,.97],s:[1.38,.83,.95],j:.012});
        const curve=new THREE.CatmullRomCurve3([
          [side*.53,y,.96],[side*.84,y+.013,.66],[side*1.048,y+.03,.15],
          [side*.98,y+.049,-.52],[side*.57,y+.06,-.96],[0,y+.063,-1.09]
        ].map(([x,y,z])=>new THREE.Vector3(x,y,z)));
        const strap=new THREE.TubeGeometry(curve,28,.058,10,false),p=strap.attributes.position;
        for(let i=0;i<p.count;i++){
          const center=curve.getPointAt(Math.floor(i/11)/28);
          p.setXYZ(i,center.x+(p.getX(i)-center.x)*.31,p.getY(i),center.z+(p.getZ(i)-center.z)*.31);
        }
        strap.computeVertexNormals();
        hd.add(strap,maskStrap,{j:.012});
      }
      hd.add(SPH(.09,16,10),maskFrame,{p:[0,y,1.016],s:[1.12,.48,.52],j:.01})
        .add(new THREE.TorusGeometry(.052,.013,8,20),'#e48871',
          {p:[.203,y+.062,-1.072],s:[1.22,1,.78],r:[0,-.17,0],j:.009});
    }
    else if(A==='partyGlasses'){[-1,1].forEach(sd=>{hd.add(new THREE.OctahedronGeometry(.22,0),'#ff6ab0',{p:[sd*.32,cy-.05,1.0],s:[1,1,.3]});});hd.add(BOX(.2,.04,.04),'#ff6ab0',{p:[0,cy,1.02]});}
    else if(A==='goggles'){
      const leather='#80553b',brass='#c7a364',strap='#79835a',y=cy-.035;
      for(const side of [-1,1]){
        const x=side*.311;
        hd.add(new THREE.TorusGeometry(.206,.055,10,34),leather,
          {p:[x,y,1.008],s:[1.12,.93,1.08],j:.025})
          .add(new THREE.TorusGeometry(.195,.029,10,34),brass,
            {p:[x,y,1.051],s:[1.12,.93,1],j:.018})
          .add(SPH(.029,10,7),brass,{p:[side*.574,y+.013,1.026],s:[1.05,1,.65],j:.01});
        const path=new THREE.CatmullRomCurve3([
          [side*.548,y,.97],[side*.84,y+.016,.71],[side*1.065,y+.042,.21],
          [side*.962,y+.072,-.56],[side*.55,y+.077,-.98],
          [0,y+.081,-1.11]
        ].map(([x,y,z])=>new THREE.Vector3(x,y,z)));
        const band=new THREE.TubeGeometry(path,27,.059,10,false);
        const p=band.attributes.position,uv=band.attributes.uv;
        for(let i=0;i<p.count;i++){
          const spine=path.getPointAt(uv.getX(i));
          p.setXYZ(i,spine.x+(p.getX(i)-spine.x)*.35,p.getY(i),spine.z+(p.getZ(i)-spine.z)*.35);
        }
        hd.add(smoothN(band),strap,{j:.023});
      }
      const bridge=new THREE.CatmullRomCurve3([
        [-.102,y+.004,1.047],[0,y+.053,1.057],[.102,y+.004,1.047]
      ].map(([x,y,z])=>new THREE.Vector3(x,y,z)));
      hd.add(new THREE.TubeGeometry(bridge,13,.026,8,false),brass,{j:.014})
        .add(BOX(.141,.129,.026),brass,{p:[0,y+.081,-1.131],j:.014})
        .add(BOX(.098,.084,.033),strap,{p:[0,y+.081,-1.146],j:.015});
    }
    else if(A==='raindropKnitCape'){
      const wool='#ecdbba',binding='#f1e2c7',blue='#80adc2';
      const count=96,rows=12;
      const point=(t,v)=>{
        const gap=.07+.16*v;
        const a=gap+t*(Math.PI*2-2*gap);
        const spread=Math.sin(v*Math.PI/2);
        const scallop=Math.sin(t*12*Math.PI)**2*v**5;
        const rx=.232+.366*spread,rz=.230+.213*spread;
        return new THREE.Vector3(rx*Math.sin(a),1.062-.391*v-.033*scallop,rz*Math.cos(a));
      };
      const vertices=[],indices=[];
      for(let row=0;row<=rows;row++){
        for(let i=0;i<=count;i++){
          vertices.push(...point(i/count,row/rows).toArray());
          if(i===count||row===rows)continue;
          const j=row*(count+1)+i,k=j+count+1;
          indices.push(j,k,j+1,j+1,k,k+1);
        }
      }
      const cape=new THREE.BufferGeometry();
      cape.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      cape.setIndex(indices);
      cape.computeVertexNormals();
      const inside=cape.clone();
      inside.setIndex(indices.slice().reverse());
      inside.computeVertexNormals();
      const knit=(x,y,z)=>Math.cos(84*Math.atan2(x/.60,z/.44))>.62?shade(wool,-7):wool;
      bx.add(cape,knit,{j:.019}).add(inside,wool,{j:.012});
      const piping=(points,r,color)=>bx.add(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points),points.length*2,r,8,false),color,{j:.010});
      piping(Array.from({length:97},(_,i)=>point(i/96,1)),.014,binding);
      for(const t of [0,1]){
        piping(Array.from({length:13},(_,i)=>point(t,i/12)),.019,binding);
      }
      const collar=Array.from({length:49},(_,i)=>{
        const a=.13+i/48*(Math.PI*2-.26);
        return new THREE.Vector3(.250*Math.sin(a),1.053,.250*Math.cos(a));
      });
      piping(collar,.038,binding);
      bx.add(SPH(.033,14,9),binding,{p:[-.043,1.004,.302],s:[1.31,.54,.63],j:.008});
      bx.add(SPH(.033,14,9),binding,{p:[.043,1.004,.302],s:[1.31,.54,.63],j:.008});
      const clasp=[[0,-.042],[.020,-.036],[.029,-.018],[.026,.003],
        [.014,.024],[.004,.046],[0,.048]].map(p=>new THREE.Vector2(...p));
      bx.add(new THREE.LatheGeometry(clasp,24),binding,{p:[0,1.014,.327],s:[1.18,1.08,.48],j:.006});
      bx.add(new THREE.LatheGeometry(clasp,24),blue,{p:[0,1.014,.337],s:[1,1,.39],j:.007});
    }
    else if(A==='snowdropNeckWarmer'){
      const plum='#723e54',edge='#81495f',green='#8e9560',ivory='#f1e2c3';
      const ribs=(x,y,z)=>Math.cos(Math.atan2(z/.92,x)*48)>.53?edge:plum;
      const profile=[[.48,.773],[.461,.764],[.395,.833],[.302,.951],
        [.264,1.041],[.267,1.119],[.286,1.154],[.319,1.153],[.347,1.128],
        [.354,1.056],[.337,1.006],[.321,.991],[.364,.916],[.436,.831],[.48,.773]];
      bx.add(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),192),ribs,
        {s:[1,1,.92],j:.027});
      const hem=new THREE.TorusGeometry(.474,.013,8,64);
      bx.add(hem,edge,{p:[0,.773,0],r:[Math.PI/2,0,0],s:[1,.92,1],j:.018});
      const stem=new THREE.CatmullRomCurve3([
        [.216,.787,.391],[.207,.826,.368],[.185,.868,.341],
        [.161,.894,.323],[.141,.879,.335]
      ].map(p=>new THREE.Vector3(...p)));
      bx.add(new THREE.TubeGeometry(stem,14,.005,7,false),green,{j:.008});
      for(const [x,y,z,tilt] of [[.191,.812,.385,.62],[.226,.830,.367,-.43]]){
        bx.add(SPH(.024,12,8),green,{p:[x,y,z],s:[.34,1,.29],r:[-.54,0,tilt],j:.008});
      }
      for(const side of [-1,0,1]){
        bx.add(SPH(.022,12,8),ivory,{p:[.141+side*.009,.862+Math.abs(side)*.003,.352],
          s:[.34,1,.32],r:[-.50,0,side*.34],j:.009});
      }
    }
    else if(A==='foxEmbroideredScarf'){
      const wool='#dec7a1',rust='#a64f3b',ivory='#f2e2c3',ink='#51382e';
      const collar=(x,y,z)=>Math.cos(Math.atan2(z,x)*36)>.61?shade(wool,-10):wool;
      bx.add(new THREE.TorusGeometry(.307,.093,14,72),collar,
        {p:[0,1.052,.012],r:[Math.PI/2,0,0],s:[1,.94,.83],j:.018});
      bx.add(new THREE.TorusGeometry(.316,.085,14,72),collar,
        {p:[0,.969,.026],r:[Math.PI/2,0,.07],s:[1,1,.87],j:.018});
      for(const side of [-1,1]){
        const x=side*.148,y=side<0?.711:.742,z=.420;
        const end=y-.178;
        const cloth=new THREE.Shape();
        cloth.moveTo(-.082,-.158);cloth.quadraticCurveTo(-.081,-.181,-.062,-.181);
        cloth.lineTo(.062,-.181);cloth.quadraticCurveTo(.082,-.180,.083,-.157);
        cloth.lineTo(.094,.166);cloth.quadraticCurveTo(0,.190,-.090,.166);cloth.closePath();
        bx.add(new THREE.ExtrudeGeometry(cloth,{depth:.030,bevelEnabled:true,
          bevelSize:.008,bevelThickness:.008,bevelSegments:3,curveSegments:8}),
          (px,py)=>{
            if(side>0&&(Math.abs(py-end-.050)<.010||Math.abs(py-end-.083)<.010))return rust;
            return Math.cos((px-x)*180)>.59?shade(wool,-8):wool;
          },{p:[x,y,z],j:.020});
        if(side>0){
          for(const offset of [.050,.083]){
            bx.add(BOX(.165,.017,.005),rust,{p:[x,end+offset,z+.032],j:.020});
          }
        }
        for(let i=0;i<8;i++){
          bx.add(CAP(.006,.030+(i%2)*.004),wool,
            {p:[x-.071+i*.020,end-.019,z+.012],r:[0,0,(3.5-i)*.05],j:.019});
        }
      }
      const fox=new THREE.Shape();
      fox.moveTo(-.057,.027);fox.lineTo(-.051,.072);fox.lineTo(-.024,.048);
      fox.quadraticCurveTo(0,.059,.024,.048);fox.lineTo(.051,.072);
      fox.lineTo(.057,.027);fox.quadraticCurveTo(.045,-.011,0,-.035);
      fox.quadraticCurveTo(-.045,-.011,-.057,.027);fox.closePath();
      const x=-.148,y=.635,z=.455;
      bx.add(new THREE.ShapeGeometry(fox),rust,{p:[x,y,z],j:.016});
      for(const side of [-1,1]){
        bx.add(SPH(1,14,9),ivory,{p:[x+side*.024,y-.006,z+.003],
          r:[0,0,side*.48],s:[.026,.014,.004],j:.010});
        bx.add(SPH(.0047,9,6),ink,{p:[x+side*.023,y-.003,z+.008],j:.004});
      }
      bx.add(SPH(.006,10,7),ink,{p:[x,y-.023,z+.008],s:[1,.76,.55],j:.005});
    }
    else if(A==='scarf'){
      const wool=L.scarfColor||'#c87558',cream='#f4e4c5';
      const rib=(x,y,z)=>Math.cos(Math.atan2(z,x)*32)>.72?shade(wool,-13):wool;
      bx.add(new THREE.TorusGeometry(.304,.101,12,64),rib,
        {p:[0,1.075,0],r:[Math.PI/2,0,0],s:[1,.94,.72],j:.018,ao:1});
      bx.add(new THREE.TorusGeometry(.315,.101,12,64),rib,
        {p:[0,.958,.026],r:[Math.PI/2,0,.08],s:[1,1,.77],j:.018,ao:1});
      const x=.167,z=.388,tailY=.77;
      bx.add(SPH(.23,24,16),(px)=>Math.cos((px-x)*151)>.66?shade(wool,-12):wool,
        {p:[x,tailY,z],s:[.55,1.08,.24],r:[0,0,.14],j:.016});
      bx.add(SPH(.129,18,10),cream,{p:[x+.02,.604,z+.032],s:[.85,.27,.24],r:[0,0,.14],j:.01});
      for(let i=0;i<5;i++){
        bx.add(SPH(.026,10,8),wool,{p:[x-.070+i*.044,.56-.006*(i%2),z+.02],s:[.86,1.65,.8],r:[0,0,.14],j:.012});
      }
    }
    else if(A==='backpack'){
      const canvas='#bc6749',trim='#935237',sage='#909965';
      bx.add(SPH(.37,22,16),canvas,{p:[0,.63,-.5],s:[.9,1.06,.56],j:.025,ao:1})
        .add(SPH(.28,20,14),'#cb7656',{p:[0,.86,-.61],s:[1.05,.59,.42],r:[-.24,0,0],j:.02})
        .add(SPH(.078,14,10),'#f3d49e',{p:[0,.76,-.715],s:[1,.85,.44],j:.012})
        .add(SPH(.22,20,12),trim,{p:[0,.49,-.666],s:[1,.69,.43],j:.02})
        .add(SPH(.20,20,12),'#ca7455',{p:[0,.49,-.69],s:[1,.65,.42],j:.02})
        .add(CYL(.014,.017,.085,8),sage,{p:[0,.467,-.776],j:0});
      for(const side of [-1,1]){
        bx.add(SPH(.059,12,8),sage,{p:[side*.044,.523,-.77],s:[1.12,.56,.4],r:[0,0,side*.55],j:0});
        const path=new THREE.CatmullRomCurve3([
          [side*.19,.84,-.50],[side*.235,1.06,-.28],[side*.255,1.06,.12],
          [side*.27,.88,.33],[side*.34,.53,.25],[side*.32,.4,-.135],
          [side*.24,.47,-.48]
        ].map(([x,y,z])=>new THREE.Vector3(x,y,z)));
        bx.add(new THREE.TubeGeometry(path,18,.039,8,false),'#a96c3d',{j:.02});
      }
    }
    else if(A==='badge'){const rc=['#c08a5a','#c0c8d0','#ffd84a','#7af0ff'][Math.min(3,(S.story||{}).rank||0)];bx.add(CYL(.1,.1,.04,12),rc,{p:[.2,.88,.38],r:[Math.PI/2,0,0]});bx.add(SPH(.04,6,4),'#ffffff',{p:[.2,.88,.41],j:0});}
    else if(A==='arcCape'){bx.add(BOX(1.0,1.2,.05),'#2a7a8a',{p:[0,.48,-.46],r:[.18,0,0]});[.2,.55,.9].forEach(y=>bx.add(BOX(.9,.05,.06),'#ffd84a',{p:[0,y,-.43-(1.1-y)*.18],r:[.18,0,0]}));}
    else if(A==='sandScarf'){bx.add(new THREE.TorusGeometry(.3,.1,8,18),'#e8a050',{p:[0,1.05,0],r:[Math.PI/2,0,0]});bx.add(BOX(.5,.14,.06),'#e8a050',{p:[-.3,1.0,-.35],r:[0,.5,-.4]});}
    else if(A==='pearlNeck'){for(let i=0;i<12;i++){const a=i/12*6.28;bx.add(SPH(.045,6,4),'#f8f8f4',{p:[Math.cos(a)*.3,1.02-Math.max(0,Math.sin(a))*.06,Math.sin(a)*.3],j:0});}}
    else if(A==='feltMothBrooch'){
      const x=.204,y=.843,z=.410;
      const cream='#edddc0',tan='#b99368',brown='#936544',brass='#a98553';
      bx.add(CAP(.007,.105),brass,{p:[x,y,z-.011],r:[0,0,Math.PI/2],j:.010});
      for(const side of [-1,1]){
        const wx=x+side*.044,wy=y-.014;
        bx.add(SPH(.056,20,14),cream,{p:[wx,wy,z],s:[.68,1.10,.30],r:[0,0,side*.63],j:.030});
        bx.add(SPH(.010,12,8),brown,{p:[wx+side*.006,wy-.009,z+.016],s:[1,1,.29],j:.015});
        const antenna=new THREE.CatmullRomCurve3([
          [x+side*.009,y+.038,z+.016],[x+side*.021,y+.055,z+.018],
          [x+side*.039,y+.065,z+.015]
        ].map(p=>new THREE.Vector3(...p)));
        bx.add(new THREE.TubeGeometry(antenna,12,.0035,7,false),tan,{j:.013});
        bx.add(SPH(.014,12,8),tan,{p:[x+side*.034,y+.063,z+.015],
          s:[1,.33,.38],r:[0,0,side*.48],j:.018});
      }
      bx.add(SPH(.033,16,12),tan,{p:[x,y-.016,z+.012],s:[.53,1.44,.63],j:.035});
      bx.add(SPH(.023,14,10),tan,{p:[x,y+.027,z+.017],s:[.91,1,.75],j:.035});
    }
    else if(A==='shellWhistle'){
      const colors={mint:'#b6c69e',apricot:'#e9ad7f',lavender:'#c7adc8'};
      const ceramic=colors[L.shellWhistleColor]||colors.mint,cord='#e9d5af',z=.454;
      const tube=(points,r,color,closed=false)=>bx.add(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),closed),
        points.length*4,r,8,closed),color,{j:.008});
      tube([[0,1.019,-.244],[-.212,.983,-.18],[-.245,.905,.075],[-.176,.821,.34],
        [0,.762,z],[.176,.821,.34],[.245,.905,.075],[.212,.983,-.18]],.009,cord,true);
      bx.add(new THREE.TorusGeometry(.019,.007,8,20),ceramic,{p:[0,.731,z],j:.008});
      bx.add(SPH(.013,12,8),cord,{p:[0,.753,z+.007],s:[1,.77,.75],j:.007});
      const shell=new THREE.Shape();
      shell.moveTo(-.022,-.096);
      shell.quadraticCurveTo(-.036,-.096,-.034,-.064);
      shell.bezierCurveTo(-.058,-.058,-.070,-.047,-.075,-.036);
      shell.bezierCurveTo(-.111,-.015,-.107,.024,-.078,.035);
      shell.bezierCurveTo(-.069,.069,-.043,.077,-.022,.073);
      shell.quadraticCurveTo(0,.088,.022,.073);
      shell.bezierCurveTo(.043,.077,.069,.069,.078,.035);
      shell.bezierCurveTo(.107,.024,.111,-.015,.075,-.036);
      shell.bezierCurveTo(.070,-.047,.058,-.058,.034,-.064);
      shell.quadraticCurveTo(.036,-.096,.022,-.096);
      shell.closePath();
      const y=.644;
      bx.add(new THREE.ExtrudeGeometry(shell,{depth:.020,bevelEnabled:true,
        bevelSize:.008,bevelThickness:.008,bevelSegments:3,curveSegments:10}),ceramic,{p:[0,y,z],j:.012});
      for(const side of [-1,0,1]){
        tube([[side*.016,y-.049,z+.026],[side*.032,y-.012,z+.027],
          [side*.053,y+(side===0?.050:.029),z+.025]],.0045,ceramic);
      }
      bx.add(CAP(.004,.024),shade(ceramic,-43),{p:[0,y-.085,z+.028],r:[0,0,Math.PI/2],j:0});
    }
    else if(A==='walnutBeltPouch'){
      const leather='#855034',flap='#995d3a',thread='#f0dbb7';
      const x=.29,y=.29,z=.425;
      const tube=(points,r,color)=>bx.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        points.map(([dx,dy,dz])=>new THREE.Vector3(x+dx,y+dy,z+dz))),
        points.length*4,r,7,false),color,{j:.015});
      for(const side of [-1,1]){
        bx.add(SPH(1,24,16),leather,{p:[x+side*.060,y-.023,z],
          s:[.106,.120,.083],r:[0,0,-side*.12],j:.029});
        bx.add(SPH(1,24,16),flap,{p:[x+side*.054,y+.058,z+.013],
          s:[.119,.090,.082],r:[0,0,side*.16],j:.025});
        const loopX=side*.061;
        tube([[loopX,-.035,-.083],[loopX,.004,-.112],[loopX,.077,-.112],
          [loopX,.103,-.083],[loopX,.077,-.068]],.015,leather);
        tube([[side*.006,.025,.092],[side*.070,.020,.089],
          [side*.130,.044,.070],[side*.160,.061,.041]],.009,leather);
        for(let i=0;i<7;i++){
          const t=(i+.5)/7;
          bx.add(CAP(.0027,.010),thread,{p:[x+side*t*.145,y+.021+.026*t*t,
            z+.092-.042*t*t],r:[0,0,Math.PI/2+side*t*.39],j:.006});
        }
      }
      tube([[0,.039,.106],[0,.017,.116],[0,-.019,.117],[0,-.046,.103]],.015,leather);
      bx.add(CAP(.012,.066),thread,{p:[x,y-.023,z+.111],r:[0,0,Math.PI/2],j:.009});
      for(const side of [-1,1]){
        bx.add(SPH(.015,12,8),thread,{p:[x+side*.037,y-.023,z+.111],j:.008});
      }
    }
    else if(A==='kingfisherBrooch'){
      const colors={teal:'#257f80',navy:'#294674',plum:'#774c69'};
      const enamel=colors[L.kingfisherColor]||colors.teal,orange='#ce743c';
      const x=.205,y=.74,z=.415;
      const feather=new THREE.Shape();
      feather.moveTo(-.055,-.150);
      feather.bezierCurveTo(-.066,-.119,-.090,-.101,-.085,-.065);
      feather.lineTo(-.078,-.075);
      feather.bezierCurveTo(-.094,-.042,-.086,.003,-.068,.022);
      feather.lineTo(-.063,.003);
      feather.bezierCurveTo(-.073,.048,-.040,.106,-.012,.119);
      feather.lineTo(-.014,.092);
      feather.bezierCurveTo(.010,.133,.047,.161,.088,.164);
      feather.quadraticCurveTo(.103,.165,.092,.124);
      feather.bezierCurveTo(.084,.097,.095,.061,.049,.043);
      feather.lineTo(.082,.062);
      feather.bezierCurveTo(.078,.029,.058,-.004,.024,-.021);
      feather.lineTo(.060,-.008);
      feather.bezierCurveTo(.051,-.041,.025,-.062,.003,-.075);
      feather.lineTo(.029,-.064);
      feather.bezierCurveTo(.019,-.096,-.025,-.109,-.055,-.150);
      feather.closePath();
      const accent=new THREE.Color(orange),base=new THREE.Color(enamel);
      bx.add(new THREE.ExtrudeGeometry(feather,{depth:.011,bevelEnabled:true,
        bevelSize:.005,bevelThickness:.004,bevelSegments:3,curveSegments:12}),
        (px,py)=>base.clone().lerp(accent,
          clamp((y-.046-py)/.041,0,1)*clamp((x-.032-px)/.019,0,1)).getHex(),
        {p:[x,y,z],j:.018});
      const ridge=(points,r,color)=>bx.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        points.map(([dx,dy])=>new THREE.Vector3(x+dx,y+dy,z+.017))),18,r,7,false),color,{j:.008});
      ridge([[-.047,-.165],[-.055,-.131],[-.042,-.076],[-.019,-.010],[.018,.058],[.065,.125]],.0055,enamel);
      for(const [dx,dy,tipX,tipY] of [[-.036,-.057,.011,-.035],[-.021,-.020,.043,.021],
        [-.002,.020,.065,.064],[.019,.059,.071,.108],[-.022,-.016,-.066,.014],
        [-.002,.020,-.045,.070],[.020,.062,.001,.109]]){
        ridge([[dx,dy],[(dx+tipX)/2,(dy+tipY)/2-.005],[tipX,tipY]],.0016,enamel);
      }
      bx.add(CYL(.020,.020,.009,16),'#a98152',
        {p:[x-.015,y+.014,z-.007],r:[Math.PI/2,0,0],j:.008});
    }
    else if(A==='dandelionPendant'){
      const cord='#d9bd98',brass='#b38a51';
      const tube=(points,r,color,closed=false)=>bx.add(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),closed),
        closed?48:12,r,7,closed),color,{j:.008});
      tube([[0,1.019,-.244],[-.212,.983,-.18],[-.245,.905,.075],
        [-.176,.821,.34],[0,.747,.442],[.176,.821,.34],
        [.245,.905,.075],[.212,.983,-.18]],.009,cord,true);
      const y=.614,z=.465;
      bx.add(new THREE.TorusGeometry(.015,.005,8,20),brass,{p:[0,y+.113,z],j:.006})
        .add(CYL(.022,.022,.009,20),brass,{p:[0,y+.098,z],j:.007})
        .add(CYL(.029,.022,.039,22),'#ca9e6b',{p:[0,y+.076,z],j:.027});
      const profile=[[0,-.062],[.028,-.059],[.048,-.043],[.059,-.023],
        [.063,0],[.059,.024],[.045,.044],[.027,.054],[.025,.062],
        [.026,.068],[.034,.069],[.034,.075],[.023,.076],[.021,.067]];
      const glass=new THREE.Mesh(new THREE.LatheGeometry(
        profile.map(p=>new THREE.Vector2(...p)),40),
        new THREE.MeshPhongMaterial({color:'#fff2d9',transparent:true,opacity:.29,
          shininess:95,depthWrite:false,side:THREE.DoubleSide}));
      glass.position.set(0,y,z);
      body.add(glass);
      const tuftY=y+.005;
      tube([[-.010,y-.039,z],[-.004,y-.016,z],[0,tuftY,z]],.0018,'#d7b37b');
      bx.add(SPH(1,12,8),'#9c7140',{p:[-.013,y-.041,z],s:[.004,.010,.004],
        r:[0,0,-.26],j:.010});
      for(let i=0;i<16;i++){
        const a=i*2*Math.PI/16,r=i%2?.034:.040;
        const x=Math.cos(a)*r,dz=Math.sin(a)*r;
        tube([[0,tuftY,z],[x*.46,tuftY+.012,z+dz*.46],
          [x,tuftY+.019+(i%3)*.004,z+dz]],.0013,'#fff1ca');
      }
    }
    else if(A==='rainPendant'){
      const cord='#d8bc96',brass='#bc944f';
      const necklace=[
        [0,1.019,-.244],[-.212,.983,-.18],[-.245,.905,.075],
        [-.176,.821,.34],[0,.748,.434],[.176,.821,.34],
        [.245,.905,.075],[.212,.983,-.18]
      ].map(p=>new THREE.Vector3(...p));
      bx.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(necklace,true),48,.009,8,true),cord,{j:.007});
      bx.add(new THREE.TorusGeometry(.016,.005,8,16),brass,{p:[0,.728,.441],j:.005});
      const glassProfile=[[0,-.076],[.026,-.068],[.042,-.045],[.046,-.02],
        [.037,.013],[.020,.043],[.008,.066],[0,.070]];
      const drop=new THREE.Mesh(new THREE.LatheGeometry(glassProfile.map(p=>new THREE.Vector2(...p)),32),
        new THREE.MeshPhongMaterial({color:'#91c6d2',transparent:true,opacity:.83,shininess:38,depthWrite:false}));
      drop.position.set(0,.650,.453);
      drop.scale.z=.52;
      body.add(drop);
    }
    else if(A==='bluebellCrossbody'){
      const linen='#8585ac',sage='#858f68',thread='#e8d9bc',brass='#af8a50';
      const x=.303,y=.303,z=.404;
      const strap=[[.479,.379,.394],[.466,.447,.091],[.313,.646,-.31],
        [-.266,.976,-.24],[-.29,1.025,.075],[-.176,.854,.341],
        [.018,.630,.440],[.147,.379,.402]];
      bx.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        strap.map(p=>new THREE.Vector3(...p))),48,.022,8,false),sage,{j:.020});
      const flower=new THREE.Shape();
      flower.moveTo(-.101,.138);flower.quadraticCurveTo(0,.177,.101,.138);
      flower.bezierCurveTo(.114,.095,.117,-.015,.165,-.073);
      flower.quadraticCurveTo(.174,-.113,.093,-.102);
      flower.quadraticCurveTo(.062,-.164,0,-.123);
      flower.quadraticCurveTo(-.062,-.164,-.093,-.102);
      flower.quadraticCurveTo(-.174,-.113,-.165,-.073);
      flower.bezierCurveTo(-.117,-.015,-.114,.095,-.101,.138);flower.closePath();
      bx.add(new THREE.ExtrudeGeometry(flower,{depth:.090,bevelEnabled:true,
        bevelSize:.013,bevelThickness:.010,bevelSegments:3,curveSegments:12}),
        linen,{p:[x,y,z],j:.023});
      for(const side of [-1,1]){
        bx.add(new THREE.TorusGeometry(.022,.0048,8,20),brass,{p:[x+side*.145,y+.103,z+.035],
          r:[0,side*.16,0],s:[.82,1.18,1],j:.009});
        bx.add(SPH(1,16,10),sage,{p:[x+side*.064,y+.118,z+.097],
          s:[.071,.023,.012],r:[0,0,side*-.25],j:.016});
        for(let i=0;i<9;i++){
          const t=i/8;
          bx.add(CAP(.0024,.009),thread,{p:[x+side*(.042+.053*t*t),y+.096-.197*t,z+.101],
            r:[0,0,side*.35*t],j:.005});
        }
        for(let i=0;i<6;i++){
          const t=i/5;
          bx.add(CAP(.0023,.007),thread,{p:[x+side*(.009+.083*t),
            y-.122-.021*Math.sin(Math.PI*t),z+.099],r:[0,0,Math.PI/2-side*.40*Math.cos(Math.PI*t)],j:.005});
        }
      }
      bx.add(SPH(1,16,10),sage,{p:[x,y+.108,z+.098],
        s:[.041,.055,.014],j:.016});
      bx.add(CAP(.006,.150),'#62684e',{p:[x,y+.153,z+.045],
        r:[0,0,Math.PI/2],j:.008});
      bx.add(CAP(.006,.021),brass,{p:[x+.060,y+.153,z+.055],
        r:[0,0,.79],j:.008});
      bx.add(new THREE.TorusGeometry(.024,.004,8,20),brass,
        {p:[.060,.586,.443],s:[.82,1.19,1],j:.008});
    }
    else if(A==='rainPouch'){
      const [fabric]=RAIN_SET_COLORS[L.rainSetColor]||RAIN_SET_COLORS.yellow;
      const cream='#f2e1bb',brass='#b38a56';
      const strap=[[-.30,.99,.08],[-.22,.87,.34],[.03,.67,.44],[.30,.46,.42],
        [.45,.42,.02],[.30,.66,-.35],[-.21,.88,-.27],[-.30,.99,.08]];
      bx.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        strap.map(p=>new THREE.Vector3(...p))),32,.022,8,false),cream,{j:.012});
      const pouch=new THREE.Shape();
      pouch.moveTo(-.093,.17);
      pouch.lineTo(-.072,-.155);
      pouch.quadraticCurveTo(-.067,-.192,0,-.192);
      pouch.quadraticCurveTo(.067,-.192,.072,-.155);
      pouch.lineTo(.093,.17);
      pouch.closePath();
      const panel=(shape,depth)=>new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,
        bevelSize:.012,bevelThickness:.009,bevelSegments:3,curveSegments:12});
      const x=.29,y=.28,z=.43;
      bx.add(panel(pouch,.072),fabric,{p:[x,y,z],j:.014});
      const flap=new THREE.Shape();
      flap.moveTo(-.092,.168);
      flap.lineTo(.092,.168);
      flap.lineTo(.088,.102);
      flap.quadraticCurveTo(.080,.052,0,.050);
      flap.quadraticCurveTo(-.080,.052,-.088,.102);
      flap.closePath();
      bx.add(panel(flap,.012),cream,{p:[x,y,z+.078],j:.010});
      bx.add(new THREE.TorusGeometry(.027,.005,8,20),brass,
        {p:[.131,.59,.45],s:[.82,1.15,1],j:.005});
      const drop=new THREE.Shape();
      drop.moveTo(0,.012);
      drop.quadraticCurveTo(.006,.005,.007,-.003);
      drop.quadraticCurveTo(.007,-.013,0,-.013);
      drop.quadraticCurveTo(-.007,-.013,-.007,-.003);
      drop.quadraticCurveTo(-.006,.005,0,.012);
      for(const [dx,dy] of [[-.025,.114],[0,.126],[.025,.114]]){
        bx.add(new THREE.ShapeGeometry(drop),'#fff0ce',
          {p:[x+dx,y+dy,z+.101],j:.003});
      }
    }
    else if(A==='squirrelMailBag'){
      const blue=L.squirrelMailBagColor==='light'?'#799db6':'#576e7f';
      const flap='#80523a',thread='#e7cda5',brass='#b58d54',x=.333,y=.317,z=.333;
      const tube=(points,r,color,closed=false)=>bx.add(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),closed),
        points.length*3,r,7,closed),color,{j:.010});
      const strap=[[.543,.370,.36],[.445,.524,.002],[.16,.732,-.35],
        [-.28,.983,-.235],[-.276,1.046,.073],[-.153,.835,.348],
        [-.002,.654,.438],[.126,.371,.376]];
      tube(strap,.025,blue);
      const round=new THREE.Shape();
      round.moveTo(-.177,-.136);round.lineTo(.177,-.136);
      round.quadraticCurveTo(.207,-.136,.207,-.105);
      round.lineTo(.207,.105);round.quadraticCurveTo(.207,.136,.177,.136);
      round.lineTo(-.177,.136);round.quadraticCurveTo(-.207,.136,-.207,.105);
      round.lineTo(-.207,-.105);round.quadraticCurveTo(-.207,-.136,-.177,-.136);
      const panel=(shape,depth)=>new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,
        bevelSize:.008,bevelThickness:.007,bevelSegments:3,curveSegments:10});
      bx.add(panel(round,.082),blue,{p:[x,y,z],j:.017});
      for(const side of [-1,1]){
        tube([[x+side*.187,y-.116,z+.087],[x+side*.073,y-.019,z+.092]],.0035,shade(blue,-13));
        bx.add(new THREE.TorusGeometry(.015,.004,8,18),brass,
          {p:[x+side*.207,y+.064,z+.037],r:[0,.35*side,0],j:.007});
      }
      const envelope=new THREE.Shape();
      envelope.moveTo(-.195,.122);envelope.lineTo(.195,.122);
      envelope.quadraticCurveTo(.209,.122,.204,.103);
      envelope.lineTo(.201,.030);envelope.quadraticCurveTo(.199,.016,.180,.006);
      envelope.lineTo(.020,-.060);envelope.quadraticCurveTo(0,-.069,-.020,-.060);
      envelope.lineTo(-.180,.006);envelope.quadraticCurveTo(-.199,.016,-.201,.030);
      envelope.lineTo(-.204,.103);envelope.quadraticCurveTo(-.209,.122,-.195,.122);
      bx.add(panel(envelope,.012),flap,{p:[x,y,z+.084],j:.015});
      const edge=envelope.getSpacedPoints(43);
      for(let i=1;i<edge.length;i++){
        const a=edge[i-1],b=edge[i];
        bx.add(CAP(.0017,.008),thread,{p:[x+.94*(a.x+b.x)/2,y+.90*(a.y+b.y)/2,z+.097],
          r:[0,0,Math.atan2(b.y-a.y,b.x-a.x)-Math.PI/2],j:0});
      }
      bx.add(CAP(.022,.044),blue,{p:[x,y-.055,z+.105],s:[1,1,.34],j:.010});
      bx.add(SPH(.012,12,8),brass,{p:[x,y-.080,z+.114],s:[1,1,.43],j:.007});
      const sx=x+.125,sy=y+.070,sz=z+.102;
      const stamp=[[sx-.031,sy-.027,sz],[sx+.031,sy-.027,sz],
        [sx+.031,sy+.027,sz],[sx-.031,sy+.027,sz]];
      for(let i=0;i<stamp.length;i++){
        const a=stamp[i],b=stamp[(i+1)%stamp.length];
        for(let j=0;j<6;j++){
          const t=j/6;
          bx.add(SPH(.004,8,6),thread,{p:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,sz],j:0});
        }
      }
      bx.add(SPH(.012,12,8),thread,{p:[sx-.008,sy-.007,sz],s:[.92,1.2,.30],r:[0,0,-.4],j:.005});
      bx.add(SPH(.008,12,8),thread,{p:[sx-.015,sy+.004,sz],s:[1,1,.42],j:.004});
      bx.add(SPH(.005,10,7),thread,{p:[sx-.014,sy+.012,sz],s:[.6,1.3,.4],j:.004});
      tube([[sx-.004,sy-.015,sz],[sx+.013,sy-.004,sz],[sx+.016,sy+.012,sz],
        [sx+.006,sy+.016,sz],[sx+.005,sy+.010,sz]],.0045,thread);
    }
    else if(A==='peachBag'){
      const peach='#e2a17b',thread='#eed1aa',strap='#d7bc94',brass='#be9460';
      const cx=.384,cy=.276,cz=.344;
      const ribbon=[
        [.546,.318,.325],[.453,.47,.03],[.169,.70,-.352],[-.272,.98,-.24],
        [-.269,1.037,.07],[-.145,.81,.358],[.02,.61,.444],[.213,.348,.352]
      ].map(p=>new THREE.Vector3(...p));
      const path=new THREE.CatmullRomCurve3(ribbon);
      bx.add(new THREE.TubeGeometry(path,44,.025,10,false),strap,{j:.012});
      const body=SPH(1,48,32),pos=body.attributes.position;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        const notch=Math.exp(-48*x*x)*Math.max(0,y)**2;
        const groove=Math.exp(-85*x*x)*Math.max(0,z);
        pos.setXYZ(i,.186*x*(.94+.14*y),.182*y-.023*notch,.088*z-.009*groove);
      }
      const surface=(x,y)=>{
        const globeX=x/(.186*(.94+.14*y));
        const globeZ=Math.sqrt(Math.max(0,1-globeX*globeX-y*y));
        return new THREE.Vector3(cx+x,cy+.182*y-.023*Math.exp(-48*globeX*globeX)*Math.max(0,y)**2,
          cz+.088*globeZ-.009*Math.exp(-85*globeX*globeX)*globeZ+.002);
      };
      bx.add(smoothN(body),peach,{p:[cx,cy,cz],j:.013});
      for(const slope of [-1,1]){
        for(const offset of [-.54,-.27,0,.27,.54]){
          for(let i=0;i<20;i++){
            const y=-.8+i*.08,next=y+.042;
            const x=.16*(slope*y+offset),end=.16*(slope*next+offset);
            if((x/.16)**2+y*y>.83||(end/.16)**2+next*next>.83)continue;
            bx.add(new THREE.TubeGeometry(new THREE.LineCurve3(surface(x,y),surface(end,next)),
              1,.0016,5,false),thread,{j:0});
          }
        }
      }
      const zipper=[];
      for(let i=0;i<=20;i++){
        const a=i*Math.PI/20,x=.169*Math.cos(a);
        const y=.91*Math.sin(a);
        zipper.push(new THREE.Vector3(cx+x,cy+.182*y-.022*Math.exp(-48*(x/.186)**2)*y*y+.014,cz+.048));
      }
      bx.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(zipper),28,.008,7,false),brass,{j:.009});
      const anchor=zipper[7];
      bx.add(new THREE.TorusGeometry(.014,.004,8,16),brass,{p:anchor.toArray(),j:.006})
        .add(SPH(.047,16,10),'#89946b',{p:[anchor.x+.028,anchor.y-.038,anchor.z+.014],
          s:[.46,1,.23],r:[0,0,.55],j:.010});
    }
    else if(A==='cloudBag'){
      const blue='#88a4ba',edge='#7895ad',thread='#e8d7bc';
      const shape=new THREE.Shape();
      shape.moveTo(-.19,-.074);
      shape.bezierCurveTo(-.263,-.05,-.258,.068,-.175,.085);
      shape.bezierCurveTo(-.182,.152,-.113,.188,-.051,.158);
      shape.bezierCurveTo(-.025,.245,.099,.246,.125,.15);
      shape.bezierCurveTo(.213,.161,.261,.085,.218,.024);
      shape.bezierCurveTo(.254,-.061,.162,-.122,.087,-.094);
      shape.quadraticCurveTo(.015,-.143,-.062,-.097);
      shape.quadraticCurveTo(-.131,-.128,-.19,-.074);
      shape.closePath();
      const cloth=new THREE.ExtrudeGeometry(shape,{depth:.087,bevelEnabled:true,
        bevelSize:.019,bevelThickness:.019,bevelSegments:3,curveSegments:10});
      const flap=new THREE.ExtrudeGeometry(shape,{depth:.013,bevelEnabled:true,
        bevelSize:.013,bevelThickness:.008,bevelSegments:2,curveSegments:10});
      const bag=new Geo();
      bag.add(cloth,edge,{j:.016}).add(flap,blue,{p:[0,.063,.102],s:[.90,.60,1],j:.015});
      const moon=new THREE.Shape();
      moon.moveTo(.022,.037);
      moon.bezierCurveTo(-.035,.055,-.060,-.004,-.03,-.036);
      moon.bezierCurveTo(-.005,-.06,.037,-.038,.046,-.016);
      moon.bezierCurveTo(.006,-.035,-.018,.007,.022,.037);
      moon.closePath();
      bag.add(new THREE.ExtrudeGeometry(moon,{depth:.005,bevelEnabled:true,bevelSize:.002,
        bevelThickness:.002,bevelSegments:1}),cream,{p:[.018,.084,.129],j:.009});
      for(const slope of [-1,1]){
        for(const intercept of [-.105,-.035,.035,.105]){
          for(let i=-7;i<=7;i++){
            const x=i*.023,y=slope*x*.72+intercept;
            if(Math.abs(x)<.168&&y>-.080&&y<.122&&Math.abs(y-.084)+Math.abs(x-.018)>.084){
              bag.add(CAP(.0018,.011),thread,{p:[x,y,y<0?.092:.127],r:[0,0,-slope*.95],j:0});
            }
          }
        }
      }
      const mesh=bag.build();
      mesh.rotateZ(-.12).rotateY(.36).translate(.375,.205,.282);
      const {position,normal,color}=mesh.attributes;
      for(let i=0;i<position.count;i++){
        bx.P.push(position.getX(i),position.getY(i),position.getZ(i));
        bx.N.push(normal.getX(i),normal.getY(i),normal.getZ(i));
        bx.C.push(color.getX(i),color.getY(i),color.getZ(i));
      }
      const path=new THREE.CatmullRomCurve3([
        [.50,.32,.25],[.39,.55,.20],[.27,.85,.11],[.18,1.047,-.016],
        [.23,.84,-.24],[.33,.52,-.30],[.41,.29,.175]
      ].map(p=>new THREE.Vector3(...p)));
      bx.add(new THREE.TubeGeometry(path,35,.029,9,false),blue,{j:.016});
    }
    else if(A==='sproutGardenBelt'){
      const leather='#945736',dark='#74432d',brass='#b88d52',thread='#e9c99b';
      const strap=[[.383,.478],[.401,.478],[.401,.534],[.383,.534],[.383,.478]]
        .map(p=>new THREE.Vector2(...p));
      bx.add(new THREE.LatheGeometry(strap,48),leather,{s:[1,1,.92],j:.016});
      const tube=(points,r,color,closed=false)=>bx.add(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),closed),
        points.length*4,r,8,closed),color,{j:.009});
      const buckle=[[.075,.483,.373],[.139,.483,.367],[.145,.491,.367],
        [.145,.524,.367],[.137,.532,.368],[.075,.532,.373],[.068,.525,.373],[.068,.490,.373]];
      tube(buckle,.006,brass,true);
      bx.add(CAP(.003,.035),brass,{p:[.087,.508,.379],r:[0,0,Math.PI/2],j:.006});
      const x=-.171,y=.278,z=.361;
      const pouch=new THREE.Shape();
      pouch.moveTo(-.117,.092);pouch.lineTo(.117,.092);
      pouch.lineTo(.108,-.021);
      pouch.quadraticCurveTo(.102,-.105,.030,-.111);
      pouch.quadraticCurveTo(0,-.114,-.030,-.111);
      pouch.quadraticCurveTo(-.102,-.105,-.108,-.021);
      pouch.closePath();
      const panel=(depth)=>new THREE.ExtrudeGeometry(pouch,{depth,bevelEnabled:true,
        bevelSize:.007,bevelThickness:.005,bevelSegments:3,curveSegments:10});
      bx.add(panel(.012),dark,{p:[x,y+.012,z],j:.019});
      bx.add(panel(.017),leather,{p:[x,y-.010,z+.053],s:[1,.87,1],j:.019});
      tube([[x-.111,y+.066,z+.056],[x,y+.055,z+.078],[x+.111,y+.066,z+.056]],.007,leather);
      for(const side of [-1,1]){
        const u=x+side*.094;
        bx.add(CAP(.014,.101),leather,{p:[u,.430,z+.006],j:.014});
        bx.add(SPH(.013,12,8),brass,{p:[u,.371,z+.033],s:[1,1,.46],j:.006});
      }
      const outline=pouch.getSpacedPoints(38);
      for(let i=1;i<outline.length;i++){
        const a=outline[i-1],b=outline[i];
        bx.add(CAP(.0018,.008),thread,{p:[x+.91*(a.x+b.x)/2,y-.010+.80*(a.y+b.y)/2,z+.073],
          r:[0,0,Math.atan2(b.y-a.y,b.x-a.x)-Math.PI/2],j:0});
      }
      const front=z+.075;
      tube([[x,y-.049,front],[x+.001,y-.029,front],[x+.002,y-.013,front]],.003,thread);
      for(const side of [-1,1]){
        bx.add(SPH(.022,12,8),thread,{p:[x+side*.017,y-.012,front],s:[.38,1,.23],
          r:[0,0,-side*.85],j:.006});
      }
    }
    else if(A==='whalePouch'){
      const blue='#596f7e',ivory='#e9d7b7',x=.175,y=.318,z=.405;
      const whale=new THREE.Shape();
      whale.moveTo(-.202,-.028);
      whale.bezierCurveTo(-.21,.097,-.14,.158,-.018,.151);
      whale.bezierCurveTo(.083,.148,.116,.072,.132,.025);
      whale.bezierCurveTo(.154,-.001,.173,.058,.166,.081);
      whale.bezierCurveTo(.177,.113,.212,.091,.226,.064);
      whale.bezierCurveTo(.263,.088,.288,.077,.286,.048);
      whale.bezierCurveTo(.279,.018,.242,.006,.219,-.002);
      whale.bezierCurveTo(.187,-.101,.051,-.122,-.083,-.111);
      whale.bezierCurveTo(-.164,-.103,-.199,-.072,-.202,-.028);
      whale.closePath();
      const fabric=new THREE.ExtrudeGeometry(whale,{depth:.061,bevelEnabled:true,
        bevelSize:.012,bevelThickness:.010,bevelSegments:3,curveSegments:12});
      bx.add(fabric,blue,{p:[x,y,z],s:[.83,.83,1],j:.019});
      const belly=new THREE.Shape();
      belly.moveTo(-.184,-.036);
      belly.bezierCurveTo(-.120,-.009,.015,-.076,.093,-.090);
      belly.bezierCurveTo(.015,-.120,-.143,-.113,-.184,-.036);
      belly.closePath();
      bx.add(new THREE.ExtrudeGeometry(belly,{depth:.006,bevelEnabled:true,
        bevelSize:.004,bevelThickness:.002,bevelSegments:2}),ivory,
        {p:[x,y,z+.063],s:[.83,.83,1],j:.014});
      const tube=(points,r,color)=>bx.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        points.map(([u,v,w])=>new THREE.Vector3(x+.83*u,y+.83*v,z+w))),18,r,7,false),color,{j:.009});
      tube([[-.143,.018,.076],[-.120,.005,.077],[-.099,.005,.077],[-.079,.019,.076]],.0045,ivory);
      tube([[-.168,.072,.043],[-.119,.126,.043],[-.054,.148,.043],[.014,.141,.043],[.069,.106,.043]],.006,'#364653');
      bx.add(SPH(.024,12,8),blue,{p:[x+.048,y+.109,z+.054],s:[.57,1.2,.44],r:[0,0,.6],j:.014});
      for(const u of [-.102,.045]){
        tube([[u,-.045,.001],[u,-.022,-.022],[u,.069,-.022],[u,.083,.001]],.014,blue);
      }
      const edge=whale.getSpacedPoints(51);
      for(let i=1;i<edge.length;i++){
        const p=edge[i-1],q=edge[i];
        bx.add(CAP(.0028,.009),ivory,{p:[x+.787*(p.x+q.x)*.5,y+.787*(p.y+q.y)*.5,z+.067],
          r:[0,0,Math.atan2(q.y-p.y,q.x-p.x)-Math.PI/2],j:0});
      }
    }
    else if(A==='snailBagCharm'){
      const colors={honey:'#c99446',sage:'#959b66',blue:'#82a5bf',
        lavender:'#af89a4',coral:'#d88c80',brick:'#a85748'};
      const shell=colors[L.snailCharmColor]||colors.honey;
      const oat='#e8d2ae',olive='#81784b',flap='#c09a60',brass='#b38b4e';
      const x=.303,y=.386,z=.410;
      const tube=(points,r,color)=>bx.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        points.map(([u,v,w])=>new THREE.Vector3(x+u,y+v,z+w))),points.length*3,r,7,false),color,{j:.011});
      bx.add(SPH(.094,22,14),oat,{p:[x,y-.047,z],s:[1.14,.32,.51],j:.015});
      bx.add(SPH(.056,18,12),oat,{p:[x-.063,y+.003,z+.004],s:[.78,1.17,.73],r:[0,0,.31],j:.015});
      for(const side of [-1,1]){
        const dx=-.066+side*.023;
        tube([[dx,.039,0],[dx+side*.007,.055,.002],[dx+side*.011,.072,.003]],.008,oat);
        bx.add(SPH(.011,12,8),oat,{p:[x+dx+side*.011,y+.072,z+.003],j:.011});
        bx.add(SPH(.004,10,7),'#594435',{p:[x+dx,y+.018,z+.040],s:[.8,1,.43],j:0});
      }
      bx.add(SPH(.066,28,18),shell,{p:[x+.020,y+.014,z],s:[1,1,.76],j:.019});
      const spiral=[];
      for(let i=0;i<=38;i++){
        const t=i/38,a=t*Math.PI*3.45+.15,r=.005+.053*t;
        spiral.push([.020+r*Math.cos(a),.014+r*Math.sin(a),
          .050*Math.sqrt(1-(r/.066)**2)+.001]);
      }
      tube(spiral,.003,shade(shell,-15));
      tube([[.054,-.024,.028],[.047,.024,.045],[.026,.067,.031],[.010,.078,0],
        [-.008,.067,-.030],[-.019,.025,-.044]],.008,olive);
      bx.add(SPH(.032,18,12),flap,{p:[x+.027,y+.067,z+.026],
        s:[1,.40,.88],r:[-.34,0,0],j:.017});
      bx.add(SPH(.006,10,8),brass,{p:[x+.031,y+.066,z+.054],s:[1,1,.60],j:.008});
      tube([[.014,.074,.005],[.009,.100,.004],[.023,.109,.004],[.029,.076,.005]],.007,olive);
      bx.add(new THREE.TorusGeometry(.020,.004,8,20),brass,{p:[x+.017,y+.119,z+.002],j:.008});
    }
    else if(A==='strawberryMilkCharm'){
      const x=.303,y=.410,z=.385;
      const pink='#e5aba0',cream='#f0dfc1',oat='#d5ba91',brass='#b98d53';
      const carton=new THREE.Shape();
      carton.moveTo(-.046,-.071);
      carton.bezierCurveTo(-.083,-.071,-.082,-.035,-.079,.016);
      carton.quadraticCurveTo(-.076,.046,-.059,.054);
      carton.lineTo(.059,.054);
      carton.quadraticCurveTo(.076,.046,.079,.016);
      carton.bezierCurveTo(.082,-.035,.083,-.071,.046,-.071);
      carton.closePath();
      bx.add(new THREE.ExtrudeGeometry(carton,{depth:.045,bevelEnabled:true,
        bevelSize:.008,bevelThickness:.009,bevelSegments:3,curveSegments:10}),
        pink,{p:[x,y,z],j:.012});
      const fold=new THREE.Shape();
      fold.moveTo(-.080,.024);
      fold.quadraticCurveTo(-.062,.048,-.056,.080);
      fold.quadraticCurveTo(-.055,.093,-.042,.093);
      fold.lineTo(.042,.093);
      fold.quadraticCurveTo(.055,.093,.056,.080);
      fold.quadraticCurveTo(.062,.048,.080,.024);
      fold.quadraticCurveTo(.067,.014,.053,.024);
      fold.quadraticCurveTo(.039,.036,.026,.024);
      fold.quadraticCurveTo(.013,.014,0,.024);
      fold.quadraticCurveTo(-.013,.034,-.026,.024);
      fold.quadraticCurveTo(-.039,.014,-.053,.024);
      fold.quadraticCurveTo(-.067,.034,-.080,.024);
      bx.add(new THREE.ExtrudeGeometry(fold,{depth:.033,bevelEnabled:true,
        bevelSize:.005,bevelThickness:.008,bevelSegments:3,curveSegments:10}),cream,
        {p:[x,y,z+.014],j:.011});
      bx.add(BOX(.030,.039,.014),oat,{p:[x,y+.105,z+.021],j:.014});
      bx.add(new THREE.TorusGeometry(.028,.0045,8,24),brass,{p:[x,y+.146,z+.019],j:.008});
      const berry=new THREE.Shape();
      berry.moveTo(0,-.026);
      berry.bezierCurveTo(-.023,-.025,-.031,.011,-.018,.016);
      berry.quadraticCurveTo(0,.024,.018,.016);
      berry.bezierCurveTo(.031,.011,.023,-.025,0,-.026);
      bx.add(new THREE.ShapeGeometry(berry,12),'#bd5a4d',{p:[x,y-.021,z+.055],j:.012});
      for(const side of [-1,0,1]){
        bx.add(SPH(.009,10,7),'#858d56',{p:[x+side*.009,y+.001,z+.058],
          s:[.56,1,.29],r:[0,0,-side*.95],j:.010});
        bx.add(SPH(.0026,8,6),cream,{p:[x+side*.010,y-.019,z+.057],s:[.72,1.35,.38],j:0});
      }
      bx.add(SPH(.0026,8,6),cream,{p:[x,y-.033,z+.057],s:[.72,1.35,.38],j:0});
    }
    else if(A==='marmaladeCharm'){
      const x=.30,y=.43,z=.36,ivory='#f6e3c1',red='#b96350',twine='#b8915c';
      bx.add(SPH(.111,20,12),'#dd8137',{p:[x,y,z],s:[1,1.03,.70],j:.018})
        .add(CYL(.093,.090,.042,24),'#e9af73',{p:[x,y-.084,z],s:[1,1,.72],j:.014})
        .add(SPH(.109,20,10),ivory,{p:[x,y+.093,z],s:[1,.42,.77],j:.016})
        .add(new THREE.TorusGeometry(.035,.009,8,20),'#b98c4d',
          {p:[x,y+.159,z],s:[.84,1.14,1],j:.010})
        .add(SPH(.077,16,12),ivory,{p:[x,y-.005,z+.070],s:[1,.70,.21],j:.012})
        .add(SPH(.042,14,10),'#ef883b',{p:[x,y-.013,z+.086],s:[1,.62,.22],r:[0,0,.37],j:.013})
        .add(new THREE.TorusGeometry(.105,.007,8,24),twine,
          {p:[x,y+.071,z],s:[1,.76,1],r:[Math.PI/2,0,0],j:.010});
      for(let i=0;i<16;i++){
        const t=i*Math.PI/8;
        bx.add(SPH(.018,10,7),i%2?ivory:red,{p:[x+.100*Math.sin(t),y+.083,z+.078*Math.cos(t)],
          s:[1.25,.68,.73],r:[0,t,0],j:.009});
        if(i%2===0)bx.add(BOX(.016,.011,.013),red,
          {p:[x+.084*Math.sin(t),y+.116,z+.063*Math.cos(t)],r:[0,t,0],j:.009});
      }
      for(const angle of [-.55,0,.55]){
        bx.add(CAP(.0027,.025),ivory,{p:[x+.018*Math.sin(angle),y-.015,z+.095],r:[0,0,angle+.4],j:0});
      }
      bx.add(SPH(.026,10,7),twine,{p:[x+.086,y+.084,z+.048],s:[1.37,.68,.63],r:[0,0,-.29],j:.012});
    }
    else if(A==='acornBag'){
      const canvas='#925739',brass='#bb9254';
      const path=new THREE.CatmullRomCurve3([
        [-.33,.88,-.23],[-.27,1.04,.07],[-.14,.81,.335],[.05,.55,.411],
        [.24,.35,.399],[.43,.24,.20]
      ].map(p=>new THREE.Vector3(...p)));
      bx.add(new THREE.TubeGeometry(path,28,.032,8,false),'#79764e',{j:.02})
        .add(SPH(.223,20,14),cream,{p:[.38,.213,.311],s:[1.02,.91,.56],r:[0,.45,0],j:.016})
        .add(SPH(.212,20,14),canvas,{p:[.389,.214,.325],s:[1.02,.91,.56],r:[0,.45,0],j:.023})
        .add(SPH(.170,18,12),cream,{p:[.382,.28,.393],s:[1.06,.70,.35],r:[0,.45,0],j:.015})
        .add(SPH(.160,18,12),canvas,{p:[.386,.282,.402],s:[1.06,.70,.36],r:[0,.45,0],j:.020})
        .add(SPH(.030,12,8),brass,{p:[.391,.229,.453],s:[1,1,.48],j:.01})
        .add(SPH(.030,12,8),cream,{p:[.389,.307,.456],s:[.78,1.01,.32],j:.009})
        .add(SPH(.033,12,8),'#dec39b',{p:[.389,.324,.460],s:[1,.48,.34],j:.009})
        .add(new THREE.TorusGeometry(.037,.009,8,20),brass,{p:[-.142,.805,.36],
          s:[.78,1.14,.66],r:[0,-.22,-.54],j:.009})
        .add(SPH(.117,14,10),shade(canvas,-7),{p:[.357,.20,.237],s:[1,.8,.44],r:[0,.45,0],j:.015});
    }
    else if(A==='crescentHairComb'){
      const x=-.665,y=cy+.518,z=.838;
      const wood='#b57b42',cream='#f0dbab',sage='#879165';
      hd.add(CAP(.015,.162),wood,{p:[x,y-.018,z-.003],r:[0,0,Math.PI/2],j:.013});
      for(let i=0;i<7;i++){
        const dx=(i-3)*.026;
        hd.add(CAP(.0075,.047-Math.abs(dx)*.16),wood,{p:[x+dx,y-.050,z-.003],
          s:[1,1,.73],j:.013});
      }
      const moon=new THREE.Shape();
      moon.moveTo(-.085,-.018);
      moon.bezierCurveTo(-.123,.018,-.091,.112,-.035,.136);
      moon.quadraticCurveTo(.006,.151,.003,.135);
      moon.bezierCurveTo(-.040,.112,-.043,.068,-.016,.048);
      moon.bezierCurveTo(.016,.022,.063,.037,.079,.073);
      moon.quadraticCurveTo(.087,.089,.098,.069);
      moon.bezierCurveTo(.112,.039,.097,.001,.081,-.015);
      moon.quadraticCurveTo(.003,-.028,-.085,-.018);moon.closePath();
      const ceramic={depth:.021,bevelEnabled:true,bevelThickness:.006,
        bevelSize:.006,bevelSegments:3,curveSegments:12};
      hd.add(new THREE.ExtrudeGeometry(moon,ceramic),cream,{p:[x,y,z],j:.014});
      const star=new THREE.Shape();
      for(let i=0;i<10;i++){
        const a=Math.PI/2+i*Math.PI/5,r=i%2?.009:.018;
        const u=r*Math.cos(a),v=r*Math.sin(a);
        if(i===0)star.moveTo(u,v);else star.lineTo(u,v);
      }
      star.closePath();
      hd.add(new THREE.ExtrudeGeometry(star,{depth:.003,bevelEnabled:true,
        bevelThickness:.0015,bevelSize:.0015,bevelSegments:2}),sage,
        {p:[x-.069,y+.037,z+.026],j:.009});
    }
    else if(A==='mushroomHairComb'){
      const x=-.665,y=cy+.518,z=.838,ivory='#eddbb8',brown='#a06b4d';
      hd.add(CAP(.022,.134),ivory,{p:[x,y-.026,z],r:[0,0,Math.PI/2],s:[1,1,.66],j:.011});
      for(let i=0;i<6;i++){
        hd.add(CAP(.010,.044),ivory,{p:[x+(i-2.5)*.027,y-.059,z-.004],
          s:[1,1,.70],j:.010});
      }
      const cap=new THREE.Shape();
      cap.moveTo(-.101,-.021);
      cap.bezierCurveTo(-.108,.005,-.063,.071,-.010,.077);
      cap.bezierCurveTo(.037,.085,.082,.049,.101,.009);
      cap.quadraticCurveTo(.111,-.023,.086,-.026);
      cap.quadraticCurveTo(0,.006,-.086,-.026);
      cap.quadraticCurveTo(-.097,-.029,-.101,-.021);
      hd.add(new THREE.ExtrudeGeometry(cap,{depth:.020,bevelEnabled:true,
        bevelSize:.006,bevelThickness:.006,bevelSegments:3,curveSegments:10}),
        brown,{p:[x,y,z],j:.016});
      for(const [dx,dy,r] of [[-.069,.009,.011],[-.025,.034,.017],[.021,.057,.010],[.066,.012,.012]]){
        hd.add(SPH(r,12,8),ivory,{p:[x+dx,y+dy,z+.021],s:[1,.86,.23],j:.007});
      }
    }
    else if(A==='woodBeeClip'){
      const x=-.665,y=cy+.518,z=.838;
      const honey='#dca554',brown='#855532',bronze='#a78151';
      hd.add(CAP(.010,.194),bronze,{p:[x,y,z-.048],r:[0,-.22,Math.PI/2],j:.009});
      hd.add(SPH(1,64,40),(px,py)=>{
        const stripe=px-x+.019*((py-y)/.068)**2;
        return [.015,.055,.093].some(center=>Math.abs(stripe-center)<.008)?brown:honey;
      },{p:[x,y,z],s:[.124,.068,.048],j:.021});
      for(const [dx,dy] of [[-.086,-.008],[-.049,-.012]]){
        const arch=Array.from({length:9},(_,i)=>{
          const t=(i-4)/4;
          const u=dx+t*.012,v=dy+.009*(1-t*t);
          const front=.048*Math.sqrt(Math.max(0,1-(u/.124)**2-(v/.068)**2));
          return new THREE.Vector3(x+u,y+v,z+front+.001);
        });
        hd.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arch),12,.0024,6,false),
          '#5d3b28',{j:.005});
      }

    }
    else if(A==='hydrangeaClip'){
      const colors={lavender:'#a7a4c6',sky:'#a5c6dc',pink:'#e2a9b1'};
      const petal=colors[L.hydrangeaColor]||colors.lavender;
      const x=-.665,y=cy+.518,z=.838;
      hd.add(CAP(.012,.182),'#ac8552',{p:[x,y,z-.023],r:[0,-.22,Math.PI/2],j:.009});
      hd.add(SPH(1,16,10),'#91996e',{p:[x+.081,y+.040,z+.011],
        s:[.027,.056,.012],r:[0,0,-.85],j:.015});
      for(const [dx,dy,depth,scale,phase] of [[-.042,.038,.009,.90,.13],
        [.035,.035,.010,.89,.50],[-.042,-.047,.008,.82,.32],
        [.046,-.046,.008,.87,.24],[0,-.005,.025,1,0]]){
        for(let i=0;i<4;i++){
          const a=phase+i*Math.PI/2;
          hd.add(SPH(1,14,9),petal,{p:[x+dx+Math.sin(a)*.022*scale,
            y+dy+Math.cos(a)*.022*scale,z+depth],s:[.020*scale,.026*scale,.013],
            r:[0,0,-a],j:.017});
        }
        hd.add(SPH(.009,12,8),'#f2e2bc',{p:[x+dx,y+dy,z+depth+.014],
          s:[1,1,.70],j:.007});
      }
    }
    else if(A==='ladybugClip'){
      const x=-.665,y=cy+.518,z=.838;
      const red='#c65b43',ink='#3b302b',bronze='#ab8255';
      hd.add(CAP(.010,.178),bronze,{p:[x,y,z-.024],r:[0,-.22,1.34],j:.009});
      hd.add(SPH(.102,32,22),red,{p:[x,y,z],s:[.79,1,.42],j:.014});
      hd.add(SPH(.045,18,12),ink,{p:[x,y+.084,z-.006],s:[.92,1,.73],j:.010});
      const dome=(u,v)=>.0428*Math.sqrt(Math.max(0,1-(u/.0806)**2-(v/.102)**2));
      const seam=Array.from({length:13},(_,i)=>{
        const v=-.101+i*.0147;
        return new THREE.Vector3(x,y+v,z+dome(0,v));
      });
      hd.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seam),24,.003,7,false),ink,{j:0});
      for(const u of [-.037,.037]){
        for(const v of [-.045,.033]){
          hd.add(SPH(.014,14,10),ink,{p:[x+u,y+v,z+dome(u,v)],s:[1,1,.24],
            r:[-.24*Math.sign(v),.28*Math.sign(u),0],j:0});
        }
      }
    }
    else if(A==='berryClip'){
      const x=-.665,y=cy+.518,z=.838;
      const berry=new THREE.Shape();
      berry.moveTo(0,-.101);
      berry.bezierCurveTo(-.040,-.102,-.117,-.020,-.108,.051);
      berry.bezierCurveTo(-.103,.107,.103,.107,.108,.051);
      berry.bezierCurveTo(.117,-.020,.040,-.102,0,-.101);
      berry.closePath();
      hd.add(CAP(.021,.231),'#b58a4e',{p:[x,y,z-.023],r:[0,-.24,1.29],j:.012})
        .add(new THREE.ExtrudeGeometry(berry,{depth:.030,bevelEnabled:true,
          bevelSize:.012,bevelThickness:.010,bevelSegments:3}),'#b76355',
          {p:[x,y,z],r:[0,-.22,-.16],j:.016});
      for(const [dx,dy,tilt] of [[-.052,.071,-.85],[.001,.067,0],[.052,.086,.82]]){
        hd.add(SPH(.045,14,10),'#92956b',{p:[x+dx,y+dy,z+.031],
          s:[.65,1.09,.57],r:[0,-.22,tilt-.16],j:.011});
      }
      hd.add(SPH(.028,12,8),'#92956b',{p:[x+.009,y+.115,z+.025],s:[.77,1.12,.73],j:.012});
      for(const [dx,dy] of [[-.055,.042],[.025,.036],[.064,.024],[-.068,.002],[-.020,-.006],
        [.039,-.024],[-.037,-.048],[.004,-.070]]){
        const seedZ=z+.034+dx*.22;
        hd.add(SPH(.010,10,7),'#efdbab',{p:[x+dx,y+dy,seedZ],s:[.71,1.19,.40],r:[0,-.22,-.16],j:0});
      }
    }
    else if(A==='shellClip'){
      const x=-.665,y=cy+.518,z=.838,angle=-.32;
      hd.add(CAP(.027,.239),'#b78c52',{p:[x,y,z-.045],r:[0,0,Math.PI/2+angle],j:.013});
      for(let i=-2;i<=2;i++){
        hd.add(SPH(.075,16,10),i%2?'#eed2aa':'#f0c7a4',
          {p:[x+i*.047,y+.012-Math.abs(i)*.018,z],s:[.74,1.40,.45],r:[0,-.24,angle-i*.29],j:.012});
      }
      hd.add(SPH(.026,12,8),'#9bbca7',{p:[x-.022,y-.061,z+.033],s:[1,1,.59],j:.008});
    }
    else if(A==='ginkgoPin'){
      const leaf=new THREE.Shape();
      leaf.moveTo(-.017,-.052);
      leaf.bezierCurveTo(-.030,-.069,-.025,-.089,-.045,-.108);
      leaf.quadraticCurveTo(-.052,-.118,-.037,-.119);
      leaf.bezierCurveTo(-.016,-.116,-.012,-.076,.005,-.056);
      leaf.bezierCurveTo(.032,-.027,.064,-.041,.086,-.037);
      leaf.bezierCurveTo(.139,-.034,.094,.055,.050,.075);
      leaf.quadraticCurveTo(.017,.094,0,.057);
      leaf.quadraticCurveTo(-.019,.092,-.056,.074);
      leaf.bezierCurveTo(-.116,.048,-.132,-.032,-.086,-.036);
      leaf.quadraticCurveTo(-.039,-.026,-.017,-.052);
      leaf.closePath();
      bx.add(CAP(.009,.090),'#b28b57',{p:[.220,.771,.318],r:[0,.46,1.36],j:.008})
        .add(new THREE.ExtrudeGeometry(leaf,{depth:.009,bevelEnabled:true,
          bevelSize:.007,bevelThickness:.006,bevelSegments:3}),'#e5ad32',
          {p:[.224,.76,.33],r:[0,.46,-.21],j:.01});
    }
    else if(A==='cloudWing'){
      for(const side of [-1,1]){
        const tiers=[
          [.515,.889,-.551,.235,1.53,.83,.61,.59,'#fff2dc'],
          [.468,.734,-.560,.224,1.48,.68,.60,.39,'#f7e9d1'],
          [.367,.590,-.556,.167,1.31,.73,.55,.48,'#efe1ca']
        ];
        for(const [x,y,z,r,sx,sy,sz,angle,color] of tiers){
          bx.add(SPH(r,22,15),color,{p:[side*x,y,z],s:[sx,sy,sz],r:[0,side*.15,side*angle],j:.025});
        }
      }
      bx.add(SPH(.172,20,12),'#91b1ca',{p:[0,.706,-.596],s:[1.20,.91,.37],j:.019})
        .add(SPH(.153,20,12),'#a8c6dc',{p:[0,.709,-.626],s:[1.21,.90,.40],j:.018});
      const star=new THREE.Shape();
      for(let i=0;i<10;i++){
        const a=Math.PI/2+i*Math.PI/5,r=i%2?.46:1;
        if(i===0)star.moveTo(r*Math.cos(a),r*Math.sin(a));
        else star.lineTo(r*Math.cos(a),r*Math.sin(a));
      }
      star.closePath();
      const embroidery=new THREE.ShapeGeometry(star);
      for(const [x,y,r] of [[0,.731,.051],[-.09,.696,.033],[.09,.696,.033]]){
        bx.add(embroidery,cream,{p:[x,y,-.687+Math.abs(x)*.10],r:[0,Math.PI,0],
          s:[r,r,r],j:.013});
      }
    }
    else if(A==='apron'){
      const linen='#858557',trim='#ebd6ad',thread='#f6e6c9';
      const lower=fit==='dress'?.66:.48;
      const ribbon=(points,size)=>{
        const p=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
        bx.add(new THREE.TubeGeometry(p,18,size,8,false),trim,{j:.022});
      };
      const bib=new THREE.Shape();
      bib.moveTo(-.155,.9);bib.lineTo(.155,.9);
      bib.quadraticCurveTo(.163,.69,.274,.55);
      bib.quadraticCurveTo(.36,.35,.358,.21);bib.quadraticCurveTo(.355,.116,.259,.110);
      bib.quadraticCurveTo(0,.086,-.259,.110);bib.quadraticCurveTo(-.355,.116,-.358,.21);
      bib.quadraticCurveTo(-.36,.35,-.274,.55);bib.quadraticCurveTo(-.163,.69,-.155,.9);
      const panel=new THREE.ExtrudeGeometry(bib,{depth:.013,bevelEnabled:true,bevelSize:.012,
        bevelThickness:.009,bevelSegments:2,curveSegments:10});
      const p=panel.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i);
        p.setZ(i,p.getZ(i)+.356+(lower-.356)*(1-y)-.34*x*x);
      }
      bx.add(smoothN(panel),linen,{j:.021,ao:1});
      const lowerZ=.356+(lower-.356)*.67;
      bx.add(SPH(.237,20,14),shade(linen,6),
        {p:[0,.335,lowerZ+.012],s:[1,.58,.23],j:.022,ao:1});
      const stitch='#d4a35a';
      for(let i=0;i<9;i++){
        bx.add(CAP(.004,.012),stitch,{p:[0,.251+i*.019,lowerZ+.07],j:0});
      }
      for(let i=0;i<25;i++){
        const a=i*Math.PI*2/25;
        bx.add(CAP(.004,.017),stitch,{p:[.205*Math.cos(a),.335+.108*Math.sin(a),lowerZ+.052],
          r:[0,0,Math.atan2(-.205*Math.sin(a),.108*Math.cos(a))],j:0});
      }
      bx.add(CYL(.009,.009,.042,8),thread,{p:[.104,.298,lowerZ+.065],j:0});
      for(const side of [-1,1]){
        bx.add(SPH(.028,10,7),thread,{p:[.104+side*.019,.324,lowerZ+.065],
          s:[1,.54,.35],r:[0,0,side*.48],j:0});
        bx.add(SPH(.036,12,8),trim,{p:[side*.14,.883,.397],s:[1,1,.56],j:.014});
        bx.add(new THREE.TorusGeometry(.034,.009,8,20),'#af8449',
          {p:[side*.146,.902,.405],s:[1.20,.76,1],j:.009});
        ribbon([[side*.14,.883,.377],[side*.155,1.025,.148],[side*.151,1.071,-.158],
          [side*.128,.932,-.305],[0,.759,-.379-side*.012],[-side*.241,.555,-.378]],.032);
        ribbon([[side*.265,.555,.385],[side*.406,.555,.151],[side*.429,.555,-.152],
          [side*.27,.555,-.363],[0,.555,-.409]],.037);
        ribbon([[0,.555,-.43],[side*.102,.608,-.456],[side*.174,.568,-.455],
          [side*.11,.519,-.456],[0,.555,-.43]],.025);
        ribbon([[side*.017,.545,-.434],[side*.063,.445,-.441],[side*.093,.372,-.46]],.024);
      }
      bx.add(SPH(.043,12,8),trim,{p:[0,.553,-.45],s:[.8,1,.64],j:.016});
    }
    else if(A==='cape'){
      const wool='#b75b39',lining='#ead5ac',thread='#e3a05f';
      const capePoint=(u,t,offset=0)=>{
        const a=.29+u*(2*Math.PI-.58),r=.235+.41*Math.sin(t*Math.PI/2);
        const back=(1-Math.cos(a))*.5;
        const hem=.30-.15*back+.077*Math.cos(10*Math.PI*u);
        return new THREE.Vector3((r+offset)*Math.sin(a),1.08+(hem-1.08)*t,
          (.22+.25*t+offset)*Math.cos(a));
      };
      for(const [offset,color] of [[.013,wool],[-.013,lining]]){
        const cloth=new THREE.PlaneGeometry(1,1,40,14),p=cloth.attributes.position,uv=cloth.attributes.uv;
        for(let i=0;i<p.count;i++){
          const q=capePoint(offset>0?uv.getX(i):1-uv.getX(i),1-uv.getY(i),offset);
          p.setXYZ(i,q.x,q.y,q.z);
        }
        bx.add(smoothN(cloth),color,{j:.025,ao:1});
      }
      const tube=(points,r,color,closed=false)=>bx.add(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points,closed),Math.max(12,points.length*3),r,7,closed),color,{j:.014});
      tube(Array.from({length:33},(_,i)=>capePoint(i/32,.055,.027)),.039,wool);
      tube(Array.from({length:41},(_,i)=>capePoint(i/40,1,.002)),.019,lining);
      for(const edge of [0,1]){
        tube(Array.from({length:9},(_,i)=>capePoint(edge,i/8,.002)),.015,wool);
      }
      bx.add(SPH(.047,12,8),'#d39a58',{p:[0,1.005,.263],s:[1,1,.66],j:.011});
      for(const side of [-1,1]){
        bx.add(SPH(.088,14,8),'#d39a58',{p:[side*.059,.956,.267],s:[1.02,.43,.37],r:[0,0,side*.56],j:.016});
      }
      // The embroidery follows the curve of the outside of the back panel.
      const stitch=(path,r,closed=false)=>tube(path.map(([x,t])=>capePoint(.5+x,t,.03)),r,thread,closed);
      const edge=[[0,.20],[.026,.31],[.049,.34],[.044,.49],[.075,.44],[.091,.49],
        [.121,.47],[.115,.59],[.125,.62],[.087,.70],[.115,.80],[.074,.83],[.028,.81],[0,.91]];
      stitch(edge.concat(edge.slice(1,-1).reverse().map(([x,t])=>[-x,t])),.008,true);
      stitch([[0,.89],[0,.67],[0,.48],[0,.25]],.012);
      for(const side of [-1,1]){
        stitch([[0,.73],[side*.036,.63],[side*.073,.56],[side*.105,.50]],.009);
        stitch([[0,.82],[side*.037,.74],[side*.064,.75],[side*.094,.79]],.008);
        stitch([[0,.59],[side*.024,.47],[side*.039,.38]],.007);
      }
    }
    else if(A==='bowtie'){
      const cloth=L.bowtieColor||'#cf7959',cream='#f6e5c2',y=1.0,z=.37;
      for(const side of [-1,1]){
        const loop=SPH(1,24,16),pos=loop.attributes.position;
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i),py=pos.getY(i),pz=pos.getZ(i);
          const width=.13*x,height=.091+side*x*.048;
          const pleat=.013*Math.exp(-py*py*55)*(1-side*x)*Math.max(0,pz);
          pos.setXYZ(i,width,py*height,pz*.048-pleat);
        }
        bx.add(smoothN(loop),cloth,{p:[side*.119,y,z],j:.026,ao:1});
        for(const [offset,height,depth] of [[.16,.064,.036],[.211,.005,.031],[.171,-.062,.037]]){
          bx.add(SPH(.012,9,6),cream,{p:[side*offset,y+height,z+depth],s:[1,1,.65],j:.01});
        }
      }
      bx.add(SPH(.068,16,12),cream,{p:[0,y,z+.017],s:[.71,1.08,.76],j:.02});
    }
  }
  if(bx.P.length)body.add(cmesh(bx.build()));const head=part(hd.build(),[0,CHB.hy,0]);head.receiveShadow=false;
  if(!AN&&L.acc==='woodBeeClip'){
      const x=-.665,y=cy+.518,z=.838;
      const ivory=new THREE.MeshPhongMaterial({color:'#f6e8c4',transparent:true,opacity:.76,
        shininess:48,depthWrite:false});
      for(const [dx,tilt] of [[-.028,.44],[.039,-.55]]){
        const wing=new THREE.Mesh(SPH(1,20,14),ivory);
        wing.position.set(x+dx,y+.086,z+.019);
        wing.rotation.z=tilt;
        wing.scale.set(.034,.055,.019);
        head.add(wing);
      }
  }
  if(L.acc==='diveMask'){
    const glass=new THREE.MeshPhongMaterial({color:maskStrap,transparent:true,opacity:.30,
      shininess:95,depthWrite:false});
    const lens=new THREE.SphereGeometry(1,24,16);
    for(const side of [-1,1]){
      const mesh=new THREE.Mesh(lens,glass);
      mesh.position.set(side*.269,cy-.035,1.023);
      mesh.scale.set(.221,.191,.048);
      head.add(mesh);
    }
  }
  const face=new THREE.Mesh(new THREE.SphereGeometry(R*1.012,24,16,Math.PI/2-.82,1.64,.95,1.15),new THREE.MeshToonMaterial({map:AN?animFace(L):faceTex(L),gradientMap:CGRAD,transparent:true,alphaTest:.4,depthWrite:false}));
  face.position.y=cy;face.scale.set(1.06,.97,1);face.renderOrder=2;head.add(face);
  if(!AN&&L.acc==='goggles'){
    const glass=new THREE.MeshBasicMaterial({color:'#d8ebed',transparent:true,opacity:.10,depthWrite:false});
    const lens=new THREE.CircleGeometry(.194,32);
    for(const side of [-1,1]){
      const pane=new THREE.Mesh(lens,glass);
      pane.position.set(side*.311,cy-.035,1.052);
      pane.scale.set(1.12,.93,1);
      pane.renderOrder=3;
      head.add(pane);
    }
  }
  let hand=null;if(!AN&&L.hand&&L.hand!=='none'){const k=L.hand,H=new Geo();let open=null;
    if(k==='umbrella'){
      const stem='#74883f';
      const tube=(geo,points,radius,color)=>geo.add(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),18,radius,7,false),
        color,{j:.014});
      const v=(x,y,z)=>new THREE.Vector3(x,y,z);
      tube(H,[v(.06,.06,0),v(0,0,0),v(-.047,-.36,.04),v(.02,-.92,.07)],.042,stem);
      const rolled=new THREE.LatheGeometry([[0,-.92],[.055,-.88],[.127,-.61],
        [.148,-.4],[.125,-.25],[.055,-.18],[0,-.17]].map(([x,y])=>new THREE.Vector2(x,y)),24);
      H.add(rolled,(x,y,z)=>Math.sin(Math.atan2(z,x)*6+y*13)>.45?'#829650':'#687f43',
        {p:[-.01,0,.047],j:.02,ao:1});
      const O=new Geo(),base=v(.43,2.82,.25);
      tube(O,[v(-.04,-.36,.05),v(0,0,0),v(-.105,.78,.09),
        v(-.062,1.56,.22),v(.13,2.32,.29),base],.047,stem);
      const leafPoint=(t,a,lift=0)=>{
        const outline=1+.072*Math.cos(3*a+.45)+.048*Math.sin(5*a+.8)+.025*Math.sin(9*a);
        const x=1.52*t*outline*Math.cos(a),z=1.32*t*outline*Math.sin(a);
        const edge=t*t*t*t*(.125*Math.sin(a+.8)+.055*Math.sin(5*a+.4)+.028*Math.sin(9*a));
        return v(base.x+x,base.y+.14*Math.sin(t*Math.PI*.72)+.075*x-.065*z+edge+lift,base.z+z);
      };
      const leaf=new THREE.SphereGeometry(1,60,18,0,2*Math.PI,0,Math.PI/2);
      const pos=leaf.attributes.position,uv=leaf.attributes.uv;
      for(let i=0;i<pos.count;i++){
        const p=leafPoint(1-uv.getY(i),Math.PI*(1-2*uv.getX(i)));
        pos.setXYZ(i,p.x,p.y,p.z);
      }
      const greens=['#607f50','#698b55','#739357','#7e9b5e'];
      O.add(smoothN(leaf),(x,y,z)=>{
        const value=.46+.24*Math.sin(x*3.4+z*2.1)+.18*Math.sin(z*6-x*1.5)+.08*Math.sin(x*11+z*7);
        return greens[Math.min(3,Math.max(0,Math.floor(value*4)))];
      },{j:.03,ao:1});
      for(let i=0;i<13;i++){
        const angle=i*2*Math.PI/13+.12*Math.sin(i*2.1);
        const vein=[.025,.22,.45,.69,.91].map(t=>leafPoint(t,angle+.05*t,.012));
        tube(O,vein,.009,'#9caf71');
        if(i%2===0)tube(O,[leafPoint(.43,angle+.02,.012),
          leafPoint(.59,angle+.16,.012),leafPoint(.75,angle+.29,.012)],.005,'#8aa268');
      }
      O.add(SPH(.065,12,8),'#93a765',{p:base.toArray(),s:[1,.48,1],j:.012});
      for(const [t,angle,r] of [[.49,.65,.052],[.71,2.45,.035]]){
        const drop=leafPoint(t,angle,.024);
        O.add(SPH(r,12,8),'#a9c4a0',{p:drop.toArray(),s:[1,.55,1],j:0});
        O.add(SPH(r*.26,8,6),'#e1eedd',{p:[drop.x-r*.27,drop.y+r*.43,drop.z],j:0});
      }
      open=vmesh(O.build());
      open.material=open.material.clone();
      open.material.side=THREE.DoubleSide;
    }
    else if(k==='panelUmbrella'){
      const [cloth]=RAIN_SET_COLORS[L.rainSetColor]||RAIN_SET_COLORS.yellow;
      const cream='#f6e6c5',wood='#af7541',leaf='#858b50',sectors=8;
      const O=new Geo();
      const hook=(geo,sign)=>geo.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        [[0,.20,0],[0,0,0],[0,-.17,0],[.06,-.23,0],[.14,-.21,0],[.16,-.14,0]]
          .map(([x,y,z])=>new THREE.Vector3(x,sign*y,z))),24,.035,10,false),wood,{j:.012});
      const sprout=(geo,y,sign)=>{
        for(const side of [-1,1]){
          geo.add(SPH(1,14,8),leaf,{p:[side*.073,y+sign*.067,0],
            r:[0,0,-sign*side*.66],s:[.091,.036,.028],j:.012});
        }
      };
      hook(O,1);
      O.add(CYL(.020,.020,2.24,12),wood,{p:[0,1.27,0],j:.012});
      const radius=1.03,angle=2*Math.PI/sectors;
      for(let i=0;i<sectors;i++){
        const panel=new THREE.LatheGeometry(Array.from({length:17},(_,j)=>{
          const r=radius*j/16;
          return new THREE.Vector2(r,2.04+.36*Math.cos(r/radius*Math.PI/2));
        }),12,i*angle,angle);
        const points=panel.attributes.position,uv=panel.attributes.uv;
        for(let j=0;j<points.count;j++){
          const t=Math.hypot(points.getX(j),points.getZ(j))/radius;
          points.setY(j,points.getY(j)+.07*t**3*Math.sin(Math.PI*uv.getX(j)));
        }
        panel.computeVertexNormals();
        O.add(panel,i%2?cream:cloth,{j:.012});
        O.add(SPH(.035,10,8),cream,
          {p:[radius*Math.sin(i*angle),2.04,radius*Math.cos(i*angle)],j:.007});
      }
      sprout(O,2.40,1);
      open=vmesh(O.build());
      open.material=open.material.clone();
      open.material.side=THREE.DoubleSide;
      hook(H,-1);
      H.add(CYL(.018,.018,1.12,12),wood,{p:[0,-.54,0],j:.010});
      const folded=[[.018,-1.10],[.036,-1.01],[.080,-.74],[.098,-.49],[.070,-.29],[.018,-.23]]
        .map(([r,y])=>new THREE.Vector2(r,y));
      for(let i=0;i<sectors;i++){
        H.add(new THREE.LatheGeometry(folded,6,i*angle,angle),i%2?cream:cloth,{j:.012});
      }
      H.add(CYL(.100,.100,.045,24),cream,{p:[0,-.505,0],j:.010});
      sprout(H,-1.10,-1);
    }
    else if(k==='parasol'){
      const dark=L.parasolColor==='black';
      const cloth=dark?'#28262a':'#eee1c6', lace='#fbf3dd';
      const rim=1.02,segments=48;
      const height=r=>2.08+.36*Math.cos(r/rim*Math.PI/2);
      const profile=Array.from({length:15},(_,i)=>{
        const r=rim*i/14;
        return new THREE.Vector2(r,height(r));
      });
      const canopy=new THREE.LatheGeometry(profile,segments);
      const p=canopy.attributes.position;
      for(let i=0;i<p.count;i++){
        const r=Math.hypot(p.getX(i),p.getZ(i)),a=Math.atan2(p.getX(i),p.getZ(i));
        p.setY(i,p.getY(i)+.022*(r/rim)**2*Math.sin(8*a)**2);
      }
      canopy.computeVertexNormals();
      H.add(canopy,cloth,{j:.017})
        .add(new THREE.LatheGeometry(profile.map(({x,y})=>new THREE.Vector2(x,y-.018)).reverse(),segments),cloth,{j:.013})
        .add(CYL(.027,.027,2.19,12),cloth,{p:[0,1.25,0],j:.011});
      const tube=(points,r,color,closed=false)=>H.add(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points,closed),points.length*3,r,8,closed),color,{j:.012});
      const point=(a,r,y)=>new THREE.Vector3(r*Math.sin(a),y,r*Math.cos(a));
      tube([[-.123,.142,0],[-.128,.011,0],[-.081,-.068,0],[-.019,-.057,0],[0,.038,0],[0,.223,0]]
        .map(v=>new THREE.Vector3(...v)),.030,cloth);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        tube([.035,.29,.54,.80,1.0].map(r=>point(a,r,height(r)-.038)),.013,cloth);
      }
      const scallops=Array.from({length:96},(_,i)=>{
        const a=i*Math.PI/48;
        return point(a,rim+.012,2.075-.075*Math.sin(16*a)**2);
      });
      tube(scallops,.020,lace,true);
      for(let i=0;i<32;i++){
        const a=i*Math.PI/16;
        const loop=new THREE.TorusGeometry(.034,.009,7,16);
        H.add(loop,lace,{p:point(a,rim+.009,2.024).toArray(),r:[0,a,0],s:[1.28,1,1],j:.009});
      }
    }
    else if(k==='cane'){
      const wood=(x,y,z)=>{
        const grain=Math.sin(90*x+64*z+1.6*Math.sin(y*13)+.45*Math.sin(y*27));
        return grain>.57?'#bc8248':grain<-.67?'#9e6238':'#ae743f';
      };
      const points=[
        [.018,-.948,.085],[.023,-.75,.062],[-.011,-.55,.042],
        [.015,-.34,.023],[-.004,-.14,.012],[0,0,0],
        [0,.112,.006],[0,.163,.089],[0,.142,.175],[0,.084,.213]
      ].map(([x,y,z])=>new THREE.Vector3(x,y,z));
      H.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),38,.044,10,false),wood,{j:.019})
        .add(SPH(.044,12,8),wood,{p:[0,.084,.213],j:.019})
        .add(SPH(.061,14,10),'#634638',{p:[.018,-.946,.085],s:[.90,.86,.9],j:.014});
      for(const y of [-.129,-.101,-.073]){
        H.add(new THREE.TorusGeometry(.044,.008,6,16),'#858b56',
          {p:[-.003,y,.01],r:[Math.PI/2,0,0],j:.016});
      }
      for(const tilt of [-.65,.65]){
        H.add(CAP(.005,.027),'#f2e0b9',{p:[-.003,-.102,.056],r:[0,0,tilt],j:0});
      }
    }
    else if(k==='cloudWateringCan'){
      const blue='#a4bdcb',ivory='#f0dfc0',z=.151;
      const profile=[[0,-.169],[.090,-.169],[.128,-.152],[.148,-.116],
        [.150,-.070],[.138,-.018],[.120,.015],[.103,.039],[.098,.061],
        [.090,.065],[.074,.062],[.071,.049],[.081,.022],[.097,-.014],
        [.112,-.063],[.108,-.116],[.081,-.145],[0,-.145]];
      H.add(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),40),blue,
        {p:[-.101,0,z],s:[1.15,1,.84],j:.015});
      for(const side of [-1,1]){
        H.add(SPH(1,24,16),blue,{p:[-.101+side*.083,-.089,z],
          s:[.099,.077,.093],j:.014});
      }
      const grip=[[.024,-.105,z],[.075,-.065,z],[.084,-.002,z],
        [.065,.055,z],[.020,.065,z],[-.010,.030,z]];
      H.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        grip.map(p=>new THREE.Vector3(...p))),28,.020,10,false),blue,{j:.013});
      const direction=new THREE.Vector3(-.84,.54,0).normalize();
      const stem=new THREE.Vector3(-.229,-.073,z);
      const head=stem.clone().addScaledVector(direction,.149);
      const rotation=new THREE.Euler().setFromQuaternion(new THREE.Quaternion()
        .setFromUnitVectors(new THREE.Vector3(0,1,0),direction));
      H.add(CYL(.029,.046,.150,24),blue,{p:stem.clone().lerp(head,.5).toArray(),
        r:[rotation.x,rotation.y,rotation.z],j:.014});
      H.add(CYL(.049,.046,.022,24),ivory,{p:head.toArray(),r:[rotation.x,rotation.y,rotation.z],j:.011});
      const face=head.clone().addScaledVector(direction,.011);
      const tangent=new THREE.Vector3(direction.y,-direction.x,0);
      for(let i=0;i<7;i++){
        const a=i*Math.PI/3,r=i===6?0:.029;
        const point=face.clone().addScaledVector(tangent,r*Math.cos(a));
        point.z+=r*Math.sin(a);
        H.add(SPH(.0047,9,6),'#8c765a',{p:point.toArray(),s:[1,.31,1],
          r:[rotation.x,rotation.y,rotation.z],j:.003});
      }
      for(const [dx,dy,r] of [[-.023,0,.017],[0,.010,.021],[.023,-.001,.015]]){
        H.add(SPH(r,12,8),ivory,{p:[-.062+dx,-.043+dy,z+.113],s:[1,.82,.25],j:.007});
      }
    }
    else if(k==='duckWateringCan'){
      const cream='#f0dfc4',wing='#efdbb9',yellow='#e7bd63',z=.139;
      const profile=[[0,-.150],[.088,-.150],[.125,-.134],[.144,-.103],
        [.149,-.047],[.139,.012],[.117,.048],[.108,.053],[.096,.047],
        [.094,.034],[.109,.006],[.120,-.047],[.110,-.107],[.080,-.124],[0,-.124]];
      H.add(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),36),cream,
        {p:[.015,0,z],s:[1.12,1,.85],j:.011});
      H.add(SPH(.082,24,16),cream,{p:[-.106,.062,z],s:[1,1.10,.92],j:.009});
      const beak=[[.047,0],[.048,.016],[.036,.061],[.027,.102],[.024,.111],
        [.016,.111],[.017,.091],[.023,.064],[.030,.028],[0,.022]];
      H.add(new THREE.LatheGeometry(beak.map(p=>new THREE.Vector2(...p)),24),yellow,
        {p:[-.151,.050,z],r:[0,0,1.13],s:[1,1,.75],j:.009});
      for(const side of [-1,1]){
        H.add(SPH(.009,12,8),'#4e4135',{p:[-.117,.084,z+side*.073],s:[.9,1,.48],j:0});
        H.add(SPH(.081,18,12),wing,{p:[.032,-.052,z+side*.105],
          s:[1.08,.63,.24],r:[0,0,.19],j:.007});
      }
      const grip=new THREE.CatmullRomCurve3([
        [.128,.040,z],[.183,.066,z],[.214,.038,z],
        [.215,-.025,z],[.184,-.076,z],[.154,-.092,z]
      ].map(p=>new THREE.Vector3(...p)));
      H.add(new THREE.TubeGeometry(grip,22,.018,10,false),cream,{j:.009});
    }
    else if(k==='swallowTambourine'){
      const wood='#d7af78',brass='#bda064',ivory='#eee0bf',blue='#6f8aa2';
      const x=.054,y=.134,z=.112;
      const rim=[[.153,-.025],[.163,-.026],[.172,-.021],[.173,.019],
        [.168,.026],[.155,.026],[.152,.020],[.152,-.022],[.153,-.025]]
        .map(p=>new THREE.Vector2(...p));
      H.add(new THREE.LatheGeometry(rim,48),wood,{p:[x,y,z],r:[Math.PI/2,0,0],j:.016});
      H.add(CYL(.154,.154,.008,48),ivory,{p:[x,y,z+.018],r:[Math.PI/2,0,0],j:.010});
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2;
        const px=x+.174*Math.cos(a),py=y+.174*Math.sin(a);
        for(const dz of [-.012,.009]){
          H.add(SPH(.040,16,10),brass,{p:[px,py,z+dz],s:[1,1,.21],j:.012});
        }
        H.add(CYL(.004,.004,.043,8),wood,{p:[px,py,z-.001],r:[Math.PI/2,0,0],j:.007});
      }
      const bird=new THREE.Shape();
      bird.moveTo(.064,.011);
      bird.quadraticCurveTo(.051,.026,.033,.022);
      bird.quadraticCurveTo(.026,.063,-.021,.081);
      bird.quadraticCurveTo(-.004,.052,.001,.027);
      bird.quadraticCurveTo(-.020,.016,-.080,.022);
      bird.lineTo(-.037,.003);
      bird.lineTo(-.080,-.023);
      bird.quadraticCurveTo(-.037,-.016,-.014,-.009);
      bird.quadraticCurveTo(-.024,-.041,-.035,-.057);
      bird.quadraticCurveTo(.014,-.046,.029,-.019);
      bird.quadraticCurveTo(.052,-.019,.054,.002);
      bird.lineTo(.064,.011);
      H.add(new THREE.ShapeGeometry(bird,10),blue,{p:[x,y,z+.023],j:.006});
      H.add(SPH(.0025,8,6),'#3b4b58',{p:[x+.049,y+.011,z+.024],j:0});
    }
    else if(k==='amberLeafLens'){
      const amber='#cf9144',vein='#b57736',walnut='#785039',y=.334,z=.137;
      const leaf=new THREE.Shape();
      leaf.moveTo(-.030,-.156);
      leaf.bezierCurveTo(-.104,-.148,-.181,-.078,-.173,-.018);
      leaf.quadraticCurveTo(-.187,.017,-.155,.027);
      leaf.quadraticCurveTo(-.166,.065,-.116,.091);
      leaf.quadraticCurveTo(-.103,.135,-.044,.148);
      leaf.quadraticCurveTo(.012,.173,.088,.210);
      leaf.quadraticCurveTo(.081,.153,.116,.126);
      leaf.quadraticCurveTo(.170,.092,.159,.044);
      leaf.quadraticCurveTo(.181,.025,.167,-.025);
      leaf.bezierCurveTo(.160,-.093,.085,-.148,.031,-.153);
      leaf.quadraticCurveTo(.018,-.162,.017,-.173);
      leaf.lineTo(-.023,-.173);
      leaf.quadraticCurveTo(-.025,-.161,-.030,-.156);
      const opening=new THREE.Path();
      opening.absellipse(0,0,.125,.120,0,Math.PI*2,true);
      leaf.holes.push(opening);
      H.add(new THREE.ExtrudeGeometry(leaf,{depth:.022,bevelEnabled:true,
        bevelThickness:.005,bevelSize:.005,bevelSegments:3,curveSegments:10}),
        amber,{p:[0,y,z],j:.014});
      const grip=[[0,-.154],[.023,-.149],[.032,-.128],[.032,-.084],
        [.025,.042],[.024,.126],[.020,.160],[0,.160]].map(p=>new THREE.Vector2(...p));
      H.add(new THREE.LatheGeometry(grip,24),walnut,{p:[-.004,0,z+.007],j:.017});
      H.add(SPH(.038,16,10),amber,{p:[-.003,.159,z+.009],s:[1,.53,.57],j:.009});
      for(const [ax,ay,bx,by] of [[.027,.122,.075,.181],[-.008,.124,-.034,.149],
        [.106,.084,.143,.103],[-.127,.049,-.148,.065],[.104,-.088,.137,-.067],
        [-.111,-.078,-.143,-.054],[-.017,-.148,-.055,-.126]]){
        H.add(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(ax,y+ay,z+.025),
          new THREE.Vector3(bx,y+by,z+.025)),1,.0025,6,false),vein,{j:.004});
      }
    }
    else if(k==='mapleCoinPurse'){
      const felt=L.maplePurseColor==='red'?'#ac4135':'#ce8e30';
      const stitch=shade(felt,13),strap='#884e34',brass='#b18b50';
      const y=-.193,z=.097;
      const outline=[[0,.155],[.039,.102],[.081,.094],[.097,.054],[.166,.078],
        [.155,.019],[.174,-.004],[.121,-.036],[.149,-.075],[.086,-.078],
        [.063,-.100],[.024,-.081],[.012,-.131],[-.014,-.131],[-.023,-.081],
        [-.062,-.100],[-.086,-.078],[-.149,-.075],[-.121,-.036],[-.174,-.004],
        [-.155,.019],[-.166,.078],[-.097,.054],[-.081,.094],[-.039,.102]];
      const shape=new THREE.Shape();
      const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
      shape.moveTo(...midpoint(outline.at(-1),outline[0]));
      for(let i=0;i<outline.length;i++){
        const a=outline[i],b=outline[(i+1)%outline.length];
        shape.quadraticCurveTo(...a,...midpoint(a,b));
      }
      shape.closePath();
      H.add(new THREE.ExtrudeGeometry(shape,{depth:.036,bevelEnabled:true,
        bevelThickness:.007,bevelSize:.007,bevelSegments:3,curveSegments:8}),
        felt,{p:[0,y,z],j:.018});
      const tube=(points,r,color)=>H.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        points.map(([x,h,d])=>new THREE.Vector3(x,h,d))),points.length*5,r,7,false),color,{j:.010});
      const vein=(points)=>tube(points.map(([x,h])=>[x,y+h,z+.039]),.004,stitch);
      vein([[0,-.096],[-.002,.004],[0,.123]]);
      for(const side of [-1,1]){
        vein([[0,-.055],[side*.061,-.020],[side*.128,.048]]);
        vein([[0,.044],[side*.025,.061],[side*.052,.081]]);
        vein([[side*.042,-.030],[side*.075,-.044],[side*.110,-.061]]);
        vein([[side*.072,-.007],[side*.083,.011],[side*.092,.029]]);
      }
      const edge=shape.getSpacedPoints(62);
      for(let i=1;i<edge.length;i++){
        const a=edge[i-1],b=edge[i];
        H.add(CAP(.0014,.0055),stitch,{p:[.95*(a.x+b.x)/2,y+.94*(a.y+b.y)/2,z+.038],
          r:[0,0,Math.atan2(b.y-a.y,b.x-a.x)-Math.PI/2],j:0});
      }
      const zip=[[.028,.119],[.051,.100],[.075,.094],[.087,.077]];
      tube(zip.map(([x,h])=>[x,y+h,z+.019]),.004,brass);
      H.add(CAP(.004,.025),brass,{p:[.093,y+.059,z+.029],r:[0,0,.34],j:.010});
      H.add(new THREE.TorusGeometry(.013,.0035,8,18),brass,{p:[-.056,y+.107,z+.017],j:.007});
      tube([[-.056,y+.119,z+.017],[-.052,.041,z+.025],[-.016,.093,z+.017],
        [.013,.084,z+.018],[.010,.052,z+.026],[-.056,y+.119,z+.017]],.007,strap);
    }
    else if(k==='birdingBinoculars'){
      const colors={navy:'#48526e',sage:'#85865e',brick:'#aa6755',lavender:'#a48da4'};
      const ceramic=colors[L.binocularColor]||colors.navy;
      const cream='#ebd4ad',ochre='#c28d4b',glass='#404743',z=.141;
      const barrel=[[.047,-.115],[.058,-.108],[.062,-.087],[.063,-.052],
        [.072,.026],[.079,.075],[.078,.102],[.061,.104],[.051,-.105],[.047,-.115]]
        .map(p=>new THREE.Vector2(...p));
      for(const x of [-.081,.081]){
        H.add(new THREE.LatheGeometry(barrel,32),ceramic,{p:[x,.026,z],r:[Math.PI/2,0,0],j:.014});
        for(const [end,radius,lens] of [[-.112,.053,.040],[.103,.073,.057]]){
          H.add(new THREE.TorusGeometry(radius,.009,9,28),cream,{p:[x,.026,z+end],j:.009});
          H.add(SPH(lens,18,12),glass,{p:[x,.026,z+end*.97],s:[1,1,.22],j:.006});
        }
        H.add(SPH(.009,10,8),'#87948d',{p:[x+.014,.041,z+.116],s:[.7,1,.23],j:0});
        for(const [dx,dz,tilt] of [[-.014,.058,-.7],[0,.072,0],[.014,.058,.7]]){
          H.add(SPH(.013,10,8),cream,{p:[x+dx,.098,z+dz],s:[.42,.22,1],r:[0,tilt,0],j:0});
        }
      }
      H.add(CYL(.027,.027,.090,18),ochre,{p:[0,.033,z-.012],r:[Math.PI/2,0,0],j:.009});
      H.add(SPH(.025,14,10),ochre,{p:[0,.033,z+.036],s:[1,1,.42],j:.008});
      H.add(new THREE.TorusGeometry(.018,.0045,8,16),ochre,{p:[.145,.025,z-.050],j:.008});
      const loop=new THREE.CatmullRomCurve3([
        [.147,.022,z-.051],[.165,-.048,z-.037],[.186,-.125,z-.04],
        [.172,-.157,z-.047],[.147,-.128,z-.057],[.139,-.063,z-.054],[.147,.022,z-.051]
      ].map(p=>new THREE.Vector3(...p)));
      H.add(new THREE.TubeGeometry(loop,28,.0065,8,false),cream,{j:.012});
    }
    else if(k==='fieldCamera'){
      const sage='#8c9267',leather='#a66443',cream='#eedec0',glass='#493a32';
      const z=.082;
      const box=(w,h,d,r)=>{
        const path=new THREE.Shape(),x=w/2,y=h/2;
        path.moveTo(-x+r,-y);
        path.lineTo(x-r,-y);path.quadraticCurveTo(x,-y,x,-y+r);
        path.lineTo(x,y-r);path.quadraticCurveTo(x,y,x-r,y);
        path.lineTo(-x+r,y);path.quadraticCurveTo(-x,y,-x,y-r);
        path.lineTo(-x,-y+r);path.quadraticCurveTo(-x,-y,-x+r,-y);
        return new THREE.ExtrudeGeometry(path,{depth:d,bevelEnabled:true,
          bevelSize:.006,bevelThickness:.005,bevelSegments:3,curveSegments:8});
      };
      H.add(box(.257,.208,.087,.027),sage,{p:[0,0,z],j:.015});
      H.add(box(.260,.108,.093,.019),leather,{p:[0,-.021,z-.003],j:.016});
      H.add(CYL(.060,.060,.018,28),cream,{p:[.015,-.014,z+.093],r:[Math.PI/2,0,0],j:.007});
      H.add(new THREE.TorusGeometry(.054,.008,8,28),cream,{p:[.015,-.014,z+.105],j:.006});
      H.add(SPH(.048,24,14),glass,{p:[.015,-.014,z+.103],s:[1,1,.31],j:.004});
      H.add(SPH(.021,12,8),'#68574b',{p:[.023,.001,z+.115],s:[.52,.45,.18],j:0});
      H.add(box(.033,.020,.003,.005),cream,{p:[.087,.068,z+.083],j:.006});
      H.add(SPH(.025,14,8),cream,{p:[-.069,.110,z+.040],s:[1,.35,.79],j:.008});
      for(const y of [-.063,.020]){
        for(let i=0;i<13;i++){
          const x=-.103+i*.017;
          if((x-.015)**2+(y+.014)**2<.064**2)continue;
          H.add(CAP(.0018,.007),cream,{p:[x,y,z+.093],r:[0,0,Math.PI/2],j:0});
        }
      }
      H.add(new THREE.TorusGeometry(.017,.004,8,16),'#aa8c54',{p:[-.138,.052,z+.026],j:.008});
      const strap=new THREE.CatmullRomCurve3([
        [-.140,.050,z+.028],[-.166,-.017,z+.028],[-.194,-.103,z+.010],
        [-.190,-.151,z+.004],[-.161,-.144,z+.006],[-.147,-.078,z+.018],[-.140,.050,z+.028]
      ].map(p=>new THREE.Vector3(...p)));
      H.add(new THREE.TubeGeometry(strap,28,.006,8,false),cream,{j:.012});
    }
    else if(k==='mountainCampMug'){
      const blue='#68889c',cream='#efdfbc',wood='#ca995f',x=.144,z=.097;
      const profile=[[0,-.134],[.094,-.134],[.108,-.128],[.116,-.114],
        [.116,.086],[.107,.086],[.105,-.106],[.096,-.119],[0,-.119]];
      H.add(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),48),blue,
        {p:[x,0,z],j:.014});
      H.add(new THREE.TorusGeometry(.112,.009,9,48),cream,
        {p:[x,.086,z],r:[Math.PI/2,0,0],j:.010});
      const handle=new THREE.CatmullRomCurve3([
        [.035,.053,z],[.007,.053,z],[-.024,.032,z],[-.035,-.012,z],
        [-.023,-.057,z],[.005,-.076,z],[.036,-.077,z]
      ].map(p=>new THREE.Vector3(...p)));
      H.add(new THREE.TubeGeometry(handle,24,.015,10,false),wood,{j:.012});
      for(const y of [-.076,.051]){
        H.add(SPH(.017,12,8),blue,{p:[x-.110,y,z],s:[.60,1,1],j:.006});
        H.add(SPH(.007,10,8),cream,{p:[x-.115,y,z+.015],s:[.8,1,.65],j:.006});
      }
      const peaks=[[-.081,-.050],[-.049,-.012],[-.034,-.022],[0,.025],
        [.033,-.018],[.047,-.010],[.079,-.050],[.048,-.033],[.031,-.044],
        [.015,-.021],[.002,-.052],[-.011,-.026],[-.029,-.042],[-.047,-.030]];
      const mountain=new THREE.Shape();
      peaks.forEach(([u,v],i)=>i===0?mountain.moveTo(u,v):mountain.lineTo(u,v));
      mountain.closePath();
      const paint=new THREE.ShapeGeometry(mountain,12);
      const points=paint.attributes.position;
      // Subdivide the emblem onto the curved wall so the center stays visible.
      const mesh=new THREE.BufferGeometry();
      const coordinates=[];
      const point=(i)=>[points.getX(i),points.getY(i)];
      const emit=(a,b,c)=>{for(const [u,v] of [a,b,c])coordinates.push(u,v,Math.sqrt(.116**2-u*u)+.0025);};
      const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
      const divide=(a,b,c,depth)=>{
        if(depth===0){emit(a,b,c);return;}
        const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
        divide(a,ab,ca,depth-1);divide(ab,b,bc,depth-1);
        divide(ca,bc,c,depth-1);divide(ab,bc,ca,depth-1);
      };
      for(let i=0;i<paint.index.count;i+=3){
        divide(point(paint.index.getX(i)),point(paint.index.getX(i+1)),point(paint.index.getX(i+2)),2);
      }
      mesh.setAttribute('position',new THREE.Float32BufferAttribute(coordinates,3));
      mesh.computeVertexNormals();
      H.add(mesh,cream,{p:[x,0,z],j:0});
    }
    else if(k==='chamomileWristPouch'){
      const linen='#af92b8',thread='#eddbc0',stem='#879365',x=.048,y=-.249,z=.099;
      const outline=new THREE.Shape();
      outline.moveTo(-.081,-.112);
      outline.lineTo(.081,-.112);
      outline.quadraticCurveTo(.116,-.112,.116,-.077);
      outline.lineTo(.116,.077);
      outline.quadraticCurveTo(.116,.112,.081,.112);
      outline.lineTo(-.081,.112);
      outline.quadraticCurveTo(-.116,.112,-.116,.077);
      outline.lineTo(-.116,-.077);
      outline.quadraticCurveTo(-.116,-.112,-.081,-.112);
      H.add(new THREE.ExtrudeGeometry(outline,{depth:.048,bevelEnabled:true,
        bevelSize:.010,bevelThickness:.009,bevelSegments:3,curveSegments:8}),
        linen,{p:[x,y,z],j:.018});
      const edge=outline.getSpacedPoints(42);
      for(let i=1;i<edge.length;i++){
        const a=edge[i-1],b=edge[i];
        H.add(CAP(.0016,.007),thread,{p:[x+.9*(a.x+b.x)/2,y+.9*(a.y+b.y)/2,z+.049],
          r:[0,0,Math.atan2(b.y-a.y,b.x-a.x)-Math.PI/2],j:0});
      }
      const strap=new THREE.CatmullRomCurve3([
        [-.037,-.138,.130],[-.084,-.072,.092],[-.076,.047,.045],
        [-.026,.088,.067],[.009,.036,.110],[-.024,-.132,.138]
      ].map(p=>new THREE.Vector3(...p)));
      H.add(new THREE.TubeGeometry(strap,30,.011,8,false),thread,{j:.011});
      const face=z+.052;
      for(const [fx,fy,r] of [[.034,-.054,.012],[.054,-.016,.014],[.078,-.043,.009]]){
        const stalk=new THREE.LineCurve3(new THREE.Vector3(x+.042,y-.087,face),
          new THREE.Vector3(x+fx,y+fy,face));
        H.add(new THREE.TubeGeometry(stalk,1,.0018,6,false),stem,{j:0});
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3;
          H.add(SPH(r*.53,8,6),thread,{p:[x+fx+r*Math.sin(a),y+fy+r*Math.cos(a),face],
            s:[.59,1,.36],r:[0,0,-a],j:0});
        }
        H.add(SPH(r*.43,10,6),'#d8a252',{p:[x+fx,y+fy,face+.002],s:[1,1,.46],j:0});
      }
    }
    else if(k==='cloudHandMirror'){
      const blue='#98b9cc',ivory='#f0e3c9',z=.070;
      const cloud=new THREE.Shape();
      cloud.moveTo(0,-.126);
      cloud.bezierCurveTo(-.035,-.126,-.065,-.117,-.082,-.102);
      cloud.bezierCurveTo(-.187,-.143,-.245,-.033,-.171,.022);
      cloud.bezierCurveTo(-.175,.073,-.134,.110,-.087,.104);
      cloud.bezierCurveTo(-.053,.193,.053,.193,.087,.104);
      cloud.bezierCurveTo(.134,.110,.175,.073,.171,.022);
      cloud.bezierCurveTo(.245,-.033,.187,-.143,.082,-.102);
      cloud.bezierCurveTo(.065,-.117,.035,-.126,0,-.126);
      const rounded=(shape,depth)=>new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,
        bevelSize:.006,bevelThickness:.005,bevelSegments:3,curveSegments:12});
      H.add(rounded(cloud,.035),blue,{p:[0,.283,z],j:.010});
      H.add(rounded(cloud,.002),'#abb2b5',{p:[0,.283,z+.035],s:[.848,.848,1],j:.003});
      H.add(new THREE.ShapeGeometry(cloud,16),(x,y)=>{
        const glow=Math.max(0,1-Math.abs(x-y*.70)*8);
        return '#'+new THREE.Color('#b7c2cb').lerp(new THREE.Color('#eaf0f0'),glow).getHexString();
      },{p:[0,.283,z+.044],s:[.825,.825,1],j:0});
      const grip=new THREE.Shape();
      grip.moveTo(-.046,.170);
      grip.bezierCurveTo(-.018,.117,-.026,.059,-.045,-.012);
      grip.bezierCurveTo(-.083,-.146,.083,-.146,.045,-.012);
      grip.bezierCurveTo(.026,.059,.018,.117,.046,.170);
      grip.closePath();
      H.add(rounded(grip,.035),blue,{p:[0,0,z],j:.010});
      const moon=new THREE.Shape();
      moon.moveTo(.012,.021);
      moon.bezierCurveTo(-.024,.032,-.037,-.011,-.013,-.021);
      moon.bezierCurveTo(.002,-.030,.016,-.019,.019,-.010);
      moon.bezierCurveTo(-.004,-.022,-.017,.006,.012,.021);
      H.add(new THREE.ShapeGeometry(moon,12),ivory,{p:[0,-.058,z+.041],j:0});
    }
    else if(k==='acornTeaFlask'){
      const cream='#ecdbc1',wood='#a66c43',sage='#87936a',z=.15;
      const body=[[0,-.250],[.045,-.246],[.081,-.220],[.109,-.178],
        [.127,-.125],[.133,-.065],[.130,-.029],[.113,-.019],[0,-.019]];
      H.add(new THREE.LatheGeometry(body.map(p=>new THREE.Vector2(...p)),36),cream,{p:[0,0,z],j:.009});
      const cap=[[0,-.025],[.126,-.025],[.144,-.014],[.147,.011],[.141,.043],
        [.124,.072],[.092,.096],[.048,.109],[.045,.132],[.036,.141],[0,.141]];
      const top=new THREE.LatheGeometry(cap.map(p=>new THREE.Vector2(...p)),96);
      const positions=top.attributes.position;
      for(let i=0;i<positions.count;i++){
        const x=positions.getX(i),y=positions.getY(i),depth=positions.getZ(i);
        const rib=y<.108?.025*Math.cos(32*Math.atan2(x,depth)):0;
        positions.setXYZ(i,x*(1+rib),y,depth*(1+rib));
      }
      H.add(smoothN(top),wood,{p:[0,0,z],j:.011});
      const loop=new THREE.CatmullRomCurve3([
        [-.017,.134,z],[-.044,.225,z-.015],[-.033,.269,z-.025],
        [.014,.274,z-.025],[.044,.227,z-.015],[.017,.134,z]
      ].map(p=>new THREE.Vector3(...p)));
      H.add(new THREE.TubeGeometry(loop,24,.011,8,false),sage,{j:.011});
      const sprig=new THREE.CatmullRomCurve3([
        [-.023,-.164,.275],[-.004,-.135,.283],[.009,-.103,.283]
      ].map(p=>new THREE.Vector3(...p)));
      H.add(new THREE.TubeGeometry(sprig,10,.0026,6,false),'#c7a987',{j:0});
      for(const [x,y,angle] of [[-.023,-.129,.67],[.019,-.118,-.82],[.011,-.095,-.16]]){
        H.add(SPH(.019,12,8),'#cfb492',{p:[x,y,.280],s:[.43,1,.23],r:[0,0,angle],j:.003});
      }
    }
    else if(k==='smallBugNet'){
      const wood='#c69360',willow='#dec199',cream='#f2e3c5',sage='#929d76';
      const z=.045,center=.605,rx=.213,ry=.264;
      H.add(CAP(.032,.41),wood,{p:[0,.122,z],j:.012});
      const netPoint=(a,t)=>{
        const fold=Math.sin(6*a)*Math.sin(Math.PI*t);
        return new THREE.Vector3(rx*Math.cos(a)*(1-t),
          center+ry*Math.sin(a)*(1-t)-.18*t,
          z-.235*Math.sin(t*Math.PI/2)+.023*fold);
      };
      const ring=(t)=>Array.from({length:32},(_,i)=>netPoint(i*Math.PI/16,t));
      const tube=(points,r,color,closed=false)=>H.add(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points,closed),points.length*2,r,6,closed),color,{j:.005});
      tube(ring(0),.018,willow,true);
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12;
        tube(Array.from({length:8},(_,j)=>netPoint(a,j/7)),.0018,cream);
      }
      for(let i=1;i<12;i++)tube(ring(i/12),.0017,cream,true);
      for(let i=0;i<5;i++){
        H.add(new THREE.TorusGeometry(.033,.005,7,16),sage,
          {p:[0,.308+i*.009,z],r:[Math.PI/2,0,.1*i],j:.006});
      }
    }
    else if(k==='mapleHandbell'){
      const wood='#cc975b',ceramic='#f0dfbe',sage='#929966',z=.128;
      // A closed profile gives the bell both an outer shell and a hollow interior.
      const profile=[[0,-.047],[.055,-.069],[.083,-.109],[.118,-.169],
        [.154,-.247],[.168,-.290],[.169,-.306],[.158,-.318],[.147,-.313],
        [.143,-.291],[.130,-.248],[.101,-.180],[.066,-.113],[.040,-.090],[0,-.084]];
      H.add(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),40),ceramic,
        {p:[0,0,z],j:.011});
      const handle=[[0,-.064],[.047,-.064],[.055,-.049],[.050,-.032],
        [.040,-.025],[.038,.010],[.045,.055],[.063,.099],[.064,.125],
        [.054,.150],[.033,.169],[0,.178]];
      H.add(new THREE.LatheGeometry(handle.map(([r,y])=>new THREE.Vector2(r,y)),24),wood,
        {p:[0,0,z],j:.013});
      H.add(CYL(.009,.009,.213,10),wood,{p:[0,-.197,z],j:.007});
      H.add(SPH(.023,14,10),wood,{p:[0,-.305,z],j:.010});
      const leaf=[[-.004,-.024],[-.016,-.013],[-.032,-.017],[-.028,-.003],[-.045,.009],
        [-.030,.013],[-.033,.028],[-.016,.019],[-.011,.037],[.001,.026],[.007,.048],
        [.017,.026],[.028,.034],[.026,.017],[.043,.021],[.035,.009],[.049,.003],
        [.029,-.010],[.035,-.020],[.017,-.018],[.008,-.027],[.001,-.026],
        [-.009,-.039],[-.020,-.044],[-.023,-.040],[-.013,-.034]];
      const positions=leaf.flatMap(([x,y])=>{
        const bodyY=-.196+y;
        const i=profile.findIndex(([,height])=>height<=bodyY);
        const [r0,y0]=profile[i-1],[r1,y1]=profile[i];
        const radius=r0+(r1-r0)*(bodyY-y0)/(y1-y0);
        return [x,bodyY,z+Math.sqrt(radius*radius-x*x)+.009];
      });
      const triangles=THREE.ShapeUtils.triangulateShape(leaf.map(([x,y])=>new THREE.Vector2(x,y)),[]);
      const decal=new THREE.BufferGeometry();
      decal.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      decal.setIndex(triangles.flat());
      decal.computeVertexNormals();
      H.add(decal,sage,{j:0});
    }
    else if(k==='wristCompass'){
      const brass='#b8894d',rim='#d0a663',dial='#f3e0b7',needle='#788255';
      const x=-.075,y=-.233,z=.090;
      // The grip origin is at the palm. The loop sits above it at the wrist.
      const band=(a,offset=0)=>new THREE.Vector3(.108*Math.cos(a),.096+offset-.023*Math.cos(a),.090*Math.sin(a));
      for(let strand=0;strand<2;strand++){
        const points=Array.from({length:48},(_,i)=>{
          const a=i*Math.PI/24;
          return band(a,.008*Math.sin(8*a+strand*Math.PI));
        });
        H.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),72,.009,7,true),
          strand?'#dbc19b':'#cbaa80',{j:.006});
      }
      const drop=[band(2.45),new THREE.Vector3(-.126,.007,.076),
        new THREE.Vector3(-.117,-.089,.080),new THREE.Vector3(x,-.124,z)];
      H.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(drop),20,.012,8,false),'#d6bb90',{j:.008});
      H.add(new THREE.TorusGeometry(.023,.006,8,16),rim,{p:[x,-.128,z],j:.007});
      H.add(CYL(.085,.085,.035,24),brass,{p:[x,y,z],r:[Math.PI/2,0,0],j:.009});
      for(const side of [-1,1]){
        const face=z+side*.019;
        H.add(new THREE.TorusGeometry(.077,.009,8,28),rim,{p:[x,y,face],j:.008});
        H.add(CYL(.071,.071,.006,24),dial,{p:[x,y,face],r:[Math.PI/2,0,0],j:.004});
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          H.add(BOX(.005,.013,.004),'#a57d52',
            {p:[x+.056*Math.sin(a),y+.056*Math.cos(a),face+side*.005],r:[0,0,-a],j:0});
        }
        const pointer=new THREE.Shape();
        pointer.moveTo(-.030,-.040);
        pointer.lineTo(-.009,.005);
        pointer.lineTo(.030,.040);
        pointer.lineTo(.009,-.005);
        pointer.closePath();
        H.add(new THREE.ExtrudeGeometry(pointer,{depth:.003,bevelEnabled:false}),needle,
          {p:[x,y,face+side*.006],j:0});
        H.add(SPH(.012,12,8),rim,{p:[x,y,face+side*.009],s:[1,1,.52],j:0});
      }
    }
    else if(k==='swallowKite'){
      const wood='#bc8247', thread='#e9d9b0', linen='#dfc49a', brick='#a34c34';
      const tube=(points,r,color)=>H.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        points.map(p=>new THREE.Vector3(...p))),24,r,7,false),color,{j:.012});
      const spool=new THREE.LatheGeometry([[0,-.108],[.089,-.108],[.109,-.093],
        [.109,-.069],[.085,-.056],[.051,-.053],[.051,.053],[.085,.056],
        [.109,.069],[.109,.093],[.089,.108],[0,.108]].map(p=>new THREE.Vector2(...p)),24);
      H.add(spool,wood,{p:[0,-.075,.11],j:.018});
      for(let i=0;i<7;i++){
        H.add(new THREE.TorusGeometry(.055,.008,8,24),thread,
          {p:[0,-.12+i*.015,.11],r:[Math.PI/2,0,0],j:.008});
      }
      const x=-1.36,y=1.79,z=.42;
      const point=(dx,dy,dz=0)=>[x+dx,y+dy,z+dz];
      const sail=new THREE.Shape();
      sail.moveTo(0,.48);
      sail.lineTo(.443,.033);
      sail.quadraticCurveTo(.468,.010,.443,-.017);
      sail.lineTo(.019,-.586);
      sail.quadraticCurveTo(0,-.612,-.019,-.586);
      sail.lineTo(-.443,-.017);
      sail.quadraticCurveTo(-.468,.010,-.443,.033);
      sail.closePath();
      H.add(new THREE.ExtrudeGeometry(sail,{depth:.014,bevelEnabled:false,curveSegments:8}),
        linen,{p:point(0,0),j:.022});
      for(const dz of [.019,-.006]){
        tube([point(0,.476,dz),point(0,-.592,dz)],.014,'#c8a16b');
        tube([point(-.441,.010,dz),point(.441,.010,dz)],.014,'#c8a16b');
      }
      const swallow=new THREE.Shape();
      swallow.moveTo(.235,.057);
      swallow.quadraticCurveTo(.185,.081,.158,.072);
      swallow.quadraticCurveTo(.102,.125,.039,.067);
      swallow.quadraticCurveTo(.002,.204,-.176,.207);
      swallow.quadraticCurveTo(-.083,.136,-.059,.045);
      swallow.lineTo(-.244,.082);
      swallow.lineTo(-.155,.013);
      swallow.lineTo(-.248,-.060);
      swallow.quadraticCurveTo(-.141,-.031,-.077,-.019);
      swallow.quadraticCurveTo(-.101,-.120,-.175,-.187);
      swallow.quadraticCurveTo(-.029,-.155,.060,-.062);
      swallow.quadraticCurveTo(.149,-.050,.179,.031);
      swallow.closePath();
      H.add(new THREE.ExtrudeGeometry(swallow,{depth:.009,bevelEnabled:false,curveSegments:10}),
        brick,{p:point(0,0,.027),j:.022});
      tube([[-.062,-.080,.12],[-.441,.17,.16],[-.865,.63,.27],point(0,-.58)],.009,thread);
      tube([point(0,-.58),point(-.06,-.76),point(.003,-.93),point(.056,-1.07)],.013,thread);
      for(const [dx,dy] of [[-.052,-.74],[.006,-.94]]){
        for(const side of [-1,1]){
          H.add(SPH(1,12,8),brick,{p:point(dx+side*.053,dy,.006),
            s:[.065,.036,.022],r:[0,0,side*.26],j:.02});
        }
        H.add(SPH(.025,12,8),brick,{p:point(dx,dy,.014),j:.014});
      }
    }
    else if(k==='starlightMushroomLantern'){
      const colors={brick:'#b85f3e',sage:'#818a65',plum:'#855665'};
      const cap=colors[L.starlightLanternColor]||colors.brick,wood='#654331';
      const z=.16;
      const lathe=(points,color)=>H.add(new THREE.LatheGeometry(
        points.map(p=>new THREE.Vector2(...p)),48),color,{p:[0,0,z],j:.022});
      lathe([[0,-.54],[.095,-.54],[.126,-.517],[.136,-.47],[.130,-.426],
        [.113,-.382],[.104,-.337],[0,-.328]],'#eee0be');
      lathe([[0,-.361],[.147,-.36],[.178,-.352],[.193,-.334],[.191,-.314],
        [.177,-.288],[.148,-.252],[.122,-.213],[.098,-.186],[.064,-.164],
        [.031,-.152],[0,-.150]],cap);
      const grip=[[-.107,-.198,z],[-.111,-.112,z],[-.077,-.043,z],[0,-.019,z],
        [.077,-.043,z],[.111,-.112,z],[.107,-.198,z]];
      H.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        grip.map(p=>new THREE.Vector3(...p))),32,.018,10,false),wood,{j:.024});
      for(const side of [-1,1]){
        H.add(SPH(.031,14,10),cap,{p:[side*.106,-.196,z],s:[1,1.17,.95],j:.018});
      }
    }
    else if(k==='waveOcarina'){
      const glaze='#aec6ae',blue='#3e639b',cord='#ecdfc0';
      const y=-.112,z=.16,rx=.168,ry=.091,rz=.086;
      H.add(SPH(1,30,20),glaze,{p:[0,y,z],s:[rx,ry,rz],j:.016});
      H.add(SPH(1,20,14),glaze,{p:[.145,y+.040,z-.004],
        s:[.087,.040,.043],r:[0,0,.32],j:.016});
      H.add(SPH(1,14,10),'#4f6556',{p:[.221,y+.065,z],
        s:[.010,.012,.024],r:[0,0,.32],j:.008});
      const surface=(px,py)=>z+rz*Math.sqrt(Math.max(0,1-(px/rx)**2-(py/ry)**2));
      for(const [px,py,r] of [[-.087,.035,.012],[-.034,.046,.014],[.030,.047,.012],
        [-.046,-.008,.010],[.014,.001,.012],[.079,.011,.010]]){
        const pz=surface(px,py);
        H.add(SPH(1,16,10),'#445c51',{p:[px,y+py,pz+.001],s:[r,r,.004],j:.008});
      }
      const wave=[[-.126,-.024],[-.102,-.010],[-.078,-.012],[-.068,-.025],
        [-.075,-.045],[-.048,-.054],[.001,-.037],[.052,-.031],[.101,-.039],[.130,-.022]];
      const stroke=new THREE.CatmullRomCurve3(wave.map(([px,py])=>
        new THREE.Vector3(px,y+py,surface(px,py)+.002)));
      H.add(new THREE.TubeGeometry(stroke,36,.0048,8,false),blue,{j:.012});
      const loop=[[-.148,-.106,.184],[-.193,-.139,.201],[-.217,-.239,.223],
        [-.178,-.267,.226],[-.148,-.238,.214],[-.170,-.149,.201],[-.148,-.106,.184]];
      H.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        loop.map(p=>new THREE.Vector3(...p))),30,.008,8,false),cord,{j:.011});
      H.add(SPH(.014,12,8),cord,{p:[-.169,-.133,.194],j:.012});
    }
    else if(k==='daisyTrowel'){
      const sage='#8c9b6d',wood='#c18b4d',linen='#e1ceaa',z=.125;
      H.add(CAP(.043,.219),wood,{p:[0,-.043,z],j:.020});
      const blade=new THREE.Shape();
      blade.moveTo(-.040,-.183);
      blade.lineTo(.040,-.183);
      blade.lineTo(.041,-.231);
      blade.bezierCurveTo(.048,-.252,.105,-.231,.130,-.290);
      blade.bezierCurveTo(.160,-.397,.095,-.533,.013,-.589);
      blade.quadraticCurveTo(0,-.599,-.013,-.589);
      blade.bezierCurveTo(-.095,-.533,-.160,-.397,-.130,-.290);
      blade.bezierCurveTo(-.105,-.231,-.048,-.252,-.041,-.231);
      blade.closePath();
      const shell=new THREE.ExtrudeGeometry(blade,{depth:.013,bevelEnabled:true,
        bevelSize:.006,bevelThickness:.005,bevelSegments:3,curveSegments:16});
      const scoopedDepth=x=>.84*x*x;
      const pos=shell.attributes.position;
      for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)+scoopedDepth(pos.getX(i)));
      shell.computeVertexNormals();
      H.add(shell,sage,{p:[0,0,z],j:.013});
      const flowerY=-.304;
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,x=.022*Math.sin(a);
        H.add(SPH(1,12,8),'#f4e5c3',
          {p:[x,flowerY+.022*Math.cos(a),z+.014+scoopedDepth(x)],
            s:[.006,.014,.0029],r:[0,0,-a],j:.007});
      }
      H.add(SPH(.011,14,9),'#caa048',{p:[0,flowerY,z+.016],s:[1,1,.41],j:.007});
      const loop=[[0,.087,z+.036],[-.039,.074,z+.061],[-.076,.027,z+.074],
        [-.051,.004,z+.065],[-.024,.046,z+.049],[0,.087,z+.036]];
      H.add(SPH(.011,12,8),'#785332',{p:[0,.086,z+.035],s:[1,1,.4],j:.010});
      H.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        loop.map(p=>new THREE.Vector3(...p))),28,.006,8,false),linen,{j:.012});
    }
    else if(k==='picnicThermos'){
      const palettes={
        tomato:['#b64434','#cf7863'],sage:['#798762','#a4ac87'],sky:['#6997b7','#9eb8c8']
      };
      const [color,mid]=palettes[L.thermosColor]||palettes.tomato;
      const cream='#f4deb1',linen='#d9bf96',z=.15;
      const lathe=(points,paint,segments=48)=>H.add(new THREE.LatheGeometry(
        points.map(p=>new THREE.Vector2(...p)),segments),paint,{p:[0,0,z],j:.013});
      lathe([[0,-.415],[.095,-.415],[.112,-.402],[.113,-.190],
        [.112,-.159],[.100,-.126],[.079,-.103],[.080,-.082],[0,-.082]],cream);
      lathe([[0,-.102],[.086,-.102],[.093,-.097],[.093,-.087],[.083,-.081],[0,-.081]],'#f8e8ca');
      lathe([[0,-.086],[.087,-.086],[.090,-.077],[.088,-.019],[.080,-.002],
        [.061,.004],[0,.004]],color);
      const check=(x,y,pz)=>{
        const around=Math.floor((Math.atan2(x,pz-z)+Math.PI)/(2*Math.PI)*20)%2;
        const row=Math.floor((y+.412)/.030)%2;
        return around&&row?color:around||row?mid:cream;
      };
      const sleeve=Array.from({length:51},(_,i)=>{
        const y=-.410+i*.231/50;
        const r=.117-.005*Math.exp(-i*.45);
        return [r,y];
      });
      lathe(sleeve,check,120);
      for(const y of [-.401,-.187]){
        H.add(new THREE.TorusGeometry(.117,.003,7,40),color,
          {p:[0,y,z],r:[Math.PI/2,0,0],j:.011});
        for(let i=0;i<28;i++){
          const θ=i*Math.PI/14;
          H.add(CAP(.0018,.010),cream,{p:[.119*Math.sin(θ),y,z+.119*Math.cos(θ)],
            r:[0,θ,Math.PI/2],j:.009});
        }
      }
      H.add(BOX(.074,.035,.007),linen,{p:[0,-.256,z+.116],j:.015});
      H.add(new THREE.TorusGeometry(.015,.0035,8,18),'#ae8957',
        {p:[-.091,-.067,z],j:.008});
      const loop=[[-.100,-.063,z],[-.143,-.115,z+.016],[-.189,-.229,z+.026],
        [-.164,-.258,z+.026],[-.130,-.219,z+.016],[-.113,-.122,z],[-.100,-.063,z]];
      H.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        loop.map(p=>new THREE.Vector3(...p))),32,.008,8,false),linen,{j:.016});
    }
    else if(k==='morningGloryChime'){
      const celadon='#a8bdab',ivory='#f2e5c8',cord='#c39d71',z=.13;
      const tube=(points,r,color)=>H.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        points.map(p=>new THREE.Vector3(...p))),24,r,8,false),color,{j:.012});
      tube([[0,-.133,z],[-.028,-.071,z],[-.034,.015,z],
        [0,.052,z],[.034,.015,z],[.028,-.071,z],[0,-.133,z]],.008,cord);
      tube([[0,-.123,z],[0,-.322,z],[.007,-.446,z],[.010,-.583,z]],.0055,cord);
      H.add(SPH(.023,16,10),celadon,{p:[0,-.143,z],j:.018});
      const profile=[[.011,-.153],[.039,-.161],[.064,-.187],[.085,-.230],
        [.105,-.273],[.127,-.308],[.151,-.337],[.153,-.345],[.146,-.350],
        [.139,-.342],[.116,-.315],[.095,-.281],[.076,-.239],
        [.053,-.197],[.030,-.174],[.010,-.163]];
      const bell=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),64);
      const v=bell.attributes.position;
      for(let i=0;i<v.count;i++){
        const x=v.getX(i),pz=v.getZ(i),r=Math.hypot(x,pz);
        v.setY(i,v.getY(i)+.017*(r/.153)**2*Math.cos(5*Math.atan2(x,pz)));
      }
      bell.computeVertexNormals();
      H.add(bell,celadon,{p:[0,0,z],j:.022});
      H.add(SPH(.023,16,10),celadon,{p:[.004,-.345,z],j:.018});
      tube([[.035,-.275,z+.100],[.028,-.256,z+.090],[.019,-.234,z+.083]],.003,ivory);
      for(const [x,y,pz,roll] of [[.018,-.254,.094,.65],[.043,-.258,.091,-.65]]){
        H.add(SPH(1,12,8),ivory,{p:[x,y,z+pz],s:[.012,.021,.003],
          r:[-.50,0,roll],j:.009});
      }
      const paper=new THREE.Shape();
      paper.moveTo(-.038,.071);paper.lineTo(.036,.069);
      paper.quadraticCurveTo(.040,.067,.038,.060);paper.lineTo(.034,-.066);
      paper.quadraticCurveTo(.032,-.071,.027,-.070);paper.lineTo(-.039,-.067);
      paper.quadraticCurveTo(-.043,-.065,-.042,-.060);paper.closePath();
      H.add(new THREE.ExtrudeGeometry(paper,{depth:.002,bevelEnabled:false}),
        ivory,{p:[.009,-.503,z-.001],j:.014});
      const drop=new THREE.Shape();
      drop.moveTo(0,.021);drop.bezierCurveTo(.004,.013,.013,-.001,.013,-.008);
      drop.bezierCurveTo(.013,-.023,-.013,-.023,-.013,-.008);
      drop.bezierCurveTo(-.013,-.001,-.004,.013,0,.021);
      H.add(new THREE.ShapeGeometry(drop),'#779c91',{p:[.009,-.507,z+.002],j:.007});
    }
    else if(k==='birchSpyglass'){
      const dark=L.spyglassColor==='walnut',bark=dark?'#805537':'#e1bd8d';
      const vein=dark?'#573822':'#ad8560',sage='#869173',brass='#af894d',y=-.061;
      const wood=(x,py,z)=>{
        const a=Math.atan2(py-y,x);
        return Math.sin(z*164+Math.sin(a*4)*2.1)>.84&&Math.sin(a*13+z*36)>.34?vein:bark;
      };
      const rings=(points,color)=>H.add(new THREE.LatheGeometry(
        points.map(p=>new THREE.Vector2(...p)),48),color,{p:[0,y,0],r:[Math.PI/2,0,0],j:.016});
      rings([[.062,-.139],[.071,-.131],[.072,-.079],[.094,-.040],
        [.114,.147],[.114,.232],[.104,.244],[.093,.243],[.093,.212],[0,.212]],wood);
      rings([[.106,.183],[.117,.182],[.121,.190],[.121,.245],
        [.114,.254],[.103,.250],[.101,.241],[.103,.187],[.106,.183]],sage);
      rings([[.066,-.125],[.074,-.124],[.078,-.116],[.078,-.079],
        [.073,-.073],[.065,-.077],[.066,-.125]],sage);
      rings([[.054,-.158],[.066,-.158],[.073,-.149],[.073,-.124],
        [.053,-.120],[.049,-.131],[.049,-.153],[.054,-.158]],wood);
      H.add(new THREE.TorusGeometry(.015,.004,8,20),brass,{p:[-.073,y-.010,-.107],
        r:[0,.41,0],j:.010});
      const loop=[[-.081,y-.013,-.105],[-.127,y-.059,-.100],[-.172,y-.144,-.073],
        [-.140,y-.169,-.061],[-.107,y-.125,-.076],[-.087,y-.057,-.098],[-.081,y-.013,-.105]];
      H.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        loop.map(p=>new THREE.Vector3(...p))),32,.0075,8,false),'#ddc5a0',{j:.013});
    }
    else if(k==='lavenderJournal'){
      const colors={sage:'#828b62',lavender:'#a08aa8',brick:'#ae6553'};
      const spine=colors[L.lavenderJournalColor]||colors.sage;
      const linen='#e5d2ad',paper='#f3e2c1',cord='#c8aa80',purple='#82668e';
      const y=-.105,z=.145;
      const cover=new THREE.Shape();
      cover.moveTo(-.107,-.139);cover.lineTo(.093,-.139);
      cover.quadraticCurveTo(.110,-.139,.110,-.122);cover.lineTo(.110,.122);
      cover.quadraticCurveTo(.110,.139,.093,.139);cover.lineTo(-.107,.139);
      cover.closePath();
      const panel=new THREE.ExtrudeGeometry(cover,{depth:.008,bevelEnabled:true,
        bevelSize:.007,bevelThickness:.006,bevelSegments:3,curveSegments:8});
      H.add(BOX(.203,.260,.044),paper,{p:[.003,y,z],j:.009});
      for(const side of [-1,1]){
        H.add(panel.clone(),linen,{p:[0,y,z+side*.027],j:.020});
      }
      const binding=CAP(.025,.225);
      H.add(binding,spine,{p:[-.099,y,z],s:[.77,1,1.53],j:.021});
      for(const dy of [-.093,-.049,.002,.051,.096]){
        H.add(BOX(.003,.0018,.039),'#d9c7a4',{p:[.105,y+dy,z],j:.004});
      }
      H.add(BOX(.105,.192,.004),'#dfccaa',{p:[-.011,y+.010,z+.044],j:.010});
      for(const side of [-1,1]){
        for(let i=0;i<10;i++){
          H.add(CAP(.0018,.008),paper,{p:[-.011+side*.049,y-.074+i*.018,z+.048],j:.004});
        }
        for(let i=0;i<6;i++){
          H.add(CAP(.0018,.009),paper,{p:[-.056+i*.018,y+.010+side*.090,z+.048],
            r:[0,0,Math.PI/2],j:.004});
        }
      }
      const tube=(points,r,color,closed=false)=>H.add(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),closed),
        closed?32:16,r,7,closed),color,{j:.009});
      tube([[-.025,y-.072,z+.050],[-.021,y-.031,z+.050],[-.012,y+.019,z+.050],
        [.012,y+.081,z+.050]],.0026,'#92845f');
      for(const [dx,dy] of [[-.021,-.027],[-.015,-.004],[-.006,.020],[.003,.042],[.011,.062]]){
        for(const side of [-1,1]){
          H.add(SPH(1,11,8),purple,{p:[dx+side*.007,y+dy+(.006*side),z+.051],
            s:[.005,.011,.003],r:[0,0,-side*.65],j:.018});
        }
      }
      tube([[-.111,y-.019,z+.034],[-.115,y-.019,z-.036],[.104,y-.019,z-.036],
        [.117,y-.019,z+.031],[.075,y-.019,z+.055],[-.070,y-.019,z+.054]],.0036,cord,true);
      tube([[.074,y-.020,z+.056],[.093,y-.039,z+.058],[.087,y-.064,z+.057]],.0034,cord);
      H.add(SPH(.010,12,9),paper,{p:[.087,y-.067,z+.057],j:.009});
    }
    else if(k==='paperPinwheel'){
      const wood='#dabb90',hubY=.57,hubZ=.105;
      H.add(CAP(.021,.76),wood,{p:[0,.19,0],j:.01});
      H.add(CYL(.018,.018,.135,12),wood,{p:[0,hubY,.05],r:[Math.PI/2,0,0],j:.008});
      const options={depth:.006,bevelEnabled:true,bevelSize:.004,bevelThickness:.003,
        bevelSegments:2,curveSegments:12};
      const outer=new THREE.Shape();
      outer.moveTo(0,0);
      outer.bezierCurveTo(.035,.078,.044,.244,-.112,.284);
      outer.bezierCurveTo(-.179,.302,-.204,.267,-.173,.224);
      outer.bezierCurveTo(-.120,.153,-.057,.054,0,0);
      const fold=new THREE.Shape();
      fold.moveTo(0,0);
      fold.bezierCurveTo(-.047,.058,-.135,.145,-.173,.224);
      fold.bezierCurveTo(-.115,.212,-.038,.142,0,0);
      for(let i=0;i<4;i++){
        const angle=i*Math.PI/2+.24,yellow=i%2===0;
        H.add(new THREE.ExtrudeGeometry(outer,options),yellow?'#edc463':'#f4e6c5',
          {p:[0,hubY,hubZ],r:[0,0,angle],j:.006});
        H.add(new THREE.ExtrudeGeometry(fold,options),yellow?'#dca64d':'#e3cea7',
          {p:[0,hubY,hubZ+.010],r:[0,0,angle],j:.005});
      }
      H.add(SPH(.043,14,10),'#b58545',{p:[0,hubY,hubZ+.024],s:[1,1,.54],j:.008});
    }
    else if(k==='woodHourglass'){
      const walnut='#885739',wood='#dbb782',sand='#e8c997',z=.20;
      for(const y of [-.170,.159]){
        H.add(SPH(.130,20,12),walnut,{p:[0,y,z],s:[1,.31,.93],j:.017});
      }
      for(let i=0;i<3;i++){
        const a=(i*2/3+.333)*Math.PI;
        H.add(CYL(.014,.014,.327,12),wood,
          {p:[.105*Math.sin(a),-.005,z+.096*Math.cos(a)],j:.011});
      }
      H.add(SPH(.018,12,8),'#f7e4bc',{p:[0,.199,z],s:[1,.21,1],j:.007});
      const pile=[[0,-.145],[.068,-.145],[.065,-.130],[.048,-.117],[0,-.080]];
      const upper=[[0,.005],[.012,.022],[.038,.052],[.059,.080],[0,.083]];
      for(const profile of [pile,upper]){
        H.add(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),24),sand,
          {p:[0,0,z],j:.021});
      }
      for(let i=0;i<7;i++){
        H.add(SPH(.0024,8,6),sand,{p:[Math.sin(i*2.4)*.002,-.012-i*.009,z],j:0});
      }
    }
    else if(k==='leafFan'){
      const colors={sage:'#9ba57c',blue:'#8eb4c8',rose:'#c08d88'};
      const cloth=colors[L.leafFanColor]||colors.sage,wood='#d9b98a',thread='#f0e0bd',z=.16;
      const outline=new THREE.Shape();
      outline.moveTo(-.144,.094);
      outline.bezierCurveTo(-.319,.095,-.348,.283,-.252,.389);
      outline.bezierCurveTo(-.181,.477,-.061,.503,0,.591);
      outline.bezierCurveTo(.061,.503,.181,.477,.252,.389);
      outline.bezierCurveTo(.348,.283,.319,.095,.144,.094);
      outline.quadraticCurveTo(0,.229,-.144,.094);
      outline.closePath();
      const panel=new THREE.ExtrudeGeometry(outline,{depth:.010,bevelEnabled:true,
        bevelSize:.004,bevelThickness:.004,bevelSegments:2,curveSegments:12});
      const p=panel.attributes.position;
      for(let i=0;i<p.count;i++){
        const angle=Math.atan2(p.getX(i),p.getY(i));
        p.setZ(i,p.getZ(i)+.009*Math.cos(angle*21));
      }
      panel.computeVertexNormals();
      H.add(panel,cloth,{p:[0,0,z],j:.015})
        .add(SPH(.058,16,10),wood,{p:[0,-.079,z],s:[.67,1.66,.46],j:.012})
        .add(SPH(.039,14,10),wood,{p:[0,0,z+.012],s:[1,1,.65],j:.010});
      for(let i=-4;i<=4;i++){
        const angle=i*.249;
        H.add(BOX(.016,.177,.017),wood,{p:[.087*Math.sin(angle),.087*Math.cos(angle),z],
          r:[0,0,-angle],j:.010});
      }
      const stitches=outline.getSpacedPoints(70);
      for(let i=1;i<stitches.length;i++){
        const p=stitches[i-1],q=stitches[i],x=(p.x+q.x)*.5,y=(p.y+q.y)*.5;
        const pleat=.009*Math.cos(Math.atan2(x,y)*21);
        for(const depth of [-.006,.016]){
          H.add(CAP(.0028,.010),thread,{p:[x,y,z+depth+pleat],
            r:[0,0,Math.atan2(q.y-p.y,q.x-p.x)-Math.PI/2],j:0});
        }
      }
    }
    else if(k==='bluebirdWhistle'){
      const blue='#83a0b7',ivory='#eee0c5',beak='#d8b580',ink='#513b2d';
      H.add(SPH(.154,24,16),blue,{p:[0,.095,.145],s:[1,1.03,1.10],j:.016})
        .add(SPH(.124,20,14),blue,{p:[0,.174,.169],s:[1,.93,.99],j:.013})
        .add(SPH(.091,18,12),blue,{p:[0,.168,-.016],s:[.73,.72,1.65],r:[-.46,0,0],j:.014})
        .add(SPH(.052,16,12),beak,{p:[0,.141,.304],s:[1.19,.81,1.10],j:.014})
        .add(SPH(.027,12,8),ink,{p:[0,.137,.355],s:[1.2,.47,.23],j:0})
        .add(SPH(.024,12,8),ink,{p:[0,.238,-.071],s:[1,.23,1.18],r:[-.32,0,0],j:0});
      for(const side of [-1,1]){
        H.add(SPH(.016,12,8),ink,{p:[side*.067,.184,.264],s:[.84,1.19,.49],r:[0,side*.36,0],j:.006})
          .add(SPH(.043,12,8),blue,{p:[side*.061,-.053,.201],s:[1.12,.41,1.12],j:.012});
        for(let i=0;i<3;i++){
          H.add(SPH(.058-i*.006,14,10),ivory,
            {p:[side*(.142-i*.006),.085-i*.024,.132-i*.019],
              s:[.31,.63,1.35],r:[.31+i*.19,0,0],j:.010});
        }
      }
    }
    else if(k==='forageBasket'){
      const wicker='#bd803b',light='#d19954',linen='#ead9ba',sage='#91a079',z=.14;
      const ring=[[0,-.36],[.119,-.36],[.167,-.325],[.193,-.258],[.199,-.169],
        [.183,-.169],[.177,-.251],[.146,-.309],[.101,-.330],[0,-.330]]
        .map(([r,y])=>new THREE.Vector2(r,y));
      const pt=(a,r,y)=>new THREE.Vector3(r*Math.sin(a),y,z+r*.83*Math.cos(a));
      const tube=(points,r,col,closed=false)=>H.add(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points,closed),points.length*2,r,7,closed),col,{j:.014});
      H.add(new THREE.LatheGeometry(ring,36),wicker,{p:[0,0,z],s:[1,1,.83],j:.018});
      for(let row=0;row<5;row++){
        const r=[.144,.165,.180,.190,.194][row],y=-.333+row*.034;
        tube(Array.from({length:48},(_,i)=>{const a=i*Math.PI/24;
          return pt(a,r+.008*Math.cos(12*a+row*Math.PI),y);
        }),.013,row%2?wicker:light,true);
      }
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        tube([pt(a,.123,-.349),pt(a,.167,-.312),pt(a,.190,-.256),pt(a,.198,-.177)],.010,light);
      }
      const rim=[[.186,-.204],[.205,-.201],[.210,-.173],[.201,-.155],[.179,-.158],
        [.176,-.177],[.176,-.224]].map(([r,y])=>new THREE.Vector2(r,y));
      for(let i=0;i<48;i++){
        H.add(new THREE.LatheGeometry(rim,2,i*Math.PI/24,Math.PI/24),
          i%4===0?sage:linen,{p:[0,0,z],s:[1,1,.83],j:.010});
      }
      for(let strand=0;strand<2;strand++){
        tube(Array.from({length:29},(_,i)=>{
          const a=i*Math.PI/28,t=16*a+strand*Math.PI;
          return new THREE.Vector3((.187+.009*Math.cos(t))*Math.cos(a),
            -.176+(.177+.009*Math.cos(t))*Math.sin(a),z+.009*Math.sin(t));
        }),.012,light);
      }
      H.add(SPH(.037,12,8),sage,{p:[0,-.209,z+.177],s:[.62,1,.26],j:.010});
    }
    else if(k==='fernNotebook'){
      const moss='#74764c',paper='#eee0bf',fern='#f1dfb8';
      const cover=new THREE.Shape(),w=.153,h=.204,r=.033;
      cover.moveTo(-w+r,-h);cover.lineTo(w-r,-h);
      cover.quadraticCurveTo(w,-h,w,-h+r);cover.lineTo(w,h-r);
      cover.quadraticCurveTo(w,h,w-r,h);cover.lineTo(-w+r,h);
      cover.quadraticCurveTo(-w,h,-w,h-r);cover.lineTo(-w,-h+r);
      cover.quadraticCurveTo(-w,-h,-w+r,-h);cover.closePath();
      const slab=depth=>new THREE.ExtrudeGeometry(cover,{depth,bevelEnabled:true,
        bevelSize:.008,bevelThickness:.005,bevelSegments:2});
      H.add(slab(.022),moss,{p:[0,.04,.16],j:.018})
        .add(slab(.048),paper,{p:[0,.04,.183],s:[.94,.95,1],j:.010})
        .add(slab(.016),moss,{p:[0,.04,.233],j:.018})
        .add(BOX(.020,.421,.105),'#b6946e',{p:[.098,.04,.208],j:.012});
      const stem=new THREE.CatmullRomCurve3([
        [-.09,-.055,.258],[-.058,.010,.259],[-.028,.065,.259],[.017,.130,.258]
      ].map(p=>new THREE.Vector3(...p)));
      H.add(new THREE.TubeGeometry(stem,16,.004,7,false),fern,{j:.007});
      for(let i=0;i<6;i++){
        const t=.19+i*.13,p=stem.getPoint(t);
        for(const side of [-1,1]){
          H.add(SPH(.026*(1-.56*t),10,8),fern,{p:[p.x+side*(.028-.012*t),p.y+.014,p.z],
            s:[1.16,.35,.22],r:[0,0,side*.55],j:.009});
        }
      }
      for(const y of [-.141,.221]){
        for(let i=0;i<11;i++){
          H.add(CAP(.0025,.012),fern,{p:[-.125+i*.023,y,.252],r:[0,0,Math.PI/2],j:0});
        }
      }
    }
    else if(k==='fireflyLantern'){
      const shell=L.lanternColor==='brick'?'#9f4537':'#737646';
      const wood='#dbc09a', brass='#bb985d', z=.13;
      H.add(SPH(.174,24,16),'#eedab0',{p:[0,-.273,z],s:[1,1.14,1],j:.021})
        .add(CYL(.140,.145,.064,24),shell,{p:[0,-.456,z],j:.013})
        .add(SPH(.151,20,12),shell,{p:[0,-.105,z],s:[1,.52,1],j:.014})
        .add(CYL(.052,.059,.036,18),shell,{p:[0,-.028,z],j:.010});
      const handle=new THREE.CatmullRomCurve3([
        [-.149,-.084,z],[-.137,.040,z],[-.095,.112,z],[0,.148,z],
        [.095,.112,z],[.137,.040,z],[.149,-.084,z]
      ].map(p=>new THREE.Vector3(...p)));
      H.add(new THREE.TubeGeometry(handle,25,.021,10,false),wood,{j:.016});
      for(const side of [-1,1]){
        H.add(SPH(.030,12,8),shell,{p:[side*.145,-.089,z],s:[.55,1,1],j:.012})
          .add(SPH(.021,10,8),brass,{p:[side*.164,-.089,z],s:[.48,1,1],j:.011});
      }
      for(const [x,y,d,r] of [[-.058,-.214,.132,.021],[.050,-.312,.158,.026],
        [.079,-.249,.115,.010],[-.086,-.335,.126,.013],[0,-.376,.143,.016],
        [-.055,-.292,-.153,.019],[.069,-.198,-.115,.013]]){
        H.add(SPH(r,12,8),'#ffdf81',{p:[x,y,z+d],s:[1,1,.49],j:.007});
        H.add(SPH(r*.52,10,6),'#fff2b2',{p:[x,y,z+d+Math.sign(d)*r*.38],j:0});
      }
    }
    else if(k==='mushPurse'){
      const colors={brick:'#a84d39',sage:'#7e8962',lavender:'#ad8ab9'};
      const cap=colors[L.mushPurseColor]||colors.brick, brass='#ba9356';
      const profile=[[0,.06],[.165,.06],[.199,.095],[.212,.163],[.204,.241],
        [.174,.286],[0,.286]].map(([r,y])=>new THREE.Vector2(r,y));
      H.add(new THREE.LatheGeometry(profile,32),'#ead8b7',{p:[0,0,.15],s:[1,1,.90],j:.022})
        .add(SPH(.247,24,16),cap,{p:[0,.313,.15],s:[1,.64,.91],j:.027})
        .add(new THREE.TorusGeometry(.218,.014,8,36),'#63422d',
          {p:[0,.264,.15],r:[Math.PI/2,0,0],s:[1,.91,1],j:.013});
      for(let i=0;i<36;i++){
        const a=i*Math.PI/18;
        H.add(BOX(.013,.011,.009),brass,
          {p:[.219*Math.sin(a),.264,.15+.20*Math.cos(a)],r:[0,a,0],j:.007});
      }
      for(const [x,y,z] of [[0,.455,.214],[-.127,.403,.260],[.123,.374,.304]]){
        H.add(SPH(.046,14,9),'#f5e3c1',{p:[x,y,z],s:[1,.45,.81],
          r:[.61,0,-x*4],j:.016});
      }
      H.add(new THREE.TorusGeometry(.024,.007,8,18),brass,{p:[-.135,.249,.318],j:.008})
        .add(SPH(.033,12,8),cap,{p:[-.146,.208,.332],s:[.72,1.32,.45],r:[0,0,-.22],j:.012});
    }
    else if(k==='wand'){
      const wood='#dcc19a',tilt=1.1;
      const axis=new THREE.Vector3(0,Math.cos(tilt),Math.sin(tilt));
      const depth=new THREE.Vector3(0,-Math.sin(tilt),Math.cos(tilt));
      const point=(x,y,z)=>new THREE.Vector3(x,0,0).addScaledVector(axis,y).addScaledVector(depth,z);
      H.add(CAP(.036,.80),wood,{p:point(0,.19,0).toArray(),r:[tilt,0,0],j:.015});
      const crystal=new THREE.LatheGeometry([[0,.57],[.105,.662],[.129,.73],[.129,.896],
        [.092,.955],[0,1.023]].map(([r,y])=>new THREE.Vector2(r,y)),6).toNonIndexed();
      crystal.computeVertexNormals();
      H.add(crystal,'#c493ce',{r:[tilt,0,0],j:.032});
      for(let i=0;i<4;i++){
        const a=Math.PI/4+i*Math.PI/2;
        const at=(r,y)=>point(r*Math.cos(a),y,r*Math.sin(a));
        const end=at(.130,.768);
        const curve=new THREE.CatmullRomCurve3([at(.010,.55),at(.033,.596),
          at(.087,.644),at(.132,.710),end]);
        H.add(new THREE.TubeGeometry(curve,21,.014,8,false),wood,{j:.015})
          .add(SPH(.014,10,7),wood,{p:end.toArray(),j:.012});
      }
    }
    else if(k==='starWand'){
      const tilt=1.29,y=.175,z=.69;
      const wood=(x,y,z)=>Math.sin(x*105+y*33+Math.sin(z*18))>.55?'#c99456':'#d8a263';
      H.add(CYL(.055,.055,.72,18),wood,{p:[0,.077,.275],r:[tilt,0,0],j:.018})
        .add(SPH(.055,14,10),'#dba24a',{p:[0,-.023,-.072],s:[1,1,1.06],j:.018})
        .add(CYL(.064,.064,.085,18),'#ad90b1',{p:[0,.165,.58],r:[tilt,0,0],j:.024});
      const roundedStar=(radius,depth,bevel)=>{
        const points=Array.from({length:10},(_,i)=>{
          const a=Math.PI/2+i*Math.PI/5,r=i%2?radius*.58:radius;
          return new THREE.Vector2(Math.cos(a)*r,Math.sin(a)*r);
        });
        const shape=new THREE.Shape();
        for(let i=0;i<points.length;i++){
          const p=points[i];
          const enter=p.clone().lerp(points[(i+9)%10],.24);
          const leave=p.clone().lerp(points[(i+1)%10],.24);
          if(i===0)shape.moveTo(enter.x,enter.y);
          else shape.lineTo(enter.x,enter.y);
          shape.quadraticCurveTo(p.x,p.y,leave.x,leave.y);
        }
        shape.closePath();
        return smoothN(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,
          bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:6}));
      };
      H.add(roundedStar(.218,.075,.023),'#f0c25d',{p:[0,y,z],j:.016,ao:1})
        .add(roundedStar(.084,.012,.009),'#fff0ce',{p:[0,y,z+.094],j:.012});
      for(const [dx,dy,r] of [[-.123,.063,.016],[-.092,.09,.01],[.103,-.068,.014],[.124,-.044,.01]]){
        H.add(SPH(r,10,7),'#f9d781',{p:[dx,y+dy,z+.089],s:[1,1,.62],j:0});
      }
    }
    else if(k==='balloon'){
      const color=L.balloonColor||'#f0ad81',ribbon='#899461',tieY=2.60;
      const cord=new THREE.CatmullRomCurve3([
        [.35,0,0],[.30,.63,.055],[.16,1.28,.015],[-.045,1.96,-.045],[0,tieY-.044,0]
      ].map(([x,y,z])=>new THREE.Vector3(x,y,z)));
      H.add(new THREE.TubeGeometry(cord,26,.012,8,false),'#f4e2be',{j:.012});
      const balloon=SPH(.45,40,24),positions=balloon.attributes.position;
      for(let i=0;i<positions.count;i++){
        const y=positions.getY(i),taper=1+.16*y/.45;
        positions.setXYZ(i,positions.getX(i)*taper,y*1.1,positions.getZ(i)*taper);
      }
      H.add(smoothN(balloon),color,{p:[0,tieY+.495,0],j:.014,ao:1})
        .add(CYL(.033,.072,.088,16),color,{p:[0,tieY-.038,0],j:.015})
        .add(SPH(.037,12,8),ribbon,{p:[0,tieY,.056],s:[.85,.91,.66],j:.01});
      for(const side of [-1,1]){
        H.add(SPH(.075,14,9),ribbon,{p:[side*.071,tieY+.009,.05],s:[1.12,.52,.43],r:[0,0,side*.18],j:.017});
        H.add(SPH(.061,12,8),ribbon,{p:[side*.052,tieY-.058,.061],s:[.38,1.08,.28],r:[0,0,side*.56],j:.017});
      }
    }
    const ox=['parasol','balloon'].includes(k)?-.35:0,hm=vmesh(H.build());hm.position.set(ox,-.78,0);armL.add(hm);
    if(k==='amberLeafLens'){
      const lens=new THREE.Mesh(SPH(.125,32,20),
        new THREE.MeshPhongMaterial({color:'#f5f0db',shininess:95,transparent:true,
          opacity:.23,depthWrite:false}));
      lens.position.set(0,.334,.148);
      lens.scale.set(.98,.95,.16);
      hm.add(lens);
    }
    if(k==='starlightMushroomLantern'){
      const glow=new THREE.MeshBasicMaterial({color:'#ffbc4a',side:THREE.DoubleSide});
      const recess=new THREE.MeshBasicMaterial({color:'#65402e',side:THREE.DoubleSide});
      for(const [x,y,z,r,angle] of [[-.090,-.305,.321,.024,-.52],
        [0,-.302,.346,.035,0],[.090,-.305,.321,.024,.52]]){
        const star=new THREE.Shape();
        for(let i=0;i<10;i++){
          const a=Math.PI/2+i*Math.PI/5,len=i%2?r*.54:r;
          const px=Math.cos(a)*len,py=Math.sin(a)*len;
          if(i===0)star.moveTo(px,py);else star.lineTo(px,py);
        }
        star.closePath();
        const geometry=new THREE.ShapeGeometry(star);
        const wall=new THREE.Mesh(geometry,recess);
        wall.position.set(x,y,z+.010);
        wall.rotation.set(-.60,angle,0);
        hm.add(wall);
        const light=new THREE.Mesh(geometry,glow);
        light.position.set(x,y+.001,z+.013);
        light.rotation.copy(wall.rotation);
        light.scale.setScalar(.81);
        hm.add(light);
      }
    }
    if(k==='birchSpyglass'){
      const glass=new THREE.MeshPhongMaterial({color:'#27685e',shininess:98,specular:'#a2d5c9'});
      for(const [z,r] of [[.224,.100],[-.139,.048]]){
        const lens=new THREE.Mesh(SPH(r,32,18),glass);
        lens.position.set(0,-.061,z);
        lens.scale.z=.13;
        hm.add(lens);
      }
    }
    if(k==='woodHourglass'){
      const profile=[[.056,-.148],[.071,-.135],[.074,-.105],[.061,-.074],[.039,-.043],
        [.018,-.020],[.013,0],[.018,.020],[.039,.043],[.061,.074],
        [.074,.105],[.071,.135],[.056,.148]].map(p=>new THREE.Vector2(...p));
      const glass=new THREE.Mesh(new THREE.LatheGeometry(profile,32),
        new THREE.MeshPhongMaterial({color:'#f5e5c8',shininess:110,transparent:true,
          opacity:.27,depthWrite:false,side:THREE.DoubleSide}));
      glass.position.z=.20;
      hm.add(glass);
    }
    if(open){open.position.set(-.35,-.78,0);open.visible=false;armL.add(open);}hand={k,m:hm,open,hold:['swallowKite','umbrella','panelUmbrella','parasol','balloon','wand','starWand'].includes(k)};}
  if(elementT){
    const el=Object.entries(S.el||{}).sort((a,b)=>b[1]-a[1])[0];
    const sym=el&&el[1]>0?el[0]:'H',cv=document.createElement('canvas');
    cv.width=cv.height=96;
    const x=cv.getContext('2d');
    x.fillStyle=elementTrim;
    x.beginPath();
    x.roundRect(5,5,86,86,15);
    x.fill();
    x.strokeStyle=cream;
    x.lineWidth=3;
    x.lineCap='round';
    x.setLineDash([3,4]);
    x.beginPath();
    x.roundRect(11,11,74,74,10);
    x.stroke();
    x.fillStyle=cream;
    x.font='bold 46px serif';
    x.textAlign='center';
    x.textBaseline='middle';
    x.fillText(sym,48,51,64);
    const tex=new THREE.CanvasTexture(cv);
    tex.colorSpace=THREE.SRGBColorSpace;
    const patch=new THREE.Mesh(new THREE.PlaneGeometry(.198,.198),
      new THREE.MeshBasicMaterial({map:tex,alphaTest:.5}));
    patch.position.set(0,.687,.354);
    body.add(patch);
  }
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
