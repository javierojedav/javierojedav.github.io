/* ==========================================================================
   site.js — automatic counts, publication cards, filters and year charts
   --------------------------------------------------------------------------
   You never need to type a count again. Every number that comes from a list
   (papers, presentations, news, students…) is computed here when the page
   loads.

   HOW TO ADD THINGS
   - Copy an existing box (.pub-item, .conf-item, .news-item, …) and edit it.
   - Year headings only need the year:  <div class="year-heading">2027</div>
     The "N presentations" / "N items" text is added automatically.
   - Presentation numbers (.conf-num) are filled in automatically.
   - Publications: keep the journal badge, e.g.
       <span class="badge">JGR-SE · IF 4.8</span>
     Colour (Q1 red / Q2 blue / Q3 grey) and impact factor come from the
     JOURNALS table below, so the same journal always looks the same.
     A new journal: add one line to JOURNALS (otherwise the badge is used).
   - data-auto="NAME" on any element shows counter NAME (see COUNTERS).
     data-since="2014-08" shows the full years since that month.
     data-suffix="+" appends text after the number.
   - Check every count from the browser console (F12):  SiteCounts()
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 1. Journals: quartile and impact factor (edit here) ---------- */
  // q: 1 = Q1 (red), 2 = Q2 (blue), 3 = Q3 (grey). if: impact factor shown in the box.
  var JOURNALS = {
    'Science': { q: 1, if: 51.6 },
    'SA':      { q: 1, if: 14.8 },   // Science Advances
    'JBE':     { q: 1, if: 8.1 },    // Journal of Building Engineering
    'TSR':     { q: 1, if: 5.3 },    // The Seismic Record (the CV says 4.9: check)
    'EPSL':    { q: 1, if: 5.3 },
    'SDEE':    { q: 1, if: 5.2 },
    'JGR-SE':  { q: 1, if: 4.8 },
    'GRL':     { q: 2, if: 5.5 },    // blue on the current site: check
    'ES':      { q: 2, if: 4.8 },    // Earthquake Spectra
    'SRL':     { q: 2, if: 3.2 },
    'BSSA':    { q: 2, if: 3.1 },
    'SE':      { q: 2, if: 3.0 },    // Solid Earth
    'JSAMES':  { q: 3, if: 1.9 }
  };
  // Indexing tag on peer-reviewed papers, unless the item has data-index="…"
  // (values as listed in the UdeC academic catalogue).
  var DEFAULT_INDEX = 'WoS · Scopus';

  var $all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var txt = function (el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; };
  var ME = /^ojeda\b/i;
  var fold = function (s) { return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };

  /* ---------- 2. Publications ---------- */
  function pubInfo(item) {
    var badge = item.querySelector('.pub-title .badge');
    var raw = txt(badge);
    var abbr = raw.split('·')[0].trim();
    var m = raw.match(/IF\s*([\d.]+)/i);
    var j = JOURNALS[abbr] || {};
    var q = j.q;
    if (!q && badge) {
      var st = badge.getAttribute('style') || '';
      q = /redbg/.test(st) ? 1 : /bluebg/.test(st) ? 2 : 3;
    }
    var authors = txt(item.querySelector('.pub-authors'));
    return {
      abbr: abbr, q: q || 3, ifv: j.if != null ? j.if : (m ? +m[1] : null),
      first: ME.test(authors), equal: /^[^,]*,\s*ojeda j\.\*/i.test(authors),
      year: txt(item.querySelector('.pub-year')).replace(/\D/g, '')
    };
  }

  function buildPubCards() {
    $all('.pub-item').forEach(function (item) {
      if (item.querySelector('.pub-if')) return;
      var info = pubInfo(item);
      var group = item.closest('.pub-group');
      var peer = group && group.id === 'pub-peer';
      item.classList.add('q' + info.q);
      item.dataset.q = info.q;
      var badge = item.querySelector('.pub-title .badge');
      if (badge) badge.classList.add('pub-badge-src');

      var doi = $all('.pub-links a', item).filter(function (a) { return /DOI/i.test(a.textContent); })[0];
      var title = item.querySelector('.pub-title');
      if (doi && title) {
        var a = document.createElement('a');
        a.className = 'pub-title-link'; a.href = doi.href; a.target = '_blank'; a.rel = 'noopener';
        while (title.firstChild && title.firstChild !== badge) a.appendChild(title.firstChild);
        title.insertBefore(a, title.firstChild);
      }

      var content = item.querySelector('.pub-content');
      var links = item.querySelector('.pub-links');
      if (!links) { links = document.createElement('div'); links.className = 'pub-links'; content.appendChild(links); }
      var jl = item.querySelector('.pub-journal');
      if (!jl) {
        jl = document.createElement('div'); jl.className = 'pub-journal';
        jl.textContent = info.abbr ? 'Target journal: ' + info.abbr : '';
        content.insertBefore(jl, links);
      }
      // year in brackets after the journal, same font:  Science (2020)
      var yr = txt(item.querySelector('.pub-year'));
      jl.appendChild(document.createTextNode((jl.textContent ? ' ' : '') + '(' + (/prep/i.test(yr) ? 'in prep.' : yr) + ')'));
      item.classList.add('pub-compact');

      // role and indexing are kept as data (not shown): used by the counters
      item.dataset.role = info.first ? 'first' : (info.equal ? 'equal' : 'coauthor');
      if (peer && !item.getAttribute('data-index')) item.setAttribute('data-index', DEFAULT_INDEX);
      if (!links.children.length) links.style.display = 'none';

      // quartile first, then the 5-year impact factor, both in the quartile colour
      var qb = document.createElement('span'); qb.className = 'pub-link pub-qbox qb' + info.q;
      qb.textContent = 'Q' + info.q; qb.title = 'Journal quartile';
      links.appendChild(qb);
      if (info.ifv != null) {
        var ifb = document.createElement('span'); ifb.className = 'pub-link pub-ifbox qb' + info.q;
        ifb.textContent = '5-yr IF: ' + info.ifv; ifb.title = info.abbr + ' · 5-year impact factor';
        links.appendChild(ifb);
      }
      links.style.display = '';
    });
  }

  function pubSummary() {
    var tabs = document.querySelector('.pub-tabs'); if (!tabs) return;
    var bar = document.createElement('div'); bar.className = 'pub-summary';
    bar.innerHTML =
      '<div class="pub-kpi"><b></b><span></span></div>' +
      '<div class="pub-kpi"><b></b><span>first author</span></div>' +
      '<div class="pub-qfilter" role="group" aria-label="Filter by quartile">' +
        '<button type="button" class="qchip active" data-q="all">All</button>' +
        [1, 2, 3].map(function (q) { return '<button type="button" class="qchip qc' + q + '" data-q="' + q + '"><i></i>Q' + q + ' <span class="qn"></span></button>'; }).join('') +
      '</div>';
    tabs.parentNode.insertBefore(bar, tabs);
    function refresh(type) {
      var items = $all('#pub-' + type + ' .pub-item'), infos = items.map(pubInfo);
      $all('.qchip[data-q]', bar).forEach(function (c) {
        var s = c.querySelector('.qn'); if (s) s.textContent = items.filter(function (i) { return i.dataset.q === c.dataset.q; }).length;
      });
      var kp = bar.querySelectorAll('.pub-kpi');
      kp[0].querySelector('b').textContent = items.length;
      kp[0].querySelector('span').textContent = { peer: 'peer-reviewed', review: 'under review', prep: 'in preparation' }[type];
      kp[1].querySelector('b').textContent = infos.filter(function (p) { return p.first || p.equal; }).length;
    }
    $all('.qchip', bar).forEach(function (b) {
      b.addEventListener('click', function () {
        $all('.qchip', bar).forEach(function (x) { x.classList.toggle('active', x === b); });
        var q = b.dataset.q;
        $all('.pub-item').forEach(function (it) { it.classList.toggle('hidden', q !== 'all' && it.dataset.q !== q); });
      });
    });
    window.showPubs = function (type, btn) {
      $all('.pub-group').forEach(function (g) { g.classList.remove('active'); });
      $all('.pub-tab').forEach(function (t) { t.classList.remove('active'); });
      document.getElementById('pub-' + type).classList.add('active');
      btn.classList.add('active');
      refresh(type);
    };
    refresh('peer');
  }

  /* ---------- 3. Communications (presentations) ---------- */
  function confKind(el) {
    var badges = (txt(el.querySelector('.conf-badges')) + ' ' + txt(el.querySelector('.conf-type'))).toUpperCase();
    var mine = el.classList.contains('my-talk');
    var invited = el.classList.contains('invited') || badges.indexOf('INVITED') > -1;
    var poster = badges.indexOf('POSTER') > -1;
    return { mine: mine, invited: invited, poster: poster, talk: !poster };
  }
  function firstAuthorIsMe(el) { return ME.test(txt(el.querySelector('.conf-authors'))); }
  function venueSeries(el) {
    var v = txt(el.querySelector('.conf-venue'));
    v = v.split(' · ')[0].split(' — ')[0];
    v = v.replace(/\(.*?\)/g, '').replace(/^(?:[IVXL]+|\d+(?:st|nd|rd|th))\s+/i, '')
         .replace(/\b(19|20)\d{2}\b/g, '').replace(/\+L\b/, '')
         .replace(/\b(Fall|Annual)\s+Meeting/i, 'Meeting').replace(/\s+/g, ' ').trim().toLowerCase();
    if (/^agu/.test(v)) v = 'agu';
    if (/^ssa/.test(v)) v = 'ssa';
    if (/joint workshop on slow/.test(v)) v = 'joint workshop on slow earthquakes';
    return v;
  }

  /* ---------- 4. Outreach news categories (from the icon you choose) ---------- */
  var NEWS_CATS = [
    { key: 'press',  name: 'Press & web',          icons: ['📰', '🌐'] },
    { key: 'media',  name: 'TV, radio & podcasts', icons: ['📺', '📻', '🎙', '▶'] },
    { key: 'social', name: 'Social media',         icons: ['📸'] },
    { key: 'award',  name: 'Recognition',          icons: ['🏆', '🎓', '🏛'] },
    { key: 'field',  name: 'Schools & fieldwork',  icons: ['🏫', '🌊', '✈'] }
  ];
  function newsCat(item) {
    var ic = txt(item.querySelector('.news-icon'));
    for (var i = 0; i < NEWS_CATS.length; i++)
      for (var k = 0; k < NEWS_CATS[i].icons.length; k++) if (ic.indexOf(NEWS_CATS[i].icons[k]) === 0) return NEWS_CATS[i];
    return NEWS_CATS[0];
  }

  /* ---------- 5. Counters ---------- */
  var external = {};
  var COUNTERS = {
    'pubs-peer':    function () { return $all('#pub-peer .pub-item').length; },
    'pubs-review':  function () { return $all('#pub-review .pub-item').length; },
    'pubs-prep':    function () { return $all('#pub-prep .pub-item').length; },
    'pubs-wos':     function () { return $all('#pub-peer .pub-item').filter(function (i) { return !/^(no|scopus)/i.test(i.getAttribute('data-index') || ''); }).length; },
    'conf-total-ext': function () { return external.confTotal; },
    'conf-total':   function () { return $all('.conf-item').length; },
    'conf-first':   function () { return $all('.conf-item').filter(firstAuthorIsMe).length; },
    'conf-mine':    function () { return $all('.conf-item').filter(function (e) { return confKind(e).mine; }).length; },
    'conf-invited': function () { return $all('.conf-item').filter(function (e) { return confKind(e).invited; }).length; },
    'conf-venues':  function () { var s = {}; $all('.conf-item').forEach(function (e) { s[venueSeries(e)] = 1; }); return Object.keys(s).length; },
    'news-total':   function () { return $all('#media .news-item').length; },
    'school-talks': function () { return $all('#schools .school-card').reduce(function (n, c) { return n + txt(c.querySelector('.school-where')).split(' · ').length; }, 0); },
    'blog-posts':   function () { return $all('#egu-blog .blog-item').length; },
    'outreach-projects': function () { return $all('#projects .proj-card').length; },
    'courses':      function () { return $all('.course-item[data-course]').length; },
    'students':     function () { return $all('.student-card').length; },
    'students-current': function () { return $all('.student-card.current').length; },
    'school-projects':  function () { return $all('#school-projects .school-card').length; }
  };
  function yearsSince(ym) {
    var p = ym.split('-'), y = +p[0], m = +(p[1] || 1), now = new Date();
    return Math.max(0, now.getFullYear() - y - ((now.getMonth() + 1) < m ? 1 : 0));
  }
  function fillAuto() {
    $all('[data-auto]').forEach(function (el) {
      var f = COUNTERS[el.getAttribute('data-auto')], n = f ? f() : undefined;
      if (typeof n === 'number' && !isNaN(n)) el.textContent = n + (el.getAttribute('data-suffix') || '');
    });
    $all('[data-since]').forEach(function (el) { el.textContent = yearsSince(el.getAttribute('data-since')) + (el.getAttribute('data-suffix') || ''); });
  }

  /* ---------- 6. Year headings: the count is added automatically ---------- */
  function yearLabel(g) {
    var h = g.querySelector('.year-heading'); if (!h) return '?';
    var t = h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild.nodeValue : txt(h);
    return t.trim();
  }
  function updateYearCounts() {
    $all('.year-group, .year-block').forEach(function (g) {
      var h = g.querySelector('.year-heading'); if (!h) return;
      var c = h.querySelector('.year-count');
      if (!c) { c = document.createElement('span'); c.className = 'year-count'; h.appendChild(document.createTextNode(' ')); h.appendChild(c); }
      var all = $all('.conf-item, .news-item', g), vis = all.filter(function (e) { return !e.classList.contains('hidden'); });
      var noun = g.classList.contains('year-group') ? 'presentation' : 'item';
      var n = all.length, s = n === 1 ? noun : noun + 's';
      c.textContent = vis.length === n ? n + ' ' + s : vis.length + ' of ' + n + ' ' + s;
      if (!g.id) g.id = 'y' + yearLabel(g).replace(/\D+/g, '-');
      g.style.display = vis.length ? '' : 'none';
    });
    var items = $all('.conf-item');
    items.forEach(function (el, i) { var num = el.querySelector('.conf-num'); if (num) num.textContent = items.length - i; });
  }

  /* ---------- 7. Compact year chart (wide and short; click a year to jump) ---------- */
  function yearChart(host, rows, opt) {
    var max = Math.max.apply(null, rows.map(function (r) { return r.a + (r.b || 0); })) || 1;
    var two = rows.some(function (r) { return r.b; });
    var h = '<div class="viz-head"><span class="viz-title">' + opt.title + '</span>';
    if (two) h += '<span class="viz-legend"><span><i style="background:var(--viz-a)"></i>' + opt.aName + '</span><span><i style="background:var(--viz-b)"></i>' + opt.bName + '</span></span>';
    h += '</div>' + (opt.note ? '<div class="viz-note">' + opt.note + '</div>' : '') + '<div class="viz-cols" role="img" aria-label="' + opt.title + '">';
    rows.forEach(function (r) {
      var tot = r.a + (r.b || 0);
      var tip = r.label + ': ' + tot + ' ' + opt.unit + (two ? ' (' + r.a + ' ' + opt.aName.toLowerCase() + ', ' + r.b + ' ' + opt.bName.toLowerCase() + ')' : '');
      h += '<a class="viz-col' + (r.target ? '' : ' nolink') + '"' + (r.target ? ' href="#' + r.target + '"' : '') + ' title="' + tip + '">' +
             '<span class="viz-val">' + (tot || '') + '</span>' +
             '<span class="viz-stack" style="height:' + (tot / max * 100) + '%">' +
               (two && r.b ? '<span class="viz-seg viz-b" style="flex:' + r.b + '"></span>' : '') +
               (r.a ? '<span class="viz-seg viz-a" style="flex:' + r.a + '"></span>' : '') +
             '</span><span class="viz-lab">' + r.label + '</span></a>';
    });
    h += '</div><details class="viz-table"><summary>Show as table</summary><table><thead><tr><th>Year</th>' +
         (two ? '<th>' + opt.aName + '</th><th>' + opt.bName + '</th>' : '') + '<th>Total</th></tr></thead><tbody>';
    rows.forEach(function (r) { h += '<tr><td>' + r.label + '</td>' + (two ? '<td>' + r.a + '</td><td>' + r.b + '</td>' : '') + '<td>' + (r.a + (r.b || 0)) + '</td></tr>'; });
    host.innerHTML = h + '</tbody></table></details>';
    host.classList.add('viz-panel');
  }
  function insertBefore(el) { var p = document.createElement('div'); el.parentNode.insertBefore(p, el); return p; }
  function insertAfter(el) { var p = document.createElement('div'); el.parentNode.insertBefore(p, el.nextSibling); return p; }

  /* ---------- 8. Page wiring ---------- */
  function communicationsPage() {
    var all = document.getElementById('conf-all'); if (!all) return;
    // TALK / POSTER / INVITED badge moves to a tile on the right of each box
    $all('.conf-item').forEach(function (el) {
      var b = el.querySelector('.badge-talk, .badge-poster, .badge-invited');
      if (!b) return;
      var tile = document.createElement('div');
      tile.className = 'conf-type ' + (b.classList.contains('badge-poster') ? 't-poster' : b.classList.contains('badge-invited') ? 't-invited' : 't-talk');
      tile.textContent = /POSTER/i.test(b.textContent) ? 'Poster' : /INVITED/i.test(b.textContent) ? 'Invited' : 'Talk';
      el.appendChild(tile);
      var holder = b.parentNode; b.remove();
      if (holder && holder.classList.contains('conf-badges') && !holder.children.length) holder.remove();
    });
    var controls = document.querySelector('.controls');
    var rows = $all('.year-group').reverse().map(function (g) {
      var it = $all('.conf-item', g), a = it.filter(function (e) { return confKind(e).mine; }).length;
      return { label: yearLabel(g), a: a, b: it.length - a, target: g.id };
    });
    yearChart(insertBefore(controls), rows, { title: 'Presentations per year', aName: 'My talks & posters', bName: 'Co-author', unit: 'presentations', note: 'Click a year to jump to it.' });

    var current = 'all';
    function apply() {
      var q = fold(document.getElementById('conf-search').value).trim(), vis = 0;
      $all('.conf-item').forEach(function (el) {
        var k = confKind(el);
        var ok = current === 'all' || (current === 'my' && k.mine) || (current === 'invited' && k.invited) ||
                 (current === 'talk' && k.talk) || (current === 'poster' && k.poster);
        var hay = fold((el.dataset.text || '') + ' ' + el.textContent);
        var tOk = !q || q.split(/\s+/).every(function (w) { return hay.indexOf(w) > -1; });
        el.classList.toggle('hidden', !(ok && tOk)); if (ok && tOk) vis++;
      });
      updateYearCounts();
      document.getElementById('conf-count').textContent = vis + (vis === 1 ? ' result' : ' results');
      var nr = document.getElementById('no-results'); if (nr) nr.style.display = vis ? 'none' : 'block';
    }
    window.filterConf = function (type, btn) {
      current = type;
      $all('.filter-btn').forEach(function (b) { b.classList.remove('active'); });
      if (btn) btn.classList.add('active');
      apply();
    };
    window.searchConf = apply;
    if (location.hash === '#invited') {
      window.filterConf('invited', $all('.filter-btn').filter(function (b) { return /invited/i.test(b.textContent); })[0]);
    } else apply();
  }

  function indexPage() {
    var peer = document.getElementById('pub-peer'); if (!peer) return;
    buildPubCards();
    pubSummary();
    var by = {};
    $all('.pub-item', peer).forEach(function (p) { var y = pubInfo(p).year; by[y] = (by[y] || 0) + 1; });
    var ys = Object.keys(by).map(Number).sort(), rows = [];
    for (var y = ys[0]; y <= ys[ys.length - 1]; y++) rows.push({ label: String(y), a: by[y] || 0 });
    yearChart(insertAfter(document.querySelector('.pub-summary')), rows, { title: 'Peer-reviewed papers per year', unit: 'papers' });

    if (document.querySelector('[data-auto="conf-total-ext"]') && window.fetch && location.protocol !== 'file:') {
      fetch('communications.html').then(function (r) { return r.text(); }).then(function (html) {
        external.confTotal = new DOMParser().parseFromString(html, 'text/html').querySelectorAll('.conf-item').length;
        fillAuto();
      }).catch(function () {});
    }
  }

  function outreachPage() {
    var media = document.getElementById('media'); if (!media) return;
    var items = $all('.news-item', media);
    items.forEach(function (it) {
      var c = newsCat(it); it.dataset.cat = c.key; it.classList.add('cat-' + c.key);
      var body = it.querySelector('.news-body') || it;
      var l = document.createElement('div'); l.className = 'news-cat'; l.textContent = c.name;
      body.insertBefore(l, body.firstChild);
      var nt = it.querySelector('.news-title');
      if (nt && !it.querySelector('.news-badge')) {   // no source label yet: flag it so it is easy to spot
        var o = document.createElement('span'); o.className = 'news-badge nb-other'; o.textContent = 'Other';
        nt.appendChild(o);
      }
    });
    updateYearCounts();
    var rows = $all('.year-block', media).reverse().map(function (g) {
      return { label: yearLabel(g).replace(/\s*[–-]\s*\d{2}(\d{2})$/, '–$1'), a: $all('.news-item', g).length, target: g.id };
    });
    var h2 = media.querySelector('h2');
    var chart = insertAfter(h2);
    yearChart(chart, rows, { title: 'News & press per year', unit: 'items', note: 'The first column groups 2016–2020. Click a year to jump to it.' });

    var counts = {}; items.forEach(function (i) { counts[i.dataset.cat] = (counts[i.dataset.cat] || 0) + 1; });
    var chips = insertAfter(chart); chips.className = 'news-filter';
    chips.innerHTML = '<button type="button" class="nchip active" data-cat="all">All <span>' + items.length + '</span></button>' +
      NEWS_CATS.filter(function (c) { return counts[c.key]; }).map(function (c) {
        return '<button type="button" class="nchip cat-' + c.key + '" data-cat="' + c.key + '"><i></i>' + c.name + ' <span>' + counts[c.key] + '</span></button>';
      }).join('');
    $all('.nchip', chips).forEach(function (b) {
      b.addEventListener('click', function () {
        $all('.nchip', chips).forEach(function (x) { x.classList.toggle('active', x === b); });
        items.forEach(function (i) { i.classList.toggle('hidden', b.dataset.cat !== 'all' && i.dataset.cat !== b.dataset.cat); });
        updateYearCounts();
      });
    });
  }

  /* ---------- 9. Web of Science numbers from data/metrics.json ---------- */
  function loadMetrics() {
    if (!document.querySelector('[data-metric]') || !window.fetch || location.protocol === 'file:') return;
    fetch('data/metrics.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (m) {
      if (m.updated) {
        var d = new Date(m.updated + 'T12:00:00');
        m.updated_label = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      }
      $all('[data-metric]').forEach(function (el) {
        var v = m[el.getAttribute('data-metric')];
        if (v !== undefined && v !== null) el.textContent = v;
      });
    }).catch(function () {});
  }

  /* ---------- 10. Country flags as images ----------
     Windows does not draw flag emoji (🇨🇱 shows as "CL"). Each flag emoji is
     swapped for assets/flags/<code>.svg when that file exists. */
  var FLAGS = ['ca', 'cl', 'de', 'es', 'fr', 'gb', 'gr', 'it', 'jp', 'mx', 'us'];
  function replaceFlags() {
    var re = /([\uD83C][\uDDE6-\uDDFF]){2}/g;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false), nodes = [];
    var has = /(\uD83C[\uDDE6-\uDDFF]){2}/;
    while (walker.nextNode()) if (has.test(walker.currentNode.nodeValue)) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      var frag = document.createDocumentFragment(), last = 0, v = n.nodeValue, m;
      re.lastIndex = 0;
      while ((m = re.exec(v))) {
        var cps = Array.from(m[0]), code = cps.map(function (c) { return String.fromCharCode(c.codePointAt(0) - 0x1F1E6 + 97); }).join('');
        frag.appendChild(document.createTextNode(v.slice(last, m.index)));
        if (FLAGS.indexOf(code) > -1) {
          var img = document.createElement('img');
          img.src = 'assets/flags/' + code + '.svg'; img.alt = code.toUpperCase(); img.className = 'flag';
          frag.appendChild(img);
        } else frag.appendChild(document.createTextNode(m[0]));
        last = m.index + m[0].length;
      }
      frag.appendChild(document.createTextNode(v.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
  }

  /* ---------- 11. Home page: a seismogram drawn across the hero ----------
     A synthetic record (noise, P wave, S wave, coda), generated in the browser.
     Drawn once on load; static for visitors who prefer reduced motion. */
  function heroSeismogram() {
    var hero = document.querySelector('header .hero'); if (!hero) return;
    var W = 1200, H = 110, N = 1400, mid = H / 2, seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; }
    var tP = 0.30, tS = 0.41, pts = [];
    for (var i = 0; i < N; i++) {
      var t = i / N, a = 1.2;                                     // background noise
      if (t > tP) a += 9 * Math.exp(-(t - tP) * 22);             // P wave
      if (t > tS) a += 46 * Math.exp(-(t - tS) * 9);              // S wave and coda
      var y = mid + a * (rnd() * 1.6 + 0.55 * Math.sin(i * 0.9));
      pts.push((i * W / N).toFixed(1) + ',' + Math.max(2, Math.min(H - 2, y)).toFixed(1));
    }
    var wrap = document.createElement('div'); wrap.className = 'seismo';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><polyline points="' + pts.join(' ') + '"/></svg>' +
      '<span class="seismo-lab seismo-p" style="left:calc(var(--pad) + (100% - 2 * var(--pad)) * ' + tP + ')">P</span>' +
      '<span class="seismo-lab seismo-s" style="left:calc(var(--pad) + (100% - 2 * var(--pad)) * ' + tS + ')">S</span>' +
      '<span class="seismo-meta">Mimicking earthquakes at UdeC · 36.83°S 73.03°W · Concepción, Chile. Relax, it\'s just my code shaking.</span>';
    var header = hero.parentNode; header.appendChild(wrap);
    var line = wrap.querySelector('polyline');
    var len = 0; try { len = line.getTotalLength(); } catch (e) {}
    if (len && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
      requestAnimationFrame(function () { wrap.classList.add('draw'); line.style.strokeDashoffset = 0; });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    heroSeismogram();
    replaceFlags();
    loadMetrics();
    updateYearCounts();
    fillAuto();
    communicationsPage();
    indexPage();
    outreachPage();
  });

  window.SiteCounts = function () { var o = {}; Object.keys(COUNTERS).forEach(function (k) { o[k] = COUNTERS[k](); }); return o; };
})();
