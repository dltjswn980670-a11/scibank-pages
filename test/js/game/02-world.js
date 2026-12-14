/* ═════ 장면 공통 ═════ */
const SC={};
function lights(scene,sky,ground,dirI=1.1){const h=new THREE.HemisphereLight(sky,ground,.5*Math.PI);scene.add(h);scene.userData.hemi=h;const d=new THREE.DirectionalLight(0xfff2dc,dirI*Math.PI*.72);d.castShadow=true;d.shadow.mapSize.set(1024,1024);d.shadow.bias=-.002;d.shadow.normalBias=.06;scene.add(d,d.target);return d;}
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
/* 카메라 높이 H에서 지평선이 아래로 THETA(라디안)만큼만 내려가 보이도록 K를 고름: THETA≈√(2H/(K·PR)) */
const CURVE={theta:.17};
function setBend(P,u){const cp=P.camT||P.cam.position,H=Math.max(2,cp.length()-surfR(cp.clone().normalize())),k=clamp(2*H/(PR*CURVE.theta*CURVE.theta),1,60);
  BEND.K.value=P._bk=P._bk?P._bk+(k-P._bk)*.2:k;BEND.R.value=PR;BEND.U.value.copy(u);post.uniforms.uFBU.value.copy(u);post.uniforms.uFBD.value=PR*(BEND.K.value-1);}
function rayAt(cx,cy,cam){ndc.set(cx/innerWidth*2-1,-(cy/innerHeight)*2+1);ray.setFromCamera(ndc,cam);if(cam===PL.cam&&BEND.K.value>1.001)unbendRay(ray.ray);return ray;}
/* 화면 속 휜 땅에 닿는 점을 찾아 실제(안 휜) 좌표로 되돌린 뒤, 그 점을 지나는 광선으로 바꿈 */
function unbendRay(rr){const K=BEND.K.value,R=BEND.R.value,U=BEND.U.value,d=R*(K-1),C=U.clone().multiplyScalar(-d),o=rr.origin.clone(),dir=rr.direction.clone();let hit=null,rad=d+R;
  for(let it=0;it<3;it++){const oc=o.clone().sub(C),b=oc.dot(dir),cc=oc.lengthSq()-rad*rad,disc=b*b-cc;if(disc<0)break;const tt=-b-Math.sqrt(disc);if(tt<0)break;hit=o.clone().addScaledVector(dir,tt);const tr=unbendP(hit).normalize();rad=d+surfR(tr);}
  const o2=unbendP(o);if(!hit){rr.origin.copy(o2);return;}const h2=unbendP(hit);rr.origin.copy(o2);rr.direction.copy(h2.sub(o2).normalize());}
function toScreen(v,cam){const p=(cam===PL.cam?bendP(v):v.clone()).project(cam);return {x:(p.x+1)/2*innerWidth,y:(1-p.y)/2*innerHeight,ok:p.z<1};}
function floatText(txt,v,cam,col){const s=toScreen(v,cam),e=document.createElement('div');e.className='float';e.textContent=txt;if(col)e.style.color=col;e.style.left=s.x+'px';e.style.top=s.y+'px';document.body.appendChild(e);setTimeout(()=>e.remove(),1000);}
let toastT=0;function toast(m,ms=2000){ms*=({short:.6,normal:1,long:1.7})[(typeof S!=='undefined'&&S&&S.cfg&&S.cfg.tt)||'normal'];const t=$('#toast');t.innerHTML=m;t.classList.remove('hide');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.add('hide'),ms);}
/* 블록 조각 튀기기 */
const bits=[];const bitG=new THREE.BoxGeometry(.3,.3,.3);
function burst(scene,pos,color,n=8){for(let i=0;i<n;i++){const m=new THREE.Mesh(bitG,toonMat({color}));m.position.copy(pos);scene.add(m);bits.push({m,scene,v:new THREE.Vector3((rnd()-.5)*6,3+rnd()*5,(rnd()-.5)*6),t:.8+rnd()*.4});}}
function stepBits(dt){for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t-=dt;b.v.y-=18*dt;b.m.position.addScaledVector(b.v,dt);b.m.rotation.x+=dt*8;if(b.t<=0){b.scene.remove(b.m);b.m.material.dispose();bits.splice(i,1);}}}

/* ═════ 시간·날씨 ═════
   게임 시계: 실제 1분 = 게임 1시간 (하루 24분) · 6시간마다 날씨를 새로 뽑음 (직전과 같아도 됨) */
const HOUR_SEC=60;
const WX=[{k:'sun',n:'맑음',i:'☀️',sun:1,g:0,god:1,wind:.7,gray:'#a8b4c4'},{k:'cloud',n:'흐림',i:'☁️',sun:.42,g:.6,god:0,wind:1.1,gray:'#9aa6b4'},
  {k:'rain',n:'비',i:'🌧️',sun:.28,g:.8,god:0,wind:1.8,gray:'#6c7a8c',rain:1},{k:'snow',n:'눈',i:'❄️',sun:.5,g:.65,god:0,wind:.8,gray:'#c4ccd8',snow:1},
  {k:'hail',n:'우박',i:'🧊',sun:.3,g:.85,god:0,wind:2.3,gray:'#5c6878',hail:1},{k:'meteor',n:'유성우',i:'🌠',sun:1,g:0,god:1,wind:.5,gray:'#a8b4c4',meteor:1,rare:1}];
const wxAt=slot=>{const q=((slot%4)+4)%4,L=WX.filter(w=>!w.rare);if((q===0||q===3)&&hash(slot,78,S.seed|0)<.05)return WX.find(w=>w.meteor);return L[Math.floor(hash(slot,77,S.seed|0)*L.length)];};
/* 하루 색: 하늘 위·아래, 해 색·세기, 반구광, 색온도(tint), 아침 높이 안개(hf), 별(st) */
const KF=[
 {h:0,   top:'#0b1331',bot:'#25335e',sun:'#aabaff',si:.42,hs:'#687ab9',hg:'#3e375e',hi:.52,tint:[.87,.94,1.12],hf:0,st:1},
 {h:4.6, top:'#111b3d',bot:'#343c6b',sun:'#aebcff',si:.40,hs:'#6878b6',hg:'#433b65',hi:.51,tint:[.89,.94,1.1],hf:.10,st:1},
 {h:6,   top:'#4966ad',bot:'#eea77d',sun:'#ffc18a',si:.95,hs:'#b4b4e6',hg:'#75628a',hi:.56,tint:[1.07,.99,.94],hf:.26,st:.15},
 {h:8,   top:'#519fe1',bot:'#f3cea3',sun:'#ffd296',si:1.12,hs:'#b2c6f0',hg:'#736890',hi:.52,tint:[1.04,1,.95],hf:.15,st:0},
 {h:10.5,top:'#4b9fe2',bot:'#aecfea',sun:'#ffdda5',si:1.02,hs:'#adbfef',hg:'#64618b',hi:.42,tint:[1.02,1,.99],hf:.035,st:0},
 {h:15.5,top:'#4b9fe2',bot:'#aecfea',sun:'#ffdda5',si:1.02,hs:'#adbfef',hg:'#64618b',hi:.42,tint:[1.02,1,.99],hf:.035,st:0},
 {h:18,  top:'#495aa2',bot:'#ef9065',sun:'#ffb47e',si:1.0,hs:'#b4aedf',hg:'#765f8c',hi:.55,tint:[1.07,.98,.93],hf:.13,st:.15},
 {h:19.6,top:'#171e42',bot:'#393b6e',sun:'#aabaff',si:.40,hs:'#697ab9',hg:'#413960',hi:.51,tint:[.89,.95,1.1],hf:0,st:.9}];
KF.push(Object.assign({},KF[0],{h:24}));
const cA=new THREE.Color(),cB=new THREE.Color();
function mixHex(a,b,t){return cA.set(a).lerp(cB.set(b),t).clone();}
const ENV={wx:null,prev:null,t:1,slot:-1,W:{},sky:{},tint:new THREE.Vector3(1,1,1),sunCol:new THREE.Color(),sunI:1,hemiS:new THREE.Color(),hemiG:new THREE.Color(),hemiI:.5,hf:0,hfC:new THREE.Color(),st:0,god:0,day:1,ang:0,saveT:0};
if(S.gt==null)S.gt=8;
/* 시간 설정: real=실제 시간(시간대 선택, 기본 한국) · fixed=직접 정한 시각에 멈춤 · fast=빠르게(실제 1분=게임 1시간) */
S.cfg=Object.assign({tm:'real',tz:'Asia/Seoul',fh:12,wx:'auto'},S.cfg);TOFF=+S.cfg.toff||0;setTimeout(()=>{try{applyCtl();applyGfx();}catch(e){}},0);
const TZS=[['Asia/Seoul','한국'],['Asia/Tokyo','일본'],['Asia/Shanghai','중국'],['Asia/Bangkok','태국'],['Asia/Kolkata','인도'],['Europe/London','영국'],['Europe/Paris','프랑스'],['America/New_York','미국 동부'],['America/Los_Angeles','미국 서부'],['Australia/Sydney','호주']];
let _zT=0,_z=null;function zoneNow(){const n=Date.now();if(_z&&n-_zT<1000&&_z.tz===S.cfg.tz)return _z;_zT=n;const o={tz:S.cfg.tz};
  try{new Intl.DateTimeFormat('en-US',{timeZone:S.cfg.tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'}).formatToParts(new Date(n)).forEach(p=>{if(p.type!=='literal')o[p.type]=+p.value;});}
  catch(e){const d=new Date(n+9*36e5);Object.assign(o,{year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate(),hour:d.getUTCHours(),minute:d.getUTCMinutes(),second:d.getUTCSeconds()});}
  if(o.hour===24)o.hour=0;return _z=o;}
const hourNow=()=>{const c=S.cfg;if(c.tm==='fixed')return c.fh;if(c.tm==='fast')return ((S.gt%24)+24)%24;const z=zoneNow();return z.hour+z.minute/60+z.second/3600;};
/* 날씨 칸: 6시간마다 (실제 시간이면 그 시간대의 0·6·12·18시에 바뀜) */
const envSlot=()=>{const c=S.cfg;if(c.tm==='fast')return Math.floor(S.gt/6);if(c.tm==='fixed')return Math.floor(Date.now()/36e5/6);const z=zoneNow();return Math.floor(Date.UTC(z.year,z.month-1,z.day,z.hour)/36e5/6);};
function stepEnv(dt){if(S.cfg.tm==='fast')S.gt+=dt/HOUR_SEC;ENV.saveT+=dt;if(ENV.saveT>5){ENV.saveT=0;save();}
  const slot=envSlot()+'|'+S.cfg.wx;if(slot!==ENV.slot){const nw=S.cfg.wx==='auto'?wxAt(parseInt(slot)):WX.find(w=>w.k===S.cfg.wx)||WX[0];if(ENV.wx&&ENV.slot!==-1){ENV.prev=Object.assign({},ENV.W);ENV.t=0;toast(`${nw.i} 날씨가 바뀌었어요: <b>${nw.n}</b>`,2200);}else{ENV.prev=null;ENV.t=1;}ENV.wx=nw;ENV.slot=slot;}
  ENV.t=Math.min(1,ENV.t+dt/8);const A=ENV.prev,B=ENV.wx,t=ENV.t,W=ENV.W;
  ['sun','g','god','wind','rain','snow','hail'].forEach(k=>W[k]=A?lerp(A[k]||0,B[k]||0,t):(B[k]||0));W.gray=A?mixHex(A.gray,B.gray,t):new THREE.Color(B.gray);
  const h=hourNow();let i=0;while(KF[i+1].h<=h)i++;const a=KF[i],b=KF[i+1],u=(h-a.h)/(b.h-a.h);
  const top=mixHex(a.top,b.top,u),bot=mixHex(a.bot,b.bot,u),lum=clamp((bot.r+bot.g+bot.b)/3*1.15,.12,1);
  const gT=W.gray.clone().multiplyScalar(lum*.85),gB=W.gray.clone().multiplyScalar(lum);top.lerp(gT,W.g);bot.lerp(gB,W.g);ENV.sky.top=top;ENV.sky.bot=bot;
  ENV.sunCol.copy(mixHex(a.sun,b.sun,u)).lerp(new THREE.Color('#dde4ee'),W.g*.6);ENV.sunI=lerp(a.si,b.si,u)*W.sun;
  ENV.hemiS.copy(mixHex(a.hs,b.hs,u)).lerp(gB,W.g*.5);ENV.hemiG.copy(mixHex(a.hg,b.hg,u)).lerp(gB,W.g*.45);ENV.hemiI=lerp(a.hi,b.hi,u)*(1-W.g*.12);
  ENV.tint.set(lerp(a.tint[0],b.tint[0],u),lerp(a.tint[1],b.tint[1],u),lerp(a.tint[2],b.tint[2],u)).lerp(new THREE.Vector3(1,1,1),W.g*.35);
  ENV.hf=lerp(a.hf,b.hf,u)+W.g*.22;ENV.hfC.copy(bot).lerp(new THREE.Color(1,1,1),W.g*.25);ENV.st=lerp(a.st,b.st,u)*(1-W.g);
  /* 해(낮 6~18시)·달(밤): 떠오르는 각도 */
  ENV.day=h>=6&&h<18?1:0;ENV.ang=ENV.day?(h-6)/12*Math.PI:(((h-18+24)%24)/12)*Math.PI;
  ENV.god=W.god*ENV.day*clamp(Math.sin(ENV.ang)*3,0,1)*.95;
  WU.uT.value+=dt;WU.uW.value=lerp(WU.uW.value,.5+W.wind,Math.min(1,dt));}
/* 지역 좌표(위·동·북)에서 해 방향 */
function sunDirIn(up,east,north,vis){const s=Math.sin(ENV.ang),c=Math.cos(ENV.ang);return east.clone().multiplyScalar(c).addScaledVector(north,.35).addScaledVector(up,vis?s:Math.max(s,.42)).normalize();}
/* 장면마다: 하늘 그림(띠+별), 해/달 원반, 날씨 입자 */
function envScene(s,opt){const c=document.createElement('canvas');c.width=64;c.height=256;const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.colorSpace=THREE.NoColorSpace;
  s.scene.background=t;s.skyC=c;s.skyT=t;s.skyK='';s.skyMix=opt&&opt.mix;
  const disc=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xfff4c8,fog:false,depthWrite:false}));disc.renderOrder=-1;disc.frustumCulled=false;s.scene.add(disc);s.disc=disc;
  s.fx=makeFx(s.scene);}
function paintSky(s,oT,oB,oSt){const T=(oT||ENV.sky.top).clone(),B=(oB||ENV.sky.bot).clone(),stv=oSt!=null?oSt:ENV.st;if(s.skyMix){T.lerp(new THREE.Color(s.skyMix[0]),.55);B.lerp(new THREE.Color(s.skyMix[1]),.55);}
  /* 작은 행성이라 대기가 얇음: 하늘 꼭대기는 지평선보다 어둡고 낮에도 별이 희미하게 */
  let dayStar=0;if(s.spaceTop&&!oT){T.lerp(new THREE.Color('#0c1438'),.5);dayStar=.75;}
  const key=T.getHexString()+B.getHexString()+Math.round(stv*8)+(dayStar?'d':'');if(key===s.skyK)return;s.skyK=key;
  const g=s.skyC.getContext('2d'),N=7;for(let i=0;i<N;i++){const k=Math.pow(i/(N-1),1.4),y0=Math.round(256*Math.pow(i/N,.8)),y1=Math.round(256*Math.pow((i+1)/N,.8));const q=T.clone().lerp(B,k);g.fillStyle='#'+q.getHexString();g.fillRect(0,y0,64,y1-y0);}
  if(stv>.05){for(let i=0;i<90;i++){const tw=hash(i,9,3);g.globalAlpha=clamp(stv*(.5+tw*.7),0,1);g.fillStyle=i%9?'#e8eeff':'#ffe28a';g.fillRect(hash(i,1,3)*64|0,hash(i,2,3)*190|0,1,1);}g.globalAlpha=1;}
  if(dayStar&&stv<.6){for(let i=0;i<80;i++){const y=hash(i,22,5)*150;g.globalAlpha=dayStar*(1-y/150)*(.5+hash(i,23,5)*.5);g.fillStyle='#f0f4ff';g.fillRect(hash(i,21,5)*64|0,y|0,1,1);}g.globalAlpha=1;}
  s.skyT.needsUpdate=true;}
/* 날씨 입자: 비(선), 눈(점, 흔들리며), 우박(작은 얼음, 땅에서 튐) — 캐릭터 주변 상자 안에서만 */
function makeFx(scene){const B=24,HH=26,g=new THREE.Group();scene.add(g);
  const mk=(N,obj)=>{obj.frustumCulled=false;g.add(obj);return obj;};
  const NR=1400,rp=new Float32Array(NR*6),rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));
  const rain=mk(NR,new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xb4cbe8,transparent:true,opacity:.75})));
  const NS=1100,sp=new Float32Array(NS*3),sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const snow=mk(NS,new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:.26})));
  const NH=600,hp=new Float32Array(NH*3),hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.BufferAttribute(hp,3));
  const hail=mk(NH,new THREE.Points(hg,new THREE.PointsMaterial({color:0xeaf6ff,size:.34})));
  const P=(arr,i,st)=>{arr[i*st]=(rnd()*2-1)*B;arr[i*st+1]=rnd()*HH;arr[i*st+2]=(rnd()*2-1)*B;};
  const R=[],Sn=[],Hl=[];for(let i=0;i<NR;i++){R.push([(rnd()*2-1)*B,rnd()*HH,(rnd()*2-1)*B]);}for(let i=0;i<NS;i++)Sn.push([(rnd()*2-1)*B,rnd()*HH,(rnd()*2-1)*B,rnd()*6.28]);
  for(let i=0;i<NH;i++)Hl.push([(rnd()*2-1)*B,rnd()*HH,(rnd()*2-1)*B,-22-rnd()*8,0]);
  return {g,rain,snow,hail,step(dt,ctr,up,ground){g.position.copy(ctr);g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),up);const W=ENV.W,wx=W.wind*3;
    const nr=Math.floor(NR*(W.rain||0)),ns=Math.floor(NS*(W.snow||0)),nh=Math.floor(NH*(W.hail||0));
    rain.visible=nr>0;snow.visible=ns>0;hail.visible=nh>0;rg.setDrawRange(0,nr*2);sg.setDrawRange(0,ns);hg.setDrawRange(0,nh);
    const wrap=q=>{if(q[0]>B)q[0]-=2*B;if(q[0]<-B)q[0]+=2*B;if(q[2]>B)q[2]-=2*B;if(q[2]<-B)q[2]+=2*B;};
    for(let i=0;i<nr;i++){const q=R[i];q[1]-=40*dt;q[0]+=wx*2*dt;wrap(q);if(q[1]<ground(q[0],q[2])){q[1]=HH+rnd()*4;q[0]=(rnd()*2-1)*B;q[2]=(rnd()*2-1)*B;}
      rp.set([q[0],q[1],q[2],q[0]-wx*2*.03,q[1]+1.2,q[2]],i*6);}
    for(let i=0;i<ns;i++){const q=Sn[i];q[3]+=dt*1.3;q[1]-=2.6*dt;q[0]+=(Math.sin(q[3])*.9+wx*.4)*dt;q[2]+=Math.cos(q[3]*.7)*.6*dt;wrap(q);if(q[1]<ground(q[0],q[2])){q[1]=HH;q[0]=(rnd()*2-1)*B;q[2]=(rnd()*2-1)*B;}sp.set([q[0],q[1],q[2]],i*3);}
    for(let i=0;i<nh;i++){const q=Hl[i];q[3]-=30*dt;q[1]+=q[3]*dt;q[0]+=wx*1.4*dt;wrap(q);const gy=ground(q[0],q[2]);
      if(q[1]<gy){if(q[4]<2&&gy>-20){q[1]=gy+.02;q[3]=(q[4]?2.5:6)*(.5+rnd()*.6);q[4]++;}else{q[1]=HH+rnd()*4;q[3]=-22-rnd()*8;q[4]=0;q[0]=(rnd()*2-1)*B;q[2]=(rnd()*2-1)*B;}}hp.set([q[0],q[1],q[2]],i*3);}
    rg.attributes.position.needsUpdate=true;sg.attributes.position.needsUpdate=true;hg.attributes.position.needsUpdate=true;}};}
/* 매 프레임 장면에 빛·하늘·안개·해 적용 + 뒤처리 값 */
const _v=new THREE.Vector3();
function applyEnv(s,ctr,up,east,north,far){if(s.airless)return applyAirless(s,ctr,up,east,north,far);const sd=sunDirIn(up,east,north,false),vd=sunDirIn(up,east,north,true);
  s.sun.position.copy(ctr).addScaledVector(sd,60);s.sun.target.position.copy(ctr);s.sun.color.copy(ENV.sunCol);s.sun.intensity=ENV.sunI*Math.PI*.72;
  const hm=s.scene.userData.hemi;hm.color.copy(ENV.hemiS);hm.groundColor.copy(ENV.hemiG);hm.intensity=ENV.hemiI*Math.PI;
  paintSky(s);const fb=ENV.sky.bot.clone();if(s.skyMix)fb.lerp(new THREE.Color(s.skyMix[1]),.55);s.scene.fog.color.copy(fb);const overcast=s===PL?clamp(ENV.W.g/.6,0,1):0;s.scene.fog.far=lerp(s.fogFar,210,overcast)*(1-.4*ENV.W.g);s.scene.fog.near=lerp(s.fogNear,35,overcast)*(1-.5*ENV.W.g);
  const D=far*.7;s.disc.position.copy(s.cam.position).addScaledVector(vd,D);s.disc.scale.setScalar(D*(ENV.day?.07:.05));s.disc.lookAt(s.cam.position);s.disc.material.color.set(ENV.day?0xffefbc:0xe4ecff);if(ENV.day)s.disc.material.color.lerp(ENV.sunCol,.35);s.disc.visible=ENV.W.g<.7;
  const U=post.uniforms;U.uTint.value.copy(ENV.tint);U.uHF.value=ENV.hf;U.uHC.value.copy(ENV.hfC);U.uSunC.value.copy(ENV.sunCol).multiplyScalar(.9);
  _v.copy(s.cam.position).addScaledVector(vd,100).project(s.cam);const fw=new THREE.Vector3();s.cam.getWorldDirection(fw);
  const on=fw.dot(vd)>0?clamp(2.6-Math.hypot(_v.x,_v.y),0,1):0;U.uGR.value=ENV.god*on*.42;U.uSun.value.set((_v.x+1)/2,(_v.y+1)/2);}
/* 대기 없는 행성(맨땅 단계): 낮에도 검은 하늘·별, 날씨·안개·빛줄기 없음, 그림자 진하게 */
function applyAirless(s,ctr,up,east,north,far){const sd=sunDirIn(up,east,north,false),vd=sunDirIn(up,east,north,true),day=ENV.day?clamp(Math.sin(ENV.ang)*3,0,1):0;
  s.sun.position.copy(ctr).addScaledVector(sd,60);s.sun.target.position.copy(ctr);s.sun.color.set(0xfff6ea);s.sun.intensity=(.12+day*1.05)*Math.PI*.72;
  const hm=s.scene.userData.hemi;hm.color.set('#7a80a0');hm.groundColor.set('#2a2a32');hm.intensity=(.22+day*.12)*Math.PI;
  paintSky(s,new THREE.Color('#03040c'),new THREE.Color(day?'#0e1226':'#080a1a'),1);s.scene.fog.color.set('#05060f');s.scene.fog.near=400;s.scene.fog.far=2000;
  const D=far*.7;s.disc.position.copy(s.cam.position).addScaledVector(vd,D);s.disc.scale.setScalar(D*(ENV.day?.05:.04));s.disc.lookAt(s.cam.position);s.disc.material.color.set(ENV.day?0xffffff:0xc8d0e8);s.disc.visible=true;
  const U=post.uniforms;U.uTint.value.set(1,1,1.03);U.uHF.value=0;U.uGR.value=0;U.uSunC.value.set(1,1,1);}
function neutralPost(){const U=post.uniforms;U.uTint.value.set(1,1,1);U.uHF.value=0;U.uGR.value=0;}

/* ═════ 행성 (둥근 작은 행성 위를 걸어 다님) ═════ */
const PR=110;
function vnoise(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,s=t=>t*t*(3-2*t),u=s(xf),v=s(yf),w=s(zf),sd=S.seed;
  const H=(a,b,c)=>hash(xi+a+sd,yi+b,zi+c);
  return lerp(lerp(lerp(H(0,0,0),H(1,0,0),u),lerp(H(0,1,0),H(1,1,0),u),v),lerp(lerp(H(0,0,1),H(1,0,1),u),lerp(H(0,1,1),H(1,1,1),u),v),w);}
const hgt0=d=>(vnoise(d.x*3+9,d.y*3,d.z*3)*.62+vnoise(d.x*6.5,d.y*6.5+4,d.z*6.5)*.28+vnoise(d.x*14,d.y*14,d.z*14+2)*.1-.44)*10;
/* 삽으로 바꾼 땅: 편집 점마다 부드러운 언덕/구덩이(코사인 모양)를 더함 */
const TR=4.2,TCOS=Math.cos(4.9/PR);let TERRA=[];
/* 12-11 빠르게: 땅 바꾼 칸(TERRA)을 자리별 바구니에 나눠 둠 → 높이 물어볼 때 근처 칸만 봄 (예전엔 매번 전부 훑었음) */
let TV=0,TIDX=null;const TG=.046,TEMPTY=[];const tKey=(x,y,z)=>((Math.floor(x/TG)+40)*96+(Math.floor(y/TG)+40))*96+(Math.floor(z/TG)+40);
function tNear(d){if(TERRA.length<12)return TERRA;if(!TIDX||TIDX.a!==TERRA||TIDX.v!==TV||TIDX.n!==TERRA.length){const m=new Map();for(const e of TERRA){const ix=Math.floor(e.d.x/TG),iy=Math.floor(e.d.y/TG),iz=Math.floor(e.d.z/TG);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const k=((ix+a+40)*96+(iy+b+40))*96+(iz+c+40);let L=m.get(k);if(!L)m.set(k,L=[]);L.push(e);}}TIDX={a:TERRA,v:TV,n:TERRA.length,m};}
  return TIDX.m.get(tKey(d.x,d.y,d.z))||TEMPTY;}
/* 쌓기(p) = 동숲처럼 평평한 단(층) + 가파른 비탈 · 같은 높이 단끼리는 합쳐지고(최대값), 단 위에 또 쌓으면 한 층 더
   파기·메우기 = 예전처럼 둥근 구덩이(합) · 예전 저장의 양수 언덕은 단으로 바뀜 */
/* ── 격자: 정육면체를 부풀린 모양(각 면을 같은 각도로 나눔) · 작은 칸 GC=2(물건·타일) · 큰 칸 2×2=4(땅 꾸미기) ── */
const GC=2,GCA=GC/PR,GF=[0,1,2].flatMap(a=>[1,-1].map(sg=>{const n=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3();n.setComponent(a,sg);u.setComponent((a+1)%3,1);v.setComponent((a+2)%3,1);return {n,u,v};}));
function faceOf(d){const ax=[Math.abs(d.x),Math.abs(d.y),Math.abs(d.z)],a=ax[0]>=ax[1]&&ax[0]>=ax[2]?0:ax[1]>=ax[2]?1:2;return a*2+(d.getComponent(a)>=0?0:1);}
function cellOf(d,k=1){const f=faceOf(d),F=GF[f],dn=d.dot(F.n),U=Math.atan2(d.dot(F.u),dn),V=Math.atan2(d.dot(F.v),dn),s2=GCA*k;return {f,i:Math.floor(U/s2),j:Math.floor(V/s2),k};}
const cellUV=(f,U,V)=>{const F=GF[f];return F.n.clone().addScaledVector(F.u,Math.tan(U)).addScaledVector(F.v,Math.tan(V)).normalize();};
const cellDir=c=>cellUV(c.f,(c.i+.5)*GCA*c.k,(c.j+.5)*GCA*c.k);
const cellKey=c=>c.f+':'+c.i+':'+c.j+':'+c.k;
function cellFrame(c){const d=cellDir(c),F=GF[c.f],t=F.u.clone().projectOnPlane(d).normalize(),b=F.v.clone().projectOnPlane(d).normalize(),s2=GCA*c.k;
  const hu=cellUV(c.f,(c.i+1)*s2,(c.j+.5)*s2).angleTo(cellUV(c.f,c.i*s2,(c.j+.5)*s2))*PR/2,hv=cellUV(c.f,(c.i+.5)*s2,(c.j+1)*s2).angleTo(cellUV(c.f,(c.i+.5)*s2,c.j*s2))*PR/2;return {d,t,b,hu,hv};}
const snapCell=(d,k=1)=>cellDir(cellOf(d,k));
function loadTerra(){TV++;TERRA=(S.terra||[]).map(q=>{const e={d:new THREE.Vector3(q[0],q[1],q[2]).normalize(),h:q[3],p:q[4]==null?(q[3]>0?1:0):q[4]};if(q.length>5){e.c={f:q[5],i:q[6],j:q[7],k:2};Object.assign(e,cellFrame(e.c));if(q[8]!=null){e.rd=q[8];e.lo=q[9];}}return e;});}
/* 칸 안 좌표: du·dv (단위 거리) */
const cellUVd=(e,d)=>{const k=1/Math.max(.2,d.dot(e.d));return [d.dot(e.t)*PR*k,d.dot(e.b)*PR*k];};
const T_LV=1.5,PLAT=(a)=>a<.6?1:a<.88?.5+.5*Math.cos(Math.PI*(a-.6)/.28):0;
/* 네모 단: 칸 안은 1, 칸 밖 1.1 동안 가파르게 떨어짐 · 네모 구덩이: 이웃 칸과 합이 1이 되게 */
const SQW=1.1,sqPile=(au,av,hu,hv)=>{const x=Math.max(au-hu,0),y=Math.max(av-hv,0),r=Math.hypot(x,y);return r<=0?1:r<SQW?.5+.5*Math.cos(Math.PI*r/SQW):0;};
const sqDig=(au,av,hu,hv)=>{const f=(a,h)=>{const w=.7,x=a-(h-w);return x<=0?1:x>=2*w?0:.5+.5*Math.cos(Math.PI*x/(2*w));};return f(au,hu)*f(av,hv);};
function entV(e,d,a){if(!e.c)return e.p?e.h*PLAT(a):e.h*(.5+.5*Math.cos(Math.PI*a));const [du,dv]=cellUVd(e,d),au=Math.abs(du),av=Math.abs(dv);
  if(e.rd!=null){/* 비탈길: rd 0..3 = +t,-t,+b,-b 쪽이 높은 쪽 */const al=e.rd<2?du*(e.rd?-1:1):dv*(e.rd===3?-1:1),hl=e.rd<2?e.hu:e.hv,s2=clamp((al+hl)/(2*hl),0,1),side=e.rd<2?Math.max(av-e.hv,0):Math.max(au-e.hu,0),lim=e.rd<2?au:av;if(lim>hl+.6)return 0;const k=side<=0?1:side<SQW?.5+.5*Math.cos(Math.PI*side/SQW):0;return (e.lo+(e.h-e.lo)*s2)*k;}
  return e.p?e.h*sqPile(au,av,e.hu,e.hv):e.h*sqDig(au,av,e.hu,e.hv);}
function pileH(d){let m=0;const TA=tNear(d);for(let i=0;i<TA.length;i++){const e=TA[i];if(!e.p)continue;const c=e.d.x*d.x+e.d.y*d.y+e.d.z*d.z;if(c>TCOS){const v=entV(e,d,Math.acos(Math.min(1,c))*PR/TR);if(v>m)m=v;}}return m;}
function terraOff(d){let o=0,m=0;const TA=tNear(d);for(let i=0;i<TA.length;i++){const e=TA[i],c=e.d.x*d.x+e.d.y*d.y+e.d.z*d.z;if(c>TCOS){const v=entV(e,d,Math.acos(Math.min(1,c))*PR/TR);if(e.p){if(v>m)m=v;}else o+=v;}}return o+m;}
/* 다리: 물 위를 건너는 나무다리 · 칸 가운데, 축(ax 0=t,1=b) 방향으로 길이 9 */
const BR_L=4.6,BR_W=1.4,BR_COST=4;let BRS=[];
function loadBridges(){BRS=(S.bridges||[]).map(q=>{const c={f:q[0],i:q[1],j:q[2],k:2},F=cellFrame(c);return Object.assign(F,{c,ax:q[3],off:q[4]||0,hl:q[5]||BR_L});});}
function bridgeGeo(){if(bridgeGeo.g)return bridgeGeo.g;const g=new Geo(),wd='#b07a48',dk='#7a5030';for(let z=-BR_L;z<BR_L-.01;z+=.5)g.add(BOX(BR_W*2,.16,.44),z/.5%2?wd:shade(wd,-8),{p:[0,0,z+.25],j:.05});
  [-1,1].forEach(sx=>{g.add(BOX(.12,.12,BR_L*2),dk,{p:[sx*(BR_W-.1),.75,0]});for(let z=-BR_L;z<=BR_L+.01;z+=BR_L/2)g.add(BOX(.16,.9,.16),dk,{p:[sx*(BR_W-.1),.35,z]});g.add(BOX(.2,.2,BR_L*2),dk,{p:[sx*(BR_W-.3),-.18,0]});});
  return bridgeGeo.g=g.build();}
function syncBridges(){const P=PL;if(!P.scene)return;(P.brM||[]).forEach(m=>P.scene.remove(m));P.brM=BRS.map(e=>{const m=vmesh(bridgeGeo()),al=e.ax?e.b:e.t,x=new THREE.Vector3().crossVectors(e.d,al).normalize();m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,e.d,al));m.position.copy(e.d.clone().addScaledVector(al,e.off/PR).normalize()).multiplyScalar(PR+.95);m.scale.z=e.hl/BR_L;P.scene.add(m);return m;});}
/* 💧 샘물 + 폭포 (12-09): 샘 칸에서 물이 땅 높이를 따라 낮은 칸으로 흘러요 · 가파른 곳은 폭포, 막힌 곳은 웅덩이 · S.springs=[[f,i,j]] */
const SPR_COST=3,SPR_MAX=8;let SPRT=null;
function sprTex(){if(SPRT)return SPRT;const c=document.createElement('canvas');c.width=16;c.height=64;const g=c.getContext('2d');
  const widthTint=g.createLinearGradient(0,0,16,0);
  widthTint.addColorStop(0,'#a9e6ec');widthTint.addColorStop(.25,'#65c3db');widthTint.addColorStop(.62,'#52b3d3');widthTint.addColorStop(1,'#a9e6ec');
  g.fillStyle=widthTint;g.fillRect(0,0,16,64);
  const flowTint=g.createLinearGradient(0,0,0,64);
  flowTint.addColorStop(0,'rgba(255,255,255,0)');flowTint.addColorStop(.32,'rgba(232,250,248,.35)');
  flowTint.addColorStop(.64,'rgba(255,255,255,0)');flowTint.addColorStop(.8,'rgba(232,250,248,.16)');flowTint.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=flowTint;g.fillRect(0,0,16,64);
  SPRT=new THREE.CanvasTexture(c);SPRT.wrapS=SPRT.wrapT=THREE.RepeatWrapping;SPRT.magFilter=THREE.LinearFilter;SPRT.minFilter=THREE.LinearMipmapLinearFilter;SPRT.colorSpace=THREE.SRGBColorSpace;return SPRT;}
const sprR=h=>PR+Math.max(h,.3)+.16;
function sprTrace(c0){const out=[],seen=new Set();let cur=cellOf(cellDir(c0),2),flat=0,last=null,end='stop';seen.add(cellKey(cur));
  for(let n=0;n<70;n++){const d=cellDir(cur),hc=hgt(d);out.push({c:cur,d,h:hc});if(n>0&&hc<.4){end='sea';break;}
    const nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>{const q=cellOf(cellDir({f:cur.f,i:cur.i+a,j:cur.j+b,k:2}),2);return {q,a,b,h:hgt(cellDir(q))};}).filter(o=>!seen.has(cellKey(o.q)));
    if(!nb.length){end='pond';break;}nb.sort((x,y)=>x.h-y.h);let nx=null;
    if(nb[0].h<hc-.05){nx=nb[0];flat=0;}else if(nb[0].h<=hc+.05&&flat<8){const fl=nb.filter(o=>Math.abs(o.h-hc)<=.05);nx=(last&&fl.find(o=>o.a===last.a&&o.b===last.b))||fl[0];flat++;}
    if(!nx){end='pond';break;}last=nx;cur=nx.q;seen.add(cellKey(cur));}
  return {pts:out,end};}
function sprGeo(tr){const P=[],UV=[],I=[],foam=[];let vlen=0;const W=.85,add=(a,b,ha,hb,vert)=>{/* a,b 방향 · 리본 사각형 */const fw=b.clone().sub(a);if(vert||fw.lengthSq()<1e-10)fw.copy(tr.fw||new THREE.Vector3(1,0,0));const up=a.clone(),sd=new THREE.Vector3().crossVectors(up,fw).normalize().multiplyScalar(W);
    const A=a.clone().multiplyScalar(sprR(ha)),B=b.clone().multiplyScalar(sprR(hb));tr.fw=fw.clone();
    const l=A.distanceTo(B)/3,i0=P.length/3;[A.clone().add(sd),A.clone().sub(sd),B.clone().add(sd),B.clone().sub(sd)].forEach(v=>P.push(v.x,v.y,v.z));UV.push(0,vlen,1,vlen,0,vlen+l,1,vlen+l);I.push(i0,i0+2,i0+1,i0+1,i0+2,i0+3);
    if(vert){/* 옆에서 봐도 보이게 십자 모양 */const s2=fw.clone().normalize().multiplyScalar(.5),j0=P.length/3;[A.clone().add(s2),A.clone().sub(s2),B.clone().add(s2),B.clone().sub(s2)].forEach(v=>P.push(v.x,v.y,v.z));UV.push(.3,vlen,.7,vlen,.3,vlen+l,.7,vlen+l);I.push(j0,j0+2,j0+1,j0+1,j0+2,j0+3);}vlen+=l;};
  /* 길을 따라 촘촘히 재고, 가파르게 떨어지는 구간은 끝까지 수평으로 뻗었다가 바닥 쪽에서 곧게 떨어뜨려요 (비탈 속에 묻히지 않게) */
  const pts=tr.pts,sm=[];for(let k=0;k<pts.length-1;k++){const A=pts[k].d,B=pts[k+1].d;for(let s=k?1:0;s<=10;s++){const d=A.clone().lerp(B,s/10).normalize();sm.push({d,h:Math.max(hgt(d),.3)});}}
  if(sm.length<2)sm.push({d:pts[0].d,h:Math.max(pts[0].h,.3)},{d:pts[0].d,h:Math.max(pts[0].h,.3)});
  for(let i=0;i<sm.length-1;){const a=sm[i],b=sm[i+1];if(a.h-b.h>.25){let j=i+1;while(j<sm.length-1&&sm[j].h-sm[j+1].h>.08)j++;const e=sm[j],ov=e.d.clone().lerp(sm[Math.min(j+1,sm.length-1)].d,.5).normalize();
      add(a.d,ov,a.h,a.h,false);add(ov,ov,a.h,e.h,true);if(a.h-e.h>.7)foam.push({d:ov.clone(),h:e.h});add(ov,e.d,e.h,e.h,false);i=j;}else{add(a.d,b.d,a.h,b.h,false);i++;}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setIndex(I);g.computeVertexNormals();return {g,foam};}
function syncSprings(){const P=PL;if(!P.scene)return;(P.sprM||[]).forEach(m=>{P.scene.remove(m);if(m.geometry&&m.userData.own)m.geometry.dispose();});P.sprM=[];P.sprFoam=[];if(STG===0)return;
  const mat=P.sprMat||(P.sprMat=new THREE.MeshBasicMaterial({map:sprTex(),transparent:true,opacity:.88,side:THREE.DoubleSide,depthWrite:false}));
  const foamM=P.sprFM||(P.sprFM=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,depthWrite:false}));
  (S.springs||[]).forEach(q=>{const c={f:q[0],i:q[1],j:q[2],k:2},tr=sprTrace(c),{g,foam}=sprGeo(tr),m=new THREE.Mesh(g,mat);m.userData.own=1;m.renderOrder=2;P.scene.add(m);P.sprM.push(m);
    /* 샘 바위 */const d0=cellDir(c),rk=vmesh(sprRock());placeOnSphere(rk,d0,0,-.1);P.scene.add(rk);P.sprM.push(rk);
    foam.forEach(f=>{const fm=new THREE.Mesh(new THREE.CircleGeometry(1.1,10),foamM);fm.userData.own=1;fm.position.copy(f.d.clone().multiplyScalar(sprR(f.h)+.05));fm.lookAt(f.d.clone().multiplyScalar(PR*3));P.scene.add(fm);P.sprM.push(fm);P.sprFoam.push({m:fm,t:Math.random()*6,d:f.d,h:f.h});});
    if(tr.end==='pond'){const L=tr.pts[tr.pts.length-1],pm=new THREE.Mesh(new THREE.CircleGeometry(2.3,18),mat);pm.userData.own=1;pm.position.copy(L.d.clone().multiplyScalar(sprR(L.h)+.02));pm.lookAt(L.d.clone().multiplyScalar(PR*3));pm.renderOrder=2;P.scene.add(pm);P.sprM.push(pm);}});}
function sprRock(){if(sprRock.g)return sprRock.g;const g=new Geo();g.add(new THREE.DodecahedronGeometry(1,0),'#8f8a84',{p:[0,.3,0],s:1});g.add(new THREE.DodecahedronGeometry(.7,0),'#a39e97',{p:[.7,.2,.4]});g.add(new THREE.DodecahedronGeometry(.6,0),'#7f7a74',{p:[-.6,.15,-.4]});g.add(new THREE.SphereGeometry(.35,8,6),'#7fd3ff',{p:[0,1.05,0]});return sprRock.g=g.build();}
let _sprT=0;function stepSprings(dt){const P=PL;if(!P.sprM||!P.sprM.length)return;if(SPRT)SPRT.offset.y-=dt*.9;_sprT+=dt;(P.sprFoam||[]).forEach(f=>{const k=1+.18*Math.sin(_sprT*7+f.t);f.m.scale.set(k,k,k);});
  if(P.pos&&_sprT%1.2<dt&&window.__pcfx&&!S.cfg.noflash){const f=(P.sprFoam||[]).find(f=>f.d.angleTo(P.pos)*PR<25);if(f)try{__pcfx.splash(P.scene,f.d.clone().multiplyScalar(sprR(f.h)+.4));}catch(e){}}}
function bridgeAt(d){for(const e of BRS){if(e.d.dot(d)<.99)continue;const [du,dv]=cellUVd(e,d),a=(e.ax?dv:du)-e.off,c=e.ax?du:dv;if(Math.abs(a)<e.hl&&Math.abs(c)<BR_W)return .95;}return null;}
const hgt=d=>TERRA.length?clamp(hgt0(d)+terraOff(d),-4.5,10):hgt0(d);
/* 행성 단계(레벨 따라): 0=맨땅(달처럼, 공기·물·풀 없음) Lv1~2 · 1=바다·흙(대기 생김) Lv3 · 2=풀·나무 Lv4~ */
const stageOf=lv=>lv<3?0:lv<4?1:2;
const pStage=()=>stageOf(planetLv());
let STG=0;/* 지금 그려진 단계 */
const geoR=h=>h>0?PR+h:PR+h*.5-.6;
const surfR=d=>{const h=hgt(d);if(BRS.length&&h<.95){const b=bridgeAt(d);if(b!=null)return PR+b;}return STG===0?geoR(h):PR+Math.max(h,0);};
const landAt=d=>STG===0||hgt(d)>.35||(BRS.length>0&&bridgeAt(d)!=null);
/* 크레이터(맨땅 단계 색칠용): 씨앗으로 자리·크기 정함 */
let CRAT=null;function craters(){if(CRAT&&CRAT.seed===S.seed)return CRAT;const L=[];for(let i=0;i<46;i++){const d=new THREE.Vector3(hash(i,31,S.seed)-.5,hash(i,32,S.seed)-.5,hash(i,33,S.seed)-.5).normalize();L.push({d,r:(.035+Math.pow(hash(i,34,S.seed),2.2)*.16)});}CRAT={seed:S.seed,L};return CRAT;}
function cratAt(d){let v=0;for(const c of craters().L){const a=d.angleTo(c.d)/c.r;if(a<1.25){v=a<.82?Math.min(v,-1+a*.4):Math.max(v,1-Math.abs(a-1)*4);}}return v;}/* -1 바닥 · +1 테두리 */
const WILD_PLANT={tree:1,flower:1,pine:1,sprout:1};
function planetGeo(){loadTerra();loadBridges();const G=new THREE.IcosahedronGeometry(PR,72),p=G.attributes.position,v=new THREE.Vector3(),hs=[],keys=[],U=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();U[i*3]=v.x;U[i*3+1]=v.y;U[i*3+2]=v.z;keys.push(Math.round(v.x*4e4)+','+Math.round(v.y*4e4)+','+Math.round(v.z*4e4));const h=hgt(v);hs.push(h);const r=h>0?PR+h:PR+h*.5-.6;p.setXYZ(i,v.x*r,v.y*r,v.z*r);}
  G.computeVertexNormals();/* 부드러운 면: 같은 자리 꼭짓점끼리 법선 평균 */
  const n=G.attributes.normal,acc=new Map();for(let i=0;i<p.count;i++){const a=acc.get(keys[i])||[0,0,0];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);acc.set(keys[i],a);}
  for(let i=0;i<p.count;i++){const a=acc.get(keys[i]),l=Math.hypot(a[0],a[1],a[2])||1;n.setXYZ(i,a[0]/l,a[1]/l,a[2]/l);}
  G.userData.h=hs;G.userData.k=keys;G.userData.u=U;return G;}
/* 12-11: 행성 꼭짓점도 자리별 바구니에 나눠 둠 → 바꾼 자리 둘레 꼭짓점만 빨리 찾음 */
const VG=.09;function vertsNear(G,at,cs){let B=G.userData.vb;const U=G.userData.u,n=U.length/3;if(!B){B=new Map();const tmp=new Map();for(let i=0;i<n;i++){const k=((Math.floor(U[i*3]/VG)+20)*48+(Math.floor(U[i*3+1]/VG)+20))*48+(Math.floor(U[i*3+2]/VG)+20);let L=tmp.get(k);if(!L)tmp.set(k,L=[]);L.push(i);}tmp.forEach((L,k)=>B.set(k,Int32Array.from(L)));G.userData.vb=B;}
  const out=[],ix=Math.floor(at.x/VG),iy=Math.floor(at.y/VG),iz=Math.floor(at.z/VG);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const L=B.get(((ix+a+20)*48+(iy+b+20))*48+(iz+c+20));if(!L)continue;for(let q=0;q<L.length;q++){const i=L[q];if(U[i*3]*at.x+U[i*3+1]*at.y+U[i*3+2]*at.z>cs)out.push(i);}}return out;}
function paintPlanet(G,at){const hs=G.userData.h,n=hs.length,gr=clamp(.5+(planetLv()-1)/8,0,1),stg=pStage();
  /* 12-11: at(바꾼 자리)을 주면 그 둘레 꼭짓점만 다시 칠함 · 없으면 행성 전체 */
  const loc=!!(at&&G.attributes.color&&G.userData.pst===stg),c=loc?G.attributes.color.array:new Float32Array(n*3);let IDX=null;
  if(loc)IDX=vertsNear(G,at,Math.cos((TR+PATH_R+3)/PR));
  G.userData.pst=stg;const NI=loc?IDX.length:n;
  let surfaceAttr=G.getAttribute('groundSurface');
  if(!surfaceAttr){
    surfaceAttr=new THREE.BufferAttribute(new Float32Array(n*2),2);
    G.setAttribute('groundSurface',surfaceAttr);
  }
  const surface=surfaceAttr.array;
  if(loc){for(const i of IDX){surface[i*2]=0;surface[i*2+1]=0;}}else surface.fill(0);
  surfaceAttr.needsUpdate=true;
  const done=()=>{paintPaths(G,c,IDX);if(loc)G.attributes.color.needsUpdate=true;else G.setAttribute('color',new THREE.BufferAttribute(c,3));};
  if(stg===0){/* 달 같은 맨땅: 회색 표토 · 낮은 곳은 어두운 평원 · 크레이터 */
    const p=G.attributes.position,v=new THREE.Vector3(),ks=G.userData.k;for(let q=0;q<NI;q++){const i=loc?IDX[q]:q;v.fromBufferAttribute(p,i).normalize();const h=hs[i],cr=cratAt(v),nz=hash(i*7%9973,3,S.seed)*.05;
      let g=h<0?.36:h<2?.5+h*.03:h<4.5?.58:.64;g+=cr<0?cr*.09:cr*.1;g+=nz-.025;const warm=.012;c[i*3]=g+warm;c[i*3+1]=g;c[i*3+2]=g-warm;}
    done();return;}
  const wet=stg===1,season=seasonNow(),snow=season==='winter';
  const GP=GROUND_PAL[season]||GROUND_PAL.summer,sc=planetSoil().c;
  const soil=col3(sc),dry=col3(shade(sc,-18)),green=col3(GP[0]),lush=col3(GP[1]);
  const shore=col3('#f6dfad'),damp=col3('#d8b481'),rock=col3('#9a948c'),ice=col3('#f4f6fa');
  const strata=['#e6cda4','#bb8754','#975e48'].map(col3);
  const U=G.userData.u,NR=G.attributes.normal,hasPile=TERRA.some(e=>e.p),hasPaths=(S.paths||[]).length,vv=new THREE.Vector3();
  const blend=(a,b,t)=>{const f=clamp((t-a)/(b-a),0,1);return f*f*(3-2*f);};
  const cover=snow?1:wet?gr*.4:gr;
  const flowers=!wet&&(season==='spring'||season==='summer');
  for(let q=0;q<NI;q++){const i=loc?IDX[q]:q;
    const k=i*3,x=U[k],y=U[k+1],z=U[k+2];
    const patch=vnoise(x*11+21,y*11-8,z*11+5);
    const up=NR.getX(i)*x+NR.getY(i)*y+NR.getZ(i)*z;
    let h=hs[i];
    surface[i*2]=1;
    if(hasPile&&h>.6){
      vv.set(x,y,z);
      const ph=pileH(vv);
      if(ph>.05){
        if(up<.95){
          const layer=(h-hgt0(vv))/.85+(patch-.5)*.35;
          const band=Math.floor(layer),tone=((band%3)+3)%3;
          const edge=blend(.73,1,layer-band);
          for(let j=0;j<3;j++)c[k+j]=lerp(strata[tone][j],strata[(tone+1)%3][j],edge);
          continue;
        }
        h=Math.max(.7,Math.min(h-ph,3.4));
      }
    }
    if(flowers&&h>.75&&h<3.6&&up>.95){
      surface[i*2+1]=hasPaths?1-pathAmt(vv.set(x,y,z)):1;
    }
    const sandMix=blend(-.7,.65,h),landMix=blend(.35,.95,h);
    const depth=clamp((h-.6)/3,0,1)*.6;
    const tint=(blend(.2,.8,patch)-.5)*(snow?.045:1);
    for(let j=0;j<3;j++){
      const sand=lerp(damp[j],shore[j],sandMix)*(1+.08*(patch-.5));
      const land=lerp(lerp(soil[j],green[j],cover),lerp(dry[j],lush[j],cover),depth);
      const glaze=1+tint*(j===0?.36:j===1?.14:-.21);
      c[k+j]=h<3.6?lerp(sand,land*glaze,landMix):h<4.8?rock[j]:ice[j];
    }
  }
  done();}
/* 땅 높이를 위도·경도 그림으로 구워 둠 → 물 셰이더가 물가(얕은 곳)를 알아서 거품을 그림 */
function heightTex(tex,at){const W=512,H=256,d=new THREE.Vector3();
  /* 12-11: 이미 있는 그림(tex)의 at 둘레만 다시 구움 */
  if(tex&&at&&tex.image&&tex.image.width===W){const a=tex.image.data,r=(TR+2)/PR,la0=Math.asin(clamp(at.y,-1,1)),lo0=Math.atan2(at.z,at.x),y0=Math.max(0,Math.floor((la0-r)/Math.PI*H+H/2-1)),y1=Math.min(H-1,Math.ceil((la0+r)/Math.PI*H+H/2));
    for(let y=y0;y<=y1;y++){const la=((y+.5)/H-.5)*Math.PI,cl=Math.cos(la),hw=cl<r*1.5?Math.PI:Math.min(Math.PI,r/cl*1.2),xc=(lo0/(Math.PI*2)+.5)*W-.5,xr=Math.ceil(hw/(Math.PI*2)*W)+1;
      for(let xx=Math.floor(xc-xr);xx<=Math.ceil(xc+xr);xx++){const x=((xx%W)+W)%W,lo=((x+.5)/W-.5)*Math.PI*2;d.set(cl*Math.cos(lo),Math.sin(la),cl*Math.sin(lo));const v=clamp((hgt(d)+5)/12,0,1)*255,i=(y*W+x)*4;a[i]=a[i+1]=a[i+2]=v;}}
    tex.needsUpdate=true;return tex;}
  const a=new Uint8Array(W*H*4);for(let y=0;y<H;y++){const la=((y+.5)/H-.5)*Math.PI;for(let x=0;x<W;x++){const lo=((x+.5)/W-.5)*Math.PI*2;
  d.set(Math.cos(la)*Math.cos(lo),Math.sin(la),Math.cos(la)*Math.sin(lo));const v=clamp((hgt(d)+5)/12,0,1)*255,i=(y*W+x)*4;a[i]=a[i+1]=a[i+2]=v;a[i+3]=255;}}
  const t=new THREE.DataTexture(a,W,H);t.wrapS=THREE.RepeatWrapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;}
/* 물: 꼭짓점 물결, 깊이별 색, 해안 거품 띠, 잔잔한 반사광 */
function waterMat(tH){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.2,metalness:0,transparent:true,opacity:.93});m.userData.tHU={value:tH};
  m.onBeforeCompile=sh=>{bendHook(sh);sh.uniforms.uT=WU.uT;sh.uniforms.tH=m.userData.tHU;
    sh.vertexShader='uniform float uT;varying vec3 vWP;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 nd=normalize(position);transformed+=nd*(sin(dot(position,vec3(.35,.21,.27))+uT*1.5)*.08+sin(dot(position,vec3(-.22,.33,.41))*1.6+uT*2.2)*.05);
      vWP=(modelMatrix*vec4(transformed,1.)).xyz;`);
    sh.fragmentShader=`uniform float uT;uniform sampler2D tH;varying vec3 vWP;
    float seaHash(vec3 p){
      p=fract(p*.1031);
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float seaNoise(vec3 p){
      vec3 corner=floor(p);
      vec3 blend=smoothstep(vec3(0.),vec3(1.),fract(p));
      vec4 lower=vec4(seaHash(corner),seaHash(corner+vec3(1,0,0)),
                      seaHash(corner+vec3(0,1,0)),seaHash(corner+vec3(1,1,0)));
      corner.z+=1.;
      vec4 upper=vec4(seaHash(corner),seaHash(corner+vec3(1,0,0)),
                      seaHash(corner+vec3(0,1,0)),seaHash(corner+vec3(1,1,0)));
      vec4 plane=mix(lower,upper,blend.z);
      vec2 rows=mix(plane.xz,plane.yw,blend.x);
      return mix(rows.x,rows.y,blend.y);
    }
    `+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 dn=normalize(vWP);vec2 huv=vec2(atan(dn.z,dn.x)/6.2831853+.5,asin(clamp(dn.y,-1.,1.))/3.14159265+.5);
      float dd=texture2D(tH,huv).r*12.-5.-.15;
      float swell=seaNoise(vWP*.23);
      float shallows=smoothstep(-2.4,-.12,dd);/* 12-10: 더 파랗고 맑게 */
      vec3 seaColor=mix(vec3(.03,.24,.58),vec3(.10,.62,.80),shallows);
      seaColor*=mix(.93,1.07,swell);

      float shoreDepth=dd+(swell-.5)*.22;
      float shoreLine=1.-smoothstep(.12,.15,abs(shoreDepth+.14));/* 12-10: 처음 폭, 테두리는 또렷하게 *//* 12-10: 거품 띠 가늘게 */
      float wavePhase=shoreDepth*4.2-uT*1.25;
      float breaker=smoothstep(.9,.94,cos(wavePhase));/* 12-10: 거품 또렷하게 */
      breaker*=smoothstep(-1.7,-.95,dd)*(1.-smoothstep(-.58,-.24,dd));
      float foam=max(shoreLine,breaker*.75);

      float shimmer=cos(dot(vWP,vec3(.84,.32,-.53))+swell*3.-uT*.8);
      float shimmer2=cos(dot(vWP,vec3(-.61,.47,.92))*1.7-swell*2.+uT*1.1);/* 12-10: 반사광 또렷하게 */
      float glint=max(smoothstep(.955,.975,shimmer)*smoothstep(.55,.65,swell),smoothstep(.965,.985,shimmer2)*smoothstep(.45,.55,seaNoise(vWP*.9+uT*.15)));
      seaColor=mix(seaColor,vec3(1.,1.,.96),glint*.85*(1.-smoothstep(-.6,-.3,dd)));
      diffuseColor.rgb=mix(seaColor,vec3(1.,1.,1.),foam);
      diffuseColor.a=mix(diffuseColor.a,1.,foam);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=normalize(normal+vec3(sin(vWP.x*1.7+uT*1.9)+sin(vWP.y*2.3-uT*1.3),0.,cos(vWP.z*1.9+uT*1.6))*.07);`);};return m;}
const PL={};
function initPlanet(){STG=pStage();const scene=new THREE.Scene();scene.background=skyTex('#4b9fe2','#aecfea');scene.fog=new THREE.Fog(0xaecfea,50,240);
  const cam=new THREE.PerspectiveCamera(50,1,.5,600);const sun=lights(scene,0xadbfef,0x64618b,1.02);sun.shadow.bias=-.0012;sun.shadow.camera.left=sun.shadow.camera.bottom=-28;sun.shadow.camera.right=sun.shadow.camera.top=28;sun.shadow.camera.far=200;sun.shadow.camera.updateProjectionMatrix();
  const G=planetGeo();paintPlanet(G);
  const groundMat=toonMat({vertexColors:true});
  groundMat.onBeforeCompile=sh=>{
    bendHook(sh);
    sh.vertexShader=`attribute vec2 groundSurface;
varying vec3 vGroundWorld;
varying vec3 vGroundSurface;
`+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vGroundWorld=(modelMatrix*vec4(transformed,1.)).xyz;
      vGroundSurface=vec3(groundSurface,dot(normal,normalize(position)));`);
    sh.fragmentShader=`varying vec3 vGroundWorld;
varying vec3 vGroundSurface;
float groundHash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float groundBrush(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(groundHash(i),groundHash(i+vec2(1.,0.)),f.x),
             mix(groundHash(i+vec2(0.,1.)),groundHash(i+1.),f.x),f.y);
}
`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(vGroundSurface.x>.5){
        // Project along the nearest radial axis to keep the marks wide at the poles.
        vec3 axis=abs(vGroundWorld);
        vec2 p=axis.x>max(axis.y,axis.z)?vGroundWorld.zy:
               axis.y>axis.z?vGroundWorld.xz:vGroundWorld.xy;
        vec2 stroke=vec2(p.x+.37*p.y,p.y-.37*p.x)*vec2(.72,1.8);
        float brush=groundBrush(stroke)-.5;
        float top=smoothstep(.62,1.,vGroundSurface.z);
        diffuseColor.rgb*=1.+.12*brush+.055*top;
        if(vGroundSurface.y>.85&&vGroundSurface.z>.96){
          vec2 field=p/1.15,cell=floor(field);
          float fpatch=groundHash(floor(cell/3.)+17.);
          if(fpatch>.77){
            float fseed=groundHash(cell+59.);
            vec2 offset=vec2(fseed,fract(fseed*7.17))*.34+.33;
            vec2 tip=abs(fract(field)-offset);
            float star=max(tip.x,tip.y)+2.2*min(tip.x,tip.y);
            float petal=1.-smoothstep(.12,.23,star);
            vec3 flower=mix(vec3(1.,.74,.19),vec3(1.,.96,.82),step(.5,fseed));
            diffuseColor.rgb=mix(diffuseColor.rgb,flower,petal*.92);
          }
        }
      }`);
  };
  const ground=new THREE.Mesh(G,groundMat);ground.receiveShadow=true;scene.add(ground);
  const water=new THREE.Mesh(new THREE.IcosahedronGeometry(PR+.15,64),waterMat(heightTex()));scene.add(water);
  const me=makeChar(S.look);scene.add(me.g);
  /* 별 하나(태양)와 작은 달 */
  const moon=null;
  Object.assign(PL,{scene,cam,sun,ground,water,G,me,moon,decoM:[],vill:[],clouds:[],pos:new THREE.Vector3(),fwd:new THREE.Vector3(),camF:new THREE.Vector3(),target:null,ghost:null,sel:null,lv:planetLv()});
  /* 처음 시작: 땅 위 자리 찾기 */
  const d=new THREE.Vector3();let best=null;for(let i=0;i<400&&!best;i++){d.set(hash(i,1,5)-.5,hash(i,2,5)*.6+.4,hash(i,3,5)-.5).normalize();const h=hgt(d);if(h>.8&&h<2.6)best=d.clone();}
  PL.pos.copy(best||new THREE.Vector3(0,1,0));PL.fwd.set(0,0,1).projectOnPlane(PL.pos).normalize();if(PL.fwd.lengthSq()<.1)PL.fwd.set(1,0,0).projectOnPlane(PL.pos).normalize();PL.camF.copy(PL.fwd);
  if(S.deco&&S.pv!==2){S.deco=S.deco.filter(q=>!q.w);}
  if(!S.deco||S.pv!==2){S.pv=2;S.deco=S.deco||[];const wild=['tree','flower','rock','pine','flower','tree','sprout','flower'];for(let i=0;i<1500&&S.deco.filter(q=>q.w).length<130;i++){d.set(hash(i,4,S.seed)-.5,hash(i,5,S.seed)-.5,hash(i,6,S.seed)-.5).normalize();
    if(i<300)d.lerp(PL.pos,.72+hash(i,8,S.seed)*.24).normalize();const tt=wild[i%wild.length];if(hgt(d)>.35&&d.angleTo(PL.pos)*PR>modelR(tt)+5&&S.deco.every(q=>new THREE.Vector3(...q.p).angleTo(d)*PR>(modelR(q.t)+modelR(tt))*.8+1))S.deco.push({t:tt,p:d.toArray(),r:hash(i,7,1)*6.28,w:1,vr:i%4});}save();}
  S.deco.forEach(addDecoMesh);syncBridges();try{syncSprings();}catch(e){console.warn(e);}
  for(let i=0;i<14;i++){const m=objMesh('cloud');m.scale.setScalar(1.3+hash(i,1,2));m.castShadow=true;scene.add(m);PL.clouds.push({m,a:hash(i,2,2)*6.28,b:hash(i,3,2)*6.28,s:.04+hash(i,4,2)*.04});}
  /* 풀: 한 번에 그리는 묶음(인스턴스) — 바람에 흔들림, 콜라이더 없음 */
  {const gm=new THREE.InstancedMesh(model('grass',seasonVar('grass')).clone(),WMAT.grass,700);gm.receiveShadow=true;gm.frustumCulled=false;scene.add(gm);PL.grass=gm;plantGrass();}
  /* 불시착한 우주선: 시작 자리 옆 · 고칠수록 똑바로 섬 · 연기 */
  {qInit();if(!S.ship.p){const dd=PL.pos.clone().addScaledVector(PL.fwd,9/PR).normalize();S.ship.p=dd.toArray();S.ship.r=1.1;save();}
    const sm=vmesh(shipGeo());dressShip(sm);sm.userData.dir=new THREE.Vector3(...S.ship.p);sm.userData.rot=S.ship.r;scene.add(sm);PL.ship=sm;updShip();PL.smoke=[];}
  PL.fogNear=scene.fog.near;PL.fogFar=scene.fog.far;envScene(PL);
  PL.spaceTop=true;if(S.mineGate)addGate(false);if(S.labB)addLabB(false);Object.keys(S.bld||{}).forEach(k=>addBld(k,false));applyStage(false);setTimeout(()=>ensureWarp(false),0);syncVillagers();SC.planet=PL;}
function plantGrass(){const gm=PL.grass,N=700,d=new THREE.Vector3(),q=new THREE.Quaternion(),mtx=new THREE.Matrix4(),Y=new THREE.Vector3(0,1,0),sc=new THREE.Vector3();let k=0;
    for(let i=0;i<9000&&k<N;i++){d.set(hash(i,11,S.seed)-.5,hash(i,12,S.seed)-.5,hash(i,13,S.seed)-.5).normalize();if(i%3)d.lerp(PL.pos,.75+hash(i,14,S.seed)*.22).normalize();const h=hgt(d),ph=TERRA.length?pileH(d):0;if(h<.6||h-ph>4.2||pathAmt(d)>0)continue;
      if(ph>.05){const t=new THREE.Vector3(1,0,0).cross(d).normalize(),b=new THREE.Vector3().crossVectors(d,t);if([t,b,t.clone().negate(),b.clone().negate()].some(a=>Math.abs(hgt(d.clone().addScaledVector(a,.6/PR).normalize())-h)>.35))continue;}
      q.setFromUnitVectors(Y,d).multiply(new THREE.Quaternion().setFromAxisAngle(Y,hash(i,15,3)*6.28));sc.set(.8,.6+hash(i,16,3)*.5,.8);mtx.compose(d.clone().multiplyScalar(surfR(d)-.12),q,sc);gm.setMatrixAt(k++,mtx);}
    gm.count=k;gm.instanceMatrix.needsUpdate=true;}
/* 단계 보이기: 물·풀·구름·야생 식물 켜고 끄기, 자리 다시 맞추기 */
function applyStage(announce){const P=PL,st=pStage(),prev=STG;STG=st;P.airless=st===0;
  P.water.visible=st>0;P.grass.visible=st>1;P.clouds.forEach(c=>c.m.visible=st>0);
  P.decoM.forEach(m=>{const d=m.userData.deco;m.userData.off=!!(d.w&&WILD_PLANT[d.t]&&st<2);if(m.userData.off)m.visible=false;placeOnSphere(m,new THREE.Vector3(...d.p),d.r,-.15);});
  if(P.ship){P.ship.userData.dir&&updShip();}
  if(!landAt(P.pos)){/* 바다가 생겨 물에 잠기면 우주선 옆 땅으로 */const d=new THREE.Vector3();for(let i=0;i<600;i++){d.copy(P.ship?P.ship.userData.dir:P.pos).add(new THREE.Vector3(hash(i,41,1)-.5,hash(i,42,1)-.5,hash(i,43,1)-.5).multiplyScalar(.02+i*.0006)).normalize();if(landAt(d)&&!hitDeco(d)){P.pos.copy(d);break;}}P.fwd.projectOnPlane(P.pos).normalize();}
  if(announce&&st>prev){holoSay(st===1?'우와! 행성에 <b>공기가 생기고 바다</b>가 차올랐어요. 이제 하늘도 파랗고 비도 와요!<br>…들리세요? 심장 소리가 조금 편안해졌어요.':'땅에 <b>풀과 나무</b>가 자라기 시작했어요. 이 별이 숨을 쉬기 시작했어요. 진짜 살아 있는 행성이 됐어요!',['좋아!']).then(holoHide);if(st===1)setTimeout(()=>comm('레오','뭐, 바다 생겼다고? …내 바다가 더 넓을걸.'),15000);}}
/* ═════ 삽으로 땅 꾸미기 (4단계) ═════ */
const T_STEP=.95,T_MAXE=900;
function terraAdd(c,dh,pile,ramp){TV++;c=c.clone().normalize();const cl=cellOf(c,2),key=cellKey(cl),mk=o=>Object.assign(o,{c:cl},cellFrame(cl)),full=()=>{if(TERRA.length>=T_MAXE){toast('땅을 너무 많이 바꿨어요');return true;}return false;};
  if(ramp){const i=TERRA.findIndex(q=>q.rd!=null&&q.c&&cellKey(q.c)===key);if(i>=0)TERRA.splice(i,1);if(full())return false;TERRA.push(mk({h:ramp.hi,lo:ramp.lo,rd:ramp.rd,p:1}));}
  else if(pile){/* 지금 단 높이 + 한 층 */const tg=(Math.floor(pileH(cellDir(cl))/T_LV+.5)+1)*T_LV;let e=TERRA.find(q=>q.p&&q.rd==null&&q.c&&cellKey(q.c)===key);if(e)e.h=Math.max(e.h,tg);else{if(full())return false;TERRA.push(mk({h:tg,p:1}));}
    const ri=TERRA.findIndex(q=>q.rd!=null&&cellKey(q.c)===key);if(ri>=0)TERRA.splice(ri,1);}
  else{let e=TERRA.find(q=>!q.p&&q.c&&cellKey(q.c)===key);if(e)e.h+=dh;else{if(full())return false;TERRA.push(mk({h:dh,p:0}));}}
  terraCommit(cellDir(cl));return true;}
/* 12-12: 칸 하나의 단(p)·비탈(r)·구덩이(d) 찾기 */
function cellEnt(cl,kind){const key=cellKey(cl);return TERRA.find(q=>q.c&&cellKey(q.c)===key&&(kind==='r'?q.rd!=null:kind==='p'?(q.p&&q.rd==null):!q.p));}
function terraCommit(c){TV++;
  S.terra=TERRA.filter(q=>Math.abs(q.h)>.01||q.rd!=null).map(q=>{const a=[+q.d.x.toFixed(5),+q.d.y.toFixed(5),+q.d.z.toFixed(5),+q.h.toFixed(2),q.p?1:0];if(q.c)a.push(q.c.f,q.c.i,q.c.j);if(q.rd!=null)a.push(q.rd,+q.lo.toFixed(2));return a;});save();terraMesh(c);}
function terraMesh(c){const P=PL,G=P.G,U=G.userData.u,p=G.attributes.position,n=G.attributes.normal,hs=G.userData.h,ks=G.userData.k,N=p.count;
  const cO=Math.cos((TR+4)/PR),cI=Math.cos((TR+1.5)/PR),mark=[];
  for(const i of vertsNear(G,c,cO))mark.push(i);
  const v=new THREE.Vector3();for(const i of mark){v.set(U[i*3],U[i*3+1],U[i*3+2]);const h=hgt(v);hs[i]=h;const r=geoR(h);p.setXYZ(i,v.x*r,v.y*r,v.z*r);}
  const acc=new Map(),faces=new Set();for(const i of mark)faces.add(Math.floor(i/3));const a=new THREE.Vector3(),b=new THREE.Vector3(),cc=new THREE.Vector3();
  for(const fi of faces){a.fromBufferAttribute(p,fi*3);b.fromBufferAttribute(p,fi*3+1);cc.fromBufferAttribute(p,fi*3+2);const fn=new THREE.Vector3().crossVectors(cc.sub(b),a.sub(b)).normalize();
    for(let k=0;k<3;k++){const key=ks[fi*3+k],q=acc.get(key)||[0,0,0];q[0]+=fn.x;q[1]+=fn.y;q[2]+=fn.z;acc.set(key,q);}}
  for(const i of mark){const dt=U[i*3]*c.x+U[i*3+1]*c.y+U[i*3+2]*c.z;if(dt<cI)continue;const q=acc.get(ks[i]);if(!q)continue;const l=Math.hypot(q[0],q[1],q[2])||1;n.setXYZ(i,q[0]/l,q[1]/l,q[2]/l);}
  p.needsUpdate=true;n.needsUpdate=true;if(!G.boundingSphere)G.computeBoundingSphere();G.boundingSphere.radius=Math.max(G.boundingSphere.radius,PR+11);
  P.decoM.forEach(m=>{const d=m.userData.deco,dd=new THREE.Vector3(...d.p);if(dd.angleTo(c)*PR<TR+2)placeOnSphere(m,dd,d.r,-.15);});
  [P.ship,P.gate,P.labB].forEach(o=>{if(o&&o.userData.dir&&o.userData.dir.angleTo(c)*PR<TR+8){if(o===P.ship)updShip();}});
  GRIDV++;(P.gridDirty=P.gridDirty||[]).push(c.clone());(P.paintDirty=P.paintDirty||[]).push(c.clone());clearTimeout(terraMesh.t);/* 무거운 다시 칠하기는 연속으로 팔 땐 미뤘다가 손을 멈추면 한 번만, 프레임을 나눠서 · 12-11: 바꾼 칸 둘레만 */terraMesh.t=setTimeout(()=>{if(PL!==P)return;const L=P.paintDirty||[];P.paintDirty=[];const many=L.length>16;
    if(many)paintPlanet(G);else L.forEach(q=>paintPlanet(G,q));G.attributes.color.needsUpdate=true;requestAnimationFrame(()=>{if(PL!==P)return;const tu=P.water.material.userData.tHU;if(many){const old=tu.value;tu.value=heightTex();old.dispose();}else L.forEach(q=>heightTex(tu.value,q));requestAnimationFrame(()=>{if(PL===P){plantGrass();if((S.springs||[]).length)syncSprings();}});});},P.digBusy?650:300);}
const SHOVEL={pile:['⛰️','쌓기'],dig:['🕳️','파기'],fill:['🟫','메우기'],ramp:['🛤️','비탈길'],bridge:['🌉','다리'],path:['🟤','길 다지기'],spring:['💧','샘']};
/* 삽으로 다진 흙길: 높이는 그대로, 땅 색만 다진 흙색 · S.paths에 점으로 저장 */
const PATH_R=2.3,PATH_COS=Math.cos(PATH_R/110);let PATHV=null;
function pathVecs(){if(!PATHV||PATHV.n!==(S.paths||[]).length||PATHV.S!==S)PATHV={n:(S.paths||[]).length,S,v:(S.paths||[]).map(q=>new THREE.Vector3(...q))};return PATHV.v;}
function pathAmt(d){let a=0;for(const v of pathVecs()){const c=v.x*d.x+v.y*d.y+v.z*d.z;if(c>PATH_COS){const t=Math.acos(Math.min(1,c))*PR/PATH_R;a=Math.max(a,t<.7?1:1-(t-.7)/.3);}}return a;}
function paintPaths(G,c,IDX){if(!(S.paths||[]).length)return;const U=G.userData.u,pc=(()=>{const x=col3(planetSoil().c),y=col3('#b8946a');return x.map((q,j)=>lerp(q,y[j],.55)*.92);})(),v=new THREE.Vector3(),NI=IDX?IDX.length:U.length/3;for(let q=0;q<NI;q++){const i=IDX?IDX[q]:q;v.set(U[i*3],U[i*3+1],U[i*3+2]);if(G.userData.h[i]<.4)continue;const a=pathAmt(v);if(a>0){const n=hash(i%997,5,7)*.05;for(let j=0;j<3;j++)c[i*3+j]=lerp(c[i*3+j],pc[j]*(1-n),a);}}}
const dirtK=()=>planetSoil().k,dirtN=()=>(S.mat||{})[dirtK()]||0;
function terraBlock(c){const P=PL;for(const o of [P.ship,P.gate,P.labB,...Object.values(P.bld||{})])if(o&&o.userData.dir&&o.userData.dir.angleTo(c)*PR<TR+5)return '건물 가까이는 바꿀 수 없어요';
  const m=P.decoM.find(m=>!m.userData.off&&new THREE.Vector3(...m.userData.deco.p).angleTo(c)*PR<modelR(m.userData.deco.t)+1.4);if(m)return `${(ITEMS[m.userData.deco.t]||{n:'물건'}).n}을(를) 먼저 치워 주세요`;return '';}
async function shovelAt(c,near){const P=PL,mode=P.tool;/* near=1: 스페이스바(앞 칸) → 걸어가지 않고 그 자리에서 */if(!SHOVEL[mode]||P.digBusy)return;c=snapCell(c,mode==='path'?1:2);const h=hgt(c);
  if(mode==='pile'&&dirtN()<1){toast(`🟫 흙더미가 없어요<br><small>⛏ 파기로 땅을 파면 ${planetSoil().n} 흙더미가 나와요</small>`,2400);return;}
  if(mode==='pile'&&pileH(c)>=T_LV*5-.1){toast('더 높이 쌓을 수 없어요 (5층까지)');return;}if(mode==='dig'&&h<-3.6){toast('더 깊이 팔 수 없어요');return;}
  const myPit=(()=>{const g=cellEnt(cellOf(c,2),'d');return g&&g.h<-.04?g:null;})();
  let need=0;if(mode==='fill'&&myPit){need=1;if(dirtN()<1){toast('🟫 흙더미 1개가 필요해요',2000);return;}}else if(mode==='fill'){if(h>=.9){toast('여기는 이미 땅이에요<br><small>물이나 구덩이를 눌러 메워요</small>');return;}need=Math.max(1,Math.ceil((1-h)/1.4));if(dirtN()<need){toast(`🟫 흙더미 ${need}개가 필요해요 (지금 ${dirtN()}개)`,2200);return;}}
  const bl=mode==='path'||mode==='bridge'?null:terraBlock(c);if(bl){toast(bl);return;}if(mode==='path'&&hgt(c)<.4){toast('물 위에는 길을 만들 수 없어요');return;}
  P.digBusy=1;P.digMark=c.clone();
  if(!near&&c.angleTo(P.pos)*PR>3.6){const back=P.pos.clone().sub(c).projectOnPlane(c).normalize(),ax=new THREE.Vector3().crossVectors(c,back).normalize();let goal=c.clone().applyAxisAngle(ax,2.6/PR).normalize();if(!landAt(goal))goal=c.clone();P.target=goal;
    await until(()=>!P.target||c.angleTo(P.pos)*PR<3.4,2500);if(P.target&&c.angleTo(P.pos)*PR<5.2)P.target=null;if(c.angleTo(P.pos)*PR>5.2){P.target=null;P.digBusy=0;P.digMark=null;return;}}
  faceTo(c.clone().sub(P.pos));const me=P.me;me.swing=1;me.swingT=.32;await wait(90);if(curTab!=='planet'){P.digBusy=0;return;}
  const at=c.clone().multiplyScalar(surfR(c)+.2),sc=planetSoil().c;let dh=0;
  if(mode==='path'){S.paths=S.paths||[];const i=S.paths.findIndex(q=>new THREE.Vector3(...q).angleTo(c)*PR<PATH_R*.8);if(i>=0)S.paths.splice(i,1);else S.paths.push(c.toArray().map(x=>+x.toFixed(5)));save();paintPlanet(P.G,c);clearTimeout(shovelAt.gt);shovelAt.gt=setTimeout(()=>{if(PL===P)plantGrass();},400);dust(at,c,new THREE.Color(shade(sc,-20)).getHex(),5);JUICE.stop=.04;floatText(i>=0?'길 지움':'🟤 꾹꾹',at,P.cam,'#ffe7a8');qEv('terra');renderPanel();await wait(110);P.digBusy=0;P.digMark=null;return;}
  if(mode==='ramp'){const cl=cellOf(c,2),cd=cellDir(cl),key=cellKey(cl),ex=TERRA.findIndex(q=>q.rd!=null&&q.c&&cellKey(q.c)===key);
    if(ex>=0){TERRA.splice(ex,1);TV++;terraAdd(cd,0,false);addMat(dirtK(),1);floatText('비탈길 치움 +🟫 1',at,P.cam,'#ffe7a8');}
    else{const lo=pileH(cd),want=c.clone().sub(P.pos);let best=null;[[1,0,0],[-1,0,1],[0,1,2],[0,-1,3]].forEach(([di,dj,rd])=>{const n={f:cl.f,i:cl.i+di,j:cl.j+dj,k:2},nd=cellDir(n),hi=pileH(nd);if(hi-lo<T_LV-.1)return;const sc2=nd.clone().sub(cd).normalize().dot(want.clone().normalize());if(!best||sc2>best.sc)best={rd,hi:Math.min(hi,lo+T_LV),sc:sc2};});
      if(!best){toast('🛤️ 언덕 바로 옆 칸을 눌러 주세요<br><small>한 층 높은 칸 쪽으로 비탈길이 생겨요</small>',2400);P.digBusy=0;P.digMark=null;return;}
      if(dirtN()<1){toast('🟫 흙더미 1개가 필요해요',2000);P.digBusy=0;P.digMark=null;return;}
      if(!terraAdd(cd,0,false,{rd:best.rd,lo,hi:best.hi})){P.digBusy=0;return;}S.mat[dirtK()]--;save();floatText('🛤️ 비탈길 -🟫 1',at,P.cam,'#ffd0b0');}
    dust(at,c,new THREE.Color(sc).getHex(),5);JUICE.stop=.05;qEv('terra');renderPanel();await wait(110);P.digBusy=0;P.digMark=null;return;}
  if(mode==='spring'){const cl=cellOf(c,2);S.springs=S.springs||[];const ex=S.springs.findIndex(q=>q[0]===cl.f&&q[1]===cl.i&&q[2]===cl.j);
    if(ex>=0){S.springs.splice(ex,1);S.sub.H2O=(S.sub.H2O||0)+SPR_COST;floatText(`샘 치움 +💧 ${SPR_COST}`,at,P.cam,'#9fe4ff');}
    else{if(STG===0){toast('💧 바다가 생긴 뒤에 샘을 놓을 수 있어요',2000);P.digBusy=0;P.digMark=null;return;}if(h<.9){toast('💧 땅 위에 놓아 주세요<br><small>높은 산 위에 놓으면 폭포가 생겨요</small>',2000);P.digBusy=0;P.digMark=null;return;}
      if(S.springs.length>=SPR_MAX){toast(`💧 샘은 ${SPR_MAX}개까지 놓을 수 있어요`,1800);P.digBusy=0;P.digMark=null;return;}
      if((S.sub.H2O||0)<SPR_COST){toast(`💧 물(H₂O) ${SPR_COST}개가 필요해요 (지금 ${S.sub.H2O||0}개)<br><small>실험실 작업책상에서 H 2개 + O 1개로 만들어요</small>`,2400);P.digBusy=0;P.digMark=null;return;}
      S.sub.H2O-=SPR_COST;S.springs.push([cl.f,cl.i,cl.j]);floatText(`💧 샘 -💧 ${SPR_COST}`,at,P.cam,'#9fe4ff');if(!(S.tut&&S.tut.spring)){S.tut=S.tut||{};S.tut.spring=1;holoTip('샘이 솟았어요! 물은 <b>낮은 쪽</b>으로 흘러요. 산 위에 놓으면 <b>폭포</b>가 되고, 막힌 곳엔 웅덩이가 생겨요. 비탈길이나 파기로 물길을 만들어 보세요.');}}
    save();syncSprings();JUICE.stop=.05;qEv('terra');renderPanel();await wait(110);P.digBusy=0;P.digMark=null;return;}
  if(mode==='bridge'){const cl=cellOf(c,2),key=cellKey(cl);S.bridges=S.bridges||[];const ex=S.bridges.findIndex(q=>q[0]===cl.f&&q[1]===cl.i&&q[2]===cl.j);
    if(ex>=0){S.bridges.splice(ex,1);addMat('log',BR_COST);floatText(`다리 치움 +🪵 ${BR_COST}`,at,P.cam,'#ffe7a8');}
    else{if(STG===0||hgt(cellDir(cl))>=.35){toast('🌉 물(강·바다) 칸을 눌러 주세요',2000);P.digBusy=0;P.digMark=null;return;}if(((S.mat||{}).log||0)<BR_COST){toast(`🪵 통나무 ${BR_COST}개가 필요해요 (지금 ${(S.mat||{}).log||0}개)`,2200);P.digBusy=0;P.digMark=null;return;}
      const F=cellFrame(cl),w=c.clone().sub(P.pos).projectOnPlane(F.d);const ax=Math.abs(w.dot(F.t))>=Math.abs(w.dot(F.b))?0:1;const al=ax?F.b:F.t,ext=sg=>{for(let k=.5;k<=12;k+=.25){const d=F.d.clone().addScaledVector(al,sg*k/PR).normalize();if(hgt(d)>.35)return k+1.2;}return 0;},e1=ext(1),e2=ext(-1);
      if(!e1||!e2){toast('🌉 강이 너무 넓어요<br><small>다리는 양쪽 땅까지 12칸 안이어야 해요</small>',2200);P.digBusy=0;P.digMark=null;return;}
      S.mat.log-=BR_COST;S.bridges.push([cl.f,cl.i,cl.j,ax,+((e1-e2)/2).toFixed(2),+((e1+e2)/2).toFixed(2)]);floatText(`🌉 다리 -🪵 ${BR_COST}`,at,P.cam,'#ffd0b0');}
    save();loadBridges();syncBridges();JUICE.stop=.05;qEv('terra');renderPanel();await wait(110);P.digBusy=0;P.digMark=null;return;}
  {const cl=cellOf(c,2),cd=cellDir(cl);let done='';
    if(mode==='dig'){const r=cellEnt(cl,'r'),pe=cellEnt(cl,'p');
      if(r){TERRA.splice(TERRA.indexOf(r),1);done='비탈길 치움';}
      else if(pe){const lv=Math.round(pe.h/T_LV)-1;if(lv<=0)TERRA.splice(TERRA.indexOf(pe),1);else pe.h=lv*T_LV;done=lv<=0?'단 치움':'한 층 내림';}
      if(done)addMat(dirtK(),1);}
    else if((mode==='pile'||mode==='fill')&&myPit){myPit.h=Math.min(0,myPit.h+T_STEP);if(myPit.h>-.05)TERRA.splice(TERRA.indexOf(myPit),1);S.mat[dirtK()]-=1;done=myPit.h>-.05?'평평하게':'한 층 메움';}
    if(done){terraCommit(cd);dust(at,c,new THREE.Color(sc).getHex(),5);chips(at,c,new THREE.Color(shade(sc,-15)).getHex(),3);JUICE.stop=.05;
      floatText(`${done} ${mode==='dig'?'+':'-'}🟫 1`,at,P.cam,mode==='dig'?'#ffe7a8':'#ffd0b0');qEv('terra');renderPanel();await wait(120);P.digBusy=0;P.digMark=null;return;}}
  let flood=0;if(mode==='pile')dh=T_STEP;else if(mode==='dig'){dh=-T_STEP;
    /* 바다 높이보다 깊이 파려면 가방에 물(H₂O)이 있어야 물이 차오름 · 없으면 마른 바닥에서 멈춤 */
    if(STG>0&&h-T_STEP<.45){if(h<.35)flood=0;else if((S.sub.H2O||0)>=1)flood=1;else{dh=-(h-.5);if(dh>-.08){P.digBusy=0;P.digMark=null;waterTip();return;}}}}
  else dh=Math.min(1-h+.3,need*1.4);
  if(!terraAdd(c,dh,mode==='pile')){P.digBusy=0;return;}
  dust(at,c,new THREE.Color(sc).getHex(),mode==='dig'?7:5);chips(at,c,new THREE.Color(shade(sc,-15)).getHex(),mode==='dig'?6:3);JUICE.stop=.05;
  if(flood){S.sub.H2O--;save();floatText('-💧 물 1',at.clone().addScaledVector(c,1.5),P.cam,'#9fe4ff');toast('💧 물 1개를 부어 물이 차올랐어요',1800);}else if(mode==='dig'&&STG>0&&hgt(c)>=.35&&hgt(c)<.6&&dh>-T_STEP+.01)waterTip();
  if(mode==='dig'){addMat(dirtK(),1);floatText(`+🟫 ${planetSoil().n}`,at,P.cam,'#ffe7a8');}else{S.mat[dirtK()]-=mode==='fill'?need:1;save();floatText(`-🟫 ${mode==='fill'?need:1}`,at,P.cam,'#ffd0b0');}
  if(!landAt(P.pos)){const away=P.pos.clone().sub(c).projectOnPlane(P.pos).normalize();for(let k=1;k<30;k++){const ax=new THREE.Vector3().crossVectors(P.pos,away).normalize(),np=P.pos.clone().applyAxisAngle(ax,k*.5/PR).normalize();if(landAt(np)){P.pos.copy(np);break;}}}
  qEv('terra');renderPanel();await wait(120);P.digBusy=0;P.digMark=null;}
/* 12-11 스페이스바: 캐릭터가 보는 쪽 바로 앞 칸 (도구 칸 크기에 맞춰 이웃 칸 중 정면에 가장 가까운 칸) */
function frontCell(){const P=PL,k=P.tool==='path'?1:2,cl=cellOf(P.pos,k),c0=cellDir(cl),f=P.fwd.clone().projectOnPlane(P.pos).normalize();let best=null,bs=-2;
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const d=cellDir(cellOf(cellDir({f:cl.f,i:cl.i+a,j:cl.j+b,k}),k)),sc=d.clone().sub(c0).projectOnPlane(P.pos).normalize().dot(f);if(sc>bs){bs=sc;best=d;}}
  return best||P.pos.clone().addScaledVector(f,(k*GC)/PR).normalize();}
function spaceShovel(){const P=PL;if(!SHOVEL[P.tool]){if(P.ghost)placeGhost();return;}if(P.digBusy)return;P.target=null;shovelAt(frontCell(),1);}
function waterTip(){toast('💧 바다보다 깊게 파려면 가방에 <b>물(H₂O)</b>이 있어야 해요<br><small>실험실 작업책상에서 H 2개 + O 1개로 만들어요</small>',2800);}
/* 꾸미기 중에는 손에 삽 */
function syncShovel(){const c=PL.me;if(!c)return;const want=curTab==='planet'&&pSub==='deco';if(!want&&PL.mvD){setGhost(null);}if(want&&PL.G&&!PL.G.userData.vb)vertsNear(PL.G,PL.pos,1);if(want&&!c.shovelM){if(c.toolM&&c.tmpTool){c.armR.remove(c.toolM);c.toolM=null;c.tmpTool=0;}const t=vmesh(model('shovel').clone());t.position.set(0,-.78,.08);t.rotation.x=Math.PI/2;t.scale.setScalar(.85);c.armR.add(t);c.shovelM=t;c.toolM=t;}
  else if(!want&&c.shovelM){c.armR.remove(c.shovelM);if(c.toolM===c.shovelM)c.toolM=null;c.shovelM=null;}}
function placeOnSphere(obj,dir,rot,lift=0){const up=dir.clone().normalize();obj.position.copy(up).multiplyScalar(surfR(up)+lift);obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),up);if(rot)obj.rotateY(rot);}
function addDecoMesh(d){if(isFl(d.t)&&!d.w)flowerGene(d);const m=objMesh(d.t,(d.vr||0)+seasonVar(d.t));const _dp=new THREE.Vector3(...d.p).normalize();placeOnSphere(m,_dp,d.r,decoLift(d.t,_dp));if(d.t==='whale'){const tl=vmesh(model('whaleTail'));tl.position.set(0,-1.6,-4.3);m.add(tl);const sp=vmesh(model('spout'),false);sp.position.set(0,.25,2.2);sp.userData.k=1.7;sp.scale.setScalar(.001);m.add(sp);m.userData.tail=tl;m.userData.spout=sp;}m.userData.deco=d;PL.scene.add(m);PL.decoM.push(m);
  if(d.t==='lamp'){const l=new THREE.PointLight(0xffd88a,6,10,1.6);l.position.set(0,3.4,0);m.add(l);}return m;}
function refreshPlanetLv(){const lv=planetLv();if(lv!==PL.lv){if(lv>PL.lv)setTimeout(()=>ensureWarp(true),600);const up=lv>PL.lv;PL.lv=lv;paintPlanet(PL.G);PL.G.attributes.color.needsUpdate=true;const ns=stageOf(lv);if(ns!==STG)applyStage(up);else if(up)toast(`🌍 행성 Lv.${lv}!<br><small>${ns===0?'다음 단계까지 조금 더!':'땅이 더 푸르러졌어요'}</small>`,2600);if(up){syncVillagers();qEv('plv',0);/* PIXELFX-PC */if(!(S.cfg&&S.cfg.noflash))window.__pcfx&&__pcfx.levelUp();if(lv>=5)setTimeout(()=>{try{pipiSmith5();}catch(e){}},3200);}save();}$('#plv').textContent=lv;}
/* 주민(친구) */
/* 우리 행성 주민 = 이웃 행성에서 데려온 동물·로봇 (지금 사는 주민 최대 10명) · S.ever = 한 번이라도 같이 산 주민(누적) */
const CREW_MAX=10;const villL=()=>S.crew||[];
function everAdd(v,SS){SS=SS||S;SS.ever=SS.ever||[];const k=v.sp+'_'+v.idx;if(!SS.ever.includes(k))SS.ever.push(k);}
function everN(){return (S.ever||[]).length;}
(S.crew||[]).forEach(c=>everAdd(c));
function syncVillagers(){if(!PL.scene)return;const lv=planetLv();villL().forEach((v,i)=>{if(lv<v.lv||PL.vill.some(q=>q.v===v))return;const c=npcChar(v);PL.scene.add(c.g);
  const p=PL.pos.clone().applyAxisAngle(new THREE.Vector3(1,0,0).cross(PL.pos).normalize(),.25+i*.15).applyAxisAngle(PL.pos,i*2.1);
  PL.vill.push({v,c,pos:p.normalize(),fwd:new THREE.Vector3(0,0,1).projectOnPlane(p).normalize(),t:0,walk:0});if(PL.vill.length>1&&!VISIT&&S.cfg.news!==false)toast(`🏠 ${v.n}이(가) 행성에 이사 왔어요!`,2400);});}
/* 구 위에서 이동: 위치와 방향을 함께 돌림 */
/* 부딪힘(콜라이더): 꽃·새싹 말고는 모두 막힘 · 나무는 줄기, 집은 몸체 크기 (반지름, 화면 단위) */
const COL={tree:1.3,pine:1.3,rock:0,fence:1.6,lamp:.7,crystal:1.4,fountain:0,house:0,statue:0};
const colR=t=>isFl(t)||t==='sprout'||t==='grass'||isTile(t)?0:COL[t]||modelR(t)*.85;const ME_R=.9;
function hitDeco(np){for(const k in (PL.bld||{})){const m=PL.bld[k];if(m.userData.dir.angleTo(np)*PR<BLD[k].col+ME_R)return m.userData.dir;}if(PL.labB&&PL.labB.userData.dir.angleTo(np)*PR<7.6+ME_R)return PL.labB.userData.dir;if(PL.gate&&PL.gate.userData.dir.angleTo(np)*PR<4.6+ME_R)return PL.gate.userData.dir;if(PL.ship&&PL.ship.userData.dir.angleTo(np)*PR<4.2+ME_R)return PL.ship.userData.dir;for(const m of PL.decoM){if(m.userData.off)continue;const r=colR(m.userData.deco.t);if(!r)continue;const dd=m.userData.dir||(m.userData.dir=m.position.clone().normalize());if(dd.angleTo(np)*PR<r+ME_R)return dd;}return null;}
function sphereMove(pos,fwd,dir,dist,extra,slide=1){const axis=new THREE.Vector3().crossVectors(pos,dir).normalize(),a=dist/PR;const np=pos.clone().applyAxisAngle(axis,a).normalize();
  if(!landAt(np))return false;
  /* 쌓은 단 위로는 비탈길로만 올라감 · 뛰어내리기는 한 층씩 */if(TERRA.length&&pileH(pos)-pileH(np)>dist*.9+.02&&pileH(pos)-pileH(pos.clone().applyAxisAngle(axis,a+1.7/PR).normalize())>T_LV+.35){if(pos===PL.pos&&!climbTip.t){climbTip.t=1;setTimeout(()=>climbTip.t=0,4000);toast('⛰ 너무 높아요<br><small>뛰어내리기는 한 층씩만 · 🛤️ 비탈길로 내려가요</small>',2200);}return false;}
  if(TERRA.length&&pileH(np)-pileH(pos)>dist*.9+.02){if(pos===PL.pos&&!climbTip.t){climbTip.t=1;setTimeout(()=>climbTip.t=0,4000);toast('⛰ 너무 가팔라요<br><small>꾸미기 › 🛤️ 비탈길을 만들면 올라갈 수 있어요</small>',2200);}return false;}
  const hd=hitDeco(np);if(hd){if(!slide)return false;/* 미끄러지기: 물건 쪽으로 가는 성분을 빼고 다시 */const n=pos.clone().sub(hd).projectOnPlane(pos).normalize(),d2=dir.clone().projectOnPlane(pos).normalize(),k=d2.dot(n);if(k>=0)return false;const s2=d2.addScaledVector(n,-k);if(s2.lengthSq()<1e-4)return false;return sphereMove(pos,fwd,s2.normalize(),dist*s2.length(),extra,0);}pos.copy(np);fwd.applyAxisAngle(axis,a).projectOnPlane(pos).normalize();if(extra)extra.applyAxisAngle(axis,a).projectOnPlane(pos).normalize();return true;}
function orientChar(c,pos,face){c.g.position.copy(pos).multiplyScalar(surfR(pos)-.1);const m=new THREE.Matrix4(),z=face.clone().normalize(),y=pos.clone().normalize(),x=new THREE.Vector3().crossVectors(y,z).normalize();m.makeBasis(x,y,z.crossVectors(x,y));c.g.quaternion.setFromRotationMatrix(m);}
let joy=null;const keys={};const climbTip={t:0};
/* 걷기·달리기: 달리기 버튼을 켜면 늘 달리고, 끄면 늘 걸음 */
const RUNK=1.75,isRun=()=>!!(S&&S.cfg&&S.cfg.run),mvK=()=>(isRun()?RUNK:1)*(typeof buffOn==='function'&&buffOn('spd')?1.2:1),legK=()=>isRun()?1.45:1;
function updRunB(){const b=$('#runB');if(!b)return;const r=isRun();b.classList.toggle('on',r);b.innerHTML=r?'🏃<small>달리기</small>':'🚶<small>걷기</small>';}
/* 12-11: 글자 칸에 입력하는 중엔 캐릭터가 안 움직이게 · 창을 벗어나면 눌린 키를 모두 뗌(계속 걸어가는 문제) */
const typingIn=e=>{const t=e&&e.target;return !!(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)));};
addEventListener('keydown',e=>{if(typingIn(e))return;keys[e.key.toLowerCase()]=1;});addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;});
/* 마우스로 누른 버튼에 초점이 남으면 스페이스바가 그 버튼을 또 눌러요 → 마우스 클릭 뒤엔 초점을 뺌 */
document.addEventListener('click',e=>{if(e.detail>0){const b=e.target.closest&&e.target.closest('button');if(b&&b===document.activeElement)b.blur();}},true);
/* 화면 기준 방향: 지금 카메라의 오른쪽·위쪽을 땅에 눕힌 것 → 조이스틱을 민 방향 그대로 걸어감 */
function camAxes(cam,up){cam.updateMatrixWorld();const r=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0).projectOnPlane(up).normalize(),f=new THREE.Vector3().crossVectors(up,r).normalize();return {r,f};}
function inputVec(){if(EXITING)return {x:0,y:0};let x=0,y=0;if(keys.w||keys.arrowup)y+=1;if(keys.s||keys.arrowdown)y-=1;if(keys.a||keys.arrowleft)x-=1;if(keys.d||keys.arrowright)x+=1;if(joy&&joy.on){x+=joy.x;y+=joy.y;}const l=Math.hypot(x,y);return l>1?{x:x/l,y:y/l}:{x,y};}
/* 카메라: 사람이 직접 돌리기(yaw)·기울이기(p)·거리(z) — 자동으로 돌지 않음 */
const CAMS={planet:{p:.67,z:1},hunt:{p:.82,z:1},mine:{p:.9,z:1},room:{p:.8,z:1}};
/* 실내 문 표시: 떠 있는 표지 + 깜빡이는 화살표 + 바닥 빛 */
function labelSprite(txt,bg='#2a8a5a'){const c=document.createElement('canvas');c.width=320;c.height=84;const g=c.getContext('2d');g.fillStyle=bg;g.beginPath();g.roundRect(4,4,312,76,22);g.fill();g.lineWidth=6;g.strokeStyle='#ffffff';g.stroke();g.fillStyle='#fff';g.font='bold 38px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,160,45);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));sp.scale.set(4.4,1.15,1);sp.renderOrder=999;return sp;}
function doorPlane(w=1.55,h=2.05){const c=document.createElement('canvas');c.width=128;c.height=168;const g=c.getContext('2d');
  const gr=g.createRadialGradient(64,100,10,64,100,90);gr.addColorStop(0,'rgba(255,220,120,.55)');gr.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=gr;g.fillRect(0,0,128,168);
  g.fillStyle='#5a3a22';g.fillRect(22,18,84,140);g.fillStyle='#ffe9a8';g.fillRect(30,26,68,132);g.fillStyle='#a86a3a';g.beginPath();g.moveTo(30,26);g.lineTo(78,34);g.lineTo(78,150);g.lineTo(30,158);g.closePath();g.fill();
  g.strokeStyle='#7a4a28';g.lineWidth=3;g.strokeRect(38,44,30,40);g.strokeRect(38,96,30,44);g.fillStyle='#ffd84a';g.beginPath();g.arc(70,98,5,0,7);g.fill();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.05;return m;}
function exitDoor(dz){const g=new THREE.Group(),ring=new THREE.Mesh(new THREE.RingGeometry(.9,1.4,28),new THREE.MeshBasicMaterial({color:0x8affc0,transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.08;g.add(ring);
  const d=doorPlane();d.position.z=dz;g.add(d);ring.onBeforeRender=()=>{const t=performance.now()/1000;ring.material.opacity=.35+Math.sin(t*4)*.25;ring.scale.setScalar(1+Math.sin(t*4)*.08);};return g;}
function exitMark(txt,bg,h=4.4){const g=new THREE.Group(),sp=labelSprite(txt,bg);sp.position.y=h;g.add(sp);const col=new THREE.Color(bg||'#2a8a5a');
  const ar=new THREE.Mesh(new THREE.ConeGeometry(.45,.9,4),new THREE.MeshBasicMaterial({color:0xffe060,depthTest:false,transparent:true}));ar.rotation.x=Math.PI;ar.position.y=h-1.3;ar.renderOrder=998;g.add(ar);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.9,1.4,28),new THREE.MeshBasicMaterial({color:0x8affc0,transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.08;g.add(ring);
  ar.onBeforeRender=()=>{const t=performance.now()/1000;ar.position.y=h-1.3+Math.sin(t*4)*.25;ar.rotation.y=t*2;ring.material.opacity=.35+Math.sin(t*4)*.25;ring.scale.setScalar(1+Math.sin(t*4)*.08);};return g;}
let pSub='walk',bubbleEl=null,bubbleT=0,bubbleOn=null;
/* 꾸미기 격자: 캐릭터 둘레 반지름 15 안의 칸 선 · 물건=작은 칸(2) 진하게, 땅 꾸미기=큰 칸(4)만 */
const GRID_R=15;let GRIDV=0;
function gridLines(P,k){const pts=[],R=GRID_R/PR,s2=GCA*k,me=P.pos,step=.6/PR,lift=d=>d.clone().multiplyScalar(surfR(d)+.1);
  GF.forEach((F,f)=>{const dn=me.dot(F.n);if(dn<.3)return;const U0=Math.atan2(me.dot(F.u),dn),V0=Math.atan2(me.dot(F.v),dn),Q=Math.PI/4;
    for(const axis of [0,1]){const C0=axis?V0:U0,O0=axis?U0:V0;for(let m=Math.ceil((C0-R*1.3)/s2);m*s2<=C0+R*1.3;m++){const C=m*s2;if(Math.abs(C)>Q+1e-6)continue;let prev=null;
      for(let o=O0-R*1.3;o<=O0+R*1.3;o+=step){const oo=clamp(o,-Q,Q);const d=axis?cellUV(f,oo,C):cellUV(f,C,oo);const ok=d.angleTo(me)<R;if(ok&&prev){pts.push(prev,lift(d));}prev=ok?lift(d):null;if(oo!==o)prev=null;}}}});
  return pts;}
function gridMesh(P){const want=curTab==='planet'&&pSub==='deco'&&!VISIT&&STG>=0,k=SHOVEL[P.tool]&&P.tool!=='path'?2:1,ck0=want?cellKey(cellOf(P.pos,1))+'|'+k:'',ck=ck0+'|'+GRIDV;
  if(P.gridK===ck)return;
  /* 12-11: 같은 자리에서 땅만 바뀌었으면 바뀐 칸 둘레 선만 높이를 다시 맞춤 */
  if(want&&P.grid&&P.gridK0===ck0&&(P.gridDirty||[]).length){const cs=Math.cos((TR+2.5)/PR),D=P.gridDirty;P.gridDirty=[];const u=new THREE.Vector3();
    P.grid.children.forEach(m=>{const pa=m.geometry.attributes.position,U=m.userData.u;let ch=0;for(let i=0;i<pa.count;i++){const x=U[i*3],y=U[i*3+1],z=U[i*3+2];if(!D.some(q=>q.x*x+q.y*y+q.z*z>cs))continue;u.set(x,y,z);const r=surfR(u)+.1;pa.setXYZ(i,x*r,y*r,z*r);ch=1;}if(ch)pa.needsUpdate=true;});
    P.gridK=ck;return;}
  P.gridK=ck;P.gridK0=ck0;P.gridDirty=[];if(P.grid){P.scene.remove(P.grid);P.grid.traverse(o=>o.geometry&&o.geometry.dispose());P.grid=null;}if(!want)return;
  const g=new THREE.Group(),mk=(pts,col,op)=>{if(!pts.length)return;const G=new THREE.BufferGeometry().setFromPoints(pts),m=new THREE.LineSegments(G,new THREE.LineBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false}));m.userData.u=new Float32Array(pts.length*3);pts.forEach((v,i)=>{const l=v.length()||1;m.userData.u[i*3]=v.x/l;m.userData.u[i*3+1]=v.y/l;m.userData.u[i*3+2]=v.z/l;});m.renderOrder=3;m.frustumCulled=false;g.add(m);};
  if(k===1)mk(gridLines(P,1),0xffffff,.32);mk(gridLines(P,2),k===2?0xffffff:0xfff4c0,k===2?.55:.5);P.grid=g;P.scene.add(g);}
/* 좁은 물 폴짝: 걸을 때 폭 2.5 · 달릴 때 폭 5까지 · 착지할 땅이 한 층 넘게 높거나, 두 층 아래면 안 뜀 */
const JUMP_W=2.5,JUMP_R=5;
function tryJump(P,dir){if(P.jump||STG===0)return false;const axis=new THREE.Vector3().crossVectors(P.pos,dir).normalize(),at=k=>P.pos.clone().applyAxisAngle(axis,k/PR).normalize();
  if(landAt(at(.45)))return false;const max=isRun()?JUMP_R:JUMP_W;let land=null;for(let k=.5;k<=max+.6;k+=.25){const d=at(k);if(landAt(d)){land=at(Math.min(k+.7,max+1.3));if(!landAt(land))land=d;break;}}
  if(!land){if(!jumpTip.t&&!isRun()){jumpTip.t=1;setTimeout(()=>jumpTip.t=0,5000);toast('💧 물이 넓어요<br><small>🏃 달리면 좁은 물은 뛰어 건널 수 있어요 · 넓으면 🌉 다리</small>',2200);}return false;}
  const dh=pileH(land)-pileH(P.pos);if(dh>.3||dh<-(T_LV+.35))return false;
  P.jump=1;const from=P.me.g.position.clone(),to=land.clone().multiplyScalar(surfR(land)-.1),up=P.pos.clone();
  hop(P.me,from,to,up,isRun()?420:520,1,1,f=>P.meFx=f).then(()=>{P.pos.copy(land);P.fwd.projectOnPlane(P.pos).normalize();P.jump=0;dust(to,land,0xe8e0d0,4);});return true;}
const jumpTip={t:0};
function stepPlanet(dt,now){const P=PL,iv=inputVec(),up=P.pos;let moving=false;syncShovel();gridMesh(P);
  const right=new THREE.Vector3().crossVectors(P.camF,up).normalize();
  let dir=null;if(iv.x||iv.y){P.target=null;const ax=camAxes(P.cam,up);dir=ax.f.multiplyScalar(iv.y).addScaledVector(ax.r,iv.x);}
  else if(P.target){const t=P.target.clone().projectOnPlane(up);if(P.target.angleTo(up)*PR<.6)P.target=null;else dir=t;}
  if(dir&&dir.lengthSq()>1e-4){P.ghostAt=null;dir.normalize();const sp=8*mvK()*dt*Math.min(1,Math.hypot(iv.x,iv.y)||1);if(P.jump){}else if(sphereMove(P.pos,P.fwd,dir,sp,P.camF)){moving=true;P.fwd.lerp(dir,.25).projectOnPlane(P.pos).normalize();}else if(!tryJump(P,dir))P.target=null;}
  orientChar(P.me,P.pos,P.fwd);animChar(P.me,dt,moving,9*legK());
  {const c=P.me;if(c.swingT){const neg=c.swingT<0,t=Math.abs(c.swingT),T=neg?.4:.32,k=1-t/T;c.g.rotateX((neg?-1:1)*(k<.4?-k/.4*.35:Math.sin((k-.4)/.6*Math.PI)*.55));t>dt?c.swingT=(neg?-1:1)*(t-dt):c.swingT=0;}
    if(c.jumpT>0){c.jumpT=Math.max(0,c.jumpT-dt);c.g.position.addScaledVector(P.pos,Math.sin(c.jumpT/.45*Math.PI)*1.2);}
    if(c.kb>0){c.kbT=c.kbT||c.kb;c.kb=Math.max(0,c.kb-dt);const k=1-c.kb/c.kbT,o=k<.25?k/.25:Math.pow(1-(k-.25)/.75,2);c.g.position.addScaledVector(P.fwd,-o*.7);if(!c.kb)c.kbT=0;}if(P.meFx)P.meFx(c,dt);}
  if(P.ship&&S.ship.lv<10&&rnd()<dt*(10-S.ship.lv)*1.2){const up2=P.ship.userData.dir,m=new THREE.Mesh(new THREE.SphereGeometry(.32,6,4),new THREE.MeshBasicMaterial({color:0x8a8a94,transparent:true,opacity:.6}));m.position.copy(up2).multiplyScalar(surfR(up2)+2.6);P.scene.add(m);P.smoke.push({m,up:up2,t:0});}
  for(let i=(P.smoke||[]).length-1;i>=0;i--){const f=P.smoke[i];f.t+=dt;f.m.position.addScaledVector(f.up,dt*2.2);f.m.scale.setScalar(1+f.t*.9);f.m.material.opacity=Math.max(0,.6*(1-f.t/2.6));if(f.t>2.6){P.scene.remove(f.m);f.m.material.dispose();P.smoke.splice(i,1);}}
  /* 카메라: 캐릭터 뒤 위에서 */
  const crs=({slow:.6,normal:1,fast:1.6})[S.cfg.crs||'normal'],camRot=keys.q?1:keys.e?-1:0;if(camRot)P.camF.applyAxisAngle(up,camRot*dt*1.6*crs);if(S.cfg.cfol&&moving&&!P.camLook){P.camF.lerp(P.fwd,Math.min(1,dt*1.1*crs)).projectOnPlane(up).normalize();}if(P.rot){const s=Math.sign(P.rot)*Math.min(Math.abs(P.rot),dt*2.4*crs);P.camF.applyAxisAngle(up,s);P.rot-=s;}
  if(P.intro>0)P.intro=Math.max(0,P.intro-dt);const base=up.clone().multiplyScalar(surfR(up)),nar=innerWidth<innerHeight?1.45:1,C=CAMS.planet,D=24.2*nar*C.z*(1+Math.pow(P.intro||0,2)*1.1),want=base.clone().addScaledVector(up,D*Math.sin(C.p)).addScaledVector(P.camF,-D*Math.cos(C.p));
  if(!P.camT||!P.camInit)P.camT=want.clone();else P.camT.lerp(want,Math.min(1,dt*6));setBend(P,up);P.cam.position.copy(bendP(P.camT));P.camInit=true;P.cam.up.copy(up);{const lt=base.clone().addScaledVector(up,1.5).addScaledVector(P.camF,3);if(P.camLook){P._cl=(P._cl||lt).lerp(P.camLook,Math.min(1,dt*5));P.cam.lookAt(bendP(P._cl));}else if(P._cl){P._cl.lerp(lt,Math.min(1,dt*5));P.cam.lookAt(bendP(P._cl));if(P._cl.distanceTo(lt)<.05)P._cl=null;}else P.cam.lookAt(bendP(lt));}if(JUICE.shake>0){JUICE.shake=Math.max(0,JUICE.shake-dt*1.8);const a=JUICE.shake*JUICE.shake*2.2;P.cam.position.add(new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(a));}
  {const u=up.clone().normalize(),ax=Math.abs(u.y)>.95?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),east=new THREE.Vector3().crossVectors(ax,u).normalize(),north=new THREE.Vector3().crossVectors(u,east);
    applyEnv(P,base,u,east,north,P.cam.far);post.uniforms.uPR.value=PR;if(P.airless)P.fx.g.visible=false;else{P.fx.g.visible=true;P.fx.step(dt,base,u,(x,z)=>-(x*x+z*z)/(2*PR)-.2);}
    P.decoM.forEach(m=>{const l=m.children[0];if(l&&l.isPointLight)l.intensity=lerp(1.5,9,clamp(1-ENV.sunI/.8,0,1));});}
  {const cp=P.camT||P.cam.position,hd=P.me.g.position,seg=hd.clone().sub(cp),L=seg.length();seg.normalize();P.decoM.forEach(m=>{const ty=m.userData.deco.t;modelR(ty);const up=m.userData.dir||(m.userData.dir=m.position.clone().normalize()),hh=MODEL_H[ty]||2,c=m.position.clone().addScaledVector(up,hh*.6),rr=Math.max(modelR(ty),hh*.45)+1;const v=c.clone().sub(cp),t=v.dot(seg);const near=t>0&&t<L-3&&v.clone().addScaledVector(seg,-t).length()<rr*.75;m.visible=!m.userData.off&&!near&&c.distanceTo(cp)>rr+1;});}
  P.clouds.forEach(c=>{c.a+=dt*c.s;const d=new THREE.Vector3(Math.cos(c.a)*Math.cos(c.b),Math.sin(c.b),Math.sin(c.a)*Math.cos(c.b));c.m.position.copy(d).multiplyScalar(PR+34);c.m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d);});
  P.vill.forEach(o=>{if(o.hold)return;o.t-=dt;if(o.t<=0){o.walk=rnd()<.6?1.5+rnd()*2.5:0;o.t=o.walk||1+rnd()*3;o.fwd.applyAxisAngle(o.pos,(rnd()-.5)*2.6);}
    let mv=false;if(o.walk>0){o.walk-=dt;mv=sphereMove(o.pos,o.fwd,o.fwd.clone(),2.2*dt,null,0);if(!mv)o.fwd.applyAxisAngle(o.pos,2);}
    orientChar(o.c,o.pos,o.fwd);animChar(o.c,dt,mv,7);});
  /* 꾸미기: 놓을 자리 미리 보기 (캐릭터 앞) */
  if(P.ghost){let d=P.ghostAt||P.pos.clone().addScaledVector(P.fwd,(3+modelR(P.ghostT))/PR).normalize();d=snapCell(d,1);if(isTile(P.ghostT))P.ghostR=gridRot(d);let tb=null;if(P.ghostT==='sewing'){tb=plTable(d);if(tb){d=tb.userData.dir.clone();P.ghostR=tb.userData.deco.r||0;}}placeOnSphere(P.ghost,d,P.ghostR||0,decoLift(P.ghostT,d));const ok=P.ghostT==='sewing'?!!tb:canPlace(d,P.ghostT);P.ghost.userData.ok=ok;P.ghost.material=ok?GHOST_OK:GHOST_NO;P.ghost.userData.d=d;}
  if(bubbleEl&&bubbleOn){bubbleT-=dt;const s=toScreen(bubbleOn.c.g.position.clone().addScaledVector(bubbleOn.pos,4.4),P.cam);bubbleEl.style.left=s.x+'px';bubbleEl.style.top=s.y+'px';if(bubbleT<=0){bubbleEl.remove();bubbleEl=null;}}
  if(P.sel){const s=P.sel;s.scale.setScalar(1+Math.abs(Math.sin(now/200))*.08);}cbTick(P);}
const GHOST_OK=toonMat({vertexColors:true,transparent:true,opacity:.6,emissive:0x2050ff,emissiveIntensity:.35}),GHOST_NO=toonMat({vertexColors:true,transparent:true,opacity:.5,emissive:0xff2020,emissiveIntensity:.5});
const canPlace=(d,t)=>lifeOk(t)&&Object.keys(PL.bld||{}).every(k=>PL.bld[k].userData.dir.angleTo(d)*PR>BLD[k].col+2+modelR(t))&&!(PL.labB&&PL.labB.userData.dir.angleTo(d)*PR<9+modelR(t))&&habOk(d,t)&&!(PL.gate&&PL.gate.userData.dir.angleTo(d)*PR<5+modelR(t))&&!(PL.ship&&PL.ship.userData.dir.angleTo(d)*PR<5+modelR(t))&&PL.decoM.every(m=>{if(m.userData.off)return true;if(t==='frog'&&LILY.includes(m.userData.deco.t))return true;const a=isTile(t),b=isTile(m.userData.deco.t),dd=m.position.clone().normalize().angleTo(d)*PR;return a&&b?dd>TILE_W*.9:a||b?true:dd>(modelR(m.userData.deco.t)+modelR(t))*.75+.5;})&&d.angleTo(PL.pos)*PR>modelR(t)*.6+1;
/* ═════ 행성 위 상황 버튼(오른쪽 아래): 바다→낚시·잠수 · 바위→채광 · 나무→벌목 · 주민→대화 ═════ */
const SEA_POOL=[{k:'mackerel',n:'고등어',c:'fish',i:'🐟'},{k:'shark',n:'백상아리',c:'fish',i:'🦈'},{k:'dolphin',n:'돌고래',c:'fish',i:'🐬'},{k:'seal',n:'물범',c:'fish',i:'🦭'},
  {k:'nori',n:'김',c:'weed',i:'🍃'},{k:'miyeok',n:'미역',c:'weed',i:'🌿'},{k:'kelp',n:'다시마',c:'weed',i:'🌿'},{k:'parae',n:'파래',c:'weed',i:'🌱'},{k:'agar',n:'우뭇가사리',c:'weed',i:'🪸'},
  {k:'crab',n:'꽃게',c:'crust',i:'🦀'},{k:'shrimp',n:'새우',c:'crust',i:'🦐'},{k:'barnacle',n:'따개비',c:'crust',i:'🐚'},{k:'clam',n:'바지락',c:'crust',i:'🦪'},
  {k:'jelly',n:'해파리',c:'other',i:'🪼'},{k:'star',n:'불가사리',c:'other',i:'⭐'},{k:'urchin',n:'성게',c:'other',i:'🟣'},{k:'octo',n:'문어',c:'other',i:'🐙'},{k:'conch',n:'소라',c:'other',i:'🐚'}];
/* 광물 10종 중 행성마다 3종 · 채광으로 얻음 / 벌목은 통나무 */
/* 광물 10종 중 행성마다 3종 (구성 원소는 나중에 작업대에서 분해) */
const MIN_POOL=[{k:'quartz',n:'석영',i:'💎',el:['Si','O']},{k:'feldspar',n:'장석',i:'🔶',el:['K','Al','Si','O']},{k:'biotite',n:'흑운모',i:'⬛',el:['K','Mg','Fe','Al','Si','O']},{k:'olivine',n:'감람석',i:'🟢',el:['Mg','Fe','Si','O']},{k:'calcite',n:'방해석',i:'⚪',el:['Ca','C','O']},
  {k:'magnetite',n:'자철석',i:'🧲',el:['Fe','O']},{k:'chalcopyrite',n:'황동석',i:'🟡',el:['Cu','Fe','S']},{k:'sphalerite',n:'섬아연석',i:'🟤',el:['Zn','S']},{k:'halite',n:'암염',i:'🧂',el:['Na','Cl']},{k:'fluorite',n:'형석',i:'🟣',el:['Ca','F']}];
const LOG={k:'log',n:'통나무',i:'🪵'},STONE={k:'stone',n:'돌',i:'🪨'};
/* 채굴 부산물 · 희귀템 */
const EXTRA=[{k:'gravel',n:'자갈',i:'🫘'},{k:'coal',n:'석탄',i:'⚫'},{k:'flint',n:'부싯돌',i:'🔪'},{k:'fossil',n:'화석 조각',i:'🦴'},{k:'meteor',n:'운석 조각',i:'☄️'},{k:'relic',n:'고대 유물 조각',i:'🏺'},{k:'bud',n:'새순',i:'🌱'},{k:'sap',n:'나무 수액',i:'🍯'},{k:'cicada',n:'매미 허물',i:'🦗'},{k:'leafG',n:'초록 잎',i:'🍃'},{k:'acorn',n:'도토리',i:'🌰'},{k:'pinecone',n:'솔방울',i:'🌲'},{k:'icicle',n:'고드름',i:'🧊'},{k:'twig',n:'마른 가지',i:'🥢'}];
const GEMS=[{k:'gem_amethyst',n:'자수정 원석',i:'💜'},{k:'gem_ruby',n:'루비 원석',i:'❤️'},{k:'gem_sapphire',n:'사파이어 원석',i:'💙'},{k:'gem_emerald',n:'에메랄드 원석',i:'💚'}];
const EX=k=>EXTRA.find(q=>q.k===k);
const pickW=L=>{const t=L.reduce((a,q)=>a+q[1],0);let r=rnd()*t;for(const q of L){r-=q[1];if(r<=0)return q[0];}return L[0][0];};
/* 행성 위 바위 채광 한 번에 나오는 것 */
function rockDrop(){const L=planetMin();return pickW([[STONE,58],[EX('gravel'),14],[EX('flint'),5],[L[0],8],[L[1],6],[L[2],4],[EX('fossil'),3],[EX('meteor'),2]]);}
/* 광산 블록이 깨질 때(층이 깊을수록 희귀템 ↑) */
function blockDrops(k,lv){const L=planetMin(),out=[],deep=Math.min(1,lv/15);
  if(k==='stone')out.push(pickW([[STONE,70],[EX('gravel'),18],[EX('flint'),8]]));else if(k==='dirt')out.push(pickW([[planetSoil(),85],[EX('gravel'),15]]));
  else if(k==='granite')out.push(pickW([[STONE,60],[MIN_POOL.find(q=>q.k==='feldspar'),25],[MIN_POOL.find(q=>q.k==='quartz'),15]]));else if(k==='mantle')out.push(pickW([[MIN_POOL.find(q=>q.k==='olivine'),70],[STONE,30]]));else if(k==='core')out.push(MIN_POOL.find(q=>q.k==='magnetite'));
  else if(k==='coal')out.push(EX('coal'));else if(k==='gem')out.push(GEMS[Math.floor(rnd()*GEMS.length)]);else if(ORE.includes(k))out.push(L[ORE.indexOf(k)%3]);
  if(rnd()<.06+deep*.04){out.push(EX('fossil'));FOS_LV=lv;}if(rnd()<.02+deep*.05)out.push(EX('meteor'));if(lv>=5&&rnd()<.01+deep*.04)out.push(EX('relic'));if(lv>=3&&rnd()<(.01+deep*.03)*(hasPerk('shine')?2:1))out.push(GEMS[Math.floor(rnd()*GEMS.length)]);if(rnd()<.01)out.push(BOSSKEY);return out;}
function planetMin(){const sd=S.seed;return MIN_POOL.slice().sort((a,b)=>hash(MIN_POOL.indexOf(a),63,sd)-hash(MIN_POOL.indexOf(b),63,sd)).slice(0,3);}
/* 흙 5종 중 1 · 과일 4종 중 1 (행성마다 씨앗으로 정해짐) */
const SOIL_POOL=[{k:'soil_sand',n:'모래흙',i:'🟨',c:'#c8a868'},{k:'soil_loam',n:'양토(검은 흙)',i:'⬛',c:'#4e4036'},{k:'soil_clay',n:'점토',i:'🟫',c:'#a07858'},{k:'soil_ash',n:'화산재 흙',i:'🌋',c:'#6e6a66'},{k:'soil_red',n:'붉은 흙',i:'🟥',c:'#a8583a'}];
const FRUIT_POOL=[{k:'fruit_apple',n:'사과',i:'🍎',c:'#ff5a4a'},{k:'fruit_grape',n:'포도',i:'🍇',c:'#8a4ac8'},{k:'fruit_tangerine',n:'귤',i:'🍊',c:'#ffa030'},{k:'fruit_pear',n:'배',i:'🍐',c:'#e8d870'}];
const planetSoil=()=>SOIL_POOL[Math.floor(hash(5,64,S.seed)*SOIL_POOL.length)];
const planetFruit=()=>FRUIT_POOL[Math.floor(hash(6,65,S.seed)*FRUIT_POOL.length)];
const BOSSKEY={k:'bossKey',n:'우두머리 소환 부적',i:'🎫'};
/* 탐험 행성 특산 재료 */
const XMATS=[{k:'xm_bcoral',n:'푸른 산호',i:'🪸'},{k:'xm_bell',n:'종탑 조각',i:'🔔'},{k:'xm_petal',n:'꽃잎',i:'🌸'},{k:'xm_seed',n:'반짝 씨앗',i:'🌰'},{k:'xm_cactus',n:'선인장 열매',i:'🌵'},{k:'xm_sandglass',n:'모래 유리',i:'⏳'},{k:'xm_shell',n:'소라 껍데기',i:'🐚'},{k:'xm_pearl',n:'진주',i:'⚪'},{k:'xm_ice',n:'얼음 조각',i:'🧊'},{k:'xm_snow',n:'눈 결정',i:'❄️'},
  {k:'xm_spore',n:'빛 포자',i:'✨'},{k:'xm_mushcap',n:'버섯 갓',i:'🍄'},{k:'xm_lava',n:'용암석',i:'🌋'},{k:'xm_sulfur',n:'황 결정',i:'🟡'},{k:'xm_quartz',n:'수정 조각',i:'🔮'},{k:'xm_prism',n:'프리즘 결정',i:'💠'},{k:'xm_fluff',n:'구름 솜',i:'☁️'},{k:'xm_spark',n:'번개 알갱이',i:'⚡'},{k:'xm_bolt',n:'반짝 나사',i:'🔩'},{k:'xm_chip',n:'회로 칩',i:'💾'}];
const MAT_ALL=()=>[BOSSKEY,STONE,...XMATS,...EXTRA,...MIN_POOL,...GEMS,LOG,...SOIL_POOL,...FRUIT_POOL,{k:'bell',n:'종탑의 종',i:'🔔'},{k:'pulse',n:'맥박 방울',i:'✨'},{k:'coreX',n:'핵 결정',i:'🔶'},{k:'ribbon',n:'기억의 리본',i:'🎀'},{k:'snowflake',n:'눈 결정',i:'❄️'},{k:'petal',n:'벚꽃잎',i:'🌸'},{k:'shell',n:'조개껍데기',i:'🐚'},{k:'maple',n:'단풍잎',i:'🍁'}];
function addMat(k,n){if(k==='fossil'&&n>0&&typeof FOSSILS!=='undefined'){for(let i=0;i<n;i++){const f=fossilPick();S.mat=S.mat||{};S.mat['fp_'+f]=(S.mat['fp_'+f]||0)+1;const q=FOSSILS.find(x=>x.k===f);if(S.musNpc&&q&&S.mat['fp_'+f]===q.c&&!(S.museum||{})[f])setTimeout(()=>toast(`🐢 <b>느릿 관장</b> <small>(통신)</small><br>어이, ${q.n} 조각이 다 모였구먼! 박물관으로 가져오게. 내가 맞춰 주지.`,3600),700);}save();return;}if(k==='arcShard'){arcOpen(n);return;}S.mat=S.mat||{};S.mat[k]=(S.mat[k]||0)+n;save();if(k==='relic'&&n>0)relicGot(n);if(k==='bossKey')setTimeout(()=>toast('🎫 <b>우두머리 소환 부적</b>을 찾았어요!<br><small>우두머리 맵에서 우두머리를 하루 한 번 더 부를 수 있어요 (하루 최대 5번)</small>',3000),200);if(k==='stone'&&!S.mineGate&&S.mat.stone>=GATE_COST&&!(S.tut&&S.tut.gate)){S.tut=S.tut||{};S.tut.gate=1;save();setTimeout(()=>{if(!$('#holo').hidden)return;holoTip('돌이 8개 모였어요! 아래 칸의 <b>🏗 광산 입구 짓기</b>를 누르면 광산을 만들 수 있어요.');},900);}if(curTab==='planet'&&!bagOpen&&pSub==='walk'&&k==='stone')renderPanel();}
const SEA_CAT={fish:'어류·포유류',weed:'해조류',crust:'갑각류',other:'그 밖의 바다 생물'};
/* 행성마다 6종: 종류(어류·갑각류·연체동물·해조류)마다 최소 1종 */
function planetSea(){const sd=S.seed,cats=Object.keys(SEA_CAT),pick=[];cats.forEach((c,ci)=>{const L=SEA_POOL.filter(q=>q.c===c);pick.push(L[Math.floor(hash(ci,61,sd)*L.length)]);});
  const rest=SEA_POOL.filter(q=>!pick.includes(q)).sort((a,b)=>hash(SEA_POOL.indexOf(a),62,sd)-hash(SEA_POOL.indexOf(b),62,sd));return pick.concat(rest.slice(0,2));}
const ACT={t:0,k:'',busy:0,fish:null,lock:0};
/* 채광·벌목: 한 개체당 3번 → 쿨타임 뒤 다시 */const FARM_N=3,FARM_CD=90;
const fmtCd=ms=>{const t=Math.ceil(ms/1000);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
/* 손맛: 히트스톱 · 화면 흔들림 · 파편/먼지/불꽃 */
const JUICE={stop:0,shake:0,fx:[]};
function chips(pos,up,col,n){for(let i=0;i<n;i++){const m=new THREE.Mesh(bitG,toonMat({color:col}));m.scale.setScalar(.9+rnd()*.8);m.position.copy(pos);PL.scene.add(m);
  const t=new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).projectOnPlane(up).normalize().multiplyScalar(2+rnd()*4);JUICE.fx.push({m,k:'chip',v:t.addScaledVector(up,3+rnd()*4),up:up.clone(),t:0,life:.7+rnd()*.3});}}
function dust(pos,up,col,n){for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.35,8,6),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.7}));m.position.copy(pos);PL.scene.add(m);
  const t=new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).projectOnPlane(up).normalize().multiplyScalar(1+rnd()*1.5);JUICE.fx.push({m,k:'dust',v:t.addScaledVector(up,.6+rnd()*.6),up:up.clone(),t:0,life:.6+rnd()*.3});}}
function spark(pos){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.5),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:1}));m.position.copy(pos);PL.scene.add(m);JUICE.fx.push({m,k:'spark',v:new THREE.Vector3(),t:0,life:.14});/* PIXELFX-PC */window.__pcfx&&__pcfx.hit(PL.scene,bendP(pos));}
function stepJuice(dt){for(let i=JUICE.fx.length-1;i>=0;i--){const f=JUICE.fx[i];f.t+=dt;const k=f.t/f.life;
    if(f.k==='chip'){f.v.addScaledVector(f.up,-22*dt);f.m.position.addScaledVector(f.v,dt);f.m.rotation.x+=dt*10;f.m.rotation.z+=dt*7;const g=f.m.position.clone().normalize(),r=surfR(g)+.1;if(f.m.position.length()<r){f.m.position.copy(g).multiplyScalar(r);f.v.multiplyScalar(-.3);}}
    else if(f.k==='dust'){f.m.position.addScaledVector(f.v,dt);f.v.multiplyScalar(1-dt*2.5);f.m.scale.setScalar(1+k*2.2);f.m.material.opacity=.7*(1-k);}
    else if(f.k==='spark'){f.m.scale.setScalar(1+k*2.5);f.m.material.opacity=1-k;f.m.lookAt(PL.cam.position);}
    if(f.t>=f.life){PL.scene.remove(f.m);/* 12-11: 재질은 버리지 않음 → 셰이더를 다시 만들지 않아 끊김 없음 */if(f.k!=='chip')f.m.geometry.dispose();JUICE.fx.splice(i,1);}}
  /* 맞은 물건 찌그러짐(스프링) · 쿨타임 중엔 작아짐 */const now=Date.now();
  PL.decoM.forEach(m=>{const d=m.userData.deco;if(!d.w||!(d.t==='rock'||d.t==='tree'||d.t==='pine'))return;const base=d.cd>now?.62:1;m.userData.bs=lerp(m.userData.bs==null?base:m.userData.bs,base,Math.min(1,dt*4));
    let sq=m.userData.sq||0;if(sq>0){sq=Math.max(0,sq-dt*5);m.userData.sq=sq;}const w=Math.sin(sq*Math.PI*2.5)*sq;m.scale.set(m.userData.bs*(1+w*.18),m.userData.bs*(1-w*.22),m.userData.bs*(1+w*.18));});}
function nearWater(P){if(STG===0)return false;const u=P.pos;for(let a=0;a<8;a++){const dir=P.fwd.clone().applyAxisAngle(u,a*Math.PI/4);for(const r of [2.2,3.6]){const ax=new THREE.Vector3().crossVectors(u,dir).normalize(),q=u.clone().applyAxisAngle(ax,r/PR);if(!landAt(q))return true;}}return false;}
function actTarget(P){const u=P.pos;let best=null,bd=1e9;if(P.supply&&P.supply.userData.landed&&P.supply.userData.dir.angleTo(u)*PR<4.5)return {k:'supply'};for(const k in (P.bld||{})){const m=P.bld[k];if(m.userData.rise!=null)continue;const dr=doorOf(m,BLD[k].door);if(dr.d.angleTo(u)*PR<3.6)return {k};}
  {const w=P.decoM.find(m=>!m.userData.off&&m.userData.deco.t==='wardrobe'&&m.position.clone().normalize().angleTo(u)*PR<4.2);if(w)return {k:'ward',m:w};}
  {const w=P.decoM.find(m=>!m.userData.off&&m.userData.deco.t==='sewing'&&m.position.clone().normalize().angleTo(u)*PR<4.2);if(w)return {k:'sew',m:w};}
  if(SNW.held&&SNW.ball)return {k:'roll'};{const b=snowNear(u);if(b)return {k:'roll',b};}
  {const w=P.decoM.find(m=>!m.userData.off&&m.userData.deco.t==='kitchen'&&m.position.clone().normalize().angleTo(u)*PR<4.6);if(w)return {k:'cook',m:w};}
  if(P.labB&&P.labB.userData.rise==null){const g=P.labB,f=g.userData.face.clone().projectOnPlane(g.userData.dir).normalize(),door=g.userData.dir.clone().applyAxisAngle(new THREE.Vector3().crossVectors(g.userData.dir,f).normalize(),7.2/PR);if(door.angleTo(u)*PR<4)return {k:'lab'};}if(P.gate&&P.gate.userData.rise==null&&P.gate.userData.dir.angleTo(u)*PR<8)return {k:'gate'};
  P.vill.forEach(o=>{const d=o.pos.angleTo(u)*PR;if(d<4.2&&d<bd){bd=d;best={k:'talk',o};}});if(best)return best;
  P.decoM.forEach(m=>{if(m.userData.off||!m.visible&&m.userData.off)return;const dd=m.userData.deco;if(!dd.w)return;const k=dd.t==='rock'?'mine':(dd.t==='tree'||dd.t==='pine')?'chop':null;if(!k)return;const dir=m.userData.dir||(m.userData.dir=m.position.clone().normalize()),d=dir.angleTo(u)*PR-modelR(dd.t);if(d<2.4&&d<bd){bd=d;best={k,m};}});
  if(best)return best;if(nearWater(P))return {k:'sea'};return null;}
const ACT_UI={forge:[['forgeOpen','⚒️','강화 부탁']],roll:[['roll','⛄','굴리기']],sew:[['sew','🧵','옷 만들기']],cook:[['cook','🍳','요리하기']],museum:[['enterMus','🚪','들어가기']],scope:[['observe','🔭','관측하기']],supply:[['openSupply','📦','열기']],shop:[['enterShop','🚪','들어가기']],warp:[['warp','🌀','워프']],wb:[['wbOpen','🔨','작업하기']],store:[['enterStore','🚪','들어가기']],ward:[['ward','👗','옷장 열기']],lab:[['enterLab','🚪','들어가기']],gate:[['enter','🚪','들어가기']],chopF:[['chop','🪓','벌목'],['fruit','🍎','따기']],talk:[['talk','💬','대화']],mine:[['mine','⛏️','채광']],chop:[['chop','🪓','벌목']],sea:[['fish','🎣','낚시'],['dive','🤿','잠수']]};
/* 오른쪽 아래 A 버튼: 가장 가까운 대상에 맞는 행동 하나 (작은 버튼은 같은 대상의 다른 행동) */
const actHTML=L=>!L.length?`<button class="abtn off" disabled aria-label="A 버튼 (근처에 할 일이 없어요)"><b class="ak">A</b></button>`:L.map((b,i)=>i?`<button data-act="${b[0]}" class="sub" aria-label="${b[2]}">${b[1]}<small>${b[2]}</small></button>`:`<button data-act="${b[0]}" class="abtn ${b[0]==='atk'?'atkB':''}" aria-label="A: ${b[2]}"><b class="ak">A</b>${b[1]}<small>${b[2]}</small></button>`).reverse().join('');
function stepAct(dt){const W=$('#actW');
  if(curTab==='room'&&!cineOn&&RM.scene){ACT.t-=dt;if(ACT.t>0)return;ACT.t=.15;if(ACT.busy)return;const L=roomActs(),k='r:'+L.map(q=>q[0]).join(',');if(k===ACT.k)return;ACT.k=k;
    W.hidden=false;W.innerHTML=actHTML(L);return;}
  if(curTab==='hunt'&&!cineOn&&HT.scene){const nn=!!(HT.npc&&Math.hypot(HT.pos.x-HT.npc.c.g.position.x,HT.pos.z-HT.npc.c.g.position.z)<4.6),key='h:'+(nn?'n':'');if(W.hidden||ACT.k!==key){ACT.k=key;W.hidden=false;W.innerHTML=actHTML(nn?[['xTalk','💬','대화'],['atk','⚔️','공격']]:[['atk','⚔️','공격']]);W.querySelectorAll('[data-act=atk]').forEach(x=>x.classList.add('atkB'));}return;}
  if(curTab==='mine'&&!cineOn&&MN.scene){ACT.t-=dt;if(ACT.t>0)return;ACT.t=.15;if(ACT.busy)return;const L=mineActs(),k='m:'+L.map(q=>q[0]).join(',');if(k===ACT.k)return;ACT.k=k;
    W.hidden=false;W.innerHTML=actHTML(L);return;}
  const show=curTab==='planet'&&pSub==='walk'&&!cineOn&&PL.scene;if(!show){if(!W.hidden)W.hidden=true;ACT.k='';return;}
  ACT.t-=dt;if(ACT.t>0)return;ACT.t=.15;if(ACT.busy)return;const tg=actTarget(PL);ACT.cur=tg;let k=tg?tg.k:'';if(VISIT&&k!=='talk')k='';if(k===ACT.k&&!W.hidden)return;ACT.k=k;
  if(VISIT&&k!=='talk')k='';if(!k){W.hidden=false;W.innerHTML=actHTML([]);return;}W.hidden=false;
  if(tg.m&&tg.m.userData.deco.cd>Date.now()){W.innerHTML=`<button class="abtn off" data-act="${k}" aria-label="쿨타임"><b class="ak">A</b>⏳<small>${fmtCd(tg.m.userData.deco.cd-Date.now())}</small></button>`;ACT.k='';return;}
  const ui=k==='chop'&&STG>=2&&!(tg.m.userData.deco.fr>Date.now())?ACT_UI.chopF.map((q,i)=>i?[q[0],planetFruit().i,'따기']:q):ACT_UI[k];
  W.innerHTML=actHTML(ui);}
/* 행성 위에서 채광·벌목할 때만 손에 곡괭이 (도끼 모형은 디자인 때 추가) */
function holdTool(c,tool){if(!c.toolM){const t=vmesh(model(tool).clone());t.position.set(0,-.78,.08);t.rotation.x=Math.PI/2;t.scale.setScalar(.85);c.armR.add(t);c.toolM=t;c.tmpTool=1;}clearTimeout(c.toolT);c.toolT=setTimeout(()=>{if(c.tmpTool&&c.toolM){c.armR.remove(c.toolM);c.toolM=null;c.tmpTool=0;}},2500);}
function faceTo(dir){const P=PL;const f=dir.clone().projectOnPlane(P.pos);if(f.lengthSq()>1e-6)P.fwd.copy(f.normalize());}
function swing(n=1){const c=PL.me;let k=0;const it=setInterval(()=>{k++;c.g.position.addScaledVector(PL.pos,k%2?.25:-.25);if(k>=n*2)clearInterval(it);},90);}
async function doAct(a){const P=PL,tg=ACT.cur;if(ACT.busy&&a!=='fish')return;
  if(a==='xTalk')return xTalk();
  if(a==='coreGo')return coreEnter();if(/^core[A-Z]/.test(a||''))return coreAct(a);
  if(a==='wbOpen'){WB.open=true;bagOpen=false;ACT.k='';renderPanel();if(!(S.tut&&S.tut.wb)){S.tut=S.tut||{};S.tut.wb=1;save();holoTip('작업대에서는 <b>광물을 분해</b>해 원소를 얻고, 통나무와 돌로 <b>가구</b>를 만들 수 있어요. 만든 가구는 집 안에 놓아 꾸며요!');}return;}
  if(a==='warp')return goHunt();
  if(a==='enterMus'){if(!S.musNpc){museumArrival(PL.bld.museum);return;}return enterRoom('museum');}if(a==='musTalk')return musTalk();if(a==='musNext')return musNext();if(a==='musView')return musView();if(a==='observe')return observe();
  if(a==='forgeOpen')return forgeOpen();if(a==='enterStore')return enterRoom('store');if(a==='enterShop')return enterRoom('shop');if(a==='openSupply')return openSupply();if(a==='shopTalk')return shopTalk('shop');if(a==='mktTalk')return shopTalk('mkt');if(a==='ward')return openWard();if(a==='sew'){SEWP.open=true;if(curTab==='room')RM.work=true;bagOpen=false;ACT.k='';renderPanel();return;}if(a==='roll')return;if(a==='cook'){COOKP.open=true;COOKP.tab='make';if(curTab==='room')RM.work=true;bagOpen=false;ACT.k='';renderPanel();return;}if(a==='storeOpen'){RM.work=true;ACT.k='';renderPanel();return;}if(a==='roomDeco'){RM.deco=true;ACT.k='';renderPanel();return;}
  if(a==='enter')return enterMine();if(a==='enterLab')return enterLab();if(a==='leave')return leaveLab();if(a==='work'){RM.work=true;LAB.mode=LAB.mode||'mix';ACT.k='';renderPanel();return;}if(a==='exit')return exitMine();if(a==='down'){goDown();ACT.k='';return;}
  if(a==='dig'){const now=Date.now();if(ACT.lock>now)return;const f=mineFront();if(!f)return;ACT.lock=now+380;MN.path=[];MN.dig=null;const d=new THREE.Vector2(cellX(f.x),cellZ(f.z)).sub(MN.pos);MN.face=Math.atan2(d.x,d.y);MN.me.swing=1;await wait(120);
    hitBlock(f.x,f.z);ACT.k='';return;}
  if(a==='fruit'&&tg&&tg.m){const m=tg.m,dd=m.userData.deco;faceTo(m.userData.dir.clone().sub(P.pos));P.me.swing=1;m.userData.sq=.6;const fr=planetFruit();for(let i=0;i<2;i++)setTimeout(()=>dropItem(fr,m.userData.dir,modelR(dd.t)*.5+.6),i*160);dd.fr=Date.now()+FARM_CD*2*1000;save();ACT.k='';return;}
  if(a==='talk'&&tg&&tg.o){faceTo(tg.o.pos.clone().sub(P.pos));if(VISIT&&tg.o.v.sp){adoptTalk(tg.o);return;}if(tg.o.v.sp&&await crewQuest(tg.o))return;if(tg.o.v.sp&&isBday(tg.o.v)){say(tg.o,'오늘 내 생일이야! 🎂 좋아하는 원소 선물 주면 정말 기쁠 거야');qEv('friend');return;}const f=S.fr[tg.o.v.id]||{h:0};say(tg.o,f.h>=6&&rnd()<.4?'우리 친한 친구지?':pickOf(vSay(tg.o.v)));qEv('friend');return;}
  if((a==='mine'||a==='chop')&&tg&&tg.m){const m=tg.m,dd=m.userData.deco,now=Date.now();if(ACT.lock>now)return;faceTo(m.userData.dir.clone().sub(P.pos));
    if(dd.cd>now){toast(`⏳ ${a==='mine'?'바위':'나무'}가 다시 자라는 중이에요 (${fmtCd(dd.cd-now)})`,1400);return;}
    ACT.lock=now+300;holdTool(P.me,'pick');P.me.swingT=.32;P.me.swing=1;await wait(130);/* 휘두른 뒤 맞는 순간 */
    const up=m.userData.dir,hitP=m.position.clone().addScaledVector(up,a==='mine'?1:1.6).lerp(P.me.g.position.clone().addScaledVector(P.pos,1),.35);
    JUICE.stop=.075;P.me.recoil=1;P.me.kb=.26;m.userData.sq=1;
    const col=a==='mine'?0x9a948c:0x8a5a2a;chips(hitP,up,col,a==='mine'?9:7);chips(hitP,up,a==='mine'?0xd8d0c0:0x5aa04a,4);dust(hitP,up,a==='mine'?0xc8c0b0:0xb89a70,4);spark(hitP);
    /* 부딪힐 때마다 바닥에 아이템이 떨어짐 → 가까이 가면 자동으로 가방에 */
    {const g=a==='mine'?rockDrop():LOG;dropItem(g,up,modelR(dd.t)+.6);if(buffOn('luck')&&rnd()<.3)dropItem(g,up,modelR(dd.t)+.6);if(a==='chop')chopSeason(up,modelR(dd.t)+.6);else seasonDrop(up,modelR(dd.t)+.6);if(a==='chop'&&rnd()<.04){const f=pickOf(FLS.slice(1));S.items[f.t]=(S.items[f.t]||0)+1;save();setTimeout(()=>toast(`🌱 ${f.i} <b>${f.n} 씨앗</b>을 주웠어요!<br><small>꾸미기에서 심을 수 있어요</small>`,2400),500);}if(rnd()<.015)setTimeout(()=>dropItem(BOSSKEY,up,modelR(dd.t)+.6),300);if(a==='mine'&&rnd()<.025*bookMul())setTimeout(()=>dropItem(bookItem(bookPick('rock')),up,modelR(dd.t)+.6),200);}
    dd.hp=(dd.hp==null?FARM_N:dd.hp)-1;
    if(dd.hp<=0){dd.hp=null;dd.cd=now+(hasPerk('leaf')?60:FARM_CD)*1000;P.me.kb=.32;dust(m.position.clone().addScaledVector(up,.8),up,col,8);chips(m.position.clone().addScaledVector(up,1),up,col,10);ACT.k='';ACT.t=0;}
    save();return;}
  if(a==='fish'){/* 던지기 → 찌가 흔들리면(!) 다시 눌러 낚기 */const W=$('#actW'),b=W.querySelector('[data-act=fish]');
    if(ACT.fish==='bite'){ACT.fish=null;ACT.busy=0;P.me.jumpT=.45;P.me.swingT=-.4;JUICE.shake=.15;const L=planetSea(),pool=L.filter(q=>q.c==='fish'),g=pool[Math.floor(rnd()*pool.length)]||L[0];/* PIXELFX-PC */if(window.__pcfx){const u=P.pos.clone().normalize();__pcfx.splash(P.scene,bendP(P.me.g.position.clone().addScaledVector(P.fwd,3.2).addScaledVector(u,.6)));}gotSea(g);ACT.k='';return;}
    if(ACT.fish){ACT.fish=null;ACT.busy=0;toast('앗, 너무 빨리 당겼어요!');ACT.k='';return;}
    ACT.busy=1;ACT.fish='wait';P.me.swingT=.4;b.innerHTML='🎣<small>기다리는 중</small>';const tk=ACT.fishTk=Symbol();await wait(1400+rnd()*2200);if(ACT.fishTk!==tk||ACT.fish!=='wait')return;
    ACT.fish='bite';P.me.jumpT=.18;b.classList.add('hot');b.innerHTML='❗<small>지금 당겨요!</small>';await wait(1100);if(ACT.fishTk===tk&&ACT.fish==='bite'){ACT.fish=null;ACT.busy=0;toast('놓쳤어요… 다시 던져 봐요');ACT.k='';}return;}
  if(a==='dive'){ACT.busy=1;cine(true);await fadeTo(1,false,450);const msg=$('#loadUI');msg.hidden=false;$('#loadW').hidden=true;$('#loadT').textContent='🤿 바닷속을 살펴보는 중…';$('#loadI').style.width='0%';
    for(let i=0;i<=20;i++){$('#loadI').style.width=(i*5)+'%';await wait(60);}msg.hidden=true;const L=planetSea().filter(q=>q.c!=='fish'),g=L[Math.floor(rnd()*L.length)];await fadeTo(0,false,450);cine(false);ACT.busy=0;gotSea(g);ACT.k='';return;}}
const DROP_COL={bud:0x8ad860,sap:0xe8a030,cicada:0xc8a060,leafG:0x4ab84a,acorn:0x8a5a2a,pinecone:0x7a5030,icicle:0xcfefff,twig:0x8a6a4a,gravel:0x9a948a,coal:0x2a2830,clay:0xb07a5a,flint:0x5a5a66,fossil:0xf0e6cc,meteor:0x5a4a6a,relic:0xd8a050,arcShard:0xbfe8ff,snowflake:0xe8f6ff,petal:0xffb0c8,shell:0xf4e0c8,maple:0xe0602a,gem_amethyst:0xb07ae0,gem_ruby:0xff4a5a,gem_sapphire:0x4a7aff,gem_emerald:0x3ad07a,stone:0x8a8680,log:0x8a5a2a,quartz:0xe8f0ff,ironore:0x8a5040,copper:0xe07a3a,lime:0xf0ece0,salt:0xf8f0f0,gold:0xffd84a,graphite:0x2a2a30,sulfur:0xf0e040,bauxite:0xb0603a,fluor:0xb07ae0};
function dropLanding(from,desired){
  const player=PL.pos;
  const clear=dir=>landAt(dir)&&!hitDeco(dir);
  const reachable=dir=>{
    if(!clear(dir))return false;
    if(!player||player.angleTo(from)*PR>15)return true;
    const steps=Math.ceil(player.angleTo(dir)*PR);
    let previous=player;
    for(let i=1;i<=steps;i++){
      const next=player.clone().lerp(dir,i/steps).normalize();
      if(!clear(next)||Math.abs(surfR(next)-surfR(previous))>1.1)return false;
      previous=next;
    }
    return true;
  };
  if(reachable(desired))return desired;
  const tangent=(player||desired).clone().projectOnPlane(from);
  if(tangent.lengthSq()<1e-8)tangent.copy(desired).projectOnPlane(from);
  if(tangent.lengthSq()<1e-8)tangent.set(Math.abs(from.x)<.9?1:0,Math.abs(from.x)<.9?0:1,0).projectOnPlane(from);
  tangent.normalize();
  const distance=from.angleTo(desired)*PR;
  for(const radius of [distance,distance*.7,distance+1.5,distance+3]){
    for(const turn of [0,1,-1,2,-2,3,-3,4]){
      const side=tangent.clone().applyAxisAngle(from,turn*Math.PI/4);
      const axis=new THREE.Vector3().crossVectors(from,side).normalize();
      const candidate=from.clone().applyAxisAngle(axis,radius/PR).normalize();
      if(reachable(candidate))return candidate;
    }
  }
  return player?player.clone():desired;
}

function dropItem(g,from,dist){
  const P=PL;
  if(g.book)return dropScroll(g,from,dist);
  const geo=g.k==='log'?new THREE.CylinderGeometry(.22,.22,.9,8).rotateZ(Math.PI/2):g.k==='stone'?new THREE.DodecahedronGeometry(.32):new THREE.OctahedronGeometry(.3);
  const m=new THREE.Mesh(geo,toonMat({color:DROP_COL[g.k]||0xffffff}));
  m.castShadow=true;
  P.scene.add(m);
  const side=new THREE.Vector3().crossVectors(from,new THREE.Vector3(0,1,0)).normalize();
  if(side.lengthSq()<.1)side.set(1,0,0).projectOnPlane(from).normalize();
  side.applyAxisAngle(from,rnd()*Math.PI*2);
  const axis=new THREE.Vector3().crossVectors(from,side).normalize();
  const desired=from.clone().applyAxisAngle(axis,(dist+.6+rnd()*.8)/PR).normalize();
  P.drops=P.drops||[];
  P.drops.push({m,g,from:from.clone(),to:dropLanding(from,desired),t:0});
  if(!S.tut||!S.tut.drop){S.tut=S.tut||{};if(!ACT.tipOn){ACT.tipOn=1;$('#holo').classList.add('top');holoSay(`<b>${g.n}</b> 가까이 가봐요`,[]);}}
}

function stepDrops(dt){
  const P=PL;
  if(!P.drops||!P.drops.length)return;
  for(let i=P.drops.length-1;i>=0;i--){
    const d=P.drops[i];
    d.t+=dt;
    if(d.pick!=null){
      d.pick+=dt*3;
      const me=P.me.g.position.clone().addScaledVector(P.pos,1.2);
      d.m.position.lerp(me,Math.min(1,d.pick));
      d.m.scale.setScalar(Math.max(.1,1-d.pick*.7));
      if(d.pick>=1){
        P.scene.remove(d.m);
        if(!d.g.book){d.m.material.dispose();d.m.geometry.dispose();}
        P.drops.splice(i,1);
      }
      continue;
    }
    const k=Math.min(1,d.t/.5),dir=d.from.clone().lerp(d.to,k).normalize();
    const hop=k<1?Math.sin(k*Math.PI)*1.8:Math.abs(Math.sin(d.t*3))*.15;
    d.m.position.copy(dir).multiplyScalar(surfR(dir)+.3+hop);
    d.m.rotation.y+=dt*2;
    if(k<1)d.m.rotation.x+=dt*8;
    /* 12-11: 조금 멀어도(2.6) 줍고, 떨어지고 1초 뒤엔 가까이(7) 있으면 끌려와요 → 하나하나 밟으러 가지 않아도 돼요 */
    if(k<1)continue;{const dd=d.to.angleTo(P.pos)*PR;if(!(dd<2.6||(d.t>1.2&&dd<7)))continue;}
    d.pick=0;
    if(d.g.book){gotBook(d.g.id);continue;}
    addMat(d.g.k,1);
    if(d.g.k==='stone')qEv('stone');
    sfx('pick');
    floatText(`${d.g.i} ${d.g.n} +1`,P.me.g.position.clone().addScaledVector(P.pos,3),P.cam);
    onPickup();
    window.__pcfx&&__pcfx.collect(P.scene,bendP(P.me.g.position.clone().addScaledVector(P.pos,1.6)));
  }
}
function onPickup(){if(S.tut&&S.tut.drop)return;S.tut=S.tut||{};S.tut.drop=1;save();ACT.tipOn=0;holoSay('이제 바닥에 떨어진 물건 근처에 가면 자동으로 가방에 들어갈 거예요.',['알겠어요']).then(holoHide);}
function popIcon(txt){const e=document.createElement('div');e.className='popI';e.textContent=txt;document.body.appendChild(e);setTimeout(()=>e.remove(),1100);}
