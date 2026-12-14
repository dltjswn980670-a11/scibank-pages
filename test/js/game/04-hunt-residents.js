/* ═════ 사냥터 (6단계): 들판·사막·바닷가 긴 맵 · 양 끝 게이트 · 미니맵 · 공격 버튼 · 우두머리 · 자동 사냥 ═════
   원래 게임 규칙: 내 HP 100 · 작은 괴물(HP 15~30, 빠름, 공격 1~5) · 큰 괴물(HP 50~100, 느림, 공격 5~15)
   우두머리: 그 장소에서 오늘 50마리 잡으면 하루 1번 나옴(잡을 때까지 남음) · 자동 사냥은 행성 Lv.7부터 · HP 0이면 행성으로 쫓겨나 30초 쉬기 */
/* 탐험 행성 8종: 우주선으로 무작위로 감 · w=나올 확률 무게 · lv=행성 Lv 조건 · sp=그 행성에 사는 NPC 종족 · mats=특산 재료 */
const HPLACES=[
  {id:'field',ic:'🌼',n:'꽃바람 들판',lv:3,w:30,pool:['H','C','O','N','S','P','Na','Cl','Ca','Fe','Si','Mg','K'],mon:['풀벌레','흙덩이','뿌리왕 골렘'],top:'#9bad53',kind:0,gc:'#8f9e50',deco:['tree','rock','flower','pine'],sky:null,col:'#7bd14f',mats:['xm_petal','xm_seed'],sp:'leaf'},
  {id:'desert',ic:'🏜',n:'모래언덕',lv:3,w:30,pool:['Si','Ca','Na','Cl','O','Fe'],mon:['모래 전갈','바람 정령','모래폭풍 전갈왕'],top:'#e5b478',kind:1,gc:'#b48954',sparse:60,deco:['cactusH','rock','rock','cactusH'],sky:['#f0c890','#fff0d0'],col:'#ffb347',mats:['xm_cactus','xm_sandglass'],sp:'fox'},
  {id:'beach',ic:'🏝',n:'산호섬',lv:3,w:30,pool:['Na','Cl','Mg','K','O','H'],mon:['해파리','소금 게','조수의 왕관 해파리'],top:'#efd1a2',kind:2,gc:'#acaa64',sea:1,deco:['palmH','rock','palmH','flower'],sky:['#8fd3ef','#e0f6ff'],col:'#8fd8ff',mats:['xm_shell','xm_pearl'],sp:'fin'},
  {id:'ice',ic:'❄️',n:'눈꽃 빙하',lv:5,w:16,pool:['H','O','N','C','Cl'],mon:['눈뭉치','얼음 거북','서리 거인'],top:'#e7e9f8',kind:3,gc:'#d7e4f4',sparse:40,deco:['iceRock','pine','iceRock','rock'],sky:['#b8d8f0','#f4faff'],col:'#bfe6ff',mats:['xm_ice','xm_snow'],sp:'snow'},
  {id:'mush',ic:'🍄',n:'버섯숲',lv:5,w:16,pool:['N','C','H','O','P','K'],mon:['포자 뭉치','버섯 두더지','왕버섯 수호자'],top:'#aa8058',kind:4,gc:'#87904f',deco:['mushBig','mushBig','rock','mushBig'],sky:['#c8a0d8','#f4e4f4'],col:'#d08ae0',mats:['xm_spore','xm_mushcap'],sp:'mush'},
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
// 꽃바람 들판의 배경 장식. 기존 충돌용 바위와 나무 안에 묶어요.
function dressFieldEdge(mesh,type,index){
  const g=new Geo();
  if(type==='rock'){
    for(let j=0;j<5;j++){
      const a=j*2.4+index;
      g.add(SPH(.28,8,5),j%2?'#829346':'#98a254',{
        p:[Math.cos(a)*.40,1.13+hash(j,index,5)*.15,Math.sin(a)*.32],
        s:[1.45,.28,1]
      });
    }
  }else if(type==='flower'){
    const colors=['#fff2d4','#f7cf69','#c8abd9'];
    for(let j=0;j<7;j++){
      const a=j*2.4+index,r=.28+.08*j;
      const x=Math.cos(a)*r,z=Math.sin(a)*r,h=.28+hash(j,index,6)*.21;
      g.add(CYL(.018,.024,h,5),'#72873f',{p:[x,h/2,z]});
      for(let k=0;k<5;k++){
        const b=k*Math.PI*2/5;
        g.add(SPH(.067,6,4),colors[(j+index)%3],{p:[x+Math.cos(b)*.074,h,z+Math.sin(b)*.074],s:[1,.36,1]});
      }
      g.add(SPH(.057,7,4),'#e2a342',{p:[x,h+.024,z],s:[1,.63,1]});
    }
  }else return;
  mesh.add(vmesh(g.build()));
}
// 모래언덕 전용 장식. 높은 선인장 네 그루는 양쪽 가장자리의 기존 장식 자리를 써요.
function desertEdgeMesh(type,index,tall){
  const g=new Geo();
  if(type==='cactusH'){
    if(tall){
      g.add(CAP(.31,3.05),'#78814a',{p:[0,1.81,0]});
      for(const side of [-1,1]){
        const y=side>0?2.0:1.58;
        g.add(CAP(.18,.70),'#78814a',{p:[side*.34,y,0],r:[0,0,-side*.77]});
        g.add(CAP(.17,.78),'#8c9152',{p:[side*.58,y+.43,0]});
      }
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        g.add(CAP(.024,2.82),'#9b9a5b',{p:[Math.cos(a)*.305,1.83,Math.sin(a)*.305]});
      }
    }else{
      for(const [x,y,h,angle] of [[0,.38,.47,0],[-.32,.60,.40,.44],[.32,.71,.40,-.42],[.05,.91,.33,.16]]){
        g.add(SPH(1,10,8),'#818b50',{p:[x,y,0],s:[.22,h,.12],r:[0,0,angle]});
      }
      g.add(SPH(.089,8,5),'#d68b68',{p:[.018,1.202,0],s:[1,.62,1]});
    }
    return vmesh(g.build());
  }
  for(const [x,y,z,w,h,d] of [[0,.44,0,1.12,.70,.81],[.72,.23,.33,.57,.43,.49],[-.46,.17,.47,.49,.34,.40]]){
    g.add(new THREE.IcosahedronGeometry(1,1),(px,py,pz,ny)=>ny>.5?'#ce9664':'#a96f4a',
      {p:[x,y,z],s:[w,h,d],r:[0,hash(index,31,1)*3,0]});
  }
  return vmesh(g.build());
}
function desertHorizonMesh(){
  const g=new Geo();
  const sandstone=new THREE.IcosahedronGeometry(1,1);
  // The arch and dunes sit beyond the traversable strip.
  for(const [x,y,z,w,h,d] of [
    [-3.5,1.02,0,1.9,1.42,1.18],[-2.84,2.57,-.13,1.29,1.19,1.03],
    [-1.5,3.53,-.27,1.71,.81,1.05],[.25,3.61,-.29,1.53,.79,1.01],
    [1.86,3.11,-.18,1.29,.94,1.04],[2.62,1.69,-.06,1.30,1.28,1.16],
    [2.96,.53,.17,1.59,.94,1.42]
  ])g.add(sandstone,(px,py,pz,ny)=>ny>.5?'#dba171':'#ba7d54',{p:[x,y,z],s:[w,h,d]});
  for(let i=0;i<5;i++){
    const x=(i-2)*FL*.38+FL*.5;
    g.add(SPH(1,20,10),i%2?'#dfab72':'#ebbc83',{
      p:[x,-.55,-6-(i%3)*3],s:[FL*.31,2.1+(i%3)*.92,4.0],r:[0,-.15,.10]
    });
  }
  const mesh=vmesh(g.build());
  mesh.position.set(-FL*.48,0,-FW-2.6);
  return mesh;
}
// 산호섬 해안 장식. 물과 산호는 사냥 공간 밖에 놓아요.
function coralShoreMesh(){
  const group=new THREE.Group(),sandstone=new THREE.IcosahedronGeometry(1,1);
  const shore=(x,width,t)=>-FW-1.8-1.10*Math.cos(x*.065)-width*t;
  const strip=(color,width,start)=>{
    const vertices=[],indices=[],segments=64;
    for(let i=0;i<=segments;i++){
      const x=-FL-4+(2*FL+8)*i/segments;
      vertices.push(x,.115,shore(x,1,start),x,.115,shore(x,1,start+width));
      if(i<segments){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    group.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.53,side:THREE.DoubleSide})));
  };
  strip('#71c8c1',3.4,.17);
  strip('#f1ede0',.14,0);
  strip('#a3ddd0',.055,1.53);
  const g=new Geo();
  for(let i=0;i<8;i++){
    const x=-FL*.82+FL*1.64*i/7,z=shore(x,1,1.0+(i%3)*.78);
    const sand=i%2?'#d7c9ac':'#c6bcaa', color=i%2?'#db8c8b':'#e59b89';
    g.add(sandstone,sand,{p:[x,.24,z],s:[.72,.34,.63]});
    for(let j=0;j<5;j++){
      const a=i+j*2.4, dx=Math.cos(a)*.31,dz=Math.sin(a)*.3,h=.44+(j%3)*.16;
      const path=new THREE.CatmullRomCurve3([
        new THREE.Vector3(x,.265,z),new THREE.Vector3(x+dx*.58,.39,z+dz*.62),new THREE.Vector3(x+dx,h,z+dz)
      ]);
      g.add(new THREE.TubeGeometry(path,6,.057,6,false),color);
      g.add(SPH(.059,6,4),color,{p:[x+dx,h,z+dz]});
    }
  }
  group.add(vmesh(g.build()));
  return group;
}
// 눈꽃 빙하 장식: 눈은 기존 사냥 공간의 높이를 바꾸지 않아요.
function glacierEdgeMesh(type,index){
  const g=new Geo();
  if(type==='pine'){
    g.add(CYL(.105,.18,2.60,8),'#795b51',{p:[0,1.30,0]});
    for(let i=0;i<5;i++){
      const radius=1.01-i*.151,y=1.30+i*.57;
      g.add(CONE(radius,1.13,12),'#486d63',{p:[0,y,0]});
      g.add(CONE(radius*.89,1.08,12),(x,y,z,ny)=>ny>.26?'#f2f3ff':'#c0d3e7',
        {p:[0,y+.19,0],r:[0,.13*i,0]});
    }
    const m=vmesh(g.build());m.scale.setScalar(.83+hash(index,42,3)*.27);return m;
  }
  const rock=new THREE.IcosahedronGeometry(1,1);
  const color=type==='iceRock'?'#83c1df':'#a2adbd';
  for(const [x,y,z,w,h,d] of [[0,.69,0,1.02,1.05,.82],[.68,.34,.16,.60,.51,.55],[-.61,.31,.25,.48,.47,.47]]){
    g.add(rock,(px,py,pz,ny)=>ny>.47?'#cce8f5':color,{p:[x,y,z],s:[w,h,d],r:[0,index*.44,0]});
    g.add(SPH(1,12,7),'#f1f1ff',{p:[x,y+h*.65,z],s:[w*.87,h*.25,d*.88]});
  }
  if(type==='iceRock'){
    g.add(CONE(.28,.94,5),'#aadff3',{p:[.77,.48,.68],r:[0,.27,-.25]});
    g.add(CONE(.22,.62,5),'#c4e8fa',{p:[1.01,.31,.57],r:[0,.42,-.43]});
    g.add(CONE(.16,.46,5),'#9bcbe9',{p:[.58,.23,.84],r:[0,.12,.40]});
  }
  return vmesh(g.build());
}
function glacierHorizonMesh(){
  const g=new Geo(),peak=new THREE.IcosahedronGeometry(1,1);
  for(let i=0;i<9;i++){
    const x=-FL*.98+i*FL*.245,h=4.5+hash(i,45,3)*7;
    g.add(peak,(px,py,pz,ny)=>ny>.31?'#e6eaf9':'#aabbd9',{
      p:[x,1.10,-FW-15-3*(i%3)],s:[FL*.25,h,6.5],r:[0,.4*i,.18*Math.cos(i)]
    });
  }
  return vmesh(g.build());
}
// 버섯숲의 큰 버섯과 긴 줄기 버섯은 가장자리 장식에 묶어요.
function mushroomEdgeMesh(type,index,tall){
  const g=new Geo();
  const mushroom=(x,z,height,radius,color,slim)=>{
    const stem=radius*(slim?.18:.36),capHeight=radius*.48;
    g.add(CYL(stem*.78,stem,height,10),'#e3c79e',{p:[x,height*.5,z]});
    g.add(SPH(1,16,10),'#c9a477',{p:[x,height,z],s:[radius*.96,capHeight*.37,radius*.96]});
    g.add(new THREE.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI/2),color,
      {p:[x,height,z],s:[radius,capHeight,radius]});
    for(let j=0;j<7;j++){
      const angle=j*2.4, r=radius*(.26+.09*(j%5));
      const y=height+capHeight*Math.sqrt(1-(r/radius)**2);
      g.add(SPH(1,7,5),'#ebcda4',{p:[x+Math.cos(angle)*r,y,z+Math.sin(angle)*r],s:[radius*.084,.016,radius*.062]});
    }
  };
  if(type==='mushBig'){
    mushroom(0,0,1.16+hash(index,41,4)*.65,.71,index%2?'#aa593c':'#c38350',false);
    mushroom(.53,.34,.38,.28,'#aa593c',false);
    mushroom(-.51,-.27,.29,.22,'#c38350',false);
    if(tall)mushroom(.50,-.39,2.35+hash(index,44,4)*.55,.46,index%2?'#cb8952':'#9c5039',true);
  }else{
    const log=CYL(.37,.42,2.2,12);
    g.add(log,'#77503b',{p:[0,.39,0],r:[0,0,Math.PI/2]});
    g.add(CYL(.30,.30,.028,14),'#b88559',{p:[1.11,.39,0],r:[0,0,Math.PI/2]});
    g.add(SPH(1,12,7),'#82904d',{p:[-.24,.71,.02],s:[.82,.10,.27]});
  }
  for(const side of [-1,1]){
    for(let j=0;j<5;j++){
      const a=j*.54, stemX=side*(.79+j*.054), stemZ=.41+Math.cos(a)*.2;
      g.add(SPH(1,7,5),'#7a8d4a',{p:[stemX,.22+j*.042,stemZ],s:[.15,.039,.069],r:[0,a,side*.31]});
    }
  }
  return vmesh(g.build());
}
function mushroomHorizonMesh(){
  const group=new THREE.Group();
  for(let i=0;i<18;i++){
    const tree=objMesh('tree',i);
    tree.scale.setScalar(.82+hash(i,46,4)*.56);
    tree.position.set(-FL+(i+.5)*2*FL/18,-.18,-FW-4-hash(i,47,4)*7);
    group.add(tree);
  }
  return group;
}
function volcanoHorizonMesh(){
  const group=new THREE.Group(), landscape=new Geo();
  landscape.add(CYL(1.9,14.5,10.2,12),'#574248',{p:[.30*FL,4.65,-FW-19],j:.27});
  landscape.add(CYL(1.7,10.8,6.4,10),'#674d50',{p:[-.46*FL,2.65,-FW-23],j:.21});
  group.add(vmesh(landscape.build()));
  const veins=new THREE.Group();
  function ribbon(points,width,y,color,opacity){
    const vertices=[];
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[nx,nz]=points[i];
      const length=Math.hypot(nx-x,nz-z);
      const dx=(nz-z)*width/length,dz=(x-nx)*width/length;
      vertices.push(x+dx,y,z+dz,x-dx,y,z-dz,nx+dx,y,nz+dz,
        x-dx,y,z-dz,nx-dx,y,nz-dz,nx+dx,y,nz+dz);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    const material=new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1});
    veins.add(new THREE.Mesh(geo,material));
  }
  for(const side of [-1,1]){
    const edge=Array.from({length:17},(_,i)=>[-FL+i*FL/8,side*(FW+3.8+.32*Math.sin(i*1.3))]);
    ribbon(edge,.92,-.18,'#d34c28',1);
    ribbon(edge,.31,-.16,'#ff9c40',1);
  }
  const starts=[[-.70,.53],[-.44,-.49],[-.24,.61],[.02,-.46],[.26,.49],[.48,-.60],[.69,.57]];
  starts.forEach(([fx,fz],i)=>{
    const x=fx*FL,z=fz*FW,dir=i%2?-1:1;
    const shaft=[[x-2.65,z-.27*dir],[x-1.31,z+.19*dir],[x-.61,z-.23*dir],
      [x+.20,z+.20*dir],[x+1.18,z+.05*dir],[x+2.96,z+.61*dir]];
    const branch=[shaft[3],[x+.73,z-.61*dir],[x+1.57,z-.89*dir],[x+1.88,z-1.31*dir]];
    for(const points of [shaft,branch]){
      ribbon(points,.28,.075,'#ff562a',.24);
      ribbon(points,.12,.081,'#ea5725',1);
      ribbon(points,.045,.086,'#ffc067',1);
    }
  });
  group.add(veins);
  return group;
}
function crystalCaveMesh(){
  const group=new THREE.Group(),walls=new Geo();
  for(let i=0;i<30;i++){
    const x=-FL+(i+.5)*2*FL/30,z=-FW-4-hash(i,61,6)*2;
    const height=3.4+hash(i,62,6)*4;
    walls.add(CYL(2.45,3.35,height,7),i%2?'#463452':'#513c60',{p:[x,height*.32,z],j:.24});
    if(i%4===0)walls.add(CONE(.7,2.1,6),'#544068',{p:[x,height-1.25,z+1],r:[Math.PI,0,0],j:.12});
  }
  group.add(vmesh(walls.build()));
  const colors=['#9ee8ff','#dcabff','#f5dcff'];
  const facets=colors.map(()=>[]);
  for(let i=0;i<11;i++){
    const center=-46+i*9.2,side=i%2?1:-1,z=side*(4.8+hash(i,63,6)*4.2);
    for(let j=0;j<15;j++){
      const x=center+(j-7)*.37,offset=z+side*(Math.sin(j*.52)*.65+j*.067);
      const radius=.06+hash(j,i,64)*.15,y=.077;
      facets[(i+j)%colors.length].push(x-radius,y,offset,x,y,offset+radius*.64,x+radius,y,offset,
        x-radius,y,offset,x+radius,y,offset,x,y,offset-radius*.72);
    }
  }
  facets.forEach((vertices,i)=>{
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    group.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:colors[i],side:THREE.DoubleSide})));
  });
  return group;
}
function crystalCaveEdgeMesh(type,index){
  if(type==='rock')return objMesh(type,index);
  const g=new Geo();
  const colors=['#b87de8','#84c9ee','#cb9ef2','#9bd8f3'];
  for(let k=0;k<4;k++){
    const height=k===0?1.1+hash(index,65,6)*1.7:.34+hash(index,k,66)*.6;
    const radius=height*.20,x=k===0?0:Math.cos(k*2.1)*.52,z=k===0?0:Math.sin(k*2.1)*.52;
    const color=colors[(index+k)%colors.length];
    g.add(CYL(radius,radius*.78,height*.75,6),color,{p:[x,height*.375,z]});
    g.add(CONE(radius,height*.25,6),shade(color,12),{p:[x,height*.875,z]});
  }
  return vmesh(g.build());
}
function cloudIslandScenery(){
  const g=new Geo(), puff=SPH(1,14,9);
  const colors=['#f5eefb','#eeecff','#f8f3fb','#e5e4fa'];
  function cloud(x,y,z,w,h,d,color){
    g.add(puff,(a,b)=>b>0?color:shade(color,-12),{p:[x,y,z],s:[w,h,d]});
  }
  for(let row=0;row<9;row++){
    for(let i=0;i<26;i++){
      const x=-FL+(i+.5)*2*FL/26+(row%2?1.4:0)+hash(i,row,72)-.5;
      const z=-FW+(row+.5)*2*FW/9+hash(i,row,73)-.5;
      cloud(x,-.19,z,2.55+hash(i,row,74)*1.65,.31+hash(i,row,75)*.12,1.9+hash(i,row,76)*1.3,colors[(i+row)%colors.length]);
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<25;i++){
      const x=-FL+(i+.5)*2*FL/25,z=side*(FW+1.8+hash(i,77,side+1)*1.2);
      cloud(x,.13,z,3.75,1.15+hash(i,78,side+1)*1.15,2.5,colors[i%colors.length]);
      cloud(x+.9,.6,z+side*.65,2.15,1.4,1.9,colors[(i+2)%colors.length]);
    }
  }
  for(const [x,y,z,w] of [[-47,10,-42,7.2],[-20,8,-53,4.4],[14,12,-64,4.9],[40,9,-44,6.5]]){
    cloud(x,y-1,z,w*.92,w*.39,w*.63,'#d7d9f5');
    cloud(x,y,z,w,w*.14,w*.67,'#c4d5bc');
    cloud(x-w*.24,y+w*.18,z,w*.54,w*.30,w*.51,colors[0]);
    cloud(x+w*.27,y+w*.09,z-.2,w*.49,w*.24,w*.45,colors[2]);
  }
  const mesh=vmesh(g.build());
  mesh.castShadow=false;
  return mesh;
}
function clockworkFactoryScenery(){
  const g=new Geo(),group=new THREE.Group();
  const steel='#43535a',brass='#a67c47',copper='#985c42';
  for(const side of [-1,1]){
    const z=side*(FW+4.2);
    g.add(BOX(FL*2+8,side<0?10:1,.65),steel,{p:[0,side<0?4.7:.28,z]});
    for(let i=0;i<13;i++){
      const x=-FL+3+i*9.2;
      g.add(BOX(.72,side<0?10.5:1.55,.9),'#59666a',{p:[x,side<0?4.8:.58,z-side*.45]});
      g.add(CYL(.21,.21,9.2,10),copper,{p:[x+4.6,side<0?2.1:.62,z-side*.84],r:[0,0,Math.PI/2]});
      g.add(CYL(.34,.38,.18,12),brass,{p:[x,1.48,z-side*.95]});
      const lamp=new THREE.Mesh(SPH(.29,12,8),new THREE.MeshBasicMaterial({color:'#ffce7b'}));
      lamp.position.set(x,1.76,z-side*.95);
      group.add(lamp);
      g.add(CYL(.15,.36,.17,12),brass,{p:[x,2.02,z-side*.95]});
      if(side<0&&i%2===0){
        const gear=objMesh('gearM',i);
        gear.scale.setScalar(2.7+hash(i,81,8)*1.35);
        gear.position.set(x+3.2,3.1+hash(i,82,8)*2.4,z+1.12);
        group.add(gear);
      }
    }
  }
  for(let x=-57;x<=57;x+=6){
    g.add(BOX(.045,.014,36),'#45464c',{p:[x,.075,0]});
  }
  for(let z=-18;z<=18;z+=6){
    g.add(BOX(122,.014,.045),'#45464c',{p:[0,.075,z]});
    for(let x=-57;x<=57;x+=6){
      g.add(CYL(.062,.062,.027,6),'#8c7661',{p:[x+.18,.079,z+.18]});
      g.add(CYL(.062,.062,.027,6),'#8c7661',{p:[x-.18,.079,z-.18]});
    }
  }
  const ring=new THREE.Mesh(new THREE.RingGeometry(3.04,3.24,48),new THREE.MeshBasicMaterial({color:brass,side:THREE.DoubleSide}));
  ring.rotation.x=-Math.PI/2;
  ring.position.y=.105;
  group.add(ring);
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    g.add(BOX(.52,.017,.63),brass,{p:[Math.sin(angle)*3.33,.105,Math.cos(angle)*3.33],r:[0,angle,0]});
  }
  group.add(vmesh(g.build()));
  return group;
}
function shallowSeaScenery(){
  const g=new Geo(),rock=new THREE.IcosahedronGeometry(1,1),bulb=SPH(1,8,6);
  const colors=['#f4cf64','#f5aa70','#f08fad','#9ed8a5','#77c6e8','#c49cdf'];
  for(const side of [-1,1]){
    for(let i=0;i<17;i++){
      const x=-46+i*5.75,z=side*(FW-1.2-hash(i,91,side+1)*2.0);
      const type=(i+(side>0?2:0))%colors.length,color=colors[type];
      g.add(rock,'#849da2',{p:[x,.12,z],s:[.45,.23,.42]});
      for(let j=0;j<6;j++){
        const angle=j*2.4,h=.45+hash(i,j,94)*.65,dx=Math.cos(angle)*.45,dz=Math.sin(angle)*.36;
        if(type===3){
          g.add(bulb,color,{p:[x+dx*.48,.36+j*.085,z+dz*.48],s:[.39-j*.032,.055,.27-j*.018]});
        }else if(type===4){
          g.add(bulb,color,{p:[x+dx,.39+h*.26,z+dz],s:[.13,.19+h*.16,.13]});
        }else{
          const end=new THREE.Vector3(x+dx,h,z+dz);
          const path=new THREE.CatmullRomCurve3([new THREE.Vector3(x,.21,z),new THREE.Vector3(x+dx*.56,h*.66,z+dz*.49),end]);
          const radius=type===1?.037:.067;
          g.add(new THREE.TubeGeometry(path,5,radius,6,false),color);
          g.add(bulb,color,{p:[end.x,end.y,end.z],s:[radius,radius,radius]});
        }
      }
    }
  }
  const archZ=-FW-5;
  for(const x of [-3.1,3.1]){
    for(let j=0;j<3;j++)g.add(BOX(1.15,.98,1.35),'#819c9d',{p:[x,j+.4,archZ],j:.055});
  }
  for(let j=0;j<=9;j++){
    const angle=j*Math.PI/9;
    g.add(BOX(1.05,.94,1.34),'#8aa4a2',{p:[Math.cos(angle)*3.1,3+Math.sin(angle)*3.1,archZ],r:[0,0,angle],j:.055});
  }
  return vmesh(g.build());
}
function kelpMeadowScenery(){
  const group=new THREE.Group(), rocks=new Geo(), blades=[];
  const pebble=new THREE.IcosahedronGeometry(1,1);
  function blade(x,z,height,width,angle,bend){
    const dx=Math.cos(angle),dz=Math.sin(angle),start=blades.length;
    for(let j=0;j<6;j++){
      const t=j/5,lean=bend*t*t,widthAt=width*(.23+.77*Math.sin(t*Math.PI))*(1-.99*t);
      for(const side of [-1,1]){
        blades.push(x+dx*lean-dz*widthAt*side,height*t,z+dz*lean+dx*widthAt*side);
      }
    }
    return start/3;
  }
  const indices=[];
  function addBlade(x,z,h,w,angle,bend){
    const start=blade(x,z,h,w,angle,bend);
    for(let j=0;j<5;j++){
      const k=start+j*2;
      indices.push(k,k+2,k+1,k+1,k+2,k+3);
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<20;i++){
      const x=-46+i*4.85,z=side*(FW-1.35-hash(i,99,side+1)*2.4);
      if(i%3===0){
        rocks.add(pebble,'#456c60',{p:[x,.29,z],s:[.91,.58,.7]});
        rocks.add(pebble,'#6a8850',{p:[x,.64,z],s:[.71,.24,.52]});
      }
      for(let j=0;j<3;j++)addBlade(x+j*.34,z,2.8+hash(i,j,97)*2.6,.17,j*2.4,.55+j*.27);
      for(let j=0;j<11;j++){
        const angle=j*2.4,spread=.28+(j%4)*.29;
        addBlade(x+Math.cos(angle)*spread,z+Math.sin(angle)*spread-.30*side,.19+hash(j,i,98)*.42,.055,angle,.14+spread*.15);
      }
      if(i%4===1){
        for(let j=0;j<5;j++)addBlade(x+j*.16,z-side*3.1,.16+hash(i,j,96)*.19,.038,j*2.4,.14);
      }
    }
  }
  const foliage=new THREE.BufferGeometry();
  foliage.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));
  foliage.setIndex(indices);
  foliage.computeVertexNormals();
  group.add(vmesh(rocks.build()),new THREE.Mesh(foliage,new THREE.MeshStandardMaterial({color:'#5f9250',side:THREE.DoubleSide,roughness:.87})));
  return group;
}
function sunkenVillageScenery(){
  const g=new Geo(), rock=new THREE.IcosahedronGeometry(1,1);
  const stone='#718c8f',roof='#496b80',moss='#68885d';
  const houses=[[-38,-20],[-23,-20],[-8,-22],[11,-25],[31,-21],[43,21],[-33,21]];
  houses.forEach(([x,z],i)=>{
    const front=z<0?1:-1,face=z+front*2.25;
    g.add(BOX(6.1,3.6,4.5),stone,{p:[x,1.8,z],j:.13});
    for(let row=0;row<6;row++){
      for(let col=0;col<7;col++){
        const dx=(col-3)*.85+(row%2?.19:0);
        const clipped=(i+row*2+col*3)%17===0;
        g.add(BOX(clipped?.58:.79,.52,.20),shade(stone,(row+col)%3*6-6),
          {p:[x+dx,.34+row*.54,face],r:[0,0,clipped?.15:0],j:.044});
      }
    }
    for(let tile=0;tile<9;tile++){
      const tx=x+(tile-4)*.74;
      for(const slope of [-1,1]){
        for(let row=0;row<3;row++){
          const chipped=(i*3+tile+row*5+slope)%13===0;
          g.add(BOX(.72,.24,chipped?.58:.96),shade(roof,(tile+row)%3*6-6),
            {p:[tx,4.63-row*.40,z+slope*(.4+row*.79)],r:[slope*.46,0,chipped?.12:0],j:.05});
        }
      }
    }
    g.add(BOX(1.08,1.62,.12),'#355862',{p:[x,.92,face+front*.17]});
    for(const side of [-1,1]){
      const wx=x+side*1.63,wz=face+front*.17;
      g.add(BOX(.86,1.16,.13),'#536565',{p:[wx,2,wz]});
      g.add(BOX(.66,.92,.14),'#ffd28e',{p:[wx,2,wz+front*.075]});
      g.add(BOX(.07,.96,.035),'#927958',{p:[wx,2,wz+front*.16]});
    }
    const rz=face+front*.18;
    const crack=[[-2.63,2.12],[-2.44,1.95],[-2.56,1.77],[-2.41,1.56]];
    for(let k=1;k<crack.length;k++){
      const [ax,ay]=crack[k-1],[bx,by]=crack[k];
      g.add(BOX(.039,Math.hypot(bx-ax,by-ay)+.01,.036),'#354f54',
        {p:[x+(ax+bx)*.5,(ay+by)*.5,rz],r:[0,0,Math.atan2(ax-bx,by-ay)]});
    }
    for(let j=0;j<3;j++)g.add(BOX(2.28+j*.35,.18,.56),stone,{p:[x,.48-j*.15,face+front*(.39+j*.43)],j:.065});
  });
  for(const side of [-1,1]){
    for(let i=0;i<33;i++){
      const x=-49+i*3.04,z=side*(FW+1.7),broken=i%5===0;
      g.add(BOX(broken?1.86:2.92,.46,.75),i%4===0?moss:stone,
        {p:[x,.22,z],r:[0,0,broken?.16:0],j:.11});
      if(broken){
        for(let j=0;j<3;j++)g.add(rock,shade(stone,j*5-6),
          {p:[x+j*.31-.36,.12,z-side*(1.1+j*.48)],s:[.23+j*.07,.16+j*.035,.24],r:[0,j*2.4,0]});
      }
    }
  }
  for(let row=0;row<12;row++){
    for(let col=0;col<44;col++){
      const x=-FL+1.1+col*2.6+(row%2?1.25:0),z=-FW+1.05+row*2.54;
      g.add(BOX(2.44,.08,2.37),shade(stone,hash(col,row,25)*22-15),
        {p:[x,.052,z],r:[0,(hash(col,row,26)-.5)*.065,0],j:.045});
    }
  }
  const mesh=vmesh(g.build());
  mesh.castShadow=false;
  return mesh;
}
function deepSeaSpringScenery(){
  const group=new THREE.Group(),g=new Geo();
  const rock=new THREE.IcosahedronGeometry(1,1),springZ=-FW-1.35;
  function ring(radius,width,color,y){
    const mesh=new THREE.Mesh(new THREE.RingGeometry(radius-width,radius,48),
      new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
    mesh.rotation.x=-Math.PI/2;
    mesh.position.set(0,y,springZ);
    group.add(mesh);
  }
  ring(3.8,3.8,'#15637d',.078);
  ring(3.2,.13,'#389bb0',.092);
  ring(2.48,.10,'#39bec7',.1);
  ring(1.64,.1,'#6ee2db',.11);
  for(let i=0;i<16;i++){
    const theta=i*Math.PI/8;
    g.add(rock,i%2?'#2c476d':'#344b72',
      {p:[Math.cos(theta)*3.91,.29,Math.sin(theta)*2.95+springZ],s:[.65,.38,.58]});
    const bubble=SPH(.04+hash(i,82,9)*.12,8,6);
    g.add(bubble,i%2?'#81d9dd':'#529fac',{p:[Math.sin(i*2.4)*.62,.26+i*.32,springZ+Math.cos(i*2.4)*.44]});
  }
  for(const side of [-1,1]){
    for(let i=0;i<20;i++){
      const x=-49+i*5.12,z=side*(FW+.5+hash(i,83,9)*1.9);
      const height=1.15+hash(i,84,9)*2.7;
      g.add(rock,i%2?'#262f57':'#394064',{p:[x,height*.13,z],s:[3.15,height,1.8]});
      for(let j=0;j<5;j++){
        const sway=(j-2)*.23, h=.35+hash(i,j,85)*1.22;
        const rootX=x+(j-2)*.21,rootZ=z-side*(1.44+.16*(j%2));
        const path=new THREE.CatmullRomCurve3([
          new THREE.Vector3(rootX,.1,rootZ),
          new THREE.Vector3(rootX+sway*.22,h*.47,rootZ-side*.13),
          new THREE.Vector3(rootX+sway,h,rootZ-side*.27)
        ]);
        g.add(new THREE.TubeGeometry(path,7,.045,6,false),j%2?'#248c9c':'#286b8c');
        g.add(SPH(.055,7,5),'#63d6d4',{p:[rootX+sway,h,rootZ-side*.27]});
      }
    }
  }
  const mesh=vmesh(g.build());
  mesh.castShadow=false;
  group.add(mesh);
  return group;
}
function buildIsland(){const A=hPlace(),sc=HT.scene,sst=hStage(),SW=!!(A.under&&sst<=3),SY=SW?-14:0;HT.swim=SW;(HT.swimX||[]).forEach(m=>sc.remove(m));HT.swimX=[];[HT.island,HT.grass,HT.sea,HT.horizon].forEach(m=>m&&sc.remove(m));HT.deco.forEach(m=>sc.remove(m));HT.deco=[];HT.mons.forEach(o=>sc.remove(o.m));HT.mons=[];HT.gates.forEach(g=>sc.remove(g.m));HT.gates=[];HT.sea=null;HT.horizon=null;
  HT.skyMix=A.sky;HT.skyK='';
  /* 긴 땅: 윗면(장소 색) + 두꺼운 흙 옆면 */
  {const tc=SW?['','#c8b888','#3f7a58','#55606e'][sst]:A.top,g=new Geo(),dark=shade(tc,-20),lite=shade(tc,14),top=new THREE.PlaneGeometry(FL*2+8,FW*2+6,60,16);top.rotateX(-Math.PI/2);
    g.add(top,(x,y,z)=>{
      const n=vnoise(x*.1+A.kind*5,0,z*.1);
      if(A.id==='field'){
        const pathZ=1.6*Math.sin(x*.09)+.5*Math.sin(x*.21);
        const worn=Math.max(0,1-Math.abs(z-pathZ)/(2.2+n));
        if(worn>.60)return n>.51?'#b9ad67':'#aba75d';
        if(worn>.24)return n>.55?'#a9aa60':'#a4aa58';
      }
      if(A.id==='desert'){
        const pathZ=2.55*Math.sin(x*.075)+.6*Math.sin(x*.16);
        if(Math.abs(z-pathZ)<1.8+n*.80)return n>.67?'#dcb078':'#d4a16b';
        const ripple=Math.sin(z*1.43+x*.29+2.1*n);
        return ripple>.58?'#ecc28a':ripple<-.68?'#dfa66d':tc;
      }
      if(A.id==='ice'){
        const pathZ=2.0*Math.sin(x*.087)+.47*Math.sin(x*.20);
        if(Math.abs(z-pathZ)<1.1+n*.58)return n>.50?'#d7e1f4':'#cbd9ee';
        return n>.58?'#f2f0fa':n<.35?'#d9e2f3':tc;
      }
      if(A.under&&sst===4)return n<.34?'#283459':n>.66?'#3f4f7d':'#344269';
      if(SW&&sst===2){
        const wave=Math.sin(x*.63+Math.sin(z*.81))*Math.sin(z*1.12+Math.sin(x*.51));
        return wave>.70?'#8d9e68':n<.36?'#5a765a':'#718758';
      }
      if(SW&&sst===1){
        const wave=Math.sin(x*.74+Math.sin(z*.92))*Math.sin(z*1.31+Math.sin(x*.59));
        return wave>.69?'#efdcaa':n<.34?'#cdbb98':'#e1cca4';
      }
      if(A.id==='mech')return n<.35?'#55545b':n>.65?'#6d6565':'#615e63';
      if(A.id==='cloud')return n>.53?'#e4e3fa':'#dcdcf5';
      if(A.id==='crys')return n<.32?'#694979':n>.65?'#8d65a0':'#795789';
      if(A.id==='volc')return n<.32?'#4b393b':n>.66?'#704e48':'#5d4544';
      if(A.id==='mush'){
        const pathZ=2.1*Math.sin(x*.08)+.65*Math.sin(x*.18);
        if(Math.abs(z-pathZ)<1.25+n*.6)return n>.5?'#bd966c':'#b38b62';
        return n<.32?'#8f7850':n>.68?'#9a8c56':tc;
      }
      return n<.35?dark:n>.68?lite:tc;
    },{j:.06});g.add(BOX(FL*2+8,8,FW*2+6),(x,y,z)=>y>3.2?'#9a6a40':vnoise(x*.3,y*.3,z*.3)<.45?'#6a5a5a':'#7a5a40',{p:[0,-4.3,0],j:.08});
    HT.island=vmesh(g.build());HT.island.castShadow=false;HT.island.position.y=SY;sc.add(HT.island);}
  if(A.sea){const w=new THREE.Mesh(new THREE.PlaneGeometry(FL*2+8,40),new THREE.MeshStandardMaterial({color:A.id==='beach'?0x39b6bd:0x3aa0e0,roughness:.2,transparent:true,opacity:.9}));w.rotation.x=-Math.PI/2;w.position.set(0,.08,-FW-23);sc.add(w);HT.sea=w;}
  if(A.id==='desert'){HT.horizon=desertHorizonMesh();sc.add(HT.horizon);}
  if(A.id==='beach'){HT.horizon=coralShoreMesh();sc.add(HT.horizon);}
  if(A.id==='ice'){HT.horizon=glacierHorizonMesh();sc.add(HT.horizon);}
  if(A.id==='mush'){HT.horizon=mushroomHorizonMesh();sc.add(HT.horizon);}
  if(A.id==='volc'){HT.horizon=volcanoHorizonMesh();sc.add(HT.horizon);}
  if(A.id==='crys'){HT.horizon=crystalCaveMesh();sc.add(HT.horizon);}
  if(A.id==='cloud'){HT.horizon=cloudIslandScenery();sc.add(HT.horizon);}
  if(A.id==='mech'){HT.horizon=clockworkFactoryScenery();sc.add(HT.horizon);}
  if(SW&&sst===1){HT.horizon=shallowSeaScenery();HT.horizon.position.y=SY;sc.add(HT.horizon);}
  if(SW&&sst===2){HT.horizon=kelpMeadowScenery();HT.horizon.position.y=SY;sc.add(HT.horizon);}
  if(SW&&sst===3){HT.horizon=sunkenVillageScenery();HT.horizon.position.y=SY;sc.add(HT.horizon);}
  if(A.under&&sst===4){HT.horizon=deepSeaSpringScenery();sc.add(HT.horizon);}
  /* 가장자리 장식 (가운데는 비워 둠) */
  for(let i=0;i<34;i++){const t=A.deco[i%A.deco.length],side=i%2?1:-1,x=-FL+4+hash(i,1,A.kind)*(FL*2-8),z=side*(FW-1.5-hash(i,2,A.kind)*3.5);if(A.id==='cloud'||(A.under&&sst===4)||(A.sea&&side<0&&t==='palmH'))continue;const desertTall=A.id==='desert'&&[0,3,4,7].includes(i);
    const m=A.id==='desert'?desertEdgeMesh(t,i,desertTall):A.id==='ice'?glacierEdgeMesh(t,i):A.id==='mush'?mushroomEdgeMesh(t,i,[0,5,12,19,28].includes(i)):A.id==='crys'?crystalCaveEdgeMesh(t,i):objMesh(t,i);m.userData.t=t;const tallX=[-.63,-.52,.32,.65][[0,3,4,7].indexOf(i)];
    m.position.set(desertTall?tallX*FL:x,0,desertTall?side*(FW-1.65):z);
    if(desertTall)m.scale.setScalar(.88+hash(i,8,1)*.22);
    m.rotation.y=hash(i,3,1)*6.28;if(t==='tree'||(t==='pine'&&A.id!=='ice'))m.scale.setScalar(.75);if(t==='cloud')m.scale.setScalar(.28),m.position.y=1.2;if(A.id==='field')dressFieldEdge(m,t,i);if(SW){m.position.y+=SY;m.scale.multiplyScalar(1.5);}sc.add(m);HT.deco.push(m);}
  {const N=220,gm=new THREE.InstancedMesh(model('grass',A.kind).clone(),WMAT.grass,N),mtx=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0);
    for(let i=0;i<N;i++){q.setFromAxisAngle(Y,hash(i,20,1)*6.28);mtx.compose(new THREE.Vector3((hash(i,21,A.kind)-.5)*(FL*2),0,((A.id==='beach'||A.id==='ice'||A.id==='mush'||A.id==='crys')?(i%2?1:-1)*(FW-1.25-hash(i,22,A.kind)*3):(hash(i,22,A.kind)-.5)*(FW*2-2))),q,new THREE.Vector3(.8,(A.id==='field'?.54:1)*(.6+hash(i,23,1)*.5),.8));gm.setMatrixAt(i,mtx);}
    const gc=new THREE.Color(A.gc||A.top);for(let i=0;i<N;i++)gm.setColorAt(i,gc.clone().multiplyScalar(1.4+hash(i,24,1)*.4));gm.receiveShadow=true;gm.frustumCulled=false;if(A.id==='cloud'||A.id==='mech'||(A.under&&sst===4))gm.count=0;else if(A.sparse)gm.count=A.sparse;gm.position.y=SY;sc.add(gm);HT.grass=gm;}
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
// Approved transparent sprites, embedded so the split HTML build needs no external image hosting.
// 잠긴섬: 승인된 디자인의 입체 메시. +Z가 앞.
const SUNK_KING_HEIGHT=3.4*2.8/2.8;
function buildSunkMonster(key){
  const group=new THREE.Group();
  const sphere=new THREE.SphereGeometry(1,16,12);
  const stone=new THREE.IcosahedronGeometry(1,1);
  const box=new THREE.BoxGeometry(2,2,2);
  const ring=new THREE.TorusGeometry(1,.21,8,20);
  const mats=new Map();
  const part=(geo,c,x,y,z,w,h,d,a=0,light=0)=>{
    const id=c+light;
    if(!mats.has(id))mats.set(id,new THREE.MeshStandardMaterial({color:c,roughness:.82,emissive:light?c:0,emissiveIntensity:light}));
    const m=new THREE.Mesh(geo,mats.get(id));
    m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=a;group.add(m);return m;
  };
  const oval=(...p)=>part(sphere,...p);
  const rock=(...p)=>part(stone,...p);
  const block=(...p)=>part(box,...p);
  const loop=(...p)=>part(ring,...p);
  const curve=(c,r,points)=>part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
    points.map(p=>new THREE.Vector3(...p))),16,r,8,false),c,0,0,0,1,1,1);
  const cream='#f0cda1', gold='#dca652', moss='#889841', plum='#543342',
    teal='#629b8b', pink='#e59191', purple='#765091';
  const eye=(x,y,z,w,h,iris=plum,shiny=true)=>{
    oval(iris,x,y,z,w,h,.027);
    oval('#30212c',x,y,z+.024,w*.54,h*.8,.013);
    if(shiny)oval('#ffeed6',x-.012,y+.025,z+.036,w*.25,h*.23,.008);
  };
  const flipper=(c,x,y,z,w,h,d,a)=>oval(c,x,y,z,w,h,d,a);
  const shell=(c,x,y,z,s)=>{
    for(let i=-2;i<=2;i++)oval(c,x+i*s*.23,y+(.25-Math.abs(i)*.073)*s,z,s*.14,s*.42,s*.11,-i*.34);
  };
  const seaweed=(x,y,z,s)=>{
    curve(moss,s*.18,[[x,y,z],[x+s*.3,y-s*.30,z+s*.1],[x-s*.11,y-s*.65,z+s*.23],[x+s*.1,y-s,z+s*.28]]);
  };
  const waves=(c,x,y,z,s,sign=1)=>{
    curve(c,s*.07,[[x,y,z],[x+sign*s*.30,y+s*.20,z],[x+sign*s*.53,y+s*.18,z],
      [x+sign*s*.57,y-s*.03,z],[x+sign*s*.46,y-s*.08,z]]);
  };
  if(key==='mfish'||key==='mangler'){
    const angler=key==='mangler', skin=angler?purple:'#df8555', fin=angler?'#e9b766':'#f2ab6d';
    oval(skin,0,.90,0,.60,.60,.64);
    oval(cream,0,.67,.34,.525,.312,.356);
    for(const side of [-1,1]){
      eye(side*.222,1.015,.552,angler?.115:.079,.105,angler?'#d89143':plum);
      oval(skin,side*.216,1.112,.557,.141,.033,.042,side*.40);
      flipper(fin,side*(angler?.56:.48),.68,angler?-.10:.31,angler?.16:.23,.113,.221,side*.49);
      oval(gold,side*.405,1.02,.423,.071,.070,.032);
      for(const [y,z] of [[1.16,.15],[1.24,-.05],[.98,-.33]])oval(gold,side*.50,y,z,.040,.045,.029);
    }
    for(let i=-1;i<=1;i++){
      oval(fin,i*.12,1.44-Math.abs(i)*.06,-.104,.105,.225,.182,-i*.26);
      oval(fin,0,.91+i*.178,-.69,.094,.176,.324);
    }
    if(angler){
      for(const x of [-.23,-.10,.10,.23])part(new THREE.ConeGeometry(.046,.11,8),cream,x,.853,.638,1,1,1);
      curve(purple,.066,[[0,1.35,.023],[0,1.84,0],[0,2.04,.37],[0,1.85,.81]]);
      oval('#ffd879',0,1.63,.83,.15,.15,.15,0,.48);
      for(const y of [1.49,1.77])oval(gold,0,y,.83,.139,.045,.139);
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5,x=Math.sin(a),z=Math.cos(a);
        curve(teal,.017,[[x*.101,1.76,.83+z*.101],[x*.153,1.63,.83+z*.153],[x*.098,1.50,.83+z*.098]]);
      }
    }else{
      loop('#f4a263',0,.945,.655,.071,.071,.071);
      oval('#6c3a30',0,.945,.657,.047,.048,.021);
      oval('#d5deed',.08,.99,.83,.046,.046,.046);
      oval('#e2e6f4',.13,1.08,.97,.071,.071,.071);
    }
    return group;
  }
  if(key==='mturtle'){
    oval(cream,0,.51,-.072,.577,.23,.66);
    oval('#846853',0,.803,-.112,.63,.46,.70);
    for(const side of [-1,1]){
      for(const z of [-.48,-.09,.28])rock('#b39279',side*.368,.934-Math.abs(z)*.184,z,.262,.23,.255);
      for(const z of [-.40,.29]){
        flipper('#8b9b66',side*.55,.42,z,.285,.096,.182,side*.46);
        for(let i=0;i<3;i++)oval('#bacc80',side*(.54+i*.058),.487+i*.018,z+i*.02,.034,.022,.038);
      }
      oval(moss,side*.455,.98,.074,.239,.072,.18);
      seaweed(side*.49,.96,.20,.35);
      eye(side*.13,.636,.673,.067,.047);
      oval('#514332',side*.13,.683,.683,.087,.017,.023,side*.16);
    }
    oval('#a4af70',0,.63,.48,.26,.208,.217);
    oval(moss,0,1.242,-.14,.27,.067,.24);
    for(const side of [-1,1])oval('#afbe62',side*.076,1.419,-.15,.095,.056,.051,side*.56);
    for(const x of [-.119,0,.121])loop(cream,x,1.282,-.31,.052,.052,.052).rotation.x=Math.PI/2;
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;oval('#efb37d',.30+Math.sin(a)*.053,1.014+Math.cos(a)*.053,.345,.035,.064,.025,-a);}
    curve(plum,.009,[[-.049,.573,.691],[0,.588,.703],[.047,.571,.683]]);
    return group;
  }
  if(key==='meel'){
    const path=[[0,1.78,.34],[-.31,1.54,.10],[-.26,1.19,.02],[.23,.97,.113],
      [.31,.73,.05],[-.22,.46,-.15],[-.20,.21,-.26],[.37,.22,-.40]];
    curve('#588474',.168,path);
    curve(cream,.071,path.map(([x,y,z])=>[x,y-.06,z+.115]));
    oval('#759b79',0,1.75,.37,.282,.162,.218);
    oval(cream,0,1.701,.475,.233,.108,.158);
    for(const side of [-1,1]){
      eye(side*.12,1.77,.545,.073,.047);
      for(let i=0;i<3;i++)oval(cream,side*(.185+.052*i),1.717+i*.055,.37,.118,.039,.053,side*.27);
      curve(moss,.028,[[side*.095,1.83,.29],[side*.123,2,.17],[side*.15,2.10,.12]]);
    }
    path.slice(1).forEach(([x,y,z],i)=>{
      const side=i%2===0?-1:1;
      curve(moss,.061,[[x,y+.061,z],[x+side*.20,y+.125,z-.06],[x+side*.35,y+.071,z-.105],[x+side*.38,y-.02,z-.18]]);
      oval('#c9eeae',x,y+.042,z+.153,.025,.026,.017,0,.35);
    });
    for(let i=0;i<4;i++)oval(moss,.39+i*.032,.23+i*.047,-.47-i*.046,.13,.043,.17,.29);
    return group;
  }
  if(key==='mscare'){
    const straw='#cd995c', rope='#a87541', cloth='#4c7073';
    oval(straw,0,1.28,0,.288,.265,.25);
    part(new THREE.CylinderGeometry(.12,.54,.24,24),straw,0,1.55,0,1,1,1);
    part(new THREE.CylinderGeometry(.205,.394,.56,24),cloth,0,.833,-.022,1,1,1);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,m=block('#d6a46c',Math.cos(a)*.305,1.53,Math.sin(a)*.305,.252,.022,.049,-Math.cos(a)*.26);
      m.rotation.y=-a;
      const hem=block(cloth,Math.cos(a)*.367,.528-(i%3)*.031,Math.sin(a)*.35,.051,.101,.037);
      hem.rotation.y=-a;
    }
    for(const side of [-1,1]){
      block(straw,side*.403,1,0,.286,.073,.093,side*.075);
      loop(rope,side*.554,1,.014,.088,.088,.078).rotation.y=Math.PI/2;
      block(straw,side*.134,.342,.019,.087,.262,.10,side*.093);
      oval(straw,side*.16,.128,.04,.118,.128,.13);
      loop(rope,side*.146,.252,.024,.097,.097,.065).rotation.x=Math.PI/2;
      eye(side*.113,1.28,.233,.052,.076,'#f7d4a3',false);
      block(rope,side*.105,1.37,.232,.106,.022,.027,side*.36);
    }
    loop(rope,0,1.081,0,.215,.215,.094).rotation.x=Math.PI/2;
    loop(rope,0,.579,.021,.267,.267,.083).rotation.x=Math.PI/2;
    shell(pink,.169,1.594,.325,.16);
    shell(pink,0,.936,.251,.111);shell(pink,0,.80,.295,.098);
    seaweed(-.399,1.52,.194,.26);seaweed(-.33,.974,.129,.27);
    waves('#94b9ac',-.245,.715,.289,.30);
    return group;
  }
  if(key==='mcrab'){
    const clay='#ca885c', skin='#d77c5f';
    const profile=[[0,-.37],[.42,-.35],[.52,-.18],[.56,.03],[.52,.245],[.39,.40],[.286,.50],
      [.27,.59],[.217,.59],[.214,.48],[.335,.35],[.452,.20],[.488,-.06],[.445,-.18],[0,-.21]];
    const pot=part(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),28),clay,0,.90,-.13,1,1,1,.15);
    pot.rotation.x=-.17;
    loop(cream,-.084,1.474,-.205,.25,.25,.16).rotation.x=1.4;
    oval(skin,0,.52,.237,.386,.238,.283);
    oval('#f3bc90',0,.459,.362,.255,.124,.149);
    curve(plum,.008,[[-.023,.443,.51],[0,.455,.519],[.023,.444,.51]]);
    for(const side of [-1,1]){
      eye(side*.122,.55,.504,.038,.051);
      oval(plum,side*.125,.597,.499,.058,.013,.018,side*.30);
      for(const z of [-.26,-.06,.14])flipper(skin,side*.438,.278,z,.101,.186,.132,-side*.47);
      oval(skin,side*.363,.332,.433,.205,.168,.202,side*.24);
      curve('#e39268',.077,[[side*.45,.3,.476],[side*.428,.226,.61],[side*.295,.209,.672]]);
      waves(cream,side*.323,.303,.61,.14,side);
    }
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      const x=Math.cos(a),z=Math.sin(a);
      oval(teal,x*.50,.897+.046*Math.sin(2*a),z*.50-.13,.137,.057,.091,.22*Math.cos(a)).rotation.y=-a;
      oval(teal,x*.254-.077,1.381,z*.254-.199,.046,.061+.015*(i%3),.045);
    }
    curve('#80513e',.014,[[.318,1.174,.241],[.252,1.078,.323],[.287,1.003,.343],[.211,.873,.388]]);
    for(let i=0;i<3;i++){
      const x=-.45+i*.052;
      curve(pink,.027,[[x,.786,.21],[x-.05,.927+i*.035,.24],[x-.102,.968+i*.065,.236]]);
      loop(cream,x,.76+i*.024,.294,.044,.044,.037);
    }
    seaweed(-.43,.79,.22,.30);
    return group;
  }
  if(key==='mbell'){
    const lilac='#b18cde', pale='#d9c5f3', stoneColor='#a882b7';
    oval(lilac,0,1.18,0,.557,.375,.452);
    oval(pale,0,1.022,.197,.428,.244,.265);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,x=Math.cos(a),z=Math.sin(a);
      oval(pale,x*.46,1.071,z*.375,.176,.126,.161);
      if(i%2===0)oval('#f0d498',x*.413,1.34,z*.329,.035,.059,.023).rotation.y=-a;
    }
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7,x=Math.cos(a),z=Math.sin(a);
      curve(i%2?lilac:pale,.063,[[x*.29,.982,z*.25],[x*.32,.695,z*.33],
        [x*.47,.492,z*.42],[x*.49,.309,z*.35],[x*.393,.281,z*.31]]);
    }
    for(const side of [-1,1]){
      eye(side*.128,1.047,.461,.074,.043,plum);
      oval(plum,side*.132,1.077,.461,.102,.014,.025,side*.21);
      oval('#efbbd7',side*.216,.998,.456,.053,.022,.022);
      block(stoneColor,side*.18,1.699,-.031,.043,.182,.061);
      shell('#f2cddc',side*.193,1.521,.061,.096);
    }
    curve(stoneColor,.055,[[-.182,1.82,-.03],[-.131,1.91,-.03],[0,1.97,-.03],[.131,1.91,-.03],[.182,1.82,-.03]]);
    oval(gold,0,1.743,-.021,.097,.119,.096);
    oval(gold,0,1.659,-.021,.127,.038,.121);
    oval(gold,0,1.606,-.021,.033,.037,.029);
    oval(cream,0,2.03,-.031,.053,.061,.055);
    return group;
  }
  const wine='#963b56', coral='#bd5570';
  oval(wine,0,2.03,-.045,.91,.97,.78);
  oval(coral,0,1.52,.363,.694,.507,.482);
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4, x=Math.cos(a), z=Math.sin(a);
    const r=1.58+(i%2)*.20;
    const points=[[x*.36,1.39,z*.27],[x*.67,.96,z*.60],
      [x*r*.74,.56,z*r*.74],[x*r,.54+(i%2)*.30,z*r],
      [x*r*.98,.86+(i%2)*.30,z*r*.97],[x*r*.86,.97+(i%2)*.29,z*r*.84]];
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const tube=new THREE.TubeGeometry(path,24,.23,10,false);
    const pos=tube.attributes.position;
    for(let j=0;j<=24;j++){
      const t=j/24, center=path.getPointAt(t), taper=1.32-.94*t;
      for(let k=0;k<=10;k++){
        const n=j*11+k;
        pos.setXYZ(n,center.x+(pos.getX(n)-center.x)*taper,center.y+(pos.getY(n)-center.y)*taper,center.z+(pos.getZ(n)-center.z)*taper);
      }
    }
    tube.computeVertexNormals();
    part(tube,i%2?coral:wine,0,0,0,1,1,1);
    for(let j=0;j<7;j++){
      const t=.16+j*.10,p=path.getPointAt(t),k=.093-.043*t;
      loop(cream,p.x,p.y-.171*(1.23-.75*t),p.z,k,k,k*.68).rotation.x=Math.PI/2;
    }
    curve(gold,.023,[.23,.37,.51,.66].map(t=>{const p=path.getPointAt(t);return [p.x,p.y+.217*(1.32-.94*t),p.z];}));
  }
  for(const side of [-1,1]){
    oval(cream,side*.282,1.614,.768,.156,.083,.078);
    eye(side*.272,1.611,.84,.079,.078,'#bf8136',false);
    oval(coral,side*.283,1.70,.812,.217,.055,.099,side*.035);
    curve(gold,.037,[[side*.154,2.06,.741],[side*.391,2.22,.654],[side*.55,2.26,.552],
      [side*.573,2.39,.477],[side*.499,2.442,.49],[side*.447,2.393,.552]]);
    for(const [x,y,z,r] of [[.29,2.808,.374,.113],[.54,2.635,.391,.102],[.73,2.44,.291,.075]]){
      oval('#c66376',side*x,y,z,r,r*.6,.031);
    }
  }
  rock(gold,0,2.438,.688,.080,.105,.026);
  curve(gold,.026,[[0,2.415,.713],[0,2.25,.718],[0,2.039,.746]]);
  for(const side of [-1,1])curve(gold,.024,[[0,2.14,.743],[side*.083,2.223,.72],[side*.135,2.314,.708],[side*.106,2.359,.695]]);
  oval('#743e4c',0,1.463,.843,.068,.011,.012);
  const bounds=new THREE.Box3().setFromObject(group);
  const f=SUNK_KING_HEIGHT/(bounds.max.y-bounds.min.y);
  group.scale.setScalar(f);group.position.y=-bounds.min.y*f;
  const root=new THREE.Group();root.add(group);return root;
}
const sunkMonsterTemplates=new Map();
function sunkMonsterMesh(key){
  if(!sunkMonsterTemplates.has(key))sunkMonsterTemplates.set(key,buildSunkMonster(key));
  return sunkMonsterTemplates.get(key).clone();
}
/* 행성 세기: Lv.3 행성 ×1 · Lv.5 ×1.8 · Lv.8 ×3 · 잠긴섬 ×4 (체력·코인, 공격은 절반만큼) */
/* 강화 비용 (12-09 코인 밸런스): 코인이 단계의 제곱으로 늘어요 — 한 달 수입의 약 2/3가 강화에 들어가게 */
const swordCost=()=>({Fe:S.sword*2,Cu:Math.max(0,S.sword-1),coins:20*S.sword*S.sword}),pickCost=()=>({Fe:S.pick*2,coins:25*S.pick*S.pick});
const hPowK=A=>A.lv>=10?4:A.lv>=8?3:A.lv>=5?1.8:1;
// 눈꽃 빙하: +Z가 앞이며, 기존 사냥터 이동과 배율을 사용해요.
function glacierMonsterMesh(size){
  const group=new THREE.Group();
  const round=new THREE.SphereGeometry(1,20,14).translate(0,1,0);
  const facets=new THREE.IcosahedronGeometry(1,1).translate(0,1,0);
  const crystal=new THREE.CylinderGeometry(0,.48,1,5).translate(0,.5,0);
  const materials=new Map();
  const part=(geometry,color,x,y,z,w,h,d,tilt=0)=>{
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.76}));
    const mesh=new THREE.Mesh(geometry,materials.get(color));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=tilt;
    group.add(mesh);
  };
  const oval=(...args)=>part(round,...args);
  const ice=(...args)=>part(facets,...args);
  const shard=(...args)=>part(crystal,...args);
  const ivory='#f6effb', lavender='#c3b0e1', blue='#94cce8', plum='#673457';
  if(size==='snow'){
    oval(lavender,0,.06,0,.83,.57,.59);
    oval(ivory,0,.21,.18,.69,.47,.53);
    for(const x of [-1,1]){
      oval(ivory,x*.38,0,.32,.23,.14,.27);
      oval(lavender,x*.63,.27,0,.28,.28,.43);
      oval(ivory,x*.28,1.02,-.05,.33,.29,.33);
      oval('#ecdff5',x*.49,.1,-.31,.32,.3,.36);
      oval(plum,x*.26,.55,.686,.109,.108,.036);
      oval('#fff6fb',x*.26-.028,.673,.715,.027,.027,.013);
      oval('#f3b6be',x*.40,.43,.646,.116,.042,.028);
      ice(blue,x*.20,.82,.608,.106,.092,.043,x*.32);
    }
    oval('#843858',0,.44,.699,.15,.087,.035);
    oval('#ec919c',0,.451,.728,.087,.027,.013);
    return group;
  }
  if(size==='turtle'){
    const skin='#8188c5';
    oval('#ead4b9',0,.21,0,.66,.25,.70);
    oval(lavender,0,.43,-.10,.73,.20,.80);
    ice('#79a9ce',0,.53,-.13,.69,.55,.75);
    ice('#c0e6fa',0,1.16,-.17,.35,.23,.36);
    for(const x of [-1,1]){
      for(const z of [-.48,.18]){
        ice(blue,x*.42,.79,z,.30,.30,.36);
        oval(skin,x*.50,0,z,.24,.29,.25);
        for(const offset of [-.10,0,.10])oval('#fff0da',x*.50+offset,.005,z+.19,.053,.06,.065);
      }
      oval(plum,x*.19,.59,.936,.097,.115,.05);
      oval('#fff8fb',x*.19-.023,.726,.98,.023,.023,.015);
      shard('#aeddf6',x*.19,.85,-.71,.24,.32,.35,-x*.32);
    }
    // 얼굴 레이어가 눈과 눈송이 뒤에 오도록 배치해요.
    oval(skin,0,.38,.59,.405,.333,.39);
    oval('#514561',0,.492,.942,.115,.027,.029);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      oval('#f6f7ff',-Math.sin(a)*.035,.88+Math.cos(a)*.035,.898,.012,.062,.017,a);
    }
    shard('#c6eafa',0,1.01,-.76,.28,.50,.38);
    return group;
  }
  const stone='#aaa0cb', shadow='#8e86b3', glacier='#9bc8e7';
  ice(stone,0,.47,0,.44,.48,.26);
  ice(stone,0,1.28,.065,.27,.28,.25);
  ice('#e8dff4',0,1.23,.252,.18,.16,.10);
  oval(ivory,0,1.72,.045,.239,.10,.20);
  for(const x of [-1,1]){
    ice(shadow,x*.23,.10,0,.205,.37,.20);
    ice(stone,x*.23,0,.10,.22,.15,.29);
    oval(ivory,x*.23,.42,.03,.181,.07,.178);
    ice(shadow,x*.50,.55,0,.19,.39,.19,x*.12);
    ice(glacier,x*.58,.42,.031,.227,.25,.245,x*.12);
    ice(glacier,x*.46,1.24,-.03,.32,.258,.28,x*.24);
    oval(ivory,x*.45,1.60,-.025,.30,.106,.255);
    oval(plum,x*.105,1.528,.286,.051,.048,.033);
    oval('#f6ebfb',x*.105,1.637,.293,.092,.035,.043,x*.18);
  }
  return group;
}

const glacierMonsterTemplates=new Map();
function makeGlacierMonster(size){
  if(!glacierMonsterTemplates.has(size))glacierMonsterTemplates.set(size,glacierMonsterMesh(size));
  return glacierMonsterTemplates.get(size).clone();
}
// 버섯숲: 모델의 앞은 +Z, 원점은 발바닥 높이.
function mushroomMonsterMesh(size){
  const group=new THREE.Group();
  const sphere=new THREE.SphereGeometry(1,20,14);
  const bark=new THREE.IcosahedronGeometry(1,1);
  const materials=new Map();
  const part=(geo,color,x,y,z,w,h,d,tilt=0)=>{
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.83}));
    const m=new THREE.Mesh(geo,materials.get(color));
    m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=tilt;group.add(m);
  };
  const oval=(...args)=>part(sphere,...args);
  const cream='#efd39e', dark='#492a24', gill='#cf9c65';
  const cap=(x,y,z,w,h,d,color,tilt=0)=>{
    oval(gill,x,y-.025,z,w*.96,h*.38,d*.96,tilt);
    oval(color,x,y+h*.21,z,w,h*.75,d,tilt);
    for(const [sx,sz,r] of [[-.46,.36,.12],[.38,.47,.09],[-.22,-.48,.10],[.28,-.31,.14],[.04,.07,.075]]){
      const rise=.21+.75*Math.sqrt(1-sx*sx-sz*sz);
      oval(cream,x+sx*w,y+rise*h+sx*w*Math.sin(tilt),z+sz*d,w*r,.018,d*r,tilt);
    }
  };
  const eyes=(x,y,z,w)=>{
    for(const side of [-1,1]){
      oval(dark,x+side*w,y,z,.052,.061,.026);
      oval('#fff1da',x+side*w-.011,y+.022,z+.023,.014,.015,.008);
    }
    oval(dark,x,y-.085,z+.008,.07,.013,.018);
  };
  if(size==='spore'){
    oval('#d99b47',0,.45,0,.69,.42,.54);
    for(const side of [-1,1]){
      oval('#c48b43',side*.31,.10,.25,.18,.10,.22);
      oval('#ead09b',side*.52,.46,.31,.044,.22,.022,side*.45);
      oval('#e5bd79',side*.40,.40,-.37,.045,.23,.021,-side*.40);
    }
    cap(0,1.13,-.15,.60,.28,.49,'#b95636',.09);
    cap(-.42,.85,.07,.37,.18,.34,'#c76840',.2);
    cap(.41,.89,.11,.35,.18,.34,'#e08a4c',-.23);
    eyes(0,.51,.529,.185);
    return group;
  }
  if(size==='mole'){
    const fur='#8b503a';
    oval(fur,0,.46,-.10,.65,.43,.62);
    oval('#9e6448',0,.68,.33,.41,.34,.38);
    oval('#d5aa80',0,.55,.54,.285,.19,.25);
    cap(0,.92,.11,.63,.24,.54,'#8d4a34',.03);
    for(const side of [-1,1]){
      oval(fur,side*.45,.20,-.35,.20,.20,.30);
      oval('#9e654b',side*.48,.27,.39,.24,.27,.32);
      for(const offset of [-.13,0,.13])oval(cream,side*.48+offset,.13,.65,.065,.10,.15,offset*.62);
      oval(dark,side*.22,.70,.64,.049,.054,.031);
      oval('#fff1da',side*.22-.012,.718,.668,.013,.014,.008);
    }
    oval('#ca796b',0,.611,.775,.093,.068,.060);
    return group;
  }
  const wood='#8b5639', moss='#78804b';
  oval('#d8ae78',0,1.00,0,.44,.64,.34);
  for(const side of [-1,1]){
    part(bark,wood,side*.26,.31,.01,.24,.31,.28,side*.12);
    oval('#a36c47',side*.26,.13,.115,.24,.13,.275);
    part(bark,wood,side*.55,.97,0,.22,.37,.24,side*.24);
    oval('#9b613b',side*.62,.78,.095,.235,.22,.24);
    for(let i=0;i<3;i++){
      oval(moss,side*(.36+i*.097),1.28-i*.032,.04,.15,.085,.215);
      part(bark,'#ae7449',side*(.43+i*.08),1.02-i*.05,.181,.065,.19,.082,side*.25);
    }
  }
  eyes(0,1.32,.298,.14);
  cap(0,1.59,-.01,.81,.34,.67,'#a8432d',.03);
  // 작은 무광 금빛 왕관이 갓 꼭대기에 붙어 있어요.
  const gold='#c39853';
  const band=new THREE.CylinderGeometry(.085,.078,.049,16);
  const point=new THREE.ConeGeometry(.024,.048,8);
  part(band,gold,0,1.934,-.01,1,1,1);
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3;
    const x=Math.sin(angle)*.071,z=-.01+Math.cos(angle)*.071;
    part(point,gold,x,1.97,z,1,1,1);
    oval(gold,x,1.999,z,.012,.012,.012);
  }
  return group;
}
const mushroomMonsterTemplates=new Map();
function makeMushroomMonster(size){
  if(!mushroomMonsterTemplates.has(size))mushroomMonsterTemplates.set(size,mushroomMonsterMesh(size));
  return mushroomMonsterTemplates.get(size).clone();
}
// 불꽃 화산 몬스터: +Z 방향이 앞이며 발바닥을 y=0에 맞춰요.
function volcanoMonsterMesh(size){
  const group=new THREE.Group();
  const sphere=new THREE.SphereGeometry(1,18,12);
  const stone=new THREE.IcosahedronGeometry(1,1);
  const point=new THREE.ConeGeometry(1,2,6);
  const palette=new Map();
  const part=(geo,color,x,y,z,w,h,d,tilt=0,glow=0)=>{
    const key=color+glow;
    if(!palette.has(key))palette.set(key,new THREE.MeshStandardMaterial({
      color,roughness:.88,emissive:glow?color:0,emissiveIntensity:glow
    }));
    const mesh=new THREE.Mesh(geo,palette.get(key));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=tilt;
    group.add(mesh);
    return mesh;
  };
  const oval=(...args)=>part(sphere,...args);
  const rock=(...args)=>part(stone,...args);
  const peak=(...args)=>part(point,...args);
  const coal='#543733', basalt='#755042', lava='#ff771e', amber='#ffb247', soot='#341f1e';
  const eyes=(x,y,z,width)=>{
    for(const side of [-1,1]){
      oval(amber,x+side*width,y,z,.091,.081,.042);
      oval(soot,x+side*width,y-.003,z+.037,.035,.065,.015);
      oval('#ffe3b3',x+side*width-.014,y+.03,z+.049,.014,.015,.008);
    }
  };
  if(size==='lizard'){
    const rust='#bc4c29';
    oval(rust,0,.35,-.10,.38,.29,.56);
    oval('#df9950',0,.23,.11,.33,.19,.44);
    oval('#c6572c',0,.44,.42,.37,.29,.38);
    oval('#e69e50',0,.33,.59,.304,.113,.224);
    for(const x of [-1,1]){
      for(const z of [-.34,.31]){
        oval(rust,x*.32,.18,z,.145,.18,.19,x*.23);
        oval('#9e442b',x*.39,.076,z+.086,.144,.076,.167);
      }
      oval('#f1a047',x*.20,.652,.551,.15,.027,.087,-x*.26);
      oval(rust,x*.152,.565,.744,.115,.038,.027,-x*.31);
    }
    for(const [z,h] of [[-.42,.12],[-.24,.14],[-.06,.10]])peak('#994429',0,.60,z,.09,h,.11);
    const tail=new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,.32,-.53),new THREE.Vector3(.20,.32,-.77),
      new THREE.Vector3(.40,.45,-.98),new THREE.Vector3(.39,.73,-1.04)
    ]);
    part(new THREE.TubeGeometry(tail,12,.085,8,false),rust,0,0,0,1,1,1);
    peak(lava,.385,.88,-1.03,.13,.21,.105,.22,.7);
    oval(amber,.382,.80,-1.01,.085,.12,.08,0,.8);
    eyes(0,.49,.754,.155);
    return group;
  }
  if(size==='lava'){
    oval(lava,0,.57,0,.64,.48,.50,0,1.05);
    oval(soot,0,.56,.42,.39,.144,.107);
    for(const [x,y,z,w,h,d,t] of [
      [-.37,.27,.24,.31,.30,.32,.18],[.29,.24,.24,.39,.24,.33,-.16],
      [-.43,.61,.23,.28,.27,.32,-.21],[.45,.51,.08,.24,.36,.38,.30],
      [-.28,.87,.04,.28,.24,.37,-.22],[.23,.91,.15,.36,.31,.37,.30],
      [0,.46,-.42,.51,.40,.28,.13],[.17,.83,-.33,.45,.29,.32,-.18]
    ])rock(y>.6?basalt:coal,x,y,z,w,h,d,t);
    for(const x of [-.33,.34])rock(basalt,x,.13,.15,.26,.13,.26);
    eyes(0,.541,.527,.138);
    return group;
  }
  const red='#873a30';
  oval('#c2864c',0,.37,.03,.64,.31,.69);
  oval(lava,0,.78,-.15,.81,.63,.79,0,.95);
  const shell=[[0,1.21,-.16,.47,.26,.41],[-.49,.96,-.16,.35,.38,.40],
    [.49,.96,-.16,.35,.38,.40],[0,.93,-.65,.49,.39,.27],[-.44,.74,-.59,.35,.30,.33],
    [.44,.74,-.59,.35,.30,.33],[-.46,.85,.28,.34,.30,.34],[.46,.85,.28,.34,.30,.34],[0,1.09,.32,.36,.29,.30]];
  shell.forEach(([x,y,z,w,h,d],i)=>rock(i%2?basalt:coal,x,y,z,w,h,d,x*.32));
  for(const [y,z,h] of [[1.42,-.55,.17],[1.55,-.25,.24],[1.46,.03,.18]]){
    peak(basalt,0,y,z,h*.81,h,h*.83);
    peak('#cc6236',0,y+h*.73,z,h*.42,h*.29,h*.44);
  }
  for(const x of [-1,1]){
    for(const z of [-.43,.33]){
      oval(red,x*.58,.25,z,.23,.25,.25);
      for(const dx of [-.10,0,.10])rock(basalt,x*.58+dx,.075,z+.195,.055,.075,.076);
    }
    rock(basalt,x*.19,.87,.851,.178,.079,.096,-x*.53);
    rock('#b4754e',x*.30,.594,.832,.099,.104,.10,-x*.36);
  }
  oval(red,0,.69,.66,.39,.28,.35);
  oval('#d19b62',0,.536,.79,.32,.117,.24);
  eyes(0,.746,.959,.161);
  return group;
}
const volcanoMonsterTemplates=new Map();
function makeVolcanoMonster(size){
  if(!volcanoMonsterTemplates.has(size))volcanoMonsterTemplates.set(size,volcanoMonsterMesh(size));
  return volcanoMonsterTemplates.get(size).clone();
}
// 수정굴 몬스터: +Z가 정면.
function crystalMonsterMesh(size){
  const group=new THREE.Group();
  const round=new THREE.SphereGeometry(1,18,12);
  const stone=new THREE.IcosahedronGeometry(1,1);
  const gem=new THREE.OctahedronGeometry(1);
  const palette=new Map();
  const part=(geo,color,x,y,z,w,h,d,tilt=0,glow=0)=>{
    const key=color+glow;
    if(!palette.has(key))palette.set(key,new THREE.MeshStandardMaterial({
      color, roughness:geo===gem?.28:.8, emissive:glow?color:0, emissiveIntensity:glow
    }));
    const m=new THREE.Mesh(geo,palette.get(key));
    m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=tilt;group.add(m);
  };
  const oval=(...args)=>part(round,...args);
  const rock=(...args)=>part(stone,...args);
  const shard=(...args)=>part(gem,...args);
  const violet='#665891', lilac='#bd92e2', plum='#37264e', aqua='#89e3e6';
  const eyes=(y,z,spacing,height,slant)=>{
    for(const side of [-1,1]){
      oval('#f0e0ec',side*spacing,y,z,.087,height,.026,side*slant);
      oval(plum,side*spacing,y,z+.022,.046,height*.88,.019,side*slant);
      oval('#fff4fd',side*spacing-.014,y+.013,z+.039,.013,.013,.006);
      oval(plum,side*spacing,y+height*.77,z+.014,.092,.018,.026,side*slant);
    }
  };
  if(size==='bug'){
    oval('#514577',0,.41,-.12,.43,.30,.54);
    rock(violet,0,.54,-.13,.44,.31,.53);
    oval('#8975ac',0,.42,.40,.31,.26,.30);
    for(const side of [-1,1]){
      for(const z of [-.37,-.06,.24]){
        rock(violet,side*.38,.18,z,.143,.137,.107,-side*.42);
        oval('#9b86b3',side*.46,.066,z+.04,.098,.066,.106);
      }
      oval(violet,side*.16,.71,.45,.035,.15,.039,-side*.48);
      oval(violet,side*.22,.812,.45,.062,.042,.047);
      shard(lilac,side*.25,.83,-.18,.13,.23,.14,-side*.46,.15);
    }
    shard(aqua,0,.98,-.23,.19,.39,.18,.12,.2);
    eyes(.47,.66,.134,.071,.10);
    oval(plum,0,.355,.691,.057,.015,.01);
    return group;
  }
  if(size==='golem'){
    const body='#7d7097';
    rock(body,0,.70,0,.57,.54,.39);
    rock('#695d84',0,.76,.365,.29,.36,.108);
    shard(aqua,0,.76,.432,.24,.32,.15,.08,.37);
    oval('#a294b3',0,1.19,.12,.34,.24,.30);
    rock(body,0,1.39,.16,.22,.11,.235);
    for(const side of [-1,1]){
      rock(body,side*.31,.20,.046,.24,.20,.28,side*.15);
      rock('#8e80a4',side*.56,.98,0,.28,.25,.27,side*.22);
      rock(body,side*.66,.59,.04,.22,.27,.24);
      rock('#9284ab',side*.68,.47,.18,.24,.23,.23);
      shard(lilac,side*.51,.98,.225,.073,.13,.057,side*.32,.20);
      shard(aqua,side*.25,1.29,-.19,.12,.23,.14,side*.24,.18);
    }
    eyes(1.205,.40,.144,.035,0);
    oval('#483751',0,1.103,.409,.097,.013,.012);
    return group;
  }
  oval('#a986cd',0,.94,.02,.20,.41,.18);
  shard(lilac,0,.62,.06,.23,.46,.19,0,.16);
  oval('#dbc5e5',0,1.42,.10,.24,.22,.22);
  for(const side of [-1,1]){
    for(const [x,y,z,w,h,d,angle,color] of [
      [.58,1.49,-.12,.26,.63,.11,-.72,lilac],
      [.72,1.61,-.10,.19,.49,.075,-.61,aqua],
      [.60,1.14,-.18,.21,.49,.10,-1.40,'#b2a4e2'],
      [.53,.77,-.14,.20,.54,.09,.55,'#cfa5e8'],
      [.62,.72,-.12,.13,.39,.075,.57,'#9cdce6'],
      [.42,.64,-.17,.14,.51,.08,.32,'#e5b6dc']
    ])shard(color,side*x,y,z,w,h,d,side*angle,.19);
    shard('#e4ccec',side*.19,1.15,.117,.12,.22,.10,-side*.54);
    shard(aqua,side*.14,1.68,.085,.067,.16,.067,-side*.37,.16);
    oval('#cbb1dd',side*.24,1.49,.071,.118,.036,.074,side*.36);
    oval('#d9d3e7',side*.106,1.596,.23,.116,.019,.023,-side*.27);
    shard('#e4deef',side*.102,1.63,.247,.040,.041,.020,side*.26);
  }
  shard(lilac,0,1.79,.085,.087,.21,.074,0,.19);
  shard('#e7e0f1',0,1.638,.264,.068,.075,.023);
  shard('#a167ce',0,1.646,.285,.036,.047,.013,0,.15);
  shard(aqua,0,1.092,.215,.087,.155,.05,0,.24);
  eyes(1.436,.309,.112,.046,.21);
  oval('#79517e',.021,1.349,.313,.057,.012,.010,.10);
  return group;
}
const crystalMonsterTemplates=new Map();
function makeCrystalMonster(size){
  if(!crystalMonsterTemplates.has(size))crystalMonsterTemplates.set(size,crystalMonsterMesh(size));
  return crystalMonsterTemplates.get(size).clone();
}
// 구름섬 몬스터: +Z가 정면이고, 떠 있는 높이는 모델에서 표현해요.
function cloudMonsterMesh(size){
  const group=new THREE.Group();
  const sphere=new THREE.SphereGeometry(1,20,14);
  const materials=new Map();
  const part=(geometry,color,x,y,z,w,h,d,tilt=0)=>{
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.85}));
    const mesh=new THREE.Mesh(geometry,materials.get(color));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=tilt;group.add(mesh);
    return mesh;
  };
  const oval=(...args)=>part(sphere,...args);
  const ivory='#f6ede4', powder='#96b8e1', fluffy='#eee3f2', gold='#f7c878';
  const eye=(x,y,z,w,h,color,tilt=0)=>{
    oval('#fff4e7',x,y,z,w,h,.025,tilt);
    oval(color,x,y,z+.021,w*.68,h*.82,.018,tilt);
    oval('#fffafb',x-w*.21,y+h*.29,z+.035,w*.18,h*.18,.008);
  };
  const bolt=(color,x,y,z,w,h,d)=>{
    const shape=new THREE.Shape();
    shape.moveTo(-.21,.5);shape.lineTo(.37,.5);shape.lineTo(.07,.1);
    shape.lineTo(.38,.1);shape.lineTo(-.34,-.58);shape.lineTo(-.15,-.04);
    shape.lineTo(-.43,-.04);shape.closePath();
    return part(new THREE.ExtrudeGeometry(shape,{depth:.09,bevelEnabled:false}),color,x,y,z,w,h,d);
  };
  if(size==='bird'){
    oval(ivory,0,.72,0,.32,.35,.29);
    oval(ivory,0,.92,.116,.281,.253,.24);
    for(const side of [-1,1]){
      oval('#f7e8df',side*.203,.818,.295,.12,.099,.076);
      oval(ivory,side*.18,.632,.204,.15,.131,.12);
      oval(ivory,side*.151,.65,-.185,.155,.16,.125);
      oval(ivory,side*.078,1.175,.038,.059,.147,.049,side*.41);
      oval('#d78c55',side*.095,.363,.113,.05,.044,.067);
      for(let i=0;i<4;i++)oval(i===0?ivory:powder,side*(.29+i*.053),.694+i*.036,-.031,.133,.047,.082,side*(.23+i*.09));
      eye(side*.106,.944,.330,.071,.080,'#53759f');
    }
    oval(ivory,0,.578,.239,.123,.115,.108);
    oval('#eab079',0,.847,.365,.064,.048,.07);
    return group;
  }
  if(size==='thunder'){
    oval('#7081b6',0,.95,0,.59,.38,.38);
    oval('#7f8dbf',0,1.23,-.04,.374,.29,.30);
    for(const side of [-1,1]){
      oval('#8995c5',side*.44,.963,.05,.22,.19,.31);
      oval('#ad9bd0',side*.26,.753,.09,.31,.17,.30);
      oval('#a0a9d7',side*.37,.945,.293,.17,.153,.16,side*.24);
      eye(side*.169,1.02,.364,.091,.082,'#754b39',side*.27);
      oval('#a3acd8',side*.17,1.11,.370,.151,.065,.055,side*.34);
    }
    oval('#b2a1d4',0,.782,.287,.29,.151,.126);
    bolt(gold,0,.435,-.013,.54,.60,1.2);
    return group;
  }
  const indigo='#434e91', belly='#b0b0cf';
  oval(indigo,0,.98,.26,.75,.56,1.27);
  oval(belly,0,.756,.455,.696,.407,1.06);
  const tail=oval(indigo,0,1.04,-.83,.394,.295,.86);
  tail.rotation.x=.34;
  oval(indigo,0,1.403,-1.523,.227,.400,.43).rotation.x=.55;
  for(const side of [-1,1]){
    oval(indigo,side*.352,1.71,-1.722,.458,.110,.268,side*.38);
    oval(fluffy,side*.43,1.809,-1.79,.29,.068,.127,side*.34);
    const fin=oval('#5767a2',side*.734,.721,.20,.63,.14,.34,-side*.39);
    fin.rotation.y=side*.45;
    oval(fluffy,side*.94,.705,.084,.27,.073,.154,-side*.39);
    const iris=oval(gold,side*.633,1.095,.823,.068,.070,.107);
    iris.rotation.y=side*.26;
    oval('#302944',side*.669,1.103,.869,.037,.043,.045);
    oval(indigo,side*.638,1.156,.82,.092,.035,.136);
    for(let i=0;i<3;i++)oval(fluffy,side*(.25+i*.042),1.42-i*.072,.72-i*.53,.26,.13,.37,-side*.26);
    const streak=bolt('#ddac67',side*.681,1.046,.12,.54,.27,.15);
    // 옆구리의 번개 무늬를 몸의 길이 방향으로 놓아요.
    streak.rotation.y=side*Math.PI/2;
    streak.rotation.x=.36;
  }
  for(const x of [-.34,-.17,0,.17,.34]){
    const groove=oval('#c3c1da',x,.605+Math.abs(x)*.28,.86,.049,.21,.54);
    groove.rotation.x=-.26;
  }
  return group;
}
const cloudMonsterTemplates=new Map();
function makeCloudMonster(size){
  if(!cloudMonsterTemplates.has(size))cloudMonsterTemplates.set(size,cloudMonsterMesh(size));
  return cloudMonsterTemplates.get(size).clone();
}
// 태엽 공장: +Z가 앞. 고철 거인의 모델 높이만 키워 전투 판정을 유지해요.
const SCRAP_GIANT_BASE_HEIGHT=3.4*3.2/2.8;
function factoryMonsterMesh(size){
  const group=new THREE.Group();
  const sphere=new THREE.SphereGeometry(1,18,12);
  const box=new THREE.BoxGeometry(2,2,2);
  const plate=new THREE.IcosahedronGeometry(1,1);
  const disc=new THREE.CylinderGeometry(1,1,2,20);
  const ring=new THREE.TorusGeometry(.83,.17,8,24);
  const materials=new Map();
  const part=(geo,color,x,y,z,w,h,d,tilt=0,glow=0)=>{
    const key=color+glow;
    if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({
      color,metalness:glow?0:.37,roughness:.65,emissive:glow?color:0,emissiveIntensity:glow
    }));
    const mesh=new THREE.Mesh(geo,materials.get(key));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=tilt;
    group.add(mesh);return mesh;
  };
  const oval=(...args)=>part(sphere,...args);
  const armor=(...args)=>part(plate,...args);
  const block=(...args)=>part(box,...args);
  const cylinder=(...args)=>part(disc,...args);
  const brass='#ad7d47', copper='#a86b4f', teal='#6e9389', dark='#393033', iron='#525154', amber='#ffad42';
  const screw=(x,y,z,r)=>{
    cylinder(brass,x,y,z,r,r*.26,r);
    block('#694727',x,y+r*.263,z,r*.69,r*.024,r*.095,.02).rotation.y=.53;
  };
  if(size==='bug'){
    oval(dark,0,.42,-.12,.44,.31,.51);
    armor(teal,0,.57,-.13,.46,.32,.52);
    oval(brass,0,.43,.33,.323,.25,.29);
    screw(0,.883,-.12,.25);
    for(const side of [-1,1]){
      for(const z of [-.39,-.06,.26]){
        oval(dark,side*.36,.25,z,.13,.105,.107);
        armor(brass,side*.451,.143,z+.034,.106,.111,.099,-side*.45);
        oval(brass,side*.49,.064,z+.075,.089,.064,.096);
      }
      oval('#614329',side*.143,.485,.593,.078,.091,.041);
      oval(dark,side*.143,.489,.623,.052,.067,.022);
      oval('#fff1cc',side*.143-.014,.518,.641,.017,.019,.009);
    }
    for(const x of [-.045,0,.045])oval(dark,x,.352,.611,.011,.038,.011);
    return group;
  }
  if(size==='drone'){
    oval(copper,0,.91,0,.405,.37,.34);
    for(const side of [-1,1]){
      armor(teal,side*.31,.93,.091,.17,.243,.231);
      armor(brass,side*.39,1.14,-.03,.22,.109,.101,side*.52);
      const rotor=part(ring,brass,side*.53,1.24,-.058,.242,.242,.36);
      rotor.rotation.x=Math.PI/2;
      cylinder(brass,side*.53,1.24,-.058,.064,.05,.064);
      for(let i=0;i<4;i++){
        const angle=i*Math.PI/2;
        const blade=oval(dark,side*.53+Math.cos(angle)*.097,1.245,-.058+Math.sin(angle)*.097,.106,.019,.036);
        blade.rotation.y=-angle;
      }
      armor(brass,side*.29,.59,.09,.132,.095,.09,side*.43);
      oval(brass,side*.34,.478,.109,.077,.134,.061,side*.43);
      oval(copper,side*.26,.427,.174,.048,.095,.053,-side*.42);
    }
    cylinder(brass,0,.93,.322,.214,.071,.214).rotation.x=Math.PI/2;
    oval(dark,0,.93,.395,.164,.164,.053);
    oval(amber,0,.93,.437,.118,.118,.048,0,.65);
    oval('#ffe6aa',-.035,.966,.477,.031,.032,.011);
    for(const x of [-.067,0,.067])oval(amber,x,.632,.237,.017,.052,.018,-.26,.42);
    return group;
  }
  armor(dark,0,1.22,0,.56,.48,.32);
  armor(iron,0,1.40,.135,.55,.34,.27);
  armor(teal,0,.85,.251,.29,.26,.14);
  block(dark,0,1.23,.40,.214,.168,.057);
  for(const x of [-.112,0,.112])oval(amber,x,1.23,.465,.032,.12,.019,-.15,.9);
  oval(dark,0,1.83,.16,.331,.266,.278);
  armor(iron,0,1.981,.159,.34,.19,.28);
  armor('#715247',0,1.727,.235,.317,.098,.191);
  screw(-.158,2.151,.07,.118);
  for(const side of [-1,1]){
    const metal=side<0?iron:copper;
    armor(side<0?teal:copper,side*.601,1.68,.017,.37,.30,.35,side*.28);
    oval(dark,side*.634,1.34,-.02,.188,.29,.21,side*.24);
    armor(metal,side*.746,.989,.064,side<0?.344:.291,.294,.284,side*.18);
    armor(dark,side*.752,.823,.145,.267,.209,.252);
    for(let i=0;i<3;i++)armor(metal,side*(.61+i*.124),.805,.338,.083,.130,.096,-side*.09);
    armor(dark,side*.285,.64,.02,.22,.26,.26);
    armor(iron,side*.32,.367,.008,.262,.292,.26,-side*.19);
    armor('#71615a',side*.34,.153,.163,.29,.153,.383);
    oval(amber,side*.155,1.849,.410,.086,.046,.024,side*.19,.8);
    armor(iron,side*.149,1.905,.414,.141,.069,.049,side*.27);
    for(const y of [1.25,1.47])oval(brass,side*.233,y,.401,.038,.039,.026);
  }
  const bounds=new THREE.Box3().setFromObject(group);
  const factor=SCRAP_GIANT_BASE_HEIGHT/(bounds.max.y-bounds.min.y);
  group.scale.setScalar(factor);group.position.y=-bounds.min.y*factor;
  const root=new THREE.Group();root.add(group);return root;
}
const factoryMonsterTemplates=new Map();
function makeFactoryMonster(size){
  if(!factoryMonsterTemplates.has(size))factoryMonsterTemplates.set(size,factoryMonsterMesh(size));
  return factoryMonsterTemplates.get(size).clone();
}
// 꽃바람 들판 몬스터: +Z 방향이 앞.
const FIELD_MONSTER_HEIGHT={bug:1.36,dirt:1.20,root:2.15};
function fieldMonsterMesh(size){
  const group=new THREE.Group();
  const sphere=new THREE.SphereGeometry(1,18,12);
  const stone=new THREE.IcosahedronGeometry(1,1);
  const materials=new Map();
  const part=(geo,color,x,y,z,w,h,d,angle=0)=>{
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.86}));
    const m=new THREE.Mesh(geo,materials.get(color));
    m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=angle;group.add(m);
  };
  const oval=(...args)=>part(sphere,...args);
  const rock=(...args)=>part(stone,...args);
  const curve=(color,r,points)=>{
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    part(new THREE.TubeGeometry(path,12,r,6,false),color,0,0,0,1,1,1);
  };
  const leaf='#798846', vein='#d0bd74', soil='#9e6844', moss='#83833d', bark='#855537', plum='#543433';
  const face=(y,z,spacing,r)=>{
    for(const x of [-spacing,spacing]){
      oval(plum,x,y,z,r,r*1.22,r*.37);
      oval('#fff0cd',x-r*.23,y+r*.42,z+r*.30,r*.24,r*.28,r*.14);
    }
    curve(plum,.008,[[-.04,y-.09,z-.003],[0,y-.105,z+.006],[.04,y-.09,z-.003]]);
  };
  if(size==='bug'){
    oval('#9c8644',0,.32,-.072,.26,.22,.50);
    oval('#cfbd63',0,.379,.386,.259,.161,.214);
    for(const side of [-1,1]){
      oval(leaf,side*.145,.453,-.16,.196,.13,.46,-side*.28);
      curve(vein,.014,[[side*.10,.52,.27],[side*.155,.586,-.09],[side*.17,.50,-.57]]);
      for(const z of [.12,-.08,-.29])curve(vein,.009,[[side*.16,.572,z],[side*.246,.548,z-.065],[side*.291,.505,z-.131]]);
      for(const z of [-.34,-.10,.13])curve('#75773b',.039,[[side*.21,.31,z],[side*.342,.245,z+.05],[side*.39,.037,z+.12]]);
      curve('#878341',.026,[[side*.111,.48,.43],[side*.165,.72,.48],[side*.235,.887,.51],[side*.293,.91,.5],[side*.285,.851,.49]]);
    }
    face(.382,.585,.102,.033);
  }else if(size==='dirt'){
    oval(soil,0,.38,.015,.54,.35,.41);
    for(const side of [-1,1]){
      rock('#a66d46',side*.388,.20,.087,.246,.20,.26);
      rock('#95623e',side*.463,.145,-.232,.232,.145,.246);
      rock('#c6a68a',side*.405,.36,.294,.116,.098,.107,side*.27);
      oval(moss,side*.32,.54,-.091,.2,.079,.22);
    }
    rock('#c9a88a',.29,.108,.425,.128,.108,.112);
    oval(moss,0,.682,-.031,.278,.079,.21);
    curve(bark,.036,[[0,.65,-.023],[-.061,.82,-.02],[.016,.986,-.034]]);
    oval(leaf,-.146,1.071,-.037,.204,.074,.108,-.35);
    oval('#899551',.162,1.00,-.041,.177,.063,.093,.28);
    curve(vein,.009,[[-.302,1.13,-.017],[-.15,1.14,-.016],[.019,1.009,-.016]]);
    face(.453,.425,.127,.035);
  }else{
    rock('#8d604a',0,.96,0,.50,.57,.33);
    rock('#b1846c',0,1.49,.03,.34,.32,.29);
    for(const side of [-1,1]){
      rock('#a2735f',side*.26,.23,.07,.247,.23,.29);
      rock('#93674e',side*.24,.54,-.041,.21,.29,.21);
      rock('#b1856f',side*.51,1.35,.03,.31,.28,.30,side*.24);
      rock('#996d53',side*.61,1.02,0,.21,.30,.24,side*.25);
      rock('#aa795f',side*.704,.66,.12,.303,.343,.285,side*.18);
      oval(moss,side*.50,1.57,.038,.27,.105,.27);
      oval(moss,side*.71,.889,.115,.20,.069,.20);
      curve(bark,.067,[[side*.16,.49,.211],[side*.33,.83,.272],[side*.142,1.21,.306],[side*.41,1.49,.21]]);
      curve('#91613e',.055,[[side*.60,1.42,.157],[side*.58,1.14,.222],[side*.78,.91,.235],[side*.64,.59,.29]]);
      curve(bark,.057,[[side*.28,.18,.283],[side*.35,.44,.231],[side*.22,.635,.16]]);
      oval('#e4a54b',side*.108,1.356,.321,.067,.036,.019,side*.30);
      oval('#603e2e',side*.108,1.411,.327,.119,.047,.036,side*.34);
      const flowerX=side*.53;
      for(let i=0;i<5;i++){
        const angle=i*Math.PI*2/5;
        oval('#f7e8c8',flowerX+Math.cos(angle)*.046,1.63+Math.sin(angle)*.045,.237,.036,.031,.019);
      }
      oval('#dbab4e',flowerX,1.63,.254,.028,.027,.016);
      for(let i=0;i<3;i++){
        const dx=i*.062;
        curve('#ac893f',.014,[[side*.45,1.57,-.084],[side*(.47+dx),1.73+i*.025,-.08],[side*(.52+dx),1.82+i*.035,-.074]]);
        oval('#c6a04e',side*(.53+dx),1.84+i*.035,-.074,.026,.066,.025,-side*.36);
      }
    }
    oval(moss,0,1.767,-.057,.218,.077,.20);
  }
  const box=new THREE.Box3().setFromObject(group);
  const k=FIELD_MONSTER_HEIGHT[size]/(box.max.y-box.min.y);
  group.scale.setScalar(k);group.position.y=-box.min.y*k;
  const root=new THREE.Group();root.add(group);return root;
}
const fieldMonsterTemplates=new Map();
function makeFieldMonster(size){
  if(!fieldMonsterTemplates.has(size))fieldMonsterTemplates.set(size,fieldMonsterMesh(size));
  return fieldMonsterTemplates.get(size).clone();
}
// 모래언덕 몬스터: +Z가 정면.
function desertMonsterMesh(size){
  const group=new THREE.Group();
  const round=new THREE.SphereGeometry(1,18,12);
  const facet=new THREE.IcosahedronGeometry(1,1);
  const gem=new THREE.OctahedronGeometry(1);
  const mats=new Map();
  const part=(geo,color,x,y,z,w,h,d,tilt=0)=>{
    if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:geo===gem?.36:.82}));
    const mesh=new THREE.Mesh(geo,mats.get(color));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=tilt;group.add(mesh);return mesh;
  };
  const oval=(...v)=>part(round,...v);
  const armor=(...v)=>part(facet,...v);
  const ribbon=(color,r,coords)=>{
    const path=new THREE.CatmullRomCurve3(coords.map(p=>new THREE.Vector3(...p)));
    const mesh=part(new THREE.TubeGeometry(path,20,r,8,false),color,0,0,0,1,1,1);
    return mesh;
  };
  const lilac='#c799bd', plum='#684054', cream='#f8d6a0', gold='#da9442', peach='#dd966e';
  const flower=(x,y,z,r)=>{
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      oval(lilac,x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,z,r*.64,r*.32,r*.21,a);
    }
    oval('#e8b663',x,y,z+r*.16,r*.32,r*.32,r*.22);
  };
  const eyes=(y,z,w,h,d)=>{
    for(const side of [-1,1]){
      oval(plum,side*w,y,z,h,h*.6,d,side*.42);
      oval('#f0cba4',side*w-.018,y+.013,z+d*.85,h*.21,h*.14,d*.24);
    }
  };
  if(size==='spirit'){
    oval('#f1c394',0,.94,.015,.24,.36,.205);
    oval('#f7d7a8',0,1.19,.055,.302,.246,.229);
    oval('#eeba70',0,1.376,-.045,.279,.206,.209,-.19);
    oval('#f6cd85',.105,1.54,-.05,.126,.257,.112,-.56);
    oval('#eab875',.219,1.694,-.066,.054,.135,.059,-.55);
    oval('#e6b68d',.06,.733,-.012,.146,.265,.129,.34);
    ribbon('#edbe93',.039,[[.065,.73,-.04],[-.072,.48,-.037],[-.067,.34,-.047],[.014,.25,-.05]]);
    oval(lilac,0,1.01,.035,.221,.06,.195,.13);
    ribbon(lilac,.039,[[.163,1.04,.14],[-.144,.90,.18],[-.16,.77,.09],[.129,.61,-.033],[.084,.451,.013]]);
    ribbon('#f3ce9c',.021,[[.41,1.392,.011],[.29,1.24,-.26],[-.32,1.03,-.18],[-.43,.88,.13],[.02,.82,.36],[.39,.66,.13],[.33,.58,-.08]]);
    flower(.189,1.333,.204,.084);
    eyes(1.16,.268,.105,.054,.029);
    return group;
  }
  const king=size==='king';
  const shell=king?gold:peach, claw=king?'#efb65b':cream, shadow=king?'#a96444':'#ba775e';
  oval(shadow,0,.42,-.105,.43,.28,.53);
  oval(shell,0,.49,.285,.37,.261,.33);
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const z=.20-i*.206,x=side*(.41+(i===1?.04:0));
      armor(shell,x,.274,z,.142,.08,.07,-side*.39);
      armor(shadow,x+side*.095,.137,z-.028,.067,.126,.074,-side*.42);
      oval(shell,x+side*.134,.041,z-.009,.052,.041,.063);
    }
    const x=side*(king?.53:.435), scale=king?(side>0?1.19:1):.72;
    oval(shell,side*.315,.37,.459,.15,.12,.208);
    armor(claw,x,.313,.634,.21*scale,.192*scale,.22*scale,side*.22);
    ribbon(claw,.093*scale,[[x+side*.10*scale,.34,.65],[x+side*.105*scale,.285,.84],[x+side*.023*scale,.189,.945],[x-side*.089*scale,.154,.975]]);
    ribbon(claw,.055*scale,[[x-side*.093*scale,.304,.674],[x-side*.144*scale,.259,.778],[x-side*.105*scale,.23,.858]]);
    if(king)armor('#ac7181',x,.434,.622,.141*scale,.044*scale,.161*scale,side*.22);
    armor(king?'#b7838d':'#d6abc5',side*.226,.676,.118,.176,.108,.265,side*.26);
  }
  const tail=[
    [0,.49,-.45,.224,.192,.226],[0,.684,-.627,.203,.206,.18],
    [0,.936,-.697,.192,.193,.154],[0,1.173,-.647,.179,.161,.15],
    [0,1.327,-.508,.16,.128,.167],[0,1.375,-.299,.143,.108,.167]
  ];
  tail.forEach(([x,y,z,w,h,d],i)=>{
    const lift=king?1.22:1;
    oval(shadow,x,y*lift,z,w*.79,h*.87,d*.77).rotation.x=i*.29;
    armor(shell,x,y*lift+.033,z+.023,w,h,d).rotation.x=i*.30;
  });
  const tipY=king?1.68:1.38;
  ribbon(claw,king?.095:.072,[[0,tipY,-.23],[0,tipY-.012,-.095],[0,tipY-.082,.03],[0,tipY-.186,.065]]);
  oval(claw,0,tipY-.184,.067,.034,.075,.042);
  eyes(.49,.595,.133,king?.074:.069,.023);
  if(king){
    for(const side of [-1,1])armor(gold,side*.115,.57,.603,.135,.073,.065,side*.40);
    part(gem,'#b357b8',0,.606,.665,.06,.088,.034);
  }else{
    flower(.20,.629,.507,.078);
    ribbon(plum,.007,[[-.037,.395,.601],[0,.381,.613],[.039,.396,.599]]);
  }
  return group;
}
const desertMonsterTemplates=new Map();
function makeDesertMonster(size){
  if(!desertMonsterTemplates.has(size))desertMonsterTemplates.set(size,desertMonsterMesh(size));
  return desertMonsterTemplates.get(size).clone();
}
// 산호섬 몬스터: +Z가 앞. 왕관 해파리의 수정 왕관은 갓에 붙어 있어요.
function coralMonsterMesh(size){
  const group=new THREE.Group();
  const ovalGeo=new THREE.SphereGeometry(1,20,14);
  const crystalGeo=new THREE.IcosahedronGeometry(1,0);
  const materials=new Map();
  const part=(geo,color,x,y,z,w,h,d,angle=0)=>{
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({
      color,roughness:geo===crystalGeo?.31:.65
    }));
    const mesh=new THREE.Mesh(geo,materials.get(color));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=angle;group.add(mesh);return mesh;
  };
  const oval=(...args)=>part(ovalGeo,...args);
  const crystal=(...args)=>part(crystalGeo,...args);
  const curve=(color,r,points)=>{
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return part(new THREE.TubeGeometry(path,16,r,8,false),color,0,0,0,1,1,1);
  };
  const plum='#63395c', pearl='#ffe5e6', lilac='#caa8e7';
  const face=(y,z,spacing,queen=false)=>{
    for(const side of [-1,1]){
      oval(plum,side*spacing,y,z,queen?.068:.038,queen?.035:.056,.023,side*.35);
      oval('#fff1f2',side*spacing-.009,y+.014,z+.02,.011,.013,.006);
    }
    curve('#9b5574',.008,[[-.027,y-.068,z],[0,y-.078,z+.007],[.028,y-.068,z]]);
  };
  if(size==='crab'){
    const coral='#e68584', salmon='#d97072';
    oval(salmon,0,.401,-.03,.53,.29,.39);
    oval(coral,0,.534,-.05,.56,.28,.41);
    oval('#ffc4a7',0,.359,.323,.31,.18,.19);
    for(const side of [-1,1]){
      for(const z of [-.24,-.033,.183]){
        oval(coral,side*.49,.27,z,.116,.10,.089,side*.35);
        oval(salmon,side*.567,.151,z+.045,.066,.122,.066,-side*.36);
      }
      const x=side*.394;
      oval(coral,x,.277,.416,.211,.196,.205,side*.24);
      curve('#ec9287',.081,[[x+side*.111,.283,.46],[x+side*.088,.206,.581],[x-side*.054,.149,.646],[x-side*.124,.168,.652]]);
      oval('#ffb29c',x-side*.103,.29,.559,.118,.067,.066,side*.38);
      crystal('#f8b9c7',side*.215,.80,-.05,.124,.142,.12,side*.28);
    }
    crystal('#ffd0d7',0,.955,-.07,.171,.27,.138,-.14);
    crystal('#ffe0e1',-.088,.826,.095,.116,.162,.088,.11);
    for(const [x,y,z] of [[-.30,.65,.213],[.16,.72,.241],[.32,.681,.127],[-.17,.755,.183]]){
      oval('#ffd2bb',x,y,z,.052,.024,.042);
    }
    face(.388,.508,.124);
    return group;
  }
  const queen=size==='queen', w=queen?.72:.44, base=queen?1.39:.94;
  const bell=queen?'#a6a9eb':'#b3a4e3', lower=queen?'#d0ade9':'#dfb5e8';
  oval(bell,0,base,0,w,queen?.43:.33,w*.83);
  oval(lower,0,base-.133,.039,w*.91,queen?.26:.19,w*.79);
  const lobes=queen?12:9;
  for(let i=0;i<lobes;i++){
    const angle=i*Math.PI*2/lobes,x=Math.cos(angle)*w*.86,z=Math.sin(angle)*w*.69;
    oval(lilac,x,base-.19,z,w*.27,.103,w*.25,Math.cos(angle)*.26);
    if(queen)oval('#b7b2e9',x*.86,base-.34,z*.87,.193,.089,.16,Math.cos(angle)*.32);
  }
  const count=queen?9:5;
  for(let i=0;i<count;i++){
    const theta=i*Math.PI*2/count,x=Math.cos(theta)*w*.58,z=Math.sin(theta)*w*.49;
    const drift=Math.cos(theta)*.16;
    const length=queen?.98+.13*Math.cos(theta*2):.57+.09*Math.cos(theta*2);
    const y=base-.225;
    curve(i%2?'#c398df':'#e0b4ed',queen?.060:.034,[
      [x,y,z],[x+drift*.57,y-length*.31,z+.09],
      [x-drift*.37,y-length*.63,z-.043],[x+drift*.87,y-length*.88,z-.052],
      [x+drift*1.14,y-length,z+.051]
    ]);
  }
  face(base-.101,w*.802,queen?.17:.106,queen);
  if(queen){
    crystal('#b8ccf5',0,1.95,-.063,.152,.318,.123);
    for(const side of [-1,1]){
      crystal('#b6a3e7',side*.207,1.838,-.074,.101,.217,.100,-side*.32);
      crystal('#cad7f8',side*.345,1.722,-.064,.073,.143,.083,-side*.50);
      oval(pearl,side*.46,1.573,.346,.046,.046,.044);
      oval(pearl,side*.29,1.654,.451,.048,.046,.044);
    }
    oval(pearl,0,1.69,.47,.062,.064,.044);
  }else{
    for(const [x,y,z] of [[-.24,1.12,.259],[-.103,1.17,.27],[.111,1.19,.251],[.232,1.089,.255],[-.145,1.243,.112],[.07,1.257,.101]]){
      oval('#edc4e5',x,y,z,.039,.024,.012,x);
    }
  }
  return group;
}
const coralMonsterTemplates=new Map();
function makeCoralMonster(size){
  if(!coralMonsterTemplates.has(size))coralMonsterTemplates.set(size,coralMonsterMesh(size));
  return coralMonsterTemplates.get(size).clone();
}
function spawnMon(big,boss){const A=hPlace(),H=HT,nm0=boss?A.mon[2]:((A.monS&&A.monS[hStage()])||A.mon)[big?1:0],mdl=A.id==='sunk'&&SUNK_MDL[nm0],m=A.id==='beach'?makeCoralMonster(boss?'queen':big?'crab':'jelly'):A.id==='desert'?makeDesertMonster(boss?'king':big?'spirit':'scorpion'):A.id==='field'?makeFieldMonster(boss?'root':big?'dirt':'bug'):A.id==='mech'?makeFactoryMonster(boss?'giant':big?'drone':'bug'):A.id==='cloud'?makeCloudMonster(boss?'whale':big?'thunder':'bird'):A.id==='crys'?makeCrystalMonster(boss?'queen':big?'golem':'bug'):A.id==='volc'?makeVolcanoMonster(boss?'king':big?'lava':'lizard'):A.id==='mush'?makeMushroomMonster(boss?'king':big?'mole':'spore'):A.id==='ice'?makeGlacierMonster(boss?'giant':big?'turtle':'snow'):mdl?sunkMonsterMesh(mdl):objMesh('slime',A.kind);let x,z,k=0;do{x=(rnd()-.5)*(FL*2-14);z=(rnd()-.5)*(FW*2-6);k++;}while(k<20&&Math.hypot(x-H.pos.x,z-H.pos.z)<14);
  const sc=boss?2.8:big?1.7:1,sy=H.swim?.6+rnd()*3.4:0;m.scale.setScalar(sc);m.position.set(x,sy,z);if(boss&&A.id!=='mush'&&A.id!=='crys'&&A.id!=='beach'){const cr=vmesh(new Geo().add(CYL(.55,.5,.4,10),'#ffd84a',{p:[0,0,0]}).add(CONE(.16,.4,4),'#ffd84a',{p:[.4,.35,0]}).add(CONE(.16,.4,4),'#ffd84a',{p:[-.4,.35,0]}).add(CONE(.16,.4,4),'#ffd84a',{p:[0,.35,.4]}).add(CONE(.16,.4,4),'#ffd84a',{p:[0,.35,-.4]}).build());cr.position.y=A.id==='desert'?2.01:A.id==='field'?FIELD_MONSTER_HEIGHT.root+.24:A.id==='mech'?SCRAP_GIANT_BASE_HEIGHT+.28:A.id==='cloud'?2.02:A.id==='volc'?2.01:A.id==='ice'?2.12:mdl==='moctopus'?SUNK_KING_HEIGHT+.25:1.85;m.add(cr);}
  H.scene.add(m);const pk0=hPowK(A),hp=Math.round((boss?400:big?50+Math.floor(rnd()*51):15+Math.floor(rnd()*16))*pk0);H.mons.push({m,hp,max:hp,pk:pk0,big:!!big,boss:!!boss,sc,sy,vx:0,vz:0,t:rnd()*2,hop:0,cd:0,nm:boss?A.mon[2]:((A.monS&&A.monS[hStage()])||A.mon)[big?1:0]});
  if(boss&&curTab==='hunt'){toast(`👑 우두머리 <b>${A.mon[2]}</b>이(가) 나타났어요!`,2600);}}
function tapHunt(cx,cy){const r=rayAt(cx,cy,HT.cam),h=r.intersectObjects(HT.mons.map(o=>o.m),true)[0];if(h){let m=h.object;while(m&&!HT.mons.find(o=>o.m===m))m=m.parent;const o=HT.mons.find(q=>q.m===m);if(o){HT.target=o;return;}}
  const p=r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),HT.swim?-HT.pos.y:0),new THREE.Vector3());if(p&&Math.abs(p.x)<FL&&Math.abs(p.z)<FW-1){HT.target={pt:p};}}
const hColR=t=>t==='rock'?modelR('rock')*.75:colR(t);
const huntOk=p=>Math.abs(p.x)<FL-1&&Math.abs(p.z)<FW-1&&(HT.swim||HT.deco.every(m=>{const r=hColR(m.userData.t)*(m.scale.x);return !r||Math.hypot(p.x-m.position.x,p.z-m.position.z)>r+ME_R;}));
/* 공격: 앞쪽(부채꼴) 사거리 안 괴물 모두 · 없으면 가까운 괴물 쪽으로 돌아서 */
function huntAttack(){const H=HT;if(H.atk>0||cineOn)return;H.atk=.42;H.me.swing=1;const f=new THREE.Vector3(Math.sin(H.face),0,Math.cos(H.face));let hit=0;
  const near=H.mons.filter(o=>{const d=o.m.position.clone().sub(H.pos);d.y=0;return d.length()<3+o.sc*1.1;});
  if(near.length&&!near.some(o=>{const d=o.m.position.clone().sub(H.pos).setY(0).normalize();return d.dot(f)>.2;})){const o=near[0],d=o.m.position.clone().sub(H.pos);H.face=Math.atan2(d.x,d.z);f.set(Math.sin(H.face),0,Math.cos(H.face));}
  near.forEach(o=>{const d=o.m.position.clone().sub(H.pos).setY(0);if(d.length()<1||d.normalize().dot(f)>.2){hitMon(o);hit++;}});if(hit)JUICE.stop=.04;}
function stepHunt(dt,now){const H=HT,A=hPlace(),iv=inputVec();let mv=false;stepDive(dt);
  const ca=H.camA||0;
  /* 자동 사냥: 가장 가까운 괴물 옆으로 가서 공격 · HP 25 이하면 멈춤 */
  if(H.auto&&!(iv.x||iv.y)){if(H.hp<=25){H.auto=false;toast('HP가 낮아서 자동 사냥을 멈췄어요',2200);renderPanel();}else if(!H.target||H.target.pt){const t=H.mons.slice().sort((a,b)=>a.m.position.distanceTo(H.pos)-b.m.position.distanceTo(H.pos))[0];if(t)H.target=t;}}
  let dir=null;if(iv.x||iv.y){H.target=null;const ax=camAxes(H.cam,new THREE.Vector3(0,1,0));dir=ax.f.multiplyScalar(iv.y).addScaledVector(ax.r,iv.x);}
  else if(H.target){if(!H.target.pt&&!H.mons.includes(H.target))H.target=null;else{const tp=H.target.pt||H.target.m.position;const d=tp.clone().sub(H.pos);d.y=0;const reach=H.target.pt?.4:2.4+H.target.sc*1.0;
    if(d.length()>reach)dir=d;else if(H.target.pt)H.target=null;else{H.face=Math.atan2(d.x,d.z);huntAttack();}}}
  if(H.held)huntAttack();
  if(dir&&dir.lengthSq()>1e-4){dir.normalize();
    /* 괴물·목적지로 갈 때 앞에 바위·나무가 있으면 옆으로 돌아감 (한번 고른 쪽을 잠시 유지) */
    if(H.target&&!(iv.x||iv.y)){const ok=d=>huntOk(H.pos.clone().addScaledVector(d,1.2))&&huntOk(H.pos.clone().addScaledVector(d,2.6));
      if(!ok(dir)){const sd=H.avoidS||1;let pick=null;for(const a of [.45,.9,1.3,1.75])for(const k of [sd,-sd]){if(pick)break;const d2=dir.clone().applyAxisAngle(new THREE.Vector3(0,1,0),a*k);if(ok(d2)){pick=d2;H.avoidS=k;}}if(pick){dir=pick;H.avoidT=.5;}}
      else if(H.avoidT>0)H.avoidT-=dt;else H.avoidS=0;}
    const st=dir.clone().multiplyScalar(9*mvK()*dt),np=H.pos.clone().add(st);if(huntOk(np)){H.pos.copy(np);mv=true;}else{const a=H.pos.clone().add(new THREE.Vector3(st.x,0,0)),b=H.pos.clone().add(new THREE.Vector3(0,0,st.z));if(huntOk(a)){H.pos.copy(a);mv=true;}else if(huntOk(b)){H.pos.copy(b);mv=true;}else if(H.target&&H.target.pt)H.target=null;}H.face=Math.atan2(dir.x,dir.z);}
  H.atk-=dt;H.hit-=dt;if(H.swim)swimStep(H,dt,now,mv);else{H.pos.y=0;H.me.g.rotation.x=0;}H.me.g.position.copy(H.pos);if(H.swim)H.me.g.position.y+=Math.sin(now/520)*.18;H.me.g.rotation.order='YXZ';H.me.g.rotation.y=H.face;animChar(H.me,dt,mv,(H.swim?7:11)*legK());if(H.meFx)H.meFx(H.me,dt);
  if(H.hit<-3&&H.hp<hpMax())H.hp=Math.min(hpMax(),H.hp+dt*(hasPerk('snow')?6:2)*hpMax()/100);
  /* 게이트 소용돌이 */H.gates.forEach(g=>g.m.traverse(o=>{if(o.userData.swirl)o.rotation.z+=dt*2;}));
  H.mons.forEach(o=>{o.t-=dt;o.cd-=dt;const toMe=H.pos.clone().sub(o.m.position);toMe.y=0;const dist=toMe.length();
    if(o.t<=0){o.t=(o.big?1.4:.8)+rnd()*1.2;const chase=dist<(o.boss?14:10);const a=chase?Math.atan2(toMe.x,toMe.z):rnd()*6.28,sp=(chase?3.4:1.6)*(o.big?.6:1)*(o.boss?.8:1);o.vx=Math.sin(a)*sp;o.vz=Math.cos(a)*sp;o.hop=.5;o.m.rotation.y=a;}
    if(H.swim){const nx=o.m.position.x+o.vx*dt*.8,nz=o.m.position.z+o.vz*dt*.8;if(Math.abs(nx)<FL-6&&Math.abs(nz)<FW-2){o.m.position.x=nx;o.m.position.z=nz;}o.vx*=1-dt*.3;o.vz*=1-dt*.3;o.m.position.y=o.sy+Math.sin(now/600+o.max)*.45;}
    else if(o.hop>0){o.hop-=dt;const nx=o.m.position.x+o.vx*dt,nz=o.m.position.z+o.vz*dt;if(Math.abs(nx)<FL-6&&Math.abs(nz)<FW-2){o.m.position.x=nx;o.m.position.z=nz;}o.m.position.y=Math.sin((.5-o.hop)/.5*Math.PI)*.9*(o.big?.6:1);}else o.m.position.y=0;
    if(o.flash>0){o.flash-=dt;}const sq=1+Math.sin(now/120+o.max)*.06;o.m.scale.set(o.sc*sq,o.sc/sq,o.sc*sq);
    if(dist<1.6+o.sc*.9&&o.cd<=0){o.cd=o.big?1.6:1.1;const dmg=Math.round((o.boss?8+Math.floor(rnd()*8):o.big?5+Math.floor(rnd()*11):1+Math.floor(rnd()*5))*(1+((o.pk||1)-1)*.5));H.hp-=dmg;H.hit=0;floatText('-'+dmg,H.pos.clone().add(new THREE.Vector3(0,4,0)),H.cam,'#ff7a7a');/* PIXELFX-PC */window.__pcfx&&__pcfx.hurt(H.scene,bendP(H.pos.clone().add(new THREE.Vector3(0,2,0))));
      if(H.hp<=0){H.hp=0;H.auto=false;H.held=false;S.huntBan=Date.now()+HUNT_BAN;save();toast('기절했어요… 행성으로 돌아가 30초 쉬어요',2600);setTimeout(()=>warpTo('planet'),300);}}});
  /* 게이트 가까이 가면 이동 */
  if(!ACT.busy&&!cineOn)H.gates.forEach(g=>{if(Math.hypot(H.pos.x-g.m.position.x,H.pos.z-g.m.position.z)<3.2){if(g.lock){if(!g.warned){g.warned=1;toast(`🔒 ${g.why}`,2400);}if(g.mid)H.pos.z+=1.2;else H.pos.x-=g.sd*1.2;}else if(g.to==='planet')warpTo('planet');else warpMap(g.pid,-g.sd,g.st);}else g.warned=0;});
  updHp();drawMini(now);const nr=innerWidth<innerHeight?1.4:1,C=CAMS.hunt,D=20.5*nr*C.z,cp=H.pos.clone().add(new THREE.Vector3(Math.sin(ca)*D*Math.cos(C.p),D*Math.sin(C.p),Math.cos(ca)*D*Math.cos(C.p)));H.cam.position.lerp(cp,Math.min(1,dt*8));H.cam.lookAt(H.pos.x,H.pos.y+1,H.pos.z);
  {const cp=H.cam.position,hd=H.pos.clone().setY(H.pos.y+1.6),seg=hd.clone().sub(cp),L=seg.length();seg.normalize();H.deco.forEach(m=>{const t0=m.userData.t,hh=(MODEL_H[t0]||2)*m.scale.y,c=m.position.clone().setY(hh*.55),v=c.sub(cp),t=v.dot(seg),rr=Math.max(modelR(t0)*m.scale.x*.8,.6);m.visible=!(t>0&&t<L-3&&v.addScaledVector(seg,-t).length()<rr);});}applyEnv(H,H.pos,new THREE.Vector3(0,1,0),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,-1),H.cam.far);post.uniforms.uPR.value=0;post.uniforms.uH0.value=0;post.uniforms.uHF.value*=.3;if(A.under)waterTint(H,hStage(),now,dt);
  xStep(dt,now);H.fx.g.visible=!A.under;if(!A.under)H.fx.step(dt,H.pos,new THREE.Vector3(0,1,0),(x,z)=>Math.abs(x+H.pos.x)<FL+4&&Math.abs(z+H.pos.z)<FW+3?0:-40);}
function hitMon(o){sfx('hit');vib(15);const A=hPlace(),dmg=Math.max(1,Math.round(hAtk()*(.8+rnd()*.4)));o.hp-=dmg;floatText('-'+dmg,o.m.position.clone().add(new THREE.Vector3(0,2+o.sc,0)),HT.cam,'#fff27a');burst(HT.scene,o.m.position.clone().add(new THREE.Vector3(0,1.5,0)),0xffffff,3);/* PIXELFX-PC */window.__pcfx&&__pcfx.hit(HT.scene,bendP(o.m.position.clone().add(new THREE.Vector3(0,1.5,0))),'steel');
  const kb=o.m.position.clone().sub(HT.pos).setY(0).normalize().multiplyScalar(o.boss?0:o.big?.4:1);o.m.position.add(kb);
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
const hairOptions=()=>[['short','짧은 머리'],['twin','양갈래'],['pony','포니테일'],['roundBob','둥근 단발'],
  ...SEW.filter(q=>q.g==='hs'&&clN(q.k)>0).map(q=>[q.k,q.n])];
function wardHTML(sw,L){const T=[['hair','💇 머리'],['face','🙂 얼굴'],['cloth','👕 옷'],['hat','🎩 모자·소품']],opt=(key,list,def)=>`<div class="row wrap">${list.map(([k,n])=>`<button class="pbtn mini ${(L[key]||def)===k?'on':''}" data-a="look" data-k="${key}" data-v="${k}">${n}</button>`).join('')}</div>`;let b='';
  if(WARD.tab==='hair')b=`<small>머리 모양</small>${opt('hs',hairOptions(),DEF.look.hs)}<small>머리 색</small>${sw('hair',['#2a2140','#5a3a2a','#c8783a','#f4d060','#ff9ac0','#6ac0f0','#f4f4f4'])}`;
  else if(WARD.tab==='face')b=`<small>피부</small>${sw('skin',['#ffe0c4','#ffd9b8','#e8b48a','#c88a5a','#8a5a3a'])}<small>눈</small>${sw('eye',['#b07a3a','#4a2a1a','#5aa0d8','#4a8a5a','#a05ad0','#d84a5a'])}`;
  else if(WARD.tab==='cloth')b=`<small>옷</small>${opt('fit',[['overall','멜빵'],['hoodie','후드티'],['dress','원피스'],['sageOverall','세이지 멜빵바지'],['brickOveralls','통통한 멜빵바지'],['starterShorts','아이보리 티와 반바지'],['starterLong','긴팔 티와 긴바지'],...SEW.filter(q=>q.g==='fit'&&clN(q.k)>0).map(q=>[q.k,'🧵 '+q.n])],DEF.look.fit)}${L.fit==='starPJ'?`<small>별자리 잠옷 색</small>${opt('starPJColor',[['navy','남색'],['lavender','연보라색']],'navy')}<small>별자리 자수 <span style="opacity:.7">(🔭 망원경으로 관측한 별자리)</span></small>${opt('starPJSign',[['','기본 별'],...STARS.filter(q=>(S.stars||{})[q.k]&&PJ_SIGNS[q.k]).map(q=>[q.k,q.n])],'')}${STARS.some(q=>!(S.stars||{})[q.k]&&PJ_SIGNS[q.k])?'<p class="hint" style="margin:2px 0 0">밤에 망원경으로 새 별자리를 찾으면 자수로 고를 수 있어요</p>':''}`:L.fit==='elemT'?`<small>원소 티셔츠 색</small>${opt('elementColor',[['navy','남색'],['sage','세이지 그린'],['brick','벽돌색']],'navy')}`:L.fit==='sailor'?`<small>세일러 셔츠 색</small>${opt('sailorColor',[['navy','남색·하늘색'],['sage','세이지·연두색'],['brick','벽돌색·장밋빛']],'navy')}`:L.fit==='brickOveralls'?`<small>멜빵바지 색</small>${opt('brickOverallsColor',[['brick','벽돌색'],['sage','세이지'],['navy','남색']],'brick')}`:L.fit==='starterLong'?`<small>긴팔 티 색</small>${opt('starterLongShirt',[['sky','하늘색'],['ivory','아이보리'],['sage','세이지']],'sky')}<small>긴바지 색</small>${opt('starterLongPants',[['oat','오트밀'],['charcoal','검정'],['navy','남색']],'oat')}`:L.fit==='starterShorts'?`<small>반바지 색</small>${opt('starterShortsColor',[['moss','이끼색'],['ochre','황토빛'],['ivory','아이보리'],['black','검정']],'moss')}`:L.fit==='shorts'?`<small>롤업 반바지 색</small>${opt('shortsColor',[['ochre','황토빛'],['ivory','아이보리'],['black','검정']],'ochre')}`:L.fit==='zipup'?`<small>후드 집업 색</small>${opt('zipupColor',[['periwinkle','보랏빛 파랑'],['sage','세이지 그린'],['rose','더스티 로즈'],['oatmeal','오트밀'],['butter','버터 옐로'],['navy','네이비']],'periwinkle')}`:L.fit==='check'?`<small>체크 셔츠 색</small>${opt('checkColor',[['brick','벽돌색·아이보리'],['sage','세이지 그린·아이보리'],['blue','하늘색·아이보리']],'brick')}`:L.fit==='diveSuit'?`<small>잠수복 색</small>${opt('diveColor',[['teal','청록·민트'],['navy','네이비·하늘색'],['plum','자두색·라벤더']],'teal')}`:L.fit==='raincoat'?`<small>우비와 장화 색</small>${opt('rainwearColor',[['blue','하늘색'],['yellow','버터 옐로'],['sage','세이지 그린'],['lavender','라벤더']],'blue')}`:L.fit==='aloha'?`<small>알로하 셔츠 색</small>${opt('alohaColor',[['teal','청록·노란 꽃'],['yellow','노랑·빨간 꽃'],['red','빨강·크림색 꽃']],'teal')}`:L.fit==='sweater'?`<small>단풍 스웨터 색</small>${opt('sweaterColor',[['oatmeal','오트밀색'],['cream','크림색']],'oatmeal')}`:L.fit==='jean'?`<small>청멜빵 색</small>${opt('denimColor',[['dark','진청'],['light','연청'],['black','흑청']],'dark')}`:L.fit==='hanbok'?`<small>한복 색</small>${opt('hanbokColor',[['sage','세이지·살구'],['blue','하늘색·연노랑'],['lilac','크림·라벤더']],'sage')}`:L.fit==='pajama'?`<small>잠옷 무늬와 색</small>${opt('pajamaColor',[['lavender','초승달 · 라벤더'],['blue','초승달 · 하늘색'],['sage','초승달 · 세이지'],['apricot','별 · 살구색'],['rose','별 · 장밋빛 분홍'],['navy','별 · 짙은 남색']],'lavender')}`:`<small>옷 색</small>${sw('shirt',['#4a8fe0','#e5483d','#5fd0a0','#ffd84a','#c48aff','#ff9ac0','#f4f4f4','#3a3a4a'])}<small>포인트 색</small>${sw('pants',['#3a4a7a','#2a2a3a','#7a5a3a','#5a8a4a','#9a4a6a'])}`}`;
  if(WARD.tab==='cloth')b+=`<small>신발</small>${opt('shoes',[['none','기본 신발'],
    ...SEW.filter(q=>q.g==='shoes'&&clN(q.k)>0).map(q=>[q.k,'🥾 '+q.n])],'none')}`;
  if(WARD.tab==='hat')b=`<small>모자</small>${opt('hat',[['none','없음'],['beret','베레모'],['cap','캡'],['helmet','헬멧'],['ribbon','리본'],['crown','왕관'],...SEW.filter(q=>q.g==='hat'&&clN(q.k)>0).map(q=>[q.k,'🧵 '+q.n])],'none')}${L.hat==='hareKnitBeret'?`<small>토끼 자수 베레모 색</small>${opt('hareBeretColor',[['plum','자두색'],['sage','세이지 그린'],['oatmeal','오트밀색'],['blue','청회색']],'plum')}`:L.hat==='pith'?`<small>탐험모 띠 색</small>${opt('pithBand',[['olive','올리브'],['navy','네이비'],['brick','벽돌색']],'olive')}`:L.hat==='straw'?`<small>밀짚모자 띠 색</small>${sw('strawBand',['#818955','#d88a69','#a76575','#7594a8','#e8d5a4','#5e4b49'])}`:L.hat==='beanie'?`<small>방울 털모자 색</small>${opt('beanieColor',[['#636fa8','블루베리색'],['#cf7c64','코랄색'],['#8c9864','세이지 그린']],'#636fa8')}`:`<small>모자 색</small>${sw('hatC',['#ff6a4a','#4a8fe0','#ffd84a','#5fd0a0','#ff5a7a','#2a2140'])}`}<small>소품</small>${opt('acc',[['none','없음'],...SEW.filter(q=>q.g==='acc'&&clN(q.k)>0).map(q=>[q.k,'🎀 '+q.n])],'none')}${L.acc==='scarf'?`<small>털목도리 색</small>${opt('scarfColor',[['#c87558','코랄'],['#8d9b68','세이지 그린'],['#86a9c5','하늘색'],['#ad93c0','라벤더']],'#c87558')}`:''}${L.acc==='bowtie'?`<small>나비넥타이 색</small>${opt('bowtieColor',[['#cf7959','살구색'],['#8a966e','세이지 그린'],['#82a1b3','하늘색'],['#ab8eae','라벤더'],['#963f46','버건디'],['#354664','남색']],'#cf7959')}`:''}${L.acc==='diveMask'?`<small>물안경 색</small>${opt('diveMaskColor',[['match','잠수복에 맞춤'],['teal','청록·민트'],['navy','네이비·하늘색'],['plum','자두색·라벤더']],'match')}`:''}${L.acc==='shellWhistle'?`<small>조개 호루라기 색</small>${opt('shellWhistleColor',[['mint','연한 민트'],['apricot','살구'],['lavender','연보라']],'mint')}`:''}${L.acc==='squirrelMailBag'?`<small>다람쥐 우편 가방 색</small>${opt('squirrelMailBagColor',[['slate','청회색'],['light','연청색']],'slate')}`:''}${L.acc==='kingfisherBrooch'?`<small>깃털 브로치 색</small>${opt('kingfisherColor',[['teal','청록색'],['navy','남색'],['plum','자두색']],'teal')}`:''}${L.acc==='hydrangeaClip'?`<small>수국 머리핀 색</small>${opt('hydrangeaColor',[['lavender','연보라'],['sky','하늘색'],['pink','연분홍']],'lavender')}`:''}${L.acc==='snailBagCharm'?`<small>달팽이 껍데기 색</small>${opt('snailCharmColor',[['honey','꿀빛'],['sage','세이지 그린'],['blue','하늘색'],['lavender','연보라'],['coral','코랄 핑크'],['brick','벽돌색']],'honey')}`:''}<small>손에 들기</small>${opt('hand',[['none','없음'],...SEW.filter(q=>q.g==='hand'&&clN(q.k)>0).map(q=>[q.k,'🌂 '+q.n])],'none')}${(L.hand==='panelUmbrella'||L.acc==='rainPouch')?`<small>우산·파우치 색</small>${opt('rainSetColor',Object.entries(RAIN_SET_COLORS).map(([key,[,label]])=>[key,label]),'yellow')}`:''}${L.hand==='mapleCoinPurse'?`<small>단풍잎 동전지갑 색</small>${opt('maplePurseColor',[['mustard','겨자색'],['red','단풍 빨강']],'mustard')}`:''}${L.hand==='birdingBinoculars'?`<small>탐조 쌍안경 색</small>${opt('binocularColor',[['navy','남색'],['sage','세이지 그린'],['brick','벽돌색'],['lavender','연보라']],'navy')}`:''}${L.hand==='leafFan'?`<small>잎사귀 부채 색</small>${opt('leafFanColor',[['sage','세이지 그린'],['blue','하늘색'],['rose','장밋빛 분홍']],'sage')}`:''}${L.hand==='parasol'?`<small>레이스 양산 색</small>${opt('parasolColor',[['cream','크림'],['black','검정']],'cream')}`:''}${L.hand==='starlightMushroomLantern'?`<small>별빛 버섯 랜턴 색</small>${opt('starlightLanternColor',[['brick','벽돌색'],['sage','세이지 그린'],['plum','자두색']],'brick')}`:''}${L.hand==='picnicThermos'?`<small>피크닉 보온병 색</small>${opt('thermosColor',[['tomato','토마토색'],['sage','세이지 그린'],['sky','하늘색']],'tomato')}`:''}${L.hand==='birchSpyglass'?`<small>손망원경 몸체 색</small>${opt('spyglassColor',[['birch','밝은 자작나무색'],['walnut','짙은 호두색']],'birch')}`:''}${L.hand==='lavenderJournal'?`<small>압화 수첩 책등 색</small>${opt('lavenderJournalColor',[['sage','세이지 그린'],['lavender','연보라'],['brick','벽돌색']],'sage')}`:''}${L.hand==='fireflyLantern'?`<small>반딧불 랜턴 색</small>${opt('lanternColor',[['olive','올리브색'],['brick','벽돌색']],'olive')}`:''}${L.hand==='mushPurse'?`<small>버섯 동전지갑 색</small>${opt('mushPurseColor',[['brick','벽돌색'],['sage','세이지 그린'],['lavender','연보라색']],'brick')}`:''}${L.hand==='balloon'?`<small>수소 풍선 색</small>${opt('balloonColor',[['#f0ad81','살구색'],['#f6dc86','레몬 크림색'],['#99bfdc','하늘색'],['#c1add5','라벤더'],['#df96a5','장밋빛 분홍'],['#b2d3a0','민트색']],'#f0ad81')}`:''}`;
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
    else if(PL.selB){h=`<h3>🏗 ${bKind(PL.selB)==='shop'?'상점':BNAME[bKind(PL.selB)]} 골랐어요</h3><div class="row"><button class="pbtn on" data-a="bMove">옮기기</button><button class="pbtn" data-a="bStop">취소</button></div><p class="hint">건물을 다른 자리로 옮길 수 있어요 · 안에 있는 것은 그대로예요</p>`;
      const kind=bKind(PL.selB),palettes=buildingPalettes[kind];
      if(palettes){
        const current=S.bld[kind].palette||0;
        h+='<small>외관 색</small><div class="row wrap">'+palettes.map(([label],i)=>
          `<button class="pbtn mini ${current===i?'on':''}" data-a="buildingPalette" data-v="${i}">${label}</button>`).join('')+'</div>';
      }
    }
    else if(PL.mvD){const d=PL.mvD.d;h=`<h3>📦 ${d.gn?fName(d.gn,d.t):ITEMS[d.t].n} 옮기는 중</h3><div class="row"><button class="pbtn on" data-a="place">여기에 놓기</button><button class="pbtn" data-a="grot">돌리기</button><button class="pbtn" data-a="gcancel">취소</button></div><p class="hint">물건을 끌거나 땅을 눌러 자리를 정해요 · 파랗게 빛나면 놓을 수 있어요</p>`;}
    else if(PL.sel){const d=PL.sel.userData.deco;h=`<h3>${d.w?'원래 있던 ':''}${d.gn?fName(d.gn,d.t)+' <small>('+d.gn+')</small>':ITEMS[d.t].n} 골랐어요</h3><div class="row">${d.w||d.t==='sewing'?'':'<button class="pbtn on" data-a="dmove">옮기기</button>'}<button class="pbtn" data-a="remove">${d.w?'치우기 (원소 얻기)':'치우기 (가방으로)'}</button><button class="pbtn" data-a="unsel">취소</button></div>`;
      if(d.t==='fence')h+=fenceOptions(d.vr);
      if(d.t==='arch')h+=flowerArchOptions(d.vr);
      if(d.t==='mailbox'||d.t==='signpost')h+=outdoorShapeOptions(d.t,d.vr);
      if(d.t==='lamp'||d.t==='bench'||d.t==='well'||d.t==='swing'||d.t==='birdhouse')h+=outdoorColorOptions(d.t,d.vr);
      if(d.t==='house'){
        const {shape,roof}=houseAppearance(d.vr);
        const houseOptions=(key,items,current)=>'<div class="row wrap">'+items.map((label,i)=>
          `<button class="pbtn mini ${i===current?'on':''}" data-a="houseLook" data-k="${key}" data-v="${i}">${label}</button>`).join('')+'</div>';
        h+='<small>집 모양</small>'+houseOptions('shape',HOUSE_SHAPES,shape)
          +'<small>지붕 색</small>'+houseOptions('roof',HOUSE_ROOFS.map(([label])=>label),roof);
      }
    }
    else if(SHOVEL[PL.tool]){const so=planetSoil();h=`<h3>🪴 꾸미기</h3>${toolRow()}<p class="hint" style="margin-top:6px">${SHOVEL[PL.tool]?'⌨️ 스페이스바: 캐릭터 앞 칸에 바로 쓰기 · ':''}${PL.tool==='path'?'땅을 누르면 흙을 꾹꾹 다져 길을 만들어요 · 길을 다시 누르면 지워요 (흙더미가 필요 없어요)':PL.tool==='pile'?'칸을 누르면 한 층 높은 단이 생겨요 · 단 위에 또 쌓으면 한 층 더 (흙더미 1개)':PL.tool==='ramp'?'언덕 바로 옆 칸을 누르면 언덕 쪽으로 오르는 비탈길이 생겨요 · 단 위로는 비탈길로만 올라가요 (흙더미 1개 · 다시 누르면 치움)':PL.tool==='bridge'?`강·바다 칸을 누르면 바라보는 방향으로 나무다리를 놓아요 · 물은 다리로만 건너요 (🪵 통나무 ${BR_COST}개, 지금 ${(S.mat||{}).log||0}개 · 다시 누르면 치움)`:PL.tool==='spring'?`땅 칸을 누르면 💧샘이 솟아 물이 낮은 쪽으로 흘러요 · 산 위에 놓으면 폭포, 막힌 곳은 웅덩이 · 비탈길·파기로 물길을 만들어요 (💧 물 ${SPR_COST}개, 지금 ${S.sub.H2O||0}개 · 다시 누르면 치움)`:PL.tool==='dig'?`땅을 누르면 파내요 · 바다 높이보다 깊게 파려면 💧물(H₂O)이 1개씩 들어가요 (지금 ${S.sub.H2O||0}개)`:'물이나 구덩이를 누르면 흙으로 메워 땅으로 만들어요'}</p><div class="row"><span class="el" style="background:#f3e9da">${so.i} ${so.n} 흙더미 ×${dirtN()}</span>${STG===0?'<small>지금은 바다가 없어서 파도 구덩이만 생겨요</small>':''}</div>`;}
    else h=`<h3>🪴 꾸미기</h3>${toolRow()}${own.length?`<div class="grid">${own.map(k=>`<button class="card ${PL.ghostT===k?'sel':''}" data-a="ghost" data-k="${k}"><b>${ITEMS[k].n}</b><small>×${S.items[k]}${HAB[k]?' · '+HAB_N[HAB[k]]:''}</small></button>`).join('')}</div>`:'<p class="hint">놓을 물건이 없어요 · 실험실에서 만들어 보세요</p>'}
      ${(PL.ghostT==='mailbox'||PL.ghostT==='signpost')?outdoorShapeOptions(PL.ghostT,PL.ghostShapeVariant):PL.ghostT==='fence'?fenceOptions(PL.ghostFenceVariant):PL.ghostT==='arch'?flowerArchOptions(PL.ghostFenceVariant):(PL.ghostT==='lamp'||PL.ghostT==='bench'||PL.ghostT==='well'||PL.ghostT==='swing'||PL.ghostT==='birdhouse')?outdoorColorOptions(PL.ghostT,PL.ghostColorVariant):''}${PL.ghostT?`<div class="row" style="margin-top:8px"><button class="pbtn on" data-a="place">여기에 놓기</button><button class="pbtn" data-a="grot">돌리기</button><button class="pbtn" data-a="gcancel">그만</button></div><p class="hint">물건을 끌거나 땅을 눌러 자리를 정해요 · 파랗게 빛나면 놓을 수 있어요</p>`:'<p class="hint">물건을 고르거나, 놓인 물건을 눌러 치울 수 있어요</p>'}`;}
  else if(curTab==='room'){const R=RM;
    if(R.kind==='shop')h=R.work?shopHTML():`<h3>🏪 상점 · 거래소 · 교환소</h3><p class="hint">왼쪽 🤖 로비: 🛒 사기 · 💰 팔기<br>오른쪽 🧑 모아: 📈 거래소 · 🔁 교환소<br>계산대 앞에서 💬 말 걸기 · 오른쪽 🚪 나가기</p>`;
    else if(isMus(R.kind))h=R.work?musHTML():R.hall?`<h3>🦴 ${HALLS[R.hall].n} ${FOSSILS.filter(q=>q.e===HALLS[R.hall].e&&(S.museum||{})[q.k]).length}/${FOSSILS.filter(q=>q.e===HALLS[R.hall].e).length}</h3><p class="hint">전시대 앞에서 🔍 살펴보기 · 오른쪽 문으로 다음 전시실 → ${HALLS[(R.hall+1)%5].n}</p>`:`<h3>🦴 화석 박물관 ${musN()}/${FOSSILS.length}</h3><p class="hint">입구 옆 🐢 느릿 관장에게 💬 말을 걸어 화석 조각을 건네요 · 전시대 앞에서 🔍 살펴보기 · 오른쪽 🚪 나가기</p>`;
    else if(isCore(R.kind))h=coreHTML();
    else if(R.kind==='store')h=R.work?storeHTML():`<h3>📦 창고</h3><p class="hint">안쪽 선반 앞에서 📦 창고 열기 · 현관 매트 위나 오른쪽 🚪 나가기</p>`;
    else if(R.work)h=`<div class="row" style="justify-content:space-between"><h3 style="margin:0">⚗ 작업책상</h3><button class="pbtn mini" data-a="workX">닫기</button></div>`+labHTML();
    else if(R.deco){const own=Object.keys(ITEMS).filter(k=>S.items[k]>0).sort((a,b)=>(ITEMS[b].furn?1:0)-(ITEMS[a].furn?1:0));
      if(R.sel){const d=R.sel.userData.rd;h=`<h3>${ITEMS[d.t].n} 골랐어요</h3>${roomFurnOptions(d.t,d)}<div class="row"><button class="pbtn" data-a="rRemove">치우기 (가방으로)</button><button class="pbtn" data-a="rUnsel">취소</button></div>`;}
      else h=`<div class="row" style="justify-content:space-between"><h3 style="margin:0">🪑 방 꾸미기</h3><button class="pbtn mini" data-a="rDecoX">다 했어요</button></div>${own.length?`<div class="grid" style="margin-top:6px">${own.map(k=>`<button class="card ${R.ghostT===k?'sel':''}" data-a="rGhost" data-k="${k}"><b>${ITEMS[k].n}</b><small>×${S.items[k]}</small></button>`).join('')}</div>`:'<p class="hint">놓을 가구가 없어요 · 행성의 🔨 작업대에서 만들어요</p>'}
        ${R.ghostT?`${roomFurnOptions(R.ghostT,R.furnStyle)}<div class="row" style="margin-top:8px"><button class="pbtn on" data-a="rPlace">여기에 놓기</button><button class="pbtn" data-a="rRot">돌리기</button><button class="pbtn" data-a="rGhost" data-k="">그만</button></div><p class="hint">바닥을 누르면 그 자리로 옮겨요 · 파랗게 빛나면 놓을 수 있어요</p>`:'<p class="hint">가구를 고르거나, 놓인 가구를 눌러 치울 수 있어요</p>'}`;}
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
  else if(curTab==='char'&&WARD){const L=S.look,sw=(key,cols)=>`<div class="row wrap">${cols.map(c=>`<button class="swatch" style="background:${c}" data-a="look" data-k="${key}" data-v="${c}" aria-pressed="${(L[key]||(key==='strawBand'?'#818955':undefined))===c}"></button>`).join('')}</div>`;h=wardHTML(sw,L);}
  else if(curTab==='char'&&(CHEDIT||S.onb==='create')){const L=S.look,sw=(key,cols)=>`<div class="row">${cols.map(c=>`<button class="swatch" style="background:${c}" data-a="look" data-k="${key}" data-v="${c}" aria-pressed="${(L[key]||(key==='strawBand'?'#818955':undefined))===c}"></button>`).join('')}</div>`;
    h=`<div class="row" style="justify-content:space-between"><h3 style="margin:0">☺ 캐릭터 꾸미기</h3>${CHEDIT&&S.onb!=='create'?'<button class="pbtn mini on" data-a="cardBack">🪪 카드로</button>':''}</div><div class="row" style="margin:6px 0">이름 <input id="nm" maxlength="8" value="${L.name}" style="font-family:var(--px);font-size:14px;border:2px solid var(--line);padding:4px;width:110px"></div>
      <small>피부</small>${sw('skin',['#ffe0c4','#ffd9b8','#e8b48a','#c88a5a','#8a5a3a'])}<small>머리</small>${sw('hair',['#2a2140','#5a3a2a','#c8783a','#f4d060','#ff9ac0','#6ac0f0','#f4f4f4'])}
      <small>옷 색</small>${sw('shirt',['#4a8fe0','#e5483d','#5fd0a0','#ffd84a','#c48aff','#ff9ac0','#f4f4f4','#3a3a4a'])}<small>포인트 색</small>${sw('pants',['#3a4a7a','#2a2a3a','#7a5a3a','#5a8a4a','#9a4a6a'])}
      <small>눈</small>${sw('eye',['#b07a3a','#4a2a1a','#5aa0d8','#4a8a5a','#a05ad0','#d84a5a'])}<small>머리 모양</small><div class="row">${hairOptions().map(([k,n])=>`<button class="pbtn mini ${(L.hs||'roundBob')===k?'on':''}" data-a="look" data-k="hs" data-v="${k}">${n}</button>`).join('')}</div><small>옷</small><div class="row">${[['overall','멜빵'],['hoodie','후드티'],['dress','원피스'],['sageOverall','세이지 멜빵바지']].map(([k,n])=>`<button class="pbtn mini ${(L.fit||DEF.look.fit)===k?'on':''}" data-a="look" data-k="fit" data-v="${k}">${n}</button>`).join('')}</div>
      <small>모자</small><div class="row">${[['none','없음'],['beret','베레모'],['cap','캡'],['helmet','헬멧'],['ribbon','리본'],['crown','왕관']].map(([k,n])=>`<button class="pbtn mini ${L.hat===k?'on':''}" data-a="look" data-k="hat" data-v="${k}">${n}</button>`).join('')}</div>
      ${L.hat==='straw'?`<small>밀짚모자 띠 색</small>${sw('strawBand',['#818955','#d88a69','#a76575','#7594a8','#e8d5a4','#5e4b49'])}`:`<small>모자 색</small>${sw('hatC',['#ff6a4a','#4a8fe0','#ffd84a','#5fd0a0','#ff5a7a','#2a2140'])}`}${S.onb==='create'?'<div class="row" style="margin-top:10px;justify-content:flex-end"><button class="pbtn on" data-a="createOk">이 모습으로 할게요 ✔</button></div>':''}`;}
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
  else if(a==='buildingPalette'&&PL.selB){
    const kind=bKind(PL.selB),palette=Number(b.dataset.v),palettes=buildingPalettes[kind];
    const record=palettes&&S.bld[kind];
    if(record&&Number.isInteger(palette)&&palettes[palette]&&(record.palette||0)!==palette){
      const old=PL.selB,previous=record.palette;
      record.palette=palette;
      try{PL.selB=addBld(kind,false);}
      catch(error){record.palette=previous;throw error;}
      PL.scene.remove(old);
      save();
    }
  }
  else if(a==='bMove'){const m=PL.selB;if(m){PL.mvB={m,d0:m.userData.dir.clone(),f0:m.userData.face.clone(),d:m.userData.dir.clone(),f:m.userData.face.clone(),err:null};PL.mvB.d=PL.mvB.d0;}}
  else if(a==='bHere'){bPlace();return;}else if(a==='bRot'){const B=PL.mvB;if(B){B.f=B.f.clone().applyAxisAngle(B.d,Math.PI/4);setBld(B.m,B.d,B.f);B.err=moveOk(B.m,B.d);}}else if(a==='bStop'){bCancel();}
  else if(a==='grot'){PL.ghostR=(PL.ghostR||0)+Math.PI/4;}
  else if(a==='gcancel')setGhost(null);
  else if(a==='outdoorShape'){
    const old=PL.sel,d=old?.userData.deco;
    const type=b.dataset.v;
    const shapes=type==='mailbox'?MAILBOX_SHAPES:type==='signpost'?SIGNPOST_SHAPES:[];
    const shapeOf=type==='mailbox'?mailboxShape:signpostShape;
    const placed=d?.t===type,preview=PL.ghostT===type&&PL.ghost&&!PL.mvD;
    const index=Number(k);
    if((placed||preview)&&Number.isInteger(index)&&shapes[index]&&
      shapeOf(placed?d.vr:PL.ghostShapeVariant)!==index){
      const variant=60+index;
      if(placed){
        const previous=d.vr;
        d.vr=variant;
        let replacement;
        try{replacement=addDecoMesh(d);}
        catch(error){d.vr=previous;throw error;}
        PL.scene.remove(old);
        const oldIndex=PL.decoM.indexOf(old);
        if(oldIndex>=0)PL.decoM.splice(oldIndex,1);
        PL.sel=replacement;
        save();
        if(type==='mailbox')pollMailboxFlags();
      }else{
        PL.ghostShapeVariant=variant;
        PL.ghost.geometry=model(type,variant);
      }
    }
  }
  else if(a==='outdoorColor'){
    const old=PL.sel,d=old?.userData.deco;
    const type=b.dataset.v;
    const colors=type==='lamp'?STREETLAMP_COLORS:type==='bench'?BENCH_COLORS:type==='well'?WELL_COLORS:type==='swing'?SWING_COLORS:type==='birdhouse'?BIRDHOUSE_COLORS:[];
    const placed=d?.t===type,preview=PL.ghostT===type&&PL.ghost&&!PL.mvD;
    const index=Number(k);
    if((placed||preview)&&Number.isInteger(index)&&colors[index]&&
      outdoorColorFinish(placed?d.vr:PL.ghostColorVariant)!==index){
      const variant=60+index;
      if(placed){
        const previous=d.vr;
        d.vr=variant;
        let replacement;
        try{replacement=addDecoMesh(d);}
        catch(error){d.vr=previous;throw error;}
        PL.scene.remove(old);
        const oldIndex=PL.decoM.indexOf(old);
        if(oldIndex>=0)PL.decoM.splice(oldIndex,1);
        PL.sel=replacement;
        save();
      }else{
        PL.ghostColorVariant=variant;
        PL.ghost.geometry=model(type,variant);
      }
    }
  }
  else if(a==='flowerArchLook'){
    const old=PL.sel,d=old?.userData.deco,placed=d?.t==='arch';
    const preview=PL.ghostT==='arch'&&PL.ghost&&!PL.mvD;
    if(placed||preview){
      const state=flowerArchAppearance(placed?d.vr:PL.ghostFenceVariant);
      const next=Number(b.dataset.v),limit=k==='flower'?ARCH_FLOWERS.length:k==='color'?ARCH_FRAMES.length:0;
      if(Number.isInteger(next)&&next>=0&&next<limit&&state[k]!==next){
        state[k]=next;
        const variant=60+state.flower*3+state.color;
        if(placed){
          const previous=d.vr;
          d.vr=variant;
          let replacement;
          try{replacement=addDecoMesh(d);}
          catch(error){d.vr=previous;throw error;}
          PL.scene.remove(old);
          const index=PL.decoM.indexOf(old);
          if(index>=0)PL.decoM.splice(index,1);
          PL.sel=replacement;
          save();
        }else{
          PL.ghostFenceVariant=variant;
          PL.ghost.geometry=model('arch',variant);
        }
      }
    }
  }
  else if(a==='fenceLook'){
    const old=PL.sel,d=old?.userData.deco;
    const preview=PL.ghostT==='fence'&&PL.ghost&&!PL.mvD;
    if(d?.t==='fence'||preview){
      const state=fenceAppearance(d?.t==='fence'?d.vr:PL.ghostFenceVariant);
      const next=Number(b.dataset.v),limit=k==='shape'?FENCE_SHAPES.length:k==='color'?FENCE_COLORS.length:0;
      if(Number.isInteger(next)&&next>=0&&next<limit&&state[k]!==next){
        state[k]=next;
        const variant=60+state.shape*4+state.color;
        if(d?.t==='fence'){
          const previous=d.vr;
          d.vr=variant;
          let replacement;
          try{replacement=addDecoMesh(d);}
          catch(error){d.vr=previous;throw error;}
          PL.scene.remove(old);
          const index=PL.decoM.indexOf(old);
          if(index>=0)PL.decoM.splice(index,1);
          PL.sel=replacement;
          save();
        }else{
          PL.ghostFenceVariant=variant;
          PL.ghost.geometry=model('fence',variant);
        }
      }
    }
  }
  else if(a==='houseLook'&&PL.sel?.userData.deco?.t==='house'){
    const old=PL.sel,d=old.userData.deco,state=houseAppearance(d.vr);
    const next=Number(b.dataset.v),limit=k==='shape'?HOUSE_SHAPES.length:k==='roof'?HOUSE_ROOFS.length:0;
    if(Number.isInteger(next)&&next>=0&&next<limit&&state[k]!==next){
      state[k]=next;
      const previous=d.vr;
      d.vr=20+state.shape*HOUSE_ROOFS.length+state.roof;
      let replacement;
      try{replacement=addDecoMesh(d);}
      catch(error){d.vr=previous;throw error;}
      PL.scene.remove(old);
      const index=PL.decoM.indexOf(old);
      if(index>=0)PL.decoM.splice(index,1);
      PL.sel=replacement;
      save();
    }
  }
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
  else if(a==='rRockerColor'){roomFurnChange('rockerColor',Number(k));}
  else if(a==='rAcornLampColor'){roomFurnChange('acornLampColor',Number(k));}
  else if(a==='rCandleColor'){roomFurnChange('candleColor',Number(k));}
  else if(a==='rBudPotColor'){roomFurnChange('budPotColor',Number(k));}
  else if(a==='rBigPlantColor'){roomFurnChange('bigPlantColor',Number(k));}
  else if(a==='rAquariumDesign'||a==='rAquariumColor'){roomFurnChange(a==='rAquariumDesign'?'aquariumDesign':'aquariumColor',Number(k));}
  else if(a==='rBedFrame'||a==='rBedColor'||a==='rNightstandColor'||a==='rChairColor'||a==='rTableColor'||a==='rShelfColor'||a==='rLampColor'||a==='rWardrobeColor'||a==='rRugColor'||a==='rPotColor'||a==='rSofaColor'||a==='rSewingStyle'||a==='rDeskColor'||a==='rStoolColor'||a==='rClockColor'||a==='rPianoColor'||a==='rFireplaceColor'||a==='rKitchenColor'||a==='rBathDesign'||a==='rBathColor'||a==='rMirrorColor'||a==='rGlobeColor'){roomFurnChange(a==='rGlobeColor'?'globeColor':a==='rMirrorColor'?'mirrorColor':a==='rBathDesign'?'bathDesign':a==='rBathColor'?'bathColor':a==='rKitchenColor'?'kitchenColor':a==='rFireplaceColor'?'fireplaceColor':a==='rPianoColor'?'pianoColor':a==='rClockColor'?'clockColor':a==='rStoolColor'?'stoolColor':a==='rDeskColor'?'deskColor':a==='rSewingStyle'?'sewingStyle':a==='rSofaColor'?'sofaColor':a==='rPotColor'?'potColor':a==='rRugColor'?'rugColor':a==='rWardrobeColor'?'wardrobeColor':a==='rLampColor'?'lampColor':a==='rShelfColor'?'shelfColor':a==='rTableColor'?'tableColor':a==='rChairColor'?'chairColor':a==='rNightstandColor'?'nightstandColor':a==='rBedFrame'?'bedFrame':'bedColor',Number(k));}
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
  else if(a==='look'){
    const value=b.dataset.v;
    if(k==='hs'&&!hairOptions().some(([key])=>key===value))return;
    S.look[k]=value;save();rebuildChar();
  }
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
function outdoorShapeOptions(type,variant){
  const mailbox=type==='mailbox',shapes=mailbox?MAILBOX_SHAPES:SIGNPOST_SHAPES;
  const current=(mailbox?mailboxShape:signpostShape)(variant);
  return `<small>${mailbox?'우체통':'표지판'} 모양</small><div class="row wrap">`+shapes.map((label,i)=>
    `<button class="pbtn mini ${i===current?'on':''}" data-a="outdoorShape" data-v="${type}" data-k="${i}">${label}</button>`).join('')+'</div>';
}
let mailboxPollPending=false;
async function pollMailboxFlags(){
  if(mailboxPollPending||typeof NET==='undefined'||!CUR?.lid||isLocalAcc()||
    S.onb!=='done'||VISIT||curTab!=='planet'||document.hidden)return;
  if(!PL.decoM?.some(mesh=>mesh.userData.mailboxFlag))return;
  const account=CUR.lid;
  mailboxPollPending=true;
  try{
    const unread=await NET.call('pg_unread');
    if(unread&&CUR?.lid===account&&!VISIT){
      const tilt=Number(unread.msg)>0?0:-Math.PI/2;
      for(const mesh of PL.decoM||[]){
        const flag=mesh.userData.mailboxFlag;
        if(flag)flag.rotation.x=tilt;
      }
    }
  }catch(error){
    // 일시적인 연결 문제에는 마지막으로 확인한 상태를 표시한다.
  }finally{mailboxPollPending=false;}
}
setInterval(pollMailboxFlags,5000);
function outdoorColorOptions(type,variant){
  const current=outdoorColorFinish(variant);
  const lamp=type==='lamp',colors=lamp?STREETLAMP_COLORS:type==='well'?WELL_COLORS:type==='swing'?SWING_COLORS:type==='birdhouse'?BIRDHOUSE_COLORS:BENCH_COLORS;
  return `<small>${lamp?'가로등':type==='well'?'우물 지붕과 두레박':type==='swing'?'그네':type==='birdhouse'?'새집 지붕':'벤치'} 색상</small><div class="row wrap">`+colors.map(([label],i)=>
    `<button class="pbtn mini ${i===current?'on':''}" data-a="outdoorColor" data-v="${type}" data-k="${i}">${label}</button>`).join('')+'</div>';
}
function flowerArchOptions(variant){
  const {flower,color}=flowerArchAppearance(variant);
  const row=(key,options,current)=>'<div class="row wrap">'+options.map(([label],i)=>
    `<button class="pbtn mini ${i===current?'on':''}" data-a="flowerArchLook" data-k="${key}" data-v="${i}">${label}</button>`).join('')+'</div>';
  return '<small>꽃 조합</small>'+row('flower',ARCH_FLOWERS,flower)
    +'<small>아치 색상</small>'+row('color',ARCH_FRAMES,color);
}
function fenceOptions(variant){
  const {shape,color}=fenceAppearance(variant);
  const row=(key,labels,current)=>'<div class="row wrap">'+labels.map((label,i)=>
    `<button class="pbtn mini ${i===current?'on':''}" data-a="fenceLook" data-k="${key}" data-v="${i}">${label}</button>`).join('')+'</div>';
  return '<small>울타리 모양</small>'+row('shape',FENCE_SHAPES,shape)
    +'<small>울타리 색</small>'+row('color',FENCE_COLORS.map(([label])=>label),color);
}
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
