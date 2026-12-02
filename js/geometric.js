/* Lab 5: geometric distributions, simulation of "trials until first success", binomial vs geometric. */
(function () {
  const { $, rand, pick, practice, fmt, histogram } = PL;

  const CTX = {
    die: { title: 'Roll until a 6', p: 1 / 6, ctx: (p) => `Roll a fair die until you get a 6 (p = 1/6). X = the number of rolls.`, unit: 'rolls', s: '6', f: 'no 6' },
    shot: { title: 'Shoot until a make', p: 0.4, ctx: (p) => `A player who makes ${pc(p)} of three-pointers shoots until making one. X = the number of shots.`, unit: 'shots', s: 'make', f: 'miss' },
    lefty: { title: 'Find a left-hander', p: 0.1, ctx: (p) => `About ${pc(p)} of people are left-handed. You ask random people until you find one. X = the number of people asked.`, unit: 'people asked', s: 'lefty', f: 'righty' },
    cereal: { title: 'Cereal box prize', p: 0.2, ctx: (p) => `${pc(p)} of cereal boxes contain a prize. You buy boxes until you get one. X = the number of boxes bought.`, unit: 'boxes', s: 'prize', f: 'none' },
  };
  const pc = (p) => `${fmt(p * 100, 1)}%`;
  const EVS = { eq: 'X = k', le: 'X ≤ k', lt: 'X < k', gt: 'X > k', ge: 'X ≥ k' };
  const st = { c: 'die', p: 1 / 6, ev: 'gt', k: 6, trial: [], runs: 0, total: 0 };

  const pdf = (p, k) => (k < 1 ? 0 : (1 - p) ** (k - 1) * p);
  const gtP = (p, k) => (1 - p) ** Math.max(0, k); // P(X > k)
  const test = (x) => ({ eq: x === st.k, le: x <= st.k, lt: x < st.k, gt: x > st.k, ge: x >= st.k })[st.ev];

  $('#ge-ctx').innerHTML = Object.entries(CTX).map(([k, c]) => `<option value="${k}">${c.title}</option>`).join('');
  $('#ge-ev').innerHTML = Object.entries(EVS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('');
  $('#ge-ctx').onchange = (e) => { st.c = e.target.value; st.p = CTX[st.c].p; clear(); render(); };
  $('#ge-p').oninput = (e) => { st.p = +e.target.value; clear(); render(); };
  $('#ge-ev').onchange = (e) => { st.ev = e.target.value; render(); };
  $('#ge-k').oninput = (e) => { if (e.target.value !== '') { st.k = Math.max(1, Math.round(+e.target.value)); render(false); } };
  $('#ge-reset').onclick = () => { clear(); render(); };
  function clear() { st.trial = []; st.runs = 0; st.total = 0; }

  $('#ge-sim').onclick = () => {
    st.trial = [];
    do { st.trial.push(Math.random() < st.p); } while (!st.trial[st.trial.length - 1] && st.trial.length < 200);
    st.runs++; st.total += st.trial.length;
    renderSim();
  };
  function renderSim() {
    const C = CTX[st.c];
    $('#ge-trial').innerHTML = st.trial.map((s, i) => `<span class="tchip ${s ? 'yes' : ''}" title="trial ${i + 1}: ${s ? C.s : C.f}">${s ? '✓' : '✗'}</span>`).join('');
    $('#ge-simtxt').innerHTML = st.runs
      ? `This time X = <b>${st.trial.length}</b>. Average of ${st.runs} trial${st.runs > 1 ? 's' : ''}: <b>${fmt(st.total / st.runs, 2)}</b> (theory: μ = 1/p = ${fmt(1 / st.p, 2)})`
      : 'Run trials until the first success and watch the average of X approach 1/p.';
  }

  function calc() {
    const { p, k } = st, sixth = Math.abs(p - 1 / 6) < 1e-9, P = sixth ? '1/6' : fmt(p, 3), Q = sixth ? '5/6' : fmt(1 - p, 3);
    switch (st.ev) {
      case 'eq': return { v: pdf(p, k), f: `(1 − p)<sup>k−1</sup>·p = (${Q})<sup>${k - 1}</sup>(${P})`, how: `geometpdf(${P}, ${k})`, why: `${k - 1} failures in a row, then a success.` };
      case 'le': return { v: 1 - gtP(p, k), f: `1 − (1 − p)<sup>k</sup> = 1 − (${Q})<sup>${k}</sup>`, how: `geometcdf(${P}, ${k})`, why: `The complement of “the first ${k} trials are all failures.”` };
      case 'lt': return { v: 1 - gtP(p, k - 1), f: `P(X ≤ ${k - 1}) = 1 − (${Q})<sup>${k - 1}</sup>`, how: `geometcdf(${P}, ${k - 1})`, why: `X < ${k} means a success within the first ${k - 1} trials.` };
      case 'gt': return { v: gtP(p, k), f: `(1 − p)<sup>k</sup> = (${Q})<sup>${k}</sup>`, how: `1 − geometcdf(${P}, ${k})`, why: `X > ${k} means the first ${k} trials are <b>all failures</b>.` };
      default: return { v: gtP(p, k - 1), f: `(1 − p)<sup>k−1</sup> = (${Q})<sup>${k - 1}</sup>`, how: `1 − geometcdf(${P}, ${k - 1})`, why: `X ≥ ${k} means the first ${k - 1} trials are all failures.` };
    }
  }

  function render(syncK = true) {
    const C = CTX[st.c], p = st.p;
    $('#ge-ctx').value = st.c; $('#ge-p').value = p; $('#ge-p-out').textContent = fmt(p, 3);
    $('#ge-ev').value = st.ev;
    if (syncK) $('#ge-k').value = st.k;
    $('#ge-context').textContent = Math.abs(p - C.p) < 1e-9 ? C.ctx(p) : `X = the number of trials until the first success, with p = ${fmt(p, 3)} on each trial.`;
    let K = 1;
    while (gtP(p, K) > 0.01 && K < 40) K++;
    K = Math.max(K, 8, Math.min(40, st.k + 2));
    const xs = Array.from({ length: K }, (_, i) => i + 1), ps = xs.map((x) => pdf(p, x));
    const mu = 1 / p, sd = Math.sqrt(1 - p) / p;
    histogram($('#ge-chart'), { xs, ps, shade: test, mean: mu, sd, xLabel: `X = ${C.unit}`, label: 'geometric distribution' });

    const r = calc();
    let h = '<h3>Calculation</h3>';
    h += `<div class="line">P(${EVS[st.ev].replace('k', st.k)}) = ${r.f} = <span class="answer">${fmt(r.v)}</span></div>`;
    h += `<p class="note">${r.why}</p>`;
    h += `<div class="line" style="font-size:1rem">Calculator: <code>${r.how}</code></div>`;
    h += `<div class="line">μ<sub>X</sub> = 1/p = 1/${Math.abs(p - 1 / 6) < 1e-9 ? '(1/6)' : fmt(p, 3)} = <span class="answer">${fmt(mu)}</span> &nbsp; σ<sub>X</sub> = √(1−p)/p = <span class="answer">${fmt(sd)}</span></div>`;
    h += `<div class="callout"><b>Mean:</b> If we repeated this many, many times, it would take about ${fmt(mu, 2)} ${C.unit} on average to get the first success.<br>
      <b>Binomial or geometric?</b> Binomial counts successes in a <b>fixed</b> number of trials. Geometric counts trials <b>until the first</b> success. The chart only shows up to X = ${K}, but the possible values go on forever.</div>`;
    $('#ge-calc').innerHTML = h;
    renderSim();
  }
  render();

  /* ---------- practice ---------- */
  const SCEN = [
    ['Flip a coin 20 times. X = the number of heads.', 0, 'Fixed n = 20 independent flips with p = 0.5: binomial.'],
    ['Roll a die until you get a 4. X = the number of rolls.', 1, 'Trials until the first success: geometric.'],
    ['Deal 5 cards from a standard deck (without replacement). X = the number of hearts.', 2, 'Not independent: 5 cards is about 10% of 52, and p changes as cards are removed.'],
    ['Survey 50 randomly chosen students from a school of 2,000. X = the number who own a pet.', 0, 'Fixed n; 50 < 10% of 2,000, so the trials are approximately independent: binomial.'],
    ['Roll a die 10 times. X = the sum of the rolls.', 2, 'X isn’t a count of successes, so it’s neither.'],
    ['Draw a card, replace it, and repeat until you get an ace. X = the number of draws.', 1, 'With replacement, p = 4/52 every time, until the first success: geometric.'],
    ['A player shoots until making 3 baskets. X = the number of shots.', 2, 'Waiting for the 3rd success, not the 1st, so it’s not geometric (and n isn’t fixed).'],
    ['Choose 4 students from a class of 25 without replacement. X = the number of girls.', 2, '4 is more than 10% of 25, so the trials aren’t independent.'],
    ['Guess on 15 multiple-choice questions with 4 options each. X = the number correct.', 0, 'n = 15, p = 0.25, independent guesses: binomial.'],
    ['Call random phone numbers until someone answers. X = the number of calls.', 1, 'Trials until the first success: geometric.'],
    ['Record how many minutes until the first customer arrives. X = the time.', 2, 'Time is continuous, not a count of trials.'],
    ['Spin a spinner (P(red) = 0.3) 12 times. X = the number of reds.', 0, 'Fixed n = 12 with constant p: binomial.'],
  ];
  practice($('#geometric-practice'), () => {
    if (Math.random() < 0.35) {
      const [s, a, why] = pick(SCEN);
      return { q: `Is X binomial, geometric, or neither? <i>${s}</i>`, choices: ['Binomial', 'Geometric', 'Neither'], ans: a, solution: why };
    }
    const key = pick(Object.keys(CTX)), C = CTX[key], p = C.p;
    const kind = pick(['eq', 'le', 'gt', 'ge', 'mean']);
    const k = rand(2, 6);
    const show = () => { Object.assign(st, { c: key, p, ev: kind === 'mean' ? 'eq' : kind, k }); clear(); render(); };
    if (kind === 'mean') return { q: `${C.ctx(p)} Find the <b>expected value</b> of X.`, ans: 1 / p, tol: 0.006, solution: `μ = 1/p = <b>${fmt(1 / p, 3)}</b> ${C.unit}`, show };
    const old = { ...st };
    Object.assign(st, { p, ev: kind, k });
    const r = calc();
    Object.assign(st, { p: old.p, ev: old.ev, k: old.k });
    return { q: `${C.ctx(p)} Find <b>P(${EVS[kind].replace('k', k)})</b>.`, ans: r.v, solution: `${r.f} = <b>${fmt(r.v)}</b> &nbsp; (<code>${r.how}</code>)`, show };
  });
})();
