/* 한/영 전환. 오른쪽 위 'EN | 한' 단추로 고르고, 고른 언어는 이 브라우저에 기억한다 (기본 EN).
   화면 코드는 지금처럼 한국어로 글자를 만든다. 영어일 때는 이 파일이 화면에 붙는 글자를 지켜보다가
   번역 사전(i18n_en.js의 window.DESK_EN)에서 찾아 바꾼다. 그래서 탭 파일을 거의 고치지 않아도 된다.
   - 사전 찾기 1: 글자 그대로 (앞뒤 공백 무시)
   - 사전 찾기 2: 숫자를 {0}, {1} … 로 바꾼 틀. 영어 쪽에서 {0}을 쓰면 원래 숫자가 들어간다.
                  {0:mon}은 그 숫자를 달 이름(1 → Jan)으로 바꾼다.
   - 사전에 없는 글자는 한국어로 남고, I18N.missing에 모인다 (콘솔에서 I18N.dump()로 확인).
   새 문구를 넣었으면 i18n_en.js에 '한국어': 'English' 한 줄을 더하면 된다. */
(function () {
  'use strict';
  const KEY = 'desk.lang';
  let lang = 'en';
  try { lang = localStorage.getItem(KEY) || 'en'; } catch (e) { /* 저장소를 못 쓰면 기본값 */ }
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ko' || q === 'en') lang = q;
  if (lang !== 'ko') lang = 'en';
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;

  const HANGUL = /[가-힣]/;
  // 숫자, 그리고 F.kdate·F.wd가 영어 화면에서 만드는 달·요일 이름은 사전 틀에서 {0}처럼 자리로 바뀐다
  const NUM = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Sun|Mon|Tue|Wed|Thu|Fri|Sat)\b|[−+-]?\d+(?:,\d{3})*(?:\.\d+)?/g;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let dict = null, tmpl = null, phrases = null, rules = null;
  const missing = new Set();

  function load() {
    if (dict) return;
    dict = new Map(); tmpl = new Map();
    const src = window.DESK_EN || {};
    for (const [k, v] of Object.entries(src)) {
      if (/\{\d/.test(k)) tmpl.set(k, v); else dict.set(k, v);
    }
    rules = window.DESK_EN_RULES || [];
    phrases = (window.DESK_EN_PHRASES || []).slice().sort((a, b) => b[0].length - a[0].length);
  }

  function big(n, unit) {
    const x = Number(String(n).replace(/,/g, '').replace('−', '-')) * unit, a = Math.abs(x), sg = x < 0 ? '−' : '';
    const f = (v) => String(Number(v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 2)));
    if (a >= 1e12) return sg + f(a / 1e12) + 'tn';
    if (a >= 1e9) return sg + f(a / 1e9) + 'bn';
    if (a >= 1e6) return sg + f(a / 1e6) + 'M';
    if (a >= 1e3) return sg + f(a / 1e3) + 'k';
    return sg + f(a);
  }

  /* 한국어 글자 하나를 영어로. 못 찾으면 null */
  const SEP = / · |, | → | — |: /, SEP_SPLIT = /( · |, | → | — |: )/;
  function lookup(core, depth = 0) {
    load();
    if (dict.has(core)) return dict.get(core);
    const nums = [];
    const key = core.replace(NUM, (m) => `{${nums.push(m) - 1}}`);
    if (nums.length && tmpl.has(key)) {
      return tmpl.get(key).replace(/\{(\d+)(?::(\w+))?\}/g, (m, i, f) => {
        const n = nums[Number(i)];
        if (n == null) return m;
        if (f === 'mon') return MON[Number(n) - 1] || n;
        if (f === 'yr') return n + (n.includes('.') ? 'y' : 'Y');   // 10년 → 10Y (만기), 0.25년 → 0.25y (듀레이션)
        if (f === 'man') return big(n, 1e4);                // 100만 → 1M
        if (f === 'eok') return big(n, 1e8);                // 690억 → 69bn
        return n;
      });
    }
    // 문장 규칙: 조건에 따라 낱말이 바뀌는 결론 문장 (i18n_en.js의 DESK_EN_RULES). 조각은 다시 사전에서 찾는다
    for (const [re, fn] of rules) {
      const m = core.match(re);
      if (!m) continue;
      const out = fn(m, (x) => { const y = lookup(String(x).trim(), depth + 1); return y == null ? x : y; });
      if (out && !HANGUL.test(out)) return out;
    }
    // ' · ', ', ', ' → ', ' — ' 로 이어 붙인 글은 조각마다 찾아서 모두 찾으면 다시 잇는다
    if (depth < 2 && SEP.test(core)) {
      const bits = core.split(SEP_SPLIT);
      const out = bits.map((b, i) => (i % 2 || !HANGUL.test(b) ? b : lookup(b.trim(), depth + 1)));
      if (out.every((b) => b != null)) return out.join('');
    }
    // 마지막: 조각 바꾸기 (점수 변화 문장처럼 조합이 많은 글). 한국어가 하나도 안 남을 때만 쓴다
    if (phrases.length) {
      let out = core;
      for (const [ko, en] of phrases) if (out.includes(ko)) out = out.split(ko).join(en);
      if (!HANGUL.test(out)) return out;
    }
    return null;
  }
  function t(s) {
    if (lang !== 'en' || s == null) return s;
    const str = String(s);
    if (!HANGUL.test(str)) return str;
    const core = str.trim();
    const en = lookup(core);
    if (en == null) { missing.add(core); return str; }
    const i = str.indexOf(core);
    return str.slice(0, i) + en + str.slice(i + core.length);
  }

  // ───────── 화면에 붙는 글자를 영어로 ─────────
  const ATTRS = ['title', 'aria-label', 'placeholder'];
  function fixText(n) {
    const v = n.data;
    const par = n.parentNode;
    if (!HANGUL.test(v) || (par && (/^(SCRIPT|STYLE)$/.test(par.nodeName) || (par.closest && par.closest('[data-i18n-skip]'))))) return;
    const out = t(v);
    if (out !== v) n.data = out;
  }
  function fixEl(el) {
    if (el.hasAttribute('data-i18n-skip')) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v && HANGUL.test(v)) { const out = t(v); if (out !== v) el.setAttribute(a, out); }
    }
  }
  function walk(root) {
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1) return;
    fixEl(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) fixText(n); else fixEl(n); }
  }
  if (lang === 'en') {
    const mo = new MutationObserver((recs) => {
      for (const r of recs) {
        if (r.type === 'childList') r.addedNodes.forEach(walk);
        else if (r.type === 'characterData') fixText(r.target);
        else if (r.type === 'attributes') fixEl(r.target);
      }
    });
    mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    // 스크립트보다 먼저 있던 글자 (제목, noscript 등)
    walk(document.documentElement);
  }

  /* 오른쪽 위 단추. 누르면 언어를 바꾸고 다시 불러온다 (화면 상태는 주소와 저장된 필터로 그대로 돌아온다) */
  function toggle() {
    const wrap = document.createElement('span');
    wrap.className = 'langseg';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Language');
    for (const [v, label] of [['en', 'EN'], ['ko', '한']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.setAttribute('aria-pressed', String(lang === v));
      b.setAttribute('lang', v);
      b.title = v === 'en' ? 'English' : '한국어';
      b.dataset.i18nSkip = '';
      b.addEventListener('click', () => {
        if (v === lang) return;
        try { localStorage.setItem(KEY, v); } catch (e) { /* 무시 */ }
        const u = new URL(location.href);
        if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); location.replace(u.toString()); } else location.reload();
      });
      wrap.appendChild(b);
    }
    return wrap;
  }

  window.I18N = {
    get lang() { return lang; },
    en: lang === 'en',
    t, toggle, missing,
    dump() { return [...missing].sort().join('\n'); },
  };
})();
