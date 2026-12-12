/* ═════ 2단계: 광산 입구 ═════ */
const GATE_COST=8;
function gateBasis(obj,dir,face){const y=dir.clone().normalize(),z=face.clone().projectOnPlane(y).normalize(),x=new THREE.Vector3().crossVectors(y,z).normalize();obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));obj.position.copy(y).multiplyScalar(surfR(y)-.2);}
function addGate(anim){const P=PL,g=S.mineGate,m=vmesh(model('mineGate').clone());const dir=new THREE.Vector3(...g.p),face=new THREE.Vector3(...g.f);gateBasis(m,dir,face);m.userData.dir=dir;m.userData.face=face;P.scene.add(m);P.gate=m;
  if(anim){m.scale.set(1,.02,1);m.userData.rise=0;}return m;}
function placeGateSpot(dist=9){for(const dd of [dist,dist+5,dist+10]){const r=placeGateSpot1(dd);if(r)return r;}return null;}
function placeGateSpot1(dist){const P=PL,u=P.pos;for(let a=0;a<12;a++){const f=P.fwd.clone().applyAxisAngle(u,(a%2?1:-1)*Math.ceil(a/2)*Math.PI/6),ax=new THREE.Vector3().crossVectors(u,f).normalize(),d=u.clone().applyAxisAngle(ax,dist/PR).normalize();
    if(canPlace(d,'mineGate')&&!hitDeco(d)&&!(P.ship&&P.ship.userData.dir.angleTo(d)*PR<9)&&!(P.labB&&P.labB.userData.dir.angleTo(d)*PR<14)&&!(P.gate&&P.gate.userData.dir.angleTo(d)*PR<14)&&Object.keys(P.bld||{}).every(k=>P.bld[k].userData.dir.angleTo(d)*PR>BLD[k].gap+3))return {d,f:u.clone().sub(d)};}return null;}
async function buildGate(){const P=PL;if(S.mineGate)return;if(((S.mat||{}).stone||0)<GATE_COST){toast(`🪨 돌이 ${GATE_COST}개 필요해요 (지금 ${(S.mat||{}).stone||0}개)`);return;}
  const sp=placeGateSpot();if(!sp){toast('주변이 좁아서 지을 수 없어요<br><small>조금 넓은 곳으로 가 봐요</small>');return;}
  S.mat.stone-=GATE_COST;S.mineGate={p:sp.d.toArray(),f:sp.f.toArray()};save();faceTo(sp.d.clone().sub(P.pos));const m=addGate(true);renderPanel();
  for(let i=0;i<7;i++){await wait(200);P.me.swing=1;JUICE.shake=Math.max(JUICE.shake,.22);dust(m.position.clone().addScaledVector(sp.d,.5),sp.d,0xb8b0a0,3);chips(m.position.clone().addScaledVector(sp.d,1.5),sp.d,0x8a8680,3);}
  JUICE.shake=.4;qEv('gate');}
/* 풀어 준 생물: 사는 곳 안에서 혼자 돌아다님 */
let FX_T=0,FX_P=null;
function stepFashion(dt){const P=PL;if(!P.me||!P.pos)return;FX_T-=dt;const L=VISIT?VISIT.me.look:S.look,mv=FX_P&&FX_P.angleTo(P.pos)*PR>dt*1.5;FX_P=P.pos.clone();if(FX_T>0)return;FX_T=.3;const up=P.pos,at=P.me.g.position;
  if(mv&&L.fit==='raincoat'&&ENV.W&&(ENV.W.rain||0)>.5)dust(at.clone(),up,0x9ad0ff,2);
  if(mv&&(L.hand==='wand'||L.hand==='starWand'))dust(at.clone().addScaledVector(up,1.6),up,L.hand==='wand'?0xff9af0:0xffe070,1);
  if(VISIT&&SEW_FIT[L.fit]){const o=P.vill.find(q=>q.v.id==='__owner');if(o&&o.v.look&&o.v.look.fit===L.fit&&Math.random()<.35){floatText('💕',at.clone().addScaledVector(up,4.2),P.cam,'#ff6a9a');floatText('💕',o.c.g.position.clone().addScaledVector(o.pos,4.2),P.cam,'#ff6a9a');}}}
/* ── ⛄ 눈사람: 눈 오는 날 작은 눈덩이가 생기고, A를 누른 채 걸으면 굴러가며 커져요 ── */
const SNW={balls:[],men:[],held:false,ball:null,spawnT:3,rolled:0};const SNOWMAT=new THREE.MeshStandardMaterial({color:0xf8fbff,roughness:.9});
const snowSt=()=>(S.snow=S.snow||{balls:[],men:[],cnt:0});const isSnowing=()=>!!(ENV.wx&&ENV.wx.k==='snow');
function snowBallMesh(b){const m=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),SNOWMAT);m.castShadow=true;m.userData.sb=b;return m;}
function snowPlace(m,dir,r){const up=dir.clone().normalize();m.position.copy(up).multiplyScalar(surfR(up)+r*.92);m.scale.setScalar(r);}
function snowManMesh(q){const g=new THREE.Group(),G=new Geo();G.add(SPH(q.rb,14,10),'#f8fbff',{p:[0,q.rb*.92,0]});const ty=q.rb*1.75+q.rt*.85;G.add(SPH(q.rt,14,10),'#f8fbff',{p:[0,ty,0]});
  [-1,1].forEach(sd=>G.add(SPH(q.rt*.1,6,5),'#2a2a3a',{p:[sd*q.rt*.32,ty+q.rt*.2,q.rt*.88]}));G.add(CONE(q.rt*.13,q.rt*.55,8),'#ff8a3d',{p:[0,ty,q.rt*1.1],r:[Math.PI/2,0,0]});
  for(let i=0;i<3;i++)G.add(SPH(q.rb*.08,6,5),'#2a2a3a',{p:[0,q.rb*(.6+i*.35),q.rb*.95]});[-1,1].forEach(sd=>G.add(CYL(.05,.04,q.rb*1.3,5),'#7a5030',{p:[sd*q.rb*1.25,q.rb*1.6,0],r:[0,0,-sd*1.0]}));
  const m=vmesh(G.build());g.add(m);g.userData.sm=q;return g;}
function snowAge(q){const a=(Date.parse(kday())-Date.parse(q.d))/864e5;return a;}
function snowSync(){const P=PL;if(!P.scene||VISIT)return;const st=snowSt();
  SNW.balls.forEach(m=>P.scene.remove(m));SNW.men.forEach(m=>P.scene.remove(m));SNW.balls=[];SNW.men=[];
  st.men=st.men.filter(q=>snowAge(q)<3);st.balls=st.balls.filter(b=>b.d===kday()||isSnowing());
  st.balls.forEach(b=>{const m=snowBallMesh(b);snowPlace(m,new THREE.Vector3(...b.p),b.r);P.scene.add(m);SNW.balls.push(m);});
  st.men.forEach(q=>{const m=snowManMesh(q),a=snowAge(q),k=a>=2?.45:a>=1?.75:1;placeOnSphere(m,new THREE.Vector3(...q.p),q.ry||0,-.1);m.scale.set(1,k,1).multiplyScalar(.55+.45*k);if(a>=1)m.rotateZ(.08*a);P.scene.add(m);SNW.men.push(m);});SNW.day=kday();}
function snowNear(u){let best=null,bd=9;for(const m of SNW.balls){const b=m.userData.sb,d=new THREE.Vector3(...b.p).angleTo(u)*PR-b.r;if(d<1.8&&d<bd){bd=d;best=m;}}return best;}
function snowGrab(on){if(on){const m=snowNear(PL.pos);if(!m)return;SNW.held=true;SNW.ball=m;SNW.rolled=0;S.tut=S.tut||{};if(!S.tut.snow){S.tut.snow=1;save();holoTip('A를 <b>누른 채로</b> 걸으면 눈덩이가 굴러가며 커져요 ⛄<br>크기가 다른 눈덩이 두 개를 맞붙이면 눈사람이 돼요!');}}
  else{SNW.held=false;SNW.ball=null;save();}}
function stepSnow(dt){const P=PL;if(!P.scene||VISIT||!P.me)return;const st=snowSt();if(SNW.day!==kday())snowSync();
  if(isSnowing()&&STG>=0){SNW.spawnT-=dt;if(SNW.spawnT<=0){SNW.spawnT=12+rnd()*10;if(st.balls.length<6){for(let i=0;i<10;i++){const a=rnd()*6.283,r=6+rnd()*18,t1=new THREE.Vector3(0,1,0).cross(P.pos).normalize(),t2=new THREE.Vector3().crossVectors(P.pos,t1),d=P.pos.clone().addScaledVector(t1,Math.cos(a)*r/PR).addScaledVector(t2,Math.sin(a)*r/PR).normalize();
      if(!landAt(d)||inW(d)||!bldClear(d,2.5))continue;const b={p:d.toArray(),r:.32,d:kday()};st.balls.push(b);const m=snowBallMesh(b);snowPlace(m,d,b.r);P.scene.add(m);SNW.balls.push(m);m.scale.setScalar(.01);m.userData.pop=0;break;}}}}
  SNW.balls.forEach(m=>{if(m.userData.pop!=null){m.userData.pop=Math.min(1,m.userData.pop+dt*2);snowPlace(m,new THREE.Vector3(...m.userData.sb.p),m.userData.sb.r*m.userData.pop);if(m.userData.pop>=1)delete m.userData.pop;}});
  const lp=SNW.lp||P.pos.clone();SNW.lp=P.pos.clone();const dm=P.pos.clone().sub(lp).projectOnPlane(P.pos);if(dm.lengthSq()>1e-12)SNW.md=dm.normalize();
  if(!SNW.held||!SNW.ball)return;const m=SNW.ball,b=m.userData.sb,old=new THREE.Vector3(...b.p);const ahead=(SNW.md&&dm.lengthSq()>1e-12?SNW.md:old.clone().sub(P.pos).projectOnPlane(P.pos).normalize());const want=P.pos.clone().addScaledVector(ahead,(1.1+b.r)/PR).normalize();
  if(!landAt(want)||inW(want)){return;}const mv=old.angleTo(want)*PR;if(mv<.005)return;b.p=want.toArray();if(mv<1.5){SNW.rolled+=mv;b.r=Math.min(1.8,b.r+mv*.035);}snowPlace(m,want,b.r);
  const ax=new THREE.Vector3().crossVectors(want,ahead).normalize();m.rotateOnWorldAxis(ax,mv/b.r);
  for(const o of SNW.balls){if(o===m)continue;const c=o.userData.sb,cd=new THREE.Vector3(...c.p).angleTo(want)*PR;if(cd<b.r+c.r+.1){if(Math.abs(b.r-c.r)<.25){if(!SNW.warn||SNW.warn<performance.now()){SNW.warn=performance.now()+4000;toast('⛄ 크기가 비슷하면 쌓을 수 없어요<br><small>한쪽을 더 굴려서 크기를 다르게 해 보세요</small>',2000);}continue;}snowMake(m,o);return;}}}
function snowMake(a,b){const P=PL,st=snowSt(),A=a.userData.sb,B=b.userData.sb,big=A.r>B.r?A:B,sm=A.r>B.r?B:A;
  st.balls=st.balls.filter(x=>x!==A&&x!==B);[a,b].forEach(m=>{P.scene.remove(m);SNW.balls.splice(SNW.balls.indexOf(m),1);});SNW.held=false;SNW.ball=null;
  const dir=new THREE.Vector3(...big.p),f=P.pos.clone().sub(dir).projectOnPlane(dir).normalize(),z=new THREE.Vector3(0,0,1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir)).projectOnPlane(dir).normalize();
  let ry=Math.atan2(new THREE.Vector3().crossVectors(z,f).dot(dir),z.dot(f));const q={p:big.p,rb:Math.max(.6,big.r),rt:Math.max(.35,Math.min(sm.r,big.r*.85)),d:kday(),ry};st.men.push(q);
  const g=snowManMesh(q);placeOnSphere(g,dir,ry,-.1);P.scene.add(g);SNW.men.push(g);burst(P.scene,g.position.clone().addScaledVector(dir,1.5),0xffffff,14);sfx('pick');
  st.cnt=(st.cnt||0)+1;const n=Math.min(4,1+Math.floor(st.cnt/5)),pool=CHOP_S[seasonNow()]||CHOP_S.winter,got={};for(let i=0;i<n;i++){const k=pickOf(pool);got[k]=(got[k]||0)+1;}Object.entries(got).forEach(([k,v])=>addMat(k,v));
  const nm=k=>{const x=MAT_ALL().find(q=>q.k===k)||{i:'',n:k};return x.i+' '+x.n;};save();
  toast(`⛄ 눈사람 완성! (지금까지 ${st.cnt}개)<br><small>${Object.entries(got).map(([k,v])=>nm(k)+' ×'+v).join(' · ')} · 5개마다 받는 재료가 늘어요</small>`,2800);}
function stepCritters(dt){const P=PL;stepFashion(dt);if(!P.decoM||!P.decoM.length)return;const now=performance.now()/1000;dt=Math.min(dt,.1);
  const CRW=[];for(const m of P.decoM){const c=m.userData.cw;if(c&&!m.userData.off)CRW.push(c);}const crowd=(q,me)=>{let best=99;for(const o of CRW){if(o===me)continue;const a=(o.tgt||o.dir);const dd=a.angleTo(q)*PR;if(dd<best)best=dd;}return best;};
  for(const m of P.decoM){const d=m.userData.deco;if(!d||m.userData.off||m===P.sel)continue;const it=ITEMS[d.t];if(!it||it.cat!=='animal')continue;const hab=HAB[d.t];
    let c=m.userData.cw;if(!c){const h=new THREE.Vector3(...d.p).normalize();c=m.userData.cw={home:h,dir:h.clone(),tgt:null,wait:.5+Math.random()*3,f:new THREE.Vector3(0,0,1).applyQuaternion(m.quaternion).projectOnPlane(h).normalize(),ph:Math.random()*9,ev:5+Math.random()*5,ev2:10+Math.random()*8,sp:-1,tl:-1,jp:-1};}
    if(!c.tgt){c.wait-=dt;if(c.wait>.2&&crowd(c.dir,c)<1.6)c.wait=.2;if(c.wait<=0){const rg=CRNG[hab]||8,t1=new THREE.Vector3(0,1,0).cross(c.home).normalize(),t2=new THREE.Vector3().crossVectors(c.home,t1);
      let bs=-1;for(let i=0;i<12;i++){const a=Math.random()*6.283,r=rg*Math.sqrt(Math.random()),q=c.home.clone().addScaledVector(t1,Math.cos(a)*r/PR).addScaledVector(t2,Math.sin(a)*r/PR).normalize();if(habLite(q,d.t)){const sc=Math.min(crowd(q,c),4);if(sc>bs){bs=sc;c.tgt=q;}if(sc>=4)break;}}
      c.wait=hab==='sea'?.3+Math.random():1.5+Math.random()*4;}}
    let mv=false;if(c.tgt){const sp=(CSPD[d.t]||1.2)*dt/PR,ang=c.dir.angleTo(c.tgt);if(ang<sp*1.5)c.tgt=null;else{const ax=new THREE.Vector3().crossVectors(c.dir,c.tgt).normalize(),nd=c.dir.clone().applyAxisAngle(ax,sp);if(habLite(nd,d.t)||!habLite(c.dir,d.t)){const nf=nd.clone().sub(c.dir).projectOnPlane(nd).normalize();c.f.lerp(nf,Math.min(1,dt*4)).projectOnPlane(nd).normalize();c.dir.copy(nd);mv=true;}else c.tgt=null;}}
    const up=c.dir,f=c.f.clone().projectOnPlane(up);if(f.lengthSq()<1e-6)f.copy(new THREE.Vector3(1,0,0).projectOnPlane(up));f.normalize();const x=new THREE.Vector3().crossVectors(up,f).normalize();m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,up,f));
    const wet=inW(up);let lift=decoLift(d.t,up),base=wet?PR:surfR(up);
    if(wet)lift+=Math.sin(now*1.6+c.ph)*(d.t==='jelly'?.25:.06);else if(d.t==='butterfly')lift+=1.6+Math.sin(now*3+c.ph)*.5;else if(d.t==='frog'&&mv)lift+=Math.abs(Math.sin(now*6+c.ph))*.9;else if(mv&&!['clam','urchin','starfish'].includes(d.t))lift+=Math.abs(Math.sin(now*9+c.ph))*.18;
    if(d.t==='ray')m.scale.set(1+Math.sin(now*3+c.ph)*.08,1,1);
    if(d.t==='dolphin'&&wet){c.ev-=dt;if(c.ev<=0&&c.jp<0){c.jp=0;c.ev=7+Math.random()*7;}if(c.jp>=0){c.jp+=dt/1.5;const u=Math.min(1,c.jp);lift+=Math.sin(Math.PI*u)*3.4;m.rotateX((u-.5)*1.8);if(u>=1){c.jp=-1;burst(P.scene,up.clone().multiplyScalar(PR+.3),0xeaf6ff,5);}}}
    if(d.t==='whale'&&m.userData.spout){c.ev-=dt;if(c.ev<=0&&c.sp<0){c.sp=0;c.ev=7+Math.random()*5;}const S_=m.userData.spout;if(c.sp>=0){c.sp+=dt/1.8;const u=Math.min(1,c.sp);S_.scale.set(1.7,Math.min(1,u*4)*1.9,1.7);S_.scale.multiplyScalar(u<.75?1:Math.max(.001,(1-u)*4));if(u>=1){c.sp=-1;S_.scale.setScalar(.001);}}
      c.ev2-=dt;if(c.ev2<=0&&c.tl<0){c.tl=0;c.ev2=13+Math.random()*8;}const T_=m.userData.tail;if(c.tl>=0){c.tl+=dt/3;const u=Math.min(1,c.tl),k=Math.sin(Math.PI*u);T_.position.y=-1.6+k*2.3;T_.rotation.x=-k*.5;if(u>=1)c.tl=-1;}else{T_.position.y=-1.6;T_.rotation.x=0;}}
    m.position.copy(up).multiplyScalar(base+lift);}}
function stepGate(dt){riseB(PL.labB,dt);riseB(PL.gate,dt);Object.values(PL.bld||{}).forEach(m=>riseB(m,dt));stepWB(dt);if(PL.warpG)PL.warpG.children.forEach(o=>{if(o.userData.swirl)o.rotation.z+=dt*2;});}
function riseB(m,dt){if(!m||m.userData.rise==null)return;m.userData.rise=Math.min(1,m.userData.rise+dt/1.5);const k=m.userData.rise,e=1-Math.pow(1-k,3);m.scale.set(1+Math.sin(k*Math.PI)*.06,Math.max(.02,e)*(k<1?1:1),1);if(k>=1){m.scale.set(1,1,1);m.userData.rise=null;}}
/* ═════ 작업대 · 창고 (5단계) ═════ */
const BLD={wb:{n:'작업대',m:'workbench',cost:{log:6,stone:4},col:3.6,gap:9,door:3.8,dist:7},store:{n:'창고',m:'storeHouse',cost:{log:8,stone:6},col:6.4,gap:13,door:6.6,dist:10},shop:{n:'상점',m:'shopHouse',cost:{log:10,stone:8},col:6.4,gap:13,door:6.6,dist:10,friend:1},museum:{n:'화석 박물관',m:'museumHouse',cost:{log:6,stone:12},col:5.4,gap:12,door:5.8,dist:10},scope:{n:'망원경',m:'telescope',cost:{log:3,stone:5},col:1.6,gap:6,door:2.4,dist:6},warp:{n:'워프게이트',m:'warpGate',auto:1,cost:{},col:3.4,gap:9,door:4.5,dist:12},forge:{n:'곰 강화소',m:'forgeHouse',cost:{log:8,stone:12},col:3.6,gap:10,door:4.2,dist:10,bear:1}};
const matN=k=>(S.mat||{})[k]||0;const costOk=c=>Object.entries(c).every(([k,n])=>matN(k)>=n);
const costTxt=c=>Object.entries(c).map(([k,n])=>{const q=MAT_ALL().find(x=>x.k===k)||{i:'',n:k};return `${q.i} ${q.n} ${matN(k)}/${n}`;}).join(' · ');
/* 건물 옮기기 (꾸미기에서 건물을 눌러 고르고 → 옮기기 → 땅을 눌러 자리 정하기 → 여기에 놓기) */
const BNAME={gate:'광산 입구',lab:'실험실',wb:'작업대',store:'창고',warp:'워프게이트'};
const bKind=m=>m===PL.gate?'gate':m===PL.labB?'lab':m.userData.bk,bRec=k=>k==='gate'?S.mineGate:k==='lab'?S.labB:S.bld[k],bCol=k=>k==='gate'?4.6:k==='lab'?7.6:BLD[k].col;
function pickBld(o){const L=bldList().map(q=>q[0]);while(o&&!L.includes(o))o=o.parent;return o||null;}
function setBld(m,d,f){gateBasis(m,d,f);m.userData.dir=d.clone();m.userData.face=f.clone();}
function moveOk(m,d){const c=bCol(bKind(m));if(!landAt(d))return '물 위에는 놓을 수 없어요';for(const [o,oc] of bldList()){if(o!==m&&o.userData.dir.angleTo(d)*PR<c+oc+2)return '다른 건물과 너무 가까워요';}
  if(PL.ship&&PL.ship.userData.dir.angleTo(d)*PR<c+6)return '우주선과 너무 가까워요';if(PL.decoM.some(q=>!q.userData.off&&colR(q.userData.deco.t)>0&&q.position.clone().normalize().angleTo(d)*PR<c+colR(q.userData.deco.t)))return '나무·바위 같은 물건이 가까이 있어요 · 먼저 치워 주세요';return null;}
function bMoveTo(d){const P=PL,B=P.mvB;if(!B)return;const f=P.pos.clone().sub(d).projectOnPlane(d);if(f.lengthSq()<1e-6)f.copy(B.f);B.d=d.clone();B.f=f.normalize();setBld(B.m,B.d,B.f);B.err=moveOk(B.m,B.d);renderPanel();}
function bCancel(){const P=PL,B=P.mvB;if(B)setBld(B.m,B.d0,B.f0);P.mvB=null;P.selB=null;}
function bPlace(){const P=PL,B=P.mvB;if(!B)return;B.err=moveOk(B.m,B.d);if(B.err){toast(B.err,2000);renderPanel();return;}const r=bRec(bKind(B.m));r.p=B.d.toArray();r.f=B.f.toArray();save();dust(B.m.position.clone(),B.d,0xd8c8a8,10);JUICE.stop=.05;toast(`🏗 ${BNAME[bKind(B.m)]}을(를) 옮겼어요`,1600);P.mvB=null;P.selB=null;renderPanel();}
function bldList(){const P=PL,o=[];if(P.labB)o.push([P.labB,7.6]);if(P.gate)o.push([P.gate,4.6]);Object.keys(P.bld||{}).forEach(k=>o.push([P.bld[k],BLD[k].col]));return o;}
function addBld(k,anim){const P=PL,g=S.bld[k],m=k==='warp'?gateMesh():vmesh(model(BLD[k].m).clone());if(k==='warp')P.warpG=m;const dir=new THREE.Vector3(...g.p),face=new THREE.Vector3(...g.f);gateBasis(m,dir,face);m.userData.dir=dir;m.userData.face=face;m.userData.bk=k;P.scene.add(m);P.bld=P.bld||{};P.bld[k]=m;if(anim){m.scale.set(1,.02,1);m.userData.rise=0;}if(k==='museum')setTimeout(musDisplay,0);return m;}
function doorOf(m,dist){const f=m.userData.face.clone().projectOnPlane(m.userData.dir).normalize(),ax=new THREE.Vector3().crossVectors(m.userData.dir,f).normalize();return {d:m.userData.dir.clone().applyAxisAngle(ax,dist/PR).normalize(),f};}
/* 워프게이트: 행성 Lv.3이 되면 저절로 생김 */
function anySpot(gap){const P=PL,d=new THREE.Vector3();for(let i=0;i<4000;i++){d.set(hash(i,71,S.seed)-.5,hash(i,72,S.seed)-.5,hash(i,73,S.seed)-.5).normalize();if(i<2500)d.lerp(P.pos,.6+hash(i,74,S.seed)*.35).normalize();const h=hgt(d);if(h<.9||h>3.6||hitDeco(d)||!canPlace(d,'mineGate'))continue;
  if(bldList().some(([m,r])=>m.userData.dir.angleTo(d)*PR<r+gap)||(P.ship&&P.ship.userData.dir.angleTo(d)*PR<10))continue;if(P.decoM.some(m=>!m.userData.off&&m.position.clone().normalize().angleTo(d)*PR<modelR(m.userData.deco.t)+5))continue;
  const f=P.pos.clone().sub(d).projectOnPlane(d);if(f.lengthSq()<1e-8)f.set(1,0,0).projectOnPlane(d);return {d:d.clone(),f:f.normalize().multiplyScalar(.05)};}return null;}
function ensureWarp(announce){if(!PL.scene||planetLv()<HPLACES[0].lv)return;S.bld=S.bld||{};if(S.bld.warp)return;const sp=placeGateSpot(BLD.warp.dist)||anySpot(BLD.warp.gap);if(!sp)return;S.bld.warp={p:sp.d.toArray(),f:sp.f.toArray()};save();const m=addBld('warp',!!announce);
  if(announce){burst(PL.scene,m.position.clone().addScaledVector(sp.d,3),0xb48aff,16);setTimeout(()=>{if(!$('#holo').hidden)return;holoTip('행성 한쪽에 <b>워프게이트</b>가 생겼어요! 게이트 앞에서 🌀 워프를 누르면 <b>사냥터</b>로 갈 수 있어요.');},1600);}}
async function buildBld(k){const P=PL,B=BLD[k];S.bld=S.bld||{};if(S.bld[k])return;if(!costOk(B.cost)){toast(`${B.n}을(를) 지으려면<br><small>${costTxt(B.cost)}</small>`,2400);return;}
  const sp=placeGateSpot(B.dist);if(!sp){toast('주변이 좁아서 지을 수 없어요<br><small>조금 넓은 곳으로 가 봐요</small>');return;}
  Object.entries(B.cost).forEach(([q,n])=>S.mat[q]-=n);S.bld[k]={p:sp.d.toArray(),f:sp.f.toArray()};save();faceTo(sp.d.clone().sub(P.pos));const m=addBld(k,true);renderPanel();
  for(let i=0;i<7;i++){await wait(200);holdTool(P.me,'hammer');P.me.swing=1;dust(m.position.clone().addScaledVector(sp.d,.5),sp.d,0xd8c8b0,3);chips(m.position.clone().addScaledVector(sp.d,1.5),sp.d,0xa07040,3);}qEv('bld_'+k);if(k==='shop'){await wait(500);await shopArrival(m);}if(k==='museum'){await wait(500);await museumArrival(m);}}
/* 작업대: 광물 분해 · 가구 만들기 (망치질 + 상판 위 몽글한 연기) */
const WB={open:false,tab:'dec',busy:0};
const furnCost=q=>{const c={};Object.entries(q.c).forEach(([k,n])=>{c[k==='soil'?planetSoil().k:k==='fruit'?planetFruit().k:k]=n;});return c;};
function wbHTML(){const tb=(k,n)=>`<button class="pbtn mini ${WB.tab===k?'on':''}" data-a="wbTab" data-k="${k}">${n}</button>`;let b='';
  if(WB.tab==='dec'){const own=MIN_POOL.filter(q=>matN(q.k)>0);b=own.length?`<div class="grid">${own.map(q=>`<button class="card" data-a="wbDec" data-k="${q.k}" ${WB.busy?'disabled':''}><b>${q.i} ${q.n}</b><small>×${matN(q.k)} → ${q.el.join('·')}</small></button>`).join('')}</div>`:'<p class="hint">분해할 광물이 없어요 · 바위를 채광하거나 광산에서 캐요</p>';
    b='<p class="hint" style="margin:0 0 6px">광물 1개를 망치로 부수면 들어 있는 원소가 1개씩 나와요</p>'+b;}
  else if(WB.tab==='tile'){const so=planetSoil(),sn=matN(so.k),L=['tile_soil',...FLAME.map(f=>'tile_'+f[0])];b=`<p class="hint" style="margin:0 0 6px">${so.i} ${so.n} 흙더미 1개 + 원소 1개 → 타일 ${TILE_N}장 · 원소의 불꽃 반응 색이 타일 색이 돼요 (흙더미 ×${sn})</p><div class="grid">${L.map(k=>{const it=ITEMS[k],ok=sn>=1&&(!it.el||(S.el[it.el]||0)>=1);return `<button class="card ${ok?'':'off'}" data-a="wbTile" data-k="${k}" ${WB.busy||!ok?'disabled':''}><b><i style="display:inline-block;width:12px;height:12px;border:2px solid var(--line);background:${it.col||so.c};vertical-align:-1px"></i> ${it.n}</b><small>흙더미 1${it.el?` + ${it.el} 1`:''}</small><small>가진 것 ×${S.items[k]||0}</small></button>`;}).join('')}</div><p class="hint">만든 타일은 꾸미기 › 🪑 물건에서 놓아요 · 타일 옆에 놓으면 딱 붙어요</p>`;}
  else if(WB.tab==='fw'){b=`<p class="hint" style="margin:0 0 6px">원소마다 불꽃 색이 달라요 (불꽃 반응) · 원소 1 + 탄소 C 1 + 황 S 1 → 폭죽 3개</p><div class="grid">${Object.entries(FWC).map(([e,[n,c]])=>{const ok=['C','S',e].every(k=>(S.el[k]||0)>=1);return `<button class="card ${ok?'':'off'}" data-a="fwMake" data-k="${e}" ${ok?'':'disabled'}><b style="color:${c}">● ${n} 폭죽</b><small>${e} ${EL[e]} 1 · C 1 · S 1</small><small>가진 것 ×${(S.fw||{})[e]||0}</small></button>`;}).join('')}</div>`;}
  else if(WB.tab==='arche'){b=`<p class="hint" style="margin:0 0 6px">🌊 잠긴섬 재료(푸른 산호 · 종탑 조각)와 ✨ 내핵 재료(맥박 방울 · 🔶 핵 결정)로 만드는 특별한 가구예요</p>${[['sunk','🌊 잠긴섬 세트'],['core','✨ 내핵 세트']].map(([st,nm])=>`<h4 style="margin:6px 0 4px">${nm}</h4><div class="grid">${FURN.filter(q=>q.set===st).map(q=>{const c=furnCost(q),ok=costOk(c);return `<button class="card ${ok?'':'off'}" data-a="wbMake" data-k="${q.id}" ${WB.busy||!ok?'disabled':''}><b>${q.n}</b><small>${costTxt(c)}</small><small>가진 것 ×${S.items[q.id]||0}</small></button>`;}).join('')}</div>`).join('')}`;}
  else if(WB.tab==='deco'){const cur=seasonNow();b=`<p class="hint" style="margin:0 0 6px">벌목 계절 재료로 만들어요 · 그 계절에만 만들 수 있어요 · 🖼 표시는 방에서 벽에 걸려요</p><div class="grid">${['spring','summer','autumn','winter'].map(se=>FURN.filter(q=>q.g==='deco'&&q.s===se).map(q=>{const c=furnCost(q),inS=se===cur,ok=inS&&costOk(c);return `<button class="card ${ok?'':'off'}" data-a="wbMake" data-k="${q.id}" ${WB.busy||!ok?'disabled':''}><b>${q.w?'🖼 ':''}${q.n}</b><small>${SEASON_KO[se]}${inS?' · 지금 계절':' · 🔒 그 계절에만'}</small><small>${costTxt(c)}</small><small>가진 것 ×${S.items[q.id]||0}</small></button>`;}).join('')).join('')}</div>`;}
  else{const PR_=WB.tab==='prop';b=`<div class="grid">${FURN.filter(q=>q.g!=='deco'&&q.g!=='arche'&&(q.g==='prop')===PR_&&(!q.s||q.s===seasonNow()||S.items[q.id])).map(q=>{const c=furnCost(q),ok=costOk(c);return `<button class="card ${ok?'':'off'}" data-a="wbMake" data-k="${q.id}" ${WB.busy||!ok?'disabled':''}><b>${q.n}</b><small>${costTxt(c)}</small><small>가진 것 ×${S.items[q.id]||0}</small></button>`;}).join('')}</div><p class="hint">만든 가구는 집(실험실) 안 꾸미기나 행성 꾸미기에서 놓아요 · 옷장은 안팎 어디든</p>`;}
  return `<div class="row" style="justify-content:space-between"><h3 style="margin:0">🔨 작업대</h3><button class="pbtn mini" data-a="wbX">닫기</button></div><div class="row" style="margin:6px 0">${tb('dec','🪨 광물 분해')}${tb('furn','🪑 가구')}${tb('prop','🏡 소품')}${tb('deco','🎀 계절 장식')}${ST().end?tb('arche','✨ 아르케'):''}${tb('tile','🟫 타일 만들기')}${tb('fw','🎆 폭죽')}</div>${b}`;}
async function wbHammer(){const P=PL,m=P.bld&&P.bld.wb;if(!m)return;WB.busy=1;renderPanel();faceTo(m.userData.dir.clone().sub(P.pos));const top=m.position.clone().addScaledVector(m.userData.dir,3.4);
  for(let i=0;i<4;i++){holdTool(P.me,'hammer');P.me.swing=1;await wait(150);JUICE.stop=.04;chips(top,m.userData.dir,0x9aa4ac,2);for(let k=0;k<2;k++)WB.puffs.push(wbPuff(top));await wait(160);}
  WB.busy=0;}
WB.puffs=[];function wbPuff(at){const m=new THREE.Mesh(new THREE.SphereGeometry(.45,10,8),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85}));const u=PL.bld.wb.userData.dir;m.position.copy(at).add(new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(1.2));PL.scene.add(m);return {m,t:0,u};}
function stepWB(dt){for(let i=WB.puffs.length-1;i>=0;i--){const f=WB.puffs[i];f.t+=dt;f.m.position.addScaledVector(f.u,dt*1.6);f.m.scale.setScalar(1+f.t*1.4);f.m.material.opacity=.85*(1-f.t/1.4);if(f.t>1.4){PL.scene.remove(f.m);WB.puffs.splice(i,1);}}
  if(WB.open&&PL.bld&&PL.bld.wb&&PL.bld.wb.userData.dir.angleTo(PL.pos)*PR>9){WB.open=false;renderPanel();}if(MUS.open&&PL.bld&&PL.bld.museum&&PL.bld.museum.userData.dir.angleTo(PL.pos)*PR>12){MUS.open=false;renderPanel();}}
async function wbDec(k){if(WB.busy)return;const q=MIN_POOL.find(x=>x.k===k);if(!q||matN(k)<1)return;await wbHammer();S.mat[k]--;const bm=hasPerk('bot')?2:1;q.el.forEach(e=>S.el[e]=(S.el[e]||0)+bm);save();popIcon('⚛');toast(`🔨 ${q.n}을(를) 분해했어요<br><small>${q.el.map(e=>'+'+e+(bm>1?'×2':'')).join(' ')}</small>`,2000);qEv('decomp');renderPanel();}
/* ═════ 재봉틀: 계절 재료 → 옷 ═════ */
const SEWP={open:false};
/* 12-11 옷 얻는 법: 기본 옷은 그대로 · 계절 재료(벌목 계절 재료)가 드는 옷은 재봉틀로만 · 나머지는 상점(로비)에서만 */
const sewSeas=q=>!!q.s||Object.keys(q.c||{}).some(m=>Object.values(CHOP_S).some(L=>L.includes(m)));
const SEASON_KO={spring:'🌸 봄',summer:'☀️ 여름',autumn:'🍁 가을',winter:'❄️ 겨울'};
function clBag(){if(!S.cloth){S.cloth={};Object.keys(S.sew||{}).forEach(k=>S.cloth[k]=1);}return S.cloth;}
const clN=k=>clBag()[k]||0;
const elOk=e=>Object.entries(e||{}).every(([k,n])=>(S.el[k]||0)>=n),elTxt=e=>Object.entries(e||{}).map(([k,n])=>`⚛ ${k} ${EL[k]} ${S.el[k]||0}/${n}`).join(' · ');
const sewWorn=q=>S.look[q.g]===q.k;
function lookFix(){let ch=0;SEW.forEach(q=>{if(S.look[q.g]===q.k&&clN(q.k)<1){S.look[q.g]=q.g==='fit'?'overall':'none';ch=1;}});if(ch){save();rebuildChar();}}
function sewHTML(){const cur=seasonNow(),tab=SEWP.tab||'fit',tb=(k,[i,n])=>`<button class="pbtn mini ${tab===k?'on':''}" data-a="sewTab" data-k="${k}">${i} ${n}</button>`;
  const b=SEW.filter(q=>q.g===tab&&sewSeas(q)).map(q=>{const own=clN(q.k),lk=q.u&&!q.u(),ok=!lk&&costOk(q.c)&&elOk(q.e),worn=sewWorn(q);if(lk&&!own)return `<div class="card off"><b>🔒 ${q.n}</b><small>${q.uh}</small></div>`;
    return `<div class="card ${own||ok?'':'off'}"><b>${SEW_G[q.g][0]} ${q.n}</b><small>${q.s?SEASON_KO[q.s]+' 재료'+(q.s===cur?' · 지금 계절':''):'언제나'} · 가진 것 ${own}</small><small>${costTxt(q.c)}${q.e?' · '+elTxt(q.e):''}</small><div class="row"><button class="pbtn mini" data-a="sewMake" data-k="${q.k}" ${ok&&!sewBusy?'':'disabled'}>🧵 만들기</button>${own?`<button class="pbtn mini ${worn?'on':''}" data-a="sewWear" data-k="${q.k}">${worn?'벗기':'입기'}</button>`:''}</div></div>`;}).join('');
  return `<div class="row" style="justify-content:space-between"><h3 style="margin:0">🧵 재봉틀</h3><button class="pbtn mini" data-a="sewX">닫기</button></div><div class="row" style="margin:6px 0">${Object.entries(SEW_G).map(([k,v])=>tb(k,v)).join('')}</div><p class="hint" style="margin:0 0 6px">계절 재료(벌목할 때 나오는 계절 재료)가 드는 옷만 여기서 지어요 · 다른 옷은 🏪 상점 로비에게서 사요 · 여러 벌 만들어 거래소에 팔 수도 있어요</p><div class="grid">${b}</div>`;}
let sewBusy=0;
/* ── 🍳 요리 (조리대) ── 효과: hp 회복 / spd 5분 이동 ×1.2 / luck 5분 채광·벌목 30% 한 개 더 */
var COOK=[{k:'jam',n:'과일잼',i:'🍯',c:{fruit:3},f:{hp:40}},{k:'pie',n:'과일 파이',i:'🥧',c:{fruit:2,log:1},f:{hp:60}},
 {k:'petalTea',n:'벚꽃차',i:'🍵',s:'spring',c:{petal:2,bud:1},f:{spd:1}},{k:'budSalad',n:'새순 샐러드',i:'🥗',s:'spring',c:{bud:3},f:{hp:50}},{k:'seedRice',n:'꽃씨 주먹밥',i:'🍙',s:'spring',c:{seed:2,petal:1},f:{luck:1}},
 {k:'sapIce',n:'수액 빙수',i:'🍧',s:'summer',c:{sap:2,leafG:1},f:{spd:1}},{k:'leafWrap',n:'초록잎 쌈',i:'🥬',s:'summer',c:{leafG:3,fruit:1},f:{hp:60}},{k:'sapCandy',n:'수액 사탕',i:'🍬',s:'summer',c:{sap:3},f:{luck:1}},
 {k:'acornJelly',n:'도토리묵',i:'🟫',s:'autumn',c:{acorn:3},f:{hp:60}},{k:'mapleCookie',n:'단풍잎 쿠키',i:'🍪',s:'autumn',c:{maple:2,fruit:1},f:{luck:1}},{k:'pineTea',n:'솔방울차',i:'☕',s:'autumn',c:{pinecone:2,twig:1},f:{spd:1}},
 {k:'snowIce',n:'눈꽃 빙수',i:'🍨',s:'winter',c:{snowflake:3,fruit:1},f:{spd:1}},{k:'icicleCandy',n:'고드름 사탕',i:'🍭',s:'winter',c:{icicle:3},f:{luck:1}},{k:'warmStew',n:'따끈 과일찜',i:'🍲',s:'winter',c:{fruit:2,twig:2},f:{hp:80}}];
const COOKP={open:false,tab:'make'};let cookBusy=0;const foodBag=()=>(S.food=S.food||{});
const buffOn=k=>!!(S&&S.buff&&S.buff[k]>Date.now());
const cookFx=q=>q.f.hp?`❤ HP +${q.f.hp}`:q.f.spd?'👟 5분 동안 더 빨리 걸어요':'🍀 5분 동안 채광·벌목 때 가끔 하나 더';
const favDish=v=>COOK[Math.floor(hash(v.id.length*7,v.n.charCodeAt(0),11)*COOK.length)%COOK.length].k;
function cookHTML(){const cur=seasonNow(),tab=COOKP.tab,F=foodBag(),tb=(k,n)=>`<button class="pbtn mini ${tab===k?'on':''}" data-a="cookTab" data-k="${k}">${n}</button>`;let b='';
  if(tab==='make')b=`<div class="grid">${COOK.map(q=>{const c=furnCost(q),inS=!q.s||q.s===cur,ok=inS&&costOk(c);return `<div class="card ${ok?'':'off'}"><b>${q.i} ${q.n}</b><small>${q.s?SEASON_KO[q.s]+(inS?' · 지금 계절':' · 🔒 그 계절에만'):'언제나'} · 가진 것 ${F[q.k]||0}</small><small>${costTxt(c)}</small><small>${cookFx(q)}</small><button class="pbtn mini" data-a="cookMake" data-k="${q.k}" ${ok&&!cookBusy?'':'disabled'}>🍳 만들기</button></div>`;}).join('')}</div>`;
  else b=foodHTML();
  return `<div class="row" style="justify-content:space-between"><h3 style="margin:0">🍳 조리대</h3><button class="pbtn mini" data-a="cookX">닫기</button></div><div class="row" style="margin:6px 0">${tb('make','🍳 요리하기')}${tb('eat','🍽 내 요리')}</div><p class="hint" style="margin:0 0 6px">계절 재료와 과일로 요리해요 · 먹으면 힘이 나고, 주민 ♥ 탭에서 선물하면 하트가 올라요${hasPerk('snow')?' · 🐧 펭귄 요리사 덕분에 한 접시 더!':''}</p>${b}`;}
function foodHTML(){const F=foodBag(),L=COOK.filter(q=>F[q.k]>0);const bf=['spd','luck'].filter(buffOn).map(k=>`${k==='spd'?'👟 빨리 걷기':'🍀 행운'} ${Math.ceil((S.buff[k]-Date.now())/60000)}분`).join(' · ');
  return (bf?`<p class="hint" style="margin:0 0 6px">지금 효과: ${bf}</p>`:'')+(L.length?`<div class="row">${L.map(q=>`<span class="el" style="background:#fff0e0">${q.i} ${q.n} ×${F[q.k]} <button class="pbtn mini" data-a="eat" data-k="${q.k}">먹기</button></span>`).join('')}</div>`:'<small>아직 요리가 없어요 · 조리대에서 만들어요</small>');}
async function cookMake(k){if(cookBusy)return;const q=COOK.find(x=>x.k===k);if(!q||(q.s&&q.s!==seasonNow()))return;const c=furnCost(q);if(!costOk(c))return;cookBusy=1;renderPanel();
  for(let i=0;i<3;i++){sfx('ui');await wait(200);}Object.entries(c).forEach(([m,n])=>S.mat[m]-=n);const n=hasPerk('snow')?2:1;foodBag()[k]=(foodBag()[k]||0)+n;cookBusy=0;cntAdd('cook');save();popIcon(q.i);toast(`🍳 <b>${q.n}</b> ${n>1?n+'접시를':'을(를)'} 만들었어요!<br><small>${cookFx(q)}</small>`,2200);renderPanel();}
function foodGift(id){const v=villL().find(q=>q.id===id),F=foodBag();if(!v)return;const f=S.fr[id]=S.fr[id]||{h:0,d:''};if(f.fd===kday())return;const fav=favDish(v),k=F[fav]>0?fav:(COOK.find(q=>F[q.k]>0)||{}).k;if(!k)return;
  F[k]--;f.fd=kday();const h0=f.h,love=k===fav;f.h=Math.min(10,f.h+(love?2:1));const q=COOK.find(x=>x.k===k);const o=PL.vill&&PL.vill.find(x=>x.v===v);if(o)say(o,love?`${q.i} 이거 제일 좋아해! 최고야!`:`${q.i} 맛있겠다, 고마워!`);
  toast(`🍱 ${esc(v.n)}에게 <b>${q.n}</b>을(를) 줬어요 ♥+${love?2:1}${love?'<br><small>제일 좋아하는 요리였어요!</small>':`<br><small>${esc(v.n)}이(가) 좋아하는 요리: ${(COOK.find(x=>x.k===fav)||{}).n}</small>`}`,2400);
  [[3,'flower'],[6,'fountain'],[10,'statue']].forEach(([n,it])=>{if(h0<n&&f.h>=n){S.items[it]=(S.items[it]||0)+1;setTimeout(()=>toast(`🎁 ${v.n}이(가) 답례로 <b>${ITEMS[it].n}</b>을(를) 줬어요!`,2600),400);heartTalk(v,n);}});qEv('friend');save();renderPanel();}
function eatFood(k){const q=COOK.find(x=>x.k===k),F=foodBag();if(!q||!(F[k]>0))return;F[k]--;
  if(q.f.hp){/* PIXELFX-PC */try{const sc=curTab==='hunt'?HT:curTab==='planet'?PL:null;if(window.__pcfx&&sc&&sc.scene){const at=curTab==='hunt'?HT.pos.clone().add(new THREE.Vector3(0,1.5,0)):PL.me.g.position.clone().addScaledVector(PL.pos.clone().normalize(),1.5);__pcfx.heal(sc.scene,bendP(at));}}catch(e){}if(S.mhp!=null)S.mhp=Math.min(100,S.mhp+q.f.hp);if(typeof HT!=='undefined'&&HT&&HT.hp!=null)HT.hp=Math.min(hpMax(),HT.hp+q.f.hp);try{heatHud();}catch(e){}}
  else{S.buff=S.buff||{};const key=q.f.spd?'spd':'luck';S.buff[key]=Math.max(Date.now(),S.buff[key]||0)+5*60000;}
  save();popIcon(q.i);sfx('pick');toast(`${q.i} <b>${q.n}</b>을(를) 먹었어요! 냠냠<br><small>${cookFx(q)}</small>`,2000);renderPanel();}
async function sewMake(k){if(sewBusy)return;const q=SEW.find(x=>x.k===k);if(!q||!sewSeas(q)||(q.u&&!q.u())||!costOk(q.c)||!elOk(q.e))return;sewBusy=1;renderPanel();
  for(let i=0;i<3;i++){sfx('ui');await wait(180);}
  Object.entries(q.c).forEach(([m,n])=>S.mat[m]-=n);Object.entries(q.e||{}).forEach(([m,n])=>S.el[m]-=n);clBag()[k]=clN(k)+1;sewBusy=0;save();popIcon('🧵');toast(`🧵 <b>${q.n}</b>을(를) 지었어요!<br><small>옷장에도 들어갔어요 · 거래소에 올려 팔 수도 있어요</small>`,2200);qEv('sew');renderPanel();}
function sewWear(k){const q=SEW.find(x=>x.k===k);if(!q||clN(k)<1)return;const f=q.g;S.look[f]=S.look[f]===k?(f==='fit'?'overall':'none'):k;save();rebuildChar();renderPanel();}
const TILE_N=2;
async function wbTile(k){if(WB.busy)return;const it=ITEMS[k],so=planetSoil();if(matN(so.k)<1||(it.el&&(S.el[it.el]||0)<1))return;await wbHammer();S.mat[so.k]--;if(it.el)S.el[it.el]--;S.items[k]=(S.items[k]||0)+TILE_N;save();popIcon('🟫');toast(`🔨 <b>${it.n}</b> ${TILE_N}장을 만들었어요!${it.el?`<br><small>${it.d}</small>`:''}`,2200);qEv('furn');renderPanel();}
async function wbMake(id){if(WB.busy)return;const q=FURN.find(x=>x.id===id),c=furnCost(q);if(!costOk(c))return;await wbHammer();Object.entries(c).forEach(([k,n])=>S.mat[k]-=n);S.items[id]=(S.items[id]||0)+1;save();popIcon('🪑');toast(`🔨 <b>${q.n}</b>을(를) 만들었어요!<br><small>가방에 들어갔어요</small>`,2000);qEv('furn');renderPanel();}
/* ═════ 실험실(집 겸용) 건물 ═════ */
const LABB_COST={stone:10,ore:6};
const oreHave=()=>planetMin().reduce((a,q)=>a+((S.mat||{})[q.k]||0),0);
const canLabB=()=>((S.mat||{}).stone||0)>=LABB_COST.stone&&oreHave()>=LABB_COST.ore;
function addLabB(anim){const P=PL,g=S.labB,m=vmesh(model('labHouse').clone());const dir=new THREE.Vector3(...g.p),face=new THREE.Vector3(...g.f);gateBasis(m,dir,face);m.userData.dir=dir;m.userData.face=face;P.scene.add(m);P.labB=m;if(anim){m.scale.set(1,.02,1);m.userData.rise=0;}return m;}
async function buildLabB(){const P=PL;if(S.labB)return;if(!canLabB()){toast(`🪨 돌 ${LABB_COST.stone}개 + ⛏ 광석 ${LABB_COST.ore}개가 필요해요<br><small>지금 돌 ${(S.mat||{}).stone||0} · 광석 ${oreHave()} (광산에서 캐요)</small>`,2400);return;}
  const sp=placeGateSpot(10);if(!sp){toast('주변이 좁아서 지을 수 없어요<br><small>조금 넓은 곳으로 가 봐요</small>');return;}
  S.mat.stone-=LABB_COST.stone;let need=LABB_COST.ore;planetMin().slice().sort((a,b)=>(S.mat[b.k]||0)-(S.mat[a.k]||0)).forEach(q=>{const t=Math.min(need,S.mat[q.k]||0);S.mat[q.k]=(S.mat[q.k]||0)-t;need-=t;});
  S.labB={p:sp.d.toArray(),f:sp.f.toArray()};save();faceTo(sp.d.clone().sub(P.pos));const m=addLabB(true);renderPanel();
  for(let i=0;i<8;i++){await wait(200);holdTool(P.me,'pick');P.me.swing=1;dust(m.position.clone().addScaledVector(sp.d,.5),sp.d,0xd8d8e0,3);chips(m.position.clone().addScaledVector(sp.d,2),sp.d,0x9aa4ac,3);}qEv('lab');}
/* 실험실 안: 바닥·세 벽(바깥은 검게) · 작업책상 · 현관 */
let RM={};const RMS={},RW=11,RD=8;
function initRoom(kind='lab'){const scene=new THREE.Scene();scene.background=new THREE.Color(0x000000);const cam=new THREE.PerspectiveCamera(42,1,.5,300);
  const h=new THREE.HemisphereLight(0xfff4e8,0x5a4a3a,.42*Math.PI);scene.add(h);scene.userData.hemi=h;const l=new THREE.PointLight(0xffe0b0,22,60,1.4);l.position.set(0,12,2);scene.add(l);
  const d=new THREE.DirectionalLight(0xffffff,.9);d.position.set(-6,14,10);d.castShadow=true;d.shadow.mapSize.set(1024,1024);Object.assign(d.shadow.camera,{left:-16,right:16,top:16,bottom:-16,far:60});scene.add(d);
  const fl=new THREE.Mesh(new THREE.BoxGeometry(RW*2,.4,RD*2),toonMat({map:(()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');for(let y=0;y<32;y++){g.fillStyle=y%8===0?'#8a5a32':(Math.floor(y/8)%2?'#c48a58':'#b87e4e');g.fillRect(0,y,32,1);}return tex(c);})()}));fl.position.y=-.2;fl.receiveShadow=true;scene.add(fl);
  const wm=toonMat({color:0xf0e6d6}),WS={b:[],l:[],r:[]};[[0,4,-RD,RW*2,8,.6,'b'],[-RW,4,0,.6,8,RD*2,'l'],[RW,4,0,.6,8,RD*2,'r']].forEach(([x,y,z,w,hh,dd,k])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,hh,dd),wm);m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);WS[k].push(m);});
  const base=toonMat({color:0xa8784a});[[0,.4,-RD+.4,RW*2,.8,.2]].forEach(([x,y,z,w,hh,dd])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,hh,dd),base);m.position.set(x,y,z);scene.add(m);});
  const mat=new THREE.Mesh(new THREE.BoxGeometry(4,.06,2.4),toonMat({color:0x4a7fd0}));mat.position.set(0,.03,RD-1.4);scene.add(mat);{const ex=exitDoor(2.75);ex.position.set(0,0,RD-1.4);scene.add(ex);}
  let desk=null;if(kind==='lab'){desk=vmesh(model('desk').clone());desk.position.set(0,0,-RD+2.2);desk.castShadow=true;scene.add(desk);}
  else if(kind==='shop'){/* 상점 안: 계산대 · 뒤 선반 · 점원 로봇 */wm.color.set(0xdff0f6);[-6.5,-3,3,6.5].forEach(x=>{const m=vmesh(model('shelf').clone());m.position.set(x,0,-RD+1.2);m.scale.set(1.1,1.2,1.2);scene.add(m);});
    desk=vmesh(new Geo().add(BOX(10,2.4,1.8),'#c08a58',{p:[0,1.2,0]}).add(BOX(10.4,.3,2.2),'#f4ecd8',{p:[0,2.55,0]}).add(BOX(1.2,.8,.9),'#3a3a4a',{p:[-1.4,3.1,0]}).add(BOX(.9,.5,.1),'#8ff7ff',{p:[-1.4,3.2,-.46]}).add(SPH(.45,10,8),'#ffd84a',{p:[-4.4,2.9,0],j:0}).add(BOX(.2,1.6,2.2),'#a8784a',{p:[0,3.4,0]}).add(BOX(1.6,.12,1.1),'#7a5ad8',{p:[4.3,2.76,0]}).add(BOX(1.1,.7,.08),'#2a2a3a',{p:[1.6,3.15,-.3],r:[-.3,0,0]}).add(BOX(.95,.55,.02),'#7affb0',{p:[1.6,3.16,-.35],r:[-.3,0,0]}).build());desk.position.set(0,0,-RD+4.2);desk.castShadow=true;scene.add(desk);
    [[-8.4,-2,0],[8.4,1,.3]].forEach(([x,z,r])=>{const m=vmesh(model('crate').clone());m.position.set(x,0,z);m.rotation.y=r;scene.add(m);});}
  else if(isMus(kind)){wm.color.set(HALLS[hallOf(kind)].c);}
  else if(isCore(kind)){wm.color.set(0xd9b458);fl.material=toonMat({color:0x7a6440});h.color.set(0xffe8a8);}
  else{/* 창고 안: 뒤쪽 선반 줄 · 나무 상자 */wm.color.set(0xd8c0a0);[-6,-2,2,6].forEach(x=>{const m=vmesh(model('shelf').clone());m.position.set(x,0,-RD+1.2);m.scale.set(1.15,1.2,1.2);scene.add(m);});
    [[-8.4,-2,0],[-8.6,.4,.4],[8.2,-1.5,.2],[8.4,1.2,-.3]].forEach(([x,z,r])=>{const m=vmesh(model('crate').clone());m.position.set(x,0,z);m.rotation.y=r;scene.add(m);});}
  const me=makeChar(S.look);scene.add(me.g);
  const R={kind,scene,cam,me,desk,ws:WS,camA:0,camAT:0,pos:new THREE.Vector2(0,RD-2),face:Math.PI,work:false,deco:false,puffs:[],dm:[],ghost:null};if(isMus(kind))museumRoom(scene,R,hallOf(kind));if(isCore(kind))coreRoom(scene,R,coreN(kind));if(kind==='shop'){const c=makeClerk(),d=makeTrader();c.g.position.set(-3,0,-RD+2.4);d.g.position.set(3,0,-RD+2.4);scene.add(c.g);scene.add(d.g);R.npcs=[c,d];}RMS[kind]=R;RM=R;SC.room=R;if(kind==='lab')(S.roomDeco||[]).forEach(d=>addRoomDeco(d));return R;}
/* 집(실험실) 안 꾸미기: 바닥에 가구 놓기 · 눌러서 치우기 */
const roomScale=t=>ITEMS[t]&&ITEMS[t].furn?1:.55;
const roomY=t=>t==='sewing'?2.45:WALLD.has(t)?2.2:0;
function addRoomDeco(d){const R=RMS.lab,m=vmesh(model(d.t,WALLD.has(d.t)?50:d.vr||0).clone());m.position.set(d.x,roomY(d.t),d.z);m.rotation.y=d.r||0;m.scale.setScalar(roomScale(d.t));m.userData.rd=d;R.scene.add(m);R.dm.push(m);return m;}
const roomR=t=>modelR(t)*roomScale(t)*.7;
function roomBlocked(x,z,skip){const R=RM;if(R.kind==='lab'&&Math.abs(x)<4.6&&z<-RD+4.4)return true;if(R.kind==='store'&&Math.abs(x)<8.4&&z<-RD+3.4)return true;if(R.kind==='shop'&&Math.abs(x)<5.6&&z<-RD+5.6)return true;if(isCore(R.kind)&&coreBlocked(R,x,z))return true;if(isMus(R.kind)){if((R.ped||[]).some(p=>Math.abs(x-p.x)<1.25&&Math.abs(z-p.z)<1.05))return true;if(R.cur&&Math.hypot(x+5.5,z-(RD-3.4))<1.1)return true;if(R.hall===0&&Math.hypot(x-2,z+2)<1.7)return true;}
  for(const m of R.dm){if(m===skip)continue;const d=m.userData.rd;if(d.t==='rug'||WALLD.has(d.t))continue;if(Math.hypot(x-d.x,z-d.z)<roomR(d.t)+.7)return true;}return false;}
function roomGhost(t){const R=RM;if(R.ghost){R.scene.remove(R.ghost);R.ghost=null;}R.ghostT=t;if(!t)return;R.ghost=new THREE.Mesh(model(t,WALLD.has(t)?50:0),GHOST_OK);R.ghost.scale.setScalar(roomScale(t));R.gp=new THREE.Vector2(R.pos.x+Math.sin(R.face)*3,R.pos.y+Math.cos(R.face)*3);R.gr=0;R.scene.add(R.ghost);}
function roomTable(p){return RM.dm.find(m=>m.userData.rd.t==='table'&&Math.hypot(p.x-m.userData.rd.x,p.y-m.userData.rd.z)<2.2&&!RM.dm.some(o=>o.userData.rd.t==='sewing'&&Math.hypot(o.userData.rd.x-m.userData.rd.x,o.userData.rd.z-m.userData.rd.z)<.1));}
function roomGhostOk(){const R=RM,t=R.ghostT,p=R.gp,r=roomR(t);if(WALLD.has(t)){p.y=-RD+.35;R.gr=0;if(Math.abs(p.x)>RW-1.8)return false;return R.dm.every(m=>{const d=m.userData.rd;return !WALLD.has(d.t)||Math.abs(p.x-d.x)>2.8;});}if(t==='sewing'){const tb=roomTable(p);if(tb){p.set(tb.userData.rd.x,tb.userData.rd.z);}return !!tb;}if(Math.abs(p.x)>RW-r-.4||p.y<-RD+r+.4||p.y>RD-2.8)return false;if(R.kind==='lab'&&Math.abs(p.x)<4.6+r&&p.y<-RD+4.4+r)return false;if(t!=='rug'&&Math.hypot(p.x-R.pos.x,p.y-R.pos.y)<r+.6)return false;
  return R.dm.every(m=>{const d=m.userData.rd;return t==='rug'||d.t==='rug'||WALLD.has(d.t)||Math.hypot(p.x-d.x,p.y-d.z)>roomR(t)+roomR(d.t)+.2;});}
function roomPlace(){const R=RM,t=R.ghostT;if(!t||!(S.items[t]>0))return;if(!roomGhostOk()){toast(t==='sewing'?'🧵 재봉틀은 <b>둥근 탁자</b> 위에만 올릴 수 있어요':'여기에는 놓을 수 없어요<br><small>벽·책상·다른 가구와 너무 가까워요</small>');return;}
  S.items[t]--;const d={t,x:+R.gp.x.toFixed(2),z:+R.gp.y.toFixed(2),r:R.gr||0,vr:Math.floor(rnd()*4)};S.roomDeco=S.roomDeco||[];S.roomDeco.push(d);const m=addRoomDeco(d);burst(R.scene,m.position.clone().setY(1),0xffffff,6);save();qEv('roomDeco');if(!(S.items[t]>0))roomGhost(null);renderPanel();}
function roomRemove(){const R=RM,m=R.sel;if(!m)return;const d=m.userData.rd;if(d.t==='table'){const sw=R.dm.find(o=>o.userData.rd.t==='sewing'&&Math.hypot(o.userData.rd.x-d.x,o.userData.rd.z-d.z)<.1);if(sw){toast('🧵 탁자 위 재봉틀을 먼저 치워 주세요');return;}}S.roomDeco.splice(S.roomDeco.indexOf(d),1);R.scene.remove(m);R.dm.splice(R.dm.indexOf(m),1);S.items[d.t]=(S.items[d.t]||0)+1;R.sel=null;save();renderPanel();}
function tapRoom(cx,cy){const R=RM;if(!R.scene)return;const r=rayAt(cx,cy,R.cam);
  if(R.deco&&R.ghost){const pt=new THREE.Vector3();if(r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),pt))R.gp.set(pt.x,pt.z);return;}
  if(R.deco){const h=r.intersectObjects(R.dm,true)[0];if(h){let m=h.object;while(m&&!m.userData.rd)m=m.parent;if(m){if(R.sel)R.sel.scale.setScalar(roomScale(R.sel.userData.rd.t));R.sel=m;renderPanel();return;}}if(R.sel){R.sel.scale.setScalar(roomScale(R.sel.userData.rd.t));R.sel=null;renderPanel();}return;}
  const pt=new THREE.Vector3();if(r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),pt)&&!roomBlocked(pt.x,pt.z))R.goto=new THREE.Vector2(clamp(pt.x,-RW+1.2,RW-1.2),clamp(pt.z,-RD+1.2,RD-.8));}
/* 창고: 가방 ↔ 창고 넣고 빼기 */
const STORE_CATS=[['mat','재료',()=>MAT_ALL()],['sea','해양생물',()=>SEA_POOL],['sub','물질',()=>RECIPES.map(r=>({k:r.k,n:r.n,i:'🧪'}))],['items','만든 것',()=>Object.keys(ITEMS).map(k=>({k,n:ITEMS[k].n,i:ITEMS[k].furn?'🪑':'🌱'}))],['el','원소',()=>Object.keys(EL).map(k=>({k,n:k,i:'⚛'}))]];
let storeCat='mat';
function storeHTML(){S.store=S.store||{};const C=STORE_CATS.find(c=>c[0]===storeCat),bag=S[storeCat]||{},st=S.store[storeCat]||{},list=C[2]();
  const row=(q,n,dir)=>`<button class="card" data-a="stMove" data-k="${q.k}" data-v="${dir}"><b>${q.i} ${q.n}</b><small>×${n} ${dir==='in'?'→ 창고':'→ 가방'}</small></button>`;
  const L1=list.filter(q=>(bag[q.k]||0)>0),L2=list.filter(q=>(st[q.k]||0)>0);
  return `<div class="row" style="justify-content:space-between"><h3 style="margin:0">📦 창고</h3><button class="pbtn mini" data-a="workX">닫기</button></div>
   <div class="row" style="margin:6px 0">${STORE_CATS.map(c=>`<button class="pbtn mini ${storeCat===c[0]?'on':''}" data-a="stCat" data-k="${c[0]}">${c[1]}</button>`).join('')}</div>
   <div class="row" style="align-items:flex-start;gap:8px"><div style="flex:1;min-width:0"><small>🎒 가방 (누르면 1개 넣기)</small><div class="grid">${L1.map(q=>row(q,bag[q.k],'in')).join('')||'<small>비었어요</small>'}</div></div>
   <div style="flex:1;min-width:0"><small>📦 창고 (누르면 1개 빼기)</small><div class="grid">${L2.map(q=>row(q,st[q.k],'out')).join('')||'<small>비었어요</small>'}</div></div></div>
   <div class="row" style="margin-top:6px"><button class="pbtn mini" data-a="stAll" data-v="in">가방 → 창고 모두</button><button class="pbtn mini" data-a="stAll" data-v="out">창고 → 가방 모두</button></div>
   <p class="hint">다른 내 행성 창고와 주고받기는 서버를 연결한 뒤 열려요</p>`;}
function stMove(k,dir,all){S.store=S.store||{};const c=storeCat;S[c]=S[c]||{};S.store[c]=S.store[c]||{};const A=dir==='in'?S[c]:S.store[c],B=dir==='in'?S.store[c]:S[c];const keys=k?[k]:Object.keys(A).filter(x=>A[x]>0);
  keys.forEach(x=>{const n=all||!k?A[x]:1;if(!(A[x]>=n)||n<=0)return;A[x]-=n;B[x]=(B[x]||0)+n;});save();renderPanel();}
function stepRoom(dt){const M=RM;let iv=RM.work?{x:0,y:0}:inputVec();let mv=false;
  if(M.goto){const d=M.goto.clone().sub(M.pos);if(d.length()<.25){M.pos.copy(M.goto);M.goto=null;if(EXITING)M.face=0;}else{const n=d.normalize(),sp=9*mvK()*dt,st=Math.min(sp,M.goto.distanceTo(M.pos)),nx=M.pos.x+n.x*st,nz=M.pos.y+n.y*st;if(roomBlocked(nx,nz)&&!EXITING)M.goto=null;else{M.pos.set(nx,nz);M.face=Math.atan2(n.x,n.y);mv=true;}}}
  if(iv.x||iv.y){const ax=camAxes(M.cam,new THREE.Vector3(0,1,0)),d3=ax.f.multiplyScalar(iv.y).addScaledVector(ax.r,iv.x),dir=new THREE.Vector2(d3.x,d3.z).normalize(),sp=7*mvK()*dt;
    let nx=clamp(M.pos.x+dir.x*sp,-RW+1.2,RW-1.2),nz=clamp(M.pos.y+dir.y*sp,-RD+1.2,RD-.8);if(!roomBlocked(nx,nz)){M.pos.set(nx,nz);mv=true;}else if(!roomBlocked(nx,M.pos.y)){M.pos.x=nx;mv=true;}else if(!roomBlocked(M.pos.x,nz)){M.pos.y=nz;mv=true;}M.face=Math.atan2(dir.x,dir.y);M.goto=null;}
  M.me.g.position.set(M.pos.x,0,M.pos.y);M.me.g.rotation.y=M.face;animChar(M.me,dt,mv,9*legK());
  {const nr=innerWidth<innerHeight?1.5:1,C=CAMS.room;M.camA=(M.camA||0)+((M.camAT||0)-(M.camA||0))*Math.min(1,dt*7);const d=26.5*nr*C.z,h=Math.cos(C.p)*d,T=new THREE.Vector3(M.pos.x*.3,1,M.pos.y*.25-1.5);
    M.cam.position.set(T.x+Math.sin(M.camA)*h,T.y+Math.sin(C.p)*d,T.z+Math.cos(M.camA)*h);M.cam.lookAt(T);const cp=M.cam.position;
    if(M.ws){const hide={b:cp.z<-RD+1,l:cp.x<-RW+1,r:cp.x>RW-1};Object.keys(M.ws).forEach(k=>M.ws[k].forEach(m=>m.visible=!hide[k]));}}
  if(M.ghost){M.ghost.position.set(M.gp.x,roomY(M.ghostT),M.gp.y);M.ghost.rotation.y=M.gr||0;M.ghost.material=roomGhostOk()?GHOST_OK:GHOST_NO;}if(M.sel){const k=1+Math.sin(performance.now()/160)*.05;M.sel.scale.setScalar(roomScale(M.sel.userData.rd.t)*k);}
  if(isMus(M.kind))musMurmur(M,dt);if(isCore(M.kind))stepCore(M,dt);
  if(M.npcs&&!isMus(M.kind)){const now=performance.now()/1000;M.talkT=Math.max(0,(M.talkT||0)-dt);M.npcs.forEach((c,i)=>{animChar(c,dt,false);const on=M.talkT>0&&SHOP.who===(i?'mkt':'shop');c.armR.rotation.z=on?-2.2+Math.sin(now*10)*.4:Math.sin(now*1.3+i*2)*.08;c.head.rotation.y=Math.atan2(M.pos.x-c.g.position.x,M.pos.y-c.g.position.z)*.5;if(c.ant)c.ant.rotation.z=Math.sin(now*3)*.15;});}
  if(M.work&&M.kind==='lab'&&rnd()<dt*3){const m=new THREE.Mesh(new THREE.SphereGeometry(.3,8,6),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7}));m.position.set(-.4+rnd()*.4,5.6,-RD+2.4);M.scene.add(m);M.puffs.push({m,t:0});}
  for(let i=M.puffs.length-1;i>=0;i--){const f=M.puffs[i];f.t+=dt;f.m.position.y+=dt*1.5;f.m.scale.setScalar(1+f.t*1.5);f.m.material.opacity=.7*(1-f.t/1.6);if(f.t>1.6){M.scene.remove(f.m);M.puffs.splice(i,1);}}}
function roomActs(){if(RM.work||RM.deco)return [];const out=[],P=RM.pos;if(RM.kind==='lab'&&Math.abs(P.x)<5.5&&P.y<-RD+6.5)out.push(['work','⚗️','작업하기']);if(RM.kind==='store'&&Math.abs(P.x)<9&&P.y<-RD+6)out.push(['storeOpen','📦','창고 열기']);if(isMus(RM.kind)){if(P.x>RW-3.4&&Math.abs(P.y)<2.6)out.push(['musNext','🚪',HALLS[(RM.hall+1)%5].n.replace(' 전시실','')+'(으)로']);if(RM.cur&&Math.hypot(P.x+5.5,P.y-(RD-3.4))<3.4)out.push(['musTalk','💬','관장과 말하기']);const pd=(RM.ped||[]).find(p=>(S.museum||{})[p.q.k]&&Math.hypot(P.x-p.x,P.y-p.z)<2.1);if(pd){RM.near=pd;out.push(['musView','🔍','살펴보기']);}}if(RM.kind==='shop'&&Math.abs(P.x)<7&&P.y<-RD+8.5)out.push(P.x<0?['shopTalk','💬','로비와 말하기']:['mktTalk','💬','모아와 말하기']);if(isCore(RM.kind))coreActs(out,P);
  const w=RM.dm.find(m=>m.userData.rd.t==='wardrobe'&&Math.hypot(P.x-m.userData.rd.x,P.y-m.userData.rd.z)<3.6);if(w)out.push(['ward','👗','옷장 열기']);if(RM.dm.find(m=>m.userData.rd.t==='sewing'&&Math.hypot(P.x-m.userData.rd.x,P.y-m.userData.rd.z)<3.4))out.push(['sew','🧵','옷 만들기']);if(RM.dm.find(m=>m.userData.rd.t==='kitchen'&&Math.hypot(P.x-m.userData.rd.x,P.y-m.userData.rd.z)<3.8))out.push(['cook','🍳','요리하기']);if(Math.abs(P.x)<3&&P.y>RD-3)out.push(['leave','🚪','나가기']);return out;}
/* 오른쪽 🚪 나가기: 문까지 걸어간 뒤 화면 전환 (사냥터는 워프) */
let EXITING=0;const until=(fn,ms)=>new Promise(r=>{const t0=performance.now(),it=setInterval(()=>{if(fn()||performance.now()-t0>ms){clearInterval(it);r();}},50);});
async function exitHere(){if(ACT.busy||EXITING||cineOn)return;
  if(curTab==='mine'){EXITING=1;ACT.busy=1;const [mx,mz]=myCell(),ex=(GW-1)/2;MN.dig=null;
    if(!(mx===ex&&mz===GD-1)){const p=minePath(mx,mz,(a,b)=>a===ex&&b===GD-1);if(p){MN.path=p.slice(1);await until(()=>!MN.path.length,9000);}}
    MN.face=0;await wait(180);EXITING=0;ACT.busy=0;return exitMine();}
  if(curTab==='room'){EXITING=1;ACT.busy=1;RM.work=false;RM.deco=false;roomGhost(null);renderPanel();RM.goto=new THREE.Vector2(0,RD-1.2);await until(()=>!RM.goto,6000);RM.goto=null;await wait(150);EXITING=0;ACT.busy=0;return leaveLab();}
  if(curTab==='hunt')return warpTo('planet');}
function beamAt(scene,obj,col=0x9ff6ff){const g=new THREE.Group(),m=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,40,24,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.position.y=20;g.add(m);
  const r=new THREE.Mesh(new THREE.RingGeometry(1.2,2.4,32),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.y=.08;g.add(r);
  obj.updateMatrixWorld();obj.getWorldPosition(g.position);obj.getWorldQuaternion(g.quaternion);scene.add(g);return {g,m,r};}
const tween=(ms,fn)=>new Promise(res=>{const t0=performance.now(),st=now=>{const u=Math.min(1,(now-t0)/ms);fn(u);if(u<1)requestAnimationFrame(st);else res();};requestAnimationFrame(st);});
/* 사냥터 ↔ 행성: 빛기둥 워프 (캐릭터가 길게 늘어나며 빛 속으로 사라졌다가 나타남) */
async function warpTo(tab,arrive){if(ACT.busy)return;ACT.busy=1;cine(true);const fromTab=curTab,from=curTab==='hunt'?HT:PL,c=from.me;HT.held=false;
  const b=beamAt(from.scene,c.g);await tween(650,u=>{b.m.material.opacity=Math.min(.75,u*1.6);b.r.material.opacity=Math.min(.9,u*2);b.r.scale.setScalar(1+u*.8);b.m.scale.set(1-u*.55,1,1-u*.55);
    const k=u<.35?0:(u-.35)/.65;c.g.scale.set(1-k*.85,1+k*1.6,1-k*.85);c.g.position.y+=0;});
  await fadeTo(1,true,220);from.scene.remove(b.g);c.g.scale.set(1,1,1);if(tab==='hunt'&&!SC.hunt)initHunt();
  if(tab==='hunt'&&fromTab!=='hunt'){huntArrive();}
  if(tab==='planet'&&fromTab==='hunt'&&PL.warpG){const dr=doorOf(PL.warpG,4.5);PL.pos.copy(dr.d);PL.fwd.copy(dr.f).projectOnPlane(PL.pos).normalize();PL.camF.copy(PL.fwd).negate();PL.camInit=false;}
  if(arrive)arrive();setTabRaw(tab);await wait(60);
  const to=tab==='hunt'?HT:PL,c2=to.me;c2.g.scale.set(.15,2.6,.15);await wait(40);const b2=beamAt(to.scene,c2.g);b2.m.material.opacity=.75;b2.r.material.opacity=.9;/* PIXELFX-PC */if(window.__pcfx){const up=to===HT?new THREE.Vector3(0,1,0):PL.pos.clone().normalize();__pcfx.warp(to.scene,bendP(c2.g.position.clone().addScaledVector(up,1.6)));}
  fadeTo(0,true,380);await tween(700,u=>{const k=Math.min(1,u*1.5),e=1-Math.pow(1-k,3);c2.g.scale.set(.15+.85*e,2.6-1.6*e,.15+.85*e);b2.m.material.opacity=.75*(1-u);b2.r.material.opacity=.9*(1-u);b2.r.scale.setScalar(1.8-u*.8);});
  to.scene.remove(b2.g);c2.g.scale.set(1,1,1);cine(false);ACT.busy=0;ACT.k='';}
const enterLab=()=>enterRoom('lab');
async function enterRoom(kind){ACT.busy=1;cine(true);await fadeTo(1,false,400);RM=RMS[kind]||initRoom(kind);SC.room=RM;RM.pos.set(0,RD-2);RM.face=Math.PI;RM.work=false;RM.deco=false;RM.goto=null;setTabRaw('room');await fadeTo(0,false,400);cine(false);ACT.busy=0;ACT.k='';
  if(kind==='lab'&&!(S.tut&&S.tut.lab)){S.tut=S.tut||{};S.tut.lab=1;save();holoTip('여기가 실험실 겸 집이에요! 안쪽 <b>작업책상</b> 앞에서 ⚗ 버튼으로 조합·합성을 하고, 아래 <b>🪑 방 꾸미기</b>로 작업대에서 만든 가구를 놓을 수 있어요.');}
  if(kind==='shop'){moaPhoto(RM);coreMoa();}
  if(kind==='shop'&&!(S.tut&&S.tut.shop)){S.tut=S.tut||{};S.tut.shop=1;save();holoTip('상점이에요! 왼쪽 점원 로봇 <b>로비</b>에게 말을 걸면 물건을 사고팔 수 있어요. 오른쪽 <b>모아</b>는 <b>📈 거래소</b>(모든 친구에게 값을 정해 팔기)와 <b>🔁 교환소</b>(친구와 1:1 교환)를 맡고 있어요.');}
  if(kind==='store'&&!(S.tut&&S.tut.store)){S.tut=S.tut||{};S.tut.store=1;save();holoTip('창고예요! 안쪽 선반 앞에서 <b>📦 창고 열기</b>를 누르면 가방의 물건을 넣어 두거나 꺼낼 수 있어요.');}}
async function leaveLab(){if(isCore(RM.kind))return coreLeave();ACT.busy=1;if(RM.bub)RM.bub.hidden=true;RM.work=false;RM.deco=false;roomGhost(null);cine(true);await fadeTo(1,false,400);setTabRaw('planet');const P=PL,g=RM.kind==='store'?(P.bld||{}).store:RM.kind==='shop'?(P.bld||{}).shop:isMus(RM.kind)?(P.bld||{}).museum:P.labB;if(g){const f=g.userData.face.clone().projectOnPlane(g.userData.dir).normalize(),ax=new THREE.Vector3().crossVectors(g.userData.dir,f).normalize();
    P.pos.copy(g.userData.dir.clone().applyAxisAngle(ax,(RM.kind==='store'||RM.kind==='shop'||isMus(RM.kind)?8.4:9)/PR)).normalize();P.fwd.copy(f).projectOnPlane(P.pos).normalize();P.camF.copy(P.fwd).negate();P.camInit=false;}
  await fadeTo(0,false,400);cine(false);ACT.busy=0;ACT.k='';}
async function enterMine(){if(!S.mineGate){toast('🏗 광산 입구를 먼저 지어야 해요<br><small>돌 8개로 지을 수 있어요</small>',2200);return;}
  ACT.busy=1;cine(true);await fadeTo(1,false,400);setTabRaw('mine');MN.pos.set(cellX((GW-1)/2),cellZ(GD-1));MN.path=[];MN.dig=null;MN.face=Math.PI;await fadeTo(0,false,400);cine(false);ACT.busy=0;ACT.k='';}
async function exitMine(){ACT.busy=1;cine(true);await fadeTo(1,false,400);setTabRaw('planet');const P=PL,g=P.gate;if(g){const f=g.userData.face.clone().projectOnPlane(g.userData.dir).normalize(),ax=new THREE.Vector3().crossVectors(g.userData.dir,f).normalize();
    P.pos.copy(g.userData.dir.clone().applyAxisAngle(ax,6/PR)).normalize();P.fwd.copy(f).projectOnPlane(P.pos).normalize();P.camF.copy(P.fwd).negate();P.camInit=false;}
  await fadeTo(0,false,400);cine(false);ACT.busy=0;ACT.k='';}
/* 광산 안: 바라보는 쪽(없으면 옆) 블록 */
function mineFront(){const [mx,mz]=myCell(),f=MN.face,fx=Math.round(Math.sin(f)),fz=Math.round(Math.cos(f));const c=[[fx,fz],[1,0],[-1,0],[0,1],[0,-1]];for(const [dx,dz] of c){if(!dx&&!dz)continue;const x=mx+dx,z=mz+dz;if(x>=0&&z>=0&&x<GW&&z<GD&&hAt(x,z)>0)return {x,z};}return null;}
function mineActs(){const out=[],[mx,mz]=myCell();if(mineFront())out.push(['dig','⛏️','캐기']);
  if(MN.hole.visible&&Math.hypot(MN.pos.x-cellX((GW-1)/2),MN.pos.y-cellZ(1))<BS*1.6)out.push(['down','🕳️','내려가기']);
  if(Math.abs(mx-(GW-1)/2)<=1&&mz>=GD-1)out.push(['exit','🚪','나가기']);if(mineSt().lv>=LAST_LV&&ST().end&&!VISIT)out.push(['coreGo','✨','금빛 내핵 문']);return out;}
/* ═════ 레시피북 (두루마리) ═════ */
function scrollMesh(){const m=vmesh(model('scroll').clone());m.castShadow=true;return m;}
const bookItem=id=>({book:1,id,k:'book_'+id,n:'레시피북',i:'📜'});
/* 어디서 얻었는지에 따라 나오는 레시피 종류가 다름 · 아직 없는 걸 먼저 */
function bookPick(src){const cats=src==='hunt'?['plant','animal','coral']:src==='rock'?['rock','gem','plant']:['rock','gem','paleo','coral','plant','animal'];
  const L=SYN.filter(i=>cats.includes(i.cat)),fresh=L.filter(i=>!S.dex[i.id]),pool=fresh.length&&rnd()<.8?fresh:L;return pool[Math.floor(rnd()*pool.length)].id;}
function gotBook(id){const it=ITEMS[id];S.dex=S.dex||{};if(!S.dex[id]){S.dex[id]=Date.now();save();popIcon('📜');
    toast(`📜 레시피북을 펼쳤어요!<br><b>${it.n}</b> 레시피가 도감에 등록됐어요`,2600);if(!(S.tut&&S.tut.book)){S.tut=S.tut||{};S.tut.book=1;save();setTimeout(()=>{if($('#holo').hidden&&!cineOn)holoTip('레시피북을 주웠어요! 펼친 레시피는 <b>가방 › 📖 도감</b>에 모여요. 실험실 합성판에서 만들 수 있어요. 같은 책을 또 얻으면 가방에 쌓여서 나중에 친구와 바꿀 수 있어요.<br><br>…어? 책 뒷면에 작은 글씨가 있어요. <i>"길을 잃은 이에게 — 길잡이가"</i>. 누가 쓴 걸까요? 왠지 낯익은 글씨예요.');storyLog('📜 레시피북 뒷면: "길을 잃은 이에게 — 길잡이가"');},900);}}
  else{S.bookDup=S.bookDup||{};S.bookDup[id]=(S.bookDup[id]||0)+1;save();toast(`📜 이미 있는 <b>${it.n}</b> 레시피북이에요<br><small>가방에 쌓아 둘게요 · 친구와 교환할 수 있어요(서버 연결 후)</small>`,2200);}
  if(bagOpen||RM.work)renderPanel();if(!$('#dex').hidden)renderDex();}
function dropScroll(g,from,dist){const P=PL,m=scrollMesh();P.scene.add(m);
  const to=dropSpot(from,dist+.2);P.drops=P.drops||[];P.drops.push({m,g,from:from.clone(),to,t:0});}
/* ═════ 실험실: 조합(원자 개수 맞추기 → 물질) · 합성(기본 물질 + 원소 → 아이템, 도감에 등록된 것만) ═════ */
const LAB={mode:'mix',mix:{},base:null,baseN:0,els:[],fos:0};
const labHave=k=>(S.el[k]||0)-(LAB.mix[k]||0);
function mixMatch(){const keys=Object.keys(LAB.mix).filter(k=>LAB.mix[k]>0);return RECIPES.find(r=>{const rk=Object.keys(r.a);return rk.length===keys.length&&rk.every(k=>LAB.mix[k]===r.a[k]);});}
function doMix(){const keys=Object.keys(LAB.mix).filter(k=>LAB.mix[k]>0);if(!keys.length){toast('원소를 조합판에 올려 주세요');return;}const r=mixMatch();
  if(!r){labFail('도감에 없는 조합이에요<br><small>원자 개수를 다시 세어 보세요</small>');return;}
  keys.forEach(k=>S.el[k]-=LAB.mix[k]);LAB.mix={};S.sub=S.sub||{};const first=!S.sub[r.k]&&!(S.subSeen||{})[r.k];S.sub[r.k]=(S.sub[r.k]||0)+1;S.subSeen=S.subSeen||{};S.subSeen[r.k]=1;save();qEv('make');
  labOk(`${fmtF(r.f)} <b>${r.n}</b>`,r.u+(first?' · <b>새 물질!</b>':''));}
function synMatch(){if(!LAB.base)return null;return SYN.find(i=>i.base&&i.base[0]===LAB.base&&i.base[1]===LAB.baseN&&i.el.length===LAB.els.length&&i.el.every(e=>LAB.els.includes(e))&&!!i.fos===!!LAB.fos);}
function doSyn(){if(!LAB.base){toast('기본 물질을 먼저 올려 주세요');return;}const it=synMatch();
  if(!it){labFail('맞는 레시피가 없어요<br><small>도감에서 레시피를 눌러 확인해 보세요</small>');return;}
  if(!S.dex[it.id]){labFail(`레시피북이 없어요<br><small>${it.n}… 같은 무언가가 될 것 같지만, 레시피북을 먼저 찾아야 해요</small>`);return;}
  S.sub[LAB.base]-=LAB.baseN;LAB.els.forEach(e=>S.el[e]--);if(LAB.fos)fosTake(1);S.items[it.id]=(S.items[it.id]||0)+1;const first=!S.made[it.id];S.made[it.id]=1;
  LAB.base=null;LAB.baseN=0;LAB.els=[];LAB.fos=0;save();qEv('make');labOk(`<b>${it.n}</b>`,`${first?'<b>처음 만들었어요!</b> · ':''}꾸미기에서 행성에 놓아 보세요`);}
function labOk(t,sub){const e=$('#labFx');e.className='ok';e.innerHTML=`<div class="sp">✨</div><div>${t}</div><small>${sub||''}</small>`;e.hidden=false;clearTimeout(e._t);e._t=setTimeout(()=>e.hidden=true,2200);renderPanel();}
function labFail(t){const e=$('#labFx');e.className='bad';e.innerHTML=`<div class="sp">💨</div><div>${t}</div>`;e.hidden=false;clearTimeout(e._t);e._t=setTimeout(()=>e.hidden=true,1800);const pb=document.querySelector('#panel .board');if(pb){pb.classList.remove('shake');void pb.offsetWidth;pb.classList.add('shake');}}
const SYN_BASES=()=>Object.keys(S.sub||{}).filter(k=>S.sub[k]>0&&SYN.some(i=>i.base&&i.base[0]===k));
function labHTML(){const seg=`<div class="row" style="margin-bottom:6px"><button class="pbtn ${LAB.mode==='mix'?'on':''}" data-a="labMode" data-k="mix">🧪 조합</button><button class="pbtn ${LAB.mode==='syn'?'on':''}" data-a="labMode" data-k="syn">⚗ 합성</button><button class="pbtn" data-a="dex">📖 도감</button></div>`;
  const elList=Object.keys(EL).filter(k=>(S.el[k]||0)>0);
  if(LAB.mode==='mix'){const on=Object.keys(LAB.mix).filter(k=>LAB.mix[k]>0),m=mixMatch();
    return seg+`<div class="board">${on.length?on.map(k=>`<button class="el big" data-a="mixRm" data-k="${k}" title="${EL[k]}">${k}<sub>${LAB.mix[k]}</sub></button>`).join(''):'<small>아래 원소를 눌러 조합판에 올려요 · 원자 개수를 맞추면 물질이 돼요</small>'}</div>
      <div class="row"><button class="pbtn mini" data-a="mixClr">비우기</button><button class="pbtn on" data-a="doMix">조합하기</button>${m&&(S.subSeen||{})[m.k]?`<small>→ ${fmtF(m.f)} ${m.n}</small>`:''}</div>
      <p class="label">원소 가방</p><div class="row wrap">${elList.map(k=>`<button class="el" data-a="mixAdd" data-k="${k}" ${labHave(k)>0?'':'disabled'} title="${EL[k]}">${k} ${labHave(k)}</button>`).join('')||'<small>원소가 없어요 · 광산과 사냥터에서 모아요</small>'}</div>
      <p class="label">가진 물질</p><div class="row wrap">${Object.keys(S.sub||{}).filter(k=>S.sub[k]>0).map(k=>`<span class="el" style="background:#e6fff0">${fmtF(RC[k].f)} ${RC[k].n} ×${S.sub[k]}</span>`).join('')||'<small>아직 없어요</small>'}</div>`;}
  const bases=SYN_BASES(),m=synMatch();
  return seg+`<div class="board">${LAB.base?`<button class="el big" data-a="synBaseRm" style="background:#e6fff0">${fmtF(RC[LAB.base].f)}<sub>×${LAB.baseN}</sub></button>`:'<small>기본 물질 + 원소(각 1개)를 올려요</small>'}${LAB.els.map(e=>`<button class="el big" data-a="synElRm" data-k="${e}">${e}</button>`).join('')}${LAB.fos?'<button class="el big" data-a="synFos">🦴</button>':''}</div>
    <div class="row"><button class="pbtn mini" data-a="synClr">비우기</button><button class="pbtn on" data-a="doSyn">합성하기</button>${m&&S.dex[m.id]?`<small>→ ${m.n}</small>`:''}</div>
    <p class="label">기본 물질</p><div class="row wrap">${bases.map(k=>`<button class="el" style="background:#e6fff0" data-a="synBase" data-k="${k}" ${(LAB.base&&LAB.base!==k)||(LAB.base===k&&LAB.baseN>=S.sub[k])?'disabled':''}>${fmtF(RC[k].f)} ${RC[k].n} ${S.sub[k]}</button>`).join('')||'<small>조합에서 포도당, 이산화 규소, 탄산 칼슘 같은 물질을 먼저 만들어요</small>'}${(S.mat||{}).fossil>0?`<button class="el" data-a="synFos">🦴 화석 ${S.mat.fossil}</button>`:''}</div>
    <p class="label">원소 (각 1개)</p><div class="row wrap">${elList.map(k=>`<button class="el" data-a="synEl" data-k="${k}" ${LAB.els.includes(k)?'disabled':''}>${k} ${S.el[k]}</button>`).join('')}</div>`;}
/* ═════ 도감 (가방에서 펼치는 책) ═════ */
let dexTab='plant';
function openDex(){$('#dex').hidden=false;renderDex();}
function renderDex(){const D=$('#dex');if(D.hidden)return;S.dex=S.dex||{};const tot=SYN.length,got=SYN.filter(i=>S.dex[i.id]).length,dup=Object.values(S.bookDup||{}).reduce((a,b)=>a+b,0);
  let b=`<div class="dhead"><b>📖 도감</b><small>레시피 ${got}/${tot}${dup?` · 중복 레시피북 ${dup}권`:''}</small><button class="pbtn mini" data-dx="x">닫기</button></div>
    <div class="dtabs">${GROUPS.map(([k,n,i])=>`<button class="${dexTab===k?'on':''}" data-dt="${k}">${i} ${k==='paleo'?'지질시대 (화석)':n} <small>${k==='paleo'?FOSSILS.filter(q=>(S.museum||{})[q.k]).length+'/'+FOSSILS.length:SYN.filter(q=>q.cat===k&&S.dex[q.id]).length+'/'+SYN.filter(q=>q.cat===k).length}</small></button>`).join('')}<button class="${dexTab==='sub'?'on':''}" data-dt="sub">🧪 물질 <small>${Object.keys(S.subSeen||{}).length}/${RECIPES.length}</small></button></div><div class="dgrid">`;
  if(dexTab==='paleo'){let era='';b+=FOSSILS.map(q=>{const own=(S.mat||{})['fp_'+q.k]||0,done=(S.museum||{})[q.k];let h='';if(q.e!==era){era=q.e;h+=`<div class="dc" style="grid-column:1/-1;background:none;border:0;padding:2px 0"><b style="font-size:13px">⏳ ${q.e}</b></div>`;}
    return h+(done?`<div class="dc on"><b>${q.i}</b><span>${q.n}</span><small>${q.t}</small></div>`:`<div class="dc"><b>?</b><span>???</span><small>조각 ${Math.min(own,q.c)}/${q.c}${own>=q.c?' · 박물관에서 복원할 수 있어요':''}</small></div>`);}).join('')+'<p class="hint" style="grid-column:1/-1">화석 조각을 다 모아 박물관 관장님께 건네면 복원돼서 여기에 설명이 열려요</p>';}
  else if(dexTab==='sub')b+=RECIPES.map(r=>(S.subSeen||{})[r.k]?`<div class="dc on"><b>${fmtF(r.f)}</b><span>${r.n}</span><small>${r.u}</small></div>`:`<div class="dc"><b>?</b><span>???</span><small>${Object.keys(r.a).length}가지 원소</small></div>`).join('');
  else b+=SYN.filter(i=>i.cat===dexTab).map(i=>S.dex[i.id]?`<div class="dc on"><b>${GROUPS.find(g=>g[0]===i.cat)[2]}</b><span>${i.n}${S.bookDup&&S.bookDup[i.id]?` <em>📜×${S.bookDup[i.id]}</em>`:''}</span><small>${RC[i.base[0]].n}×${i.base[1]}${i.el.length?' + '+i.el.join(' · '):''}${i.fos?' + 🦴화석':''}</small><small class="hh">${i.h}</small>${S.items[i.id]?`<small>가진 것 ×${S.items[i.id]}</small>`:''}<button class="pbtn mini" data-dx="fill" data-k="${i.id}">합성판에 올리기</button></div>`
      :`<div class="dc"><b>📜</b><span>???</span><small>레시피북을 찾아 보세요</small></div>`).join('');
  D.innerHTML=b+'</div>';}
document.addEventListener('click',e=>{const t=e.target.closest('#dex [data-dt]');if(t){dexTab=t.dataset.dt;renderDex();return;}const x=e.target.closest('#dex [data-dx]');if(!x)return;
  if(x.dataset.dx==='x'){$('#dex').hidden=true;return;}
  if(x.dataset.dx==='fill'){const it=ITEMS[x.dataset.k];LAB.mode='syn';LAB.base=it.base[0];LAB.baseN=it.base[1];LAB.els=it.el.slice();LAB.fos=it.fos?1:0;$('#dex').hidden=true;bagOpen=false;if(curTab==='room'){RM.work=true;ACT.k='';renderPanel();}else toast(S.labB?'🏠 실험실 작업책상에서 합성판에 올려 둔 레시피를 바로 만들 수 있어요':'🏗 실험실을 지으면 작업책상에서 만들 수 있어요',2400);
    const miss=[];if((S.sub[it.base[0]]||0)<it.base[1])miss.push(`${RC[it.base[0]].n} ${it.base[1]}개`);it.el.forEach(e2=>{if(!(S.el[e2]>0))miss.push(e2);});if(it.fos&&!(fosTotal()>0))miss.push('화석');if(miss.length)toast(`재료가 모자라요: ${miss.join(', ')}`,2400);}});
function gotSea(g){popIcon(g.i);S.sea=S.sea||{};if(hasPerk('fin')&&rnd()<.25&&!g._x){setTimeout(()=>{gotSea(Object.assign({},g,{_x:1}));toast(`🐚 어부 친구 덕분에 ${g.n} 한 마리 더!`,1800);},900);}const first=!S.sea[g.k];S.sea[g.k]=(S.sea[g.k]||0)+1;save();floatText(`${g.i} ${g.n}`,PL.me.g.position.clone().addScaledVector(PL.pos,3),PL.cam,'#8ff7ff');toast(`${g.i} <b>${g.n}</b>을(를) 잡았어요!<br><small>${SEA_CAT[g.c]}${first?' · 도감에 새로 등록':''}</small>`,2400);}
document.addEventListener('click',e=>{const b=e.target.closest('#actW button');if(b&&b.dataset.act&&b.dataset.act!=='atk'&&!b.disabled){vib(15);sfx('ui');doAct(b.dataset.act);}});
document.addEventListener('pointerdown',e=>{const r=e.target.closest('#actW [data-act=roll]');if(r){e.preventDefault();snowGrab(true);}});['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,()=>{if(SNW.held)snowGrab(false);}));
addEventListener('keydown',e=>{if(typingIn(e))return;if(curTab==='planet'&&(e.key===' '||e.key==='f'||e.key==='e')){const b=$('#actW [data-act=roll]');if(b&&!$('#actW').hidden){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)snowGrab(true);}}},true);addEventListener('keyup',e=>{if((e.key===' '||e.key==='f'||e.key==='e')&&SNW.held)snowGrab(false);});
document.addEventListener('pointerdown',e=>{const b=e.target.closest('#actW [data-act=atk]');if(b){e.preventDefault();HT.held=true;HT.auto&&(HT.auto=false,renderPanel());}});
['pointerup','pointercancel','pointerleave'].forEach(t=>document.addEventListener(t,e=>{if(HT.held&&(t!=='pointerleave'||e.target.closest&&e.target.closest('#actW')))HT.held=false;}));
addEventListener('keydown',e=>{if(typingIn(e))return;if(curTab==='hunt'&&(e.key===' '||e.key==='f')){e.preventDefault();e.stopImmediatePropagation();HT.held=true;}},true);addEventListener('keyup',e=>{if(e.key===' '||e.key==='f')HT.held=false;});
addEventListener('keydown',e=>{if(typingIn(e))return;if(e.key===' '||e.key==='f'||e.key==='e'){const b=$('#actW .abtn:not(.off)');if(b&&!$('#actW').hidden){e.preventDefault();doAct(b.dataset.act);}}});
/* 12-11 스페이스바 = 꾸미기에서 고른 도구(파기·쌓기·메우기·비탈길·다리·길·샘)를 캐릭터 앞 칸에 쓰기 · 물건을 고른 중이면 지금 보이는 자리에 놓기
   · 꾸미기 화면 + 삽 도구일 때만 · 피피 말풍선(다음▼)·단말기·도감이 열려 있으면 그쪽이 먼저 · 꾹 눌러도 한 번만 */
addEventListener('keydown',e=>{if(e.key!==' '&&e.code!=='Space')return;if(typingIn(e))return;if(curTab!=='planet'||pSub!=='deco'||cineOn||VISIT||!PL.scene||!(SHOVEL[PL.tool]||PL.ghost))return;
  const H=$('#holo');if(H&&!H.hidden&&[...H.querySelectorAll('.hb')].some(b=>b.offsetParent))return;if(!$('#term').hidden||($('#dex')&&!$('#dex').hidden)||bagOpen)return;
  e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)spaceShovel();},true);
function say(o,txt){if(bubbleEl)bubbleEl.remove();bubbleEl=document.createElement('div');bubbleEl.className='bubble pbox';bubbleEl.innerHTML=`<b>${o.v.n}</b><br>${txt}`;document.body.appendChild(bubbleEl);bubbleOn=o;bubbleT=2.6;}
function tapPlanet(cx,cy){const P=PL,r=rayAt(cx,cy,P.cam);if(P.ship&&pSub!=='deco'&&!VISIT&&r.intersectObject(P.ship,false)[0]){openTerm('ship');return;}
  const vh=r.intersectObjects(P.vill.map(o=>o.c.g),true)[0];if(vh&&pSub!=='deco'){const o=P.vill.find(q=>{let m=vh.object;while(m){if(m===q.c.g)return true;m=m.parent;}return false;});if(o){if(VISIT&&o.v.sp){adoptTalk(o);return;}const f=S.fr[o.v.id]||{h:0};say(o,f.h>=6&&rnd()<.4?'우리 친한 친구지?':pickOf(vSay(o.v)));return;}}
  if(pSub==='deco'&&P.mvB){const gh=r.intersectObject(P.ground,false)[0];if(gh)bMoveTo(gh.point.clone().normalize());return;}
  if(pSub==='deco'&&!SHOVEL[P.tool]&&!P.ghost){const bh=r.intersectObjects(bldList().map(q=>q[0]),true)[0];if(bh){const m=pickBld(bh.object);if(m){if(P.sel)selectDeco(null);P.selB=m;renderPanel();return;}}}
  if(pSub==='deco'&&SHOVEL[P.tool]){const gh=r.intersectObject(P.ground,false)[0];if(gh)shovelAt(gh.point.clone().normalize());return;}
  if(pSub==='deco'&&P.ghost){const gh=r.intersectObject(P.ground,false)[0];if(gh){P.ghostAt=gh.point.clone().normalize();}return;}
  if(pSub==='deco'){const dh=r.intersectObjects(P.decoM.filter(m=>!m.userData.off),false)[0];if(dh&&!P.ghost){selectDeco(dh.object);return;}if(P.sel){selectDeco(null);return;}}
  const gh=r.intersectObject(P.ground,false)[0];if(gh&&pSub!=='deco'){const d=gh.point.clone().normalize();if(landAt(d))P.target=d;}}
const inW=d=>STG>0&&hgt(d)<-.1&&!(BRS.length&&bridgeAt(d)!=null);const seaW=d=>inW(d)&&hgt0(d)<0;const freshW=d=>inW(d)&&hgt0(d)>=0;
function nearSea(d,r){const t1=new THREE.Vector3(0,1,0).cross(d);if(t1.lengthSq()<1e-6)t1.set(1,0,0);t1.normalize();const t2=new THREE.Vector3().crossVectors(d,t1);for(let i=0;i<8;i++){const a=i*.785;if(seaW(d.clone().addScaledVector(t1,Math.cos(a)*r/PR).addScaledVector(t2,Math.sin(a)*r/PR).normalize()))return true;}return false;}
const onLily=d=>PL.decoM.some(m=>!m.userData.off&&m.userData.deco&&LILY.includes(m.userData.deco.t)&&dDir(m).angleTo(d)*PR<1.3);
function habOk(d,t){const h=HAB[t];if(!h)return landAt(d);if(h==='sea')return seaW(d);if(h==='fresh')return freshW(d);if(h==='frog')return freshW(d)||onLily(d);if(h==='shore')return landAt(d)&&hgt(d)<1.8&&nearSea(d,3.5);return landAt(d);}
/* 호수 크기: 물 칸(1.5×1.5) 수를 세고, 동물 한 마리에 칸 6개(약 13.5) 이상 */
function lakeInfo(d){const st=1.5,R=16,t1=new THREE.Vector3(0,1,0).cross(d).normalize(),t2=new THREE.Vector3().crossVectors(d,t1),seen=new Set(['0,0']),q=[[0,0]],cells=[];
  while(q.length&&cells.length<400){const [i,j]=q.shift();const p=d.clone().addScaledVector(t1,i*st/PR).addScaledVector(t2,j*st/PR).normalize();if(!freshW(p))continue;cells.push(p);
    if(Math.hypot(i,j)*st>R)continue;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+a)+','+(j+b);if(!seen.has(k)){seen.add(k);q.push([i+a,j+b]);}}}
  const cap=Math.max(1,Math.floor(cells.length/6));let n=0;for(const m of PL.decoM){const e=m.userData.deco;if(!e||m.userData.off||!ITEMS[e.t]||ITEMS[e.t].cat!=='animal'||!['fresh','frog'].includes(HAB[e.t]))continue;const h=m.userData.cw?m.userData.cw.home:dDir(m);if(cells.some(c=>c.angleTo(h)*PR<1.6))n++;}
  return {cells:cells.length,cap,n};}
function habLite(d,t){const h=HAB[t];if(!h)return landAt(d)&&hgt(d)>.5&&bldClear(d,1.5);if(h==='sea')return seaW(d)&&(!['whale','shark','dolphin'].includes(t)||hgt(d)<-1.2);if(h==='fresh')return freshW(d);if(h==='frog')return freshW(d)||onLily(d);if(h==='shore')return landAt(d)&&hgt(d)<1.8;return true;}
const bldClear=(d,r)=>Object.keys(PL.bld||{}).every(k=>PL.bld[k].userData.dir.angleTo(d)*PR>BLD[k].col+r)&&!(PL.labB&&PL.labB.userData.dir.angleTo(d)*PR<8+r)&&!(PL.gate&&PL.gate.userData.dir.angleTo(d)*PR<4+r)&&!(PL.ship&&PL.ship.userData.dir.angleTo(d)*PR<4+r);
function decoLift(t,d){if(t==='sewing')return 2.3;if(HAB[t]&&d&&inW(d))return .15+(WLIFT[t]||0);return -.15;}
const habMsg=t=>{const h=HAB[t];return `${ITEMS[t].n}은(는) <b>${HAB_N[h]}</b>에만 풀어 줄 수 있어요<br><small>${HAB_TIP[h]}</small>`;};
function lifeOk(t){const it=ITEMS[t];if(!it||!it.cat)return true;if(['plant','animal','paleo'].includes(it.cat))return STG>=2;if(it.cat==='coral'||it.water)return STG>=1;return true;}
function toolRow(){const t=PL.tool||'item',b=(k,i,n)=>`<button class="pbtn mini ${t===k?'on':''}" data-a="tool" data-k="${k}">${i} ${n}</button>`;return `<div class="row" style="margin:4px 0 8px">${b('item','🪑','물건')}${Object.entries(SHOVEL).map(([k,[i,n]])=>b(k,i,n)).join('')}</div>`;}
function selectDeco(m){if(m)PL.selB=null;if(PL.sel)PL.sel.scale.setScalar(1);PL.sel=m;renderPanel();}
/* 타일 붙이기: 가까운 타일 옆(앞뒤좌우) 칸에 딱 맞게 */
function gridRot(d){const F=cellFrame(cellOf(d,1)),X=new THREE.Vector3(1,0,0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d));return Math.atan2(new THREE.Vector3().crossVectors(X,F.t).dot(d),X.dot(F.t));}
function snapTile(d){let best=null,bd=3.4;PL.decoM.forEach(m=>{if(m.userData.off||!isTile(m.userData.deco.t))return;const dd=m.position.clone().normalize().angleTo(d)*PR;if(dd<bd){bd=dd;best=m;}});if(!best)return null;
  const up=best.position.clone().normalize(),q=best.quaternion,ax=[new THREE.Vector3(1,0,0).applyQuaternion(q),new THREE.Vector3(0,0,1).applyQuaternion(q)],v=d.clone().multiplyScalar(best.position.length()).sub(best.position).projectOnPlane(up);
  if(v.length()<.5)return null;let A=ax[0],sg=Math.sign(v.dot(ax[0]))||1;if(Math.abs(v.dot(ax[1]))>Math.abs(v.dot(ax[0]))){A=ax[1];sg=Math.sign(v.dot(ax[1]))||1;}
  return {d:best.position.clone().addScaledVector(A,sg*TILE_W).normalize(),r:best.userData.deco.r||0};}
const dDir=m=>m.position.clone().normalize();function plTable(d){return PL.decoM.find(m=>!m.userData.off&&m.userData.deco&&m.userData.deco.t==='table'&&dDir(m).angleTo(d)*PR<2.6&&!PL.decoM.some(o=>o.userData.deco&&o.userData.deco.t==='sewing'&&dDir(o).angleTo(dDir(m))*PR<.3));}
function placeGhost(){const P=PL;if(P.mvD)return moveDecoDone();if(P.ghostT==='sewing'&&P.ghost&&!P.ghost.userData.ok){toast('🧵 재봉틀은 <b>둥근 탁자</b> 위에만 올릴 수 있어요<br><small>탁자 가까이에서 놓아 보세요</small>',2200);return;}if(P.ghostT&&!lifeOk(P.ghostT)){const it=ITEMS[P.ghostT];toast(it.cat==='coral'||it.water?'🌊 바다가 생겨야 놓을 수 있어요 (행성 Lv.3)':'🌱 풀이 자라는 행성이 돼야 살 수 있어요 (행성 Lv.4)',2400);return;}if(!P.ghost||!P.ghost.userData.ok){const gd=P.ghost&&P.ghost.userData.d;toast(HAB[P.ghostT]&&gd&&!habOk(gd,P.ghostT)?habMsg(P.ghostT):'여기에는 놓을 수 없어요<br><small>물 위나 다른 것과 너무 가까운 곳</small>',2600);return;}
  const t=P.ghostT;if(!(S.items[t]>0))return;
  if(ITEMS[t]&&ITEMS[t].cat==='animal'&&['fresh','frog'].includes(HAB[t])&&freshW(P.ghost.userData.d)){const L=lakeInfo(P.ghost.userData.d);if(L.n>=L.cap){(async()=>{await holoSay(`이 호수에는 벌써 ${L.n}마리가 살아요. 더 풀어 주면 너무 붐벼요!<br><small>호수를 더 넓혀야 해요 · 삽으로 옆을 파서 물을 넓혀 보세요 (물 칸 6개마다 1마리)</small>`,['알겠어요']);holoHide();})();return;}}
  S.items[t]--;const d={t,p:P.ghost.userData.d.toArray(),r:P.ghostR||0,vr:Math.floor(rnd()*4)};S.deco.push(d);addDecoMesh(d);
  burst(P.scene,P.ghost.position,0xffffff,6);if(ITEMS[t]&&ITEMS[t].cat==='animal')toast(`🐾 <b>${ITEMS[t].n}</b>을(를) 풀어 줬어요<br><small>이제 혼자 돌아다녀요</small>`,1800);save();qEv('place');refreshPlanetLv();if(!(S.items[t]>0))setGhost(null);renderPanel();}
/* 12-11: 꾸미기 물건 끌기 · 놓인 물건 옮기기 (P.mvD = 옮기는 중인 물건 · 원래 것은 잠깐 숨기고 유령 모형으로 자리 고름) */
function decoGrab(x,y){const P=PL;if(curTab!=='planet'||pSub!=='deco'||VISIT||!P.scene||SHOVEL[P.tool])return false;
  if(P.ghost){const s=toScreen(P.ghost.position,P.cam);if(s.ok&&Math.hypot(s.x-x,s.y-y)<80)return true;return !!rayAt(x,y,P.cam).intersectObject(P.ghost,false)[0];}
  if(P.sel&&!P.sel.userData.deco.w&&P.sel.userData.deco.t!=='sewing'){const up=P.sel.position.clone().normalize(),s=toScreen(P.sel.position,P.cam),s2=toScreen(P.sel.position.clone().addScaledVector(up,modelR(P.sel.userData.deco.t)*2+1),P.cam),vx=s2.x-s.x,vy=s2.y-s.y,t=clamp(((x-s.x)*vx+(y-s.y)*vy)/((vx*vx+vy*vy)||1),0,1),hit=(s.ok&&Math.hypot(s.x+vx*t-x,s.y+vy*t-y)<60)||!!rayAt(x,y,P.cam).intersectObject(P.sel,true)[0];if(hit){moveDecoStart();return !!P.ghost;}}return false;}
function decoDrag(x,y){const P=PL;if(!P.ghost)return;const gh=rayAt(x,y,P.cam).intersectObject(P.ground,false)[0];if(gh)P.ghostAt=gh.point.clone().normalize();}
function moveDecoStart(){const P=PL,m=P.sel;if(!m)return;const d=m.userData.deco;if(d.w||d.t==='sewing'){toast('이 물건은 옮길 수 없어요',1400);return;}
  selectDeco(null);setGhost(d.t);P.mvD={m,d};m.userData.off=true;m.visible=false;P.ghostR=d.r||0;P.ghostAt=new THREE.Vector3(...d.p).normalize();renderPanel();}
function moveDecoCancel(){const P=PL,M=P.mvD;if(!M)return;P.mvD=null;M.m.userData.off=false;M.m.visible=true;}
function moveDecoDone(){const P=PL,M=P.mvD;if(!M||!P.ghost)return;if(!P.ghost.userData.ok){const gd=P.ghost.userData.d;toast(HAB[M.d.t]&&gd&&!habOk(gd,M.d.t)?habMsg(M.d.t):'여기에는 놓을 수 없어요<br><small>물 위나 다른 것과 너무 가까운 곳</small>',2200);return;}
  const dir=P.ghost.userData.d.clone(),m=M.m,d=M.d;d.p=dir.toArray().map(x=>+x.toFixed(5));d.r=P.ghostR||0;placeOnSphere(m,dir,d.r,decoLift(d.t,dir));m.userData.dir=dir.clone();delete m.userData.cw;
  P.mvD=null;m.userData.off=false;m.visible=true;setGhost(null);burst(P.scene,m.position,0xffffff,6);save();renderPanel();toast('📦 옮겼어요',1000);}
function setGhost(t){const P=PL;if(P.mvD&&t!==P.mvD.d.t)moveDecoCancel();P.ghostAt=null;if(P.ghost){P.scene.remove(P.ghost);P.ghost=null;}P.ghostT=t;if(t){P.ghost=new THREE.Mesh(model(t,0),GHOST_OK);P.scene.add(P.ghost);}}
function removeSel(){const m=PL.sel;if(!m)return;const d=m.userData.deco;S.deco.splice(S.deco.indexOf(d),1);PL.scene.remove(m);PL.decoM.splice(PL.decoM.indexOf(m),1);
  if(d.gn)fgnPush(d.t,d.gn);if(d.w){const g=d.t==='rock'?['Si',2]:['C',2];addEl(...g);floatText(`+${g[0]}×2`,m.position,PL.cam);}else S.items[d.t]=(S.items[d.t]||0)+1;PL.sel=null;burst(PL.scene,m.position,0xb8b0a0,8);save();refreshPlanetLv();renderPanel();}

/* ═════ 채굴장: 층마다 블록 더미가 놓인 동굴 방을 걸어 다니며 캐기 (블록 한 칸 = 1m) ═════ */
const BLK={dirt:{n:'흙',c:'#9a6a40',hp:1,drop:[['C',.5],['H',.3],['O',.4],['N',.25]]},stone:{n:'돌',c:'#8a8690',hp:2,drop:[['Si',.7],['O',.5],['Ca',.25]]},
  coal:{n:'석탄',c:'#3a3640',sp:'#1a1820',hp:2,drop:[['C',1],['C',.6]]},iron:{n:'철광석',c:'#8a8690',sp:'#e8a87a',hp:3,drop:[['Fe',1],['Fe',.4]]},
  copper:{n:'구리광석',c:'#7a7680',sp:'#3ad0a0',hp:4,drop:[['Cu',1],['O',.4]]},salt:{n:'소금',c:'#e8e4f0',sp:'#ffffff',hp:3,drop:[['Na',1],['Cl',1]]},
  gold:{n:'금광석',c:'#6a6670',sp:'#ffd84a',hp:6,drop:[['Au',1]]},gem:{n:'수정',c:'#5a5670',sp:'#b49cff',hp:8,drop:[['Au',.6],['N',1],['Si',1]]},
  granite:{n:'화강암',c:'#9a8e94',sp:'#f0dcd4',hp:3,drop:[['Si',.7],['Al',.4],['K',.35],['O',.4]]},mantle:{n:'맨틀 암석',c:'#6e3a2c',sp:'#9ad060',hp:4,drop:[['Mg',.7],['Fe',.6],['Si',.3],['O',.3]]},core:{n:'녹은 철',c:'#d0601c',sp:'#ffe070',hp:5,drop:[['Fe',1],['Fe',.5]]}};
/* 지하 30층: 1~10 지층(흙→암반) · 11~15 지각 깊은 곳 · 16~20 광맥 지대 · 21~25 맨틀 · 26~30 외핵 (원래 게임과 같음) */
const LAST_LV=30,TIER_N=['','부드러운 흙','단단한 흙','점토층','암반','깊은 암반','화강암','광맥','맨틀 암석','외핵(녹은 철)'],TIER_TINT=[1,1,.9,.82,.74,.66,1,.8,1,1];
/* 깊을수록 단단해요: 층 단계마다 블록 체력 ×(1+0.4×(단계-1)) */
const blkHp=(k,lv)=>Math.ceil(BLK[k].hp*(1+.4*(tierOf(lv)-1)));
const tierOf=lv=>lv<=10?Math.min(5,Math.floor(lv/2)+1):lv<=15?6:lv<=20?7:lv<=25?8:9;
const ZONES=[{a:11,n:'지각 깊은 곳',t:'지각은 지구 반지름의 1%도 안 되는 얇은 껍질이에요. 대륙 지각은 화강암, 해양 지각은 현무암이 많아요.',el:{Si:4,Al:4,K:4,Na:3}},
  {a:16,n:'광맥 지대',t:'뜨거운 물이 바위 틈을 지나며 녹아 있던 금속이 쌓여 광맥이 돼요. 광석 블록이 훨씬 많아요!',el:{Fe:4,Cu:5,Zn:5,Ag:3,Au:3}},
  {a:21,n:'맨틀',t:'맨틀은 고체지만 아주 천천히 흘러요(대류). 감람석처럼 마그네슘·철이 많은 암석이에요. 뜨거워서 곡괭이질 2번마다 HP가 1씩 줄어요.',el:{Mg:5,Fe:5}},
  {a:26,n:'외핵',t:'외핵은 녹은 철과 니켈이 흐르는 곳이에요. 이 흐름이 지구 자기장을 만들어요. 곡괭이질 1번마다 HP가 2씩 줄어요!',el:{Fe:8}}];
const zoneOf=lv=>{let z=null;ZONES.forEach(o=>{if(lv>=o.a)z=o;});return z;};
const hotLv=lv=>lv>=26?2:lv>=21?1:0;
/* 곡괭이로 갈 수 있는 가장 깊은 층: 곡괭이 Lv보다 지층 단계가 3 이상 깊으면 못 내려감 */
const deepest=lv=>lv>=LAST_LV||tierOf(lv+1)>S.pick+2;
function mineElZ(lv){const z=zoneOf(lv);if(z&&rnd()<.5)return pickW(Object.entries(z.el));return mineEl(lv);}
const ORE=['coal','iron','copper','salt','gold','gem'];
function blkType(lv,x,y,z){const r=hash(x*7+lv*131,y*13+z,lv*17+S.seed);if(lv<=2)return r<.22?'stone':r<.3?'coal':'dirt';
  if(lv>10){const base=lv>25?'core':lv>20?'mantle':'granite',v=lv>15&&lv<=20?2.2:1;const T=[['gem',.04*v],['gold',.06*v],['salt',lv<=20?.06:0],['copper',.08*v],['iron',.1*v+(lv>20?.08:0)],['coal',lv<=20?.06:0]];let a=0;for(const [k,p] of T){a+=p;if(r<a)return k;}return base;}
  const T=[['gem',lv>=15?.04:0],['gold',lv>=10?.06:0],['salt',lv>=7?.09:0],['copper',lv>=5?.1:0],['iron',lv>=3?.14:0],['coal',.12],['dirt',lv<6?.25:.08]];
  let a=0;for(const [k,p] of T){a+=p;if(r<a)return k;}return 'stone';}
const blkTex={};function blockTex(k){if(blkTex[k])return blkTex[k];const b=BLK[k],c=document.createElement('canvas');c.width=c.height=10;const g=c.getContext('2d');
  for(let y=0;y<10;y++)for(let x=0;x<10;x++){const v=hash(x,y,k.length*3);g.fillStyle=v<.2?shade(b.c,-24):v>.85?shade(b.c,18):b.c;g.fillRect(x,y,1,1);}
  if(b.sp)for(let i=0;i<8;i++){g.fillStyle=b.sp;const x=hash(i,1,k.length)*8|0,y=hash(i,2,k.length)*8|0;g.fillRect(x,y,1+(i%2),1+((i>>1)%2));}
  g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,9,10,1);g.fillRect(9,0,1,10);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,0,10,1);return blkTex[k]=tex(c);}
function shade(hex,a){const n=parseInt(hex.slice(1),16),c=v=>clamp(v,0,255);return '#'+((1<<24)|(c((n>>16)+a)<<16)|(c((n>>8&255)+a)<<8)|c((n&255)+a)).toString(16).slice(1);}
const MN={},GW=11,GD=8,BS=M1;const boxG=new THREE.BoxGeometry(BS,BS,BS).translate(0,BS/2,0);
const cellX=x=>(x-(GW-1)/2)*BS,cellZ=z=>(z-(GD-1)/2)*BS;
/* 한 층: 칸마다 블록 더미 높이(0~3), 입구(가운데 앞) 둘레는 비움 */
function newFloor(lv){const h=[];for(let z=0;z<GD;z++)for(let x=0;x<GW;x++){const r=hash(x+lv*7,z+lv*3,S.seed+5);let n=r<.3?0:r<.55?1:r<.82?2:3;
    if(Math.abs(x-(GW-1)/2)<=1&&z>=GD-2)n=0;h.push(n);}return {lv,h};}
const mineSt=()=>{if(!S.mine||!Array.isArray(S.mine.h)||S.mine.h.length!==GW*GD)S.mine=newFloor(1);return S.mine;};
const hAt=(x,z)=>x<0||z<0||x>=GW||z>=GD?9:mineSt().h[z*GW+x];
const oreLeft=()=>{const m=mineSt();let n=0;for(let z=0;z<GD;z++)for(let x=0;x<GW;x++)for(let y=0;y<m.h[z*GW+x];y++)if(ORE.includes(blkType(m.lv,x,y,z)))n++;return n;};
const blocksLeft=()=>mineSt().h.reduce((a,b)=>a+b,0);
function initMine(){const scene=new THREE.Scene();scene.background=skyTex('#120c18','#2a1e28');scene.fog=new THREE.Fog(0x1e1520,40,110);
  const cam=new THREE.PerspectiveCamera(45,1,.5,300);const sun=lights(scene,0xfff0e0,0x4a3a3a,.8);sun.shadow.camera.left=sun.shadow.camera.bottom=-24;sun.shadow.camera.right=sun.shadow.camera.top=24;sun.shadow.camera.far=120;sun.shadow.camera.updateProjectionMatrix();
  /* 동굴 바닥·벽 (부서지지 않음) */
  const fv=new Vox();for(let x=-2;x<GW*5+2;x++)for(let z=-2;z<GD*5+2;z++){const inside=x>=0&&z>=0&&x<GW*5&&z<GD*5;fv.set(x,0,z,hash(x,z,4)<.2?'#4a3e3a':'#5a4c46');
    if(!inside&&z<GD*5){const hh=6+Math.floor(hash(x,z,9)*5)+(z<0?6:0);for(let y=1;y<=hh;y++)fv.set(x,y,z,hash(x,y,z)<.25?'#3e3430':'#4e423c');}}
  const cave=vmesh(fv.build(VS,[GW*5/2,1,GD*5/2]));scene.add(cave);
  const me=makeChar(S.look,'pick');scene.add(me.g);
  const torch=new THREE.PointLight(0xffc070,16,34,1.3);scene.add(torch);
  const meshes={};Object.keys(BLK).forEach(k=>{const m=new THREE.InstancedMesh(boxG,toonMat({map:blockTex(k)}),GW*GD*3);m.castShadow=m.receiveShadow=true;m.count=0;m.userData.k=k;scene.add(m);meshes[k]=m;});
  const hole=vmesh(new Vox().box(-2,0,-2,2,0,2,'#14101a').box(-3,0,-3,3,0,-3,'#2a2026').box(-3,0,3,3,0,3,'#2a2026').box(-3,0,-2,-3,0,2,'#2a2026').box(3,0,-2,3,0,2,'#2a2026').build(VS,[0,0,0]),false);scene.add(hole);{const ex=exitDoor(BS*1.3);ex.position.set(cellX((GW-1)/2),0,cellZ(GD-1)+BS*.9);scene.add(ex);}
  Object.assign(MN,{scene,cam,sun,me,torch,meshes,hole,cellOf:{},instOf:{},fx:[],drops:[],pos:new THREE.Vector2(cellX((GW-1)/2),cellZ(GD-1)),face:Math.PI,path:[],dig:null,atk:0,hp:{}});
  rebuildMine();SC.mine=MN;}
function rebuildMine(){const m=mineSt(),mat=new THREE.Matrix4(),cnt={};Object.keys(MN.meshes).forEach(k=>cnt[k]=0);MN.cellOf={};MN.instOf={};
  for(let z=0;z<GD;z++)for(let x=0;x<GW;x++)for(let y=0;y<m.h[z*GW+x];y++){const k=blkType(m.lv,x,y,z),M=MN.meshes[k],i=cnt[k]++;mat.makeTranslation(cellX(x),y*BS,cellZ(z));M.setMatrixAt(i,mat);
    const dmg=MN.hp[x+','+z]&&y===m.h[z*GW+x]-1?MN.hp[x+','+z]/blkHp(k,m.lv):1;M.setColorAt(i,new THREE.Color().setScalar((.55+.45*dmg)*(k==='dirt'||k==='stone'?TIER_TINT[tierOf(m.lv)]:1)));MN.cellOf[k+i]=[x,z,y];MN.instOf[x+','+z+','+y]=[k,i];}
  Object.entries(MN.meshes).forEach(([k,M])=>{M.count=cnt[k];M.instanceMatrix.needsUpdate=true;if(M.instanceColor)M.instanceColor.needsUpdate=true;M.computeBoundingSphere();});
  const done=oreLeft()===0;MN.hole.visible=done;MN.hole.position.set(cellX((GW-1)/2),.02,cellZ(1));}
/* 칸 사이 길 찾기 (빈 칸만 지나감) */
function minePath(sx,sz,goal){const key=(x,z)=>z*GW+x,prev=new Map([[key(sx,sz),null]]),q=[[sx,sz]];
  while(q.length){const [x,z]=q.shift();if(goal(x,z)){const out=[];let k=key(x,z);while(k!=null){out.unshift([k%GW,Math.floor(k/GW)]);k=prev.get(k);}return out;}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(hAt(nx,nz)!==0||prev.has(key(nx,nz)))continue;prev.set(key(nx,nz),key(x,z));q.push([nx,nz]);}}return null;}
const myCell=()=>[clamp(Math.round(MN.pos.x/BS+(GW-1)/2),0,GW-1),clamp(Math.round(MN.pos.y/BS+(GD-1)/2),0,GD-1)];
function tapMine(cx,cy){const r=rayAt(cx,cy,MN.cam),h=r.intersectObjects(Object.values(MN.meshes),false)[0];const [mx,mz]=myCell();
  if(h){const c=MN.cellOf[h.object.userData.k+h.instanceId];if(!c)return;const [x,z]=c;
    const p=minePath(mx,mz,(a,b)=>Math.abs(a-x)+Math.abs(b-z)===1);if(!p){toast('거기까지 갈 길이 없어요<br><small>앞을 막은 블록부터 캐 보세요</small>');return;}
    MN.path=p.slice(1);MN.dig={x,z};return;}
  if(MN.hole.visible){const hp=r.intersectObject(MN.hole,false)[0];if(hp){goDown();return;}}
  const p=r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3());if(!p)return;
  const tx=Math.round(p.x/BS+(GW-1)/2),tz=Math.round(p.z/BS+(GD-1)/2);if(hAt(tx,tz)!==0)return;const path=minePath(mx,mz,(a,b)=>a===tx&&b===tz);if(path){MN.path=path.slice(1);MN.dig=null;}}
function hitBlock(x,z){sfx('hit');vib(20);const m=mineSt(),y=m.h[z*GW+x]-1;if(y<0){MN.dig=null;return;}if(heatSwing())return;const k=blkType(m.lv,x,y,z),id=x+','+z;MN.hp[id]=(MN.hp[id]??blkHp(k,m.lv))-S.pick;MN.me.swing=1;
  const wp=new THREE.Vector3(cellX(x),y*BS+BS/2,cellZ(z));burst(MN.scene,wp,BLK[k].sp||BLK[k].c,5);
  /* 손맛: 히트스톱·흔들림·블록 찌그러짐·먼지·불꽃 (행성 채광과 같게) */
  JUICE.stop=Math.max(JUICE.stop,.07);MN.me.recoil=1;MN.me.kb=.26;MN.sq={x,z,y,t:1};const hp=wp.clone().lerp(new THREE.Vector3(MN.pos.x,BS*.6,MN.pos.y),.45);
  mDust(hp,BLK[k].c,4);mSpark(hp);
  if(MN.hp[id]<=0){delete MN.hp[id];m.h[z*GW+x]--;burst(MN.scene,wp,BLK[k].sp||BLK[k].c,10);
    const got={};BLK[k].drop.forEach(([e,p])=>{if(rnd()<p)got[e]=(got[e]||0)+1;});if(!Object.keys(got).length)got[BLK[k].drop[0][0]]=1;
    MN.me.kb=.32;mDust(wp,BLK[k].c,8);burst(MN.scene,wp,BLK[k].c,8);blockDrops(k,m.lv).forEach((g,i)=>setTimeout(()=>mDrop(g,wp),i*120));
    {const ex=mineElZ(m.lv);got[ex]=(got[ex]||0)+1;}if(rnd()<(.035+Math.min(.04,m.lv*.004))*bookMul())setTimeout(()=>mDrop(bookItem(bookPick('mine')),wp),300);
    Object.entries(got).forEach(([e,n],i)=>{addEl(e,n);qEv('mine',n);setTimeout(()=>floatText(`+${e}${n>1?'×'+n:''}`,wp.clone().add(new THREE.Vector3(0,1+i*.8,0)),MN.cam,'#ffe28a'),i*120);});
    if(m.h[z*GW+x]===0)MN.dig=null;const before=MN.hole.visible;save();rebuildMine();if(!before&&MN.hole.visible)toast('🕳 이 층의 광석을 모두 캤어요!<br><small>구멍을 누르면 아래층으로 내려가요</small>',2600);
    updHud();if(curTab==='mine')renderPanel();}else rebuildMine();}
/* 광산 손맛·바닥 아이템 */
function mDust(pos,col,n){for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.45,8,6),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.7}));m.position.copy(pos);MN.scene.add(m);
  MN.fx.push({m,k:'dust',v:new THREE.Vector3((rnd()-.5)*3,.8+rnd()*1.2,(rnd()-.5)*3),t:0,life:.6+rnd()*.3});}}
function mSpark(pos){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.6),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true}));m.position.copy(pos);MN.scene.add(m);MN.fx.push({m,k:'spark',v:new THREE.Vector3(),t:0,life:.14});/* PIXELFX-PC */window.__pcfx&&__pcfx.hit(MN.scene,bendP(pos));}
function mDrop(g,from){if(g.book){const m=scrollMesh();MN.scene.add(m);const a=rnd()*6.28,me=new THREE.Vector3(MN.pos.x,0,MN.pos.y),to=new THREE.Vector3(from.x,0,from.z).lerp(me,.55);MN.drops.push({m,g,from:from.clone(),to,t:0});return;}const geo=g.k==='stone'||g.k==='gravel'?new THREE.DodecahedronGeometry(.38):new THREE.OctahedronGeometry(.36);const m=new THREE.Mesh(geo,toonMat({color:DROP_COL[g.k]||(g.c?new THREE.Color(g.c).getHex():0xffffff)}));m.castShadow=true;MN.scene.add(m);
  const a=rnd()*6.28,me=new THREE.Vector3(MN.pos.x,0,MN.pos.y),to=new THREE.Vector3(from.x,0,from.z).lerp(me,.55).add(new THREE.Vector3(Math.cos(a)*BS*.25,0,Math.sin(a)*BS*.25));MN.drops.push({m,g,from:from.clone(),to,t:0});}
function stepMineFx(dt){const M=MN;for(let i=M.fx.length-1;i>=0;i--){const f=M.fx[i];f.t+=dt;const k=f.t/f.life;
    if(f.k==='dust'){f.m.position.addScaledVector(f.v,dt);f.v.multiplyScalar(1-dt*2.5);f.m.scale.setScalar(1+k*2.2);f.m.material.opacity=.7*(1-k);}else{f.m.scale.setScalar(1+k*2.5);f.m.material.opacity=1-k;}
    if(f.t>=f.life){M.scene.remove(f.m);f.m.material.dispose();f.m.geometry.dispose();M.fx.splice(i,1);}}
  /* 맞은 블록 찌그러짐 */
  if(M.sq){M.sq.t=Math.max(0,M.sq.t-dt*5);const q=M.sq,ref=M.instOf[q.x+','+q.z+','+q.y];if(ref){const w=Math.sin(q.t*Math.PI*2.5)*q.t,IM=M.meshes[ref[0]],mt=new THREE.Matrix4().compose(new THREE.Vector3(cellX(q.x),q.y*BS,cellZ(q.z)),new THREE.Quaternion(),new THREE.Vector3(1+w*.16,1-w*.2,1+w*.16));IM.setMatrixAt(ref[1],mt);IM.instanceMatrix.needsUpdate=true;}if(q.t<=0)M.sq=null;}
  for(let i=M.drops.length-1;i>=0;i--){const d=M.drops[i];d.t+=dt;const me=new THREE.Vector3(M.pos.x,1.6,M.pos.y);
    if(d.pick!=null){d.pick+=dt*3;d.m.position.lerp(me,Math.min(1,d.pick));d.m.scale.setScalar(Math.max(.1,1-d.pick*.7));if(d.pick>=1){M.scene.remove(d.m);d.m.material.dispose();M.drops.splice(i,1);if(d.g.book){gotBook(d.g.id);continue;}addMat(d.g.k,1);floatText(`${d.g.i} ${d.g.n} +1`,me.clone().add(new THREE.Vector3(0,2.4,0)),M.cam,/gem_|relic|meteor|fossil/.test(d.g.k)?'#ffd84a':null);if(/gem_|relic|meteor/.test(d.g.k))popIcon(d.g.i);onPickup();}continue;}
    const k=Math.min(1,d.t/.5),hop=k<1?Math.sin(k*Math.PI)*2.2:Math.abs(Math.sin(d.t*3))*.15;d.m.position.lerpVectors(d.from,d.to,k);d.m.position.y=lerp(d.from.y,.4,k)+hop;d.m.rotation.y+=dt*2;
    if(k>=1&&Math.hypot(d.to.x-M.pos.x,d.to.z-M.pos.y)<BS*1.3)d.pick=0;}}
function mineReset(lv){MN.drops.forEach(d=>MN.scene.remove(d.m));MN.drops.length=0;S.mine=newFloor(lv);save();MN.hp={};MN.pos.set(cellX((GW-1)/2),cellZ(GD-1));MN.path=[];MN.dig=null;rebuildMine();}
function goDown(){const cur=mineSt().lv,lv=cur+1;if(deepest(cur)){MN.auto=false;toast(cur>=LAST_LV?'🌋 여기가 가장 깊은 30층(외핵)이에요':`⛏ 곡괭이 Lv.${tierOf(lv)-2}이 있어야 더 내려갈 수 있어요<br><small>아래는 ${TIER_N[tierOf(lv)]}이에요 · 곡괭이를 강화해 보세요</small>`,2600);renderPanel();return false;}
  mineReset(lv);S.coins+=5+lv;S.deep=Math.max(S.deep||1,lv);save();const t=tierOf(lv);toast(`⛏ 지하 ${lv}층 · ${TIER_N[t]} <small>+🪙${5+lv}</small>`);updHud();renderPanel();zoneHello(lv);mineRec(lv);return true;}
function goUp(){const lv=Math.max(1,mineSt().lv-1);mineReset(lv);toast(`⬆ 지하 ${lv}층으로 올라왔어요 · ${TIER_N[tierOf(lv)]}`);renderPanel();}
/* 새 구역 첫 도착: 피피가 과학 설명 (구역마다 한 번) */
function zoneHello(lv){const z=ZONES.find(o=>o.a===lv);if(!z)return;S.zSeen=S.zSeen||[];if(S.zSeen.includes(z.a))return;S.zSeen.push(z.a);save();setTimeout(()=>holoTip(`<b>🌍 ${z.n}에 왔어요!</b><br>${z.t}`),900);}
/* 맨틀·외핵 열기: 맨틀(21~25층) 곡괭이질 2번마다 HP 1, 외핵(26~30층) 1번마다 HP 2 · HP 0이면 지하 1층으로 (잃는 것 없음) · 20층 위에서는 2초마다 HP 2 회복 */
function heatSwing(){const h=hotLv(mineSt().lv);if(!h)return false;if(S.mhp==null)S.mhp=100;if(h===1){S.mswing=(S.mswing||0)+1;if(S.mswing%2===0)S.mhp-=1;}else S.mhp-=2;S.mhp=Math.max(0,S.mhp);heatHud();
  if(S.mhp<=0){MN.auto=false;S.mswing=0;mineReset(1);renderPanel();toast('🔥 너무 뜨거워서 쓰러졌어요!<br><small>지하 1층으로 돌아왔어요 · 잃은 것은 없어요 · 20층 위에서는 HP가 다시 차요</small>',3600);return true;}
  if(MN.auto&&S.mhp<=20){MN.auto=false;renderPanel();toast('🔥 HP가 20 이하라서 자동 캐기를 멈췄어요<br><small>20층 위로 올라가면 HP가 다시 차요</small>',2800);}return false;}
function heatHud(){if(curTab!=='mine')return;const hp=S.mhp==null?100:S.mhp,show=hotLv(mineSt().lv)>0||hp<100;$('#hpChip').hidden=!show;if(show){$('#hpBar i').style.width=hp+'%';$('#hpN').textContent=Math.ceil(hp);}}
/* 자동 캐기 (행성 Lv.7부터): 가까운 블록부터 캐고, 이 층을 다 캐면 반복 또는 다음 층으로 */
function autoPick(){const M=MN,[mx,mz]=myCell();if(blocksLeft()===0||oreLeft()===0){const lv=mineSt().lv;if(M.autoMode==='down'&&!deepest(lv)){goDown();return;}mineReset(lv);return;}
  let best=null;for(let z=0;z<GD;z++)for(let x=0;x<GW;x++){if(hAt(x,z)<=0)continue;const k=blkType(mineSt().lv,x,hAt(x,z)-1,z),pr=ORE.includes(k)?0:3,d=Math.abs(x-mx)+Math.abs(z-mz)+pr;if(!best||d<best.d)best={x,z,d};}
  const cand=[];for(let z=0;z<GD;z++)for(let x=0;x<GW;x++)if(hAt(x,z)>0)cand.push({x,z,d:Math.abs(x-mx)+Math.abs(z-mz)});cand.sort((a,b)=>a.d-b.d);
  for(const c of (best?[best,...cand]:cand)){const p=minePath(mx,mz,(a,b)=>Math.abs(a-c.x)+Math.abs(b-c.z)===1);if(p){M.path=p.slice(1);M.dig={x:c.x,z:c.z};return;}}M.auto=false;}
function stepMine(dt,now){const M=MN,iv=inputVec();let mv=false;const ca=M.camA||0,fw=new THREE.Vector2(-Math.sin(ca),-Math.cos(ca)),rt=new THREE.Vector2(Math.cos(ca),-Math.sin(ca));
  let dir=null;if(iv.x||iv.y){M.path=[];M.dig=null;if(M.auto){M.auto=false;renderPanel();}const ax=camAxes(M.cam,new THREE.Vector3(0,1,0)),d3=ax.f.multiplyScalar(iv.y).addScaledVector(ax.r,iv.x);dir=new THREE.Vector2(d3.x,d3.z);}
  else if(M.path.length){const [x,z]=M.path[0],t=new THREE.Vector2(cellX(x),cellZ(z)),d=t.clone().sub(M.pos);if(d.length()<.15){M.pos.copy(t);M.path.shift();}else dir=d;}
  else if(M.dig){const d=new THREE.Vector2(cellX(M.dig.x),cellZ(M.dig.z)).sub(M.pos);M.face=Math.atan2(d.x,d.y);M.atk-=dt;if(M.atk<=0){M.atk=.42;hitBlock(M.dig.x,M.dig.z);}}else if(M.auto)autoPick();
  if(hotLv(mineSt().lv)===0&&S.mhp!=null&&S.mhp<100){M.regT=(M.regT||0)+dt;if(M.regT>=2){M.regT=0;S.mhp=Math.min(100,S.mhp+2);heatHud();}}
  if(dir&&dir.lengthSq()>1e-5){dir.normalize();const sp=(EXITING?10:7.5*mvK())*dt,R=.32*M1;const tryMove=(nx,nz)=>{for(const [ox,oz] of [[R,R],[R,-R],[-R,R],[-R,-R]]){const cx=Math.round((nx+ox)/BS+(GW-1)/2),cz=Math.round((nz+oz)/BS+(GD-1)/2);if(hAt(cx,cz)!==0)return false;}return true;};
    const nx=M.pos.x+dir.x*sp,nz=M.pos.y+dir.y*sp;if(tryMove(nx,nz)){M.pos.set(nx,nz);mv=true;}else if(tryMove(nx,M.pos.y)){M.pos.x=nx;mv=true;}else if(tryMove(M.pos.x,nz)){M.pos.y=nz;mv=true;}M.face=Math.atan2(dir.x,dir.y);}
  M.me.g.position.set(M.pos.x,0,M.pos.y);M.me.g.rotation.y=M.face;{const c=M.me;if(c.kb>0){c.kbT=c.kbT||c.kb;c.kb=Math.max(0,c.kb-dt);const k=1-c.kb/c.kbT,o=k<.25?k/.25:Math.pow(1-(k-.25)/.75,2);c.g.position.x-=Math.sin(M.face)*o*.8;c.g.position.z-=Math.cos(M.face)*o*.8;if(!c.kb)c.kbT=0;}}animChar(M.me,dt,mv);
  M.torch.position.set(M.pos.x,11,M.pos.y+4);const nr=innerWidth<innerHeight?1.45:1,tgt=new THREE.Vector3(M.pos.x*.6,0,M.pos.y*.6);
  const C=CAMS.mine,D=32*nr*C.z;M.cam.position.lerp(tgt.clone().add(new THREE.Vector3(Math.sin(ca)*D*Math.cos(C.p),D*Math.sin(C.p),Math.cos(ca)*D*Math.cos(C.p))),Math.min(1,dt*8));M.cam.lookAt(tgt);if(M.shake>0){M.shake=Math.max(0,M.shake-dt*1.8);M.cam.position.add(new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(M.shake*M.shake*2.4));}
  stepMineFx(dt);M.sun.position.set(-10,40,15);M.sun.target.position.set(0,0,0);M.hole.rotation.y+=dt*.3;}
/* ═════ 사냥터: 떠 있는 섬에서 슬라임 사냥 ═════ */