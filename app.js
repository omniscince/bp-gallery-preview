/* Beads Poetry gallery prototype v4 (spec "Website Redesign" of 06.12.2026; v3 of 05.12.2026 underneath).
   Halls are product types in the "Hall Structure" order; collections are a separate way in.
   Pages: index.html (Main Hall), gallery.html (The Gallery), hall.html?h=<hall> | ?c=<collection>,
   collections.html, exhibit.html?p=<handle>, custom.html, measure.html?tab=<tab>, info.html?p=<page>.
   Nothing here sends data anywhere: forms only show their thank-you state. */
(function () {
  'use strict';
  var BP = window.BP;
  /* In the Shopify theme the layout sets window.BP_SHOP (routes, asset folder, cart, currency) and builds window.BP from
     the store's own products; window.BP_PAGE / window.BP_Q stand in for body[data-page] and the query string. */
  var SHOP = window.BP_SHOP || null;
  function asset(path) { return SHOP ? SHOP.assets + path.split('/').pop() : path; }
  if (SHOP) {
    /* Shopify descriptions arrive as text with §§ where paragraphs and line breaks were; weeks become days (x7) so every
       piece shows production time in days, and a production_time metafield wins over the description */
    var dec = document.createElement('textarea');
    var weeks = function (s) {
      return s.replace(/(\d+)\s*[–-]\s*(\d+)\s*weeks?/gi, function (m, a, b) { return a * 7 + '–' + b * 7 + ' days'; })
        .replace(/(\d+)\s*weeks?/gi, function (m, a) { return a * 7 + ' days'; });
    };
    Object.keys(BP.products).forEach(function (h) {
      var p = BP.products[h];
      dec.innerHTML = p.desc || '';
      var lines = dec.value.split('§§').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean).map(weeks);
      if (p.made) lines = lines.filter(function (l) { return !/production time|made to order|approximately/i.test(l); }).concat('Production time: ' + weeks(p.made));
      p.desc = lines.join('\n');
      (p.variants || []).forEach(function (v) { if (v.m) v.m = weeks(String(v.m)).replace(/[.\s]+$/, ''); });
      if (!p.imgs.length) p.imgs = [asset('img/plaster.svg')];
    });
  }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = window.matchMedia('(max-width: 760px)');
  document.documentElement.classList.add('js');
  /* ?look=quiet shows the proposal for Aida (07.12.2026): fewer capitals, arrows only for wayfinding, quieter plates.
     It stays on for the visit (sessionStorage); ?look=spec returns to the approved v4 look. Nothing changes by default. */
  try {
    var look = new URLSearchParams(location.search).get('look');
    if (look) sessionStorage.setItem('bp-look', look);
    if (sessionStorage.getItem('bp-look') === 'quiet') document.documentElement.classList.add('look-quiet');
  } catch (e) { /* storage blocked: the default look */ }

  /* ---------- the gallery plan ---------- */
  var HALLS = [
    { slug: 'bracelets', num: '01', title: 'Bracelets', seo: 'Handmade Beaded Bracelets', tag: 'Rhythm, geometry and craftsmanship in every detail.', area: 'h1', door: 'door-r' },
    { slug: 'necklaces', num: '02', title: 'Necklaces', seo: 'Handmade Beaded Necklaces', tag: 'Art that follows the lines of the body.', area: 'h2', door: 'door-b' },
    { slug: 'earrings', num: '03', title: 'Earrings', seo: 'Handmade Beaded Earrings', tag: 'Delicate expressions of movement and form.', area: 'h3', door: 'door-l' },
    { slug: 'rings', num: '04', title: 'Rings', seo: 'Handmade Beaded Rings', tag: 'Small sculptures, woven bead by bead.', area: 'h4', door: 'door-l' },
    { slug: 'sets', num: '05', title: 'Jewelry Sets', seo: 'Handmade Beaded Jewelry Sets', tag: 'Individual pieces, united by one artistic vision.', area: 'h5', door: 'door-t' },
    { slug: 'watch-bands', num: '06', title: 'Bands for Apple Watch', seo: 'Handmade Beaded Bands for Apple Watch', tag: 'Where traditional craftsmanship meets modern design.', area: 'h6', door: 'door-t' },
    { slug: 'other', num: '07', title: 'Other Creations', seo: 'Handmade Beaded Pendants and Other Creations', tag: 'Small works of art with a distinctive character.', area: 'h7', door: 'door-r' }
  ];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  /* curated collections come from the store's collections, minus "New Works" */
  BP.rooms.forEach(function (r) { r.items = r.items.filter(function (h) { return BP.products[h]; }); });
  /* a Shopify collection page outside the chosen list still opens as a collection hall */
  if (SHOP && window.BP_COLL && !BP.rooms.some(function (r) { return r.id === window.BP_COLL.id; })) BP.rooms.push(window.BP_COLL);
  window.BP_COLL && (window.BP_COLL.items = window.BP_COLL.items.filter(function (h) { return BP.products[h]; }));
  /* a store collection named like a hall (Necklaces, Bracelets...) is that hall, not a curated collection:
     it is not shown again on the Collections page */
  var HALL_NAMES = HALLS.map(function (h) { return typeKey(h.title); }).concat(HALLS.map(function (h) { return typeKey(h.slug); }));
  var COLLECTIONS = BP.rooms.filter(function (r) { return r.id !== 'new' && r.items.length && HALL_NAMES.indexOf(typeKey(r.title)) < 0 && HALL_NAMES.indexOf(typeKey(r.id)) < 0; }).map(function (r, i) {
    var name = r.title.replace(/ Collection$/, '');
    return { slug: r.id, num: pad(i + 1), title: name, full: (/^The /.test(name) ? '' : 'The ') + name + ' Collection', text: r.text, items: r.items };
  });
  /* a few photos sit better a little lower or higher in their window */
  var POS = { 'trinity-noir-set': '50% 72%', 'the-wave-bracelet': '50% 66%', 'dragon-spine-set-beaded-bracelet-ring': '50% 38%' };

  var products = BP.products;
  /* Product Type -> hall. Case, spaces, dashes and plural do not matter: "Necklace", "necklaces", " NECKLACES " are one type.
     A type that names no hall (Pendant, Brooch, empty...) goes to Other Creations. Each product lands in exactly one hall. */
  var TYPE_HALL = {
    'bracelet': 'bracelets',
    'necklace': 'necklaces', 'choker': 'necklaces',
    'earring': 'earrings',
    'ring': 'rings',
    'set': 'sets', 'jewelry set': 'sets', 'jewellery set': 'sets',
    'watch band': 'watch-bands', 'watchband': 'watch-bands', 'apple watch band': 'watch-bands', 'watch strap': 'watch-bands',
      'band for apple watch': 'watch-bands', 'bands for apple watch': 'watch-bands', 'apple watch strap': 'watch-bands'
  };
  function typeKey(t) {
    return String(t || '').toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/(\w)s$/, '$1');
  }
  function hallFor(p) {
    var slug = TYPE_HALL[typeKey(p.type)];
    return HALLS.filter(function (h) { return h.slug === slug; })[0] || HALLS[HALLS.length - 1];
  }
  var byHall = {};
  HALLS.forEach(function (h) { byHall[h.slug] = []; });
  Object.keys(products).forEach(function (handle) {
    var p = products[handle];
    var hall = hallFor(p);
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
  function artNo(p) { return p.art ? esc(p.art) : pad3(p.no); }
  /* "$120.00 CAD"; another market's currency gets its own sign ("€120.00 EUR", "£120.00 GBP") */
  function money(n) {
    var code = SHOP && SHOP.currency ? SHOP.currency : 'CAD', sign = '$';
    try { sign = new Intl.NumberFormat('en', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' }).formatToParts(0).filter(function (x) { return x.type === 'currency'; })[0].value; } catch (e) { /* old browser: $ */ }
    return sign + Number(n).toFixed(2) + ' ' + code;
  }
  function short(t) { return t.split(' – ')[0].split(' — ')[0].split(' | ')[0]; }
  function plain(t) { return short(t).replace(/\b(Beaded|Handmade)\s+/g, ''); }
  function price(p) { return (p.varies ? 'From ' : '') + money(p.price); }
  function pieces(n) { return n + (n === 1 ? ' Piece' : ' Pieces'); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function q(name) { var v = new URLSearchParams(location.search).get(name); return v !== null ? v : ((window.BP_Q || {})[name] || null); }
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
  /* Shopify CDN photos come as ...&width=1000; small wall frames get a smaller copy (phones load 360-540px, not 1000px) */
  function srcset(src) {
    if (!SHOP || !/[?&]width=\d+/.test(src)) return '';
    return [360, 540, 720, 1000].map(function (w) { return src.replace(/([?&]width=)\d+/, '$1' + w) + ' ' + w + 'w'; }).join(', ');
  }
  function frame(src, alt, opts) {
    opts = opts || {};
    var style = opts.pos ? ' style="--pos:' + opts.pos + '"' : '';
    var set = srcset(src);
    return '<span class="frame"><span class="frame__mat"><span class="frame__win"' + style + '>' +
      '<img src="' + src + '"' + (set ? ' srcset="' + set + '" sizes="' + (opts.sizes || '180px') + '"' : '') + ' alt="' + esc(alt) + '" width="800" height="1000" decoding="async"' +
      (opts.eager ? '' : ' loading="lazy"') + (opts.lcp ? ' fetchpriority="high"' : '') + '></span></span></span>';
  }

  /* ---------- one card for every wall: frame + plaque (ART NO. / name / price) ---------- */
  function card(href, art, no, title, last, opts) {
    opts = opts || {};
    return '<a class="ex" href="' + href + '"' + (opts.attrs || '') + '>' + art +
      '<span class="tag"><span class="tag__no">' + no + '</span>' +
      '<span class="tag__title">' + esc(title) + '</span>' +
      '<span class="tag__price' + (opts.caps ? ' tag__price--caps' : '') + '">' + last + '</span></span></a>';
  }
  function emptyFrame() { return '<span class="frame frame--empty"><span class="frame__mat"><span class="frame__win">In preparation</span></span></span>'; }
  function exhibit(handle, opts) {
    opts = opts || {};
    var p = products[handle];
    if (!p) return '';
    return card('exhibit.html?p=' + handle + (opts.from ? '&from=' + opts.from : ''), frame(p.imgs[0], short(p.t), { eager: opts.eager, pos: POS[handle], sizes: opts.sizes }),
      'Art No. ' + artNo(p), plain(p.t), price(p));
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
    wide: { src: asset('img/bg/main-desktop.jpg'), w: 1280, h: 720, l: 131, r: 1151, floor: 570, ceil: 92 },
    tall: { src: asset('img/bg/main-mobile.jpg'), w: 720, h: 1280, l: 88, r: 632, floor: 922, ceil: 175 }
  };
  function placePhoto(scene) {
    var W = scene.clientWidth, H = scene.clientHeight;
    var b = W / H < 0.9 ? BG.tall : BG.wide;
    var s = Math.max(W / b.w, H / b.h), oy;
    if (phone.matches && $('[data-main]', scene)) {
      /* Main Hall on a phone: the whole 9:16 photo; the scene has the photo's own proportions (CSS).
         If fitScene had to make it taller (large text), the photo grows with it and loses a little at the sides. */
      s = Math.max(W / b.w, H / b.h);
      oy = 0;
    } else if (phone.matches) {
      /* a phone has no height to spare: the wall fills the screen from the top, the floor is a strip for the buttons.
         The photo is only scaled up evenly (never stretched) and the ceiling goes off the top. */
      var F = $('.wayfind', scene) ? 66 : Math.round(H * 0.16);
      s = Math.max(s, (H - F) / (b.floor - b.ceil));
      oy = H - F - b.floor * s;
    }
    var iw = b.w * s, ih = b.h * s;
    var ox = (W - iw) * 0.5;
    if (oy === undefined) {
      /* what does not fit is taken from the ceiling and the floor in proportion to their size in the photo,
         so a wide window keeps the top of the wall and does not fill up with floor */
      var C = ih - H, share = b.ceil / (b.ceil + b.h - b.floor);
      oy = -C * share;
      /* a hall needs a strip of floor for its buttons */
      var need = $('.wayfind', scene) ? 72 : 0, floorSeen = H - (oy + b.floor * s);
      if (floorSeen < need) oy = Math.max(-C, oy - (need - floorSeen));
    }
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
    var r = wall.getBoundingClientRect(), pb = parseFloat(getComputedStyle(wall).paddingBottom) || 0, bottom = -Infinity;
    /* hidden pieces (the Main Hall side walls on a phone) report a box at 0,0; on a page scrolled down that 0 lies
       far below the wall, the room "grew" by thousands of pixels on every resize (Android, address bar, 09.12.2026) */
    $$('.wall > *, .gallery-wall, .gmap', wall.parentNode).forEach(function (el) {
      if (!el.getClientRects().length) return;
      bottom = Math.max(bottom, el.getBoundingClientRect().bottom);
    });
    return bottom === -Infinity ? 0 : bottom - (r.bottom - pb);
  }
  /* card width for a wall: five across a wide wall (as in the Gallery Hall template), one plus neighbours on a phone,
     then made smaller until the plaques clear the skirting; a phone grows the room instead of shrinking the art */
  function cardWidth(wall) {
    var railEl = $('.rail', wall), W = (railEl || wall).clientWidth;
    if (wall.hasAttribute('data-main')) return Math.min(244, Math.round(W * 0.18));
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
    scene.style.height = '';
    scene.style.aspectRatio = '';
    /* a scene with CSS aspect-ratio (Main Hall on a phone) must not get min-height: the browser turns it into a
       min-width through the ratio, the scene runs off the screen and the page looks zoomed (Android, 09.12.2026) */
    var ratio = getComputedStyle(scene).aspectRatio;
    var fixedRatio = !!ratio && ratio !== 'auto';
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
      if (fixedRatio) {
        /* the photo scales with the height here, so the wall grows in proportion; the content is centred on it,
           so it runs over at both ends: the wall needs 2 x over more */
        var wallH = wall.getBoundingClientRect().height || 1, sceneH = scene.clientHeight;
        scene.style.aspectRatio = 'auto';
        scene.style.height = Math.ceil(sceneH * (wallH + 2 * over + 8) / wallH) + 'px';
      } else scene.style.minHeight = Math.ceil(scene.clientHeight + over * (phone.matches ? 1.05 : 1.4) + 8) + 'px';
    }
    walls.forEach(function (g) { if (g._rebuild) g._rebuild(); });
    /* the two plaques of the Main Hall are one row: one height, the taller one decides */
    var mainTags = wall.hasAttribute('data-main') ? $$('.mh-side .tag', wall) : [];
    mainTags.forEach(function (t) { t.style.minHeight = ''; });
    var tallest = Math.max.apply(null, [0].concat(mainTags.map(function (t) { return t.offsetHeight; })));
    mainTags.forEach(function (t) { t.style.minHeight = tallest + 'px'; });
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
    /* ТЗ v2: under The Gallery a plain, indented list of the halls with their numbers; each line goes straight into the hall */
    var halls = $('[data-halls-slot]', m);
    if (halls) halls.innerHTML = HALLS.map(function (h) {
      return '<li><a href="hall.html?h=' + h.slug + '"' + (h.slug === cur ? ' aria-current="page"' : '') + '><span class="menu__hno">Hall ' + h.num + '</span>' + esc(h.title) + '</a></li>';
    }).join('');
    $$('[data-menu]').forEach(function (b) { b.addEventListener('click', function () { if (typeof m.showModal === 'function') m.showModal(); else m.setAttribute('open', ''); }); });
    $$('[data-menu-close]', m).forEach(function (b) { b.addEventListener('click', function () { m.close(); }); });
    m.addEventListener('click', function (e) { if (e.target === m) m.close(); });
  }

  /* ---------- Favorites (the hearts on product pages): a compact panel, kept in this browser only, no sign-in ---------- */
  function favList() {
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem('bp-wish') || '[]'); } catch (e) { /* storage blocked */ }
    return saved.filter(function (h) { return products[h]; });
  }
  function favSave(list) { try { localStorage.setItem('bp-wish', JSON.stringify(list)); } catch (e) { /* storage blocked */ } paintFav(); }
  function paintFav() { var n = favList().length; $$('[data-fav-count]').forEach(function (el) { el.textContent = n; el.hidden = n === 0; }); }
  function setupFavorites() {
    var d = document.createElement('dialog');
    d.className = 'favs';
    d.setAttribute('aria-labelledby', 'favs-title');
    document.body.appendChild(d);
    function draw() {
      var list = favList();
      d.innerHTML = '<div class="favs__inner"><div class="favs__top"><h2 id="favs-title">Favorites</h2>' +
        '<button type="button" class="icon-btn" aria-label="Close Favorites" data-fav-close>' + SVG.close + '</button></div>' +
        (list.length ? '<ul class="favs__list">' + list.map(function (h) {
          var p = products[h];
          return '<li class="favs__item"><a class="favs__art" href="exhibit.html?p=' + h + '" tabindex="-1" aria-hidden="true">' + frame(p.imgs[0], '', { pos: POS[h], sizes: '72px' }) + '</a>' +
            '<a class="favs__name" href="exhibit.html?p=' + h + '"><span>' + esc(plain(p.t)) + '</span><small>' + price(p) + '</small></a>' +
            '<button type="button" class="icon-btn favs__del" data-fav-del="' + h + '" aria-label="Remove ' + esc(plain(p.t)) + ' from Favorites">' + SVG.close + '</button></li>';
        }).join('') + '</ul>' :
          '<p class="favs__empty">No favorites yet. Tap the heart on a piece to save it here.</p><a class="btn btn--sm" href="gallery.html">Visit the Gallery' + SVG.arrowR + '</a>') +
        '</div>';
    }
    function open() {
      draw();
      var m = $('.menu');
      if (m && m.open) m.close();
      if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    }
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('[data-fav-close]')) { d.close(); return; }
      var del = e.target.closest('[data-fav-del]');
      if (!del) return;
      var h = del.getAttribute('data-fav-del');
      favSave(favList().filter(function (x) { return x !== h; }));
      var heart = $('.ep-buy .heart');
      if (heart && q('p') === h) heart.setAttribute('aria-pressed', 'false');
      draw();
      var next = $('[data-fav-del]', d) || $('[data-fav-close]', d);
      if (next) next.focus();
      toast('Removed from Favorites');
    });
    $$('[data-fav-open]').forEach(function (b) { b.addEventListener('click', open); });
    paintFav();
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
      /* a wide wall shows whole frames only: on every rebuild (load, resize, fonts) the wall narrows to the number
         of whole cards that fit, measured from the card, gap and padding as they are now */
      if (root.closest('.wall')) {
        root.style.width = '';
        if (!phone.matches && first) {
          var cs = getComputedStyle(row), gap = parseFloat(cs.columnGap) || 0, pad = parseFloat(cs.paddingLeft) || 0, cw = first.offsetWidth;
          var n = Math.floor((root.clientWidth - 2 * pad + gap) / (cw + gap));
          if (n >= 1 && items().length > n) root.style.width = Math.ceil(n * cw + (n - 1) * gap + 2 * pad) + 'px';
        }
      }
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
    var hung = $$('[data-hang]').map(function (el) { return el.getAttribute('data-hang'); });
    $$('[data-hang]').forEach(function (el) {
      var h = el.getAttribute('data-hang');
      if (!products[h]) h = Object.keys(products).filter(function (k) { return hung.indexOf(k) < 0; })[0];  /* a renamed or deleted work: hang another */
      if (h) { hung.push(h); el.innerHTML = exhibit(h, { eager: true }); }
    });
    /* a side with nothing to hang keeps its place empty, so the title stays centred */
    var m = $('[data-map-home]');
    if (m) m.innerHTML = gmap('main');
    var f = $('[data-featured]');
    if (f) {
      var picks = (window.BP_FEATURED && window.BP_FEATURED.length ? window.BP_FEATURED :
        ['golden-honeycomb-bracelet', 'clover-series-black-gold-set-handmade-beaded-jewelry', 'gridline-iridescent-beaded-bracelet', 'golden-picasso-set-handmade-luxury-beaded-jewelry-set', 'coral-asp-transformer-necklace-bracelet'])
        .filter(function (h) { return products[h]; });
      if (!picks.length) picks = Object.keys(products).slice(0, 5);
      f.innerHTML = rail(picks.map(function (h) { return exhibit(h, { sizes: '(max-width: 760px) 280px, 180px' }); }).join(''), 'Featured works', picks.length);
      setupRail($('.gallery-wall', f));
    }
  }

  /* ---------- The Gallery: the plan and the halls, side by side on a wide screen ---------- */
  function renderGallery() {
    $('[data-map-gallery]').innerHTML = gmap(null);
    var host = $('[data-portals]');
    host.innerHTML = rail(HALLS.map(hallCard).join(''), 'The gallery halls', HALLS.length);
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
      var navC = $('.nav [data-nav="collections"]'), navG = $('.nav a[aria-current]');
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
        '<div class="hall-empty__note"><h2>This hall is in preparation</h2><p>New ' + esc(v.hall.title.toLowerCase().replace('apple watch', 'Apple Watch')) + ' are being created in the studio. A piece can also be made especially for you.</p>' +
        (v.hall.slug === 'watch-bands' ? '<a class="btn" href="custom.html?form=band">Custom Band for Apple Watch' + SVG.arrowR + '</a>' : '<a class="btn" href="custom.html">Custom Orders' + SVG.arrowR + '</a>') +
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
  function cartCount() { return SHOP ? Number(SHOP.cartCount || 0) : Number(localStorage.getItem('bp-cart') || 0); }
  function paintCart() { $$('[data-cart-count]').forEach(function (el) { var n = cartCount(); el.textContent = n; el.hidden = n === 0; }); }
  function toast(msg) {
    var t = $('.toast');
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('is-on'); }, 2400);
  }

  /* ---------- an exhibit ---------- */
  var READY = '1–3 business days';
  function madeStatus(t) {
    return '<b>Made to Order</b>' + (t ? '<span>Estimated production time: ' + esc(t) + '.</span>' : '') +
      '<span class="ep-status__note">Your piece may be completed earlier. Shipping time is not included.</span>';
  }
  function guideTab(optName, p) {
    if (/\bring/i.test(optName) || p.hall === 'rings') return 'rings';
    if (p.hall === 'necklaces') return 'necklaces';
    if (p.hall === 'watch-bands') return 'bands';
    return 'bracelets';
  }
  function renderExhibit() {
    var handle = products[q('p')] ? q('p') : (byHall.bracelets[0] || Object.keys(products)[0]);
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
    var made = (lines.filter(function (l) { return /production time|made to order|approximately/i.test(l); })[0] || '').replace(/^.*?:\s*/, '').replace(/[.\s]+$/, '');
    var intro = lines.filter(function (l) { return l.indexOf(':') === -1 && !/^collection description/i.test(l); });
    var specs = lines.filter(function (l) { return l.indexOf(':') > -1 && !/production time/i.test(l); });
    var dims = specs.filter(function (l) { return /size|length|width|diameter|circumference|cm|mm|inch/i.test(l); });
    var mats = specs.filter(function (l) { return dims.indexOf(l) === -1; });
    var guideDone = false;

    /* ТЗ v2: a value no available variant carries stays visible, marked Out of Stock, and cannot be chosen */
    var vars = p.variants || [];
    function valueOut(oi, val) { return !!(SHOP && vars.length) && !vars.some(function (v) { return v.a && v.o[oi] === val; }); }
    var opts = p.opts.map(function (o, oi) {
      var guide = '';
      var first = o.v.filter(function (val) { return !valueOut(oi, val); })[0];
      if (!guideDone && /size/i.test(o.n)) { guide = '<a class="size-guide" href="measure.html?tab=' + guideTab(o.n, p) + '">Size Guide</a>'; guideDone = true; }
      return '<fieldset class="opt"><legend><span>' + esc(o.n) + '</span>' + guide + '</legend><div class="opt__list">' +
        o.v.map(function (val, vi) {
          var id = 'o' + oi + '-' + vi, out = valueOut(oi, val);
          return '<input type="radio" id="' + id + '" name="o' + oi + '" value="' + esc(val) + '"' + (val === (first === undefined ? o.v[0] : first) ? ' checked' : '') + (out ? ' disabled' : '') + '>' +
            '<label for="' + id + '">' + esc(val) + (out ? '<small class="opt__out">Out of Stock</small>' : '') + '</label>';
        }).join('') + '</div></fieldset>';
    }).join('');

    var thumbs = p.imgs.length > 1 ? p.imgs.map(function (src, k) {
      return '<button type="button" class="thumb" data-src="' + src + '" aria-pressed="' + (k === 0) + '" aria-label="Photo ' + (k + 1) + ' of ' + p.imgs.length + '">' + frame(src, '', { eager: true, sizes: '90px' }) + '</button>';
    }).join('') : '';
    function pn(h, dir) {
      var label = dir < 0 ? 'Previous Art' : 'Next Art';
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
        '<div class="ep-main">' + frame(p.imgs[0], short(p.t), { eager: true, lcp: true, pos: POS[handle], sizes: '(max-width: 760px) 100vw, 50vw' }) + '</div>' +
        '<div class="ep-plaque">Art<span>No. ' + artNo(p) + '</span></div>' +
        '<span class="ep-rule" aria-hidden="true"></span>' +
        '<div class="ep-info">' +
          '<p class="caps"><a href="hall.html?h=' + hall.slug + '">' + esc(hallName(hall)) + '</a> · Art No. ' + artNo(p) + '</p>' +
          '<h1>' + esc(plain(p.t)) + '</h1>' +
          (coll ? '<p class="ep-coll"><a href="hall.html?c=' + coll.slug + '">from ' + esc(coll.full) + '</a></p>' : '') +
          '<p class="ep-price">' + price(p) + '</p>' +
          '<p class="ep-status" aria-live="polite">' + madeStatus(made) + '</p>' +
          '<form data-buy>' + opts + (p.hall === 'watch-bands' ? '<a class="ep-band" href="custom.html?form=band&amp;p=' + encodeURIComponent(handle) + '">Custom Band for Apple Watch' + SVG.arrowR + '</a>' : '') + '<div class="ep-buy"><button type="submit" class="btn btn--dark">Add to Cart</button>' +
            '<button type="button" class="btn btn--sq heart" aria-pressed="false" aria-label="Save to Favorites">' + SVG.heart + '</button></div></form>' +
          '<div class="ep-details">' +
            '<details open><summary>' + SVG.materials + 'About the Piece</summary><div class="body">' + rows(intro, ['A handmade beaded piece, woven stitch by stitch.']) + '</div></details>' +
            '<details><summary>' + SVG.materials + 'Materials &amp; Craftsmanship</summary><div class="body">' + rows(mats, ['Handwoven from Japanese Miyuki beads, stitch by stitch.']) + '</div></details>' +
            '<details><summary>' + SVG.ruler + 'Dimensions &amp; Fit</summary><div class="body">' + rows(dims, ['Choose your size above.']) +
              '<p><a href="measure.html?tab=' + guideTab('', p) + '">How to measure</a></p></div></details>' +
            '<details><summary>' + SVG.clock + 'Production &amp; Availability</summary><div class="body"><p>Made to order' + (made ? ': ' + esc(made) : '') + '.</p><p>A different size or colour can be requested through <a href="custom.html">Custom Orders</a>.</p></div></details>' +
            '<details><summary>' + SVG.shipping + 'Shipping &amp; Delivery</summary><div class="body"><p>We ship to Canada, the United States, Australia and New Zealand. For other countries, please <a href="info.html?p=contact">contact us</a> before ordering.</p><p>Production time and shipping time are separate. Rates are shown at checkout; delivery times are in our <a href="info.html?p=shipping">Shipping Policy</a>.</p></div></details>' +
            '<details><summary>' + SVG.care + 'Jewelry Care</summary><div class="body"><p>Avoid prolonged exposure to water, perfumes, cosmetics, chemicals, excessive moisture, and friction. Store your jewelry separately in a clean, dry place.</p><p><a href="info.html?p=care">Jewelry Care Guide</a></p></div></details>' +
            '<details><summary>' + SVG.returns + 'Returns &amp; Repairs</summary><div class="body"><p>Standard catalog pieces, including standard made-to-order designs without individual customization, are eligible for return within 14 days of delivery. Custom and personalized orders are final sale.</p><p>If a piece needs repair, please <a href="info.html?p=contact">contact us</a>. Full details are in our <a href="info.html?p=returns">Refund Policy</a>.</p></div></details>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="buybar" aria-hidden="true"><span>' + price(p) + '</span><button type="button" class="btn btn--dark" tabindex="-1">Add to Cart</button></div>';

    var main = $('.ep-main img', host);
    $$('.thumb', host).forEach(function (b) {
      b.addEventListener('click', function () {
        main.src = b.getAttribute('data-src');
        if (main.srcset) main.srcset = srcset(main.src);
        $$('.thumb', host).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
    });
    var form = $('[data-buy]', host);
    function variant() {
      var vals = p.opts.map(function (o, oi) { var c = $('input[name="o' + oi + '"]:checked', form); return c ? c.value : o.v[0]; });
      return (p.variants || []).filter(function (v) { return vals.every(function (x, k) { return v.o[k] === x; }); })[0] || (p.variants || [])[0];
    }
    var buyBtns = [$('.ep-buy .btn--dark', host), $('.buybar .btn', host)];
    /* FAQ: ready-to-ship pieces are marked In Stock with the quantity. That needs "Track quantity" on the variant in Shopify;
       untracked pieces (or tracked ones at 0 that keep selling) stay Made to Order */
    var status = $('.ep-status', host);
    /* a variant's own production time (variant metafield) wins over the piece's */
    function madeOf(v) { return (v && v.m) || made; }
    function paintBuy() {
      if (!SHOP) return;
      var v = variant(), ok = !!(v && v.a);
      buyBtns.forEach(function (b) { b.disabled = !ok; b.textContent = ok ? 'Add to Cart' : 'Out of Stock'; });
      status.innerHTML = !ok ? '<b>Out of Stock</b><span>Available as a <a href="custom.html">custom order</a></span>' :
        v.q > 0 ? '<b>In Stock</b><span>' + v.q + ' available · ready to ship in ' + READY + '.</span>' : madeStatus(madeOf(v));
    }
    /* ТЗ v2: the same time travels with the piece as a line item property, so the Shopping Bag, Checkout (Shop Pay too)
       and the order emails show each piece's own time; properties without a leading "_" are shown to the buyer */
    function lineProps(v) {
      if (v.q > 0) return { 'Availability': 'Ready to ship in ' + READY };
      var t = madeOf(v);
      return t ? { 'Estimated production time': t + ' · may be completed earlier · shipping time not included' } : { 'Availability': 'Made to Order' };
    }
    form.addEventListener('change', paintBuy);
    paintBuy();
    var busy = false;
    function add() {
      if (!SHOP) { localStorage.setItem('bp-cart', cartCount() + 1); paintCart(); toast(short(p.t) + ' added to your bag'); return; }
      var v = variant();
      if (!v || !v.a || busy) return;
      busy = true;
      fetch(SHOP.routes.cartAdd, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ items: [{ id: v.id, quantity: 1, properties: lineProps(v) }] }) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j; }); })
        .then(function () { return fetch(SHOP.routes.cartJs, { headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }); })
        .then(function (c) { SHOP.cartCount = c.item_count; paintCart(); toast(short(p.t) + ' added to your bag'); })
        .catch(function (e) { toast((e && e.description) || 'This piece could not be added. Please try again.'); })
        .then(function () { busy = false; });
    }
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
    heart.setAttribute('aria-pressed', favList().indexOf(handle) > -1 ? 'true' : 'false');
    heart.addEventListener('click', function () {
      var on = heart.getAttribute('aria-pressed') !== 'true';
      var saved = favList().filter(function (x) { return x !== handle; });
      if (on) saved.push(handle);
      favSave(saved); heart.setAttribute('aria-pressed', on ? 'true' : 'false');
      toast(on ? 'Saved to Favorites' : 'Removed from Favorites');
    });
    setupMapDialog(hall.slug);
  }

  /* ---------- Custom Orders: client-side only, nothing is sent ---------- */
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
      return '<div class="field field--full"><p class="form__hint">For a band for Apple Watch, please use the <a href="custom.html?form=band">Custom Band for Apple Watch</a> form: it has the clasp, connector and size options and takes your measurement photos.</p></div>';
    },
    other: function () { return field('m-other', 'Measurements', text('m-other', 'Enter the measurements that matter for your piece'), true); }
  };
  /* ---------- Shipping Country / City: a searchable list with the four shipping countries pinned on top ---------- */
  var PINNED = ['Canada', 'United States', 'Australia', 'New Zealand'];
  var COUNTRIES = ('Afghanistan|Albania|Algeria|Andorra|Angola|Antigua and Barbuda|Argentina|Armenia|Aruba|Austria|Azerbaijan|Bahamas|Bahrain|Bangladesh|Barbados|Belarus|Belgium|Belize|Benin|Bermuda|Bhutan|Bolivia|Bosnia and Herzegovina|Botswana|Brazil|Brunei|Bulgaria|Burkina Faso|Burundi|' +
    'Cambodia|Cameroon|Cape Verde|Cayman Islands|Central African Republic|Chad|Chile|China|Colombia|Comoros|Congo|Congo (DRC)|Cook Islands|Costa Rica|Côte d’Ivoire|Croatia|Cuba|Curaçao|Cyprus|Czechia|Denmark|Djibouti|Dominica|Dominican Republic|Ecuador|Egypt|El Salvador|Equatorial Guinea|Eritrea|Estonia|Eswatini|Ethiopia|' +
    'Faroe Islands|Fiji|Finland|France|French Polynesia|Gabon|Gambia|Georgia|Germany|Ghana|Gibraltar|Greece|Greenland|Grenada|Guadeloupe|Guam|Guatemala|Guernsey|Guinea|Guinea-Bissau|Guyana|Haiti|Honduras|Hong Kong|Hungary|Iceland|India|Indonesia|Iran|Iraq|Ireland|Isle of Man|Israel|Italy|Jamaica|Japan|Jersey|Jordan|' +
    'Kazakhstan|Kenya|Kiribati|Kosovo|Kuwait|Kyrgyzstan|Laos|Latvia|Lebanon|Lesotho|Liberia|Libya|Liechtenstein|Lithuania|Luxembourg|Macao|Madagascar|Malawi|Malaysia|Maldives|Mali|Malta|Marshall Islands|Martinique|Mauritania|Mauritius|Mexico|Micronesia|Moldova|Monaco|Mongolia|Montenegro|Morocco|Mozambique|Myanmar|' +
    'Namibia|Nauru|Nepal|Netherlands|New Caledonia|Nicaragua|Niger|Nigeria|North Korea|North Macedonia|Norway|Oman|Pakistan|Palau|Palestine|Panama|Papua New Guinea|Paraguay|Peru|Philippines|Poland|Portugal|Puerto Rico|Qatar|Réunion|Romania|Russia|Rwanda|' +
    'Saint Kitts and Nevis|Saint Lucia|Saint Vincent and the Grenadines|Samoa|San Marino|São Tomé and Príncipe|Saudi Arabia|Senegal|Serbia|Seychelles|Sierra Leone|Singapore|Slovakia|Slovenia|Solomon Islands|Somalia|South Africa|South Korea|South Sudan|Spain|Sri Lanka|Sudan|Suriname|Sweden|Switzerland|Syria|' +
    'Taiwan|Tajikistan|Tanzania|Thailand|Timor-Leste|Togo|Tonga|Trinidad and Tobago|Tunisia|Türkiye|Turkmenistan|Turks and Caicos Islands|Tuvalu|Uganda|Ukraine|United Arab Emirates|United Kingdom|Uruguay|Uzbekistan|Vanuatu|Vatican City|Venezuela|Vietnam|Yemen|Zambia|Zimbabwe').split('|')
    .sort(function (a, b) { return a.localeCompare(b, 'en'); });
  var ALIAS = { usa: 'United States', us: 'United States', america: 'United States', uk: 'United Kingdom', britain: 'United Kingdom', england: 'United Kingdom', scotland: 'United Kingdom',
    turkey: 'Türkiye', 'czech republic': 'Czechia', 'ivory coast': 'Côte d’Ivoire', burma: 'Myanmar', swaziland: 'Eswatini', holland: 'Netherlands', uae: 'United Arab Emirates', nz: 'New Zealand', korea: 'South Korea' };
  /* the main cities for the four shipping countries; any other city is typed by hand (the live store takes them from a full dataset) */
  var CITIES = {
    'Canada': 'Abbotsford|Ajax|Aurora|Barrie|Brampton|Burlington|Burnaby|Calgary|Cambridge|Charlottetown|Edmonton|Fredericton|Gatineau|Guelph|Halifax|Hamilton|Iqaluit|Kamloops|Kelowna|Kingston|Kitchener|Laval|Lethbridge|Lévis|London|Longueuil|Markham|Milton|Mississauga|Moncton|Montreal|Nanaimo|Newmarket|Niagara Falls|Oakville|Oshawa|Ottawa|Peterborough|Pickering|Quebec City|Red Deer|Regina|Richmond|Richmond Hill|Saguenay|Saint John|Saskatoon|Sault Ste. Marie|Sherbrooke|St. Catharines|St. John’s|Stouffville|Sudbury|Surrey|Thunder Bay|Toronto|Trois-Rivières|Vancouver|Vaughan|Victoria|Waterloo|Whitby|Whitehorse|Windsor|Winnipeg|Yellowknife',
    'United States': 'Albuquerque|Anchorage|Arlington|Atlanta|Austin|Baltimore|Boise|Boston|Buffalo|Charlotte|Chicago|Cincinnati|Cleveland|Colorado Springs|Columbus|Dallas|Denver|Des Moines|Detroit|El Paso|Fort Worth|Fresno|Honolulu|Houston|Indianapolis|Irvine|Jacksonville|Jersey City|Kansas City|Las Vegas|Long Beach|Los Angeles|Louisville|Madison|Memphis|Mesa|Miami|Milwaukee|Minneapolis|Nashville|New Orleans|New York|Newark|Oakland|Oklahoma City|Omaha|Orlando|Philadelphia|Phoenix|Pittsburgh|Plano|Portland|Raleigh|Richmond|Sacramento|Salt Lake City|San Antonio|San Diego|San Francisco|San Jose|Scottsdale|Seattle|Spokane|St. Louis|Tampa|Tucson|Tulsa|Virginia Beach|Washington',
    'Australia': 'Adelaide|Albury|Alice Springs|Ballarat|Bendigo|Brisbane|Bunbury|Cairns|Canberra|Coffs Harbour|Darwin|Geelong|Gladstone|Gold Coast|Hobart|Launceston|Mackay|Melbourne|Mildura|Newcastle|Perth|Rockhampton|Shepparton|Sunshine Coast|Sydney|Toowoomba|Townsville|Wagga Wagga|Wollongong',
    'New Zealand': 'Auckland|Blenheim|Christchurch|Dunedin|Gisborne|Hamilton|Hastings|Invercargill|Lower Hutt|Napier|Nelson|New Plymouth|Palmerston North|Porirua|Queenstown|Rotorua|Taupō|Tauranga|Timaru|Upper Hutt|Wellington|Whanganui|Whangārei'
  };
  function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').toLowerCase().trim(); }
  /* one combobox: type to filter, arrows to move, Enter to choose, Esc to close; strict = only a value from the list */
  function combo(input, source, strict, onPick) {
    var list = input.parentNode.querySelector('.combo__list'), active = -1, typed = false;
    function exact(v) {
      var k = norm(v), src = source().all;
      for (var i = 0; i < src.length; i++) if (norm(src[i]) === k) return src[i];
      return strict && ALIAS[k] ? ALIAS[k] : '';
    }
    function check() { if (strict) input.setCustomValidity(!input.value.trim() || exact(input.value) ? '' : 'Please choose a country from the list.'); }
    function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; }
    function open() {
      var src = source(), q = typed ? norm(input.value) : '', groups;
      if (!src.all.length) { close(); return; }
      if (!q) groups = [src.pinned, src.rest];
      else {
        var starts = [], inside = [], via = ALIAS[q] || '';
        src.all.forEach(function (n) { var k = norm(n), at = k.indexOf(q); if (at === 0 || n === via) starts.push(n); else if (at > 0) inside.push(n); });
        groups = [starts.concat(inside)];
      }
      groups = groups.filter(function (g) { return g.length; });
      if (!groups.length && !strict) { close(); return; }
      var i = 0;
      list.innerHTML = groups.length ? groups.map(function (g) {
        return g.map(function (n) { return '<li class="combo__opt" role="option" id="' + input.id + '-o' + (i++) + '" aria-selected="false">' + esc(n) + '</li>'; }).join('');
      }).join('<li class="combo__sep" role="presentation"></li>') : '<li class="combo__empty" role="presentation">No matching country</li>';
      list.hidden = false; list.scrollTop = 0; active = -1;
      input.setAttribute('aria-expanded', 'true'); input.removeAttribute('aria-activedescendant');
    }
    function move(d) {
      var opts = $$('.combo__opt', list);
      if (!opts.length) return;
      if (opts[active]) opts[active].setAttribute('aria-selected', 'false');
      active = (active + d + opts.length) % opts.length;
      opts[active].setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', opts[active].id);
      opts[active].scrollIntoView({ block: 'nearest' });
    }
    function pick(v) {
      var was = input.value;
      input.value = v; typed = false; close(); check();
      input.setAttribute('aria-invalid', 'false');
      var err = $('#' + input.id + '-err'); if (err) err.textContent = '';
      if (onPick && v !== input._picked) onPick(v, was);
      input._picked = v;
    }
    input.addEventListener('focus', function () { typed = false; open(); });
    input.addEventListener('click', function () { if (list.hidden) open(); });
    input.addEventListener('input', function () { typed = true; check(); open(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (list.hidden) open(); move(e.key === 'ArrowDown' ? 1 : -1); }
      else if (e.key === 'Enter' && !list.hidden && active >= 0) { e.preventDefault(); pick($$('.combo__opt', list)[active].textContent); }
      else if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); close(); }
    });
    input.addEventListener('blur', function () {
      close();
      var v = exact(input.value);
      if (v) { if (v !== input.value || v !== input._picked) pick(v); }
      else if (strict) { check(); if (input._picked && onPick) onPick('', input._picked); input._picked = ''; }
    });
    list.addEventListener('mousedown', function (e) { var o = e.target.closest('.combo__opt'); if (!o) return; e.preventDefault(); pick(o.textContent); });
    return { reset: function () { input._picked = ''; check(); } };
  }

  function renderCustom() {
    if (q('form') === 'band') { renderBand(); return; }
    var form = $('[data-custom]');
    if (!form) return;
    function thanks() {
      var card = form.closest('.panel');
      card.innerHTML = '<div class="thanks" tabindex="-1"><p class="caps">Request received</p><h2>Thank you for your request.</h2>' +
        '<p>Your custom order inquiry has been received. We will review your vision and contact you by email to discuss the details.</p>' +
        '<p class="thanks__sign">Beads Poetry Boutique</p>' +
        '<a class="btn" href="index.html">Return to the Main Hall' + SVG.arrowR + '</a>' +
        (SHOP ? '' : '<p class="form__req" style="margin-top:22px">Prototype preview: this form is not connected yet, nothing was sent.</p>') + '</div>';
      $('.thanks', card).focus();
      card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
    if (SHOP && $('[data-posted]', form)) { thanks(); return; }
    var type = $('#c-type', form), slot = $('[data-measure]', form), help = $('#c-help', form);
    var date = $('#c-date', form), nodate = $('#c-nodate', form), refs = $('#c-refs', form);
    var tab = { bracelet: 'bracelets', necklace: 'necklaces', ring: 'rings', band: 'bands', set: 'bracelets' };
    function paintMeasure() {
      slot.innerHTML = (MEASURE[type.value] || MEASURE['']).call();
      $('[data-guide-link]', form).href = 'measure.html?tab=' + (tab[type.value] || 'bracelets');
      paintHelp();
      $$('[data-files]', slot).forEach(watchFiles);
    }
    /* "I need help with measurements" lifts the requirement; unticking puts it back */
    function paintHelp() { form.classList.toggle('is-help', help.checked); $$('[data-measure-input]', form).forEach(function (el) { el.required = !help.checked; if (help.checked) { el.setAttribute('aria-invalid', 'false'); var er = $('#' + el.id + '-err', form); if (er) er.textContent = ''; } }); }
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
    /* the date is optional; "No specific deadline" switches it off and clears it */
    nodate.addEventListener('change', function () { date.disabled = nodate.checked; if (nodate.checked) { date.value = ''; date.setAttribute('aria-invalid', 'false'); $('#c-date-err', form).textContent = ''; } });
    var country = $('#c-country', form), city = $('#c-city', form), note = $('#c-country-note', form);
    var cityBox = combo(city, function () { var l = CITIES[country.value] ? CITIES[country.value].split('|') : []; return { pinned: [], rest: l, all: l }; }, false);
    combo(country, function () { return { pinned: PINNED, rest: COUNTRIES, all: PINNED.concat(COUNTRIES) }; }, true, function (v, was) {
      note.hidden = !v || PINNED.indexOf(v) >= 0;
      city.placeholder = CITIES[v] ? 'Start typing your city' : 'Enter your city';
      if (was && v !== was) { city.value = ''; cityBox.reset(); }
    });
    if (refs) watchFiles(refs);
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
      if (!SHOP) { thanks(); return; }
      /* every filled field goes into the store's contact email under its own label */
      $$('input, select, textarea', form).forEach(function (el) {
        if (el.type === 'hidden' || el.type === 'file') return;
        if (el.id === 'c-email') { el.name = 'contact[email]'; return; }
        if (el.id === 'c-name') { el.name = 'contact[name]'; return; }
        if (el.id === 'c-design') { el.name = 'contact[body]'; return; }
        var lab = el.id && $('label[for="' + el.id + '"]', form), text = lab ? lab.textContent : (el.closest('label') || {}).textContent;
        text = String(text || el.id).replace(/[*]/g, '').replace(/\s+/g, ' ').trim();
        if (el.type === 'checkbox') { if (el.checked) { el.name = 'contact[' + text + ']'; el.value = 'Yes'; } else el.removeAttribute('name'); return; }
        if (el.tagName === 'SELECT' && el.selectedIndex > 0) { el.name = 'contact[' + text + ']'; return; }
        if (el.value && !el.disabled) el.name = 'contact[' + text + ']'; else el.removeAttribute('name');
      });
      var btn = $('[type=submit]', form); if (btn) btn.disabled = true;
      HTMLFormElement.prototype.submit.call(form);
    });
  }

  /* ---------- Custom Band for Apple Watch: its own form, sent with the photos to the requests server (bp-requests) ---------- */
  /* models and case sizes as Apple lists them: support.apple.com/en-us/108056 (checked December 2026) */
  var WATCHES = [
    ['Apple Watch Series 12', [42, 46]], ['Apple Watch Ultra 4', [49]], ['Apple Watch Series 11', [42, 46]], ['Apple Watch SE 3', [40, 44]],
    ['Apple Watch Ultra 3', [49]], ['Apple Watch Series 10', [42, 46]], ['Apple Watch Ultra 2', [49]], ['Apple Watch Series 9', [41, 45]],
    ['Apple Watch Ultra', [49]], ['Apple Watch Series 8', [41, 45]], ['Apple Watch SE 2', [40, 44]], ['Apple Watch Series 7', [41, 45]],
    ['Apple Watch Series 6', [40, 44]], ['Apple Watch SE', [40, 44]], ['Apple Watch Series 5', [40, 44]], ['Apple Watch Series 4', [40, 44]],
    ['Apple Watch Series 3', [38, 42]], ['Apple Watch Series 2', [38, 42]], ['Apple Watch Series 1', [38, 42]], ['Apple Watch (1st generation)', [38, 42]]
  ];
  var API = window.BP_API !== undefined ? window.BP_API : (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://' + location.hostname + ':8002' : '');
  var MB = 1024 * 1024, PHOTO_MAX = 25 * MB, SEND_MAX = 55 * MB;

  /* :disabled also sees a control switched off by its fieldset (the hidden clasp branch); .disabled does not */
  function off(el) { return el.matches(':disabled'); }
  function liveErr(form, name) {
    return $$('[data-err="' + name + '"]', form).filter(function (el) { var fs = el.closest('fieldset[disabled]'); return !fs; })[0] || null;
  }
  function showErr(form, name, msg, el) {
    var err = liveErr(form, name);
    if (err) {
      if (!err.id) err.id = 'err-' + name + '-' + Math.random().toString(36).slice(2, 7);
      err.textContent = msg || '';
    }
    $$('[name="' + name + '"]', form).forEach(function (x) {
      if (off(x)) return;
      x.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg && err) x.setAttribute('aria-describedby', err.id); else x.removeAttribute('aria-describedby');
    });
    return err;
  }
  /* a radio group is brought into view from its legend, so the photos and the message under them are both seen */
  function reveal(el) {
    var target = el.type === 'radio' ? el.closest('fieldset') : el;
    el.focus({ preventScroll: true });
    target.scrollIntoView({ block: el.type === 'radio' ? 'start' : 'center', behavior: reduce ? 'auto' : 'smooth' });
  }
  function clearErrs(form) { $$('[data-err]', form).forEach(function (e) { e.textContent = ''; }); $$('[aria-invalid]', form).forEach(function (x) { x.setAttribute('aria-invalid', 'false'); }); }
  function message(el) {
    if (el.validity.valueMissing) return el.type === 'radio' ? 'Please choose one of the options.' : el.type === 'file' ? 'Please upload this photo.' : 'Please fill in this field.';
    if (el.validity.typeMismatch && el.type === 'email') return 'Please enter a valid email address.';
    if (el.validity.patternMismatch && el.name === 'band_length_cm') return 'Please enter the length in centimetres, for example 16.5.';
    return el.validationMessage;
  }
  /* checks every enabled control once per name; returns the first one that failed. A radio group is answered only by
     an enabled choice: a Gold left checked in the hidden slider branch must not count for the magnetic style */
  function checkForm(form) {
    var seen = {}, first = null;
    clearErrs(form);
    $$('input, select, textarea', form).forEach(function (el) {
      if (!el.name || off(el) || el.type === 'hidden' || seen[el.name] || el.closest('.hp')) return;
      seen[el.name] = true;
      var bad = el.type === 'radio' ?
        ($$('input[name="' + el.name + '"]', form).some(function (r) { return r.required && !off(r); }) && !$('input[name="' + el.name + '"]:checked:not(:disabled)', form) ? 'Please choose one of the options.' : '') :
        (el.checkValidity() ? '' : message(el));
      if (bad) { showErr(form, el.name, bad); if (!first) first = el; }
    });
    return first;
  }
  function watchBandFile(input) {
    input.addEventListener('change', function () {
      var out = input.parentNode.querySelector('.drop__files'), files = Array.prototype.slice.call(input.files || []);
      var max = Number(input.getAttribute('data-max') || 1);
      var err = files.length > max ? 'Please choose up to ' + max + ' files.' :
        files.some(function (f) { return f.size > PHOTO_MAX; }) ? 'Each photo must be up to 25 MB.' :
        files.some(function (f) { return f.type && !/^image\//.test(f.type); }) ? 'Please choose a photo (JPG, PNG or HEIC).' : '';
      out.textContent = err ? '' : files.map(function (f) { return f.name; }).join(', ');
      input.setCustomValidity(err);
      showErr(input.form, input.name, err);
    });
  }
  function send(url, form, btn, label) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open('POST', url);
      x.responseType = 'json';
      x.upload.addEventListener('progress', function (e) { if (e.lengthComputable && e.total > 200000) btn.textContent = 'Sending… ' + Math.round(e.loaded / e.total * 100) + '%'; });
      x.onload = function () { resolve({ status: x.status, body: x.response || {} }); };
      x.onerror = x.ontimeout = function () { reject(new Error('network')); };
      x.timeout = 600000;
      x.send(new FormData(form));
      btn.disabled = true; btn.textContent = label;
    });
  }
  function bandThanks(card, title, text, ref) {
    card.innerHTML = '<div class="thanks" tabindex="-1"><p class="caps">Request received</p><h2>' + title + '</h2><p>' + text + '</p>' +
      (ref ? '<p class="thanks__ref">Your request number: <b>' + esc(ref) + '</b></p>' : '') +
      '<p class="thanks__sign">Beads Poetry Boutique</p><a class="btn" href="index.html">Return to the Main Hall' + SVG.arrowR + '</a>' +
      (API ? '' : '<p class="form__req" style="margin-top:22px">Prototype preview: this form is not connected yet, nothing was sent.</p>') + '</div>';
    $('.thanks', card).focus();
    card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  function submitTo(path, form, alertBox, onOk) {
    var btn = $('[type=submit]', form), label = btn.innerHTML;
    alertBox.hidden = true;
    var first = checkForm(form);
    var total = $$('input[type=file]', form).filter(function (f) { return !off(f); }).reduce(function (s, f) {
      return s + Array.prototype.reduce.call(f.files || [], function (t, x) { return t + x.size; }, 0);
    }, 0);
    if (!first && total > SEND_MAX) { alertBox.textContent = 'The photos are too large to send together (over 55 MB). Please choose smaller copies.'; alertBox.hidden = false; first = alertBox; }
    if (first) { if (first === alertBox) { alertBox.scrollIntoView({ block: 'center' }); } else reveal(first); return; }
    if (!API) { onOk(''); return; }
    send(API + path, form, btn, 'Sending…').then(function (r) {
      if (r.status === 200 && r.body.ok) { onOk(r.body.reference); return; }
      btn.disabled = false; btn.innerHTML = label;
      var errs = r.body.errors || {}, names = Object.keys(errs);
      names.forEach(function (n) { showErr(form, n, errs[n]); });
      var bad = names.map(function (n) { return $$('[name="' + n + '"]', form).filter(function (x) { return !off(x); })[0]; }).filter(Boolean)[0];
      if (bad) { reveal(bad); return; }
      alertBox.textContent = r.body.error || (names.length ? 'Please check the highlighted fields.' : 'Something went wrong. Please try again, or write to beadspoetry@gmail.com.');
      alertBox.hidden = false; alertBox.scrollIntoView({ block: 'center' });
    }).catch(function () {
      btn.disabled = false; btn.innerHTML = label;
      alertBox.textContent = 'We could not send your request. Please check your connection and try again, or write to beadspoetry@gmail.com.';
      alertBox.hidden = false; alertBox.scrollIntoView({ block: 'center' });
    });
  }

  function renderBand() {
    var card = $('[data-band]'), form = $('[data-band-form]'), helpForm = $('[data-help-form]');
    if (!card || !form) return;
    $$('.form-card').forEach(function (c) { if (c !== card) c.hidden = true; });
    card.hidden = false;
    var h1 = $('#co-title'); if (h1) h1.textContent = 'Custom Band for Apple Watch';
    document.title = 'Custom Band for Apple Watch — Custom Orders | Beads Poetry Boutique';

    var handle = q('p'), piece = handle && products[handle];
    var design = piece ? plain(piece.t) : (q('design') || '');
    var pick = $('[data-band-design]', form), designs = byHall['watch-bands'].map(function (h) { return plain(products[h].t); });
    if (design && designs.indexOf(design) < 0) designs.unshift(design);
    pick.insertAdjacentHTML('beforeend', designs.map(function (d) { return '<option' + (d === design ? ' selected' : '') + '>' + esc(d) + '</option>'; }).join(''));
    /* no bands in the Watch Bands hall yet: the field stays hidden and sends nothing */
    pick.closest('.field').hidden = pick.disabled = !designs.length;
    $('[data-band-source]', form).value = piece ? handle : '';
    $('[data-help-design]', helpForm).value = design;
    $('[data-help-source]', helpForm).value = piece ? handle : '';

    var model = $('[data-band-model]', form), size = $('[data-band-case]', form);
    model.insertAdjacentHTML('beforeend', WATCHES.map(function (w) { return '<option>' + esc(w[0]) + '</option>'; }).join(''));
    model.addEventListener('change', function () {
      var w = WATCHES.filter(function (x) { return x[0] === model.value; })[0], keep = size.value;
      size.innerHTML = w ? (w[1].length > 1 ? '<option value="">Select case size</option>' : '') + w[1].map(function (mm) { return '<option' + (keep === mm + ' mm' ? ' selected' : '') + '>' + mm + ' mm</option>'; }).join('') : '<option value="">Select your model first</option>';
      size.disabled = !w;
      if (size.value) showErr(form, 'case_size', '');
    });

    function paint() {
      var clasp = ($('input[name="clasp_type"]:checked', form) || {}).value || '';
      var fit = ($('input[name="fit_method"]:checked', form) || {}).value || '';
      $$('[data-branch]', form).forEach(function (b) { var on = b.getAttribute('data-branch') === clasp; b.hidden = !on; b.disabled = !on; });
      $$('[data-sub]', form).forEach(function (b) { var on = clasp === 'magnetic' && b.getAttribute('data-sub') === fit; b.hidden = !on; b.disabled = !on; });
    }
    form.addEventListener('change', function (e) {
      if (e.target.name === 'clasp_type' || e.target.name === 'fit_method') paint();
      if (e.target.type === 'radio' || e.target.tagName === 'SELECT') showErr(form, e.target.name, '');
    });
    form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true' && e.target.checkValidity()) showErr(form, e.target.name, ''); });
    paint();
    $$('[data-band-file]', form).forEach(watchBandFile);
    var date = $('#b-date', form), tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    date.min = tomorrow.toISOString().slice(0, 10);

    var country = $('#b-country', form), city = $('#b-city', form), note = $('#b-country-note', form);
    var cityBox = combo(city, function () { var l = CITIES[country.value] ? CITIES[country.value].split('|') : []; return { pinned: [], rest: l, all: l }; }, false);
    combo(country, function () { return { pinned: PINNED, rest: COUNTRIES, all: PINNED.concat(COUNTRIES) }; }, true, function (v, was) {
      note.hidden = !v || PINNED.indexOf(v) >= 0;
      city.placeholder = CITIES[v] ? 'Start typing your city' : 'Enter your city';
      if (was && v !== was) { city.value = ''; cityBox.reset(); }
    });

    function toHelp(on) {
      form.hidden = on; helpForm.hidden = !on;
      var email = $('#b-email', form).value;
      if (on && email && !$('#h-email', helpForm).value) $('#h-email', helpForm).value = email;
      card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      (on ? $('#h-email', helpForm) : $('[data-band-help-open]', form)).focus({ preventScroll: true });
    }
    $('[data-band-help-open]', form).addEventListener('click', function () { toHelp(true); });
    $('[data-band-help-close]', helpForm).addEventListener('click', function () { toHelp(false); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      submitTo('/api/band-request/', form, $('[data-band-alert]', form), function (ref) {
        bandThanks(card, 'Thank you for your request.', 'Your custom order inquiry has been received. We will review your vision and contact you by email to discuss the details.', ref);
      });
    });
    helpForm.addEventListener('submit', function (e) {
      e.preventDefault();
      submitTo('/api/help-request/', helpForm, $('[data-help-alert]', helpForm), function (ref) {
        bandThanks(card, 'Thank you for your message.', 'We will contact you by email to help with the measurements.', ref);
      });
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
    shipping: ['Client Services', 'Shipping & Returns', 'We ship to Canada, the United States, Australia and New Zealand. For other countries, please contact us before ordering. Standard pieces can be returned within 14 days of delivery; custom and personalized orders are final sale.'],
    care: ['Client Services', 'Jewelry Care Guide', 'Handmade beadwork is delicate. Keep it dry, store it flat, and put it on after perfume and lotion.'],
    faq: ['Client Services', 'Frequently Asked Questions', 'Answers to frequent questions will be added here.'],
    search: ['The Gallery', 'Search', 'Search will work through the Shopify store.'],
    account: ['Client Services', 'My Account', 'Sign-in and order history will work through the Shopify store.'],
    bag: ['Client Services', 'Shopping Bag', 'The bag and checkout will work through the Shopify store.'],
    privacy: ['Legal', 'Privacy Policy', 'The store’s privacy policy will be shown here.'],
    returns: ['Legal', 'Returns & Repairs', 'The store’s returns and repairs policy will be shown here.'],
    terms: ['Legal', 'Terms of Service', 'The store’s terms of service will be shown here.',
      '<section class="info__sec" id="ip"><h2>Intellectual Property &amp; Copyright</h2>' +
      '<p>&copy; 2026 Beads Poetry Boutique. All rights reserved.</p>' +
      '<p>Unauthorized use or reproduction of protected website content, design elements, logos, and images is prohibited.</p>' +
      '<p>The full text of this section comes from the Terms of Service in the Shopify store.</p></section>']
  };
  /* ---------- About the Artist: Aida's approved text (07.12.2026); the portrait comes later ---------- */
  var ABOUT = [
    ['Every Bead Tells a Story', [
      'Beads Poetry Boutique was founded by Aida Dunganova, a jewelry artist based in Canada, with roots in Kyrgyzstan and a passion for transforming the smallest details into meaningful works of art.',
      'Inspired by the harmony of colors, the rhythm of patterns, cultural heritage and the quiet elegance of contemporary design, Aida creates jewelry that brings together precision, imagination and individuality.',
      'For her, a bead is more than a material. It is a single element of a much greater composition. Just as words become poetry, individual beads come together to create something expressive, personal and timeless.',
      'Every piece begins with an idea. Through patience, craftsmanship and countless carefully placed beads, that idea gradually takes shape.']],
    ['The Art of Wearing Art', [
      'Beads Poetry Boutique was created around a simple philosophy: jewelry should be more than an accessory. It should be a reflection of individuality, a form of self-expression and a piece of art that becomes part of everyday life.',
      'Each creation is individually handcrafted using carefully selected materials, combining traditional beadwork techniques with a contemporary aesthetic.',
      'The collections explore different textures, geometric forms, colors and artistic influences while remaining connected through a shared appreciation for detail and craftsmanship.']],
    ['A Gallery of Wearable Art', [
      'Rather than presenting jewelry in a conventional online store, Beads Poetry Boutique invites visitors into a gallery.',
      'Each hall represents a different form of jewelry. Each collection tells its own story. Each piece is presented as an individual work of art, waiting to become part of someone else’s story.',
      'Beyond creating jewelry, Aida also shares her knowledge and techniques through Beads Poetry Studio, inspiring a growing international community of beadwork enthusiasts and artists.',
      'Beads Poetry Boutique is the artistic expression of that journey — a space where craftsmanship, creativity and individuality meet.']]
  ];
  function aboutPage() {
    return '<header class="head head--center"><p class="caps">About the Artist</p><h1>Aida Dunganova</h1><p class="head__lead">Founder &amp; Jewelry Artist</p></header><span class="rule" aria-hidden="true"></span>' +
      '<div class="about"><figure class="about__portrait"><span class="frame"><span class="frame__mat"><span class="frame__win" style="--pos: 50% 30%"><img src="' + asset('img/about/aida-dunganova.jpg') + '" width="851" height="1280" alt="Aida Dunganova, founder and jewelry artist of Beads Poetry Boutique"></span></span></span>' +
      '<figcaption class="tag"><span class="tag__no">The Artist</span><span class="tag__title">Aida Dunganova</span><span class="tag__price tag__price--caps">Founder &amp; Jewelry Artist</span></figcaption></figure>' +
      '<div class="about__text">' + ABOUT.map(function (s) { return '<h2>' + s[0] + '</h2>' + s[1].map(function (t) { return '<p>' + t + '</p>'; }).join(''); }).join('') +
      '<div class="about__close"><p class="about__motto">Created by Hand. Worn with Meaning.</p><p class="about__place">Designed and handcrafted in Canada.</p>' +
      '<p class="about__sign"><span>Aida Dunganova</span>Founder &amp; Jewelry Artist<br>Beads Poetry Boutique</p></div></div></div>' +
      '<div class="info"><a class="btn" href="gallery.html">Visit the Gallery' + SVG.arrowR + '</a></div>';
  }

  /* ---------- FAQ: Aida's approved text (07.12.2026), one answer open at a time ---------- */
  function lnk(href, text) { return '<a href="' + href + '">' + text + '</a>'; }
  var FAQ = [
    ['Is your jewelry handmade?', ['Yes. Every piece is individually handcrafted by Aida Dunganova, the founder and jewelry artist behind Beads Poetry Boutique. Each creation reflects careful attention to detail, craftsmanship, and individuality.']],
    ['What materials do you use?', ['Our jewelry is primarily crafted using premium Japanese Miyuki and Toho glass beads, selected crystals, and carefully chosen jewelry findings. Specific materials and finishes are listed on each product page.']],
    ['Are your pieces ready to ship or made to order?', ['Most of our jewelry is Made to Order and individually handcrafted after your order is placed.', 'Ready-to-ship pieces are marked as In Stock, with the available quantity displayed on the product page.']],
    ['How long does it take to create my jewelry?', ['Each made-to-order piece has an estimated Production Time specified on its product page. Please allow the indicated time for your jewelry to be handcrafted.', 'Production time does not include shipping. More intricate designs and custom orders may require additional time.']],
    ['How do I place an order?', ['Explore our gallery, select your preferred piece, choose the available options, and proceed to checkout.', 'For personalized designs, please visit our ' + lnk('custom.html', 'Custom Orders') + ' page.']],
    ['Do you accept custom orders?', ['Yes. We offer individually handcrafted jewelry tailored to your preferences, measurements, and personal style.', 'Please complete our ' + lnk('custom.html', 'Custom Order Form') + ' to submit your request. We will contact you to discuss the design, pricing, and estimated production time.', 'Please note that all custom and personalized orders are final sale, non-refundable, and non-exchangeable, except where required by applicable law.', 'Changes to a custom order can be requested only within the first 5 business days after you receive our confirmation that your order has been accepted.']],
    ['Can I customize an existing design?', ['Yes. Depending on the design, colors, dimensions, materials, and other details may be customized.', 'Please submit a ' + lnk('custom.html', 'custom order request') + ' to discuss the available options.', 'Customized pieces are considered custom orders and are subject to our custom order policy.']],
    ['How do I choose the correct size?', ['Please refer to our ' + lnk('measure.html', 'Measurement Guides') + ' for detailed instructions on measuring rings, bracelets, necklaces, and bands for Apple Watch.', 'Accurate measurements are especially important for individually crafted pieces.']],
    ['What if I need help with measurements?', ['We are happy to assist you. Please ' + lnk('info.html?p=contact', 'contact us') + ' or select <em>I need help with measurements</em> when completing your ' + lnk('custom.html', 'custom order request') + '.']],
    ['Can I order a custom band for my Apple Watch?', ['Yes. Each custom band is individually handcrafted according to your watch model, connector size, and personal measurements.', 'Please follow our dedicated ' + lnk('measure.html', 'Measurement Guide') + ' to ensure the best possible fit.', 'Custom watch bands are non-refundable and non-exchangeable, except where required by applicable law.']],
    ['Can my custom watch band be resized?', ['If a length adjustment is required and technically possible, the adjustment itself is complimentary.', 'The customer is responsible for return shipping, reshipping, and any applicable customs duties, taxes, or additional fees.', 'Please ' + lnk('info.html?p=contact', 'contact us') + ' before sending your piece back.']],
    ['Can I request delivery by a specific date?', ['Yes. You may indicate your preferred delivery date when submitting a ' + lnk('custom.html', 'custom order request') + '.', 'We will review your request and confirm whether the desired timeframe is achievable. Requested delivery dates are not guaranteed unless specifically confirmed.']],
    ['Do you ship internationally?', ['We currently ship to:', '<ul><li>Canada</li><li>United States</li><li>Australia</li><li>New Zealand</li></ul>', 'For all other destinations, please ' + lnk('info.html?p=contact', 'contact us') + ' before placing an order, as shipping availability, rates, and conditions may vary.']],
    ['How much does shipping cost?', ['Shipping costs depend on your destination and selected shipping method.', 'Available shipping rates are displayed at checkout or confirmed individually for custom orders.']],
    ['How long does shipping take?', ['Delivery times depend on your destination, selected shipping method, and carrier.', 'Estimated delivery times are available on our ' + lnk('info.html?p=shipping', 'Shipping &amp; Returns') + ' page.', 'Please remember that production time and shipping time are separate.']],
    ['Are customs duties and import taxes included?', ['International orders may be subject to customs duties, import taxes, brokerage fees, or other local charges.', 'Unless otherwise stated at checkout, these charges are the responsibility of the customer.']],
    ['Can I return or exchange my jewelry?', ['Ready-made jewelry and standard catalog pieces, including standard made-to-order designs without individual customization, are eligible for return within 14 days of delivery.', 'Items must be unworn, undamaged, and returned in their original condition and packaging.', 'Custom and personalized orders are final sale and are not eligible for returns, refunds, or exchanges, except where required by applicable law.', 'Please refer to our ' + lnk('info.html?p=shipping', 'Shipping &amp; Returns') + ' policy for full details.']],
    ['What if my jewelry needs repair?', ['Please ' + lnk('info.html?p=contact', 'contact us') + ' with your order details, a description of the issue, and photographs of the piece.', 'We will review your request and advise you on available repair options and any associated costs.']],
    ['How should I care for my jewelry?', ['Avoid prolonged exposure to water, perfumes, cosmetics, chemicals, excessive moisture, and friction.', 'Store your jewelry separately in a clean, dry place.', 'For detailed recommendations, please visit our ' + lnk('info.html?p=care', 'Jewelry Care Guide') + '.']],
    ['What currency are your prices displayed in?', ['Our store’s default currency is Canadian dollars (CAD). Other currencies may be available depending on your location and selected currency settings.']],
    ['How can I contact you?', ['You can reach us through our ' + lnk('info.html?p=contact', 'Contact') + ' page, website chat, email, or official social media accounts.',
      '<ul class="faq__contacts"><li>Email: ' + lnk('mailto:beadspoetry@gmail.com', 'beadspoetry@gmail.com') + '</li><li>Instagram: ' + lnk('https://www.instagram.com/beadspoetry.boutique/', '@beadspoetry.boutique') + '</li><li>Facebook: ' + lnk('https://facebook.com/share/1GSt6oNZWy', 'Beads Poetry Boutique') + '</li></ul>']]
  ];
  function faqPage() {
    return '<header class="head head--center"><p class="caps">Client Services</p><h1>Frequently Asked Questions</h1><p class="head__lead">Everything you need to know about our jewelry, custom orders, and services.</p></header><span class="rule" aria-hidden="true"></span>' +
      '<div class="faq">' + FAQ.map(function (f, i) {
        return '<details class="faq__item" name="faq"><summary><span class="faq__no">' + pad(i + 1) + '</span><span class="faq__q">' + f[0] + '</span><span class="faq__mark" aria-hidden="true"></span></summary>' +
          '<div class="faq__a">' + f[1].map(function (t) { return t.charAt(0) === '<' ? t : '<p>' + t + '</p>'; }).join('') + '</div></details>';
      }).join('') + '</div>' +
      '<div class="info faq__end"><h2>Still have a question?</h2><p>We are always happy to assist you.</p><a class="btn" href="info.html?p=contact">Contact Us' + SVG.arrowR + '</a></div>';
  }

  function renderInfo() {
    var key = INFO[q('p')] ? q('p') : 'about';
    var v = INFO[key];
    if (!SHOP) document.title = v[1] + ' | Beads Poetry Boutique';
    /* text Aida writes in Online Store > Pages replaces the built-in text (About, FAQ, the Contact intro); empty keeps ours */
    var own = SHOP && /^(about|faq|contact)$/.test(key) ? String(window.BP_TEXT || '').trim() : '';
    if (own) {
      var heads = { about: ['About the Artist', 'Aida Dunganova'], faq: ['Client Services', 'Frequently Asked Questions'], contact: ['Client Services', 'Contact'] }[key];
      $('[data-info]').innerHTML = '<header class="head head--center"><p class="caps">' + heads[0] + '</p><h1>' + heads[1] + '</h1></header><span class="rule" aria-hidden="true"></span>' +
        '<div class="rte page-rte">' + own + '</div>' + (key === 'contact' ? '' : '<div class="info"><a class="btn" href="gallery.html">Visit the Gallery' + SVG.arrowR + '</a></div>');
    } else
    $('[data-info]').innerHTML = key === 'about' ? aboutPage() : key === 'faq' ? faqPage() : '<header class="head head--center"><p class="caps">' + esc(v[0]) + '</p><h1>' + esc(v[1]) + '</h1></header><span class="rule" aria-hidden="true"></span>' +
      '<div class="info"><p>' + esc(v[2]) + '</p>' + (v[3] || '') + (key === 'contact' ? '' : '<a class="btn" href="gallery.html">Visit the Gallery' + SVG.arrowR + '</a>') + '</div>' +
      (key === 'bag' ? '<div data-wish></div>' : '');
    /* Contact: the form under the text (in the store it is Shopify's contact form; here it only says thank you) */
    var contact = $('[data-contact]');
    if (contact) {
      contact.hidden = key !== 'contact';
      var cf = $('[data-contact-form]', contact);
      if (key === 'contact' && cf) {
        if ($('[data-posted]', cf)) setTimeout(function () { toast('Thank you. We will reply within 1–2 business days.'); }, 300);
        if (!SHOP) cf.addEventListener('submit', function (e) { e.preventDefault(); cf.reset(); toast('Thank you. We will reply within 1–2 business days.'); });
      }
    }
    /* the page is written by script, so a link to a section (#ip) is followed once it exists */
    var target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (target) requestAnimationFrame(function () { target.scrollIntoView(); });
    var nav = $('.nav [data-nav="' + key + '"]');
    if (nav) nav.setAttribute('aria-current', 'page');
  }

  /* ---------- the wishlist (hearts on product pages) is shown in the Shopping Bag; it lives in this browser only ---------- */
  function renderWish() {
    var slot = $('[data-wish]');
    if (!slot) return;
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem('bp-wish') || '[]'); } catch (e) { /* storage blocked */ }
    saved = saved.filter(function (h) { return products[h]; });
    if (!saved.length) return;
    slot.innerHTML = '<section class="band wish-band" aria-labelledby="wish-title"><div class="band__head"><h2 id="wish-title">Your Favorites</h2></div>' +
      rail(saved.map(function (h) { return exhibit(h, { sizes: '(max-width: 760px) 280px, 220px' }); }).join(''), 'Your Favorites', saved.length) + '</section>';
    setupRail($('.gallery-wall', slot));
  }

  /* ---------- the footer newsletter: shows a thank-you only ---------- */
  function setupNews() {
    $$('[data-news]').forEach(function (f) {
      if ($('[data-posted]', f)) setTimeout(function () { toast('Thank you. You will be the first to discover new arts.'); }, 300);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = $('input', f);
        if (!input.checkValidity()) { input.setAttribute('aria-invalid', 'true'); input.focus(); toast('Please enter a valid email address'); return; }
        input.setAttribute('aria-invalid', 'false');
        if (SHOP) { HTMLFormElement.prototype.submit.call(f); return; }
        f.reset();
        toast('Thank you. You will be the first to discover new arts.');
      });
    });
  }

  /* ---------- Shopify: prototype links (exhibit.html?p=...) become store URLs, now and whenever new ones appear ---------- */
  function shopHref(h) {
    var m = /^([a-z]+)\.html(?:\?([^#]*))?(#.*)?$/.exec(h || '');
    if (!m) return h;
    var R = SHOP.routes, qs = new URLSearchParams(m[2] || ''), hash = m[3] || '', p = qs.get('p');
    if (m[1] === 'index') return R.home + hash;
    if (m[1] === 'exhibit') { qs.delete('p'); return R.product.replace('HANDLE', encodeURIComponent(p || '')) + (String(qs) ? '?' + qs : '') + hash; }
    if (m[1] === 'info') return (R.info[p] || R.home) + hash;
    return (R[m[1]] || R.home) + (m[2] ? '?' + m[2] : '') + hash;
  }
  function shopLinks(page) {
    function fix(root) { $$('a[href]', root).forEach(function (a) { var h = a.getAttribute('href'), n = shopHref(h); if (n !== h) a.setAttribute('href', n); }); }
    fix(document);
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === 'attributes') { var h = m.target.getAttribute('href'), n = shopHref(h); if (n !== h) m.target.setAttribute('href', n); }
        else m.addedNodes.forEach(function (el) { if (el.nodeType === 1) { if (el.matches('a[href]')) fix(el.parentNode); else fix(el); } });
      });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
    var key = { 'main-hall': 'main-hall', gallery: 'gallery', hall: q('c') ? 'collections' : 'gallery', exhibit: 'gallery', collections: 'collections', custom: 'custom', measure: 'measure', info: q('p') }[page];
    var nav = key && $('.nav [data-nav="' + key + '"]');
    if (nav) nav.setAttribute('aria-current', 'page');
  }

  /* ---------- boot ---------- */
  $$('[data-shell]').forEach(shell);
  var page = document.body.getAttribute('data-page') || window.BP_PAGE || '';
  var cur = null;
  if (page === 'main-hall') { cur = 'main'; renderMainHall(); setupMapDialog('main'); }
  else if (page === 'gallery') { renderGallery(); setupMapDialog(null); }
  else if (page === 'hall') { renderHall(); var hh = hallOf(q('h')); cur = collOf(q('c')) ? null : (hh || HALLS[0]).slug; }
  else if (page === 'collections') renderCollections();
  else if (page === 'exhibit') { renderExhibit(); cur = (products[q('p')] || products[byHall.bracelets[0] || Object.keys(products)[0]]).hall; }
  else if (page === 'custom') renderCustom();
  else if (page === 'measure') renderMeasure();
  else if (page === 'info') renderInfo();
  renderWish();
  /* photographs that are still on their way wait invisible and fade in, so a mat is never seen popping */
  $$('.frame__win img').forEach(function (img) {
    if (img.complete || reduce) return;
    img.classList.add('is-wait');
    function show() { img.classList.remove('is-wait'); }
    img.addEventListener('load', show, { once: true });
    img.addEventListener('error', show, { once: true });
  });
  setupMenu(cur);
  setupFavorites();
  if (SHOP) shopLinks(page);
  /* the footer's Intellectual Property link (#ip) on Shopify's Terms page: that text has no anchors, so find its heading */
  if (SHOP && location.hash === '#ip' && !document.getElementById('ip')) {
    var ipHead = $$('.shopify-policy__body h1, .shopify-policy__body h2, .shopify-policy__body h3, .shopify-policy__body h4, .shopify-policy__body strong, .shopify-policy__body b')
      .filter(function (el) { return /intellectual property/i.test(el.textContent) && el.textContent.length < 120; })[0];
    if (ipHead) {
      ipHead.style.scrollMarginTop = (($('.site-header') || {}).offsetHeight || 0) + 16 + 'px';
      requestAnimationFrame(function () { ipHead.scrollIntoView(); });
    }
  }
  setupPhotos();
  setupNews();
  paintCart();
})();
