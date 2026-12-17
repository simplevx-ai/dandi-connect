/* 단디 커넥트 — 쇼핑 커넥트·여행 커넥트·클립을 한곳에서 관리.
 * 자료는 이 폰(브라우저) 안에만 저장된다. 네이버에 자동으로 글을 올리지 않는다(발행은 사람이). */
const APP_VERSION = '0.1.0';
const KEY = 'dandi-connect-v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = (n) => Math.round(Number(n) || 0).toLocaleString('ko-KR') + '원';
const pad = (n) => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const thisMonth = () => today().slice(0, 7);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const MONEY = { shop: '쇼핑 커넥트', travel: '여행 커넥트', clip: '클립', adpost: '애드포스트', mate: '네이버 메이트', etc: '기타' };
const TODO = [['post', '커넥트 글 1편 올리기'], ['clip', '클립 1개 올리기'], ['stat', '브랜드 커넥트에서 어제 실적 보기'], ['idea', '새 상품·여행 1개 찾아 적기']];

/* ---------- 저장 ---------- */
function fix(s) {
  s.v = 1;
  s.items = Array.isArray(s.items) ? s.items : [];
  s.clips = Array.isArray(s.clips) ? s.clips : [];
  s.money = Array.isArray(s.money) ? s.money : [];
  s.todo = s.todo && s.todo.date ? s.todo : { date: '', done: {} };
  s.set = Object.assign({ blog: '', goal: 0, discShop: DC.disc.shop, discTravel: DC.disc.travel }, s.set || {});
  return s;
}
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return fix(s); } catch (e) { /* 깨진 자료는 새로 */ } return fix({}); }
let S = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('⚠️ 저장 공간이 모자라요. 설정에서 백업 후 정리해 주세요'); } };

let tab = 'home';
const ui = { addOpen: false, editId: null, confirm: null, moneyOpen: false, clipItem: '', clipHook: '질문형', clipLen: 30, clipOut: '' };

/* ---------- 도구 ---------- */
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 1900); }
async function copy(text, msg) {
  try { await navigator.clipboard.writeText(text); } catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (x) { /* 무시 */ } ta.remove();
  }
  toast(msg || '복사했어요');
}
function linkOk(u) { try { const x = new URL(String(u).trim()); return x.protocol === 'https:' && /(^|\.)naver\.(me|com)$/i.test(x.hostname); } catch (e) { return false; } }
const disc = (kind) => (kind === 'travel' ? S.set.discTravel : S.set.discShop);
function shortName(it) {
  if (it.short) return it.short;
  const w = String(it.name || '').replace(/[[\]()]/g, ' ').split(/\s+/).filter(Boolean);
  return w.slice(0, 2).join(' ') || '이 상품';
}
function tags(it) {
  const words = String(it.name || '').replace(/[[\]()/|,·+]/g, ' ').split(/\s+/).filter((w) => w.length >= 2 && w.length <= 10);
  const tail = [...DC.baseTags];
  if (it.cat) tail.unshift('#' + String(it.cat).replace(/\s+/g, ''));
  const out = [...new Set(words.map((w) => '#' + w))].filter((w) => !tail.includes(w)).slice(0, 5 - tail.length);
  return [...new Set(out.concat(tail))].slice(0, 5);
}
const perSale = (it) => (+it.price > 0 && +it.rate > 0 ? Math.round(it.price * it.rate / 100) : 0);

/* ---------- 글 틀·클립 대본 ---------- */
function postTemplate(it) {
  const n = shortName(it), L = [disc(it.kind), ''];
  if (it.kind === 'shop') {
    L.push('제목 예시: ' + n + ' 고르는 법 | 확인할 점 3가지', '(제목 안에 같은 낱말을 두 번 쓰지 않기)', '');
    L.push('첫 문단: 이런 고민 있으셨나요? 오늘은 ' + n + ' 고를 때 볼 점을 정리했어요.', '');
    L.push('## 이런 분께 맞아요', '- ', '');
    L.push('## 고를 때 확인할 3가지', '1. ', '2. ', '3. ', '');
    L.push('## ' + n + ' 특징', '(상세페이지에서 확인한 것만. 크기·재질·숫자는 그대로)', '');
    if (it.memo) L.push('## 직접 써 보니', it.memo, '');
    L.push('## 쓸 때 주의할 점', '- ', '');
    L.push('▶ 상품 보러 가기: ' + it.link, '');
  } else {
    L.push('제목 예시: ' + n + ' 다녀온 코스와 준비물 정리', '(제목 안에 같은 낱말을 두 번 쓰지 않기)', '');
    L.push('첫 문단: 언제·누구와·어디를 다녀왔는지 한두 줄로.', '');
    L.push('## 다녀온 날·코스', it.memo || '(다녀온 날짜·장소를 적어 주세요)', '');
    L.push('## 좋았던 점 / 아쉬운 점', '- 좋았던 점: ', '- 아쉬운 점: ', '');
    L.push('## 이런 분께 맞아요', '- ', '');
    L.push('## 가기 전 준비할 것', '- ', '');
    L.push('▶ 여행 상품 보러 가기: ' + it.link, '');
  }
  L.push('## 자주 묻는 질문', 'Q. ', 'A. ', 'Q. ', 'A. ');
  return L.join('\n');
}
function writerBlock(it) { // 집 PC '단디 네이버 글'의 🛒 쇼핑 커넥트 칸에 옮겨 넣을 내용
  return ['쇼핑 커넥트 링크: ' + it.link, '상품 이름: ' + it.name, '직접 써 본 메모: ' + (it.memo || '(없음)')].join('\n');
}
function clipScript(it, hookKey, len) {
  const n = shortName(it), hook = (DC.hooks[it.kind][hookKey] || '').replace('{n}', n), shop = it.kind === 'shop';
  const cuts = DC.scenes[len] || DC.scenes[30], sec = Math.round(len / cuts.length * 10) / 10;
  const L = ['🎬 ' + n + ' — ' + len + '초 클립 (컷 ' + cuts.length + '개, 컷마다 약 ' + sec + '초)', '', '첫 화면 큰 글씨: "' + hook + '"', ''];
  cuts.forEach((d, i) => L.push('컷 ' + (i + 1) + '. ' + d));
  L.push('', '설명(2~4줄):', '광고', hook, shop ? '자세한 건 아래 상품 태그에서 확인하세요.' : '예약 정보는 아래 태그에서 확인하세요.');
  L.push('', '해시태그(5개): ' + tags(it).join(' '));
  L.push('', '정보 태그: ' + (shop ? '쇼핑 커넥트 → 이 상품 1개만' : '이 여행 상품 1개만'));
  L.push('고정 댓글(클립 크리에이터 앱에서 픽): ' + disc(it.kind));
  return L.join('\n');
}

/* ---------- 화면: 오늘 ---------- */
function moneyForm() {
  return `<div class="item"><div class="grid2">
      <div><label class="f">달</label><input type="month" id="m-month" value="${thisMonth()}"></div>
      <div><label class="f">어디서</label><select id="m-kind">${Object.entries(MONEY).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
    </div>
    <label class="f">금액(원)</label><input type="number" id="m-amt" inputmode="numeric" placeholder="예: 12300">
    <label class="f">메모(선택)</label><input type="text" id="m-memo" placeholder="예: 정산 예정 금액">
    <div class="hint">브랜드 커넥트·애드포스트 화면에 나온 금액을 옮겨 적어요(자동으로 가져오지 않아요).</div>
    <div class="btns"><button class="btn primary" data-act="money-save">저장</button><button class="btn" data-act="money-close">닫기</button></div></div>`;
}
function viewHome() {
  if (S.todo.date !== today()) { S.todo = { date: today(), done: {} }; save(); }
  const m = thisMonth(), rows = S.money.filter((x) => x.month === m);
  const sum = (k) => rows.filter((x) => x.kind === k).reduce((a, x) => a + (+x.amount || 0), 0);
  const total = rows.reduce((a, x) => a + (+x.amount || 0), 0);
  const goal = +S.set.goal || 0, pct = goal ? Math.min(100, Math.round(total / goal * 100)) : 0;
  const shop = S.items.filter((x) => x.kind === 'shop'), trav = S.items.filter((x) => x.kind === 'travel');
  const notPosted = (a) => a.filter((x) => !x.posted).length;
  const clipsWait = S.clips.filter((c) => c.status !== 'up').length;
  return `
  <div class="card">
    <div class="row between"><h2>📊 ${m.slice(0, 4)}년 ${+m.slice(5)}월 수익</h2><button class="btn sm" data-act="money-open">+ 적기</button></div>
    <div class="total">${won(total)}</div>
    ${goal ? `<div class="small muted">목표 ${won(goal)} · ${pct}%</div><div class="bar"><i style="width:${pct}%"></i></div>` : '<div class="small muted">설정에서 이번 달 목표를 넣으면 진행 막대가 보여요.</div>'}
    <div class="money mt">${Object.keys(MONEY).map((k) => `<div>${MONEY[k]}<b>${won(sum(k))}</b></div>`).join('')}</div>
    ${ui.moneyOpen ? moneyForm() : ''}
    ${rows.length ? `<table class="t"><tr><th>어디서</th><th>메모</th><th class="r">금액</th><th></th></tr>${rows.map((x) => `<tr><td><span class="badge b-${x.kind}">${MONEY[x.kind] || x.kind}</span></td><td class="small">${esc(x.memo)}</td><td class="r">${won(x.amount)}</td><td class="r"><button class="btn ghost sm" data-act="money-del" data-id="${x.id}">${ui.confirm === x.id ? '정말?' : '×'}</button></td></tr>`).join('')}</table>` : ''}
  </div>
  <div class="card todo"><h2>✅ 오늘 할 일</h2>
    ${TODO.map(([k, t]) => `<label><input type="checkbox" data-todo="${k}" ${S.todo.done[k] ? 'checked' : ''}>${t}</label>`).join('')}
  </div>
  <div class="card"><h2>📌 지금 상황</h2>
    <div class="money">
      <div>🛒 쇼핑 상품<b>${shop.length}개</b>글 안 씀 ${notPosted(shop)}</div>
      <div>✈️ 여행 상품<b>${trav.length}개</b>글 안 씀 ${notPosted(trav)}</div>
      <div>🎬 클립<b>${S.clips.length}개</b>안 올림 ${clipsWait}</div>
    </div>
    <div class="small mt">📅 ${new Date().getMonth() + 1}월 잘 팔리는 때: <b>${DC.seasons[new Date().getMonth() + 1]}</b></div>
    <div class="btns"><button class="btn sm" data-go="shop">🛒 쇼핑으로</button><button class="btn sm" data-go="travel">✈️ 여행으로</button><button class="btn sm" data-go="clip">🎬 클립으로</button></div>
  </div>
  <div class="card"><h2>⚠️ 글·클립 올리기 전 확인</h2><ol class="rules">${DC.rules.map((r) => `<li>${r}</li>`).join('')}</ol></div>`;
}

/* ---------- 화면: 쇼핑·여행 ---------- */
function seasonCard() {
  const m = new Date().getMonth() + 1, n = (m % 12) + 1;
  return `<div class="card"><h2>📅 잘 팔리는 때</h2>
    <div><span class="badge b-shop">이번 달 ${m}월</span> ${DC.seasons[m]}</div>
    <div class="mt"><span class="badge b-wait">다음 달 ${n}월</span> ${DC.seasons[n]} <span class="small muted">— 미리 글 써 두기</span></div>
    <div class="hint">상품 고를 때 검색어는 "누구에게 + 가격대" 꼴로: 예) 남자친구 크리스마스 선물 10만 원대</div></div>`;
}
function itemForm(kind, it) {
  const K = DC.kinds[kind], v = it || {};
  return `<div class="card"><h2>${it ? '✏️ 고치기' : '➕ ' + K.what + ' 추가'}</h2>
    <label class="f">${K.what} 이름</label><input type="text" id="i-name" value="${esc(v.name)}" placeholder="${kind === 'shop' ? '예: 멜킨 필라테스 논슬립 양말' : '예: 제주 동쪽 하루 버스 투어'}">
    <label class="f">${K.label} 링크</label><input type="url" id="i-link" value="${esc(v.link)}" placeholder="https://naver.me/…">
    <div class="hint">브랜드 커넥트에서 받은 내 링크(https://naver.me/… 같은 네이버 주소).</div>
    <div class="grid2">
      <div><label class="f">수수료율(%)</label><input type="number" id="i-rate" inputmode="decimal" value="${esc(v.rate)}" placeholder="예: 12"></div>
      <div><label class="f">가격(원, 계산용)</label><input type="number" id="i-price" inputmode="numeric" value="${esc(v.price)}" placeholder="글에는 안 씀"></div>
    </div>
    <div class="grid2">
      <div><label class="f">클릭 수(선택)</label><input type="number" id="i-clicks" inputmode="numeric" value="${esc(v.clicks)}" placeholder="브랜드 커넥트 통계"></div>
      <div><label class="f">${kind === 'shop' ? '판매' : '예약'} 수(선택)</label><input type="number" id="i-sales" inputmode="numeric" value="${esc(v.sales)}" placeholder="0"></div>
    </div>
    <div class="grid2">
      <div><label class="f">짧은 이름(선택)</label><input type="text" id="i-short" value="${esc(v.short)}" placeholder="예: 논슬립 양말"></div>
      <div><label class="f">분류(선택)</label><input type="text" id="i-cat" value="${esc(v.cat)}" placeholder="예: 운동용품"></div>
    </div>
    <label class="f">${K.memoLabel}</label><textarea id="i-memo" placeholder="${kind === 'shop' ? '예: 2주 써 봄. 매트에서 안 미끄러짐. 세탁 3번 뒤에도 실리콘 그대로' : '예: 2026-11-02 아내와 다녀옴. 성산일출봉 → 섭지코지. 버스 대기 길었음'}">${esc(v.memo)}</textarea>
    <div class="hint">${K.memoHint}</div>
    <div class="btns"><button class="btn primary" data-act="item-save" data-kind="${kind}">저장</button><button class="btn" data-act="item-cancel">취소</button></div>
  </div>`;
}
function itemCard(it) {
  const ps = perSale(it), clips = S.clips.filter((c) => c.itemId === it.id).length;
  return `<div class="item">
    <div class="name">${esc(it.name)}</div>
    <div class="row wrap mt" style="gap:6px">
      ${it.rate ? `<span class="badge b-${it.kind}">수수료 ${esc(it.rate)}%</span>` : ''}
      ${ps ? `<span class="badge">1건 약 ${won(ps)}</span>` : ''}
      <span class="badge ${it.posted ? 'b-done' : 'b-wait'}">${it.posted ? '글 올림 ' + esc(it.posted.slice(5)) : '글 아직'}</span>
      <span class="badge ${clips ? 'b-clip' : 'b-wait'}">클립 ${clips}개</span>
      ${it.memo ? '<span class="badge b-done">경험 메모 있음</span>' : '<span class="badge b-wait">경험 메모 없음</span>'}
      ${it.clicks ? `<span class="badge">클릭 ${it.clicks} · ${it.kind === 'shop' ? '판매' : '예약'} ${it.sales || 0}</span>` : ''}
      ${it.clicks >= 50 && !it.sales ? '<span class="badge b-shop">⚠️ 클릭 많고 판매 0 — 상품·글 점검</span>' : ''}
    </div>
    <div class="meta">${esc(it.link)}</div>
    <div class="btns">
      <button class="btn sm" data-act="post" data-id="${it.id}">📋 글 틀 복사</button>
      <button class="btn sm" data-act="link" data-id="${it.id}">🔗 링크만 복사</button>
      <button class="btn sm" data-act="to-clip" data-id="${it.id}">🎬 클립 대본</button>
      ${it.kind === 'shop' ? `<button class="btn sm" data-act="writer" data-id="${it.id}">🖥 단디 네이버 글용</button>` : ''}
      <button class="btn sm" data-act="posted" data-id="${it.id}">${it.posted ? '↩️ 글 안 올림으로' : '✅ 글 올림 표시'}</button>
      <button class="btn sm" data-act="edit" data-id="${it.id}">✏️</button>
      <button class="btn sm danger" data-act="item-del" data-id="${it.id}">${ui.confirm === it.id ? '한 번 더 누르면 삭제' : '🗑'}</button>
    </div>
  </div>`;
}
function viewList(kind) {
  const K = DC.kinds[kind], list = S.items.filter((x) => x.kind === kind);
  const editing = ui.editId ? S.items.find((x) => x.id === ui.editId && x.kind === kind) : null;
  return `${ui.addOpen || editing ? itemForm(kind, editing) : `<button class="btn mint block" data-act="add" style="margin-bottom:12px">➕ ${K.what} 추가</button>`}
  <div class="card"><h2>${K.icon} ${K.label} ${K.what} ${list.length}개</h2>
    ${list.length ? list.slice().reverse().map(itemCard).join('') : `<div class="empty">아직 없어요.<br>브랜드 커넥트에서 링크를 받은 ${K.what}을(를) 추가해 보세요.</div>`}
  </div>
  ${kind === 'shop' ? seasonCard() : `<div class="card"><h2>✈️ 여행 글 요령</h2><ul class="rules">${DC.travelTips.map((t) => `<li>${t}</li>`).join('')}</ul><div class="hint">여행 대가성 문구는 크리에이터 영상에 나온 문구예요. 공식 안내와 다르면 설정에서 고쳐 주세요(확인 필요).</div></div>`}`;
}

/* ---------- 화면: 클립 ---------- */
function viewClip() {
  const items = S.items;
  if (ui.clipItem && !items.some((x) => x.id === ui.clipItem)) ui.clipItem = '';
  const it = items.find((x) => x.id === ui.clipItem);
  const hookKeys = Object.keys(DC.hooks[it ? it.kind : 'shop']);
  const opt = (kind) => items.filter((x) => x.kind === kind).map((x) => `<option value="${x.id}" ${x.id === ui.clipItem ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
  const st = { script: '대본', shot: '촬영함', up: '올림' };
  return `
  <div class="card"><h2>🎬 클립 대본 만들기</h2>
    ${items.length ? `<label class="f">어떤 상품?</label>
    <select id="c-item"><option value="">— 고르기 —</option><optgroup label="🛒 쇼핑">${opt('shop')}</optgroup><optgroup label="✈️ 여행">${opt('travel')}</optgroup></select>
    <label class="f">첫 화면 문구</label><div class="seg">${hookKeys.map((k) => `<button data-hook="${k}" class="${ui.clipHook === k ? 'on' : ''}">${k}</button>`).join('')}</div>
    <label class="f">길이</label><div class="seg">${[20, 30, 60].map((n) => `<button data-len="${n}" class="${ui.clipLen === n ? 'on' : ''}">${n}초</button>`).join('')}</div>
    <div class="btns"><button class="btn primary" data-act="clip-make" ${it ? '' : 'disabled'}>대본 만들기</button></div>
    ${ui.clipOut ? `<pre class="out">${esc(ui.clipOut)}</pre><div class="btns"><button class="btn sm" data-act="clip-copy">📋 대본 복사</button><button class="btn sm mint" data-act="clip-save">💾 내 클립에 저장</button></div>` : ''}`
    : '<div class="empty">먼저 🛒 쇼핑이나 ✈️ 여행 탭에서 상품을 추가해 주세요.</div>'}
  </div>
  <div class="card"><h2>📷 클립 올리기 전 확인</h2><ul class="rules">${DC.clipChecks.map((c) => `<li>${c}</li>`).join('')}</ul></div>
  <div class="card"><h2>📋 내 클립 ${S.clips.length}개</h2>
    ${S.clips.length ? S.clips.slice().reverse().map((c) => `<div class="item">
      <div class="row between"><div class="name grow">${esc(c.title)}</div><span class="badge ${c.status === 'up' ? 'b-done' : 'b-clip'}">${st[c.status] || '대본'}</span></div>
      <div class="meta">만든 날 ${esc(c.date)}${c.status === 'up' && c.views ? ' · 조회 ' + Number(c.views).toLocaleString('ko-KR') : ''}</div>
      <div class="seg mt">${Object.entries(st).map(([k, v]) => `<button data-cst="${k}" data-id="${c.id}" class="${c.status === k ? 'on' : ''}">${v}</button>`).join('')}</div>
      ${c.status === 'up' ? `<label class="row small mt"><input type="checkbox" data-pin="${c.id}" ${c.pinned ? 'checked' : ''}>공정위 문구 고정 댓글 달았어요</label>` : ''}
      ${c.status === 'up' ? `<label class="f">조회수(1~2주 뒤 다시 보기)</label><input type="number" inputmode="numeric" data-views="${c.id}" value="${esc(c.views)}" placeholder="클립 화면의 조회수">` : ''}
      <details class="mt"><summary class="small">대본 보기</summary><pre class="out">${esc(c.script)}</pre></details>
      <div class="btns"><button class="btn sm" data-act="clip-copy2" data-id="${c.id}">📋 복사</button><button class="btn sm danger" data-act="clip-del" data-id="${c.id}">${ui.confirm === c.id ? '한 번 더 누르면 삭제' : '🗑'}</button></div>
    </div>`).join('') : '<div class="empty">저장한 클립 대본이 없어요.</div>'}
  </div>`;
}

/* ---------- 화면: 설정 ---------- */
function viewSet() {
  return `
  <div class="card"><h2>⚙️ 기본</h2>
    <label class="f">쇼핑 커넥트 블로그 이름</label><input type="text" id="s-blog" value="${esc(S.set.blog)}" placeholder="예: 내 쇼핑 블로그">
    <label class="f">이번 달 목표 수익(원)</label><input type="number" id="s-goal" inputmode="numeric" value="${esc(S.set.goal || '')}" placeholder="예: 100000">
  </div>
  <div class="card"><h2>📝 대가성 문구</h2>
    <label class="f">🛒 쇼핑 커넥트</label><textarea id="s-discShop">${esc(S.set.discShop)}</textarea>
    <div class="hint">네이버 브랜드 커넥트 공식 안내 문구. 바꾸면 불이익이 있을 수 있어요.</div>
    <label class="f">✈️ 여행 커넥트</label><textarea id="s-discTravel">${esc(S.set.discTravel)}</textarea>
    <div class="hint">크리에이터 영상에 나온 문구예요(공식 문구 확인 필요).</div>
    <div class="btns"><button class="btn primary" data-act="set-save">저장</button><button class="btn" data-act="disc-reset">공식 문구로 되돌리기</button></div>
  </div>
  <div class="card"><h2>💾 백업</h2>
    <div class="small muted">자료는 이 폰(브라우저)에만 저장돼요. 폰을 바꾸거나 앱을 지우기 전에 백업 파일을 받아 두세요.</div>
    <div class="btns"><button class="btn" data-act="export">⬇️ 백업 파일 받기</button><label class="btn" style="display:inline-block">⬆️ 백업 불러오기<input type="file" id="s-import" accept="application/json,.json" hidden></label></div>
    <div class="btns"><button class="btn danger" data-act="wipe">${ui.confirm === 'wipe' ? '한 번 더 누르면 모두 지움' : '🗑 모든 자료 지우기'}</button></div>
  </div>
  <div class="card"><h2>ℹ️ 앱 정보</h2>
    <div class="small">단디 커넥트 v${APP_VERSION} · 무료 · 만든이 단디</div>
    <div class="small muted mt">네이버에 자동으로 글을 올리지 않아요. 글 틀·대본을 복사해서 사장님이 직접 올려요.</div>
    ${window.updButton ? updButton(APP_VERSION) : ''}
  </div>`;
}

/* ---------- 그리기 ---------- */
function render() {
  document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  const v = $('#view');
  v.innerHTML = tab === 'home' ? viewHome() : tab === 'shop' ? viewList('shop') : tab === 'travel' ? viewList('travel') : tab === 'clip' ? viewClip() : viewSet();
}
function go(t) { tab = t; ui.addOpen = false; ui.editId = null; ui.confirm = null; ui.moneyOpen = false; render(); window.scrollTo(0, 0); }
const val = (id) => { const e = document.getElementById(id); return e ? String(e.value).trim() : ''; };
const find = (id) => S.items.find((x) => x.id === id);

/* ---------- 누르기 ---------- */
document.addEventListener('click', (e) => {
  const tb = e.target.closest('.tabbar button'); if (tb) return go(tb.dataset.tab);
  const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
  const hk = e.target.closest('[data-hook]'); if (hk) { ui.clipHook = hk.dataset.hook; return render(); }
  const ln = e.target.closest('[data-len]'); if (ln) { ui.clipLen = +ln.dataset.len; return render(); }
  const cs = e.target.closest('[data-cst]');
  if (cs) { const c = S.clips.find((x) => x.id === cs.dataset.id); if (c) { c.status = cs.dataset.cst; save(); render(); } return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, id = b.dataset.id;
  if (ui.confirm && !['item-del', 'clip-del', 'money-del', 'wipe'].includes(act)) ui.confirm = null;
  const it = id ? find(id) : null;
  switch (act) {
    case 'add': ui.addOpen = true; ui.editId = null; return render();
    case 'edit': ui.editId = id; ui.addOpen = false; render(); return window.scrollTo(0, 0);
    case 'item-cancel': ui.addOpen = false; ui.editId = null; return render();
    case 'item-save': {
      const kind = b.dataset.kind, name = val('i-name'), link = val('i-link');
      if (!name) return toast('이름을 넣어 주세요');
      if (!linkOk(link)) return toast('네이버 주소(https://naver.me/…)인 링크를 넣어 주세요');
      const rate = parseFloat(val('i-rate')) || 0, price = parseInt(val('i-price'), 10) || 0;
      const data = { name, link, rate, price, clicks: parseInt(val('i-clicks'), 10) || 0, sales: parseInt(val('i-sales'), 10) || 0, short: val('i-short'), cat: val('i-cat'), memo: val('i-memo') };
      if (ui.editId) Object.assign(find(ui.editId) || {}, data);
      else S.items.push(Object.assign({ id: uid(), kind, created: today(), posted: '' }, data));
      save(); ui.addOpen = false; ui.editId = null; render(); return toast('저장했어요');
    }
    case 'item-del':
      if (ui.confirm !== id) { ui.confirm = id; return render(); }
      S.items = S.items.filter((x) => x.id !== id); S.clips = S.clips.filter((c) => c.itemId !== id);
      ui.confirm = null; save(); render(); return toast('지웠어요');
    case 'post': if (it) { if (it.kind === 'travel' && !it.memo) toast('다녀온 경험 메모가 없어요 — 직접 다녀온 여행만 쓰는 걸 권해요'); copy(postTemplate(it), '글 틀을 복사했어요 — 맨 위 대가성 문구는 지우지 마세요'); } return;
    case 'link': if (it) copy(it.link, '링크만 복사했어요 — 글에 따로 붙이면 상품 카드가 생겨요'); return;
    case 'writer': if (it) copy(writerBlock(it), '단디 네이버 글(집 PC) 쇼핑 칸에 붙여 넣으세요'); return;
    case 'posted': if (it) { it.posted = it.posted ? '' : today(); save(); render(); } return;
    case 'to-clip': ui.clipItem = id; ui.clipOut = ''; ui.clipHook = Object.keys(DC.hooks[it ? it.kind : 'shop'])[0]; return go('clip');
    case 'clip-make': { const ci = find(ui.clipItem); if (ci) { ui.clipOut = clipScript(ci, ui.clipHook, ui.clipLen); render(); } return; }
    case 'clip-copy': return copy(ui.clipOut, '대본을 복사했어요');
    case 'clip-save': {
      const ci = find(ui.clipItem); if (!ci || !ui.clipOut) return;
      S.clips.push({ id: uid(), itemId: ci.id, title: shortName(ci) + ' · ' + ui.clipLen + '초 · ' + ui.clipHook, script: ui.clipOut, status: 'script', date: today(), views: '' });
      save(); ui.clipOut = ''; render(); return toast('내 클립에 저장했어요');
    }
    case 'clip-copy2': { const c = S.clips.find((x) => x.id === id); if (c) copy(c.script, '대본을 복사했어요'); return; }
    case 'clip-del':
      if (ui.confirm !== id) { ui.confirm = id; return render(); }
      S.clips = S.clips.filter((x) => x.id !== id); ui.confirm = null; save(); render(); return toast('지웠어요');
    case 'money-open': ui.moneyOpen = true; return render();
    case 'money-close': ui.moneyOpen = false; return render();
    case 'money-save': {
      const amount = parseInt(val('m-amt'), 10), month = val('m-month') || thisMonth();
      if (!(amount > 0)) return toast('금액을 넣어 주세요');
      S.money.push({ id: uid(), month, kind: val('m-kind') || 'etc', amount, memo: val('m-memo') });
      save(); ui.moneyOpen = false; render(); return toast(month === thisMonth() ? '적었어요' : month + ' 달에 적었어요');
    }
    case 'money-del':
      if (ui.confirm !== id) { ui.confirm = id; return render(); }
      S.money = S.money.filter((x) => x.id !== id); ui.confirm = null; save(); return render();
    case 'set-save':
      S.set.blog = val('s-blog'); S.set.goal = parseInt(val('s-goal'), 10) || 0;
      S.set.discShop = val('s-discShop') || DC.disc.shop; S.set.discTravel = val('s-discTravel') || DC.disc.travel;
      if (S.set.discShop !== DC.disc.shop) toast('⚠️ 쇼핑 문구가 공식 문구와 달라요 — 그대로 쓰는 걸 권해요'); else toast('저장했어요');
      save(); return render();
    case 'disc-reset': S.set.discShop = DC.disc.shop; S.set.discTravel = DC.disc.travel; save(); render(); return toast('공식 문구로 되돌렸어요');
    case 'export': {
      const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'dandi-connect-backup-' + today() + '.json';
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); return toast('백업 파일을 받았어요');
    }
    case 'wipe':
      if (ui.confirm !== 'wipe') { ui.confirm = 'wipe'; return render(); }
      S = fix({}); ui.confirm = null; save(); render(); return toast('모두 지웠어요');
    default: return undefined;
  }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.matches('[data-todo]')) { S.todo.done[t.dataset.todo] = t.checked; save(); return; }
  if (t.id === 'c-item') { ui.clipItem = t.value; ui.clipOut = ''; const ci = find(t.value); const keys = Object.keys(DC.hooks[ci ? ci.kind : 'shop']); if (!keys.includes(ui.clipHook)) ui.clipHook = keys[0]; return render(); }
  if (t.matches('[data-pin]')) { const c = S.clips.find((x) => x.id === t.dataset.pin); if (c) { c.pinned = t.checked; save(); } return; }
  if (t.matches('[data-views]')) { const c = S.clips.find((x) => x.id === t.dataset.views); if (c) { c.views = parseInt(t.value, 10) || ''; save(); } return; }
  if (t.id === 's-import' && t.files && t.files[0]) {
    const r = new FileReader();
    r.onload = () => {
      try { const d = JSON.parse(r.result); if (!d || d.v !== 1 || !Array.isArray(d.items)) throw new Error('형식이 달라요'); S = fix(d); save(); render(); toast('백업을 불러왔어요'); }
      catch (err) { toast('⚠️ 불러오지 못했어요: ' + err.message); }
    };
    r.readAsText(t.files[0]);
  }
});

render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
