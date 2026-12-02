/* Lab 3: linear transformations (Y = a + bX) and combining independent random variables.
   Start from a mean & SD (typical AP problems) or from a full discrete distribution. */
(function () {
  const { $, rand, pick, seg, practice, fmt, histogram, curves, sdTriangle, niceDomain } = PL;

  const LIB = {
    tickets: { name: 'Tickets sold by a booth in an hour', d: [[0, 0.1], [1, 0.2], [2, 0.3], [3, 0.25], [4, 0.15]] },
    coin2: { name: 'Heads in 2 coin flips', d: [[0, 0.25], [1, 0.5], [2, 0.25]] },
    die: { name: 'One roll of a die', d: [1, 2, 3, 4, 5, 6].map((x) => [x, 1 / 6]) },
    spinner: { name: 'Spinner prize ($0, $5, $10)', d: [[0, 0.5], [5, 0.3], [10, 0.2]] },
    cars: { name: 'Cars per household', d: [[0, 0.08], [1, 0.32], [2, 0.38], [3, 0.17], [4, 0.05]] },
  };
  const st = {
    mode: 'combine', src: 'stats',
    tx: 'tickets', tmu: 2.15, tsd: 1.2, a: -20, b: 5,
    x: 'die', y: 'coin2', mx: 12, sx: 3, my: 8, sy: 4, op: 'sum', ca: 2, cb: 3, n: 2,
  };

  /* ---------- math ---------- */
  const stats = (d) => {
    const mu = d.reduce((s, [x, p]) => s + x * p, 0);
    const vr = d.reduce((s, [x, p]) => s + (x - mu) ** 2 * p, 0);
    return { mu, vr, sd: Math.sqrt(vr) };
  };
  function collapse(pairs) {
    const m = new Map();
    pairs.forEach(([x, p]) => { const k = Math.round(x * 1e6) / 1e6; m.set(k, (m.get(k) || 0) + p); });
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }
  const scale = (D, c) => collapse(D.map(([x, p]) => [c * x, p]));
  const conv = (A, B) => collapse(A.flatMap(([x, p]) => B.map(([y, q]) => [x + y, p * q])));

  /** coefficients of the combination: result = a·X + b·Y, or n copies / n times X */
  function coefs() {
    if (st.op === 'sum') return { a: 1, b: 1 };
    if (st.op === 'diff') return { a: 1, b: -1 };
    if (st.op === 'lin') return { a: st.ca, b: st.cb };
    return null;
  }
  const usesY = () => ['sum', 'diff', 'lin'].includes(st.op);

  /* ---------- labels ---------- */
  const num = (v) => fmt(v, 4);
  const sub = (k) => String(k).split('').map((ch) => '₀₁₂₃₄₅₆₇₈₉'[+ch]).join('');
  function combName() {
    const c = coefs();
    if (c) {
      const t = (k, v) => (k === 1 ? v : k === -1 ? `−${v}` : `${num(k)}${v}`);
      const first = t(c.a, 'X');
      const second = c.b < 0 ? ` − ${t(-c.b, 'Y')}` : ` + ${t(c.b, 'Y')}`;
      return first + second;
    }
    if (st.op === 'copies') return st.n === 2 ? 'X₁ + X₂' : `X₁ + X₂ + … + X${sub(st.n)}`;
    return `${st.n}X`;
  }
  const sw = (c) => `<span class="sw" style="background:${c}"></span>`;

  /* ---------- controls ---------- */
  const libOpts = Object.entries(LIB).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
  ['#cb-tx', '#cb-x', '#cb-y'].forEach((s) => { $(s).innerHTML = libOpts; });
  const numInputs = { '#cb-tmu': 'tmu', '#cb-tsd': 'tsd', '#cb-a': 'a', '#cb-b': 'b', '#cb-mx': 'mx', '#cb-sx': 'sx', '#cb-my': 'my', '#cb-sy': 'sy', '#cb-ca': 'ca', '#cb-cb': 'cb', '#cb-n': 'n' };
  Object.entries(numInputs).forEach(([sel, key]) => {
    $(sel).addEventListener('input', (e) => {
      const v = e.target.value.trim() === '' ? NaN : +e.target.value;
      st[key] = key === 'n' ? Math.round(v) : v;
      render(false);
    });
  });
  // a and b: slider and number box stay in sync (typed values may go past the slider's range)
  [['#cb-a-sl', '#cb-a', 'a'], ['#cb-b-sl', '#cb-b', 'b']].forEach(([sl, box, key]) => {
    $(sl).addEventListener('input', (e) => { st[key] = +e.target.value; $(box).value = st[key]; render(false); });
  });
  $('#cb-tx').onchange = (e) => { st.tx = e.target.value; render(); };
  $('#cb-x').onchange = (e) => { st.x = e.target.value; render(); };
  $('#cb-y').onchange = (e) => { st.y = e.target.value; render(); };
  $('#cb-op').onchange = (e) => { st.op = e.target.value; render(); };

  function syncInputs() {
    Object.entries(numInputs).forEach(([sel, key]) => { $(sel).value = Number.isFinite(st[key]) ? st[key] : ''; });
    $('#cb-tx').value = st.tx; $('#cb-x').value = st.x; $('#cb-y').value = st.y; $('#cb-op').value = st.op;
  }

  /* problems with the inputs, if any */
  function inputError() {
    const bad = (v) => !Number.isFinite(v);
    if (st.mode === 'transform') {
      if (bad(st.a) || bad(st.b)) return 'Enter numbers for a and b.';
      if (st.src === 'stats' && (bad(st.tmu) || bad(st.tsd))) return 'Enter the mean and standard deviation of X.';
      if (st.src === 'stats' && st.tsd < 0) return 'A standard deviation can’t be negative.';
      return null;
    }
    if (st.src === 'stats') {
      if (bad(st.mx) || bad(st.sx) || (usesY() && (bad(st.my) || bad(st.sy)))) return 'Enter the mean and standard deviation of each variable.';
      if (st.sx < 0 || (usesY() && st.sy < 0)) return 'A standard deviation can’t be negative.';
    }
    if (st.op === 'lin' && (bad(st.ca) || bad(st.cb))) return 'Enter numbers for a and b.';
    if (['copies', 'times'].includes(st.op) && (bad(st.n) || st.n < 2 || st.n > 5)) return 'Pick n from 2 to 5.';
    return null;
  }

  /* Keep the transform view's axis steady: X stays put while a and b move Y.
     The axis only changes when X itself changes, Y would leave the view,
     or everything has shrunk into a small corner of it. */
  let tAxis = null, tAxisKey = '';
  function steadyAxis(key, lo, hi) {
    const fits = tAxis && lo >= tAxis[0] && hi <= tAxis[1];
    const tooRoomy = tAxis && (hi - lo) < 0.25 * (tAxis[1] - tAxis[0]);
    if (key !== tAxisKey || !fits || tooRoomy) { tAxis = niceDomain(lo, hi, 0.3); tAxisKey = key; }   // extra headroom so small slider moves fit
    return tAxis;
  }

  /* ---------- transform: Y = a + bX ---------- */
  function renderTransform() {
    const { a, b } = st;
    const eq = `Y = ${num(a)} ${b < 0 ? '−' : '+'} ${num(Math.abs(b))}X`;
    let SX, SY;
    if (st.src === 'dist') {
      const X = LIB[st.tx].d, Y = scale(X, b).map(([y, p]) => [y + a, p]);
      SX = stats(X); SY = stats(Y);
      const vals = [...X, ...Y].map(([v]) => v).concat([SX.mu - SX.sd, SX.mu + SX.sd, SY.mu - SY.sd, SY.mu + SY.sd]);
      const half = 0.5 * Math.max(1, Math.abs(b));
      const axis = steadyAxis(`dist|${st.tx}`, Math.min(...vals) - half, Math.max(...vals) + half);
      drawDists([{ title: `X: ${LIB[st.tx].name}`, d: X, color: 'var(--series-1)' }, { title: eq, d: Y, color: 'var(--series-2)' }], axis);
    } else {
      SX = { mu: st.tmu, sd: st.tsd, vr: st.tsd ** 2 };
      SY = { mu: a + b * st.tmu, sd: Math.abs(b) * st.tsd, vr: b * b * st.tsd ** 2 };
      $('#cb-charts').innerHTML = '<div id="cb-curves"></div><p class="hint">Curves are drawn bell-shaped just to show center (dot) and spread (bracket = 1σ). The rules work for any shape.</p>';
      const axis = steadyAxis(`stats|${st.tmu}|${st.tsd}`, Math.min(SX.mu - 3.5 * SX.sd, SY.mu - 3.5 * SY.sd), Math.max(SX.mu + 3.5 * SX.sd, SY.mu + 3.5 * SY.sd));
      curves($('#cb-curves'), [{ title: 'X', color: 'var(--series-1)', mu: SX.mu, sd: SX.sd }, { title: eq, color: 'var(--series-2)', mu: SY.mu, sd: SY.sd }], { domain: axis });
    }
    $('#cb-tctx').innerHTML = st.src === 'stats'
      ? 'Try a textbook example: X = temperature in °C with μ = 20, σ = 5, converted to °F with a = 32, b = 1.8.'
      : (st.tx === 'tickets' ? 'Context: each ticket earns $5 and the booth costs $20 to run, so profit = 5X − 20 (a = −20, b = 5).' : 'Try b = 1 (shift only), a = 0 (stretch only), or a negative b (flip).');
    $('#cb-calc').innerHTML = `<h3>Calculation</h3>
      <div class="line">μ<sub>Y</sub> = a + b·μ<sub>X</sub> = ${num(a)} + ${num(b)}(${fmt(SX.mu, 4)}) = <span class="answer">${fmt(SY.mu)}</span></div>
      <div class="line">σ<sub>Y</sub> = |b|·σ<sub>X</sub> = ${num(Math.abs(b))}(${fmt(SX.sd, 4)}) = <span class="answer">${fmt(SY.sd)}</span></div>
      <p class="note">Adding a constant a shifts the center but does <b>not</b> change σ. Multiplying by b scales the center <b>and</b> the spread by |b|.${b < 0 ? ' A negative b flips the distribution (its shape is mirrored).' : ' The shape stays the same.'}</p>
      <div class="callout">Variance: σ²<sub>Y</sub> = b²·σ²<sub>X</sub> = ${fmt(b * b)}(${fmt(SX.vr, 4)}) = ${fmt(SY.vr)}.</div>`;
  }

  /* ---------- combine ---------- */
  function renderCombine() {
    const c = coefs(), name = combName();
    let SX, SY, SR;
    const vis = [];
    if (st.src === 'dist') {
      const X = LIB[st.x].d, Y = LIB[st.y].d;
      let R;
      if (c) R = conv(scale(X, c.a), scale(Y, c.b));
      else if (st.op === 'copies') { R = X; for (let i = 1; i < st.n; i++) R = conv(R, X); }
      else R = scale(X, st.n);
      SX = stats(X); SY = stats(Y); SR = stats(R);
      vis.push({ title: `X: ${LIB[st.x].name}`, d: X, color: 'var(--series-1)' });
      if (c) vis.push({ title: `Y: ${LIB[st.y].name}`, d: Y, color: 'var(--series-2)' });
      vis.push({ title: name, d: R, color: 'var(--series-3)' });
      drawDists(vis);
    } else {
      SX = { mu: st.mx, sd: st.sx, vr: st.sx ** 2 };
      SY = { mu: st.my, sd: st.sy, vr: st.sy ** 2 };
      if (c) SR = { mu: c.a * SX.mu + c.b * SY.mu, vr: c.a ** 2 * SX.vr + c.b ** 2 * SY.vr };
      else if (st.op === 'copies') SR = { mu: st.n * SX.mu, vr: st.n * SX.vr };
      else SR = { mu: st.n * SX.mu, vr: st.n ** 2 * SX.vr };
      SR.sd = Math.sqrt(SR.vr);
      const rows = [{ title: 'X', color: 'var(--series-1)', mu: SX.mu, sd: SX.sd }];
      if (c) rows.push({ title: 'Y', color: 'var(--series-2)', mu: SY.mu, sd: SY.sd });
      rows.push({ title: name, color: 'var(--series-3)', mu: SR.mu, sd: SR.sd });
      $('#cb-charts').innerHTML = '<div id="cb-curves"></div><p class="hint">Curves are drawn bell-shaped just to show center (dot) and spread (bracket = 1σ). The rules work for any shape.</p>';
      curves($('#cb-curves'), rows);
    }
    // right-triangle picture of "variances add"
    if (c || (st.op === 'copies' && st.n === 2)) {
      const legA = c ? Math.abs(c.a) * SX.sd : SX.sd, legB = c ? Math.abs(c.b) * SY.sd : SX.sd;
      const la = c && Math.abs(c.a) !== 1 ? `|a|σ_X` : 'σ_X', lb = c ? (Math.abs(c.b) !== 1 ? '|b|σ_Y' : 'σ_Y') : 'σ_X';
      $('#cb-charts').insertAdjacentHTML('beforeend', '<h3 class="sub">Why variances add</h3><div id="cb-tri"></div>');
      sdTriangle($('#cb-tri'), { legA, legB, labelA: la.replace('_X', 'X').replace('_Y', 'Y'), labelB: lb.replace('_X', 'X').replace('_Y', 'Y'), labelC: `σ of ${name}` });
    }

    const mX = fmt(SX.mu, 4), mY = fmt(SY.mu, 4), vX = fmt(SX.vr, 4), vY = fmt(SY.vr, 4);
    let h = '<h3>Calculation</h3>';
    if (c) {
      const showA = c.a === 1 ? '' : `${num(c.a)}·`, sign = c.b < 0 ? '−' : '+', showB = Math.abs(c.b) === 1 ? '' : `${num(Math.abs(c.b))}·`;
      h += `<div class="line">μ = ${showA}μ<sub>X</sub> ${sign} ${showB}μ<sub>Y</sub> = ${showA}${mX} ${sign} ${showB}${mY} = <span class="answer">${fmt(SR.mu)}</span></div>`;
      const aSq = c.a ** 2 === 1 ? '' : `${fmt(c.a ** 2)}·`, bSq = c.b ** 2 === 1 ? '' : `${fmt(c.b ** 2)}·`;
      h += `<div class="line">σ² = ${aSq}σ²<sub>X</sub> <b>+</b> ${bSq}σ²<sub>Y</sub> = ${aSq}${vX} + ${bSq}${vY} = ${fmt(SR.vr)}</div>`;
      h += `<div class="line">σ = √${fmt(SR.vr)} = <span class="answer">${fmt(SR.sd)}</span></div>`;
      const wrong = Math.abs(c.a) * SX.sd + Math.abs(c.b) * SY.sd;
      h += `<div class="callout bad"><b>Common mistakes:</b> adding the SDs (${fmt(wrong)}) is <b>wrong</b>: SDs don’t add; variances do.
        ${c.b < 0 ? ' Subtracting variances is wrong too: subtracting a random amount adds <b>more</b> uncertainty, so the variances still add.' : ''}
        ${st.op === 'lin' ? ' The coefficients get <b>squared</b> in the variance.' : ''}
        This only works because X and Y are <b>independent</b>.</div>`;
    } else if (st.op === 'copies') {
      h += `<div class="line">μ = ${st.n}·μ<sub>X</sub> = ${st.n}(${mX}) = <span class="answer">${fmt(SR.mu)}</span></div>`;
      h += `<div class="line">σ² = ${Array(st.n).fill('σ²<sub>X</sub>').join(' + ')} = ${st.n}(${vX}) = ${fmt(SR.vr)} &nbsp; σ = <span class="answer">${fmt(SR.sd)}</span></div>`;
      h += `<div class="callout">Compare with <b>${st.n}X</b>: same mean, but σ = ${st.n}σ<sub>X</sub> = ${fmt(st.n * SX.sd)}. Independent values partly cancel each other’s ups and downs, so the sum of ${st.n} separate values is less spread out.</div>`;
    } else {
      h += `<div class="line">μ = ${st.n}·μ<sub>X</sub> = ${st.n}(${mX}) = <span class="answer">${fmt(SR.mu)}</span></div>`;
      h += `<div class="line">σ = ${st.n}·σ<sub>X</sub> = ${st.n}(${fmt(SX.sd, 4)}) = <span class="answer">${fmt(SR.sd)}</span> &nbsp; (σ² = ${st.n ** 2}·σ²<sub>X</sub> = ${fmt(SR.vr)})</div>`;
      h += `<div class="callout">Compare with <b>X₁ + … + X${sub(st.n)}</b> (${st.n} independent values): same mean, but σ = √${st.n}·σ<sub>X</sub> = ${fmt(Math.sqrt(st.n) * SX.sd)}. Multiplying one value by ${st.n} multiplies its ups and downs by ${st.n}.</div>`;
    }
    $('#cb-calc').innerHTML = h;
  }

  function drawDists(items, axis) {
    const all = items.flatMap((it) => it.d.map(([x]) => x));
    const dom = axis || [Math.min(...all), Math.max(...all)];
    const box = $('#cb-charts');
    box.innerHTML = items.map((it, i) => `<div class="mini-chart"><div class="mini-title">${sw(it.color)}${it.title}</div><div id="cb-c${i}"></div></div>`).join('');
    items.forEach((it, i) => {
      const S = stats(it.d);
      histogram($(`#cb-c${i}`), { xs: it.d.map(([x]) => x), ps: it.d.map(([, p]) => p), color: it.color, domain: dom, fixed: !!axis, mean: S.mu, sd: S.sd, height: 200, label: it.title });
    });
  }

  function render(sync = true) {
    seg($('#cb-mode'), [['transform', 'Y = a + bX'], ['combine', 'Combine X and Y']], st.mode, (m) => { st.mode = m; render(); });
    seg($('#cb-src'), [['stats', 'Mean & SD'], ['dist', 'A distribution']], st.src, (s) => { st.src = s; render(); });
    $('#cb-transform').hidden = st.mode !== 'transform';
    $('#cb-combine').hidden = st.mode !== 'combine';
    document.querySelectorAll('#lab-combine .src-dist').forEach((e) => { e.hidden = st.src !== 'dist'; });
    document.querySelectorAll('#lab-combine .src-stats').forEach((e) => { e.hidden = st.src !== 'stats'; });
    document.querySelectorAll('#lab-combine .cb-yfield').forEach((e) => { e.hidden = !usesY(); });
    $('#cb-ab').hidden = st.op !== 'lin';
    $('#cb-nrow').hidden = !['copies', 'times'].includes(st.op);
    if (sync) syncInputs();
    if (Number.isFinite(st.a)) $('#cb-a-sl').value = st.a;
    if (Number.isFinite(st.b)) $('#cb-b-sl').value = st.b;
    const err = inputError();
    if (err) { $('#cb-calc').innerHTML = `<h3>Calculation</h3><p class="note">${err}</p>`; return; }
    if (st.mode === 'transform') renderTransform(); else renderCombine();
  }
  render();

  /* ---------- practice ---------- */
  const tolFor = (v) => Math.max(0.01, 0.005 * Math.abs(v));
  const load = (patch) => () => { Object.assign(st, patch); render(); };
  practice($('#combine-practice'), () => {
    const kind = pick(['lin', 'lin', 'sum', 'diff', 'twodouble']);
    if (kind === 'lin') {
      const mu = rand(20, 60) / 10, sd = rand(5, 20) / 10, b = pick([2, 3, 4, 5, 10]), a = -pick([5, 10, 15, 20, 25]);
      const askSd = Math.random() < 0.5;
      const ans = askSd ? b * sd : a + b * mu;
      return {
        q: `The number of tickets X a booth sells per hour has mean ${mu} and standard deviation ${sd}. Each ticket earns $${b} and the booth costs $${-a} per hour, so profit is P = ${b}X − ${-a}. Find the <b>${askSd ? 'standard deviation' : 'mean'}</b> of P.`,
        ans, tol: tolFor(ans),
        solution: askSd ? `σ<sub>P</sub> = |${b}|·${sd} = <b>${fmt(ans)}</b> (subtracting ${-a} doesn’t change spread).` : `μ<sub>P</sub> = ${b}(${mu}) − ${-a} = <b>${fmt(ans)}</b>`,
        show: load({ mode: 'transform', src: 'stats', tmu: mu, tsd: sd, a, b }),
      };
    }
    if (kind === 'sum' || kind === 'diff') {
      const [m1, s1, m2, s2] = [rand(10, 30), rand(2, 6), rand(5, 20), rand(2, 6)];
      const askSd = Math.random() < 0.6, plus = kind === 'sum';
      const ans = askSd ? Math.sqrt(s1 * s1 + s2 * s2) : plus ? m1 + m2 : m1 - m2;
      const story = plus
        ? `Task A takes X minutes (mean ${m1}, SD ${s1}) and task B takes Y minutes (mean ${m2}, SD ${s2}), independently. Let T = X + Y be the total time.`
        : `Maria’s commute X has mean ${m1} min (SD ${s1}); Juan’s commute Y has mean ${m2} min (SD ${s2}), independently. Let D = X − Y.`;
      return {
        q: `${story} Find the <b>${askSd ? 'standard deviation' : 'mean'}</b> of ${plus ? 'T' : 'D'}.`,
        ans, tol: tolFor(ans),
        solution: askSd ? `Variances add: σ = √(${s1}² + ${s2}²) = √${s1 * s1 + s2 * s2} = <b>${fmt(ans)}</b>` : `μ = ${m1} ${plus ? '+' : '−'} ${m2} = <b>${ans}</b>`,
        show: load({ mode: 'combine', src: 'stats', mx: m1, sx: s1, my: m2, sy: s2, op: kind }),
      };
    }
    const m = rand(40, 60), s = rand(2, 8), two = Math.random() < 0.5;
    const ans = two ? Math.SQRT2 * s : 2 * s;
    return {
      q: two
        ? `The weight of a randomly chosen bag of chips has mean ${m} g and SD ${s} g. Two bags are chosen independently. What is the SD of their <b>total</b> weight?`
        : `The weight of a randomly chosen bag of chips has mean ${m} g and SD ${s} g. A recipe uses a single bag’s weight <b>times 2</b>. What is the SD of 2X?`,
      ans, tol: tolFor(ans),
      solution: two ? `X₁ + X₂: σ = √(${s}² + ${s}²) = <b>${fmt(ans)}</b> g` : `2X: σ = 2·${s} = <b>${ans}</b> g`,
      show: load({ mode: 'combine', src: 'stats', mx: m, sx: s, op: two ? 'copies' : 'times', n: 2 }),
    };
  });
})();
