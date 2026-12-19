'use strict';

const JournalBadges = (() => {
  // Derive both awards from lifetime catches, including imported records.
  function watersFished(journal) {
    return WATERS.filter(place => place.fish.some(fish => journal[fish.id].count > 0)).length;
  }

  function level(journal) {
    if (discovered(journal) === FISH.length) return 2;
    return watersFished(journal) === WATERS.length ? 1 : 0;
  }

  function render(journal) {
    const row = document.getElementById('journal-badges');
    if (!row.firstElementChild) {
      row.innerHTML = `
        <div data-badge="explorer">
          <svg viewBox="0 0 13 13" shape-rendering="crispEdges" aria-hidden="true">
            <path fill="#c48a49" d="M4 0h5v1h2v1h1v2h1v5h-1v2h-1v1H9v1H4v-1H2v-1H1V9H0V4h1V2h1V1h2Z"/>
            <path fill="#ffe9a6" d="M4 0h5v1h2v1H9V1H4v1H2v2H1v5H0V4h1V2h1V1h2Z"/>
            <path fill="#19433e" d="M4 2h5v1h1v1h1v5h-1v1H9v1H4v-1H3V9H2V4h1V3h1Z"/>
            <path fill="#81c4b1" d="M6 1h1v2H6zm0 9h1v2H6zM1 6h2v1H1zm9 0h2v1h-2zM3 9h1V7h1V5h1v1h1v1h1v1H6v1H4v1H3z"/>
            <path fill="#ffd780" d="M10 3v1H9v2H8v2H7V7H6V6H5V5h2V4h2V3z"/>
            <path fill="#fff3ce" d="M6 6h1v1H6z"/>
          </svg>
          <strong><span class="sr-only">Earned </span>Explorer</strong>
          <span><span class="badge-hint">Fish caught in </span><span class="badge-count"></span> waters</span>
        </div>
        <div data-badge="master">
          <svg viewBox="0 0 13 13" shape-rendering="crispEdges" aria-hidden="true">
            <path fill="#d6984b" d="M0 1h13v4h-1v1h-1v1H2V6H1V5H0zM1 2v2h1v1h9V4h1V2Z" fill-rule="evenodd"/>
            <path fill="#f4bc58" d="M3 0h7v7H9v1H8v1H7v2h2v1H4v-1h2V9H5V8H4V7H3Z"/>
            <path fill="#a26435" d="M9 1h1v6H9v1H8v1H6V8h1V7h1V6h1zM3 12h7v1H3z"/>
            <path fill="#ffefb4" d="M2 0h9v1H2zm1 1h1v4H3zm1 4h1v2H4zm0 6h3v1H4z"/>
            <path fill="#89512f" d="M6 2h1v1h1v1H7v1H6V4H5V3h1z"/>
          </svg>
          <strong><span class="sr-only">Earned </span>Master Angler</strong>
          <span><span class="badge-count"></span> species</span>
        </div>`;
    }
    const earned = level(journal);
    const badges = row.children;
    const progress = [watersFished(journal) + '/' + WATERS.length, discovered(journal) + '/' + FISH.length];
    for (let i = 0; i < badges.length; i++) {
      const badge = badges[i];
      badge.dataset.earned = String(i < earned);
      badge.querySelector('.badge-count').textContent = progress[i];
    }
  }

  return { level, render };
})();
