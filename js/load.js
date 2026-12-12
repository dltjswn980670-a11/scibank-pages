/* 테라포밍 플래닛 게임 코드 불러오기
 * 게임 코드는 원래 한 덩어리 모듈이라, 조각 파일을 순서대로 받아서 그대로 이어 붙인 뒤 한 모듈로 실행해요.
 * 그래서 나누기 전과 똑같이 돌아가요 (저장 키 dot-planet-v1 그대로).
 * 조각을 고칠 땐 순서를 바꾸지 마세요. 새 조각을 넣으면 아래 목록에 이름을 더해요.
 * 주의: 브라우저 보안 때문에 파일을 더블클릭(file://)으로 열면 안 돌아요. 서버(또는 live-server.ps1)로 열어요.
 */
const PARTS = [
  '01-core.js',   // 저장·데이터·렌더(뒤처리)·모형·얼굴
  '02-world.js',   // 장면 공통·시간/날씨·행성 땅·꾸미기·채광/벌목·줍기
  '03-mine-build.js',   // 광산·작업대·창고·실험실·방·조합/합성
  '04-hunt-residents.js',   // 사냥터(탐험)·주민 종족·캐릭터·우주선 탐험·조작·계정·설정
  '05-story-core.js',   // 첫 화면·온보딩·우주선 수리·이야기·엔딩·아르케 내핵
  '06-map-fun-net.js',   // 지도·강화소·주민·퀴즈·불꽃놀이·사진·출석·친구·이륙/착륙·상점
];
const VER = '20261212a';           // 고친 뒤 이 값을 바꾸면 캐시된 옛 조각을 다시 받아요
const base = new URL('./game/', import.meta.url);
try {
  const txt = await Promise.all(PARTS.map(async f => {
    const r = await fetch(new URL(f + '?v=' + VER, base));
    if (!r.ok) throw new Error(f + ' (' + r.status + ')');
    return r.text();
  }));
  const src = txt.join('\n') + '\n//# sourceURL=dot-planet-game.js';
  await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
} catch (e) {
  console.error('[dot-planet] 게임 코드를 못 불러왔어요', e);
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:#070a1c;color:#fff;font:15px sans-serif;text-align:center;padding:20px';
  d.innerHTML = '게임 파일을 불러오지 못했어요.<br><small>' + (location.protocol === 'file:' ? '파일을 직접 열면 안 돼요. 서버(또는 live-server)로 열어 주세요.' : String(e.message || e)) + '</small>';
  document.body.appendChild(d);
}
