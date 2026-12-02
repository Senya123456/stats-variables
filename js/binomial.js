/* Lab 4: binomial distributions, BINS conditions, pdf/cdf with calculator syntax. */
(function () {
  const { $, rand, pick, practice, fmt, comb, histogram } = PL;

  const CTX = {
    ft: { title: 'Free throws', n: 10, p: 0.7, ctx: (n, p) => `A player who makes ${pc(p)} of free throws shoots ${n} free throws. X = the number made.`,
      bins: (n, p) => ['Each shot is made (success) or missed.', 'Assume one shot doesn’t affect the next.', `n = ${n} shots, fixed in advance.`, `p = ${fmt(p)} for every shot.`], unit: 'free throws made', trials: 'sets of free throws' },
    guess: { title: 'Guessing on a quiz', n: 20, p: 0.2, ctx: (n, p) => `A student randomly guesses on ${n} multiple-choice questions with 5 choices each (p = ${fmt(p)}). X = the number correct.`,
      bins: (n, p) => ['Each answer is right or wrong.', 'Random guesses don’t affect each other.', `n = ${n} questions.`, `p = ${fmt(p)} for each question.`], unit: 'correct answers', trials: 'quizzes' },
    chips: { title: 'Defective chips', n: 15, p: 0.05, ctx: (n, p) => `A factory’s chips are defective ${pc(p)} of the time. An inspector checks ${n} chips. X = the number defective.`,
      bins: (n, p) => ['Each chip is defective or not.', `Checking ${n} chips is less than 10% of all the chips made, so treat them as independent.`, `n = ${n} chips.`, `p = ${fmt(p)} for each chip.`], unit: 'defective chips', trials: 'batches' },
    survey: { title: 'Sample survey (10% condition)', n: 25, p: 0.3, ctx: (n, p) => `${pc(p)} of a large school’s 1,800 students ride a bike to school. A random sample of ${n} students is chosen. X = the number who bike.`,
      bins: (n, p) => ['Each student bikes or doesn’t.', `Sampling without replacement, but ${n} < 10% of 1,800, so the trials are approximately independent.`, `n = ${n} students.`, `p = ${fmt(p)} for each student.`], unit: 'students who bike', trials: 'samples' },
  };
  const pc = (p) => `${fmt(p * 100, 1)}%`;
  const EVS = {
    eq: 'X = k', le: 'X ≤ k', lt: 'X < k', ge: 'X ≥ k', gt: 'X > k', btw: 'k ≤ X ≤ k₂',
  };
  const st = { c: 'ft', n: 10, p: 0.7, ev: 'ge', k: 8, k2: 9 };

  const pdf = (n, p, k) => (k < 0 || k > n ? 0 : comb(n, k) * p ** k * (1 - p) ** (n - k));
  const cdf = (n, p, k) => { let s = 0; for (let i = 0; i <= Math.min(k, n); i++) s += pdf(n, p, i); return s; };
  const test = (x) => ({ eq: x === st.k, le: x <= st.k, lt: x < st.k, ge: x >= st.k, gt: x > st.k, btw: x >= st.k && x <= st.k2 })[st.ev];

  $('#bi-ctx').innerHTML = Object.entries(CTX).map(([k, c]) => `<option value="${k}">${c.title}</option>`).join('');
  $('#bi-ev').innerHTML = Object.entries(EVS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('');
  $('#bi-ctx').onchange = (e) => { const c = CTX[e.target.value]; Object.assign(st, { c: e.target.value, n: c.n, p: c.p }); clampK(); render(); };
  $('#bi-n').oninput = (e) => { st.n = +e.target.value; clampK(); render(); };
  $('#bi-p').oninput = (e) => { st.p = +e.target.value; render(); };
  $('#bi-ev').onchange = (e) => { st.ev = e.target.value; render(); };
  $('#bi-k').oninput = (e) => { if (e.target.value !== '') { st.k = +e.target.value; clampK(false); render(false); } };
  $('#bi-k2').oninput = (e) => { if (e.target.value !== '') { st.k2 = +e.target.value; clampK(false); render(false); } };
  function clampK() {
    st.k = Math.max(0, Math.min(st.n, Math.round(st.k)));
    st.k2 = Math.max(st.k, Math.min(st.n, Math.round(st.k2)));
  }

  function calc() {
    const { n, p, k, k2 } = st;
    const c = (x) => `binomcdf(${n}, ${fmt(p)}, ${x})`;
    switch (st.ev) {
      case 'eq': return { v: pdf(n, p, k), how: `binompdf(${n}, ${fmt(p)}, ${k})` };
      case 'le': return { v: cdf(n, p, k), how: c(k) };
      case 'lt': return { v: cdf(n, p, k - 1), how: `P(X ≤ ${k - 1}) = ${c(k - 1)}` };
      case 'ge': return { v: 1 - cdf(n, p, k - 1), how: `1 − P(X ≤ ${k - 1}) = 1 − ${c(k - 1)}` };
      case 'gt': return { v: 1 - cdf(n, p, k), how: `1 − P(X ≤ ${k}) = 1 − ${c(k)}` };
      default: return { v: cdf(n, p, k2) - cdf(n, p, k - 1), how: `P(X ≤ ${k2}) − P(X ≤ ${k - 1}) = ${c(k2)} − ${c(k - 1)}` };
    }
  }

  function render(syncK = true) {
    const C = CTX[st.c], { n, p } = st;
    $('#bi-ctx').value = st.c;
    $('#bi-n').value = n; $('#bi-p').value = p;
    $('#bi-n-out').textContent = n; $('#bi-p-out').textContent = fmt(p);
    $('#bi-ev').value = st.ev;
    if (syncK) { $('#bi-k').value = st.k; $('#bi-k2').value = st.k2; }
    $('#bi-k').max = $('#bi-k2').max = n;
    $('#bi-k2').hidden = $('#bi-and').hidden = st.ev !== 'btw';
    $('#bi-context').textContent = C.ctx(n, p);
    const B = C.bins(n, p);
    $('#bi-bins').innerHTML = `<h3 class="sub" style="margin-top:0">Check BINS</h3>` +
      [['B', 'Binary'], ['I', 'Independent'], ['N', 'Number of trials fixed'], ['S', 'Same probability']]
        .map(([l, w], i) => `<div class="bins-row"><span class="bins-l">${l}</span><span><b>${w}:</b> ${B[i]}</span></div>`).join('');

    const xs = Array.from({ length: n + 1 }, (_, i) => i), ps = xs.map((x) => pdf(n, p, x));
    const mu = n * p, sd = Math.sqrt(n * p * (1 - p));
    histogram($('#bi-chart'), { xs, ps, shade: test, mean: mu, sd, xLabel: `X = ${C.unit}`, label: 'binomial distribution' });

    const r = calc();
    let h = '<h3>Calculation</h3>';
    if (st.ev === 'eq') {
      h += `<div class="line">P(X = ${st.k}) = C(${n}, ${st.k})·(${fmt(p)})<sup>${st.k}</sup>(${fmt(1 - p)})<sup>${n - st.k}</sup> = ${comb(n, st.k)}·(${fmt(p)})<sup>${st.k}</sup>(${fmt(1 - p)})<sup>${n - st.k}</sup> = <span class="answer">${fmt(r.v)}</span></div>`;
      h += `<p class="note">C(${n}, ${st.k}) = ${comb(n, st.k)} counts the different orders in which the ${st.k} successes can happen.</p>`;
    } else {
      h += `<div class="line">P(${EVS[st.ev].replace('k₂', st.k2).replace('k', st.k)}) = <span class="answer">${fmt(r.v)}</span></div>`;
      h += `<p class="note">Add up the shaded bars. ${['ge', 'gt'].includes(st.ev) ? 'Use the <b>complement</b>: binomcdf only adds from 0 up.' : ''}</p>`;
    }
    h += `<div class="line" style="font-size:1rem">Calculator: <code>${r.how}</code></div>`;
    h += `<div class="line">μ<sub>X</sub> = np = ${n}(${fmt(p)}) = <span class="answer">${fmt(mu)}</span> &nbsp; σ<sub>X</sub> = √(np(1−p)) = √(${n}·${fmt(p)}·${fmt(1 - p)}) = <span class="answer">${fmt(sd)}</span></div>`;
    const lc = n * p >= 10 && n * (1 - p) >= 10;
    h += `<div class="callout"><b>Mean:</b> Over many, many ${C.trials}, the average number of ${C.unit} would be about ${fmt(mu, 2)}.<br>
      <b>Shape:</b> ${Math.abs(p - 0.5) < 0.05 ? 'roughly symmetric (p is near 0.5).' : p < 0.5 ? 'skewed right (p is small).' : 'skewed left (p is large).'}
      Large Counts: np = ${fmt(n * p, 2)}, n(1 − p) = ${fmt(n * (1 - p), 2)}. ${lc ? 'Both ≥ 10, so the shape is approximately Normal.' : 'Not both ≥ 10, so don’t use a Normal approximation.'}</div>`;
    $('#bi-calc').innerHTML = h;
  }
  render();

  /* ---------- practice ---------- */
  practice($('#binomial-practice'), () => {
    const key = pick(Object.keys(CTX)), C = CTX[key];
    const n = Math.max(5, C.n + rand(-3, 3)), p = C.p;
    const kind = pick(['eq', 'le', 'ge', 'gt', 'lt', 'mean', 'sd']);
    const mu = n * p;
    const k = Math.max(1, Math.min(n - 1, Math.round(mu) + rand(-2, 2)));
    const show = () => { Object.assign(st, { c: key, n, p, ev: ['mean', 'sd'].includes(kind) ? 'ge' : kind, k, k2: Math.min(n, k + 2) }); render(); };
    if (kind === 'mean') return { q: `${C.ctx(n, p)} Find the <b>mean</b> of X.`, ans: mu, tol: 0.006, solution: `μ = np = ${n}(${fmt(p)}) = <b>${fmt(mu)}</b>`, show };
    if (kind === 'sd') { const s = Math.sqrt(n * p * (1 - p)); return { q: `${C.ctx(n, p)} Find the <b>standard deviation</b> of X.`, ans: s, tol: 0.006, solution: `σ = √(np(1−p)) = √(${n}·${fmt(p)}·${fmt(1 - p)}) = <b>${fmt(s)}</b>`, show }; }
    const old = { ...st };
    Object.assign(st, { n, p, ev: kind, k, k2: k });
    const r = calc();
    Object.assign(st, old);
    const lbl = { eq: `X = ${k}`, le: `X ≤ ${k}`, ge: `X ≥ ${k}`, gt: `X > ${k}`, lt: `X < ${k}` }[kind];
    return { q: `${C.ctx(n, p)} Find <b>P(${lbl})</b>.`, ans: r.v, solution: `<code>${r.how}</code> = <b>${fmt(r.v)}</b>`, show };
  });
})();
