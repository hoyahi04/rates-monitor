/* 3. 수급·펀딩 — 누가 사고, 조달비용은: 입찰·발행 캘린더, 포지셔닝, 레포·펀딩 */
(function () {
  'use strict';
  const { h, F, ok } = UI;
  const TERM = (t) => t.replace('-Year', '년').replace('-Month', '개월').replace('-Week', '주').replace('-Day', '일');

  window.DeskViews.flows = function (ctx) {
    const D = ctx.D, FL = D.flows, asof = D.meta.asof;
    const today = new Date().toISOString().slice(0, 10), from = today < asof ? asof : today;
    const termYears = (t) => { const m = /(\d+)-Year/.exec(t); return m ? Number(m[1]) : 0.5; };

    // ── 입찰 캘린더 ──
    const upAll = FL.auctions.upcoming || [];
    const coupons = upAll.filter((a) => a.type !== 'Bill' && a.auction_date >= from && ctx.matOk(termYears(a.term)));
    const week = coupons.filter((a) => F.days(from, a.auction_date) <= 7 && !a.tips && !a.frn);
    const weekSum = week.reduce((s0, a) => s0 + (a.offering_bn || 0), 0);
    const bills = upAll.filter((a) => a.type === 'Bill' && a.auction_date >= from && F.days(from, a.auction_date) <= 7);
    const billSum = bills.reduce((s0, a) => s0 + (a.offering_bn || 0), 0);
    const upCard = UI.card({ id: 'auctions', span: 'c5', title: '입찰 캘린더', cap: '이표채', flush: true,
      tools: [UI.help('입찰 캘린더', [['출처', '미 재무부의 잠정 일정과 입찰 공고입니다. 만기 필터에 맞는 이표채만 보여 줍니다.'], ['규모', '규모는 공고(보통 입찰 며칠 전)가 나온 뒤에 채워지고, 그 전에는 "공고 전"으로 나옵니다.'], ['T-Bill', '아래 줄의 T-Bill 건수와 합계는 앞으로 7일 안의 단기물 입찰입니다.']])],
      body: coupons.length ? UI.table([
        { label: '입찰일', align: 'l', get: (a) => a.auction_date, fmt: (v) => `${F.md(v)} (${F.wd(v)})` },
        { label: '종목', align: 'l', get: (a) => a.term, fmt: (v, a) => [TERM(v), ' ', a.reopening ? h('span', { cls: 'pill' }, '리오픈') : null, a.tips ? h('span', { cls: 'pill' }, 'TIPS') : null, a.frn ? h('span', { cls: 'pill' }, 'FRN') : null] },
        { label: '규모', get: (a) => a.offering_bn, fmt: (v) => (ok(v) ? F.bn(v) : '공고 전') },
        { label: '발행일', get: (a) => a.issue_date, fmt: (v) => F.md(v) },
        { label: '상태', align: 'l', get: (a) => a.high_yield, fmt: (v, a) => (ok(v) ? `낙찰 ${F.n(v, 3)}%` : a.tentative ? '잠정' : '공고') }],
        { rows: coupons.slice(0, 16), dense: true })
        : UI.empty('예정된 이표채 입찰이 없습니다', '재무부 잠정 일정을 받지 못했거나 만기 필터에 맞는 입찰이 없습니다.'),
      foot: `7일 T-Bill ${bills.length}건` + (billSum ? ` · ${F.bn(billSum)}` : '') });

    // ── 최근 입찰 결과 ──
    const recent = (FL.auctions.recent || []).filter((a) => ctx.matOk(Number(a.tenor.replace('Y', ''))));
    const resCard = UI.card({ span: 'c7', title: '최근 입찰 결과', flush: true,
      tools: [UI.help('최근 입찰 결과 읽는 법', [['응찰률', '응찰 금액 ÷ 발행 금액입니다. "평소 대비"는 같은 만기의 직전 입찰들 평균과의 차이로, +면 수요가 강했다는 뜻입니다.'],
        ['PD 인수 비율', '프라이머리 딜러가 떠안은 비율입니다. 평소보다 높으면 최종 투자자 수요가 약했다는 뜻입니다.'],
        ['색', '빨강은 금리를 올리는 쪽(약한 수요)입니다: 응찰률이 평소보다 낮거나 PD 인수 비율이 평소보다 높을 때.'],
        ['테일', FL.auctions.tail_note + '.'], ['당일 10년·30년', '입찰일 하루 동안의 10년·30년 금리 변화(bp)입니다.']])],
      body: UI.table([
        { label: '입찰일', align: 'l', get: (a) => a.date, fmt: (v) => F.md(v) },
        { label: '종목', align: 'l', get: (a) => a.tenor, fmt: (v, a) => [v.replace('Y', '년'), a.reopen ? [' ', h('span', { cls: 'pill' }, '리오픈')] : null] },
        { label: '규모', get: (a) => a.size_bn, fmt: (v) => F.bn(v) },
        { label: '낙찰 금리', get: (a) => a.hy, fmt: (v) => F.n(v, 3) + '%' },
        { label: '응찰률', title: '응찰 금액 ÷ 발행 금액', get: (a) => a.btc, fmt: (v) => F.n(v, 2) },
        { label: '평소 대비', title: '같은 만기의 직전 입찰들 평균 응찰률과의 차이. +면 수요가 강했다', get: (a) => a.btc_gap, fmt: (v) => F.s(v, 2), heat: (v) => UI.heat(v, 0.25, true) },
        { label: 'PD 인수 비율', title: '프라이머리 딜러가 가져간 비율. 높으면 최종 수요가 약했다', get: (a) => a.dealer, fmt: (v) => F.n(v, 1) + '%' },
        { label: '평소 대비', get: (a) => a.dealer_dev, fmt: (v) => F.s(v, 1) + '%p', heat: (v) => UI.heat(v, 5) },
        { label: '당일 10년', get: (a) => a.d10, fmt: (v) => F.bp(v), heat: (v) => UI.heat(v, 15) },
        { label: '당일 30년', get: (a) => a.d30, fmt: (v) => F.bp(v), heat: (v) => UI.heat(v, 15) }],
        { rows: recent, dense: true }),
      });

    // ── 순발행과 연준 보유 ──
    const iss = FL.issuance, n = iss.months.length, k0 = Math.max(0, n - 24);
    const out = iss.outstanding;
    const issCard = UI.card({ id: 'issuance', span: 'c6', title: '이표채 순발행', cap: '월별 · 십억 달러',
      tools: [UI.help('이표채 순발행', [['무엇', '매달 새로 발행한 이표채에서 만기 상환분과 연준 보유분 변화를 뺀 값입니다. 민간이 새로 소화해야 했던 물량입니다.'], ['T-Bond', '그중 만기 10년 초과 장기물입니다. 장기물 공급이 늘면 기간 프리미엄을 밀어 올리는 쪽입니다.'], ['잔액', '아래 줄은 시장성 국채 잔액과 T-Bill 비중입니다.']])],
      body: [UI.bars({ cats: iss.months.slice(k0).map((m) => F.ym(m + '-01')), h: 200, unit: '', tipFmt: (v) => F.bn(v), aria: '월별 이표채 순발행',
               series: [{ name: '이표채 전체', color: 'var(--s1)', values: iss.coupon_net_bn.slice(k0) }, { name: '그중 T-Bond', color: 'var(--s2)', values: iss.long_net_bn.slice(k0) }] }),
             h('p', { cls: 'note' }, `잔액 ${F.bn(out.marketable_bn)} · T-Bill ${F.n(iss.bill_share_pct[n - 1], 1)}% · T-Note ${F.bn(out.notes_bn)} · T-Bond ${F.bn(out.bonds_bn)} (${iss.asof})`)],
      alt: () => UI.table([{ label: '월', align: 'l', get: (i) => iss.months[i] }, { label: '이표채 순발행', get: (i) => iss.coupon_net_bn[i], fmt: (v) => F.n(v, 1) },
        { label: 'T-Bond 순발행', get: (i) => iss.long_net_bn[i], fmt: (v) => F.n(v, 1) }, { label: 'T-Bill 비중 (%)', get: (i) => iss.bill_share_pct[i], fmt: (v) => F.n(v, 2) }],
        { rows: iss.months.map((_, i) => i).reverse().slice(0, 24), dense: true }) });
    const soma = FL.soma, sc = UI.cut(soma.dates, ctx.st.period), somaX = soma.dates.slice(sc), somaY = soma.total.slice(sc);
    const somaCard = UI.card({ span: 'c6', title: '연준 보유 국채 (SOMA)', cap: '주별 · 십억 달러',
      tools: [ctx.periodSeg(), UI.help('연준 보유 국채', [['왜 보나', '연준 보유가 줄면(양적 긴축) 그만큼을 민간이 받아야 해서 수급에는 금리를 올리는 쪽입니다.']])],
      body: [UI.line({ x: somaX, series: [{ name: '연준 보유 국채', color: 'var(--s1)', values: somaY }], h: 200, legend: false, tipFmt: (v) => F.bn(v), aria: '연준 보유 국채' }),
             h('p', { cls: 'note' }, `${F.bn(soma.total_bn)} · 3개월 ${F.bnS(soma.chg_3m_bn)} · 1년 ${F.bnS(soma.chg_1y_bn)} (${soma.asof})`)],
      alt: () => UI.seriesTable(somaX, [{ name: '연준 보유 국채 (십억 달러)', values: somaY, fmt: (v) => F.n(v, 0) }], 36) });

    // ── 포지셔닝 ──
    const tenorY = { '2Y': 2, '5Y': 5, '10Y': 10, U10: 10, UB20: 20, UB30: 30 };
    const cf = (FL.cftc || []).filter((c) => ctx.matOk(tenorY[c.key] || 10));
    // 2Y·5Y·10Y 순포지션을 나란히. 5Y는 우리 벨리 오버웨이트와 바로 이어지므로 표시를 단다
    const cfMain = ['2Y', '5Y', '10Y'].map((k) => cf.find((c) => c.key === k)).filter(Boolean);
    const cfCol = { am: 'var(--s1)', lev: 'var(--s2)' };
    const cfCharts = cfMain.length ? [UI.legend([{ name: '자산운용사', color: cfCol.am }, { name: '레버리지 펀드', color: cfCol.lev }]),
      h('div', { cls: 'grid', style: 'margin-top:6px' }, cfMain.map((c) => h('div', { cls: 'c4', style: 'min-width:0' },
        h('p', { cls: 'note', style: 'margin:0 0 4px;color:var(--ink2)' }, `${c.key} 순포지션 (롱−숏) · 최근 3년 `,
          c.key === '5Y' ? h('span', { cls: 'pill acc' }, '벨리') : null),
        UI.line({ x: c.dates, h: 180, zero: true, legend: false, tipFmt: (v) => F.s(v, 0), unit: '천', aria: c.name + ' 순포지션',
          series: [{ name: '자산운용사', color: cfCol.am, values: c.am_s }, { name: '레버리지 펀드', color: cfCol.lev, values: c.lev_s }] }))))] : [];
    const who = (key, label) => [
      { label: label + ' 순포지션', get: (c) => c[key].net_k, fmt: (v) => F.s(v, 0) },
      { label: '1주', get: (c) => c[key].w1_k, fmt: (v) => F.s(v, 0), heat: (v) => UI.heat(v, 200) },
      { label: '3년 백분위', get: (c) => c[key].pct3y, fmt: (v) => F.n(v, 0), heat: (v) => UI.heatPct(v) }];
    const cfCard = UI.card({ id: 'positioning', span: 'c12', title: '포지셔닝 (CFTC 국채선물)', cap: cf.length ? `${cf[0].date} · 천 계약` : '주 1회',
      tools: [UI.scaleKey('매도 쪽', '매수 쪽'), UI.help('포지셔닝 읽는 법', [['자료', 'CFTC 국채선물 보고서(주 1회, 화요일 기준)입니다. 단위는 천 계약입니다.'],
        ['순포지션', '롱(매수) 계약 수에서 숏(매도) 계약 수를 뺀 값입니다. 0보다 크면 매수 쪽, 작으면 매도 쪽으로 기울었습니다.'], ['차트', '2Y·5Y·10Y 선물의 순포지션을 나란히 그렸습니다. 5Y는 우리 벨리 오버웨이트와 직접 이어지는 만기입니다.'], ['3년 백분위', '지금 순포지션이 지난 3년 가운데 어디쯤인지입니다. 100에 가까울수록 매수 쪽으로 치우쳤습니다.'],
        ['주의', '레버리지 펀드의 순매도는 대부분 현물 국채를 사고 선물을 파는 베이시스 거래의 선물 쪽 다리입니다. 순매도가 크다는 것만으로 금리 상승에 베팅했다고 읽으면 안 됩니다.']])],
      body: cf.length ? [UI.table([{ label: '계약', align: 'l', get: (c) => c.name }, { label: '미결제 약정', get: (c) => c.oi_k, fmt: (v) => F.n(v, 0) }]
        .concat(who('am', '자산운용사'), who('lev', '레버리지 펀드'), who('dealer', '딜러')),
        { rows: cf, dense: true }), h('div', { style: 'height:14px' })].concat(cfCharts)
        : UI.empty('포지션 자료가 없습니다', 'CFTC 보고서를 받지 못했거나 만기 필터에 맞는 계약이 없습니다.'),
    });

    // ── 레포·펀딩 ──
    const fu = FL.funding;
    const alarm = h('span', { cls: 'status ' + (fu.alarm_on ? 'crit' : 'good') }, h('i'), fu.alarm_on ? '자금시장 경보 켜짐' : '자금시장 경보 꺼짐');
    const sofr = ctx.lineOf([{ key: 'sofr_iorb', name: 'SOFR − IORB', color: 'var(--s1)' }, { key: 'effr_iorb', name: 'EFFR − IORB', color: 'var(--s2)' }],
      { h: 210, unit: 'bp', zero: true, tipFmt: (v) => F.s(v, 0), refs: [{ y: fu.alarm_bp, label: `경보 기준 +${fu.alarm_bp}bp` }], aria: 'SOFR와 EFFR의 IORB 대비 차이' });
    const fundTbl = UI.table([{ label: '지표', align: 'l', get: (r) => r.label },
        { label: '수준', get: (r) => r.level, fmt: (v, r) => (r.unit === '%' ? F.n(v, 2) + '%' : r.unit === 'bp' ? F.s(v, 0) + 'bp' : F.bn(v)) },
        { label: '1주', get: (r) => r.w1, fmt: (v, r) => (r.chg_unit === 'bp' ? F.s(v, 0) : F.s(v * 10, 0) + '억') },
        { label: '1달', get: (r) => r.m1, fmt: (v, r) => (r.chg_unit === 'bp' ? F.s(v, 0) : F.s(v * 10, 0) + '억') },
        { label: '3년 백분위', get: (r) => r.pct3y, fmt: (v) => F.n(v, 0), heat: (v) => UI.heatPct(v) },
        { label: '기준일', get: (r) => r.date, fmt: (v) => F.md(v) }], { rows: fu.rows, dense: true });
    const fundCard = UI.card({ id: 'funding', span: 'c12', title: '레포·펀딩', cap: `${fu.alarm_days}영업일 평균 SOFR − IORB ${F.s(fu.fund_avg_bp, 1)}bp`,
      tools: [ctx.periodSeg(), alarm, UI.help('레포·펀딩 읽는 법', [['차트', 'SOFR(레포 금리)와 EFFR(연방기금 금리)이 IORB(지급준비금 이자율)보다 얼마나 높은지(bp)입니다. 0보다 크게 오르면 지급준비금이 빠듯하다는 신호입니다.'],
        ['경보', `SOFR − IORB의 ${fu.alarm_days}영업일 평균이 +${fu.alarm_bp}bp를 넘으면 켜집니다. 지금 평균은 ${F.s(fu.fund_avg_bp, 1)}bp입니다.`],
        ['표 단위', '금리 변화는 bp, 잔액 변화는 억 달러입니다. 3년 백분위가 80 이상이면 빠듯한 편으로 봅니다.']])],
      body: [h('div', { cls: 'grid' }, h('div', { cls: 'c6' }, sofr.chart), h('div', { cls: 'c6' }, fundTbl))], alt: sofr.alt });

    // 사실 요약 (두 번째 소제목)
    const sofrRow = fu.rows.find((r) => r.key === 'sofr_minus_rr_bp');
    const sep = () => h('span', { cls: 'dot' }, '·');

    // 결론 한 줄 (데스크 코멘트형): 공급(점수표의 수급 점수) + 최근 입찰 수요 → 수급 방향, 그리고 펀딩
    const s4 = D.score.live.s4_supply, dm = FL.demand || {}, sec4 = D.score.sections.find((x) => x.key === 's4_supply');
    const sup = s4 > 0 ? 'up' : s4 < 0 ? 'down' : 'flat', dem = dm.state || 'normal';
    const supPush = { up: 1, down: -1, flat: 0 }[sup], demPush = { weak: 1, strong: -1, normal: 0 }[dem] || 0;   // +면 금리를 올리는 쪽
    const net = supPush + demPush;
    const verdict = net > 0 ? '수급 약세' : net < 0 ? '수급 강세' : '수급 중립';
    const supW = { up: '장기물 공급 확대', down: '장기물 공급 축소', flat: '장기물 공급 보합' }[sup];
    const demW = { weak: '입찰 수요 부진', strong: '입찰 수요 견조', normal: '입찰 수요 평이' }[dem] || '입찰 수요 평이';
    const join = supPush && demPush && supPush !== demPush ? [' ', h('span', { cls: 'vs' }, 'vs'), ' '] : [' ', h('span', { cls: 'vs' }, '+'), ' '];
    const tight = sofrRow && sofrRow.pct3y >= 80;
    const fundW = fu.alarm_on ? '펀딩 경보' : tight ? '펀딩 타이트' : '펀딩 안정';
    const title = h('span', null, h('b', null, verdict), ': ', supW, join, demW, sep(), h('b', null, fundW),
      sofrRow && ok(sofrRow.pct3y) ? [' ', h('span', { cls: 'n' }, `(3Y ${F.n(sofrRow.pct3y, 0)}%ile)`)] : null);
    const weekTerms = week.map((a) => { const m = /(\d+)-(Year|Month)/.exec(a.term); return m ? m[1] + (m[2] === 'Year' ? 'Y' : 'M') : a.term; });
    const lead = h('span', null, '7일 내 이표채 입찰 ', h('b', null, weekTerms.length ? weekTerms.join('·') : '없음'),
      weekSum ? ` (${F.bn(weekSum)})` : null,
      sofrRow ? [sep(), 'SOFR–IORB ', h('b', null, F.s(sofrRow.level, 0) + 'bp'), ` (경보 +${fu.alarm_bp}bp)`] : null,
      ok(dm.avg_gap) ? [sep(), '응찰률 평소 대비 ', h('b', null, F.s(dm.avg_gap, 2))] : null);

    const why = [`장기물 공급 점수 ${F.s(s4, 0)}${sec4 && sec4.live ? ' (' + sec4.live.word_ko + ')' : ''}`,
      ok(dm.avg_gap) ? `최근 입찰 ${dm.n}건의 응찰률이 평소보다 평균 ${F.n(Math.abs(dm.avg_gap), 2)} ${dm.avg_gap < 0 ? '낮음' : '높음'} (2010년 이후 ${dm.avg_gap < 0 ? '하위 ' + F.n(dm.pct_hist, 0) : '상위 ' + F.n(100 - dm.pct_hist, 0)}%, 하위 25%부터 약함·상위 25%부터 강함으로 봄)` : null,
      sofrRow ? `SOFR − IORB의 3년 백분위 ${F.n(sofrRow.pct3y, 0)} (80부터 빠듯한 편으로 봄)` : null].filter(Boolean).join(' · ');
    const hero = { name: 'Supply & Funding',
      status: [{ text: verdict, tone: net > 0 ? 'warn' : net < 0 ? 'good' : '' }, { text: fundW, tone: fu.alarm_on ? 'bad' : tight ? 'warn' : 'good' }],
      kpis: [{ lab: 'Coupon Auctions (7D)', val: weekSum ? F.bn(weekSum) : weekTerms.length ? String(weekTerms.length) : '없음', unit: !weekSum && weekTerms.length ? '건' : '', note: weekTerms.length ? weekTerms.join(' · ') + (weekSum ? '' : ' · 발행 규모 미정') : '7일 안 이표채 입찰 없음' },
        { lab: 'SOFR − IORB', val: sofrRow ? F.s(sofrRow.level, 0) : '–', unit: 'bp', bar: sofrRow && ok(sofrRow.pct3y) ? sofrRow.pct3y / 100 : null,
          note: sofrRow ? `3년 ${F.n(sofrRow.pct3y, 0)}%ile · 경보 +${fu.alarm_bp}bp` : '' },
        { lab: 'Bid-to-Cover Gap', val: ok(dm.avg_gap) ? F.s(dm.avg_gap, 2) : '–', unit: '', note: ok(dm.avg_gap) ? `최근 ${dm.n}건 응찰률 − 평소` : '입찰 자료 없음' }] };
    return { title, lead, deskNote: true, usOnly: true, hero,
      help: UI.help('이 결론의 근거', [['근거', why + '.'],
        ['말 풀이', '수급 약세는 장기 금리를 올리는 쪽, 강세는 내리는 쪽입니다. IORB는 지급준비금 이자율, SOFR는 국채 담보 익일물 레포 금리입니다. %ile은 지난 3년 가운데 백분위로, 80 이상이면 펀딩 타이트로 봅니다.'], ['주의', '수급 신호는 과거에 커브 방향을 잘 맞히지 못했으므로 예측이 아니라 지금 상태의 요약으로 읽으세요.'], ['자료', '입찰은 재무부, 포지션은 CFTC(주 1회), 조달 금리는 뉴욕 연준과 FRED 자료입니다.']]),
      tabs: [['auctions', '입찰·발행 캘린더'], ['issuance', '순발행'], ['positioning', '포지셔닝'], ['funding', '레포·펀딩']],
      pages: { auctions: [upCard, resCard], issuance: [issCard, somaCard], positioning: [cfCard], funding: [fundCard] } };
  };
})();
