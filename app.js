/* Beads Poetry gallery prototype v2.
   Halls are product categories (Rings, Necklaces, ...), collections are a separate way in.
   Pages: index.html (The Entrance), hall.html?h=<hall> | ?c=<collection> | ?view=collections, exhibit.html?p=<handle>. */
(function () {
  'use strict';
  var BP = window.BP;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  /* ---------- the gallery plan ---------- */
  var HALLS = [
    { slug: 'rings', num: '01', title: 'Rings', sub: 'Handmade beaded rings', tag: 'A curated selection of beaded rings where detail meets wearable art.', types: ['Ring'], wall: '#EEE3D6' },
    { slug: 'necklaces', num: '02', title: 'Necklaces', sub: 'Handmade beaded necklaces', tag: 'Artful necklaces in beads', types: ['Necklace'], wall: '#EDE1D3' },
    { slug: 'pendants', num: '03', title: 'Pendants', sub: 'Handmade beaded pendants', tag: 'Small forms, quiet statements', types: ['Pendant'], wall: '#EFE6DA' },
    { slug: 'bracelets', num: '04', title: 'Bracelets', sub: 'Handmade beaded bracelets', tag: 'Woven geometry for the wrist', types: ['Bracelet'], wall: '#ECE0D1' },
    { slug: 'earrings', num: '05', title: 'Earrings', sub: 'Handmade beaded earrings', tag: 'Light caught in every bead', types: ['Earrings'], wall: '#EEE4D8' },
    { slug: 'sets', num: '06', title: 'Jewelry Sets', sub: 'Handmade beaded jewelry sets', tag: 'Pieces composed to be worn together', types: ['Set'], wall: '#EBDFD0' },
    { slug: 'watch-bands', num: '07', title: 'Watch Bands', sub: 'Handmade beaded watch bands', tag: 'Time, dressed in beads', types: ['Watch band', 'Watch Band'], wall: '#EDE4D8' }
  ];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  /* curated collections come from the store's collections (the old rooms), minus "New Works" */
  var COLLECTIONS = BP.rooms.filter(function (r) { return r.id !== 'new'; }).map(function (r, i) {
    return { slug: r.id, num: pad(i + 1), title: r.title.replace(/ Collection$/, ''), full: /Collection$/.test(r.title) ? r.title : r.title + ' Collection', text: r.text, items: r.items };
  });
  /* a few photos sit better a little lower or higher in a square window */
  var POS = { 'trinity-noir-set': '50% 72%', 'the-wave-bracelet': '50% 66%', 'dragon-spine-set-beaded-bracelet-ring': '50% 38%' };

  var products = BP.products;
  var byHall = {};
  HALLS.forEach(function (h) { byHall[h.slug] = []; });
  Object.keys(products).forEach(function (handle) {
    var p = products[handle];
    var hall = HALLS.filter(function (h) { return h.types.indexOf(p.type) > -1; })[0];
    p.hall = hall ? hall.slug : null;
    var coll = COLLECTIONS.filter(function (c) { return c.items.indexOf(handle) > -1; })[0];
    p.coll = coll ? coll.slug : null;
    if (hall) byHall[hall.slug].push(handle);
  });
  /* exhibit numbers run through the halls in order, so the label and the plaque always agree */
  var no = 0;
  HALLS.forEach(function (h) { byHall[h.slug].forEach(function (handle) { products[handle].no = ++no; }); });

  function hallOf(slug) { return HALLS.filter(function (h) { return h.slug === slug; })[0]; }
  function collOf(slug) { return COLLECTIONS.filter(function (c) { return c.slug === slug; })[0]; }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad3(n) { return ('00' + n).slice(-3); }
  function money(n) { return '$' + Number(n).toFixed(2) + ' CAD'; }
  function short(t) { return t.split(' – ')[0].split(' — ')[0].split(' | ')[0]; }
  function plain(t) { return short(t).replace(/\b(Beaded|Handmade)\s+/g, ''); }
  function price(p) { return (p.varies ? 'From ' : '') + money(p.price); }
  function works(n) { return n + (n === 1 ? ' work' : ' works'); }
  var SVG = {
    arrowR: '<svg class="arrow-r" viewBox="0 0 22 9" aria-hidden="true"><path d="M0 4.5h21M17 1l4 3.5L17 8"/></svg>',
    arrowL: '<svg class="arrow-l" viewBox="0 0 22 9" aria-hidden="true"><path d="M22 4.5H1M5 1L1 4.5 5 8"/></svg>',
    chevL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg>',
    chevR: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6l6 6-6 6"/></svg>',
    grid: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="1.5" width="5" height="5"/><rect x="9.5" y="1.5" width="5" height="5"/><rect x="1.5" y="9.5" width="5" height="5"/><rect x="9.5" y="9.5" width="5" height="5"/></svg>',
    layers: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2l8 4-8 4-8-4z"/><path d="M2 10l8 4 8-4"/><path d="M2 14l8 4 8-4"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10C19.5 15.4 12 20 12 20z"/></svg>',
    materials: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5-8 4.5-8-4.5z"/><path d="M4 12l8 4.5 8-4.5"/><path d="M4 16.5L12 21l8-4.5"/></svg>',
    shipping: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6.5h11v9h-11z"/><path d="M13.5 9.5h4l3 3v3h-7"/><circle cx="6.5" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/></svg>',
    care: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/><path d="M18.5 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>'
  };

  function frame(src, alt, opts) {
    opts = opts || {};
    var style = opts.pos ? ' style="--pos:' + opts.pos + '"' : '';
    return '<span class="frame"><span class="frame__mat"><span class="frame__win"' + style + '>' +
      '<img src="' + src + '" alt="' + esc(alt) + '" width="800" height="1000" decoding="async"' +
      (opts.eager ? ' fetchpriority="high"' : ' loading="lazy"') + '></span></span></span>';
  }

  /* hall exhibit with the Hall 02 label: number on the left, title, collection and price on the right */
  function exhibit(handle, opts) {
    opts = opts || {};
    var p = products[handle];
    var c = p.coll ? collOf(p.coll) : null;
    return '<a class="ex" href="exhibit.html?p=' + handle + (opts.from ? '&from=' + opts.from : '') + '">' +
      frame(p.imgs[0], short(p.t), { eager: opts.eager, pos: POS[handle] }) +
      '<span class="tag"><span class="tag__no">Exhibit<br>No. ' + pad3(p.no) + '</span>' +
        '<span class="tag__title">' + esc(plain(p.t)) + '</span>' +
        '<span class="tag__meta">' + esc(c ? c.full : hallOf(p.hall).title) + '</span>' +
        '<span class="tag__price">' + price(p) + '</span>' +
      '</span></a>';
  }
  function collectionCard(c, extra) {
    var p = products[c.items[0]];
    return '<a class="ex" href="hall.html?c=' + c.slug + '">' + frame(p.imgs[0], c.full, { pos: POS[c.items[0]] }) +
      '<span class="tag"><span class="tag__no">Coll.<br>No. ' + c.num + '</span><span class="tag__title">' + esc(c.title) + '</span>' +
      '<span class="tag__meta">' + works(c.items.length) + '</span>' + (extra ? '<span class="tag__price">' + extra + '</span>' : '') + '</span></a>';
  }

  /* entrance exhibit: small portrait frame with a two-line label */
  function featured(handle, eager) {
    var p = products[handle];
    return '<a class="ex" href="exhibit.html?p=' + handle + '">' + frame(p.imgs[0], short(p.t), { eager: true }) +
      '<span class="tag"><span class="tag__title">' + esc(plain(p.t)) + '</span>' +
      '<span class="tag__meta">' + esc(p.type) + ' — ' + (p.varies ? 'From ' : '') + '$' + Number(p.price).toFixed(2) + '</span></span></a>';
  }

  function lamps(n) {
    var s = '';
    for (var i = 0; i < n; i++) s += '<span class="lamp"><i></i><b></b></span>';
    return '<div class="track" aria-hidden="true"><div class="track__lamps">' + s + '</div></div>';
  }
  function shell(n) {
    return '<div class="scene__plaster" aria-hidden="true"></div><div class="floor" aria-hidden="true"><span class="floor__refl"></span></div>' + lamps(n);
  }
  var ARCH = '<span class="arch__beyond"><span class="arch__art"></span><span class="arch__floor"></span></span><span class="arch__pier"></span>';
  function arches(both) {
    return '<div class="arch arch--l" aria-hidden="true">' + ARCH + '</div>' + (both ? '<div class="arch arch--r" aria-hidden="true">' + ARCH + '</div>' : '');
  }

  /* ---------- gallery directory ---------- */
  function dirList(here) {
    return '<ul class="dir__list">' + HALLS.map(function (h) {
      var n = byHall[h.slug].length;
      var cls = (h.slug === here ? 'is-here' : '') + (n ? '' : ' is-empty');
      return '<li><a class="' + cls + '" href="hall.html?h=' + h.slug + '"' + (h.slug === here ? ' aria-current="page"' : '') + '>' +
        '<b>' + h.num + '</b><span>' + esc(h.title) + '</span>' +
        '<em>' + (h.slug === here ? 'You are here' : (n ? '' : 'Soon')) + SVG.arrowR + '</em></a></li>';
    }).join('') + '</ul>' +
    '<a class="dir__more" href="hall.html?view=collections">' + SVG.layers + '<span>Explore Collections</span>' + SVG.arrowR + '</a>';
  }
  function setupDirectory(here) {
    var d = document.createElement('dialog');
    d.className = 'directory';
    d.setAttribute('aria-label', 'Gallery directory');
    d.innerHTML = '<div class="directory__inner"><button type="button" class="icon-btn directory__close" aria-label="Close">' + SVG.close + '</button>' +
      '<p class="dir__title">Gallery Directory</p>' + dirList(here) +
      '<nav class="directory__nav" aria-label="More"><a href="index.html">The Entrance</a><a href="index.html#custom">Custom Orders</a><a href="#about">About</a><a href="#contact">Contact</a></nav></div>';
    document.body.appendChild(d);
    d.querySelector('.directory__close').addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-directory]');
      if (!t) return;
      e.preventDefault();
      if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    });
  }

  function markNav(key) {
    var a = document.querySelector('.nav [data-nav="' + key + '"]');
    if (a) a.setAttribute('aria-current', 'page');
  }

  /* ---------- the entrance ---------- */
  function renderEntrance() {
    document.querySelector('.entrance').insertAdjacentHTML('afterbegin', shell(5));
    document.querySelector('[data-hang="left"]').innerHTML = featured('golden-honeycomb-bracelet') + featured('golden-picasso-set-handmade-luxury-beaded-jewelry-set', true);
    document.querySelector('[data-hang="right"]').innerHTML = featured('clover-series-black-gold-set-handmade-beaded-jewelry', true) + featured('gridline-iridescent-beaded-bracelet');
    document.querySelector('[data-door-art]').innerHTML = frame(products['golden-picasso-set-handmade-luxury-beaded-jewelry-set'].imgs[0], '', { eager: true });
    document.querySelector('[data-directory-wall]').innerHTML = '<p class="dir__title">Gallery Directory</p>' + dirList(null);

    document.querySelector('[data-halls]').innerHTML = HALLS.map(function (h) {
      var first = byHall[h.slug][0];
      var n = byHall[h.slug].length;
      return '<a class="hall-door' + (n ? '' : ' is-empty') + '" href="hall.html?h=' + h.slug + '"' +
        (first ? ' style="--hd-img:url(\'' + products[first].imgs[0] + '\')"' : '') + '>' +
        '<b>' + h.num + '</b><span>' + esc(h.title) + '</span><small>' + (n ? works(n) : 'In preparation') + '</small></a>';
    }).join('');
    document.querySelector('[data-collections]').innerHTML = COLLECTIONS.map(function (c) { return collectionCard(c); }).join('');
  }

  /* ---------- a hall, a collection, or the list of collections: one template ---------- */
  function renderHall() {
    var q = new URLSearchParams(location.search);
    var scene = document.querySelector('.hall');
    var inner = scene.querySelector('.hall__inner');
    var v = {};

    if (q.get('view') === 'collections') {
      markNav('collections');
      v = { kind: 'collections', label: 'Curated', num: pad(COLLECTIONS.length), title: 'Collections', sub: 'Authorial directions of the studio',
        tag: 'Works united by one idea, technique or ornament',
        cards: COLLECTIONS.map(function (c) { return collectionCard(c, 'View the collection'); }),
        prev: { href: 'index.html', text: 'Return to the Gallery' },
        next: { href: 'hall.html?c=' + COLLECTIONS[0].slug, text: COLLECTIONS[0].title } };
    } else if (collOf(q.get('c'))) {
      markNav('collections');
      var c = collOf(q.get('c')); var ci = COLLECTIONS.indexOf(c);
      v = { kind: 'collection', label: 'Collection', num: c.num, title: c.title, sub: 'The ' + c.full, tag: c.text,
        cards: c.items.map(function (h, i) { return exhibit(h, { eager: i < 3, from: 'c-' + c.slug }); }),
        prev: ci > 0 ? { href: 'hall.html?c=' + COLLECTIONS[ci - 1].slug, text: COLLECTIONS[ci - 1].title } : { href: 'hall.html?view=collections', text: 'All collections' },
        next: COLLECTIONS[ci + 1] ? { href: 'hall.html?c=' + COLLECTIONS[ci + 1].slug, text: COLLECTIONS[ci + 1].title } : { href: 'index.html', text: 'Return to the Gallery' } };
    } else {
      markNav('gallery');
      var h = hallOf(q.get('h')) || HALLS[0]; var hi = HALLS.indexOf(h);
      scene.style.setProperty('--wall', h.wall);
      v = { kind: 'hall', here: h.slug, label: 'Hall', num: h.num, title: h.title, sub: h.sub, tag: h.tag,
        cards: byHall[h.slug].map(function (x, i) { return exhibit(x, { eager: i < 3 }); }),
        prev: hi > 0 ? { href: 'hall.html?h=' + HALLS[hi - 1].slug, text: 'Hall ' + HALLS[hi - 1].num + ' — ' + HALLS[hi - 1].title } : { href: 'index.html', text: 'Return to the Gallery' },
        next: HALLS[hi + 1] ? { href: 'hall.html?h=' + HALLS[hi + 1].slug, text: 'Hall ' + HALLS[hi + 1].num + ' — ' + HALLS[hi + 1].title } : { href: 'hall.html?view=collections', text: 'Explore Collections' } };
    }
    document.title = (v.kind === 'hall' ? 'Hall ' + v.num + ' — ' : '') + v.title + ' — Beads Poetry';

    var n = Math.max(5, Math.min(7, v.cards.length + 2));
    scene.style.setProperty('--lamps', n);
    scene.insertAdjacentHTML('afterbegin', shell(n) + arches(true));

    var head = '<header class="hall-head">' +
      '<div class="hall-mark"><small>' + v.label + '</small><b>' + v.num + '</b></div>' +
      '<div class="hall-title"><h1>' + esc(v.title) + '</h1><p>' + esc(v.sub) + '</p></div>' +
      '<div class="hall-tag"><i aria-hidden="true"></i><p>' + esc(v.tag) + '</p></div></header>';

    var wall = v.cards.length ? rail(v.cards.join(''), v.title) :
      '<div class="gallery-wall"><div class="hall-empty">' +
        '<span class="frame"><span class="frame__mat"><span class="frame__win">In preparation</span></span></span>' +
        '<div class="hall-empty__note"><h2>This hall is being prepared</h2><p>New ' + esc(v.title.toLowerCase()) + ' are being made in the studio. A piece can also be commissioned for you.</p>' +
        '<a class="btn" href="index.html#custom">Commission a piece</a></div></div></div>';

    inner.innerHTML = head + wall;
    scene.insertAdjacentHTML('beforeend', '<nav class="wayfind" aria-label="Halls">' +
      '<a class="waylink" href="' + v.prev.href + '">' + SVG.arrowL + '<span>' + esc(v.prev.text) + '</span></a>' +
      '<button type="button" class="waylink wayfind__dir" data-directory>' + SVG.grid + '<span>Gallery Directory</span></button>' +
      '<a class="waylink" href="' + v.next.href + '"><span>' + esc(v.next.text) + '</span>' + SVG.arrowR + '</a></nav>');
    setupDirectory(v.here || null);
    var g = inner.querySelector('.gallery-wall');
    if (g.querySelector('.rail')) setupRail(g);
  }

  function rail(cards, name) {
    return '<div class="gallery-wall">' +
      '<div class="rail" tabindex="0" role="region" aria-label="' + esc(name) + ' wall. Use the arrow keys to walk along it."><div class="rail__row">' + cards + '</div></div>' +
      '<button type="button" class="rail-btn rail-btn--prev" aria-label="Previous exhibits">' + SVG.chevL + '</button>' +
      '<button type="button" class="rail-btn rail-btn--next" aria-label="Next exhibits">' + SVG.chevR + '</button>' +
      '<div class="dots" role="group" aria-label="Wall pages"></div></div>';
  }

  /* native horizontal scroll with snap; arrows and dots move one screen of the wall at a time */
  function setupRail(root) {
    var railEl = root.querySelector('.rail');
    var prev = root.querySelector('.rail-btn--prev');
    var next = root.querySelector('.rail-btn--next');
    var dots = root.querySelector('.dots');
    var pages = 1, raf = 0;

    function max() { return railEl.scrollWidth - railEl.clientWidth; }
    function page() { return pages > 1 ? Math.round(railEl.scrollLeft / max() * (pages - 1)) : 0; }
    function goTo(i) { railEl.scrollTo({ left: pages > 1 ? max() * i / (pages - 1) : 0, behavior: reduce ? 'auto' : 'smooth' }); }
    function build() {
      var first = railEl.querySelector('.ex .frame');
      if (first) root.style.setProperty('--w', first.offsetWidth + 'px');
      pages = max() > 4 ? Math.ceil(railEl.scrollWidth / railEl.clientWidth - 0.05) : 1;
      root.classList.toggle('is-static', pages < 2);
      var s = '';
      for (var i = 0; i < pages; i++) s += '<button type="button" aria-label="Wall ' + (i + 1) + ' of ' + pages + '"></button>';
      dots.innerHTML = pages > 1 ? s : '';
      Array.prototype.forEach.call(dots.children, function (b, i) { b.addEventListener('click', function () { goTo(i); }); });
      update();
    }
    function update() {
      raf = 0;
      var p = page();
      Array.prototype.forEach.call(dots.children, function (b, i) { b.setAttribute('aria-current', i === p ? 'true' : 'false'); });
      prev.disabled = railEl.scrollLeft <= 2;
      next.disabled = railEl.scrollLeft >= max() - 2;
    }
    prev.addEventListener('click', function () { goTo(Math.max(0, page() - 1)); });
    next.addEventListener('click', function () { goTo(Math.min(pages - 1, page() + 1)); });
    railEl.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    railEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(Math.min(pages - 1, page() + 1)); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(Math.max(0, page() - 1)); }
      else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
      else if (e.key === 'End') { e.preventDefault(); goTo(pages - 1); }
    });
    window.addEventListener('resize', build);
    build();
  }

  /* ---------- cart (prototype only) ---------- */
  function cartCount() { return Number(localStorage.getItem('bp-cart') || 0); }
  function paintCart() { Array.prototype.forEach.call(document.querySelectorAll('[data-cart-count]'), function (el) { var n = cartCount(); el.textContent = n; el.hidden = n === 0; }); }
  function toast(msg) {
    var t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('is-on'); }, 2400);
  }

  /* ---------- an exhibit ---------- */
  function renderExhibit() {
    markNav('gallery');
    var q = new URLSearchParams(location.search);
    var handle = products[q.get('p')] ? q.get('p') : byHall.bracelets[0];
    var p = products[handle];
    var hall = hallOf(p.hall);
    var coll = p.coll ? collOf(p.coll) : null;
    var fromColl = (q.get('from') || '').indexOf('c-') === 0 ? collOf(q.get('from').slice(2)) : null;
    var list = fromColl ? fromColl.items : byHall[hall.slug];
    var i = list.indexOf(handle);
    var prevH = list[i - 1], nextH = list[i + 1];
    var keep = fromColl ? '&from=c-' + fromColl.slug : '';
    var back = fromColl ? { href: 'hall.html?c=' + fromColl.slug, a: 'Back to the', b: fromColl.full } : { href: 'hall.html?h=' + hall.slug, a: 'Back to Hall ' + hall.num + ' —', b: hall.title };

    document.title = short(p.t) + ' — Beads Poetry';
    var scene = document.querySelector('.ep-scene');
    scene.style.setProperty('--wall', hall.wall);
    scene.insertAdjacentHTML('afterbegin', '<div class="scene__plaster" aria-hidden="true"></div><div class="floor" aria-hidden="true"></div>' + arches(false));

    var lines = p.desc.split('\n').filter(Boolean);
    var made = (lines.filter(function (l) { return /production time|made to order|approximately/i.test(l); })[0] || '').replace(/^.*?:\s*/, '');
    var intro = lines.filter(function (l) { return l.indexOf(':') === -1 && !/^collection description/i.test(l); });
    var specs = lines.filter(function (l) { return l.indexOf(':') > -1 && !/production time/i.test(l); });
    var sized = p.opts.some(function (o) { return /size/i.test(o.n); });
    var guideDone = false;

    var opts = p.opts.map(function (o, oi) {
      var guide = '';
      if (sized && !guideDone && /size/i.test(o.n)) { guide = '<button type="button" class="size-guide" data-sheet="size">Size Guide</button>'; guideDone = true; }
      return '<fieldset class="opt"><legend><span>' + esc(o.n) + '</span>' + guide + '</legend><div class="opt__list">' +
        o.v.map(function (val, vi) {
          var id = 'o' + oi + '-' + vi;
          return '<input type="radio" id="' + id + '" name="o' + oi + '" value="' + esc(val) + '"' + (vi === 0 ? ' checked' : '') + '><label for="' + id + '">' + esc(val) + '</label>';
        }).join('') + '</div></fieldset>';
    }).join('');

    var thumbs = p.imgs.map(function (src, k) {
      return '<button type="button" class="thumb" data-src="' + src + '" aria-pressed="' + (k === 0) + '" aria-label="Photo ' + (k + 1) + ' of ' + p.imgs.length + '">' + frame(src, '', { eager: true }) + '</button>';
    }).join('');

    var host = document.getElementById('exhibit');
    host.innerHTML =
      '<div class="ep-bar caps">' +
        '<a href="' + back.href + '">' + SVG.arrowL + ' ' + esc(back.a) + ' <b>' + esc(back.b) + '</b></a>' +
        '<span class="ep-pn">' +
          (prevH ? '<a href="exhibit.html?p=' + prevH + keep + '">‹ Previous exhibit</a>' : '<span style="opacity:.4">‹ Previous exhibit</span>') + '<i></i>' +
          (nextH ? '<a href="exhibit.html?p=' + nextH + keep + '">Next exhibit ›</a>' : '<span style="opacity:.4">Next exhibit ›</span>') +
        '</span></div>' +
      '<div class="ep">' +
        '<div class="ep-thumbs" role="group" aria-label="Photos">' + thumbs + '</div>' +
        '<div class="ep-main">' + frame(p.imgs[0], short(p.t), { eager: true }) + '</div>' +
        '<div class="ep-plaque">Exhibit<span>No. ' + pad3(p.no) + '</span><i aria-hidden="true"></i></div>' +
        '<span class="ep-rule" aria-hidden="true"></span>' +
        '<div class="ep-info">' +
          '<p class="caps"><a href="hall.html?h=' + hall.slug + '">Hall ' + hall.num + ' — ' + esc(hall.title) + '</a></p>' +
          '<h1>' + esc(plain(p.t)) + '</h1>' +
          (coll ? '<p class="ep-coll"><a href="hall.html?c=' + coll.slug + '">from the ' + esc(coll.full) + '</a></p>' : '') +
          '<p class="ep-price">' + price(p) + '</p>' +
          (intro.length ? '<p class="ep-desc">' + esc(intro.join(' ')) + '</p>' : '') +
          '<p class="ep-made">Made to order' + (made ? ' · ' + esc(made) : '') + '</p>' +
          '<form data-buy>' + opts + '<div class="ep-buy"><button type="submit" class="btn">Add to cart</button>' +
            '<button type="button" class="heart" aria-pressed="false" aria-label="Save to wishlist">' + SVG.heart + '</button></div></form>' +
          '<div class="ep-details">' +
            '<details><summary>' + SVG.materials + 'Materials &amp; Craftsmanship</summary><div class="body">' +
              (specs.length ? specs.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') : '<p>Handwoven from Japanese Miyuki beads, stitch by stitch.</p>') + '</div></details>' +
            '<details><summary>' + SVG.shipping + 'Shipping &amp; Delivery</summary><div class="body"><p>We ship to Canada, the United States, New Zealand, Australia and the United Kingdom. Rates and delivery times are shown at checkout.</p><p>Made-to-order pieces: see Returns and Refunds.</p></div></details>' +
            '<details><summary>' + SVG.care + 'Care &amp; Longevity</summary><div class="body"><p>Handmade beadwork is delicate. Keep it dry, store it flat, and put it on after perfume and lotion.</p></div></details>' +
          '</div>' +
        '</div>' +
      '</div>';

    var main = host.querySelector('.ep-main img');
    Array.prototype.forEach.call(host.querySelectorAll('.thumb'), function (b) {
      b.addEventListener('click', function () {
        main.src = b.getAttribute('data-src');
        Array.prototype.forEach.call(host.querySelectorAll('.thumb'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
    });
    host.querySelector('[data-buy]').addEventListener('submit', function (e) {
      e.preventDefault();
      localStorage.setItem('bp-cart', cartCount() + 1); paintCart(); toast(short(p.t) + ' added to cart');
    });
    var heart = host.querySelector('.heart');
    var saved = JSON.parse(localStorage.getItem('bp-wish') || '[]');
    heart.setAttribute('aria-pressed', saved.indexOf(handle) > -1 ? 'true' : 'false');
    heart.addEventListener('click', function () {
      var on = heart.getAttribute('aria-pressed') !== 'true';
      saved = saved.filter(function (x) { return x !== handle; }); if (on) saved.push(handle);
      localStorage.setItem('bp-wish', JSON.stringify(saved)); heart.setAttribute('aria-pressed', on ? 'true' : 'false');
      toast(on ? 'Saved to your wishlist' : 'Removed from your wishlist');
    });
    var sizeBtn = host.querySelector('[data-sheet="size"]');
    if (sizeBtn) {
      var d = document.createElement('dialog');
      d.className = 'sheet';
      d.setAttribute('aria-label', 'Size guide');
      d.innerHTML = '<button type="button" class="icon-btn directory__close" aria-label="Close">' + SVG.close + '</button><h2>Size Guide</h2>' +
        '<p>Measure your wrist or finger with a soft tape and choose the closest size. Every piece is made to order, so a custom size can be noted at checkout or requested by email at beadspoetry@gmail.com.</p>';
      document.body.appendChild(d);
      d.querySelector('button').addEventListener('click', function () { d.close(); });
      sizeBtn.addEventListener('click', function () { d.showModal(); });
    }
    setupDirectory(hall.slug);
  }

  /* ---------- boot ---------- */
  var page = document.body.getAttribute('data-page');
  if (page === 'entrance') { renderEntrance(); setupDirectory(null); }
  else if (page === 'hall') renderHall();
  else if (page === 'exhibit') renderExhibit();
  paintCart();
})();
