/* Nepal Government Directory: search, filters and the phone list switch.
   The page works without this file; it only hides what does not match. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  root.classList.add('js');
  var DEV = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
  function norm(s) {
    return (s || '').toLowerCase().replace(/[०-९]/g, function (c) { return DEV[c]; }).replace(/\s+/g, ' ').trim();
  }
  var q = doc.getElementById('q'), prov = doc.getElementById('prov'), live = doc.getElementById('live'),
      count = doc.getElementById('count'), empty = doc.getElementById('empty'),
      clear = doc.getElementById('clear'), nf = doc.getElementById('nfilters');
  var chips = [].slice.call(doc.querySelectorAll('.chip'));
  var vbtns = [].slice.call(doc.querySelectorAll('.vbtn'));
  var cards = [].slice.call(doc.querySelectorAll('#cards .card'));
  var rows = [].slice.call(doc.querySelectorAll('#phones tbody tr'));
  var groups = [].slice.call(doc.querySelectorAll('#cards .group'));
  var cats = [].slice.call(doc.querySelectorAll('#cards .cat'));
  var state = { cat: 'all', view: 'cards' };

  function matches(el, terms, p, onlyLive) {
    if (state.cat !== 'all' && el.getAttribute('data-cat') !== state.cat) return false;
    if (p && el.getAttribute('data-prov') !== p) return false;
    if (onlyLive && el.getAttribute('data-status') !== 'live') return false;
    var t = el._t || (el._t = norm(el.textContent + ' ' + (el.getAttribute('data-k') || '')));
    for (var i = 0; i < terms.length; i++) if (t.indexOf(terms[i]) === -1) return false;
    return true;
  }

  // the text of a row that can be seen while its details are closed
  function headText(el) {
    if (!el._h) {
      var t = el.getAttribute('data-k') || '';
      ['.who', '.reach', '.note'].forEach(function (s) { var x = el.querySelector(s); if (x) t += ' ' + x.textContent; });
      el._h = norm(t);
    }
    return el._h;
  }
  // open a row's details when that is where the match is, or when the search leaves only a few offices; close again only what was opened here
  function reveal(el, terms, few) {
    var d = el.querySelector('.rest');
    if (!d) return;
    var want = terms.length > 0 && (few || terms.some(function (t) { return headText(el).indexOf(t) === -1; }));
    if (want && !d.open) { d.open = true; d._auto = true; }
    else if (!want && d._auto) { d.open = false; d._auto = false; }
  }
  // mark the searched words in the first results (browsers without the highlight API show the list unmarked)
  function mark(terms) {
    if (!window.Highlight || !window.CSS || !CSS.highlights) return;
    CSS.highlights.delete('found');
    if (!terms.length) return;
    var hl = new Highlight(), done = 0, src = state.view === 'phones' ? rows : cards;
    for (var i = 0; i < src.length && done < 40; i++) {
      if (src[i].hidden) continue;
      done++;
      var w = doc.createTreeWalker(src[i], 4), n;
      while ((n = w.nextNode())) {
        var txt = n.nodeValue.toLowerCase().replace(/[०-९]/g, function (c) { return DEV[c]; });
        if (txt.length !== n.nodeValue.length || (n.parentNode.closest && n.parentNode.closest('summary,button'))) continue;
        for (var k = 0; k < terms.length; k++) {
          for (var at = txt.indexOf(terms[k]); at !== -1; at = txt.indexOf(terms[k], at + terms[k].length)) {
            var r = doc.createRange(); r.setStart(n, at); r.setEnd(n, at + terms[k].length); hl.add(r);
          }
        }
      }
    }
    CSS.highlights.set('found', hl);
  }

  function apply() {
    var terms = norm(q.value).split(' ').filter(Boolean), p = prov.value, onlyLive = live.checked;
    var shown = 0, shownRows = 0, i;
    for (i = 0; i < cards.length; i++) { var ok = matches(cards[i], terms, p, onlyLive); cards[i].hidden = !ok; if (ok) shown++; }
    for (i = 0; i < rows.length; i++) { var ok2 = matches(rows[i], terms, p, onlyLive); rows[i].hidden = !ok2; if (ok2) shownRows++; }
    for (i = 0; i < groups.length; i++) {
      var left = groups[i].querySelectorAll('.card:not([hidden])').length;
      groups[i].hidden = !left;
      groups[i].querySelector('.gn').textContent = left;
    }
    root.classList.toggle('searching', terms.length > 0);
    for (i = 0; i < cats.length; i++) cats[i].hidden = !cats[i].querySelector('.card:not([hidden])');
    for (i = 0; i < cards.length; i++) reveal(cards[i], cards[i].hidden ? [] : terms, shown <= 3);
    mark(terms);
    empty.hidden = (state.view === 'phones' ? shownRows : shown) !== 0;
    var used = (state.cat !== 'all' ? 1 : 0) + (p ? 1 : 0) + (onlyLive ? 1 : 0);
    clear.hidden = !used && !terms.length;
    nf.hidden = !used; nf.textContent = used;
    count.textContent = state.view === 'phones'
      ? shownRows + (shownRows === 1 ? ' phone line' : ' phone lines')
      : shown + (shown === cards.length ? '' : ' of ' + cards.length) + (cards.length === 1 ? ' office' : ' offices');
    try {
      var params = [];
      if (q.value) params.push('q=' + encodeURIComponent(q.value));
      if (state.cat !== 'all') params.push('level=' + state.cat);
      if (p) params.push('province=' + encodeURIComponent(p));
      if (onlyLive) params.push('live=1');
      if (state.view === 'phones') params.push('view=phones');
      history.replaceState(null, '', location.pathname + (params.length ? '?' + params.join('&') : '') + location.hash);
    } catch (e) {}
  }

  function setCat(c) {
    state.cat = c;
    chips.forEach(function (b) { var on = b.getAttribute('data-cat') === c; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  function setView(v) {
    state.view = v;
    root.classList.toggle('v-phones', v === 'phones');
    vbtns.forEach(function (b) { var on = b.getAttribute('data-view') === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }

  chips.forEach(function (b) { b.addEventListener('click', function () { setCat(b.getAttribute('data-cat')); apply(); toTop(); }); });
  vbtns.forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-view')); apply(); toTop(); }); });
  var timer;
  q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { apply(); toTop(); }, 90); });
  prov.addEventListener('change', function () { apply(); toTop(); });
  live.addEventListener('change', function () { apply(); toTop(); });

  // after a change, show the start of the new list if the reader had scrolled past it
  function toTop() {
    var d = doc.querySelector('.dir'), bar = doc.getElementById('find');
    var res = doc.querySelector('.results');
    if (d && res.getBoundingClientRect().top < bar.offsetHeight) (window.innerWidth < 960 ? res : d).scrollIntoView({ behavior: 'instant', block: 'start' });
  }

  function reset() { q.value = ''; prov.value = ''; live.checked = false; setCat('all'); }
  clear.addEventListener('click', function () { reset(); apply(); toTop(); q.focus({ preventScroll: true }); });
  doc.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    e.preventDefault(); q.focus(); q.select();
  });

  // copy one office's own contacts as plain text, with the page they come from
  function words(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  doc.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.copy') : null;
    if (!b || !navigator.clipboard) return;
    var c = b.closest('.card'), en = words(c.querySelector('.en')).replace(/\*$/, ''), web = c.querySelector('.web a'), out = [words(c.querySelector('h4'))];
    if (en) out.push(en);
    [].forEach.call(c.querySelectorAll('.reach li'), function (li) { out.push(words(li)); });
    if (c.querySelector('.addr')) out.push(words(c.querySelector('.addr')));
    if (web) out.push(web.href);
    out.push(words(c.querySelector('.source')));
    navigator.clipboard.writeText(out.filter(Boolean).join('\n')).then(function () { b.textContent = 'Copied'; b.classList.add('done'); },
      function () { b.textContent = 'Could not copy'; }).then(function () {
      setTimeout(function () { b.textContent = 'Copy contacts'; b.classList.remove('done'); }, 1800);
    });
  });

  // a link from the phone list to an office card: show the cards again, clear filters that would hide it
  doc.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('#phones tbody th a') : null;
    if (!a) return;
    reset(); setView('cards'); apply();
    openTarget(a.getAttribute('href').slice(1));
  });

  // a link to one office opens its details
  function openTarget(id) {
    var c = id && doc.getElementById(id), d = c && c.querySelector('.rest');
    if (d) d.open = true;
    if (!c || !c.classList.contains('card')) return;
    // rows far away have only an estimated height until they are drawn, so go there again until the place holds still
    var tries = 0, last = null;
    (function go() {
      c.scrollIntoView({ behavior: 'instant', block: 'start' });
      var top = Math.round(c.getBoundingClientRect().top), still = top === last;
      last = top;
      if (!still && ++tries < 12) requestAnimationFrame(function () { requestAnimationFrame(go); });
    })();
  }
  window.addEventListener('hashchange', function () { openTarget(location.hash.slice(1)); });

  // theme button, same storage key as the rest of the site
  var tb = doc.querySelector('.theme-btn');
  if (tb) {
    var dark = function () {
      var t = root.getAttribute('data-theme');
      return t ? t === 'dark' : (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    };
    tb.setAttribute('aria-pressed', dark() ? 'true' : 'false');
    tb.addEventListener('click', function () {
      var next = dark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      tb.setAttribute('aria-pressed', next === 'dark' ? 'true' : 'false');
      try { localStorage.setItem('gtn-theme', next); } catch (e) {}
    });
  }

  // start from the address, so a filtered view can be shared
  try {
    var sp = new URLSearchParams(location.search);
    if (sp.get('q')) q.value = sp.get('q');
    var lv = sp.get('level');
    if (lv && chips.some(function (b) { return b.getAttribute('data-cat') === lv; })) setCat(lv);
    if (sp.get('province')) prov.value = sp.get('province');
    if (sp.get('live') === '1') live.checked = true;
    if (sp.get('view') === 'phones') setView('phones');
  } catch (e) {}
  apply();
  openTarget(location.hash.slice(1));
})();
