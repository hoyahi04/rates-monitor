/* 2. 매크로·정책 — 왜 움직였나: 지표 일정·서프라이즈, 월별 지표 표, 정책금리 경로, 중앙은행 트래커, 인플레이션 */
(function () {
  'use strict';
  const { h, F, ok } = UI;

  window.DeskViews.macro = function (ctx) {
    const D = ctx.D, M = D.macro, P = M.policy, asof = D.meta.asof;
    const kv = (items, two) => h('dl', { cls: 'kv' + (two ? ' two' : '') }, items.map(([k, v, u]) => h('div', null, h('dt', null, k), h('dd', null, v, u ? h('small', null, u) : null))));
    // <?> 단추: 화면에는 제목·지표 이름만 두고, 설명은 단추 안에 둔다.
    // 누르면 열리고, 마우스가 단추·창 밖으로 나가면 닫힌다 (이 화면 전용 동작이라 ui.js는 건드리지 않는다)
    const help = (title, body, align) => {
      const w = UI.help(title, body, align), btn = w.querySelector('.help'), pop = w.querySelector('.help-pop');
      let t = null;
      // 좁은 화면에서 창이 화면 밖으로 나가면 반대쪽으로 연다
      btn.addEventListener('click', () => requestAnimationFrame(() => {
        if (pop.hidden) return;
        pop.classList.toggle('l', align === 'left');
        const r = pop.getBoundingClientRect();
        if (r.left < 8) pop.classList.add('l');
        else if (r.right > window.innerWidth - 8) pop.classList.remove('l');
      }));
      w.addEventListener('mouseleave', () => { t = setTimeout(() => { if (!pop.hidden) btn.click(); }, 250); });
      w.addEventListener('mouseenter', () => clearTimeout(t));
      return w;
    };
    // 잠정 점수(score.live)와 적용 중 공식 점수(score.official)를 화면에서 구분해 쓴다
    const OF = D.score && D.score.official;
    const monKo = (ym) => (ym ? `${Number(ym.slice(5, 7))}월` : '–');
    // 카드 안 소제목 (+ 옆에 <?> 단추)
    const lab = (t, hp, style) => h('p', { cls: 'note', style: 'margin:12px 0 4px;color:var(--ink);font-weight:600;display:flex;align-items:center;gap:6px;' + (style || '') }, t, hp || null);
    // 카드 제목 옆 작은 글씨(cap)는 화면에서 빼고 <?> 단추 맨 위 '개요'로 옮긴다. 단추가 없는 카드는 새로 단다
    const card = (o) => {
      if (o.cap) {
        const tools = [].concat(o.tools || []), hw = tools.find((t) => t && t.querySelector && t.querySelector('.help-pop'));
        if (hw) hw.querySelector('.ht').after(h('div', { cls: 'hs' }, h('em', null, '개요'), h('p', null, o.cap)));
        else tools.push(help(o.title, [['개요', o.cap]]));
        o = Object.assign({}, o, { cap: null, tools });
      }
      return UI.card(o);
    };

    // 사실 요약 (두 번째 소제목)
    const m0 = (P.meetings || [])[0];
    let lead = '정책금리 경로 자료가 없습니다';
    if (m0) {
      const mv = m0.move, word = Math.abs(mv) < 5 ? '동결' : mv > 0 ? '인상' : '인하';
      const prob = Math.min(100, Math.abs(mv) / 25 * 100);
      const peakTxt = P.peak ? `, 내재 금리의 ${P.peak > P.upper ? '정점' : '저점'}은 ${P.peak_month.slice(0, 4)}년 ${Number(P.peak_month.slice(5))}월 ${F.n(P.peak, 2)}%입니다` : '입니다';
      const how = prob >= 92 ? `25bp ${word}을 거의 다 가격했고` : `${F.bp(mv)}를 가격했고 (25bp ${word} 확률 약 ${prob.toFixed(0)}%)`;
      lead = word === '동결' ? `선물 시장은 ${F.kdate(m0.date)} FOMC를 동결로 보고 있고${peakTxt}`
        : `선물 시장은 ${F.kdate(m0.date)} FOMC의 ${how}${peakTxt}`;
    }

    // ── 지표 일정·서프라이즈 ──
    const val = (r, v) => (ok(v) ? F.n(v, r.digits) : '–');
    const relCard = card({ id: 'releases', span: 'c12', title: '지표 일정·서프라이즈', cap: '신호에 쓰는 지표의 최근 발표', flush: true,
      tools: [help('지표 일정·서프라이즈 읽는 법', [
        ['무엇', '팀 신호에 쓰는 지표의 가장 최근 발표값과 다음 발표일입니다.'],
        ['서프라이즈 색', '금리 방향 기준입니다. 빨강은 금리가 오르는 쪽(강한 고용, 높은 물가), 파랑은 내리는 쪽입니다.'],
        ['예상 (대용치)', '시장 컨센서스가 아니라 직전 추세로 만든 대용치입니다. 그래서 실제 시장이 느낀 서프라이즈와 다를 수 있습니다.'],
        ['당일 2년·10년', '발표 당일 국채 금리 변화(bp)입니다.']])],
      body: UI.table([
        { label: '지표', align: 'l', get: (r) => r.label, fmt: (v, r) => (r.ko ? [r.ko, h('span', { cls: 'sub2' }, v)] : v) },
        { label: '기준', align: 'l', get: (r) => r.ref, fmt: (v) => v || '–' },
        { label: '발표일', get: (r) => r.release, fmt: (v) => F.md(v) },
        { label: '실제', get: (r) => r.actual, fmt: (v, r) => [val(r, v), ' ', h('span', { cls: 'mute' }, r.unit)] },
        { label: '직전', get: (r) => r.prev, fmt: (v, r) => val(r, v) },
        { label: M.exp_is_proxy ? '예상 (대용치)' : '예상', title: '컨센서스가 아니라 직전 추세로 만든 대용치입니다', get: (r) => r.exp, fmt: (v, r) => val(r, v) },
        { label: '서프라이즈', get: (r) => r.sur, fmt: (v, r) => (ok(v) ? F.s(v, r.digits) : '–'), heat: (v, r) => (ok(v) ? UI.heat(v * r.dir, r.key === 'nfp' ? 120 : 0.15) : '') },
        { label: '당일 2년', get: (r) => r.d2, fmt: (v) => F.bp(v), heat: (v) => UI.heat(v, 15) },
        { label: '당일 10년', get: (r) => r.d10, fmt: (v) => F.bp(v), heat: (v) => UI.heat(v, 15) },
        { label: '다음 발표', get: (r) => r.next, fmt: (v) => (v ? `${F.md(v)} (D−${Math.max(0, F.days(asof, v))})` : '–') },
        { label: '참고', align: 'l', get: (r) => r.note || '' }],
        { rows: M.releases, dense: true }) });

    const surChart = (key, name, unit, max) => {
      const ev = M.hist[key] || [];
      return card({ span: 'c6', title: `${name} 서프라이즈 · 10년 금리 반응`, cap: `최근 ${ev.length}번 · ${unit}`,
        tools: [help(`${name} 서프라이즈 읽는 법`, [
          ['위 막대', `발표값 − 예상(대용치), 단위 ${unit}. 예상은 컨센서스가 아니라 직전 추세로 만든 값입니다.`],
          ['아래 막대', '발표 당일 10년 금리 변화(bp)입니다.'],
          ['보는 법', '위아래 막대가 같은 쪽이면 시장이 이 지표의 서프라이즈에 반응한 달입니다. 오른쪽 위 "표" 단추로 값을 볼 수 있습니다.']])],
        body: [UI.bars({ cats: ev.map((e) => F.ym(e.ref + '-01')), sign: true, h: 150, unit: ' ' + unit, tipFmt: (v) => F.s(v, key === 'nfp' ? 0 : 1), aria: name + ' 서프라이즈',
                 series: [{ name: '서프라이즈', color: 'var(--s1)', values: ev.map((e) => e.sur) }] }),
               h('p', { cls: 'note', style: 'margin:6px 0 4px;color:var(--ink2)' }, '당일 10년 금리 (bp)'),
               UI.bars({ cats: ev.map((e) => F.ym(e.ref + '-01')), sign: true, h: 120, unit: 'bp', tipFmt: (v) => F.s(v), aria: '발표 당일 10년 금리 변화',
                 series: [{ name: '10년 금리', color: 'var(--s1)', values: ev.map((e) => e.d10) }] })],
        alt: () => UI.table([{ label: '기준월', align: 'l', get: (e) => e.ref }, { label: '발표일', get: (e) => e.date },
          { label: `서프라이즈 (${unit})`, get: (e) => e.sur, fmt: (v) => F.s(v, key === 'nfp' ? 0 : 1), heat: (v) => UI.heat(v, max) },
          { label: '2년', get: (e) => e.d2, fmt: (v) => F.bp(v), heat: (v) => UI.heat(v, 15) }, { label: '10년', get: (e) => e.d10, fmt: (v) => F.bp(v), heat: (v) => UI.heat(v, 15) }],
          { rows: ev.slice().reverse(), dense: true }) });
    };

    // ── 월별 지표 표 ──
    const H = M.heat;
    const heatCols = [{ label: '기준월', align: 'l', get: (r) => r.month, fmt: (v) => F.ym(v + '-01') }].concat(H.cols.map((c) => (
      { label: c.label, title: `${c.group} · ${c.label}${c.unit ? ' (' + c.unit + ')' : ''}`,
        get: (r) => r.cells[c.key][0], fmt: (v) => (ok(v) ? F.n(v, c.digits) : '–'), heat: (_, r) => UI.heat(r.cells[c.key][1], 2.2) })));
    // 열 묶음(고용·물가·금리·위험) 이름은 머리줄 위에 한 번만 쓴다
    const groupRow = () => {
      const tr = h('tr', null, h('th', null, ''));
      for (let i = 0; i < H.cols.length;) {
        let j = i;
        while (j < H.cols.length && H.cols[j].group === H.cols[i].group) j++;
        tr.appendChild(h('th', { colspan: j - i, style: 'text-align:center;color:var(--ink);font-weight:600;border-bottom:1px solid var(--line);padding-bottom:2px' }, H.cols[i].group));
        i = j;
      }
      return tr;
    };
    const HEAT_SHORT = 12;
    const heatTable = (n) => { const w = UI.table(heatCols, { rows: H.rows.slice(0, n), dense: true }); const th = w.querySelector('thead'); th.insertBefore(groupRow(), th.firstChild); return w; };
    const heatBody = h('div', null, heatTable(HEAT_SHORT));
    const heatBtn = h('button', { cls: 'mini', type: 'button', 'aria-pressed': 'false', title: '보이는 기간을 바꿉니다' }, `${H.rows.length}개월 보기`);
    let heatAll = false;
    heatBtn.addEventListener('click', () => {
      heatAll = !heatAll;
      heatBtn.setAttribute('aria-pressed', String(heatAll));
      heatBtn.textContent = heatAll ? `${HEAT_SHORT}개월만` : `${H.rows.length}개월 보기`;
      heatBody.replaceChildren(heatTable(heatAll ? H.rows.length : HEAT_SHORT));
    });
    const heatCard = card({ id: 'cycle', span: 'c12', title: '월별 지표 표', cap: '기준월별 값', flush: true,
      tools: [UI.scaleKey('금리 하락 쪽', '금리 상승 쪽'), H.rows.length > HEAT_SHORT ? heatBtn : null, help('월별 지표 표 읽는 법', [
        ['색', '그 지표가 지난 5년 평균에서 어디쯤 있는지입니다. 빨강은 금리를 올리는 쪽(강한 고용, 높은 물가, 높은 금리), 파랑은 반대입니다.'],
        ['예외', '실업률과 실업수당 청구는 높을수록 파랑입니다.'],
        ['기준', '금리와 MOVE는 월말 값입니다.'],
        ['기간', `처음에는 최근 ${HEAT_SHORT}개월만 보여 줍니다. 오른쪽 위 단추로 ${H.rows.length}개월 전체를 볼 수 있습니다.`]])],
      body: heatBody });

    // ── 정책금리 경로 ──
    const snaps = P.snaps || [], base = snaps.find((x) => x.key === 'now') || snaps[0];
    const colors = { now: 'var(--t1)', m1: 'var(--t2)', sep: 'var(--t4)' };
    const pathCard = base ? card({ id: 'policy', span: 'c7', title: '정책금리 경로', cap: '선물 내재 월평균 금리 (%)',
      tools: [help('정책금리 경로 읽는 법', [
        ['무엇', '연방기금금리 선물에 내재된 월평균 금리입니다. OIS 곡선 대신 씁니다.'],
        ['선', '굵은 선이 오늘, 나머지는 한 달 전과 직전 점도표 발표일입니다. 가로 점선은 목표 범위 상단·하단입니다.'],
        ['점도표와 비교', `시장이 가격한 2년 평균 금리는 점도표보다 ${F.bp(P.gap_bp)} ${P.gap_bp > 0 ? '높습니다' : '낮습니다'}.`],
        ['한계', '과거 시점의 선물 가격은 만기가 지나면 구할 수 없어, 비교 선은 한 달 전과 직전 점도표 발표일 두 개만 있습니다.']])],
      body: [UI.line({ x: base.months.map((m) => F.ym(m + '-01')), date: false, xEvery: 2, h: 250, unit: '%', tipFmt: (v) => F.n(v, 3), aria: '선물 내재 정책금리 경로',
               series: snaps.map((sn) => ({ name: `${sn.label} (${F.md(sn.date)})`, color: colors[sn.key] || 'var(--t3)', width: sn.key === 'now' ? 2.5 : 1.75,
                 values: base.months.map((m) => { const k = sn.months.indexOf(m); return k < 0 ? null : sn.rates[k]; }) })),
               refs: [{ y: P.upper, label: `목표 범위 상단 ${F.n(P.upper, 2)}` }, { y: P.lower, label: `하단 ${F.n(P.lower, 2)}` }] }),
             h('p', { cls: 'note' }, `점도표 중간값 (${P.sep}): ` + Object.entries(P.dots || {}).map(([y, v]) => `${y}년 말 ${F.n(v, 3)}%`).join(' · ') + ` · 장기 ${F.n(P.lr, 2)}%`)],
      alt: () => UI.table([{ label: '월', align: 'l', get: (i) => base.months[i] }].concat(snaps.map((sn) => ({ label: sn.label, get: (i) => { const k = sn.months.indexOf(base.months[i]); return k < 0 ? null : sn.rates[k]; }, fmt: (v) => F.n(v, 3) }))),
        { rows: base.months.map((_, i) => i), dense: true }) })
      : card({ id: 'policy', span: 'c7', title: '정책금리 경로', body: UI.empty('선물 가격을 받지 못했습니다', 'Yahoo Finance의 연방기금금리 선물(ZQ) 수집이 실패했습니다.') });

    // 점도표 분포 (SEP 그림 2): 위원별 점, 이번 중간값(파란 선)과 직전 중간값(회색 선)
    const dotPlot = (DT) => {
      if (!DT || !DT.dist) return null;
      const cols = Object.keys(DT.dist), lv = [...new Set(cols.flatMap((c) => Object.keys(DT.dist[c])).map(Number))];
      const lo = Math.min(...lv) - 0.125, hi = Math.max(...lv) + 0.125, W = 900, H = 300, cw = (W - 60) / cols.length;
      const Y = (v) => 16 + (hi - v) / (hi - lo) * (H - 46);
      const kids = [];
      for (let v = Math.ceil(lo * 4) / 4; v <= hi; v += 0.25) kids.push(UI.s('line', { x1: 50, x2: W, y1: Y(v), y2: Y(v), stroke: 'var(--grid)' }), UI.s('text', { x: 44, y: Y(v) + 4, 'font-size': 11, 'text-anchor': 'end', fill: 'var(--mute)' }, v.toFixed(2)));
      cols.forEach((c, i) => {
        const cx = 60 + cw * i + cw / 2;
        kids.push(UI.s('text', { x: cx, y: H - 8, 'font-size': 12, 'text-anchor': 'middle', fill: 'var(--ink)' }, c === 'LR' ? '장기' : c));
        for (const [lvl, n] of Object.entries(DT.dist[c])) for (let j = 0; j < n; j++) kids.push(UI.s('circle', { cx: cx + (j - (n - 1) / 2) * 9, cy: Y(Number(lvl)), r: 3.6, fill: 'var(--ink)' }));
        const m = DT.median && DT.median[c], pm = DT.prev_median && DT.prev_median[c];
        if (pm != null) kids.push(UI.s('line', { x1: cx - cw * 0.42, x2: cx + cw * 0.42, y1: Y(pm), y2: Y(pm), stroke: 'var(--mute)', 'stroke-width': 2, 'stroke-dasharray': '4 3' }));
        if (m != null) kids.push(UI.s('line', { x1: cx - cw * 0.42, x2: cx + cw * 0.42, y1: Y(m), y2: Y(m), stroke: 'var(--s1)', 'stroke-width': 2 }));
      });
      const chg = cols.filter((c) => DT.median && DT.prev_median && DT.median[c] != null && DT.prev_median[c] != null).map((c) => `${c === 'LR' ? '장기' : c} ${F.bp((DT.median[c] - DT.prev_median[c]) * 100, 0)}`).join(' · ');
      return h('div', null, lab(`점도표 분포 (${DT.date} SEP)`, help('점도표 분포 읽는 법', [
          ['점', '점 하나가 위원 한 명의 연말 정책금리 전망입니다.'],
          ['선', `파란 선은 이번 중간값, 회색 점선은 직전(${DT.prev_label || '직전 SEP'}) 중간값입니다.`],
          ['중간값 변화', chg || '–'],
          ['참고', 'SEP 표 1의 중간값은 소수 첫째 자리로 반올림된 값입니다.']], 'left'), 'margin-top:14px'),
        UI.s('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', role: 'img', 'aria-label': '점도표 분포' }, ...kids),
        h('p', { cls: 'note' }, '파란 선 = 이번 중간값 · 회색 점선 = 직전'));
    };

    // FOMC 성명 리뷰: 직전 성명 대비 바뀐 단어(레드라인), 회의별 반대표와 2년 금리 당일 반응 (±5bp 이상 = 서프라이즈)
    const FO = P.fomc;
    let fomcCard = null;
    if (FO && FO.redline) {
      const redTok = (toks) => toks.map(([k, t]) =>
        k === 'eq' ? t + ' ' : k === 'del' ? h('del', { style: 'color:var(--up-ink)' }, t) : h('ins', { style: 'color:var(--down-ink);font-weight:600' }, t)).flatMap((x) => [x, ' ']);
      // 레드라인을 문장 단위로 나눠, 바뀐 표현이 들어 있는 문장만 먼저 보여 준다 (전문은 접어 둠)
      const sents = [[]];
      for (const [k, t] of FO.redline) {
        const cur = () => sents[sents.length - 1];
        const lastEq = cur().filter((x) => x[0] === 'eq').pop();
        if (cur().length && lastEq && cur()[cur().length - 1] === lastEq && /[.!?]$/.test(lastEq[1].trim())) sents.push([]);
        if (k !== 'eq') { cur().push([k, t]); continue; }
        t.split(/(?<=[.!?])\s+(?=[A-Z])/).forEach((piece, i) => { if (i > 0) sents.push([]); sents[sents.length - 1].push(['eq', piece]); });
      }
      const changed = sents.filter((s) => s.some((x) => x[0] !== 'eq'));
      const red = h('div', { style: 'margin:0 0 10px' },
        h('ul', { style: 'margin:0 0 6px 18px;line-height:1.75;padding:0' }, changed.map((s) => h('li', null, redTok(s)))),
        h('details', null, h('summary', { style: 'cursor:pointer;font-size:12.5px;color:var(--ink2)' }, `성명 전문 보기 (바뀐 문장 ${changed.length}개 / 전체 ${sents.length}문장)`),
          h('p', { style: 'line-height:1.75;margin:6px 0 0' }, redTok(FO.redline))));
      const m0 = FO.meetings[0], ds = m0.dissent;
      const sideKo = { hawk: '매파(더 긴축)', dove: '비둘기파(더 완화)', other: '기타' };
      const dTxt = ds.names.length ? ds.names.map((x) => `${x.name} ${sideKo[x.side]}`).join(', ') : '없음';
      const reac = m0.d_y2 == null ? '당일 금리 자료가 아직 없습니다' : `2년 금리 ${F.bp(m0.d_y2, 0)}, 10년 ${F.bp(m0.d_y10, 0)}` + (m0.surprise ? ` → 시장에는 ${m0.surprise} 서프라이즈였습니다` : ' → 예상 범위 안(±5bp)이었습니다');
      fomcCard = card({ id: 'fomc', span: 'c12', title: 'FOMC 성명 리뷰', cap: `${F.kdate(FO.latest)} vs ${F.kdate(FO.prev)}`,
        tools: [help('FOMC 성명 리뷰 읽는 법', [
          ['레드라인', '직전 성명과 비교해 지운 표현(취소선)과 새로 들어간 표현(밑줄)입니다. 성명은 연준 홈페이지에서 자동으로 받습니다.'],
          ['금리 반응', '재무부 CMT 종가 기준 성명 당일 변화입니다. 성명은 오후 2시에 나오므로 그날 종가에 반영됩니다. ±5bp를 넘으면 서프라이즈로 봅니다.'],
          ['반대표', '성명의 "Voting against" 문장을 규칙으로 읽습니다. 인상·완화 편향 반대는 매파로 셉니다.'],
          ['○/×', `회의가 있던 달에 적용 중이던 하우스 뷰 기울기 방향과 회의 당일 2년 금리 방향이 같았는지입니다 (기울기 0이면 채점 안 함). 최근 ${FO.meetings.length}회 중 채점 ${FO.ox_n}회, 적중 ${FO.ox_hits}회.`],
          ['원문', h('a', { href: FO.url, target: '_blank', rel: 'noopener noreferrer' }, '최신 성명 (연준 홈페이지)')]])],
        body: [UI.concl(`이번 성명은 ${FO.total_words}단어 가운데 ${FO.changed_words}단어가 새로 들어갔고, 표결은 ${m0.vote ? m0.vote.join(' 대 ') : '–'}입니다`,
            `반대표: ${dTxt}. 시장 반응: ${reac}.`),
          h('p', { cls: 'note', style: 'margin:0 0 4px;color:var(--ink);font-weight:600' }, '레드라인 ',
            h('small', null, h('del', { style: 'color:var(--up-ink)' }, '지운 표현'), ' · ', h('ins', { style: 'color:var(--down-ink);font-weight:600' }, '새 표현'))), red,
          UI.table([{ label: '회의', align: 'l', get: (x) => x.date, fmt: (v) => F.kdate(v) }, { label: '표결', get: (x) => (x.vote ? x.vote.join('–') : null) },
            { label: '매파 반대', get: (x) => x.dissent.hawk }, { label: '비둘기 반대', get: (x) => x.dissent.dove },
            { label: '2년 당일', get: (x) => x.d_y2, fmt: (v) => F.bp(v, 0) }, { label: '10년 당일', get: (x) => x.d_y10, fmt: (v) => F.bp(v, 0) },
            { label: '2s10s 당일', get: (x) => x.d_2s10s, fmt: (v) => F.bp(v, 0) },
            { label: '서프라이즈 (±5bp)', get: (x) => x.surprise || '–' }, { label: '기울기', get: (x) => x.tilt, fmt: (v) => F.bp(v, 1) },
            { label: '○/×', title: '하우스 뷰 기울기 방향과 회의 당일 2년 금리 방향이 같았나', get: (x) => x.ox || '–' }], { rows: FO.meetings, dense: true }),
          dotPlot(FO.dots)] });
    }

    // 시장 가격 vs 컨센서스: 선물 내재 금리 − 뉴욕 연은 SME 중간값 (±25bp 넘으면 시장이 컨센서스와 다르게 가격)
    const S = P.sme;
    let consCard = null;
    if (S && S.rows && S.rows.length) {
      const hd = S.head, g = hd ? hd.gap_bp : null;
      const word = g == null ? null : g >= 25 ? '컨센서스보다 매파적으로(금리를 높게) 가격하고 있습니다' : g <= -25 ? '컨센서스보다 비둘기적으로(금리를 낮게) 가격하고 있습니다' : '컨센서스와 비슷하게 가격하고 있습니다';
      // 컨센서스 + 기울기 = 하우스 뷰(팀 전망 경로) → 괴리 B (하우스 뷰 − 선물) → 듀레이션 신호
      const V = P.view, vc = V && V.current, vl = V && V.live;
      const tiltWhy = (x) => `P2 성장·고용 ${F.s(x.p2, 0)}, P3 물가 ${F.s(x.p3, 0)} → −25bp × (${F.s(x.p2, 0)} ${x.p3 < 0 ? '−' : '+'} ${Math.abs(x.p3)}) ÷ 2 = ${F.bp(x.tilt_raw, 1)}` + (x.tilt !== x.tilt_raw ? ` → 한도에서 잘라 ${F.bp(x.tilt, 1)}` : '');
      const capKo = { start: '시작 한도', wide: '확대 한도 (적중률 55% 이상)', off: '0 (적중률 45% 미만, 컨센서스만 사용)' };
      let calcHelp = null;
      const viewPart = vc ? (() => {
        // ① 계산 흐름 한 줄: 컨센서스 + 기울기 = 하우스 뷰 vs 선물 → 괴리 B → 신호
        const sigTone = (c) => (c > 0 ? 'var(--down)' : c < 0 ? 'var(--up)' : 'var(--mute)');
        const box = (lab, val, sub, o) => h('div', { style: `flex:1 1 120px;min-width:112px;padding:10px 12px;border-radius:8px;border:1px solid ${o && o.color ? o.color : 'var(--axis)'};` +
            (o && o.fill ? `background:color-mix(in srgb, ${o.color} 10%, transparent);` : '') },
          h('div', { style: 'font-size:12px;color:var(--mute)' }, lab),
          h('div', { style: `font-size:20px;font-weight:700;line-height:1.3;color:${o && o.color ? o.color : 'var(--ink)'}` }, val),
          h('div', { style: 'font-size:11.5px;color:var(--ink2);line-height:1.35' }, sub));
        const op = (t) => h('div', { style: 'flex:0 0 auto;align-self:center;font-size:18px;color:var(--mute);padding:0 2px' }, t);
        const flow = h('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 14px' },
          box('① 컨센서스', F.n(V.consensus, 2) + '%', 'SME 중간값'),
          op('+'), box('② 기울기', F.bp(vc.tilt, 1), `팀 점수 (한도 ±${V.cap}bp)`),
          op('='), box('③ 하우스 뷰', F.n(vc.ours, 2) + '%', '팀 전망', { color: 'var(--s1)', fill: true }),
          op('vs'), box('④ 선물', F.n(V.futures, 2) + '%', '시장 가격', { color: 'var(--s2)' }),
          op('→'), box('⑤ 괴리 B', F.bp(vc.gap_b, 0), '③ − ④'),
          op('→'), box('신호', vc.signal.ko.replace(/ \(.*\)$/, ''), vc.signal.why, { color: sigTone(vc.signal.code), fill: true }));

        // ② 금리 축 그림: 선물을 가운데 두고 ±25/±50bp 구간을 칠한다. 하우스 뷰가 떨어진 구간 = 듀레이션 신호
        const th = V.rules.gapb_th, fu = V.futures;
        const pts = [V.consensus, vc.ours, fu, vl ? vl.ours : null, hd ? hd.p25 : null, hd ? hd.p75 : null].filter((v) => v != null);
        const lo = Math.min(...pts, fu - th[1] / 100 - 0.2), hi = Math.max(...pts, fu + th[1] / 100 + 0.2);
        const W = 900, H = 190, L = 30, R = W - 30, AY = 112;
        const X = (v) => L + (v - lo) / (hi - lo) * (R - L);
        const k = [];
        const zones = [[lo, fu - th[1] / 100, 'var(--down)', .22, '확대 (강)'], [fu - th[1] / 100, fu - th[0] / 100, 'var(--down)', .10, '확대 (약)'],
          [fu - th[0] / 100, fu + th[0] / 100, 'var(--mute)', .08, '중립'], [fu + th[0] / 100, fu + th[1] / 100, 'var(--up)', .10, '축소 (약)'], [fu + th[1] / 100, hi, 'var(--up)', .22, '축소 (강)']];
        for (const [a, b, c, o, t] of zones) {
          k.push(UI.s('rect', { x: X(a), y: AY - 30, width: X(b) - X(a), height: 60, fill: c, 'fill-opacity': o }));
          k.push(UI.s('text', { x: (X(a) + X(b)) / 2, y: AY + 46, 'font-size': 11.5, 'text-anchor': 'middle', fill: 'var(--ink2)' }, t));
        }
        k.push(UI.s('text', { x: L, y: AY + 64, 'font-size': 11, fill: 'var(--down-ink)' }, '← 하우스 뷰가 시장보다 낮음 = 금리 하락에 베팅 (듀레이션 늘림)'));
        k.push(UI.s('text', { x: R, y: AY + 64, 'font-size': 11, 'text-anchor': 'end', fill: 'var(--up-ink)' }, '하우스 뷰가 시장보다 높음 = 금리 상승에 대비 (듀레이션 줄임) →'));
        k.push(UI.s('line', { x1: L, x2: R, y1: AY, y2: AY, stroke: 'var(--axis)' }));
        for (let v = Math.ceil(lo * 4) / 4; v <= hi; v += 0.25) k.push(UI.s('line', { x1: X(v), x2: X(v), y1: AY - 3, y2: AY + 3, stroke: 'var(--axis)' }),
          UI.s('text', { x: X(v), y: AY + 18, 'font-size': 11, 'text-anchor': 'middle', fill: 'var(--mute)' }, v.toFixed(2) + '%'));
        if (hd && hd.p25 != null && hd.p75 != null && hd.p75 > hd.p25) {
          k.push(UI.s('rect', { x: X(hd.p25), y: AY - 5, width: X(hd.p75) - X(hd.p25), height: 10, rx: 5, fill: 'var(--s-mute)', 'fill-opacity': .55 }));
          k.push(UI.s('text', { x: (X(hd.p25) + X(hd.p75)) / 2, y: AY - 36, 'font-size': 10.5, 'text-anchor': 'middle', fill: 'var(--mute)' }, `설문 응답 25~75% (${hd.label})`));
        }
        // 표식: 같은 자리에 겹치는 값은 라벨을 하나로 합치고, 가까운 이웃끼리는 라벨을 좌우로 벌린다
        const shape = (v, color, sh) => {
          const x = X(v), y = AY;
          if (sh === 'diamond') k.push(UI.s('path', { d: `M${x} ${y - 9} L${x + 9} ${y} L${x} ${y + 9} L${x - 9} ${y} Z`, fill: color }));
          else if (sh === 'ring') k.push(UI.s('circle', { cx: x, cy: y, r: 7.5, fill: 'none', stroke: color, 'stroke-width': 2 }));
          else k.push(UI.s('circle', { cx: x, cy: y, r: 6.5, fill: color }));
        };
        const items = [[V.consensus, 'var(--ink2)', '컨센서스', 'dot', 0], [fu, 'var(--s2)', '선물', 'dot', 1], [vc.ours, 'var(--s1)', '하우스 뷰', 'diamond', 3]];
        if (vl && Math.abs(vl.ours - vc.ours) > 1e-9) items.push([vl.ours, 'var(--s1)', '잠정 하우스 뷰', 'ring', 2]);
        const groups = [];
        for (const it of [...items].sort((a, b) => a[0] - b[0])) {
          const g = groups[groups.length - 1];
          if (g && Math.abs(X(it[0]) - X(g.v)) < 6) g.its.push(it); else groups.push({ v: it[0], its: [it] });
        }
        if (Math.abs(vc.tilt) > 0.05) k.push(UI.s('line', { x1: X(V.consensus), x2: X(vc.ours), y1: AY + 26, y2: AY + 26, stroke: 'var(--s1)', 'stroke-width': 2, 'marker-end': 'url(#hvArrow)' }));
        const gx0 = Math.min(X(vc.ours), X(fu)), gx1 = Math.max(X(vc.ours), X(fu));
        k.push(UI.s('path', { d: `M${gx0} ${AY - 16} L${gx0} ${AY - 20} L${gx1} ${AY - 20} L${gx1} ${AY - 16}`, fill: 'none', stroke: 'var(--ink2)' }));
        k.push(UI.s('text', { x: (gx0 + gx1) / 2, y: AY - 24, 'font-size': 11, 'text-anchor': 'middle', fill: 'var(--ink)' }, `괴리 B ${F.bp(vc.gap_b, 0)}`));
        groups.forEach((g, i) => {
          for (const it of [...g.its].sort((a, b) => a[4] - b[4])) shape(it[0], it[1], it[3]);
          const x = X(g.v), near = (j) => groups[j] && Math.abs(X(groups[j].v) - x) < 190;
          const pn = near(i - 1), nn = near(i + 1);
          const row = pn && nn ? 1 : 0, ly = row ? 26 : 48;
          const anchor = pn && nn ? 'middle' : nn ? 'end' : pn ? 'start' : x > W - 120 ? 'end' : x < 120 ? 'start' : 'middle';
          const tx = anchor === 'end' ? x + 4 : anchor === 'start' ? x - 4 : x;
          const col = g.its.find((t) => t[3] === 'diamond') ? 'var(--s1)' : g.its[0][1];
          k.push(UI.s('line', { x1: x, x2: x, y1: ly + 5, y2: AY - 10, stroke: col, 'stroke-width': 1, 'stroke-dasharray': '2 2' }));
          k.push(UI.s('text', { x: tx, y: ly, 'font-size': 12.5, 'font-weight': 600, 'text-anchor': anchor, fill: col },
            g.its.map((t) => t[2]).join(' = ') + ' ' + F.n(g.v, 2) + '%'));
        });
        const defs = UI.s('defs', null, UI.s('marker', { id: 'hvArrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' },
          UI.s('path', { d: 'M0 0 L10 5 L0 10 Z', fill: 'var(--s1)' })));
        const axis = UI.s('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', role: 'img', 'aria-label': '1년 뒤 정책금리: 컨센서스, 하우스 뷰, 선물 비교' }, defs, ...k);

        const pct = (v) => (v == null ? '–' : F.n(v * 100, 0) + '%');
        calcHelp = [
          ['읽는 법', '주황 점(선물)을 가운데 두고, 파란 마름모(하우스 뷰)가 어느 색 구간에 떨어지는지 봅니다. 가운데 회색 구간(±25bp, 인하 한 번 미만) 안이면 시장과 생각이 같아 포지션을 두지 않습니다.' +
            (vl && Math.abs(vl.ours - vc.ours) > 1e-9 ? ' 속이 빈 원은 다음 달 잠정 점수로 계산한 하우스 뷰입니다.' : '')],
          ['① 컨센서스', `${F.n(V.consensus, 2)}%. 뉴욕 연은 시장참가자 설문(SME ${S.survey}) 중간값이고, 1년 뒤 시점은 월 단위로 보간합니다.`],
          ['② 기울기', `${F.bp(vc.tilt, 1)} (한도 ±${V.cap}bp, ${capKo[V.cap_key]}). 근거: ${tiltWhy(vc)}`],
          ['③ 하우스 뷰 = ① + ②', `${F.n(vc.ours, 2)}%`],
          ['④ 선물', `${F.n(V.futures, 2)}%. 연방기금금리 선물 월평균입니다.`],
          ['⑤ 괴리 B = ③ − ④', `${F.bp(vc.gap_b, 0)} → ${vc.signal.ko} (${vc.signal.why}). 기준은 ±${th[0]}bp 약, ±${th[1]}bp 강입니다.`],
          ['적용 점수', `${vc.label} 점수(${F.mon(vc.apply_month + '-01')} 적용, ${vc.decision_date} 판정) 기준입니다.` +
            (vl ? ` 다음 달 잠정 점수(${F.mon(vl.apply_month + '-01')})로 바꾸면 기울기 ${F.bp(vl.tilt, 1)}, 괴리 B ${F.bp(vl.gap_b, 0)} → ${vl.signal.ko}입니다.` : '')],
          ['한도와 적중률', `최근 12개월 동안 기울기가 있었던 ${V.hit.n12}개월 중 ${V.hit.hits12}번 적중(${pct(V.hit.rate12)}), 2015년부터 전체 ${V.hit.n_all}개월 적중률 ${pct(V.hit.rate_all)}입니다. ` +
            '적중은 기울기 방향과 다음 달 2년 금리 변화 방향이 같은 경우이고, 과거 기록은 팀 스코어보드 월별 점수로 거꾸로 계산한 값입니다.']];
        return [
          UI.concl(`1년 뒤(${V.target.slice(0, 4)}년 ${Number(V.target.slice(5))}월) 금리: 하우스 뷰 ${F.n(vc.ours, 2)}% vs 선물 ${F.n(V.futures, 2)}% → ${vc.signal.ko}`),
          flow, axis];
      })() : [];
      const smeHelp = help('시장 가격 vs 컨센서스', [
        ...(hd ? [['지금', `약 1년 뒤(${hd.label}) 기준으로 선물은 ${F.n(hd.fut, 2)}%, SME 중간값은 ${F.n(hd.sme, 2)}%라서 시장은 ${word}. 갭 ${F.bp(g, 0)}.`]] : []),
        ['기준', '±25bp 안이면 비슷, 넘으면 시장과 컨센서스가 갈린 것으로 봅니다.'],
        ['비교 시점', '선물은 월평균 금리라 회의가 있는 달은 다음 달 평균(회의 뒤 수준)과 비교합니다. SME는 목표 범위 중간값, 점도표는 연말 값입니다.'],
        ['SME 장기', `장기 금리 ${F.n(S.lr, 2)}%, 향후 10년 평균 ${F.n(S.avg10, 2)}%.`],
        ['원자료', h('a', { href: S.url, target: '_blank', rel: 'noopener noreferrer' }, 'SME 결과 PDF')]], 'left');
      consCard = card({ id: 'cons', span: 'c12', title: '컨센서스 vs 하우스 뷰', cap: '1년 뒤 정책금리 · 듀레이션 신호',
        tools: calcHelp ? [help('컨센서스 vs 하우스 뷰 읽는 법', calcHelp)] : null,
        body: [...viewPart,
          vc ? lab('시장 가격 vs 컨센서스 (시점별)', smeHelp, 'margin-top:16px')
            : hd ? UI.concl(`약 1년 뒤(${hd.label}) 기준으로 선물은 ${F.n(hd.fut, 2)}%, SME 중간값은 ${F.n(hd.sme, 2)}%라서 시장은 ${word}`, h('span', null, `갭 ${F.bp(g, 0)} `, smeHelp)) : null,
          UI.table([{ label: '시점', align: 'l', get: (x) => x.label }, { label: '선물 내재', get: (x) => x.fut, fmt: (v) => F.n(v, 2) },
            { label: 'SME 중간값', get: (x) => x.sme, fmt: (v) => F.n(v, 2) }, { label: 'SME 25~75%', get: (x) => `${F.n(x.p25, 2)}~${F.n(x.p75, 2)}` },
            { label: '점도표', get: (x) => x.dot, fmt: (v) => F.n(v, 3) }, { label: '선물 − SME', get: (x) => x.gap_bp, fmt: (v) => F.bp(v, 0) }],
            { rows: S.rows.filter((x) => x.fut != null), dense: true })] });
    }

    // 기조 판정표 (확장안 ③): S1~S5 → 기조 점수·등급, 괴리 A, 교차 점검
    const ST = P.stance;
    let stanceCard = null;
    if (ST && ST.score != null) {
      const keys = ['S1', 'S2', 'S3', 'S4', 'S5'];
      const gA = ST.gap_a;
      const aTxt = gA == null ? '괴리 A 자료 없음' : `괴리 A(점도표 − 선물, ${ST.target.slice(0, 4)}년 ${Number(ST.target.slice(5))}월) ${F.bp(gA, 0)}: ` +
        (gA >= 25 ? '시장이 연준보다 인하를 더 기대합니다' : gA <= -25 ? '시장이 연준보다 금리를 더 높게 봅니다' : '시장과 연준이 비슷합니다');
      stanceCard = card({ id: 'stance', span: 'c12', title: '기조 판정표', cap: '연준 기조와 시장의 신뢰',
        tools: [help('기조 판정표 읽는 법', [
          ['등급', '−1.0 이하 비둘기파 강 · −1.0~−0.3 비둘기파 · ±0.3 중립 · +0.3~+1.0 매파 · +1.0 이상 매파 강. 빠진 항목이 있으면 나머지 가중치로 다시 나눕니다.'],
          ['S1·S3·S4', `FOMC-RoBERTa 문장 분류 성향에서 모델 기준선(최근 1년 정책 발언 성향 중간값 ${F.s(ST.baseline, 2)})을 뺀 값입니다. ±${ST.tone_step[0]} 넘으면 ±1, ±${ST.tone_step[1]} 넘으면 ±2 (잠정 문턱).`],
          ['S2', 'SEP 내년 말 중간값의 직전 대비 변화입니다. ±25bp = ±1, ±50bp = ±2.'],
          ['S5', '최근 회의 반대표입니다.'],
          ['괴리 A', '점도표 − 선물. 점도표 경로는 오늘 정책금리에서 연말 중간값까지 월 단위 선형으로 잇습니다. ±25bp를 넘으면 시장과 연준이 다르게 본다고 판단합니다.']])],
        body: [UI.concl(`연준 기조 점수 ${F.s(ST.score, 2)} → ${ST.grade}` + (ST.chg != null ? ` (지난달 ${F.s(ST.prev.score, 2)}에서 ${F.s(ST.chg, 2)})` : ''),
            aTxt + '.' + (ST.distrust ? ' ⚠ 시장이 연준을 안 믿는 중: 기조는 매파인데 시장은 인하를 더 가격하고 있습니다.' : '') + (ST.shift_alert ? ' ⚠ 기조 전환 경고: 지난달보다 0.5 넘게 움직였습니다.' : '')),
          UI.table([{ label: '항목', align: 'l', get: (k) => `${k} ${ST.parts[k] ? ST.parts[k].name : ''}` }, { label: '가중치', get: (k) => ST.weights[k], fmt: (v) => Math.round(v * 100) + '%' },
            { label: '점수 (−2~+2)', get: (k) => (ST.parts[k] ? ST.parts[k].score : null), fmt: (v) => F.s(v, 0), heat: (v) => UI.heat(v, 2) },
            { label: '근거', align: 'l', get: (k) => (ST.parts[k] ? ST.parts[k].basis : '자료 없음') }], { rows: keys, dense: true })] });
    }

    // 연준 기조 브리핑 (확장안 ②): 매달 같은 틀, 모든 칸 자동
    const BR = P.brief;
    let briefCard = null;
    if (BR) {
      const T3 = BR.three;
      // 자료 쪽에서 온 개발용 괄호 설명(파일 이름 등)은 화면에서 빼고, 칸에 마우스를 올리면 보이게 한다
      const devRe = /\s*\(([^)]*(?:\.csv|\.py|\.json|파이프라인)[^)]*)\)/;
      const devFmt = (v) => {
        const m = typeof v === 'string' ? v.match(devRe) : null;
        return m ? h('span', { title: m[1], style: 'border-bottom:1px dotted var(--mute);cursor:help' }, v.replace(devRe, '')) : v;
      };
      const devNotes = BR.factors.map((x) => [x.factor, typeof x.now === 'string' ? x.now.match(devRe) : null]).filter((x) => x[1]).map(([f, m]) => [f, m[1]]);
      briefCard = card({ id: 'brief', span: 'c12', title: '연준 기조 브리핑', cap: `${BR.asof} 기준 · 적용 중 점수` + (OF ? ` (${monKo(OF.apply_month)})` : ''),
        tools: [help('연준 기조 브리핑 읽는 법', [
          ['무엇', '매달 같은 틀로 자동 작성하는 요약입니다.'],
          ['출처', '한 줄 결론은 기조 판정표와 하우스 뷰 기울기에서, 현재 진단은 SEP 전망 대비 실제 값에서, 매크로 요소 점수는 팀 5필라 스코어보드(적용 중인 달)에서 가져옵니다.'],
          ['주의할 점', '물가·실업률이 연준 전망에서 크게 벗어나거나 시장과 연준의 괴리가 크면 경고가 켜집니다.'],
          ['하우스 뷰', `컨센서스 ${F.n(T3.consensus, 2)}% + 기울기 ${F.bp(T3.tilt, 1)} = ${F.n(T3.ours, 2)}%, 선물 ${F.n(T3.futures, 2)}%와 차이 ${F.bp(T3.gap_b, 0)} → ${T3.signal}. 계산 흐름은 "컨센서스 vs 하우스 뷰" 카드에 있습니다.`],
          ...devNotes.map(([f, t]) => [`자료 상태 · ${f}`, t])])],
        body: [UI.concl(BR.headline, `현재 진단: ${BR.diagnosis}.`),
          lab('매크로 요소', help('미리 정한 확인 신호', BR.factors.map((x) => [x.factor, `맞았다는 신호: ${x.confirm}. 틀렸다는 신호: ${x.refute}.`]), 'left')),
          UI.table([{ label: '요소', align: 'l', get: (x) => x.factor }, { label: '현재 값', align: 'l', get: (x) => x.now, fmt: devFmt }, { label: '3개월', get: (x) => x.dir || '' },
            { label: '연준 전망', align: 'l', get: (x) => x.cons || '' }, { label: OF ? `팀 점수 (적용 중 · ${monKo(OF.apply_month)})` : '팀 점수', align: 'l', get: (x) => x.score },
], { rows: BR.factors, dense: true }),
          BR.flags.length ? [lab('주의할 점'), h('ul', { style: 'margin:0 0 0 18px;color:var(--up-ink)' }, BR.flags.map((t) => h('li', null, t)))]
            : h('p', { cls: 'note' }, '켜진 경고 없음')] });
    }

    const meetCard = card({ span: 'c5', title: 'FOMC 회의별 가격', cap: '회의 뒤 금리 (선물)', flush: true,
      tools: [UI.scaleKey('인하', '인상')],
      body: UI.table([{ label: '회의', align: 'l', get: (m) => m.date, fmt: (v) => `${v.slice(2, 4)}.${v.slice(5, 7)}.${v.slice(8)}` },
        { label: '회의 뒤 금리', get: (m) => m.post, fmt: (v) => F.n(v, 2) + '%' },
        { label: '이 회의', get: (m) => m.move, fmt: (v) => F.bp(v, 1), heat: (v) => UI.heat(v, 25) },
        { label: '누적', get: (m) => m.cum, fmt: (v) => F.bp(v, 1), heat: (v) => UI.heat(v, 75) },
        { label: '25bp 환산', title: '누적 변화를 25bp로 나눈 횟수', get: (m) => m.cum / 25, fmt: (v) => F.s(v, 1) + '회' }],
        { rows: P.meetings || [], dense: true }) });

    // ── 중앙은행 트래커 ──
    const soma = D.flows.soma;
    const fed = [['목표 범위', `${F.n(P.lower, 2)}~${F.n(P.upper, 2)}`, '%'], ['실효 연방기금금리', F.n(P.effr, 2), '%'],
                 ['마지막 변경', P.last_change ? F.bp(P.last_change.bp) : '–', P.last_change ? P.last_change.date : ''],
                 ['다음 FOMC', P.next ? F.kdate(P.next.date) : '–', P.next ? `D−${P.next.days}${P.next.sep ? ' · 점도표 발표' : ''}` : ''],
                 ['다음 회의 가격', m0 ? F.bp(m0.move, 0) : '–', m0 ? '선물 내재' : ''],
                 ['정책 기조', F.bp(P.stance_bp, 0), '1년 뒤 1년 금리 − 중립금리'],
                 ['연준 보유 국채', F.bn(soma.total_bn), soma.asof], ['3개월 변화', F.bnS(soma.chg_3m_bn), ''], ['1년 변화', F.bnS(soma.chg_1y_bn), '']];
    const today = new Date().toISOString().slice(0, 10), from = today < asof ? asof : today;
    const talks = D.events.filter((e) => (e.kind === '연설' || e.kind === '의회 증언' || e.kind === 'FOMC' || e.kind === '연준 자료') && e.date >= from).slice(0, 8);
    const talkList = h('ul', { cls: 'list' }, talks.length ? talks.map((e) => h('li', null, h('span', { cls: 'when' }, `${F.md(e.date)} ${e.time || ''}`),
      h('span', { cls: 'what' }, e.title, h('small', null, [e.kind, e.note].filter(Boolean).join(' · '))))) : h('li', null, h('span'), h('span', { cls: 'mute' }, '공개된 예정 일정이 없습니다')));
    // 연준 커뮤니케이션 로그: 연설·증언·성명·기자회견(성향은 FOMC-RoBERTa 문장 분류, fed_tone.py) + 의사록(RSS)
    const TN = P.tone;
    const cut = new Date(new Date(asof).getTime() - 45 * 864e5).toISOString().slice(0, 10);
    const minutes = (D.news || []).filter((n) => n.src === '연준' && n.kind === '보도자료' && /minutes of the federal open/i.test(n.title) && n.ts.slice(0, 10) >= cut)
      .map((n) => ({ date: n.ts.slice(0, 10), kind: '의사록', speaker: 'FOMC', title: n.title, url: n.link, policy: true, voter: false }));
    const logAll = (TN ? TN.items.filter((x) => x.date >= cut) : []).concat(minutes).sort((x, y) => (x.date < y.date ? 1 : -1));
    const grp = { all: '전체', stmt: '성명·의사록', chair: '의장', member: '위원' };
    const inGrp = (x, g) => g === 'all' || (g === 'stmt' ? (x.kind === '성명' || x.kind === '의사록') : g === 'chair' ? x.chair : !x.chair && (x.kind === '연설' || x.kind === '의회 증언'));
    const tagCls = { 매: 'up', 비: 'down', 중: 'mute' };
    const commsList = h('ul', { cls: 'list' });
    const logState = { g: 'all', noise: false };
    const drawLog = () => {
      commsList.replaceChildren();
      const rows = logAll.filter((x) => inGrp(x, logState.g) && (logState.noise || x.policy));
      for (const x of rows.slice(0, 10)) {
        const safe = /^https?:\/\//.test(x.url || '') ? x.url : null;
        commsList.appendChild(h('li', null, h('span', { cls: 'when' }, F.md(x.date)),
          h('span', { cls: 'what' }, safe ? h('a', { href: safe, target: '_blank', rel: 'noopener noreferrer' }, x.title) : x.title,
            h('small', null, `${x.speaker}${x.voter ? ' ●' : ''} · ${x.kind}`, x.tag ? h('span', { cls: tagCls[x.tag], style: 'margin-left:6px;font-weight:600' }, `${x.tag} ${F.s(x.net, 2)}`) : null,
              x.policy ? null : h('span', { cls: 'mute', style: 'margin-left:6px' }, '정책 무관')))));
      }
      if (!rows.length) commsList.appendChild(h('li', null, h('span'), h('span', { cls: 'mute' }, '해당하는 발언이 없습니다')));
    };
    const gBtns = Object.entries(grp).map(([k, lab]) => { const b = h('button', { cls: 'mini', type: 'button' }, lab); b.addEventListener('click', () => { logState.g = k; drawLog(); }); return b; });
    const noiseBtn = h('button', { cls: 'mini', type: 'button' }, '정책 무관 포함');
    noiseBtn.addEventListener('click', () => { logState.noise = !logState.noise; noiseBtn.textContent = logState.noise ? '정책 관련만' : '정책 무관 포함'; drawLog(); });
    drawLog();
    // 위원 성향: 최근 90일 정책 발언 평균 (−0.5 비둘기 ~ +0.5 매파). 위원별 가로 막대 (0에서 좌우로)
    let band = null;
    if (TN && TN.members.length) {
      const ms = TN.members.slice().sort((a, b) => b.avg - a.avg);
      const w = (v) => Math.min(50, Math.abs(v) / 0.5 * 50);
      band = h('div', { role: 'img', 'aria-label': '위원 성향', style: 'display:grid;grid-template-columns:max-content 1fr max-content;gap:7px 12px;align-items:center;font-size:12.5px;margin-top:4px' },
        ms.flatMap((m) => [
          h('span', { style: `color:var(--ink);font-weight:${m.chair ? 700 : 400};opacity:${m.voter ? 1 : 0.6}` }, m.name + (m.chair ? ' (의장)' : '')),
          h('div', { style: 'position:relative;height:10px;background:var(--grid);border-radius:5px' },
            h('div', { style: 'position:absolute;left:50%;top:-3px;bottom:-3px;border-left:1px dashed var(--mute)' }),
            h('div', { style: `position:absolute;top:0;bottom:0;${m.avg >= 0 ? 'left' : 'right'}:50%;width:${w(m.avg)}%;background:${m.avg >= 0 ? 'var(--up)' : 'var(--down)'};border-radius:5px;opacity:${m.voter ? 0.9 : 0.4}` })),
          h('span', { cls: 'num', style: 'color:var(--ink2)' }, `${F.s(m.avg, 2)} · ${m.n}건`)]),
        h('span'), h('div', { style: 'display:flex;justify-content:space-between;font-size:11px;color:var(--mute)' }, h('span', null, '← 비둘기파 −0.5'), h('span', null, '0'), h('span', null, '+0.5 매파 →')), h('span'));
    }
    const chairList = TN && TN.chair_recent.length ? h('ul', { cls: 'list' }, TN.chair_recent.map((x) => h('li', null, h('span', { cls: 'when' }, F.md(x.date)),
      h('span', { cls: 'what' }, h('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, x.title), h('small', null, x.kind, h('span', { cls: tagCls[x.tag], style: 'margin-left:6px;font-weight:600' }, `${x.tag} ${F.s(x.net, 2)}`),
        x.ex_h[0] ? h('span', { style: 'margin-left:6px' }, help('매파 문장 예', [[null, `“${x.ex_h[0]}”`]])) : null))))) : h('p', { cls: 'mute' }, '의장 발언 성향 자료가 없습니다 (fed_tone.py 실행 필요)');
    const sub = (t, hp) => h('p', { cls: 'note', style: 'margin:0 0 6px;color:var(--ink);font-weight:600;display:flex;align-items:center;gap:6px' }, t, hp || null);
    const cbCard = card({ id: 'cb', span: 'c12', title: '연준 트래커', cap: '정책 · 발언 · 위원 성향 · 일정',
      tools: [help('연준 트래커 읽는 법', [
        ['성향 점수', '(매파 문장 − 비둘기파 문장) ÷ 전체 문장, −1~+1입니다. 문장마다 FOMC-RoBERTa(Shah et al. 2023)로 분류합니다.'],
        ['매·비 표시', `한 발언이 ±${TN ? TN.tag_th : 0.1}를 넘으면 매·비로 표시합니다. 판정에는 한 달 평균만 씁니다.`],
        ['정책 무관', `정책 키워드 문장이 ${TN && TN.policy_th ? Math.round(TN.policy_th * 100) : 20}% 미만인 발언은 '정책 무관'으로 가립니다.`],
        ['●', '올해 투표권자입니다. 위원 성향 띠에서는 진한 점이 투표권자입니다.'],
        ['한계', '연준 이사회 RSS 기준이라 지역 연은 총재 연설은 아직 빠져 있습니다.']])],
      body: [h('div', { cls: 'grid' },
        h('div', { cls: 'c4' }, sub('정책 현황'), kv(fed, true)),
        h('div', { cls: 'c4' }, sub('커뮤니케이션 로그 (45일)'), h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-bottom:4px' }, ...gBtns, noiseBtn), commsList),
        h('div', { cls: 'c4' }, sub('연준 예정 일정 (미 동부 시각)'), talkList)),
        h('div', { cls: 'grid', style: 'margin-top:14px' },
          h('div', { cls: 'c8' }, sub(`위원 성향 (최근 ${TN ? TN.band_days : 90}일)`, help('위원 성향', [['무엇', `위원별 최근 ${TN ? TN.band_days : 90}일 정책 발언 성향의 평균입니다. 막대가 0에서 오른쪽(빨강)으로 길수록 매파, 왼쪽(파랑)으로 길수록 비둘기파입니다.`], ['표시', '막대가 진하면 투표권자, 이름이 굵으면 의장입니다. 오른쪽 숫자는 평균 성향과 발언 수입니다.']], 'left')),
            band || h('p', { cls: 'mute' }, '성향 자료가 없습니다')),
          h('div', { cls: 'c4' }, sub(`의장${TN && TN.chair ? ' ' + TN.chair : ''} 최근 발언`), chairList))] });

    // ── 인플레이션 ──
    const sp = Object.fromEntries(D.spreads.map((r) => [r.key, r]));
    const I = M.infl;
    const sTile = (r, lab) => (r ? UI.tile({ lab, val: F.n(r.level, 2), unit: '%', spark: r.spark, deltas: [{ k: '1달', v: F.bp(r.m1), raw: r.m1 }, { k: '1년', v: F.bp(r.y1), raw: r.y1 }], note: `3년 백분위 ${F.n(r.pct3y, 0)}` }) : null);
    const inflTiles = h('div', { cls: 'tiles' }, sTile(sp.bei10, '10년 BEI (기대 인플레이션)'), sTile(sp.f5y5y, '5y5y 선도 BEI'), sTile(sp.real10, '10년 실질금리 (TIPS)'),
      UI.tile({ lab: '근원 PCE 전년비', val: F.n(I.core_pce_yoy, 2), unit: '%', note: `${I.pce_ref} 기준 · 3개월 연율 ${F.n(I.core_pce_3m, 1)}%` }),
      UI.tile({ lab: '근원 CPI 3개월 연율', val: F.n(I.cpi_3m, 2), unit: '%', note: `${I.cpi_ref} 기준` }),
      UI.tile({ lab: '미시간 1년 기대', val: F.n(I.mich, 1), unit: '%', note: '소비자 설문' }));
    const infl = ctx.lineOf([{ key: 'y_10Y', name: '10년 명목금리', color: 'var(--s1)' }, { key: 'real10', name: '10년 실질금리', color: 'var(--s2)' }, { key: 'bei10', name: '10년 BEI', color: 'var(--s3)' }],
      { h: 240, unit: '%', tipFmt: (v) => F.n(v, 2), aria: '10년 명목금리, 실질금리, BEI' });
    // 인플레이션 결론: 실제 물가가 목표보다 높은가 + 시장의 기대는 어떤가 + 지난 1년 금리 변화를 무엇이 이끌었나
    const y10row = D.us.heat.find((r) => r.tenor === '10Y'), bei = sp.bei10, real = sp.real10;
    let inflConcl = null, inflDetail = null;
    if (bei && ok(I.core_pce_yoy)) {
      const hot = I.core_pce_yoy > 2.5, expLo = bei.pct3y <= 20, expHi = bei.pct3y >= 80;
      const a = hot ? (expLo ? '물가는 목표(2%)보다 높지만 시장의 물가 기대는 3년 가운데 가장 낮은 쪽입니다' : expHi ? '물가가 목표(2%)보다 높고 시장의 물가 기대도 3년 가운데 높은 쪽입니다' : '물가는 목표(2%)보다 높고 시장의 물가 기대는 평소 수준입니다')
        : (expLo ? '물가는 목표(2%) 근처이고 시장의 물가 기대도 3년 가운데 낮은 쪽입니다' : expHi ? '물가는 목표(2%) 근처지만 시장의 물가 기대는 3년 가운데 높은 쪽입니다' : '물가와 시장의 물가 기대 모두 안정적입니다');
      let b = '', detail = `근원 PCE 전년비 ${F.n(I.core_pce_yoy, 2)}% (3개월 연율 ${F.n(I.core_pce_3m, 1)}%, 2.5% 넘으면 목표보다 높다고 봄) · 10년 BEI ${F.n(bei.level, 2)}%는 3년 백분위 ${F.n(bei.pct3y, 0)}`;
      if (real && y10row && ok(real.y1) && ok(bei.y1) && ok(y10row.chg.y1) && Math.abs(y10row.chg.y1) >= 10) {
        const dn = y10row.chg.y1, dir = dn > 0 ? '상승' : '하락', same = (v) => Math.sign(v) === Math.sign(dn);
        const lead = same(real.y1) && Math.abs(real.y1) >= 2 * Math.abs(bei.y1) ? 'real' : same(bei.y1) && Math.abs(bei.y1) >= 2 * Math.abs(real.y1) ? 'bei' : 'both';
        b = { real: `. 지난 1년 금리 ${dir}은 물가 기대가 아니라 실질금리가 이끌었습니다`, bei: `. 지난 1년 금리 ${dir}은 실질금리가 아니라 물가 기대가 이끌었습니다`,
              both: `. 지난 1년 금리 ${dir}에는 실질금리와 물가 기대가 함께 작용했습니다` }[lead];
        detail += ` · 지난 1년 10년 금리 ${F.bp(dn)} 가운데 실질금리 ${F.bp(real.y1)}, BEI ${F.bp(bei.y1)}`;
      }
      inflConcl = UI.concl(a + b);
      inflDetail = detail + '.';
    }
    const inflCard = card({ id: 'infl', span: 'c12', title: '인플레이션 (BEI·실질금리)', cap: '명목 = 실질 + BEI',
      tools: [ctx.periodSeg(), help('인플레이션 읽는 법', [
        ['식', '10년 명목금리 = 실질금리(TIPS) + 기대 인플레이션(BEI)입니다.'],
        ['BEI', '명목 국채와 물가연동채(TIPS)의 금리 차이입니다. 시장이 가격한 평균 물가 상승률에 위험 보상이 섞인 값입니다.'],
        ...(inflDetail ? [['결론의 근거', inflDetail]] : [])])],
      body: [inflConcl, inflTiles, h('div', { style: 'height:14px' }), infl.chart], alt: infl.alt });

    // ── 성장 지표 · 고용 지표: 인플레이션 카드와 같은 틀 (결론 한 줄 + 숫자 둘 + 흐름 차트 둘) ──
    // 지표 고르기는 성장·고용 신호 검토(2026-11-22)와 매크로 6지표 검토(11-24)를 따른다: 성장은 CFNAI, 고용은 실업률(주 신호)·NFP
    const lastOk = (a) => { for (let i = (a || []).length - 1; i >= 0; i--) if (ok(a[i])) return i; return -1; };
    const ymKo = (d) => `${d.slice(0, 4)}년 ${Number(d.slice(5, 7))}월`;
    // 차트 둘을 나란히, 각 차트 위에 작은 제목
    const pair = (t1, a, t2, b) => h('div', { cls: 'grid', style: 'margin-top:14px' },
      h('div', { cls: 'c6' }, h('p', { cls: 'note', style: 'margin:0 0 6px;color:var(--ink2)' }, t1), a), h('div', { cls: 'c6' }, h('p', { cls: 'note', style: 'margin:0 0 6px;color:var(--ink2)' }, t2), b));
    // 숫자 상자는 인플레이션 카드와 같은 폭으로 (둘뿐이어도 화면 끝까지 늘리지 않는다)
    const tiles2 = (...xs) => h('div', { cls: 'tiles', style: 'grid-template-columns:repeat(auto-fill,minmax(170px,1fr))' }, ...xs);
    const G = M.growth, J = M.jobs;
    let growthCard = null, jobsCard = null;
    const gx = G ? lastOk(G.cfnai) : -1;
    if (gx >= 0) {
      const cf = G.cfnai[gx], qx = lastOk(G.gdp), gd = qx >= 0 ? G.gdp[qx] : null;
      const word = cf <= -0.7 ? '경기는 침체 위험 구간입니다' : cf <= -0.35 ? '경기는 추세보다 둔화되고 있습니다' : cf >= 0.2 ? '경기는 추세보다 빠르게 성장하고 있습니다' : '경기는 추세 수준으로 성장하고 있습니다';
      const tail = gd == null ? '' : gd >= 3 ? `, 직전 분기 GDP도 ${F.n(gd, 1)}%로 강했습니다` : gd < 1 ? `, 직전 분기 GDP는 ${F.n(gd, 1)}%로 약했습니다` : `, 직전 분기 GDP는 ${F.n(gd, 1)}%였습니다`;
      growthCard = card({ id: 'growth', span: 'c12', title: '성장 지표', cap: 'CFNAI · 실질 GDP',
        tools: [help('성장 지표 읽는 법', [
          ['CFNAI', '시카고 연은 전미활동지수입니다. 생산·고용·소비·주문 85개 지표를 하나로 묶었고, 0이 추세 성장입니다. 3개월 평균이 −0.7 아래로 내려가면 침체 가능성이 커졌다고 봅니다.'],
          ['결론 기준', '3개월 평균 +0.2 이상은 추세보다 빠름, −0.35 이하는 둔화, −0.7 이하는 침체 위험으로 읽습니다.'],
          ['실질 GDP', '전 분기 대비 연율(%)입니다. 분기가 끝나고 한 달 뒤에 나와서 흐름 확인용으로만 봅니다.'],
          ['왜 이 둘인가', 'ISM 제조업은 무료 시계열이 없고, 소매판매는 검토에서 방향이 구간마다 뒤집혀 뺐습니다. 성장 지표는 금리 방향을 미리 알려 주지 못했으므로 지금 경기 위치를 보는 용도입니다.']])],
        body: [UI.concl(word + tail),
          tiles2(
            UI.tile({ lab: 'CFNAI 3개월 평균', val: F.s(cf, 2), note: `${ymKo(G.months[gx])} · 0이 추세 성장`, spark: G.cfnai.slice(-24) }),
            gd != null ? UI.tile({ lab: '실질 GDP 성장률', val: F.n(gd, 1), unit: '%', note: `${G.gdp_q[qx]} · 전기 대비 연율` + (qx > 0 ? `, 직전 ${F.n(G.gdp[qx - 1], 1)}%` : ''), spark: G.gdp }) : null),
          pair('CFNAI 3개월 평균 · 최근 5년', UI.line({ x: G.months, series: [{ name: 'CFNAI 3개월 평균', color: 'var(--s1)', values: G.cfnai }], date: true, h: 200, zero: true,
                 refs: [{ y: -0.7, label: '침체 위험 −0.7' }], tipFmt: (v) => F.s(v, 2), aria: 'CFNAI 3개월 평균 최근 5년' }),
               '실질 GDP 성장률 · 전기 대비 연율 % · 최근 12분기', UI.bars({ cats: G.gdp_q, h: 200, sign: true, unit: '%', labels: true, labFmt: (v) => F.n(v, 1), tipFmt: (v) => F.n(v, 1) + '%', aria: '실질 GDP 성장률 최근 12분기',
                 series: [{ name: '실질 GDP (전기 대비 연율)', color: 'var(--s2)', values: G.gdp }] }))] });
    }
    const jx = J ? lastOk(J.ur) : -1;
    if (jx >= 0) {
      const ur = J.ur[jx], c3 = J.ur3_chg3[lastOk(J.ur3_chg3)], nx = lastOk(J.nfp3), n3 = J.nfp3[nx], n12 = J.nfp12[nx], sa = J.sahm[lastOk(J.sahm)];
      const urW = c3 >= 0.2 ? '실업률이 오르며 고용이 약해지고 있고' : c3 <= -0.2 ? '실업률이 내려가며 고용이 좋아지고 있고' : '실업률은 안정적이고';
      const nW = n3 - n12 >= 50 ? '고용 증가 속도는 빨라지고 있습니다' : n3 - n12 <= -50 ? '고용 증가 속도는 느려지고 있습니다' : '고용 증가 속도는 1년 평균과 비슷합니다';
      jobsCard = card({ id: 'jobs', span: 'c12', title: '고용 지표', cap: '실업률 · 비농업 고용',
        tools: [help('고용 지표 읽는 법', [
          ['실업률', '팀 성장·고용 신호의 주 신호입니다. 3개월 평균이 3개월 전보다 0.2%p 넘게 오르면 둔화, 내리면 개선으로 봅니다.'],
          ['비농업 고용 (NFP)', '한 달 동안 늘어난 일자리 수입니다. 3개월 평균이 12개월 평균보다 5만 명 넘게 많으면 가속, 적으면 둔화로 봅니다. 첫 발표치는 이후 많이 수정돼(중앙값 6.1만 명) 발표일 위험 관리에 더 많이 씁니다.'],
          ['Sahm 지표', `실업률 3개월 평균이 지난 1년 최저보다 얼마나 올랐는지입니다. 0.5 이상이면 침체 경보입니다. 지금 ${ok(sa) ? F.n(sa, 2) : '–'}.`],
          ['실업수당 청구', `매주 나오는 가장 빠른 확인 지표입니다. 4주 평균 ${ok(J.claims4w) ? F.n(J.claims4w, 0) + '천 건' : '–'}` + (ok(J.claims_chg13) ? ` (13주 전 대비 ${F.s(J.claims_chg13, 1)}%, ±5%부터 의미 있게 봄)` : '') + (J.claims_week ? `, ${F.md(J.claims_week)} 주 기준입니다.` : '.')],
          ['빈 칸', '2025년 10월 실업률은 연방정부 셧다운으로 조사가 없어 비어 있습니다.']])],
        body: [UI.concl(`${urW}, ${nW}` + (ok(sa) && sa >= 0.5 ? '. Sahm 침체 경보가 켜져 있습니다' : '')),
          tiles2(
            UI.tile({ lab: '실업률', val: F.n(ur, 1), unit: '%', note: `${ymKo(J.months[jx])} · 3개월 평균 변화 ${F.s(c3, 2)}%p`, spark: J.ur.slice(-24).filter(ok) }),
            ok(n3) ? UI.tile({ lab: 'NFP 3개월 평균', val: F.n(n3, 0), unit: '천 명', note: `${ymKo(J.months[nx])} · 12개월 평균 ${F.n(n12, 0)}천 명`, spark: J.nfp3.slice(-24).filter(ok) }) : null),
          pair('실업률 % · 최근 5년', UI.line({ x: J.months, series: [{ name: '실업률', color: 'var(--s1)', values: J.ur }], date: true, h: 200, unit: '%', tipFmt: (v) => F.n(v, 1) + '%', aria: '실업률 최근 5년' }),
               '비농업 고용 월간 증감 · 천 명 · 최근 24개월', UI.bars({ cats: J.months.slice(-24).map((d) => `${d.slice(2, 4)}.${d.slice(5, 7)}`), h: 200, sign: true, unit: '천 명', xEvery: 3, tipFmt: (v) => F.n(v, 0) + '천 명', aria: '비농업 고용 월간 증감 최근 24개월',
                 series: [{ name: '비농업 고용 월간 증감 (천 명)', color: 'var(--s2)', values: J.nfp.slice(-24) }] }))] });
    }

    // 결론 한 줄: 금리 수준을 보는 세 신호(정책, 성장, 물가)가 지금 어느 쪽을 가리키나. +1이 금리 하락 쪽
    const L = D.score.live, three = [['s1_policy', '정책 경로'], ['s2_growth', '성장·고용'], ['s3_inflation', '물가']];
    const dn = three.filter(([k]) => L[k] > 0).map((x) => x[1]), up = three.filter(([k]) => L[k] < 0).map((x) => x[1]);
    let title;
    if (!dn.length && !up.length) title = '매크로 신호는 모두 중립이라 금리 방향을 가리키지 않습니다';
    else if (L.view_level > 0) title = `매크로 신호는 금리 하락 쪽입니다. ${F.josa(dn.join('·'), '이', '가')} 하락을 가리키고` + (up.length ? `, 반대쪽은 ${dn.length > up.length ? up.join('·') + '뿐입니다' : up.join('·') + '입니다'}` : ' 반대 신호는 없습니다');
    else if (L.view_level < 0) title = `매크로 신호는 금리 상승 쪽입니다. ${F.josa(up.join('·'), '이', '가')} 상승을 가리키고` + (dn.length ? `, 반대쪽은 ${dn.join('·')}${up.length > dn.length ? '뿐입니다' : '입니다'}` : ' 반대 신호는 없습니다');
    else title = `매크로 신호는 엇갈립니다. ${F.josa(dn.join('·'), '은', '는')} 금리 하락 쪽, ${F.josa(up.join('·'), '은', '는')} 금리 상승 쪽이라 방향은 중립입니다`;
    // 머리말: 문장 대신 '지표: 값'만. 풀어 쓴 문장은 오른쪽 위 <?> 안 '한 줄 해석'으로
    const dot = () => h('span', { cls: 'dot' }, '·');
    const dirOf = (v) => (v > 0 ? '하락' : v < 0 ? '상승' : '중립');
    const head = h('span', null, '매크로 신호: ', h('b', null, L.view_level > 0 ? '금리 하락 쪽' : L.view_level < 0 ? '금리 상승 쪽' : '중립'), ' ', h('span', { cls: 'n' }, `(합 ${F.s(L.view_level, 0)})`));
    const scoreLine = h('span', null, three.map(([k, n], i) => [i ? dot() : null, `${n}: `, h('b', null, dirOf(L[k])), ` (${F.s(L[k], 0)})`]),
      dot(), h('span', { cls: 'vs' }, `${monKo(L.apply_month)} 적용 잠정 점수`));
    let mktLine = null;
    if (m0) {
      const mv = m0.move, word = Math.abs(mv) < 5 ? '동결' : mv > 0 ? '인상' : '인하', prob = Math.min(100, Math.abs(mv) / 25 * 100);
      mktLine = h('span', null, '정책금리: ', h('b', null, `${F.n(P.lower, 2)}~${F.n(P.upper, 2)}%`), dot(),
        `${F.kdate(m0.date)} FOMC: `, h('b', null, word === '동결' ? '동결' : `25bp ${word}`), word === '동결' ? null : ` (가격 ${prob.toFixed(0)}%)`,
        P.peak ? [dot(), `선물 내재 ${P.peak > P.upper ? '정점' : '저점'}: `, h('b', null, `${F.n(P.peak, 2)}%`), ` (${P.peak_month.slice(0, 4)}년 ${Number(P.peak_month.slice(5))}월)`] : null);
    }

    // 화면 묶음: 큰 묶음 셋(상자) 안에 작은 항목(글씨 탭). 한 번에 항목 하나만 그린다.
    // 주소는 #/macro/<묶음>.<항목>. 예전 카드 주소(#/macro/cons 등)와 묶음 주소(#/macro/data)도 받는다
    const PAGES = [
      ['outlook', '결론·금리 경로', [['brief', '기조 브리핑', [briefCard]], ['path', '정책금리 경로', [pathCard, meetCard]], ['house', '컨센서스 vs 하우스 뷰', [consCard]]]],
      ['fed', '연준 스탠스', [['stance', '기조 판정표', [stanceCard]], ['fomc', 'FOMC 성명', [fomcCard]], ['tracker', '연준 트래커', [cbCard]]]],
      ['data', '경제 지표', [['releases', '지표 일정·서프라이즈', [relCard, surChart('nfp', '고용', '천 명', 150), surChart('cpi', '근원 CPI', 'bp', 15)]], ['cycle', '월별 지표 표', [heatCard]], ['infl', '인플레이션', [inflCard]], ['growth', '성장 지표', [growthCard]], ['jobs', '고용 지표', [jobsCard]]]]];
    const OLD = { policy: 'outlook.path', cons: 'outlook.house', cb: 'fed.tracker' };
    let want = (location.hash.split('/')[2] || '').split('?')[0];
    want = OLD[want] || want;
    let gi = PAGES.findIndex(([g]) => g === want.split('.')[0]), si = 0;
    if (gi < 0) { gi = PAGES.findIndex((p) => p[2].some(([s]) => s === want)); si = gi < 0 ? 0 : PAGES[gi][2].findIndex(([s]) => s === want); gi = Math.max(gi, 0); }
    else si = Math.max(0, PAGES[gi][2].findIndex(([s]) => s === want.split('.')[1]));
    const [gid, , subs] = PAGES[gi], [sid, , shown] = subs[si];
    const nav = h('nav', { cls: 'c12', 'aria-label': '매크로 화면 묶음' },
      h('div', { style: 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px' }, PAGES.map(([g, t, ss], i) => {
        const on = i === gi;
        return h('a', { href: `#/macro/${g}.${ss[0][0]}`, 'aria-current': on ? 'page' : null,
          style: `display:block;padding:12px 16px;border:1px solid ${on ? 'var(--hl)' : 'var(--line)'};border-radius:8px;text-decoration:none;background:${on ? 'var(--accent-wash)' : 'var(--surface)'};font-size:16px;font-weight:${on ? 700 : 500};color:${on ? 'var(--ink)' : 'var(--ink2)'}` }, t);
      })),
      h('div', { cls: 'tabs', style: 'margin-top:14px' }, subs.map(([s, t], i) => h('a', { href: `#/macro/${gid}.${s}`, 'aria-current': i === si ? 'page' : null }, t))));
    const nextW = m0 ? (Math.abs(m0.move) < 5 ? '동결' : `25bp ${m0.move > 0 ? '인상' : '인하'}`) : null;
    const hero = { name: 'Macro & Policy',
      status: [{ text: `매크로 신호 ${L.view_level > 0 ? '금리 하락 쪽' : L.view_level < 0 ? '금리 상승 쪽' : '중립'}`, tone: L.view_level ? 'acc' : '' },
        m0 ? { text: `${F.kdate(m0.date)} FOMC ${nextW} 가격`, tone: '' } : null].filter(Boolean),
      kpis: [{ lab: 'Fed Funds', val: `${F.n(P.lower, 2)}–${F.n(P.upper, 2)}`, unit: '%', note: P.peak ? `선물 내재 ${P.peak > P.upper ? '정점' : '저점'} ${F.n(P.peak, 2)}% (${P.peak_month.slice(0, 4)}년 ${Number(P.peak_month.slice(5))}월)` : '목표 범위' },
        { lab: 'Macro Score', val: F.s(L.view_level, 0), unit: '/ ±3', note: three.map(([k, n]) => `${n} ${F.s(L[k], 0)}`).join(' · ') },
        { lab: 'Next FOMC', val: m0 ? F.md(m0.date) : '–', unit: m0 ? nextW : '', note: m0 ? (nextW === '동결' ? `선물 가격 ${F.bp(m0.move, 1)}` : `확률 약 ${Math.min(100, Math.abs(m0.move) / 25 * 100).toFixed(0)}%`) : '일정 자료 없음' }] };
    return { title: head, lead: scoreLine, sub: mktLine, deskNote: true, usOnly: true, hero,
      help: help('매크로 신호 읽는 법', [
        ['한 줄 해석', `${title}. ${lead}.`.replace(/\.\./g, '.')],
        ['점수', '+1이 금리 하락 쪽, −1이 금리 상승 쪽입니다. 정책 경로·성장·고용·물가 세 신호의 점수와 합입니다.'],
        ['잠정 vs 적용 중', `머리말 점수는 최신 발표까지 반영한 잠정 점수(${F.md(L.decision_date)} 판정 · ${monKo(L.apply_month)} 적용)입니다. 기조 브리핑과 하우스 뷰는 지금 적용 중인 공식 점수(${OF ? F.md(OF.decision_date) + ' 판정 · ' + monKo(OF.apply_month) + ' 적용' : '월말 판정'})를 씁니다. 그래서 두 곳의 점수가 다를 수 있습니다.`],
        ['주의', '세 신호 모두 지나간 발표에 반응하는 값이라 예측이 아닙니다.'],
        ['자료 기준', `선물 가격은 ${P.asof || '–'} 기준입니다. '가격'은 선물이 반영한 25bp 변경 확률입니다.`]]),
      body: [nav, ...shown].filter(Boolean) };
  };
})();
