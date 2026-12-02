/* Lab 3: linear transformations (Y = a + bX) and combining independent random variables. */
(function () {
  const { $, rand, pick, seg, practice, fmt, histogram } = PL;

  const LIB = {
    tickets: { name: 'Tickets sold by a booth in an hour', d: [[0, 0.1], [1, 0.2], [2, 0.3], [3, 0.25], [4, 0.15]] },
    coin2: { name: 'Heads in 2 coin flips', d: [[0, 0.25], [1, 0.5], [2, 0.25]] },
    die: { name: 'One roll of a die', d: [1, 2, 3, 4, 5, 6].map((x) => [x, 1 / 6]) },
    spinner: { name: 'Spinner prize ($0, $5, $10)', d: [[0, 0.5], [5, 0.3], [10, 0.2]] },
    cars: { name: 'Cars per household', d: [[0, 0.08], [1, 0.32], [2, 0.38], [3, 0.17], [4, 0.05]] },
  };
  const st = { mode: 'transform', tx: 'tickets', a: -20, b: 5, x: 'die', y: 'coin2', op: 'sum' };

  const opts = Object.entries(LIB).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
  ['#cb-tx', '#cb-x', '#cb-y'].forEach((s) => { $(s).innerHTML = opts; });
  $('#cb-tx').onchange = (e) => { st.tx = e.target.value; render(); };
  $('#cb-x').onchange = (e) => { st.x = e.target.value; render(); };
  $('#cb-y').onchange = (e) => { st.y = e.target.value; render(); };
  $('#cb-op').onchange = (e) => { st.op = e.target.value; render(); };
  $('#cb-a').oninput = (e) => { st.a = +e.target.value; render(); };
  $('#cb-b').oninput = (e) => { st.b = +e.target.value; render(); };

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
  const conv = (A, B, sign) => collapse(A.flatMap(([x, p]) => B.map(([y, q]) => [x + sign * y, p * q])));

  function drawSet(items) {
    const all = items.flatMap((it) => it.d.map(([x]) => x));
    const dom = [Math.min(...all), Math.max(...all)];
    const box = $('#cb-charts');
    box.innerHTML = items.map((it, i) => `<div class="mini-chart"><div class="mini-title"><i class="sw" style="background:${it.color}"></i>${it.title}</div><div id="cb-c${i}"></div></div>`).join('');
    items.forEach((it, i) => {
      const S = stats(it.d);
      histogram($(`#cb-c${i}`), {
        xs: it.d.map(([x]) => x), ps: it.d.map(([, p]) => p), color: it.color,
        domain: dom, mean: S.mu, sd: S.sd, height: 200, label: it.title,
      });
    });
  }

  function renderTransform() {
    const X = LIB[st.tx].d, SX = stats(X);
    const Y = collapse(X.map(([x, p]) => [st.a + st.b * x, p])), SY = stats(Y);
    $('#cb-a').value = st.a; $('#cb-b').value = st.b;
    $('#cb-a-out').textContent = fmt(st.a); $('#cb-b-out').textContent = fmt(st.b);
    $('#cb-tctx').innerHTML = st.tx === 'tickets' ? 'Context: each ticket earns $5 and the booth costs $20 to run, so profit = 5X − 20 (a = −20, b = 5).' : 'Try b = 1 (shift only), a = 0 (stretch only), or a negative b (flip).';
    const eq = `Y = ${fmt(st.a)} ${st.b < 0 ? '−' : '+'} ${fmt(Math.abs(st.b))}X`;
    drawSet([
      { title: `X: ${LIB[st.tx].name}`, d: X, color: 'var(--series-1)' },
      { title: eq, d: Y, color: 'var(--series-2)' },
    ]);
    const bb = Math.abs(st.b);
    let h = `<h3>Calculation</h3>
      <div class="line">μ<sub>Y</sub> = a + b·μ<sub>X</sub> = ${fmt(st.a)} + ${fmt(st.b)}(${fmt(SX.mu, 3)}) = <span class="answer">${fmt(SY.mu)}</span></div>
      <div class="line">σ<sub>Y</sub> = |b|·σ<sub>X</sub> = ${fmt(bb)}(${fmt(SX.sd, 3)}) = <span class="answer">${fmt(SY.sd)}</span></div>
      <p class="note">The constant a shifts the center but does <b>not</b> change σ. Multiplying by b scales the center <b>and</b> the spread by |b|.${st.b < 0 ? ' A negative b flips the distribution (the shape is mirrored).' : ' The shape stays the same.'}</p>`;
    h += `<div class="callout">Variance: σ²<sub>Y</sub> = b²·σ²<sub>X</sub> = ${fmt(st.b * st.b)}(${fmt(SX.vr, 3)}) = ${fmt(SY.vr)}.</div>`;
    $('#cb-calc').innerHTML = h;
  }

  function renderCombine() {
    const X = LIB[st.x].d, Y = LIB[st.y].d, SX = stats(X), SY = stats(Y);
    let R, title, items;
    if (st.op === 'sum') { R = conv(X, Y, 1); title = 'X + Y'; }
    if (st.op === 'diff') { R = conv(X, Y, -1); title = 'X − Y'; }
    if (st.op === 'two') { R = conv(X, X, 1); title = 'X₁ + X₂'; }
    if (st.op === 'double') { R = collapse(X.map(([x, p]) => [2 * x, p])); title = '2X'; }
    const SR = stats(R);
    const usesY = st.op === 'sum' || st.op === 'diff';
    $('#cb-y').closest('.field').hidden = !usesY;
    items = [{ title: `X: ${LIB[st.x].name}`, d: X, color: 'var(--series-1)' }];
    if (usesY) items.push({ title: `Y: ${LIB[st.y].name}`, d: Y, color: 'var(--series-2)' });
    items.push({ title, d: R, color: 'var(--series-3)' });
    drawSet(items);

    const mX = fmt(SX.mu, 3), mY = fmt(SY.mu, 3), vX = fmt(SX.vr, 3), vY = fmt(SY.vr, 3);
    let h = '<h3>Calculation</h3>';
    if (usesY) {
      const s = st.op === 'sum' ? '+' : '−';
      h += `<div class="line">μ<sub>X ${s} Y</sub> = μ<sub>X</sub> ${s} μ<sub>Y</sub> = ${mX} ${s} ${mY} = <span class="answer">${fmt(SR.mu)}</span></div>`;
      h += `<div class="line">σ²<sub>X ${s} Y</sub> = σ²<sub>X</sub> <b>+</b> σ²<sub>Y</sub> = ${vX} + ${vY} = ${fmt(SR.vr)}</div>`;
      h += `<div class="line">σ<sub>X ${s} Y</sub> = √${fmt(SR.vr)} = <span class="answer">${fmt(SR.sd)}</span></div>`;
      h += `<div class="callout bad"><b>Common mistakes:</b> σ<sub>X</sub> + σ<sub>Y</sub> = ${fmt(SX.sd + SY.sd)} is <b>wrong</b> (SDs don’t add; variances do).
        ${st.op === 'diff' ? ` And σ²<sub>X</sub> − σ²<sub>Y</sub> is wrong too: subtracting a random amount adds <b>more</b> uncertainty, so variances still add.` : ''}
        This only works because X and Y are <b>independent</b>.</div>`;
    } else if (st.op === 'two') {
      h += `<div class="line">μ<sub>X₁+X₂</sub> = μ<sub>X</sub> + μ<sub>X</sub> = <span class="answer">${fmt(SR.mu)}</span></div>`;
      h += `<div class="line">σ<sub>X₁+X₂</sub> = √(σ²<sub>X</sub> + σ²<sub>X</sub>) = √(${vX} + ${vX}) = <span class="answer">${fmt(SR.sd)}</span></div>`;
      h += `<div class="callout">Compare with <b>2X</b>: same mean, but σ<sub>2X</sub> = 2σ<sub>X</sub> = ${fmt(2 * SX.sd)}. Two independent values partly cancel out each other’s ups and downs, so X₁ + X₂ is less spread out.</div>`;
    } else {
      h += `<div class="line">μ<sub>2X</sub> = 2μ<sub>X</sub> = 2(${mX}) = <span class="answer">${fmt(SR.mu)}</span></div>`;
      h += `<div class="line">σ<sub>2X</sub> = 2σ<sub>X</sub> = 2(${fmt(SX.sd, 3)}) = <span class="answer">${fmt(SR.sd)}</span></div>`;
      h += `<div class="callout">Compare with <b>X₁ + X₂</b> (two independent values): same mean, but σ = √2·σ<sub>X</sub> = ${fmt(Math.SQRT2 * SX.sd)}. Doubling one value doubles its ups and downs.</div>`;
    }
    $('#cb-calc').innerHTML = h;
  }

  function render() {
    seg($('#cb-mode'), [['transform', 'Y = a + bX'], ['combine', 'Combine X and Y']], st.mode, (m) => { st.mode = m; render(); });
    $('#cb-transform').hidden = st.mode !== 'transform';
    $('#cb-combine').hidden = st.mode !== 'combine';
    $('#cb-tx').value = st.tx; $('#cb-x').value = st.x; $('#cb-y').value = st.y; $('#cb-op').value = st.op;
    if (st.mode === 'transform') renderTransform(); else renderCombine();
  }
  render();

  /* ---------- practice ---------- */
  const tolFor = (v) => Math.max(0.01, 0.005 * Math.abs(v));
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
      };
    }
    if (kind === 'sum' || kind === 'diff') {
      const [m1, s1, m2, s2] = [rand(10, 30), rand(2, 6), rand(5, 20), rand(2, 6)];
      const askSd = Math.random() < 0.6, plus = kind === 'sum';
      const ans = askSd ? Math.sqrt(s1 * s1 + s2 * s2) : plus ? m1 + m2 : m1 - m2;
      const story = plus
        ? `Task A takes X minutes (mean ${m1}, SD ${s1}) and task B takes Y minutes (mean ${m2}, SD ${s2}), independently. Let T = X + Y be the total time.`
        : `Maria’s commute X has mean ${m1} min (SD ${s1}); Juan’s commute Y has mean ${m2} min (SD ${s2}), independently. Let D = X − Y.`;
      const v = plus ? 'T' : 'D';
      return {
        q: `${story} Find the <b>${askSd ? 'standard deviation' : 'mean'}</b> of ${v}.`,
        ans, tol: tolFor(ans),
        solution: askSd ? `Variances add: σ = √(${s1}² + ${s2}²) = √${s1 * s1 + s2 * s2} = <b>${fmt(ans)}</b>` : `μ = ${m1} ${plus ? '+' : '−'} ${m2} = <b>${ans}</b>`,
      };
    }
    const s = rand(2, 8), two = Math.random() < 0.5;
    const ans = two ? Math.SQRT2 * s : 2 * s;
    return {
      q: two
        ? `The weight of a randomly chosen bag of chips has SD ${s} g. Two bags are chosen independently. What is the SD of their <b>total</b> weight?`
        : `The weight of a randomly chosen bag of chips has SD ${s} g. A recipe uses a single bag’s weight <b>times 2</b>. What is the SD of 2X?`,
      ans, tol: tolFor(ans),
      solution: two ? `X₁ + X₂: σ = √(${s}² + ${s}²) = <b>${fmt(ans)}</b> g` : `2X: σ = 2·${s} = <b>${ans}</b> g`,
    };
  });
})();
