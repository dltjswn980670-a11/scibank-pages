/* 🌌 아르케 군도: 가운데 우리 행성, 궤도 셋 + 잠긴섬 큰 궤도 */
function mapArch(c){const g=c.getContext('2d'),W=c.width,H=c.height,cx=W/2,cy=H/2-6,T=ST(),C=(T.core||{});g.fillStyle='#090b1c';g.fillRect(0,0,W,H);for(let i=0;i<90;i++){g.fillStyle=`rgba(255,255,255,${.15+(i%6)*.1})`;g.fillRect((i*131)%W,(i*71)%H,2,2);}
  const ell=(rx,ry,dash,col)=>{g.setLineDash(dash||[]);g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,7);g.stroke();g.setLineDash([]);};
  const orb=[[112,74],[178,120],[244,166]],sk=sunkOn();if(T.end){/* 잠긴섬 궤도는 엔딩 뒤부터 보여요 · 잠긴섬: 이심률 큰 타원 궤도 · 왼쪽 초점 = 아르케 · 근일점은 군도 궤도 사이 · 원일점 쪽은 지도 밖 */const O=SUNK_ORB;g.setLineDash([8,10]);g.strokeStyle='rgba(90,208,255,.55)';g.lineWidth=2;g.beginPath();g.ellipse(cx+O.c,cy,O.a,O.b*O.sq,0,0,7);g.stroke();g.setLineDash([]);
    g.fillStyle='rgba(143,247,255,.8)';g.font='13px sans-serif';g.textAlign='right';g.fillText('→ 원일점 (지도 밖)',W-10,cy+O.b*O.sq*.55);g.textAlign='center';}orb.forEach(([a,b2])=>ell(a,b2,null,'rgba(255,233,160,.25)'));
  if(C.star&&coreHeart()){g.strokeStyle='rgba(255,240,200,.7)';g.lineWidth=2;g.beginPath();g.moveTo(W-40,26);g.lineTo(W-120,66);g.stroke();g.fillStyle='#fff6d0';g.beginPath();g.arc(W-40,26,5,0,7);g.fill();}
  const hc=coreHeart();if(hc){HPLACES.forEach((A,i)=>{const p=archPos(i,cx,cy,orb);g.strokeStyle=A.col;g.globalAlpha=.35;g.lineWidth=3;g.beginPath();g.moveTo(cx,cy);g.lineTo(p[0],p[1]);g.stroke();g.globalAlpha=1;});}
  const gr=g.createRadialGradient(cx,cy,4,cx,cy,46);gr.addColorStop(0,hc?'#fff6d0':'#c8b890');gr.addColorStop(1,'rgba(255,216,112,0)');g.fillStyle=gr;g.fillRect(cx-50,cy-50,100,100);g.fillStyle=hc?'#ffd870':'#8a7a5a';g.beginPath();g.arc(cx,cy,24,0,7);g.fill();g.font='22px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(hc?'❤':'🪐',cx,cy+1);
  MAPV.mk.push({id:'home',x:cx,y:cy,r:34});g.fillStyle='#ffe9a0';g.font='bold 20px sans-serif';g.fillText(pName(),cx,cy+42);
  HPLACES.forEach((A,i)=>{if(A.id==='sunk'&&!sk)return;const p=archPos(i,cx,cy,orb),vis=hVis(A.id,1),lk=A.w>0&&planetLv()<A.lv,on=MAPV.sel===A.id,rad=A.id==='sunk'?24:21+(A.lv>=8?-2:0);
    if(on){g.strokeStyle='#ffd870';g.lineWidth=4;g.beginPath();g.arc(p[0],p[1],rad+8,0,7);g.stroke();}
    g.fillStyle=vis?A.col:'#3a3c56';g.beginPath();g.arc(p[0],p[1],rad,0,7);g.fill();g.strokeStyle='#0e0e18';g.lineWidth=2;g.stroke();
    g.font='24px sans-serif';g.fillText(vis?A.ic:lk?'🔒':'?',p[0],p[1]+1);if((T.clue||{})[A.id]){g.font='16px sans-serif';g.fillText('👑',p[0]+rad-2,p[1]-rad+2);}
    g.fillStyle=vis?'#fff':'#8a8ca8';g.font='bold 19px sans-serif';g.lineWidth=4;g.strokeStyle='#090b1c';g.strokeText(vis?A.n:'???',p[0],p[1]+rad+15);g.fillText(vis?A.n:'???',p[0],p[1]+rad+15);MAPV.mk.push({id:A.id,x:p[0],y:p[1],r:rad+14});});
  g.textAlign='left';g.fillStyle='#cfe6ff';g.font='18px sans-serif';g.textBaseline='top';const vn=MAIN9.filter(k=>hVis(k,1)).length,bn=MAIN9.filter(k=>(T.clue||{})[k]).length;g.fillText(`가 본 행성 ${vn}/9 · 우두머리 👑 ${bn}/9`,12,10);g.textAlign='right';g.fillText(`🌟 ${hc?'❤ 박동':arcPct()+'%'}`,W-12,10);}
const SUNK_ORB=(()=>{const rp=150,e=.85,a=rp/(1-e),c=a*e,b=a*Math.sqrt(1-e*e);return {rp,e,a,c,b,sq:.68,th:1.42};})();
function archPos(i,cx,cy,orb){const A=HPLACES[i];if(A.id==='sunk'){const O=SUNK_ORB,r=O.a*(1-O.e*O.e)/(1+O.e*Math.cos(O.th));return [cx-r*Math.cos(O.th),cy-r*Math.sin(O.th)*O.sq];}const ring=A.lv>=8?2:A.lv>=5?1:0,k=i%3,a=-Math.PI/2+k*2.094+ring*.7;return [cx+orb[ring][0]*Math.cos(a),cy+orb[ring][1]*Math.sin(a)];}
/* 🌊 잠긴섬: 바다 단면 (해저 1~4층) */
function mapSunk(c){const g=c.getContext('2d'),W=c.width,H=c.height,T=ST(),A=HPLACES.find(p=>p.id==='sunk'),pr=hProg('sunk'),Sk=S.sunk||{},drop=sunkDays()*10;
  if(!sunkOn()){g.fillStyle='#0b0d1e';g.fillRect(0,0,W,H);g.fillStyle='#8a8ca8';g.font='22px sans-serif';g.textAlign='center';g.fillText((ST().end?'📡 열 번째 신호가 아직 너무 약해요':'🔒 아직 아무 신호도 없어요'),W/2,H/2);return;}
  const sea=110+drop,top=sea,bands=[[top,top+105],[top+105,top+215],[top+215,top+335],[top+335,H]];
  const sky=g.createLinearGradient(0,0,0,sea);sky.addColorStop(0,'#5aa8e8');sky.addColorStop(1,'#cfeaff');g.fillStyle=sky;g.fillRect(0,0,W,sea);
  g.fillStyle='#b8a878';g.beginPath();g.ellipse(W/2,sea+4,70+drop*1.4,18+drop*.4,0,Math.PI,0);g.fill();g.fillStyle='#5ab86a';g.beginPath();g.ellipse(W/2,sea-6-drop*.2,52+drop,10,0,Math.PI,0);g.fill();
  g.fillStyle='#e0d8c8';g.fillRect(W/2-8,sea-58,16,42);g.fillStyle='#3a7a8a';g.beginPath();g.moveTo(W/2-14,sea-58);g.lineTo(W/2,sea-78);g.lineTo(W/2+14,sea-58);g.fill();
  const cols=['#2a7ab8','#1e6a8a','#18506e','#0c2a4a'];bands.forEach(([a,b2],i)=>{g.fillStyle=cols[i];g.fillRect(0,a,W,b2-a);});
  g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;g.beginPath();for(let x=0;x<=W;x+=10)g.lineTo(x,sea+Math.sin(x/18)*3);g.stroke();
  /* 층별 풍경 */g.fillStyle='#3ab86a';for(let i=0;i<14;i++){const x=20+i*40;g.fillRect(x,bands[1][1]-10-(i%3)*12,6,10+(i%3)*12);}
  g.fillStyle='#8a9aa8';[[90,0],[160,1],[400,0],[470,1]].forEach(([x,k])=>{g.fillRect(x,bands[2][1]-36-k*10,36,36+k*10);g.fillStyle='#6a7a88';g.beginPath();g.moveTo(x-4,bands[2][1]-36-k*10);g.lineTo(x+18,bands[2][1]-54-k*10);g.lineTo(x+40,bands[2][1]-36-k*10);g.fill();g.fillStyle='#8a9aa8';});
  g.fillStyle='#a8b4c0';g.fillRect(W/2-14,bands[2][0]+20,28,bands[2][1]-bands[2][0]-20);g.fillStyle='#ffd84a';g.beginPath();g.arc(W/2,bands[2][0]+40,9,0,7);g.fill();g.font='18px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('🦎',W/2+34,bands[2][0]+22);
  g.fillStyle='rgba(143,247,255,.35)';g.beginPath();g.ellipse(W/2,bands[3][1]-40,60,20,0,0,7);g.fill();g.font='28px sans-serif';g.fillText('🐙',W/2,bands[3][1]-74);
  for(let i=0;i<24;i++){g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc((i*83)%W,top+((i*127)%(H-top)),2+(i%3),0,7);g.fill();}
  bands.forEach(([a,b2],i)=>{const st=i+1,open=pr.open>=st,vis=hVis('sunk',st),on=MAPV.sel==='L'+st;if(on){g.strokeStyle='#ffd870';g.lineWidth=4;g.strokeRect(3,a+3,W-6,b2-a-6);}
    g.textAlign='left';g.textBaseline='top';g.fillStyle='#fff';g.font='bold 19px sans-serif';g.fillText(`${st}층 ${A.layer[st]}`,12,a+8);g.font='15px sans-serif';g.fillStyle=vis?'#bff0ff':'#8aa0b8';g.fillText(vis?'✓ 가 봤어요':open?'열렸어요 · 아직 안 가 봤어요':'🔒 잠겨 있어요',12,a+32);MAPV.mk.push({id:'L'+st,box:[0,a,W,b2]});});
  g.textAlign='right';g.textBaseline='top';g.fillStyle='#0e2a4a';g.font='17px sans-serif';g.fillText(Sk.bell?'🔔 종을 받았어요':Sk.down?`🌊 바다가 내려가는 중 ${sunkDays()}/3일`:'🌊 바다 높이 그대로',W-10,10);}
function mapInfo(){const el=$('#mapInfo');if(!el)return;const id=MAPV.sel;{const up=MAPV.tab==='sunk'&&id&&+String(id).slice(1)>=3;el.style.top=up?'6px':'';el.style.bottom=up?'auto':'';}if(!id){el.innerHTML='';return;}let h='';
  if(MAPV.tab==='home'){const m=MAPV.mk.find(q=>q.id===id);if(!m){el.innerHTML='';return;}const d=Math.round(m.dir.angleTo(PL.pos)*PR);h=`<div class="qc"><b>${m.n}</b><br><small>여기서 약 ${d}걸음</small>${curTab==='planet'&&d>3?`<br><button class="pbtn mini on" data-ta="mapGo">🚶 여기로 걸어가기</button>`:''}</div>`;}
  else if(MAPV.tab==='arch'){if(id==='home'){h=`<div class="qc"><b>🪐 ${esc(pName())}</b><br><small>아르케의 심장이 잠든 가운데 별 · 행성 Lv.${planetLv()} · 주민 ${villL().length}/${CREW_MAX}${coreHeart()?' · ❤ 심장이 다시 뛰어요':''}</small></div>`;}
    else{const A=HPLACES.find(p=>p.id===id),vis=hVis(id,1),T=ST(),pr=hProg(id),sp=SPECIES[A.sp],lk=A.w>0&&planetLv()<A.lv;
      h=`<div class="qc"><b>${vis?A.ic+' '+A.n:'❓ 아직 못 가 본 행성'}</b>${lk?`<br><small>🔒 행성 Lv.${A.lv}이 되면 탐험으로 갈 수 있어요</small>`:''}`;
      if(vis)h+=`<br><small>스테이지 ${Math.min(4,pr.open)}/4 열림 · 👑 ${A.mon[2]} ${(T.clue||{})[id]?'쓰러뜨림 ✓':'아직'}</small><br><small>${sp.ic} ${sp.n} 주민 ${8-resLeft(A.sp).length}/8 만남 · 특산 ${(A.mats||[]).map(k=>{const q=XMATS.find(x=>x.k===k);return q?q.i+' '+q.n:''}).join(', ')}</small>${(T.clue||{})[id]?`<br><small><i>"${BOSS_ST[id][1]}"</i></small>`:''}`;
      else if(!lk)h+=`<br><small>${A.id==='sunk'?'단말기 🚀 우주선 › 🌊 열 번째 신호 따라가기로 가요':'🚀 우주선 "탐험 떠나기"로 무작위로 만나요'}</small>`;
      const can=vis&&curTab==='planet'&&((S.bld||{}).warp||coreHeart());if(vis)h+=`<br><button class="pbtn mini ${can?'on':''}" data-ta="mapWarp" data-i="${id}" data-st="1" ${can?'':'disabled'}>🌀 워프 (스테이지 1)</button>${can?'':'<small> 행성 위 워프게이트가 있어야 해요</small>'}`;
      else if(A.id==='sunk'&&sunkOn())h+=`<br><button class="pbtn mini on" data-ta="sunk">🚀 열 번째 신호 따라가기</button>`;h+='</div>';}}
  else{const st=+id.slice(1),A=HPLACES.find(p=>p.id==='sunk'),pr=hProg('sunk'),vis=hVis('sunk',st),L=(A.monS||{})[st]||[];const tx=['햇빛이 닿는 얕은 바다예요. 산소가 가장 오래 버텨요.','해초가 숲처럼 자란 들판이에요. 해초 장어가 숨어 있어요.','바다에 잠긴 옛 마을이에요. 종탑 지붕 위에 우파루파 잠수부 마을이 있어요.','샘이 솟는 가장 깊은 곳이에요. 물길 대왕 문어가 물을 퍼 올리고 있어요.'][st-1];
    h=`<div class="qc"><b>🌊 ${st}층 ${A.layer[st]}</b><br><small>${tx}</small><br><small>괴물: ${[...new Set(L)].join(' · ')||'—'}${st===4?' · 👑 '+A.mon[2]:''}</small><br><small>산소가 더 빨리 줄어요 (×${(1+st*.15).toFixed(2)})</small>`;
    const can=vis&&pr.open>=st&&curTab==='planet';h+=vis?`<br><button class="pbtn mini ${can?'on':''}" data-ta="mapWarp" data-i="sunk" data-st="${st}" ${can?'':'disabled'}>🌀 ${st}층으로 잠수</button>`:pr.open>=st?'<br><small>아직 안 가 봤어요 · 위층에서 내려가요</small>':'<br><small>🔒 위층을 깨면 열려요</small>';h+='</div>';}
  el.innerHTML=h?h.replace('<div class="qc">','<div class="qc" style="position:relative;padding-right:26px"><button class="mapX" aria-label="닫기">✕</button>'):'';el.onclick=e=>{if(e.target.closest('button')&&!e.target.closest('.mapX'))return;e.stopPropagation();MAPV.sel=null;mapAfter();};}
function mapAct(a,b){if(a==='mapT'){MAPV.tab=b.dataset.i;MAPV.sel=null;renderTerm();return true;}if(a==='mapZ'){MAPV.z=+b.dataset.i;if(MAPV.z>1)MAPV.back=false;MAPV.sel=null;renderTerm();return true;}if(a==='mapBack'){MAPV.back=b.dataset.i==='1';MAPV.sel=null;renderTerm();return true;}
  if(a==='mapGo'){const m=MAPV.mk.find(q=>q.id===MAPV.sel);if(m&&curTab==='planet'){closeTerm();PL.target=m.dir.clone();toast(`🚶 ${m.n}(으)로 걸어가요`,1600);}return true;}
  if(a==='mapWarp'){if(curTab!=='planet')return true;closeTerm();HUNT_PICK={pid:b.dataset.i,st:+b.dataset.st};warpTo('hunt');return true;}return false;}
(()=>{const st=document.createElement('style');st.textContent=`.mapBox{position:relative;background:#0b0d1e;border:2px solid #2c2e44;border-radius:12px;overflow:hidden}.mapTog{position:absolute;top:6px;right:6px;display:flex;gap:3px}.mapTog button{font-size:11px;padding:3px 7px;border-radius:8px;border:2px solid #0e0e18;background:#2c2e44;color:#cfe6ff}.mapTog button.on{background:#3a6a9a;color:#fff}.mapTog i{width:6px}#mapInfo{position:absolute;left:6px;right:6px;bottom:6px}#mapInfo .mapX{position:absolute;top:4px;right:4px;background:none;border:0;color:#cfe6ff;font-size:15px;padding:2px 6px;cursor:pointer}#mapInfo .qc{margin:0;background:rgba(20,22,40,.9);color:#e8f0ff;border-color:#8ff7ff}#mapInfo .qc small{color:#cfe0ff}.mapBox canvas{display:block;width:100%;height:auto;touch-action:manipulation}`;document.head.appendChild(st);})();
/* 🌊 잠긴섬 1~3층: 땅 없이 물에 떠서 헤엄치며 사냥 (높이는 가까운 괴물에 맞춰 저절로) · 4층만 땅 */
function swimStep(H,dt,now,mv){let ty=2;const hd=o=>Math.hypot(o.m.position.x-H.pos.x,o.m.position.z-H.pos.z),nr=H.mons.filter(o=>hd(o)<9).sort((a,b)=>hd(a)-hd(b))[0];
  if(nr)ty=clamp(nr.m.position.y+nr.sc*.3-.6,.2,4.6);H.pos.y+=(ty-H.pos.y)*Math.min(1,dt*2.2);const want=mv?1.05:.28;H.me.g.rotation.x+=(want-H.me.g.rotation.x)*Math.min(1,dt*5);
  H.swimB=(H.swimB||0)-dt;if(mv&&H.swimB<=0){H.swimB=.35;burst(H.scene,H.pos.clone().add(new THREE.Vector3(-Math.sin(H.face)*.8,1.2,-Math.cos(H.face)*.8)),0xdff8ff,2);}}
function waterTint(H,st,now,dt){const k=[1,1,.82,.62,.42][st]||1,mix=[0,.45,.55,.62,.72][st]||.5;H.sun.color.lerp(new THREE.Color(0x7ad8ff),mix);H.sun.intensity*=k;const hm=H.scene.userData.hemi;hm.color.lerp(new THREE.Color(0x3a9ad8),mix);hm.groundColor.lerp(new THREE.Color(0x0e3a5a),mix);hm.intensity*=k;
  if(H.skyMix)H.scene.fog.color.set(H.skyMix[1]).lerp(new THREE.Color(H.skyMix[0]),.3);
  (H.swimX||[]).forEach(m=>{const u=m.userData;if(u.sway!=null){m.rotation.z=Math.sin(now/900+u.sway)*.12;m.rotation.x=Math.cos(now/1100+u.sway)*.08;}if(u.ray!=null){m.material.opacity=u.op*(.65+.35*Math.sin(now/1300+u.ray));m.position.x=u.x0+Math.sin(now/2600+u.ray)*1.5;}});}
function swimDecor(st){const H=HT,sc=H.scene,add=m=>{sc.add(m);H.swimX.push(m);return m;},SY=-14;
  /* 해초: 2층은 숲처럼 빽빽하고 길게 */
  const nW=st===2?70:st===1?18:10;for(let i=0;i<nW;i++){const hgt=st===2?8+hash(i,31,2)*7:3+hash(i,31,1)*4,g=new Geo(),seg=Math.ceil(hgt/1.2),c1=st===3?'#3a6a5a':'#3ab86a',c2=st===3?'#2a5048':'#2a8a4a';
    for(let j=0;j<seg;j++)g.add(BOX(.42-j*.012,1.25,.18),j%2?c1:c2,{p:[Math.sin(j*.7)*.12,j*1.2+.6,0]});const m=vmesh(g.build());m.position.set((hash(i,32,st)-.5)*(FL*2+4),SY,(hash(i,33,st)-.5)*(FW*2+2));m.rotation.y=hash(i,34,1)*6.28;m.userData.sway=i*.7;add(m);}
  /* 3층: 물에 잠긴 옛 마을 + 종탑 */
  if(st===3){for(let i=0;i<9;i++){const g=new Geo(),w=3+hash(i,41,3)*2,h=2.5+hash(i,42,3)*2;g.add(BOX(w,h,w*.8),'#8a9aa8',{p:[0,h/2,0],j:.06});g.add(CONE(w*.78,1.8,4),'#5a6a7a',{p:[0,h+.9,0],r:[0,Math.PI/4,0]});g.add(BOX(.8,1.3,.1),'#2a3440',{p:[0,.65,w*.4+.02]});g.add(BOX(.6,.6,.1),'#cfe8a0',{p:[w*.25,h*.62,w*.4+.02]});
      const m=vmesh(g.build()),sd=i%2?1:-1;m.position.set(-FL+6+i*(FL*2-12)/8,SY,sd*(4+hash(i,43,3)*(FW-4)));m.rotation.y=hash(i,44,3)*.8-.4+(sd>0?Math.PI:0);add(m);}
    const t=new Geo();t.add(BOX(2.6,11,2.6),'#a8b4c0',{p:[0,5.5,0],j:.05});t.add(CONE(2.2,3,4),'#3a7a8a',{p:[0,12.5,0],r:[0,Math.PI/4,0]});t.add(BOX(1.4,1.6,.1),'#1a2430',{p:[0,9,1.32]});t.add(SPH(.55,8,6),'#ffd84a',{p:[0,9,1.1]});const tm=vmesh(t.build());tm.position.set(8,SY,-FW+3);add(tm);}
  /* 산호 덩어리 (1·2층) */
  if(st<3)for(let i=0;i<16;i++){const g=new Geo(),cc=['#ff8aa8','#ffb84a','#b88aff','#5ad0ff'][i%4];for(let j=0;j<5;j++)g.add(CYL(.18,.26,1.4+hash(i,j,5)*1.4,6),cc,{p:[(hash(i,j,6)-.5)*1.2,.8,(hash(i,j,7)-.5)*1.2],r:[(hash(i,j,8)-.5)*.8,0,(hash(i,j,9)-.5)*.8]});const m=vmesh(g.build());m.position.set((hash(i,51,st)-.5)*(FL*2),SY,(hash(i,52,st)-.5)*(FW*2));m.scale.setScalar(1.4);add(m);}
  /* 빛줄기: 얕을수록 밝게 */
  const nR=st===1?12:st===2?8:4,op=st===1?.14:st===2?.1:.06;for(let i=0;i<nR;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(.7+hash(i,61,1)*1.1,34),new THREE.MeshBasicMaterial({color:0xdff8ff,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
    const x0=(hash(i,62,st)-.5)*FL*2;m.position.set(x0,2,(hash(i,63,st)-.5)*FW*1.6);m.rotation.set(0,hash(i,64,1)*3,.32);m.userData={ray:i,op,x0};add(m);}}
/* ⚒️ 곰 강화소: 곰 주민이 살 때만 지을 수 있고, 검·곡괭이 강화는 여기서 곰에게 부탁해서만 해요 (12-09)
   성공 확률 = 100% − (지금 단계−1)×8% (최저 30%) + 실패할 때마다 +10% + 곰 ♥ 1마다 +1% · 실패하면 재료만 사라져요 */
const PIPI_UP=3;/* 피피는 Lv.3까지만 강화해 줘요 · 그 위는 곰 강화소 */
const bearOf=()=>(S.crew||[]).find(v=>v.sp==='horn');
const forgeP=t=>{const n=t==='sword'?S.sword:S.pick,v=bearOf(),fr=v&&(S.fr||{})[v.id];return Math.min(100,Math.max(30,100-(n-1)*8)+((S.forgeB||{})[t]||0)+((fr&&fr.h)||0));};
const FORGE_LN={ok:['쾅! 쾅! …됐다! 아주 단단해졌어.','후우, 이번 건 내 평생 최고작이야.','반짝반짝하지? 소중히 써.'],no:['으음… 쇠가 말을 안 듣네. 다음엔 꼭 될 거야.','미안, 금이 갔어. 대신 요령은 익혔으니 다음엔 더 잘될 거야.','불 온도가 조금 모자랐나 봐. 한 번만 더 해 보자.']};
function forgeHTML(){const v=bearOf();if(!v)return `<div class="pz"><h3>⚒️ 곰 강화소</h3><p>곰 주민이 없어서 강화소가 비어 있어요.<br><small>불꽃 화산에서 곰을 데려오면 다시 열려요</small></p><button class="pbtn" data-fg="x">닫기</button></div>`;
  const row=(t,ic,nm,c,lv)=>{const ok=(S.el.Fe||0)>=c.Fe&&(S.el.Cu||0)>=(c.Cu||0)&&S.coins>=c.coins,b=(S.forgeB||{})[t]||0;return `<div class="qc"><b>${ic} ${nm} Lv.${lv} → Lv.${lv+1}</b><br><small>재료 Fe×${c.Fe}${c.Cu?` · Cu×${c.Cu}`:''} · 🪙${c.coins}</small><br><small>성공 확률 <b>${forgeP(t)}%</b>${b?` (실패 보너스 +${b}%)`:''}</small><div style="margin-top:6px"><button class="pbtn ${ok?'on':''}" data-fg="${t}" ${ok?'':'disabled'}>🔨 부탁하기</button></div></div>`;};
  return `<div class="pz"><h3>⚒️ 곰 강화소 <small>· ${SPECIES.horn.ic} ${esc(v.n)}</small></h3><p style="margin:0 0 6px"><small>"뭘 두드려 줄까? 실패해도 재료만 날아가니까 걱정 마."</small></p>${row('sword','⚔','검',swordCost(),S.sword)}${row('pick','⛏','곡괭이',pickCost(),S.pick)}<p id="fgMsg" style="min-height:2.4em;margin:6px 0"></p><button class="pbtn" data-fg="x">닫기</button></div>`;}
function forgeOpen(){let el=$('#forgeUI');if(!el){el=document.createElement('div');el.id='forgeUI';el.style.cssText='position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(10,8,24,.55)';document.body.appendChild(el);
    el.addEventListener('click',async e=>{const b=e.target.closest('[data-fg]');if(!b||b.disabled||FORGE_BUSY)return;const t=b.dataset.fg;if(t==='x'){el.hidden=true;return;}await forgeTry(t);});}
  el.innerHTML=forgeHTML();el.hidden=false;ACT.k='';}
let FORGE_BUSY=0;
async function forgeTry(t){const v=bearOf();if(!v)return;const c=t==='sword'?swordCost():pickCost();if((S.el.Fe||0)<c.Fe||(S.el.Cu||0)<(c.Cu||0)||S.coins<c.coins)return;
  FORGE_BUSY=1;S.el.Fe-=c.Fe;if(c.Cu)S.el.Cu-=c.Cu;S.coins-=c.coins;updHud();const p=forgeP(t),m=$('#fgMsg');$('#forgeUI').querySelectorAll('[data-fg]').forEach(b=>b.disabled=true);
  for(let i=0;i<3;i++){if(m)m.innerHTML='🔨'.repeat(i+1)+' 쾅!';sfx('hit');vib(25);await wait(380);}
  const ok=rnd()*100<p;S.forgeB=S.forgeB||{};if(ok){if(t==='sword')S.sword++;else S.pick++;S.forgeB[t]=0;sfx('pick');/* PIXELFX-PC */if(!(S.cfg&&S.cfg.noflash))window.__pcfx&&__pcfx.levelUp();}else{S.forgeB[t]=(S.forgeB[t]||0)+10;}
  S.cnt=S.cnt||{};S.cnt.forge=(S.cnt.forge||0)+1;save();FORGE_BUSY=0;const L=FORGE_LN[ok?'ok':'no'];
  $('#forgeUI').innerHTML=forgeHTML();const m2=$('#fgMsg');if(m2)m2.innerHTML=ok?`✨ <b>성공!</b> ${t==='sword'?`검 Lv.${S.sword}`:`곡괭이 Lv.${S.pick}`}<br><small>${SPECIES.horn.ic} "${L[Math.floor(rnd()*L.length)]}"</small>`:`💥 <b>실패…</b> 재료만 사라졌어요 · 다음 확률 +10%<br><small>${SPECIES.horn.ic} "${L[Math.floor(rnd()*L.length)]}"</small>`;
  if(ok)toast(t==='sword'?`⚔ 검 Lv.${S.sword}!`:`⛏ 곡괭이 Lv.${S.pick}!`);renderPanel();}
/* 피피 강화가 Lv.3에 닿으면 → 대장장이 이야기 → 행성 Lv.5에 불꽃 화산으로 */
async function pipiSmith(){S.tut=S.tut||{};if(S.tut.smith1||bearOf()||VISIT)return;S.tut.smith1=1;save();const lv5=planetLv()>=5;
  await storyTip(HELPER,['후우… 제 공구로 손볼 수 있는 건 여기까지예요. 더 두드리면 오히려 부러질 것 같아요.','더 강해지고 싶다면 진짜 <b>대장장이</b>가 필요해요. 불꽃 화산에 뜨거운 쇠를 맨손으로 두드리는 곰 대장장이가 산다는 신호를 잡았어요!',lv5?'지금 우주선에서 <b>🧭 탐험 떠나기</b>를 누르면 곧장 불꽃 화산으로 데려다 드릴게요. 곰의 부탁을 들어주고 우리 행성으로 모셔 와요!':'불꽃 화산은 너무 뜨거워서 행성이 <b>Lv.5</b>는 돼야 우주선이 버텨요. 행성을 조금 더 가꿔 봐요. Lv.5가 되면 첫 탐험은 꼭 화산으로 갈게요!']);}
async function pipiSmith5(){S.tut=S.tut||{};if(!S.tut.smith1||S.tut.smith5||bearOf()||VISIT||planetLv()<5)return;S.tut.smith5=1;save();await storyTip(HELPER,['행성 Lv.5! 이제 우주선이 불꽃 화산의 열기를 버틸 수 있어요.','단말기 🚀 우주선에서 <b>🧭 탐험 떠나기</b>를 누르면 곰 대장장이가 사는 불꽃 화산으로 갈게요.']);}
const forgeHint=()=>bearOf()?((S.bld||{}).forge?'⚒️ 다음 강화는 곰 강화소에서':'⚒️ 곰 강화소를 지으면 다음 강화를 할 수 있어요'):'⚒️ 다음 강화는 곰 주민이 해 줘요 (불꽃 화산)';
/* 🌊 잠긴섬 다가오기 (12-09): 엔딩 뒤 + 검 Lv.10 → 컷씬으로 잠긴섬이 아르케 가까이 와요. 그 전엔 피피가 가끔 약한 열 번째 신호 이야기 */
const SUNK_SW=10,sunkOn=()=>!!(ST().end&&(S.sunkArr||hVis('sunk',1)));
const SIG_LN=[['삐… 삐이… 방금 열 번째 신호가 아주 잠깐 잡혔어요. 물방울 떨어지는 소리 같았어요.'],['…지직. 열 번째 신호예요. 너무 멀어서 어디서 오는지 알 수가 없어요.'],['신호가 또 들렸어요. 이번엔 종소리 같은 게 섞여 있었어요. 데엥… 하고요.'],['열 번째 신호가 아주 조금 가까워진 것 같아요. 그래도 아직은 따라갈 수 없어요.'],['가끔 들리는 그 신호… 군도 바깥 큰 궤도를 도는 무언가가 보내는 것 같아요. 언젠가 이쪽으로 올지도 몰라요.']];
let SIG_T=0;
function sunkSigTick(dt){const T=ST();if(!T.end||S.sunkArr||VISIT||curTab!=='planet'||cineOn||ACT.busy||!$('#holo').hidden||!$('#term').hidden)return;
  if(S.sword>=SUNK_SW){sunkArrive();return;}
  SIG_T+=dt;if(SIG_T<90)return;SIG_T=0;const d=kday();if(S.sigDay===d)return;S.sigDay=d;S.sigN=(S.sigN||0)+1;save();
  const L=SIG_LN[Math.min(SIG_LN.length-1,Math.max(0,S.sword-6))]||SIG_LN[0];sfx('ui');storyTip(HELPER,L);}
function sunkIslandMesh(){const g=new THREE.Group(),sea=new THREE.Mesh(new THREE.SphereGeometry(10,28,18),new THREE.MeshLambertMaterial({color:0x2a8ad8,emissive:0x0a3060,fog:false}));g.add(sea);
  const isl=new THREE.Mesh(new THREE.SphereGeometry(5,16,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshLambertMaterial({color:0x6ab85a,emissive:0x2a5a18,fog:false}));isl.position.y=9.2;isl.scale.y=.6;g.add(isl);
  const tw=new THREE.Mesh(new THREE.BoxGeometry(.9,3.2,.9),new THREE.MeshLambertMaterial({color:0xe0d8c8,fog:false}));tw.position.y=12.6;g.add(tw);const rf=new THREE.Mesh(new THREE.ConeGeometry(.9,1.2,4),new THREE.MeshLambertMaterial({color:0x3a7a8a,fog:false}));rf.position.y=14.8;g.add(rf);
  const halo=new THREE.Mesh(new THREE.SphereGeometry(11.5,24,16),new THREE.MeshBasicMaterial({color:0x8ff7ff,transparent:true,opacity:.1,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));g.add(halo);g.userData.halo=halo;return g;}
async function sunkArrive(){const P=PL,T=ST();if(S.sunkArr||!T.end||!P.scene)return;S.sunkArr=kday();save();ACT.busy=1;await until(()=>$('#holo').hidden,8000);cine(true);P.target=null;
  const up=P.pos.clone().normalize(),f=P.camF.clone().negate().projectOnPlane(up).normalize(),base=P.pos.clone().normalize().multiplyScalar(PR),
    dir=up.clone().multiplyScalar(.55).addScaledVector(f,.84).normalize(),m=sunkIslandMesh();P.scene.add(m);
  await npcSay(HELPER,['잠깐만요! 열 번째 신호가… 엄청 세졌어요! 삐이이— 바로 위쪽이에요!']);
  sfx('pick');const D0=190,D1=85;
  await tween(5200,u=>{const e=1-Math.pow(1-u,3),D=D0+(D1-D0)*e;m.position.copy(base).addScaledVector(dir,D);m.scale.setScalar(.35+.65*e);m.rotation.y+=.004;m.lookAt(P.cam.position);m.rotateX(Math.PI/2-.95);m.userData.halo.material.opacity=.06+.05*Math.sin(u*20);P.camLook=m.position.clone();});
  for(let i=0;i<3;i++){sfx('ui');await wait(500);}
  await npcSay(HELPER,['저건… 바다에 잠긴 섬이에요! 군도 바깥 큰 궤도를 돌던 열 번째 행성이 아르케 가까이 다가왔어요.','종소리 들려요? 저 섬 어딘가에서 아직도 종이 울리고 있어요. 우파루파 잠수부들이 산다는 신호도 잡혀요.','이제 단말기 🚀 우주선에서 <b>🌊 열 번째 신호 따라가기</b>로 갈 수 있어요! 물속이라 🫧 산소를 꼭 챙겨요.']);
  await tween(1200,u=>{m.userData.halo.material.opacity=.12*(1-u);});P.scene.remove(m);P.camLook=null;cine(false);ACT.busy=0;storyLog&&storyLog('🌊 잠긴섬이 아르케 가까이 다가왔어요');toast('🌊 <b>잠긴섬</b>에 갈 수 있어요!<br><small>단말기 🚀 우주선 › 🌊 열 번째 신호 따라가기</small>',3600);renderPanel();}
setInterval(()=>{try{if(typeof S!=='undefined'&&S.onb==='done'&&PL.scene)sunkSigTick(2);}catch(e){}},2000);
/* 단말기 📖 이야기 */
let stView=null;
function storyApp(){const T=ST(),p=arcPct(),pr=arcParts(),rk=rankIdx(),ci=chNow(),lv=(S.ship||{}).lv||0;let b=`<h4>📖 이야기</h4>`;
  b+=`<div class="qc"><b>🌟 아르케 복원도 ${p}%</b><div class="qbar"><i style="width:${p}%"></i></div><small>${pr.map(([n,v])=>`${n} ${Math.floor(v*25)}/25`).join(' · ')}</small></div>`;
  b+=`<div class="qc"><b>🎖 Sci-Bank 협회 등급: ${RANKS[rk]}</b><br><small>${rk<3?['다음: 정식 테라포머 (바다가 생김 + 우주선 Lv.5)','다음: 선임 테라포머 (만난 주민 20명 + 우주선 Lv.10)','다음: 수석 테라포머 (아르케 복원도 100%)'][rk]:rk===3?'다음: 아르케 지기 (내핵 심장을 다시 뛰게 하기)':'최고 등급이에요!'}</small></div>`;
  b+=`<div class="qc"><b>📚 장 진행</b><div class="chs">${STCH.map((c,i)=>`<button class="tb ${i<ci?'':i===ci?'on':''}" data-ta="ch" data-i="${i}" ${i<ci||(i===6&&T.end)?'':'disabled'}>${i+1}장</button>`).join('')}</div>`
    +(ci<STCH.length?`<small>지금 <b>${ci+1}장 ${STCH[ci].n}</b> · 다음 장까지: ${SHIP_PART.slice(lv,STCH[ci].to).map(n=>'🔧 '+n).join(', ')} 고치기</small>`:`<small>본편을 모두 봤어요 · 에필로그 진행 중</small>`)+`<br><small>지난 장은 눌러서 다시 볼 수 있어요</small></div>`;
  if(T.end)b+=`<div class="qc"><b>🎯 새 목표</b>${postGoals().map(([n,d,a,g])=>`<div style="margin-top:4px">${n}<br><small>${d}</small>${g>1?`<div class="qbar"><i style="width:${a/g*100}%"></i></div><small>${a}/${g}</small>`:''}</div>`).join('')}<div style="margin-top:6px"><button class="tb" data-ta="endRe">🎬 엔딩 다시 보기</button> <button class="tb" data-ta="rename">✏️ 행성 이름 바꾸기</button></div></div>`;
  const mem=(T.mem||[]);b+=`<div class="qc"><b>${T.end?'🧭 길잡이의 기억':'❔ ??? 기억 조각'} ${mem.length}/4</b>${MEMS.map(([c,t],i)=>`<br><small>${mem.includes(i)?`${i+1}. ${t}`:`${i+1}. ??? <i>(고대 유물 조각 ${c}개째)</i>`}</small>`).join('')}</div>`;
  if(T.end&&(T.core||{}).open){const C=coreSt();b+=`<div class="qc"><b>✨ 아르케 내핵 · 길잡이의 기억 ${C.mem.length}/4</b>${CORE_MEM.map((t,i)=>`<br><small>${C.mem.includes(i)?`${i+1}. ${t}`:`${i+1}. ??? <i>(${['기억의 회랑','아홉 방 시험 3개','아홉 방 시험 9개','심장의 방'][i]})</i>`}</small>`).join('')}</div>`;b+=`<div class="qc"><b>📕 내핵 괴물 ${Object.keys(C.mdex||{}).length}/4</b>${Object.entries(CORE_MON).map(([k,q])=>`<br><small>${(C.mdex||{})[k]?`${q[0]} <b>${q[1]}</b> ×${C.mdex[k]} — ${q[2]}`:'❓ ???'}</small>`).join('')}</div>`;if((S.mat.ribbon||0)>0||S.pipiRib)b+=`<div class="qc"><b>🎀 기억의 리본</b><br><small>아홉 방 시험 보상 · 피피를 꾸며 줘요</small><br><button class="pbtn mini ${S.pipiRib?'on':''}" data-ta="rib">${S.pipiRib?'리본 풀기':'피피에게 리본 달아 주기'}</button></div>`;}
  const cl=Object.keys(T.clue||{});b+=`<div class="qc"><b>🔎 아르케 단서 ${cl.length}/${HPLACES.length}</b>${HPLACES.map(A=>`<br><small>${A.ic} ${cl.includes(A.id)?BOSS_ST[A.id][1]:`??? <i>(${A.n} 우두머리)</i>`}</small>`).join('')}</div>`;
  {const md=T.mdex||{},n=Object.keys(md).length;b+=`<div class="qc"><b>📕 괴물 도감 ${n}/${HPLACES.length*2}</b>${HPLACES.map(A=>[0,1].map(k=>md[A.id+':'+k]?`<br><small>${A.ic} <b>${A.mon[k]}</b> · ${MON_ST[A.id][k]}</small>`:`<br><small>${A.ic} ??? <i>(${A.n} ${k?'큰':'작은'} 괴물)</i></small>`).join('')).join('')}</div>`;}
  if(T.nine||MAIN9.every(k=>(T.clue||{})[k]))b+=`<div class="qc"><b>⚙️ 아홉 수호 기계</b><br><small>아르케가 하나였을 때, 아홉 조각마다 일을 지키던 기계들이에요. 길잡이와 연결이 끊긴 뒤 마지막 명령 한 줄만 붙들고 있었어요.</small>${HPLACES.slice(0,9).map(A=>`<br><small>${A.ic} <b>${A.mon[2]}</b> — ${BOSS_ST[A.id][2]} <i>남은 명령: "${BOSS_ST[A.id][3]}"</i></small>`).join('')}</div>`;
  b+=`<div class="qc"><b>🐾 주민 모음판 ${everN()}/${HPLACES.length*8}</b><br><small>군도에서 만나 부탁을 들어준 주민 · 🏠 우리 행성에 사는 주민 ${villL().length}/${CREW_MAX}</small>${HPLACES.map(A=>{const sp=SPECIES[A.sp];if(!sp)return '';const got=[0,1,2,3,4,5,6,7].map(i=>(S.ever||[]).includes(A.sp+'_'+i)?(villL().find(c=>c.sp===A.sp&&c.idx===i)?{n:resLook(A.sp,i).name,home:1}:{n:resLook(A.sp,i).name}):null);
    return `<div class="rbd"><small>${A.ic} ${A.n} · ${sp.n} ${got.filter(Boolean).length}/8</small><div class="rrow">${got.map((c,i)=>c?`<span class="rc" title="${c.home?'우리 행성에 살아요':'만난 주민'}">${sp.ic}${c.home?'<b class="hm">🏠</b>':''}<i>${esc(c.n)}</i></span>`:`<span class="rc no">👤<i>???</i></span>`).join('')}</div></div>`;}).join('')}</div>`;
  const cm=(T.comms||[]).slice(-6).reverse();if(cm.length)b+=`<div class="qc"><b>📡 통신 기록</b>${cm.map(o=>`<br><small>${esc(o.t)}</small>`).join('')}</div>`;
  return b;}
function storyAct(a,i){if(a==='ch'){closeTerm();storyTip(`📖 ${+i+1}장 ${STCH[i].n}`,[STCH[i].s],['닫기']);}else if(a==='endRe'){closeTerm();storyEnding(true);}else if(a==='rename'){closeTerm();planetRename();}}
/* 주기적 확인: 복원도 칩 · 등급 · 100% · 유성우 */
function storyTick(){if(VISIT||S.onb!=='done'||!PL.scene)return;if(storyQ.length&&!cineOn&&$('#holo').hidden&&$('#term').hidden){const n=storyQ.shift();storyTip(...n);}const T=ST(),p=arcPct(),c=$('#arcP');if(c)c.textContent=p;if(coreHeart()){const ch=$('#arcChip');if(ch&&!ch.dataset.h){ch.dataset.h=1;ch.innerHTML='❤ 박동<span id="arcP" hidden></span>';ch.title='아르케 심장 박동';}}
  const rk=rankIdx();if(T.rank==null){T.rank=rk;save();}else if(rk>T.rank){T.rank=rk;save();comm('Sci-Bank 협회',`축하해요! 오늘부터 <b>${RANKS[rk]}</b>예요. 신분증에 새 등급을 찍어 뒀어요.`);}
  if(p>=100&&!T.full){T.full=1;save();storyTip(HELPER,['아르케 복원도 100%예요! …쿵, 쿵. 심장 소리가 이제 노래처럼 들려요.','당신은 진짜 수석 테라포머예요. 이 별의 길잡이로서, 고마워요.']);}
  if(T.endPend&&curTab==='planet'&&!cineOn&&!ACT.busy&&$('#holo').hidden){delete T.endPend;storyEnding();return;}
  {const e=(S.leave||[]).find(x=>x.due!=null&&arriveLeft(x)<=0);if(e&&curTab==='planet'&&pSub==='walk'&&!cineOn&&!ACT.busy&&$('#holo').hidden&&$('#term').hidden){podDeparture(e);return;}}
  {const a=(S.arrive||[]).find(x=>arriveLeft(x)<=0);if(a&&curTab==='planet'&&pSub==='walk'&&!cineOn&&!ACT.busy&&$('#holo').hidden&&$('#term').hidden){podArrival(a);return;}}
  if(funTick2())return;
  if((S.ship||{}).lv>=10&&!T.end&&!T.endPend){T.endPend=1;}
  {const sn=seasonNow()+zoneNow().year;if(S.seasonSeen!==sn&&curTab==='planet'&&!cineOn&&$('#holo').hidden){S.seasonSeen=sn;save();const M=SEASON_M[seasonNow()];storyTip(HELPER,[`${M.i} ${SEASON_N[seasonNow()]} 행사가 시작됐어요! 채광하고 벌목하면 가끔 <b>${M.i} ${M.n}</b>이 나와요. 작업대에서 ${SEASON_N[seasonNow()]} 한정 가구를 만들 수 있어요.`]);}}
  {const hh=hourNow();if(S.party!==kday()&&hh>=10&&hh<21&&curTab==='planet'&&pSub==='walk'&&!cineOn&&!ACT.busy&&$('#holo').hidden&&$('#term').hidden&&PL.vill.filter(o=>o.v.sp).length>=3&&(rnd()<.01||PL.vill.some(o=>o.v.sp&&isBday(o.v)))){party();return;}}
  const h=hourNow(),night=h<5||h>=19,met=ENV.wx&&ENV.wx.meteor;
  if(met&&night&&curTab==='planet'){if(!T.met){T.met=Date.now();T.metDay=kday();save();storyTip(HELPER,['🌠 별똥별이에요! 오늘 밤은 아르케가 우리한테 선물을 보내는 날이에요.']);}for(let i=0;i<2;i++)if(rnd()<.55)setTimeout(meteorFx,rnd()*1400);}
  else if(T.met&&!night&&curTab==='planet'&&!cineOn&&(kday()!==T.metDay||Date.now()-T.met>3*36e5)){T.met=0;save();arcShards();}}

/* 주민 돌려보내기: 원래 행성으로 (나중에 다시 데려올 수 있음) */
async function sendHome(id){const v=villL().find(q=>q.id===id);if(!v||ACT.busy||leaveOf(id))return;const sp=SPECIES[v.sp]||{ic:'',n:''},A=HPLACES.find(p=>p.sp===v.sp)||{n:'원래 행성'};
  const k=await npcSay(`${sp.ic} ${esc(v.n)}`,[`나 ${A.n}(으)로 돌아가도 돼? 거기 친구들이 보고 싶긴 했어.<br><small>돌려보내면 빈자리에 다른 주민을 데려올 수 있어요. ${esc(v.n)}은(는) 나중에 ${A.n}에서 다시 데려올 수 있어요.</small>`],['잘 가, 또 만나','조금 더 있어 줘']);
  if(k!==0)return;S.leave=S.leave||[];S.leave.push({id:v.id,due:gameH()+(coreHeart()?12:24),to:'home'});save();storyLog(`🧳 ${v.n}이(가) ${A.n}(으)로 돌아가기로 했어요`);
  toast(`🧳 <b>${esc(v.n)}</b>이(가) 짐을 싸요<br><small>게임 시간으로 하루 뒤 유인선을 타고 ${A.n}(으)로 떠나요</small>`,2800);renderPanel();}
/* 친구 행성 주민: 부탁 3번 들어주면 우리 행성으로 (친구 행성에도 그대로 남음) */
const ADOPT_N=3;
function adoptReq(v,step){const L=[{t:'el',k:v.fav,n:3},{t:'mat',k:'log',n:4},{t:'mat',k:'stone',n:5},{t:'el',k:'H',n:4},{t:'el',k:'C',n:4},{t:'el',k:'O',n:4}];return L[Math.floor(hash(step,91,(v.idx||0)*13+v.sp.length)*L.length)%L.length];}
const adoptNm=r=>r.t==='el'?`원소 ${r.k}`:((MAT_ALL().find(q=>q.k===r.k)||{n:r.k}).i||'')+' '+((MAT_ALL().find(q=>q.k===r.k)||{n:r.k}).n);
async function adoptTalk(o){if(!VISIT||ACT.busy)return;const v=o.v,me=VISIT.me,sp=SPECIES[v.sp],A=HPLACES.find(p=>p.sp===v.sp)||{n:'이웃 행성'},nm=`${sp.ic} ${esc(v.n)}`;faceTo(o.pos.clone().sub(PL.pos));
  if((S.leave||[]).some(x=>x.id===v.id)){say(o,'곧 너희 행성으로 갈게! 짐 싸는 중이야');return;}if((me.crew||[]).concat((me.arrive||[]).map(a=>a.v)).some(c=>c.sp===v.sp&&c.idx===v.idx)){say(o,'어? 너희 행성에도 내가 산다며! 신기하다');return;}
  me.story=me.story||{};me.story.adopt=me.story.adopt||{};const key=VISIT.lid+':'+v.id;let c=me.story.adopt[key]||0;ACT.busy=1;
  try{if(c<ADOPT_N){const r=adoptReq(v,c),bag=r.t==='el'?(me.el=me.el||{}):(me.mat=me.mat||{}),have=bag[r.k]||0;
      const k=await npcSay(nm,[`안녕! 나는 ${A.n}에서 온 ${brOf(v)?brOf(v)+' ':''}${sp.n} <b>${esc(v.n)}</b>이야. ${esc(VISIT.pub.name||'')}네 행성에서 살고 있어.<br>부탁을 ${ADOPT_N}번 들어주면 너희 행성에도 놀러 가서 살게! (${c}/${ADOPT_N})<br><br>부탁 ${c+1}: <b>${adoptNm(r)} ${r.n}개</b> 주기 <small>(가진 것 ${have}개)</small>`],have>=r.n?['줄게!','다음에']:['재료가 모자라요']);
      if(k!==0||have<r.n)return;bag[r.k]=have-r.n;c++;me.story.adopt[key]=c;say(o,c<ADOPT_N?`고마워! (${c}/${ADOPT_N})`:'정말 고마워!');burst(PL.scene,o.c.g.position.clone().addScaledVector(o.pos,2),0xff8ab0,10);}
    if(c>=ADOPT_N){if(crewLoad(me)>=CREW_MAX){await npcSay(nm,[`약속대로 가고 싶은데, 너희 행성은 지금 꽉 찼대 (${CREW_MAX}/${CREW_MAX}).<br><small>우리 행성에서 ♥ 친구 탭으로 한 명을 돌려보낸 뒤 다시 와서 말을 걸어 줘요</small>`],['알겠어']);return;}
      const k=await npcSay(nm,[`부탁 ${ADOPT_N}번 다 들어줬네! 너희 행성으로 이사 가도 될까?<br><small>${sp.ic} ${sp.job}: ${sp.perk}<br>${esc(VISIT.pub.name||'친구')}네 행성에서는 떠나요</small>`],['같이 가자!','조금 이따가']);if(k!==0)return;
      const nv={id:'cw_'+v.sp+'_'+v.idx,n:v.n,lv:0,idx:v.idx,sex:v.sex,fav:sp.fav,say:sp.say,sp:v.sp,from:'friend'};arriveAdd(nv,me);delete me.story.adopt[key];S.leave=S.leave||[];S.leave.push({id:v.id});say(o,'짐 싸서 내일 갈게!');NET.call('pg_crew_take',{lid:VISIT.lid,id:v.id,toN:me.planetName||''}).catch(()=>{});
      toast(`🏠 <b>${esc(v.n)}</b>이(가) 우리 행성으로 이사 와요!<br><small>${esc(VISIT.pub.name||'친구')}네 행성을 떠나, 게임 시간으로 하루 뒤 유인선을 타고 우리 행성에 와요</small>`,3600);}}
  finally{ACT.busy=0;if(VISIT){const sv=SKEY;try{localStorage.setItem(sv,JSON.stringify(me));}catch(e){}}renderPanel();}}
/* 이사 약속 → 게임 시간 하루 뒤 유인선으로 도착 (S.arrive: [{v,due}]) */
const gameH=()=>S.cfg&&S.cfg.tm==='fast'?(S.gt||0):Date.now()/36e5;
const crewLoad=SS=>((SS||S).crew||[]).length+((SS||S).arrive||[]).length;
function arriveAdd(v,SS){SS=SS||S;SS.arrive=SS.arrive||[];SS.arrive.push({v,due:(SS.cfg&&SS.cfg.tm==='fast'?(SS.gt||0):Date.now()/36e5)+(SS.story&&SS.story.core&&SS.story.core.heart?12:24)});}
const arriveLeft=a=>Math.max(0,a.due-(a.real?Date.now()/36e5:gameH()));
async function podArrival(a){const P=PL;if(VISIT||!P.scene)return;S.arrive=(S.arrive||[]).filter(x=>x!==a);save();const v=a.v;S.tut=S.tut||{};if(S.cfg.skip&&S.tut.podIn){S.crew=S.crew||[];S.crew.push(v);syncVillagers();save();toast(`🏠 <b>${esc(v.n)}</b>이(가) 유인선을 타고 이사 왔어요!`,3000);renderPanel();return;}S.tut.podIn=1;ACT.busy=1;cine(true);P.target=null;
  const up0=P.pos.clone().normalize(),ax0=new THREE.Vector3().crossVectors(up0,P.fwd).normalize();let L=up0.clone().applyAxisAngle(ax0,7/PR).normalize();
  for(let i=1;i<14&&(!landAt(L)||hitDeco(L));i++)L=up0.clone().applyAxisAngle(ax0.clone().applyAxisAngle(up0,i*.45),7/PR).normalize();
  const up=L.clone(),gp=up.clone().multiplyScalar(surfR(up)),toMe=P.pos.clone().sub(L).projectOnPlane(up).normalize(),face=toMe.lengthSq()>.1?toMe:P.fwd.clone().negate();
  faceTo(L.clone().sub(P.pos));const pod=makePod();P.scene.add(pod);gateBasis(pod,up,face);const fx=(q,c)=>dust(q,up,c,1),fl=pod.userData.fl;
  toast(`🚀 유인선이 내려와요!`,1600);P.camLook=gp.clone().addScaledVector(up,30);
  await tween(2600,u=>{const e=1-Math.pow(1-u,3),h=(1-e)*60;pod.position.copy(gp).addScaledVector(up,h);pod.rotateY((1-u)*.12);fl.scale.set(1,.6+(1-u)*.9+rnd()*.3,1);P.camLook=gp.clone().addScaledVector(up,2+Math.min(h*.8,30));if(h<8&&rnd()<.9)ringDust(fx,gp,up,1.2+(8-h)*.5,0xe8e0d0);});
  gateBasis(pod,up,face);pod.position.copy(gp);fl.visible=false;for(let i=0;i<16;i++)ringDust(fx,gp,up,1.5+rnd()*2.5,0xe8e0d0);
  await tween(420,u=>{const k=Math.sin(u*Math.PI);pod.scale.set(1+k*.12,1-k*.16,1+k*.12);});pod.scale.setScalar(1);await wait(250);
  const hg=pod.userData.hinge;await tween(550,u=>hg.rotation.x=-1.9*easeIO(u));
  const c=npcChar(v);P.scene.add(c.g);c.g.scale.setScalar(.4);gateBasis(c.g,up,face);const top=gp.clone().addScaledVector(up,2.2);c.g.position.copy(top);
  const spot=up.clone().addScaledVector(face,2.8/PR).normalize(),to=spot.clone().multiplyScalar(surfR(spot)-.1);
  await tween(620,u=>{c.g.position.copy(top).lerp(to,u).addScaledVector(up,Math.sin(u*Math.PI)*2.2);c.g.scale.setScalar(lerp(.4,1,Math.min(1,u*1.4)));});
  c.g.scale.set(1.12,.86,1.12);dust(to,up,0xe8e0d0,3);await tween(200,u=>c.g.scale.set(lerp(1.12,1,u),lerp(.86,1,u),lerp(1.12,1,u)));
  {const me=P.me.g.position.clone().sub(c.g.position).projectOnPlane(spot).normalize(),cm=P.cam.position.clone().sub(c.g.position).projectOnPlane(spot).normalize();gateBasis(c.g,spot,me.add(cm.multiplyScalar(1.6)));}
  P.camLook=gp.clone().lerp(P.me.g.position,.45).addScaledVector(up,2);const sp=SPECIES[v.sp]||{ic:''},o={v,c,pos:spot,fwd:face.clone(),t:2,walk:0};let wv=true;
  const wave=(async()=>{let t0=performance.now(),last=t0;while(wv){await new Promise(r=>requestAnimationFrame(r));const now=performance.now(),dt=(now-last)/1000;last=now;animChar(c,dt,false);c.armR.rotation.z=-2.4+Math.sin((now-t0)/1000*9)*.5;(c.wings||[]).forEach(w=>w.rotation.z=Math.sin(now/160)*.35*w.userData.wing);}})();
  say(o,`안녕! 오늘부터 ${esc(S.planetName||'여기')}에서 살게! 잘 부탁해`);await wait(2600);wv=false;await wave;c.armR.rotation.z=0;
  await tween(500,u=>{const b=Math.sin(u*Math.PI)*.5;c.body&&(c.body.rotation.x=b);c.head.rotation.x=b;});if(bubbleEl){bubbleEl.remove();bubbleEl=null;bubbleOn=null;}
  await tween(450,u=>hg.rotation.x=-1.9*(1-easeIO(u)));fl.visible=true;P.camLook=gp.clone().addScaledVector(up,3);
  await tween(1800,u=>{const h=Math.pow(u,2.2)*70;pod.position.copy(gp).addScaledVector(up,h);pod.rotateY(u*.12);fl.scale.set(1,1+u+rnd()*.3,1);if(u<.3&&rnd()<.8)ringDust(fx,gp,up,1.5+u*8,0xe8e0d0);P.camLook=gp.clone().addScaledVector(up,3+Math.min(h*.6,20));});
  P.scene.remove(pod);P.camLook=null;PL.vill.push(o);S.crew=S.crew||[];S.crew.push(v);save();cine(false);ACT.busy=0;ACT.k='';
  storyLog(`🏠 ${v.n}이(가) 유인선을 타고 이사 왔어요`);if(S.cfg.news!==false)toast(`🏠 <b>${esc(v.n)}</b>이(가) 이사 왔어요!<br><small>${sp.ic} ${sp.job||''} · ${sp.perk||''} · 주민 ${villL().length}/${CREW_MAX}</small>`,3400);renderPanel();}
/* 떠나기 약속 → 게임 시간 하루 뒤 유인선 출발 (S.leave: [{id,due,to}]) */
const leaveOf=id=>(S.leave||[]).find(x=>x.id===id);
async function podDeparture(e){const P=PL;if(VISIT||!P.scene)return;S.leave=(S.leave||[]).filter(x=>x!==e);const v=villL().find(q=>q.id===e.id);if(!v){save();return;}
  const o=P.vill.find(q=>q.v===v),A=HPLACES.find(p=>p.sp===v.sp)||{n:'원래 행성'},dest=e.to==='home'?A.n:(e.toN||'친구 행성'),fin=()=>{S.crew=villL().filter(q=>q!==v);if(o){P.scene.remove(o.c.g);const i=P.vill.indexOf(o);if(i>=0)P.vill.splice(i,1);}save();
    storyLog(`🚀 ${v.n}이(가) ${dest}(으)로 떠났어요`);if(S.cfg.news!==false)toast(`🚀 <b>${esc(v.n)}</b>이(가) 유인선을 타고 ${esc(dest)}(으)로 떠났어요<br><small>우리 행성 주민 ${villL().length}/${CREW_MAX}</small>`,3200);renderPanel();};
  S.tut=S.tut||{};if(!o||(S.cfg.skip&&S.tut.podOut)){fin();return;}S.tut.podOut=1;ACT.busy=1;cine(true);P.target=null;
  const vp=o.pos.clone().normalize(),toMe0=P.pos.clone().sub(vp).projectOnPlane(vp).normalize(),side=new THREE.Vector3().crossVectors(toMe0.lengthSq()>.1?toMe0:P.fwd,vp).normalize();let L=vp.clone().applyAxisAngle(toMe0.lengthSq()>.1?toMe0:P.fwd,0).applyAxisAngle(side.clone().cross(vp).normalize(),0);
  L=vp.clone().addScaledVector(side,3.2/PR).normalize();for(let i=1;i<10&&(!landAt(L)||hitDeco(L));i++)L=vp.clone().addScaledVector(side.clone().applyAxisAngle(vp,i*.6),3.2/PR).normalize();
  const up=L.clone(),gp=up.clone().multiplyScalar(surfR(up)),face=P.pos.clone().sub(L).projectOnPlane(up).normalize();faceTo(vp.clone().sub(P.pos));
  const pod=makePod();P.scene.add(pod);gateBasis(pod,up,face.lengthSq()>.1?face:P.fwd);const fx=(q,c)=>dust(q,up,c,1),fl=pod.userData.fl,hg=pod.userData.hinge;P.camLook=gp.clone().addScaledVector(up,30);
  await tween(2400,u=>{const ee=1-Math.pow(1-u,3),h=(1-ee)*60;pod.position.copy(gp).addScaledVector(up,h);fl.scale.set(1,.6+(1-u)*.9+rnd()*.3,1);P.camLook=gp.clone().addScaledVector(up,2+Math.min(h*.8,30));if(h<8&&rnd()<.9)ringDust(fx,gp,up,1.2+(8-h)*.5,0xe8e0d0);});
  pod.position.copy(gp);fl.visible=false;for(let i=0;i<12;i++)ringDust(fx,gp,up,1.5+rnd()*2.5,0xe8e0d0);await wait(300);await tween(550,u=>hg.rotation.x=-1.9*easeIO(u));
  const c=o.c;o.walk=0;o.t=99;const busy={v:1};P.camLook=gp.clone().lerp(P.me.g.position,.45).addScaledVector(up,2);
  {const me=P.me.g.position.clone().sub(c.g.position).projectOnPlane(vp).normalize(),cm=P.cam.position.clone().sub(c.g.position).projectOnPlane(vp).normalize();gateBasis(c.g,vp,me.add(cm.multiplyScalar(1.6)));}
  let wv=true;const wave=(async()=>{let t0=performance.now(),last=t0;while(wv){await new Promise(r=>requestAnimationFrame(r));const now=performance.now(),dt=(now-last)/1000;last=now;animChar(c,dt,false);c.armR.rotation.z=-2.4+Math.sin((now-t0)/1000*9)*.5;}})();
  P.vill.splice(P.vill.indexOf(o),1);say({c,pos:vp,v},e.to==='home'?`그동안 고마웠어! ${esc(A.n)}에 가서 여기 이야기 많이 해 줄게`:`고마웠어! ${esc(dest)}에서도 잘 지낼게. 놀러 와!`);await wait(2600);wv=false;await wave;c.armR.rotation.z=0;if(bubbleEl){bubbleEl.remove();bubbleEl=null;bubbleOn=null;}
  const a0=c.g.position.clone(),top=gp.clone().addScaledVector(up,2.2);gateBasis(c.g,vp,L.clone().sub(vp).projectOnPlane(vp));
  await tween(900,u=>{const q=vp.clone().lerp(L,u*.7).normalize();c.g.position.copy(q).multiplyScalar(surfR(q)-.1);animChar(c,.016,true);});
  const a1=c.g.position.clone();await tween(600,u=>{c.g.position.copy(a1).lerp(top,u).addScaledVector(up,Math.sin(u*Math.PI)*2);c.g.scale.setScalar(lerp(1,.35,u));});P.scene.remove(c.g);
  await tween(450,u=>hg.rotation.x=-1.9*(1-easeIO(u)));fl.visible=true;
  await tween(2000,u=>{const h=Math.pow(u,2.2)*70;pod.position.copy(gp).addScaledVector(up,h);pod.rotateY(u*.12);fl.scale.set(1,1+u+rnd()*.3,1);if(u<.3&&rnd()<.8)ringDust(fx,gp,up,1.5+u*8,0xe8e0d0);P.camLook=gp.clone().addScaledVector(up,3+Math.min(h*.6,20));});
  P.scene.remove(pod);P.camLook=null;cine(false);ACT.busy=0;ACT.k='';fin();}
/* ═════ Sci-Bank 협회 과학 퀴즈: 하루 3문제 · 내 학년과 그 아래 학년 문제만 (서버 연결 뒤 문제은행으로 바꿈) ═════ */
const GRADES=[[7,'중1'],[8,'중2'],[9,'중3'],[10,'고1'],[11,'고2'],[12,'고3']];
const QUIZ_V=2;
const QUIZ=[
 [7,'압력이 일정할 때 기체의 온도를 높이면 부피는?',['커진다','작아진다','그대로다','0이 된다']],[7,'지각에 가장 많은 원소는?',['산소','철','탄소','수소']],[7,'힘의 단위는?',['N (뉴턴)','kg (킬로그램)','m/s','℃']],
 [7,'빛의 삼원색은?',['빨강·초록·파랑','빨강·노랑·파랑','빨강·초록·노랑','흰색·검은색·회색']],[7,'고체가 액체를 거치지 않고 바로 기체가 되는 현상은?',['승화','융해','기화','액화']],
 [8,'물 분자(H₂O) 하나를 이루는 원자는?',['수소 2개와 산소 1개','수소 1개와 산소 2개','수소 2개와 산소 2개','질소 1개와 산소 1개']],[8,'원소 기호 Na가 나타내는 원소는?',['나트륨','질소','니켈','네온']],
 [8,'불꽃 반응에서 노란색을 내는 원소는?',['나트륨','구리','칼륨','리튬']],[8,'원소 기호 Fe가 나타내는 원소는?',['철','플루오린','페르뮴','인']],[8,'전류의 단위는?',['A (암페어)','V (볼트)','Ω (옴)','W (와트)']],
 [9,'화학 반응 전과 후의 전체 질량이 같다는 법칙은?',['질량 보존 법칙','일정 성분비 법칙','기체 반응 법칙','보일 법칙']],[9,'공기 덩어리가 위로 올라가면 기온은?',['낮아진다','높아진다','그대로다','0℃가 된다']],
 [9,'공기 저항이 없을 때 떨어지는 물체의 속력은?',['일정하게 빨라진다','일정하다','점점 느려진다','멈춘다']],[9,'사람 체세포 하나에 있는 염색체 수는?',['46개','23개','44개','48개']],[9,'1등급 별은 6등급 별보다 약 몇 배 밝을까요?',['100배','10배','6배','2.5배']],
 [10,'원자 번호가 같고 질량수가 다른 원자를 무엇이라 할까요?',['동위 원소','동소체','이온','분자']],[10,'주기율표에서 같은 족 원소가 비슷한 성질을 갖는 까닭은?',['원자가 전자 수가 같아서','질량이 같아서','전자 껍질 수가 같아서','양성자 수가 같아서']],
 [10,'생명체에서 유전 정보를 저장하는 물질은?',['DNA','단백질','지질','탄수화물']],[10,'산과 염기가 반응하여 물이 생기는 반응은?',['중화 반응','산화 반응','연소 반응','분해 반응']],[10,'지구 시스템에서 대기권·수권·지권·생물권 사이 에너지의 주된 근원은?',['태양 에너지','조력 에너지','지구 내부 에너지','핵에너지']],
 [11,'운동량을 나타내는 식은?',['질량 × 속도','질량 × 가속도','힘 × 시간²','속도 ÷ 질량']],[11,'1몰(mol)에 들어 있는 입자 수(아보가드로수)는 약?',['6.02×10²³','3.0×10⁸','1.6×10⁻¹⁹','9.8']],
 [11,'세포 호흡이 주로 일어나는 세포 소기관은?',['미토콘드리아','엽록체','리보솜','골지체']],[11,'판의 경계 중 해령이 만들어지는 곳은?',['발산형 경계','수렴형 경계','보존형 경계','열점']],[11,'빛이 밀한 매질에서 소한 매질로 갈 때, 임계각보다 크게 입사하면 일어나는 현상은?',['전반사','회절','간섭','편광']],
 [12,'일정한 온도에서 기체의 부피와 압력은 어떤 관계일까요? (보일 법칙)',['반비례','비례','무관','제곱 비례']],[12,'광합성의 명반응이 일어나는 곳은?',['틸라코이드 막','스트로마','세포질','미토콘드리아 기질']],
 [12,'반응 속도를 빠르게 하지만 자신은 변하지 않는 물질은?',['촉매','반응물','생성물','용매']],[12,'허블 법칙에 따르면 멀리 있는 은하일수록?',['더 빨리 멀어진다','더 빨리 다가온다','정지해 있다','더 밝다']],[12,'DNA 염기 중 아데닌(A)과 상보적으로 결합하는 염기는?',['티민(T)','구아닌(G)','사이토신(C)','우라실(U)']]];
const gradeN=g=>(GRADES.find(x=>x[0]===g)||['','?'])[1];
function quizDay(){qInit();if(S.grade&&!GRADES.some(x=>x[0]===S.grade))S.grade=0;if(S.quiz&&S.quiz.v!==QUIZ_V){S.quiz.seen=[];S.quiz.v=QUIZ_V;}const d=kday();if(!S.quiz||S.quiz.day!==d)S.quiz={day:d,n:0,ok:0,v:QUIZ_V,seen:(S.quiz&&S.quiz.seen)||[]};return S.quiz;}
async function askGrade(){const k=await npcSay('📡 Sci-Bank 협회',['견습생은 몇 학년이에요?<br><small>내 학년과 그 아래 학년 문제만 나와요 · 설정에서 바꿀 수 있어요</small>'],GRADES.map(x=>x[1]));S.grade=GRADES[k][0];save();return S.grade;}
function quizPick(Q){const L=QUIZ.map((q,i)=>i).filter(i=>QUIZ[i][0]<=S.grade),fresh=L.filter(i=>!Q.seen.includes(i)),own=fresh.filter(i=>QUIZ[i][0]===S.grade);
  const pool=own.length&&rnd()<.5?own:fresh.length?fresh:L;const i=pool[Math.floor(rnd()*pool.length)];Q.seen.push(i);if(Q.seen.length>Math.max(4,L.length-3))Q.seen.splice(0,Q.seen.length-Math.max(1,L.length-3));return i;}
async function quizGo(){if(ACT.busy||cineOn)return;closeTerm();quizDay();if(!S.grade)await askGrade();const Q=quizDay();if(Q.n>=3){toast('🧪 오늘 퀴즈는 다 풀었어요! 내일 또 와요',1800);return;}ACT.busy=1;
  try{while(Q.n<3){const i=quizPick(Q),[g,t,A]=QUIZ[i],ord=[0,1,2,3].sort(()=>rnd()-.5);
      const k=await npcSay(`📡 Sci-Bank 협회 퀴즈 ${Q.n+1}/3 · ${gradeN(g)}`,[`<b>${t}</b>`],ord.map(j=>A[j]));const ok=ord[k]===0;Q.n++;
      if(ok){Q.ok++;cntAdd('quiz');const e=pickOf(['H','C','N','O','Na','Fe','Cu','Si']);S.coins+=10;addEl(e,2);updHud();sfx('pick');}
      save();const more=Q.n<3;const r=await npcSay(HELPER,[ok?`정답이에요! 🎉 <small>+🪙10 · 원소 2개</small>`:`아쉬워요. 정답은 <b>${A[0]}</b>이에요.`],more?['다음 문제','그만하기']:['결과 보기']);if(more&&r===1)break;}
    if(Q.n>=3){const all=Q.ok===3;if(all&&!Q.book){Q.book=1;save();setTimeout(()=>gotBook(bookPick('quiz')),400);}
      await npcSay('📡 Sci-Bank 협회',[`오늘 퀴즈 ${Q.ok}/3 맞혔어요.${all?' 만점 보상으로 <b>레시피북</b>을 보낼게요!':' 내일 또 도전해요.'}<br><small>"무리하지 말고." — 협회</small>`]);}}
  finally{ACT.busy=0;renderTerm();}}
/* ═════ 2. 화석 복원 박물관 ═════ */
const FOSSILS0=[{k:'stromato',n:'스트로마톨라이트',e:'선캄브리아 시대',c:5,i:'🪨',t:'남세균이 쌓아 만든 층 구조예요. 지구 대기에 산소를 처음 늘린 흔적이에요.'},
 {k:'trilo',n:'삼엽충',e:'고생대',c:3,i:'🪲',t:'고생대 바다에 살던 절지동물이에요. 고생대를 알려 주는 대표 표준 화석이에요.'},
 {k:'fern',n:'고사리 화석',e:'고생대',c:3,i:'🌿',t:'고생대 숲을 이룬 양치식물이에요. 오늘날 석탄의 재료가 됐어요.'},
 {k:'ammo',n:'암모나이트',e:'중생대',c:4,i:'🐚',t:'나선 모양 껍데기를 가진 바다 동물이에요. 중생대를 알려 주는 표준 화석이에요.'},
 {k:'dinoft',n:'공룡 발자국',e:'중생대',c:5,i:'🦶',t:'우리나라 남해안에서도 많이 발견되는 흔적 화석이에요.'},
 {k:'archae',n:'시조새',e:'중생대',c:6,i:'🪶',t:'깃털과 이빨, 긴 꼬리를 함께 가진 동물이에요. 파충류와 새의 특징을 모두 보여 줘요.'},
 {k:'nummu',n:'화폐석',e:'신생대',c:4,i:'🪙',t:'신생대 바다에 살던 원생생물이에요. 동전처럼 납작하고 둥글어요.'},
 {k:'mammoth',n:'매머드',e:'신생대',c:8,i:'🦣',t:'빙하기에 살던 털이 긴 코끼리 무리예요. 얼음 속에서 통째로 발견되기도 해요.'},
 {k:'ediacara',n:'디킨소니아',e:'선캄브리아 시대',c:5,i:'🪸',t:'에디아카라 생물군의 하나로, 납작한 방석처럼 생긴 아주 오래된 동물이에요.'},
 {k:'grapto',n:'필석',e:'고생대',c:3,i:'🪡',t:'작은 개체들이 모여 톱날 같은 줄기를 이룬 바다 생물이에요. 고생대 지층을 나누는 데 쓰여요.'},
 {k:'crinoid',n:'바다나리',e:'고생대',c:3,i:'🌺',t:'꽃처럼 보이지만 성게·불가사리와 같은 극피동물이에요. 줄기 조각이 석회암에 많이 남아요.'},
 {k:'dunkle',n:'둔클레오스테우스',e:'고생대',c:7,i:'🐟',t:'단단한 갑옷 판으로 머리를 감싼 거대한 갑주어예요. 데본기 바다의 최상위 포식자였어요.'},
 {k:'lepido',n:'인목',e:'고생대',c:4,i:'🌲',t:'비늘 무늬 줄기를 가진 거대 석송류예요. 석탄기 늪지 숲을 이뤄 석탄이 됐어요.'},
 {k:'fusu',n:'방추충',e:'고생대',c:3,i:'🌾',t:'쌀알처럼 생긴 원생생물이에요. 고생대 말 지층을 알려 주는 표준 화석이에요.'},
 {k:'ichthyo',n:'어룡',e:'중생대',c:6,i:'🐬',t:'돌고래처럼 생긴 바다 파충류예요. 알 대신 새끼를 낳았다는 증거도 화석으로 남았어요.'},
 {k:'ptero',n:'익룡',e:'중생대',c:6,i:'🦇',t:'길게 늘어난 넷째 손가락에 날개막을 단 하늘 파충류예요. 공룡과는 다른 무리예요.'},
 {k:'dinoegg',n:'공룡알',e:'중생대',c:5,i:'🥚',t:'우리나라 화성 시화호 주변에서도 둥지째 발견됐어요. 알껍데기로 공룡의 번식을 알 수 있어요.'},
 {k:'trike',n:'트리케라톱스 뿔',e:'중생대',c:7,i:'🦏',t:'뿔 세 개와 넓은 목 방패를 가진 초식 공룡이에요. 백악기 끝 무렵에 살았어요.'},
 {k:'trex',n:'티라노사우루스 이빨',e:'중생대',c:8,i:'🦖',t:'바나나만 한 톱니 이빨로 뼈까지 부수던 육식 공룡이에요.'},
 {k:'amber',n:'호박 속 곤충',e:'신생대',c:5,i:'🟠',t:'나무 진에 갇혀 굳은 곤충이에요. 날개 무늬까지 그대로 남아 있어요.'},
 {k:'metaseq',n:'메타세쿼이아 잎',e:'신생대',c:3,i:'🍂',t:'화석으로만 알려졌다가 살아 있는 나무가 발견된 \'살아 있는 화석\'이에요.'},
 {k:'megalo',n:'메갈로돈 이빨',e:'신생대',c:6,i:'🦈',t:'손바닥만 한 이빨을 가진 거대 상어예요. 지금의 백상아리보다 훨씬 컸어요.'},
 {k:'smilo',n:'검치호 송곳니',e:'신생대',c:7,i:'🐯',t:'칼처럼 긴 송곳니를 가진 고양잇과 동물이에요. 빙하기에 매머드와 함께 살았어요.'},
 {k:'homo',n:'호모 에렉투스 두개골',e:'신생대',c:8,i:'💀',t:'불을 쓰고 먼 길을 이동한 초기 사람속이에요. 인류 진화를 보여 주는 화석이에요.'}];
const ERA=['선캄브리아 시대','고생대','중생대','신생대'];const FOSSILS=FOSSILS0.map((q,i)=>[q,i]).sort((x,y)=>ERA.indexOf(x[0].e)-ERA.indexOf(y[0].e)||x[1]-y[1]).map(x=>x[0]);
var FOS_LV=1;FOSSILS.forEach(q=>{q.c=Math.ceil(q.c/2)+1;EXTRA.push({k:'fp_'+q.k,n:q.n+' 조각',i:'🦴'});});
const fosTotal=()=>FOSSILS.reduce((a,q)=>a+((S.mat||{})['fp_'+q.k]||0),0)+((S.mat||{}).fossil||0);
function fosTake(n){for(let i=0;i<n;i++){const q=FOSSILS.slice().sort((a,b)=>((S.mat||{})['fp_'+b.k]||0)-((S.mat||{})['fp_'+a.k]||0))[0];if(!((S.mat||{})['fp_'+q.k]>0))return;S.mat['fp_'+q.k]--;}save();}
function fossilPick(){const dp=curTab==='mine'?clamp(FOS_LV/30,0,1):.35,EW=[.6+dp*1.6,1+dp*.8,1,1.5-dp*.9];
  const L=FOSSILS.map(q=>[q.k,EW[ERA.indexOf(q.e)]*(S.museum&&S.museum[q.k]?.5:1)]);return pickW(L);}
const MUS={open:false};
const musN=()=>Object.keys(S.museum||{}).length;
const MUS_NPC='🐢 느릿 관장';
function musHTML(){const M=S.mat||{};return `<div class="row" style="justify-content:space-between"><h3 style="margin:0">🐢 느릿 관장 · 화석 복원 <small>${musN()}/${FOSSILS.length}</small></h3><button class="pbtn mini" data-a="musX">닫기</button></div><small>화석 조각은 종류마다 따로 모아야 해요 · 광산이 깊을수록 오래된 시대 화석이 잘 나와요</small>
  ${ERA.map(e=>`<p class="label">${e}</p><div class="grid">${FOSSILS.filter(q=>q.e===e).map(q=>{const got=(S.museum||{})[q.k],h=M['fp_'+q.k]||0,ok=h>=q.c;return `<button class="card ${got||ok?'':'off'}" data-a="musFix" data-k="${q.k}" ${got||!ok?'disabled':''}><b>${got?q.i:'🦴'} ${q.n}</b><small>${got?'✅ 전시 중':`조각 ${h}/${q.c}${ok?' · 건네주기':''}`}</small></button>`;}).join('')}</div>`).join('')}<p class="hint">복원한 화석은 박물관 안 전시대에 놓여요</p>`;}
const MUS_HI=['허허, 왔는가. 오늘은 무슨 조각을 가져왔나?','천천히 하게. 화석은 몇억 년을 기다렸으니 며칠쯤이야.','삼엽충 조각은 고생대 지층에 많지. 깊이 파 보게나.','내가 젊었을 땐 말이야… 아니, 그건 1억 년 전 얘기로군. 허허.','조각이 다 모이면 내가 한 땀 한 땀 맞춰 주겠네.'];
async function musView(){const p=RM.near;if(!p||ACT.busy)return;await npcSay(MUS_NPC,[`<b>${p.q.n}</b> · ${p.q.e}<br><small>${p.q.t}</small>`,pickOf(['허허, 잘 보게. 이게 다 돌 속에 남은 생명의 흔적이라네.','이 녀석을 보고 있으면 시간이 참 느리게 흐르지. 나처럼 말이야.','표준 화석이 뭔지 아나? 짧게 살고 널리 퍼진 생물이라 지층의 나이를 알려 주는 화석이지.'])]);}
const jo=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-0xac00;return c>=0&&c<11172&&c%28?a:b;};
const MUS_TALE=[
 ['첫 삼엽충',['내가 자네만 할 때 말이야, 처음으로 삼엽충을 캤지. 손톱만 한 녀석이었어.','밤새 등불 아래서 들여다봤다네. 그때 알았지. 돌 속에도 시간이 산다는 걸. 허허.']],
 ['느림보 발굴가',['다들 나보고 느리다고 놀렸지. 거북이니까 당연하지 않나, 허허.','그런데 말이야, 발굴엔 느린 게 최고야. 붓질 한 번 서두르면 1억 년이 부서지거든.']],
 ['얼음 속 매머드',['젊을 적 북쪽 빙하에서 얼음 속 매머드를 본 적이 있다네. 털 한 올까지 그대로였어.','얼음은 세상에서 제일 오래가는 냉동고지. 내 도시락도 거기 넣어 둘 걸 그랬어. 허허.']],
 ['공룡 발자국 길',['남쪽 바닷가 바위에서 공룡 발자국을 따라 걸어 본 적이 있지.','발자국 사이 간격을 재면 그 녀석이 얼마나 빨리 걸었는지 알 수 있다네. 근데 그 녀석, 나보다 느리더구먼!']],
 ['다섯 번의 대멸종',['지구에는 큰 멸종이 다섯 번이나 있었어. 고생대 끝에도, 중생대 끝에도 말이야.','모든 게 끝난 것 같아도 살아남은 작은 생물들이 다시 세상을 채웠지.','그러니 자네 행성도 걱정 말게. 처음엔 돌뿐이어도 언젠간 다시 푸르러질 게야.']],
 ['호박 속 작은 손님',['호박 속에 갇힌 모기 얘기 들어 봤나? 공룡을 되살릴 순 없지만 말이야.','그 작은 곤충 하나가 그날 숲의 날씨, 나무, 꽃 이야기를 다 들려준다네. 작은 것도 귀한 법이야.']],
 ['할아버지의 별 이야기',['내 할아버지의 할아버지가 해 준 이야기가 있지. 아주 먼 옛날, 아르케라는 커다란 별이 있었다더군.','그 별에도 박물관이 있었대. 별이 부서질 때 관장은 화석 하나만 꼭 안고 떠났다지.','…허허, 그 관장이 우리 집안 조상이라는 말도 있는데, 글쎄. 늙은이 옛날이야기일세.']],
 ['관장의 꿈',['내 꿈은 말이지, 지구 46억 년을 방 하나에 모으는 거였어.','평생 못 이룰 줄 알았는데… 이렇게 자네를 만났잖나. 천천히, 같이 해 보세나.']]];
async function musTalk(){if(ACT.busy)return;const k=await npcSay(MUS_NPC,[pickOf(MUS_HI)],['화석 건네주기','옛날이야기','그냥 인사']);if(k===0){RM.work=true;MUS.open=true;ACT.k='';renderPanel();}
  else if(k===1){S.musTale=S.musTale||0;const i=S.musTale<MUS_TALE.length?S.musTale:Math.floor(rnd()*MUS_TALE.length);if(S.musTale<MUS_TALE.length){S.musTale++;save();}const [t,L]=MUS_TALE[i];await npcSay(`${MUS_NPC} · 📜 ${t}`,['어디 보자… 옛날이야기 하나 해 줄까?',...L],['재밌었어요']);}}
function musMurmurTxt(){const L=FOSSILS.filter(q=>!(S.museum||{})[q.k]);if(!L.length)return pickOf(['허허… 다 모았구먼. 이제 좀 쉬어도 되겠어.','전시실이 꽉 찼어. 늙은이 눈이 다 호강하는구먼.']);const q=pickOf(L),h=(S.mat||{})['fp_'+q.k]||0,n=q.n,deep=q.e==='선캄브리아 시대'||q.e==='고생대';
  const T=[`흠… ${n}${jo(n,'은','는')} 조각이 ${q.c}개 모여야 하는데…`,`${n}${jo(n,'이','가')} 그립구먼. 조각 ${q.c}개면 맞출 수 있을 텐데…`,deep?`${n}… 그 녀석은 아주 오래된 놈이라 광산 깊은 층에 있을 게야…`:`${n}… 얕은 층이나 바위 속에서도 나올지 모르지…`];
  if(h>0&&h<q.c)T.push(`${n} 조각이 ${q.c-h}개만 더 있으면 될 텐데… 어디 있으려나.`);if(h>=q.c)T.push(`어라, ${n} 조각이 다 모인 것 같은데… 나한테 가져오면 바로 맞춰 줄 텐데.`);return pickOf(T);}
function musMurmur(M,dt){const c=M.cur;if(!c)return;animChar(c,dt,false);M.mT=(M.mT||1)-dt;const d=Math.hypot(M.pos.x-c.g.position.x,M.pos.y-c.g.position.z);if(d>5.5){M.mT=Math.min(M.mT,.6);}
  else if(M.mT<=0&&!M.work&&$('#holo').hidden){M.mT=8+rnd()*4;if(!M.bub){M.bub=document.createElement('div');M.bub.className='bubble pbox';document.body.appendChild(M.bub);}M.bub.innerHTML=`<b>🐢 느릿 관장</b> <small>(혼잣말)</small><br><i>${musMurmurTxt()}</i>`;M.bubT=4.2;M.bub.hidden=false;}
  c.head.rotation.y=Math.atan2(M.pos.x-c.g.position.x,M.pos.y-c.g.position.z)*.4;
  if(M.bub&&!M.bub.hidden){M.bubT-=dt;const v=c.g.position.clone().setY(4.6).project(M.cam);M.bub.style.left=clamp((v.x+1)/2*innerWidth,108,innerWidth-108)+'px';M.bub.style.top=((1-v.y)/2*innerHeight)+'px';M.bub.style.visibility=$('#holo').hidden?'visible':'hidden';if(M.bubT<=0||curTab!=='room')M.bub.hidden=true;}}
async function musFix(k){const q=FOSSILS.find(x=>x.k===k),key='fp_'+k;if(!q||(S.museum||{})[k]||((S.mat||{})[key]||0)<q.c)return;S.mat[key]-=q.c;S.museum=S.museum||{};S.museum[k]=Date.now();save();popIcon(q.i);sfx('pick');musRoomRefresh(k);renderPanel();
  toast(`🐢 <b>느릿 관장</b><br>허허, ${q.n} 화석이 다 모여서 이제 박물관에서 볼 수 있다네!`,3400);
  await npcSay(MUS_NPC,[`허허, ${q.n} 조각이 다 모였구먼. 어디 보자… 딸깍, 딸깍.`,`됐네! ${q.n} 화석이 다 모여서 이제 박물관에서 볼 수 있어. 전시대에 올려 두었네.`,`<b>${q.n}</b> · ${q.e}<br><small>${q.t}</small>`]);
  if(musN()===FOSSILS.length){await npcSay(MUS_NPC,['이럴 수가… 전시실이 꽉 찼구먼. 지구 46억 년이 이 방 하나에 다 들어왔어.','고맙네, 젊은 친구. 이 늙은이 평생의 꿈을 자네가 이뤄 줬어.']);comm('Sci-Bank 협회','화석 박물관 완성을 축하해요! 지구의 역사를 모두 모았네요.');}}
/* 전시실 화석 모형 (임시 모양 · 디자인은 나중에 교체) */
const FOS_SHAPE={stromato:'mound',ediacara:'disc',trilo:'bug',fern:'leaf',grapto:'leaf',crinoid:'stalk',dunkle:'skull',lepido:'stalk',fusu:'egg',ammo:'shell',dinoft:'foot',archae:'bird',ichthyo:'fish',ptero:'bird',dinoegg:'egg',trike:'horn',trex:'tooth',nummu:'disc',mammoth:'horn',amber:'amber',metaseq:'leaf',megalo:'tooth',smilo:'tooth',homo:'skull'};
function fossilGeo(k){const G=new Geo(),bn='#efe4c8',st='#b8ac98',sh=FOS_SHAPE[k]||'mound';
  if(sh==='mound'){G.add(SPH(.55,12,8),'#a89878',{p:[0,.2,0],s:[1,.6,1]});[.15,.3].forEach(y=>G.add(CYL(.5-y,.55-y,.06,14),'#8a7a5a',{p:[0,.2+y,0]}));}
  else if(sh==='disc'){G.add(CYL(.5,.5,.12,18),st,{p:[0,.1,0]});for(let i=0;i<6;i++)G.add(BOX(.06,.04,.8),bn,{p:[0,.18,0],r:[0,i/6*Math.PI,0]});}
  else if(sh==='bug'){G.add(SPH(.42,12,8),bn,{p:[0,.2,0],s:[.75,.35,1.1]});for(let i=0;i<5;i++)G.add(BOX(.7,.05,.06),'#cfc2a2',{p:[0,.32,-.25+i*.13]});G.add(SPH(.22,10,6),bn,{p:[0,.25,.42],s:[1.4,.5,.8]});}
  else if(sh==='leaf'){G.add(BOX(1,.12,1),st,{p:[0,.06,0]});G.add(BOX(.04,.02,.8),'#5a5040',{p:[0,.13,0]});for(let i=0;i<6;i++)[-1,1].forEach(sd=>G.add(BOX(.32,.02,.07),'#6a6048',{p:[sd*.16,.13,-.3+i*.12],r:[0,sd*.5,0]}));}
  else if(sh==='stalk'){G.add(CYL(.07,.09,1.1,8),bn,{p:[0,.55,0]});G.add(SPH(.25,10,6),bn,{p:[0,1.15,0],s:[1,1.3,1]});for(let i=0;i<5;i++)G.add(CYL(.1,.1,.04,8),'#d8cca8',{p:[0,.15+i*.2,0]});}
  else if(sh==='shell'){for(let i=0;i<14;i++){const a=i*.6,r=.08+i*.028;G.add(SPH(.06+i*.014,8,6),i%2?bn:'#d8c49a',{p:[Math.cos(a)*r,.45+Math.sin(a)*r,0]});}}
  else if(sh==='foot'){G.add(BOX(1.1,.14,1.1),st,{p:[0,.07,0]});[[0,-.05,.22,.3],[-.22,.25,.1,.12],[0,.3,.1,.12],[.22,.25,.1,.12]].forEach(([x,z,w,l])=>G.add(SPH(.5,8,6),'#6a604e',{p:[x,.14,z],s:[w*2,.1,l*2]}));}
  else if(sh==='bird'||sh==='fish'){G.add(BOX(1.2,.1,.8),st,{p:[0,.05,0]});G.add(CYL(.03,.03,.9,6),bn,{p:[0,.13,0],r:[0,0,Math.PI/2]});for(let i=0;i<5;i++)G.add(CYL(.02,.02,.28,4),bn,{p:[-.25+i*.12,.13,0],r:[Math.PI/2,0,0]});G.add(SPH(.12,8,6),bn,{p:[.5,.14,0]});if(sh==='bird')[-1,1].forEach(sd=>G.add(BOX(.5,.02,.16),'#d8cca8',{p:[0,.13,sd*.25],r:[0,sd*.4,0]}));else G.add(CONE(.15,.25,6),bn,{p:[-.55,.13,0],r:[0,0,Math.PI/2]});}
  else if(sh==='egg'){[[-.18,0],[.18,.05],[0,.25]].forEach(([x,z])=>G.add(SPH(.22,12,8),bn,{p:[x,.26,z],s:[1,1.25,1]}));}
  else if(sh==='horn'){G.add(CONE(.16,1,10),bn,{p:[0,.55,0],r:[0,0,-.4]});G.add(CONE(.1,.6,8),'#e0d4b8',{p:[.3,.35,.1],r:[0,0,-.9]});}
  else if(sh==='tooth'){G.add(CONE(.2,.8,10),bn,{p:[0,.42,0]});G.add(CYL(.2,.22,.18,10),'#c8a878',{p:[0,.05,0]});}
  else if(sh==='skull'){G.add(SPH(.38,14,10),bn,{p:[0,.42,0],s:[1,.85,1.15]});[-1,1].forEach(sd=>G.add(SPH(.1,8,6),'#3a3028',{p:[sd*.15,.45,.36],s:[1,1,.4]}));G.add(BOX(.36,.14,.24),bn,{p:[0,.16,.22]});}
  else if(sh==='amber'){G.add(SPH(.36,10,8),'#ffa020',{p:[0,.35,0],s:[1.1,.9,1],j:.05});G.add(BOX(.16,.05,.08),'#3a2010',{p:[0,.36,0]});}
  return G.build();}
const isMus=k=>k==='museum'||/^mus\d$/.test(k||''),hallOf=k=>k==='museum'?0:+k[3],hallKind=h=>h?'mus'+h:'museum';
const HALLS=[{n:'로비',c:0xe8e4f0,b:'#6a5a8a'},{n:'신생대 전시실',e:'신생대',c:0xf0e4d0,b:'#c89a5a'},{n:'중생대 전시실',e:'중생대',c:0xe0ecd8,b:'#5a8a4a'},{n:'고생대 전시실',e:'고생대',c:0xdce6f0,b:'#4a6a9a'},{n:'선캄브리아 시대 전시실',e:'선캄브리아 시대',c:0xe8dcec,b:'#7a5a9a'}];
function signMesh(txt,w,h,bg,fg='#fff'){const c=document.createElement('canvas');c.width=w*48;c.height=h*48;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.strokeStyle='#2a2030';g.lineWidth=6;g.strokeRect(3,3,c.width-6,c.height-6);g.fillStyle=fg;g.font=`bold ${Math.floor(h*48*.42)}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,c.width/2,c.height/2+2);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));}
function sideDoor(scene,sd,label,col){const d=vmesh(new Geo().add(BOX(.4,5.2,3.4),'#7a5a3a',{p:[0,2.6,0]}).add(BOX(.42,4.6,2.6),col,{p:[0,2.3,0]}).add(SPH(.12,8,6),'#ffd84a',{p:[-sd*.25,2.3,.9]}).build());d.position.set(sd*(RW-.25),0,0);scene.add(d);
  const sg=signMesh(label,5,.9,'#2a2a3a');sg.position.set(sd*(RW-.4),5.9,0);sg.rotation.y=-sd*Math.PI/2;scene.add(sg);return [d,sg];}
function museumRoom(scene,R,hall=0){const H=HALLS[hall];R.hall=hall;R.ped=[];
  const bn=signMesh(hall?`${H.n}`:'🦴 화석 박물관 · 로비',10,1.3,H.b);bn.position.set(0,6.4,-RD+.36);scene.add(bn);R.ws.b.push(bn);
  R.ws.r.push(...sideDoor(scene,1,`→ ${HALLS[(hall+1)%5].n}`,'#c8a878'));R.ws.l.push(...sideDoor(scene,-1,hall?`← ${HALLS[hall-1].n}`:'← 선캄브리아에서 돌아오는 길','#a8987a'));{const nx=exitMark(`➡ ${HALLS[(hall+1)%5].n.replace(' 전시실','').replace(' 시대','')}${hall===4?'':' 전시실'}`,'#c8782a',5);nx.position.set(RW-2,0,0);scene.add(nx);}
  if(!hall){const g=signMesh('관람 순서: 신생대 → 중생대 → 고생대 → 선캄브리아',8.4,.8,'#f4ecd8','#3a2a20');g.position.set(0,4.6,-RD+.36);scene.add(g);R.ws.b.push(g);
    const tl=vmesh(new Geo().add(CYL(1.2,1.4,1,16),'#c8c0b0',{p:[0,.5,0]}).add(SPH(1,16,12),'#4a8ad0',{p:[0,2.2,0]}).add(SPH(1.02,16,12),'#5fb847',{p:[0,2.2,0],s:[.6,.9,1.02]}).build());tl.position.set(2,0,-2);scene.add(tl);
    const c=makeCurator();c.g.position.set(-5.5,0,RD-3.4);c.g.rotation.y=Math.PI*.8;scene.add(c.g);R.npcs=[c];R.cur=c;return;}
  const L=FOSSILS.filter(q=>q.e===H.e);L.forEach((q,i)=>{const row=Math.floor(i/4),col=i%4,n=Math.min(4,L.length-row*4),x=(col-(n-1)/2)*3.6,z=-RD+2.2+row*3.2;
    const ped=vmesh(new Geo().add(BOX(1.6,1,1.3),'#e8e0d0',{p:[0,.5,0]}).add(BOX(1.7,.12,1.4),H.b,{p:[0,1.04,0]}).add(BOX(.9,.3,.05),H.b,{p:[0,.55,.66]}).build());ped.position.set(x,0,z);scene.add(ped);R.ped.push({q,x,z,m:ped,f:null});});
  musRoomRefresh();}
function musRoomRefresh(nw){[0,1,2,3,4].forEach(h=>{const R=RMS[hallKind(h)];if(!R||!R.ped)return;R.ped.forEach(p=>{const got=(S.museum||{})[p.q.k];
  if(got&&p.f&&p.f.userData.ph){R.scene.remove(p.f);p.f=null;}
  if(got&&!p.f){p.f=vmesh(fossilGeo(p.q.k));p.f.position.set(p.x,1.1,p.z);p.f.rotation.y=-.3;p.f.scale.setScalar(1.6);R.scene.add(p.f);if(nw===p.q.k)burst(R.scene,p.f.position.clone().setY(2),0xffe8a0,12);}
  else if(!got&&!p.f){p.f=vmesh(new Geo().add(SPH(.25,8,6),'#9a9488',{p:[0,.2,0],s:[1,.6,1]}).build());p.f.position.set(p.x,1.1,p.z);p.f.userData.ph=1;R.scene.add(p.f);}});});}
async function musNext(){if(ACT.busy)return;const nh=(RM.hall+1)%5;ACT.busy=1;cine(true);if(RM.bub)RM.bub.hidden=true;await fadeTo(1,false,350);RM=RMS[hallKind(nh)]||initRoom(hallKind(nh));SC.room=RM;RM.pos.set(-RW+2.4,0);RM.face=Math.PI/2;RM.work=false;RM.goto=null;setTabRaw('room');await fadeTo(0,false,350);cine(false);ACT.busy=0;ACT.k='';renderPanel();
  if(nh&&!(S.tut&&S.tut.hall)){S.tut=S.tut||{};S.tut.hall=1;save();holoTip('시대별 전시실이에요! 오른쪽 문으로 계속 가면 <b>신생대 → 중생대 → 고생대 → 선캄브리아</b>를 지나 다시 로비로 돌아와요.');}}
function makeCurator(){const c=makeChar({an:'turtle',sex:'m',name:'느릿',skin:'#8ab860',mz:'#d8e8b0',fit:'overall',shirt:'#8a6a4a',pants:'#5a4a3a',hat:'none',hatC:'#7a3a2a',eye:'#1e1418'});c.g.scale.setScalar(.95);return c;}
async function museumArrival(m){const P=PL;if(VISIT||S.musNpc)return;ACT.busy=1;cine(true);P.target=null;
  const d0=doorOf(m,7).d,f=m.userData.face.clone().projectOnPlane(d0).normalize(),rt=new THREE.Vector3().crossVectors(f,d0).normalize(),side=rt.dot(P.pos.clone().sub(d0))>0?1:-1;
  const L=d0.clone().addScaledVector(rt,side*5.5/PR).addScaledVector(f,1.5/PR).normalize(),up=L.clone(),gp=up.clone().multiplyScalar(surfR(up)),toMe=P.pos.clone().sub(L).projectOnPlane(up).normalize();
  faceTo(L.clone().sub(P.pos));const pod=makePod();P.scene.add(pod);const face=toMe.lengthSq()>.1?toMe:f;gateBasis(pod,up,face);const fx=(q,c)=>dust(q,up,c,1),fl=pod.userData.fl;
  try{await tween(2600,u=>{const e=1-Math.pow(1-u,3),h=(1-e)*60;pod.position.copy(gp).addScaledVector(up,h);pod.rotateY((1-u)*.12);fl.scale.set(1,.6+(1-u)*.9+rnd()*.3,1);P.camLook=gp.clone().addScaledVector(up,2+Math.min(h*.8,30));if(h<8&&rnd()<.9)ringDust(fx,gp,up,1.2+(8-h)*.5,0xe8e0d0);});
  gateBasis(pod,up,face);pod.position.copy(gp);fl.visible=false;for(let i=0;i<16;i++)ringDust(fx,gp,up,1.5+rnd()*2.5,0xe8e0d0);
  await tween(420,u=>{const k=Math.sin(u*Math.PI);pod.scale.set(1+k*.12,1-k*.16,1+k*.12);});pod.scale.setScalar(1);await wait(250);
  const hg=pod.userData.hinge;await tween(550,u=>hg.rotation.x=-1.9*easeIO(u));
  const c=makeCurator(),spot=up.clone().addScaledVector(face,Math.max(4,L.angleTo(P.pos)*PR)*.3/PR).normalize(),top=gp.clone().addScaledVector(up,2.2);P.scene.add(c.g);c.g.scale.setScalar(.4);gateBasis(c.g,up,face);c.g.position.copy(top);await wait(150);
  const to=spot.clone().multiplyScalar(surfR(spot)-.1);await tween(900,u=>{c.g.position.copy(top).lerp(to,u).addScaledVector(up,Math.sin(u*Math.PI)*1.4);c.g.scale.setScalar(lerp(.4,.95,Math.min(1,u*1.4)));});dust(to,up,0xe8e0d0,3);
  const me=P.me.g.position.clone().sub(c.g.position).projectOnPlane(spot).normalize(),cm=P.cam.position.clone().sub(c.g.position).projectOnPlane(spot).normalize();gateBasis(c.g,spot,me.add(cm.multiplyScalar(1.6)));
  P.camLook=gp.clone().lerp(P.me.g.position,.45).addScaledVector(up,2);
  const o={c,pos:spot,v:{n:'🐢 느릿 관장'}};let wv=true;const wave=(async()=>{let last=performance.now();while(wv){await new Promise(r=>requestAnimationFrame(r));const now=performance.now(),dt=(now-last)/1000;last=now;animChar(c,dt,false);c.armR.rotation.z=-2+Math.sin(now/1000*4)*.3;}})();
  for(const tx of ['에구구, 허리야… 허허, 여기가 그 박물관인가?','이 늙은이가 오늘부터 이 박물관 관장일세. 느릿이라고 부르게.','화석 조각을 종류별로 모아 오면 내가 하나하나 맞춰 전시해 주지.',...(S.planetName?[]:['그나저나 이 별, 아직 이름이 없다고? 허허… 내 할아버지 이야기 속 그 별이 맞다면, 옛 이름은 <b>아르케</b>일세.'])]){say(o,tx);await wait(2600);}
  wv=false;await wave;c.armR.rotation.z=0;if(bubbleEl){bubbleEl.remove();bubbleEl=null;bubbleOn=null;}
  const door=doorOf(m,2.2).d;{const a=spot.clone();let last=performance.now();await tween(2600,u=>{const now=performance.now(),dt=(now-last)/1000;last=now;const q=a.clone().lerp(door,u).normalize();c.g.position.copy(q).multiplyScalar(surfR(q)-.1);gateBasis(c.g,q,door.clone().sub(q).projectOnPlane(q));animChar(c,dt,true,5);if(u>.85)c.g.scale.setScalar(Math.max(.01,(1-u)*6));});}
  P.scene.remove(c.g);await tween(450,u=>hg.rotation.x=-1.9*(1-easeIO(u)));fl.visible=true;P.camLook=gp.clone().addScaledVector(up,3);
  await tween(1800,u=>{const h=Math.pow(u,2.2)*70;pod.position.copy(gp).addScaledVector(up,h);pod.rotateY(u*.12);fl.scale.set(1,1+u+rnd()*.3,1);if(u<.3&&rnd()<.8)ringDust(fx,gp,up,1.5+u*8,0xe8e0d0);P.camLook=gp.clone().addScaledVector(up,3+Math.min(h*.6,20));});}
  finally{P.scene.remove(pod);P.camLook=null;cine(false);ACT.busy=0;ACT.k='';const nw=!S.musNpc&&!S.planetName;S.musNpc=1;save();renderPanel();if(nw){storyLog&&storyLog('🪐 관장: 이 별의 옛 이름은 아르케');setTimeout(()=>toast('🪐 이 별의 옛 이름은 <b>아르케</b>예요',3000),400);}}
  holoTip('박물관에 <b>느릿 관장</b>님이 들어왔어요! 🚪 들어가서 💬 말을 걸고, 종류별로 모은 화석 조각을 건네 보세요.');}
function musDisplay(){const m=PL.bld&&PL.bld.museum;if(!m)return;if(m.userData.disp){m.remove(m.userData.disp);m.userData.disp=null;}return;if(m.userData.disp)m.remove(m.userData.disp);const g=new THREE.Group();const got=FOSSILS.filter(q=>(S.museum||{})[q.k]);
  got.forEach((q,i)=>{const x=(i%6-2.5)*2.2,z=6.2+Math.floor(i/6)*2.2,G=new Geo();G.add(BOX(1.4,.8,1.4),'#c8c0b0',{p:[0,.4,0]});G.add(BOX(.9,.5,.9),'#f0e6cc',{p:[0,1.1,0],r:[0,i,0],j:.06});G.add(SPH(.3,8,6),'#e8dcc0',{p:[.2,1.5,0]});const d=vmesh(G.build());d.position.set(x,0,z);g.add(d);});m.add(g);m.userData.disp=g;}
/* ═════ 3. 밤하늘 관측: 망원경 → 별 도감 ═════ */
const STARS=[{k:'dipper',n:'북두칠성',s:'all',t:'국자 모양 일곱 별이에요. 국자 끝 두 별을 이으면 북극성을 찾을 수 있어요.'},{k:'cassio',n:'카시오페이아자리',s:'all',t:'W 모양 별자리예요. 북두칠성 반대편에서 북극성을 찾게 도와줘요.'},
 {k:'polaris',n:'북극성',s:'all',t:'거의 움직이지 않는 별이라 옛날부터 북쪽을 알려 줬어요.'},{k:'orion',n:'오리온자리',s:'winter',t:'겨울 밤하늘의 사냥꾼이에요. 붉은 베텔게우스와 푸른 리겔이 있어요.'},
 {k:'gemini',n:'쌍둥이자리',s:'winter',t:'나란히 빛나는 두 별 카스토르와 폴룩스가 쌍둥이의 머리예요.'},{k:'leo',n:'사자자리',s:'spring',t:'봄 밤하늘의 사자예요. 물음표를 거꾸로 한 모양이 사자 머리예요.'},
 {k:'virgo',n:'처녀자리',s:'spring',t:'봄에 보이는 큰 별자리예요. 가장 밝은 별은 스피카예요.'},{k:'cygnus',n:'백조자리',s:'summer',t:'여름 은하수 위를 나는 백조예요. 꼬리 별 데네브가 여름철 대삼각형을 이뤄요.'},
 {k:'lyra',n:'거문고자리 (직녀성)',s:'summer',t:'밝은 직녀성이 있어요. 은하수 건너 견우성과 마주 보고 있어요.'},{k:'scorpius',n:'전갈자리',s:'summer',t:'S자 모양 여름 별자리예요. 심장 자리에 붉은 별 안타레스가 있어요.'},
 {k:'pegasus',n:'페가수스자리',s:'autumn',t:'가을 밤하늘의 커다란 사각형이 날개 달린 말의 몸통이에요.'},{k:'andro',n:'안드로메다은하',s:'autumn',t:'맨눈으로 볼 수 있는 가장 먼 천체 가운데 하나예요. 우리 은하 밖의 은하예요.'},
 {k:'arche',n:'아르케 군도',s:'all',lv:7,t:'우리 행성을 둘러싼 아홉 개의 작은 별이 둥글게 빛나요. 가운데가 바로 우리예요.'},{k:'tenth',n:'열 번째 신호',s:'all',end:1,t:'군도 바깥 아주 먼 곳에서 쿵, 쿵 박자에 맞춰 깜빡이는 빛이 있어요.'}];
const seasonNow=()=>{if(window.__SEASON)return window.__SEASON;const m=zoneNow().month;return m<=2||m===12?'winter':m<=5?'spring':m<=8?'summer':'autumn';};
const SEASON_N={winter:'겨울',spring:'봄',summer:'여름',autumn:'가을'};
const starOk=q=>(q.s==='all'||q.s===seasonNow())&&(!q.lv||((S.ship||{}).lv||0)>=q.lv)&&(!q.end||ST().end);
async function observe(){const h=hourNow();if(!(h<5||h>=19)){toast('🔭 별은 밤(저녁 7시~새벽 5시)에 보여요',2000);return;}S.stars=S.stars||{};const slot=envSlot();
  if(S.starSlot===slot){toast('🔭 오늘 밤은 다 관측했어요. 다음 밤에 또 봐요',2000);return;}S.starSlot=slot;
  const L=STARS.filter(q=>starOk(q)&&!S.stars[q.k]),n=ENV.wx&&ENV.wx.meteor?2:1,got=[];for(let i=0;i<n&&L.length;i++)got.push(L.splice(Math.floor(rnd()*L.length),1)[0]);save();
  if(!got.length){await npcSay('🔭 망원경',[`이번 ${SEASON_N[seasonNow()]} 밤하늘에서 찾을 수 있는 건 다 찾았어요! 계절이 바뀌면 다른 별자리가 떠요.`]);return;}
  for(const q of got){S.stars[q.k]=Date.now();save();sfx('pick');await npcSay(`🔭 새로 찾았어요: ${q.n}`,[q.t]);}renderPanel();}
/* ═════ 4. 원소 불꽃놀이 (작업대에서 만들기) ═════ */
const FWC={Li:['빨강','#ff3a4a'],Sr:['진홍','#ff2a6a'],Ca:['주황','#ff8a2a'],Na:['노랑','#ffd23a'],Cu:['청록','#3ae0b0'],K:['보라','#b07aff']};
const FW_COST=e=>({[e]:1,C:1,S:1});
function fwMake(e){const c=FW_COST(e);if(!Object.entries(c).every(([k,n])=>(S.el[k]||0)>=n)){toast(`🎆 ${e} 1 + C 1 + S 1이 필요해요`,1800);return;}Object.entries(c).forEach(([k,n])=>S.el[k]-=n);S.fw=S.fw||{};S.fw[e]=(S.fw[e]||0)+3;save();popIcon('🎆');toast(`🎆 ${FWC[e][0]} 폭죽 3개를 만들었어요`,1800);renderPanel();}
function fwLaunch(e){const me=VISIT?VISIT.me:S;if(!((me.fw||{})[e]>0)||!PL.scene)return;me.fw[e]--;if(!VISIT){cntAdd('fw');save();}const P=PL,up=P.pos.clone().normalize(),base=up.clone().multiplyScalar(surfR(up)+1).addScaledVector(P.fwd,7),col=new THREE.Color(FWC[e][1]);const FH=14;P.camLook=base.clone().addScaledVector(up,FH*.6);
  const rk=new THREE.Mesh(new THREE.SphereGeometry(.25,6,4),new THREE.MeshBasicMaterial({color:0xfff4d0}));P.scene.add(rk);tone(300,.5,.03,'sawtooth');
  tween(900,u=>{rk.position.copy(base).addScaledVector(up,u*FH);}).then(()=>{P.scene.remove(rk);const at=base.clone().addScaledVector(up,FH),ps=[];tone(80,.6,.08,'triangle');vib(30);
    for(let i=0;i<46;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.4,5,4),new THREE.MeshBasicMaterial({color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));const v=new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(6+rnd()*3);m.position.copy(at);P.scene.add(m);ps.push({m,v});}
    tween(1600,u=>{ps.forEach(o=>{o.m.position.copy(at).addScaledVector(o.v,Math.sqrt(u)).addScaledVector(up,-u*u*4);o.m.material.opacity=1-u;});}).then(()=>{ps.forEach(o=>{P.scene.remove(o.m);o.m.material.dispose();});P.camLook=null;});});
  renderPanel();}
const fwRow=()=>{const me=VISIT?VISIT.me:S,L=Object.keys(FWC).filter(e=>(me.fw||{})[e]>0);return L.length?`<div class="row" style="margin:6px 0;flex-wrap:wrap"><small>🎆 폭죽</small>${L.map(e=>`<button class="pbtn mini" data-a="fw" data-k="${e}" style="border-color:${FWC[e][1]}">${FWC[e][0]} ×${me.fw[e]}</button>`).join('')}</div>`:'';};
/* ═════ 5. 주민 생일과 파티 ═════ */
const bdayOf=v=>{const h=hash((v.idx||0)+7,(v.sp||'x').charCodeAt(0),v.sp?v.sp.length:3);const m=1+Math.floor(h*12),d=1+Math.floor(hash(v.idx||0,55,(v.sp||'x').charCodeAt(1)||1)*28);return [m,d];};
const isBday=v=>{const z=zoneNow(),[m,d]=bdayOf(v);return z.month===m&&z.day===d;};
const PARTY_L=['오늘 날씨 진짜 좋다!','어제 별똥별 봤어?','다음에 같이 낚시 가자','이 행성 점점 예뻐지는 것 같아','나 요즘 새 레시피 배우는 중이야','우리 마을 최고야!','배고프다… 수프 먹고 싶어','광산 깊은 곳엔 뭐가 있을까?'];
async function party(){const P=PL,L=P.vill.filter(o=>o.v.sp);if(L.length<3||ACT.busy||cineOn)return;const bd=L.find(o=>isBday(o.v));S.party=kday();save();ACT.busy=1;P.target=null;
  const up=P.pos.clone().normalize(),c0=up.clone().addScaledVector(P.fwd,5/PR).normalize(),G=L.slice(0,6);toast(bd?`🎂 오늘은 <b>${esc(bd.v.n)}</b>의 생일! 주민들이 모였어요`:'🎉 주민들이 모여 수다를 떨어요',2600);
  const ax=new THREE.Vector3().crossVectors(c0,P.fwd).normalize();
  await Promise.all(G.map((o,i)=>{o.hold=1;const a=o.pos.clone(),b=c0.clone().addScaledVector(P.fwd.clone().applyAxisAngle(c0,i/G.length*6.28),2.6/PR).normalize();return tween(1600,u=>{o.pos.copy(a).lerp(b,u).normalize();o.fwd.copy(b.clone().sub(a)).projectOnPlane(o.pos).normalize();animChar(o.c,.016,true,7);orientChar(o.c,o.pos,o.fwd);});}));
  G.forEach(o=>{o.fwd.copy(c0.clone().sub(o.pos)).projectOnPlane(o.pos).normalize();orientChar(o.c,o.pos,o.fwd);});
  const lines=bd?G.map(o=>o===bd?'다들 고마워! 최고의 생일이야 🎂':'생일 축하해! 🎉'):G.map(()=>pickOf(PARTY_L));
  for(let i=0;i<G.length;i++){say(G[i],lines[i]);await wait(1900);}if(bubbleEl){bubbleEl.remove();bubbleEl=null;bubbleOn=null;}G.forEach(o=>{o.hold=0;o.t=0;});ACT.busy=0;}
/* ═════ 6. 실제 계절 행사 ═════ */
const SEASON_M={winter:{k:'snowflake',n:'눈 결정',i:'❄️'},spring:{k:'petal',n:'벚꽃잎',i:'🌸'},summer:{k:'shell',n:'조개껍데기',i:'🐚'},autumn:{k:'maple',n:'단풍잎',i:'🍁'}};
const SEASON_F=[{id:'snowman',n:'눈사람',c:{snowflake:5},s:'winter'},{id:'sakuraPot',n:'벚꽃 화분',c:{petal:5},s:'spring'},{id:'sandcastle',n:'모래성',c:{shell:5},s:'summer'},{id:'scarecrow',n:'단풍 허수아비',c:{maple:5},s:'autumn'}];
const CHOP_S={spring:['bud','petal','seed'],summer:['sap','cicada','leafG'],autumn:['acorn','maple','pinecone'],winter:['icicle','twig','snowflake']};
function chopSeason(up,dist){if(rnd()>.35)return;const k=pickOf(CHOP_S[seasonNow()]);if(k==='seed'){const f=pickOf(FLS.slice(1));S.items[f.t]=(S.items[f.t]||0)+1;save();setTimeout(()=>toast(`🌱 ${f.i} <b>${f.n} 씨앗</b>을 주웠어요!<br><small>꾸미기에서 심을 수 있어요</small>`,2400),500);return;}
  const it=Object.values(SEASON_M).find(q=>q.k===k)||EX(k);setTimeout(()=>dropItem(it,up,dist),450);}
function seasonDrop(up,dist){if(rnd()<.12)setTimeout(()=>dropItem(SEASON_M[seasonNow()],up,dist),450);}
/* ═════ 7. 행성 별점 · 이달의 행성 ═════ */
async function rateVisit(n){if(!VISIT)return;const r=await NET.call('pg_rate',{lid:VISIT.lid,n});toast(r?`⭐ ${esc(VISIT.pub.planet)}에 별 ${n}개를 줬어요`:'⭐ 별점은 친구 행성마다 하루 한 번이에요',2000);renderPanel();}
/* ═════ 8. 사진 찍기 ═════ */
const PHOTO={on:false,st:'⭐',req:0};const STICK=['⭐','💖','🌸','✨','🐾','🎉','🌙','🪐','😺','🍀'];
function photoOpen(){if(cineOn||ACT.busy)return;PHOTO.on=true;document.body.classList.add('photo');const B=$('#photoUI');B.hidden=false;$('#stickL').innerHTML='';
  B.querySelector('.pst').innerHTML=STICK.map(s=>`<button data-st="${s}" class="${s===PHOTO.st?'on':''}">${s}</button>`).join('');}
function photoClose(){PHOTO.on=false;document.body.classList.remove('photo');$('#photoUI').hidden=true;$('#stickL').innerHTML='';$('#photoRes').hidden=true;}
function photoShot(dataURL){const W=480,H=Math.round(W*innerHeight/innerWidth),cv=document.createElement('canvas');cv.width=W;cv.height=H+44;const x=cv.getContext('2d');const im=new Image();im.onload=()=>{x.fillStyle='#fff8e8';x.fillRect(0,0,W,H+44);x.drawImage(im,0,0,W,H);
    $('#stickL').querySelectorAll('i').forEach(s=>{x.font=`${Math.round(34*W/innerWidth)}px serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(s.textContent,parseFloat(s.style.left)*W/innerWidth,parseFloat(s.style.top)*H/innerHeight);});
    x.fillStyle='#2a2140';x.font='16px sans-serif';x.textAlign='left';x.fillText(`🪐 ${pName()} · ${kday()}`,12,H+28);const url=cv.toDataURL('image/jpeg',.82);PHOTO.url=url;
    const sm=document.createElement('canvas');sm.width=240;sm.height=Math.round(240*(H+44)/W);sm.getContext('2d').drawImage(cv,0,0,sm.width,sm.height);PHOTO.small=sm.toDataURL('image/jpeg',.7);
    const R2=$('#photoRes');R2.hidden=false;R2.querySelector('img').src=url;sfx('pick');};im.src=dataURL;}
async function photoPost(){if(!PHOTO.small)return;await NET.call('pg_post',{tx:`📷 ${pName()||'우리 행성'}에서 찍은 사진`,img:PHOTO.small});if(!VISIT)cntAdd('photo');toast('📷 게시판에 올렸어요',1600);photoClose();}
/* ═════ 9. 우주선 꾸미기 ═════ */
const SHIP_COL=['#f4f6fa','#ffd84a','#8fd3ff','#ffb0c8','#a8e6a0','#c8a8ff','#5a6a8a','#ff8a3d'],SHIP_ACC=['#e5483d','#3a7ae0','#2a9a5a','#8a4ae0','#ff7ab0','#2a2a3a','#ffb030','#f4f6fa'],SHIP_FLAG=['','🚩','⭐','🌙','🌸','🐾','🪐','💎'];
const shipLook=SS=>Object.assign({hull:0,acc:0,flag:0},(SS||S).shipLook||{});
function shipGeo(L){const base=model('ship');L=L||shipLook();if(!L.hull&&!L.acc&&!L.flag)return base.clone();const g=base.clone(),c=g.attributes.color,a=new THREE.Color(),H1=new THREE.Color('#f4f6fa'),H2=new THREE.Color('#d8dee8'),A1=new THREE.Color('#e5483d'),nh=new THREE.Color(SHIP_COL[L.hull]),nh2=nh.clone().multiplyScalar(.88),na=new THREE.Color(SHIP_ACC[L.acc]);
  const d=(p,q)=>Math.abs(p.r-q.r)+Math.abs(p.g-q.g)+Math.abs(p.b-q.b);if(c)for(let i=0;i<c.count;i++){a.fromBufferAttribute(c,i);const lin=a.clone();let t=null;if(d(a,H1.clone().convertSRGBToLinear())<.12||d(a,H1)<.12)t=nh;else if(d(a,H2.clone().convertSRGBToLinear())<.12||d(a,H2)<.12)t=nh2;else if(d(a,A1.clone().convertSRGBToLinear())<.15||d(a,A1)<.15)t=na;
    if(t){const lin2=d(a,H1)<.12||d(a,H2)<.12||d(a,A1)<.15?t:t.clone().convertSRGBToLinear();c.setXYZ(i,lin2.r,lin2.g,lin2.b);}}if(c)c.needsUpdate=true;return g;}
function flagMesh(i){const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d');x.fillStyle='#fff8e8';x.fillRect(0,0,64,64);x.font='46px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(SHIP_FLAG[i],32,36);
  const g=new THREE.Group(),pole=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,2.2,6),toonMat({color:0x9aa2ac}));pole.position.set(0,4.6,-3.4);g.add(pole);const fl=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.8),new THREE.MeshBasicMaterial({map:tex(cv),side:THREE.DoubleSide}));fl.position.set(0,5.25,-2.85);fl.rotation.y=Math.PI/2;g.add(fl);return g;}
function dressShip(m,SS){if(!m)return;const L=shipLook(SS);m.traverse(o=>{if(o.isMesh&&o.geometry===m.geometry){}});if(m.geometry){const ng=shipGeo(L);m.geometry=ng;}if(m.userData.flag){m.remove(m.userData.flag);m.userData.flag=null;}if(L.flag){m.userData.flag=flagMesh(L.flag);m.add(m.userData.flag);}}
function shipDeco(k,i){S.shipLook=shipLook();S.shipLook[k]=+i;save();dressShip(PL.ship);renderTerm();}
const shipDecoHTML=()=>{const L=shipLook(),sw=(k,arr)=>arr.map((c,i)=>`<button class="tb sw ${L[k]===i?'on':''}" data-ta="sdeco" data-k="${k}" data-i="${i}" style="${k==='flag'?'':`background:${c};`}min-width:26px">${k==='flag'?(c||'✕'):'&nbsp;'}</button>`).join('');
  return `<div class="qc"><b>🎨 우주선 꾸미기</b><br><small>몸체</small><div class="row wrap">${sw('hull',SHIP_COL)}</div><small>날개·코</small><div class="row wrap">${sw('acc',SHIP_ACC)}</div><small>깃발</small><div class="row wrap">${sw('flag',SHIP_FLAG)}</div></div>`;};
/* ── 퀘스트 ── 메인(스토리) + 일일 */
const MAINQ=[
 {t:'불시착',d:'단말기(📱)를 열어 보세요',ev:'term',n:1,rw:{coins:10},say:'잘했어요! 단말기에서는 퀘스트, 우주선 상태, 제가 했던 말을 다시 볼 수 있어요.'},
 {t:'부서진 우주선',d:'행성에 있는 우주선을 눌러 상태 확인하기',ev:'ship',n:1,rw:{el:{C:3}},say:'엔진 쪽 부품이 망가졌네요. 재료를 모아서 하나씩 고쳐 봐요.'},
 {t:'돌 모으기',d:'바위를 채광해서 돌 8개 줍기',ev:'stone',n:8,rw:{coins:10},say:'돌이 모였어요! 이걸로 광산 입구를 지을 수 있어요. 아래 칸의 🏗 버튼을 눌러 봐요.'},
 {t:'광산 입구 짓기',d:'돌 8개로 광산 입구 짓기',ev:'gate',n:1,rw:{coins:15},say:'광산 입구가 생겼어요! 가까이 가서 🚪 버튼을 누르면 들어갈 수 있어요.'},
 {t:'첫 재료 모으기',d:'광산 안에서 원소 10개 캐기',ev:'mine',n:10,rw:{el:{Si:2}},say:'좋아요! 이 재료면 연료관을 고칠 수 있어요.'},
 {t:'우주선 수리 1단계',d:'단말기 › 우주선에서 1단계 고치기',ev:'repair',lv:1,rw:{coins:20},say:'연료관이 고쳐졌어요! 우주선이 조금 일어섰죠?'},
 {t:'실험실 짓기',d:'돌 10개 + 광석 6개로 실험실 짓기',ev:'lab',n:1,rw:{coins:20},say:'실험실이 생겼어요! 안에 들어가서 작업책상 앞에서 ⚗ 버튼을 눌러 봐요.'},
 {t:'실험실 사용법',d:'실험실 작업책상에서 물질이나 아이템 1개 만들기',ev:'make',n:1,rw:{el:{H:3,O:3}},say:'원소를 조합하면 이렇게 물건이 돼요.'},
 {t:'행성 가꾸기',d:'꾸미기로 물건 2개 놓기',ev:'place',n:2,rw:{coins:20},say:'행성이 조금 더 살 만해졌어요!'},
 {t:'우주선 수리 2단계',d:'선체 판 고치기',ev:'repair',lv:2,rw:{el:{Fe:2}},say:'선체에 난 구멍이 막혔어요.'},
 {t:'탐험 준비',d:'꾸미기로 행성 Lv.3 만들기 (바다와 탐험이 열려요)',ev:'plv',lv:3,rw:{coins:20},say:'행성 Lv.3! 바다가 생기고 워프게이트도 생겼어요. 단말기 🚀 우주선에서 <b>🧭 탐험 떠나기</b>를 눌러 이웃 행성에 가 봐요.'},
 {t:'사냥터 조사',d:'탐험에서 괴물 5마리 잡기',ev:'kill',n:5,rw:{el:{Cu:1}},say:'괴물에게서도 원소가 나와요. 구리도 얻을 수 있어요!'},
 {t:'우주선 수리 3단계',d:'배선 고치기',ev:'repair',lv:3,rw:{coins:30},say:'불이 들어왔어요! 어… 그 신호가 또 잡혀요. 이번엔 발밑에서요.'},
 {t:'이웃과 인사',d:'이웃 행성 주민에게 말 걸기',ev:'friend',n:1,rw:{el:{N:2}},say:'이 행성에도 친구가 생겼네요.'},
 {t:'우주선 수리 4단계',d:'착륙 다리 고치기',ev:'repair',lv:4,rw:{coins:30},say:'이제 똑바로 설 수 있겠어요.'},
 {t:'깊이 파 보기',d:'원소 30개 캐기',ev:'mine',n:30,rw:{el:{Fe:3}},say:'깊은 곳일수록 귀한 원소가 있어요.'},
 {t:'우주선 수리 5단계',d:'엔진 노즐 고치기',ev:'repair',lv:5,rw:{coins:40},say:'엔진 소리가 나요! 반이나 고쳤어요.'},
 {t:'사냥 실력',d:'괴물 15마리 잡기',ev:'kill',n:15,rw:{el:{Ca:2}},say:'멋져요!'},
 {t:'우주선 수리 6단계',d:'산소 장치 고치기',ev:'repair',lv:6,rw:{coins:40},say:'이제 우주에서도 숨을 쉴 수 있어요.'},
 {t:'발명가',d:'물건 3개 만들기',ev:'make',n:3,rw:{el:{Si:4}},say:'실험실 실력이 늘었어요.'},
 {t:'우주선 수리 7단계',d:'항법 컴퓨터 고치기',ev:'repair',lv:7,rw:{coins:50},say:'군도 지도가 떴어요. 행성 아홉 개가 둥글게… 그런데 가운데가 바로 우리 행성이에요.'},
 {t:'행성 디자이너',d:'물건 5개 놓기',ev:'place',n:5,rw:{el:{Au:1}},say:'반짝이는 금을 선물로 드릴게요.'},
 {t:'우주선 수리 8단계',d:'추진기 고치기',ev:'repair',lv:8,rw:{coins:50},say:'추진기가 힘차게 돌아요.'},
 {t:'사냥 대장',d:'괴물 30마리 잡기',ev:'kill',n:30,rw:{el:{Au:1}},say:'이 정도면 우주 어디든 갈 수 있겠어요.'},
 {t:'우주선 수리 9단계',d:'방어막 고치기',ev:'repair',lv:9,rw:{coins:60},say:'방어막이 켜졌어요. 이제 마지막 하나!'},
 {t:'광부의 길',d:'원소 80개 캐기',ev:'mine',n:80,rw:{el:{Au:2}},say:'워프 코어에 쓸 금이 모였어요.'},
 {t:'우주선 완전 수리',d:'워프 코어 고치기 (Lv.10)',ev:'repair',lv:10,rw:{coins:100},say:'이제 우주 어디든 갈 수 있어요. 그래도… 우리 여기 있을 거죠?'}];
const DAILY_POOL=[{t:'원소 20개 캐기',ev:'mine',n:20,rw:{coins:15}},{t:'괴물 8마리 잡기',ev:'kill',n:8,rw:{coins:15}},{t:'물건 1개 만들기',ev:'make',n:1,rw:{coins:10}},{t:'물건 1개 놓기',ev:'place',n:1,rw:{coins:10}},{t:'주민에게 인사하기',ev:'friend',n:1,rw:{coins:10}},{t:'원소 40개 캐기',ev:'mine',n:40,rw:{coins:25}}];
const kday=()=>{const d=new Date(Date.now()+9*36e5);return d.toISOString().slice(0,10);};
function qInit(){S.mq=S.mq||{i:0,c:0};if(!S.mqv){if(S.mq.i>=10)S.mq.i++;S.mqv=1;}S.ship=S.ship||{lv:0};const day=kday();if(!S.dq||S.dq.day!==day){const p=[...DAILY_POOL.keys()].sort((a,b)=>hash(a,day.length+parseInt(day.replace(/-/g,'')),3)-hash(b,day.length+parseInt(day.replace(/-/g,'')),3)).slice(0,3);S.dq={day,l:p.map(k=>({k,c:0,got:0}))};save();}}
const mqCur=()=>MAINQ[S.mq.i];
function mqProg(q){
  const goal=mqGoal(q);
  if(q.ev==='plv')return Math.min(planetLv(),goal);
  if(q.ev==='repair')return Math.min(S.ship.lv,goal);
  if(q.ev==='stone'&&S.mineGate)return goal;
  if(q.ev==='gate'&&S.mineGate)return goal;
  if(q.ev==='lab'&&S.labB)return goal;
  return Math.min(S.mq.c,goal);
}
const mqGoal=q=>q.ev==='repair'||q.ev==='plv'?q.lv:q.n;
function qEv(ev,n=1){
  qInit();
  const q=mqCur();
  let changed=false;
  if(q&&q.ev===ev){
    const goal=mqGoal(q);
    if(ev==='repair'||ev==='plv'){
      changed=true;
      if(mqProg(q)>=goal)toast(`📋 퀘스트 완료: <b>${q.t}</b>`,2000);
    }else{
      const before=S.mq.c;
      if(before<goal)S.mq.c=Math.min(goal,before+n);
      changed=S.mq.c!==before||ev==='gate'||ev==='lab';
      if(before<goal&&mqProg(q)>=goal&&changed){
        toast(`📋 퀘스트 완료: <b>${q.t}</b><br><small>단말기에서 보상을 받아요</small>`,2400);
      }
    }
  }
  for(const entry of S.dq.l){
    const daily=DAILY_POOL[entry.k];
    if(daily.ev!==ev||entry.got||entry.c>=daily.n)continue;
    const before=entry.c;
    entry.c=Math.min(daily.n,before+n);
    changed=changed||entry.c!==before;
  }
  if(!changed)return;
  save();
  updQuestBadge();
  if(termApp==='quest'&&!$('#term').hidden)renderTerm();
}
function giveRw(rw){if(rw.coins)S.coins+=rw.coins;if(rw.el)Object.entries(rw.el).forEach(([k,n])=>addEl(k,n));updHud();/* PIXELFX-PC: 빛 깜빡임 줄이기 설정이면 햇살 생략 */if(!(S.cfg&&S.cfg.noflash))window.__pcfx&&__pcfx.reward();}
const rwText=rw=>[rw.coins?`🪙${rw.coins}`:'',...Object.entries(rw.el||{}).map(([k,n])=>`${k}×${n}`)].filter(Boolean).join(' · ');
async function claimMain(){const q=mqCur();if(!q||mqProg(q)<mqGoal(q))return;giveRw(q.rw);S.mq.i++;S.mq.c=0;save();renderTerm();updQuestBadge();closeTerm();
  const nx=mqCur();await holoSay(q.say+(nx?`<br><br>다음 할 일: <b>${nx.t}</b> — ${nx.d}`:''),['알겠어요']);holoHide();}
function claimDaily(i){const o=S.dq.l[i],d=DAILY_POOL[o.k];if(o.got||o.c<d.n)return;o.got=1;giveRw(d.rw);save();renderTerm();updQuestBadge();}
function questReady(){qInit();const q=mqCur();return (q&&mqProg(q)>=mqGoal(q))||S.dq.l.some(o=>!o.got&&o.c>=DAILY_POOL[o.k].n);}
function updQuestBadge(){const b=$('#termB');if(!b)return;let i=b.querySelector('i');const on=S.onb==='done'&&(questReady()||NETUN>0);if(on&&!i){i=document.createElement('i');b.appendChild(i);}if(!on&&i)i.remove();}

/* ═════ 추가 기능 2: 출석 · 업적/칭호 · 가상 실험실 · 꽃 교배 · 주민 연속 부탁 ═════ */
var CNT=k=>{S.cnt=S.cnt||{};return S.cnt[k]||0;};var cntAdd=(k,n=1)=>{S.cnt=S.cnt||{};S.cnt[k]=(S.cnt[k]||0)+n;save();};
const kdayAdd=(d,n)=>{const t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);};

/* ── 9. 출석 보상 ── */
const ATT_RW=[{coins:30,t:'🪙30'},{el:3,t:'원소 3개'},{coins:50,t:'🪙50'},{mat:{stone:5,log:5},t:'돌·통나무 5개씩'},{el:5,t:'원소 5개'},{coins:80,t:'🪙80'},{book:1,t:'📜 레시피북'}];
function attPend(){const A=S.att;return !A||A.d!==kday();}
async function attendance(){if(!attPend()||ACT.busy||cineOn)return;const A=S.att=S.att||{d:'',s:0,tot:0},d=kday();
  A.s=A.d===kdayAdd(d,-1)?A.s%7+1:1;A.d=d;A.tot=(A.tot||0)+1;const rw=ATT_RW[A.s-1];save();
  if(rw.coins)S.coins+=rw.coins;if(rw.el)for(let i=0;i<rw.el;i++)addEl(pickOf(['H','C','N','O','Na','Fe','Cu','Si','S','Ca']),1);if(rw.mat)Object.entries(rw.mat).forEach(([k,n])=>addMat(k,n));updHud();
  const row=ATT_RW.map((r,i)=>`<span class="stamp ${i<A.s?'on':''}">${i<A.s?'✅':i+1}</span>`).join('');
  ACT.busy=1;try{await npcSay('📡 Sci-Bank 협회 출석부',[`오늘도 접속했네요, 견습생! <b>연속 ${A.s}일째</b> · 누적 ${A.tot}일<div class="stamps">${row}</div>오늘 보상: <b>${rw.t}</b>${A.s===7?'<br>7일 연속 개근 축하해요!':''}`]);}finally{ACT.busy=0;}
  if(rw.book)setTimeout(()=>gotBook(bookPick('att')),300);}

/* ── 2. 업적 · 칭호 ── */
const ACH=[
 {k:'att7',n:'성실한 견습생',d:'7일 연속 출석',f:()=>(S.att||{}).s>=7},
 {k:'att30',n:'개근상',d:'누적 출석 30일',f:()=>((S.att||{}).tot||0)>=30},
 {k:'quiz30',n:'꼬마 박사',d:'과학 퀴즈 30문제 맞히기',f:()=>CNT('quiz')>=30},
 {k:'exp',n:'실험 조수',d:'가상 실험 4종 성공',f:()=>Object.keys(S.exp||{}).filter(k=>S.exp[k].ok).length>=4},
 {k:'expAll',n:'실험실 주인',d:'가상 실험 전부 성공',f:()=>EXPS.every(q=>(S.exp||{})[q.k]&&S.exp[q.k].ok)},
 {k:'fos12',n:'화석 사냥꾼',d:'화석 12종 복원',f:()=>musN()>=12},
 {k:'fosAll',n:'고생물학자',d:'화석 전부 복원',f:()=>musN()>=FOSSILS.length},
 {k:'star10',n:'별지기',d:'별 10개 관측',f:()=>Object.keys(S.stars||{}).length>=10},
 {k:'fw10',n:'불꽃 장인',d:'불꽃놀이 10번 쏘기',f:()=>CNT('fw')>=10},
 {k:'flw3',n:'꽃 가꾸미',d:'꽃 색 3종 피우기',f:()=>Object.keys(S.fcol||{}).length>=3},
 {k:'flwAll',n:'꽃 유전학자',d:'꽃 색 6종 모두 피우기',f:()=>Object.keys(S.fcol||{}).length>=FCOL.length},
 {k:'cq1',n:'좋은 이웃',d:'주민 한 명의 부탁 이야기 끝내기',f:()=>CNT('cq')>=1},
 {k:'cq5',n:'마을 지킴이',d:'주민 5명의 부탁 이야기 끝내기',f:()=>CNT('cq')>=5},
 {k:'met10',n:'여행하는 친구',d:'군도 주민 10명 만나기',f:()=>everN()>=10},
 {k:'photo',n:'행성 사진가',d:'게시판에 사진 올리기',f:()=>CNT('photo')>=1},
 {k:'ship',n:'우주 비행사',d:'우주선 수리 Lv.10',f:()=>(S.ship||{}).lv>=10},
 {k:'arche',n:'아르케의 길잡이',d:'이야기 끝까지 보기',f:()=>!!ST().end},
 {k:'green',n:'초록 행성 주인',d:'행성 Lv.5 만들기',f:()=>planetLv()>=5}];
const achN=()=>Object.keys(S.ach||{}).length;
function achTick(){S.ach=S.ach||{};let nw=null;ACH.forEach(a=>{if(!S.ach[a.k]&&a.f()){S.ach[a.k]=kday();nw=a;}});if(nw){save();sfx('pick');if(S.cfg.achN!==false)toast(`🏆 <b>업적 달성!</b> ${nw.d}<br><small>칭호 「${nw.n}」을 얻었어요 · 단말기 🏆에서 달 수 있어요</small>`,3200);if(termApp==='ach')renderTerm();}}
const titleOf=()=>{const a=ACH.find(q=>q.k===S.title);return a&&(S.ach||{})[a.k]?a.n:'';};
function achApp(){const A=S.ach||{};return `<h4>🏆 업적 ${achN()}/${ACH.length}</h4><div class="qc"><small>업적을 이루면 칭호를 얻어요. 고른 칭호는 신분증에 찍혀요.</small><br><b>지금 칭호: ${titleOf()?'「'+titleOf()+'」':'없음'}</b></div>`+
  ACH.map(a=>`<div class="qc ${A[a.k]?'':'done'}"><b>${A[a.k]?'🏆':'🔒'} ${A[a.k]?a.n:'???'}</b><br><small>${a.d}${A[a.k]?` · ${A[a.k].slice(5).replace('-','/')} 달성`:''}</small>${A[a.k]?`<div class="row" style="justify-content:flex-end"><button class="tb" data-ta="title" data-i="${a.k}">${S.title===a.k?'칭호 떼기':'칭호 달기'}</button></div>`:''}</div>`).join('');}

/* ── 1. 가상 실험실 (단말기 🧪) ── */
const EXPS=[
 {k:'ind',n:'BTB 지시약',g:'중3',cost:{Cl:1,H:1},rw:{Cl:2,Na:2},c0:'#3a8a3a',c1:'#f5d000',
  s:['시험관에 초록색 <b>BTB 용액</b>을 넣었어요.','여기에 <b>묽은 염산</b>을 몇 방울 떨어뜨려요.'],q:'BTB 용액의 색은 어떻게 변할까요?',a:['노란색','파란색','초록색 그대로','빨간색'],e:'BTB 용액은 산성에서 노란색, 중성에서 초록색, 염기성에서 파란색이에요.'},
 {k:'ppt',n:'앙금 생성',g:'중3',cost:{Na:1,Cl:1},rw:{Na:2,Cl:2,O:1},c0:'#dfefff',c1:'#ffffff',
  s:['<b>질산 은</b> 수용액에 <b>염화 나트륨</b> 수용액을 섞어요.','투명하던 용액이 뿌옇게 변해요!'],q:'이때 생긴 흰색 앙금은?',a:['염화 은 (AgCl)','질산 나트륨','염화 나트륨','산화 은'],e:'Ag⁺ 와 Cl⁻ 이 만나 물에 녹지 않는 염화 은 앙금이 생겨요. 질산 이온과 나트륨 이온은 그대로 남아요.'},
 {k:'elec',n:'물의 전기 분해',g:'중2',cost:{H:1,O:1},rw:{H:3,O:2},c0:'#cfe8ff',c1:'#e8f6ff',
  s:['수산화 나트륨을 조금 녹인 물에 전류를 흘려요.','두 전극에서 기포가 올라와요.'],q:'(−)극과 (+)극에 모인 기체의 부피비는?',a:['수소 : 산소 = 2 : 1','수소 : 산소 = 1 : 2','산소 : 수소 = 2 : 1','수소 : 산소 = 1 : 1'],e:'물(H₂O)은 수소 원자 2개와 산소 원자 1개로 되어 있어서 (−)극에 수소, (+)극에 산소가 2 : 1로 모여요.'},
 {k:'flame',n:'불꽃 반응',g:'중2',cost:{},rw:{Li:1,Na:1,K:1,Cu:1},c0:'#6a8aff',c1:'#a46be0',
  s:['백금선에 <b>염화 칼륨</b>을 묻혀 겉불꽃에 넣어요.','불꽃 색이 바뀌어요!'],q:'칼륨(K)의 불꽃 반응 색은?',a:['보라색','노란색','청록색','빨간색'],e:'칼륨은 보라색, 나트륨은 노란색, 구리는 청록색, 리튬은 빨간색이에요. 불꽃놀이 색도 이 원리예요.'},
 {k:'redu',n:'산화 구리 환원',g:'고1',cost:{Cu:1,C:1},rw:{Cu:3,C:1},c0:'#1a1a1a',c1:'#c8642a',
  s:['검은색 <b>산화 구리(II)</b> 가루와 <b>탄소</b> 가루를 섞어 가열해요.','나온 기체를 석회수에 통과시켰더니 뿌옇게 흐려졌어요.','시험관에는 붉은 가루가 남았어요.'],q:'석회수를 뿌옇게 만든 기체는?',a:['이산화 탄소','산소','수소','질소'],e:'탄소가 산소를 빼앗아(산화) 이산화 탄소가 되고, 산화 구리는 산소를 잃어(환원) 붉은 구리가 돼요. 산화와 환원은 동시에 일어나요.'},
 {k:'fes',n:'철과 황의 반응',g:'중2',cost:{Fe:1,S:1},rw:{Fe:2,S:2},c0:'#9a9aa0',c1:'#2a2a2a',
  s:['<b>철 가루</b>와 <b>황 가루</b>를 섞어 가열해요.','빨갛게 달아오르더니 검은 덩어리가 생겼어요.'],q:'반응 후 생긴 물질에 자석을 대면?',a:['붙지 않는다','철처럼 잘 붙는다','황처럼 녹는다','전기가 흐른다'],e:'철과 황이 화합해 성질이 전혀 다른 황화 철(FeS)이 돼요. 혼합물과 달리 화합물은 처음 성분의 성질을 잃어요.'},
 {k:'starch',n:'광합성 확인',g:'중1',cost:{C:1},rw:{C:2,O:2},c0:'#7ad04a',c1:'#2a2a7a',
  s:['햇빛을 받은 잎을 알코올에 넣어 엽록소를 빼요.','잎에 <b>아이오딘-아이오딘화 칼륨 용액</b>을 떨어뜨려요.'],q:'잎이 청람색으로 변했다면 무엇이 만들어진 걸까요?',a:['녹말','단백질','지방','산소'],e:'아이오딘 반응으로 녹말을 확인해요. 광합성으로 만든 포도당이 녹말로 바뀌어 잎에 저장돼요.'},
 {k:'rate',n:'반응 속도',g:'고2',cost:{Mg:1},rw:{Mg:2,H:2},c0:'#dfe8f0',c1:'#ffffff',
  s:['같은 크기의 <b>마그네슘 리본</b>을 묽은 염산과 진한 염산에 각각 넣어요.','두 시험관 모두 수소 기체가 보글보글 나와요.'],q:'기포가 더 빨리 나오는 쪽은?',a:['진한 염산','묽은 염산','똑같다','기포가 나오지 않는다'],e:'농도가 진할수록 입자끼리 부딪치는 횟수가 늘어나 반응 속도가 빨라져요. 온도·표면적·촉매도 반응 속도를 바꿔요.'}];
const expTried=k=>((S.exp||{})[k]||{}).day===kday();
function expApp(){return `<h4>🧪 가상 실험실</h4><div class="qc"><small>재료 원소를 넣고 실험해 봐요. 결과를 맞히면 원소를 더 받아요. 실험마다 하루 한 번 보상을 받아요.</small></div>`+
  EXPS.map(q=>{const st=(S.exp||{})[q.k]||{},can=hasNeed(q.cost);return `<div class="qc ${st.ok?'':'done'}"><b>${st.ok?'✅':'🧪'} ${q.n}</b> <small>${q.g}</small><br><small>재료 ${Object.keys(q.cost).length?Object.entries(q.cost).map(([e,n])=>`${e}×${n}`).join(' '):'없음'} · 성공하면 ${Object.entries(q.rw).map(([e,n])=>`${e}×${n}`).join(' ')}</small><div class="row" style="justify-content:flex-end"><button class="tb" data-ta="exp" data-i="${q.k}" ${expTried(q.k)||!can?'disabled':''}>${expTried(q.k)?'내일 또':can?'실험하기':'재료 부족'}</button></div></div>`;}).join('');}
const beaker=(c,lab)=>`<span class="bk"><i style="background:${c}"></i></span><small>${lab}</small>`;
async function expGo(k){const q=EXPS.find(x=>x.k===k);if(!q||ACT.busy||cineOn||expTried(k)||!hasNeed(q.cost))return;closeTerm();Object.entries(q.cost).forEach(([e,n])=>S.el[e]-=n);
  S.exp=S.exp||{};const st=S.exp[k]=S.exp[k]||{};st.day=kday();save();ACT.busy=1;
  try{await npcSay(`🧪 실험 · ${q.n}`,q.s.map((t,i)=>`<div class="bkrow">${beaker(i<q.s.length-1?q.c0:q.c1,i<q.s.length-1?'실험 전':'실험 후')}</div>${t}`));
    const ord=[0,1,2,3].sort(()=>rnd()-.5),ch=await npcSay(`🧪 실험 · ${q.n}`,[`<b>${q.q}</b>`],ord.map(j=>q.a[j])),ok=ord[ch]===0;
    if(ok){st.ok=(st.ok||0)+1;Object.entries(q.rw).forEach(([e,n])=>addEl(e,n));cntAdd('exp');sfx('pick');popIcon('🧪');}save();
    await npcSay(HELPER,[`${ok?'정답! 실험 성공이에요 🎉':'아쉬워요. 정답은 <b>'+q.a[0]+'</b>이에요.'}<br><small>${q.e}</small>${ok?`<br><small>+ ${Object.entries(q.rw).map(([e,n])=>`${e}×${n}`).join(' ')}</small>`:''}`]);}
  finally{ACT.busy=0;}achTick();}

/* ── 3. 꽃 교배 (멘델 유전: 색 유전자 R/W 중간 유전 + 숨은 유전자 B/b) ── */
var FCOL=[{k:'red',n:'빨강',c:'#ff4a5a'},{k:'pink',n:'분홍',c:'#ff9ac8'},{k:'white',n:'하양',c:'#f6f6ff'},{k:'orange',n:'주황',c:'#ff8a2a'},{k:'yellow',n:'노랑',c:'#ffd84a'},
 {k:'crim',n:'진홍',c:'#a01438'},{k:'purp',n:'보라',c:'#a46be0'},{k:'blue',n:'파랑',c:'#4a8cff'},{k:'black',n:'검정',c:'#2a1a2e'},{k:'lime',n:'연두',c:'#b8e86a'},{k:'green',n:'초록',c:'#3ab86a'}];
var FLS=[{t:'flower',n:'들꽃',i:'🌼',st:['RRyyBb','WWyyBb','WWYyBb']},{t:'fl_rose',n:'장미',i:'🌹',st:['RRyyBb','WWYyBb','WWyyBb']},{t:'fl_tulip',n:'튤립',i:'🌷',st:['RRyyBb','WWYYBb','WWyyBb']},{t:'fl_cosmos',n:'코스모스',i:'🌸',st:['RWyyBb','WWyyBb','WWYyBb']},
 {t:'fl_pansy',n:'팬지',i:'🌺',st:['WWYyBb','RRyyBb','WWyyBb']}];
var isFl=t=>t==='flower'||(t||'').startsWith('fl_'),flOf=t=>FLS.find(q=>q.t===t)||FLS[0];
var fUp=gn=>gn.length===4?gn.slice(0,2)+'yy'+gn.slice(2):gn;
var fIdx=gn=>{gn=fUp(gn);const r=(gn.slice(0,2).match(/R/g)||[]).length,y=gn.slice(2,4).includes('Y'),b=gn.slice(4)==='bb';const K=[[['white','yellow'],['blue','green']],[['pink','orange'],['purp','lime']],[['red','orange'],['crim','black']]][r][b?1:0][y?1:0];return FCOL.findIndex(c=>c.k===K);};
var fName=(gn,t='flower')=>FCOL[fIdx(gn)].n+' '+flOf(t).n;
var fNorm=gn=>{const srt=(p,A)=>p.split('').sort((x,y)=>x===A?-1:y===A?1:0).join('');return srt(gn.slice(0,2),'R')+srt(gn.slice(2,4),'Y')+srt(gn.slice(4,6),'B');};
var fChild=(p,q)=>{p=fUp(p);q=fUp(q);let o='';for(let i=0;i<6;i+=2)o+=pickOf([p[i],p[i+1]])+pickOf([q[i],q[i+1]]);return fNorm(o);};
function fSeen(gn,t='flower'){S.fcol=S.fcol||{};S.fdex=S.fdex||{};const c=FCOL[fIdx(gn)],dk=t+':'+c.k;let nw=null;if(!S.fdex[dk]){S.fdex[dk]=kday();nw=c;}if(!S.fcol[c.k])S.fcol[c.k]=kday();if(nw)save();return nw;}
function fgnPop(t){S.fgn2=S.fgn2||{};if(Array.isArray(S.fgn)&&S.fgn.length){S.fgn2.flower=(S.fgn2.flower||[]).concat(S.fgn);S.fgn=[];}const L=S.fgn2[t]||[];return L.length?L.pop():null;}
function fgnPush(t,gn){S.fgn2=S.fgn2||{};(S.fgn2[t]=S.fgn2[t]||[]).push(gn);}
function flowerGene(d){if(!isFl(d.t)||d.w)return;if(!d.gn)d.gn=fgnPop(d.t)||pickOf(flOf(d.t).st);d.gn=fUp(d.gn);d.vr=10+fIdx(d.gn);fSeen(d.gn,d.t);}
function flowerBreed(){if(VISIT||!PL.scene||curTab!=='planet')return;const d0=kday();if(S.fday===d0)return;S.fday=d0;
  const F=PL.decoM.filter(m=>!m.userData.off&&isFl(m.userData.deco.t)&&!m.userData.deco.w&&m.userData.deco.gn),used=new Set();let born=[];
  F.forEach(a=>{if(used.has(a))return;const da=a.position.clone().normalize(),T=a.userData.deco.t;const b=F.find(m=>m!==a&&!used.has(m)&&m.userData.deco.t===T&&m.position.clone().normalize().angleTo(da)*PR<3.2);if(!b)return;used.add(a);used.add(b);if(rnd()>.55)return;
    const gn=fChild(a.userData.deco.gn,b.userData.deco.gn),db=b.position.clone().normalize(),mid=da.clone().add(db).normalize();
    const t1=db.clone().sub(da).projectOnPlane(mid).normalize(),t2=mid.clone().cross(t1).normalize(),C=[mid.clone().addScaledVector(t2,2/PR),mid.clone().addScaledVector(t2,-2/PR),da.clone().addScaledVector(t1,-2/PR),db.clone().addScaledVector(t1,2/PR),mid.clone().addScaledVector(t2,3/PR),mid.clone().addScaledVector(t2,-3/PR)];
    for(const c of C){const d=snapCell(c.normalize(),1);
      if(canPlace(d,T)&&!born.some(x=>x.angleTo(d)*PR<1.5)){const nd={t:T,p:d.toArray(),r:rnd()*6.28,gn};nd.vr=10+fIdx(gn);S.deco.push(nd);addDecoMesh(nd);born.push(d);const nw=fSeen(gn,T);cntAdd('fbred');
        if(nw)setTimeout(()=>toast(`🌸 새 색 꽃이 피었어요! <b>${fName(gn,T)}</b> <small>(${gn})</small><br><small>단말기 🪐 행성 › 꽃 도감에서 볼 수 있어요</small>`,3600),600+born.length*400);return;}}});
  if(born.length){save();toast(`🌱 밤사이 꽃 사이에서 새 꽃 ${born.length}송이가 피었어요`,2600);if(!(S.tut&&S.tut.fbreed)){S.tut=S.tut||{};S.tut.fbreed=1;save();storyQ.push([HELPER,['같은 종류 꽃 두 송이를 나란히 심어 두면 밤사이 사이에서 새 꽃이 피어요.','꽃 색은 부모 꽃의 유전자를 반씩 물려받아 정해져요. 빨강 꽃과 하양 꽃 사이에선 분홍 꽃이 피는 식이에요. 숨은 유전자가 만나면 아주 드문 색이 나오기도 해요!']]);}}}
function flowerDex(){const D=S.fdex||{},n=Object.keys(D).length;return `<div class="qc"><b>🌸 꽃 도감 ${n}/${FLS.length*FCOL.length}</b> <small>색 ${Object.keys(S.fcol||{}).length}/${FCOL.length}</small><br>${FLS.map(f=>`<small>${f.i} ${f.n}</small> ${FCOL.map(c=>D[f.t+':'+c.k]?`<span title="${c.n}" style="color:${c.c};text-shadow:0 0 2px #000">●</span>`:'<span style="opacity:.3">○</span>').join('')}`).join('<br>')}<br><small>같은 종류 꽃 두 송이를 붙여 심으면 밤사이 새 꽃이 피어요 · RR 빨강 · RW 분홍 · WW 하양 · 노랑 유전자 Y가 있으면 주황·노랑 · 숨은 유전자 bb가 만나면 진홍·보라·파랑, Y와 bb가 함께면 검정·연두·초록</small></div>`;}
FLS.forEach(f=>{if(f.t==='flower'){ITEMS.flower.n='들꽃';return;}ITEMS[f.t]={n:f.n,v:3,cat:'plant',fl:1,d:`${f.n} 씨앗 · 심으면 바로 꽃이 피어요`};});

/* ── 7. 주민 연속 부탁 (♥3 이상, 하루 한 단계) ── */
const CQ={
 leaf:[['울타리를 고치고 싶어. 통나무 5개만 구해 줄래?',{mat:{log:5}}],['정원에 꽃이 부족해. 꽃 2송이를 나눠 줄 수 있어?',{items:{flower:2}}],['마지막으로 화분을 빚을 점토 4개가 필요해!',{mat:{clay:4}}],'덕분에 우리 정원이 완성됐어! 사실 고향 들판의 정원을 그대로 옮겨 오고 싶었거든. 이제 여기가 내 고향이야.'],
 fox:[['가게 진열대를 만들 돌 8개가 필요해.',{mat:{stone:8}}],['장사 밑천이 조금 모자라… 🪙40만 빌려줄래? 꼭 갚을게!',{coins:40}],['부싯돌 3개로 사막식 등불을 만들 거야.',{mat:{flint:3}}],'등불이 켜졌어! 모래언덕에선 밤에 등불이 길잡이였어. 빌린 돈은 두 배로 갚을게, 이자는 우정이야!'],
 fin:[['새 낚싯대 손잡이를 만들 통나무 4개 부탁해.',{mat:{log:4}}],['생선을 절일 나트륨(Na) 3개가 필요해.',{el:{Na:3}}],['훈제할 석탄 3개만!',{mat:{coal:3}}],'훈제 생선 완성! 산호섬에선 잔치 날에만 먹던 거야. 같이 먹자!'],
 snow:[['수프 끓일 물을 만들게. 수소(H) 2개랑 산소(O) 2개!',{el:{H:2,O:2}}],['디저트에 쓸 과일 2개를 구해 줘.',{fruit:2}],['설탕 대신 탄소(C) 4개로… 아니 농담이야, 그래도 C 4개 줘!',{el:{C:4}}],'눈꽃 빙하식 풀코스 요리 완성! 요리는 나누면 두 배로 맛있어.'],
 mush:[['연구용 화석 조각 2개를 보여 줄 수 있어?',{mat:{fossil:2}}],['운석 조각 1개! 우주에서 온 성분을 분석하고 싶어.',{mat:{meteor:1}}],['버섯 배양에 질소(N) 4개가 필요해.',{el:{N:4}}],'연구 노트가 완성됐어. 결론: 이 별의 흙엔 아르케의 기억이 남아 있어. 너랑 같이 알아낸 거야.'],
 horn:[['화로를 고칠 철(Fe) 4개 부탁해.',{el:{Fe:4}}],['불을 지필 석탄 4개!',{mat:{coal:4}}],['장식에 쓸 구리(Cu) 3개면 끝이야.',{el:{Cu:3}}],'화로가 다시 타오른다! 첫 작품은 네 곡괭이 손잡이 장식이야. 받아 줘!'],
 shine:[['원석을 갈 자갈 5개가 필요해.',{mat:{gravel:5}}],['유리 광택제로 규소(Si) 3개를 줄래?',{el:{Si:3}}],['마지막 장식에 금(Au) 1개만!',{el:{Au:1}}],'반짝이는 브로치 완성! 우리 집안 대대로 처음 만든 작품은 가장 소중한 친구에게 줘. 그게 너야.'],
 wing:[['새 우편함을 만들 통나무 4개!',{mat:{log:4}}],['도장을 만들 점토 3개 부탁해.',{mat:{clay:3}}],['편지 봉투를 말릴 산소(O) 3개… 바람이 필요하거든.',{el:{O:3}}],'우체국 개업! 첫 편지는 너에게 보낼게. 내용은… 비밀이야, 후후.'],
 bot:[['관절 부품에 철(Fe) 3개가 필요해요.',{el:{Fe:3}}],['배선용 구리(Cu) 3개!',{el:{Cu:3}}],['회로판용 규소(Si) 3개면 수리 완료예요.',{el:{Si:3}}],'시스템 정상! 고마워요. 제 기억 장치에 "친구" 항목이 하나 늘었어요.']};
function cqHas(n){if(n.coins&&S.coins<n.coins)return false;if(n.el&&Object.entries(n.el).some(([k,c])=>(S.el[k]||0)<c))return false;if(n.mat&&Object.entries(n.mat).some(([k,c])=>((S.mat||{})[k]||0)<c))return false;if(n.items&&Object.entries(n.items).some(([k,c])=>(S.items[k]||0)<c))return false;if(n.fruit&&((S.mat||{})[planetFruit().k]||0)<n.fruit)return false;return true;}
function cqPay(n){if(n.coins)S.coins-=n.coins;if(n.el)Object.entries(n.el).forEach(([k,c])=>S.el[k]-=c);if(n.mat)Object.entries(n.mat).forEach(([k,c])=>S.mat[k]-=c);if(n.items)Object.entries(n.items).forEach(([k,c])=>S.items[k]-=c);if(n.fruit)S.mat[planetFruit().k]-=n.fruit;updHud();}
function cqTxt(n){const L=[];if(n.coins)L.push('🪙'+n.coins);if(n.el)Object.entries(n.el).forEach(([k,c])=>L.push(`${k}×${c}`));if(n.mat)Object.entries(n.mat).forEach(([k,c])=>L.push(`${(EX(k)||{}).n||(k==='log'?'통나무':k==='stone'?'돌':k)}×${c}`));if(n.items)Object.entries(n.items).forEach(([k,c])=>L.push(`${ITEMS[k].n}×${c}`));if(n.fruit)L.push(`${planetFruit().n}×${n.fruit}`);return L.join(' ');}
const cqOf=v=>{S.cq=S.cq||{};return S.cq[v.id]=S.cq[v.id]||{s:0};};
async function crewQuest(o){const v=o.v,L=CQ[v.sp];if(!L||VISIT)return false;const f=S.fr[v.id]||{h:0},c=cqOf(v);if(c.s>=3||(f.h||0)<3)return false;
  if(!c.acc&&c.day===kday())return false;const [ask,need]=L[c.s];ACT.busy=1;
  try{if(!c.acc){const k=await npcSay(`${SPECIES[v.sp].ic} ${v.n} · 부탁 ${c.s+1}/3`,[`${ask}<br><small>필요: ${cqTxt(need)}</small>`],['좋아, 해 줄게','다음에']);if(k===0){c.acc=1;save();say(o,'고마워! 기다릴게');}else say(o,'괜찮아, 다음에 부탁할게');return true;}
    if(!cqHas(need)){await npcSay(`${SPECIES[v.sp].ic} ${v.n} · 부탁 ${c.s+1}/3`,[`${ask}<br><small>필요: ${cqTxt(need)} · 아직 모자라요</small>`],['곧 가져올게']);return true;}
    const k=await npcSay(`${SPECIES[v.sp].ic} ${v.n} · 부탁 ${c.s+1}/3`,[`부탁한 거 가져왔어?<br><small>${cqTxt(need)}</small>`],['건네주기','아직이야']);if(k!==0)return true;
    cqPay(need);c.s++;c.acc=0;c.day=kday();const fr=S.fr[v.id]=S.fr[v.id]||{h:0,d:''};fr.h=Math.min(10,(fr.h||0)+1);S.coins+=20;sfx('pick');popIcon('💌');
    if(c.s>=3){fr.h=Math.min(10,fr.h+2);S.coins+=60;cntAdd('cq');S.items.statue=(S.items.statue||0)+1;save();updHud();await npcSay(`${SPECIES[v.sp].ic} ${v.n}`,[L[3],`<small>💌 부탁 이야기 완료! ♥+3 · 🪙80 · ${ITEMS.statue.n} 1개</small>`]);}
    else{save();updHud();say(o,'정말 고마워! ♥');await npcSay(`${SPECIES[v.sp].ic} ${v.n}`,[`고마워! 덕분에 한 걸음 나아갔어.<br><small>♥+1 · 🪙20 · 다음 부탁은 내일 들려줄게</small>`]);}
    return true;}finally{ACT.busy=0;achTick();}}
function cqList(){const L=villL().filter(v=>v.sp&&CQ[v.sp]&&S.cq&&S.cq[v.id]&&S.cq[v.id].acc);if(!L.length)return '';return `<h4>🏡 주민 부탁</h4>`+L.map(v=>{const c=S.cq[v.id],[ask,need]=CQ[v.sp][c.s];return `<div class="qc ${cqHas(need)?'':'done'}"><small>${SPECIES[v.sp].ic} ${esc(v.n)} · ${c.s+1}/3</small><br><b>${ask}</b><br><small>필요: ${cqTxt(need)}${cqHas(need)?' · ✅ 준비 완료! 말을 걸어 건네줘요':''}</small></div>`;}).join('');}

function funTick2(){if(curTab!=='planet'||VISIT)return;if((S.mat||{}).fossil>0){const n=S.mat.fossil;S.mat.fossil=0;addMat('fossil',n);}if(S.bld&&S.bld.museum&&!S.musNpc&&PL.bld&&PL.bld.museum&&pSub==='walk'&&!cineOn&&!ACT.busy&&$('#holo').hidden&&$('#term').hidden){museumArrival(PL.bld.museum);return true;}flowerBreed();if(attPend()&&pSub==='walk'&&!cineOn&&!ACT.busy&&$('#holo').hidden&&$('#term').hidden&&!storyQ.length){attendance();return true;}achTick();}

/* ── 단말기(휴대폰 모양) ── */
let termApp='quest';
function openTerm(app){if(cineOn)return;if(VISIT){toast('📱 단말기는 우리 행성에서 쓸 수 있어요',1600);return;}qInit();termApp=app||termApp;if(app==='map')MAPV.sel=null;$('#term').hidden=false;const q=mqCur();if(q&&q.ev==='term')qEv('term');else if(app==='ship'&&q&&q.ev==='ship')qEv('ship');renderTerm();updQuestBadge();}
function closeTerm(){$('#term').hidden=true;}
/* ═════ 📘 도움말 (12-09): 단말기 앱 · 게임 방법 요약 · 엔딩 뒤 내용은 엔딩을 본 뒤에만 ═════ */
let HELPV='ctl';
const HELP_S=[
 ['ctl','🎮 조작',()=>`<div class="qc"><b>📱 모바일</b><br><small>왼쪽 아래 <b>조이스틱</b>으로 걷기<br>오른쪽 아래 <b>A 버튼</b> 하나로 모든 행동 (가까이 있는 것에 맞춰 바뀌어요 · 할 게 없으면 회색)<br>화면 끌기 = 카메라 돌리기 · 두 손가락 = 확대<br>🚶/🏃 버튼 = 걷기·달리기 (달리면 물도 더 멀리 뛰어요)</small></div>
  <div class="qc"><b>⌨ PC</b><br><small><b>W A S D</b> 또는 방향키 = 걷기<br><b>스페이스 · E · F</b> = A 버튼<br><b>Shift</b> = 달리기/걷기 바꾸기<br><b>Q · E</b> = 카메라 돌리기 (E는 A 버튼도 함께 눌러요)<br>마우스 휠 = 확대 · 땅 클릭 = 그쪽으로 걷기 · 주민 클릭 = 대화</small></div>
  <div class="qc"><b>🅰 A 버튼</b><br><small>바위 ⛏️ 채광 · 나무 🪓 벌목 · 과일나무 🍎 따기<br>바다 🎣 낚시 (❗가 뜨면 바로!) · 🤿 잠수<br>주민 💬 대화 · 문 🚪 들어가기/나가기<br>작업대 🔨 · 실험실 책상 ⚗️ · 망원경 🔭<br>탐험 행성 괴물 ⚔️ 공격 (누르고 있으면 계속)</small></div>`],
 ['start','🚀 시작',()=>`<div class="qc"><small>할 일은 늘 <b>📋 퀘스트</b> 앱이 알려 줘요. 끝내면 거기서 <b>받기</b>를 눌러 보상을 받아요. 📱에 빨간 점이 뜨면 받을 보상이 있어요.</small></div>
  <div class="qc"><b>처음 흐름</b><br><small>① 우주선 눌러 보기 → ② 바위에서 돌 8개 → ③ 🏗 광산 입구 → ④ 광산에서 원소 → ⑤ 🚀 우주선 수리 1단계 → ⑥ 실험실 짓기 → ⑦ 물건 만들기 → ⑧ 꾸미기로 놓기 → ⑨ 행성 <b>Lv.3</b> (바다·탐험이 열려요)</small></div>
  <div class="qc"><b>아래 탭</b><br><small>⛏ 채굴 광산 · 🧭 탐험 이웃 행성 · 🌍 행성 내 행성 (위쪽 <b>내 행성/꾸미기</b>) · ♥ 친구 우리 행성 주민 · ☺ 캐릭터 · ⚙ 설정</small></div>
  <div class="qc"><small>⚠ 게임을 끄기 전에 <b>⚙ 설정 › 💾 지금 저장</b></small></div>`],
 ['planet','🌍 행성',()=>`<div class="qc"><b>꾸미기</b><br><small>실험실·작업대에서 만든 물건을 <b>꾸미기</b>로 놓을수록 행성 점수가 올라 <b>행성 레벨</b>이 올라요. 놓은 물건·건물을 누르면 옮기기·돌리기·치우기.</small></div>
  <div class="qc"><b>🪏 삽</b><br><small>⛰️ 쌓기 (계단 언덕 5단까지) · 🕳️ 파기 (바다보다 깊으면 💧물로 호수) · 🟫 메우기 · 🛤️ 비탈길 (높은 단은 비탈로만) · 🌉 다리 · 🟤 길 다지기 · 💧 샘 (💧물 3개 · 물이 낮은 쪽으로 흘러요, 산 위면 폭포)<br>⌨️ 스페이스바 = 고른 도구를 캐릭터 앞 칸에 바로 쓰기 · 물건은 보이는 자리에 놓기<br>🖐 물건은 끌어서 자리를 정해요 · 놓인 물건을 누르고 <b>옮기기</b>(또는 바로 끌기)로 자리를 바꿔요</small></div>
  <div class="qc"><b>행성 레벨</b><br><small>Lv.3 바다·워프게이트·쉬운 탐험 · Lv.5 얼음·버섯·화산 · Lv.7 자동 캐기·사냥 · Lv.8 수정굴·구름섬·태엽 공장</small></div>
  <div class="qc"><b>건물</b><br><small>🔨 작업대 가구·소품·불꽃놀이·분해 · 📦 창고 · 🏪 상점 (친구가 생기면) · 🦕 화석 박물관 · 🔭 망원경 · ⚒️ 곰 강화소 (곰이 살 때)</small></div>`],
 ['mine','⛏ 광산',()=>`<div class="qc"><small>블록을 누르면 걸어가서 캐요. 그 층 <b>광석을 다 캐면</b> 아래층 구멍이 열려요.<br>1~10 지층 · 11 지각 · 16 광맥 · 21 맨틀 🔥 · 26 외핵 🔥🔥 (30층까지)<br>깊을수록 귀한 원소 (은 4층 · 금 6층부터)와 화석, 대신 블록이 단단해요.<br><b>21층부터 뜨거워서 HP가 줄어요</b> · 20층 위로 오면 다시 차요.</small></div>
  <div class="qc"><b>강화</b><br><small>곡괭이·검은 Lv.3까지 🤖 피피 (철+코인), 그 뒤로는 ⚒️ <b>곰 강화소</b> (확률 · 실패하면 재료만 사라지고 다음 확률이 올라요)</small></div>`],
 ['hunt','🧭 탐험',()=>`<div class="qc"><small>처음엔 <b>🚀 우주선 › 🧭 탐험 떠나기</b> = 행성 레벨에 맞는 행성 하나로 무작위 · 가 본 행성은 🌀 워프게이트로 바로.</small></div>
  <div class="qc"><b>스테이지</b><br><small>1 → 2 → 3 → 👑 우두머리 맵. 조건은 아래 정보판에 (작은·큰 괴물 수).<br>우두머리를 처음 물리치면 🏺 <b>수호 유물</b> · 🎫 부적으로 하루 한 번 더 부르기.<br>✨ 반짝이는 더미 = 그 행성 <b>특산 재료</b> (우주선 수리에 써요)<br>왼쪽 끝 게이트 = 우리 행성</small></div>
  <div class="qc"><small>❤ 최대 체력은 검 레벨·행성 레벨이 오르면 늘어요.</small></div>`],
 ['res','♥ 주민',()=>`<div class="qc"><small>탐험 행성에서 만난 주민의 <b>부탁</b>을 들어주면 이사 약속 → 게임 시간 <b>하루 뒤</b> 유인선을 타고 와요.<br>최대 <b>10명</b> · 더 데려오려면 ♥ 탭에서 🏠 돌려보내기 (하루 뒤 떠나요).<br>선물·요리로 하트 ↑ · 하트 3·6·10에 답례 · 하트 3부터 연속 부탁.<br>친구 행성 주민은 부탁 3번이면 우리 행성으로.</small></div>
  <div class="qc"><b>함께 살면 도움</b><br><small>🐰 농사 빨리 · 🦊 상점 싸게 · 🦭 낚시 더 · 🐧 회복 빨리 · 🦌 레시피북 · 🐻 공격력·곰 강화소 · 🐱 보석 2배 · 🦉 선물 2번 · 🤖 분해 원소 2배</small></div>
  <div class="qc"><b>🏪 상점</b><br><small>🤖 로비: 사기·팔기 (👗 옷은 여기서 사요 · 계절 재료 옷만 🧵 재봉틀로 지어요) · 🧑 모아: 📈 거래소 (값 정해 팔기)·🔁 교환소 (친구와 1:1)</small></div>`],
 ['ship','🛠 우주선',()=>`<div class="qc"><small><b>🚀 우주선</b> 앱에서 10단계를 고쳐요: 연료관 → 선체 판 → 배선 → 착륙 다리 → 엔진 노즐 → 산소 장치 → 항법 컴퓨터 → 추진기 → 방어막 → 워프 코어</small></div>
  <div class="qc"><b>필요한 것</b><br><small>원소 (광산) + 탐험 특산 재료 (3단계부터) + 우두머리 수호 유물 수 (7단계부터) + 몇몇 단계는 행성 레벨.<br>부품을 맡기면 피피가 <b>며칠씩</b> 걸려 고쳐요. 단계마다 📖 이야기가 한 장씩 열려요.</small></div>`],
 ['app','📱 앱',()=>`<div class="qc"><small>📋 퀘스트 메인·일일·과학 퀴즈·출석<br>🚀 우주선 수리·탐험·꾸미기<br>💬 도우미 피피가 한 말 다시 보기<br>👥 친구 연락처·메시지·게시판·선물 (계정 필요)<br>🪐 행성 별·화석·꽃 도감<br>📖 이야기 장·기억·괴물 도감<br>🧪 실험 가상 실험 (하루 한 번 보상)<br>🏆 업적 칭호는 신분증에<br>🗺 지도 누르면 그곳으로 걷기 · 군도 지도에서 워프</small></div>`],
 ['tip','💡 막힐 때',()=>`<div class="qc"><small>• 뭘 할지 모르겠으면 → 📋 퀘스트<br>• 행성 레벨이 안 오르면 → 물건을 더 만들어 <b>꾸미기로 놓기</b><br>• 수리가 막히면 → 원소는 광산, 특산 재료는 탐험 더미, 유물은 우두머리<br>• 검·곡괭이가 Lv.3에서 멈추면 → 행성 Lv.5에 불꽃 화산에서 🐻 곰을 데려와 곰 강화소<br>• 광산에서 HP가 모자라면 → 20층 위로 올라오거나 요리 먹기<br>• 화면이 버벅이면 → ⚙ 그래픽 품질 낮음</small></div>`],
 ['end','✨ 엔딩 뒤',()=>`<div class="qc"><b>🌊 잠긴섬</b><br><small>검 <b>Lv.10</b>이 되면 다가와요 → 🚀 우주선 › 🌊 열 번째 신호 따라가기.<br>🫧 산소가 줄어요 · 1~3층은 헤엄 사냥 (높이는 저절로) · 4층은 땅.<br>우두머리를 물리치면 바다가 날마다 낮아지고 3일 뒤 🔔 종을 받아요.</small></div>
  <div class="qc"><b>✨ 내핵 (광산 30층 금빛 문)</b><br><small>31 열쇠의 홀 (유물 3·6·9개로 다음 층) · 32 기억의 회랑 · 33 아홉 방 퍼즐 · 34 고요의 문지기 (<b>박자 사이에</b> 치기) · 35 심장의 방 (🔔 종 + 박자)<br>🔶 핵 결정 5개 = 곡괭이·검 마지막 강화</small></div>`]];
function helpApp(){const end=!!ST().end,L=HELP_S.filter(s=>s[0]!=='end'||end);if(!L.some(s=>s[0]===HELPV))HELPV='ctl';const cur=L.find(s=>s[0]===HELPV);
  return `<h4>📘 게임 방법</h4><div class="chs">${L.map(s=>`<button class="tb ${s[0]===HELPV?'on':''}" data-ta="help" data-k="${s[0]}">${s[1]}</button>`).join('')}</div>${cur[2]()}${end?'':'<p class="hint" style="color:#9fd8ff">엔딩을 보면 이어지는 이야기 도움말이 더 생겨요</p>'}`;}
function renderTerm(){if($('#term').hidden)return;const h=hourNow(),hh=String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor((h%1)*60)).padStart(2,'0'),w=ENV.wx||WX[0];let b=`<div class="bar"><span>${hh}</span><span>${pName()}${coreHeart()?' ❤':''} · ${w.i} ${w.n}</span><span>🔋</span></div>`;
  document.querySelectorAll('#tApps button').forEach(x=>x.classList.toggle('on',x.dataset.ap===termApp));
  if(termApp==='quest'){const q=mqCur();b+=`<h4>⭐ 메인 퀘스트</h4>`;
    if(q){const p=mqProg(q),g=mqGoal(q);b+=`<div class="qc ${p>=g?'done':''}"><b>${q.t}</b><br><small>${q.d}</small><div class="qbar"><i style="width:${p/g*100}%"></i></div><div class="row" style="justify-content:space-between"><small>${p}/${g} · 보상 ${rwText(q.rw)}</small><button class="tb" data-ta="cm" ${p>=g?'':'disabled'}>받기</button></div></div>`;}
    else b+=`<div class="qc done">모든 메인 퀘스트를 끝냈어요! 🎉</div>`+(ST().end?`<h4>🎯 새 목표</h4>`+postGoals().map(([n,d,a,g])=>`<div class="qc"><b>${n}</b><br><small>${d}</small>${g>1?`<div class="qbar"><i style="width:${a/g*100}%"></i></div><small>${a}/${g}</small>`:''}</div>`).join(''):'');
    b+=`<h4>📡 Sci-Bank 협회 통신 · 오늘의 과제</h4>`+S.dq.l.map((o,i)=>{const d=DAILY_POOL[o.k];return `<div class="qc ${o.got?'':o.c>=d.n?'done':''}"><small>[Sci-Bank 협회] 견습생 오늘 과제</small><br><b>${d.t}</b><div class="qbar"><i style="width:${o.c/d.n*100}%"></i></div><div class="row" style="justify-content:space-between"><small>${o.c}/${d.n} · ${rwText(d.rw)}</small><button class="tb" data-ta="cd" data-i="${i}" ${!o.got&&o.c>=d.n?'':'disabled'}>${o.got?'받음':'받기'}</button></div></div>`;}).join('')+`<small>"무리하지 말고." — 협회 · 매일 0시(한국 시간)에 바뀌어요</small>`+(()=>{const Q=quizDay();return `<h4>🧪 협회 과학 퀴즈</h4><div class="qc ${Q.n>=3?'':'done'}"><b>오늘의 퀴즈 ${Q.n}/3</b> <small>${S.grade?gradeN(S.grade)+' 이하 문제':'학년을 고르면 시작해요'}</small><br><small>맞힐 때마다 🪙10 + 원소 2개 · 3개 다 맞히면 레시피북</small><div class="row" style="justify-content:flex-end"><button class="tb" data-ta="quiz" ${Q.n>=3?'disabled':''}>${Q.n>=3?'내일 또':'풀기'}</button></div></div>`;})()+cqList()+(S.att?`<small>📅 출석 연속 ${S.att.s}일 · 누적 ${S.att.tot}일</small>`:'');}
  else if(termApp==='ship'){const lv=S.ship.lv,c=SHIP_COST[lv];b+=`<h4>🚀 우주선 상태</h4><div class="qc"><b>수리 Lv.${lv}/10</b><div class="qbar"><i style="width:${lv*10}%"></i></div>
      ${lv<10?(S.ship.fix?`<small>🔧 피피가 <b>${SHIP_PART[lv]}</b>을(를) 고치는 중이에요</small><br><small>${S.ship.fix.due} (한국 시간)에 끝나요 · 남은 날 ${Math.max(1,Math.round((Date.parse(S.ship.fix.due)-Date.parse(kday()))/864e5))}일</small>`:`<small>다음 부품: <b>${SHIP_PART[lv]}</b>${SHIP_DAYS[lv]?` · 고치는 데 ${SHIP_DAYS[lv]}일`:''}</small><div style="margin:6px 0">${needHTML(c)}</div>${(()=>{const x=SHIP_X[lv]||{},r=[];if(x.x)r.push(`<span class="el ${xmHave()>=x.x?'':'no'}">🧭 탐험 특산 재료 ${xmHave()}/${x.x}</span>`);if(x.boss)r.push(`<span class="el ${bossHave()>=x.boss?'':'no'}">👑 우두머리 유물 ${bossHave()}/${x.boss}</span>`);if(x.plv)r.push(`<span class="el ${planetLv()>=x.plv?'':'no'}">🌍 행성 Lv.${x.plv}</span>`);return r.length?`<div class="need" style="margin:0 0 6px">${r.join('')}</div>`:'';})()}<button class="tb" data-ta="rp" ${shipOk(lv)?'':'disabled'}>수리하기</button>`):'<small>완벽하게 고쳐졌어요! 친구 행성으로 날아갈 수 있어요.</small><div style="margin-top:6px"><button class="tb" data-ta="toFriends">👥 친구 행성으로 날아가기</button></div>'}</div>
      ${ST().end&&!sunkOn()?`<div class="qc" style="border-color:#3a5a7a"><b>📡 열 번째 신호 (아주 약함)</b><br><small>가끔 잡히는 물속 신호예요. 너무 멀어서 아직 따라갈 수 없어요${S.sigN?` · 지금까지 ${S.sigN}번 잡힘`:''}</small></div>`:''}${sunkOn()?`<div class="qc" style="border-color:#5ad0ff"><b>🌊 열 번째 신호 따라가기</b><br><small>물속에서 오는 신호예요. 군도 바깥 큰 궤도를 도는 행성 · 우파루파 잠수부가 살아요${(S.sunk||{}).bell?' · 🔔 종을 받았어요':(S.sunk||{}).down?` · 바다가 내려가는 중 (${sunkDays()}/3일)`:''}</small><div style="margin-top:6px"><button class="tb" data-ta="sunk">🚀 잠긴섬으로</button></div></div>`:''}<div class="qc"><b>🧭 탐험 떠나기</b><br><small>우주선을 타고 무작위 행성에 착륙해요 · 행성마다 괴물·특산 재료·그 행성에 사는 친구가 있어요 · 가 본 행성은 워프게이트로 다시 갈 수 있어요 (발견 ${HPLACES.filter(P=>hVis(P.id,1)).length}/${HPLACES.length})</small><div style="margin-top:6px">${(()=>{const ok=lv>=SHIP_FLY_LV&&planetLv()>=HPLACES[0].lv;return `<button class="tb" data-ta="explore" ${ok?'':'disabled'}>🚀 출발!${planetLv()<HPLACES[0].lv?` · 🔒 행성 Lv.${HPLACES[0].lv}`:lv<SHIP_FLY_LV?` · 🔧 수리 Lv.${SHIP_FLY_LV}`:''}</button>`;})()}</div></div>
      <div class="qc"><small>${SHIP_PART.map((n,i)=>`${i<lv?'✅':'⬜'} ${n}`).join('<br>')}</small></div>`+shipDecoHTML();}
  else if(termApp==='log'){const mm=ST().mem||[];b+=`<h4>💬 도우미 기록</h4>`+(mm.length?`<div class="qc" style="border-color:#8ff7ff"><b>${ST().end?'🧭 길잡이의 기억':'❔ ???'}</b>${mm.map(i=>`<br><small>${MEMS[i][1]}</small>`).join('')}</div>`:'')+((S.holoLog||[]).slice().reverse().map(o=>`<div class="qc"><small>${new Date(o.d).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</small><br>${o.t}</div>`).join('')||'<small>아직 기록이 없어요</small>');}
  else if(termApp==='planet'){const sea=planetSea(),got=S.sea||{},m=S.mat||{},so=planetSoil(),fr=planetFruit(),st=pStage();
    b+=`<h4>🪐 ${pName()} 자원</h4><div class="qc"><small>행성마다 나오는 자원이 달라요. 아직 못 찾은 건 ❓로 보여요.</small></div>
    <div class="qc"><b>흙</b><br>${so.i} ${so.n}${m[so.k]?` ×${m[so.k]}`:''}</div>
    <div class="qc"><b>광물 3종</b><br>${planetMin().map(q=>m[q.k]?`${q.i} ${q.n} ×${m[q.k]}`:'❓ ???').join(' · ')}</div>
    <div class="qc"><b>과일</b><br>${st>=2?`${fr.i} ${fr.n}${m[fr.k]?` ×${m[fr.k]}`:''}`:'🌱 나무가 자라면 알 수 있어요'}</div>
    <div class="qc"><b>🔭 별 도감 ${Object.keys(S.stars||{}).length}/${STARS.length}</b><br><small>${STARS.map(q=>(S.stars||{})[q.k]?'⭐ '+q.n:'❔ ???').join(' · ')}</small><br><small>${(S.bld||{}).scope?`지금은 ${SEASON_N[seasonNow()]} · 계절마다 보이는 별자리가 달라요`:'🏗 망원경을 지으면 밤에 관측할 수 있어요'}</small></div>
    <div class="qc"><b>🦴 화석 박물관 ${musN()}/${FOSSILS.length}</b></div>${flowerDex()}
    <div class="qc"><b>해양생물 6종</b><br>${st>=1?sea.map(q=>got[q.k]?`${q.i} ${q.n}`:'❓ ???').join(' · '):'🌊 바다가 생기면 나타나요'}</div>`;}
  else if(termApp==='friend'){b+=`<div id="faBox"><small>불러오는 중…</small></div>`;}
  else if(termApp==='story'){b+=storyApp();}
  else if(termApp==='exp'){b+=expApp();}
  else if(termApp==='ach'){b+=achApp();}
  else if(termApp==='map'){b+=mapApp();}else if(termApp==='help'){b+=helpApp();}
  $('#tScr').innerHTML=b;if(termApp==='friend')refreshFriend();if(termApp==='map')mapAfter();}
$('#tApps').addEventListener('click',e=>{const b=e.target.closest('[data-ap]');if(b){termApp=b.dataset.ap;renderTerm();}});
$('#tScr').addEventListener('click',e=>{const b=e.target.closest('[data-ta]');if(!b||b.disabled)return;const a=b.dataset.ta;if(mapAct(a,b))return;if(a==='help'){HELPV=b.dataset.k;renderTerm();$('#tScr').scrollTop=0;return;}if(a==='rib'){S.pipiRib=!S.pipiRib;save();if(PL.pipi){PL.scene.remove(PL.pipi.g);PL.pipi=null;}toast(S.pipiRib?'🎀 피피에게 기억의 리본을 달아 줬어요!<br><small>"…예뻐요? 헤헤"</small>':'🎀 리본을 풀었어요',2200);renderTerm();}else if(a==='quiz')quizGo();else if(a==='exp')expGo(b.dataset.i);else if(a==='title'){S.title=S.title===b.dataset.i?'':b.dataset.i;save();renderTerm();toast(S.title?`🏆 칭호 「${titleOf()}」을 달았어요`:'칭호를 뗐어요',1600);}else if(a==='sdeco')shipDeco(b.dataset.k,b.dataset.i);else if(a==='ch'||a==='endRe')storyAct(a,b.dataset.i);else if(a==='cm')claimMain();else if(a==='cd')claimDaily(+b.dataset.i);else if(a==='rp')repairShip();else if(a==='fly')flyTo(b.dataset.k);else if(a==='explore')exploreGo();else if(a==='sunk'){if(sunkOn())flyTo('sunk');}else if(a==='toFriends'){termApp='friend';FA.v='list';renderTerm();}else friendAct(a,b);});
$('#tX').addEventListener('click',closeTerm);$('#term').addEventListener('click',e=>{if(e.target.id==='term')closeTerm();});
$('#termB').addEventListener('click',()=>openTerm('quest'));$('#arcChip').addEventListener('click',()=>openTerm('story'));$('#photoB').addEventListener('click',()=>{if(curTab!=='planet'){toast('📷 사진은 행성에서 찍을 수 있어요',1600);return;}photoOpen();});
$('#photoUI').addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(b){PHOTO.st=b.dataset.st;$('#photoUI').querySelectorAll('[data-st]').forEach(x=>x.classList.toggle('on',x===b));}});
$('#stickL').addEventListener('click',e=>{if(!PHOTO.on)return;const i=document.createElement('i');i.textContent=PHOTO.st;i.style.left=e.clientX+'px';i.style.top=e.clientY+'px';$('#stickL').appendChild(i);});
$('#phX').addEventListener('click',photoClose);$('#phShot').addEventListener('click',()=>{PHOTO.req=1;tone(1200,.05,.05,'square');});$('#phAgain').addEventListener('click',()=>{$('#photoRes').hidden=true;});$('#phPost').addEventListener('click',photoPost);
$('#phSave').addEventListener('click',e=>{$('#phSave').href=PHOTO.url||'#';});setInterval(storyTick,1500);

/* ═════ 7단계: 캐릭터 카드 · 친구 · 우주선 여행 ═════ */
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 얼굴 사진: 3D 캐릭터를 작은 카메라로 찍은 도트 사진 (모델이 바뀌면 사진도 저절로 바뀜) */
const FP={c:{}};
function facePhoto(look){const L=Object.assign({},DEF.look,look||{}),key=JSON.stringify(L);if(FP.c[key])return FP.c[key];const W=64;
  if(!FP.rt){FP.rt=new THREE.WebGLRenderTarget(W,W);FP.scene=new THREE.Scene();FP.scene.background=new THREE.Color('#bfe2ff');lights(FP.scene,0xffffff,0xd8b890,.9).position.set(-4,10,12);
    FP.cam=new THREE.PerspectiveCamera(26,1,.5,50);FP.cam.position.set(0,2.75,6.4);FP.cam.lookAt(0,2.5,0);FP.cv=document.createElement('canvas');FP.cv.width=FP.cv.height=W;}
  const c=makeChar(L);animChar(c,.016,false);FP.scene.add(c.g);c.g.updateMatrixWorld(true);{const bx=new THREE.Box3().setFromObject(c.g),h=Math.max(.1,bx.max.y-bx.min.y),cy=bx.max.y-h*.3,cz=(bx.max.z+bx.min.z)/2,dist=h*.62/(2*Math.tan(13*Math.PI/180));FP.cam.near=dist*.1;FP.cam.far=dist*10;FP.cam.position.set(0,cy+h*.04,cz+dist);FP.cam.lookAt(0,cy,cz);FP.cam.updateProjectionMatrix();}const bk0=BEND.K.value;BEND.K.value=1;R.setRenderTarget(FP.rt);R.render(FP.scene,FP.cam);BEND.K.value=bk0;const px=new Uint8Array(W*W*4);R.readRenderTargetPixels(FP.rt,0,0,W,W,px);R.setRenderTarget(null);FP.scene.remove(c.g);
  const g=FP.cv.getContext('2d'),im=g.createImageData(W,W);for(let y=0;y<W;y++)im.data.set(px.subarray((W-1-y)*W*4,(W-y)*W*4),y*W*4);g.putImageData(im,0,0);return FP.c[key]=FP.cv.toDataURL();}
const soilOf=sd=>SOIL_POOL[Math.floor(hash(5,64,sd)*SOIL_POOL.length)],fruitOf=sd=>FRUIT_POOL[Math.floor(hash(6,65,sd)*FRUIT_POOL.length)];
const myCode=lid=>String(100000+parseInt(hashStr('code:'+lid),36)%900000);
const idNo=(lid,sd)=>{const h=(hashStr(lid+':'+sd)+'00000000').toUpperCase();return 'TP-'+h.slice(0,4)+'-'+h.slice(4,8);};
const fmtD=d=>d?d.replace(/-/g,'. ')+'.':'-';
const isLocalAcc=()=>!CUR||CUR.lid==='__local';
function myPub(){return {rank:RANKS[rankIdx()],lid:CUR?CUR.lid:'',name:S.look.name,planet:pName(),look:S.look,lv:planetLv(),seed:S.seed,born:S.born,title:titleOf(),ship:(S.ship||{}).lv||0};}
/* 신분증 모양 캐릭터 카드: 앞면(사진·이름·행성·만든 날·과일·토양) · 뒷면(계정 정보) */
function cardFront(p){const so=soilOf(p.seed),fr=fruitOf(p.seed),frOk=stageOf(p.lv||1)>=2;
  return `<div class="idh"><span>🪐 Sci-Bank 테라포밍 협회</span><b>행성 주민증</b></div>
  <div class="idb"><div class="idp"><img src="${facePhoto(p.look)}" alt="얼굴 사진"></div><div class="idi">
   <div><i>이름</i><b>${esc(p.name||'도트')}</b></div><div><i>행성</i><b>${esc(p.planet||'')}</b></div>
   <div><i>행성 레벨</i><b>Lv.${p.lv||1}</b></div>${p.rank?`<div><i>협회 등급</i><b>${p.rank}</b></div>`:''}${p.title?`<div><i>칭호</i><b>🏆 ${esc(p.title)}</b></div>`:''}<div><i>만든 날</i><b>${fmtD(p.born)}</b></div></div></div>
  <div class="idr"><span><i>과일</i>${frOk?`${fr.i} ${fr.n}`:'🌱 아직 몰라요'}</span><span><i>토양</i>${so.i} ${so.n}</span></div>
  <div class="idn"><span class="bc"></span><code>${idNo(p.lid||'',p.seed)}</code></div>`;}
function cardBack(){const loc=isLocalAcc();return `<div class="idh"><span>🪐 TERRAFORMING PLANET</span><b>계정 정보</b></div>
  <div class="idrow"><i>캐릭터 생성일</i><b>${fmtD(S.born)}</b></div>
  <div class="idrow"><i>계정</i><b>${loc?'연습 모드':CUR.sb||CUR.sv?'Sci-Bank 계정'+(CUR.gm?' · 👑 GM':''):esc(CUR.lid)}</b></div>
  <div class="idrow"><i>친구 번호</i><b>${loc?'계정이 있어야 생겨요':myCode(CUR.lid)}</b></div>
  <div class="idrow"><i>우주선 수리</i><b>Lv.${(S.ship||{}).lv||0}/10</b></div>
  <div class="row" style="justify-content:space-between;margin-top:8px"><button class="pbtn mini" data-ic="logout">로그아웃</button><button class="pbtn mini ${RESET_ARM?'on':''}" data-ic="reset">${RESET_ARM?'정말 지울까요? 한 번 더':'처음부터 다시 하기'}</button></div>
  <p class="hint">친구 번호를 알려 주면 친구가 단말기 👥 친구에서 나를 추가할 수 있어요</p>`;}
function renderCard(){const on=curTab==='char'&&!WARD&&!CHEDIT&&S.onb!=='create'&&!VISIT;CARD_ON=on;const E=$('#idc');E.hidden=!on;if(!on)return;if(!S.born){S.born=today();save();}
  E.innerHTML=`<div class="idwrap"><div class="idcard ${IDBACK?'back':''}"><div class="idf front">${cardFront(myPub())}</div><div class="idf backf">${cardBack()}</div></div></div>
  <div class="row idbtns"><button class="pbtn" data-ic="flip">🔄 ${IDBACK?'앞면':'뒷면'} 보기</button><button class="pbtn" data-ic="edit">✏ 모습 꾸미기</button></div>`;}
$('#idc').addEventListener('click',e=>{const b=e.target.closest('[data-ic]');if(!b)return;const a=b.dataset.ic;
  if(a==='flip'){IDBACK=!IDBACK;$('#idc .idcard').classList.toggle('back',IDBACK);b.innerHTML=`🔄 ${IDBACK?'앞면':'뒷면'} 보기`;return;}
  if(a==='edit'){CHEDIT=true;renderPanel();return;}
  if(a==='logout'){logout();return;}
  if(a==='reset'){if(!RESET_ARM){RESET_ARM=1;setTimeout(()=>{RESET_ARM=0;if(CARD_ON&&IDBACK)renderCard();},3500);renderCard();return;}if(SKEY)localStorage.removeItem(SKEY);localStorage.removeItem('dp-last');NOSAVE=1;if(CUR&&CUR.sv){svApi('save',{d:{reset:1,_t:REALNOW()},pub:{}}).catch(()=>{}).finally(()=>location.reload());return;}location.reload();}});

/* ── 친구(서버 대신 이 컴퓨터의 dp-net에 저장 · 같은 이름 pg_*로 나중에 서버에 연결) ── */
const NET0=()=>({pub:{},fr:{},msg:[],post:[],gift:[],gb:{},trade:[],mkt:[]});
function NETDB(){try{return Object.assign(NET0(),JSON.parse(localStorage.getItem('dp-net')||'{}'));}catch(e){return NET0();}}
function NETAPI(fn,a){const N=NETDB(),put=()=>localStorage.setItem('dp-net',JSON.stringify(N)),me=CUR&&CUR.lid,now=Date.now(),nid=()=>now+'_'+Math.floor(rnd()*1e6);
  if(!me||me==='__local')throw new Error('local');
  switch(fn){
  case 'pg_pub_put':N.pub[me]=Object.assign({},a,{lid:me,code:myCode(me),t:now});put();return true;
  case 'pg_friend_add':{const t=Object.values(N.pub).find(p=>p.code===String(a.code||'').trim());if(!t)return {err:'none'};if(t.lid===me)return {err:'me'};N.fr[me]=N.fr[me]||[];N.fr[t.lid]=N.fr[t.lid]||[];if(N.fr[me].includes(t.lid))return {err:'dup'};N.fr[me].push(t.lid);N.fr[t.lid].push(me);put();return t;}
  case 'pg_friends':return (N.fr[me]||[]).map(l=>N.pub[l]).filter(Boolean);
  case 'pg_msg_send':N.msg.push({f:me,t:a.to,tx:String(a.tx).slice(0,80),d:now});put();return true;
  case 'pg_msgs':{const L=N.msg.filter(m=>(m.f===me&&m.t===a.with)||(m.f===a.with&&m.t===me));N.msg.forEach(m=>{if(m.t===me&&m.f===a.with)m.r=1;});put();return L;}
  case 'pg_threads':return (N.fr[me]||[]).map(l=>{const L=N.msg.filter(m=>(m.f===me&&m.t===l)||(m.f===l&&m.t===me));return {p:N.pub[l],last:L[L.length-1],un:L.filter(m=>m.t===me&&!m.r).length};}).filter(x=>x.p&&x.last).sort((x,y)=>y.last.d-x.last.d);
  case 'pg_posts':return N.post.slice(-40).reverse().map(p=>Object.assign({},p,{who:N.pub[p.f],mine:p.f===me,liked:(p.lk||[]).includes(me)}));
  case 'pg_post':N.post.push({id:nid(),f:me,tx:String(a.tx).slice(0,100),img:a.img&&String(a.img).length<60000?a.img:undefined,d:now,lk:[]});put();return true;
  case 'pg_rate':{N.rate=N.rate||{};const R=N.rate[a.lid]=N.rate[a.lid]||{},day=new Date(now+9*36e5).toISOString().slice(0,10);if(R[me]&&R[me].day===day)return false;R[me]={n:Math.max(1,Math.min(5,a.n|0)),day,d:now};put();return true;}
  case 'pg_rating':{const R=(N.rate||{})[a.lid||me]||{},v=Object.values(R);return {avg:v.length?v.reduce((x,y)=>x+y.n,0)/v.length:0,n:v.length};}
  case 'pg_best':{const mo=new Date(now+9*36e5).toISOString().slice(0,7);let best=null;Object.entries(N.rate||{}).forEach(([l,R])=>{const v=Object.values(R).filter(r=>r.day&&r.day.slice(0,7)===mo);if(!v.length)return;const avg=v.reduce((x,y)=>x+y.n,0)/v.length,sc=avg+v.length*.01;if(!best||sc>best.sc)best={lid:l,avg,n:v.length,sc,p:N.pub[l]};});return best;}
  case 'pg_post_like':{const p=N.post.find(q=>q.id===a.id);if(p){p.lk=p.lk||[];const i=p.lk.indexOf(me);i<0?p.lk.push(me):p.lk.splice(i,1);put();}return true;}
  case 'pg_gift_send':{const day=today();if(N.gift.filter(g=>g.f===me&&g.t===a.to&&g.day===day).length>=(a.max||1))return {err:'today'};N.gift.push({id:nid(),f:me,t:a.to,k:a.k,c:a.c,n:a.n||1,day,d:now});put();return true;}
  case 'pg_gifts':return N.gift.filter(g=>g.t===me&&!g.got).map(g=>Object.assign({},g,{who:N.pub[g.f]}));
  case 'pg_gift_take':{const g=N.gift.find(q=>q.id===a.id&&q.t===me&&!q.got);if(!g)return null;g.got=1;put();return g;}
  case 'pg_gb':return (N.gb[a.lid||me]||[]).slice().reverse().map(o=>Object.assign({},o,{who:N.pub[o.f]}));
  case 'pg_gb_write':{const L=N.gb[a.to]=N.gb[a.to]||[];L.push({f:me,tx:String(a.tx).slice(0,60),d:now});put();return true;}
  case 'pg_crew_take':{if(!(N.fr[me]||[]).includes(a.lid))return null;const k=KEY+':'+a.lid;try{const F=JSON.parse(localStorage.getItem(k)||'null');if(F&&F.crew){F.leave=(F.leave||[]).filter(x=>x.id!==a.id);F.leave.push({id:a.id,due:Date.now()/36e5+24,real:1,to:'friend',toN:a.toN||''});localStorage.setItem(k,JSON.stringify(F));}}catch(e){}return true;}
  case 'pg_planet_get':{if(!(N.fr[me]||[]).includes(a.lid))return null;try{return JSON.parse(localStorage.getItem(KEY+':'+a.lid)||'null');}catch(e){return null;}}
  case 'pg_trade_open':{if(!(N.fr[me]||[]).includes(a.to))return {err:'nofr'};const x={id:nid(),f:me,t:a.to,give:a.give||[],want:a.want||[],st:'open',d:now};N.trade.push(x);put();return x;}
  case 'pg_trade_list':return N.trade.filter(x=>(x.f===me&&!x.took)||(x.t===me&&x.st==='open')).map(x=>Object.assign({},x,{who:N.pub[x.f===me?x.t:x.f],mine:x.f===me})).reverse();
  case 'pg_trade_ok':{const x=N.trade.find(q=>q.id===a.id&&q.t===me&&q.st==='open');if(!x)return null;x.st='ok';x.dd=now;put();return x;}
  case 'pg_trade_no':{const x=N.trade.find(q=>q.id===a.id&&q.t===me&&q.st==='open');if(!x)return null;x.st='no';put();return true;}
  case 'pg_trade_cancel':{const x=N.trade.find(q=>q.id===a.id&&q.f===me&&q.st==='open');if(!x)return null;x.st='cancel';put();return x;}
  case 'pg_trade_take':{const x=N.trade.find(q=>q.id===a.id&&q.f===me&&q.st!=='open'&&!q.took);if(!x)return null;x.took=1;put();return x;}
  case 'pg_mkt_put':{const it=a.it||{},n=Math.max(1,Math.floor(it.n||1)),pr=Math.max(1,Math.floor(a.price||1));const x={id:nid(),f:me,it:{c:it.c,k:it.k,n},price:pr,st:'open',d:now};N.mkt.push(x);put();return x;}
  case 'pg_mkt_list':return N.mkt.filter(x=>x.st==='open'||(x.f===me&&!x.took)).map(x=>Object.assign({},x,{who:N.pub[x.f],mine:x.f===me})).reverse();
  case 'pg_mkt_buy':{const x=N.mkt.find(q=>q.id===a.id&&q.st==='open'&&q.f!==me);if(!x)return null;x.st='sold';x.by=me;x.dd=now;put();return x;}
  case 'pg_mkt_cancel':{const x=N.mkt.find(q=>q.id===a.id&&q.f===me&&q.st==='open');if(!x)return null;x.st='cancel';x.took=1;put();return x;}
  case 'pg_mkt_take':{const x=N.mkt.find(q=>q.id===a.id&&q.f===me&&q.st==='sold'&&!q.took);if(!x)return null;x.took=1;put();return x;}
  case 'pg_unread':return {msg:N.msg.filter(m=>m.t===me&&!m.r).length,gift:N.gift.filter(g=>g.t===me&&!g.got).length+N.trade.filter(x=>(x.t===me&&x.st==='open')||(x.f===me&&x.st!=='open'&&!x.took)).length+N.mkt.filter(x=>x.f===me&&x.st==='sold'&&!x.took).length};
  }return null;}
function pollNet(){if(isLocalAcc()||S.onb!=='done'||VISIT)return;NET.call('pg_unread').then(u=>{NETUN=u&&S.cfg.news!==false?u.msg+u.gift:0;updQuestBadge();
  if(u&&Array.isArray(u.leave)&&u.leave.length){S.leave=S.leave||[];u.leave.forEach(e=>{if(!e||!e.id)return;S.leave=S.leave.filter(x=>x.id!==e.id);S.leave.push(Object.assign({},e,{due:REALNOW()/36e5+24}));});save();}}).catch(()=>{});}
setInterval(pollNet,SV_ON?20000:5000);setTimeout(pollNet,1500);
const ago=d=>{const s=(Date.now()-d)/1000;return s<60?'방금':s<3600?Math.floor(s/60)+'분 전':s<86400?Math.floor(s/3600)+'시간 전':Math.floor(s/86400)+'일 전';};
const giftName=(c,k)=>c==='coin'?'🪙 코인':c==='el'?`${k} ${EL[k]||''}`:c==='mat'||!c?((MAT_ALL().find(q=>q.k===k)||{}).i||'')+' '+((MAT_ALL().find(q=>q.k===k)||{}).n||k):itName({c,k});
let FA={v:'list',who:null,pick:null,fl:[]};
async function friendHTML(){if(isLocalAcc())return `<h4>👥 친구</h4><div class="qc"><small>연습 모드에서는 친구 기능을 쓸 수 없어요. 계정으로 로그인해 주세요.</small></div>`;
  const tabs=[['list','👥 연락처'],['msg','💬 메시지'],['board','📰 커뮤니티'],['gift','🎁 선물함'],['gb','📖 방명록']],un=await NET.call('pg_unread')||{msg:0,gift:0},sel=k=>FA.v===k||(FA.v==='chat'&&k==='msg')||(FA.v==='prof'&&k==='list');
  let b=`<div class="fatabs">${tabs.map(([k,n])=>`<button class="${sel(k)?'on':''}" data-ta="fav" data-k="${k}">${n}${k==='msg'&&un.msg?`<i>${un.msg}</i>`:''}${k==='gift'&&un.gift?`<i>${un.gift}</i>`:''}</button>`).join('')}</div>`;
  const L=FA.fl=await NET.call('pg_friends')||[],who=L.find(p=>p.lid===FA.who);
  if(FA.v==='list'){const rt=await NET.call('pg_rating',{})||{avg:0,n:0},bs=await NET.call('pg_best',{});b+=`<div class="qc"><small>⭐ 내 행성 별점 <b>${rt.n?rt.avg.toFixed(1):'-'}</b> (${rt.n}명)</small>${bs&&bs.p?`<br><small>🏆 이달의 행성: <b>${esc(bs.p.planet)}</b> · ${esc(bs.p.name)} ★${bs.avg.toFixed(1)}</small>`:'<br><small>🏆 이달의 행성: 아직 별점이 없어요</small>'}</div>`;b+=`<div class="qc"><small>내 친구 번호 <b class="code">${myCode(CUR.lid)}</b></small><div class="row" style="margin-top:6px"><input id="faCode" class="tin" maxlength="6" inputmode="numeric" placeholder="친구 번호 6자리"><button class="tb" data-ta="fadd">추가</button></div></div>`;
    if(FA.pick){const p=L.find(q=>q.lid===FA.pick),own=[...Object.keys(S.el).filter(k=>S.el[k]>0).map(k=>['el',k,S.el[k]]),...MAT_ALL().filter(q=>(S.mat||{})[q.k]>0).map(q=>['mat',q.k,S.mat[q.k]])];
      b+=`<div class="qc gp"><b>🎁 ${esc(p?p.name:'')}에게 보낼 선물</b><br><small>친구마다 하루 한 번, 1개씩 보낼 수 있어요</small><div class="gpl">${own.map(([c,k,n])=>`<button class="tb" data-ta="gsend" data-c="${c}" data-k="${k}">${giftName(c,k)} <small>×${n}</small></button>`).join('')||'<small>가방이 비었어요</small>'}</div><button class="tb" data-ta="gpx">닫기</button></div>`;}
    b+=L.length?L.map(p=>`<div class="fcard" data-ta="fprof" data-k="${p.lid}"><img src="${facePhoto(p.look)}" alt=""><div class="fi"><b>${esc(p.name)}</b><small>🪐 ${esc(p.planet)} · Lv.${p.lv||1}</small></div><div class="fb"><button class="tb" data-ta="fgift" data-k="${p.lid}" aria-label="선물">🎁</button><button class="tb" data-ta="ftrade" data-k="${p.lid}" aria-label="교환">🔁</button></div></div>`).join(''):'<div class="qc"><small>아직 친구가 없어요. 친구에게 내 친구 번호를 알려 주거나, 친구 번호로 추가해 보세요.</small></div>';}
  else if(FA.v==='prof'&&who){const ok=((S.ship||{}).lv||0)>=10;b+=`<button class="tb" data-ta="fav" data-k="list">← 연락처</button><div class="idmini">${cardFront(who)}</div>
    <div class="fbtns"><button class="tb" data-ta="fchat" data-k="${who.lid}">💬 메시지</button><button class="tb" data-ta="fgbOf" data-k="${who.lid}">📖 방명록</button><button class="tb" data-ta="fgift" data-k="${who.lid}">🎁 선물</button><button class="tb" data-ta="fvisit" data-k="${who.lid}" ${ok?'':'disabled'}>🚀 놀러 가기</button></div>${ok?'':'<small>우주선을 Lv.10까지 고치면 놀러 갈 수 있어요</small>'}`;}
  else if(FA.v==='msg'){const T=await NET.call('pg_threads')||[];b+=T.length?T.map(t=>`<div class="fcard" data-ta="fchat" data-k="${t.p.lid}"><img src="${facePhoto(t.p.look)}" alt=""><div class="fi"><b>${esc(t.p.name)}</b><small>${esc(t.last.tx)}</small></div><div class="fb"><small>${ago(t.last.d)}</small>${t.un?`<i class="nb">${t.un}</i>`:''}</div></div>`).join(''):`<div class="qc"><small>아직 주고받은 메시지가 없어요. 연락처에서 친구를 눌러 💬 메시지를 보내 보세요.</small></div>`;}
  else if(FA.v==='chat'&&who){const M=await NET.call('pg_msgs',{with:who.lid})||[];b+=`<button class="tb" data-ta="fav" data-k="msg">← 메시지</button> <b>${esc(who.name)}</b><div class="chat">${M.map(m=>`<div class="bub ${m.f===CUR.lid?'me':''}">${esc(m.tx)}<small>${ago(m.d)}</small></div>`).join('')||'<small>첫 메시지를 보내 보세요</small>'}</div>
    <div class="row"><input id="faMsg" class="tin" maxlength="80" placeholder="메시지"><button class="tb" data-ta="fsend" data-k="${who.lid}">보내기</button></div>`;}
  else if(FA.v==='board'){const P=await NET.call('pg_posts')||[];b+=`<div class="qc"><div class="row"><input id="faPost" class="tin" maxlength="100" placeholder="모두에게 한마디"><button class="tb" data-ta="fpost">올리기</button></div></div>`+(P.map(p=>`<div class="qc post"><div class="row"><img src="${facePhoto(p.who&&p.who.look)}" alt=""><b>${esc(p.who?p.who.name:'?')}</b><small>🪐 ${esc(p.who?p.who.planet:'')} · ${ago(p.d)}</small></div><div>${esc(p.tx)}</div>${p.img&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.img)?`<img class="pimg" src="${p.img}" alt="사진">`:''}<button class="tb lk ${p.liked?'on':''}" data-ta="flike" data-k="${p.id}">${p.liked?'♥':'♡'} ${(p.lk||[]).length}</button></div>`).join('')||'<div class="qc"><small>아직 글이 없어요</small></div>');}
  else if(FA.v==='gift'){const G=await NET.call('pg_gifts')||[];b+=G.length?G.map(g=>`<div class="fcard"><img src="${facePhoto(g.who&&g.who.look)}" alt=""><div class="fi"><b>${esc(g.who?g.who.name:'?')}</b><small>${g.gm?'👑 ':''}${giftName(g.c,g.k)} ×${g.n} · ${ago(g.d)}${g.note?'<br>💌 '+esc(g.note):''}</small></div><div class="fb"><button class="tb" data-ta="gtake" data-k="${g.id}">받기</button></div></div>`).join(''):'<div class="qc"><small>받은 선물이 없어요</small></div>';}
  else if(FA.v==='gb'){const of=FA.gbOf&&L.find(p=>p.lid===FA.gbOf),G=await NET.call('pg_gb',{lid:of?of.lid:CUR.lid})||[];
    b+=of?`<button class="tb" data-ta="fprof" data-k="${of.lid}">← ${esc(of.name)}</button> <b>${esc(of.name)}의 방명록</b><div class="row" style="margin:6px 0"><input id="faGb" class="tin" maxlength="60" placeholder="방명록에 남길 말"><button class="tb" data-ta="fgbw" data-k="${of.lid}">남기기</button></div>`:`<div class="qc"><small>내 행성 방명록 · 친구가 놀러 오거나 연락처에서 남겨요</small></div>`;
    b+=G.map(o=>`<div class="qc post"><div class="row"><img src="${facePhoto(o.who&&o.who.look)}" alt=""><b>${esc(o.who?o.who.name:'?')}</b><small>${ago(o.d)}</small></div><div>${esc(o.tx)}</div></div>`).join('')||'<div class="qc"><small>아직 남긴 글이 없어요</small></div>';}
  else{FA.v='list';return friendHTML();}
  return b;}
function refreshFriend(){if($('#term').hidden||termApp!=='friend')return;friendHTML().then(h=>{const x=$('#faBox');if(x){x.innerHTML=h;const c=x.querySelector('.chat');if(c)c.scrollTop=c.scrollHeight;}}).catch(()=>{});}
async function friendAct(a,b){const k=b.dataset.k,val=id=>{const i=$('#'+id);return i?i.value.trim():'';};
  if(a==='fav'){FA.v=k;FA.pick=null;if(k==='gb')FA.gbOf=null;}
  else if(a==='fadd'){const c=val('faCode');if(!/^\d{6}$/.test(c)){toast('친구 번호 6자리를 적어 주세요');return;}const r=await NET.call('pg_friend_add',{code:c});
    if(!r||r.err){toast(r&&r.err==='me'?'내 친구 번호예요':r&&r.err==='dup'?'이미 친구예요':'그 번호의 친구를 찾지 못했어요',1800);return;}toast(`👥 <b>${esc(r.name)}</b>와(과) 친구가 되었어요!`,2000);}
  else if(a==='fprof'){FA.v='prof';FA.who=k;}
  else if(a==='fgift'){FA.v='list';FA.pick=k;}else if(a==='gpx'){FA.pick=null;}
  else if(a==='gsend'){const c=b.dataset.c,src=c==='el'?S.el:S.mat;if(!(src[k]>0))return;const r=await NET.call('pg_gift_send',{to:FA.pick,k,c,n:1,max:hasPerk('wing')?2:1});if(r&&r.err){toast('오늘은 이미 선물을 보냈어요<br><small>내일 또 보낼 수 있어요</small>',2000);return;}src[k]--;save();toast(`🎁 ${giftName(c,k)}을(를) 보냈어요!`,1800);FA.pick=null;}
  else if(a==='ftrade'){toast('🔁 레시피북 교환·거래는 서버를 연결하면 열려요<br><small>속임수를 막으려면 서버에서 확인해야 해요</small>',2400);return;}
  else if(a==='fchat'){FA.v='chat';FA.who=k;}
  else if(a==='fsend'){const t=val('faMsg');if(!t)return;await NET.call('pg_msg_send',{to:k,tx:t});}
  else if(a==='fpost'){const t=val('faPost');if(!t)return;await NET.call('pg_post',{tx:t});}
  else if(a==='flike'){await NET.call('pg_post_like',{id:k});}
  else if(a==='gtake'){const g=await NET.call('pg_gift_take',{id:k});if(g){if(g.c==='coin'){S.coins+=g.n;updHud();}else if(g.c==='el')addEl(g.k,g.n);else if(g.c==='mat'||!g.c)addMat(g.k,g.n);else itAdd({c:g.c,k:g.k},g.n);save();toast(`🎁 ${giftName(g.c,g.k)} ×${g.n}을(를) 받았어요!`,1800);pollNet();}}
  else if(a==='fgbOf'){FA.v='gb';FA.gbOf=k;}
  else if(a==='fgbw'){const t=val('faGb');if(!t)return;await NET.call('pg_gb_write',{to:k,tx:t});toast('📖 방명록에 남겼어요',1400);}
  else if(a==='fvisit'){visitFriend(k);return;}
  refreshFriend();}
$('#tScr').addEventListener('keydown',e=>{if(e.key!=='Enter')return;const i=e.target.closest('input');if(!i)return;const btn=i.parentElement.querySelector('[data-ta]');if(btn)btn.click();});

/* ── 우주선 여행: Lv.10 → 친구 행성 고르기 → 이륙 → 착륙 · 구경하고 방명록 · 돌아가기 ── */
/* 우주선 이착륙: 꼬리를 축으로 코를 하늘로 세우고 → 점화(불꽃·연기·떨림) → 점점 빨라지며 위로 · 착륙은 거꾸로 */
const SH_TAIL=new THREE.Vector3(0,2,-4.7),Z3=new THREE.Vector3(0,0,1);
function shipFlame(sh,on){if(!sh.userData.fl){const g=new THREE.Group(),mk=(r,h,c,o)=>{const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,12),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,fog:false}));m.rotation.x=-Math.PI/2;m.position.z=-h/2;return m;};
    g.add(mk(1.05,4.2,0xff7a20,.75),mk(.75,3,0xffc040,.9),mk(.42,1.8,0xfff6d0,1));g.position.set(0,2,-4.5);sh.add(g);sh.userData.fl=g;}sh.userData.fl.visible=on;}
function flick(sh,k){const f=sh.userData.fl;if(f){const s=(.7+rnd()*.45)*k;f.scale.set(.9+rnd()*.2,.9+rnd()*.2,Math.max(.05,s));}}
function shipPose(sh,up,gp){const q0=sh.quaternion.clone(),p0=sh.position.clone(),tailW=p0.clone().add(SH_TAIL.clone().applyQuaternion(q0)),qV=new THREE.Quaternion().setFromUnitVectors(Z3,up);
  const ly=new THREE.Vector3(0,1,0).applyQuaternion(qV),want=new THREE.Vector3(0,0,-1).applyQuaternion(q0).projectOnPlane(up).normalize();qV.premultiply(new THREE.Quaternion().setFromAxisAngle(up,Math.atan2(new THREE.Vector3().crossVectors(ly,want).dot(up),ly.dot(want))));
  const place=(q,t)=>{sh.quaternion.copy(q);sh.position.copy(t).sub(SH_TAIL.clone().applyQuaternion(q));};return {q0,p0,tailW,gp,qV,place,up};}
const easeIO=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
function ringDust(fx,gp,up,r,col){const a=rnd()*6.28,t=new THREE.Vector3(1,0,0).projectOnPlane(up);if(t.lengthSq()<.01)t.set(0,0,1).projectOnPlane(up);t.normalize();const b=new THREE.Vector3().crossVectors(up,t);fx(gp.clone().addScaledVector(t,Math.cos(a)*r).addScaledVector(b,Math.sin(a)*r).addScaledVector(up,.3),col);}
/* 이륙(행성) */
/* 우주선 문: 오른쪽 옆구리 · 바깥으로 열림 · 타고 내릴 때 캐릭터가 문으로 뛰어오름/뛰어내림 */
const SH_DOOR=new THREE.Vector3(1.62,1.75,.6),SH_STEP=new THREE.Vector3(3.6,0,.6);
function shipDoor(sh){if(sh.userData.door)return sh.userData.door;const hole=vmesh(new Geo().add(BOX(.08,1.35,1.0),'#1a1a28').build());hole.position.set(1.6,1.75,.6);sh.add(hole);
  const hinge=new THREE.Group();hinge.position.set(1.66,1.75,1.1);const pn=vmesh(new Geo().add(BOX(.12,1.4,1.0),'#c8ced8',{p:[0,0,-.5]}).add(CYL(.17,.17,.05,12),'#5ac8f0',{p:[.06,.25,-.5],r:[0,0,Math.PI/2]}).add(BOX(.06,.12,.3),'#5a5a6a',{p:[.07,-.2,-.82]}).build());hinge.add(pn);sh.add(hinge);
  return sh.userData.door={hinge,hole};}
const doorTo=(sh,open,ms=350)=>{const d=shipDoor(sh),a0=d.hinge.rotation.y,a1=open?-1.75:0;return tween(ms,u=>d.hinge.rotation.y=lerp(a0,a1,easeIO(u)));};
const hop=(c,from,to,up,ms,s0,s1,setFx)=>new Promise(res=>{let t=0;setFx((cc,dt)=>{t+=dt*1000;const u=Math.min(1,t/ms);cc.g.position.copy(from).lerp(to,u).addScaledVector(up,Math.sin(u*Math.PI)*1.6);cc.g.scale.setScalar(Math.max(.01,lerp(s0,s1,u)));if(u>=1){setFx(null);res();}});});
/* 행성: 걸어가서 → 문 열림 → 뛰어 타기 → 문 닫힘 */
async function boardShip(sh){const P=PL,d=shipDoor(sh);sh.updateMatrixWorld(true);const step=sh.localToWorld(SH_STEP.clone()).normalize(),door=sh.localToWorld(SH_DOOR.clone());
  P.target=step.clone();const t0=performance.now();while(P.target&&performance.now()-t0<4500)await wait(50);P.target=null;
  faceTo(door.clone().sub(P.me.g.position));await doorTo(sh,true);await wait(120);
  const up=P.pos.clone(),from=P.me.g.position.clone();await hop(P.me,from,door,up,600,1,.35,f=>P.meFx=f);P.me.g.visible=false;P.me.g.scale.setScalar(1);await doorTo(sh,false,300);}
/* 행성: 착륙 뒤 → 문 열림 → 뛰어 내리기 → 그 자리에서 다시 걷기 */
async function leaveShip(sh){const P=PL;sh.updateMatrixWorld(true);const step=sh.localToWorld(SH_STEP.clone()).normalize(),door=sh.localToWorld(SH_DOOR.clone());
  P.pos.copy(step);P.fwd.copy(step.clone().sub(sh.position.clone().normalize())).projectOnPlane(P.pos).normalize();if(P.fwd.lengthSq()<.5)P.fwd.set(1,0,0).projectOnPlane(P.pos).normalize();
  await doorTo(sh,true);const to=step.clone().multiplyScalar(surfR(step)-.1);P.me.g.visible=true;await hop(P.me,door,to,step,600,.35,1,f=>P.meFx=f);P.me.g.scale.setScalar(1);await doorTo(sh,false,300);}
async function shipUp(sh){const P=PL,up=sh.position.clone().normalize(),p0=sh.position.clone();P.target=null;
  if(sh.userData.stand){const q0=sh.quaternion.clone(),gp=p0.clone().add(SH_TAIL.clone().applyQuaternion(q0)),place=t=>sh.position.copy(t).sub(SH_TAIL.clone().applyQuaternion(q0)),fx=(p,c)=>dust(p,up,c,1);
    await ladderBoard(sh,P.me,f=>P.meFx=f,async b=>{P.target=b.clone().normalize();const t0=performance.now();while(P.target&&performance.now()-t0<4500)await wait(50);P.target=null;faceTo(sh.position.clone().sub(P.me.g.position));P.camLook=ladW(sh,-1.5);});
    shipFlame(sh,true);P.camLook=p0.clone().addScaledVector(up,4);
    await tween(1100,u=>{place(gp.clone().addScaledVector(new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).projectOnPlane(up),.12*u));flick(sh,.35+u*.6);if(rnd()<.9)ringDust(fx,gp,up,1.2+u*4,0xe8e4dc);});
    await tween(2000,u=>{const h=Math.pow(u,2.4)*90;place(gp.clone().addScaledVector(up,h));flick(sh,1+u*.6);if(rnd()<.8)dust(sh.position.clone().add(SH_TAIL.clone().applyQuaternion(q0)).addScaledVector(up,-1.5),up,0xdddddd,1);if(u<.4&&rnd()<.7)ringDust(fx,gp,up,3+u*8,0xe0dcd4);P.camLook=p0.clone().addScaledVector(up,7+Math.min(h*.75,34));});
    await fadeTo(1,true,300);shipFlame(sh,false);sh.quaternion.copy(q0);sh.position.copy(p0);P.camLook=null;P.me.g.visible=true;return;}
  await boardShip(sh);
  const O=shipPose(sh,up,up.clone().multiplyScalar(surfR(up)+.1)),fx=(p,c)=>dust(p,up,c,1);P.camLook=p0.clone().addScaledVector(up,3);
  await tween(1000,u=>{const e=easeIO(u);O.place(O.q0.clone().slerp(O.qV,e),O.tailW.clone().lerp(O.gp,e));P.camLook=p0.clone().addScaledVector(up,3+e*4);});
  shipFlame(sh,true);
  await tween(1100,u=>{O.place(O.qV,O.gp.clone().addScaledVector(new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).projectOnPlane(up),.12*u));flick(sh,.35+u*.6);if(rnd()<.9)ringDust(fx,O.gp,up,1.2+u*4,0xe8e4dc);});
  await tween(2000,u=>{const h=Math.pow(u,2.4)*90;O.place(O.qV,O.gp.clone().addScaledVector(up,h));flick(sh,1+u*.6);if(rnd()<.8)dust(sh.position.clone().add(SH_TAIL.clone().applyQuaternion(sh.quaternion)).addScaledVector(up,-1.5),up,0xdddddd,1);if(u<.4&&rnd()<.7)ringDust(fx,O.gp,up,3+u*8,0xe0dcd4);P.camLook=p0.clone().addScaledVector(up,7+Math.min(h*.75,34));});
  await fadeTo(1,true,300);shipFlame(sh,false);sh.quaternion.copy(O.q0);sh.position.copy(p0);P.camLook=null;P.me.g.visible=true;}
/* 착륙(행성): 꼬리부터 내려와 불꽃으로 감속 → 닿으면 먼지 → 천천히 눕기 */
async function shipDown(sh){const P=PL,up=sh.position.clone().normalize(),p0=sh.position.clone();P.me.g.visible=false;
  if(sh.userData.stand){const q0=sh.quaternion.clone(),gp=p0.clone().add(SH_TAIL.clone().applyQuaternion(q0)),place=t=>sh.position.copy(t).sub(SH_TAIL.clone().applyQuaternion(q0)),fx=(p,c)=>dust(p,up,c,1);
    shipFlame(sh,true);place(gp.clone().addScaledVector(up,70));P.camLook=p0.clone().addScaledVector(up,40);
    fadeTo(0,true,400);await tween(2300,u=>{const e=1-Math.pow(1-u,3),h=(1-e)*70;place(gp.clone().addScaledVector(up,h));flick(sh,.5+(1-u)*.8);P.camLook=p0.clone().addScaledVector(up,7+Math.min(h*.75,34));if(h<10&&rnd()<.9)ringDust(fx,gp,up,1.5+(10-h)*.5,0xe8e0d0);});
    shipFlame(sh,false);sh.position.copy(p0);for(let i=0;i<14;i++)ringDust(fx,gp,up,2+rnd()*3,0xe8e0d0);await wait(400);
    const base=ladW(sh,-4.7,LAD_X+1.3).normalize();P.pos.copy(base);faceTo(sh.position.clone().sub(base.clone().multiplyScalar(PR)));P.camLook=ladW(sh,-1.5);
    await ladderLeave(sh,P.me,f=>P.meFx=f,w=>{P.pos.copy(w.clone().normalize());});P.fwd.negate();P.camLook=null;P.target=P.pos.clone().addScaledVector(P.fwd,5/PR).normalize();await wait(1000);P.target=null;return;}
  const O=shipPose(sh,up,up.clone().multiplyScalar(surfR(up)+.1)),fx=(p,c)=>dust(p,up,c,1);shipFlame(sh,true);O.place(O.qV,O.gp.clone().addScaledVector(up,70));P.camLook=p0.clone().addScaledVector(up,40);
  fadeTo(0,true,400);await tween(2300,u=>{const e=1-Math.pow(1-u,3),h=(1-e)*70;O.place(O.qV,O.gp.clone().addScaledVector(up,h));flick(sh,.5+(1-u)*.8);P.camLook=p0.clone().addScaledVector(up,7+Math.min(h*.75,34));if(h<10&&rnd()<.9)ringDust(fx,O.gp,up,1.5+(10-h)*.5,0xe8e0d0);});
  shipFlame(sh,false);for(let i=0;i<14;i++)ringDust(fx,O.gp,up,2+rnd()*3,0xe8e0d0);await wait(350);
  await tween(1000,u=>{const e=easeIO(u);O.place(O.qV.clone().slerp(O.q0,e),O.gp.clone().lerp(O.tailW,e));P.camLook=p0.clone().addScaledVector(up,7-e*4);});
  sh.quaternion.copy(O.q0);sh.position.copy(p0);P.camLook=null;await leaveShip(sh);}
function addOwner(){const p=VISIT.pub,c=makeChar(Object.assign({},DEF.look,p.look||{}));PL.scene.add(c.g);const ax=new THREE.Vector3(1,0,0).cross(PL.pos).normalize(),pos=PL.pos.clone().applyAxisAngle(ax,4/PR).normalize();
  const o={v:{id:'__owner',n:p.name,look:p.look,say:['어서 와! 내 행성 어때?','천천히 구경하고 가~','방명록도 남겨 줘!'],fav:'H',lv:1},c,pos,fwd:PL.pos.clone().sub(pos).projectOnPlane(pos).normalize(),t:2,walk:0};PL.vill.push(o);return o;}
async function visitFriend(lid){if(ACT.busy||VISIT)return;if(((S.ship||{}).lv||0)<10){toast('🚀 우주선을 Lv.10까지 고쳐야 친구 행성에 갈 수 있어요',2200);return;}
  const fs=await NET.call('pg_planet_get',{lid}),pub=(await NET.call('pg_friends')||[]).find(p=>p.lid===lid);if(!fs||!pub||!fs.seed){toast('친구 행성을 불러오지 못했어요',2000);return;}
  closeTerm();bagOpen=false;WB.open=false;pSub='walk';document.querySelectorAll('#pSeg button').forEach(x=>x.classList.toggle('on',x.dataset.s==='walk'));if(curTab!=='planet')setTabRaw('planet');
  ACT.busy=1;cine(true);await shipUp(PL.ship);updShip();
  VISIT={me:S,pl:Object.assign({},PL),stg:STG,pub,lid};Object.keys(PL).forEach(k=>delete PL[k]);
  S=Object.assign(JSON.parse(JSON.stringify(DEF)),JSON.parse(JSON.stringify(fs)));S.look=Object.assign({},DEF.look,S.look);['sub','dex','bookDup','mat','fr','items','bld'].forEach(k=>S[k]=S[k]||{});S.cfg=VISIT.me.cfg;S.tut=VISIT.me.tut;
  initPlanet();PL.scene.remove(PL.me.g);PL.me=makeChar(VISIT.me.look);PL.scene.add(PL.me.g);const ow=addOwner();
  const vs=vmesh(shipGeo(shipLook(VISIT.me)));dressShip(vs,VISIT.me);{const rt=new THREE.Vector3().crossVectors(PL.fwd,PL.pos).normalize();vs.userData.dir=PL.pos.clone().addScaledVector(rt,9/PR).addScaledVector(PL.fwd,6/PR).normalize();}PL.scene.add(vs);placeOnSphere(vs,vs.userData.dir,.6,0);setStand(vs);PL.visShip=vs;
  setTabRaw('planet');await shipDown(vs);cine(false);ACT.busy=0;ACT.k='';say(ow,`어서 와, 동기 ${esc(VISIT.me.look.name)}! 협회 견습생끼리 여기서 만나네. 내 행성 ${esc(pub.planet)}이야`);toast(`🚀 ${esc(pub.planet)}에 도착했어요!<br><small>같은 Sci-Bank 테라포밍 협회 견습생 ${esc(pub.name||'친구')}의 행성이에요</small>`,3000);renderPanel();}
async function visitHome(){if(!VISIT||ACT.busy)return;ACT.busy=1;cine(true);if(bubbleEl){bubbleEl.remove();bubbleEl=null;bubbleOn=null;}await shipUp(PL.visShip);
  try{PL.G.dispose();PL.water.geometry.dispose();}catch(e){}
  Object.keys(PL).forEach(k=>delete PL[k]);Object.assign(PL,VISIT.pl);S=VISIT.me;STG=VISIT.stg;loadTerra();loadBridges();SC.planet=PL;VISIT=null;setTabRaw('planet');syncVillagers();
  await shipDown(PL.ship);updShip();cine(false);ACT.busy=0;ACT.k='';toast('🏠 우리 행성에 돌아왔어요',1800);renderPanel();}
function visitPanel(){const p=VISIT.pub;return `<div class="row" style="justify-content:space-between"><h3 style="margin:0">🪐 ${esc(p.planet)} 구경 중</h3><button class="pbtn mini on" data-a="vHome">🚀 우리 행성으로</button></div><small>${esc(p.name)}의 행성 · Lv.${p.lv||1}</small>
  <div class="row" style="margin-top:6px"><input id="vGb" class="pin" maxlength="60" placeholder="방명록에 남길 말"><button class="pbtn mini" data-a="vGb">📖 남기기</button></div><div class="row" style="margin-top:6px"><small>⭐ 이 행성 별점 주기</small>${[1,2,3,4,5].map(n=>`<button class="pbtn mini" data-a="rate" data-k="${n}">${'★'.repeat(n)}</button>`).join('')}</div>${fwRow()}<p class="hint">바닥을 누르면 걸어가요 · 친구를 누르면 이야기해요 · 친구 행성 주민의 부탁을 3번 들어주면 우리 행성으로 데려올 수 있어요 (친구 행성에서는 떠나요)</p>`;}

/* ═════ 상점 · 교환소: 친구가 생기면 지을 수 있음 · 안에 점원 로봇(휴머노이드) · 말 걸면 사고팔기 / 친구와 교환 ═════ */
const IT_CAT={mat:'재료',sea:'해양생물',el:'원소',sub:'물질',book:'레시피북',furn:'가구·소품',cloth:'옷·패션 소품'};
const itBag=c=>c==='cloth'?clBag():c==='furn'?(S.items=S.items||{}):c==='items'?(S.items=S.items||{}):c==='mat'?(S.mat=S.mat||{}):c==='sea'?(S.sea=S.sea||{}):c==='el'?S.el:c==='sub'?(S.sub=S.sub||{}):(S.bookDup=S.bookDup||{});
const itHave=it=>itBag(it.c)[it.k]||0;
function itAdd(it,n){if(it.c==='book'&&n>0){for(let i=0;i<n;i++)gotBook(it.k);return;}const b=itBag(it.c);b[it.k]=(b[it.k]||0)+n;if(it.c==='cloth'&&n<0)lookFix();}
function itName(it){if(it.c==='cloth'){const q=SEW.find(x=>x.k===it.k);return q?`${SEW_G[q.g][0]} ${q.n}`:it.k;}if(it.c==='furn')return `${FURN.find(q=>q.id===it.k&&q.g==='prop')?'🏡':'🪑'} ${(ITEMS[it.k]||{}).n||it.k}`;if(it.c==='items'){const f=FLS.find(q=>q.t===it.k);return f?`${f.i} ${f.n} 씨앗`:(ITEMS[it.k]||{}).n||it.k;}if(it.c==='el')return `⚛ ${it.k} ${EL[it.k]||''}`;if(it.c==='book')return `📜 ${(ITEMS[it.k]||{}).n||it.k} 레시피북`;if(it.c==='sub'){const r=RECIPES.find(x=>x.k===it.k);return `🧪 ${r?r.n:it.k}`;}
  const q=(it.c==='sea'?SEA_POOL:MAT_ALL()).find(x=>x.k===it.k)||{i:'',n:it.k};return `${q.i} ${q.n}`;}
function itCatalog(c){return c==='cloth'?SEW.map(q=>q.k):c==='furn'?FURN.map(q=>q.id):c==='el'?Object.keys(EL):c==='mat'?MAT_ALL().map(q=>q.k):c==='sea'?SEA_POOL.map(q=>q.k):c==='sub'?RECIPES.map(r=>r.k):Object.keys(ITEMS).filter(k=>ITEMS[k].cat);}
function itOwned(c){const b=itBag(c);return itCatalog(c).filter(k=>(b[k]||0)>0);}
/* 값(코인): 팔 때 값 · 살 때는 3배 (제가 정한 값) */
function priceOf(it){if(it.c==='cloth'){const q=SEW.find(x=>x.k===it.k);return q&&q.u?30:q&&(q.s||Object.keys(q.c).some(m=>m.startsWith('xm_')))?18:12;}if(it.c==='furn'){const q=FURN.find(x=>x.id===it.k);return q?Math.max(5,Math.round(Object.entries(furnCost(q)).reduce((a,[k,n])=>a+priceOf({c:'mat',k})*n,0)*1.5)):10;}if(it.c==='items')return isFl(it.k)?5:10;if(it.c==='el')return 2;if(it.c==='sea')return 6;if(it.c==='book')return 10;if(it.c==='sub')return 4;const k=it.k;
  return k==='stone'||k==='gravel'?1:k==='log'||k.startsWith('soil')?2:k.startsWith('gem')?20:k==='relic'?25:k==='meteor'?15:k==='fossil'?8:k==='bossKey'?30:MIN_POOL.some(q=>q.k===k)?5:3;}
const SHOP_BUY=()=>[{c:'mat',k:'stone'},{c:'mat',k:'log'},{c:'mat',k:planetSoil().k},{c:'sub',k:'H2O'},...['H','O','C','N'].map(k=>({c:'el',k})),...FLAME.map(f=>({c:'el',k:f[0]})),...FLS.filter(f=>f.t!=='flower').map(f=>({c:'items',k:f.t}))];
const buyPrice=it=>Math.max(3,Math.round(priceOf(it)*(hasPerk('fox')?2.4:3)));
const SHOP={who:'shop',mc:'mat',mk:'',mn:1,mp:0,mkl:null,tab:'buy',to:'',give:[],want:[],gc:'mat',gk:'',wc:'mat',wk:'',trl:null,busy:0};
let FRL=[],FRN=0;
function pollFriends(){if(isLocalAcc()||S.onb!=='done')return;NET.call('pg_friends').then(L=>{FRL=L||[];const n=FRL.length;if(n!==FRN){FRN=n;if(curTab==='planet'&&!bagOpen)renderPanel();}}).catch(()=>{});}
setInterval(pollFriends,SV_ON?30000:6000);setTimeout(pollFriends,1200);
/* 점원 로봇: 캐릭터 몸 + 은빛 얼굴판 + 안테나 */
function makeClerk(){const c=makeChar({name:'로비',skin:'#dfe6ee',hair:'#5ad0e0',hs:'short',fit:'overall',shirt:'#3a4a7a',pants:'#ffd84a',hat:'none',hatC:'#ff8a3d',eye:'#3ad0ff'});
  const an=vmesh(new Geo().add(CYL(.05,.05,.7,6),'#9aa4b0',{p:[0,.35,0]}).add(SPH(.14,10,8),'#ff8a3d',{p:[0,.75,0],j:0}).build());an.position.set(0,1.85,0);c.head.add(an);
  const ear=vmesh(new Geo().add(CYL(.22,.22,.16,12),'#9aa4b0',{r:[0,0,Math.PI/2]}).build());[-1,1].forEach(s=>{const e=ear.clone();e.position.set(s*1.02,.95,0);c.head.add(e);});c.ant=an;return c;}
/* 원래 게임(2D 테라포밍 플래닛)에서 원소·물질·아이템만 한 번 옮기기 · Sci-Bank 서버는 읽기만 함(pg_load) */
const OLD_SB={url:'https://rltgdzwwakvjjvpotpsi.supabase.co',key:'sb_publishable_GzUR51uT4V0HuXVpWcuiAQ_95EaC9iY'};
async function oldLoad(){if(!CUR||!CUR.token)return null;try{const r=await fetch(OLD_SB.url+'/rest/v1/rpc/pg_load',{method:'POST',headers:{'Content-Type':'application/json',apikey:OLD_SB.key},body:JSON.stringify({t:CUR.token})});if(!r.ok)return null;const t=await r.text();return t?JSON.parse(t):null;}catch(e){return null;}}
function oldPack(d){const pk=(o,ok)=>Object.fromEntries(Object.entries(o||{}).filter(([k,n])=>ok(k)&&n>0).map(([k,n])=>[k,Math.min(999,Math.floor(n))]));
  return {el:pk(d&&d.inv,k=>k in EL),sub:pk(d&&d.subs,k=>RECIPES.some(r=>r.k===k)),items:pk(d&&d.items,k=>k in ITEMS&&!isTile(k))};}
const packN=o=>Object.values(o).reduce((a,b)=>a+b,0);
let MIGR_BUSY=0,OLDP=null;
const oldGet=()=>OLDP||(OLDP=oldLoad().then(d=>({d,P:oldPack(d)})));
const packTot=P=>packN(P.el)+packN(P.sub)+packN(P.items);
function packLines(P){const line=(o,nm,f)=>{const L=Object.entries(o);return L.length?`<br>· ${nm} ${L.length}종 ${packN(o)}개 <small>(${L.slice(0,4).map(([k,c])=>f(k)+' '+c).join(', ')}${L.length>4?' …':''})</small>`:'';};
  return line(P.el,'원소',q=>q)+line(P.sub,'물질',q=>(RECIPES.find(r=>r.k===q)||{}).n||q)+line(P.items,'아이템',q=>ITEMS[q].n);}
/* 기존 가입자: 새로 시작하기 / 기존 행성에서 재료만 받아오기 */
async function askMigrate(){if(!CUR||!(CUR.sb||CUR.sv)||S.migr||VISIT)return;const {d,P}=await oldGet();const n=packTot(P);if(!d||!n){if(d){S.migr={none:1};save();}return;}
  const k=await holoSay(`Sci-Bank 계정에 <b>원래 테라포밍 플래닛</b> 행성 기록이 있어요!${packLines(P)}<br><br>어떻게 시작할까요?`,['🌱 새로 시작하기','📦 기존 행성에서 재료만 받아오기']);holoHide();
  S.migr=k===1?{pend:1,pack:P,t:Date.now()}:{fresh:1,t:Date.now()};save();}
/* 설정에서 나중에 받기 */
async function offerMigrate(){if(MIGR_BUSY||VISIT||(S.migr&&(S.migr.done||S.migr.pend)))return;MIGR_BUSY=1;
  try{OLDP=null;const {d,P}=await oldGet();if(!packTot(P)){toast(d?'원래 게임에 가져올 재료가 없어요':'원래 게임 기록을 불러오지 못했어요<br><small>Sci-Bank 로그인과 인터넷 연결을 확인해 주세요</small>',2400);return;}
    S.migr={pend:1,pack:P,t:Date.now()};save();if(curTab!=='planet')setTab('planet');await wait(300);supplyDrop();}finally{MIGR_BUSY=0;}}
/* 보급 상자: 하늘에서 역추진하며 내려옴 → 가까이 가서 📦 열기 → 가방으로 */
function makeSupply(){const g=new THREE.Group();
  const box=vmesh(new Geo().add(BOX(2.6,2.1,2.6),'#c8ced8',{p:[0,1.05,0]}).add(BOX(2.7,.32,2.7),'#ff8a3d',{p:[0,.35,0]}).add(BOX(2.7,.32,2.7),'#ff8a3d',{p:[0,1.75,0]})
    .add(BOX(.9,.9,.06),'#3a4a7a',{p:[0,1.05,1.31]}).add(BOX(.5,.5,.07),'#ffd84a',{p:[0,1.05,1.33]}).add(BOX(.12,1.7,.12),'#8a8f9e',{p:[1.3,1.05,1.3]}).add(BOX(.12,1.7,.12),'#8a8f9e',{p:[-1.3,1.05,1.3]}).add(BOX(.12,1.7,.12),'#8a8f9e',{p:[1.3,1.05,-1.3]}).add(BOX(.12,1.7,.12),'#8a8f9e',{p:[-1.3,1.05,-1.3]})
    .add(CYL(.25,.35,.35,8),'#5a5f6e',{p:[1.05,-.1,1.05]}).add(CYL(.25,.35,.35,8),'#5a5f6e',{p:[-1.05,-.1,1.05]}).add(CYL(.25,.35,.35,8),'#5a5f6e',{p:[1.05,-.1,-1.05]}).add(CYL(.25,.35,.35,8),'#5a5f6e',{p:[-1.05,-.1,-1.05]}).build());box.position.y=.28;g.add(box);
  const lidH=new THREE.Group();lidH.position.set(0,2.45,-1.3);const lid=vmesh(new Geo().add(BOX(2.75,.35,2.75),'#a8b0bc',{p:[0,0,1.3]}).add(BOX(1.6,.12,.3),'#ff8a3d',{p:[0,.2,1.3]}).build());lidH.add(lid);g.add(lidH);
  const bc=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),new THREE.MeshBasicMaterial({color:0xff5040}));bc.position.set(0,2.85,0);g.add(bc);
  const fl=new THREE.Group();[[1.05,1.05],[-1.05,1.05],[1.05,-1.05],[-1.05,-1.05]].forEach(([x,z])=>{[[.3,1.6,0xff7a20,.8],[.18,1,0xfff0b0,1]].forEach(([r,h,c,o])=>{const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,10),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,fog:false}));m.rotation.x=Math.PI;m.position.set(x,-.3-h/2,z);fl.add(m);});});g.add(fl);
  g.userData={lidH,bc,fl};return g;}
function addSupply(dir){const P=PL,g=makeSupply(),up=dir.clone().normalize();P.scene.add(g);gateBasis(g,up,P.pos.clone().sub(up).projectOnPlane(up).lengthSq()>1e-6?P.pos.clone().sub(up).projectOnPlane(up):new THREE.Vector3(1,0,0).projectOnPlane(up));g.position.copy(up).multiplyScalar(surfR(up));g.userData.dir=up;g.userData.fl.visible=false;P.supply=g;return g;}
async function supplyDrop(){const P=PL;if(!S.migr||!S.migr.pend||P.supply||VISIT)return;
  if(S.migr.p){const g=addSupply(new THREE.Vector3(...S.migr.p));g.userData.landed=1;return;}
  ACT.busy=1;cine(true);P.target=null;let d=null;for(const dd of [7,9,5]){for(const deg of [90,-90,60,-60,120,-120,180,30,-30,0]){const f=P.fwd.clone().applyAxisAngle(P.pos,deg*Math.PI/180),ax=new THREE.Vector3().crossVectors(P.pos,f).normalize(),q=P.pos.clone().applyAxisAngle(ax,dd/PR).normalize();if((STG===0||hgt(q)>.6)&&!hitDeco(q)&&(!P.ship||q.angleTo(P.ship.userData.dir)*PR>10)){d=q;break;}}if(d)break;}
  d=d||P.pos.clone().addScaledVector(P.fwd,6/PR).normalize();
  const g=addSupply(d),up=d.clone(),gp=g.position.clone(),fl=g.userData.fl,fx=(q,c)=>dust(q,up,c,1);fl.visible=true;g.position.copy(gp).addScaledVector(up,65);faceTo(d.clone().sub(P.pos));P.camF.copy(P.fwd);P.camInit=false;
  await holoSay('원래 행성에서 보낸 <b>보급 상자</b>가 곧 도착해요! 하늘을 보세요 👀',['좋아요']);holoHide();
  P.camLook=gp.clone().addScaledVector(up,30);
  await tween(3000,u=>{const e=1-Math.pow(1-u,2.6),h=(1-e)*65;g.position.copy(gp).addScaledVector(up,h);g.rotateY(.02*(1-u));fl.scale.set(1,.5+(1-u)*.9+rnd()*.35,1);P.camLook=gp.clone().addScaledVector(up,1.5+Math.min(h*.8,30));if(h<7&&rnd()<.9)ringDust(fx,gp,up,1.2+(7-h)*.5,0xe8e0d0);});
  g.position.copy(gp);fl.visible=false;for(let i=0;i<18;i++)ringDust(fx,gp,up,1.5+rnd()*3,0xe8e0d0);
  await tween(380,u=>{const k=Math.sin(u*Math.PI);g.scale.set(1+k*.14,1-k*.2,1+k*.14);});g.scale.setScalar(1);
  g.userData.landed=1;S.migr.p=d.toArray();save();await wait(400);P.camLook=null;cine(false);ACT.busy=0;ACT.k='';
  holoTip('협회에서 답장이 왔어요! <b>"무사해서 다행이야. 거기서 할 수 있는 걸 해 봐."</b><br>보급 상자 가까이 가서 <b>📦 열기</b>를 누르면 원래 행성의 재료가 가방에 들어와요.');storyLog('📦 Sci-Bank 협회 보급 상자: "무사해서 다행이야. 거기서 할 수 있는 걸 해 봐."');}
async function openSupply(){const P=PL,g=P.supply;if(!g||ACT.busy||!S.migr||!S.migr.pend)return;ACT.busy=1;const Pk=S.migr.pack||{el:{},sub:{},items:{}},up=g.userData.dir;faceTo(up.clone().sub(P.pos));
  await tween(450,u=>g.userData.lidH.rotation.x=-1.9*easeIO(u));
  const top=g.position.clone().addScaledVector(up,3),ics=['⚛','💧','🌱','✨','📦'];for(let i=0;i<10;i++){floatText(ics[i%ics.length],top.clone().addScaledVector(new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5),2),P.cam,'#ffd84a');await wait(70);}
  Object.entries(Pk.el).forEach(([q,c])=>S.el[q]=(S.el[q]||0)+c);Object.entries(Pk.sub).forEach(([q,c])=>{S.sub[q]=(S.sub[q]||0)+c;S.subSeen=S.subSeen||{};S.subSeen[q]=1;});Object.entries(Pk.items).forEach(([q,c])=>S.items[q]=(S.items[q]||0)+c);
  const n=packTot(Pk);S.migr={done:1,t:Date.now(),n};save();popIcon('📦');updHud();
  await holoSay(`원래 행성의 재료 <b>${n}개</b>를 가방에 넣었어요!${packLines(Pk)}`,['좋아요']);holoHide();
  await tween(500,u=>g.scale.setScalar(Math.max(.01,1-easeIO(u))));P.scene.remove(g);P.supply=null;ACT.busy=0;ACT.k='~';renderPanel();}
/* 상점 완성: 로비 · 모아가 작은 유인선을 타고 내려와 인사 → 상점으로 들어감 → 유인선은 떠남 */
function makePod(){const g=new THREE.Group();
  const body=vmesh(new Geo().add(CYL(1.25,1.45,1.5,16),'#f2f4f8',{p:[0,1.35,0]}).add(CYL(1.5,1.5,.28,16),'#ff8a3d',{p:[0,.72,0]}).add(CYL(1.27,1.27,.18,16),'#5ac8f0',{p:[0,2.05,0]})
    .add(CYL(.5,.8,.5,12),'#5a5f6e',{p:[0,.35,0]}).add(BOX(.9,.75,.08),'#3a3f4e',{p:[0,1.35,1.3]}).add(SPH(.12,8,6),'#ffd84a',{p:[.95,1.05,.9],j:0}).add(SPH(.12,8,6),'#7affb0',{p:[-.95,1.05,.9],j:0})
    .add(BOX(.14,.9,.14),'#8a8f9e',{p:[1.2,.35,.6],r:[0,0,.45]}).add(BOX(.14,.9,.14),'#8a8f9e',{p:[-1.2,.35,.6],r:[0,0,-.45]}).add(BOX(.14,.9,.14),'#8a8f9e',{p:[0,.35,-1.3],r:[-.45,0,0]})
    .add(CYL(.3,.3,.08,10),'#5a5f6e',{p:[1.55,0,.8]}).add(CYL(.3,.3,.08,10),'#5a5f6e',{p:[-1.55,0,.8]}).add(CYL(.3,.3,.08,10),'#5a5f6e',{p:[0,0,-1.7]}).build());g.add(body);
  const hinge=new THREE.Group();hinge.position.set(0,2.1,-1.2);const dome=new THREE.Mesh(new THREE.SphereGeometry(1.2,18,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xaee8ff,transparent:true,opacity:.55,roughness:.1,metalness:.1}));dome.position.set(0,0,1.2);hinge.add(dome);g.add(hinge);
  const fl=new THREE.Group(),mk=(r,h,c,o)=>{const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,12),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,fog:false}));m.rotation.x=Math.PI;m.position.y=-h/2;return m;};
  fl.add(mk(.75,2.6,0xff7a20,.75),mk(.5,1.8,0xffc040,.9),mk(.28,1.1,0xfff6d0,1));fl.position.y=.15;g.add(fl);g.userData={hinge,fl};return g;}
async function shopArrival(m){const P=PL;if(VISIT)return;ACT.busy=1;cine(true);P.target=null;
  const d0=doorOf(m,7).d,f=m.userData.face.clone().projectOnPlane(d0).normalize(),rt=new THREE.Vector3().crossVectors(f,d0).normalize(),side=rt.dot(P.pos.clone().sub(d0))>0?1:-1;
  const L=d0.clone().addScaledVector(rt,side*5.5/PR).addScaledVector(f,1.5/PR).normalize(),up=L.clone(),gp=up.clone().multiplyScalar(surfR(up)),toMe=P.pos.clone().sub(L).projectOnPlane(up).normalize();
  faceTo(L.clone().sub(P.pos));P.me.g.visible=true;
  const pod=makePod();P.scene.add(pod);const face=toMe.lengthSq()>.1?toMe:f;gateBasis(pod,up,face);const fx=(q,c)=>dust(q,up,c,1),fl=pod.userData.fl;
  P.camLook=gp.clone().addScaledVector(up,30);let spin=0;
  /* 내려오기: 빠르게 → 불꽃으로 감속 */
  await tween(2600,u=>{const e=1-Math.pow(1-u,3),h=(1-e)*60;pod.position.copy(gp).addScaledVector(up,h);spin=(1-u)*2.4;pod.rotateY(spin*.05);fl.scale.set(1,.6+(1-u)*.9+rnd()*.3,1);P.camLook=gp.clone().addScaledVector(up,2+Math.min(h*.8,30));if(h<8&&rnd()<.9)ringDust(fx,gp,up,1.2+(8-h)*.5,0xe8e0d0);});
  gateBasis(pod,up,face);pod.position.copy(gp);fl.visible=false;for(let i=0;i<16;i++)ringDust(fx,gp,up,1.5+rnd()*2.5,0xe8e0d0);
  await tween(420,u=>{const k=Math.sin(u*Math.PI);pod.scale.set(1+k*.12,1-k*.16,1+k*.12);});pod.scale.setScalar(1);await wait(250);
  /* 뚜껑 열림 */
  const hg=pod.userData.hinge;await tween(550,u=>hg.rotation.x=-1.9*easeIO(u));
  const R=makeClerk(),T=makeTrader(),cs=[R,T];
  const dMe=Math.max(4,L.angleTo(P.pos)*PR),spots=[-1,1].map(s=>up.clone().addScaledVector(face,dMe*.28/PR).addScaledVector(new THREE.Vector3().crossVectors(face,up).normalize(),s*2.6/PR).normalize());
  const top=gp.clone().addScaledVector(up,2.2);
  for(let i=0;i<2;i++){const c=cs[i];P.scene.add(c.g);c.g.scale.setScalar(.4);gateBasis(c.g,up,face);c.g.position.copy(top);await wait(150);
    const to=spots[i].clone().multiplyScalar(surfR(spots[i])-.1),from=top.clone();
    await tween(620,u=>{c.g.position.copy(from).lerp(to,u).addScaledVector(up,Math.sin(u*Math.PI)*2.2);c.g.scale.setScalar(lerp(.4,1,Math.min(1,u*1.4)));});
    c.g.scale.set(1.12,.86,1.12);dust(to,up,0xe8e0d0,3);await tween(200,u=>c.g.scale.set(lerp(1.12,1,u),lerp(.86,1,u),lerp(1.12,1,u)));}
  /* 인사: 플레이어 쪽으로 돌아서 손 흔들고 꾸벅 */
  cs.forEach((c,i)=>{const dd=spots[i],me=P.me.g.position.clone().sub(c.g.position).projectOnPlane(dd).normalize(),cm=P.cam.position.clone().sub(c.g.position).projectOnPlane(dd).normalize();gateBasis(c.g,dd,me.add(cm.multiplyScalar(1.6)));});
  P.camLook=gp.clone().lerp(P.me.g.position,.45).addScaledVector(up,2);
  const lines=[[0,'안녕하세요! 모아 선장님이 고쳐 주신 로비예요 🤖 오늘부터 이 행성 상점을 맡을게요'],[1,'나는 모아! 거래소랑 교환소는 나한테 와 ✨'],[0,'앞으로 잘 부탁드려요!']];let wv=true;
  const wave=(async()=>{let t0=performance.now(),last=t0;while(wv){await new Promise(r=>requestAnimationFrame(r));const now=performance.now(),dt=(now-last)/1000;last=now;const tt=(now-t0)/1000;cs.forEach((c,i)=>{animChar(c,dt,false);c.armR.rotation.z=-2.4+Math.sin(tt*9+i)*.5;if(c.ant)c.ant.rotation.z=Math.sin(tt*6)*.25;});}})();
  for(const [i,tx] of lines){say({c:cs[i],pos:spots[i],v:{n:i?'🧑 모아':'🤖 로비'}},tx);await wait(2300);}
  wv=false;await wave;cs.forEach(c=>c.armR.rotation.z=0);
  await tween(500,u=>{const b=Math.sin(u*Math.PI)*.5;cs.forEach(c=>{c.body&&(c.body.rotation.x=b);c.head.rotation.x=b;});});
  if(bubbleEl){bubbleEl.remove();bubbleEl=null;bubbleOn=null;}
  /* 상점 문으로 걸어 들어감 */
  const door=doorOf(m,2.2).d;await Promise.all(cs.map((c,i)=>{const a=spots[i].clone(),b=door.clone();let last=performance.now();return tween(1700,u=>{const now=performance.now(),dt=(now-last)/1000;last=now;const q=a.clone().lerp(b,u).normalize();c.g.position.copy(q).multiplyScalar(surfR(q)-.1);gateBasis(c.g,q,b.clone().sub(q).projectOnPlane(q));animChar(c,dt,true);if(u>.8)c.g.scale.setScalar(Math.max(.01,(1-u)*5));});}));
  cs.forEach(c=>P.scene.remove(c.g));
  /* 유인선은 다시 떠남 */
  await tween(450,u=>hg.rotation.x=-1.9*(1-easeIO(u)));fl.visible=true;P.camLook=gp.clone().addScaledVector(up,3);
  await tween(1800,u=>{const h=Math.pow(u,2.2)*70;pod.position.copy(gp).addScaledVector(up,h);pod.rotateY(u*.12);fl.scale.set(1,1+u+rnd()*.3,1);if(u<.3&&rnd()<.8)ringDust(fx,gp,up,1.5+u*8,0xe8e0d0);P.camLook=gp.clone().addScaledVector(up,3+Math.min(h*.6,20));});
  P.scene.remove(pod);P.camLook=null;cine(false);ACT.busy=0;ACT.k='';renderPanel();
  if(!(S.tut&&S.tut.shopHi)){S.tut=S.tut||{};S.tut.shopHi=1;save();holoTip('상점에 로비와 모아가 들어왔어요! 🚪 들어가서 💬 말을 걸어 보세요.');}}
function makeTrader(){const c=makeChar({name:'모아',skin:'#f2c9a0',hair:'#6a3a2a',hs:'twin',fit:'hoodie',shirt:'#7a5ad8',pants:'#3a3a5a',hat:'none',hatC:'#ffd84a',eye:'#7a4a2a'});
  const bag=vmesh(new Geo().add(BOX(.7,.8,.35),'#c08a58',{p:[0,0,0]}).add(BOX(.72,.25,.37),'#8a5a3a',{p:[0,.3,0]}).build());bag.position.set(.9,1.2,.1);c.g.add(bag);return c;}
function shopTalk(who){const R=RM;who=who||SHOP.who||'shop';if(who!=='shop')moaSecret();if(SHOP.who!==who){SHOP.who=who;SHOP.tab=who==='shop'?'buy':'mkt';}R.work=true;R.talkT=2.5;ACT.k='';if(SHOP.tab==='trade'){SHOP.trl=null;loadTrades();}if(SHOP.tab==='mkt'){SHOP.mkl=null;loadMkt();}renderPanel();}
async function loadMkt(){try{SHOP.mkl=await NET.call('pg_mkt_list')||[];}catch(e){SHOP.mkl=[];}if(curTab==='room'&&RM.kind==='shop'&&RM.work)renderPanel();}
function mktHTML(){if(isLocalAcc())return '<p class="hint">연습 모드에서는 거래소를 쓸 수 없어요</p>';const L=SHOP.mkl;let b='';
  if(!L)return '<p class="hint">불러오는 중…</p>';
  const mine=L.filter(x=>x.mine),oth=L.filter(x=>!x.mine&&x.st==='open');
  b+=`<h3 style="margin:4px 0">📈 올라온 물건 <small>${oth.length}개</small></h3>`+(oth.length?`<div class="grid">${oth.map(x=>{const ok=S.coins>=x.price;return `<button class="card ${ok?'':'off'}" data-a="mkBuy" data-k="${x.id}" ${ok?'':'disabled'}><b>${itName(x.it)} ×${x.it.n}</b><small>🪙 ${x.price} · ${esc(x.who?x.who.name:'?')}</small></button>`;}).join('')}</div>`:'<p class="hint">아직 올라온 물건이 없어요</p>');
  b+=`<h3 style="margin:10px 0 4px">🧾 내가 올린 물건</h3>`+(mine.length?mine.map(x=>`<div class="row" style="justify-content:space-between"><span>${chip(x.it)} 🪙 ${x.price}</span>${x.st==='sold'?`<button class="pbtn mini on" data-a="mkTake" data-k="${x.id}">💰 ${x.price} 받기</button>`:`<button class="pbtn mini" data-a="mkCancel" data-k="${x.id}">내리기</button>`}</div>`).join(''):'<p class="hint">올린 물건이 없어요</p>');
  const own=itOwned(SHOP.mc),k=SHOP.mk&&own.includes(SHOP.mk)?SHOP.mk:own[0]||'',have=k?itHave({c:SHOP.mc,k}):0,n=Math.min(Math.max(1,SHOP.mn||1),Math.max(1,have)),sug=k?priceOf({c:SHOP.mc,k})*n*2:0;
  b+=`<h3 style="margin:10px 0 4px">✏ 물건 올리기</h3><div class="row"><select data-sh="mc">${Object.entries(IT_CAT).map(([q,nm])=>`<option value="${q}" ${q===SHOP.mc?'selected':''}>${nm}</option>`).join('')}</select><select data-sh="mk">${own.length?own.map(q=>`<option value="${q}" ${q===k?'selected':''}>${itName({c:SHOP.mc,k:q})} (${itHave({c:SHOP.mc,k:q})})</option>`).join(''):'<option value="">없음</option>'}</select></div>
    <div class="row">개수 <button class="pbtn mini" data-a="mkN" data-k="-1">−</button><b>${n}</b><button class="pbtn mini" data-a="mkN" data-k="1">＋</button> 값 🪙 <input id="mkPrice" type="number" min="1" value="${SHOP.mp||sug||1}" style="width:70px"> <button class="pbtn on" data-a="mkPut" ${k?'':'disabled'}>올리기</button></div>
    <p class="hint">올린 물건은 모아가 맡아 둬요. 누군가 사면 코인을 받으러 오세요. (추천값 🪙 ${sug})</p>`;
  return b;}
function shopHTML(){const R=RM,t=SHOP.tab,tb=(k,n)=>`<button class="pbtn mini ${t===k?'on':''}" data-a="shTab" data-k="${k}">${n}</button>`;let b='';
  const mk=SHOP.who==='mkt',head=`<div class="row" style="justify-content:space-between"><h3 style="margin:0">${mk?'🧑 모아':'🤖 로비'} <small>${t==='trade'?'친구와 1:1로 물건을 바꿔요':t==='mkt'?'물건을 올리면 누구나 코인으로 살 수 있어요':'어서 오세요! 무엇을 도와드릴까요?'}</small></h3><button class="pbtn mini" data-a="shX">닫기</button></div><div class="row" style="margin:6px 0">${mk?tb('mkt','📈 거래소')+tb('trade','🔁 교환소'):tb('buy','🛒 재료')+tb('bcl','👗 옷')+tb('bfu','🪑 가구')+tb('sell','💰 팔기')}<span>🪙 ${S.coins}</span></div>`;
  if(t==='buy')b=`<div class="grid">${SHOP_BUY().map(it=>{const p=buyPrice(it),ok=S.coins>=p;return `<button class="card ${ok?'':'off'}" data-a="shBuy" data-c="${it.c}" data-k="${it.k}" ${ok?'':'disabled'}><b>${itName(it)}</b><small>🪙 ${p} · 가진 것 ${itHave(it)}</small></button>`;}).join('')}</div>`;
  else if(t==='bcl'||t==='bfu'){const cur=seasonNow(),L=t==='bcl'?SEW.filter(q=>!sewSeas(q)).map(q=>({c:'cloth',k:q.k})):FURN.filter(q=>(!q.s||q.s===cur)&&q.g!=='arche').map(q=>({c:'furn',k:q.id}));
    b=`<p class="hint" style="margin:0 0 6px">${t==='bcl'?'계절 재료가 드는 옷은 상점에서 팔지 않아요 · 🧵 재봉틀로 짓거나 거래소에서 구해요 · 🔒 옷은 조건을 채우면 살 수 있어요':'가구·소품도 작업대에서 만들 수 있어요 · 계절 가구는 그 계절에만'}</p><div class="grid">${L.map(it=>{const q=t==='bcl'?SEW.find(x=>x.k===it.k):null,lk=!!(q&&q.u&&!q.u());if(lk)return `<div class="card off"><b>🔒 ${itName(it)}</b><small>${(q.uh||'').replace('만들 수 있어요','살 수 있어요')}</small></div>`;const p=buyPrice(it),ok=S.coins>=p;return `<button class="card ${ok?'':'off'}" data-a="shBuy" data-c="${it.c}" data-k="${it.k}" ${ok?'':'disabled'}><b>${itName(it)}</b><small>🪙 ${p} · 가진 것 ${itHave(it)}${q&&q.s?' · '+SEASON_KO[q.s]+' 한정':''}</small></button>`;}).join('')}</div>`;}
  else if(t==='sell'){const L=['mat','sea','el','cloth','furn'].flatMap(c=>itOwned(c).map(k=>({c,k})));b=L.length?`<div class="grid">${L.map(it=>`<button class="card" data-a="shSell" data-c="${it.c}" data-k="${it.k}"><b>${itName(it)}</b><small>🪙 ${priceOf(it)} · 가진 것 ${itHave(it)}</small></button>`).join('')}</div><p class="hint">누를 때마다 1개씩 팔아요</p>`:'<p class="hint">팔 물건이 없어요</p>';}
  else if(t==='mkt')b=mktHTML();
  else b=tradeHTML();
  return head+b;}
const chip=(it,a,i)=>`<span class="el" style="background:#fff3d6">${itName(it)} ×${it.n}${a?` <button class="pbtn mini" style="min-height:20px;padding:0 4px" data-a="${a}" data-k="${i}">✕</button>`:''}</span>`;
function tradeHTML(){if(isLocalAcc())return '<p class="hint">연습 모드에서는 교환소를 쓸 수 없어요</p>';
  const T=SHOP.trl;let b='<h3 style="margin:4px 0">📬 교환 목록</h3>';
  if(!T)b+='<p class="hint">불러오는 중…</p>';else if(!T.length)b+='<p class="hint">진행 중인 교환이 없어요</p>';
  else b+=T.map(x=>{const nm=esc(x.who?x.who.name:'?'),st=x.st;return `<div class="card" style="width:100%;margin-bottom:6px"><b>${x.mine?`➡ ${nm}에게 보낸 제안`:`⬅ ${nm}의 제안`} <small>${st==='open'?'기다리는 중':st==='ok'?'✅ 수락됨':st==='no'?'❌ 거절됨':'취소됨'}</small></b>
    <small>${x.mine?'내가 주는 것':'받는 것'}</small><div class="row">${x.give.map(it=>chip(it)).join('')}</div><small>${x.mine?'내가 받는 것':'주는 것'}</small><div class="row">${x.want.map(it=>chip(it)).join('')}</div>
    <div class="row" style="margin-top:4px">${x.mine?(st==='open'?`<button class="pbtn mini" data-a="trCancel" data-k="${x.id}">취소하기</button>`:`<button class="pbtn mini on" data-a="trTake" data-k="${x.id}">${st==='ok'?'받기':'돌려받기'}</button>`):`<button class="pbtn mini on" data-a="trOk" data-k="${x.id}" ${x.want.every(it=>itHave(it)>=it.n)?'':'disabled'}>수락</button><button class="pbtn mini" data-a="trNo" data-k="${x.id}">거절</button>${x.want.every(it=>itHave(it)>=it.n)?'':'<small>줄 물건이 모자라요</small>'}`}</div></div>`;}).join('');
  const own=itOwned(SHOP.gc),cat=itCatalog(SHOP.wc),opt=(L,v)=>L.map(k=>`<option value="${k}" ${k===v?'selected':''}>${itName({c:L===own?SHOP.gc:SHOP.wc,k})}${L===own?` (${itHave({c:SHOP.gc,k})})`:''}</option>`).join(''),cs=(a,v)=>`<select data-sh="${a}">${Object.entries(IT_CAT).map(([k,n])=>`<option value="${k}" ${k===v?'selected':''}>${n}</option>`).join('')}</select>`;
  if(!SHOP.to&&FRL[0])SHOP.to=FRL[0].lid;
  b+=`<h3 style="margin:10px 0 4px">✏ 새 교환 제안</h3>${FRL.length?`<div class="row">친구 <select data-sh="to">${FRL.map(p=>`<option value="${p.lid}" ${p.lid===SHOP.to?'selected':''}>${esc(p.name)} (${esc(p.planet)})</option>`).join('')}</select></div>
    <div class="label">내가 주는 것</div><div class="row">${cs('gc',SHOP.gc)}<select data-sh="gk">${own.length?opt(own,SHOP.gk):'<option value="">없음</option>'}</select><button class="pbtn mini" data-a="trAddG">담기</button></div><div class="row">${SHOP.give.map((it,i)=>chip(it,'trDelG',i)).join('')||'<small>아직 없어요</small>'}</div>
    <div class="label">내가 받고 싶은 것</div><div class="row">${cs('wc',SHOP.wc)}<select data-sh="wk">${opt(cat,SHOP.wk)}</select><button class="pbtn mini" data-a="trAddW">담기</button></div><div class="row">${SHOP.want.map((it,i)=>chip(it,'trDelW',i)).join('')||'<small>아직 없어요</small>'}</div>
    <div class="row" style="margin-top:6px"><button class="pbtn on" data-a="trSend" ${SHOP.give.length&&SHOP.want.length?'':'disabled'}>제안 보내기</button><small>보낸 물건은 친구가 답할 때까지 로비가 맡아 둬요</small></div>`:'<p class="hint">친구가 있어야 교환할 수 있어요</p>'}`;
  return b;}
async function loadTrades(){try{SHOP.trl=await NET.call('pg_trade_list')||[];}catch(e){SHOP.trl=[];}if(curTab==='room'&&RM.kind==='shop'&&RM.work)renderPanel();}
function addTo(list,it){const q=list.find(x=>x.c===it.c&&x.k===it.k);if(q)q.n++;else list.push(Object.assign({n:1},it));}
async function shopAct(a,b){const k=b.dataset.k,c=b.dataset.c;
  if(a==='shTab'){SHOP.tab=k;if(k==='trade'){SHOP.trl=null;loadTrades();}if(k==='mkt'){SHOP.mkl=null;loadMkt();}}
  else if(a==='mkN'){SHOP.mn=Math.max(1,(SHOP.mn||1)+(+k));SHOP.mp=0;}
  else if(a==='mkPut'){const own=itOwned(SHOP.mc),kk=SHOP.mk&&own.includes(SHOP.mk)?SHOP.mk:own[0];if(!kk)return;const it={c:SHOP.mc,k:kk},n=Math.min(SHOP.mn||1,itHave(it)),pr=Math.floor(+(($('#mkPrice')||{}).value||0));if(n<1)return;if(!(pr>=1)){toast('값을 1 코인 이상으로 정해 주세요');return;}
    itAdd(it,-n);save();await NET.call('pg_mkt_put',{it:Object.assign({n},it),price:pr});SHOP.mn=1;SHOP.mp=0;RM.talkT=1.5;toast(`📈 ${itName(it)} ×${n}을(를) 🪙${pr}에 올렸어요`,1800);await loadMkt();updHud();return;}
  else if(a==='mkBuy'){const x=(SHOP.mkl||[]).find(q=>q.id===k);if(!x||S.coins<x.price)return;const r=await NET.call('pg_mkt_buy',{id:k});if(!r){toast('이미 팔렸어요');await loadMkt();return;}
    S.coins-=r.price;itAdd(r.it,r.it.n);save();RM.talkT=1.5;popIcon('🛍');floatText(`-🪙${r.price}`,RM.me.g.position.clone().setY(4),RM.cam,'#ffd84a');toast(`🛍 ${itName(r.it)} ×${r.it.n}을(를) 샀어요`,1600);await loadMkt();updHud();return;}
  else if(a==='mkCancel'){const x=await NET.call('pg_mkt_cancel',{id:k});if(x){itAdd(x.it,x.it.n);save();toast('물건을 내리고 돌려받았어요',1500);}await loadMkt();updHud();return;}
  else if(a==='mkTake'){const x=await NET.call('pg_mkt_take',{id:k});if(x){S.coins+=x.price;save();popIcon('💰');floatText(`+🪙${x.price}`,RM.me.g.position.clone().setY(4),RM.cam,'#ffd84a');toast(`💰 ${itName(x.it)}이(가) 팔렸어요! 🪙${x.price}`,1800);}await loadMkt();updHud();return;}
  else if(a==='shX'){RM.work=false;ACT.k='';}
  else if(a==='shBuy'){const it={c,k},p=buyPrice(it);if(S.coins<p)return;if(c==='cloth'){const q=SEW.find(x=>x.k===k);if(!q||sewSeas(q)||(q.u&&!q.u()))return;}S.coins-=p;itAdd(it,1);save();RM.talkT=1.2;floatText(`-🪙${p}`,RM.me.g.position.clone().setY(4),RM.cam,'#ffd84a');toast(`🛒 ${itName(it)}을(를) 샀어요`,1200);}
  else if(a==='shSell'){const it={c,k};if(itHave(it)<1)return;itAdd(it,-1);const p=priceOf(it);S.coins+=p;save();RM.talkT=1.2;floatText(`+🪙${p}`,RM.me.g.position.clone().setY(4),RM.cam,'#ffd84a');}
  else if(a==='trAddG'){const kk=SHOP.gk||itOwned(SHOP.gc)[0];if(!kk)return;const it={c:SHOP.gc,k:kk},have=itHave(it),cur=(SHOP.give.find(x=>x.c===it.c&&x.k===it.k)||{n:0}).n;if(cur>=have){toast('가진 것보다 많이 담을 수 없어요');return;}addTo(SHOP.give,it);}
  else if(a==='trAddW'){const kk=SHOP.wk||itCatalog(SHOP.wc)[0];if(!kk)return;addTo(SHOP.want,{c:SHOP.wc,k:kk});}
  else if(a==='trDelG'){SHOP.give.splice(+k,1);}else if(a==='trDelW'){SHOP.want.splice(+k,1);}
  else if(a==='trSend'){if(!SHOP.to||!SHOP.give.length||!SHOP.want.length)return;if(!SHOP.give.every(it=>itHave(it)>=it.n)){toast('가방에 물건이 모자라요');return;}
    SHOP.give.forEach(it=>itAdd(it,-it.n));save();await NET.call('pg_trade_open',{to:SHOP.to,give:SHOP.give,want:SHOP.want});SHOP.give=[];SHOP.want=[];toast('🔁 교환 제안을 보냈어요!<br><small>친구가 수락하면 여기서 받을 수 있어요</small>',2200);await loadTrades();return;}
  else if(a==='trOk'){const x=(SHOP.trl||[]).find(q=>q.id===k);if(!x||!x.want.every(it=>itHave(it)>=it.n))return;const r=await NET.call('pg_trade_ok',{id:k});if(!r){toast('이미 끝난 교환이에요');await loadTrades();return;}
    x.want.forEach(it=>itAdd(it,-it.n));x.give.forEach(it=>itAdd(it,it.n));save();popIcon('🔁');toast(`🔁 교환 완료!<br><small>${x.give.map(it=>itName(it)+' ×'+it.n).join(', ')}을(를) 받았어요</small>`,2400);await loadTrades();return;}
  else if(a==='trNo'){await NET.call('pg_trade_no',{id:k});await loadTrades();return;}
  else if(a==='trCancel'){const x=await NET.call('pg_trade_cancel',{id:k});if(x){x.give.forEach(it=>itAdd(it,it.n));await NET.call('pg_trade_take',{id:k});save();toast('교환을 취소하고 물건을 돌려받았어요',1800);}await loadTrades();return;}
  else if(a==='trTake'){const x=await NET.call('pg_trade_take',{id:k});if(x){(x.st==='ok'?x.want:x.give).forEach(it=>itAdd(it,it.n));save();popIcon(x.st==='ok'?'🎁':'↩');toast(x.st==='ok'?`🎁 교환한 물건을 받았어요!<br><small>${x.want.map(it=>itName(it)+' ×'+it.n).join(', ')}</small>`:'↩ 맡겨 둔 물건을 돌려받았어요',2400);}await loadTrades();return;}
  updHud();renderPanel();}
panel.addEventListener('input',e=>{if(e.target.id==='mkPrice')SHOP.mp=Math.max(0,Math.floor(+e.target.value||0));});
panel.addEventListener('change',e=>{const s=e.target.closest('[data-sh]');if(!s)return;const k=s.dataset.sh;SHOP[k]=s.value;if(k==='mc'){SHOP.mk='';SHOP.mn=1;SHOP.mp=0;}if(k==='mk'){SHOP.mn=1;SHOP.mp=0;}if(k==='gc')SHOP.gk='';if(k==='wc')SHOP.wk='';renderPanel();});

/* ═════ 시작 ═════ */
addEventListener('resize',resize);qInit();
if(!CUR)showGate();else if(S.onb==='done')loadingScreen();else if(S.onb==='crash')startPlanet(true);else onboard();
resize();$('#loading').remove();
let last=performance.now();
function loop(now){let dt=Math.min(.05,(now-last)/1000);last=now;if(JUICE.stop>0){if(S&&S.cfg&&S.cfg.nohit)JUICE.stop=0;else{JUICE.stop-=dt;dt=dt*.03;}}stepEnv(dt);neutralPost();
  let s=null;if(curTab==='space'){stepSpace(dt,now);s=SP;}else if(curTab==='planet'||curTab==='friend'||curTab==='set'){stepPlanet(dt,now);s=PL;}else if(curTab==='mine'){stepMine(dt,now);s=MN;}else if(curTab==='hunt'){stepHunt(dt,now);s=HT;}else if(curTab==='char'){stepChar(dt,now);s=CH;}else if(curTab==='room'){stepRoom(dt);s=RM;}
  stepBits(dt);updClock(dt);stepAct(dt);if(curTab==='planet'&&PL.scene){stepDrops(dt);stepJuice(dt);stepSprings(dt);stepGate(dt);stepCritters(dt);stepSnow(dt);stepPipi(dt);}joyEl.hidden=curTab==='char'||(curTab==='room'&&(RM.work||RM.deco));{const rb=$('#runB');rb.hidden=joyEl.hidden||!S||!S.cfg;if(rb._r!==isRun()){rb._r=isRun();updRunB();}const land=innerWidth>innerHeight&&innerHeight<=520,b=land?62:(panel.hidden?0:panel.offsetHeight+8)+78;if(joyEl._b!==b){joyEl._b=b;joyEl.style.bottom=b+'px';rb.style.bottom=(land?b+4:b+122)+'px';$('#actW').style.bottom=(b+10)+'px';}}
  if(s){const ph=panel.hidden||(WARD&&curTab==='char')?0:panel.offsetHeight*.5;if(s.cam._ph!==ph||s.cam._w!==innerWidth){s.cam._ph=ph;s.cam._w=innerWidth;if(ph)s.cam.setViewOffset(innerWidth,innerHeight,0,ph,innerWidth,innerHeight);else s.cam.clearViewOffset();}
    post.uniforms.cn.value=s.cam.near;post.uniforms.cf.value=s.cam.far;s.cam.updateMatrixWorld();post.uniforms.uIP.value.copy(s.cam.projectionMatrixInverse);post.uniforms.uCW.value.copy(s.cam.matrixWorld);if(s!==PL&&s!==HT)neutralPost();if(s!==PL){BEND.K.value=1;post.uniforms.uFBD.value=0;}R.setRenderTarget(rt);R.render(s.scene,s.cam);R.setRenderTarget(null);R.render(pScene,pCam);if(PHOTO.req){PHOTO.req=0;photoShot(R.domElement.toDataURL('image/png'));}}
  requestAnimationFrame(loop);}
requestAnimationFrame(loop);
/* P2-GM: GM(선생님 계정) 도구 · 설정 › 계정 아래에만 보여요
 * 1) 🏁 완료 계정 만들기: 엔딩 + 잠긴섬 + 아르케 내핵(심장의 방)까지 모두 끝낸 기록을 만들어 서버의 게임 전용 계정 1개에 넣어요
 *    (지금 GM 행성의 땅 모양을 바탕으로 건물·꾸미기 위치를 정해요 · GM 자신의 기록은 바뀌지 않아요)
 * 2) ♾ 원소 줄지 않기: 플래닛1처럼 GM은 원소가 줄지 않아요 (끌 수 있어요)
 */
function gmToolsHTML(){const c=S.cfg,inf=c.gmInf!==false;
  return `<small>👑 GM 도구</small><div class="qc" style="margin:4px 0"><b>🏁 완료 계정 만들기</b><br><small>엔딩, 잠긴섬, 아르케 내핵(심장의 방)까지 모두 끝난 계정을 1개 만들어요. 다시 만들면 같은 계정을 새로 덮어써요.</small>
    <div class="row" style="flex-wrap:wrap;gap:4px;margin-top:4px"><input id="gmDl" class="pin" maxlength="16" placeholder="아이디 (2~16자)" style="width:120px"><input id="gmDp" class="pin" maxlength="30" type="password" placeholder="비밀번호 (4자 이상)" style="width:120px"><button class="pbtn mini on" data-a="gmDone">만들기</button></div><p class="hint" id="gmDmsg">${gmToolsHTML.msg||'학생 공개 전에도 이 계정은 들어갈 수 있어요 · 선생님 페이지 › 게임 › 테라포밍 플래닛2에서 지울 수 있어요'}</p></div>
    <div class="qc" style="margin:4px 0"><b>👑 내 계정을 완료 상태로</b><br><small>지금 이 GM 계정의 플래닛2 기록을 엔딩·잠긴섬·내핵까지 다 끝난 상태로 바꿔요. 캐릭터 모습·행성 이름·설정은 그대로예요. 되돌릴 수 없어요.</small>
    <div class="row" style="margin-top:4px"><button class="pbtn mini ${gmMeDone.arm?'on':''}" data-a="gmMe">${gmMeDone.arm?'정말 바꿀까요? 한 번 더 누르기':'완료 상태로 바꾸기'}</button></div><p class="hint" id="gmMmsg">${gmMeDone.msg||''}</p></div>
    <div class="row"><button class="pbtn mini ${inf?'on':''}" data-a="gmInf">♾ 원소 줄지 않기 ${inf?'켜짐':'꺼짐'}</button></div><p class="hint">선물 보내기는 선생님 페이지 › 게임 › 테라포밍 플래닛2에서 해요</p>`;}
/* GM은 원소가 줄지 않음 (플래닛1과 같음) */
function gmInfTick(){if(!(CUR&&CUR.gm)||S.cfg.gmInf===false||VISIT)return;let ch=0;Object.keys(EL).forEach(k=>{if((S.el[k]||0)<999){S.el[k]=999;ch=1;}});if(ch)updHud&&updHud();}
/* GM: 행성마다 나뉘어 있던 흙·과일·광물·보석·해양생물을 모두 한 번 넣어 줌 (부족하면 다시 채움) */
function gmAllGive(){if(!(CUR&&CUR.gm)||VISIT||!S||S.onb!=='done')return;const v=2;if((S.gmAll||0)>=v)return;S.mat=S.mat||{};S.sea=S.sea||{};
  [...SOIL_POOL,...FRUIT_POOL,...MIN_POOL,...GEMS].forEach(q=>{if((S.mat[q.k]||0)<99)S.mat[q.k]=99;});SEA_POOL.forEach(q=>{if((S.sea[q.k]||0)<20)S.sea[q.k]=20;});
  S.gmAll=v;save();updHud&&updHud();toast('👑 GM: 모든 흙·과일·광물·해양생물을 가방에 넣었어요',2600);}
setInterval(gmAllGive,4000);
setInterval(gmInfTick,3000);
/* 완료 상태 만들기: 지금 GM 행성(씨앗·땅 모양·우주선 자리)을 바탕으로 */
function gmBuildDone(){const D=JSON.parse(JSON.stringify(S)),day=kday(),now=Date.now(),up=new THREE.Vector3();
  const keep=S;S=D;try{
  D.onb='done';D.hello=1;D.born=D.born||day;D.cfg=Object.assign({},keep.cfg,{gmInf:false,skip:true});delete D.migr;D.migr={fresh:1,t:now};
  D.look=Object.assign({},keep.look,{name:'완료',hat:'crown'});D.planetName='아르케';
  D.tut={};['book','dive','drop','fbreed','gate','hall','lab','podIn','podOut','shop','shopHi','shovel','smith1','smith5','snow','spring','store','wb','xnode'].forEach(k=>D.tut[k]=1);
  D.coins=99999;D.el={};Object.keys(EL).forEach(k=>D.el[k]=999);
  D.mat={};MAT_ALL().forEach(q=>{if(!['arcShard','fossil','bell','ribbon'].includes(q.k))D.mat[q.k]=99;});D.mat.bossKey=20;D.mat.ribbon=1;
  D.sub={};RECIPES.forEach(r=>D.sub[r.k]=20);D.items={};Object.keys(ITEMS).forEach(k=>D.items[k]=20);
  D.dex={};SYN.forEach(i=>D.dex[i.id]=1);try{STARTER_DEX.forEach(id=>D.dex[id]=1);}catch(e){}
  D.sea={};SEA_POOL.forEach(q=>D.sea[q.k]=20);
  D.museum={};FOSSILS.forEach(q=>D.museum[q.k]=now);D.musNpc=1;
  D.ship=Object.assign({},keep.ship||{},{lv:10});
  D.mq={i:MAINQ.length,c:0};D.mqv=1;
  D.pick=PICK_TOP()+2;D.sword=12;D.coreTool={pick:1,sword:1};D.deep=30;D.mhp=100;
  D.ach={};ACH.forEach(a=>D.ach[a.k]=day);D.title='arche';
  D.att=Object.assign({},keep.att||{},{s:30,tot:60});D.stars={};STARS.forEach(q=>D.stars[q.k]=now);
  D.exp={};EXPS.forEach(q=>D.exp[q.k]={ok:1});D.fcol={};FCOL.forEach((q,i)=>D.fcol[q.k]=day);
  /* 탐험: 열 행성 모두 4스테이지까지 열고 가 봄 · 우두머리 모두 물리침 */
  D.hst={};D.hvis={};HPLACES.forEach(A=>{const R=hReq(A);D.hst[A.id]={open:4,s1:R.s1,s2:R.s2,s2b:R.s2b,s3:R.s3,bd:''};D.hvis[A.id]={1:1,2:1,3:1,4:1};});
  /* 이야기 */
  const T=D.story={};T.end=now;T.clue={};T.grelic={};HPLACES.forEach(A=>{T.clue[A.id]=1;T.grelic[A.id]=day;});T.nine=day;T.relic=12;T.mem=[0,1,2,3];T.coreDoor=1;T.rank=4;T.fos=FOSSILS.length;
  T.mdex={};HPLACES.forEach(A=>[0,1,2].forEach(b=>T.mdex[A.id+':'+b]=day));T.comms=[];T.map=1;
  D.sunk={down:day,bell:day};D.sunkArr=day;D.pipiRib=true;
  /* 아르케 내핵: 열쇠 아홉 + 종 · 아홉 방 퍼즐 · 문지기 · 심장 */
  const C=T.core={keys:{},quiz:{},seen:{1:1,2:1,3:1,4:1,5:1},mem:[0,1,2,3],ob:{},open:1,fl:5,gate:day,bell:day,told:1,heart:day,body:1,pd:day,star:day,moa:1,mdex:{},kn:{},vein:{}};
  MAIN9.forEach(k=>{C.keys[k]=1;C.quiz[k]=1;});Object.keys(CORE_MON).forEach(k=>C.mdex[k]=1);
  /* 주민: 열 종족 한 명씩 함께 살고, 군도 주민 모두 만남 */
  D.ever=[];Object.keys(SPECIES).forEach(sp=>{for(let i=0;i<8;i++)D.ever.push(sp+'_'+i);});
  D.crew=Object.keys(SPECIES).slice(0,CREW_MAX).map(sp=>{const lk=resLook(sp,0),q=SPECIES[sp];return {id:'cw_'+sp+'_0',n:lk.name,lv:0,idx:0,sex:lk.sex,fav:q.fav,say:q.say,sp,from:'explore'};});
  D.arrive=[];D.leave=[];D.cq={};
  /* 건물·꾸미기 자리: 땅 위, 우주선·서로 겹치지 않게 */
  const taken=[];const far=(d,r)=>taken.every(([q,rr])=>q.angleTo(d)*PR>r+rr);
  if(D.ship&&D.ship.p)taken.push([new THREE.Vector3(...D.ship.p),5]);
  (D.deco||[]).filter(q=>q.w).forEach(q=>taken.push([new THREE.Vector3(...q.p),modelR(q.t)*.8]));
  const P0=PL.pos?PL.pos.clone().normalize():new THREE.Vector3(0,1,0);let seq=0;
  const spot=(r,near)=>{for(let i=0;i<6000;i++,seq++){up.set(hash(seq,91,D.seed)-.5,hash(seq,92,D.seed)-.5,hash(seq,93,D.seed)-.5).normalize();if(near&&i<4000)up.lerp(P0,.55+hash(seq,94,D.seed)*.4).normalize();const h=hgt(up);if(h<.95||h>3.4)continue;if(!far(up,r))continue;
      const d=up.clone(),f=P0.clone().sub(d).projectOnPlane(d);if(f.lengthSq()<1e-8)f.set(1,0,0).projectOnPlane(d);taken.push([d,r]);return {d,f:f.normalize()};}return null;};
  const put=(r)=>{const s=spot(r,true);return s?{p:s.d.toArray(),f:s.f.toArray()}:null;};
  D.mineGate=D.mineGate||put(4.6+2);if(D.mineGate&&keep.mineGate)taken.push([new THREE.Vector3(...D.mineGate.p),6.6]);
  D.labB=D.labB||put(7.6+2);if(D.labB&&keep.labB)taken.push([new THREE.Vector3(...D.labB.p),9.6]);
  D.bld=D.bld||{};Object.keys(D.bld).forEach(k=>taken.push([new THREE.Vector3(...D.bld[k].p),BLD[k].col+2]));
  Object.keys(BLD).forEach(k=>{if(!D.bld[k]){const g=put(BLD[k].col+2.5);if(g)D.bld[k]=g;}});
  /* 행성 Lv.10 (꾸미기 점수 ${LV_NEED[9]} 이상) */
  D.deco=(D.deco||[]).filter(q=>q.w);D.pv=2;const plan=[['statue',22],['house',16],['fountain',14],['crystal',14],['tree',22],['pine',16],['lamp',12],['flower',30]];
  plan.forEach(([t,n])=>{for(let i=0;i<n;i++){const s=spot(modelR(t)*.8+.8,false);if(!s)break;D.deco.push({t,p:s.d.toArray(),r:hash(seq,95,1)*6.28,vr:i%4});}});
  const sc=D.deco.reduce((a,q)=>a+(!q.w&&ITEMS[q.t]?ITEMS[q.t].v:0),0);
  return {D,score:sc,lv:planetLv()};
  }finally{S=keep;}}
/* GM 자기 계정을 완료 상태로 (두 번 눌러 확인) */
async function gmMeDone(){const msg=t=>{gmMeDone.msg=t;const m=$('#gmMmsg');if(m)m.innerHTML=t;};
  if(!(CUR&&CUR.gm))return msg('GM 계정에서만 쓸 수 있어요');if(VISIT)return msg('우리 행성에서 눌러 주세요');
  if(PL.lv==null||!PL.scene)return msg('행성 화면을 한 번 연 뒤에 다시 눌러 주세요');
  if(!gmMeDone.arm){gmMeDone.arm=1;clearTimeout(gmMeDone.t);gmMeDone.t=setTimeout(()=>{gmMeDone.arm=0;renderPanel();},6000);renderPanel();return;}
  gmMeDone.arm=0;clearTimeout(gmMeDone.t);msg('바꾸는 중…');let r;try{r=gmBuildDone();}catch(e){console.error(e);return msg('기록을 만들지 못했어요: '+esc(String(e.message||e)));}
  const D=r.D;D.look=JSON.parse(JSON.stringify(S.look||D.look));D.planetName=S.planetName||D.planetName;D.cfg=Object.assign({},S.cfg);
  S=D;try{save();saveFlush&&saveFlush();}catch(e){}
  if(CUR.sv){svDirty=1;const ok=await svPush(false);if(!ok)return msg('서버에 저장하지 못했어요 · 잠시 뒤 다시 눌러 주세요');}
  toast('👑 완료 상태로 바꿨어요 · 다시 불러와요',2000);setTimeout(()=>location.reload(),1200);}
async function gmMakeDone(){const lid=($('#gmDl')||{}).value,pw=($('#gmDp')||{}).value,msg=t=>{gmToolsHTML.msg=t;const m=$('#gmDmsg');if(m)m.innerHTML=t;};
  if(!(CUR&&CUR.gm&&CUR.sv))return msg('서버에 연결된 GM 계정에서만 만들 수 있어요');
  if(!lid||lid.trim().length<2)return msg('아이디를 2자 이상 적어 주세요');if(!pw||pw.length<4)return msg('비밀번호를 4자 이상 적어 주세요');
  if(PL.lv==null||!PL.scene)return msg('행성 화면을 한 번 연 뒤에 다시 눌러 주세요');
  msg('만드는 중…');let r;try{r=gmBuildDone();}catch(e){console.error(e);return msg('기록을 만들지 못했어요: '+esc(String(e.message||e)));}
  try{await svApi('gm_done',{lid:lid.trim(),pw,d:r.D});msg(`✔ 만들었어요! 아이디 <b>${esc(lid.trim())}</b> · 행성 Lv.${r.lv} · 우주선 Lv.10 · 엔딩·잠긴섬·내핵 완료<br>로그아웃한 뒤 이 아이디로 로그인해 보세요`);toast('🏁 완료 계정을 만들었어요',2400);}
  catch(e){const m=String(e.message||e);msg(/dup/.test(m)?'이미 다른 학생이나 계정이 쓰는 아이디예요':/bad name/.test(m)?'아이디는 2~16자예요':/short pw/.test(m)?'비밀번호는 4자 이상이에요':'서버에 저장하지 못했어요 · 서버 업데이트(update24)를 확인해 주세요');}}
window.__dp={noSave(){NOSAVE=1;},gmBuildDone,svPush,itCatalog,itName,get CUR(){return CUR;},sunkArrive,sunkSigTick,sunkOn,forgeOpen,forgeTry,bearOf,buildBld,exploreGo,makeChar,objMesh,BEND,coreGo,coreSt,coreAct,coreEnter,coreFinale,coreSync,doAct,isCore,addLabB,addBld,addGate,syncVillagers,MAPV,openTerm,puzOpen,PUZ_F,get PLo(){return PL;},openWPick,renderPanel,setTabRaw,bossStory,monDex,storyApp,HPLACES,snowPlace,T:THREE,rebuildChar,applyUI,holoTip,placeGhost,setGhost,addRoomDeco,SNW,snowGrab,snowSync,stepSnow,lakeInfo,cookMake,eatFood,foodGift,COOKP,WB,renderDex,forceWx(k){S.cfg.wx=k;ENV.slot=-1;},landAt,SHOP,clBag,lookFix,SEW,habOk,seaW,freshW,inW,hgt0,canPlace,decoLift,stepCritters,sewMake,sewWear,SEWP,chopSeason,enterMine,rot,musNext,museumArrival,enterRoom,musTalk,get RM(){return RM;},fosTotal,addDecoMesh,snapCell,canPlace,attendance,expGo,flowerBreed,crewQuest,achTick,FCOL,storyEnding,relicGot,bossStory,arcShards,heartTalk,moaSecret,storyTick,arcPct,comm,openTerm,ST,get ENV(){return ENV;},get S(){return S;},sendHome,adoptTalk,villL,quizGo,musFix,observe,fwLaunch,fwMake,party,photoOpen,shipDeco,rateVisit,get PHOTO(){return PHOTO;},podArrival,podDeparture,get ACT(){return ACT;},get VISIT(){return VISIT;},visitFriend,planetSoil,pileH,cellOf,cellDir,snapCell,bridgeAt,get BRS(){return BRS;},huntGo:(id,st)=>{HUNT_PICK={pid:id,st:st||1};if(!SC.hunt)initHunt();huntArrive();setTabRaw('hunt');},flyTo,warpTo,SPECIES,xTalk,exploreGo,genNpc,npcChar,get HTo(){return HT;},scr:d=>{const p=toScreen(d.clone().normalize().multiplyScalar(surfR(d.clone().normalize())),PL.cam);return [Math.round(p.x),Math.round(p.y)];},CURVE,BEND,offerMigrate,oldPack,askMigrate,supplyDrop,openSupply,buildBld,SHOP,shopTalk,loadTrades,get RM(){return RM;},bMoveTo,bldList,hgtAt:d=>hgt(d),shovelAt,WB,wbTile,snapTile,goDown,mineReset,heatHud,tierOf,facePhoto,visitFriend,visitHome,myCode,NETAPI,get VISIT(){return VISIT;},get FA(){return FA;},get curS(){return S;},SP,openTerm,qEv,repairShip,get onbDone(){return onboard.done;},holoSay,post,ENV,WX,stepEnv,hourNow,forceWx(k){S.cfg.wx=k;ENV.slot=-1;},CAMS,S,PL,MN,HT,CH,setTab,tapMine,tapHunt,tapPlanet,get pSub(){return pSub;},set pSub(v){pSub=v;},renderPanel,placeGhost,setGhost,refreshPlanetLv,applyStage,addGate,gotBook,dropItem,bookItem,openDex,LAB,doMix,doSyn,minePath,myCell,hAt,mineFront,GW,GD,planetMin,get bag(){return bagOpen;},set bag(v){bagOpen=v;},planetSea,doAct,get STG(){return STG;},actTarget,exitHere,flyTo,hVis,openWPick,hProg,goHunt,hPlace,HPLACES,spawnMon,hitMon,huntAttack,warpMap,ensureWarp,buildBld,WB,wbDec,wbMake,enterRoom,openWard,closeWard,get WARD(){return WARD;},RMS,tapRoom,roomGhost,roomPlace,stMove,shovelAt,hgt,TERRA:()=>TERRA,warpTo,enterLab,leaveLab,get RM(){return RM;},buildLabB,get curTab(){return curTab;}};