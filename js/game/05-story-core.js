/* ── 첫 화면(로그인 전) ── */
function gateErr(id,m){$(id).textContent=m;}
function showGate(){initSpace(LAST&&LAST.seed?{seed:LAST.seed,lv:LAST.lv}:null);SP.mode='gate';cine(true);curTab='space';$('#gate').hidden=false;
  if(SV_ON){$('#gToNew').hidden=true;const h=$('#gLogin .sbh');if(h)h.innerHTML='Sci-Bank 아이디·비밀번호 그대로 로그인해요<br>Sci-Bank에 로그인해 두면 이 화면 없이 바로 시작해요';
    if(SV_ERR)gateErr('#gErr',SV_ERR==='closed'?'테라포밍 플래닛2는 아직 준비 중이에요. 선생님이 열어 주시면 들어올 수 있어요.':SV_ERR==='expired'?'로그인이 만료되었어요. 다시 로그인해 주세요.':'서버에 연결하지 못했어요. 인터넷을 확인해 주세요.');}
  if(LAST&&LAST.name){$('#gPlanet').textContent='🪐 '+LAST.name;if(LAST.lid)$('#gId').value=LAST.lid;}
  $('#gToNew').onclick=()=>{$('#gLogin').hidden=true;$('#gNew').hidden=false;};$('#gToLogin').onclick=()=>{$('#gLogin').hidden=false;$('#gNew').hidden=true;};
  $('#gLocal').onclick=()=>{sessionStorage.removeItem('dp-gm');sessionStorage.setItem('dp-cur',JSON.stringify({lid:'__local',token:'local'}));(NOSAVE=1,location.reload());};
  $('#gLogin').addEventListener('submit',async e=>{e.preventDefault();const lid=$('#gId').value.trim(),pw=$('#gPw').value;if(!lid||!pw)return gateErr('#gErr','아이디와 비밀번호를 넣어 주세요.');
    let r;try{r=await NET.call('pg_login',{lid,pw});}catch(err){const m=String(err.message||err);return gateErr('#gErr',/locked/.test(m)?'여러 번 틀려서 10분 동안 잠겼어요. 조금 뒤에 다시 해 주세요.':/blocked/.test(m)?'사용할 수 없는 계정이에요. 선생님께 물어보세요.':'서버에 연결하지 못했어요. 인터넷을 확인해 주세요.');}if(!r)return gateErr('#gErr','아이디 또는 비밀번호가 맞지 않아요.');sessionStorage.setItem('dp-cur',JSON.stringify(r));sessionStorage.removeItem('dp-nosb');sessionStorage.removeItem('dp-gm');await fadeTo(1);(NOSAVE=1,location.reload());});
  $('#gNew').addEventListener('submit',async e=>{e.preventDefault();const lid=$('#nId').value.trim(),pw=$('#nPw').value;
    if(!/^[A-Za-z0-9_]{4,16}$/.test(lid))return gateErr('#nErr','아이디는 영문·숫자 4~16자예요.');if(pw.length<4)return gateErr('#nErr','비밀번호는 4자 이상이에요.');if(pw!==$('#nPw2').value)return gateErr('#nErr','비밀번호 확인이 달라요.');
    try{const r=await NET.call('pg_signup',{lid,pw});sessionStorage.removeItem('dp-nosb');sessionStorage.setItem('dp-cur',JSON.stringify(r));await fadeTo(1);(NOSAVE=1,location.reload());}catch(err){gateErr('#nErr','이미 있는 아이디예요.');}});}

/* ── 처음 가입: 도우미 → 이름 → 모습 → 비행·불시착 → 우주선 고치기 ── */
async function onboard(){initSpace();SP.mode='load';curTab='space';cine(true);await fadeTo(0,false,500);
  if(CUR&&(CUR.sb||CUR.sv)&&!S.migr)oldGet();
  await holoSay('안녕하세요! 저는 이 단말기의 홀로그램 도우미 <b>피피</b>예요.');
  await askMigrate();
  const form=`<div class="hbox"><label>캐릭터 이름</label><input id="oNm" maxlength="8" placeholder="예: 도트"><p class="err" id="oErr"></p></div>`;
  holoSay.check=async()=>{const nm=$('#oNm').value.trim();if(!nm){$('#oErr').textContent='이름을 지어 주세요.';return false;}
    try{await NET.call('pg_name_claim',{k:'c',n:nm});}catch(e){$('#oErr').textContent='이미 다른 친구가 쓰는 이름이에요. 다른 이름을 지어 주세요.';return false;}
    /* 행성 이름은 엔딩(우주선 Lv.10) 때 지어요 */S.look.name=nm;save();return true;};
  await holoSay('당신의 이름은 무엇인가요?',['확인'],form);
  await holoSay(`<b>${S.look.name}</b>의 모습은요?`,['만들러 가기']);holoHide();
  S.onb='create';save();if(!SC.char)initChar();rebuildChar();curTab='char';cine(true,true);resize();renderPanel();
  await new Promise(r=>{onboard.done=r;});
  cine(true);holoHide();await fadeTo(1,false,500);curTab='space';SP.mode='fly';SP.t=0;SP.crashed=false;SP.ship.visible=true;await fadeTo(0,false,500);
  await wait(6400);await fadeTo(1,false,700);
  S.onb='crash';S.born=S.born||new Date(Date.now()).toISOString().slice(0,10);S.ship={lv:0};save();startPlanet(true);}
/* 다시 로그인: 자전하는 행성·소행성·혜성 로딩 → 행성 위 캐릭터 → 시작 */
async function loadingScreen(){initSpace();SP.mode='load';curTab='space';cine(true);const L=$('#loadUI');L.hidden=false;$('#loadW').hidden=false;
  const nm=pName(),air=stageOf(planetLv())>0,fixed=(S.ship&&S.ship.lv||0)>=10;
  /* 우주선을 다 고치기 전엔 날 수 없으니 착륙 문구는 수리 완료(Lv.10) 뒤부터 */
  const pool=(fixed?['🛰 우주선 신호를 찾는 중…',`🌌 ${nm} 궤도에 진입하는 중…`,'☄️ 소행성 띠를 피해 가는 중…','📡 피피가 착륙 지점을 계산하는 중…'].concat(air?[`🪐 ${nm} 대기권을 통과하는 중…`]:[])
    :['📡 우주선 비상 신호를 확인하는 중…',`🌌 ${nm}의 위치를 찾는 중…`,'🔧 피피가 엔진 상태를 점검하는 중…','☄️ 주변 소행성을 살피는 중…']).sort(()=>rnd()-.5),fin=fixed?'🌑 착륙 다리를 펴는 중…':`🛰 ${nm}에 접속하는 중…`;if(!fixed&&rnd()<.35)pool[1]='📡 땅속 신호가 또 뛰는 중… 쿵, 쿵';
  $('#loadT').textContent=pool[0];for(let i=0;i<=40;i++){$('#loadI').style.width=(i*2.5)+'%';if(i===14)$('#loadT').textContent=pool[1];if(i===30)$('#loadT').textContent=fin;await wait(70);}
  await fadeTo(1,false,500);L.hidden=true;startPlanet(false);}
async function startPlanet(afterCrash){if(!PL.scene)initPlanet();curTab='planet';setTab('planet');cine(true);PL.intro=1.6;await fadeTo(0,false,700);
  if(afterCrash){await wait(1400);await holoSay('쿵… 다친 데는 없어요! 이상한 신호를 따라가다가 이 행성에 떨어졌어요. 미안해요, 제가 항로를 틀었나 봐요.');
    await holoSay('단말기로 우주선 상태를 볼게요. 부품 열 개가 모두 빨간불이에요. 그래도 이 행성 원소로 하나씩 고칠 수 있어요. <b>우주선을 고쳐야 해요!</b>');
    await holoSay('앞으로 할 일은 단말기(📱)의 퀘스트에 알려 드릴게요. 가끔 제가 나와서 도와 드릴게요!',['시작하기']);holoHide();S.onb='done';save();}
  else await wait(900);
  cine(false);setTab('planet');updQuestBadge();if(CUR&&(CUR.sb||CUR.sv)&&S.onb==='done')setTimeout(async()=>{if(!S.migr)await askMigrate();if(S.migr&&S.migr.pend)supplyDrop();},600);if(!SP.keep&&SC.space){delete SC.space;}}

/* ── 우주선 수리(Lv.0~10) ── */
/* 우주선 수리 (12-09 밸런스: 엔딩까지 하루 30분씩 한 달 이상) — 원소 ×4 + 뒷단계는 탐험 특산 재료·우두머리 유물·행성 Lv + 수리마다 며칠 기다림 */
const SHIP_COST=[{C:3,Si:2},{Fe:4,Si:6},{Fe:12,Cu:4,O:12},{Si:16,Ca:8,Fe:12},{Cu:12,Fe:16,N:8},{Na:8,Cl:8,Si:20,Fe:16},{Cu:20,Fe:24,Ca:12},{Au:4,Cu:20,Si:24},{Au:8,Fe:32,N:16},{Au:12,Cu:32,Fe:40,Si:32}];
const SHIP_X=[{},{},{},{x:2},{x:4,plv:4},{x:6},{x:8,boss:1,plv:5},{x:10,boss:2},{x:12,boss:3,plv:7},{x:16,boss:4,plv:8}],SHIP_DAYS=[0,0,1,1,1,1,2,2,2,3];
const xmHave=()=>Object.entries(S.mat||{}).reduce((a,[k,n])=>a+(k.startsWith('xm_')?Math.max(0,n):0),0),bossHave=()=>Object.keys(ST().grelic||{}).length;
function shipOk(lv){const c=SHIP_COST[lv],x=SHIP_X[lv]||{};return hasNeed(c)&&xmHave()>=(x.x||0)&&bossHave()>=(x.boss||0)&&planetLv()>=(x.plv||0);}
function xmPay(n){while(n>0){const e=Object.entries(S.mat||{}).filter(([k,v])=>k.startsWith('xm_')&&v>0).sort((a,b)=>b[1]-a[1])[0];if(!e)break;S.mat[e[0]]--;n--;}}
function dayAdd(d,n){const t=new Date(Date.parse(d)+n*864e5);return t.toISOString().slice(0,10);}
function shipTick(){const f=S.ship&&S.ship.fix;if(!f||kday()<f.due)return;delete S.ship.fix;shipDone(f.to-1);}
const SHIP_PART=['연료관','선체 판','배선','착륙 다리','엔진 노즐','산소 장치','항법 컴퓨터','추진기','방어막','워프 코어'];
function repairShip(){const lv=S.ship.lv;if(lv>=10||S.ship.fix)return;const c=SHIP_COST[lv];if(!shipOk(lv))return;payNeed(c);xmPay((SHIP_X[lv]||{}).x||0);const dd=SHIP_DAYS[lv]||0;
  if(dd>0){S.ship.fix={to:lv+1,due:dayAdd(kday(),dd)};save();toast(`🔧 피피가 <b>${SHIP_PART[lv]}</b>을(를) 고치기 시작했어요<br><small>${dd}일 뒤(한국 시간 날짜가 바뀌면) 끝나요</small>`,3000);renderTerm();return;}shipDone(lv);}
function shipDone(lv){S.ship.lv=lv+1;save();/* PIXELFX-PC */if(!(S.cfg&&S.cfg.noflash))window.__pcfx&&__pcfx.levelUp();if(S.ship.lv===10)raiseShip();else updShip();qEv('repair');
  toast(`🔧 ${SHIP_PART[lv]} 수리 완료! 우주선 Lv.${S.ship.lv}/10`,2400);{const L=S.ship.lv;setTimeout(()=>storyRepair(L),700);}renderTerm();}
function updShip(){if(!PL.ship)return;const k=1-S.ship.lv/10;PL.ship.userData.tilt=k;placeOnSphere(PL.ship,PL.ship.userData.dir,PL.ship.userData.rot,-.6*k);PL.ship.rotateX(.45*k);PL.ship.rotateZ(-.2*k);PL.ship.userData.stand=0;if(S.ship.lv>=10&&!PL.ship.userData.raising)setStand(PL.ship);}
/* 다 고친 우주선: 꼬리를 땅에 대고 서 있음 */
function setStand(sh){const up=sh.position.clone().normalize(),O=shipPose(sh,up,up.clone().multiplyScalar(surfR(up)+.1));O.place(O.qV,O.gp);sh.userData.stand=1;}
async function raiseShip(){const sh=PL.ship;if(!sh)return;sh.userData.raising=1;placeOnSphere(sh,sh.userData.dir,sh.userData.rot,0);const up=sh.position.clone().normalize(),O=shipPose(sh,up,up.clone().multiplyScalar(surfR(up)+.1)),fx=(p,c)=>dust(p,up,c,1);
  await wait(500);await tween(1600,u=>{const e=easeIO(u);O.place(O.q0.clone().slerp(O.qV,e),O.tailW.clone().lerp(O.gp,e));if(rnd()<.5)ringDust(fx,O.gp,up,1.5+rnd()*2,0xe8e0d0);});
  for(let i=0;i<10;i++)ringDust(fx,O.gp,up,2+rnd()*2.5,0xe8e0d0);sh.userData.raising=0;sh.userData.stand=1;}
/* 사다리: 문 아래 옆구리(로컬 +x)에서 꼬리 쪽(-z)으로 펼쳐짐 */
const LAD_X=2.05,LAD_TOP=.05,LAD_LEN=4.75;
function shipLadder(sh){if(sh.userData.lad)return sh.userData.lad;const g=new Geo(),c='#9aa2ac';[-1,1].forEach(sd=>g.add(CYL(.055,.055,LAD_LEN,6),c,{p:[0,sd*.33,-LAD_LEN/2],r:[Math.PI/2,0,0],j:.02}));
  for(let z=.3;z<LAD_LEN-.1;z+=.45)g.add(BOX(.07,.66,.07),'#c8ced8',{p:[0,0,-z],j:.02});g.add(BOX(.3,.8,.12),'#5a5a6a',{p:[-.12,0,0]});
  const lad=new THREE.Group(),m=vmesh(g.build());lad.add(m);lad.position.set(LAD_X,1.75,LAD_TOP);lad.scale.z=.01;lad.visible=false;sh.add(lad);return sh.userData.lad=lad;}
const ladderTo=(sh,out,ms=700)=>{const l=shipLadder(sh),a=l.scale.z,b=out?1:.01;l.visible=true;return tween(ms,u=>l.scale.z=lerp(a,b,easeIO(u))).then(()=>{if(!out)l.visible=false;});};
const ladW=(sh,z,x=LAD_X+.45)=>{sh.updateMatrixWorld(true);return sh.localToWorld(new THREE.Vector3(x,1.75,z));};
/* 사다리 오르내리기: 팔다리를 번갈아 움직이며 z0 → z1 */
const climb=(c,sh,z0,z1,ms,setFx)=>new Promise(res=>{let t=0;setFx((cc,dt)=>{t+=dt*1000;const u=Math.min(1,t/ms),ph=t/90;cc.g.position.copy(ladW(sh,lerp(z0,z1,u)));cc.g.scale.setScalar(1);
  cc.armL.rotation.x=-2.5+Math.sin(ph)*.45;cc.armR.rotation.x=-2.5-Math.sin(ph)*.45;cc.legL.rotation.x=-.5+Math.sin(ph)*.55;cc.legR.rotation.x=-.5-Math.sin(ph)*.55;if(u>=1){setFx(null);res();}});});
/* 문턱에서 안으로 쏙 / 밖으로 쏙 */
const slip=(c,sh,inn,ms,setFx)=>new Promise(res=>{let t=0;const a=ladW(sh,LAD_TOP),b=sh.localToWorld(SH_DOOR.clone());setFx((cc,dt)=>{t+=dt*1000;const u=Math.min(1,t/ms),e=inn?u:1-u;cc.g.position.copy(a).lerp(b,e);cc.g.scale.setScalar(Math.max(.01,1-e*.7));if(u>=1){setFx(null);res();}});});
async function ladderBoard(sh,c,setFx,walkTo){const base=ladW(sh,-4.7);await walkTo(base);await doorTo(sh,true);await ladderTo(sh,true);await climb(c,sh,-4.7,LAD_TOP,1500,setFx);await slip(c,sh,true,350,setFx);c.g.visible=false;c.g.scale.setScalar(1);await doorTo(sh,false,300);await ladderTo(sh,false,600);}
async function ladderLeave(sh,c,setFx,place){await doorTo(sh,true);await ladderTo(sh,true);c.g.visible=true;await slip(c,sh,false,350,setFx);await climb(c,sh,LAD_TOP,-4.7,1400,setFx);c.g.scale.setScalar(1);place(ladW(sh,-4.7,LAD_X+1.3));await ladderTo(sh,false,600);await doorTo(sh,false,300);}
async function holoTip(text){if(cineOn||(S.cfg&&S.cfg.tips===false))return;await holoSay(text,['알겠어요']);holoHide();}
/* ═════ 스토리: Sci-Bank 테라포밍 협회 · 아르케 군도 · 피피(길잡이) ═════ */
const ST=()=>{S.story=S.story||{};return S.story;};
function storyLog(t){if(VISIT)return;S.holoLog=S.holoLog||[];S.holoLog.push({t:t.replace(/<[^>]+>/g,''),d:Date.now()});if(S.holoLog.length>60)S.holoLog.shift();save();}
async function npcSay(nm,lines,btn){const was=holoSay.nm;holoSay.nm=nm;let k=0;for(let i=0;i<lines.length;i++)k=await holoSay(lines[i],i===lines.length-1?(btn||['알겠어요']):['다음']);holoSay.nm=was;holoHide();return k;}
async function storyTip(nm,lines,btn){if(cineOn||VISIT||!$('#holo').hidden){storyQ.push([nm,lines,btn]);return;}await npcSay(nm,lines,btn);if(storyQ.length){const n=storyQ.shift();setTimeout(()=>storyTip(...n),600);}}
const storyQ=[];
/* 수리 단계마다 피피 한마디 */
const REPAIR_SAY=['연료가 흘러요! 그런데… 방금 발밑에서 뭔가 울린 것 같지 않아요?<br>괜찮아요. 하나씩 고치면 돼요. 저도 같이 있을게요.',
 '선체 판으로 구멍을 막았어요! 이제 바람이 새지 않아요. 다음은 계기판을 살릴 배선이에요.',
 '불이 들어왔어요! 어… 그 신호가 또 잡혀요. 이번엔 발밑에서요.<br>쿵, 쿵… 우주에서 들었던 신호랑 박자가 똑같아요.',
 '착륙 다리가 펴졌어요! 아직 멀리는 못 가지만, 근처 행성까지는 짧게 점프할 수 있어요.',
 '엔진 소리가 나요! 그런데 엔진이 땅속 박자를 따라 하는 것 같아요. 쿵, 쿵… 기분 탓이겠죠?',
 '산소 장치 완료! 이제 이웃 행성 친구들을 태워 와도 숨 쉴 걱정이 없어요.',
 '군도 지도가 떴어요. 행성 아홉 개가 둥글게… 그런데 가운데가 바로 우리 행성이에요.<br>원래 이 자리에 뭔가 큰 게 있었던 것 같아요.',
 '추진기가 힘차게 돌아요! 수정굴이나 구름섬 같은 먼 행성까지 갈 수 있겠어요.',
 '방어막이 켜졌어요. 마지막은 워프 코어예요.<br>…이상해요. 워프 코어 생각만 하면 가슴이 두근거려요. 저한테 가슴이 있나요?'];
function storyRepair(lv){if(lv>=10){storyEnding();return;}closeTerm();storyTip(HELPER,[REPAIR_SAY[lv-1]]);if(lv===2)setTimeout(()=>comm('레오','내 행성엔 벌써 바다가 생겼다고! 넌 아직이지?'),9000);}
/* 통신 (협회·라이벌 레오) */
function comm(from,t){if(VISIT)return;const T=ST();T.comms=T.comms||[];const s=`[${from}] ${t}`;T.comms.push({t:s,d:Date.now()});if(T.comms.length>30)T.comms.shift();storyLog('📡 '+s);toast(`📡 <b>통신</b><br>${s}`,4200);}
/* 피피의 기억 조각: 고대 유물 조각 1·3·5·10개째 */
const MEMS=[[1,'이 무늬… 어디서 봤더라? 머릿속에서 자꾸 반짝여요.'],[3,'가끔 지도에 없는 길이 떠올라요. 가 본 적도 없는데, 어디로 가면 되는지 알 것 같아요.'],
 [5,'꿈을 꿨어요. 큰 별 위에서 누군가에게 길을 알려 주는 꿈이요.'],[10,'그 꿈속 별이 부서지던 날, 누군가 저를 불렀어요. "길잡이야, 다시 돌아와." …저를요?']];
function relicGot(n){if(VISIT)return;const T=ST(),a=T.relic||0;T.relic=a+n;MEMS.forEach(([c,t],i)=>{if(a<c&&T.relic>=c){T.mem=T.mem||[];if(!T.mem.includes(i)){T.mem.push(i);storyLog(`??? 기억 조각 ${T.mem.length}: ${t}`);setTimeout(()=>storyTip(`${HELPER} · ??? 기억 조각`,[`🏺 고대 유물 조각을 보다가 피피가 멈췄어요…<br><br><i>${t}</i>`]),1200);}}});save();}
/* 유성우 밤 → 다음 날 아르케 조각 */
const ARC_G={k:'arcShard',n:'아르케 조각',i:'🌠'};
function arcOpen(n){for(let i=0;i<n;i++){if(rnd()<.45){addMat('relic',1);toast('🌠 아르케 조각 안에서 <b>🏺 고대 유물 조각</b>이 나왔어요!',2400);}else{const L=['Au','Ag','Li','B','Pt','Ti'].filter(k=>EL[k]),e=pickOf(L),c=1+(rnd()<.4?1:0);addEl(e,c);toast(`🌠 아르케 조각 안에서 귀한 원소 <b>${e}${c>1?' ×'+c:''}</b>이(가) 나왔어요!`,2200);}}}
function meteorFx(){const F=$('#meteorFx');if(!F)return;const m=document.createElement('i');m.className='mtr';const w=innerWidth,h=innerHeight;m.style.left=(w*.2+rnd()*w*.9)+'px';m.style.top=(rnd()*h*.35)+'px';m.style.animationDuration=(.7+rnd()*.6)+'s';F.appendChild(m);setTimeout(()=>m.remove(),1500);}
function arcShards(){const P=PL;if(!P.scene||!P.pos)return;const up=P.pos.clone().normalize();let k=0;for(let i=0;i<6;i++){const ax=new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).cross(up).normalize(),d=up.clone().applyAxisAngle(ax,(5+rnd()*9)/PR).normalize();if(!landAt(d))continue;dropItem(ARC_G,d,0);k++;}
  if(k)setTimeout(()=>storyTip(HELPER,['좋은 아침이에요! 밤새 별똥별이 떨어진 자리에 <b>🌠 아르케 조각</b>이 반짝여요. 가까이 가서 주워 봐요!']),800);}
/* 진행도: 아르케 복원도 · 견습생 등급 · 장 */
const crewN=()=>(S.crew||[]).length;
function arcParts(){const T=ST(),fos=Math.max(T.fos||0,fosTotal());if(fos!==(T.fos||0))T.fos=fos;const ps=planetSea(),sg=ps.filter(q=>(S.sea||{})[q.k]).length,rg=SYN.filter(i=>S.dex[i.id]).length;
  return [['🪐 행성 단계',pStage()/2],['🐾 만난 주민',Math.min(1,everN()/72)],['📖 도감',(rg/SYN.length+sg/ps.length+musN()/FOSSILS.length)/3],['🚀 우주선 수리',((S.ship||{}).lv||0)/10]];}
const arcPct=()=>Math.floor(arcParts().reduce((a,[,v])=>a+v*25,0)+1e-6);
const RANKS=['견습생','정식 테라포머','선임 테라포머','수석 테라포머','아르케 지기'];
function rankIdx(){const lv=(S.ship||{}).lv||0;let r=0;if(pStage()>=1&&lv>=5)r=1;if(r>=1&&everN()>=20&&lv>=10)r=2;if(arcPct()>=100)r=3;if(coreHeart())r=4;return r;}
const STCH=[{n:'쿵!',to:1,s:'연기 나는 우주선 옆에서 깨어났어요. 피피가 빨간 부품 열 개를 띄웠고, 바위를 깨 돌을 모아 광산 입구를 지었어요. 피피는 "하나씩 고치면 돼요. 저도 같이 있을게요"라고 약속했어요.'},
 {n:'불이 들어왔어요',to:3,s:'선체 판으로 구멍을 막고 배선을 고치자 계기판에 불이 들어왔어요. 그런데 그 신호가 다시 떴어요. 쿵, 쿵. 이번엔 발밑에서요. 실험실을 짓고, 누가 남겼는지 모르는 레시피북을 모으기 시작했어요.'},
 {n:'바다가 생긴 날',to:4,s:'하늘이 파래지고 바다가 차올랐어요. 착륙 다리를 고쳐 근처 행성까지 짧게 점프할 수 있게 됐고, 처음으로 동물 주민을 만났어요. 워프게이트가 생겨 가 본 곳은 언제든 다시 갈 수 있어요.'},
 {n:'이웃',to:6,s:'부탁을 들어준 주민이 이사 왔어요. 모아가 로비를 데리고 와서 상점을 열었고, Sci-Bank 협회에서 보급 상자와 편지가 왔어요. "무사해서 다행이야. 거기서 할 수 있는 걸 해 봐."'},
 {n:'깊은 곳',to:7,s:'항법 컴퓨터가 군도 지도를 띄웠어요. 아홉 행성이 둥글게 놓여 있고, 가운데에 우리 행성이 있었어요. 광산 깊은 곳에서는 화석과 고대 유물 조각이 나왔어요. 이 행성에 예전에 누군가 살았던 거예요.'},
 {n:'먼 행성들',to:9,s:'더 먼 행성까지 갈 수 있게 됐어요. 고양이들은 유물 무늬를 살려 주고, 부엉이들은 심장 소리 노래를 들려주고, 로봇 수리공은 아르케를 지키던 기계와 길잡이 프로그램 이야기를 꺼냈어요.'},
 {n:'워프 코어',to:10,s:'워프 코어가 켜지던 날, 땅속 신호가 가장 크게 울렸어요. 쿵, 쿵. 그리고 피피가 모든 걸 기억해 냈어요. 이 별은 부서진 아르케의 심장이었고, 피피는 그 별의 길잡이였어요.'}];
const chNow=()=>{const lv=(S.ship||{}).lv||0;const i=STCH.findIndex(c=>lv<c.to);return i<0?STCH.length:i;};
/* 우두머리 = 아르케 수호 기계의 조각 · 물리치면 한마디 + 단서 + 유물 조각 */
/* 9개 행성 이야기 문서 (12-08, 12-09 승인): [쓰러지며 하는 말, 주민 단서, 원래 모습, 남은 명령, 잠긴섬 떡밥] */
const BOSS_ST={field:['…흙이 다시 고르게 흐르는군. 정원사들에게 미안하다고 전해 줘.','우리 흙은 원래 가운데에서 왔대. 할머니의 할머니 때부터 그렇게 말했어.','정원 관리 기계. 아르케 땅속에 뿌리를 뻗어 영양을 고르게 나누었어요.','흙을 지켜라'],
 desert:['길을 막으면 아무도 헤매지 않을 줄 알았다. 다시 비춰 주마.','모래 속에서 오래된 길 표지판이 나왔어! 화살표가 전부 군도 가운데를 가리켜.','길잡이 등대. 모래폭풍 속에서 꼬리 끝 등불로 상인들에게 길을 비춰 주었어요.','아무도 길을 잃지 않게 하라'],
 beach:['지금이… 몇 시지? 아, 가운데 별의 시간에 맞춰야 했는데.','옛 기록에 그렇게 적혀 있어. 물때가 가운데 행성 쪽으로 당겨진다고.','물때 시계. 머리의 왕관은 시계 톱니예요. 아르케의 바다가 제시간에 차고 빠지게 했어요.','물때를 맞춰라','그런데 기록 끝에 한 줄이 더 있어. "물때는 가운데로, 그리고 아주 먼 곳으로 당겨진다."'],
 ice:['녹여도… 괜찮은 건가? 안에 든 것들은 아직 살아 있어.','부엌 얼음 속에 옛 화석이 갇혀 있었어. 아르케에 살던 생물의 흔적이래.','냉동 창고의 문지기. 가슴의 문 안에 아르케의 씨앗과 기록을 지켰어요.','아무것도 녹게 하지 마라'],
 mush:['기록이… 넘쳤구나. 첫 레시피를 쓴 분은 늘 "한 장씩 천천히"라고 했는데.','레시피북을 처음 쓴 사람 메모를 찾았어. "길을 잃은 이에게 — 길잡이가"라고 적혀 있어.','서고 관리 기계. 아르케의 기록을 포자에 담아 잊히지 않게 퍼뜨렸어요.','모두 기록하라'],
 volc:['불은… 나누는 거였지. 곰들에게 다시 맡기마.','대장간 구석에서 옛 망치가 나왔어. 워프 코어를 두드려 본 적 있는 망치래.','용광로 화로. 등껍질 안의 불로 아르케의 부품을 녹이고 다듬었어요.','불을 꺼뜨리지 마라'],
 crys:['보낼 곳이… 아직 있었구나. 가운데 별이 다시 빛을 원하고 있어.','유물 조각 있으면 줘 봐. 무늬를 또렷하게 다듬어 줄게. 아르케의 옛 지도가 보일 거야.','빛 나눔 기계. 빛을 쪼개 군도 곳곳으로 고르게 보냈어요.','빛을 잃지 마라'],
 cloud:['(말 대신 낮게 노래해요) 쿵… 쿵…','옛 노래가 있어. "가운데 행성의 심장 소리가 다시 들리면, 바람 길이 열린다네."','노래 고래. 아르케의 심장 소리를 노래에 실어 군도 전체에 전했어요.','노래를 멈추지 마라','노래의 마지막 절은 이래. "열 번째 노래는 물 아래에서 부르네."'],
 sunk:['물을… 멈춰도 되는 거였구나. 난 보낼 곳이 없는 줄도 몰랐어.','이제 바다가 날마다 조금씩 내려갈 거야. 종탑이 물 밖으로 나오면… 종을 다시 울릴 수 있어!','물길 기계. 여덟 관 다리로 땅속 깊은 물을 퍼 올려 아르케 전체에 나누었어요.','물을 멈추지 마라'],
 mech:['길잡이는… 아직 있나? 있다면… 우리 모두 다시 고칠 수 있겠지.','아르케를 지키던 아홉 기계가 있었고, 그들에게 명령을 내리던 길잡이 프로그램이 하나 있었대.','공장장 기계. 다른 여덟 수호 기계를 고치던 맏형이었어요.','부품을 잃지 마라']};
/* 작은 괴물·큰 괴물 이야기 (괴물 도감) */
const MON_ST={field:['원래 꽃가루를 옮기던 순한 벌레예요. 골렘이 땅을 흔들자 놀라서 사나워졌어요','골렘이 뿌리를 끌어당길 때 떨어져 나온 흙이 굳어서 움직이기 시작했어요'],
 desert:['상인들이 떨어뜨린 동전을 모으는 버릇이 있어요. 사막여우들의 골칫거리예요','전갈왕이 일으킨 폭풍에서 떨어져 나온 바람 조각이 혼자 떠돌게 됐어요'],
 beach:['원래 물때에 맞춰 바다를 오가던 해파리예요. 물때가 엉키자 뭍까지 밀려와 갈 곳을 잃었어요','해변의 소금밭을 자기 것이라고 생각해요. 물범들이 말리던 생선까지 지켜 버려요'],
 ice:['서리 거인이 뿜은 냉기가 눈에 스며서 눈덩이가 움직이게 됐어요','주변의 열을 빨아들이는 버릇이 있어요. 펭귄들의 모닥불이 자꾸 꺼지는 이유예요'],
 mush:['왕버섯 수호자가 너무 많이 날린 포자들이 뭉쳐서 제멋대로 떠돌아요','종이 냄새를 좋아해서 사슴들의 레시피북을 갉아 먹어요. 레시피북이 떨어지는 이유예요'],
 volc:['원래 대장간 화로 옆에서 불씨를 지키던 도마뱀이에요. 화로를 빼앗기자 떠돌이가 됐어요','거북왕이 화로 불을 너무 세게 지펴서 넘쳐흐른 용암이 굳지 못하고 돌아다녀요'],
 crys:['여왕이 가둔 빛 주변에 몰려들어서, 빛을 조금씩 훔쳐 먹으며 살아요','프리즘 여왕이 빛을 가두려고 쌓은 수정 벽이 떨어져 나와 움직이기 시작했어요'],
 cloud:['원래 부엉이들의 짐을 같이 나르던 새들이에요. 바람 길이 끊기자 길을 잃고 사나워졌어요','폭풍 고래가 뿜은 폭풍의 조각이에요. 번개 알갱이는 이 구름이 모아 둔 거예요'],
 sunk:['문어가 뿜는 물살에 휩쓸려 다니다 성질이 급해졌어요','예전에는 마을 연못에 살던 거북이에요. 지금은 지붕 위를 자기 자리라고 우겨요'],
 mech:['공장에서 떨어진 나사들이에요. 거인의 신호를 받고 스스로 움직이기 시작했어요','원래 공장을 순찰하던 드론이에요. 수리를 못 받아 녹이 슬고 사람과 침입자를 구분하지 못해요']};
/* 🌊 잠수: 산소 줄어듦 · 바다 내려가기 · 종 */
const sunkDays=()=>{const d=(S.sunk||{}).down;if(!d)return 0;const n=Math.round((Date.parse(kday())-Date.parse(d))/864e5);return isFinite(n)?clamp(n,0,3):0;};
function diveSetup(A,st){const o2=$('#o2');if(!A.under){if(o2)o2.hidden=true;HT.o2=null;HT.fogNear=40;HT.fogFar=140;if(HT.bub){HT.scene.remove(HT.bub);HT.bub=null;}return;}
  HT.o2=100;if(!o2){const d=document.createElement('div');d.id='o2';d.className='chip pbox';d.style.cssText='position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 196px);transform:translateX(-50%);z-index:6;font-size:12px;display:flex;gap:6px;align-items:center;white-space:nowrap';d.innerHTML='🫧 산소 <div style="width:120px;height:10px;border:2px solid #2a2140;background:#fff"><i style="display:block;height:100%;width:100%;background:#5ad0ff"></i></div><b id="o2L"></b>';document.body.appendChild(d);}
  $('#o2').hidden=false;$('#o2L').textContent=A.layer[st]||'';HT.fogNear=8;HT.fogFar=st>=4?38:st>=3?50:64;
  if(HT.bub)HT.scene.remove(HT.bub);const N=60,g=new THREE.BufferGeometry(),pos=new Float32Array(N*3);for(let i=0;i<N;i++){pos[i*3]=(rnd()-.5)*FL*2;pos[i*3+1]=-14+rnd()*28;pos[i*3+2]=(rnd()-.5)*FW*2;}g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  HT.bub=new THREE.Points(g,new THREE.PointsMaterial({color:0xdff8ff,size:.35,transparent:true,opacity:.8}));HT.scene.add(HT.bub);
  if(!(S.tut||{}).dive){S.tut=S.tut||{};S.tut.dive=1;save();setTimeout(()=>holoTip('여기는 물속이에요! 위쪽 🫧 <b>산소</b>가 다 떨어지면 섬으로 올라가야 해요.<br><small>층이 깊을수록 어둡고 괴물이 세요 · 우파루파 잠수부가 함께 살면 숨이 더 오래가요</small>'),900);}
  if(S.sunk&&S.sunk.down&&!S.sunk.bell&&sunkDays()>=3)setTimeout(sunkBell,1200);}
function stepDive(dt){if(HT.o2==null||!hPlace().under||cineOn)return;const st=hStage(),k=(hasPerk('axo')?1/1.5:1)*(1+st*.15);HT.o2=Math.max(0,HT.o2-dt*100/120*k);const i=$('#o2 i');if(i){i.style.width=HT.o2+'%';i.style.background=HT.o2<25?'#ff6a5a':'#5ad0ff';}
  if(HT.bub){const a=HT.bub.geometry.attributes.position;for(let j=0;j<a.count;j++){let y=a.getY(j)+dt*(1.2+(j%5)*.3);if(y>14)y=-14;a.setY(j,y);}a.needsUpdate=true;}
  if(HT.o2<=25&&!HT.o2w){HT.o2w=1;toast('🫧 산소가 얼마 안 남았어요!',1800);}if(HT.o2>25)HT.o2w=0;
  if(HT.o2<=0){HT.o2=null;HT.auto=false;HT.held=false;toast('🫧 숨이 차서 섬으로 올라왔어요<br><small>잃은 것은 없어요 · 다시 워프게이트나 우주선으로 내려가요</small>',2800);setTimeout(()=>warpTo('planet'),300);}}
async function sunkBell(){if(!S.sunk||S.sunk.bell)return;S.sunk.bell=kday();addMat('bell',1);save();sfx('pick');
  await storyTip('🦎 잠긴섬 우파루파들',['바다가 사흘 동안 쭉 내려가서… 종탑이 물 밖으로 나왔어!','<small>(데엥— 데엥— 오래 잠겨 있던 종이 다시 울려요)</small>','고마워. 이 종소리를 다시 듣고 싶었어. 종은 네가 가져가. 가운데 별에서 이 소리를 기다리는 곳이 있대.']);
  await storyTip(HELPER,['이 종소리… 기억나요. 아르케에서 하루가 끝날 때 울리던 소리예요.<br><small>🔔 <b>종탑의 종</b>을 받았어요 · 광산 깊은 곳의 문과 이어질 것 같아요</small>']);}
function monDex(A,big,boss){if(VISIT)return;const T=ST();T.mdex=T.mdex||{};const k=A.id+':'+(boss?2:big?1:0);if(T.mdex[k])return;T.mdex[k]=kday();save();if(!boss)toast(`📕 괴물 도감에 <b>${A.mon[big?1:0]}</b>이(가) 올라갔어요<br><small>${MON_ST[A.id][big?1:0]}</small>`,2600);}
function bossStory(A,nm){if(VISIT)return;if(A.id==='sunk'){S.sunk=S.sunk||{};if(!S.sunk.down){S.sunk.down=kday();save();}}const T=ST(),b=BOSS_ST[A.id];if(!b)return;T.clue=T.clue||{};T.grelic=T.grelic||{};const first=!T.clue[A.id];
  if(!first&&rnd()<.35)setTimeout(()=>{addMat('relic',1);toast('🏺 우두머리가 <b>고대 유물 조각</b>을 남겼어요',2400);},1200);
  if(!first){toast(`👑 ${nm}: "${b[0]}"`,2600);return;}T.clue[A.id]=1;T.grelic[A.id]=kday();addMat('relic',1);save();const sp=SPECIES[A.sp];
  storyLog(`👑 ${nm}: ${b[0]}`);storyLog(`${sp?sp.ic+' '+sp.n:''} 단서: ${b[1]}`);
  setTimeout(async()=>{await storyTip(`👑 ${nm}`,[`<small>잠깐 원래 모습으로 돌아왔어요.</small><br><b>${b[2]}</b><br><small>길잡이와 연결이 끊긴 뒤 "${b[3]}"라는 명령 한 줄만 붙들고 있었대요.</small>`,`"${b[0]}"`]);
    if(A.id==='mech')await storyTip(HELPER,['<small>(피피의 홀로그램이 잠깐 지지직 흔들려요)</small><br>…길잡이. 왜 이 말이 이렇게 익숙하죠?']);
    await storyTip('🏺 수호 기계의 유물',[`${nm}이(가) <b>🏺 ${A.n}의 수호 유물</b>을 남겼어요.<br><small>아르케 어딘가의 문에 끼울 수 있을 것 같아요 · 고대 유물 조각도 1개 받았어요</small>`]);
    if(sp)await storyTip(`${sp.ic} ${A.n} ${sp.n}들`,[`우두머리를 물리쳐 줘서 고마워! 답례로 하나 알려 줄게.<br><br><b>"${b[1]}"</b>`].concat(b[4]?[`<b>"${b[4]}"</b>`]:[]));
    if(!T.nine&&MAIN9.every(k=>T.clue[k])){T.nine=kday();save();await storyTip(HELPER,['아홉 우두머리를 모두 만났어요. 단말기 📖 이야기에 <b>"아홉 수호 기계"</b> 페이지가 열렸어요.<br><small>모두 마지막 명령 한 줄씩만 붙들고 있었어요… 누가 그 명령을 내렸을까요?</small>']);}},1400);}
/* 주민 이사 편지 */
function moveLetter(q,A){const n=8-resLeft(q.sp).length,sp=SPECIES[q.sp];const L=[`✉️ <b>${esc(q.n)}</b>이(가) ${A.n}에 편지를 보냈어요.<br><br><i>"여기 살 만해! 하늘도 예쁘고 다들 친절해. ${n<8?'다음 친구도 와도 돼.':'이제 다 같이 여기 있어!'}"</i>`];
  if(n<8)L.push(`편지가 ${A.n}에 닿으면, 다음 ${sp.n} 친구가 용기를 낼 거예요. (${n}/8)`);else L.push(`${A.n}의 ${sp.n} 여덟 명이 모두 이사 왔어요! 이제 ${A.n} 주민들이 당신을 <b>"우리 마을 친구"</b>로 불러요.`);
  storyLog(`✉️ ${q.n}의 편지: 여기 살 만해!`);setTimeout(()=>storyTip('✉️ 이사 편지',L),900);if(everN()===1)setTimeout(()=>comm('레오','주민이 이사 왔다고? 우리 행성엔 벌써 셋이야. …사실 둘.'),14000);}
/* 주민 대사: 종족 단서 한 줄 + 고양이 품종 버릇 */
const SP_SAY2={leaf:['우리 흙은 원래 가운데에서 왔대','비 오기 전엔 흙 냄새가 달라져'],fox:['모래 속 표지판이 다 가운데를 가리킨대','소문 하나 줄까? 너희 행성이 군도 한가운데래'],
 fin:['물때가 자꾸 가운데 쪽으로 당겨져','오늘은 물때 보고 쉬는 날!'],snow:['얼음 속에 옛날 화석이 있었어','추울수록 수프가 맛있어'],mush:['유물 조각 무늬가 레시피북 그림이랑 똑같아!','레시피북을 처음 쓴 사람이 궁금해'],
 horn:['옛 망치가 워프 코어를 두드려 봤대','…연장 필요하면 말해'],shine:['유물 조각 가져오면 무늬를 살려 줄게'],wing:['가운데 행성에서 가끔 심장 소리가 난대','편지 왔어요~ 아, 내 거였네'],bot:['길잡이 프로그램 이야기 들어 봤어?']};
const CATH=['귀가 접혀 있어서 작은 소리는 못 들어. 대신 원석 결은 잘 봐','털에 보석 가루가 묻으면 하루 종일 빗어야 해','꼬리가 짧아서 균형은 손끝으로 잡아','나는 투명한 보석만 다뤄. 빛이 그대로 지나가는 게 좋아',
 '길에서 주운 돌도 닦으면 반짝여','보석은 결대로 잘라야 해. 우리 집 규칙이야','난 큰 원석만 다뤄. 작은 건 잃어버려','나는 밤에만 일해. 달빛 아래서 보석이 제일 솔직하거든'];
function vSay(v){if(!v.sp)return v.say||['안녕!'];const sp=SPECIES[v.sp];let L=sp.say.concat(SP_SAY2[v.sp]||[]);if(v.sp==='shine'&&v.idx!=null)L=L.concat([CATH[v.idx]]);return L;}
/* 하트 3·6·10 이야기 */
const HEART_ST={leaf:['나는 비 오기 전날엔 귀가 간질간질해. 흙 냄새가 달라지거든.','당근 밭이 엉켰을 때 정말 그만두고 싶었어. 네가 와 줘서 다행이야.','씨앗은 혼자 못 자라. 흙이랑 비랑, 너 같은 친구가 있어야 해. 고마워.'],
 fox:['난 동전 소리만 들어도 몇 닢인지 알아. 비밀이야!','흥정은 재밌지만, 가끔은 그냥 주고 싶은 사람도 있어.','모래언덕 소문은 다 내가 냈는데… 너희 행성 소문만은 진짜 좋은 소문이야.'],
 fin:['물때표는 머리에 다 들어 있어. 대신 생일은 자꾸 까먹어.','물때가 헝클어졌을 때 바다가 무서웠어. 처음이었거든.','바다는 혼자 보면 넓기만 한데, 너랑 보면 집 같아.'],
 snow:['수프엔 꼭 소금 한 꼬집! 그게 내 비법이야.','부엌이 얼었을 때 다들 배고팠는데 아무것도 못 해서 속상했어.','사실 처음 끓인 수프는 실패작이었어. 그래도 다 먹어 준 친구가 있었지. 지금은 너야.'],
 mush:['책을 읽다 보면 뿔에 거미줄이 걸려도 몰라.','레시피북을 처음 쓴 사람을 찾고 싶어. 글씨가 꼭 길을 알려 주는 것 같거든.','기록은 누가 읽어 줘야 살아나. 네가 내 연구를 살려 줬어.'],
 horn:['…꿀은 아침에 한 숟갈. 그래야 망치가 가벼워.','화로를 뺏겼을 때 손이 근질근질해서 잠도 못 잤어.','말은 서툴러도 이건 알아. 네 연장은 평생 내가 고쳐 줄게.'],
 shine:[null,'프리즘 여왕이 빛을 가뒀을 때, 보석이 다 잿빛이었어. 무서웠어.','가장 예쁜 보석은 같이 본 사람이 있을 때 빛나. 너 말이야.'],
 wing:['편지는 하나도 안 잃어버려. 내 이름 빼고는 다 기억해.','폭풍 고래 때문에 편지를 못 전했을 때, 기다리는 얼굴들이 떠올라 미안했어.','가운데 별 심장 노래, 이제 끝 소절을 알 것 같아. "다시 뛰면, 모두 집으로."'],
 bot:['삐빅. 내 나사 하나는 왼쪽으로 돌아. 안 고칠 거야. 그게 나야.','고철 거인이 공장을 막았을 때, 부품이 없어서 친구를 못 고쳤어. 삐…','내 기억 회로 맨 아래에 "길잡이를 지켜라"가 남아 있어. 이제 그게 너랑 피피 같아.']};
const HEART_OLD=['너랑 있으면 마음이 편해.','사실 이 행성에 처음 왔을 때 좀 무서웠어. 이제는 아니야.','넌 진짜 좋은 친구야. 앞으로도 같이 있자.'];
function heartTalk(v,n){const j=n===3?0:n===6?1:2;let t=v.sp?HEART_ST[v.sp][j]:HEART_OLD[j];if(!t&&v.sp==='shine')t=`우리 ${brOf(v)} 집안은 말이야, ${CATH[v.idx||0]}.`;if(!t)return;const sp=v.sp?SPECIES[v.sp]:null;
  storyLog(`💗 ${v.n} (♥${n}): ${t}`);setTimeout(()=>storyTip(`${sp?sp.ic+' ':''}${esc(v.n)} ♥${n}`,[`<i>"${t}"</i>`],['고마워']),1600);}
/* 광산 10·20·30층 기록 */
const MREC={10:'지하 10층 기록! 쿵, 쿵… 신호가 확실히 가까워졌어요. 이 행성, 크기에 비해 속이 너무 깊어요.',20:'지하 20층 기록! 벌써 맨틀 근처예요. 땅속 신호가 발바닥까지 울려요.',30:'지하 30층, 외핵이에요! 쿵… 쿵… 바로 아래에서 들려요. 이 별의 심장 같아요.'};
function mineRec(lv){if(VISIT)return;const T=ST();T.mrec=T.mrec||[];if(MREC[lv]&&!T.mrec.includes(lv)){T.mrec.push(lv);save();storyLog(`⛏ ${MREC[lv]}`);setTimeout(()=>storyTip(HELPER,[MREC[lv]]),2600);if(lv===20)setTimeout(()=>comm('레오','맨틀까지 내려갔다고? 덥지도 않냐? 나는 15층에서 포기했어.'),12000);}
  if(lv===30&&T.end&&!T.coreDoor){T.coreDoor=1;save();setTimeout(()=>storyTip(HELPER,['…발밑에 잠긴 문이 있어요. <b>🚪 내핵 문</b>이에요.','쿵, 쿵… 문이 워프 코어랑 같은 박자로 떨려요. 워프 코어 빛으로만 열릴 것 같아요.']),5200);}}
/* 모아의 비밀 (엔딩 뒤) */
function moaSecret(){const T=ST();if(!T.end||T.moa)return;T.moa=1;save();storyLog('✨ 모아: 할머니가 늘 그랬어. 가운데 별의 심장이 다시 뛰면, 우리도 집에 갈 수 있다고.');
  storyTip('✨ 모아',['있잖아, 이제 말해도 될 것 같아.','나는 아르케가 부서지기 전, 마지막 주민의 후손이야. 그래서 옛이야기를 많이 알았던 거고.','할머니가 늘 그랬어. <b>"가운데 별의 심장이 다시 뛰면, 우리도 집에 갈 수 있다고."</b>','…고마워. 집에 온 것 같아.']);}
/* 엔딩: 워프 코어 수리 직후 */
const REVEAL=['…방금 제가 뭐라고 했어요? 아니, 알 것 같아요. 다 생각났어요.','저는 원래 이 별의 길잡이였어요. 아르케가 부서질 때 저도 조각조각 흩어졌고요.','제일 작은 조각이 Sci-Bank 구조선에 실려서, 이 단말기의 피피가 됐나 봐요.',
 '그 신호는 이 별의 심장 소리였어요. 저를 부르는 소리요. 그래서 제가 항로를 틀었어요. 불시착은… 제 탓이었어요. 미안해요.','그런데 당신이 이 심장 위에 바다를 만들고, 풀을 키우고, 친구들을 데려왔어요. 이 별이 다시 숨을 쉬어요.'];
function endPillar(){const P=PL,up=P.pos.clone().normalize(),ax=new THREE.Vector3().crossVectors(up,P.fwd).normalize(),at=up.clone().applyAxisAngle(ax,9/PR).normalize(),g=new THREE.Group();
  const mk=(r0,r1,h,c,o)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,20,1,true),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.position.y=h/2;g.add(m);return m;};
  const a=mk(1.2,1.8,80,0xffe7a0,.55),b=mk(2.6,3.4,80,0xfff4d0,.18),r=new THREE.Mesh(new THREE.RingGeometry(.5,4,32),new THREE.MeshBasicMaterial({color:0xffe7a0,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.y=.15;g.add(r);
  g.position.copy(at.clone().multiplyScalar(surfR(at)));g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),at);g.scale.y=.01;P.scene.add(g);return {g,a,b,r};}
async function storyEnding(replay){const T=ST();if((T.end&&!replay)||VISIT||!PL.scene)return;if(curTab!=='planet'){T.endPend=1;save();return;}
  closeTerm();ACT.busy=1;cine(true);PL.target=null;await wait(replay?300:2600);const L=endPillar(),gl=$('#endGlow'),H=$('#holo');
  const thump=async k=>{gl.style.transition='opacity 120ms';gl.style.opacity=k;await wait(140);gl.style.transition='opacity 700ms';gl.style.opacity=0;await wait(560);};
  toast('쿵… 쿵…',1800);await thump(.35);await thump(.5);
  await tween(1800,u=>{L.g.scale.y=Math.max(.01,easeIO(u));L.r.scale.setScalar(1+u*2);});
  let on=true;(async()=>{let t=0;while(on){await new Promise(r=>requestAnimationFrame(r));t+=.016;L.a.material.opacity=.45+Math.sin(t*6)*.15;L.r.rotation.z+=.01;}})();
  await thump(.7);H.classList.add('big','glitch');holoSay.nm='???';await holoSay('<i>길잡이 임무 완료. 가운데 별에 다시 숨이 돌아왔습니다.</i>',['…피피?']);H.classList.remove('glitch');holoSay.nm=null;
  for(const t of REVEAL)await holoSay(t,['다음']);
  if(!S.planetName&&!replay)await nameLater();
  await holoSay(`이 별에 이름을 지어 줘서 고마워요. <b>${esc(pName())}</b>. 예쁜 이름이에요.`,['괜찮아, 덕분에 만났잖아','우리 같이 여기 있자']);
  await holoSay('네! 앞으로도 잘 부탁해요.',['응!']);H.classList.remove('big');
  holoSay.nm='📡 Sci-Bank 협회로 보낸 통신';await holoSay('<i>"임무 수행 중. 빈 행성을 되살리고 있어요. 돌아가지 않을게요."</i>',['보내기']);holoSay.nm=null;
  await holoSay('…어? 통신을 보내는데 군도 바깥에서 같은 박자의 신호가 하나 더 잡혀요. 쿵, 쿵. <b>열 번째 신호</b>예요. 아르케 같은 별이 또 있다는 뜻일까요?',['다음']);
  await holoSay('이제 워프 코어로 우주 어디든 갈 수 있어요. 단말기 👥 친구에서 친구를 골라 🚀 놀러 가 봐요. 저는 늘 여기 있을게요!',['좋아!']);holoHide();
  on=false;await tween(900,u=>{L.g.scale.y=Math.max(.01,1-u);});PL.scene.remove(L.g);cine(false);ACT.busy=0;
  if(!replay){T.end=Date.now();delete T.endPend;storyLog('🌟 길잡이 임무 완료. 가운데 별에 다시 숨이 돌아왔습니다.');REVEAL.forEach(t=>storyLog('피피: '+t));save();setTimeout(()=>comm('레오','…우주선을 다 고쳤다고? 쳇, 이번엔 네가 이겼어.'),6000);setTimeout(()=>toast('🎯 새 목표가 생겼어요!<br><small>단말기 📋 퀘스트 · 📖 이야기에서 볼 수 있어요</small>',3200),9000);}renderPanel();}
/* 행성 이름: 관장이 오기 전엔 비어 있고, 관장이 옛 이름 아르케를 알려 준 뒤 엔딩까지 아르케, 엔딩 때 새로 지어요 */
function pName(){return S.planetName||(S.musNpc?'아르케':'');}
/* 엔딩 때 처음으로 행성 이름 짓기 (첫 로그인엔 캐릭터 이름만) */
async function nameLater(){const form=`<div class="hbox"><label>행성 이름</label><input id="oPl" maxlength="10" placeholder="예: 반짝별"><p class="err" id="oErr"></p></div>`;
  holoSay.check=async()=>{const pl=$('#oPl').value.trim();if(!pl){$('#oErr').textContent='이름을 지어 주세요.';return false;}try{await NET.call('pg_name_claim',{k:'p',n:pl});}catch(e){$('#oErr').textContent='이미 다른 친구가 쓰는 이름이에요. 다른 이름을 지어 주세요.';return false;}S.planetName=pl;save();return true;};
  await holoSay(S.musNpc?'그런데요… 아르케는 아홉 조각까지 모두 합친 옛 별의 이름이에요. 다시 숨을 쉬게 된 오늘, 가운데 별인 이 별에게 새 이름을 지어 줄래요?':'그런데요… 이 별은 아직 이름이 없어요. 다시 숨을 쉬게 된 오늘, 이름을 지어 줄래요?',['짓기'],form);holoSay.check=null;storyLog(`🪐 행성 이름: ${S.planetName}`);}
async function planetRename(){const form=`<div class="hbox"><label>행성 이름</label><input id="oPl" maxlength="10" value="${esc(S.planetName||'')}"><p class="err" id="oErr"></p></div>`;
  holoSay.check=async k=>{if(k===1)return true;const pl=$('#oPl').value.trim();if(!pl){$('#oErr').textContent='이름을 지어 주세요.';return false;}if(pl!==S.planetName){try{await NET.call('pg_name_claim',{k:'p',n:pl});}catch(e){$('#oErr').textContent='이미 다른 친구가 쓰는 이름이에요.';return false;}S.planetName=pl;save();storyLog(`🪐 행성 이름: ${pl}`);}return true;};
  await holoSay('새 이름으로 바꿀까요?',['바꾸기','그대로 두기'],form);holoSay.check=null;holoHide();renderPanel();}
/* 엔딩 뒤 새 목표 */
function postGoals(){const T=ST(),c=everN();return [['🐾 아르케 되살리기',`아홉 행성 주민 72명을 모두 만나 부탁을 들어주면 조각들의 원소가 가운데로 모여요`,c,72],
  (()=>{const C=coreSt(),k=coreKeys(),q=MAIN9.filter(i=>C.quiz[i]).length;return C.heart?['❤ 아르케 심장','심장이 다시 뛰어요! 피피가 작은 몸으로 따라다녀요',1,1]:C.open?['✨ 아르케 내핵',`광산 30층 금빛 문 아래 · 수호 유물 ${k}/9 · 시험 ${q}/9 · 문지기 ${C.gate?'✓':'—'} · 🔔 종 ${C.bell?'✓':'—'}`,(k+q+(C.gate?3:0)+(C.bell?3:0))/24,1]:['🚪 외핵 아래 내핵 문',T.coreDoor?'찾았어요! 광산 30층에서 ✨ 금빛 내핵 문을 눌러 봐요':'광산 지하 30층 외핵까지 내려가 보기',T.coreDoor?.5:Math.min(S.deep||1,30)/30,1];})(),
  ['📡 열 번째 신호','군도 바깥에서 같은 박자의 신호가 잡혀요. 쿵, 쿵… 추적하는 중',0,1]];}
/* ═════ ✨ 아르케 내핵 (광산 31~35층 = 방 core1~core5) ═════
   1 열쇠의 홀(수호 유물 9 + 종) · 2 기억의 회랑(유물 3) · 3 아홉 방(유물 6, 명령 맞히기) · 4 고요의 문(유물 9, 리듬 대결) · 5 심장의 방(🔔 종) */
const isCore=k=>/^core\d$/.test(k||''),coreN=k=>+String(k).slice(4);
const CORE_FL=[null,{n:'열쇠의 홀'},{n:'기억의 회랑',need:3},{n:'아홉 방',need:6},{n:'고요의 문',need:9},{n:'심장의 방'}];
const CORE_KEY={field:'흙이 돌아가는 길을 열겠다.',desert:'모래 위에 길을 다시 긋겠다.',beach:'물때가 돌아왔다. 문도 열린다.',ice:'얼려 둔 씨앗을 이제 내어 주마.',mush:'기록이 말한다. 지나가도 좋다.',volc:'화로의 불을 문으로 보내겠다.',crys:'빛을 모아 길을 비추겠다.',cloud:'종소리가 들리면 문을 열어라.',mech:'톱니가 다시 맞물린다.',sunk:'샘의 몫이 채워졌다. 물길이 가운데로 흐른다.'};
const CORE_MEM=['저 풍경… 저는 여기서 살았던 것 같아요. 아니, 여기를 지켰었어요.','아홉 기계에게 일을 나눠 준 목소리가 있었어요. 정원, 길, 물때… 그 목소리가 심장 박자를 셌어요.','이 한 줄짜리 명령들… 제 말투예요. 제가 쓴 거예요.','이제 다 기억나요. 아르케를 나눈 건 충돌이 아니었어요. 저였어요.'];
const coreSt=()=>{const T=ST();T.core=T.core||{};const C=T.core;C.keys=C.keys||{};C.quiz=C.quiz||{};C.seen=C.seen||{};C.mem=C.mem||[];C.ob=C.ob||{};return C;};
const coreHas=id=>{const T=ST();return !!((T.grelic||{})[id]||(T.clue||{})[id]);};
const coreKeys=()=>MAIN9.filter(k=>coreSt().keys[k]).length;
const coreHeart=()=>!!(S&&S.story&&S.story.core&&S.story.core.heart);
function coreMem(i){const C=coreSt();if(C.mem.includes(i))return;C.mem.push(i);save();storyLog(`🧭 내핵 기억 ${C.mem.length}: ${CORE_MEM[i]}`);return storyTip(`${HELPER} · 기억 조각`,[`<i>${CORE_MEM[i]}</i>`]);}
function coreCanGo(n){const C=coreSt();if(n<=1)return true;if(n<5)return coreKeys()>=CORE_FL[n].need;return !!(C.gate&&C.bell);}
function emoSprite(e,s=1.2){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.font='48px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(e,32,36);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex(c),transparent:true,depthWrite:false}));sp.scale.setScalar(s);return sp;}
function memTex(){const W=1024,H=180,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#3a2a14');sky.addColorStop(1,'#a07a38');g.fillStyle=sky;g.fillRect(0,0,W,H);
  /* ① 하나였던 아르케 */g.fillStyle='#ffe9a8';for(let i=0;i<30;i++)g.fillRect((i*37)%256,(i*53)%80,2,2);g.save();g.translate(128,96);for(let i=0;i<10;i++){g.fillStyle=HPLACES[i].col;g.beginPath();g.moveTo(0,0);g.arc(0,0,58,i*.628,(i+1)*.628);g.fill();}g.fillStyle='#ffd870';g.beginPath();g.arc(0,0,16,0,7);g.fill();g.restore();
  /* ② 마을 */g.fillStyle='#6a8a48';g.fillRect(256,130,256,50);for(let i=0;i<5;i++){const x=276+i*46;g.fillStyle=['#e8c890','#d8a878','#f0d8a8'][i%3];g.fillRect(x,100,30,30);g.fillStyle='#a04a30';g.beginPath();g.moveTo(x-4,100);g.lineTo(x+15,82);g.lineTo(x+34,100);g.fill();g.fillStyle='#fff2c0';g.fillRect(x+11,112,8,10);}
  /* ③ 아홉 수호 기계 */for(let i=0;i<9;i++){const x=538+i*26;g.fillStyle=HPLACES[i].col;g.fillRect(x,110-(i%3)*8,16,40+(i%3)*8);g.fillStyle='#fff6d0';g.fillRect(x+4,118-(i%3)*8,8,4);}
  /* ④ 심장 */g.save();g.translate(896,90);const rg=g.createRadialGradient(0,0,4,0,0,70);rg.addColorStop(0,'#fff6d0');rg.addColorStop(1,'rgba(255,216,112,0)');g.fillStyle=rg;g.fillRect(-90,-90,180,180);g.fillStyle='#ffd870';g.beginPath();g.moveTo(0,-34);g.lineTo(24,0);g.lineTo(0,34);g.lineTo(-24,0);g.closePath();g.fill();g.restore();
  g.strokeStyle='#5a3e18';g.lineWidth=6;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*256,0);g.lineTo(i*256,H);g.stroke();}
  const t=tex(c);t.wrapS=THREE.RepeatWrapping;t.repeat.x=1.3;return t;}
function coreRoom(scene,R,n){R.core=n;R.orbs=[];R.holo9=[];const C=coreSt();
  const pl=new THREE.PointLight(0xffd070,10,46,1.2);pl.position.set(0,6.5,0);scene.add(pl);R.pl=pl;
  /* 벽 따라 금빛 결정 */const cg=new Geo();let sd=n*13+7;const rr=()=>((sd=(sd*9301+49297)%233280)/233280);
  for(let i=0;i<16;i++){const side=i%4;let x,z;if(side===0){x=-RW+2+rr()*(RW*2-4);z=-RD+1;if(n===1&&Math.abs(x)<4.4)continue;if(n===2)continue;}else if(side===1){x=-RW+1;z=-RD+1.5+rr()*(RD*2-4);if(Math.abs(z)<3.2)continue;}else if(side===2){x=RW-1;z=-RD+1.5+rr()*(RD*2-4);if(Math.abs(z)<3.2)continue;}else continue;
    for(let j=0;j<3;j++)cg.add(CONE(.35+rr()*.3,1.6+rr()*2.2,5),j%2?'#ffe9a0':'#e8b850',{p:[x+(rr()-.5)*1.2,.8,z+(rr()-.5)*1.2],r:[(rr()-.5)*.6,rr()*3,(rr()-.5)*.6]});}
  scene.add(vmesh(cg.build()));
  const door=(x,on)=>{const d=vmesh(new Geo().add(BOX(.3,5.4,4.2),'#c89838',{p:[0,2.7,0]}).add(BOX(.34,4.6,3.2),on?'#2a1e10':'#4a3820',{p:[0,2.3,0]}).add(SPH(.25,8,6),'#fff2b0',{p:[0,5.0,0]}).build());d.position.set(x,0,0);scene.add(d);return d;};
  if(n<5)R.ws.r.push(R.doorR=door(RW-.35,1));if(n>1)R.ws.l.push(door(-RW+.35,1));
  if(n===1){const cd=vmesh(new Geo().add(CYL(2.4,2.4,.3,24),'#8a6428',{r:[Math.PI/2,0,0]}).add(CYL(1.6,1.6,.34,24),'#5a4018',{r:[Math.PI/2,0,0]}).add(BOX(3.2,.12,.36),'#c89838').add(BOX(.12,3.2,.36),'#c89838').build());cd.position.set(0,4,-RD+.5);scene.add(cd);R.ws.b.push(cd);
    R.keys=[];for(let i=0;i<10;i++){const a=Math.PI/2-i*Math.PI*2/10,x=Math.cos(a)*3.1,y=4+Math.sin(a)*3.1,m=new THREE.Mesh(new THREE.TorusGeometry(.42,.12,6,18),new THREE.MeshBasicMaterial({color:0x4a3a20}));m.position.set(x,y,-RD+.45);scene.add(m);R.ws.b.push(m);
      const gl=new THREE.Mesh(new THREE.CircleGeometry(.32,16),new THREE.MeshBasicMaterial({color:new THREE.Color(HPLACES[i].col),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));gl.position.set(x,y,-RD+.5);scene.add(gl);R.ws.b.push(gl);R.keys.push({m,gl,id:HPLACES[i].id});}}
  if(n===2){const t=memTex(),sc=new THREE.Mesh(new THREE.PlaneGeometry(RW*2-2,4.4),new THREE.MeshBasicMaterial({map:t}));sc.position.set(0,4.2,-RD+.32);scene.add(sc);R.ws.b.push(sc);R.memT=t;
    const fr=vmesh(new Geo().add(BOX(RW*2-1.4,.3,.3),'#c89838',{p:[0,6.55,0]}).add(BOX(RW*2-1.4,.3,.3),'#c89838',{p:[0,1.85,0]}).build());fr.position.z=-RD+.4;scene.add(fr);R.ws.b.push(fr);}
  if(n===2||n===3){const N=22,pos=new Float32Array(N*3);for(let i=0;i<N;i++){pos[i*3]=(rr()-.5)*RW*1.8;pos[i*3+1]=.9+rr()*3.6;pos[i*3+2]=(rr()-.5)*RD*1.6;}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    R.moth=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffe9a0,size:.28,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(R.moth);}
  if(n===3){R.p9=[];MAIN9.forEach((id,i)=>{const A=HPLACES[i],x=(i%3-1)*6,z=-5+Math.floor(i/3)*3.6;const p=vmesh(new Geo().add(CYL(.9,1.05,1,10),'#a8843c',{p:[0,.5,0]}).add(CYL(1,1,.16,10),'#e8c060',{p:[0,1.05,0]}).build());p.position.set(x,0,z);scene.add(p);
    const hm=new THREE.Mesh(new THREE.OctahedronGeometry(.55,0),new THREE.MeshBasicMaterial({color:0x7af0ff,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}));hm.position.set(x,2.2,z);hm.scale.y=1.5;scene.add(hm);
    const ic=emoSprite(A.ic,.9);ic.position.set(x,3.4,z);scene.add(ic);R.p9.push({x,z,id,i,hm});});}
  if(n===4){const g=new THREE.Group(),b=new Geo().add(BOX(1,2.4,1),'#c89838',{p:[-.9,1.2,0]}).add(BOX(1,2.4,1),'#c89838',{p:[.9,1.2,0]}).add(BOX(3.4,3.2,1.8),'#e8c060',{p:[0,4,0]}).add(BOX(2.4,2,1.7),'#f0d070',{p:[0,6.6,0]}).add(CYL(.75,.75,.1,16),'#5a4018',{p:[0,6.6,.86],r:[Math.PI/2,0,0]}).add(CONE(.4,1.4,5),'#ffe9a0',{p:[-.8,8,0]}).add(CONE(.4,1.4,5),'#ffe9a0',{p:[.8,8,0]});
    g.add(vmesh(b.build()));const eye=new THREE.Mesh(new THREE.CircleGeometry(.6,16),new THREE.MeshBasicMaterial({color:0x8ff7ff}));eye.position.set(0,6.6,.88);g.add(eye);
    const lid=vmesh(new Geo().add(BOX(1.6,1.4,.12),'#d8a848').build());lid.position.set(0,6.6,.95);g.add(lid);R.lid=lid;
    const sh=s=>{const q=vmesh(new Geo().add(BOX(.4,3.2,2.2),'#b88830').add(BOX(.5,.7,.7),'#5a4018',{p:[0,.2,0]}).add(SPH(.18,8,6),'#ffd84a',{p:[.22,.2,0]}).build());q.position.set(s*2.3,3.2,.7);g.add(q);return q;};R.sh=[sh(-1),sh(1)];
    g.position.set(0,0,-RD+2.4);scene.add(g);R.gk=g;
    const bh=new THREE.Mesh(new THREE.TorusGeometry(.42,.12,6,18),new THREE.MeshBasicMaterial({color:0x4a3a20}));bh.rotation.y=Math.PI/2;bh.position.set(RW-.45,5.9,0);scene.add(bh);R.ws.r.push(bh);R.bellH=bh;}
  if(n===5){const cm=new THREE.Mesh(new THREE.OctahedronGeometry(1.8,0),new THREE.MeshBasicMaterial({color:0xffd870}));cm.position.set(0,3.4,-1.5);cm.scale.y=1.35;scene.add(cm);
    const ed=new THREE.LineSegments(new THREE.EdgesGeometry(cm.geometry),new THREE.LineBasicMaterial({color:0x5a3010}));cm.add(ed);R.coreM=cm;R.coreE=ed;
    R.rings=[0,1].map(i=>{const r=new THREE.Mesh(new THREE.TorusGeometry(2.9+i*.7,.06,6,40),new THREE.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false}));r.position.copy(cm.position);r.rotation.x=1.2+i*.5;scene.add(r);return r;});
    const glow=new THREE.Mesh(new THREE.RingGeometry(.4,4.2,32),new THREE.MeshBasicMaterial({color:0xffd870,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));glow.rotation.x=-Math.PI/2;glow.position.set(0,.06,-1.5);scene.add(glow);R.glow=glow;}
  coreMobs(scene,R,n);coreSync(R);}
function coreSync(R){const C=coreSt();if(R.keys)R.keys.forEach(k=>{const on=k.id==='sunk'?C.bell:C.keys[k.id];k.m.material.color.set(on?0xffe9a0:0x4a3a20);k.gl.material.opacity=on?.9:0;});
  if(R.p9)R.p9.forEach(p=>{const ok=C.quiz[p.id];p.hm.material.color.set(ok?0xffd870:0x7af0ff);});
  if(R.lid)R.lid.scale.y=C.gate?.12:1;if(R.lid)R.lid.position.y=C.gate?7.2:6.6;if(R.bellH)R.bellH.material.color.set(C.bell?0x5ad0ff:0x4a3a20);
  if(R.coreE)R.coreE.material.color.set(C.heart?0xfff6d0:0x5a3010);}
const coreBeat=t=>{const ph=(t%1.2)/1.2;return Math.exp(-ph*7)+.5*Math.exp(-Math.max(0,ph-.22)*9)*(ph>.22?1:0);};
function stepCore(M,dt){stepCoreMobs(M,dt);const C=coreSt(),t=performance.now()/1000,k=C.heart?.55+.25*Math.sin(t*5.2):coreBeat(t);if(M.pl)M.pl.intensity=8+k*(C.heart?14:20);
  if(M.memT)M.memT.offset.x=(M.memT.offset.x+dt*.018)%1;
  if(M.moth){const a=M.moth.geometry.attributes.position;for(let i=0;i<a.count;i++){a.setY(i,a.getY(i)+Math.sin(t*2+i)*dt*.4);a.setX(i,a.getX(i)+Math.cos(t*1.3+i*.7)*dt*.5);}a.needsUpdate=true;M.moth.material.opacity=.5+.4*Math.abs(Math.sin(t*3));}
  if(M.p9)M.p9.forEach((p,i)=>{p.hm.rotation.y=t*1.2+i;p.hm.position.y=2.2+Math.sin(t*2+i)*.15;});
  if(M.gk){M.gkS=Math.max(0,(M.gkS||0)-dt*3);const s=M.gkS;M.sh.forEach(q=>{q.position.y=3.2-s*1.2;q.rotation.x=s*.5;});M.gk.position.y=Math.sin(t*1.4)*.05;}
  if(M.coreM){M.coreM.rotation.y+=dt*(C.heart?.4:.25);M.coreM.position.y=3.4+Math.sin(t*1.3)*.2;const s=1+k*.06+(M.coreHit||0)*.15;M.coreM.scale.set(s,1.35*s,s);M.coreHit=Math.max(0,(M.coreHit||0)-dt*3);M.rings.forEach((r,i)=>{r.rotation.z+=dt*(i?-.5:.4);r.position.y=M.coreM.position.y;});M.glow.material.opacity=.2+k*.3;}
  if(M.holo9.length)M.holo9.forEach((h,i)=>{const a=t*.8+i*.698;h.position.set(M.pos.x+Math.cos(a)*2.4,1.4+Math.sin(t*3+i)*.2,M.pos.y+Math.sin(a)*2.4);h.rotation.y=t*2;});
  /* 맥박 방울 (2~4층, 하루에 3개) */if(M.core>=2&&M.core<=4){if(!M.orbs.length&&C.ob[M.core]!==kday()&&!M.orbDone){for(let i=0;i<3;i++){const o=new THREE.Mesh(new THREE.SphereGeometry(.32,10,8),new THREE.MeshBasicMaterial({color:0xffe070}));let x,z,g=0;do{x=(rnd()-.5)*(RW*2-5);z=(rnd()-.5)*(RD*2-6);g++;}while(g<20&&roomBlocked(x,z));o.position.set(x,.4,z);M.scene.add(o);M.orbs.push({m:o,x,z,ph:rnd()*6});}M.orbDone=1;}
    M.orbs.forEach(o=>{o.m.position.y=.4+Math.abs(Math.sin(t*2.6+o.ph))*1.1*(.4+k*.6);});}}
function coreActs(out,P){const R=RM,n=R.core,C=coreSt();coreMobActs(out,P);
  if(n<5&&P.x>RW-3.4&&Math.abs(P.y)<2.6)out.push(['coreNext','🚪',coreCanGo(n+1)?CORE_FL[n+1].n+'(으)로':(n===4&&C.gate&&!C.bell&&(S.mat.bell||0)>0?'🔔 종 끼우기':'🔒 '+CORE_FL[n+1].n)]);
  if(n>1&&P.x<-RW+3.4&&Math.abs(P.y)<2.6)out.push(['corePrev','🚪',CORE_FL[n-1].n+'(으)로']);
  if(n===1&&Math.abs(P.x)<5&&P.y<-RD+4.6)out.push(['coreKey','🗝️','수호 유물 끼우기']);
  const ob=R.orbs.find(o=>Math.hypot(P.x-o.x,P.y-o.z)<2);if(ob){R.nearOrb=ob;out.push(['coreOrb','✨','맥박 방울 잡기']);}
  if(n===3){const p=R.p9.find(p=>Math.hypot(P.x-p.x,P.y-p.z)<2.3);if(p){R.nearP=p;out.push(['coreQuiz','🔷',C.quiz[p.id]?'홀로그램 보기':'수호 기계의 시험']);}}
  if(n===4&&Math.abs(P.x)<4&&P.y<-RD+7.2)out.push(C.gate?['coreSpar','⚔️','연습 대련']:['coreFight','⚔️','문지기와 겨루기']);
  if(n===5&&Math.hypot(P.x,P.y+1.5)<4.6)out.push(['coreHeart','❤️',C.heart?'심장 소리 듣기':'심장 앞에 서기']);}
function coreBlocked(R,x,z){const n=R.core;if((R.veins||[]).some(v=>Math.hypot(x-v.x,z-v.z)<1.2))return true;if(n===3)return R.p9.some(p=>Math.hypot(x-p.x,z-p.z)<1.4);if(n===4)return Math.abs(x)<3&&z<-RD+4;if(n===5)return Math.hypot(x,z+1.5)<2.4;return false;}
function coreHTML(){const C=coreSt(),n=RM.core,k=coreKeys();const hint=['','안쪽 벽 열쇠 구멍 앞에서 🗝 유물 끼우기 · 오른쪽 문 = 다음 층','벽 화면에 아르케가 하나였던 시절이 흘러가요 · 금빛 ✨ 맥박 방울을 잡아요','받침대마다 수호 기계 홀로그램이 그 행성의 일을 시험으로 내요','심장 박자 사이에 쳐야 빈틈이 생겨요 · 박자에 맞춰 치면 방패에 막혀요','종이 울릴 때 박자를 맞춰 심장을 깨워요'][n];
  return `<h3>✨ 내핵 ${n}층 · ${CORE_FL[n].n}</h3><p class="hint">${hint}</p><p class="hint">🏺 수호 유물 ${k}/9 · 🔔 종 ${C.bell?'✓':'—'} · 🔷 시험 ${MAIN9.filter(i=>C.quiz[i]).length}/9 · 🛡 문지기 ${C.gate?'✓':'—'} · ❤ ${C.heart?'다시 뛰어요':'잠듦'}</p><p class="hint">📕 내핵 괴물 ${Object.keys(C.mdex||{}).length}/4 · 🔶 핵 결정 ${S.mat.coreX||0} (양쪽 구석 광맥, 곡괭이 Lv.${PICK_TOP()}+)</p><p class="hint">앞쪽 🚪 = 광산 30층으로</p>`;}
async function coreGo(n,how){ACT.busy=1;cine(true);if(RM&&RM.bub)RM.bub.hidden=true;await fadeTo(1,false,350);const k='core'+n;RM=RMS[k]||initRoom(k);SC.room=RM;
  if(how==='fwd'){RM.pos.set(-RW+2.4,0);RM.face=Math.PI/2;}else if(how==='back'){RM.pos.set(RW-2.4,0);RM.face=-Math.PI/2;}else{RM.pos.set(0,RD-2);RM.face=Math.PI;}
  RM.work=false;RM.deco=false;RM.goto=null;setTabRaw('room');coreSync(RM);await fadeTo(0,false,350);cine(false);ACT.busy=0;ACT.k='';renderPanel();const C=coreSt();if(n>(C.fl||1))C.fl=n;save();
  if(!C.seen[n]){C.seen[n]=1;save();const L=['','여기가 내핵… 외핵은 뜨거웠는데, 여긴 이상하게 조용하고 서늘해요.|벽에 열쇠 구멍이 <b>열 개</b> 있어요. 우두머리에게서 받은 <b>🏺 수호 유물</b>을 끼워 볼까요?','벽이 전부 수정 화면이에요. 그림이 흘러가요…','방마다 수호 기계의 작은 홀로그램이 기다리고 있어요. 하나씩 시험을 받아 봐요.','…엄청 커요. 저 수호자가 심장의 방을 지키고 있어요.|방패를 내리치는 박자가 심장 박자랑 같아요. <b>박자와 박자 사이</b>를 노려 봐요!','저게 <b>아르케 코어</b>… 이 별의 심장이에요.|박자가 고르지 않아요. 아파 보여요.'][n];
    await storyTip(HELPER,L.split('|'));if(n===2)coreMem(0);}}
async function coreEnter(){const T=ST(),C=coreSt();if(ACT.busy)return;if(!T.coreDoor){T.coreDoor=1;save();}
  if(!C.open){ACT.busy=1;toast('🚀 워프 코어 빛을 문에 비췄어요…',1800);const gl=$('#endGlow');for(const v of [.35,.55]){gl.style.transition='opacity 120ms';gl.style.opacity=v;await wait(140);gl.style.transition='opacity 700ms';gl.style.opacity=0;await wait(600);}ACT.busy=0;
    await npcSay(HELPER,['저 문… 처음 보는데, 이상하게 익숙해요.','문이 살짝 열렸어요. 내려가 봐요!']);C.open=1;save();storyLog('✨ 광산 30층 아래 금빛 문이 열렸어요');}
  return coreGo(Math.min(C.fl||1,coreCanGo(C.fl||1)?(C.fl||1):1),'mine');}
async function coreLeave(){ACT.busy=1;if(RM.bub)RM.bub.hidden=true;RM.work=false;cine(true);await fadeTo(1,false,400);setTabRaw('mine');MN.pos.set(cellX((GW-1)/2),cellZ(GD-1));MN.path=[];MN.dig=null;MN.face=Math.PI;await fadeTo(0,false,400);cine(false);ACT.busy=0;ACT.k='';renderPanel();}
async function coreAct(a){const R=RM,C=coreSt(),n=R.core;if(['coreKnight','coreGlitch','coreMoth','coreVein'].includes(a))return coreMobAct(a);
  if(a==='corePrev')return coreGo(n-1,'back');
  if(a==='coreNext'){if(coreCanGo(n+1))return coreGo(n+1,'fwd');
    if(n===4&&C.gate&&!C.bell){if((S.mat.bell||0)>0){S.mat.bell--;C.bell=kday();save();coreSync(R);if(RMS.core1)coreSync(RMS.core1);burst(R.scene,R.bellH.position.clone(),0x5ad0ff,14);await npcSay('🌊 종탑의 종',[`<i>"${CORE_KEY.sunk}"</i>`]);await npcSay('🛡 고요의 문지기',['<i>"…열 번째 몫까지 모였군요. 길잡이님, 들어가십시오."</i>']);storyLog('🔔 종탑의 종을 열 번째 구멍에 끼웠어요');ACT.k='';return;}
      return npcSay('🛡 고요의 문지기',['<i>"샘의 몫이 비어 있습니다. 샘 없이는 심장이 다시 말라버릴 거예요."</i>',sunkOn()?'샘… 잠긴섬이에요! 물길 대왕 문어를 쓰러뜨리고 사흘 뒤 다시 가면 <b>🔔 종탑의 종</b>을 받을 수 있어요.':'샘이 어디일까요…']);}
    const need=n<4?`🏺 수호 유물 ${CORE_FL[n+1].need}개를 끼워야 열려요 (지금 ${coreKeys()}개)`:'고요의 문지기를 넘어서야 해요';toast(`🔒 ${need}`,2400);return;}
  if(a==='coreKey'){const T=ST(),L=MAIN9.filter(id=>coreHas(id)&&!C.keys[id]);if(!L.length){toast(coreKeys()>=9?`🗝 아홉 구멍이 다 찼어요<br><small>열 번째 물빛 구멍은 ${C.bell?'종으로 채웠어요':'고요의 문 옆에 짝이 있대요'}</small>`:`🏺 끼울 수호 유물이 없어요 (${coreKeys()}/9)<br><small>군도 행성 우두머리를 처음 쓰러뜨리면 받아요</small>`,2600);return;}
    ACT.busy=1;const b0=coreKeys();for(const id of L){const A=HPLACES.find(p=>p.id===id);C.keys[id]=kday();save();coreSync(R);const kk=R.keys.find(k=>k.id===id);burst(R.scene,kk.m.position.clone(),new THREE.Color(A.col).getHex(),10);await npcSay(`${A.ic} ${A.mon[2]}`,[`<i>"${CORE_KEY[id]}"</i>`]);}
    ACT.busy=0;const b1=coreKeys();[2,3,4].forEach(f=>{if(b0<CORE_FL[f].need&&b1>=CORE_FL[f].need)toast(`🚪 <b>내핵 ${f}층 ${CORE_FL[f].n}</b> 문이 열렸어요!`,2600);});storyLog(`🗝 내핵 열쇠 구멍에 수호 유물 ${b1}/9`);ACT.k='';renderPanel();return;}
  if(a==='coreOrb'){const o=R.nearOrb;if(!o)return;R.scene.remove(o.m);R.orbs.splice(R.orbs.indexOf(o),1);burst(R.scene,o.m.position.clone(),0xffe070,8);addMat('pulse',1);cDex('orb');toast('✨ <b>맥박 방울</b> +1<br><small>심장에서 새어 나온 따뜻한 빛 알갱이예요</small>',1800);if(!R.orbs.length){C.ob[n]=kday();save();}ACT.k='';return;}
  if(a==='coreQuiz'){const p=R.nearP;if(!p)return;const A=HPLACES[p.i],b=BOSS_ST[p.id];holoSay.nm=`${A.ic} ${A.mon[2]} 홀로그램`;
    if(C.quiz[p.id]){await holoSay(`<i>"${b[3]}"</i>… 그 한 줄을 붙들고 여기까지 왔다. 이제는 쉬어도 되겠지.`,['알겠어요']);holoSay.nm=null;holoHide();return;}
    await holoSay(`…나는 ${b[2]}<br>길잡이의 박자를 기억하나? 내 일을 직접 해 보아라. <b>${PUZ_T[p.id][1]}</b>`,['해 볼게요']);holoHide();ACT.busy=1;const ok=await puzOpen(p.id);ACT.busy=0;
    if(ok){C.quiz[p.id]=kday();save();coreSync(R);burst(R.scene,p.hm.position.clone(),0xffd870,12);await holoSay(`벽에 금빛 글자가 떠올라요…<br><br><b>마지막 명령: "${b[3]}"</b><br><br>그래, 그 한 줄이었다. 이제 쉬어도 되겠지.`,['알겠어요']);holoSay.nm=null;holoHide();
      const q=MAIN9.filter(i=>C.quiz[i]).length;if(q===3)await coreMem(1);if(q===9){addMat('ribbon',1);toast('🎀 아홉 방 시험을 모두 풀었어요!<br><b>기억의 리본</b>을 받았어요',3000);await coreMem(2);}}
    else{holoSay.nm=null;toast('🔷 "…언제든 다시 와도 좋다."',1600);}
    renderPanel();return;}
  if(a==='coreFight'||a==='coreSpar')return coreFight(a==='coreSpar');
  if(a==='coreHeart')return coreHeartAct();}
/* 리듬 판: gate(문지기) · spar(연습) · bell(심장 맞추기) */
function coreRhythm(mode){return new Promise(res=>{const R=RM,bell=mode==='bell',per=bell?1.1:1,W=document.createElement('div');W.id='coreUI';
  W.innerHTML=`<div class="cu-top"><b>${bell?'🔔 심장 맞추기':'🛡 고요의 문지기'}</b><div class="cu-bar"><i></i></div><span class="cu-me"></span></div><div class="cu-ring"><i></i><em></em></div><div class="cu-msg">${bell?'종이 울릴 때 눌러요 (8번 중 6번)':'박자 사이에 쳐요!'}</div><button class="cu-b">${bell?'🔔 맞추기':'⚔️ 치기'}</button>`;document.body.appendChild(W);
  const bar=W.querySelector('.cu-bar i'),meE=W.querySelector('.cu-me'),ring=W.querySelector('.cu-ring i'),msgE=W.querySelector('.cu-msg');
  const HPM=mode==='spar'?12:16;let hp=HPM,me=5,hits=0,done=false,help=false,used=-1,last=0,mt=0;const judged={},t0=performance.now()+1500;
  const msg=t=>{msgE.innerHTML=t;mt=performance.now();};const draw=()=>{bar.style.width=(bell?hits/8:hp/HPM)*100+'%';meE.textContent=bell?`${hits}/8`:'♥'.repeat(Math.max(0,me));};draw();
  const fin=ok=>{if(done)return;done=true;setTimeout(()=>{W.remove();document.removeEventListener('keydown',kd,true);R.holo9.forEach(h=>R.scene.remove(h));R.holo9=[];res(ok);},700);};
  const press=()=>{if(done)return;const t=(performance.now()-t0)/1000;if(t<0)return;const ph=(t%per)/per,bi=Math.floor(t/per);R.me.swing=1;
    if(bell){const nb=Math.round(t/per);if(nb<1||nb>8||judged[nb])return;const d=Math.abs(t-nb*per);if(d<.2){judged[nb]=1;hits++;R.coreHit=1;msg('🔔 딩! 금이 하나 이어졌어요');sfx('pick');}else{judged[nb]=-1;msg('어긋났어요');}draw();return;}
    if(used===bi)return;used=bi;if(ph>.28&&ph<.72){hp-=help?2:1;msg(help?'✨ 아홉 수호 기계가 함께 쳤어요!':'빈틈! 맞았어요');burst(R.scene,R.gk.position.clone().setY(4).setZ(R.gk.position.z+1),0xffe9a0,8);}else if(ph<.15||ph>.85){me--;msg('🛡 방패에 막혔어요! ♥-1');}else msg('조금 빗나갔어요');
    draw();if(!help&&hp<=HPM/2&&mode==='gate'){help=true;msg('✨ 끼운 유물들이 빛나요! 아홉 수호 기계 홀로그램이 도와줘요');for(let i=0;i<9;i++){const h=new THREE.Mesh(new THREE.OctahedronGeometry(.4,0),new THREE.MeshBasicMaterial({color:new THREE.Color(HPLACES[i].col),transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));R.scene.add(h);R.holo9.push(h);}}
    if(hp<=0){msg('🛡 문지기가 무릎을 꿇었어요');fin(true);}else if(me<=0){msg('쓰러졌어요…');fin(false);}};
  const kd=e=>{if(e.code==='Space'||e.key==='Enter'||e.key==='e'||e.key==='f'){e.preventDefault();e.stopPropagation();if(!e.repeat)press();}};document.addEventListener('keydown',kd,true);
  W.querySelector('.cu-b').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();press();});
  const loop=()=>{if(done)return;const t=(performance.now()-t0)/1000;if(t>=0){const ph=(t%per)/per,bi=Math.floor(t/per);ring.style.transform=`scale(${1.9-ph*.9})`;ring.style.opacity=bell?(bi<8?1:0):1;
      if(bi>last){last=bi;if(bell){if(bi<=8){R.coreHit=Math.max(R.coreHit||0,.4);W.classList.add('beat');setTimeout(()=>W.classList.remove('beat'),120);}}else{R.gkS=1;W.classList.add('beat');setTimeout(()=>W.classList.remove('beat'),120);}}
      if(bell&&t>8*per+.5){fin(hits>=6);msg(hits>=6?'💛 심장 박자가 고르게 돌아왔어요':`${hits}/8… 조금만 더!`);}}
    if(performance.now()-mt>1400&&!done)msgE.innerHTML=bell?'종이 울릴 때 눌러요 (8번 중 6번)':'박자 사이에 쳐요!';requestAnimationFrame(loop);};requestAnimationFrame(loop);});}
async function coreFight(spar){if(ACT.busy)return;const C=coreSt(),R=RM;ACT.busy=1;ACT.k='';$('#actW').hidden=true;
  if(!spar)await npcSay('🛡 고요의 문지기',['<i>"심장이 다시 뛸 준비가 될 때까지, 아무도 깨우지 못하게 하라."</i>','<i>"…그것이 나의 마지막 명령이다. 물러가라."</i>'],['겨루기']);
  const ok=await coreRhythm(spar?'spar':'gate');ACT.busy=0;
  if(spar){if(ok){addMat('pulse',1);toast('⚔ 연습 대련 승리! ✨ 맥박 방울 +1<br><small>"…많이 늘었군요."</small>',2600);}else toast('⚔ "…언제든 다시 오세요."',2000);ACT.k='';return;}
  if(!ok){await npcSay('🛡 고요의 문지기',['<i>"…아무도 깨우지 못한다."</i>'],['다시 도전할게']);ACT.k='';return;}
  C.gate=kday();save();await tween(1200,u=>{R.lid.scale.y=1-u*.88;R.lid.position.y=6.6+u*.6;});
  await npcSay(HELPER,['…저 수호자가 저를 보고 있어요.']);await npcSay('🛡 고요의 문지기',['<i>"…길잡이님? 이렇게 작아지셨군요. 돌아오시는 데 너무 오래 걸렸어요."</i>',C.bell?'<i>"열 번째 몫도 모였군요. 들어가십시오."</i>':'<i>"하지만 샘의 몫이 비어 있습니다. 샘 없이는 심장이 다시 말라버릴 거예요."</i>']);
  storyLog('🛡 고요의 문지기: …길잡이님? 이렇게 작아지셨군요.');
  if(!C.bell)await storyTip(HELPER,[(S.mat.bell||0)>0?'샘의 몫… <b>🔔 종탑의 종</b>이에요! 오른쪽 문 옆 물빛 구멍에 끼워 봐요.':'샘… 열 번째 신호가 오던 <b>잠긴섬</b>이에요. 거기서 무언가 가져와야 해요.']);coreSync(R);ACT.k='';renderPanel();}
async function coreHeartAct(){const C=coreSt(),R=RM;if(ACT.busy)return;if(C.heart){toast('❤ 쿵, 쿵… 편안한 박자예요',1800);R.coreHit=1;return;}ACT.busy=1;ACT.k='';$('#actW').hidden=true;
  if(!C.told){const H=$('#holo');H.classList.add('glitch');await npcSay(HELPER,['…이제 다 기억나요. 아르케를 나눈 건 충돌이 아니었어요. <b>저였어요.</b>','떠돌이 별을 피하려고 심장의 힘을 한꺼번에 썼어요. 모두를 살리려고요.','그런데 아무도 돌아오지 못했어요. 심장은 잠들었고, 저는 조각이 됐고요.'],['덕분에 모두 살았잖아','이제 같이 돌려놓자']);H.classList.remove('glitch');
    await coreMem(3);C.told=1;save();}
  await npcSay(HELPER,['고마워요. 그럼 심장에게 박자를 가르쳐 주세요. 종을 칠 테니 박자에 맞춰 눌러 주세요.'],['좋아']);
  for(;;){const ok=await coreRhythm('bell');if(ok)break;const k=await npcSay(HELPER,['괜찮아요. 틀려도 다시 하면 돼요.'],['다시','잠깐 쉬기']);if(k!==0){ACT.busy=0;ACT.k='';return;}}
  ACT.busy=0;return coreFinale();}
async function coreFinale(){const C=coreSt(),R=RM;ACT.busy=1;C.heart=kday();save();coreSync(R);const gl=$('#endGlow');
  for(const v of [.5,.75,.95]){gl.style.transition='opacity 120ms';gl.style.opacity=v;await wait(160);gl.style.transition='opacity 700ms';gl.style.opacity=0;await wait(620);}toast('쿵, 쿵… 쿵, 쿵.',2000);
  await npcSay(HELPER,['처음 우주선을 끌어당긴 바로 그 소리예요. 그런데 이제는… 편안한 박자예요.']);storyLog('❤ 아르케 코어가 다시 뛰어요');
  cine(true);await fadeTo(1,false,500);setTabRaw('planet');ACT.busy=0;const beams=coreBeams();PL.intro=2.4;await fadeTo(0,false,600);await wait(3200);cine(false);
  await npcSay(HELPER,['행성 하늘에 빛 줄기 열 개가 뻗어 나가요. 군도의 열 행성과 이어졌어요!']);
  await coreRename();
  await npcSay(HELPER,['저는 이제 길잡이가 아니라, 당신의 친구 <b>피피</b>로 남을게요.','…아, 그리고 태엽 공장 부품으로 작은 몸도 생겼어요! 이제 단말기 밖에서 따라다닐게요.']);
  beams.forEach(b=>PL.scene.remove(b));coreSt().body=1;save();pipiBot(true);
  const rk=rankIdx();ST().rank=rk;save();comm('Sci-Bank 협회',`심장 소식을 들었어요. 오늘부터 <b>${RANKS[rk]}</b>예요. 신분증에 새 등급을 찍어 둘게요.`);
  setTimeout(()=>toast('❤ 이제 매일 아침 심장이 뛸 때 <b>✨ 맥박 방울</b>이 떨어지고, 주민 유인선이 반나절이면 도착해요',3600),2500);renderPanel();}
function coreBeams(){const P=PL,L=[],up=P.pos.clone().normalize(),ax0=new THREE.Vector3().crossVectors(up,P.fwd).normalize();for(let i=0;i<10;i++){const ax=ax0.clone().applyAxisAngle(up,i*.628),d=up.clone().applyAxisAngle(ax,10/PR).normalize();
    const m=new THREE.Mesh(new THREE.CylinderGeometry(.22,.4,90,10,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(HPLACES[i].col),transparent:true,opacity:.42,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
    const g=new THREE.Group();m.position.y=45;g.add(m);g.position.copy(d.clone().multiplyScalar(surfR(d)));g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d);P.scene.add(g);L.push(g);}return L;}
async function coreRename(){const form=`<div class="hbox"><label>행성 이름</label><input id="oPl" maxlength="10" value="${esc(pName())}"><p class="err" id="oErr"></p></div>`;
  holoSay.check=async k=>{if(k===1)return true;const pl=$('#oPl').value.trim();if(!pl){$('#oErr').textContent='이름을 지어 주세요.';return false;}if(pl!==S.planetName){try{await NET.call('pg_name_claim',{k:'p',n:pl});}catch(e){$('#oErr').textContent='이미 다른 친구가 쓰는 이름이에요.';return false;}S.planetName=pl;save();}return true;};
  await holoSay('이 별의 이름을 지어 주세요. 심장이 다시 뛰는 날이니까요.',['짓기','지금 이름 그대로'],form);holoSay.check=null;holoHide();storyLog(`❤ 행성 이름: ${S.planetName}`);}
/* 피피 작은 몸 · 매일 아침 맥박 방울 · 다음 날 밤 떠돌이 별 */
function pipiBot(first){const P=PL;if(!P.scene||!coreHeart()||VISIT)return;if(P.pipi&&P.pipi.g.parent)return;
  const g=new THREE.Group();let b=new Geo().add(SPH(.42,12,10),'#eef3f8',{p:[0,.5,0]}).add(BOX(.52,.3,.08),'#1a2a3a',{p:[0,.55,.38]}).add(BOX(.08,.08,.02),'#8ff7ff',{p:[-.12,.58,.43]}).add(BOX(.08,.08,.02),'#8ff7ff',{p:[.12,.58,.43]}).add(BOX(.12,.12,.06),'#ffd84a',{p:[0,.86,.3],r:[0,0,.785]}).add(CYL(.03,.03,.3,6),'#9aa4b0',{p:[0,1,0]}).add(SPH(.07,8,6),'#8ff7ff',{p:[0,1.18,0]}).add(BOX(.7,.06,.14),'#c8d0d8',{p:[0,.5,0]});if(S.pipiRib){b.add(BOX(.2,.16,.1),'#ff6aa8',{p:[-.18,.95,.1],r:[0,0,.5]}).add(BOX(.2,.16,.1),'#ff6aa8',{p:[.18,.95,.1],r:[0,0,-.5]}).add(SPH(.07,6,4),'#ff3a8a',{p:[0,.93,.12]});}b=vmesh(b.build());b.scale.setScalar(1.7);g.add(b);
  P.scene.add(g);P.pipi={g,dir:P.pos.clone(),t:0};if(first)burst(P.scene,P.me.g.position.clone(),0x8ff7ff,16);}
function stepPipi(dt){const P=PL;if(!coreHeart()||VISIT)return;if(!P.pipi&&coreSt().body)pipiBot();const q=P.pipi;if(q){q.t+=dt;const ax=new THREE.Vector3().crossVectors(P.pos,P.fwd).normalize(),tgt=P.pos.clone().applyAxisAngle(ax,-2.6/PR).applyAxisAngle(P.pos,.9).normalize();
    if(q.dir.angleTo(tgt)>.002)q.dir.lerp(tgt,Math.min(1,dt*2.5)).normalize();const f=P.pos.clone().sub(q.dir).projectOnPlane(q.dir);orientChar({g:q.g},q.dir,f.lengthSq()>1e-8?f:P.fwd.clone());q.g.position.addScaledVector(q.dir,.9+Math.sin(q.t*2.4)*.15);}
  const C=coreSt(),d=kday();if(C.pd!==d&&C.heart!==d){C.pd=d;addMat('pulse',2);save();setTimeout(()=>toast('❤ 쿵… 아침에 심장이 한 번 뛰면서 <b>✨ 맥박 방울 ×2</b>을 떨어뜨렸어요',2800),1500);}
  if(!C.star&&d>C.heart){const h=hourNow();if(h>=19||h<4){C.star=d;save();storyLog('🌠 아주 멀리 떠돌이 별이 하나 지나갔어요');storyTip(`${HELPER}`,['…저기 봐요. 아주 멀리 떠돌이 별이 하나 지나가요.','저 별… 언젠가 다시 올지도 몰라요. 그때는 나누지 않고 막아 볼게요.']);}}}
function coreMoa(){const C=coreSt();if(!C.heart||C.moa||VISIT)return;C.moa=1;save();storyLog('✨ 모아: 들렸어? …나, 집에 왔네.');setTimeout(()=>storyTip('🧑 모아',['들렸어? 할머니가 말한 소리가 이거였구나.','…나, 집에 왔네.','이제 짐 싸서 떠돌 일은 없겠다. 여기 상점에 아주 자리 잡을래. 할머니 사진도 저기 벽에 걸어 뒀어.']),900);}
(()=>{const st=document.createElement('style');st.textContent=`#coreUI{position:fixed;inset:auto 0 0 0;height:100%;z-index:40;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:calc(24px + env(safe-area-inset-bottom))}
#coreUI .cu-top{position:absolute;top:70px;left:50%;transform:translateX(-50%);width:min(420px,86vw);background:rgba(30,20,8,.78);border:2px solid #ffd870;border-radius:12px;padding:8px 12px;color:#fff3c8;font-size:14px;text-align:center}
#coreUI .cu-bar{height:10px;background:#3a2a10;border-radius:6px;margin:6px 0;overflow:hidden}#coreUI .cu-bar i{display:block;height:100%;background:linear-gradient(90deg,#ffd870,#fff3c8);transition:width .2s}
#coreUI .cu-me{color:#ff8aa8;letter-spacing:2px}
#coreUI .cu-ring{position:relative;width:110px;height:110px;margin-bottom:10px}#coreUI .cu-ring em{position:absolute;inset:30px;border-radius:50%;background:radial-gradient(#fff6d0,#ffd870 60%,rgba(255,216,112,0));}
#coreUI .cu-ring i{position:absolute;inset:30px;border-radius:50%;border:4px solid #ffe9a0;box-shadow:0 0 12px #ffd870}
#coreUI.beat .cu-ring em{filter:brightness(1.6)}#coreUI .cu-msg{color:#fff3c8;font-weight:700;text-shadow:0 1px 3px #000;margin-bottom:10px;min-height:20px;text-align:center;padding:5px 14px;background:rgba(30,20,8,.82);border-radius:10px}
#coreUI .cu-b{pointer-events:auto;font-size:20px;font-weight:800;padding:16px 38px;border-radius:40px;border:3px solid #fff3c8;background:#e8a830;color:#3a2208;box-shadow:0 4px 0 #8a5a10}#coreUI .cu-b:active{transform:translateY(3px);box-shadow:0 1px 0 #8a5a10}`;document.head.appendChild(st);})();
/* ── 내핵 괴물 · 핵 결정 광맥 (내핵 이야기 문서) ── */
const CORE_MON={orb:['✨','맥박 방울','금빛 작은 방울이에요. 심장이 쿵 할 때마다 통 튀어올라요. 잡으면 따뜻한 빛 알갱이가 남아요.'],moth:['🦋','금가루 나방','날개에 결정 가루가 묻은 나방이에요. 회랑 벽 수정 화면에서 떨어져 나온 기억 부스러기예요.'],knight:['🛡','메아리 기사','반투명한 수정 갑옷의 기사예요. 심장을 지키던 경비병의 기억이 똑같은 순찰을 되풀이해요. 박자 사이에 쳐야 맞아요.'],glitch:['💢','어긋난 박자','박자가 틀릴 때만 나타나는 일그러진 빛 덩어리예요. 쿵 하는 순간에 맞춰 누르면 풀려요. 심장이 고르게 뛰면 사라져요.']};
const PICK_TOP=()=>tierOf(LAST_LV)-2;
function cDex(k){const C=coreSt();C.mdex=C.mdex||{};const f=!C.mdex[k];C.mdex[k]=(C.mdex[k]||0)+1;save();if(f)setTimeout(()=>toast(`📕 내핵 괴물 도감에 <b>${CORE_MON[k][0]} ${CORE_MON[k][1]}</b> 등록!`,2200),900);}
const coreHalf=()=>{const ph=(performance.now()/1000%1.2)/1.2;return ph>.25&&ph<.8;},coreOnBeat=()=>{const ph=(performance.now()/1000%1.2)/1.2;return ph<.16||ph>.86;};
function makeKnight(){const g=new THREE.Group(),G=new Geo().add(BOX(.36,1.2,.4),'#cfe8f4',{p:[-.3,.6,0]}).add(BOX(.36,1.2,.4),'#cfe8f4',{p:[.3,.6,0]}).add(BOX(1.3,1.5,.8),'#dff4ff',{p:[0,1.95,0]}).add(BOX(1,.9,.9),'#e8f8ff',{p:[0,3.15,0]}).add(BOX(.8,.16,.1),'#3a5a7a',{p:[0,3.15,.46]}).add(CONE(.18,.8,4),'#ffd870',{p:[0,3.9,0]}).add(BOX(.3,1.2,1.1),'#a8d0e8',{p:[-.85,1.9,.1]});
  const body=new THREE.Mesh(fixWinding(G.build()),new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.72}));g.add(body);
  const sp=new THREE.Group(),S2=new Geo().add(CYL(.06,.06,3.4,6),'#c8a040',{p:[0,0,.9],r:[Math.PI/2,0,0]}).add(CONE(.16,.6,4),'#fff3c8',{p:[0,0,2.8],r:[Math.PI/2,0,0]});sp.add(new THREE.Mesh(fixWinding(S2.build()),new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.85})));sp.position.set(.8,2,0);g.add(sp);return {g,body,sp};}
function coreMobs(scene,R,n){const C=coreSt();C.kn=C.kn||{};C.vein=C.vein||{};R.kn=[];R.veins=[];
  if((n===2||n===3)&&C.kn[n]!==kday()){(n===2?[[-2.2,-7,7],[3.4,7,-7]]:[[4.4,-8.5,8.5]]).forEach(([z,x0,x1])=>{const k=makeKnight();k.g.position.set(x0,0,z);scene.add(k.g);R.kn.push(Object.assign(k,{hp:3,x:x0,z,x0,x1,dir:Math.sign(x1-x0),stun:0,cd:0,jab:0}));});}
  [[-RW+1.7,-RD+2.6],[RW-1.7,RD-3.6]].forEach(([x,z],i)=>{const m=vmesh(new Geo().add(CONE(.5,2.4,6),'#ff9a3a',{p:[0,1.2,0]}).add(CONE(.38,1.7,6),'#ffc060',{p:[.55,.85,.2],r:[0,0,-.35]}).add(CONE(.34,1.5,6),'#ffb050',{p:[-.5,.75,-.1],r:[0,0,.4]}).build());m.position.set(x,0,z);scene.add(m);
    const gl=new THREE.Mesh(new THREE.SphereGeometry(1.3,12,8),new THREE.MeshBasicMaterial({color:0xff9a3a,transparent:true,opacity:.25,blending:THREE.AdditiveBlending,depthWrite:false}));gl.position.set(x,1.2,z);scene.add(gl);R.veins.push({m,gl,x,z,key:n+'_'+i});});
  veinSync(R);}
function veinSync(R){const C=coreSt();(R.veins||[]).forEach(v=>{const done=C.vein[v.key]===kday();v.m.scale.setScalar(done?.45:1);v.gl.visible=!done;});}
function stepCoreMobs(M,dt){const C=coreSt(),t=performance.now()/1000,P=M.pos;
  M.kn.forEach(k=>{k.stun=Math.max(0,k.stun-dt);k.cd=Math.max(0,k.cd-dt);k.jab=Math.max(0,k.jab-dt*3);
    if(!k.stun){const d=Math.hypot(P.x-k.x,P.y-k.z);if(d>2.6){k.x+=k.dir*2.2*dt;if((k.dir>0&&k.x>k.x1)||(k.dir<0&&k.x<k.x1)){const a=k.x0;k.x0=k.x1;k.x1=a;k.dir*=-1;}}
      else if(!k.cd){k.cd=1.6;k.jab=1;const ux=(P.x-k.x)/(d||1),uz=(P.y-k.z)/(d||1),nx=clamp(P.x+ux*1.6,-RW+1.2,RW-1.2),nz=clamp(P.y+uz*1.6,-RD+1.2,RD-.8);if(!roomBlocked(nx,nz))P.set(nx,nz);M.me.hurt=.3;if(!M.kT||t-M.kT>6){M.kT=t;toast('🛡 메아리 기사가 창을 내밀었어요!<br><small>심장 박자 사이에 ⚔ 치기</small>',1600);}}}
    const face=Math.hypot(P.x-k.x,P.y-k.z)<2.6?Math.atan2(P.x-k.x,P.y-k.z):(k.dir>0?Math.PI/2:-Math.PI/2);k.g.rotation.y=face;k.g.position.set(k.x,(k.stun?Math.sin(t*40)*.06:0),k.z);k.sp.position.z=k.jab*.9;k.body.material.opacity=.55+.25*coreBeat(t);});
  if(M.glitch){const g=M.glitch;g.life-=dt;g.m.position.set(g.x+(rnd()-.5)*.3,1.4+(rnd()-.5)*.3,g.z+(rnd()-.5)*.3);g.m.scale.set(1+rnd()*.5,1+rnd()*.5,1+rnd()*.5);g.m.rotation.y+=dt*7;if(g.life<=0){M.scene.remove(g.m);M.glitch=null;}}
  else if(!C.heart&&(M.core===3||M.core===4)&&!ACT.busy&&!document.getElementById('coreUI')&&$('#holo').hidden){M.gT=(M.gT==null?10:M.gT)-dt;if(M.gT<=0){M.gT=18+rnd()*18;let x,z,i=0;do{const a=rnd()*6.28;x=clamp(P.x+Math.cos(a)*3.2,-RW+2,RW-2);z=clamp(P.y+Math.sin(a)*3.2,-RD+2,RD-2);i++;}while(i<12&&roomBlocked(x,z));
      const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.8,0),new THREE.MeshBasicMaterial({color:0xff4ad0,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false,wireframe:rnd()<.5}));M.scene.add(m);M.glitch={m,x,z,life:22};document.body.classList.add('cglitch');setTimeout(()=>document.body.classList.remove('cglitch'),450);}}
  if(M.moth){const a=M.moth.geometry.attributes.position;M.nearMoth=-1;for(let i=0;i<a.count;i++){if(a.getY(i)<0)continue;if(a.getY(i)<3.4&&Math.hypot(a.getX(i)-P.x,a.getZ(i)-P.y)<1.9){M.nearMoth=i;break;}}}}
function coreMobActs(out,P){const R=RM;const k=R.kn.find(k=>Math.hypot(P.x-k.x,P.y-k.z)<2.9);if(k){R.nearK=k;out.push(['coreKnight','⚔️','메아리 기사 치기']);}
  if(R.glitch&&Math.hypot(P.x-R.glitch.x,P.y-R.glitch.z)<2.8)out.push(['coreGlitch','💢','쿵! 박자 맞추기']);
  if(R.moth&&R.nearMoth>=0)out.push(['coreMoth','🦋','금가루 나방 잡기']);
  const v=R.veins.find(v=>Math.hypot(P.x-v.x,P.y-v.z)<2.6);if(v){R.nearV=v;out.push(['coreVein','⛏️','핵 결정 캐기']);}}
async function coreMobAct(a){const R=RM,C=coreSt();R.me.swing=1;
  if(a==='coreKnight'){const k=R.nearK;if(!k||!R.kn.includes(k))return;if(!coreHalf()){toast('🛡 창에 막혔어요<br><small>벽이 밝아지는 쿵 소리 <b>사이</b>를 노려요</small>',1500);k.cd=Math.min(k.cd,.3);return;}
    k.hp--;k.stun=.7;burst(R.scene,new THREE.Vector3(k.x,2.2,k.z),0xcfe8f4,6);sfx('hit');if(k.hp>0)return;R.scene.remove(k.g);R.kn.splice(R.kn.indexOf(k),1);burst(R.scene,new THREE.Vector3(k.x,2,k.z),0xffe9a0,14);addMat('pulse',1);toast('🛡 메아리 기사가 빛으로 흩어졌어요<br>✨ 맥박 방울 +1',2000);cDex('knight');if(!R.kn.length){C.kn[R.core]=kday();save();}ACT.k='';return;}
  if(a==='coreGlitch'){const g=R.glitch;if(!g)return;if(!coreOnBeat()){toast('💢 더 어긋났어요…<br><small>벽이 쿵 밝아지는 <b>그 순간</b>에 눌러요</small>',1500);document.body.classList.add('cglitch');setTimeout(()=>document.body.classList.remove('cglitch'),250);return;}
    R.scene.remove(g.m);R.glitch=null;burst(R.scene,new THREE.Vector3(g.x,1.4,g.z),0xffe9a0,12);addMat('pulse',1);toast('💛 박자가 맞았어요! 빛 덩어리가 풀렸어요<br>✨ 맥박 방울 +1',2000);cDex('glitch');ACT.k='';return;}
  if(a==='coreMoth'){const i=R.nearMoth;if(i<0)return;const at=R.moth.geometry.attributes.position;const p=new THREE.Vector3(at.getX(i),at.getY(i),at.getZ(i));at.setY(i,-50);at.needsUpdate=true;burst(R.scene,p,0xffe9a0,5);cDex('moth');if(rnd()<.5){addMat('pulse',1);toast('🦋 금가루 나방을 잡았어요<br><small>날개 가루가 ✨ 맥박 방울로 뭉쳤어요</small>',1800);}else toast('🦋 금가루 나방을 잡았어요<br><small>…손을 펴니 반짝이며 사라졌어요</small>',1800);ACT.k='';return;}
  if(a==='coreVein'){const v=R.nearV;if(!v)return;if(C.vein[v.key]===kday()){toast('🔶 오늘은 다 캤어요 · 내일 다시 자라나요',1600);return;}if(S.pick<PICK_TOP()){toast(`⛏ 핵 결정은 너무 단단해요<br><small>곡괭이 Lv.${PICK_TOP()} 이상이 필요해요 (지금 Lv.${S.pick})</small>`,2200);return;}
    ACT.busy=1;for(let i=0;i<3;i++){R.me.swing=1;burst(R.scene,new THREE.Vector3(v.x,1.2,v.z),0xff9a3a,4);await wait(220);}ACT.busy=0;C.vein[v.key]=kday();const n=S.pick>=PICK_TOP()+3?2:1;addMat('coreX',n);save();veinSync(R);toast(`🔶 <b>핵 결정</b> +${n}<br><small>최고급 가구 · 곡괭이·검 마지막 강화에 써요</small>`,2400);ACT.k='';return;}}
/* 모아 할머니 사진 (심장이 다시 뛴 뒤 상점 벽) */
function moaPhoto(R){if(R.photo||!coreHeart())return;const c=document.createElement('canvas');c.width=96;c.height=120;const g=c.getContext('2d');g.fillStyle='#e8d8b0';g.fillRect(0,0,96,120);const bg=g.createLinearGradient(0,0,0,120);bg.addColorStop(0,'#c8b890');bg.addColorStop(1,'#a89870');g.fillStyle=bg;g.fillRect(8,8,80,104);
  g.fillStyle='#7a5a8a';g.beginPath();g.ellipse(48,104,32,26,0,Math.PI,0);g.fill();g.fillStyle='#f0d0b0';g.beginPath();g.arc(48,58,22,0,7);g.fill();g.fillStyle='#e8e8e8';g.beginPath();g.arc(48,46,23,Math.PI,0);g.fill();g.beginPath();g.arc(48,26,10,0,7);g.fill();
  g.strokeStyle='#5a4030';g.lineWidth=2;[38,58].forEach(x=>{g.beginPath();g.arc(x,58,6,0,7);g.stroke();});g.beginPath();g.moveTo(44,58);g.lineTo(52,58);g.stroke();g.beginPath();g.arc(48,66,7,.2,Math.PI-.2);g.stroke();g.fillStyle='#ffd84a';g.beginPath();g.moveTo(48,84);g.lineTo(53,89);g.lineTo(48,94);g.lineTo(43,89);g.fill();
  const t=tex(c),fr=vmesh(new Geo().add(BOX(1.9,2.3,.12),'#8a5a32').build());fr.position.set(3,5.4,-RD+.4);R.scene.add(fr);const pic=new THREE.Mesh(new THREE.PlaneGeometry(1.6,2),new THREE.MeshBasicMaterial({map:t}));pic.position.set(3,5.4,-RD+.48);R.scene.add(pic);R.photo=pic;if(R.ws){R.ws.b.push(fr,pic);}}
(()=>{const st=document.createElement('style');st.textContent=`body.cglitch #gl{filter:hue-rotate(110deg) saturate(2.2) contrast(1.2);transform:translate(3px,-2px)}`;document.head.appendChild(st);})();
/* ── 아홉 방 시험: 행성마다 하던 일을 짧게 해 보는 퍼즐 (내핵 이야기 문서) ── */
const PUZ_T={field:['🌼 꽃방','흙 더미 고르게 펴기','높은 더미를 누르면 낮은 옆자리로 흙이 한 삽 옮겨 가요. 다섯 더미를 똑같이 만들어요.'],desert:['🏜 모래방','등불로 길 찾기','불 켜진 칸 옆을 눌러 등불을 비춰요. 모래에 빠지지 않고 깃발까지 길을 이어요. (모래 3번이면 처음부터)'],beach:['🏝 물방','물때 시계 맞추기','바늘 셋이 모두 ▲ 위를 가리키게 해요. 달 바늘을 돌리면 물 바늘도, 물 바늘을 돌리면 시계 바늘도 함께 돌아요.'],
  ice:['❄️ 저장고','얼음 속 씨앗 꺼내기','얼음을 두드리면 그 칸과 위아래·양옆이 녹거나 다시 얼어요. 모든 칸을 녹여 씨앗을 꺼내요.'],mush:['🍄 기록방','포자 글자 맞추기','흩어진 포자 글자를 차례대로 눌러 수호 기계가 기록한 한 줄을 다시 써요.'],volc:['🌋 대장간','화로 불 세기 맞추기','🔥 풀무를 눌러 불을 키워요. 불꽃이 금빛 칸 안에 머무는 시간을 3초 채워요. 너무 세면 식혀야 해요.'],
  crys:['💎 빛방','프리즘 각도 맞추기','프리즘을 눌러 각도를 바꿔요. 왼쪽에서 들어온 빛이 오른쪽 아래 ☀ 받침에 닿게 해요.'],cloud:['☁️ 소리방','심장 박자 따라 치기','종이 울리는 차례를 잘 듣고 그대로 따라 쳐요. 세 번 맞히면 성공이에요.'],mech:['⚙️ 수리방','톱니 끼우기','빈 자리 모양에 맞는 톱니를 골라 왼쪽부터 끼워요. 크기가 맞아야 다음 톱니가 돌아요.']};
function puzOpen(id){return new Promise(res=>{const T=PUZ_T[id],W=document.createElement('div');W.id='puzUI';W.innerHTML=`<div class="pz pbox"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${T[0]} · ${T[1]}</h3><button class="pbtn mini" data-pz="x">그만두기</button></div><p class="hint">${T[2]}</p><div class="pzb"></div><div class="pzm"></div></div>`;document.body.appendChild(W);
  const B=W.querySelector('.pzb'),M=W.querySelector('.pzm');let done=false,timers=[];const fin=ok=>{if(done)return;done=true;timers.forEach(t=>clearInterval(t));if(ok){M.innerHTML='✨ 성공! 방의 벽이 금빛으로 켜져요';sfx('pick');setTimeout(()=>{W.remove();res(true);},1100);}else{W.remove();res(false);}};
  W.querySelector('[data-pz=x]').onclick=()=>fin(false);const ctx={B,M,fin,tick:(f,ms)=>{const t=setInterval(()=>{if(!done)f();},ms);timers.push(t);},isDone:()=>done};PUZ_F[id](ctx);});}
const pzShuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const PUZ_F={
  field({B,M,fin}){const h=pzShuffle([5,0,3,1,1]);const draw=()=>{B.innerHTML=`<div class="pzSoil">${h.map((v,i)=>`<button data-i="${i}"><span style="height:${8+v*16}px"></span><b>${v}</b></button>`).join('')}</div>`;B.querySelectorAll('button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i,L=i>0?h[i-1]:99,R=i<4?h[i+1]:99,lo=Math.min(L,R);if(h[i]<=lo){M.textContent='옆자리보다 낮거나 같아서 옮길 흙이 없어요';return;}const j=L<=R?i-1:i+1;h[i]--;h[j]++;M.textContent='';sfx('ui');draw();if(h.every(v=>v===2))fin(true);});};draw();},
  desert({B,M,fin}){const N=5,path=[[0,0],[1,0],[1,1],[1,2],[2,2],[3,2],[3,3],[3,4],[4,4]];if(rnd()<.5)path.forEach(p=>p.reverse());const onP=(r,c)=>path.some(p=>p[0]===r&&p[1]===c);let lit=[[0,0]],sand=[],miss=0;const goal=path[path.length-1];
    const draw=()=>{B.innerHTML=`<div class="pzGrid" style="grid-template-columns:repeat(${N},1fr)">${Array.from({length:N*N},(_,k)=>{const r=Math.floor(k/N),c=k%N,L=lit.some(p=>p[0]===r&&p[1]===c),Sd=sand.some(p=>p[0]===r&&p[1]===c),g=r===goal[0]&&c===goal[1];return `<button data-r="${r}" data-c="${c}" class="${L?'lit':Sd?'sand':''}">${L?'🏮':Sd?'⏳':g?'🚩':''}</button>`;}).join('')}</div>`;
      B.querySelectorAll('button').forEach(b=>b.onclick=()=>{const r=+b.dataset.r,c=+b.dataset.c;if(lit.some(p=>p[0]===r&&p[1]===c))return;if(!lit.some(p=>Math.abs(p[0]-r)+Math.abs(p[1]-c)===1)){M.textContent='불 켜진 칸 바로 옆만 비출 수 있어요';return;}
        if(onP(r,c)){lit.push([r,c]);sfx('ui');M.textContent='';if(r===goal[0]&&c===goal[1])return fin(true);}else{sand.push([r,c]);miss++;M.textContent=`모래예요! (${miss}/3)`;if(miss>=3){lit=[[...path[0]]];sand=[];miss=0;M.textContent='모래에 빠졌어요. 처음부터 다시 비춰요';}}draw();});};lit=[[...path[0]]];draw();},
  beach({B,M,fin}){const v=[0,0,0];for(let k=0;k<5;k++){const i=Math.floor(rnd()*3);v[i]=(v[i]+5)%6;if(i<2)v[i+1]=(v[i+1]+5)%6;}if(v.every(x=>!x)){v[0]=3;v[1]=3;}const nm=['🌙 달','🌊 물','🕰 시계'];
    const draw=()=>{B.innerHTML=`<div class="pzDial">${v.map((x,i)=>`<button data-i="${i}"><i style="transform:rotate(${x*60}deg)"></i><em>▲</em><small>${nm[i]}</small></button>`).join('')}</div>`;B.querySelectorAll('button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;v[i]=(v[i]+1)%6;if(i<2)v[i+1]=(v[i+1]+1)%6;sfx('ui');draw();if(v.every(x=>!x))fin(true);});};draw();},
  ice({B,M,fin}){const N=3,g=Array(9).fill(0);const press=(k,G)=>{const r=Math.floor(k/N),c=k%N;[[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr,dc])=>{const rr=r+dr,cc=c+dc;if(rr>=0&&cc>=0&&rr<N&&cc<N)G[rr*N+cc]^=1;});};for(let i=0;i<4;i++)press(Math.floor(rnd()*9),g);if(g.every(x=>!x))press(4,g);
    const draw=()=>{B.innerHTML=`<div class="pzGrid ice" style="grid-template-columns:repeat(${N},1fr)">${g.map((x,k)=>`<button data-k="${k}" class="${x?'ice':'melt'}">${x?'🧊':'💧'}</button>`).join('')}</div>`;B.querySelectorAll('button').forEach(b=>b.onclick=()=>{press(+b.dataset.k,g);sfx('ui');draw();if(g.every(x=>!x)){B.querySelector('.pzGrid').innerHTML+='';M.textContent='🌱 씨앗이 나왔어요!';fin(true);}});};draw();},
  mush({B,M,fin}){const want=[...BOSS_ST.mush[3].replace(/\s/g,'')],tiles=pzShuffle(want.map((ch,i)=>({ch,i})));let k=0;
    const draw=()=>{B.innerHTML=`<div class="pzWord">${want.map((ch,i)=>`<span>${i<k?ch:'·'}</span>`).join('')}</div><div class="pzTiles">${tiles.map((t,j)=>`<button data-j="${j}" ${t.used?'disabled':''}>${t.ch}</button>`).join('')}</div>`;
      B.querySelectorAll('.pzTiles button').forEach(b=>b.onclick=()=>{const t=tiles[+b.dataset.j];if(t.ch===want[k]){t.used=1;k++;sfx('ui');M.textContent='';draw();if(k>=want.length)fin(true);}else{M.textContent='포자가 흩어졌어요… 다음 글자가 아니에요';}});};draw();},
  volc({B,M,fin,tick}){let heat=.1,inT=0;B.innerHTML=`<div class="pzHeat"><div class="zone"></div><i></i></div><div class="pzProg"><i></i></div><button class="pbtn pzBig">🔥 풀무</button>`;const bar=B.querySelector('.pzHeat i'),pr=B.querySelector('.pzProg i');
    B.querySelector('.pzBig').onclick=()=>{heat=Math.min(1,heat+.11);sfx('ui');};tick(()=>{heat=Math.max(0,heat-.012);const ok=heat>.58&&heat<.78;if(ok)inT+=.05;bar.style.height=heat*100+'%';bar.style.background=ok?'#ffd870':heat>.78?'#ff4a2a':'#ff9a3a';pr.style.width=Math.min(1,inT/3)*100+'%';M.textContent=heat>.78?'너무 뜨거워요! 잠깐 기다려요':ok?'좋아요, 그대로!':'';if(inT>=3)fin(true);},50);},
  crys({B,M,fin}){const N=4,mir={'0,1':0,'2,1':1,'2,3':0,'1,2':1};const sol={'0,1':'\\','2,1':'\\','2,3':'\\'};const st={};Object.keys(mir).forEach(k=>st[k]=rnd()<.5?'/':'\\');if(Object.keys(sol).every(k=>st[k]===sol[k]))st['0,1']='/';
    const trace=()=>{let r=0,c=-1,dr=0,dc=1;const seen=new Set();for(let s=0;s<30;s++){r+=dr;c+=dc;if(r<0||c<0||r>=N||c>=N)return {seen,out:[r,c]};seen.add(r+','+c);const m=st[r+','+c];if(m==='/'){[dr,dc]=[-dc,-dr];}else if(m==='\\'){[dr,dc]=[dc,dr];}}return {seen,out:null};};
    const draw=()=>{const t=trace(),win=t.out&&t.out[0]===N&&t.out[1]===N-1;B.innerHTML=`<div class="pzGrid prism" style="grid-template-columns:repeat(${N},1fr)">${Array.from({length:N*N},(_,k)=>{const r=Math.floor(k/N),c=k%N,key=r+','+c,m=st[key];return `<button data-k="${key}" class="${t.seen.has(key)?'lit':''} ${m?'mir':''}">${m?(m==='/'?'◢':'◣'):''}</button>`;}).join('')}</div><div class="pzSun">${'　'.repeat(0)}<span style="margin-left:${(N-1)/N*100+6}%">☀</span></div>`;
      B.querySelectorAll('button.mir').forEach(b=>b.onclick=()=>{st[b.dataset.k]=st[b.dataset.k]==='/'?'\\':'/';sfx('ui');draw();});if(win)fin(true);};draw();},
  cloud({B,M,fin,isDone}){const F=[523,659,784],seq=[];let inp=[],busy=true,round=0;B.innerHTML=`<div class="pzBells">${[0,1,2].map(i=>`<button data-i="${i}">🔔</button>`).join('')}</div>`;const bs=[...B.querySelectorAll('button')];
    const ring=i=>{bs[i].classList.add('on');try{tone(F[i],.25,.12,'triangle');}catch(e){}setTimeout(()=>bs[i].classList.remove('on'),280);};
    const play=async()=>{busy=true;M.textContent='잘 들어 봐요…';await wait(700);for(const i of seq){if(isDone())return;ring(i);await wait(520);}busy=false;inp=[];M.textContent=`따라 쳐요 (${round+1}/3)`;};
    const next=()=>{seq.push(Math.floor(rnd()*3));if(seq.length<3){next();return;}play();};
    bs.forEach((b,i)=>b.onclick=()=>{if(busy)return;ring(i);inp.push(i);const k=inp.length-1;if(inp[k]!==seq[k]){M.textContent='박자가 어긋났어요. 다시 들려줄게요';busy=true;setTimeout(play,700);return;}if(inp.length===seq.length){round++;if(round>=3)return fin(true);busy=true;M.textContent='좋아요!';setTimeout(()=>{seq.push(Math.floor(rnd()*3));play();},600);}});next();},
  mech({B,M,fin}){const SZ=['S','M','L'],sz=pzShuffle(['S','M','L',SZ[Math.floor(rnd()*3)]]);let k=0;const tray=pzShuffle([...sz,SZ[Math.floor(rnd()*3)],SZ[Math.floor(rnd()*3)]]);
    const draw=()=>{B.innerHTML=`<div class="pzGears"><span class="mot">⚡</span>${sz.map((s,i)=>`<span class="slot ${s} ${i<k?'fit spin'+(i%2):''}">${i<k?'⚙️':''}</span>`).join('')}<span class="out ${k>=sz.length?'spin1':''}">🔩</span></div><div class="pzTiles">${tray.map((s,j)=>s?`<button data-j="${j}" class="g${s}">⚙️<small>${s==='S'?'작은':s==='M'?'중간':'큰'}</small></button>`:'').join('')}</div>`;
      B.querySelectorAll('.pzTiles button').forEach(b=>b.onclick=()=>{const j=+b.dataset.j;if(tray[j]!==sz[k]){M.textContent='자리에 안 맞아요. 빈 자리 크기를 봐요';return;}tray[j]=null;k++;sfx('ui');M.textContent='';draw();if(k>=sz.length)fin(true);});};draw();}};
(()=>{const st=document.createElement('style');st.textContent=`#puzUI{position:fixed;inset:0;z-index:45;background:rgba(20,12,4,.55);display:flex;align-items:center;justify-content:center;padding:12px}
#forgeUI .pz{width:min(420px,94vw);max-height:90vh;overflow:auto;background:#fff8e4;color:#2a2140;box-sizing:border-box;padding:12px 14px;border:3px solid #2a2140;border-radius:10px}#forgeUI .qc{background:#fff;color:#2a2140;margin:6px 0}#forgeUI[hidden]{display:none!important}#puzUI .pz{width:min(420px,94vw);max-height:90vh;overflow:auto;background:#fff8e4;box-sizing:border-box;padding:12px 14px;position:relative;left:auto;right:auto;transform:none;margin:0}#puzUI .pzm{min-height:22px;text-align:center;font-weight:700;color:#8a5a10;margin-top:8px}
#puzUI .pzSoil{display:flex;gap:6px;align-items:flex-end;justify-content:center;height:130px}#puzUI .pzSoil button{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;background:#e8f4d8;border:2px solid #8a6a3a;border-radius:8px;padding:4px}#puzUI .pzSoil span{display:block;width:80%;background:#7a5a32;border-radius:6px 6px 0 0}
#puzUI .pzGrid{display:grid;gap:4px;max-width:300px;margin:auto}#puzUI .pzGrid button{aspect-ratio:1;font-size:22px;border:2px solid #8a6a3a;border-radius:6px;background:#3a2a1a;color:#fff}#puzUI .pzGrid .lit{background:#ffe9a0}#puzUI .pzGrid .sand{background:#d8b878}
#puzUI .pzGrid.ice .ice{background:#cfeaff}#puzUI .pzGrid.ice .melt{background:#4a8ad8}#puzUI .pzGrid.prism button{background:#2a2a4a}#puzUI .pzGrid.prism .lit{background:#fff3a0}#puzUI .pzGrid.prism .mir{color:#7af0ff;font-size:28px}#puzUI .pzSun{max-width:300px;margin:2px auto;font-size:22px}
#puzUI .pzDial{display:flex;gap:10px;justify-content:center}#puzUI .pzDial button{position:relative;width:96px;height:110px;border-radius:50% 50% 12px 12px;background:#d8f0ff;border:3px solid #3a7ab8}#puzUI .pzDial i{position:absolute;left:46px;top:12px;width:4px;height:36px;background:#1a3a6a;transform-origin:2px 36px;border-radius:2px}#puzUI .pzDial em{position:absolute;left:40px;top:-4px;color:#e8542a;font-style:normal}#puzUI .pzDial small{position:absolute;bottom:6px;left:0;right:0}
#puzUI .pzWord{display:flex;gap:4px;justify-content:center;font-size:24px;font-weight:800;margin:6px 0}#puzUI .pzWord span{min-width:30px;border-bottom:3px solid #8a5ab0;text-align:center}#puzUI .pzTiles{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}#puzUI .pzTiles button{min-width:48px;font-size:20px;padding:8px;border-radius:50%;border:2px solid #8a5ab0;background:#f0e4ff}#puzUI .pzTiles button:disabled{opacity:.2}
#puzUI .pzHeat{position:relative;width:60px;height:180px;margin:auto;background:#3a2a1a;border-radius:10px;overflow:hidden;border:3px solid #8a5a32}#puzUI .pzHeat .zone{position:absolute;left:0;right:0;bottom:58%;height:20%;background:rgba(255,216,112,.35);border:2px dashed #ffd870}#puzUI .pzHeat i{position:absolute;left:10px;right:10px;bottom:0;border-radius:6px 6px 0 0}
#puzUI .pzProg{height:10px;background:#e0d0b0;border-radius:6px;margin:8px 0;overflow:hidden}#puzUI .pzProg i{display:block;height:100%;width:0;background:#ffb030}#puzUI .pzBig{display:block;margin:auto;font-size:20px;padding:12px 30px}
#puzUI .pzBells{display:flex;gap:14px;justify-content:center}#puzUI .pzBells button{font-size:38px;width:84px;height:84px;border-radius:50%;border:3px solid #c8a040;background:#fff4d0}#puzUI .pzBells button.on{background:#ffd870;transform:scale(1.12)}
#puzUI .pzGears{display:flex;align-items:center;justify-content:center;gap:4px;margin:8px 0 12px;font-size:26px}#puzUI .pzGears .slot{display:inline-flex;align-items:center;justify-content:center;border:3px dashed #8a8e96;border-radius:50%}#puzUI .slot.S{width:36px;height:36px}#puzUI .slot.M{width:48px;height:48px}#puzUI .slot.L{width:60px;height:60px;font-size:40px}#puzUI .slot.fit{border-style:solid;border-color:#c8a040}
#puzUI .spin0{animation:pzs 1.2s linear infinite}#puzUI .spin1{animation:pzs 1.2s linear infinite reverse}@keyframes pzs{to{transform:rotate(360deg)}}#puzUI .pzTiles .gL{font-size:30px}#puzUI .pzTiles .gS{font-size:15px}`;document.head.appendChild(st);})();
/* ═════ 🗺 지도 앱: 내 행성 · 아르케 군도 · 잠긴섬 ═════ */
const MAPV={tab:'home',back:false,z:3,sel:null,img:null,mk:[]};
const BLD_IC={wb:'🔨',store:'📦',shop:'🏪',museum:'🦴',scope:'🔭',warp:'🌀',forge:'⚒️'};
const MAP_TABS=['home','arch','sunk'];/* 군도 · 잠긴섬은 사용자 확인 뒤 차례로 열어요 */
function mapApp(){const T=ST(),sk=sunkOn();if(!MAP_TABS.includes(MAPV.tab))MAPV.tab='home';const tb=(k,lbl)=>MAP_TABS.includes(k)?`<button class="pbtn mini ${MAPV.tab===k?'on':''}" data-ta="mapT" data-i="${k}">${lbl}</button>`:'';
  let b=`<h4>🗺 지도</h4>${MAP_TABS.length>1?`<div class="row" style="gap:4px;margin-bottom:6px">${tb('home','🪐 내 행성')}${tb('arch','🌌 아르케 군도')}${tb('sunk',sk?'🌊 잠긴섬':'🔒 ???')}</div>`:''}`;
  b+=`<div class="mapBox"><canvas id="mapC" width="560" height="${MAPV.tab==='home'?560:600}"></canvas>${MAPV.tab==='home'?`<div class="mapTog"><button class="${MAPV.z>1?'on':''}" data-ta="mapZ" data-i="3">가까이</button><button class="${MAPV.z>1?'':'on'}" data-ta="mapZ" data-i="1">전체</button>${MAPV.z>1?'':`<i></i><button class="${MAPV.back?'':'on'}" data-ta="mapBack" data-i="0">앞쪽</button><button class="${MAPV.back?'on':''}" data-ta="mapBack" data-i="1">뒤쪽</button>`}</div>`:''}<div id="mapInfo"></div></div>`;
  b+=MAPV.tab==='home'?`<p class="hint" style="margin:4px 0 0">가운데 내 얼굴 = 나, 빨간 뾰족이 = 보는 방향 (화면 위쪽 = 지금 카메라가 보는 쪽) · 표시를 누르면 이름과 길 안내</p>`:MAPV.tab==='arch'?`<p class="hint" style="margin:4px 0 0">행성을 누르면 진행도를 볼 수 있어요</p>`:`<p class="hint" style="margin:4px 0 0">층을 누르면 그 층의 괴물과 진행도를 볼 수 있어요</p>`;
  return b;}
function mapAfter(){const c=$('#mapC');if(!c)return;MAPV.mk=[];if(MAPV.tab==='home')mapHome(c);else if(MAPV.tab==='arch')mapArch(c);else mapSunk(c);mapInfo();
  c.onclick=e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*c.width/r.width,y=(e.clientY-r.top)*c.height/r.height;let best=null,bd=1e9;MAPV.mk.forEach(m=>{const d=m.box?((x>=m.box[0]&&x<=m.box[2]&&y>=m.box[1]&&y<=m.box[3])?0:1e9):Math.hypot(x-m.x,y-m.y);if(d<(m.r||34)&&d<bd){bd=d;best=m;}});MAPV.sel=best?best.id:null;sfx('ui');mapAfter();};}
/* 🪐 내 행성: 내 위치가 가운데인 둥근 지도 (정사영) */
function mapHome(c){const g=c.getContext('2d'),W=c.width,R=W/2-14,P=PL;g.fillStyle='#0b0d1e';g.fillRect(0,0,W,W);for(let i=0;i<60;i++){g.fillStyle=`rgba(255,255,255,${.2+(i%5)*.12})`;g.fillRect((i*97)%W,(i*53)%W,2,2);}
  if(!P.scene||!P.pos){g.fillStyle='#fff';g.font='24px sans-serif';g.textAlign='center';g.fillText('행성에 내려가면 보여요',W/2,W/2);return;}
  const up0=P.pos.clone().normalize(),ax=camAxes(P.cam,up0),sg=MAPV.back?-1:1,up=up0.clone().multiplyScalar(sg),rr=ax.r.clone().multiplyScalar(sg),ff=ax.f;
  const Z=MAPV.z||1,N=Z>1?96:112,key=[Z,STG,MAPV.back,up0.x.toFixed(2),up0.y.toFixed(2),ff.x.toFixed(2),TERRA.length].join();
  if(MAPV.key!==key){MAPV.key=key;const cv=document.createElement('canvas');cv.width=cv.height=N;const cx=cv.getContext('2d'),im=cx.createImageData(N,N);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x0=(i+.5)/N*2-1,y0=1-(j+.5)/N*2,o=(j*N+i)*4;if(x0*x0+y0*y0>1){im.data[o+3]=0;continue;}const x=x0/Z,y=y0/Z,q=x*x+y*y;if(q>1){im.data[o+3]=0;continue;}const z=Math.sqrt(1-q),d=rr.clone().multiplyScalar(x).addScaledVector(ff,y).addScaledVector(up,z).normalize(),h=hgt(d);let col;
      if(STG>0&&h<-.1)col=hgt0(d)<0?[58,122,216]:[110,190,240];else if(STG===0)col=[150+h*6,148+h*6,156+h*6];else if(STG===1)col=[150+h*8,112+h*6,78+h*4];else{const gp=GROUND_PAL[seasonNow()]||GROUND_PAL.summer,hx=gp[h>2.5?1:0],cc=[1,3,5].map(k=>parseInt(hx.substr(k,2),16));col=h>6?[196,196,188]:cc.map(v=>v*(.8+.035*clamp(h,0,5)));}
      const sh=.55+.45*z;im.data[o]=clamp(col[0]*sh,0,255);im.data[o+1]=clamp(col[1]*sh,0,255);im.data[o+2]=clamp(col[2]*sh,0,255);im.data[o+3]=255;}
    cx.putImageData(im,0,0);MAPV.img=cv;}
  g.imageSmoothingEnabled=false;g.drawImage(MAPV.img,W/2-R,W/2-R,R*2,R*2);g.strokeStyle='#8ff7ff';g.lineWidth=3;g.beginPath();g.arc(W/2,W/2,R,0,7);g.stroke();
  const proj=(d,edge)=>{const z=d.dot(up);if(z<0&&!(edge&&Z>1))return null;let x=d.dot(rr)*Z,y=d.dot(ff)*Z;const L=Math.hypot(x,y);if(z<0||L>.97){if(!edge)return null;const k=.9/Math.max(L,1e-6);x*=k;y*=k;}return [W/2+x*R,W/2-y*R];};
  (P.decoM||[]).forEach(m=>{const t=m.userData.deco&&m.userData.deco.t,dd=m.userData.dir;if(!dd||!t)return;const p=proj(dd);if(!p)return;if(/tree|pine|palm|sakura/i.test(t)){g.fillStyle='#2f7a3a';g.fillRect(p[0]-3,p[1]-3,6,6);}else if(/rock/i.test(t)){g.fillStyle='#8a8a92';g.fillRect(p[0]-2,p[1]-2,4,4);}});
  const add=(id,ic,n,dir,sz=30)=>{const p=proj(dir,true);if(!p)return;const far=Z>1&&(dir.dot(up)<0||Math.hypot(dir.dot(rr),dir.dot(ff))*Z>.97);if(far)sz*=.7;MAPV.mk.push({id,x:p[0],y:p[1],n,dir});const on=MAPV.sel===id;g.fillStyle=on?'#ffd870':'rgba(255,255,255,.88)';g.beginPath();g.arc(p[0],p[1],sz*.62,0,7);g.fill();g.strokeStyle='#2a2040';g.lineWidth=2;g.stroke();g.font=`${sz}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(ic,p[0],p[1]+2);};
  if(P.labB)add('lab','🏠','실험실 · 집',P.labB.userData.dir);if(P.gate)add('mine','⛏️','광산 입구',P.gate.userData.dir);if(P.ship)add('ship','🚀','우주선',P.ship.userData.dir);
  Object.keys(P.bld||{}).forEach(k=>add('b_'+k,BLD_IC[k]||'🏗',BLD[k].n,P.bld[k].userData.dir));
  (P.vill||[]).forEach(o=>{const sp=o.v.sp&&SPECIES[o.v.sp];add('v_'+o.v.id,sp?sp.ic:'🙂',`${o.v.n}${sp?' · '+sp.n:''}`,o.pos,24);});
  if(P.pipi&&P.pipi.dir)add('pipi','🤖','피피',P.pipi.dir,20);
  if(!MAPV.back){const src=facePhoto(S.look);if(!MAPV.face||MAPV.face.src0!==src){const im=new Image();im.src0=src;im.onload=()=>{if(MAPV.face===im&&$('#mapC'))mapAfter();};im.src=src;MAPV.face=im;}
    const fr=26,fw=P.fwd.clone(),an=Math.atan2(fw.dot(rr),fw.dot(ff));g.save();g.translate(W/2,W/2);
    g.save();g.rotate(an);g.fillStyle='#ff4a6a';g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(0,-fr-16);g.lineTo(11,-fr+2);g.lineTo(-11,-fr+2);g.closePath();g.fill();g.stroke();g.restore();
    g.fillStyle='#bfe2ff';g.beginPath();g.arc(0,0,fr,0,7);g.fill();
    if(MAPV.face.complete&&MAPV.face.naturalWidth){g.save();g.beginPath();g.arc(0,0,fr,0,7);g.clip();g.imageSmoothingEnabled=false;g.drawImage(MAPV.face,-fr*1.15,-fr*1.15,fr*2.3,fr*2.3);g.restore();}
    g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.arc(0,0,fr,0,7);g.stroke();g.strokeStyle='#ff4a6a';g.lineWidth=2;g.beginPath();g.arc(0,0,fr+3,0,7);g.stroke();g.restore();}
  g.fillStyle='#cfe6ff';g.font='20px sans-serif';g.textAlign='left';g.textBaseline='top';g.fillText(`${pName()} · ${Z>1?'내 주변':MAPV.back?'뒤쪽':'앞쪽'}`,12,10);}