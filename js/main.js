/* Tab switching with #hash links (e.g. index.html#tree) so a single lab can be shared. */
(function () {
  const tabs = [...document.querySelectorAll('.tabs [data-tab]')];
  function show(id) {
    if (!tabs.some((t) => t.dataset.tab === id)) id = tabs[0].dataset.tab;
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === id)));
    document.querySelectorAll('.lab').forEach((s) => { s.hidden = s.id !== `lab-${id}`; });
  }
  tabs.forEach((t) => t.addEventListener('click', () => { history.replaceState(null, '', `#${t.dataset.tab}`); show(t.dataset.tab); }));
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  show(location.hash.slice(1));
})();
