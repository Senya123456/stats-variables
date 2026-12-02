/* Lab 2: discrete probability distributions, mean (balance point), SD, event probabilities. */
(function () {
  const { $, rand, pick, practice, fmt, parseAnswer, histogram } = PL;

  const PRESETS = {
    cars: {
      title: 'Cars per household', ctx: 'X = the number of cars owned by a randomly selected household.',
      xLabel: 'X = number of cars', unit: 'cars', many: 'randomly selected many, many households', avg: 'number of cars per household', what: 'the number of cars owned by a randomly selected household',
      rows: [[0, '0.08'], [1, '0.32'], [2, '0.38'], [3, '0.17'], [4, '0.05']], ev: 'ge', k: 2,
    },
    heads: {
      title: 'Heads in 3 coin flips', ctx: 'X = the number of heads when a fair coin is flipped 3 times.',
      xLabel: 'X = number of heads', unit: 'heads', many: 'repeated this many, many times', avg: 'number of heads', what: 'the number of heads in 3 flips',
      rows: [[0, '1/8'], [1, '3/8'], [2, '3/8'], [3, '1/8']], ev: 'ge', k: 1,
    },
    raffle: {
      title: 'Raffle ticket ($2)', ctx: 'X = your net winnings (in dollars) from one $2 raffle ticket: you lose $2 most of the time, net $8 for a small prize, or net $48 for the grand prize.',
      xLabel: 'X = net winnings ($)', unit: 'dollars', many: 'bought many, many tickets', avg: 'net winnings per ticket', what: 'the net winnings on a ticket',
      rows: [[-2, '0.90'], [8, '0.08'], [48, '0.02']], ev: 'gt', k: 0,
    },
    goals: {
      title: 'Goals in a game (one P missing)', ctx: 'X = the number of goals a soccer team scores in a game. One probability is missing. Since the probabilities must sum to 1, you can find it!',
      xLabel: 'X = number of goals', unit: 'goals', many: 'watched many, many games', avg: 'number of goals per game', what: 'the number of goals scored in a game',
      rows: [[0, '0.20'], [1, '0.35'], [2, '0.25'], [3, ''], [4, '0.05']], ev: 'le', k: 1,
    },
    larger: {
      title: 'Larger of two dice', ctx: 'X = the larger of the two numbers when two fair dice are rolled.',
      xLabel: 'X = larger die', unit: '', many: 'rolled the dice many, many times', avg: 'value of the larger die', what: 'the larger of the two dice',
      rows: [[1, '1/36'], [2, '3/36'], [3, '5/36'], [4, '7/36'], [5, '9/36'], [6, '11/36']], ev: 'ge', k: 5,
    },
  };
  const EVS = {
    eq: ['X = k', (x, k) => x === k, (k) => `X = ${k}`],
    le: ['X ≤ k', (x, k) => x <= k, (k) => `X ≤ ${k}`],
    lt: ['X < k', (x, k) => x < k, (k) => `X < ${k}`],
    ge: ['X ≥ k', (x, k) => x >= k, (k) => `X ≥ ${k}`],
    gt: ['X > k', (x, k) => x > k, (k) => `X > ${k}`],
    btw: ['k ≤ X ≤ k₂', (x, k, k2) => x >= k && x <= k2, (k, k2) => `${k} ≤ X ≤ ${k2}`],
  };

  let st;
  function load(key) {
    const p = PRESETS[key];
    st = { key, ...p, rows: p.rows.map(([x, t]) => ({ x, t })), k2: p.k2 ?? p.k + 1 };
  }
  load('cars');

  $('#dr-preset').innerHTML = Object.entries(PRESETS).map(([k, p]) => `<option value="${k}">${p.title}</option>`).join('');
  $('#dr-ev').innerHTML = Object.entries(EVS).map(([k, e]) => `<option value="${k}">${e[0]}</option>`).join('');
  $('#dr-preset').onchange = (e) => { load(e.target.value); render(); };
  $('#dr-ev').onchange = (e) => { st.ev = e.target.value; render(); };
  $('#dr-k').oninput = (e) => { if (e.target.value !== '') { st.k = +e.target.value; renderOut(); } };
  $('#dr-k2').oninput = (e) => { if (e.target.value !== '') { st.k2 = +e.target.value; renderOut(); } };
  $('#dr-add').onclick = () => {
    if (st.rows.length >= 8) return;
    const mx = Math.max(...st.rows.map((r) => r.x));
    st.rows.push({ x: mx + 1, t: '' }); render();
  };
  $('#dr-fill').onclick = () => {
    const blanks = st.rows.filter((r) => r.t.trim() === '');
    if (blanks.length !== 1) return;
    const s = st.rows.reduce((a, r) => a + (r.t.trim() === '' ? 0 : parseAnswer(r.t) || 0), 0);
    blanks[0].t = fmt(1 - s, 4).replace('−', '-');
    render();
  };

  function parsed() {
    const vals = st.rows.map((r) => ({ x: r.x, p: r.t.trim() === '' ? null : parseAnswer(r.t) }));
    const sum = vals.reduce((a, v) => a + (v.p || 0), 0);
    const blanks = vals.filter((v) => v.p === null).length;
    const bad = vals.some((v) => v.p !== null && (v.p < 0 || v.p > 1));
    const dupX = new Set(vals.map((v) => v.x)).size !== vals.length;
    const valid = !blanks && !bad && !dupX && Math.abs(sum - 1) < 1e-6;
    return { vals, sum, blanks, bad, dupX, valid };
  }
  function stats(vals) {
    const mu = vals.reduce((a, v) => a + v.x * v.p, 0);
    const vr = vals.reduce((a, v) => a + (v.x - mu) ** 2 * v.p, 0);
    return { mu, vr, sd: Math.sqrt(vr) };
  }

  /* ---------- table editor ---------- */
  function renderTable() {
    let h = '<thead><tr><th>x</th><th>P(X = x)</th><th></th></tr></thead><tbody>';
    st.rows.forEach((r, i) => {
      h += `<tr><td><input type="number" step="any" data-x="${i}" value="${r.x}"></td>
        <td><input type="text" data-p="${i}" value="${r.t}" placeholder="?"></td>
        <td><button class="x-btn" data-del="${i}" title="remove" ${st.rows.length <= 2 ? 'hidden' : ''}>×</button></td></tr>`;
    });
    $('#dr-table').innerHTML = h + '</tbody>';
  }
  $('#dr-table').addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.x !== undefined && t.value !== '') st.rows[+t.dataset.x].x = +t.value;
    if (t.dataset.p !== undefined) st.rows[+t.dataset.p].t = t.value;
    st.rows.sort((a, b) => a.x - b.x);
    render();
  });
  $('#dr-table').addEventListener('click', (e) => {
    const d = e.target.dataset.del;
    if (d !== undefined) { st.rows.splice(+d, 1); render(); }
  });

  /* ---------- output ---------- */
  const inEv = (x) => EVS[st.ev][1](x, st.k, st.k2);
  function renderOut() {
    const P = parsed();
    const v = $('#dr-valid');
    $('#dr-fill').disabled = P.blanks !== 1;
    if (P.valid) v.innerHTML = `<p class="ok-line">✓ Valid distribution: probabilities sum to 1.</p>`;
    else if (P.dupX) v.innerHTML = `<p class="bad-line">Each value of x can appear only once.</p>`;
    else if (P.bad) v.innerHTML = `<p class="bad-line">Every probability must be between 0 and 1.</p>`;
    else if (P.blanks === 1) v.innerHTML = `<p class="bad-line">One probability is missing. It must be 1 − ${fmt(P.sum)} = <b>${fmt(1 - P.sum)}</b>.</p>`;
    else if (P.blanks) v.innerHTML = `<p class="bad-line">Fill in every probability.</p>`;
    else v.innerHTML = `<p class="bad-line">Not valid: the probabilities sum to ${fmt(P.sum)}, not 1.</p>`;

    $('#dr-context').textContent = st.ctx;
    const vals = P.vals.map((r) => ({ x: r.x, p: r.p ?? 0 }));
    const S = P.valid ? stats(vals) : null;
    histogram($('#dr-chart'), {
      xs: vals.map((r) => r.x), ps: vals.map((r) => r.p), shade: (x) => inEv(x),
      mean: S ? S.mu : undefined, sd: S ? S.sd : undefined, xLabel: st.xLabel,
      tip: (x, p) => `X = ${fmt(x)}<br>P = ${fmt(p)}${inEv(x) ? '<br><i>in the event</i>' : ''}`,
    });
    $('#dr-k').value = st.k; $('#dr-k2').value = st.k2;
    $('#dr-k2').hidden = $('#dr-and').hidden = st.ev !== 'btw';
    $('#dr-ev').value = st.ev;

    if (!S) { $('#dr-calc').innerHTML = `<h3>Calculation</h3><p class="note">Fix the distribution first: it needs to be valid before we can find the mean and standard deviation.</p>`; return; }
    const term = (r) => `${fmt(r.x)}(${fmt(r.p)})`;
    const sq = (r) => `(${fmt(r.x)} − ${fmt(S.mu, 3)})²(${fmt(r.p)})`;
    const hits = vals.filter((r) => inEv(r.x));
    const pev = hits.reduce((a, r) => a + r.p, 0);
    const u = st.unit ? ' ' + st.unit : '';
    let h = '<h3>Calculation</h3>';
    h += `<div class="line">P(${EVS[st.ev][2](st.k, st.k2)}) = ${hits.length ? hits.map((r) => fmt(r.p)).join(' + ') : '0'} = <span class="answer">${fmt(pev)}</span></div>`;
    h += `<p class="note">Add the probabilities of the shaded bars.</p>`;
    h += `<div class="line">μ<sub>X</sub> = E(X) = Σ x·P(x) = ${vals.map(term).join(' + ')} = <span class="answer">${fmt(S.mu)}</span></div>`;
    h += `<div class="line" style="font-size:1rem">σ²<sub>X</sub> = Σ (x − μ)²·P(x) = ${vals.map(sq).join(' + ')} = ${fmt(S.vr)}</div>`;
    h += `<div class="line">σ<sub>X</sub> = √${fmt(S.vr)} = <span class="answer">${fmt(S.sd)}</span></div>`;
    h += `<div class="callout"><b>AP-style interpretations</b><br>
      <b>Mean:</b> If we ${st.many}, the average ${st.avg} would be about ${fmt(S.mu, 2)}${u}.<br>
      <b>SD:</b> ${cap(st.what)} typically varies from the mean of ${fmt(S.mu, 2)}${u} by about ${fmt(S.sd, 2)}${u}.</div>`;
    $('#dr-calc').innerHTML = h;
  }
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  function render() { $('#dr-preset').value = st.key; renderTable(); renderOut(); }
  render();

  /* ---------- practice ---------- */
  function randDist() {
    const n = rand(3, 5), start = rand(0, 2);
    const w = Array(n).fill(1);
    for (let i = n; i < 20; i++) w[rand(0, n - 1)]++;
    return w.map((wi, i) => ({ x: start + i, p: wi / 20 }));
  }
  const tableHtml = (d, hide) => `<table class="mini"><tr><th>x</th>${d.map((r) => `<td>${r.x}</td>`).join('')}</tr><tr><th>P(x)</th>${d.map((r, i) => `<td>${i === hide ? '?' : fmt(r.p)}</td>`).join('')}</tr></table>`;
  practice($('#discrete-practice'), () => {
    const d = randDist(), S = stats(d);
    const kind = pick(['mean', 'mean', 'sd', 'prob', 'prob', 'missing']);
    const show = (ev, k, k2, hide) => () => {
      st = { key: 'cars', title: '', ctx: 'X = a discrete random variable (from the practice question).', xLabel: 'X', unit: '', many: 'observed X many, many times', avg: 'value of X', what: 'the value of X',
        rows: d.map((r, i) => ({ x: r.x, t: i === hide ? '' : fmt(r.p) })), ev: ev || 'ge', k: k ?? d[1].x, k2: k2 ?? d[2].x };
      render(); $('#dr-preset').value = '';
    };
    if (kind === 'mean') return { q: `Find the mean (expected value) of X.${tableHtml(d)}`, ans: S.mu, tol: 0.006, solution: `μ = Σ x·P(x) = <b>${fmt(S.mu)}</b>`, show: show() };
    if (kind === 'sd') return { q: `Find the standard deviation of X.${tableHtml(d)}`, ans: S.sd, tol: 0.01, solution: `σ = √(Σ (x − μ)²·P(x)) = √${fmt(S.vr)} = <b>${fmt(S.sd)}</b>`, show: show() };
    if (kind === 'missing') {
      const hide = rand(0, d.length - 1);
      return { q: `One probability is missing. What is it?${tableHtml(d, hide)}`, ans: d[hide].p, solution: `The probabilities must sum to 1, so the missing one is <b>${fmt(d[hide].p)}</b>.`, show: show(null, null, null, hide) };
    }
    const ev = pick(['le', 'lt', 'ge', 'gt', 'btw']);
    const k = d[rand(1, d.length - 2)].x, k2 = Math.min(k + rand(1, 2), d[d.length - 1].x);
    const pv = d.filter((r) => EVS[ev][1](r.x, k, k2)).reduce((a, r) => a + r.p, 0);
    return { q: `Find P(${EVS[ev][2](k, k2)}).${tableHtml(d)}`, ans: pv, solution: `Add the probabilities for the values that fit: <b>${fmt(pv)}</b>.`, show: show(ev, k, k2) };
  });
})();
