/* Lab 1: classify variables as categorical, discrete, or continuous. */
(function () {
  const { $, pick, practice } = PL;
  const NAME = { cat: 'Categorical', disc: 'Quantitative: discrete', cont: 'Quantitative: continuous' };

  const BANK = [
    ['A student’s eye color', 'cat', 'Eye colors are groups, not amounts.'],
    ['The zip code where a customer lives', 'cat', 'Zip codes are labels. Averaging them is meaningless.'],
    ['A basketball player’s jersey number', 'cat', 'A jersey number is a name tag, not an amount.'],
    ['Whether a patient’s test result is positive', 'cat', 'Yes/no outcomes are categories.'],
    ['A car’s manufacturer (Toyota, Ford, …)', 'cat', 'Brands are groups.'],
    ['A student’s grade level (freshman, sophomore, …)', 'cat', 'Grade levels name groups (they have an order, but they’re still categories).'],
    ['The last four digits of a phone number', 'cat', 'Digits used as an ID are labels.'],
    ['Favorite type of music', 'cat', 'Music genres are groups.'],
    ['The state a student was born in', 'cat', 'States are groups.'],
    ['A survey answer: agree, neutral, or disagree', 'cat', 'Answer choices are categories.'],
    ['The number of siblings a student has', 'disc', 'Siblings are counted: 0, 1, 2, … with gaps between.'],
    ['The number of heads in 10 coin flips', 'disc', 'You can list the values 0, 1, …, 10.'],
    ['The number of text messages sent yesterday', 'disc', 'A count, so the values can be listed.'],
    ['The number of cars that pass a toll booth in an hour', 'disc', 'A count: 0, 1, 2, …'],
    ['The number of free throws made out of 20 attempts', 'disc', 'A count from 0 to 20.'],
    ['The number of defective chips in a batch of 50', 'disc', 'A count from 0 to 50.'],
    ['The number of rolls until a die shows a 6', 'disc', 'A count: 1, 2, 3, … (no in-between values).'],
    ['The number of students absent today', 'disc', 'A count of people.'],
    ['The sum of two dice', 'disc', 'The possible values 2, 3, …, 12 can be listed.'],
    ['The time it takes to run a mile', 'cont', 'Time can take any value in an interval.'],
    ['A newborn baby’s weight', 'cont', 'Weight is measured, not counted. Any value in a range is possible.'],
    ['The height of a sunflower', 'cont', 'Height is a measurement.'],
    ['The amount of rain in a day (inches)', 'cont', 'Rainfall is measured on a continuous scale.'],
    ['The temperature at noon', 'cont', 'Temperature can take any value in an interval.'],
    ['The length of a phone call', 'cont', 'Time is continuous.'],
    ['The distance a paper airplane flies', 'cont', 'Distance is a measurement.'],
    ['The amount of soda in a “12-ounce” can', 'cont', 'Volume is measured: 11.93 oz, 12.04 oz, …'],
    ['A randomly chosen adult’s blood pressure', 'cont', 'Blood pressure is a measurement.'],
  ].map(([v, t, why]) => ({ v, t, why }));

  const st = { order: [], i: 0, sorted: [], answered: false };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function reset() { st.order = shuffle(BANK); st.i = 0; st.sorted = []; st.answered = false; render(); }

  function lightFlow(t) {
    const path = { cat: ['q1', 'cat'], disc: ['q1', 'q2', 'disc'], cont: ['q1', 'q2', 'cont'] }[t] || [];
    document.querySelectorAll('#ty-flow [data-node]').forEach((n) => n.classList.toggle('lit', path.includes(n.dataset.node)));
  }

  function render() {
    const cur = st.order[st.i];
    $('#ty-count').textContent = cur ? `${st.i + 1} of ${st.order.length}` : '';
    $('#ty-card').innerHTML = cur ? cur.v : 'All sorted! Press <b>Start over</b> to shuffle again.';
    document.querySelectorAll('.sort').forEach((b) => { b.disabled = !cur; });
    ['cat', 'disc', 'cont'].forEach((t) => {
      $(`#bin-${t}`).innerHTML = st.sorted.filter((s) => s.t === t)
        .map((s) => `<span class="vchip ${s.ok ? 'ok' : 'no'}" title="${s.ok ? 'correct' : 'you picked ' + NAME[s.picked]}">${s.v}</span>`).join('');
    });
    const right = st.sorted.filter((s) => s.ok).length;
    $('#ty-score').innerHTML = st.sorted.length ? `<b>${right}</b> of <b>${st.sorted.length}</b> correct` : '';
    if (!st.answered) lightFlow(null);
  }

  document.querySelectorAll('.sort').forEach((b) => {
    b.onclick = () => {
      const cur = st.order[st.i];
      if (!cur) return;
      const ok = b.dataset.type === cur.t;
      st.sorted.push({ ...cur, ok, picked: b.dataset.type });
      const fb = $('#ty-fb');
      fb.hidden = false;
      fb.className = 'ty-fb ' + (ok ? 'good' : 'bad');
      fb.innerHTML = `${ok ? '<b>Yes!</b>' : `<b>Not quite:</b> it’s <b>${NAME[cur.t]}</b>.`} “${cur.v}”: ${cur.why}`;
      st.answered = true;
      lightFlow(cur.t);
      st.i++;
      render();
    };
  });
  $('#ty-reset').onclick = () => { $('#ty-fb').hidden = true; reset(); };
  reset();

  /* ---------- practice ---------- */
  const RV = [
    ['X = the number of heads in 8 flips of a coin', 'disc'],
    ['X = the time (in minutes) a randomly chosen student spends on homework', 'cont'],
    ['X = the number of customers in line at noon', 'disc'],
    ['X = the weight of a randomly chosen apple', 'cont'],
    ['X = the number of tries until a player makes a basket', 'disc'],
    ['X = the exact amount of gas (gallons) a customer pumps', 'cont'],
  ];
  practice($('#types-practice'), () => {
    if (Math.random() < 0.25) {
      const [v, t] = pick(RV);
      return {
        q: `Is this random variable discrete or continuous? <i>${v}</i>`,
        choices: ['Discrete', 'Continuous'], ans: t === 'disc' ? 0 : 1,
        solution: t === 'disc' ? 'Discrete: its possible values can be listed (counted).' : 'Continuous: it’s measured and can take any value in an interval.',
      };
    }
    const item = pick(BANK);
    return {
      q: `What type of variable is <i>${item.v.toLowerCase()}</i>?`,
      choices: ['Categorical', 'Quantitative, discrete', 'Quantitative, continuous'],
      ans: ['cat', 'disc', 'cont'].indexOf(item.t),
      solution: `${NAME[item.t]}. ${item.why}`,
    };
  });
})();
