/* Beads Poetry gallery prototype v4 (spec "Website Redesign" of 06.12.2026; v3 of 05.12.2026 underneath).
   Halls are product types in the "Hall Structure" order; collections are a separate way in.
   Pages: index.html (Main Hall), gallery.html (The Gallery), hall.html?h=<hall> | ?c=<collection>,
   collections.html, exhibit.html?p=<handle>, custom.html, measure.html?tab=<tab>, info.html?p=<page>.
   Nothing here sends data anywhere: forms only show their thank-you state. */
(function () {
  'use strict';
  var BP = window.BP;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = window.matchMedia('(max-width: 760px)');
  document.documentElement.classList.add('js');

  /* ---------- the gallery plan ---------- */
  var HALLS = [
    { slug: 'bracelets', num: '01', title: 'Bracelets', seo: 'Handmade Beaded Bracelets', tag: 'Rhythm, geometry and craftsmanship in every detail.', types: ['Bracelet'], area: 'h1', door: 'door-r' },
    { slug: 'necklaces', num: '02', title: 'Necklaces', seo: 'Handmade Beaded Necklaces', tag: 'Art that follows the lines of the body.', types: ['Necklace'], area: 'h2', door: 'door-b' },
    { slug: 'earrings', num: '03', title: 'Earrings', seo: 'Handmade Beaded Earrings', tag: 'Delicate expressions of movement and form.', types: ['Earrings'], area: 'h3', door: 'door-l' },
    { slug: 'rings', num: '04', title: 'Rings', seo: 'Handmade Beaded Rings', tag: 'Small sculptures, woven bead by bead.', types: ['Ring'], area: 'h4', door: 'door-l' },
    { slug: 'sets', num: '05', title: 'Jewelry Sets', seo: 'Handmade Beaded Jewelry Sets', tag: 'Individual pieces, united by one artistic vision.', types: ['Set'], area: 'h5', door: 'door-t' },
    { slug: 'watch-bands', num: '06', title: 'Watch Bands', seo: 'Handmade Beaded Bands for Apple Watch', tag: 'Where traditional craftsmanship meets modern design.', types: ['Watch band', 'Watch Band'], area: 'h6', door: 'door-t' },
    { slug: 'other', num: '07', title: 'Other Creations', seo: 'Handmade Beaded Pendants and Other Creations', tag: 'Small works of art with a distinctive character.', types: [], area: 'h7', door: 'door-r' }
  ];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  /* curated collections come from the store's collections, minus "New Works" */
  var COLLECTIONS = BP.rooms.filter(function (r) { return r.id !== 'new'; }).map(function (r, i) {
    var name = r.title.replace(/ Collection$/, '');
    return { slug: r.id, num: pad(i + 1), title: name, full: (/^The /.test(name) ? '' : 'The ') + name + ' Collection', text: r.text, items: r.items };
  });
  /* a few photos sit better a little lower or higher in their window */
  var POS = { 'trinity-noir-set': '50% 72%', 'the-wave-bracelet': '50% 66%', 'dragon-spine-set-beaded-bracelet-ring': '50% 38%' };

  var products = BP.products;
  var byHall = {};
  HALLS.forEach(function (h) { byHall[h.slug] = []; });
  Object.keys(products).forEach(function (handle) {
    var p = products[handle];
    /* any type that has no hall of its own (pendants, brooches...) goes to Other Creations */
    var hall = HALLS.filter(function (h) { return h.types.indexOf(p.type) > -1; })[0] || HALLS[HALLS.length - 1];
    p.hall = hall.slug;
    var coll = COLLECTIONS.filter(function (c) { return c.items.indexOf(handle) > -1; })[0];
    p.coll = coll ? coll.slug : null;
    byHall[hall.slug].push(handle);
  });
  /* exhibit numbers run through the halls in order, so labels and plaques always agree */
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
  function pieces(n) { return n + (n === 1 ? ' Piece' : ' Pieces'); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function q(name) { return new URLSearchParams(location.search).get(name); }
  function hallName(h) { return 'Hall ' + h.num + ' — ' + h.title; }

  var SVG = {
    arrowR: '<svg class="arrow-r" viewBox="0 0 22 9" aria-hidden="true"><path d="M0 4.5h21M17 1l4 3.5L17 8"/></svg>',
    arrowL: '<svg class="arrow-l" viewBox="0 0 22 9" aria-hidden="true"><path d="M22 4.5H1M5 1L1 4.5 5 8"/></svg>',
    chevL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg>',
    chevR: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6l6 6-6 6"/></svg>',
    map: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 3.5l4-1.5 5 1.5 4-1.5v10.5l-4 1.5-5-1.5-4 1.5z"/><path d="M5.5 2v10.5M10.5 3.5V14"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10C19.5 15.4 12 20 12 20z"/></svg>',
    materials: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5-8 4.5-8-4.5z"/><path d="M4 12l8 4.5 8-4.5"/><path d="M4 16.5L12 21l8-4.5"/></svg>',
    ruler: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15.5L15.5 3 21 8.5 8.5 21z"/><path d="M7 11.5l2 2M9.5 9l1.5 1.5M12 6.5l2 2M14.5 4l1.5 1.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/></svg>',
    shipping: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6.5h11v9h-11z"/><path d="M13.5 9.5h4l3 3v3h-7"/><circle cx="6.5" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/></svg>',
    care: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/><path d="M18.5 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>',
    returns: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h11a5 5 0 0 1 0 10H8"/><path d="M8 5L4 9l4 4"/></svg>',
    upload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18H6a4 4 0 0 1-.6-8A6 6 0 0 1 17 8.5 4.8 4.8 0 0 1 18 18h-1"/><path d="M12 12v8M9 15l3-3 3 3"/></svg>',
    pin: '<svg viewBox="0 0 9 11" aria-hidden="true"><path d="M4.5 0A4.5 4.5 0 0 0 0 4.5C0 7.6 4.5 11 4.5 11S9 7.6 9 4.5A4.5 4.5 0 0 0 4.5 0zm0 6.3a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z"/></svg>'
  };
  function frame(src, alt, opts) {
    opts = opts || {};
    var style = opts.pos ? ' style="--pos:' + opts.pos + '"' : '';
    return '<span class="frame"><span class="frame__mat"><span class="frame__win"' + style + '>' +
      '<img src="' + src + '" alt="' + esc(alt) + '" width="800" height="1000" decoding="async"' +
      (opts.eager ? '' : ' loading="lazy"') + '></span></span></span>';
  }

  /* ---------- one card for every wall: frame + plaque (ART NO. / name / price) ---------- */
  function card(href, art, no, title, last, opts) {
    opts = opts || {};
    return '<a class="ex" href="' + href + '"' + (opts.attrs || '') + '>' + art +
      '<span class="tag"><span class="tag__no">' + no + '</span>' +
      '<span class="tag__title' + (opts.one ? ' tag__title--one' : '') + '">' + esc(title) + '</span>' +
      '<span class="tag__price' + (opts.caps ? ' tag__price--caps' : '') + '">' + last + '</span></span></a>';
  }
  function emptyFrame() { return '<span class="frame frame--empty"><span class="frame__mat"><span class="frame__win">In preparation</span></span></span>'; }
  function exhibit(handle, opts) {
    opts = opts || {};
    var p = products[handle];
    return card('exhibit.html?p=' + handle + (opts.from ? '&from=' + opts.from : ''), frame(p.imgs[0], short(p.t), { eager: opts.eager, pos: POS[handle] }),
      'Art No. ' + pad3(p.no), plain(p.t), price(p));
  }
  function collectionCard(c) {
    var first = c.items[0];
    return card('hall.html?c=' + c.slug, frame(products[first].imgs[0], c.full, { pos: POS[first] }), 'Collection ' + c.num, c.title, pieces(c.items.length), { one: true, caps: true });
  }
  function hallCard(h) {
    var list = byHall[h.slug];
    return card('hall.html?h=' + h.slug, list.length ? frame(products[list[0]].imgs[0], '', { pos: POS[list[0]] }) : emptyFrame(),
      'Hall ' + h.num, h.title, list.length ? pieces(list.length) : 'In preparation', { one: true, caps: true });
  }

  /* ---------- the drawn room for long pages: soffit with a hidden cove light, piers, floor ---------- */
  function shell(el) {
    if (el.getAttribute('data-shell') !== 'room') return;
    el.classList.add('room');
    el.insertAdjacentHTML('afterbegin', '<div class="room__plaster" aria-hidden="true"></div><div class="room__soffit" aria-hidden="true"></div>' +
      '<div class="room__pier room__pier--l" aria-hidden="true"></div><div class="room__pier room__pier--r" aria-hidden="true"></div><div class="room__floor" aria-hidden="true"></div>');
  }

  /* ---------- the photographed wall: Aida's 16:9 and 9:16 photos, scaled like `cover`, never distorted ----------
     l/r: the wall's inner edges, floor: the top of the skirting, ceil: the underside of the soffit (photo pixels) */
  var BG = {
    wide: { src: 'img/bg/main-desktop.jpg', w: 1280, h: 720, l: 134, r: 1151, floor: 572, ceil: 97 },
    tall: { src: 'img/bg/main-mobile.jpg', w: 720, h: 1280, l: 88, r: 632, floor: 922, ceil: 175 }
  };
  function placePhoto(scene) {
    var W = scene.clientWidth, H = scene.clientHeight;
    var b = W / H < 0.9 ? BG.tall : BG.wide;
    var s = Math.max(W / b.w, H / b.h), oy;
    if (phone.matches) {
      /* a phone has no height to spare: the wall fills the screen from the top, the floor is a strip for the buttons.
         The photo is only scaled up evenly (never stretched) and the ceiling goes off the top. */
      var F = $('.wayfind', scene) ? 66 : Math.round(H * 0.16);
      s = Math.max(s, (H - F) / (b.floor - b.ceil));
      oy = H - F - b.floor * s;
    }
    var iw = b.w * s, ih = b.h * s;
    var ox = (W - iw) * 0.5;
    if (oy === undefined) oy = (H - ih) * 0.75;
    scene.style.backgroundImage = 'url(' + b.src + ')';
    scene.style.backgroundSize = iw + 'px ' + ih + 'px';
    scene.style.backgroundPosition = ox + 'px ' + oy + 'px';
    scene.style.setProperty('--wall-l', Math.max(0, Math.round(ox + b.l * s)) + 'px');
    scene.style.setProperty('--wall-r', Math.max(0, Math.round(W - ox - b.r * s)) + 'px');
    scene.style.setProperty('--floor-top', Math.round(oy + b.floor * s) + 'px');
    scene.style.setProperty('--ceil', Math.max(0, Math.round(oy + b.ceil * s)) + 'px');
  }
  /* how far the content runs past the wall (onto the skirting and the floor) */
  function overshoot(wall) {
    var r = wall.getBoundingClientRect(), pb = parseFloat(getComputedStyle(wall).paddingBottom) || 0, bottom = 0;
    $$('.wall > *, .gallery-wall, .gmap', wall.parentNode).forEach(function (el) { bottom = Math.max(bottom, el.getBoundingClientRect().bottom); });
    return bottom - (r.bottom - pb);
  }
  /* card width for a wall: five across a wide wall (as in the Gallery Hall template), one plus neighbours on a phone,
     then made smaller until the plaques clear the skirting; a phone grows the room instead of shrinking the art */
  function cardWidth(wall) {
    var railEl = $('.rail', wall), W = (railEl || wall).clientWidth;
    if (wall.hasAttribute('data-main')) return Math.min(230, Math.round(W * 0.17));
    if ($('.hall-empty', wall)) return phone.matches ? Math.round(W * 0.42) : Math.min(220, Math.round(W * 0.2));
    if (phone.matches) return Math.min(280, Math.round(W * 0.66));
    var row = $('.rail__row', wall), cs = row ? getComputedStyle(row) : null;
    var gap = cs ? parseFloat(cs.columnGap) || 0 : 0, pad = cs ? parseFloat(cs.paddingLeft) || 0 : 0;
    var n = wall.hasAttribute('data-halls') ? (W >= 560 ? 3 : 2) : (W >= 960 ? 5 : W >= 700 ? 4 : 3);
    return Math.min(240, Math.floor((W - 2 * pad - (n - 1) * gap) / n));
  }
  function fitScene(scene) {
    var wall = $('.wall', scene);
    if (!wall) return;
    scene.style.minHeight = '';
    var hasCards = !!$('.ex, .hall-empty', wall);
    var minW = phone.matches && !$('.hall-empty', wall) ? 150 : 112;
    var walls = $$('.gallery-wall', wall);
    walls.forEach(function (g) { g.style.width = ''; });
    for (var k = 0; k < 5; k++) {
      placePhoto(scene);
      if (hasCards) {
        var w = cardWidth(wall);
        wall.style.setProperty('--w', w + 'px');
        var over = overshoot(wall);
        if (over > 0) { w = Math.max(minW, Math.floor(w - over)); wall.style.setProperty('--w', w + 'px'); }
      }
      over = overshoot(wall);
      if (over <= 1) break;
      /* still too tall: the room grows, the photo scales with it and the floor moves down */
      scene.style.minHeight = Math.ceil(scene.clientHeight + over * (phone.matches ? 1.05 : 1.4) + 8) + 'px';
    }
    /* a wide wall shows whole frames only: the wall narrows to the number of cards that fit */
    if (!phone.matches) walls.forEach(function (g) {
      var row = $('.rail__row', g);
      if (!row) return;
      var cs = getComputedStyle(row), gap = parseFloat(cs.columnGap) || 0, pad = parseFloat(cs.paddingLeft) || 0;
      var w = parseFloat(getComputedStyle(wall).getPropertyValue('--w')) || 200, count = row.children.length;
      var n = Math.floor((g.clientWidth - 2 * pad + gap) / (w + gap));
      if (n >= 1 && count > n) g.style.width = Math.ceil(n * w + (n - 1) * gap + 2 * pad) + 'px';
    });
    walls.forEach(function (g) { if (g._rebuild) g._rebuild(); });
  }
  function setupPhotos() {
    var scenes = $$('.photo');
    if (!scenes.length) return;
    function all() { scenes.forEach(fitScene); }
    var raf = 0;
    window.addEventListener('resize', function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; all(); }); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(all);
    window.addEventListener('load', all);
    all();
  }

  /* ---------- BOUTIQUE MAP: one plan for Main Hall, The Gallery, halls, the dialog and the menu ---------- */
  function here() { return '<span class="gmap__here">' + SVG.pin + 'You are here</span>'; }
  function gmap(cur) {
    var rooms = HALLS.map(function (h) {
      var n = byHall[h.slug].length, on = h.slug === cur;
      return '<li class="gmap__room ' + h.door + '" style="grid-area:' + h.area + '"><a href="hall.html?h=' + h.slug + '"' + (on ? ' aria-current="page"' : '') + '>' +
        (on ? here() : '') + '<span class="gmap__no">Hall ' + h.num + '</span><span class="gmap__name">' + esc(h.title) + '</span>' +
        '<span class="gmap__count">' + (n ? pieces(n) : 'In preparation') + '</span></a></li>';
    }).join('');
    var mainOn = cur === 'main';
    return '<nav class="gmap" aria-label="Boutique Map"><p class="gmap__title" aria-hidden="true">Boutique Map</p><ol class="gmap__plan">' + rooms +
      '<li class="gmap__corr" aria-hidden="true"></li>' +
      '<li class="gmap__room gmap__main door-t" style="grid-area:mh"><a href="index.html"' + (mainOn ? ' aria-current="page"' : '') + '>' +
        (mainOn ? here() : '') + '<span class="gmap__name">Main Hall</span><span class="gmap__count">Entrance</span></a></li>' +
      '</ol></nav>';
  }
  function setupMapDialog(cur) {
    var d = document.createElement('dialog');
    d.className = 'mapdlg';
    d.setAttribute('aria-label', 'Boutique Map');
    d.innerHTML = '<div class="mapdlg__inner"><button type="button" class="icon-btn mapdlg__close" aria-label="Close">' + SVG.close + '</button>' + gmap(cur) +
      '<div class="mapdlg__foot"><a class="btn btn--sm" href="gallery.html">View All Halls' + SVG.arrowR + '</a>' +
      '<a class="btn btn--sm" href="collections.html">Explore Collections' + SVG.arrowR + '</a></div></div>';
    document.body.appendChild(d);
    $('.mapdlg__close', d).addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-map]');
      if (!t) return;
      e.preventDefault();
      if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    });
  }

  /* ---------- header menu ---------- */
  function setupMenu(cur) {
    var m = $('.menu');
    if (!m) return;
    var slot = $('[data-map-slot]', m);
    if (slot) slot.innerHTML = gmap(cur);
    $$('[data-menu]').forEach(function (b) { b.addEventListener('click', function () { if (typeof m.showModal === 'function') m.showModal(); else m.setAttribute('open', ''); }); });
    $$('[data-menu-close]', m).forEach(function (b) { b.addEventListener('click', function () { m.close(); }); });
    m.addEventListener('click', function (e) { if (e.target === m) m.close(); });
  }

  /* ---------- carousel: native scroll with snap, arrows, dots, keyboard, "03 / 12" ---------- */
  function rail(cards, name, total) {
    return '<div class="gallery-wall">' +
      '<div class="rail" tabindex="0" role="region" aria-roledescription="carousel" aria-label="' + esc(name) + '. Use the arrow keys to walk along the wall."><div class="rail__row">' + cards + '</div></div>' +
      '<button type="button" class="btn btn--sq rail-btn rail-btn--prev" aria-label="Previous">' + SVG.arrowL + '</button>' +
      '<button type="button" class="btn btn--sq rail-btn rail-btn--next" aria-label="Next">' + SVG.arrowR + '</button>' +
      '<div class="rail-foot"><div class="dots" role="group" aria-label="Wall pages"></div><span class="rail-count" aria-live="polite">01 / ' + pad(total) + '</span></div></div>';
  }
  function setupRail(root) {
    var railEl = $('.rail', root);
    var prev = $('.rail-btn--prev', root);
    var next = $('.rail-btn--next', root);
    var dots = $('.dots', root);
    var count = $('.rail-count', root);
    var pages = 1, raf = 0;

    function items() { return $$('.rail__row > *', railEl); }
    function max() { return railEl.scrollWidth - railEl.clientWidth; }
    function page() { return pages > 1 ? Math.round(railEl.scrollLeft / max() * (pages - 1)) : 0; }
    function goTo(i) { railEl.scrollTo({ left: pages > 1 ? max() * i / (pages - 1) : 0, behavior: reduce ? 'auto' : 'smooth' }); }
    /* the card you are looking at: nearest the centre on a phone, the first fully visible one on a wide wall */
    function current() {
      var list = items(), r = railEl.getBoundingClientRect(), best = 0, bestD = 1e9;
      list.forEach(function (el, i) {
        var b = el.getBoundingClientRect();
        var d = phone.matches ? Math.abs(b.left + b.width / 2 - (r.left + r.width / 2)) : Math.abs(b.left - r.left - 2) + (b.left < r.left - 2 ? 1e6 : 0);
        if (d < bestD) { bestD = d; best = i; }
      });
      return best;
    }
    function step(dir) {
      if (phone.matches) {
        var list = items(), i = Math.max(0, Math.min(list.length - 1, current() + dir));
        var b = list[i].getBoundingClientRect(), r = railEl.getBoundingClientRect();
        railEl.scrollBy({ left: b.left + b.width / 2 - (r.left + r.width / 2), behavior: reduce ? 'auto' : 'smooth' });
      } else goTo(Math.max(0, Math.min(pages - 1, page() + dir)));
    }
    function build() {
      /* a phone shows one whole card at a time, as in the card template; the next one waits just off the wall */
      var row = $('.rail__row', railEl), first = items()[0];
      if (phone.matches && first) row.style.setProperty('--gap', Math.ceil((railEl.clientWidth - first.offsetWidth) / 2 + 2) + 'px');
      else row.style.removeProperty('--gap');
      pages = max() > 4 ? Math.ceil(railEl.scrollWidth / railEl.clientWidth - 0.05) : 1;
      if (phone.matches && max() > 4) pages = items().length;
      root.classList.toggle('is-static', pages < 2);
      var s = '';
      for (var i = 0; i < pages; i++) s += '<button type="button" aria-label="Wall ' + (i + 1) + ' of ' + pages + '"></button>';
      dots.innerHTML = pages > 1 ? s : '';
      $$('button', dots).forEach(function (b, i) { b.addEventListener('click', function () { if (phone.matches) { var el = items()[i], r = railEl.getBoundingClientRect(), bb = el.getBoundingClientRect(); railEl.scrollBy({ left: bb.left + bb.width / 2 - (r.left + r.width / 2), behavior: reduce ? 'auto' : 'smooth' }); } else goTo(i); }); });
      update();
    }
    function update() {
      raf = 0;
      var p = phone.matches ? current() : page();
      $$('button', dots).forEach(function (b, i) { b.setAttribute('aria-current', i === p ? 'true' : 'false'); });
      prev.disabled = railEl.scrollLeft <= 2;
      next.disabled = railEl.scrollLeft >= max() - 2;
      if (count) count.textContent = pad(current() + 1) + ' / ' + pad(items().length);
    }
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    railEl.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    railEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'Home') { e.preventDefault(); railEl.scrollTo({ left: 0 }); }
      else if (e.key === 'End') { e.preventDefault(); railEl.scrollTo({ left: max() }); }
    });
    window.addEventListener('resize', build);
    root._rebuild = build;
    build();
  }

  /* a phone shows the short form ("Next Hall"), so wayfinding labels never wrap */
  function label(l) {
    return l.short ? '<span class="wf-full">' + esc(l.text) + '</span><span class="wf-short">' + esc(l.short) + '</span>' : '<span>' + esc(l.text) + '</span>';
  }
  function wayfind(prev, mid, next) {
    return '<nav class="wayfind" aria-label="Wayfinding">' +
      '<a class="btn btn--sm" href="' + prev.href + '">' + SVG.arrowL + label(prev) + '</a>' + mid +
      '<a class="btn btn--sm" href="' + next.href + '">' + label(next) + SVG.arrowR + '</a></nav>';
  }
  var MAPLINK = '<button type="button" class="btn btn--sm" data-map>' + label({ text: 'Boutique Map', short: 'Map' }) + '</button>';
  function head(caps, title, tag) {
    return '<header class="head"><div class="head__main"><p class="caps">' + esc(caps) + '</p><h1>' + esc(title) + '</h1><span class="rule" aria-hidden="true"></span></div>' +
      (tag ? '<div class="head__tag"><i aria-hidden="true"></i><p>' + esc(tag) + '</p></div>' : '') + '</header>';
  }

  /* ---------- Main Hall ---------- */
  function renderMainHall() {
    $$('[data-hang]').forEach(function (el) { el.innerHTML = exhibit(el.getAttribute('data-hang'), { eager: true }); });
    var m = $('[data-map-home]');
    if (m) m.innerHTML = gmap('main');
    var f = $('[data-featured]');
    if (f) {
      var picks = ['golden-honeycomb-bracelet', 'clover-series-black-gold-set-handmade-beaded-jewelry', 'gridline-iridescent-beaded-bracelet', 'golden-picasso-set-handmade-luxury-beaded-jewelry-set', 'coral-asp-transformer-necklace-bracelet'];
      f.innerHTML = rail(picks.map(function (h) { return exhibit(h); }).join(''), 'Featured works', picks.length);
      setupRail($('.gallery-wall', f));
    }
  }

  /* ---------- The Gallery: the plan and the halls, side by side on a wide screen ---------- */
  function renderGallery() {
    $('[data-map-gallery]').innerHTML = gmap(null);
    var host = $('[data-portals]');
    host.innerHTML = rail(HALLS.map(hallCard).join(''), 'The exhibition halls', HALLS.length);
    setupRail($('.gallery-wall', host));
  }

  /* ---------- a hall or a collection: one template ---------- */
  function renderHall() {
    var scene = $('.hall');
    var inner = $('.wall', scene);
    if (q('view') === 'collections') { location.replace('collections.html'); return; }
    var c = collOf(q('c'));
    var v;
    if (c) {
      var ci = COLLECTIONS.indexOf(c), nc = COLLECTIONS[ci + 1];
      var navC = $('.nav a[href="collections.html"]'), navG = $('.nav a[aria-current]');
      if (navG) navG.removeAttribute('aria-current');
      if (navC) navC.setAttribute('aria-current', 'page');
      v = { label: 'Collection ' + c.num, title: c.full, tag: c.text, here: null,
        list: c.items, from: 'c-' + c.slug, seo: c.full + ' — Handmade Beaded Jewelry | Beads Poetry Boutique',
        prev: { href: 'collections.html', text: 'All Collections', short: 'Collections' },
        mid: MAPLINK,
        next: nc ? { href: 'hall.html?c=' + nc.slug, text: 'Next Collection ' + nc.num + ' — ' + nc.title, short: 'Next' } : { href: 'gallery.html', text: 'The Gallery' } };
    } else {
      var h = hallOf(q('h')) || HALLS[0], hi = HALLS.indexOf(h), nh = HALLS[hi + 1];
      v = { label: 'The Gallery', title: 'HALL ' + h.num + ' — ' + h.title, tag: h.tag, here: h.slug, hall: h,
        list: byHall[h.slug], from: '', seo: 'Hall ' + h.num + ' — ' + h.seo + ' | Beads Poetry Boutique',
        prev: { href: 'index.html', text: 'Main Hall' },
        mid: MAPLINK,
        next: nh ? { href: 'hall.html?h=' + nh.slug, text: 'Next Hall ' + nh.num + ' — ' + nh.title, short: 'Next Hall' } : { href: 'collections.html', text: 'Explore Collections', short: 'Collections' } };
    }
    document.title = v.seo;

    var n = v.list.length;
    var wall = n ? rail(v.list.map(function (x, i) { return exhibit(x, { eager: i < 5, from: v.from }); }).join(''), v.title, n) :
      '<div class="gallery-wall"><div class="hall-empty">' +
        '<span class="ex" aria-hidden="true">' + emptyFrame() + '</span>' +
        '<div class="hall-empty__note"><h2>This hall is in preparation</h2><p>New ' + esc(v.hall.title.toLowerCase()) + ' are being created in the studio. A piece can also be made especially for you.</p>' +
        '<a class="btn" href="custom.html">Custom Orders' + SVG.arrowR + '</a>' +
        (v.hall.slug === 'watch-bands' ? '<p style="margin:16px 0 0"><a class="guide-link" href="measure.html?tab=bands">How to measure your watch band</a></p>' : '') +
        '</div></div></div>';

    inner.innerHTML = head(v.label, v.title, v.tag) + wall;
    scene.insertAdjacentHTML('beforeend', wayfind(v.prev, v.mid, v.next));
    if (n) setupRail($('.gallery-wall', inner));
    setupMapDialog(v.here);
    var band = $('[data-map-hall]');
    if (band) { if (c) band.closest('section').remove(); else band.innerHTML = gmap(v.here); }
  }

  /* ---------- Collections ---------- */
  function renderCollections() {
    var inner = $('[data-collections]');
    inner.innerHTML = head('Curated Expressions of Wearable Art', 'Collections', 'Works united by one idea, technique or ornament.') +
      rail(COLLECTIONS.map(collectionCard).join(''), 'Collections', COLLECTIONS.length);
    setupRail($('.gallery-wall', inner));
    setupMapDialog(null);
  }

  /* ---------- cart and toast (prototype only) ---------- */
  function cartCount() { return Number(localStorage.getItem('bp-cart') || 0); }
  function paintCart() { $$('[data-cart-count]').forEach(function (el) { var n = cartCount(); el.textContent = n; el.hidden = n === 0; }); }
  function toast(msg) {
    var t = $('.toast');
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('is-on'); }, 2400);
  }

  /* ---------- an exhibit ---------- */
  function guideTab(optName, p) {
    if (/ring/i.test(optName) || p.type === 'Ring') return 'rings';
    if (p.type === 'Necklace') return 'necklaces';
    if (/watch/i.test(p.type)) return 'bands';
    return 'bracelets';
  }
  function renderExhibit() {
    var handle = products[q('p')] ? q('p') : byHall.bracelets[0];
    var p = products[handle];
    var hall = hallOf(p.hall);
    var coll = p.coll ? collOf(p.coll) : null;
    var from = q('from') || '';
    var fromColl = from.indexOf('c-') === 0 ? collOf(from.slice(2)) : null;
    var list = fromColl ? fromColl.items : byHall[hall.slug];
    var i = list.indexOf(handle);
    var prevH = list[i - 1], nextH = list[i + 1];
    var keep = fromColl ? '&from=c-' + fromColl.slug : '';
    var back = fromColl ? { href: 'hall.html?c=' + fromColl.slug, text: fromColl.full } : { href: 'hall.html?h=' + hall.slug, text: hallName(hall) };

    document.title = short(p.t) + ' — ' + hall.seo.replace(/s$/, '') + ' | Beads Poetry Boutique';

    var lines = p.desc.split('\n').filter(Boolean);
    var made = (lines.filter(function (l) { return /production time|made to order|approximately/i.test(l); })[0] || '').replace(/^.*?:\s*/, '');
    var intro = lines.filter(function (l) { return l.indexOf(':') === -1 && !/^collection description/i.test(l); });
    var specs = lines.filter(function (l) { return l.indexOf(':') > -1 && !/production time/i.test(l); });
    var dims = specs.filter(function (l) { return /size|length|width|diameter|circumference|cm|mm|inch/i.test(l); });
    var mats = specs.filter(function (l) { return dims.indexOf(l) === -1; });
    var guideDone = false;

    var opts = p.opts.map(function (o, oi) {
      var guide = '';
      if (!guideDone && /size/i.test(o.n)) { guide = '<a class="size-guide" href="measure.html?tab=' + guideTab(o.n, p) + '">Size Guide</a>'; guideDone = true; }
      return '<fieldset class="opt"><legend><span>' + esc(o.n) + '</span>' + guide + '</legend><div class="opt__list">' +
        o.v.map(function (val, vi) {
          var id = 'o' + oi + '-' + vi;
          return '<input type="radio" id="' + id + '" name="o' + oi + '" value="' + esc(val) + '"' + (vi === 0 ? ' checked' : '') + '><label for="' + id + '">' + esc(val) + '</label>';
        }).join('') + '</div></fieldset>';
    }).join('');

    var thumbs = p.imgs.length > 1 ? p.imgs.map(function (src, k) {
      return '<button type="button" class="thumb" data-src="' + src + '" aria-pressed="' + (k === 0) + '" aria-label="Photo ' + (k + 1) + ' of ' + p.imgs.length + '">' + frame(src, '', { eager: true }) + '</button>';
    }).join('') : '';
    function pn(h, dir) {
      var label = dir < 0 ? 'Previous Exhibit' : 'Next Exhibit';
      var inner = dir < 0 ? SVG.arrowL + '<span class="lg">' + label + '</span>' : '<span class="lg">' + label + '</span>' + SVG.arrowR;
      return h ? '<a class="btn btn--sm" href="exhibit.html?p=' + h + keep + '" aria-label="' + label + '">' + inner + '</a>' :
        '<span class="btn btn--sm" aria-disabled="true" aria-label="' + label + ' (none)">' + inner + '</span>';
    }
    var rows = function (arr, fallback) { return (arr.length ? arr : fallback).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join(''); };

    var host = $('#exhibit');
    host.innerHTML =
      '<div class="ep-bar">' +
        '<a class="btn btn--sm ep-back" href="' + back.href + '">' + SVG.arrowL + '<span>' + esc(back.text) + '</span></a>' +
        '<span class="ep-pn">' + pn(prevH, -1) + '<span class="ep-pn__count">' + pad(i + 1) + ' / ' + pad(list.length) + '</span>' + pn(nextH, 1) + '</span></div>' +
      '<div class="ep">' +
        '<div class="ep-thumbs" role="group" aria-label="Photos">' + thumbs + '</div>' +
        '<div class="ep-main">' + frame(p.imgs[0], short(p.t), { eager: true, pos: POS[handle] }) + '</div>' +
        '<div class="ep-plaque">Art<span>No. ' + pad3(p.no) + '</span></div>' +
        '<span class="ep-rule" aria-hidden="true"></span>' +
        '<div class="ep-info">' +
          '<p class="caps"><a href="hall.html?h=' + hall.slug + '">' + esc(hallName(hall)) + '</a> · Art No. ' + pad3(p.no) + '</p>' +
          '<h1>' + esc(plain(p.t)) + '</h1>' +
          (coll ? '<p class="ep-coll"><a href="hall.html?c=' + coll.slug + '">from ' + esc(coll.full) + '</a></p>' : '') +
          '<p class="ep-price">' + price(p) + '</p>' +
          '<p class="ep-status"><b>Made to Order</b>' + (made ? '<span>' + esc(made) + '</span>' : '') + '</p>' +
          '<form data-buy>' + opts + '<div class="ep-buy"><button type="submit" class="btn btn--dark">Add to Cart</button>' +
            '<button type="button" class="btn btn--sq heart" aria-pressed="false" aria-label="Save to wishlist">' + SVG.heart + '</button></div></form>' +
          '<div class="ep-details">' +
            '<details open><summary>' + SVG.materials + 'About the Piece</summary><div class="body">' + rows(intro, ['A handmade beaded piece, woven stitch by stitch.']) + '</div></details>' +
            '<details><summary>' + SVG.materials + 'Materials &amp; Craftsmanship</summary><div class="body">' + rows(mats, ['Handwoven from Japanese Miyuki beads, stitch by stitch.']) + '</div></details>' +
            '<details><summary>' + SVG.ruler + 'Dimensions &amp; Fit</summary><div class="body">' + rows(dims, ['Choose your size above.']) +
              '<p><a href="measure.html?tab=' + guideTab('', p) + '">How to measure</a></p></div></details>' +
            '<details><summary>' + SVG.clock + 'Production &amp; Availability</summary><div class="body"><p>Made to order' + (made ? ': ' + esc(made) : '') + '.</p><p>A different size or colour can be requested through <a href="custom.html">Custom Orders</a>.</p></div></details>' +
            '<details><summary>' + SVG.shipping + 'Shipping &amp; Delivery</summary><div class="body"><p>We ship to Canada, the United States, Australia and New Zealand. For other countries, please contact us before ordering.</p><p>Rates and delivery times are shown at checkout.</p></div></details>' +
            '<details><summary>' + SVG.care + 'Jewelry Care</summary><div class="body"><p>Handmade beadwork is delicate. Keep it dry, store it flat, and put it on after perfume and lotion.</p></div></details>' +
            '<details><summary>' + SVG.returns + 'Returns &amp; Repairs</summary><div class="body"><p>Made-to-order and custom pieces are not returnable. If a piece needs care or repair, please contact us.</p></div></details>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="buybar" aria-hidden="true"><span>' + price(p) + '</span><button type="button" class="btn btn--dark" tabindex="-1">Add to Cart</button></div>';

    var main = $('.ep-main img', host);
    $$('.thumb', host).forEach(function (b) {
      b.addEventListener('click', function () {
        main.src = b.getAttribute('data-src');
        $$('.thumb', host).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
    });
    var form = $('[data-buy]', host);
    function add() { localStorage.setItem('bp-cart', cartCount() + 1); paintCart(); toast(short(p.t) + ' added to your bag'); }
    form.addEventListener('submit', function (e) { e.preventDefault(); add(); });
    $('.buybar .btn', host).addEventListener('click', add);
    /* sticky Add to Cart once the main button has scrolled out of view (shown on phones only) */
    var bar = $('.buybar', host), buy = $('.ep-buy', host), barOn = false;
    function paintBar() {
      var gone = buy.getBoundingClientRect().bottom < ($('.site-header') ? $('.site-header').offsetHeight : 0);
      if (gone === barOn) return;
      barOn = gone;
      bar.classList.toggle('is-on', gone);
      bar.setAttribute('aria-hidden', gone ? 'false' : 'true');
      $('.btn', bar).tabIndex = gone ? 0 : -1;
    }
    window.addEventListener('scroll', paintBar, { passive: true });
    paintBar();
    var heart = $('.heart', host);
    var saved = JSON.parse(localStorage.getItem('bp-wish') || '[]');
    heart.setAttribute('aria-pressed', saved.indexOf(handle) > -1 ? 'true' : 'false');
    heart.addEventListener('click', function () {
      var on = heart.getAttribute('aria-pressed') !== 'true';
      saved = saved.filter(function (x) { return x !== handle; }); if (on) saved.push(handle);
      localStorage.setItem('bp-wish', JSON.stringify(saved)); heart.setAttribute('aria-pressed', on ? 'true' : 'false');
      toast(on ? 'Saved to your wishlist' : 'Removed from your wishlist');
    });
    setupMapDialog(hall.slug);
  }

  /* ---------- Custom Orders: client-side only, nothing is sent ---------- */
  var CASES = ['38 mm', '40 mm', '41 mm', '42 mm', '44 mm', '45 mm', '46 mm', '49 mm'];
  function field(id, label, input, full, hint) {
    return '<div class="field' + (full ? ' field--full' : '') + '"><label for="' + id + '">' + label + '<span class="req">*</span></label>' + input +
      (hint ? '<small>' + hint + '</small>' : '') + '<span class="field__err" id="' + id + '-err"></span></div>';
  }
  function text(id, ph, type) { return '<input class="input" id="' + id + '" name="' + id + '" type="' + (type || 'text') + '" placeholder="' + ph + '" required data-measure-input>'; }
  var MEASURE = {
    '': function () { return field('m-any', 'Measurements', text('m-any', 'Enter your measurements (e.g., wrist size, necklace length, ring size)'), true); },
    bracelet: function () { return field('m-wrist', 'Wrist circumference', text('m-wrist', 'e.g., 16 cm'), true, 'Measure around your wrist without adding extra length.'); },
    necklace: function () { return field('m-length', 'Desired necklace length', text('m-length', 'e.g., 18″ / 46 cm'), true); },
    earrings: function () { return field('m-drop', 'Desired length', text('m-drop', 'e.g., 5 cm'), true); },
    ring: function () { return field('m-ring', 'Ring size', text('m-ring', 'e.g., US 7 or inner diameter 17.3 mm'), true); },
    set: function () { return field('m-set', 'Measurements for each piece', '<textarea class="input" id="m-set" name="m-set" placeholder="e.g., bracelet: wrist 16 cm; ring: US 7" required data-measure-input></textarea>', true); },
    band: function () {
      return field('m-model', 'Apple Watch model', text('m-model', 'e.g., Series 9'), false) +
        field('m-case', 'Case size', '<select class="input" id="m-case" name="m-case" required data-measure-input><option value="">Select case size</option>' + CASES.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select>', false) +
        field('m-conn', 'Connector width', text('m-conn', 'e.g., 20 mm'), false) +
        field('m-bwrist', 'Wrist circumference', text('m-bwrist', 'e.g., 16 cm'), false) +
        '<div class="field field--full"><span class="field__label">Measurement photos</span><div class="band-photos">' +
          '<label class="drop">' + SVG.upload + '<b>Band length photo</b><span>Your current band laid flat next to a ruler</span><input type="file" accept=".jpg,.jpeg,.png,.heic" data-files><span class="drop__files"></span></label>' +
          '<label class="drop">' + SVG.upload + '<b>Connector photo</b><span>The connector width next to a ruler</span><input type="file" accept=".jpg,.jpeg,.png,.heic" data-files><span class="drop__files"></span></label>' +
        '</div></div>';
    },
    other: function () { return field('m-other', 'Measurements', text('m-other', 'Enter the measurements that matter for your piece'), true); }
  };
  function renderCustom() {
    var form = $('[data-custom]');
    if (!form) return;
    var type = $('#c-type', form), slot = $('[data-measure]', form), help = $('#c-help', form);
    var date = $('#c-date', form), nodate = $('#c-nodate', form), refs = $('#c-refs', form);
    var tab = { bracelet: 'bracelets', necklace: 'necklaces', ring: 'rings', band: 'bands', set: 'bracelets' };
    function paintMeasure() {
      slot.innerHTML = (MEASURE[type.value] || MEASURE['']).call();
      $('[data-guide-link]', form).href = 'measure.html?tab=' + (tab[type.value] || 'bracelets');
      paintHelp();
      $$('[data-files]', slot).forEach(watchFiles);
    }
    function paintHelp() { $$('[data-measure-input]', form).forEach(function (el) { el.required = !help.checked; }); }
    function watchFiles(input) {
      input.addEventListener('change', function () {
        var out = input.parentNode.querySelector('.drop__files');
        var files = Array.prototype.slice.call(input.files || []);
        var err = files.length > 5 ? 'Please choose up to 5 files.' : (files.some(function (f) { return f.size > 10 * 1024 * 1024; }) ? 'Each file must be up to 10 MB.' : '');
        out.textContent = err || files.map(function (f) { return f.name; }).join(', ');
        input.setCustomValidity(err);
      });
    }
    var today = new Date(); today.setDate(today.getDate() + 1);
    date.min = today.toISOString().slice(0, 10);
    type.addEventListener('change', paintMeasure);
    help.addEventListener('change', paintHelp);
    nodate.addEventListener('change', function () { date.disabled = nodate.checked; date.required = !nodate.checked; if (nodate.checked) date.value = ''; });
    watchFiles(refs);
    paintMeasure();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      $$('.input, [data-files], #c-refs', form).forEach(function (el) {
        var err = $('#' + el.id + '-err', form);
        var bad = !el.disabled && !el.checkValidity();
        el.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (err) { err.textContent = bad ? (el.validity.valueMissing ? 'Please fill in this field.' : el.validationMessage) : ''; if (bad) el.setAttribute('aria-describedby', err.id); }
        if (bad && !first) first = el;
      });
      if (first) { first.focus(); return; }
      var card = form.closest('.panel');
      card.innerHTML = '<div class="thanks" tabindex="-1"><p class="caps">Request received</p><h2>Thank you</h2>' +
        '<p>Thank you for your request. I look forward to discussing your custom piece with you. You will be contacted by email.</p>' +
        '<a class="btn" href="index.html">Return to the Main Hall' + SVG.arrowR + '</a>' +
        '<p class="form__req" style="margin-top:22px">Prototype preview: this form is not connected yet, nothing was sent.</p></div>';
      $('.thanks', card).focus();
      card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  }

  /* ---------- Measurement Guide: tabs that are also a 01 / 04 carousel ---------- */
  function renderMeasure() {
    var tabs = $$('[role="tab"]');
    var slides = $$('.slide');
    var count = $('[data-guide-count]');
    var dots = $('[data-guide-dots]');
    dots.innerHTML = slides.map(function (s, i) { return '<button type="button" aria-label="' + esc(tabs[i].textContent.trim()) + '"></button>'; }).join('');
    function show(i, focus) {
      i = (i + slides.length) % slides.length;
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
      slides.forEach(function (s, k) { s.hidden = k !== i; });
      $$('button', dots).forEach(function (b, k) { b.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      count.textContent = pad(i + 1) + ' / ' + pad(slides.length);
      if (focus) tabs[i].focus();
      history.replaceState(null, '', '?tab=' + tabs[i].getAttribute('data-tab'));
    }
    function cur() { return tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; }); }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); show(i + 1, true); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); show(i - 1, true); }
      });
    });
    $$('button', dots).forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
    $('[data-guide-prev]').addEventListener('click', function () { show(cur() - 1); });
    $('[data-guide-next]').addEventListener('click', function () { show(cur() + 1); });
    var start = tabs.findIndex(function (t) { return t.getAttribute('data-tab') === q('tab'); });
    show(start < 0 ? 0 : start);

    var d = $('.sheet');
    $$('[data-full-guide]').forEach(function (b) { b.addEventListener('click', function () { d.showModal(); }); });
    $('.sheet__close', d).addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
  }

  /* ---------- placeholder pages (Shopify will provide them) ---------- */
  var INFO = {
    about: ['The Artist', 'About the Artist', 'Each piece is designed and woven by hand, bead by bead, in the Beads Poetry studio. The artist’s story and portrait will be added here.'],
    contact: ['Client Services', 'Contact', 'For questions about a piece, an order or a commission, write to beadspoetry@gmail.com or send a message on Instagram @beadspoetry.boutique.'],
    shipping: ['Client Services', 'Shipping & Returns', 'We ship to Canada, the United States, Australia and New Zealand. For other countries, please contact us before ordering. Made-to-order and custom pieces are not returnable.'],
    care: ['Client Services', 'Jewelry Care', 'Handmade beadwork is delicate. Keep it dry, store it flat, and put it on after perfume and lotion.'],
    faq: ['Client Services', 'FAQ', 'Answers to frequent questions will be added here.'],
    search: ['The Gallery', 'Search', 'Search will work through the Shopify store.'],
    account: ['Client Services', 'My Account', 'Sign-in and order history will work through the Shopify store.'],
    bag: ['Client Services', 'Shopping Bag', 'The bag and checkout will work through the Shopify store.'],
    privacy: ['Legal', 'Privacy Policy', 'The store’s privacy policy will be shown here.'],
    terms: ['Legal', 'Terms of Service', 'The store’s terms of service will be shown here.']
  };
  function renderInfo() {
    var key = INFO[q('p')] ? q('p') : 'about';
    var v = INFO[key];
    document.title = v[1] + ' | Beads Poetry Boutique';
    $('[data-info]').innerHTML = '<header class="head head--center"><p class="caps">' + esc(v[0]) + '</p><h1>' + esc(v[1]) + '</h1></header><span class="rule" aria-hidden="true"></span>' +
      '<div class="info"><p>' + esc(v[2]) + '</p><a class="btn" href="gallery.html">Visit the Gallery' + SVG.arrowR + '</a></div>';
    var nav = $('.nav a[href="info.html?p=' + key + '"]');
    if (nav) nav.setAttribute('aria-current', 'page');
  }

  /* ---------- the footer newsletter: shows a thank-you only ---------- */
  function setupNews() {
    $$('[data-news]').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = $('input', f);
        if (!input.checkValidity()) { input.setAttribute('aria-invalid', 'true'); input.focus(); toast('Please enter a valid email address'); return; }
        input.setAttribute('aria-invalid', 'false');
        f.reset();
        toast('Thank you. You will hear about new exhibitions first.');
      });
    });
  }

  /* ---------- boot ---------- */
  $$('[data-shell]').forEach(shell);
  var page = document.body.getAttribute('data-page');
  var cur = null;
  if (page === 'main-hall') { cur = 'main'; renderMainHall(); setupMapDialog('main'); }
  else if (page === 'gallery') { renderGallery(); setupMapDialog(null); }
  else if (page === 'hall') { renderHall(); var hh = hallOf(q('h')); cur = collOf(q('c')) ? null : (hh || HALLS[0]).slug; }
  else if (page === 'collections') renderCollections();
  else if (page === 'exhibit') { renderExhibit(); cur = (products[q('p')] || products[byHall.bracelets[0]]).hall; }
  else if (page === 'custom') renderCustom();
  else if (page === 'measure') renderMeasure();
  else if (page === 'info') renderInfo();
  setupMenu(cur);
  setupPhotos();
  setupNews();
  paintCart();
})();
