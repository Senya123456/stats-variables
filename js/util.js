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
   * Practice set: N questions shown at once, each with its own answer box and reroll.
   * gen() -> { q: html, ans: Frac|number, solution: html, show?: fn }
   */
  function practice(container, gen) {
    let n = 5, items = [];
    container.innerHTML = `
      <div class="p-head">
        <h3>Practice set</h3>
        <div class="row">
          <span class="hint" style="margin:0">Questions</span>
          <div class="seg p-count"></div>
          <button class="btn small" data-a="checkall">Check all</button>
          <button class="btn small primary" data-a="newset">New set</button>
        </div>
      </div>
      <p class="p-score" hidden></p>
      <ol class="p-list"></ol>`;
    const list = $('.p-list', container), score = $('.p-score', container);

    // avoid repeating a question already in the set
    function fresh(except) {
      const taken = new Set(items.filter((it) => it !== except).map((it) => it.q.q));
      let g;
      for (let i = 0; i < 25; i++) { g = gen(); if (!taken.has(g.q)) break; }
      return g;
    }

    function makeItem() {
      const li = document.createElement('li');
      li.className = 'p-item';
      li.innerHTML = `
        <p class="q"></p>
        <div class="row p-ctrl">
          <span class="p-input">
            <input type="text" placeholder="e.g. 0.25 or 1/4" aria-label="your answer">
            <button class="btn small primary" data-a="check">Check</button>
          </span>
          <span class="p-choices"></span>
          <button class="btn small" data-a="show">Show me</button>
          <button class="btn small ghost" data-a="reveal">Answer</button>
          <button class="btn small ghost reroll" data-a="reroll" title="Swap for a different question">↻ Reroll</button>
        </div>
        <div class="fb" hidden></div>`;
      const it = { li, q: null, state: null, pickIdx: null };
      const inp = $('input', li), fb = $('.fb', li), chBox = $('.p-choices', li);
      const say = (cls, html) => { fb.hidden = false; fb.className = 'fb ' + cls; fb.innerHTML = html; };
      const grade = (ok) => {
        it.state = ok;
        li.classList.toggle('ok', ok); li.classList.toggle('no', !ok);
        if (ok) say('good', `<b>Correct!</b> ${it.q.solution}`);
        else say('bad', it.q.show ? 'Not quite. Try again, or press <b>Show me</b> to load it into the lab.' : 'Not quite. Try again, or press <b>Answer</b>.');
      };
      it.set = (g) => {
        it.q = g; it.state = null; it.pickIdx = null;
        $('.q', li).innerHTML = g.q;
        inp.value = ''; fb.hidden = true;
        li.classList.remove('ok', 'no');
        $('[data-a=show]', li).hidden = !g.show;
        $('.p-input', li).hidden = !!g.choices;
        chBox.hidden = !g.choices;
        chBox.innerHTML = '';
        (g.choices || []).forEach((c, i) => {
          const b = document.createElement('button');
          b.className = 'btn small choice'; b.type = 'button'; b.innerHTML = c;
          b.onclick = () => {
            it.pickIdx = i;
            chBox.querySelectorAll('.choice').forEach((x, j) => x.classList.toggle('picked', j === i));
            grade(i === g.ans); updateScore();
          };
          chBox.appendChild(b);
        });
      };
      it.check = (quiet) => {
        if (it.q.choices) { if (it.pickIdx !== null) grade(it.pickIdx === it.q.ans); return; }
        const x = parseAnswer(inp.value);
        if (x === null) {
          if (!quiet) say('bad', 'Type a number: a decimal, a fraction (like 3/8), or a percent.');
          it.state = null; li.classList.remove('ok', 'no'); return;
        }
        const ansV = it.q.ans instanceof Frac ? it.q.ans.v : it.q.ans;
        grade(close(x, ansV, it.q.tol));
      };
      $('[data-a=check]', li).onclick = () => { it.check(); updateScore(); };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { it.check(); updateScore(); } });
      $('[data-a=reveal]', li).onclick = () => say('show', it.q.solution);
      $('[data-a=reroll]', li).onclick = () => { it.set(fresh(it)); updateScore(); };
      $('[data-a=show]', li).onclick = () => {
        it.q.show();
        say('show', 'Loaded into the lab above. Look at the picture and the calculation, then try your answer.');
        container.closest('.lab').scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      return it;
    }

    function updateScore() {
      const done = items.filter((it) => it.state !== null);
      if (!done.length) { score.hidden = true; return; }
      const right = items.filter((it) => it.state === true).length;
      score.hidden = false;
      score.innerHTML = `Score: <b>${right} / ${items.length}</b> correct` + (done.length < items.length ? ` <span class="hint">(${items.length - done.length} unanswered)</span>` : '');
    }

    function newSet() {
      items = [];
      list.innerHTML = '';
      for (let i = 0; i < n; i++) {
        const it = makeItem();
        items.push(it);          // push first so fresh() sees earlier questions
        it.set(fresh(it));
        list.appendChild(it.li);
      }
      updateScore();
    }
    function renderCount() {
      seg($('.p-count', container), [[3, '3'], [5, '5'], [10, '10']], n, (v) => { n = v; renderCount(); newSet(); });
    }
    $('[data-a=newset]', container).onclick = newSet;
    $('[data-a=checkall]', container).onclick = () => { items.forEach((it) => it.check(true)); updateScore(); };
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
