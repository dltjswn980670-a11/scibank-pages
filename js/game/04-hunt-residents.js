/* ═════ 사냥터 (6단계): 들판·사막·바닷가 긴 맵 · 양 끝 게이트 · 미니맵 · 공격 버튼 · 우두머리 · 자동 사냥 ═════
   원래 게임 규칙: 내 HP 100 · 작은 괴물(HP 15~30, 빠름, 공격 1~5) · 큰 괴물(HP 50~100, 느림, 공격 5~15)
   우두머리: 그 장소에서 오늘 50마리 잡으면 하루 1번 나옴(잡을 때까지 남음) · 자동 사냥은 행성 Lv.7부터 · HP 0이면 행성으로 쫓겨나 30초 쉬기 */
/* 탐험 행성 8종: 우주선으로 무작위로 감 · w=나올 확률 무게 · lv=행성 Lv 조건 · sp=그 행성에 사는 NPC 종족 · mats=특산 재료 */
const HPLACES=[
  {id:'field',ic:'🌼',n:'꽃바람 들판',lv:3,w:30,pool:['H','C','O','N','S','P','Na','Cl','Ca','Fe','Si','Mg','K'],mon:['풀벌레','흙덩이','뿌리왕 골렘'],top:'#7cbf55',kind:0,deco:['tree','rock','flower','pine'],sky:null,col:'#7bd14f',mats:['xm_petal','xm_seed'],sp:'leaf'},
  {id:'desert',ic:'🏜',n:'모래언덕',lv:3,w:30,pool:['Si','Ca','Na','Cl','O','Fe'],mon:['모래 전갈','바람 정령','모래폭풍 전갈왕'],top:'#e6c47c',kind:1,gc:'#c8b070',sparse:60,deco:['cactusH','rock','rock','cactusH'],sky:['#f0c890','#fff0d0'],col:'#ffb347',mats:['xm_cactus','xm_sandglass'],sp:'fox'},
  {id:'beach',ic:'🏝',n:'산호섬',lv:3,w:30,pool:['Na','Cl','Mg','K','O','H'],mon:['해파리','소금 게','조수의 왕관 해파리'],top:'#f0dca8',kind:2,gc:'#9ac070',sea:1,deco:['palmH','rock','palmH','flower'],sky:['#8fd3ef','#e0f6ff'],col:'#8fd8ff',mats:['xm_shell','xm_pearl'],sp:'fin'},
  {id:'ice',ic:'❄️',n:'눈꽃 빙하',lv:5,w:16,pool:['H','O','N','C','Cl'],mon:['눈뭉치','얼음 거북','서리 거인'],top:'#e4f0f8',kind:3,gc:'#d8ecf8',sparse:40,deco:['iceRock','pine','iceRock','rock'],sky:['#b8d8f0','#f4faff'],col:'#bfe6ff',mats:['xm_ice','xm_snow'],sp:'snow'},
  {id:'mush',ic:'🍄',n:'버섯숲',lv:5,w:16,pool:['N','C','H','O','P','K'],mon:['포자 뭉치','버섯 두더지','왕버섯 수호자'],top:'#7a6a9a',kind:4,gc:'#a090c8',deco:['mushBig','mushBig','rock','mushBig'],sky:['#c8a0d8','#f4e4f4'],col:'#d08ae0',mats:['xm_spore','xm_mushcap'],sp:'mush'},
  {id:'volc',ic:'🌋',n:'불꽃 화산',lv:5,w:16,pool:['S','Fe','Si','Mg','Mn','Cu'],mon:['불씨 도마뱀','용암 덩이','화염 거북왕'],top:'#5a4a4a',kind:5,gc:'#7a5a4a',sparse:30,deco:['lavaRock','rock','lavaRock','lavaRock'],sky:['#d08060','#ffd8b0'],col:'#ff7a3a',mats:['xm_lava','xm_sulfur'],sp:'horn'},
  {id:'crys',ic:'💎',n:'수정굴',lv:8,w:6,pool:['Si','Li','Al','Ag','Au','B'],mon:['수정 벌레','반짝 골렘','프리즘 여왕'],top:'#6a76a8',kind:6,gc:'#8a9ad0',sparse:40,deco:['crystal','crystal','rock','crystal'],sky:['#5a5a9a','#c8d0ff'],col:'#a0e0ff',mats:['xm_quartz','xm_prism'],sp:'shine'},
  {id:'cloud',ic:'☁️',n:'구름섬',lv:8,w:6,pool:['H','O','N','C'],mon:['솜털 새','번개 구름','폭풍 고래'],top:'#eef2f8',kind:7,gc:'#ffffff',deco:['cloud','tree','cloud','flower'],sky:['#8fc8ff','#ffffff'],col:'#ffffff',mats:['xm_fluff','xm_spark'],sp:'wing'},
  {id:'mech',ic:'⚙️',n:'태엽 공장',lv:8,w:6,pool:['Fe','Cu','Al','Zn','Mn','Si'],mon:['나사 벌레','녹슨 드론','고철 거인'],top:'#8a8e96',kind:8,gc:'#b0b8c0',sparse:30,deco:['gearM','scrapM','rock','gearM'],sky:['#9aaabb','#eef2f6'],col:'#9ad0ff',mats:['xm_bolt','xm_chip'],sp:'bot'}];
/* 🌊 10번째 행성 잠긴섬: 엔딩 뒤 "열 번째 신호"로만 가요 (w:0 = 무작위 탐험에 안 나옴) · 스테이지 1~4 = 해저 1~4층 */
HPLACES.push({id:'sunk',ic:'🌊',n:'잠긴섬',lv:10,w:0,pool:['H','O','Na','Cl','Mg','K','I'],mon:['뽀글 물고기','이끼 거북','물길 대왕 문어'],monS:{1:['뽀글 물고기','이끼 거북'],2:['해초 장어','잠긴 허수아비'],3:['항아리 소라게','종탑 해파리'],4:['등불 아귀','등불 아귀']},
  layer:['','얕은 바다','해초 들판','가라앉은 마을','심해 샘'],top:'#b8a878',kind:9,gc:'#3a8a6a',deco:['c_blue','rock','c_pink','rock'],sky:['#0e3a66','#3a90c8'],col:'#5ad0ff',mats:['xm_bcoral','xm_bell'],sp:'axo',under:1});
const MAIN9=HPLACES.slice(0,9).map(p=>p.id);
const AREAS=HPLACES;/* 예전 이름 호환 */
const HBOSS_N=50,HUNT_BAN=30000,AUTO_LV=7,FL=58,FW=15,GATE_X=FL-3;
const HT={};const IR=13;
const hPlace=()=>HPLACES.find(p=>p.id===S.hplace)||HPLACES[0];
const hAtk=()=>4+(S.sword-1)*3+(hasPerk('horn')?3:0);/* 최대 체력: 100 + 검 강화마다 +10 + 행성 Lv마다 +10 (12-09 밸런스) */const hpMax=()=>100+10*((S.sword||1)-1)+10*(planetLv()-1);
/* 스테이지: 장소마다 1~4 · 1 작은 괴물 50 → 2 열림 · 2 작은+큰 50(큰 10 필수) → 3 열림 · 3 큰 괴물 30 → 4(우두머리 맵) 열림 · 4 우두머리(하루 1번) */
const ST_NAME=['','스테이지 1','스테이지 2','스테이지 3','👑 우두머리'];
function hProg(id){S.hst=S.hst||{};id=id||hPlace().id;return S.hst[id]||(S.hst[id]={open:1,s1:0,s2:0,s2b:0,s3:0,bd:''});}
const hStage=()=>clamp(S.hstage||1,1,4);
/* 스테이지 열기 조건 (12-09): 쉬운 행성은 적게 · 잠긴섬은 산소 때문에 적게 */
const H_REQ={3:{s1:30,s2:30,s2b:6,s3:15},5:{s1:40,s2:40,s2b:8,s3:20},8:{s1:50,s2:50,s2b:10,s3:30},10:{s1:30,s2:30,s2b:6,s3:15}};
const hReq=A=>{A=A||hPlace();return H_REQ[A.lv]||H_REQ[3];};
function hGoal(){const p=hProg(),st=hStage(),R=hReq();if(st===1)return p.open>1?'스테이지 2가 열려 있어요':`작은 괴물 ${Math.min(p.s1,R.s1)}/${R.s1} → 스테이지 2`;if(st===2)return p.open>2?'스테이지 3이 열려 있어요':`잡은 수 ${Math.min(p.s2,R.s2)}/${R.s2} · 큰 괴물 ${Math.min(p.s2b,R.s2b)}/${R.s2b} → 스테이지 3`;
  if(st===3)return p.open>3?'우두머리 맵이 열려 있어요':`큰 괴물 ${Math.min(p.s3,R.s3)}/${R.s3} → 우두머리 맵`;{const q=bossDay(p);return bossLeft(q)>0?`${hPlace().mon[2]}을(를) 물리쳐요! (오늘 ${q.bn}/${1+q.bt}번)`:1+q.bt>=BOSS_MAX?`오늘 ${BOSS_MAX}번 다 잡았어요 · 내일 다시`:`오늘 ${q.bn}번 잡았어요 · 🎫 부적으로 한 번 더 (최대 ${BOSS_MAX}번)`;}}
/* 우두머리: 하루 기본 1번 · 부적 1장마다 1번 더 · 하루 최대 5번 (장소마다) */
const BOSS_MAX=5;
/* 워프는 직접 가 본 곳만: 스테이지 1은 우주선으로 처음 도착, 2~4는 게이트로 걸어서 도착하면 열림 */
const hVis=(pid,st)=>!!((S.hvis||{})[pid]||{})[st];
function markVis(pid,st){S.hvis=S.hvis||{};S.hvis[pid]=S.hvis[pid]||{};if(!S.hvis[pid][st]){S.hvis[pid][st]=1;save();setTimeout(()=>toast(`🌀 이제 워프게이트로 <b>${HPLACES.find(p=>p.id===pid).n} ${ST_NAME[st]}</b>에 바로 올 수 있어요`,2400),1800);}}
function bossDay(p){p=p||hProg();if(p.bday!==today()){p.bday=today();p.bn=0;p.bt=0;}return p;}
const bossLeft=p=>{p=bossDay(p);return 1+p.bt-p.bn;};
function summonBoss(){const p=bossDay();if(hStage()!==4||HT.mons.some(o=>o.boss))return;if(1+p.bt>=BOSS_MAX){toast(`오늘은 우두머리를 ${BOSS_MAX}번 다 불렀어요 · 내일 다시`);return;}if(((S.mat||{}).bossKey||0)<1){toast('🎫 우두머리 소환 부적이 없어요<br><small>채광·벌목·광산에서 가끔 나와요</small>',2400);return;}
  S.mat.bossKey--;p.bt++;save();spawnMon(true,true);renderPanel();}
function hUnlock(n){const p=hProg();if(p.open>=n)return;p.open=n;save();const A=hPlace();HT.gates.forEach(g=>{if(g.st===n&&g.pid===A.id){g.lock=false;g.m.traverse(o=>{if(o.userData.swirl)o.visible=true;});}});
  burst(HT.scene,HT.pos.clone().add(new THREE.Vector3(0,3,0)),0xffd84a,24);toast(`🎉 ${A.n} ${ST_NAME[n]}이(가) 열렸어요!<br><small>오른쪽 끝 게이트로 갈 수 있어요</small>`,3000);}
function initHunt(){const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xdaf0ff,40,140);const cam=new THREE.PerspectiveCamera(45,1,.5,300);const sun=lights(scene,0xe0f0ff,0x6a8a5a,1.1);
  sun.shadow.camera.left=sun.shadow.camera.bottom=-34;sun.shadow.camera.right=sun.shadow.camera.top=34;sun.shadow.camera.far=140;sun.shadow.camera.updateProjectionMatrix();sun.position.set(-20,40,20);
  const me=makeChar(S.look,'sword');scene.add(me.g);
  Object.assign(HT,{scene,cam,sun,me,island:null,mons:[],pos:new THREE.Vector3(-GATE_X+5,0,0),face:Math.PI/2,target:null,hp:100,hit:0,atk:0,deco:[],gates:[],fogNear:40,fogFar:140,held:false,auto:false});envScene(HT);buildIsland();SC.hunt=HT;}
let SWIRL_T=null;function swirlTex(){if(SWIRL_T)return SWIRL_T;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),im=g.createImageData(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const dx=x-32,dy=y-32,r=Math.hypot(dx,dy)/32,a=Math.atan2(dy,dx),v=(Math.sin(a*3+r*9)*.5+.5)*(1-r),i=(y*64+x)*4;im.data[i]=150+v*100;im.data[i+1]=120+v*120;im.data[i+2]=255;im.data[i+3]=r<1?Math.min(255,60+v*220):0;}g.putImageData(im,0,0);SWIRL_T=new THREE.CanvasTexture(c);return SWIRL_T;}
function gateMesh(){const m=vmesh(model('warpGate').clone()),d=new THREE.Mesh(new THREE.CircleGeometry(2.25,32),new THREE.MeshBasicMaterial({map:swirlTex(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));d.position.y=3.6;d.userData.swirl=1;m.add(d);return m;}
function buildIsland(){const A=hPlace(),sc=HT.scene,sst=hStage(),SW=!!(A.under&&sst<=3),SY=SW?-14:0;HT.swim=SW;(HT.swimX||[]).forEach(m=>sc.remove(m));HT.swimX=[];[HT.island,HT.grass,HT.sea].forEach(m=>m&&sc.remove(m));HT.deco.forEach(m=>sc.remove(m));HT.deco=[];HT.mons.forEach(o=>sc.remove(o.m));HT.mons=[];HT.gates.forEach(g=>sc.remove(g.m));HT.gates=[];HT.sea=null;
  HT.skyMix=A.sky;HT.skyK='';
  /* 긴 땅: 윗면(장소 색) + 두꺼운 흙 옆면 */
  {const tc=SW?['','#c8b888','#3f7a58','#55606e'][sst]:A.top,g=new Geo(),dark=shade(tc,-20),lite=shade(tc,14),top=new THREE.PlaneGeometry(FL*2+8,FW*2+6,60,16);top.rotateX(-Math.PI/2);
    g.add(top,(x,y,z)=>{const n=vnoise(x*.1+A.kind*5,0,z*.1);return n<.35?dark:n>.68?lite:tc;},{j:.06});g.add(BOX(FL*2+8,8,FW*2+6),(x,y,z)=>y>3.2?'#9a6a40':vnoise(x*.3,y*.3,z*.3)<.45?'#6a5a5a':'#7a5a40',{p:[0,-4.3,0],j:.08});
    HT.island=vmesh(g.build());HT.island.castShadow=false;HT.island.position.y=SY;sc.add(HT.island);}
  if(A.sea){const w=new THREE.Mesh(new THREE.PlaneGeometry(FL*2+8,40),new THREE.MeshStandardMaterial({color:0x3aa0e0,roughness:.2,transparent:true,opacity:.9}));w.rotation.x=-Math.PI/2;w.position.set(0,.08,-FW-23);sc.add(w);HT.sea=w;}
  /* 가장자리 장식 (가운데는 비워 둠) */
  for(let i=0;i<34;i++){const t=A.deco[i%A.deco.length],side=i%2?1:-1,x=-FL+4+hash(i,1,A.kind)*(FL*2-8),z=side*(FW-1.5-hash(i,2,A.kind)*3.5);if(A.sea&&side<0&&t==='palmH')continue;const m=objMesh(t,i);m.userData.t=t;m.position.set(x,0,z);m.rotation.y=hash(i,3,1)*6.28;if(t==='tree'||t==='pine')m.scale.setScalar(.75);if(t==='cloud')m.scale.setScalar(.28),m.position.y=1.2;if(SW){m.position.y+=SY;m.scale.multiplyScalar(1.5);}sc.add(m);HT.deco.push(m);}
  {const N=220,gm=new THREE.InstancedMesh(model('grass',A.kind).clone(),WMAT.grass,N),mtx=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0);
    for(let i=0;i<N;i++){q.setFromAxisAngle(Y,hash(i,20,1)*6.28);mtx.compose(new THREE.Vector3((hash(i,21,A.kind)-.5)*(FL*2),0,(hash(i,22,A.kind)-.5)*(FW*2-2)),q,new THREE.Vector3(.8,.6+hash(i,23,1)*.5,.8));gm.setMatrixAt(i,mtx);}
    const gc=new THREE.Color(A.gc||A.top);for(let i=0;i<N;i++)gm.setColorAt(i,gc.clone().multiplyScalar(1.4+hash(i,24,1)*.4));gm.receiveShadow=true;gm.frustumCulled=false;if(A.sparse)gm.count=A.sparse;gm.position.y=SY;sc.add(gm);HT.grass=gm;}
  /* 양 끝 게이트: 왼쪽 = 이전 장소(들판은 행성) · 오른쪽 = 다음 장소 */
  /* 게이트 줄: (행성) ← 스테이지1 ↔ 2 ↔ 3 ↔ 👑 · 다른 장소는 우주선으로 */
  if(HT.shipM){sc.remove(HT.shipM);HT.shipM=null;}
  const idx=HPLACES.indexOf(A),st=hStage(),pr=hProg();
  const L=st>1?{pid:A.id,st:st-1}:{pid:'planet'},R=st<4?{pid:A.id,st:st+1}:null;
  [[-1,L],[1,R]].forEach(([sd,t])=>{if(!t)return;const m=gateMesh();m.position.set(sd*GATE_X,SW?-.8:0,0);m.rotation.y=sd*-Math.PI/2;sc.add(m);
    let lock=false,why='';if(t.pid!=='planet'){const P2=HPLACES.find(p=>p.id===t.pid);if(planetLv()<P2.lv){lock=true;why=`${P2.n}은(는) 행성 Lv.${P2.lv}에 열려요`;}else if(hProg(t.pid).open<t.st){lock=true;why=`${P2.n} ${ST_NAME[t.st]}은(는) 아직 잠겨 있어요 · ${hGoal()}`;}}
    if(lock)m.traverse(o=>{if(o.isMesh&&o.userData.swirl)o.visible=false;});HT.gates.push({m,sd,to:t.pid,pid:t.pid,st:t.st,lock,why});});
  /* 우두머리를 한 번 잡으면: 스테이지 3 위쪽 가운데에 다음 장소 스테이지 1 게이트 */
  const NX=null;if(false){const m=gateMesh();m.position.set(0,0,-(FW-3.5));sc.add(m);const lock=planetLv()<NX.lv;if(lock)m.traverse(o=>{if(o.isMesh&&o.userData.swirl)o.visible=false;});
    HT.gates.push({m,sd:-1,to:NX.id,pid:NX.id,st:1,lock,why:`${NX.n}은(는) 행성 Lv.${NX.lv}에 열려요`,mid:1});}
  HT.deco=HT.deco.filter(m=>{const near=HT.gates.some(g=>Math.hypot(m.position.x-g.m.position.x,m.position.z-g.m.position.z)<7);if(near)sc.remove(m);return !near;});
  HT.skyMix=A.under?[['#1a5a8a','#6ac0e8'],['#1a5a8a','#6ac0e8'],['#164a6a','#4a98b8'],['#0e3050','#2a6a8a'],['#06142a','#12345a']][st]:st===4?['#4a2a6a','#d0a0e0']:A.sky;diveSetup(A,st);if(SW)swimDecor(sst);
  if(st===1)for(let i=0;i<8;i++)spawnMon(false);else if(st===2){for(let i=0;i<6;i++)spawnMon(false);for(let i=0;i<3;i++)spawnMon(true);}else if(st===3)for(let i=0;i<5;i++)spawnMon(true);else if(bossLeft(pr)>0)spawnMon(true,true);HT.hp=Math.max(HT.hp||0,1);xBuild();}
const SUNK_MDL={'뽀글 물고기':'mfish','이끼 거북':'mturtle','해초 장어':'meel','잠긴 허수아비':'mscare','항아리 소라게':'mcrab','종탑 해파리':'mbell','등불 아귀':'mangler','물길 대왕 문어':'moctopus'};
/* 행성 세기: Lv.3 행성 ×1 · Lv.5 ×1.8 · Lv.8 ×3 · 잠긴섬 ×4 (체력·코인, 공격은 절반만큼) */
/* 강화 비용 (12-09 코인 밸런스): 코인이 단계의 제곱으로 늘어요 — 한 달 수입의 약 2/3가 강화에 들어가게 */
const swordCost=()=>({Fe:S.sword*2,Cu:Math.max(0,S.sword-1),coins:20*S.sword*S.sword}),pickCost=()=>({Fe:S.pick*2,coins:25*S.pick*S.pick});
const hPowK=A=>A.lv>=10?4:A.lv>=8?3:A.lv>=5?1.8:1;
function spawnMon(big,boss){const A=hPlace(),H=HT,nm0=boss?A.mon[2]:((A.monS&&A.monS[hStage()])||A.mon)[big?1:0],mdl=A.id==='sunk'&&SUNK_MDL[nm0],m=mdl?objMesh(mdl,1):objMesh('slime',A.kind);let x,z,k=0;do{x=(rnd()-.5)*(FL*2-14);z=(rnd()-.5)*(FW*2-6);k++;}while(k<40&&(Math.hypot(x-H.pos.x,z-H.pos.z)<14||!monFree(x,z)));
  const sc=boss?2.8:big?1.7:1,sy=H.swim?.6+rnd()*3.4:0;m.scale.setScalar(sc);m.position.set(x,sy,z);if(boss){const cr=vmesh(new Geo().add(CYL(.55,.5,.4,10),'#ffd84a',{p:[0,0,0]}).add(CONE(.16,.4,4),'#ffd84a',{p:[.4,.35,0]}).add(CONE(.16,.4,4),'#ffd84a',{p:[-.4,.35,0]}).add(CONE(.16,.4,4),'#ffd84a',{p:[0,.35,.4]}).add(CONE(.16,.4,4),'#ffd84a',{p:[0,.35,-.4]}).build());cr.position.y=mdl==='moctopus'?3.2:1.85;m.add(cr);}
  H.scene.add(m);const pk0=hPowK(A),hp=Math.round((boss?400:big?50+Math.floor(rnd()*51):15+Math.floor(rnd()*16))*pk0);H.mons.push({m,hp,max:hp,pk:pk0,big:!!big,boss:!!boss,sc,sy,vx:0,vz:0,t:rnd()*2,hop:0,cd:0,nm:boss?A.mon[2]:((A.monS&&A.monS[hStage()])||A.mon)[big?1:0]});
  if(boss&&curTab==='hunt'){toast(`👑 우두머리 <b>${A.mon[2]}</b>이(가) 나타났어요!`,2600);}}
function tapHunt(cx,cy){const r=rayAt(cx,cy,HT.cam),h=r.intersectObjects(HT.mons.map(o=>o.m),true)[0];if(h){let m=h.object;while(m&&!HT.mons.find(o=>o.m===m))m=m.parent;const o=HT.mons.find(q=>q.m===m);if(o){HT.target=o;return;}}
  const p=r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),HT.swim?-HT.pos.y:0),new THREE.Vector3());if(p&&Math.abs(p.x)<FL&&Math.abs(p.z)<FW-1){HT.target={pt:p};}}
const hColR=t=>t==='rock'?modelR('rock')*.75:colR(t);
/* 12-13 끼임 방지: 괴물은 장식(바위·나무) 속으로 못 들어가요 · 1.4초 동안 가까워지지 못하면 칼이 닿으면 그 자리에서 공격, 아니면 그 괴물은 6초 건너뛰고 다른 괴물로 */
const monFree=(x,z)=>HT.swim||HT.deco.every(m=>{const r=hColR(m.userData.t)*(m.scale.x);return !r||Math.hypot(x-m.position.x,z-m.position.z)>r+.5;});
function huntStuck(H,o,dl,dt,now){let s=H.stk;if(!s||s.o!==o)s=H.stk={o,best:dl,t:0};if(dl<s.best-.3){s.best=dl;s.t=0;return 0;}s.t+=dt;if(s.t<1.4)return 0;
  if(o.pt){H.target=null;H.stk=null;return 2;}if(dl<3+o.sc*1.1-.3)return 1;
  o.skip=now+6000;H.target=null;H.stk=null;H.avoidS=-(H.avoidS||1);H.avoidT=.8;return 2;}
const huntOk=p=>Math.abs(p.x)<FL-1&&Math.abs(p.z)<FW-1&&(HT.swim||HT.deco.every(m=>{const r=hColR(m.userData.t)*(m.scale.x);return !r||Math.hypot(p.x-m.position.x,p.z-m.position.z)>r+ME_R;}));
/* 공격: 앞쪽(부채꼴) 사거리 안 괴물 모두 · 없으면 가까운 괴물 쪽으로 돌아서 */
function huntAttack(){const H=HT;if(H.atk>0||cineOn)return;H.atk=.42;H.me.swing=1;const f=new THREE.Vector3(Math.sin(H.face),0,Math.cos(H.face));let hit=0;
  const near=H.mons.filter(o=>{const d=o.m.position.clone().sub(H.pos);d.y=0;return d.length()<3+o.sc*1.1;});
  if(near.length&&!near.some(o=>{const d=o.m.position.clone().sub(H.pos).setY(0).normalize();return d.dot(f)>.2;})){const o=near[0],d=o.m.position.clone().sub(H.pos);H.face=Math.atan2(d.x,d.z);f.set(Math.sin(H.face),0,Math.cos(H.face));}
  near.forEach(o=>{const d=o.m.position.clone().sub(H.pos).setY(0);if(d.length()<1||d.normalize().dot(f)>.2){hitMon(o);hit++;}});if(hit)JUICE.stop=.04;}
function stepHunt(dt,now){const H=HT,A=hPlace(),iv=inputVec();let mv=false;stepDive(dt);
  const ca=H.camA||0;
  /* 자동 사냥: 가장 가까운 괴물 옆으로 가서 공격 · HP 25 이하면 멈춤 */
  if(H.auto&&!(iv.x||iv.y)){if(H.hp<=25){H.auto=false;toast('HP가 낮아서 자동 사냥을 멈췄어요',2200);renderPanel();}else if(!H.target||H.target.pt){const t=(H.mons.some(o=>!(o.skip>now))?H.mons.filter(o=>!(o.skip>now)):H.mons).slice().sort((a,b)=>a.m.position.distanceTo(H.pos)-b.m.position.distanceTo(H.pos))[0];if(t)H.target=t;}}
  let dir=null;if(iv.x||iv.y){H.target=null;const ax=camAxes(H.cam,new THREE.Vector3(0,1,0));dir=ax.f.multiplyScalar(iv.y).addScaledVector(ax.r,iv.x);}
  else if(H.target){if(!H.target.pt&&!H.mons.includes(H.target))H.target=null;else{const tp=H.target.pt||H.target.m.position;const d=tp.clone().sub(H.pos);d.y=0;const reach=H.target.pt?.4:2.4+H.target.sc*1.0;
    if(d.length()>reach){const k=huntStuck(H,H.target,d.length(),dt,now);if(k===1){H.face=Math.atan2(d.x,d.z);huntAttack();}else if(k===0)dir=d;}else{H.stk=null;if(H.target.pt)H.target=null;else{H.face=Math.atan2(d.x,d.z);huntAttack();}}}}
  if(H.held)huntAttack();
  if(dir&&dir.lengthSq()>1e-4){dir.normalize();
    /* 괴물·목적지로 갈 때 앞에 바위·나무가 있으면 옆으로 돌아감 (한번 고른 쪽을 잠시 유지) */
    if(H.target&&!(iv.x||iv.y)){const ok=d=>huntOk(H.pos.clone().addScaledVector(d,1.2))&&huntOk(H.pos.clone().addScaledVector(d,2.6));
      if(!ok(dir)){const sd=H.avoidS||1;let pick=null;for(const a of [.45,.9,1.3,1.75,2.2,2.7])for(const k of [sd,-sd]){if(pick)break;const d2=dir.clone().applyAxisAngle(new THREE.Vector3(0,1,0),a*k);if(ok(d2)){pick=d2;H.avoidS=k;}}if(pick){dir=pick;H.avoidT=.5;}}
      else if(H.avoidT>0)H.avoidT-=dt;else H.avoidS=0;}
    const st=dir.clone().multiplyScalar(9*mvK()*dt),np=H.pos.clone().add(st);if(huntOk(np)){H.pos.copy(np);mv=true;}else{const a=H.pos.clone().add(new THREE.Vector3(st.x,0,0)),b=H.pos.clone().add(new THREE.Vector3(0,0,st.z));if(huntOk(a)){H.pos.copy(a);mv=true;}else if(huntOk(b)){H.pos.copy(b);mv=true;}else if(H.target&&H.target.pt)H.target=null;}H.face=Math.atan2(dir.x,dir.z);}
  H.atk-=dt;H.hit-=dt;if(H.swim)swimStep(H,dt,now,mv);else{H.pos.y=0;H.me.g.rotation.x=0;}H.me.g.position.copy(H.pos);if(H.swim)H.me.g.position.y+=Math.sin(now/520)*.18;H.me.g.rotation.order='YXZ';H.me.g.rotation.y=H.face;animChar(H.me,dt,mv,(H.swim?7:11)*legK());if(H.meFx)H.meFx(H.me,dt);
  if(H.hit<-3&&H.hp<hpMax())H.hp=Math.min(hpMax(),H.hp+dt*(hasPerk('snow')?6:2)*hpMax()/100);
  /* 게이트 소용돌이 */H.gates.forEach(g=>g.m.traverse(o=>{if(o.userData.swirl)o.rotation.z+=dt*2;}));
  H.mons.forEach(o=>{o.t-=dt;o.cd-=dt;const toMe=H.pos.clone().sub(o.m.position);toMe.y=0;const dist=toMe.length();
    if(o.t<=0){o.t=(o.big?1.4:.8)+rnd()*1.2;const chase=dist<(o.boss?14:10);const a=chase?Math.atan2(toMe.x,toMe.z):rnd()*6.28,sp=(chase?3.4:1.6)*(o.big?.6:1)*(o.boss?.8:1);o.vx=Math.sin(a)*sp;o.vz=Math.cos(a)*sp;o.hop=.5;o.m.rotation.y=a;}
    if(H.swim){const nx=o.m.position.x+o.vx*dt*.8,nz=o.m.position.z+o.vz*dt*.8;if(Math.abs(nx)<FL-6&&Math.abs(nz)<FW-2&&(monFree(nx,nz)||!monFree(o.m.position.x,o.m.position.z))){o.m.position.x=nx;o.m.position.z=nz;}o.vx*=1-dt*.3;o.vz*=1-dt*.3;o.m.position.y=o.sy+Math.sin(now/600+o.max)*.45;}
    else if(o.hop>0){o.hop-=dt;const nx=o.m.position.x+o.vx*dt,nz=o.m.position.z+o.vz*dt;if(Math.abs(nx)<FL-6&&Math.abs(nz)<FW-2&&(monFree(nx,nz)||!monFree(o.m.position.x,o.m.position.z))){o.m.position.x=nx;o.m.position.z=nz;}o.m.position.y=Math.sin((.5-o.hop)/.5*Math.PI)*.9*(o.big?.6:1);}else o.m.position.y=0;
    if(o.flash>0){o.flash-=dt;}const sq=1+Math.sin(now/120+o.max)*.06;o.m.scale.set(o.sc*sq,o.sc/sq,o.sc*sq);
    if(dist<1.6+o.sc*.9&&o.cd<=0){o.cd=o.big?1.6:1.1;const dmg=Math.round((o.boss?8+Math.floor(rnd()*8):o.big?5+Math.floor(rnd()*11):1+Math.floor(rnd()*5))*(1+((o.pk||1)-1)*.5));H.hp-=dmg;H.hit=0;floatText('-'+dmg,H.pos.clone().add(new THREE.Vector3(0,4,0)),H.cam,'#ff7a7a');/* PIXELFX-PC */window.__pcfx&&__pcfx.hurt(H.scene,bendP(H.pos.clone().add(new THREE.Vector3(0,2,0))));
      if(H.hp<=0){H.hp=0;H.auto=false;H.held=false;S.huntBan=Date.now()+HUNT_BAN;save();toast('기절했어요… 행성으로 돌아가 30초 쉬어요',2600);setTimeout(()=>warpTo('planet'),300);}}});
  /* 게이트 가까이 가면 이동 */
  if(!ACT.busy&&!cineOn)H.gates.forEach(g=>{if(Math.hypot(H.pos.x-g.m.position.x,H.pos.z-g.m.position.z)<3.2){if(g.lock){if(!g.warned){g.warned=1;toast(`🔒 ${g.why}`,2400);}if(g.mid)H.pos.z+=1.2;else H.pos.x-=g.sd*1.2;}else if(g.to==='planet')warpTo('planet');else warpMap(g.pid,-g.sd,g.st);}else g.warned=0;});
  updHp();drawMini(now);const nr=innerWidth<innerHeight?1.4:1,C=CAMS.hunt,D=20.5*nr*C.z,cp=H.pos.clone().add(new THREE.Vector3(Math.sin(ca)*D*Math.cos(C.p),D*Math.sin(C.p),Math.cos(ca)*D*Math.cos(C.p)));H.cam.position.lerp(cp,Math.min(1,dt*8));H.cam.lookAt(H.pos.x,H.pos.y+1,H.pos.z);
  {const cp=H.cam.position,hd=H.pos.clone().setY(H.pos.y+1.6),seg=hd.clone().sub(cp),L=seg.length();seg.normalize();H.deco.forEach(m=>{const t0=m.userData.t,hh=(MODEL_H[t0]||2)*m.scale.y,c=m.position.clone().setY(hh*.55),v=c.sub(cp),t=v.dot(seg),rr=Math.max(modelR(t0)*m.scale.x*.8,.6);m.visible=!(t>0&&t<L-3&&v.addScaledVector(seg,-t).length()<rr);});}applyEnv(H,H.pos,new THREE.Vector3(0,1,0),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,-1),H.cam.far);post.uniforms.uPR.value=0;post.uniforms.uH0.value=0;post.uniforms.uHF.value*=.3;if(A.under)waterTint(H,hStage(),now,dt);
  xStep(dt,now);H.fx.g.visible=!A.under;if(!A.under)H.fx.step(dt,H.pos,new THREE.Vector3(0,1,0),(x,z)=>Math.abs(x+H.pos.x)<FL+4&&Math.abs(z+H.pos.z)<FW+3?0:-40);}
function hitMon(o){sfx('hit');vib(15);const A=hPlace(),dmg=Math.max(1,Math.round(hAtk()*(.8+rnd()*.4)));o.hp-=dmg;floatText('-'+dmg,o.m.position.clone().add(new THREE.Vector3(0,2+o.sc,0)),HT.cam,'#fff27a');burst(HT.scene,o.m.position.clone().add(new THREE.Vector3(0,1.5,0)),0xffffff,3);/* PIXELFX-PC */window.__pcfx&&__pcfx.hit(HT.scene,bendP(o.m.position.clone().add(new THREE.Vector3(0,1.5,0))),'steel');
  const kb=o.m.position.clone().sub(HT.pos).setY(0).normalize().multiplyScalar(o.boss?0:o.big?.4:1);{const q=o.m.position.clone().add(kb);if(monFree(q.x,q.z))o.m.position.copy(q);}
  if(o.hp<=0){HT.scene.remove(o.m);HT.mons.splice(HT.mons.indexOf(o),1);if(HT.target===o)HT.target=null;burst(HT.scene,o.m.position,A.col,o.boss?30:14);/* PIXELFX-PC */if(window.__pcfx){const q=bendP(o.m.position.clone().add(new THREE.Vector3(0,1.4+o.sc*.5,0)));__pcfx.poof(HT.scene,q,A.col,o.boss||o.big);setTimeout(()=>__pcfx.coins(HT.scene,q),120);}try{monDex(A,o.big,o.boss);}catch(e){}
    const n=o.boss?10+Math.floor(rnd()*5):o.big?3+Math.floor(rnd()*3):1+Math.floor(rnd()*2),got={};for(let i=0;i<n;i++){const e=A.pool[Math.floor(rnd()*A.pool.length)];got[e]=(got[e]||0)+1;}Object.entries(got).forEach(([e,k])=>addEl(e,k));
    const c=Math.round((o.boss?60:o.big?8:3)*(o.pk||1));S.coins+=c;S.kills++;qEv('kill');xKill();const pk=hProg(),st=hStage();
    {const R=hReq(A);if(st===1&&!o.big){pk.s1++;if(pk.s1>=R.s1)hUnlock(2);}else if(st===2){pk.s2++;if(o.big)pk.s2b++;if(pk.s2>=R.s2&&pk.s2b>=R.s2b)hUnlock(3);}else if(st===3&&o.big){pk.s3++;if(pk.s3>=R.s3)hUnlock(4);}}
    if(o.boss){bossDay(pk);pk.bn++;pk.bk=(pk.bk||0)+1;{const NX=null;if(NX)setTimeout(()=>toast(`🌀 ${hPlace().n} 스테이지 3에 <b>${NX.n} 스테이지 1</b>로 가는 게이트가 생겼어요!`,3200),3200);}toast(`👑 우두머리 <b>${o.nm}</b>을(를) 잡았어요!<br><small>원소 ${n}개 + 레시피북</small>`,3000);setTimeout(()=>gotBook(bookPick('hunt')),500);bossStory(A,o.nm);}
    else if(rnd()<(o.big?.1:.03)*bookMul())setTimeout(()=>gotBook(bookPick('hunt')),400);
    if(rnd()<(o.big?.4:.2)){const h=Math.min(hpMax(),HT.hp+Math.round((o.big?15+Math.floor(rnd()*6):6+Math.floor(rnd()*5))*hpMax()/100))-HT.hp;if(h>0){HT.hp+=h;/* PIXELFX-PC */window.__pcfx&&__pcfx.heal(HT.scene,bendP(HT.pos.clone().add(new THREE.Vector3(0,1.5,0))));floatText('HP +'+h,HT.pos.clone().add(new THREE.Vector3(0,5,0)),HT.cam,'#7dffb0');}}
    floatText(`+🪙${c}  ${Object.entries(got).map(([e,k])=>`+${e}${k>1?'×'+k:''}`).join(' ')}`,o.m.position.clone().add(new THREE.Vector3(0,2,0)),HT.cam,'#9affc0');save();updHud();
    if(!o.boss)setTimeout(()=>{if(SC.hunt)spawnMon(o.big);},2500+rnd()*1500);if(curTab==='hunt')renderPanel();}}
function updHp(){$('#hpBar i').style.width=clamp(HT.hp/hpMax()*100,0,100)+'%';$('#hpN')&&($('#hpN').textContent=Math.ceil(HT.hp));}
/* 사냥터 안에서 다른 장소로: 빛기둥 워프 */
async function warpMap(id,side,st){if(ACT.busy)return;await warpTo('hunt',()=>{S.hplace=id;S.hstage=st||1;markVis(id,st||1);save();HT.pos.set(side*(GATE_X-5),0,0);HT.face=side<0?Math.PI/2:-Math.PI/2;HT.target=null;buildIsland();HT.cam.position.set(HT.pos.x,30,HT.pos.z+20);renderPanel();toast(`${hPlace().ic} ${hPlace().n} · ${ST_NAME[hStage()]}`,1600);});}
/* ═════ 탐험: 무작위 행성 · 특산 재료 · NPC 종족 데려오기 ═════ */
/* 종족 = 동물(+로봇) 주민 · 행성마다 암컷 4 · 수컷 4 = 8마리 고정 (f 0~3, m 4~7) */
const SPECIES={
  leaf:{an:'rabbit',n:'토끼',job:'정원사',ic:'🐰',perk:'나무·바위가 더 빨리 다시 자라요 (90초 → 60초)',fav:'C',fur:['#f6f2ee','#e8d6c0','#c8a888','#b8b4bc'],mz:'#fffaf4',f:['봄이','나리','꽃님','이슬'],m:['새싹','토리','풀잎','단풍'],say:['꽃이 피는 소리 들려?','당근 밭 가꾸는 중이야','초록초록 좋아']},
  fox:{an:'fennec',n:'사막여우',job:'상인',ic:'🦊',perk:'상점에서 살 때 더 싸요 (×3 → ×2.4)',fav:'Si',fur:['#f0c890','#e8b878','#f4d8a8','#e0a868'],mz:'#fff6e8',f:['사라','두나','미르','루피'],m:['모래','바루','칸','오아'],say:['좋은 물건 있으면 말해!','흥정은 내 특기지','사막 바람이 그리워']},
  fin:{an:'seal',n:'물범',job:'어부',ic:'🦭',perk:'낚시·잠수 때 가끔 한 마리 더',fav:'Na',fur:['#c8ccd4','#e8eaee','#a8aab4','#d8d0c4'],mz:'#f4f4f6',f:['몽실','파랑','해미','라니'],m:['물결','퐁당','조아','바다'],say:['오늘 물때가 좋아','파도 소리 최고','생선 구워 먹자!']},
  snow:{an:'penguin',n:'펭귄',job:'요리사',ic:'🐧',perk:'탐험할 때 체력이 3배 빨리 차요',fav:'H',fur:['#2a3448','#30303a','#3a4a6a','#4a4a58'],mz:'#ffffff',f:['눈꽃','소복','하양','설이'],m:['뽀득','얼음','차돌','겨울'],say:['따뜻한 수프 먹을래?','손 시렵지 않아?','미끄럼 타고 싶다']},
  mush:{an:'deer',n:'사슴',job:'연구원',ic:'🦌',perk:'레시피북이 더 자주 나와요 (×1.6)',fav:'N',fur:['#c08a58','#a87448','#d4a070','#9a6a48'],mz:'#fbeedd',f:['송이','몽글','이끼','노을'],m:['팽이','콩이','숲돌','도토'],say:['이 조합 신기하지?','실험은 즐거워!','버섯 냄새 좋아']},
  horn:{an:'bear',n:'곰',job:'대장장이',ic:'🐻',perk:'탐험 공격력 +3',fav:'Fe',fur:['#8a5a3a','#6a4a30','#c89a6a','#f0e8dc'],mz:'#f0dcc0',f:['화로','이글','불꽃','단비'],m:['쇠돌','망치','단단','곰돌'],say:['쇠는 뜨거울 때 두드려야지','칼 좀 보여 줘!','꿀 있어?']},
  shine:{an:'cat',n:'고양이',job:'보석 세공사',ic:'🐱',perk:'보석 원석이 2배 잘 나와요',fav:'Au',fur:['#f0a050','#a8a8b0','#f4e4c8','#4a4448'],mz:'#fff8f0',f:['반디','유리','루미','별빛'],m:['샤인','은하','치즈','뭉치'],say:['반짝이는 게 좋아','원석 있으면 보여 줘','햇볕 낮잠 최고야']},
  wing:{an:'owl',n:'부엉이',job:'배달부',ic:'🦉',perk:'친구 선물을 하루 2번 보낼 수 있어요',fav:'O',fur:['#a07a50','#8a7a6a','#c8b8a0','#e8e4ec'],mz:'#f6ead6',f:['깃털','하늘','나래','솔솔'],m:['바람','퐁퐁','부엉','구름'],say:['배달 왔어요~','바람 타고 슝!','밤하늘 산책 좋아']},
  bot:{an:'bot',n:'로봇',job:'수리공',ic:'🤖',perk:'작업대에서 광물을 분해하면 원소가 2배',fav:'Fe',fur:['#c8d0d8','#e0c890','#a8c8d8','#d8b8c8'],mz:'#c8d0d8',f:['띠링','코코','루루','반짝'],m:['볼트','너트','깡통','삑삑'],say:['삐빅! 고칠 거 있어?','기름칠 완료!','톱니가 잘 돌아가','우리 고철은 옛날 가운데 별을 지키던 기계래']}};
SPECIES.axo={an:'axo',n:'우파루파',job:'잠수부',ic:'🦎',perk:'잠수할 때 숨이 더 오래가요 (산소 1.5배)',fav:'I',fur:['#ffb8c8','#f4d0e0','#c8a8e8','#e8e0d8'],mz:'#fff0f4',f:['물방울','퐁이','몽돌','조약'],m:['뽀글','소라','물살','종이'],say:['물 아래에도 다 있어','오늘은 뭘 건져 올까','종소리를 한 번만 다시 듣고 싶어']};
const SEX_IC={f:'♀',m:'♂'};
/* 고양이 품종: 주민 번호(0~3 암, 4~7 수)마다 다름 · pat 머리 무늬, ear 귀 모양, tl 꼬리, eye 눈 색 */
const CATB=[
  {br:'스코티시 폴드',fur:'#d8d0c8',mz:'#fbf6ee',pat:'tabby',sc:'#a8a098',ear:'fold',tl:'long',eye:'#e0a030'},
  {br:'페르시안',fur:'#f8f4f0',mz:'#ffffff',pat:'solid',ear:'small',tl:'fluffy',eye:'#4a90d8',fluff:1},
  {br:'재패니즈 밥테일',fur:'#fbf6ee',mz:'#ffffff',pat:'calico',ear:'tri',tl:'bob',eye:'#c8a030'},
  {br:'샴',fur:'#f0e2cc',mz:'#5a4030',pat:'point',pc:'#5a4030',ear:'big',tl:'thin',eye:'#4ab0f0'},
  {br:'코리안 숏헤어',fur:'#f0a050',mz:'#fff8f0',pat:'tabby',sc:'#c06a2a',ear:'tri',tl:'long',eye:'#d0a020'},
  {br:'아메리칸 숏헤어',fur:'#c8ccd0',mz:'#f4f4f4',pat:'mack',sc:'#3a3a40',ear:'tri',tl:'long',eye:'#4aa060'},
  {br:'메인쿤',fur:'#8a6040',mz:'#f4ead8',pat:'tabby',sc:'#4a3020',ear:'tuft',tl:'fluffy',eye:'#c89030',fluff:1},
  {br:'러시안 블루',fur:'#8a96a8',mz:'#9aa6b8',pat:'solid',ear:'tri',tl:'long',eye:'#5ad070'}];
/* 주민 i(0~7)의 고정 이름·생김새 */
function resLook(spk,i){const sp=SPECIES[spk],f=i<4,h=k=>hash(i,k,spk.length*7+spk.charCodeAt(0));const P=(L,k)=>L[Math.floor(h(k)*L.length)%L.length];
  return {an:sp.an,sex:f?'f':'m',skin:sp.fur[i%4],mz:sp.mz,fit:f?['dress','overall','dress','hoodie'][i%4]:['overall','hoodie','overall','hoodie'][i%4],
    shirt:P(['#4a8fe0','#e5483d','#5fd0a0','#ffd84a','#c48aff','#ff9ac0','#f4f4f4','#ff8a3d'],1),pants:P(['#3a4a7a','#2a2a3a','#7a5a3a','#5a8a4a','#9a4a6a'],2),hat:'none',hatC:P(f?['#ff5a8a','#ffd84a','#c48aff','#5ad0ff']:['#e5483d','#3a4a7a','#2a8a5a','#ffb030'],3),
    eye:sp.an==='owl'?P(['#ffb030','#ffd84a','#ff8a3d'],4):'#1e1418',name:(f?sp.f:sp.m)[i%4],...(sp.an==='cat'?(({br,...o})=>Object.assign(o,{skin:o.fur,br}))(CATB[i]):{})};}
const brOf=v=>v&&v.sp&&v.idx!=null?(resLook(v.sp,v.idx).br||''):'';
const hasPerk=sp=>(S.crew||[]).some(c=>c.sp===sp);
const bookMul=()=>hasPerk('mush')?1.6:1;
const pickOf=L=>L[Math.floor(rnd()*L.length)];
/* 종족 장식: 머리(head) 기준 · 귀 높이 y≈.95, 정수리 y≈1.85 */
function npcChar(v){if(!v.sp)return makeChar(Object.assign({},DEF.look,v.look||{}));const sp=SPECIES[v.sp],L=v.idx!=null?resLook(v.sp,v.idx):Object.assign({},DEF.look,v.look||{},{an:sp.an,skin:sp.fur[0],mz:sp.mz,sex:'f',hat:'none',hatC:'#ff5a8a'});return makeChar(L);}
const resLeft=spk=>[0,1,2,3,4,5,6,7].filter(i=>!(S.crew||[]).some(c=>c.sp===spk&&c.idx===i)&&!(S.arrive||[]).some(a=>a.v.sp===spk&&a.v.idx===i));
function genNpc(A){const L=resLeft(A.sp);if(!L.length)return null;const idx=pickOf(L),lk=resLook(A.sp,idx);
  const req=rnd()<.5?{t:'kill',n:12+Math.floor(rnd()*9)}:{t:'mat',k:pickOf(A.mats),n:3+Math.floor(rnd()*3)};return {n:lk.name,sp:A.sp,idx,sex:lk.sex,req,acc:0,k:0};}
const xmName=k=>{const q=XMATS.find(o=>o.k===k);return q?`${q.i} ${q.n}`:k;};
const reqTxt=q=>q.req.t==='kill'?`이 행성 괴물 ${q.req.n}마리 물리쳐 주기`:`${xmName(q.req.k)} ${q.req.n}개 가져다주기`;
const reqProg=q=>q.req.t==='kill'?Math.min(q.k,q.req.n):Math.min((S.mat||{})[q.req.k]||0,q.req.n);
const reqDone=q=>q.acc&&reqProg(q)>=q.req.n;
function nodeMesh(A){const g=new Geo(),c=A.col;g.add(new THREE.DodecahedronGeometry(.75,0),'#8a8478',{p:[0,.4,0],s:[1.3,.6,1.1],j:.06});[[0,.9,0,1],[.5,.7,.3,.7],[-.45,.7,-.2,.75],[.1,.65,-.5,.6]].forEach(([x,y,z,k])=>g.add(new THREE.OctahedronGeometry(.32*k,0),c,{p:[x,y+.25*k,z],s:[1,1.6,1],j:.04}));
  const m=vmesh(g.build());const gl=new THREE.Mesh(new THREE.SphereGeometry(1.4,12,8),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.18,depthWrite:false}));gl.position.y=.8;m.add(gl);m.userData.gl=gl;return m;}
function xBuild(){const A=hPlace(),H=HT,sc=H.scene;(H.nodes||[]).forEach(o=>sc.remove(o.m));H.nodes=[];if(H.npc){sc.remove(H.npc.c.g);sc.remove(H.npc.mk);H.npc=null;}
  for(let i=0;i<6;i++){let x=0,z=0,k=0;do{x=(rnd()-.5)*(FL*2-16);z=(rnd()-.5)*(FW*2-8);k++;}while(k<40&&(!huntOk(new THREE.Vector3(x,0,z))||Math.hypot(x-H.pos.x,z-H.pos.z)<6));const m=nodeMesh(A);m.position.set(x,H.swim?1.2:0,z);sc.add(m);H.nodes.push({m,k:A.mats[i%A.mats.length]});}
  if(hStage()!==1||!A.sp)return;S.xnpc=S.xnpc||{};let q=S.xnpc[A.id];if(q&&(q.idx==null||!resLeft(A.sp).includes(q.idx)))q=null;if(!q){q=genNpc(A);if(!q){delete S.xnpc[A.id];return;}S.xnpc[A.id]=q;save();}
  const c=npcChar(q);c.g.position.set(-GATE_X+15,H.swim?1.6:0,-4);sc.add(c.g);
  const mk=new THREE.Mesh(new Geo().add(BOX(.32,1,.32),'#ffffff',{p:[0,.9,0]}).add(BOX(.32,.32,.32),'#ffffff',{p:[0,0,0]}).build(),new THREE.MeshBasicMaterial({color:0xffd84a}));sc.add(mk);H.npc={c,q,mk,t:0};
  H.deco=H.deco.filter(m=>{const near=Math.hypot(m.position.x-c.g.position.x,m.position.z-c.g.position.z)<5;if(near)sc.remove(m);return !near;});}
function xStep(dt,now){const H=HT;(H.nodes||[]).forEach(o=>{o.m.rotation.y+=dt*.6;o.m.userData.gl.scale.setScalar(1+Math.sin(now/300)*.12);});
  for(let i=(H.nodes||[]).length-1;i>=0;i--){const o=H.nodes[i];if(Math.hypot(H.pos.x-o.m.position.x,H.pos.z-o.m.position.z)<2.2){H.nodes.splice(i,1);H.scene.remove(o.m);const n=1+(rnd()<.4?1:0),q=XMATS.find(x=>x.k===o.k);S.mat[o.k]=(S.mat[o.k]||0)+n;save();
    burst(H.scene,o.m.position.clone().add(new THREE.Vector3(0,1,0)),hPlace().col,12);floatText(`+${q.i} ${q.n}${n>1?' ×'+n:''}`,o.m.position.clone().add(new THREE.Vector3(0,3,0)),H.cam,'#ffe08a');popIcon(q.i);
    if(!(S.tut&&S.tut.xnode)){S.tut=S.tut||{};S.tut.xnode=1;save();toast(`${q.i} <b>${q.n}</b>은(는) 이 행성에서만 나는 특산 재료예요!`,2600);}if(curTab==='hunt')renderPanel();}}
  const N=H.npc;if(N){N.t+=dt;const c=N.c,d=H.pos.clone().sub(c.g.position);animChar(c,dt,false);if(d.length()<9)c.g.rotation.y=Math.atan2(d.x,d.z);
    (c.wings||[]).forEach(w=>w.rotation.z=Math.sin(now/160)*.35*w.userData.wing);const show=!N.q.acc||reqDone(N.q);N.mk.visible=show;N.mk.position.set(c.g.position.x,c.g.position.y+6.2+Math.sin(now/250)*.25,c.g.position.z);N.mk.rotation.y+=dt*2;
    N.mk.material.color.set(reqDone(N.q)?0x7affb0:0xffd84a);}}
function xKill(){const q=(S.xnpc||{})[hPlace().id];if(q&&q.acc&&q.req.t==='kill'&&q.k<q.req.n){q.k++;if(q.k===q.req.n)toast(`✅ ${esc(q.n)}의 부탁을 다 했어요! 가서 말을 걸어 봐요`,2400);}}
async function xTalk(){const H=HT,N=H.npc;if(!N||ACT.busy)return;const q=N.q,sp=SPECIES[q.sp],A=hPlace();ACT.busy=1;H.held=false;holoSay.nm=`${sp.ic} ${esc(q.n)}`;qEv('friend');
  try{if(!q.acc){const k=await holoSay(`안녕! 나는 ${brOf(q)?brOf(q)+' ':''}${sp.n} <b>${esc(q.n)}</b>이야. 이 ${A.n}에서 ${sp.job} 일을 하고 있어.<br>너희 행성 이야기 들었어… 나도 가 보고 싶다!<br><br>부탁 하나 들어줄래? <b>${reqTxt(q)}</b>`,['좋아, 할게!','나중에']);holoHide();if(k===0){q.acc=1;q.k=0;save();toast(`📜 부탁: ${reqTxt(q)}`,2400);}}
    else if(!reqDone(q)){await holoSay(`${reqTxt(q)} · 지금 <b>${reqProg(q)}/${q.req.n}</b><br>${pickOf(vSay(q))}`,['알겠어']);holoHide();}
    else{if(!(S.ever||[]).includes(q.sp+'_'+q.idx)){everAdd(q);save();toast(`🐾 주민 모음판에 <b>${esc(q.n)}</b>이(가) 올라갔어요 (${everN()}/72)`,2400);}if(crewLoad()>=CREW_MAX){await holoSay(`정말 고마워! 그런데 너희 행성은 지금 꽉 찼대 (${CREW_MAX}/${CREW_MAX}, 이사 올 주민 포함).<br><small>♥ 친구 탭에서 한 명을 원래 행성으로 돌려보내면 같이 갈 수 있어요</small>`,['알겠어']);holoHide();return;}const k=await holoSay(`정말 고마워! 약속대로 너희 행성에 같이 가도 될까?<br><small>${sp.ic} ${sp.job}: ${sp.perk}</small>`,['같이 가자!','조금 이따가']);holoHide();
      if(k===0){if(q.req.t==='mat')S.mat[q.req.k]-=q.req.n;const v={id:'cw_'+q.sp+'_'+q.idx,n:q.n,lv:0,idx:q.idx,sex:q.sex,fav:sp.fav,say:sp.say,sp:q.sp,from:A.id};arriveAdd(v);everAdd(v);delete S.xnpc[A.id];save();
        const c=N.c;burst(H.scene,c.g.position.clone().add(new THREE.Vector3(0,2,0)),0xffd84a,24);H.scene.remove(N.mk);await tween(700,u=>{c.g.position.y=u*u*6;c.g.scale.setScalar(Math.max(.01,1-u));});H.scene.remove(c.g);H.npc=null;ACT.k='';
        toast(`🏠 <b>${esc(q.n)}</b>이(가) 이사 오기로 했어요!<br><small>짐을 싸서 게임 시간으로 하루 뒤 유인선을 타고 와요</small>`,3600);moveLetter(q,A);}}}
  finally{holoSay.nm=null;ACT.busy=0;renderPanel();}}
function xPanel(){const A=hPlace(),sp=SPECIES[A.sp];if(!sp)return '';const q=(S.xnpc||{})[A.id];
  const mats=A.mats.map(k=>`${xmName(k)} ${(S.mat||{})[k]||0}`).join(' · ');
  const nIn=8-resLeft(A.sp).length,cnt=` <small>(우리 행성에 ${nIn}/8)</small>`;const npc=!resLeft(A.sp).length?`<small>${sp.ic} ${sp.n} 주민 8마리가 모두 우리 행성에 살아요</small>`:!q?`<small>${sp.ic} 스테이지 1에 ${sp.n} 주민이 살아요${cnt}</small>`:!q.acc?`<small>${sp.ic} <b>${esc(q.n)}</b> ${SEX_IC[q.sex]||''}이(가) 기다려요${cnt} · 💬 말 걸기 (스테이지 1)</small>`:`<small>📜 ${esc(q.n)}의 부탁: ${reqTxt(q)} <b>${reqProg(q)}/${q.req.n}</b>${reqDone(q)?' ✅ 말 걸어서 데려가기':''}</small>`;
  return `<div class="qc" style="margin:6px 0"><small>특산 재료: ${mats}</small><br>${npc}</div>`;}
/* 우주선 → 무작위 행성 (행성 Lv에 맞는 곳 중 무게대로) */
function exploreGo(){const L=HPLACES.filter(p=>planetLv()>=p.lv&&p.w>0);if(!L.length){toast(`🔒 행성 Lv.${HPLACES[0].lv}부터 탐험할 수 있어요`);return;}
  /* 행성 Lv.5인데 곰을 아직 못 만났으면 → 꼭 불꽃 화산 (곰 강화소용) */if(planetLv()>=5&&!hVis('volc',1)&&!bearOf()&&![].concat(S.arrive||[]).some(a=>a&&a.v&&a.v.sp==='horn')){flyTo('volc');return;}let r=rnd()*L.reduce((a,p)=>a+p.w,0),pick=L[0];for(const p of L){r-=p.w;if(r<=0){pick=p;break;}}flyTo(pick.id);}
/* 미니맵: 위쪽 가운데 · 나(흰색), 괴물(빨강, 크기로 보스·일반), 게이트(보라) */
function drawMini(now){const c=$('#hMini');if(!c||(HT.miniT&&now-HT.miniT<90))return;HT.miniT=now;const g=c.getContext('2d'),W=c.width,H=c.height,X=x=>(x+FL)/(FL*2)*(W-8)+4,Z=z=>(z+FW)/(FW*2)*(H-8)+4;
  g.clearRect(0,0,W,H);g.fillStyle='rgba(20,24,40,.55)';g.fillRect(0,0,W,H);g.fillStyle=hPlace().top;g.globalAlpha=.55;g.fillRect(4,4,W-8,H-8);g.globalAlpha=1;
  HT.gates.forEach(q=>{g.fillStyle=q.lock?'#888':'#b48aff';q.mid?g.fillRect(X(q.m.position.x)-6,Z(q.m.position.z)-3,12,6):g.fillRect(X(q.m.position.x)-3,Z(0)-6,6,12);});
  HT.mons.forEach(o=>{const r=o.boss?5:o.big?3.4:2;g.fillStyle=o.boss?'#ffd84a':'#ff5a5a';g.beginPath();g.arc(X(o.m.position.x),Z(o.m.position.z),r,0,6.3);g.fill();});
  g.fillStyle='#fff';g.strokeStyle='#2a2140';g.lineWidth=1.5;g.beginPath();g.arc(X(HT.pos.x),Z(HT.pos.z),3.2,0,6.3);g.fill();g.stroke();}

/* ═════ 캐릭터 미리보기 ═════ */
const CH={};
function initChar(){const scene=new THREE.Scene();scene.background=skyTex('#ffd9b8','#fff4e0');const cam=new THREE.PerspectiveCamera(36,1,.5,100);lights(scene,0xffffff,0xd8b890,.9).position.set(-6,12,10);
  const ped=vmesh(new Geo().add(CYL(3.1,3.3,.6,32),(x,y,z,ny)=>ny>.5?'#6cc04f':'#8a6a44',{p:[0,.2,0],j:.08}).build());ped.position.y=-.5;scene.add(ped);
  Object.assign(CH,{scene,cam,rot:.4,c:null});rebuildChar();SC.char=CH;}
/* 옷장: 위 탭 · 왼쪽 캐릭터 · 오른쪽 고르기 · 나가기 누르면 바로 저장하고 제자리로 */
let WARD=null;
async function openWard(){if(ACT.busy)return;ACT.busy=1;cine(true);await fadeTo(1,false,350);WARD={from:curTab,tab:'hair'};document.body.classList.add('ward');setTabRaw('char');await fadeTo(0,false,350);cine(false);ACT.busy=0;ACT.k='';}
async function closeWard(){if(!WARD)return;ACT.busy=1;cine(true);await fadeTo(1,false,350);const nm=$('#nm');if(nm&&nm.value.trim())S.look.name=nm.value.trim().slice(0,8);save();const from=WARD.from;WARD=null;document.body.classList.remove('ward');setTabRaw(from);toast('👗 옷을 저장했어요',1400);await fadeTo(0,false,350);cine(false);ACT.busy=0;ACT.k='';}
function wardHTML(sw,L){const T=[['hair','💇 머리'],['face','🙂 얼굴'],['cloth','👕 옷'],['hat','🎩 모자·소품']],opt=(key,list,def)=>`<div class="row wrap">${list.map(([k,n])=>`<button class="pbtn mini ${(L[key]||def)===k?'on':''}" data-a="look" data-k="${key}" data-v="${k}">${n}</button>`).join('')}</div>`;let b='';
  if(WARD.tab==='hair')b=`<small>머리 모양</small>${opt('hs',[['short','짧은 머리'],['twin','양갈래'],['pony','포니테일']],'short')}<small>머리 색</small>${sw('hair',['#2a2140','#5a3a2a','#c8783a','#f4d060','#ff9ac0','#6ac0f0','#f4f4f4'])}`;
  else if(WARD.tab==='face')b=`<small>피부</small>${sw('skin',['#ffe0c4','#ffd9b8','#e8b48a','#c88a5a','#8a5a3a'])}<small>눈</small>${sw('eye',['#b07a3a','#4a2a1a','#5aa0d8','#4a8a5a','#a05ad0','#d84a5a'])}`;
  else if(WARD.tab==='cloth')b=`<small>옷</small>${opt('fit',[['overall','멜빵'],['hoodie','후드티'],['dress','원피스'],...SEW.filter(q=>q.g==='fit'&&clN(q.k)>0).map(q=>[q.k,'🧵 '+q.n])],'overall')}<small>옷 색</small>${sw('shirt',['#4a8fe0','#e5483d','#5fd0a0','#ffd84a','#c48aff','#ff9ac0','#f4f4f4','#3a3a4a'])}<small>포인트 색</small>${sw('pants',['#3a4a7a','#2a2a3a','#7a5a3a','#5a8a4a','#9a4a6a'])}`;
  else b=`<small>모자</small>${opt('hat',[['none','없음'],['beret','베레모'],['cap','캡'],['helmet','헬멧'],['ribbon','리본'],['crown','왕관'],...SEW.filter(q=>q.g==='hat'&&clN(q.k)>0).map(q=>[q.k,'🧵 '+q.n])],'none')}<small>모자 색</small>${sw('hatC',['#ff6a4a','#4a8fe0','#ffd84a','#5fd0a0','#ff5a7a','#2a2140'])}<small>소품</small>${opt('acc',[['none','없음'],...SEW.filter(q=>q.g==='acc'&&clN(q.k)>0).map(q=>[q.k,'🎀 '+q.n])],'none')}<small>손에 들기</small>${opt('hand',[['none','없음'],...SEW.filter(q=>q.g==='hand'&&clN(q.k)>0).map(q=>[q.k,'🌂 '+q.n])],'none')}`;
  $('#wardTop').innerHTML=T.map(([k,n])=>`<button class="pbtn mini ${WARD.tab===k?'on':''}" data-a="wTab" data-k="${k}">${n}</button>`).join('')+`<button class="pbtn mini on" data-a="wardX">🚪 나가기</button>`;
  return `<h3 style="margin-top:0">👗 옷장</h3>${b}`;}
function rebuildChar(){if(CH.scene){if(CH.c)CH.scene.remove(CH.c.g);CH.c=makeChar(S.look);CH.c.g.scale.setScalar(1.25);CH.scene.add(CH.c.g);}
  if(PL.me){const old=PL.me;PL.scene.remove(old.g);PL.me=makeChar(S.look);PL.scene.add(PL.me.g);}
  if(MN.me){MN.scene.remove(MN.me.g);MN.me=makeChar(S.look,'pick');MN.scene.add(MN.me.g);}
  if(HT.me){HT.scene.remove(HT.me.g);HT.me=makeChar(S.look,'sword');HT.scene.add(HT.me.g);}
  Object.values(RMS).forEach(R=>{R.scene.remove(R.me.g);R.me=makeChar(S.look);R.scene.add(R.me.g);});}
function stepChar(dt,now){CH.c.g.visible=!CARD_ON;if(!CH.drag)CH.rot+=dt*.5;CH.c.g.rotation.y=CH.rot;CH.wave=(CH.wave||0)+dt;animChar(CH.c,dt,false);CH.c.armR.rotation.z=Math.sin(now/300)*.15+.1;
  const av=Math.max(160,innerHeight-(panel.hidden?0:panel.offsetHeight)-110),d=Math.max(11,7.4*innerHeight/(av*2*Math.tan(CH.cam.fov*Math.PI/360)));if(WARD){const dd=15,hw=dd*Math.tan(CH.cam.fov*Math.PI/360)*CH.cam.aspect,ox=hw*.5;CH.cam.position.set(ox,3.4,dd);CH.cam.lookAt(ox,3,0);}else{CH.cam.position.set(0,3.6,d);CH.cam.lookAt(0,2.7,0);}}

/* ═════ 탭·패널 ═════ */
let curTab='planet';
const tabBtns=[...document.querySelectorAll('#tabs button')];
function goHunt(){if(!(S.bld&&S.bld.warp)){toast(`🌀 행성 Lv.${HPLACES[0].lv}이 되면 워프게이트가 생겨요<br><small>워프게이트로 가 본 탐험 행성에 다시 가요</small>`,2400);return false;}const ban=(S.huntBan||0)-Date.now();if(ban>0){toast(`😵 아직 쉬는 중이에요 · ${Math.ceil(ban/1000)}초 뒤에 갈 수 있어요`,2000);return false;}if(curTab!=='planet'){setTabRaw('planet');}if(!HPLACES.some(p=>hVis(p.id,1))){toast('🚀 탐험은 <b>우주선</b>을 타고 떠나요<br><small>우주선을 눌러 단말기에서 "🧭 탐험 떠나기"</small>',3000);return false;}openWPick();return true;}
/* 우주선으로 사냥터 스테이지 1에 처음 가기: 행성에서 이륙 → 하얗게 → 사냥터에 착륙 */
const SHIP_FLY_LV=1;setInterval(()=>{try{if(S&&S.ship)shipTick();}catch(e){}},4000);
async function flyTo(pid){if(ACT.busy||!HPLACES.some(p=>p.id===pid))return;$('#term').hidden=true;if(curTab!=='planet')setTabRaw('planet');ACT.busy=1;cine(true);const P=PL,sh=P.ship;
  await shipUp(sh);updShip();
  if(!SC.hunt)initHunt();HUNT_PICK={pid,st:1};huntArrive();setTabRaw('hunt');const H=HT,m=vmesh(shipGeo());dressShip(m);m.position.set(H.pos.x+1,0,-7);m.rotation.y=-Math.PI/2;m.updateMatrixWorld();H.scene.add(m);H.shipM=m;H.me.g.visible=false;H.cam.position.set(H.pos.x,30,H.pos.z+20);
  const Y=new THREE.Vector3(0,1,0),gp=new THREE.Vector3(H.pos.x+5,.1,-3),fx=(q,c)=>burst(H.scene,q,c,1);
  /* 선 채로 착륙 · 문(로컬 +x)은 카메라 쪽(+z) */
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0)));m.userData.stand=1;const place=t=>m.position.copy(t).sub(SH_TAIL.clone().applyQuaternion(m.quaternion));
  shipFlame(m,true);place(gp.clone().addScaledVector(Y,60));
  fadeTo(0,true,400);await tween(2300,u=>{const e=1-Math.pow(1-u,3),h=(1-e)*60;place(gp.clone().addScaledVector(Y,h));flick(m,.5+(1-u)*.8);if(h<10&&rnd()<.8)ringDust(fx,gp,Y,1.5+(10-h)*.5,0xe8e0d0);});
  shipFlame(m,false);place(gp);for(let i=0;i<12;i++)ringDust(fx,gp,Y,2+rnd()*3,0xe8e0d0);await wait(350);
  {const b=ladW(m,-4.7);H.pos.set(b.x,0,b.z);H.face=Math.atan2(m.position.x-b.x,m.position.z-b.z);await ladderLeave(m,H.me,f=>H.meFx=f,w=>{H.pos.set(w.x,0,w.z);H.me.g.position.copy(H.pos);});H.target={pt:H.pos.clone().add(new THREE.Vector3(-2.5,0,3.5))};await wait(1100);H.target=null;}const first=!hVis(pid,1);markVis(pid,1);toast(first?`🔭 새 행성 발견! <b>${hPlace().ic} ${hPlace().n}</b>`:`🚀 ${hPlace().ic} ${hPlace().n}에 도착했어요!`,2400);cine(false);ACT.busy=0;ACT.k='';renderPanel();if(first&&HT.npc)setTimeout(()=>holoTip(`이 행성에는 <b>${SPECIES[hPlace().sp].n}</b> 친구가 살아요! 다가가서 💬 대화해 봐요. 부탁을 들어주면 우리 행성으로 데려갈 수 있어요.`),900);}
/* 워프할 장소·스테이지 고르기 (열린 곳만) */
let HUNT_PICK=null;
function huntArrive(){const pk=HUNT_PICK||{pid:'field',st:1};HUNT_PICK=null;S.hplace=pk.pid;S.hstage=pk.st;HT.hp=hpMax();HT.auto=false;HT.pos.set(-GATE_X+5,0,0);HT.face=Math.PI/2;HT.target=null;buildIsland();HT.cam.position.set(HT.pos.x,30,HT.pos.z+20);}
function openWPick(){const W=$('#wpick'),lv=planetLv(),hb=coreHeart(),seen=HPLACES.filter(P=>hb?(P.w>0||sunkOn()):hVis(P.id,1)),un=HPLACES.length-seen.length;W.innerHTML=`<div class="pbox wpBox"><div class="row" style="justify-content:space-between"><h3 style="margin:0">🌀 어느 행성으로 워프할까요?</h3><button class="pbtn mini" data-wp="x">닫기</button></div>
  ${seen.map(P=>{const pr=hProg(P.id),q=(S.xnpc||{})[P.id],sp=SPECIES[P.sp];return `<div class="wpRow"><b>${P.ic} ${P.n}</b> <small>${sp.ic} ${sp.n} ${8-resLeft(P.sp).length}/8${q?` · ${esc(q.n)} ${SEX_IC[q.sex]||''}이(가) 기다려요`:''}</small><div class="row">${[1,2,3,4].map(n=>{const o=hb?(n<4||pr.open>=4||hVis(P.id,4)):pr.open>=n&&hVis(P.id,n);return `<button class="pbtn mini ${o?'on':''}" data-wp="${P.id}" data-st="${n}" ${o?'':'disabled'}>${o?'':'🔒'}${n<4?'스테이지 '+n:'👑 우두머리'}</button>`;}).join('')}</div></div>`;}).join('')}
  ${un?`<p class="hint">🔭 아직 못 가 본 행성 ${un}곳 · 새 행성은 🚀 우주선 "탐험 떠나기"로 무작위로 가요</p>`:''}${hb?'<p class="hint">❤ 심장의 빛 줄기로 군도 열 행성과 이어졌어요 · 가 본 적 없는 스테이지에도 바로 가요</p>':''}<p class="hint">스테이지를 깨면 다음 스테이지가 열려요 · 작은 괴물 50 → 2 · 50마리(큰 10) → 3 · 큰 괴물 30 → 👑</p></div>`;W.hidden=false;}
document.addEventListener('click',e=>{const b=e.target.closest('#wpick [data-wp]');if(!b)return;const W=$('#wpick');W.hidden=true;if(b.dataset.wp==='x')return;HUNT_PICK={pid:b.dataset.wp,st:+b.dataset.st};warpTo('hunt');});
function setTab(t){if(VISIT&&t!=='planet'){toast('친구 행성에서는 🚀 우리 행성으로 돌아가야 다른 곳에 갈 수 있어요',2000);return;}if(t==='hunt'&&curTab!=='hunt'&&!ACT.busy){goHunt();return;}if(!ACT.raw&&!ACT.busy&&t!==curTab&&curTab==='hunt'&&t==='planet'){warpTo(t);return;}if(t==='mine'&&curTab!=='mine'&&!ACT.raw){if(curTab==='planet'||PL.scene){enterMine();return;}}setTabRaw(t);}
function setTabRaw(t){curTab=t;{const o=document.getElementById('o2');if(o)o.hidden=t!=='hunt'||!hPlace().under;}tabBtns.forEach(b=>b.setAttribute('aria-selected',String(b.dataset.t===t)));
  if(t==='mine'&&!SC.mine)initMine();if(t==='hunt'&&!SC.hunt)initHunt();if(t==='char'&&!SC.char)initChar();resize();
  $('#pSeg').hidden=t!=='planet'||!!VISIT;if(t!=='char')CHEDIT=false;$('#hpChip').hidden=t!=='hunt';$('#hMini').hidden=t!=='hunt';$('#lvChip').hidden=!(t==='planet'||t==='friend');$('#rotSide').hidden=t==='char'||t==='friend'||t==='set';$('#exitSide').hidden=!(t==='mine'||t==='room'||t==='hunt');
  if(t!=='planet'||pSub!=='deco'){setGhost(null);selectDeco(null);if(PL.scene)bCancel();}if(t==='mine'&&MN.scene)heatHud();renderPanel();}
tabBtns.forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.t)));$('#exitB').addEventListener('click',exitHere);
[...document.querySelectorAll('#pSeg button')].forEach(b=>b.addEventListener('click',()=>{pSub=b.dataset.s;document.querySelectorAll('#pSeg button').forEach(x=>x.classList.toggle('on',x===b));if(pSub!=='deco'){setGhost(null);selectDeco(null);bCancel();}renderPanel();}));
const panel=$('#panel');let bagOpen=false;
$('#bagB').addEventListener('click',()=>{if(VISIT){toast('🎒 가방은 우리 행성에서 열 수 있어요',1600);return;}bagOpen=!bagOpen;renderPanel();});
const today=()=>new Date(Date.now()).toISOString().slice(0,10);
function renderPanel(){updHud();let h='';
  if(VISIT&&curTab==='planet'){h=visitPanel();}
  else if(bagOpen){h=`<h3>🎒 가방</h3><div class="row">${Object.keys(EL).map(k=>`<span class="el" title="${EL[k]}">${k} ${S.el[k]||0}</span>`).join('')}</div>
    <h3 style="margin-top:10px">재료</h3><div class="row">${MAT_ALL().filter(q=>(S.mat||{})[q.k]>0).map(q=>`<span class="el" style="background:#eef0f4">${q.i} ${q.n} ×${S.mat[q.k]}</span>`).join('')||'<small>바위를 채광하거나 나무를 벌목해 보세요</small>'}</div>
    <h3 style="margin-top:10px">해양생물</h3><div class="row">${SEA_POOL.filter(q=>(S.sea||{})[q.k]>0).map(q=>`<span class="el" style="background:#dff4ff">${q.i} ${q.n} ×${S.sea[q.k]}</span>`).join('')||`<small>${STG>0?'바다 앞에서 낚시·잠수로 잡아요':'바다가 생기면 잡을 수 있어요'}</small>`}</div>
    <div class="row" style="margin-top:8px"><button class="pbtn on" data-a="dex">📖 도감 열기</button><small>레시피 ${SYN.filter(i=>S.dex[i.id]).length}/${SYN.length}</small></div>
    ${Object.keys(S.bookDup||{}).some(k=>S.bookDup[k]>0)?`<h3 style="margin-top:10px">📜 중복 레시피북 <small>(교환용)</small></h3><div class="row">${Object.keys(S.bookDup).filter(k=>S.bookDup[k]>0).map(k=>`<span class="el" style="background:#fff3d6">📜 ${ITEMS[k].n} ×${S.bookDup[k]}</span>`).join('')}</div>`:''}
    <h3 style="margin-top:10px">🍽 요리</h3>${foodHTML()}
    <h3 style="margin-top:10px">물질</h3><div class="row">${Object.keys(S.sub||{}).filter(k=>S.sub[k]>0).map(k=>`<span class="el" style="background:#e6fff0">${fmtF(RC[k].f)} ${RC[k].n} ×${S.sub[k]}</span>`).join('')||'<small>실험실 › 조합에서 만들어요</small>'}</div>
    <h3 style="margin-top:10px">만든 것</h3><div class="row">${Object.keys(ITEMS).filter(k=>S.items[k]>0).map(k=>`<span class="el" style="background:#fff3d6">${ITEMS[k].n} ×${S.items[k]}</span>`).join('')||'<small>아직 없어요 · 행성 › 실험실에서 만들어요</small>'}</div>
    <p class="hint">원소 이름: ${Object.entries(EL).map(([k,n])=>k+' '+n).join(' · ')}</p><div class="row" style="margin-top:8px"><button class="pbtn mini" data-a="bagX">닫기</button></div>`;}
  else if(curTab==='planet'&&pSub==='walk'&&WB.open)h=wbHTML();
  else if((curTab==='planet'&&pSub==='walk'||curTab==='room')&&SEWP.open)h=sewHTML();
  else if((curTab==='planet'&&pSub==='walk'||curTab==='room')&&COOKP.open)h=cookHTML();
  else if(curTab==='planet'&&pSub==='walk'&&MUS.open)h=musHTML();
  else if(curTab==='planet'&&pSub==='walk'){const s=score(),lv=planetLv(),a=LV_NEED[lv-1],b=LV_NEED[lv]||a+1;
    h=`<div class="row"><b>🌍 Lv.${lv}</b><div class="bar"><i style="width:${clamp((s-a)/(b-a)*100,0,100)}%"></i></div><small>${s}/${b}</small></div>
    ${S.mineGate&&!S.labB?`<div class="row" style="margin:6px 0"><button class="pbtn ${canLabB()?'on':''}" data-a="buildLab" ${canLabB()?'':'disabled'}>🏗 실험실 짓기</button><small>🪨 돌 ${(S.mat||{}).stone||0}/${LABB_COST.stone} · ⛏ 광석 ${oreHave()}/${LABB_COST.ore}</small></div>`:''}
    ${S.labB?(()=>{const L=Object.keys(BLD).filter(k=>!BLD[k].auto&&!(S.bld||{})[k]&&(k==='wb'||(S.bld||{}).wb)&&(!BLD[k].friend||FRN>0));return [...L.filter(k=>!BLD[k].bear).slice(0,1),...L.filter(k=>BLD[k].bear&&bearOf())];})().map(k=>`<div class="row" style="margin:6px 0"><button class="pbtn ${costOk(BLD[k].cost)?'on':''}" data-a="bld" data-k="${k}" ${costOk(BLD[k].cost)?'':'disabled'}>🏗 ${BLD[k].n} 짓기</button><small>${costTxt(BLD[k].cost)}</small></div>`).join(''):''}
    ${fwRow()}${(S.bld||{}).store&&!(S.bld||{}).shop&&!FRN?'<p class="hint">👥 친구가 생기면 🏪 상점(교환소)을 지을 수 있어요</p>':''}
    ${S.mineGate?'':`<div class="row" style="margin:6px 0"><button class="pbtn ${((S.mat||{}).stone||0)>=GATE_COST?'on':''}" data-a="buildGate" ${((S.mat||{}).stone||0)>=GATE_COST?'':'disabled'}>🏗 광산 입구 짓기</button><small>🪨 돌 ${(S.mat||{}).stone||0}/${GATE_COST}</small></div>`}
    <p class="hint">왼쪽 아래 조이스틱으로 걷기 · 화면을 끌면 카메라 돌리기 · 두 손가락·휠로 확대 · 땅 누르면 그쪽으로 · 주민 누르면 대화 · 물건을 놓을수록 행성이 푸르러져요</p>`;}
  else if(curTab==='planet'&&pSub==='deco'){const own=Object.keys(ITEMS).filter(k=>S.items[k]>0);
    if(PL.mvB){const B=PL.mvB;h=`<h3>🏗 ${BNAME[bKind(B.m)]} 옮기는 중</h3><p class="hint" style="margin:0 0 6px">땅을 누르면 그 자리로 옮겨 봐요 · ${B.err?`<b style="color:var(--bad)">${B.err}</b>`:B.d!==B.d0?'<b style="color:var(--good)">여기에 놓을 수 있어요</b>':'아직 그대로예요'}</p><div class="row"><button class="pbtn on" data-a="bHere" ${B.err?'disabled':''}>여기에 놓기</button><button class="pbtn" data-a="bRot">돌리기</button><button class="pbtn" data-a="bStop">그만</button></div>`;}
    else if(PL.selB){h=`<h3>🏗 ${BNAME[bKind(PL.selB)]} 골랐어요</h3><div class="row"><button class="pbtn on" data-a="bMove">옮기기</button><button class="pbtn" data-a="bStop">취소</button></div><p class="hint">건물을 다른 자리로 옮길 수 있어요 · 안에 있는 것은 그대로예요</p>`;}
    else if(PL.mvD){const d=PL.mvD.d;h=`<h3>📦 ${d.gn?fName(d.gn,d.t):ITEMS[d.t].n} 옮기는 중</h3><div class="row"><button class="pbtn on" data-a="place">여기에 놓기</button><button class="pbtn" data-a="grot">돌리기</button><button class="pbtn" data-a="gcancel">취소</button></div><p class="hint">물건을 끌거나 땅을 눌러 자리를 정해요 · 파랗게 빛나면 놓을 수 있어요</p>`;}
    else if(PL.sel){const d=PL.sel.userData.deco;h=`<h3>${d.w?'원래 있던 ':''}${d.gn?fName(d.gn,d.t)+' <small>('+d.gn+')</small>':ITEMS[d.t].n} 골랐어요</h3><div class="row">${d.w||d.t==='sewing'?'':'<button class="pbtn on" data-a="dmove">옮기기</button>'}<button class="pbtn" data-a="remove">${d.w?'치우기 (원소 얻기)':'치우기 (가방으로)'}</button><button class="pbtn" data-a="unsel">취소</button></div>`;}
    else if(SHOVEL[PL.tool]){const so=planetSoil();h=`<h3>🪴 꾸미기</h3>${toolRow()}<p class="hint" style="margin-top:6px">${SHOVEL[PL.tool]?'⌨️ 스페이스바: 캐릭터 앞 칸에 바로 쓰기 · ':''}${PL.tool==='path'?'땅을 누르면 흙을 꾹꾹 다져 길을 만들어요 · 길을 다시 누르면 지워요 (흙더미가 필요 없어요)':PL.tool==='pile'?'칸을 누르면 한 층 높은 단이 생겨요 · 단 위에 또 쌓으면 한 층 더 (흙더미 1개)':PL.tool==='ramp'?'언덕 바로 옆 칸을 누르면 언덕 쪽으로 오르는 비탈길이 생겨요 · 단 위로는 비탈길로만 올라가요 (흙더미 1개 · 다시 누르면 치움)':PL.tool==='bridge'?`강·바다 칸을 누르면 바라보는 방향으로 나무다리를 놓아요 · 물은 다리로만 건너요 (🪵 통나무 ${BR_COST}개, 지금 ${(S.mat||{}).log||0}개 · 다시 누르면 치움)`:PL.tool==='spring'?`땅 칸을 누르면 💧샘이 솟아 물이 낮은 쪽으로 흘러요 · 산 위에 놓으면 폭포, 막힌 곳은 웅덩이 · 비탈길·파기로 물길을 만들어요 (💧 물 ${SPR_COST}개, 지금 ${S.sub.H2O||0}개 · 다시 누르면 치움)`:PL.tool==='dig'?`땅을 누르면 파내요 · 바다 높이보다 깊게 파려면 💧물(H₂O)이 1개씩 들어가요 (지금 ${S.sub.H2O||0}개)`:'물이나 구덩이를 누르면 흙으로 메워 땅으로 만들어요'}</p><div class="row"><span class="el" style="background:#f3e9da">${so.i} ${so.n} 흙더미 ×${dirtN()}</span>${STG===0?'<small>지금은 바다가 없어서 파도 구덩이만 생겨요</small>':''}</div>`;}
    else h=`<h3>🪴 꾸미기</h3>${toolRow()}${own.length?`<div class="grid">${own.map(k=>`<button class="card ${PL.ghostT===k?'sel':''}" data-a="ghost" data-k="${k}"><b>${ITEMS[k].n}</b><small>×${S.items[k]}${HAB[k]?' · '+HAB_N[HAB[k]]:''}</small></button>`).join('')}</div>`:'<p class="hint">놓을 물건이 없어요 · 실험실에서 만들어 보세요</p>'}
      ${PL.ghostT?`<div class="row" style="margin-top:8px"><button class="pbtn on" data-a="place">여기에 놓기</button><button class="pbtn" data-a="grot">돌리기</button><button class="pbtn" data-a="gcancel">그만</button></div><p class="hint">물건을 끌거나 땅을 눌러 자리를 정해요 · 파랗게 빛나면 놓을 수 있어요</p>`:'<p class="hint">물건을 고르거나, 놓인 물건을 눌러 치울 수 있어요</p>'}`;}
  else if(curTab==='room'){const R=RM;
    if(R.kind==='shop')h=R.work?shopHTML():`<h3>🏪 상점 · 거래소 · 교환소</h3><p class="hint">왼쪽 🤖 로비: 🛒 사기 · 💰 팔기<br>오른쪽 🧑 모아: 📈 거래소 · 🔁 교환소<br>계산대 앞에서 💬 말 걸기 · 오른쪽 🚪 나가기</p>`;
    else if(isMus(R.kind))h=R.work?musHTML():R.hall?`<h3>🦴 ${HALLS[R.hall].n} ${FOSSILS.filter(q=>q.e===HALLS[R.hall].e&&(S.museum||{})[q.k]).length}/${FOSSILS.filter(q=>q.e===HALLS[R.hall].e).length}</h3><p class="hint">전시대 앞에서 🔍 살펴보기 · 오른쪽 문으로 다음 전시실 → ${HALLS[(R.hall+1)%5].n}</p>`:`<h3>🦴 화석 박물관 ${musN()}/${FOSSILS.length}</h3><p class="hint">입구 옆 🐢 느릿 관장에게 💬 말을 걸어 화석 조각을 건네요 · 전시대 앞에서 🔍 살펴보기 · 오른쪽 🚪 나가기</p>`;
    else if(isCore(R.kind))h=coreHTML();
    else if(R.kind==='store')h=R.work?storeHTML():`<h3>📦 창고</h3><p class="hint">안쪽 선반 앞에서 📦 창고 열기 · 현관 매트 위나 오른쪽 🚪 나가기</p>`;
    else if(R.work)h=`<div class="row" style="justify-content:space-between"><h3 style="margin:0">⚗ 작업책상</h3><button class="pbtn mini" data-a="workX">닫기</button></div>`+labHTML();
    else if(R.deco){const own=Object.keys(ITEMS).filter(k=>S.items[k]>0).sort((a,b)=>(ITEMS[b].furn?1:0)-(ITEMS[a].furn?1:0));
      if(R.sel){const d=R.sel.userData.rd;h=`<h3>${ITEMS[d.t].n} 골랐어요</h3><div class="row"><button class="pbtn" data-a="rRemove">치우기 (가방으로)</button><button class="pbtn" data-a="rUnsel">취소</button></div>`;}
      else h=`<div class="row" style="justify-content:space-between"><h3 style="margin:0">🪑 방 꾸미기</h3><button class="pbtn mini" data-a="rDecoX">다 했어요</button></div>${own.length?`<div class="grid" style="margin-top:6px">${own.map(k=>`<button class="card ${R.ghostT===k?'sel':''}" data-a="rGhost" data-k="${k}"><b>${ITEMS[k].n}</b><small>×${S.items[k]}</small></button>`).join('')}</div>`:'<p class="hint">놓을 가구가 없어요 · 행성의 🔨 작업대에서 만들어요</p>'}
        ${R.ghostT?`<div class="row" style="margin-top:8px"><button class="pbtn on" data-a="rPlace">여기에 놓기</button><button class="pbtn" data-a="rRot">돌리기</button><button class="pbtn" data-a="rGhost" data-k="">그만</button></div><p class="hint">바닥을 누르면 그 자리로 옮겨요 · 파랗게 빛나면 놓을 수 있어요</p>`:'<p class="hint">가구를 고르거나, 놓인 가구를 눌러 치울 수 있어요</p>'}`;}
    else h=`<h3>🏠 실험실 · 집</h3><div class="row" style="margin:4px 0"><button class="pbtn on" data-a="rDeco">🪑 방 꾸미기</button><small>놓은 가구 ${R.dm.length}개</small></div><p class="hint">안쪽 작업책상 앞에서 ⚗ 작업하기 · 바닥을 누르면 걸어가요 · 오른쪽 🚪 나가기</p>`;}
  else if(curTab==='mine'){const c=pickCost(),m=mineSt(),ol=oreLeft(),t=tierOf(m.lv),z=zoneOf(m.lv),dp=deepest(m.lv),autoOk=planetLv()>=AUTO_LV;h=`<h3>⛏ 지하 ${m.lv}층 · ${TIER_N[t]}${z?` <small>(${z.n})</small>`:''} · ${ol?`남은 광석 ${ol}개`:'광석을 모두 캤어요!'}</h3><p class="hint" style="margin-top:0">블록을 누르면 걸어가서 캐요 · 광석을 다 캐면 아래층 구멍이 열려요 · 1~10 지층 · 11 지각 · 16 광맥 · 21 맨틀 🔥 · 26 외핵 🔥🔥${hotLv(m.lv)?` · <b>뜨거워요! HP ${Math.ceil(S.mhp==null?100:S.mhp)}</b>`:''}</p>
    <div class="row" style="margin-top:6px">${ol?'':`<button class="pbtn mini ${dp?'':'on'}" data-a="down">${dp?(m.lv>=LAST_LV?'🌋 가장 깊은 층':`🔒 곡괭이 Lv.${tierOf(m.lv+1)-2} 필요`):'⬇ 아래층으로'}</button>`}${m.lv>1?'<button class="pbtn mini" data-a="up">⬆ 위층으로</button>':''}<span>곡괭이 Lv.${S.pick}</span>${S.pick<PIPI_UP?`<button class="pbtn mini" data-a="upPick" ${(S.el.Fe||0)>=c.Fe&&S.coins>=c.coins?'':'disabled'}>🤖 피피 강화: Fe×${c.Fe} · 🪙${c.coins}</button>`:`<small>${forgeHint()}</small>`}${(S.mat.coreX||coreHeart())&&!(S.coreTool||{}).pick?`<button class="pbtn mini" data-a="cxPick" ${(S.mat.coreX||0)>=5?'':'disabled'}>🔶 마지막 강화: 핵 결정 ×5 (곡괭이 +2)</button>`:''}</div>
    <div class="row" style="margin-top:6px"><button class="pbtn mini ${MN.auto?'on':''}" data-a="mAuto" ${autoOk?'':'disabled'}>${MN.auto?'🤖 자동 캐는 중':'🤖 자동 캐기'}${autoOk?'':` (행성 Lv.${AUTO_LV})`}</button>${autoOk?`<button class="pbtn mini ${MN.autoMode!=='down'?'on':''}" data-a="mAutoM" data-k="rep">이 층 반복</button><button class="pbtn mini ${MN.autoMode==='down'?'on':''}" data-a="mAutoM" data-k="down">다 캐면 아래층</button>`:''}</div>`;}
  else if(curTab==='hunt'){const c=swordCost(),A=hPlace(),pk=hProg(),st=hStage(),autoOk=planetLv()>=AUTO_LV;
    h=`<h3>${A.ic} ${A.n} · ${ST_NAME[st]}</h3><div class="row" style="margin-bottom:4px">${[1,2,3,4].map(n=>`<button class="pbtn mini ${n===st?'on':''}" data-a="hStage" data-k="${n}" ${pk.open>=n&&n!==st?'':'disabled'}>${pk.open>=n?'':'🔒'}${n<4?n:'👑'}</button>`).join('')}</div><div class="row"><small>🎯 ${hGoal()}</small>${st===4&&!HT.mons.some(o=>o.boss)&&bossLeft(pk)<=0&&1+bossDay(pk).bt<BOSS_MAX?`<button class="pbtn mini ${(S.mat||{}).bossKey>0?'on':''}" data-a="bossKey" ${(S.mat||{}).bossKey>0?'':'disabled'}>🎫 부적 쓰기 (${(S.mat||{}).bossKey||0}장)</button>`:''}</div>
    <div class="row" style="margin-top:6px"><span>검 Lv.${S.sword} (공격 ${hAtk()} · ❤ 최대 ${hpMax()})</span>${S.sword<PIPI_UP?`<button class="pbtn mini" data-a="upSword" ${(S.el.Fe||0)>=c.Fe&&(S.el.Cu||0)>=c.Cu&&S.coins>=c.coins?'':'disabled'}>🤖 피피 강화: Fe×${c.Fe}${c.Cu?` Cu×${c.Cu}`:''} · 🪙${c.coins}</button>`:`<small>${forgeHint()}</small>`}${(S.mat.coreX||coreHeart())&&!(S.coreTool||{}).sword?`<button class="pbtn mini" data-a="cxSword" ${(S.mat.coreX||0)>=5?'':'disabled'}>🔶 마지막 강화: 핵 결정 ×5 (검 +2)</button>`:''}
    <button class="pbtn mini ${HT.auto?'on':''}" data-a="hAuto" ${autoOk?'':'disabled'}>${HT.auto?'🤖 자동 사냥 중':'🤖 자동 사냥'}${autoOk?'':` (행성 Lv.${AUTO_LV})`}</button></div>
    ${xPanel()}<p class="hint">오른쪽 아래 ⚔ 공격(누르고 있으면 계속) · 괴물을 누르면 달려가서 공격 · 반짝이는 더미에 다가가면 특산 재료 · 왼쪽 끝 게이트로 우리 행성</p>`;}
  else if(curTab==='friend'){const lv=planetLv();h=`<h3>♥ 행성 주민 <small>${villL().length}/${CREW_MAX}${(S.arrive||[]).length?` · 이사 올 주민 ${(S.arrive||[]).length}`:''}</small></h3>${(S.arrive||[]).map(a=>`<div class="card" style="margin-bottom:6px;width:100%"><small>🚀 <b>${esc(a.v.n)}</b> ${SPECIES[a.v.sp]?SPECIES[a.v.sp].ic:''} 이사 오는 중 · ${arriveLeft(a)>0?`약 ${Math.ceil(arriveLeft(a))}시간 뒤 유인선 도착`:'곧 도착해요'}</small></div>`).join('')}${villL().length||(S.arrive||[]).length?'':'<p class="hint">🧭 탐험에서 만난 이웃 행성 주민의 부탁을 들어주면 이사 와요</p>'}${villL().map(v=>{const f=S.fr[v.id]||{h:0,d:''},here=lv>=v.lv;
      return `<div class="card" style="flex-direction:row;align-items:center;justify-content:space-between;margin-bottom:6px;width:100%"><div><b>${v.n}</b>${v.sp?` <small>🎂 ${bdayOf(v)[0]}/${bdayOf(v)[1]}${isBday(v)?' <b style="color:#e5483d">오늘 생일!</b>':''}</small>`:''} <span class="hearts">${'♥'.repeat(Math.min(10,f.h))}${'♡'.repeat(Math.max(0,10-f.h))}</span><br><small>${v.sp?`${SPECIES[v.sp].ic} ${brOf(v)?brOf(v)+' ':''}${SPECIES[v.sp].n}${SEX_IC[v.sex]?' '+SEX_IC[v.sex]:''} · ${SPECIES[v.sp].job} · ${SPECIES[v.sp].perk}<br>`:''}${here?`좋아하는 원소: ${v.fav} ${EL[v.fav]}`:`행성 Lv.${v.lv}이 되면 이사 와요`}</small></div>
      ${here?`<div class="row"><button class="pbtn mini" data-a="hi" data-k="${v.id}" ${f.d===today()?'disabled':''}>인사</button><button class="pbtn mini" data-a="gift" data-k="${v.id}" ${(S.el[v.fav]||0)>0?'':'disabled'}>${v.fav} 선물</button><button class="pbtn mini" data-a="food" data-k="${v.id}" ${f.fd!==kday()&&Object.values(S.food||{}).some(n=>n>0)?'':'disabled'} title="좋아하는 요리: ${(COOK.find(q=>q.k===favDish(v))||{}).n}">🍱 요리${f.fd===kday()?' (오늘 줬어요)':''}</button>${leaveOf(v.id)?`<small>🧳 ${arriveLeft(leaveOf(v.id))>0?`약 ${Math.ceil(arriveLeft(leaveOf(v.id)))}시간 뒤 출발`:'곧 출발'}</small>`:`<button class="pbtn mini" data-a="sendHome" data-k="${v.id}">🏠 돌려보내기</button>`}</div>`:''}</div>`;}).join('')}<p class="hint">하트 3·6·10개가 되면 답례 선물을 줘요 · 우리 행성에는 ${CREW_MAX}명까지 살 수 있어요. 더 데려오려면 한 명을 원래 행성으로 돌려보내요</p>`;}
  else if(curTab==='char'&&WARD){const L=S.look,sw=(key,cols)=>`<div class="row wrap">${cols.map(c=>`<button class="swatch" style="background:${c}" data-a="look" data-k="${key}" data-v="${c}" aria-pressed="${L[key]===c}"></button>`).join('')}</div>`;h=wardHTML(sw,L);}
  else if(curTab==='char'&&(CHEDIT||S.onb==='create')){const L=S.look,sw=(key,cols)=>`<div class="row">${cols.map(c=>`<button class="swatch" style="background:${c}" data-a="look" data-k="${key}" data-v="${c}" aria-pressed="${L[key]===c}"></button>`).join('')}</div>`;
    h=`<div class="row" style="justify-content:space-between"><h3 style="margin:0">☺ 캐릭터 꾸미기</h3>${CHEDIT&&S.onb!=='create'?'<button class="pbtn mini on" data-a="cardBack">🪪 카드로</button>':''}</div><div class="row" style="margin:6px 0">이름 <input id="nm" maxlength="8" value="${L.name}" style="font-family:var(--px);font-size:14px;border:2px solid var(--line);padding:4px;width:110px"></div>
      <small>피부</small>${sw('skin',['#ffe0c4','#ffd9b8','#e8b48a','#c88a5a','#8a5a3a'])}<small>머리</small>${sw('hair',['#2a2140','#5a3a2a','#c8783a','#f4d060','#ff9ac0','#6ac0f0','#f4f4f4'])}
      <small>옷 색</small>${sw('shirt',['#4a8fe0','#e5483d','#5fd0a0','#ffd84a','#c48aff','#ff9ac0','#f4f4f4','#3a3a4a'])}<small>포인트 색</small>${sw('pants',['#3a4a7a','#2a2a3a','#7a5a3a','#5a8a4a','#9a4a6a'])}
      <small>눈</small>${sw('eye',['#b07a3a','#4a2a1a','#5aa0d8','#4a8a5a','#a05ad0','#d84a5a'])}<small>머리 모양</small><div class="row">${[['short','짧은 머리'],['twin','양갈래'],['pony','포니테일']].map(([k,n])=>`<button class="pbtn mini ${(L.hs||'short')===k?'on':''}" data-a="look" data-k="hs" data-v="${k}">${n}</button>`).join('')}</div><small>옷</small><div class="row">${[['overall','멜빵'],['hoodie','후드티'],['dress','원피스']].map(([k,n])=>`<button class="pbtn mini ${(L.fit||'overall')===k?'on':''}" data-a="look" data-k="fit" data-v="${k}">${n}</button>`).join('')}</div>
      <small>모자</small><div class="row">${[['none','없음'],['beret','베레모'],['cap','캡'],['helmet','헬멧'],['ribbon','리본'],['crown','왕관']].map(([k,n])=>`<button class="pbtn mini ${L.hat===k?'on':''}" data-a="look" data-k="hat" data-v="${k}">${n}</button>`).join('')}</div>
      <small>모자 색</small>${sw('hatC',['#ff6a4a','#4a8fe0','#ffd84a','#5fd0a0','#ff5a7a','#2a2140'])}${S.onb==='create'?'<div class="row" style="margin-top:10px;justify-content:flex-end"><button class="pbtn on" data-a="createOk">이 모습으로 할게요 ✔</button></div>':''}`;}
  else if(curTab==='set'){const c=S.cfg,b=(a,k,v,n,on)=>`<button class="pbtn mini ${on?'on':''}" data-a="${a}" data-k="${k}" data-v="${v}">${n}</button>`,hm=x=>String(Math.floor(x)).padStart(2,'0')+':'+String(Math.round((x%1)*60)).padStart(2,'0');
    h=`<h3>⚙ 설정</h3><small>시간</small><div class="row">${b('cfg','tm','real','실제 시간',c.tm==='real')}${b('cfg','tm','fixed','직접 정하기',c.tm==='fixed')}${b('cfg','tm','fast','빠르게 흐르기',c.tm==='fast')}</div>
      ${c.tm==='real'?`<small>시간대</small><div class="row">${TZS.map(([z,n])=>b('cfg','tz',z,n,c.tz===z)).join('')}</div><p class="hint">지금 ${(TZS.find(q=>q[0]===c.tz)||['','?'])[1]} 시간 <b id="setNow">${hm(hourNow())}</b> · 그 나라 시계 그대로 낮과 밤이 바뀌어요</p>`
       :c.tm==='fixed'?`<div class="row"><input id="fh" type="range" min="0" max="23.5" step="0.5" value="${c.fh}" style="flex:1"><b id="fhL">${hm(c.fh)}</b></div><p class="hint">고른 시각에 해가 멈춰 있어요</p>`
       :`<p class="hint">실제 1분 = 게임 1시간 · 하루가 24분이에요</p>`}
      ${(()=>{_zT=0;const z=zoneNow(),p2=n=>String(n).padStart(2,'0'),dd=`${z.year}-${p2(z.month)}-${p2(z.day)}`,tt=`${p2(z.hour)}:${p2(z.minute)}`,od=Math.round((S.cfg.toff||0)/864e5);
        return `<small>게임 속 날짜·시간</small><div class="row" style="flex-wrap:wrap;gap:4px"><input id="gDate" type="date" value="${dd}" style="font-family:var(--px);font-size:13px;padding:3px"><input id="gTime" type="time" value="${tt}" style="font-family:var(--px);font-size:13px;padding:3px"><button class="pbtn mini on" data-a="dtSet">바꾸기</button>${S.cfg.toff?'<button class="pbtn mini" data-a="dtReset">실제 날짜로</button>':''}</div><p class="hint">지금 게임 속 <b>${dd} ${tt}</b>${S.cfg.toff?` · 실제와 ${od>0?'+':''}${od}일 차이`:' · 실제 날짜와 같아요'}<br>낮밤·날씨·계절과 출석·우주선 수리·주민 이사 같은 진행이 모두 이 날짜를 따라요</p>`;})()}
      <small>계정</small><div class="row"><span>${CUR&&CUR.lid==='__local'?'연습 모드':CUR&&CUR.sv?(CUR.gm?'👑 GM ':'')+'Sci-Bank '+esc(CUR.name||'')+(CUR.off?' <small>(서버 연결 끊김)</small>':''):'아이디 '+(CUR?CUR.lid:'')}</span><button class="pbtn mini" data-a="logout">로그아웃</button></div>${CUR&&CUR.gm?gmToolsHTML():''}
      ${CUR&&(CUR.sb||CUR.sv)&&!(S.migr&&(S.migr.done||S.migr.pend))?`<small>원래 게임</small><div class="row"><button class="pbtn mini" data-a="oldImp">📦 원래 게임 재료 가져오기</button></div><p class="hint">2D 테라포밍 플래닛에서 모은 원소·물질·아이템을 한 번만 가져올 수 있어요</p>`:''}
      <small>날씨</small><div class="row">${b('cfg','wx','auto','자동 (6시간마다)',c.wx==='auto')}${WX.map(w=>b('cfg','wx',w.k,w.i+' '+w.n,c.wx===w.k)).join('')}</div>
      <h3 style="margin-top:12px">🧪 학년 (과학 퀴즈)</h3><div class="row">${GRADES.map(([g,n])=>`<button class="pbtn mini ${S.grade===g?'on':''}" data-a="grade" data-k="${g}">${n}</button>`).join('')}</div><p class="hint">내 학년과 그 아래 학년 문제만 나와요</p>
      <h3 style="margin-top:12px">🔊 소리</h3><small>배경음</small><div class="row"><input id="vBgm" type="range" min="0" max="100" step="5" value="${c.bgm!=null?c.bgm:40}" style="flex:1"><b id="vBgmL">${c.bgm!=null?c.bgm:40}</b></div>
      <small>효과음</small><div class="row"><input id="vSfx" type="range" min="0" max="100" step="5" value="${c.sfx!=null?c.sfx:70}" style="flex:1"><b id="vSfxL">${c.sfx!=null?c.sfx:70}</b></div>
      <h3 style="margin-top:12px">🖼 그래픽 품질</h3><div class="row">${b('cfg','gq','high','높음',GQ()==='high')}${b('cfg','gq','mid','보통',GQ()==='mid')}${b('cfg','gq','low','낮음',GQ()==='low')}</div><p class="hint">낮을수록 화면이 더 도트처럼 거칠어지고 빨라져요 · 낮음은 그림자를 꺼요</p>
      <h3 style="margin-top:12px">🎮 조작</h3><small>조이스틱 크기</small><div class="row">${['s','m','l'].map((k,i)=>b('cfg','jk',k,['작게','보통','크게'][i],(c.jk||'m')===k)).join('')}</div>
      <small>A 버튼 크기</small><div class="row">${['s','m','l'].map((k,i)=>b('cfg','ak',k,['작게','보통','크게'][i],(c.ak||'m')===k)).join('')}</div>
      <small>손</small><div class="row">${b('cfg','lefty','',  '오른손 (A 버튼 오른쪽)',!c.lefty)}${b('cfg','lefty','1','왼손 (A 버튼 왼쪽)',!!c.lefty)}</div>
      <small>진동</small><div class="row">${b('cfg','vib','1','켜기',c.vib!==false)}${b('cfg','vib','','끄기',c.vib===false)}</div>
      <h3 style="margin-top:12px">💬 대사</h3><small>피피 글자 속도</small><div class="row">${[['slow','느리게'],['normal','보통'],['fast','빠르게'],['now','바로']].map(([k,n])=>b('cfg','ts',k,n,(c.ts||'normal')===k)).join('')}</div>
      <small>이미 본 컷신</small><div class="row">${b('cfg','skip','','다시 보기',!c.skip)}${b('cfg','skip','1','건너뛰기',!!c.skip)}</div><p class="hint">건너뛰기를 켜면 주민 유인선 도착·출발 장면을 한 번 본 뒤로는 바로 넘어가요</p>
      <h3 style="margin-top:12px">🎥 카메라</h3><small>기본 거리</small><div class="row">${[['near','가깝게'],['mid','보통'],['far','멀게']].map(([k,n])=>b('cfg','cz',k,n,(c.cz||'mid')===k)).join('')}</div>
      <small>보는 높이</small><div class="row">${[['lo','낮게 (옆에서)'],['mid','보통'],['hi','높게 (위에서)']].map(([k,n])=>b('cfg','cp',k,n,(c.cp||'mid')===k)).join('')}</div>
      <small>걸을 때 카메라</small><div class="row">${b('cfg','cfol','','그대로 두기',!c.cfol)}${b('cfg','cfol','1','캐릭터 뒤로 따라 돌기',!!c.cfol)}</div>
      <small>돌리는 속도</small><div class="row">${[['slow','느리게'],['normal','보통'],['fast','빠르게']].map(([k,n])=>b('cfg','crs',k,n,(c.crs||'normal')===k)).join('')}</div>
      <h3 style="margin-top:12px">🖥 화면</h3><small>글자 크기</small><div class="row">${[['s','작게'],['m','보통'],['l','크게'],['xl','아주 크게']].map(([k,n])=>b('cfg','fs',k,n,(c.fs||'m')===k)).join('')}</div><p class="hint">아래 창, 알림, 피피 말풍선 글자가 커져요</p><small>위쪽 정보칸 (HUD)</small><div class="row">${[['','모두 보기'],['s','간단히'],['0','숨기기']].map(([k,n])=>b('cfg','hud',k,n,(c.hud||'')===k)).join('')}</div><p class="hint">간단히: 코인·레벨·복원도·미니맵을 숨겨요 · 숨기기: 화면 맨 위를 누르면 잠깐 보여요</p><small>버튼 투명도</small><div class="row">${[['1','진하게'],['.75','조금 투명'],['.5','많이 투명']].map(([k,n])=>b('cfg','bo',k,n,String(c.bo||1)===k)).join('')}</div><p class="hint">조이스틱, 달리기, A 버튼, 회전·나가기 버튼에 적용돼요</p>
      <h3 style="margin-top:12px">🔔 알림</h3><small>피피 도움말</small><div class="row">${b('cfg','tips','1','보기',c.tips!==false)}${b('cfg','tips','','끄기',c.tips===false)}</div><p class="hint">끄면 처음 하는 일 설명이 나오지 않아요 · 이야기 장면은 그대로 나와요</p>
      <small>알림 보이는 시간</small><div class="row">${[['short','짧게'],['normal','보통'],['long','길게']].map(([k,n])=>b('cfg','tt',k,n,(c.tt||'normal')===k)).join('')}</div>
      <small>업적 달성 알림</small><div class="row">${b('cfg','achN','1','보기',c.achN!==false)}${b('cfg','achN','','끄기',c.achN===false)}</div><small>주민 이사·친구 소식 알림</small><div class="row">${b('cfg','news','1','보기',c.news!==false)}${b('cfg','news','','끄기',c.news===false)}</div><p class="hint">끄면 주민 이사 오고 떠나는 알림과 친구 선물·메시지 배지가 조용해져요 · 장면과 기록은 그대로예요</p>
      <h3 style="margin-top:12px">♿ 접근성</h3><small>또렷한 색 (대비·채도 높이기)</small><div class="row">${b('cfg','hic','','끄기',!c.hic)}${b('cfg','hic','1','켜기',!!c.hic)}</div>
      <small>번쩍임 줄이기</small><div class="row">${b('cfg','noflash','','끄기',!c.noflash)}${b('cfg','noflash','1','켜기',!!c.noflash)}</div><p class="hint">워프·발사 때 하얗게 번쩍이는 화면을 없애요</p>
      <small>색약 모드</small><div class="row">${b('cfg','cb','','끄기',!c.cb)}${b('cfg','cb','1','켜기',!!c.cb)}</div><p class="hint">가까운 꽃 위에 색 이름을 띄워요 (꽃 교배할 때 색을 글자로 구분)</p><small>멈칫 효과 (때릴 때 잠깐 멈춤)</small><div class="row">${b('cfg','nohit','','켜기',!c.nohit)}${b('cfg','nohit','1','끄기',!!c.nohit)}</div>
      <h3 style="margin-top:12px">💾 저장 백업</h3><div class="row"><button class="pbtn mini on" data-a="saveNow">💾 지금 저장</button></div><p class="hint">게임을 끄기 전에 꼭 눌러 주세요</p><div class="row"><button class="pbtn mini" data-a="bkExport">📤 파일로 내보내기</button><button class="pbtn mini" data-a="bkImport">📥 파일에서 가져오기</button></div><p class="hint">내보낸 파일로 다른 컴퓨터나 브라우저에서 이어 할 수 있어요</p>
      <small>자동 백업 (하루 한 번, 최근 3개)</small>${bkList().length?bkList().map((q,i)=>`<div class="row" style="justify-content:space-between"><span>${q.d} · ${esc(q.n||'')} Lv.${q.lv||'?'}</span><button class="pbtn mini ${BK.arm===i?'on':''}" data-a="bkRestore" data-k="${i}">${BK.arm===i?'한 번 더 누르면 되돌려요':'이때로 되돌리기'}</button></div>`).join(''):'<p class="hint">아직 백업이 없어요 · 오늘 안에 첫 백업이 생겨요</p>'}<small>수동 저장 칸 (3칸)</small>${slList().map((q,i)=>`<div class="row" style="justify-content:space-between;align-items:center"><span>${i+1}. ${q?`${q.d} · ${esc(q.n||'')} Lv.${q.lv||'?'}`:'<i style="opacity:.6">비어 있음</i>'}</span><span><button class="pbtn mini ${BK.sarm==='save'+i?'on':''}" data-a="slot" data-m="save" data-k="${i}">${BK.sarm==='save'+i?'한 번 더: 덮어쓰기':'💾 저장'}</button>${q?`<button class="pbtn mini ${BK.sarm==='load'+i?'on':''}" data-a="slot" data-m="load" data-k="${i}">${BK.sarm==='load'+i?'한 번 더: 불러오기':'📂 불러오기'}</button>`:''}</span></div>`).join('')}<p class="hint">불러오기 전 지금 상태는 자동 백업 목록에 남아요</p>`;}
  panel.innerHTML=h;if(h){panel.classList.toggle('fold',!!S.cfg.pfold);const fb=document.createElement('button');fb.className='pfold';fb.dataset.a='pfold';fb.textContent=S.cfg.pfold?'▴ 펴기':'▾ 접기';panel.prepend(fb);}panel.hidden=!h;renderCard();
  [['vBgm','bgm'],['vSfx','sfx']].forEach(([id,k])=>{const r=$('#'+id);if(r)r.addEventListener('input',()=>{S.cfg[k]=+r.value;$('#'+id+'L').textContent=r.value;save();});if(r&&k==='sfx')r.addEventListener('change',()=>sfx('pick'));});
  const fh=$('#fh');if(fh)fh.addEventListener('input',()=>{S.cfg.fh=+fh.value;const x=S.cfg.fh;$('#fhL').textContent=String(Math.floor(x)).padStart(2,'0')+':'+String(Math.round((x%1)*60)).padStart(2,'0');clkT=0;save();});
  const nm=$('#nm');if(nm)nm.addEventListener('input',()=>{S.look.name=nm.value||'도트';save();});}
$('#wardTop').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||!WARD)return;if(b.dataset.a==='wardX')closeWard();else if(b.dataset.a==='wTab'){WARD.tab=b.dataset.k;renderPanel();}});
panel.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,k=b.dataset.k;
  if(a==='pfold'){S.cfg.pfold=!S.cfg.pfold;save();panel.classList.toggle('fold',!!S.cfg.pfold);b.textContent=S.cfg.pfold?'▴ 펴기':'▾ 접기';return;}
  if(a==='dtSet'||a==='dtReset'){const ss0=seasonNow(),kd0=kday();if(a==='dtReset')S.cfg.toff=0;else{const dv=($('#gDate')||{}).value,tv=($('#gTime')||{}).value||'12:00';if(!dv)return;const [y,mo,d]=dv.split('-').map(Number),[hh,mi]=tv.split(':').map(Number);_zT=0;const z=zoneNow(),cur=Date.UTC(z.year,z.month-1,z.day,z.hour,z.minute),want=Date.UTC(y,mo-1,d,hh,mi);S.cfg.toff=(S.cfg.toff||0)+(want-cur);if(S.cfg.tm==='fixed')S.cfg.fh=Math.round((hh+mi/60)*2)/2;}
    TOFF=+S.cfg.toff||0;_zT=0;ENV.slot=-1;save();clkT=0;_zT=0;if(seasonNow()!==ss0||kday()!==kd0){toast(`📅 날짜가 바뀌어서 다시 불러올게요`,1600);saveFlush();setTimeout(()=>location.reload(),1300);return;}toast(a==='dtReset'?'📅 실제 날짜로 돌아왔어요':`📅 게임 속 시계를 바꿨어요<br><small>출석·수리·이사 같은 진행도 이 날짜를 따라요</small>`,2200);renderPanel();return;}
  if(a==='bagX'){bagOpen=false;}
  else if(a==='cardBack'){CHEDIT=false;}
  else if(a==='vHome'){visitHome();return;}
  else if(a==='vGb'){const i=$('#vGb'),t=i&&i.value.trim();if(!t||!VISIT)return;NET.call('pg_gb_write',{to:VISIT.lid,tx:t}).then(()=>{toast('📖 방명록에 남겼어요',1400);i.value='';});return;}
  else if(a==='make'){const it=ITEMS[k];if(!hasNeed(it.need))return;payNeed(it.need);S.items[k]=(S.items[k]||0)+1;S.made[k]=1;save();qEv('make');toast(`⚗ <b>${it.n}</b>을(를) 만들었어요!<br><small>꾸미기에서 행성에 놓아 보세요</small>`);}
  else if(a==='wbX'){WB.open=false;}else if(a==='sewX'){SEWP.open=false;if(curTab==='room')RM.work=false;}else if(a==='cookX'){COOKP.open=false;if(curTab==='room')RM.work=false;}else if(a==='cookTab'){COOKP.tab=k;}else if(a==='cookMake'){cookMake(k);return;}else if(a==='eat'){eatFood(k);return;}else if(a==='food'){foodGift(k);return;}else if(a==='sewMake'){sewMake(k);return;}else if(a==='sewTab'){SEWP.tab=k;}else if(a==='sewWear'){sewWear(k);return;}else if(a==='musX'){MUS.open=false;if(curTab==='room')RM.work=false;}else if(a==='musFix'){musFix(k);return;}else if(a==='fw'){fwLaunch(k);return;}else if(a==='fwMake'){fwMake(k);return;}else if(a==='rate'){rateVisit(+k);return;}else if(a==='wbTab'){WB.tab=k;}else if(a==='wbDec'){wbDec(k);return;}else if(a==='wbMake'){wbMake(k);return;}else if(a==='wbTile'){wbTile(k);return;}
  else if(a==='bld'){buildBld(k);return;}
  else if(a==='tool'){PL.tool=k;setGhost(null);selectDeco(null);if(SHOVEL[k]&&!(S.tut&&S.tut.shovel)){S.tut=S.tut||{};S.tut.shovel=1;save();holoTip('삽을 들었어요! <b>파기</b>로 땅을 파면 흙더미가 나오고, <b>쌓기</b>로 언덕을 만들 수 있어요. 바다 높이보다 깊게 파려면 가방에 <b>물(H₂O)</b>이 있어야 물이 차올라 강·호수가 돼요.');}}
  else if(a==='ghost'){PL.tool='item';setGhost(PL.ghostT===k?null:k);PL.ghostR=0;}
  else if(/^(sh|tr|mk)[A-Z]/.test(a)){shopAct(a,b);return;}
  else if(a==='oldImp'){offerMigrate(true);return;}
  else if(a==='gmDone'){gmMakeDone();return;}else if(a==='gmMe'){gmMeDone();return;}else if(a==='gmInf'){S.cfg.gmInf=S.cfg.gmInf===false;save();gmInfTick();renderPanel();return;}
  else if(a==='place')placeGhost();
  else if(a==='bMove'){const m=PL.selB;if(m){PL.mvB={m,d0:m.userData.dir.clone(),f0:m.userData.face.clone(),d:m.userData.dir.clone(),f:m.userData.face.clone(),err:null};PL.mvB.d=PL.mvB.d0;}}
  else if(a==='bHere'){bPlace();return;}else if(a==='bRot'){const B=PL.mvB;if(B){B.f=B.f.clone().applyAxisAngle(B.d,Math.PI/4);setBld(B.m,B.d,B.f);B.err=moveOk(B.m,B.d);}}else if(a==='bStop'){bCancel();}
  else if(a==='grot'){PL.ghostR=(PL.ghostR||0)+Math.PI/4;}
  else if(a==='gcancel')setGhost(null);
  else if(a==='remove')removeSel();
  else if(a==='dmove')moveDecoStart();
  else if(a==='down')goDown();else if(a==='mAuto'){MN.auto=!MN.auto;MN.path=[];MN.dig=null;}else if(a==='mAutoM'){MN.autoMode=k;}else if(a==='up')goUp();
  else if(a==='unsel')selectDeco(null);
  else if(a==='cxPick'||a==='cxSword'){if((S.mat.coreX||0)<5)return;S.mat.coreX-=5;S.coreTool=S.coreTool||{};if(a==='cxPick'){S.coreTool.pick=1;S.pick+=2;toast(`🔶 <b>핵 결정 곡괭이</b>! 곡괭이 Lv.${S.pick}`,2600);}else{S.coreTool.sword=1;S.sword+=2;toast(`🔶 <b>핵 결정 검</b>! 검 Lv.${S.sword}`,2600);}save();}
  else if(a==='upPick'&&S.pick<PIPI_UP){const c=pickCost();if((S.el.Fe||0)<c.Fe||S.coins<c.coins)return;S.el.Fe-=c.Fe;S.coins-=c.coins;S.pick++;save();if(S.pick>=PIPI_UP)setTimeout(pipiSmith,900);toast(`⛏ 곡괭이 Lv.${S.pick}! 한 번에 ${S.pick}만큼 캐요`);}
  else if(a==='upSword'&&S.sword<PIPI_UP){const c=swordCost();if((S.el.Fe||0)<c.Fe||(S.el.Cu||0)<c.Cu||S.coins<c.coins)return;S.el.Fe-=c.Fe;S.el.Cu=(S.el.Cu||0)-c.Cu;S.coins-=c.coins;S.sword++;save();if(S.sword>=PIPI_UP)setTimeout(pipiSmith,900);toast(`⚔ 검 Lv.${S.sword}!`);}
  else if(a==='bossKey'){summonBoss();return;}
  else if(a==='hStage'){warpMap(hPlace().id,-1,+k);return;}
  else if(a==='hAuto'){HT.auto=!HT.auto;HT.target=null;}
  else if(a==='sendHome'){sendHome(k);return;}
  else if(a==='hi'||a==='gift'){const v=villL().find(q=>q.id===k),f=S.fr[k]=S.fr[k]||{h:0,d:''},h0=f.h;
    qEv('friend');if(a==='hi'){f.d=today();f.h++;}else{S.el[v.fav]--;const bb=isBday(v)&&f.bd!==kday();f.h+=bb?4:2;if(bb){f.bd=kday();setTimeout(()=>toast(`🎂 ${esc(v.n)}이(가) 생일 선물을 받고 아주 기뻐해요! ♥+4`,2600),300);}}f.h=Math.min(10,f.h);
    const o=PL.vill.find(q=>q.v===v);if(o)say(o,a==='hi'?'안녕! 반가워':'우와, 고마워!');
    [[3,'flower'],[6,'fountain'],[10,'statue']].forEach(([n,it])=>{if(h0<n&&f.h>=n){S.items[it]=(S.items[it]||0)+1;setTimeout(()=>toast(`🎁 ${v.n}이(가) 답례로 <b>${ITEMS[it].n}</b>을(를) 줬어요!`,2600),400);heartTalk(v,n);}});save();}
  else if(a==='logout'){logout();return;}
  else if(a==='grade'){S.grade=+k;save();}
  else if(a==='bkExport'){bkExport();return;}else if(a==='bkImport'){bkImport();return;}else if(a==='bkRestore'){bkRestore(+k);return;}else if(a==='slot'){slotAct(b.dataset.m,+k);return;}else if(a==='saveNow'){saveNow();return;}
  else if(a==='cfg'){S.cfg[k]=b.dataset.v;if(['lefty','skip','cfol','hic','noflash','nohit'].includes(k))S.cfg[k]=!!b.dataset.v;if(k==='tips'||k==='achN')S.cfg[k]=!!b.dataset.v;if(['tips','achN','news'].includes(k))S.cfg[k]=!!b.dataset.v;if(k==='cb')S.cfg.cb=!!b.dataset.v;if(['fs','hic','cp','cz','hud','bo','cb'].includes(k))applyUI();if(k==='vib')S.cfg.vib=!!b.dataset.v;if(k==='gq')applyGfx();if(k==='jk'||k==='ak'||k==='lefty')applyCtl();if(k==='tm'&&b.dataset.v==='fixed')S.cfg.fh=Math.round(hourNow()*2)/2;save();clkT=0;}
  else if(a==='buildGate'){buildGate();return;}
  else if(a==='labMode'){LAB.mode=k;}
  else if(a==='workX'){RM.work=false;ACT.k='';}
  else if(a==='rDeco'){RM.deco=true;ACT.k='';}else if(a==='rDecoX'){RM.deco=false;roomGhost(null);if(RM.sel){RM.sel.scale.setScalar(roomScale(RM.sel.userData.rd.t));RM.sel=null;}ACT.k='';}
  else if(a==='rGhost'){roomGhost(k&&RM.ghostT!==k?k:null);}else if(a==='rPlace'){roomPlace();return;}else if(a==='rRot'){RM.gr=(RM.gr||0)+Math.PI/4;return;}
  else if(a==='rRemove'){roomRemove();return;}else if(a==='rUnsel'){if(RM.sel)RM.sel.scale.setScalar(roomScale(RM.sel.userData.rd.t));RM.sel=null;}
  else if(a==='stCat'){storeCat=k;}else if(a==='stMove'){stMove(k,b.dataset.v,false);return;}else if(a==='stAll'){stMove(null,b.dataset.v,true);return;}
  else if(a==='wTab'){WARD.tab=k;}else if(a==='wardX'){closeWard();return;}
  else if(a==='buildLab'){buildLabB();return;}
  else if(a==='dex'){openDex();return;}
  else if(a==='mixAdd'){if(labHave(k)>0)LAB.mix[k]=(LAB.mix[k]||0)+1;}else if(a==='mixRm'){LAB.mix[k]--;}else if(a==='mixClr'){LAB.mix={};}else if(a==='doMix'){doMix();return;}
  else if(a==='synBase'){if(!LAB.base)LAB.base=k;if(LAB.base===k&&LAB.baseN<S.sub[k])LAB.baseN++;}else if(a==='synBaseRm'){LAB.baseN--;if(LAB.baseN<=0){LAB.base=null;LAB.baseN=0;}}
  else if(a==='synEl'){if(!LAB.els.includes(k)&&S.el[k]>0)LAB.els.push(k);}else if(a==='synElRm'){LAB.els=LAB.els.filter(e=>e!==k);}else if(a==='synFos'){LAB.fos=LAB.fos?0:(fosTotal()>0?1:0);}
  else if(a==='synClr'){LAB.base=null;LAB.baseN=0;LAB.els=[];LAB.fos=0;}else if(a==='doSyn'){doSyn();return;}
  else if(a==='createOk'){if(onboard.done){const f=onboard.done;onboard.done=null;f();}return;}
  else if(a==='look'){S.look[k]=b.dataset.v;save();rebuildChar();}
  renderPanel();});
let clkT=0;function updClock(dt){clkT-=dt;if(clkT>0)return;clkT=.5;const h=hourNow(),hh=Math.floor(h),mm=Math.floor((h-hh)*6)*10,w=ENV.wx||WX[0];
  if(PL.airless&&curTab==='planet'){$('#clockB').innerHTML=`${h>=6&&h<18?'☀️':'🌙'} ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}<span class="wn"> 대기 없음</span>`;return;}
  $('#clockB').innerHTML=`${h>=6&&h<18?(w.k==='sun'?'☀️':w.i):'🌙'} ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}<span class="wn"> ${w.n}</span>`;}
$('#clockB').addEventListener('click',()=>setTab('set'));
function updHud(){$('#coins').textContent=S.coins;$('#plv').textContent=planetLv();}
$('#rotL').addEventListener('click',()=>rot(1));$('#rotR').addEventListener('click',()=>rot(-1));
function rot(s){if(curTab==='planet'){PL.rot=(PL.rot||0)+s*Math.PI/4;}else if(curTab==='mine'){MN.camA=(MN.camA||0)-s*Math.PI/4;}else if(curTab==='hunt'){HT.camA=(HT.camA||0)-s*Math.PI/4;}else if(curTab==='room'&&RM){RM.camAT=(RM.camAT||0)-s*Math.PI/4;}}

/* ═════ 손가락 조작: 끌기 = 걷기(조이스틱), 짧게 누르기 = 고르기·이동 ═════ */
/* 손가락 조작: 왼쪽 끌기 = 걷기(조이스틱), 오른쪽 끌기 = 카메라 돌리기·기울이기, 두 손가락 = 확대·축소, 짧게 누르기 = 고르기·이동 */
const joyEl=$('#joy'),ptrs=new Map();let pinch=null;
$('#runB').addEventListener('click',e=>{e.stopPropagation();S.cfg=S.cfg||{};S.cfg.run=!S.cfg.run;save();updRunB();toast(S.cfg.run?'🏃 달리기로 바꿨어요':'🚶 걷기로 바꿨어요',1200);});
/* 12-11: PC에서 Shift 키 = 달리기/걷기 바꾸기 (달리기 버튼이 보이는 화면에서만 · 글자 입력 중엔 안 함) */
addEventListener('keydown',e=>{if(e.key!=='Shift'||e.repeat||typingIn(e))return;const rb=$('#runB');if(rb&&!rb.hidden)rb.click();});
/* 고정 조이스틱: 왼쪽 아래 자리에서 누른 손가락만 걷기에 씀 */
const joyC=()=>{const r=joyEl.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,r:r.width/2};};
const joyHit=(x,y)=>{if(joyEl.hidden)return false;const c=joyC();return Math.hypot(x-c.x,y-c.y)<c.r+24;};
function joyAt(x,y){const c=joyC();let dx=x-c.x,dy=y-c.y;const L=Math.hypot(dx,dy),m=c.r-18;if(L>m){dx*=m/L;dy*=m/L;}joy={on:true,x:dx/m,y:-dy/m};joyEl.firstElementChild.style.transform=`translate(${dx}px,${dy}px)`;}
function joyOff(){joy=null;joyEl.firstElementChild.style.transform='';}
const camKey=()=>curTab==='friend'||curTab==='set'?'planet':curTab;
function camTurn(dx,dy){const k=camKey(),C=CAMS[k];if(!C)return;C.p=clamp(C.p+dy*.006,.25,1.35);
  if(k==='planet')PL.camF.applyAxisAngle(PL.pos,-dx*.008);else if(k==='mine')MN.camA=(MN.camA||0)-dx*.008;else if(k==='hunt')HT.camA=(HT.camA||0)-dx*.008;else if(k==='room'&&RM){RM.camAT=(RM.camAT||0)-dx*.008;RM.camA=RM.camAT;}}
function camZoom(f){const C=CAMS[camKey()];if(C)C.z=clamp(C.z*f,.45,2.2);}
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId);}catch(_){}const walkTab=curTab!=='char';
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false,role:curTab==='char'?'rot':walkTab&&joyHit(e.clientX,e.clientY)&&e.button!==2?'joy':ptrs.size===0&&e.button!==2&&decoGrab(e.clientX,e.clientY)?'ghost':'cam'});const q0=ptrs.get(e.pointerId);if(q0.role==='joy'){q0.moved=true;joyAt(e.clientX,e.clientY);}
  if(ptrs.size===2&&![...ptrs.values()].some(p=>p.role==='joy')){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y)};a.moved=b.moved=true;}
  if(curTab==='char')CH.drag=true;});
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointermove',e=>{const q=ptrs.get(e.pointerId);if(!q)return;const mx=e.clientX-q.x,my=e.clientY-q.y;q.x=e.clientX;q.y=e.clientY;
  const dx=q.x-q.sx,dy=q.y-q.sy;if(!q.moved&&Math.hypot(dx,dy)>12)q.moved=true;if(!q.moved)return;
  if(pinch&&ptrs.size>=2&&q.role!=='joy'){const [a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch.d>0)camZoom(pinch.d/d);pinch.d=d;return;}
  if(q.role==='rot'){CH.rot+=mx*.012;return;}
  if(q.role==='cam'){camTurn(mx,my);return;}
  if(q.role==='ghost'){decoDrag(q.x,q.y);return;}
  joyAt(q.x,q.y);});
const pup=e=>{const q=ptrs.get(e.pointerId);if(!q)return;ptrs.delete(e.pointerId);
  if(!q.moved&&!pinch&&q.role!=='joy'){if(curTab==='planet'||curTab==='friend'||curTab==='set')tapPlanet(e.clientX,e.clientY);else if(curTab==='mine')tapMine(e.clientX,e.clientY);else if(curTab==='hunt')tapHunt(e.clientX,e.clientY);else if(curTab==='room')tapRoom(e.clientX,e.clientY);}
  if(q.role==='joy')joyOff();if(ptrs.size<2)pinch=null;if(!ptrs.size){CH.drag=false;joyOff();}};
cv.addEventListener('pointerup',pup);cv.addEventListener('pointercancel',pup);
cv.addEventListener('wheel',e=>{e.preventDefault();camZoom(e.deltaY>0?1.1:1/1.1);},{passive:false});
$('#zIn').addEventListener('click',()=>camZoom(1/1.2));$('#zOut').addEventListener('click',()=>camZoom(1.2));

/* ═════════════ 1단계: 계정 · 첫 화면 · 홀로그램 도우미 · 연출 · 단말기 · 퀘스트 ═════════════ */
/* ── 계정(지금은 이 컴퓨터) ── 서버 연결 시 NET.online=true, sbCall만 채우면 같은 이름(pg_*)으로 동작 */
const NET={get online(){return SV_ON;},async call(fn,a){a=a||{};
  if(SV_ON){if(fn==='pg_login'){const r=await svRaw('pg_login',{lid:a.lid,pw:a.pw});return r&&r.token?{token:r.token,lid:'sv',kind:r.kind}:null;}
    if(fn==='pg_signup')throw new Error('nosignup');if(fn==='pg_logout')return true;
    if(CUR&&CUR.sv){if(fn==='pg_pub_put')return true;return svApi(fn.replace(/^pg_/,''),a);}}
  return LOCALAPI(fn,a);}};
function LOCALAPI(fn,a){const A=JSON.parse(localStorage.getItem('dp-accounts')||'{}'),put=()=>localStorage.setItem('dp-accounts',JSON.stringify(A));
  if(fn==='pg_signup'){if(A[a.lid])throw new Error('taken');A[a.lid]={pw:hashStr(a.lid+':'+a.pw),token:hashStr(a.lid+Date.now()+rnd()),names:{}};put();return {token:A[a.lid].token,lid:a.lid};}
  if(fn==='pg_login'){const u=A[a.lid];if(!u||u.pw!==hashStr(a.lid+':'+a.pw))return null;return {token:u.token,lid:a.lid};}
  if(fn==='pg_name_claim'){const me=CUR&&CUR.lid;for(const [lid,u] of Object.entries(A)){if(lid!==me&&u.names&&u.names[a.k]===a.n)throw new Error('taken');}if(me&&A[me]){A[me].names=A[me].names||{};A[me].names[a.k]=a.n;put();}return true;}
  if(fn==='pg_logout')return true;return NETAPI(fn,a);}
async function logout(){try{saveFlush();await svPush();}catch(e){}if(CUR&&CUR.sv&&!CUR.sb)svRaw('pg_logout',{t:CUR.token}).catch(()=>{});sessionStorage.removeItem('dp-cur');sessionStorage.removeItem('dp-gm');if(CUR&&CUR.sb)sessionStorage.setItem('dp-nosb','1');(NOSAVE=1,location.reload());}

/* ── 우주(첫 화면 배경 · 로딩 · 비행 연출) ── */
const SP={};
function initSpace(opt){const sd0=S.seed;if(opt&&opt.seed){S.seed=opt.seed;CRAT=null;}const stg=stageOf(opt&&opt.lv!=null?opt.lv:(S.onb==='done'?planetLv():1));const scene=new THREE.Scene();scene.background=new THREE.Color(0x070a1c);const cam=new THREE.PerspectiveCamera(50,1,.1,2000);
  scene.add(new THREE.HemisphereLight(0x9fb8ff,0x1a1030,.7*Math.PI));const sun=new THREE.DirectionalLight(0xfff0d8,2.4);sun.position.set(-30,20,25);scene.add(sun);
  const N=1600,sp=new Float32Array(N*3);for(let i=0;i<N;i++){const v=new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(500+rnd()*400);sp.set([v.x,v.y,v.z],i*3);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xe8eeff,size:1.6,sizeAttenuation:false,fog:false})));
  /* 행성(작은 모형) */
  const pg=new THREE.IcosahedronGeometry(10,20),pp=pg.attributes.position,pc=new Float32Array(pp.count*3),v=new THREE.Vector3();
  for(let i=0;i<pp.count;i++){v.fromBufferAttribute(pp,i).normalize();const h=hgt(v);let c;if(stg===0){const cr=cratAt(v),g=(h<0?.36:.52)+(cr<0?cr*.1:cr*.1);c=[g+.01,g,g-.01];}else c=h<.2?col3('#3a8ee0'):h<.8?col3('#e6d39a'):h<4?col3(stg===1?'#8a6a44':'#62b84a'):col3('#9a948c');pc.set(c,i*3);v.multiplyScalar(10+(stg===0?(h>0?h:h*.5-.6):Math.max(h,0))*.12);pp.setXYZ(i,v.x,v.y,v.z);}
  pg.setAttribute('color',new THREE.BufferAttribute(pc,3));smoothN(pg);const planet=new THREE.Mesh(pg,toonMat({vertexColors:true}));scene.add(planet);
  const atm=new THREE.Mesh(new THREE.SphereGeometry(10.9,32,20),new THREE.MeshBasicMaterial({color:0x8fd0ff,transparent:true,opacity:.14,side:THREE.BackSide}));atm.visible=stg>0;planet.add(atm);if(opt&&opt.seed){S.seed=sd0;CRAT=null;}
  /* 소행성 띠 */
  const rocks=[];for(let i=0;i<34;i++){const m=new THREE.Mesh(blob(.4+rnd()*1.1,1,.3,i,1),toonMat({color:new THREE.Color().setHSL(.07,.15,.32+rnd()*.15)}));scene.add(m);rocks.push({m,a:rnd()*6.28,r:17+rnd()*12,y:(rnd()-.5)*5,s:.05+rnd()*.08,spin:new THREE.Vector3(rnd(),rnd(),rnd())});}
  /* 혜성 */
  const comets=[];const ship=new THREE.Group();const sm=vmesh(shipGeo());dressShip(sm);sm.scale.setScalar(.35);ship.add(sm);scene.add(ship);ship.visible=false;
  const fire=new THREE.Mesh(new THREE.ConeGeometry(.35,1.6,8),new THREE.MeshBasicMaterial({color:0xffb04a,transparent:true,opacity:.85}));fire.rotation.x=-Math.PI/2;fire.position.z=-2.2;ship.add(fire);
  Object.assign(SP,{scene,cam,planet,rocks,comets,ship,fire,puffs:[],mode:'gate',t:0,shake:0});SC.space=SP;}
function spawnComet(){const S0=new THREE.Vector3((rnd()-.5)*120,40+rnd()*30,-60-rnd()*60),dir=new THREE.Vector3((rnd()-.5)*.6,-1,(rnd()*.6+.2)).normalize();
  const head=new THREE.Mesh(new THREE.SphereGeometry(.5,8,6),new THREE.MeshBasicMaterial({color:0xeaffff,fog:false}));const tg=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,0)]);
  const tail=new THREE.Line(tg,new THREE.LineBasicMaterial({color:0x8ff7ff,transparent:true,opacity:.7}));SP.scene.add(head,tail);SP.comets.push({head,tail,p:S0,dir,sp:45+rnd()*25,t:0});}
function puff(pos,color,size,vel,life){const m=new THREE.Mesh(new THREE.SphereGeometry(size,8,6),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9}));m.position.copy(pos);SP.scene.add(m);SP.puffs.push({m,v:vel,life,t:0,g:size});}
function stepSpace(dt,now){const P=SP;P.t+=dt;P.planet.rotation.y+=dt*.12;
  P.rocks.forEach(r=>{r.a+=dt*r.s;r.m.position.set(Math.cos(r.a)*r.r,r.y+Math.sin(r.a*2)*.6,Math.sin(r.a)*r.r);r.m.rotation.x+=dt*r.spin.x;r.m.rotation.y+=dt*r.spin.y;});
  if(P.mode!=='fly'&&rnd()<dt*.5)spawnComet();
  for(let i=P.comets.length-1;i>=0;i--){const c=P.comets[i];c.t+=dt;c.p.addScaledVector(c.dir,c.sp*dt);c.head.position.copy(c.p);const a=c.tail.geometry.attributes.position;a.setXYZ(0,c.p.x,c.p.y,c.p.z);const q=c.p.clone().addScaledVector(c.dir,-14);a.setXYZ(1,q.x,q.y,q.z);a.needsUpdate=true;
    if(c.t>4){P.scene.remove(c.head,c.tail);P.comets.splice(i,1);}}
  for(let i=P.puffs.length-1;i>=0;i--){const f=P.puffs[i];f.t+=dt;f.m.position.addScaledVector(f.v,dt);f.m.scale.setScalar(1+f.t*2.2);f.m.material.opacity=Math.max(0,.9*(1-f.t/f.life));if(f.t>f.life){P.scene.remove(f.m);P.puffs.splice(i,1);}}
  if(P.mode==='gate'||P.mode==='load'){const a=P.t*.05,d=P.mode==='gate'?58:64;P.cam.position.set(Math.sin(a)*d,P.mode==='gate'?10:6,Math.cos(a)*d);P.cam.lookAt(P.mode==='gate'?new THREE.Vector3(0,-4,0):new THREE.Vector3(0,0,0));}
  else if(P.mode==='fly'){const T=P.t,S0=new THREE.Vector3(-70,18,60),hit=new THREE.Vector3(-4,7,7.2).normalize().multiplyScalar(10.2),k=clamp(T/5,0,1),e=k*k*(3-2*k);
    if(!P.crashed){const pos=S0.clone().lerp(hit,e);if(T>2.2)pos.add(new THREE.Vector3(Math.sin(T*23)*.25,Math.sin(T*17)*.25,0));const dir=hit.clone().sub(S0).normalize();P.ship.position.copy(pos);P.ship.lookAt(pos.clone().add(dir));P.ship.rotateZ(T>2.2?Math.sin(T*9)*.4+T*.6:0);
      P.fire.material.color.set(T>2.2&&Math.sin(T*30)>0?0xff5a3a:0xffb04a);
      if(T>2.2&&rnd()<dt*40)puff(pos.clone().addScaledVector(dir,-1.2),0x8a8a96,.35,new THREE.Vector3((rnd()-.5),(rnd()-.5)+.3,(rnd()-.5)),1.6);
      const cp=pos.clone().addScaledVector(dir,-9).add(new THREE.Vector3(0,3.2,0)).lerp(new THREE.Vector3(-14,12,26),clamp((T-3.4)/1.6,0,1));P.cam.position.copy(cp);P.cam.lookAt(pos);
      if(k>=1){P.crashed=true;P.ship.visible=false;P.shake=1;const n=hit.clone().normalize();for(let i=0;i<26;i++)puff(hit,i%3?0xff8a3a:0xffe08a,.3+rnd()*.4,n.clone().multiplyScalar(2+rnd()*4).add(new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(5)),.9+rnd()*.5);
        for(let i=0;i<20;i++)puff(hit,0x6a6a74,.5+rnd()*.5,n.clone().multiplyScalar(1.5+rnd()*2).add(new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5)),2.5);flash();}}
    else{P.cam.lookAt(new THREE.Vector3(-4,7,7.2).normalize().multiplyScalar(10));if(rnd()<dt*14)puff(new THREE.Vector3(-4,7,7.2).normalize().multiplyScalar(10.4),0x6a6a74,.4,new THREE.Vector3(-4,7,7.2).normalize().multiplyScalar(1.4),2.2);}
    if(P.shake>0){P.shake=Math.max(0,P.shake-dt*1.4);P.cam.position.add(new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(P.shake*1.6));}}}
const fadeEl=()=>$('#fade');
/* 화면 전환: 검은 전환은 동그랗게 닫혔다 열리는 아이리스, 흰색은 그대로 페이드 */
function fadeTo(on,white,ms=600){const f=fadeEl();if(white){cancelAnimationFrame(f._ia);f._ir=null;f.style.webkitMaskImage=f.style.maskImage='none';f.classList.add('white');f.style.transition=`opacity ${ms}ms`;f.style.opacity=on?1:0;return new Promise(r=>setTimeout(r,ms));}
  return iris(on?0:1,Math.max(ms,520));}
function iris(to,ms){const f=fadeEl();f.classList.remove('white');f.style.transition='none';cancelAnimationFrame(f._ia);
  const R=Math.hypot(innerWidth,innerHeight)/2+4,from=f._ir==null?(parseFloat(f.style.opacity)>.5?0:1):f._ir,t0=performance.now();f.style.opacity=1;
  const set=k=>{f._ir=k;const r=(k*R).toFixed(1);const m=`radial-gradient(circle at 50% 50%, transparent ${r}px, #000 ${(k*R+1.5).toFixed(1)}px)`;f.style.webkitMaskImage=f.style.maskImage=m;if(k>=1)f.style.opacity=0;};
  set(from);return new Promise(res=>{const st=now=>{let u=Math.min(1,(now-t0)/ms);u=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;set(from+(to-from)*u);if(u<1)f._ia=requestAnimationFrame(st);else res();};f._ia=requestAnimationFrame(st);});}
function flash(){if(S.cfg&&S.cfg.noflash)return;const f=fadeEl();cancelAnimationFrame(f._ia);f._ir=null;f.style.webkitMaskImage=f.style.maskImage='none';f.classList.add('white');f.style.transition='opacity 60ms';f.style.opacity=1;setTimeout(()=>{f.style.transition='opacity 900ms';f.style.opacity=0;},120);}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let cineOn=false;function cine(on,keepPanel){cineOn=on;document.body.classList.toggle('cine',on);document.body.classList.toggle('keepPanel',!!keepPanel);}


/* ── 소리·진동 (설정: S.cfg.bgm / sfx 0~100, vib) ── */
let AC=null,BGM=null;
function acx(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return null;}}if(AC.state==='suspended')AC.resume();return AC;}
function tone(f,d,v,type,t0){const a=acx();if(!a)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+(t0||0);o.type=type||'square';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.02);}
function sfx(k){const v=((S.cfg&&S.cfg.sfx!=null)?S.cfg.sfx:70)/100*.12;if(v<=0)return;if(k==='ui')tone(880,.06,v*.6,'square');else if(k==='hit'){tone(160,.09,v,'square');tone(90,.12,v*.8,'triangle');}else if(k==='pick'){tone(988,.07,v*.7,'square');tone(1318,.09,v*.7,'square',.06);}}
function vib(ms){if(S.cfg&&S.cfg.vib===false)return;try{navigator.vibrate&&navigator.vibrate(ms);}catch(e){}}
/* 배경음: 아주 작은 오음계 멜로디 반복 */
function bgmTick(){const v=((S.cfg&&S.cfg.bgm!=null)?S.cfg.bgm:40)/100*.05;if(v<=0||!AC||document.hidden)return;const N=[523,587,659,784,880,1047],t=BGM.t++;if(t%8===7)return;tone(N[Math.floor(hash(t,7,3)*N.length)]/(t%16<8?1:2),.5,v,'triangle');if(t%4===0)tone(131*(t%32<16?1:1.335),.9,v*.8,'sine');}
function bgmStart(){if(BGM)return;acx();BGM={t:0,id:setInterval(bgmTick,420)};}
addEventListener('pointerdown',()=>bgmStart(),{once:true});
/* 그래픽 품질: high 해상도 1 · mid 1.25 · low 2 (그림자 끔) */
function GQ(){return (S&&S.cfg&&S.cfg.gq)||(innerWidth<760?'mid':'high');}
function applyGfx(){const q=GQ(),sh=q!=='low';if(R.shadowMap.enabled!==sh){R.shadowMap.enabled=sh;Object.values(SC).forEach(c=>c&&c.scene&&c.scene.traverse(o=>{if(o.material){[].concat(o.material).forEach(m=>m.needsUpdate=true);}}));}resize();}
/* 조작: 조이스틱·A 버튼 크기, 왼손 모드 */
/* 저장 백업: 파일 내보내기/가져오기 + 하루 한 번 자동 백업(최근 3개) */
const BK={arm:-1};const bkKey=()=>SKEY?SKEY+':bk':null;
function bkList(){try{return JSON.parse(localStorage.getItem(bkKey())||'[]');}catch(e){return [];}}
function autoBackup(){if(!SKEY||VISIT||!S||S.onb!=='done')return;const L=bkList(),d=kday();if(L[0]&&L[0].d===d)return;L.unshift({d,n:S.planetName,lv:planetLv&&planetLv(),data:JSON.stringify(S)});try{localStorage.setItem(bkKey(),JSON.stringify(L.slice(0,3)));}catch(e){}}
setInterval(autoBackup,60000);setTimeout(autoBackup,8000);
function bkExport(){if(!S)return;const blob=new Blob([JSON.stringify({app:'dot-planet',v:1,t:Date.now(),save:S})],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`테라포밍플래닛-${pName().replace(/[^\w가-힣]/g,'')}-${kday()}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);toast('📤 저장 파일을 내려받았어요',1800);}
function bkImport(){const inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json';inp.onchange=async()=>{const f=inp.files[0];if(!f)return;try{const j=JSON.parse(await f.text()),sv=j&&j.app==='dot-planet'?j.save:j;if(!sv||!sv.look||!sv.onb)throw 0;
    const ok=await holoSay(`<b>${esc(sv.planetName||'행성')}</b> 저장 파일이에요.<br>지금 행성을 이 파일로 바꿀까요? (지금 상태는 자동 백업에 남겨 둬요)`,['바꾸기','그만두기']);holoHide();if(ok!==0)return;
    bkSnap();localStorage.setItem(SKEY,JSON.stringify(sv));(NOSAVE=1,location.reload());}catch(e){toast('이 파일은 테라포밍 플래닛 저장 파일이 아니에요',2200);}};inp.click();}
const slKey=()=>SKEY?SKEY+':slot':null;function slList(){try{const L=JSON.parse(localStorage.getItem(slKey())||'[]');return [0,1,2].map(i=>L[i]||null);}catch(e){return [null,null,null];}}
function slotAct(m,i){const L=slList(),q=L[i],id=m+i;if((m==='load'&&!q))return;if((m==='load'||q)&&BK.sarm!==id){BK.sarm=id;renderPanel();setTimeout(()=>{if(BK.sarm===id){BK.sarm='';renderPanel();}},4000);return;}BK.sarm='';
  if(m==='save'){const t=new Date(Date.now()+9*3600e3);L[i]={d:kday()+' '+String(t.getUTCHours()).padStart(2,'0')+':'+String(t.getUTCMinutes()).padStart(2,'0'),n:S.planetName,lv:planetLv&&planetLv(),data:JSON.stringify(S)};try{localStorage.setItem(slKey(),JSON.stringify(L));toast(`💾 ${i+1}번 칸에 저장했어요`,1600);}catch(e){toast('저장 공간이 부족해요',1800);}renderPanel();return;}
  bkSnap();localStorage.setItem(SKEY,q.data);(NOSAVE=1,location.reload());}
['pointerup','click'].forEach(t=>document.addEventListener(t,e=>{if(BK.sw&&performance.now()<BK.sw){e.stopPropagation();e.preventDefault();}},true));
document.addEventListener('pointerdown',e=>{if(!document.body.classList.contains('hud-0')||e.clientY>48)return;const h=$('#hud');if(h.classList.contains('peek'))return;e.stopPropagation();e.preventDefault();BK.sw=performance.now()+600;setTimeout(()=>h.classList.add('peek'),350);clearTimeout(BK.pk);BK.pk=setTimeout(()=>h.classList.remove('peek'),4000);},true);
function bkSnap(){const L=bkList();L.unshift({d:kday()+' (바꾸기 전)',n:S.planetName,lv:planetLv&&planetLv(),data:JSON.stringify(S)});try{localStorage.setItem(bkKey(),JSON.stringify(L.slice(0,3)));}catch(e){}}
function bkRestore(i){if(BK.arm!==i){BK.arm=i;renderPanel();setTimeout(()=>{if(BK.arm===i){BK.arm=-1;renderPanel();}},4000);return;}const q=bkList()[i];if(!q)return;const cur=JSON.stringify(S);localStorage.setItem(SKEY,q.data);const L=bkList();L.splice(i,1);L.unshift({d:kday()+' (되돌리기 전)',n:S.planetName,lv:planetLv&&planetLv(),data:cur});try{localStorage.setItem(bkKey(),JSON.stringify(L.slice(0,3)));}catch(e){}(NOSAVE=1,location.reload());}
const CBL=[];function cbClear(){CBL.forEach(e=>e.remove());CBL.length=0;}
function cbTick(P){if(!S.cfg.cb||curTab!=='planet'||!P.me){if(CBL.length)cbClear();return;}let i=0;const hp=P.me.g.position;
  for(const m of P.decoM){const d=m.userData.deco;if(i>=24)break;if(m.userData.off||!d.gn||!isFl(d.t))continue;if(m.position.distanceTo(hp)>12)continue;const s=toScreen(m.position.clone().addScaledVector(m.position.clone().normalize(),1.3),P.cam);if(!s.ok)continue;
    let e=CBL[i];if(!e){e=document.createElement('div');e.className='cbl';document.body.appendChild(e);CBL.push(e);}const t=FCOL[fIdx(d.gn)].n;if(e.textContent!==t)e.textContent=t;e.style.left=s.x+'px';e.style.top=s.y+'px';e.hidden=false;i++;}
  for(let j=i;j<CBL.length;j++)CBL[j].hidden=true;}
function applyUI(){const c=S.cfg||{};['s','l','xl'].forEach(k=>document.body.classList.toggle('fs-'+k,c.fs===k));document.body.classList.toggle('hic',!!c.hic);['s','0'].forEach(k=>document.body.classList.toggle('hud-'+k,c.hud===k));document.documentElement.style.setProperty('--bo',c.bo||1);if(!c.cb)cbClear();CAMS.planet.p=({lo:.5,mid:.67,hi:.85})[c.cp||'mid'];CAMS.planet.z=CAMS.hunt.z=({near:.8,mid:1,far:1.25})[c.cz||'mid'];}
function applyCtl(){applyUI();const c=S.cfg||{},K={s:.8,m:1,l:1.25};document.documentElement.style.setProperty('--jk',K[c.jk||'m']);document.documentElement.style.setProperty('--ak',K[c.ak||'m']);document.body.classList.toggle('lefty',!!c.lefty);}
/* ── 홀로그램 도우미 ── */
const HELPER='피피';
function holoSay(text,btns=['다음'],extra){const H=$('#holo'),box=$('#hSay'),bot=$('#hBot');if(holoSay.off){holoSay.off();holoSay.off=null;}H.hidden=false;S.holoLog=S.holoLog||[];S.holoLog.push({t:text.replace(/<[^>]+>/g,''),d:Date.now()});if(S.holoLog.length>60)S.holoLog.shift();save();
  const nx=btns.length===1&&/^(알겠어요|다음)$/.test(btns[0])&&!extra;H.classList.toggle('nxon',nx);box.innerHTML=`<b class="nm">${(holoSay.nm||HELPER)+((holoSay.nm||HELPER)===HELPER&&S.pipiRib?' 🎀':'')}</b><span class="tx"></span>${extra||''}<div class="btns${nx?' nxw':''}">${nx?'<button class="hb nx" data-i="0" aria-label="다음">▼</button>':btns.map((b,i)=>`<button class="hb" data-i="${i}">${b}</button>`).join('')}</div>`;
  const tx=box.querySelector('.tx'),plain=text;let i=0;bot.classList.add('talk');
  return new Promise(res=>{const TS=({slow:[1,40],normal:[2,28],fast:[4,18],now:[9999,10]})[(S.cfg&&S.cfg.ts)||'normal'],tick=setInterval(()=>{i+=TS[0];{const sl=plain.slice(0,i);if(sl.lastIndexOf('<')>sl.lastIndexOf('>')){const e=plain.indexOf('>',i);i=e<0?plain.length:e+1;}}tx.innerHTML=plain.slice(0,i);if(i>=plain.length){clearInterval(tick);tx.innerHTML=plain;bot.classList.remove('talk');}},TS[1]);
    const go=()=>{if(i<plain.length){i=plain.length;return;}off();clearInterval(tick);res(0);};
    const pd=e=>{if(H.hidden||!box.contains(box.querySelector('.hb.nx'))){off();return;}if(e.type==='keydown'&&!(e.code==='Space'||e.key==='Enter'))return;if(e.type==='keydown'&&e.repeat){e.preventDefault();e.stopPropagation();return;}e.preventDefault();e.stopPropagation();holoSay.sw=performance.now()+500;go();};
    const sw=e=>{if(holoSay.sw&&performance.now()<holoSay.sw){e.preventDefault();e.stopPropagation();}};
    const off=()=>{H.classList.remove('nxon');document.removeEventListener('pointerdown',pd,true);document.removeEventListener('keydown',pd,true);};
    if(nx){holoSay.off&&holoSay.off();holoSay.off=off;document.addEventListener('pointerdown',pd,true);document.addEventListener('keydown',pd,true);if(!holoSay.swOn){holoSay.swOn=1;['pointerup','click'].forEach(t=>document.addEventListener(t,sw,true));}}
    box.querySelectorAll('.hb').forEach(b=>b.addEventListener('click',async()=>{if(nx){go();return;}if(i<plain.length){i=plain.length;return;}const k=+b.dataset.i;if(extra&&holoSay.check){const ok=await holoSay.check(k);if(!ok)return;}clearInterval(tick);holoSay.check=null;res(k);}));});}
function holoHide(){holoSay.off&&holoSay.off();$('#holo').hidden=true;$('#holo').classList.remove('top');}
