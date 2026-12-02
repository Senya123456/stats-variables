/* Shared helpers: fractions, formatting, steppers, and the practice-set card. */
(function () {
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

  class Frac {
    constructor(n, d = 1) {
      if (d < 0) { n = -n; d = -d; }
      const g = gcd(n, d);
      this.n = n / g; this.d = d / g;
    }
    add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new Frac(this.n * o.n, this.d * o.d); }
    div(o) { return new Frac(this.n * o.d, this.d * o.n); }
    pow(k) { let r = new Frac(1); for (let i = 0; i < k; i++) r = r.mul(this); return r; }
    eq(o) { return this.n === o.n && this.d === o.d; }
    get v() { return this.n / this.d; }
    toString() { return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`; }
  }
  const F = (n, d) => new Frac(n, d);

  /** stacked fraction html; pass raw numbers to show an unreduced fraction */
  function fr(n, d) {
    if (n instanceof Frac) { d = n.d; n = n.n; }
    if (d === 1) return `<span>${n}</span>`;
    return `<span class="frac"><span class="n">${n}</span><span class="d">${d}</span></span>`;
  }
  const dec = (x, p = 4) => {
    const v = x instanceof Frac ? x.v : x;
    if (v === 0 || v === 1) return String(v);
    return (+v.toFixed(p)).toString();
  };
  const approx = (x) => `<span class="dec">≈ ${dec(x)}</span>`;

  const $ = (sel, root = document) => root.querySelector(sel);
  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function seg(container, options, current, onPick) {
    container.innerHTML = '';
    options.forEach(([val, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (val === current) b.className = 'on';
      b.onclick = (e) => { e.preventDefault(); onPick(val); };
      container.appendChild(b);
    });
  }

  function stepper(value, min, max, onChange) {
    const s = document.createElement('span');
    s.className = 'stepper';
    s.innerHTML = `<button type="button" aria-label="decrease">−</button><span>${value}</span><button type="button" aria-label="increase">+</button>`;
    const [minus, , plus] = s.children;
    minus.disabled = value <= min; plus.disabled = value >= max;
    minus.onclick = () => onChange(Math.max(min, value - 1));
    plus.onclick = () => onChange(Math.min(max, value + 1));
    return s;
  }

  /** parse "3/8", "0.375", ".375", "37.5%" */
  function parseAnswer(s) {
    s = String(s).trim().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/^\$/, '');
    if (!s) return null;
    if (s.endsWith('%')) { const v = parseFloat(s); return isNaN(v) ? null : v / 100; }
    if (s.includes('/')) {
      const [a, b] = s.split('/').map(Number);
      return (isFinite(a) && isFinite(b) && b !== 0) ? a / b : null;
    }
    const v = Number(s);
    return isFinite(v) ? v : null;
  }
  function close(x, ans, tol) {
    if (tol == null) tol = Math.abs(ans) < 0.01 ? Math.max(0.02 * Math.abs(ans), 1e-9) : 0.0006;
    return Math.abs(x - ans) <= tol;
  }
  /** n choose k */
  function comb(n, k) {
    if (k < 0 || k > n) return 0;
    k = Math.min(k, n - k);
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
    return Math.round(r);
  }
  /** round for display: up to p decimals, no trailing zeros, real minus sign */
  const fmt = (x, p = 4) => {
    let v = +(+x).toFixed(p);
    if (Object.is(v, -0)) v = 0;
    return v < 0 ? '−' + Math.abs(v) : String(v);
  };

  /**
   * Problem set shown at the top of a lab: a numbered picker with status icons
   * (○ not done, ✓ correct, ✗ wrong) and one problem box for the selected problem.
   * gen() -> { q: html, ans: Frac|number|choiceIndex, solution: html, choices?: [html], tol?: number, show?: fn }
   */
  const ICON = {
    todo: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="var(--good)"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    no: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="var(--bad)"/><path d="M8 8l8 8M16 8l-8 8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
  };
  const statusOf = (it) => (it.state === true ? 'ok' : it.state === false ? 'no' : 'todo');
  const STATUS_TXT = { todo: 'not answered', ok: 'correct', no: 'wrong' };

  function practice(container, gen) {
    let n = 5, items = [], cur = 0;
    container.classList.add('problem-area');
    container.innerHTML = `
      <div class="p-top">
        <div class="p-top-l">
          <span class="p-eyebrow">Problems</span>
          <div class="p-nav" role="tablist" aria-label="choose a problem"></div>
        </div>
        <div class="p-top-r">
          <span class="p-score"></span>
          <div class="seg p-count" title="number of problems"></div>
          <button class="btn small" data-a="newset">New set</button>
        </div>
      </div>
      <div class="p-box">
        <div class="p-head">
          <span class="p-status"></span>
          <span class="p-num"></span>
          <span class="p-spacer"></span>
          <button class="btn small ghost" data-a="prev" aria-label="previous problem">‹ Prev</button>
          <button class="btn small ghost" data-a="next" aria-label="next problem">Next ›</button>
        </div>
        <p class="q"></p>
        <div class="row p-ctrl">
          <span class="p-input">
            <input type="text" placeholder="e.g. 0.25 or 1/4" aria-label="your answer">
            <button class="btn primary" data-a="check">Check</button>
          </span>
          <span class="p-choices"></span>
          <span class="p-spacer"></span>
          <button class="btn small" data-a="show">Show in lab ↓</button>
          <button class="btn small ghost" data-a="reveal">Answer</button>
          <button class="btn small ghost" data-a="reroll" title="Swap for a different problem">↻ Reroll</button>
        </div>
        <div class="fb" hidden></div>
      </div>`;
    const nav = $('.p-nav', container), box = $('.p-box', container);
    const inp = $('input', box), fb = $('.fb', box), chBox = $('.p-choices', box);

    function fresh(except) {
      const taken = new Set(items.filter((it) => it !== except && it.q).map((it) => it.q.q));
      let g;
      for (let i = 0; i < 25; i++) { g = gen(); if (!taken.has(g.q)) break; }
      return g;
    }
    const blank = (it, g) => Object.assign(it, { q: g, state: null, text: '', pick: null, fb: null });

    function renderNav() {
      nav.innerHTML = items.map((it, i) => {
        const s = statusOf(it);
        return `<button class="p-dot ${s} ${i === cur ? 'cur' : ''}" data-i="${i}" role="tab" aria-selected="${i === cur}"
          title="Problem ${i + 1}: ${STATUS_TXT[s]}" aria-label="Problem ${i + 1}, ${STATUS_TXT[s]}">${ICON[s]}<span>${i + 1}</span></button>`;
      }).join('');
      nav.querySelectorAll('.p-dot').forEach((b) => { b.onclick = () => select(+b.dataset.i); });
      const right = items.filter((it) => it.state === true).length;
      const wrong = items.filter((it) => it.state === false).length;
      $('.p-score', container).innerHTML = `<b>${right}</b>/${items.length} correct${wrong ? ` · ${wrong} to fix` : ''}`;
    }

    function renderBox() {
      const it = items[cur], g = it.q, s = statusOf(it);
      box.className = `p-box ${s}`;
      $('.p-status', box).innerHTML = ICON[s];
      $('.p-num', box).textContent = `Problem ${cur + 1} of ${items.length}`;
      $('[data-a=prev]', box).disabled = cur === 0;
      $('[data-a=next]', box).disabled = cur === items.length - 1;
      $('.q', box).innerHTML = g.q;
      $('[data-a=show]', box).hidden = !g.show;
      $('.p-input', box).hidden = !!g.choices;
      chBox.hidden = !g.choices;
      inp.value = it.text;
      chBox.innerHTML = '';
      (g.choices || []).forEach((c, i) => {
        const b = document.createElement('button');
        b.className = 'btn choice' + (it.pick === i ? ' picked' : ''); b.type = 'button'; b.innerHTML = c;
        b.onclick = () => { it.pick = i; grade(it, i === g.ans); };
        chBox.appendChild(b);
      });
      if (it.fb) { fb.hidden = false; fb.className = 'fb ' + it.fb[0]; fb.innerHTML = it.fb[1]; } else fb.hidden = true;
    }
    const say = (it, cls, html) => { it.fb = [cls, html]; renderBox(); };
    function grade(it, ok) {
      it.state = ok;
      say(it, ok ? 'good' : 'bad', ok ? `<b>Correct!</b> ${it.q.solution}`
        : `Not quite. Try again${it.q.show ? ', or press <b>Show in lab</b> to explore it below' : ', or press <b>Answer</b>'}.`);
      renderNav();
    }
    function check() {
      const it = items[cur];
      if (it.q.choices) return;
      const x = parseAnswer(inp.value);
      if (x === null) return say(it, 'bad', 'Type a number: a decimal, a fraction (like 3/8), or a percent.');
      const ansV = it.q.ans instanceof Frac ? it.q.ans.v : it.q.ans;
      grade(it, close(x, ansV, it.q.tol));
    }
    function select(i) { cur = Math.max(0, Math.min(items.length - 1, i)); renderNav(); renderBox(); }

    inp.addEventListener('input', () => { items[cur].text = inp.value; });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    $('[data-a=check]', box).onclick = check;
    $('[data-a=prev]', box).onclick = () => select(cur - 1);
    $('[data-a=next]', box).onclick = () => select(cur + 1);
    $('[data-a=reveal]', box).onclick = () => say(items[cur], 'show', items[cur].q.solution);
    $('[data-a=reroll]', box).onclick = () => { const it = items[cur]; blank(it, fresh(it)); renderNav(); renderBox(); };
    $('[data-a=show]', box).onclick = () => {
      const it = items[cur];
      it.q.show();
      say(it, 'show', 'Loaded into the lab below. Look at the picture and the calculation, then come back and answer.');
      const target = container.closest('.lab').querySelector('.lab-grid') || container;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    function newSet() {
      items = [];
      for (let i = 0; i < n; i++) { const it = {}; items.push(it); blank(it, fresh(it)); }
      cur = 0; renderNav(); renderBox();
    }
    function renderCount() {
      seg($('.p-count', container), [[3, '3'], [5, '5'], [10, '10']], n, (v) => { n = v; renderCount(); newSet(); });
    }
    $('[data-a=newset]', container).onclick = newSet;
    renderCount();
    newSet();
  }

  const COLORS = [
    { name: 'Red', c: '#e5484d', s: 'R' },
    { name: 'Blue', c: '#3b82f6', s: 'B' },
    { name: 'Green', c: '#22a06b', s: 'G' },
    { name: 'Yellow', c: '#e0a100', s: 'Y' },
    { name: 'Purple', c: '#8b5cf6', s: 'P' },
    { name: 'Orange', c: '#f97316', s: 'O' },
  ];

  window.PL = { Frac, F, fr, dec, approx, $, rand, pick, seg, stepper, practice, COLORS, comb, fmt, parseAnswer };
})();
