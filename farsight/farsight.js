(function () {
  var says = [
    'No model has run yet. Two probes return the five outlined cells. The other three can never matter: P2 fails the price test, P4 has no reviews, and R3 belongs to P2.',
    'The vision model looks at P1 and P3. P3 is not defective, so nobody needs to read its two reviews. The next probe returns only R1.',
    'The language model reads R1, and it is a complaint. Both probes are now empty, so the database runs the query. The answer is P1, after three model calls instead of eight.'
  ];
  var demo = document.getElementById('demo'), say = document.getElementById('say');
  var steps = demo.querySelector('.steps'), buttons = steps.querySelectorAll('button');
  var cells = demo.querySelectorAll('[data-s]');
  function show(n) {
    cells.forEach(function (td) {
      var s = td.getAttribute('data-s').split('|')[n].split(':');
      td.className = 'c ' + s[0];
      td.textContent = s[1];
    });
    buttons.forEach(function (b, i) { b.setAttribute('aria-pressed', i === n); });
    demo.querySelector('tbody tr').classList.toggle('hit', n === 2);
    say.textContent = says[n];
  }
  buttons.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
  steps.hidden = false;
  show(0);

  var copy = document.getElementById('copy');
  if (navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText(document.getElementById('bib').textContent).then(function () {
        copy.textContent = 'Copied';
        setTimeout(function () { copy.textContent = 'Copy BibTeX'; }, 1600);
      });
    });
  }
})();
