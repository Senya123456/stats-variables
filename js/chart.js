/* Probability histogram (SVG) with hover tooltips and an optional mean "fulcrum" + μ ± σ bracket. */
(function () {
  const { fmt } = PL;

  function niceStep(max) {
    for (const s of [0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1]) if (max / s <= 5) return s;
    return 1;
  }

  /**
   * opts: { xs, ps, shade?(x,i)->bool, color?, domain?[lo,hi], yMax?, mean?, sd?,
   *         height?, xLabel?, tip?(x,p)->html, label? (aria) }
   */
  function histogram(el, o) {
    const W = 640, H = o.height || 250;
    const hasMean = Number.isFinite(o.mean);
    const padL = 46, padR = 18, padT = 14, padB = hasMean ? 62 : 40;
    const y0 = H - padB, plotH = y0 - padT;
    const xs = o.xs, ps = o.ps;
    const sorted = [...xs].sort((a, b) => a - b);
    let minGap = Infinity;
    for (let i = 1; i < sorted.length; i++) if (sorted[i] - sorted[i - 1] > 1e-9) minGap = Math.min(minGap, sorted[i] - sorted[i - 1]);
    if (!Number.isFinite(minGap)) minGap = 1;
    let [lo, hi] = o.domain || [sorted[0], sorted[sorted.length - 1]];
    if (hasMean && o.sd) { lo = Math.min(lo, o.mean - o.sd); hi = Math.max(hi, o.mean + o.sd); }
    const pad = Math.max(minGap * 0.6, (hi - lo) * 0.04, 0.5);
    lo -= pad; hi += pad;
    const sx = (v) => padL + ((v - lo) / (hi - lo)) * (W - padL - padR);
    const gapPx = (minGap / (hi - lo)) * (W - padL - padR);
    const bw = Math.max(3, Math.min(24, gapPx * 0.72));
    const yMax = Math.max(o.yMax || 0, ...ps, 0.01);
    const step = niceStep(yMax);
    const top = Math.ceil(yMax / step - 1e-9) * step;
    const sy = (p) => y0 - (p / top) * plotH;

    let g = '';
    // grid + y labels (recessive)
    for (let t = 0; t <= top + 1e-9; t += step) {
      const y = sy(t);
      g += `<line x1="${padL}" x2="${W - padR}" y1="${y}" y2="${y}" stroke="var(--line)" stroke-width="1"/>`;
      g += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${fmt(t, 2)}</text>`;
    }
    // bars
    xs.forEach((x, i) => {
      const p = ps[i];
      if (p <= 0) return;
      const cx = sx(x), h = y0 - sy(p), r = Math.min(4, bw / 2, h);
      const fill = o.shade ? (o.shade(x, i) ? (o.color || 'var(--series-1)') : 'var(--bar-muted)') : (o.color || 'var(--series-1)');
      const L = cx - bw / 2, R = cx + bw / 2, T = y0 - h;
      g += `<path d="M${L},${y0} V${T + r} Q${L},${T} ${L + r},${T} H${R - r} Q${R},${T} ${R},${T + r} V${y0} Z" fill="${fill}"/>`;
    });
    // baseline
    g += `<line x1="${padL}" x2="${W - padR}" y1="${y0}" y2="${y0}" stroke="var(--muted)" stroke-width="1"/>`;
    // x labels, thinned so they never collide
    let last = -Infinity;
    sorted.forEach((x) => {
      const px = sx(x);
      if (px - last < 26) return;
      last = px;
      g += `<text x="${px}" y="${y0 + 15}" text-anchor="middle" font-size="11" fill="var(--muted)">${fmt(x, 2)}</text>`;
    });
    // mean fulcrum and μ ± σ bracket
    if (hasMean) {
      const m = sx(o.mean);
      g += `<line x1="${m}" x2="${m}" y1="${padT}" y2="${y0}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 4" opacity=".55"/>`;
      if (o.sd > 0) {
        const a = sx(o.mean - o.sd), b = sx(o.mean + o.sd), yb = y0 + 29;
        g += `<line x1="${a}" x2="${b}" y1="${yb}" y2="${yb}" stroke="var(--muted)" stroke-width="2"/>`;
        g += `<line x1="${a}" x2="${a}" y1="${yb - 5}" y2="${yb + 5}" stroke="var(--muted)" stroke-width="2"/>`;
        g += `<line x1="${b}" x2="${b}" y1="${yb - 5}" y2="${yb + 5}" stroke="var(--muted)" stroke-width="2"/>`;
      }
      g += `<path d="M${m},${y0 + 20} L${m - 8},${y0 + 36} L${m + 8},${y0 + 36} Z" fill="var(--ink)"/>`;
      const txt = `μ = ${fmt(o.mean, 3)}` + (o.sd > 0 ? `, σ = ${fmt(o.sd, 3)}` : '');
      const tx = Math.min(W - padR - 70, Math.max(padL + 70, m));
      g += `<text x="${tx}" y="${y0 + 53}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--ink)">${txt}</text>`;
    }
    if (o.xLabel) g += `<text x="${W - padR}" y="${padT - 2}" text-anchor="end" font-size="11" fill="var(--muted)">${o.xLabel}</text>`;
    // hover targets (wider than the bars)
    const hw = Math.max(bw / 2, Math.min(gapPx / 2, 30));
    xs.forEach((x, i) => {
      g += `<rect class="hit" data-i="${i}" x="${sx(x) - hw}" y="${padT}" width="${hw * 2}" height="${plotH}" fill="transparent"/>`;
    });

    el.classList.add('viz');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || 'probability histogram'}">${g}</svg><div class="viz-tip" hidden></div>`;
    const tip = el.querySelector('.viz-tip'), svg = el.querySelector('svg');
    svg.querySelectorAll('.hit').forEach((r) => {
      r.addEventListener('mouseenter', () => {
        const i = +r.dataset.i;
        tip.innerHTML = o.tip ? o.tip(xs[i], ps[i]) : `X = ${fmt(xs[i], 3)}<br>P = ${fmt(ps[i], 4)}`;
        tip.hidden = false;
        const box = svg.getBoundingClientRect(), k = box.width / W;
        tip.style.left = `${sx(xs[i]) * k}px`;
        tip.style.top = `${Math.max(0, sy(ps[i]) * k - 8)}px`;
      });
      r.addEventListener('mouseleave', () => { tip.hidden = true; });
    });
  }

  PL.histogram = histogram;
})();
