(function () {
  var $ = function (id) { return document.getElementById(id); };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var num = function (n) { return n.toLocaleString('en-US'); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function choices(box, names, pick) {
    names.forEach(function (n, i) { var b = el('button', '', n); b.type = 'button'; b.onclick = function () { pick(i, true); }; box.appendChild(b); });
    return function (i) { [].forEach.call(box.children, function (b, j) { b.setAttribute('aria-pressed', i === j); }); };
  }
  function whenSeen(node, run) {
    if (!('IntersectionObserver' in window)) return run();
    var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { o.disconnect(); run(); } }, { threshold: 0.25 });
    o.observe(node);
  }

  /* 1. Worked example: the run the prototype produces on the paper's Figure 1 */
  var says = ['Eight empty cells. Filling each one takes a model call.',
    'The database rules out three cells before any model runs.',
    'Two photos checked. <b>P3</b> is fine, so its reviews no longer matter.',
    'The answer is <b>P1</b>. Five cells were never sent to a model.'];
  var made = [0, 0, 2, 3], timer;
  for (var i = 0; i < 8; i++) $('pips').appendChild(el('i'));
  function frame(f) {
    document.querySelectorAll('#hero .c').forEach(function (c) {
      var s = c.dataset.s.split('|')[f].split(':');
      c.className = 'c ' + s[0]; c.textContent = s[0] === 'need' ? 'needed' : s[1] || '';
    });
    document.querySelectorAll('#hero [data-hit]').forEach(function (r) { r.classList.toggle('hit', f === 3); });
    [].forEach.call($('pips').children, function (p, j) { p.className = j < made[f] ? 'on' : ''; });
    $('calls').textContent = made[f] + ' of 8'; $('say').innerHTML = says[f]; markHero(f);
  }
  var markHero = choices($('dots'), ['Start', 'Ask the database', 'Check photos', 'Read review'], function (f) { clearTimeout(timer); frame(f); });
  function play(f) { frame(f); if (f < 3) timer = setTimeout(function () { play(f + 1); }, 2600); }
  if (still) frame(3); else play(0);

  /* 2. Playground: both sides make four calls per tick; Farsight stops by the rule in the paper */
  var rnd = function (n) { return Math.floor(Math.random() * n); };
  function squares(box, n, cols) { var g = el('div', 'g'), a = []; g.style.gridTemplateColumns = 'repeat(' + cols + ', var(--z, 26px))'; for (var i = 0; i < n; i++) a.push(g.appendChild(el('i', 's'))); box.appendChild(g); return a; }
  function lane(box, label, n, tail) { var l = el('div', 'lane'), a = []; l.appendChild(el('span', '', label)); for (var i = 0; i < n; i++) a.push(l.appendChild(el('i', 's'))); a.tail = tail ? l.appendChild(el('span')) : null; box.appendChild(l); return a; }
  var on = function (s) { s.classList.add('on'); }, skip = function (s) { if (!s.classList.contains('on')) s.classList.add('skip'); };
  /* a plain side fills its queue in order */
  function plain(queue, done) { return { n: 0, step: function () { for (var k = 0; k < 4 && this.n < queue.length; k++) on(queue[this.n++]); if (this.n === queue.length) { if (done) done(); return true; } } }; }

  var OUT = ['booked', 'changed', 'cancelled', 'no flight', 'no reservation'];
  var kinds = [
    { name: 'List the distinct values', q: 'Which outcomes appear in these 60 conversations?',
      real: 'On AirDialogue, 361,822 conversations took <b>192</b> calls.',
      end: ['Reads all 60 conversations.', 'Stops once all five outcomes have been seen.'],
      data: function () { var d = []; for (var i = 0; i < 60; i++) { var r = Math.random(); d.push(r < 0.34 ? 0 : r < 0.54 ? 1 : r < 0.7 ? 2 : r < 0.87 ? 3 : 4); } OUT.forEach(function (_, v) { if (d.indexOf(v) < 0) d[30 + v] = v; }); return d; },
      build: function (box, d, us) {
        var s = squares(box, 60, 12), v = el('div', 'vals'), tags = OUT.map(function (o) { return v.appendChild(el('span', '', o)); }), seen = 0; box.appendChild(v);
        function read(i) { on(s[i]); if (!tags[d[i]].className) { tags[d[i]].className = 'ok'; s[i].classList.add('first'); seen++; } }
        return { n: 0, step: function () { for (var k = 0; k < 4 && this.n < 60; k++) read(this.n++); if (us && seen === 5) { s.forEach(skip); return true; } return this.n === 60; } };
      } },
    { name: 'Count per group', q: 'Which products have at least two complaints?',
      real: 'On iPDB’s movie benchmark, iPDB made 26,839 calls for a query of this kind. Farsight made <b>623</b>.',
      end: ['Reads every review of every product.', 'Leaves a product once its count is decided either way.'],
      data: function () { return Array.from({ length: 8 }, function () { var p = Math.random() < 0.3 ? 0.08 : 0.6; return Array.from({ length: 7 }, function () { return Math.random() < p; }); }); },
      build: function (box, d, us) {
        var L = d.map(function (_, i) { return lane(box, 'Product ' + (i + 1), 7, true); });
        var pos = d.map(function () { return 0; }), sum = d.map(function () { return 0; }), open = d.map(function (_, i) { return i; }), at = 0;
        return { n: 0, step: function () {
          for (var k = 0; k < 4 && open.length; k++) {
            at %= open.length; var g = open[at]; on(L[g][pos[g]]); sum[g] += d[g][pos[g]++]; this.n++;
            var left = 7 - pos[g], done = us ? sum[g] >= 2 || sum[g] + left < 2 : !left;
            if (done) { L[g].tail.textContent = sum[g] >= 2 ? 'yes' : 'no'; L[g].forEach(skip); open.splice(at, 1); } else if (us) at++;
          }
          return !open.length; } };
      } },
    { name: 'Match pairs', q: 'Which of these 12 reviews disagree with each other?',
      real: 'On 256 reviews of one film, LOTUS compared 65,536 pairs. Farsight made <b>256</b> calls.',
      end: ['Asks the model about every pair.', 'Asks for each review’s sentiment, then matches in SQL.'], join: true,
      data: function () { return Array.from({ length: 12 }, function (_, i) { return i < 2 ? i === 0 : Math.random() < 0.5; }); },
      build: function (box, d, us) {
        if (us) { box.appendChild(el('p', 'cap', '12 reviews')); var r = squares(box, 12, 12); box.appendChild(el('p', 'cap', 'their pairs')); }
        var s = squares(box, 144, 12), q = []; if (us) box.dataset.small = 1;
        s.forEach(function (c, i) { if (i % 13 === 0) c.classList.add('void'); else q.push(c); });
        return us ? plain(r, function () { s.forEach(function (c, i) { if (i % 13) c.classList.add(d[Math.floor(i / 12)] !== d[i % 12] ? 'join' : 'skip'); }); }) : plain(q);
      } },
    { name: 'Two conditions', q: 'Which red products look defective in their photo?',
      real: 'On SemBench’s eight-condition product filter, Farsight made <b>4,787</b> calls, Palimpzest 6,509 and LOTUS 31,952.',
      end: ['Runs both checks on all 24 products.', 'A product that fails one check never gets the other.'],
      data: function () { return Array.from({ length: 24 }, function () { return Math.random() < 0.3; }); },
      build: function (box, d, us) {
        var a = [], b = [];
        [0, 1].forEach(function (h) { a = a.concat([].slice.call(lane(box, 'Is it red?', 12))); b = b.concat([].slice.call(lane(box, 'Defective?', 12))); if (!h) box.appendChild(el('div', 'cap')); });
        if (!us) return plain(a.concat(b));
        var q = a.slice();
        return { n: 0, step: function () { for (var k = 0; k < 4 && q.length; k++) { var c = q.shift(), i = a.indexOf(c); on(c); this.n++; if (i >= 0) { if (d[i]) q.push(b[i]); else skip(b[i]); } } return !q.length; } };
      } }
  ];
  var kind = 0, tick;
  function run() {
    clearInterval(tick); var K = kinds[kind], d = K.data(), sides = ['a', 'b'].map(function (x, u) {
      var box = $('f' + x); box.textContent = ''; box.dataset.k = kind; delete box.dataset.small; $('e' + x).textContent = K.end[u];
      return { run: K.build(box, d, u === 1), out: $('n' + x), done: false };
    });
    $('q').textContent = K.q; $('real').innerHTML = K.real; $('lj').hidden = !K.join; $('lf').hidden = kind !== 0;
    function go() { sides.forEach(function (s) { if (!s.done) s.done = !!s.run.step(); s.out.textContent = s.run.n; }); return sides[0].done && sides[1].done; }
    sides.forEach(function (s) { s.out.textContent = 0; });
    if (still) { while (!go()); return; }
    tick = setInterval(function () { if (go()) clearInterval(tick); }, 170);
  }
  var markKind = choices($('kinds'), kinds.map(function (k) { return k.name; }), function (i, user) { kind = i; markKind(i); if (user) run(); });
  markKind(0); $('shuffle').onclick = run; whenSeen($('fb'), run);

  /* 3. One pixel per AirDialogue dialogue: 361,822 grey, 192 filled */
  (function () {
    var c = $('px'), x = c.getContext('2d'), im = x.createImageData(602, 602), dark = matchMedia('(prefers-color-scheme: dark)').matches;
    for (var i = 0; i < 361822; i++) { var v = (dark ? 62 : 196) + rnd(dark ? 46 : 34); im.data.set([v, v - 2, v - 8, 255], i * 4); }
    for (var r = 0; r < 12; r++) for (var k = 0; k < 16; k++) im.data.set(dark ? [226, 83, 43, 255] : [207, 58, 20, 255], ((295 + r) * 602 + 293 + k) * 4);
    x.putImageData(im, 0, 0);
  })();

  /* 4. Table 3 of the paper: [query, workload, every cell, other system, its calls, Farsight] */
  var groups = [
    { name: 'Stops early', rows: [
      ['Distinct outcomes of flight-booking conversations', 'AirDialogue', 361822, 'operator pipeline', 361822, 192],
      ['Airports past a booking threshold', 'AirDialogue', 361822, 'operator pipeline', 361822, 4928],
      ['Publications with a negative top-critic review', 'iPDB SemanticMovies', 91763, 'iPDB', 26839, 623],
      ['Movies with a negative review', 'iPDB SemanticMovies', 91763, 'iPDB', 83553, 10267],
      ['Members past an account-access threshold', 'ABCD', 10042, 'Palimpzest', 10042, 896],
      ['Distinct news topics', 'AG News', 4000, 'Palimpzest', 4000, 64],
      ['Complaint count per product', 'Amazon', 3000, 'LOTUS*', 3000, 2144],
      ['Cities where zebras and impalas were both seen', 'SemBench wildlife', 400, 'Palimpzest', 400, 180]] },
    { name: 'Matches pairs', rows: [
      ['Pairs of reviews of any film, by sentiment', 'SemBench movie', 3998000, null, null, 2000],
      ['Pairs of reviews of one film, by sentiment', 'SemBench movie', 65280, 'LOTUS', 65536, 256],
      ['Papers matched to drug reactions', 'BioDEX', 62400, 'LOTUS', 3000, 150]] },
    { name: 'Several conditions', rows: [
      ['Hindi movies with a negative review', 'iPDB SemanticMovies', 96763, 'iPDB', 3220, 3305],
      ['Products passing eight conditions', 'SemBench e-commerce', 31952, 'Palimpzest', 6509, 4787],
      ['Never-smokers with abnormal audio and X-ray', 'SemBench medical', 22224, 'Palimpzest', 3369, 3432],
      ['Conversations passing two conditions', 'ABCD', 20084, 'operator pipeline', 5184, 2653],
      ['Complaints with a low predicted rating', 'Amazon', 6000, 'operator pipeline', 6000, 3005]] },
    { name: 'Ordinary filters', rows: [
      ['One real and one model condition', 'AirDialogue', 361822, 'operator pipeline', 15245, 15245],
      ['Selective join', 'iPDB SemanticMovies', 91763, 'iPDB', 10, 12],
      ['Complaints among low-rated reviews', 'Amazon, served LLM', 1500, 'LOTUS', 190, 190],
      ['Complaints on popular products', 'Amazon, served LLM', 1500, 'LOTUS', 668, 668]] }
  ];
  var at = function (n) { return Math.log10(n) / 7 * 100; };
  function put(track, cls, n, tag, text) { var e = el(tag || 'i', cls, text); e.style.left = at(n) + '%'; track.appendChild(e); return e; }
  function draw(g) {
    markGroup(g); var box = $('rows'); box.textContent = '';
    var G = groups[g].rows;
    G.forEach(function (r) {
      var row = el('div', 'row'), t = el('div', 't', r[0]), tr = el('div', 'track'), x = el('div', 'x'), o = r[4], all = r[2], us = r[5];
      t.appendChild(el('small', '', r[1]));
      var lo = Math.min(us, o || us), hi = Math.max(all, o || all), bar = el('div', 'bar'); bar.style.left = at(lo) + '%'; bar.style.width = at(hi) - at(lo) + '%'; tr.appendChild(bar);
      put(tr, 'a', all); if (o) put(tr, 'r', o); put(tr, 'f', us);
      put(tr, 'lb u', us, 'span', num(us));
      var close = o && Math.abs(at(all) - at(o)) < 17;
      if (close) put(tr, 'lb w', all, 'span', o === all ? 'every cell and ' + r[3] + ' ' + num(o) : r[3] + ' ' + num(o) + ', every cell ' + num(all)).dataset.end = 1;
      else { put(tr, 'lb w', all, 'span', num(all)); if (o) put(tr, 'lb w', o, 'span', r[3] + ' ' + num(o)); }
      var k = (o || all) / us, near = k < 1.1;
      x.appendChild(el('b', '', near ? 'Even' : (k < 10 ? k.toFixed(1) : num(Math.round(k))) + '×'));
      x.appendChild(document.createTextNode(near ? 'with ' + r[3] : 'fewer than ' + (o ? r[3].replace('*', '') : 'every cell')));
      row.append(t, tr, x); row.setAttribute('aria-label', r[0] + ': every cell ' + num(all) + (o ? ', ' + r[3] + ' ' + num(o) : '') + ', Farsight ' + num(us)); row.setAttribute('role', 'group');
      box.appendChild(row);
    });
    var tk = el('div', 'ticks'), td = el('div'); tk.setAttribute('aria-hidden', 'true');
    [[10, '10'], [1e3, '1K'], [1e5, '100K'], [1e6, '1M']].forEach(function (p) { put(td, '', p[0], 'span', p[1]); }); tk.appendChild(td); box.appendChild(tk);
    fit();
    $('fine').textContent = (g === 3 ? 'When the price or a join already decides which cells matter, Farsight and the other systems skip the same ones. ' : '') +
      (G.some(function (r) { return r[3] === 'operator pipeline'; }) ? 'The operator pipeline is the paper’s model of how semantic-operator systems run a query; the others are measured. ' : '') +
      (g === 0 ? '* Scaled from a 600-row LOTUS run. ' : '') + 'Table 3 of the paper has every query.';
  }
  /* keep labels inside the track */
  function fit() {
    document.querySelectorAll('.track .lb').forEach(function (l) {
      l.style.marginLeft = 0; var a = l.getBoundingClientRect(), b = l.parentNode.getBoundingClientRect(), d = a.right > b.right ? b.right - a.right : a.left < b.left ? b.left - a.left : 0;
      l.style.marginLeft = d + 'px';
    });
    document.querySelectorAll('.track').forEach(function (k) {
      var w = k.querySelectorAll('.w'); k.classList.remove('tall'); if (w.length < 2) return;
      var a = w[0].getBoundingClientRect(), b = w[1].getBoundingClientRect();
      k.classList.toggle('tall', a.left < b.right + 6 && b.left < a.right + 6);
    });
  }
  var markGroup = choices($('groups'), groups.map(function (g) { return g.name; }), draw);
  draw(0); addEventListener('resize', fit); if (document.fonts) document.fonts.ready.then(fit);

  /* 5. Growing the probe for COMPLAINT on the worked example, after the photo calls */
  var revs = [['“Band cracked on day two”', 'P1', '$250', ['', '', '']], ['“Keeps perfect time”', 'P3', '$300', ['', '', 'P3 is fine']],
    ['“Handle came off”', 'P2', '$80', ['', 'under $100', 'under $100']], ['“Battery died early”', 'P3', '$300', ['', '', 'P3 is fine']]];
  var cells = revs.map(function (r) {
    var row = el('div', 'rw'), p = el('span'); p.innerHTML = '<b>' + r[1] + '</b> ' + r[2]; var c = el('span', 'c');
    row.append(el('span', '', r[0]), p, c); $('ptab').appendChild(row); return c;
  });
  var psays = ['Four empty cells, so four calls.', '<b>P2</b> costs $80, so its review cannot matter. Three calls.', 'The photos showed that <b>P3</b> is not defective, so both of its reviews drop out. <b>One call.</b>'];
  function probe(s) {
    markProbe(s);
    document.querySelectorAll('#psql span').forEach(function (l) { var p = +(l.dataset.p || 0); l.className = p > s ? 'off' : p === s ? 'new' : ''; });
    cells.forEach(function (c, i) { var w = revs[i][3][s]; c.className = 'c ' + (w ? 'out' : 'need'); c.textContent = w || 'needed'; });
    $('psay').innerHTML = psays[s];
  }
  var markProbe = choices($('psteps'), ['1. Empty cells', '2. Add the join and price', '3. Add what the photos showed'], probe);
  probe(0);

  var copy = $('copy');
  if (navigator.clipboard) { copy.hidden = false; copy.onclick = function () { navigator.clipboard.writeText($('bib').textContent).then(function () { copy.textContent = 'Copied'; setTimeout(function () { copy.textContent = 'Copy'; }, 1500); }); }; }
})();
