/* Trip log page: pictures by day (a two-column grid, inline in the text, dots on the day's map and on
   the elevation profile, a lightbox), weather history per day from the Open-Meteo archive, and
   upload into the site's kitshn Active Site (/_kitshn/*). Builds on map.js (window.gr52Map, the trek:gpx and trek:scope events). Config in
   window.LOG (user, days with dates and time anchors, per-picture overrides) and window.TREK.
   A picture without coordinates is placed on the route by its time, between the day's anchors. */
(function () {
  'use strict';
  var LOG = window.LOG || {}, TREK = window.TREK || {}, USER = LOG.user || 'me', BASE = '/log/' + USER + '/photos/', ORIG = '/log/' + USER + '/orig/';
  var T = {
    en: { none: 'No pictures for this day yet.', onMap: 'Show on map', est: 'place estimated from the time', night: 'night spot', high: 'high point', rain: 'rain', gusts: 'gusts', sun: 'sun',
      source: 'ERA5 reanalysis via Open-Meteo', hourly: 'hour by hour at the high point: temperature, bars rain mm', uploading: 'Uploading', done: 'done', failed: 'failed', retry: 'again…', skipped: 'already here', taken: 'taken', photo: 'picture', photos: 'pictures', layer: 'Pictures', zoomIn: 'zoom in for the pictures', download: 'Download',
      readFailed: 'Journal data unavailable. Reload to edit.', conflict: 'This text changed. Copy your draft, then reopen the editor.',
      edit: 'Edit', save: 'Save', cancel: 'Cancel', emptyConfirm: 'Save an empty text?', signIn: 'Sign in to edit', signOut: 'Sign out', noEdit: 'no editing rights', cast: 'Cast to TV', siteRepo: 'This site on GitHub', templateRepo: 'Built from trek-site-template', comments: 'Comments', casting: 'Casting · stop', castHow: 'Open {url} in the TV’s browser, or mirror this screen from your phone or computer.', saved: 'saved', saveFail: 'could not save', editHint: 'A blank line ends a paragraph. Pictures on one line sit side by side; a picture on a line of its own gets a row of its own. [[map:Name|label]] links the map, [[gmaps:Place|label]] opens Google Maps.', noSite: 'this copy of the site takes no uploads or edits', preparing: 'preparing', cannotRead: 'this browser cannot read the file', tooLarge: 'too large',
      inGmaps: 'Open in Google Maps', openUrl: 'Open the site', addPic: 'Add a picture…', pickHint: 'Tap a picture to put it at the cursor; the outlined ones are already in the text.', addLog: 'Add to the log', removeLog: 'Remove from the log', hide: 'Hide picture', unhide: 'Show picture', cover: 'Use as the cover', uncover: 'Remove from the cover', captionEdit: 'Edit caption', setPlace: 'Set the place on the map', movePlace: 'Move the place on the map', placeHint: 'Tap the map where this picture was taken', captionPrompt: 'Caption (leave empty for none)', hidden: 'hidden', noText: 'This day has no text yet; the picture goes into a new paragraph.',
      codes: { 0: 'clear', 1: 'mostly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'freezing fog', 51: 'light drizzle', 53: 'drizzle', 55: 'heavy drizzle', 56: 'freezing drizzle', 57: 'freezing drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain', 66: 'freezing rain', 67: 'freezing rain', 71: 'light snow', 73: 'snow', 75: 'heavy snow', 77: 'snow grains', 80: 'showers', 81: 'showers', 82: 'heavy showers', 85: 'snow showers', 86: 'snow showers', 95: 'thunderstorm', 96: 'thunderstorm with hail', 99: 'thunderstorm with hail' } },
    he: { none: 'עדיין אין תמונות ליום הזה.', onMap: 'הצג במפה', est: 'המיקום משוער לפי השעה', night: 'לינה', high: 'נקודה גבוהה', rain: 'גשם', gusts: 'משבים', sun: 'שמש',
      source: 'ריאנליזה ERA5 דרך Open-Meteo', hourly: 'שעה אחר שעה בנקודה הגבוהה: טמפרטורה, עמודות גשם מ"מ', uploading: 'מעלה', done: 'הועלה', failed: 'נכשל', retry: 'מנסה שוב…', skipped: 'כבר כאן', taken: 'צולם', photo: 'תמונה', photos: 'תמונות', layer: 'תמונות', zoomIn: 'התקרבו כדי לראות את התמונות', download: 'הורדה',
      readFailed: 'נתוני היומן לא זמינים. טענו מחדש כדי לערוך.', conflict: 'הטקסט השתנה. העתיקו את הטיוטה ופתחו שוב את העורך.',
      edit: 'עריכה', save: 'שמירה', cancel: 'ביטול', emptyConfirm: 'לשמור טקסט ריק?', signIn: 'כניסה לעריכה', signOut: 'יציאה', noEdit: 'בלי הרשאת עריכה', cast: 'שידור לטלוויזיה', siteRepo: 'האתר ב-GitHub', templateRepo: 'נבנה מ-trek-site-template', comments: 'תגובות', casting: 'משדר · עצירה', castHow: 'פתחו {url} בדפדפן של הטלוויזיה או שקפו את המסך מהטלפון או מהמחשב.', saved: 'נשמר', saveFail: 'השמירה נכשלה', editHint: 'שורה ריקה מסיימת פסקה. תמונות באותה שורה עומדות זו לצד זו, ותמונה בשורה משלה מקבלת שורה משלה. [[map:שם|כיתוב]] מקשר למפה, [[gmaps:מקום|כיתוב]] פותח ב-Google Maps.', noSite: 'העותק הזה של האתר לא מקבל העלאות ועריכות', preparing: 'מכין', cannotRead: 'הדפדפן הזה לא יכול לקרוא את הקובץ', tooLarge: 'גדול מדי',
      inGmaps: 'פתיחה ב-Google Maps', openUrl: 'פתיחת האתר', addPic: 'הוספת תמונה…', pickHint: 'הקישו על תמונה כדי להציב אותה במקום הסמן; המסומנות כבר בטקסט.', addLog: 'הוספה ליומן', removeLog: 'הסרה מהיומן', hide: 'הסתרת התמונה', unhide: 'הצגת התמונה', cover: 'שימוש כתמונת השער', uncover: 'הסרה מתמונת השער', captionEdit: 'עריכת כיתוב', setPlace: 'סימון המקום במפה', movePlace: 'הזזת המקום במפה', placeHint: 'הקישו על המפה במקום שבו צולמה התמונה', captionPrompt: 'כיתוב (ריק בלי כיתוב)', hidden: 'מוסתרות', noText: 'ליום הזה עוד אין טקסט; התמונה תיכנס לפסקה חדשה.',
      codes: { 0: 'בהיר', 1: 'בהיר ברובו', 2: 'מעונן חלקית', 3: 'מעונן', 45: 'ערפל', 48: 'ערפל קפוא', 51: 'טפטוף קל', 53: 'טפטוף', 55: 'טפטוף כבד', 56: 'טפטוף קפוא', 57: 'טפטוף קפוא', 61: 'גשם קל', 63: 'גשם', 65: 'גשם כבד', 66: 'גשם קפוא', 67: 'גשם קפוא', 71: 'שלג קל', 73: 'שלג', 75: 'שלג כבד', 77: 'גרגרי שלג', 80: 'ממטרים', 81: 'ממטרים', 82: 'ממטרים כבדים', 85: 'ממטרי שלג', 86: 'ממטרי שלג', 95: 'סופת רעמים', 96: 'סופת רעמים עם ברד', 99: 'סופת רעמים עם ברד' } }
  };
  var photos = [], hiddenPics = [], byId = {}, over = LOG.photos || {}, DAYS = LOG.days || {}, clusters = {}, layers = {};
  /* the static edits.json (a frozen log) is the base; the shared key edits.<user> of the Active Site lies over it */
  var indexed = false, EDITS = { days: {}, photos: {} }, BASE_EDITS = {}, editVersion = null, readFailed = false, EDITS_KEY = 'edits.' + USER;
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function langOf(el) { var w = el.closest('[lang]'); return w ? w.getAttribute('lang') : 'en'; }
  function visibleLang() { var w = document.querySelector('.wrap[lang]:not([hidden])'); return w ? w.getAttribute('lang') : 'en'; }
  function dayOf(p) {
    var o = over[p.id]; if (o && o.day != null) return o.day;
    var d = (p.taken || '').slice(0, 10), n = null;
    Object.keys(DAYS).forEach(function (k) { if (DAYS[k].date === d) n = +k; });
    return n;
  }
  function caption(p, lang) {  /* an edited caption wins, an empty one too: it means no caption, not the other language's */
    var o = over[p.id] || {}, c = o.caption;
    if (c && typeof c === 'object') { if (Object.prototype.hasOwnProperty.call(c, lang)) return c[lang] || ''; c = c.en != null ? c.en : c.he; }
    return c != null ? c : (p.caption || '');
  }
  function when(p) { return p.taken ? p.taken.slice(11, 16) : ''; }
  function isVideo(p) { return p && p.kind === 'video'; }
  function src(name) { return name && name.charAt(0) === '/' ? name : BASE + name; }  /* a static file of BASE, or an upload's own path */
  function still(p) { return esc(src(isVideo(p) ? p.poster : p.file)); }  /* what stands for the item in the text: the picture, or a clip's poster frame */
  function tile(p, lang) {
    var c = caption(p, lang);
    return '<a class="tile' + (isVideo(p) ? ' vid' : '') + '" href="' + esc(src(p.file)) + '" data-photo="' + esc(p.id) + '"' + (p.w && p.h ? ' style="aspect-ratio:' + p.w + '/' + p.h + '"' : '') + '><img src="' + esc(src(p.thumb)) + '" alt="' + esc(c) + '" loading="lazy">' + (isVideo(p) ? '<i class="play"></i>' : '') + (c || when(p) ? '<span>' + esc(c || when(p)) + '</span>' : '') + '</a>';
  }

  /* ---- where a picture was taken: its own coordinates, an override, or the route at that time ---- */
  function hm(s) { var m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] + m[2] / 60 : null; }
  function anchorsFor(n) {
    var G = window.gr52Map, r = G.dayRange(n); if (!r || r.to - r.from < 200) return null;
    var list = ((DAYS[n] || {}).anchors || []).map(function (a) {
      var t = hm(a.time), d = a.at === 'start' ? r.from : a.at === 'end' ? r.to : a.at != null && a.km != null ? null : null;
      if (a.km != null) d = r.from + a.km * 1000;
      else if (a.at && a.at !== 'start' && a.at !== 'end') { var f = G.findPlace(a.at); d = f ? Math.max(r.from, Math.min(r.to, f.pt.d)) : null; }
      return t != null && d != null ? { t: t, d: d } : null;
    }).filter(Boolean).sort(function (a, b) { return a.t - b.t; });
    if (!list.length) list = [{ t: (TREK.plannedStart || 8), d: r.from }, { t: (TREK.plannedStart || 8) + 9, d: r.to }];
    if (list.length === 1) list.push(list[0].d > (r.from + r.to) / 2 ? { t: list[0].t - 8, d: r.from } : { t: list[0].t + 8, d: r.to });
    return { range: r, list: list };
  }
  function place(p) {
    var o = over[p.id] || {};
    if (o.lat != null && o.lon != null) return { lat: o.lat, lon: o.lon, d: window.gr52Map.nearest(o).pt.d, est: false };
    if (p.lat != null && p.lon != null) return { lat: p.lat, lon: p.lon, d: window.gr52Map.nearest(p).pt.d, est: false };
    var n = dayOf(p), t = hm((p.taken || '').slice(11)); if (n == null || t == null) return null;
    var A = anchorsFor(n); if (!A) return null;
    var L0 = A.list, d;
    if (t <= L0[0].t) d = L0[0].d; else if (t >= L0[L0.length - 1].t) d = L0[L0.length - 1].d;
    else { for (var i = 1; i < L0.length; i++) if (t <= L0[i].t) { var a = L0[i - 1], b = L0[i]; d = a.d + (b.d - a.d) * (t - a.t) / (b.t - a.t); break; } }
    var pt = window.gr52Map.routePointAt(d);
    return pt ? { lat: pt.lat, lon: pt.lon, d: pt.d, ele: pt.ele, est: true } : null;
  }

  /* ---- galleries: two columns filled by height, so different shapes leave no holes ---- */
  function colsFor(g) { return g.clientWidth > 700 ? 3 : 2; }
  function grid(list, lang, n) {
    var cols = [], h = [];
    for (var i = 0; i < n; i++) { cols.push([]); h.push(0); }
    list.forEach(function (p) { var k = 0; h.forEach(function (v, i) { if (v < h[k]) k = i; }); cols[k].push(tile(p, lang)); h[k] += p.w && p.h ? p.h / p.w : 0.75; });
    return cols.map(function (c) { return '<div class="col">' + c.join('') + '</div>'; }).join('');
  }
  var relayout = null;
  window.addEventListener('resize', function () { clearTimeout(relayout); relayout = setTimeout(function () { var changed = false; document.querySelectorAll('.gallery[data-day]').forEach(function (g) { if (g._cols && g._cols !== colsFor(g) && g._list && g._list.length) changed = true; }); if (changed) render(); }, 200); });
  function render() {
    document.querySelectorAll('.gallery[data-day]').forEach(function (g) {
      var lang = langOf(g), key = g.getAttribute('data-day'), list = photos.filter(function (p) { var d = dayOf(p); return key === 'none' ? d == null : d === +key; });
      g._list = list; g._cols = colsFor(g);
      g.style.gridTemplateColumns = 'repeat(' + g._cols + ',1fr)';
      var hid = hiddenPics.filter(function (p) { var d = dayOf(p); return key === 'none' ? d == null : d === +key; });
      g.innerHTML = (list.length ? grid(list, lang, g._cols) : (key === 'none' ? '' : '<p class="muted">' + T[lang].none + '</p>'))
        + (hid.length ? '<details class="hiddenpics"><summary>' + hid.length + ' ' + T[lang].hidden + '</summary><div class="gallery hid">' + hid.map(function (p) { return tile(p, lang).replace('class="tile"', 'class="tile hid"'); }).join('') + '</div></details>' : '');
      var sec = g.closest('.undated'); if (sec) sec.hidden = !list.length && !(ME.editor && hid.length);
      var badge = g.closest('.stage') && g.closest('.stage').querySelector('[data-tab="pics"] .badge'); if (badge) { badge.textContent = list.length ? String(list.length) : ''; badge.hidden = !list.length; }
    });
    document.querySelectorAll('.stage[data-day]').forEach(function (st) { var n = +st.getAttribute('data-day'); if (EDITS.days[n] && EDITS.days[n].text && EDITS.days[n].text[langOf(st)] && !st._edited) redrawLog(st); });
    document.querySelectorAll('.stage[data-day]').forEach(function (st) { var n = +st.getAttribute('data-day'), t = EDITS.days[n] && EDITS.days[n].tips && EDITS.days[n].tips[langOf(st)]; if (t && !st._editedTips) redrawLog(st, 'tips'); if (ME.editor || (t && t.length)) { var tb = st.querySelector('.tabs [data-tab="tips"]'); if (tb) tb.hidden = false; } });
    document.querySelectorAll('[data-section]').forEach(function (el) { var k = el.getAttribute('data-section'), ed = k === 'intro' || k === 'outro' ? EDITS[k] : EDITS.sections && EDITS.sections[k]; if (ed && ed[langOf(el)] && !el._edited) redrawSection(el); });
    document.querySelectorAll('.photoref').forEach(function (s) {
      var p = byId[s.getAttribute('data-photo')]; if (!p) { s.innerHTML = ''; return; }
      if (over[p.id] && over[p.id].hide) { s.innerHTML = ''; s.hidden = true; return; }  /* a hidden picture leaves the text too; its token stays, so unhiding brings it back */
      s.hidden = false;
      var lang = langOf(s), c = caption(p, lang);
      s.innerHTML = '<a class="inpic ' + (p.w && p.h && p.h > p.w ? 'port' : 'land') + (isVideo(p) ? ' vid' : '') + '" href="' + esc(src(p.file)) + '" data-photo="' + esc(p.id) + '"><img src="' + still(p) + '"' + (!isVideo(p) && p.thumb && p.w ? ' srcset="' + esc(src(p.thumb)) + ' ' + Math.round(p.w * 800 / Math.max(p.w, p.h)) + 'w, ' + still(p) + ' ' + p.w + 'w" sizes="auto, 100vw"' : '') + ' alt="' + esc(c || T[lang].photo) + '" loading="lazy" decoding="async"' + (p.w && p.h ? ' width="' + p.w + '" height="' + p.h + '" style="--ar:' + (p.w / p.h).toFixed(4) + '"' : '') + '>' + (isVideo(p) ? '<i class="play"></i>' : '') + (c ? '<span>' + esc(c) + '</span>' : '') + '</a>';
      s.style.flexGrow = s.parentNode.classList.contains('photos') && p.w && p.h ? (100 * p.w / p.h).toFixed(1) : '';  /* in a row, each picture's share follows its shape, so the row fills at one height */
    });
    document.querySelectorAll('.photos').forEach(function (r) {  /* a row left with one picture (the others hidden) looks like a single picture */
      r.classList.toggle('solo', Array.prototype.filter.call(r.children, function (c) { return !c.hidden; }).length < 2);
    });
    Object.keys(layers).forEach(function (lang) { rebuildDots(lang); });
    trackNow(false);
  }

  /* ---- dots on the map: one preview per group of pictures that would overlap at this zoom (up to four
     previews split in the circle, then a count), rebuilt on every zoom; the whole-route map shows them
     only once zoomed in. They sit in a "Pictures" overlay of the layer control. On the profile, one mark
     per group of pictures close together along the route. ---- */
  var ALL_MIN_ZOOM = 12, GROUP_PX = 48, DOT = 46;
  function small(p) { return esc(src(p.small || p.thumb)); }
  function clusterize(list, map) {
    var z = map.getZoom(), out = [];
    list.forEach(function (x) {
      var pt = map.project([x.pos.lat, x.pos.lon], z), c = null;
      out.forEach(function (g) { if (!c && g.pt.distanceTo(pt) < GROUP_PX) c = g; });
      if (c) { c.items.push(x.p); c.est = c.est && x.pos.est; }
      else out.push({ pt: pt, lat: x.pos.lat, lon: x.pos.lon, est: x.pos.est, items: [x.p] });
    });
    return out;
  }
  function dotIcon(items, est) {
    var n = Math.min(items.length, 4);
    var html = '<span class="pdi n' + n + '">' + items.slice(0, n).map(function (p) { return '<img src="' + small(p) + '" alt="">'; }).join('') + '</span>' + (items.length > 1 ? '<b>' + items.length + '</b>' : '');
    return L.divIcon({ className: 'photodot' + (est ? ' est' : ''), html: html, iconSize: [DOT, DOT], iconAnchor: [DOT / 2, DOT / 2], popupAnchor: [0, -DOT / 2] });
  }
  function rebuildDots(lang) {
    var L0 = layers[lang]; if (!L0 || !window.gr52Data) return;
    var map = L0.map, G = window.gr52Map;
    L0.group.clearLayers();
    var list = [];
    photos.forEach(function (p) { if (L0.scope != null && dayOf(p) !== L0.scope) return; var pos = place(p); if (pos) list.push({ p: p, pos: pos }); });
    /* while the overlay is being switched off the map still lists it as the group's home, so a marker added now would be orphaned */
    var on = map.hasLayer(L0.group), hint = L0.hint; if (hint) hint.hidden = !(on && L0.scope == null && list.length && map.getZoom() < ALL_MIN_ZOOM);
    if (on && !(L0.scope == null && map.getZoom() < ALL_MIN_ZOOM)) clusterize(list, map).forEach(function (c, k) {
      var id = lang + '-' + (L0.scope == null ? 'all' : L0.scope) + '-' + c.items[0].id, items = c.items; clusters[id] = items; /* keyed by the first picture, so an open popup still finds its group after the map re-clusters */
      var m = L.marker([c.lat, c.lon], { icon: dotIcon(items, c.est), zIndexOffset: 700, keyboard: false });
      m.bindPopup('<div class="popthumbs">' + items.map(function (p) { return '<a href="' + esc(src(p.file)) + '" data-photo="' + esc(p.id) + '" data-cluster="' + id + '"><img src="' + esc(src(p.thumb)) + '" alt="" loading="lazy"></a>'; }).join('') + '</div>', { maxWidth: 330 });
      L0.group.addLayer(m);
    });
    /* the profile: groups by distance along the route, about a sixtieth of the stretch apart */
    var span = L0.range ? L0.range.to - L0.range.from : 0, tol = Math.max(60, span / 60), groups = [];
    list.slice().sort(function (a, b) { return a.pos.d - b.pos.d; }).forEach(function (x) {
      var g = groups[groups.length - 1];
      if (g && x.pos.d - g.d0 < tol) { g.items.push(x.p); g.est = g.est && x.pos.est; } else groups.push({ d0: x.pos.d, items: [x.p], est: x.pos.est });
    });
    var app = G.app(lang);
    /* the profile follows the map's layer switch: the Pictures overlay off means no picture marks on the profile either */
    if (app) app.setMarks(!on ? [] : groups.map(function (g) { var pt = G.routePointAt(g.d0) || {}; return { d: g.d0, ele: pt.ele, est: g.est, label: g.items.length > 1 ? String(g.items.length) : '', onClick: function () { open(g.items, 0); } }; }));
  }
  document.addEventListener('trek:scope', function (e) {
    var d = e.detail;
    if (!layers[d.lang]) {
      var group = L.layerGroup(), app = window.gr52Map.app(d.lang);
      if (app && app.addOverlay) app.addOverlay(T[d.lang].layer, group, true); else group.addTo(d.map);
      var hint = document.createElement('div'); hint.className = 'maphint'; hint.textContent = T[d.lang].zoomIn; hint.hidden = true; d.map.getContainer().appendChild(hint);
      layers[d.lang] = { group: group, map: d.map, hint: hint };
      d.map.on('zoomend overlayadd overlayremove', function () { rebuildDots(d.lang); });
    }
    layers[d.lang].scope = d.scope; layers[d.lang].range = d.range;
    rebuildDots(d.lang);
  });

  /* the Back key of a TV remote: Samsung sends 10009, LG 461, others a named key */
  function isBack(e) { return e.keyCode === 10009 || e.keyCode === 461 || e.key === 'GoBack' || e.key === 'BrowserBack' || (e.key === 'Backspace' && !(e.target.closest && e.target.closest('input,textarea,[contenteditable]'))); }
  /* ---- lightbox: arrows, keys, swipe sideways, swipe down to close, download ---- */
  var lb = document.getElementById('lightbox'), cur = { list: [], i: 0 };
  var sheetWrap = document.createElement('div'); sheetWrap.id = 'sheetwrap'; sheetWrap.hidden = true; sheetWrap.innerHTML = '<div class="sheet" role="menu"></div>'; document.body.appendChild(sheetWrap);
  function show(i) {
    var p = cur.list[i]; if (!p) return; cur.i = i;
    var lang = visibleLang(), c = caption(p, lang), pos = place(p);
    /* a clip plays in a video element in the picture's place; the caption and arrows move to the top, off its controls */
    var vid = lb.querySelector('video'), im = lb.querySelector('img');
    if (!vid) { vid = document.createElement('video'); vid.controls = true; vid.playsInline = true; vid.setAttribute('playsinline', ''); vid.preload = 'metadata'; vid.hidden = true; lb.insertBefore(vid, im.nextSibling); }
    if (isVideo(p)) { im.hidden = true; im.removeAttribute('src'); vid.poster = src(p.poster); vid.src = src(p.file); vid.hidden = false; lb.classList.add('video'); var pl = vid.play(); if (pl && pl.catch) pl.catch(function () { }); }
    else { lbStop(); im.hidden = false; im.src = src(p.file); }
    if (window.gr52Zoom) window.gr52Zoom.reset();
    var dl = lb.querySelector('.lbdl'); dl.href = p.orig ? ORIG + p.orig : src(p.file); dl.setAttribute('download', p.orig ? (p.name || p.orig) : (isVideo(p) ? p.name || p.id + '.mp4' : p.id + '.jpg')); dl.title = T[lang].download;
    lb.querySelector('.lbcap').innerHTML = (c ? esc(c) + ' · ' : '') + (p.taken ? T[lang].taken + ' ' + esc(p.taken.replace('T', ' ').slice(0, 16)) : '')
      + (pos ? ' · <a href="?map=ll:' + pos.lat.toFixed(5) + ',' + pos.lon.toFixed(5) + '" class="focus" data-go="ll:' + pos.lat.toFixed(5) + ',' + pos.lon.toFixed(5) + ':' + esc(c || T[lang].photo) + '" data-day="' + (dayOf(p) == null ? '' : dayOf(p)) + '">' + T[lang].onMap + '</a>' + (pos.est ? ' (' + T[lang].est + ')' : '') : '');
    lb.querySelector('.lbn').textContent = (i + 1) + ' / ' + cur.list.length;
    if (overlay === 'lb') { var u = new URL(location.href); if (u.searchParams.get('photo') !== p.id) { u.searchParams.set('photo', p.id); history.replaceState(history.state, '', u); } }
    lb.querySelector('[data-lb="prev"]').disabled = i === 0; lb.querySelector('[data-lb="next"]').disabled = i === cur.list.length - 1;
    var pre = cur.list[i + 1]; if (pre && !isVideo(pre)) { var img = new Image(); img.src = src(pre.file); }
    castSync();
    document.dispatchEvent(new CustomEvent('trek:photo', { detail: { id: p.id, day: dayOf(p), video: isVideo(p) } }));
  }
  /* the lightbox and the sheet are history entries, so the phone's back button closes them instead of
     leaving the page; the lightbox also keeps ?photo=ID in the address, so the link can be shared */
  var overlay = null, popPending = false;
  function pushOverlay(kind, photoId) {
    var u = new URL(location.href); if (photoId) u.searchParams.set('photo', photoId);
    history.pushState(Object.assign({}, history.state || {}, { overlay: kind }), '', u); overlay = kind;
  }
  /* an overlay closes without stepping back in history: for a navigation that pushes its own entry right after */
  function leaveQuietly() {
    lbStop(); lb.hidden = true; document.body.classList.remove('lbopen'); sheetWrap.setAttribute('hidden', ''); overlay = null;
    var u = new URL(location.href); u.searchParams.delete('photo');
    history.replaceState(Object.assign({}, history.state || {}, { overlay: null }), '', u);
    castSync();
  }
  function popOverlay() {
    if (history.state && history.state.overlay && overlay) { popPending = true; overlay = null; history.back(); return; }
    overlay = null; var u = new URL(location.href); if (u.searchParams.has('photo')) { u.searchParams.delete('photo'); history.replaceState(history.state, '', u); }
  }
  window.gr52Overlay = { onPop: function () {
    /* the address the overlay was pushed over may be stale; note the place again once closed */
    if (window.gr52Nav && window.gr52Nav.noteAt) setTimeout(window.gr52Nav.noteAt, 50);
    if (popPending) { popPending = false; return true; }
    if (!lb.hidden) { lbStop(); lb.hidden = true; document.body.classList.remove('lbopen'); overlay = null; return true; }
    if (!sheetWrap.hidden) { sheetWrap.setAttribute('hidden', ''); overlay = null; return true; }
    return false;
  } };
  function open(list, i, quiet) { cur.list = list; lb.hidden = false; document.body.classList.add('lbopen'); if (!quiet && overlay !== 'lb') pushOverlay('lb', list[i] && list[i].id); show(i); }
  function lbStop() { var v = lb.querySelector('video'); if (v && !v.hidden) { v.pause(); v.removeAttribute('src'); v.load(); v.hidden = true; } lb.classList.remove('video'); }
  function close() { lbStop(); lb.hidden = true; document.body.classList.remove('lbopen'); popOverlay(); castSync(); }
  function showSheet() { sheetWrap.hidden = false; if (overlay !== 'sheet') pushOverlay('sheet'); }
  function hideSheet() { sheetWrap.setAttribute('hidden', ''); popOverlay(); }
  if (lb) {
    lb.addEventListener('click', function (e) {
      if (e.target.closest('[data-lb="prev"]')) return show(cur.i - 1);
      if (e.target.closest('[data-lb="next"]')) return show(cur.i + 1);
      if (e.target.closest('.lbdl')) return;
      var g = e.target.closest('a[data-go]');
      if (g) { /* close first, then navigate from the picture's day so its map opens */
        e.preventDefault(); leaveQuietly();
        var lang = visibleLang(), st = g.getAttribute('data-day') !== '' ? document.querySelector('#' + lang + ' .stage[data-day="' + g.getAttribute('data-day') + '"]') : null;
        if (window.gr52Nav) window.gr52Nav.go(g.getAttribute('data-go'), st || g);
        return;
      }
      if (e.target.closest('[data-lb="close"]') || !e.target.closest('img,video,button,a,.lbcap,.lbnav')) close();
    });
    /* zoom: pinch, double-tap or double-click, the mouse wheel; drag to pan once zoomed; a new picture starts at 1 */
    (function () {
      var img = lb.querySelector('img'), Z = { s: 1, x: 0, y: 0 }, ptrs = {}, pinch = null, drag = null, lastTap = 0, tapAt = null, c = null, base = null;
      function measure() { var was = Z; Z = { s: 1, x: 0, y: 0 }; apply(); var r = img.getBoundingClientRect(); c = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; base = { w: r.width, h: r.height }; Z = was; apply(); }
      function apply() { img.style.transform = Z.s === 1 ? '' : 'translate(' + Z.x.toFixed(1) + 'px,' + Z.y.toFixed(1) + 'px) scale(' + Z.s.toFixed(3) + ')'; lb.classList.toggle('zoomed', Z.s > 1); }
      function clamp() {  /* the picture may not leave the screen: its scaled edges stay at or beyond the viewport's */
        if (!base) return; var mx = Math.max(0, (base.w * Z.s - window.innerWidth) / 2), my = Math.max(0, (base.h * Z.s - window.innerHeight) / 2);
        Z.x = Math.max(-mx, Math.min(mx, Z.x)); Z.y = Math.max(-my, Math.min(my, Z.y));
      }
      function zoomAt(s, p) {  /* keep the picture's point under p where it is */
        if (!c) measure(); s = Math.max(1, Math.min(6, s));
        Z.x = p.x - c.x - s * (p.x - c.x - Z.x) / Z.s; Z.y = p.y - c.y - s * (p.y - c.y - Z.y) / Z.s; Z.s = s;
        if (s === 1) { Z.x = 0; Z.y = 0; } clamp(); apply();
      }
      function reset() { Z = { s: 1, x: 0, y: 0 }; pinch = null; drag = null; ptrs = {}; apply(); lb.classList.remove('dragging'); }
      img.addEventListener('load', function () { c = null; base = null; });
      window.addEventListener('resize', function () { if (!lb.hidden) { reset(); c = null; } });
      function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
      function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
      img.addEventListener('pointerdown', function (e) {
        if (e.button > 0) return; ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; try { img.setPointerCapture(e.pointerId); } catch (err) { }
        var ids = Object.keys(ptrs);
        if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; if (!c) measure(); pinch = { d: dist(a, b), s: Z.s, m: mid(a, b), x: Z.x, y: Z.y }; drag = null; tapAt = null; }
        else if (ids.length === 1) { tapAt = { x: e.clientX, y: e.clientY, t: Date.now() }; if (Z.s > 1) { drag = { x: e.clientX - Z.x, y: e.clientY - Z.y }; lb.classList.add('dragging'); } }
      });
      img.addEventListener('pointermove', function (e) {
        if (!ptrs[e.pointerId]) return; ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; var ids = Object.keys(ptrs);
        if (pinch && ids.length >= 2) {
          var a = ptrs[ids[0]], b = ptrs[ids[1]], m = mid(a, b), s = Math.max(1, Math.min(6, pinch.s * dist(a, b) / Math.max(1, pinch.d)));
          /* scale about the fingers' first midpoint, then follow the fingers as they move */
          Z.x = m.x - c.x - s * (pinch.m.x - c.x - pinch.x) / pinch.s; Z.y = m.y - c.y - s * (pinch.m.y - c.y - pinch.y) / pinch.s; Z.s = s; clamp(); apply(); e.preventDefault(); return;
        }
        if (drag) { Z.x = e.clientX - drag.x; Z.y = e.clientY - drag.y; clamp(); apply(); e.preventDefault(); }
      });
      function up(e) {
        var was = ptrs[e.pointerId]; delete ptrs[e.pointerId]; var ids = Object.keys(ptrs);
        if (ids.length < 2) pinch = null; if (!ids.length) { drag = null; lb.classList.remove('dragging'); }
        if (Z.s < 1.05 && Z.s !== 1) { Z.s = 1; Z.x = 0; Z.y = 0; apply(); }
        if (was && tapAt && e.type === 'pointerup' && !ids.length && Math.hypot(e.clientX - tapAt.x, e.clientY - tapAt.y) < 10 && Date.now() - tapAt.t < 400) {
          var now = Date.now(); if (now - lastTap < 320) { lastTap = 0; zoomAt(Z.s > 1 ? 1 : 2.5, { x: e.clientX, y: e.clientY }); } else lastTap = now;  /* a double tap: in at that spot, or back out */
        }
        tapAt = null;
      }
      img.addEventListener('pointerup', up); img.addEventListener('pointercancel', up);
      img.addEventListener('dblclick', function (e) { e.preventDefault(); });
      lb.addEventListener('wheel', function (e) { if (lb.hidden || lb.classList.contains('video')) return; e.preventDefault(); zoomAt(Z.s * (e.deltaY < 0 ? 1.18 : 1 / 1.18), { x: e.clientX, y: e.clientY }); }, { passive: false });
      window.gr52Zoom = { reset: reset, scale: function () { return Z.s; }, at: function (s, p) { zoomAt(s, p); }, state: function () { return { s: Z.s, x: Z.x, y: Z.y }; } };
    })();
    document.addEventListener('keydown', function (e) { if (lb.hidden) return; if (e.key === 'Escape' || isBack(e)) { e.preventDefault(); e.lbClosed = true; close(); } if (e.key === 'ArrowRight') show(cur.i + 1); if (e.key === 'ArrowLeft') show(cur.i - 1); if (e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault(); });
    var sx = 0, sy = 0, st0 = 0;
    lb.addEventListener('touchstart', function (e) { if (e.touches.length > 1) { st0 = 0; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; st0 = Date.now(); }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (e.touches.length || (window.gr52Zoom && window.gr52Zoom.scale() > 1) || (e.target.closest && e.target.closest('video'))) return;  /* a pinch, a zoomed picture being panned, or a clip's own controls: no page turn, no close */
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dy) < Math.abs(dx)) show(cur.i + (dx < 0 ? 1 : -1)); /* the next picture is to the right in both languages, like the arrow buttons */
      else if (dy > 90 && Math.abs(dx) < 60 && Date.now() - st0 < 600) close();
    }, { passive: true });
  }
  /* capture phase: Leaflet stops clicks inside popups before they reach the document */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-photo]'); if (!a || !lb) return;
    e.preventDefault(); e.stopPropagation();
    var id = a.getAttribute('data-photo'), list;
    if (a.getAttribute('data-cluster')) list = clusters[a.getAttribute('data-cluster')] || [byId[id]];
    else { var st = a.closest('.stage'), g = st ? st.querySelector('.gallery') : a.closest('.gallery'); list = (g && g._list && g._list.length) ? g._list : [byId[id]]; }
    var i = -1; list.forEach(function (p, k) { if (p.id === id) i = k; });
    if (i < 0) { list = [byId[id]]; i = 0; } /* a stale group (the map re-clustered since the popup opened): show the picture that was clicked */
    open(list, i);
  }, true);

  /* ---- the kitshn Active Site of this site (kitshn.recipe.ts): its own backend at /_kitshn/*. kitshn signs people
     in, and a Wire with `use` on the card makes an editor. The client loads only on a host that serves it, so the page
     still works as plain files (no editing then). ---- */
  var kitP = null;
  function kit() {
    if (!kitP) kitP = import('/_kitshn/sdk.js').then(function (m) { return m.default; }).catch(function () { return null; });
    return kitP;
  }
  /* RFC 7396 merge patch, as kitshn applies it to a key: objects merge, null removes, anything else replaces */
  function merged(base, patch) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return patch;
    var out = Object.assign({}, base && typeof base === 'object' && !Array.isArray(base) ? base : {});
    Object.keys(patch).forEach(function (k) { if (patch[k] === null) delete out[k]; else out[k] = merged(out[k], patch[k]); });
    return out;
  }

  /* ---- editing on the page: a day's text, a picture in or out of the log, hidden, captions, the cover.
     Edits go into the shared key edits.<user> as merge patches; the page lays them over the static photos/edits.json
     (a frozen log) and over the built page. tools/log_pull.py folds both into log.yaml. ---- */
  function setEdits(live) {
    EDITS = merged(BASE_EDITS, live && typeof live === 'object' ? live : {});
    EDITS.days = EDITS.days || {}; EDITS.photos = EDITS.photos || {}; EDITS.sections = EDITS.sections || {};
    applyPhotoEdits();
  }
  /* Keep only public journal data for the trail. Identity and write rights always come from kitshn. */
  function snapshot(key, read) {
    return read.then(function (data) { lsSet(key, data); return data; }, function () { readFailed = true; return lsGet(key); });
  }
  function frozen(file) {
    if (!LOG.frozen) return Promise.resolve(null);
    return snapshot(BASE + file, fetch(BASE + file, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }));
  }
  function checkEntry(entry) {
    if (!entry || !Number.isSafeInteger(entry.version) || entry.version < 0 ||
        (entry.version === 0 ? entry.value !== null : !entry.value || typeof entry.value !== 'object' || Array.isArray(entry.value))) {
      throw new Error('Invalid journal entry');
    }
    return entry;
  }
  function loadEdits() {
    var live = kit().then(function (k) {
      return k ? snapshot(EDITS_KEY, k.kv(EDITS_KEY).get().then(checkEntry).then(function (e) {
        editVersion = e.version;
        return e.value;
      })) : lsGet(EDITS_KEY);
    });
    return Promise.all([frozen('edits.json'), live]).then(function (r) { BASE_EDITS = r[0] || {}; setEdits(r[1]); });
  }
  /* the cover picture behind the header: built from log.yaml, changed on the page through the edits. A removed cover
     is '' in the shared key, because a merge patch cannot keep a null. */
  function coverId() { return EDITS.cover !== undefined ? (EDITS.cover || null) : (LOG.cover ? LOG.cover.photo : null); }
  function applyCover() {
    var id = coverId(), p = id && byId[id];
    if (id && !p && !indexed) return;  /* its path is known once the pictures are; loadIndex comes back here */
    /* the built page already shows a static cover; a cover from an upload has its own path */
    if (EDITS.cover === undefined && !(p && p.file.charAt(0) === '/')) return;
    document.querySelectorAll('.wrap > .main > header').forEach(function (h) {
      var mast = h.querySelector('.mast');
      if (!id) { if (mast) { while (mast.children.length) { var c = mast.firstElementChild; if (c.classList.contains('coverimg')) c.remove(); else h.insertBefore(c, mast); } mast.remove(); } h.classList.remove('cover'); return; }
      if (!mast) {
        mast = document.createElement('div'); mast.className = 'mast';
        var img = document.createElement('img'); img.className = 'coverimg'; img.alt = ''; mast.appendChild(img);
        var eb = h.querySelector('.eyebrow'), h1 = h.querySelector('h1'); h.insertBefore(mast, eb || h1); if (eb) mast.appendChild(eb); if (h1) mast.appendChild(h1);
      }
      var big = p ? src(p.poster || p.file) : BASE + id + '.jpg', thumb = p ? src(p.thumb) : BASE + id + '.t.jpg', im = mast.querySelector('.coverimg');
      if (im.getAttribute('src') !== big) { im.srcset = thumb + ' 800w, ' + big + ' 1500w'; im.sizes = '100vw'; im.src = big; }  /* as build.py writes it */
      mast.style.setProperty('--cover-y', LOG.cover && LOG.cover.photo === id ? LOG.cover.y : '50%');
      h.classList.add('cover');
    });
    if (window.gr52Mast) window.gr52Mast.refresh();
  }
  function applyPhotoEdits() {
    applyCover();
    Object.keys(EDITS.photos).forEach(function (id) {
      var e = EDITS.photos[id], o = over[id] = over[id] || {};
      if ('hide' in e) o.hide = !!e.hide;
      if (e.caption) { var c = o.caption; o.caption = Object.assign({}, typeof c === 'object' && c ? c : (c ? { en: c, he: c } : {}), e.caption); }
      if (e.lat != null && e.lon != null) { o.lat = e.lat; o.lon = e.lon; }  /* a place set on the map */
    });
  }
  /* who is signed in (kitshn.me) and whether they may edit (use on the site card): the pencils, the long press and the
     upload show only for editors; everyone else sees a small sign-in line at the bottom */
  var ME = { editor: false }, identity;
  function signInUrl() { return '/_kitshn/login?next=' + encodeURIComponent(location.pathname + location.search + location.hash); }
  function whoami() {
    return kit().then(function (k) { return k ? k.me().catch(function () { return null; }) : null; });
  }
  function showIdentity(me) {
    identity = me;
    ME = { login: me && me.signedIn ? (me.name || me.principalId || '') : null,
      editor: !!(me && me.signedIn && me.canUse && !readFailed && editVersion !== null) };
    document.body.classList.toggle('can-edit', ME.editor);
    document.querySelectorAll('.wrap > .main').forEach(function (main) {
      var lang = langOf(main), old = main.querySelector('.signin'); if (old) old.remove();
      if (!me) return;
      var p = document.createElement('p'); p.className = 'signin';
      var reason = me.canUse ? T[lang].readFailed : T[lang].noEdit;
      if (ME.login !== null) p.innerHTML = '<span>' + esc(ME.login) + (ME.editor ? '' : ' · ' + esc(reason)) + '</span> <a href="/_kitshn/logout">' + esc(T[lang].signOut) + '</a>';
      else p.innerHTML = '<a href="' + esc(signInUrl()) + '">' + esc(T[lang].signIn) + '</a>';
      var ft = main.querySelector('.foot'); if (ft) main.insertBefore(p, ft); else main.appendChild(p);
    });
    if (window.gr52Dots) window.gr52Dots.refresh();
  }
  /* an edit of the page (a day's text or tips, a section, a picture, the cover) → a merge patch of edits.<user> */
  function editPatch(body) {
    var patch = { updated: new Date().toISOString().slice(0, 19) + 'Z' };
    if ('day' in body) { var d = {}; if (body.text) d.text = body.text; if (body.tips) d.tips = body.tips; patch.days = {}; patch.days[String(body.day)] = d; }
    else if (body.section) {
      if (body.section === 'intro' || body.section === 'outro') patch[body.section] = body.text;
      else { patch.sections = {}; patch.sections[body.section] = body.text; }
    }
    if ('photo' in body) {
      var o = {};
      if ('hide' in body) o.hide = !!body.hide;
      if (body.caption) o.caption = body.caption;
      if ('lat' in body) { o.lat = Math.round(body.lat * 1e6) / 1e6; o.lon = Math.round(body.lon * 1e6) / 1e6; }
      patch.photos = {}; patch.photos[body.photo] = o;
    }
    if ('cover' in body) patch.cover = body.cover || '';
    return patch;
  }
  /* a refusal of kitshn: 401 means sign in (kitshn names where), anything else is a reason to show */
  function refused(e, lang) {
    if (e && e.status === 401) { location.href = e.login ? e.login + '?next=' + encodeURIComponent(location.pathname + location.search + location.hash) : signInUrl(); return new Error(T[lang].signIn); }
    if (e && e.status === 403) return new Error(T[lang].noEdit);
    return e instanceof Error ? e : new Error(String(e));
  }
  function acceptEntry(entry) {
    checkEntry(entry);
    if (entry.version < editVersion) return;  /* another response arrived first */
    editVersion = entry.version;
    lsSet(EDITS_KEY, entry.value);
    setEdits(entry.value);
  }
  async function postEdit(body, lang) {
    var k = await kit();
    if (!ME.editor) throw new Error(T[lang].readFailed);
    var key = k.kv(EDITS_KEY);
    for (var attempt = 0; ; attempt++) {
      var patch = editPatch(typeof body === 'function' ? body() : body);
      try {
        acceptEntry(await key.patch(patch, { ifVersion: editVersion }));
        return;
      } catch (e) {
        if (e.status !== 409 || !e.body || !e.body.current) throw refused(e, lang);
        acceptEntry(e.body.current);
        /* Refresh the panes behind open drafts. Only retry actions that can use the new text. */
        document.querySelectorAll('.stage, [data-section]').forEach(function (el) { el._edited = el._editedTips = false; });
        indexPhotos(Object.values(byId)); render();
        if (typeof body !== 'function' || attempt >= 2) throw e;
      }
    }
  }
  function dayText(n, lang) {
    var e = EDITS.days[n] && EDITS.days[n].text && EDITS.days[n].text[lang];
    if (e) return e.slice();
    var d = DAYS[n] && DAYS[n].text; return d && d[lang] ? d[lang].slice() : [];
  }
  /* the text of a day (a number) or of the intro / outro (its name), edits first */
  function textOf(key, lang, kind) {
    if (typeof key === 'number') {
      if (kind !== 'tips') return dayText(key, lang);
      var t = EDITS.days[key] && EDITS.days[key].tips && EDITS.days[key].tips[lang]; if (t) return t.slice();
      var d = DAYS[key] && DAYS[key].tips; return d && d[lang] ? d[lang].slice() : [];
    }
    if (key === 'intro' || key === 'outro') { var e = EDITS[key] && EDITS[key][lang]; if (e) return e.slice(); var s = LOG[key] && LOG[key][lang]; return s ? s.slice() : []; }
    var es = EDITS.sections && EDITS.sections[key] && EDITS.sections[key][lang]; if (es) return es.slice();
    var ss = LOG.sections && LOG.sections[key] && LOG.sections[key][lang]; return ss ? ss.slice() : [];
  }
  function redrawSection(el) {
    var kind = el.getAttribute('data-section'), lang = langOf(el), box = el.querySelector('.sectext'); if (!box) return;
    box.innerHTML = linkPlaces(textOf(kind, lang).map(function (p) { return blocks(p, lang); }).join('\n'));
    el._edited = true;
  }
  /* the same rendering as src/render_log.py: tokens to links and picture blocks, a paragraph per block */
  var KEEP = /<\/?(b|i|a|br|span|em|strong)(\s[^>]*)?>/g, TOKEN = /\[\[(map|photo|photos|gmaps|url):([^\]|]+)(?:\|([^\]]*))?\]\]/g, GMAPS = 'https://www.google.com/maps/search/?api=1&query=', PHOTO_RUN = /(?:[ \t]*\[\[photos?:[^\]]+\]\])+[ \t]*/g;  /* pictures on one line side by side; a line break starts a new row, as in markdown */
  function escAll(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function strongOf(chars) { for (var i = 0; i < chars.length; i++) { var ch = chars[i]; if (/[A-Za-zÀ-ɏ]/.test(ch)) return 'L'; if (/[֐-׿؀-ۿ0-9]/.test(ch)) return 'R'; } return null; }
  function arrows(s) { var out = s.split(''); for (var i = 0; i < out.length; i++) if (out[i] === '→' && !(strongOf(s.slice(0, i).split('').reverse()) === 'L' && strongOf(s.slice(i + 1)) === 'L')) out[i] = '←'; return out.join(''); }
  function txt(s, lang) {
    s = s == null ? '' : String(s); if (lang === 'he' && s.indexOf('→') >= 0) s = arrows(s);
    var out = '', pos = 0, m; KEEP.lastIndex = 0;
    while ((m = KEEP.exec(s))) { out += escAll(s.slice(pos, m.index)) + m[0]; pos = m.index + m[0].length; }
    return out + escAll(s.slice(pos));
  }
  function logtxt(s, lang) {
    var out = '', pos = 0, m; TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(s))) {
      out += txt(s.slice(pos, m.index), lang);
      var kind = m[1], arg = m[2].trim(), label = (m[3] || '').trim();
      if (kind === 'map' || kind === 'gmaps' || kind === 'url') out += linkHtml(linkSpecs(kind, arg), label, lang);
      else out += arg.split(',').map(function (i) { return '<span class="photoref" data-photo="' + esc(i.trim()) + '"></span>'; }).join('');
      pos = m.index + m[0].length;
    }
    return out + txt(s.slice(pos), lang);
  }
  function linkSpecs(kind, arg) {
    var out = [];
    arg.split(';').forEach(function (part, i) { part = part.trim(); var m = /^(map|gmaps|url):(.+)$/.exec(part), k = m ? m[1] : (i === 0 ? kind : null), q = (m ? m[2] : part).trim(); if (k && q) out.push({ k: k, q: q }); });
    return out;
  }
  function linkHref(sp) { return sp.k === 'map' ? '?map=' + esc(sp.q) : sp.k === 'gmaps' ? GMAPS + encodeURIComponent(sp.q) : esc(sp.q); }
  function linkHtml(specs, label, lang) {
    var icons = specs.map(function (sp) { return '<i class="ic-' + sp.k + '"></i>'; }).join(''), s0 = specs[0], text = txt(label || s0.q, lang);
    if (specs.length === 1) return s0.k === 'map' ? '<a href="?map=' + esc(s0.q) + '" class="lk k-map focus" data-focus="' + esc(s0.q) + '">' + icons + text + '</a>'
      : '<a href="' + linkHref(s0) + '" class="lk k-' + s0.k + '" target="_blank" rel="noopener">' + icons + text + '</a>';
    return '<a href="' + linkHref(s0) + '" class="lk multi" data-links="' + esc(JSON.stringify(specs)) + '">' + icons + text + '</a>';
  }
  function blocks(para, lang) {
    var s = para == null ? '' : String(para), out = [], pos = 0, m; PHOTO_RUN.lastIndex = 0;
    while ((m = PHOTO_RUN.exec(s))) {
      var text = s.slice(pos, m.index).trim(); if (text) out.push('<p>' + logtxt(text, lang) + '</p>');
      var ids = []; m[0].replace(/\[\[photos?:([^\]|]+)/g, function (_, x) { x.split(',').forEach(function (i) { if (i.trim()) ids.push(i.trim()); }); });
      if (ids.length > 1) out.push('<div class="photos">' + ids.map(function (i) { return '<span class="photoref" data-photo="' + esc(i) + '"></span>'; }).join('') + '</div>');
      else if (ids.length) out.push('<div class="photoref" data-photo="' + esc(ids[0]) + '"></div>');
      pos = m.index + m[0].length;
    }
    var tail = s.slice(pos).trim(); if (tail) out.push('<p>' + logtxt(tail, lang) + '</p>');
    return out.join('\n');
  }
  /* place names become map chips in redrawn text, as build.py does for the built page: text only, never inside anchors, headings or chips */
  var PLACES = LOG.places || {}, PLACE_RE = Object.keys(PLACES).length ? new RegExp(Object.keys(PLACES).sort(function (a, b) { return b.length - a.length; }).map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g') : null;
  function linkPlaces(html) {
    if (!PLACE_RE) return html;
    var out = [], pos = 0, skip = 0, m, tag = /<[^>]+>/g;
    while ((m = tag.exec(html))) {
      var text = html.slice(pos, m.index);
      if (!skip) text = text.replace(PLACE_RE, function (t) { return '<a href="#map" class="lk k-map focus" data-focus="' + esc(PLACES[t]) + '"><i class="ic-map"></i>' + t + '</a>'; });
      out.push(text);
      var low = m[0].toLowerCase();
      if (/^<(a[\s>]|h[123]|button|summary|caption|span class="st")/.test(low)) skip++;
      else if (/^<\/(a|h[123]|button|summary|caption|span)>/.test(low)) skip = Math.max(0, skip - 1);
      out.push(m[0]); pos = m.index + m[0].length;
    }
    out.push(html.slice(pos));
    return out.join('');
  }
  function redrawLog(st, kind) {
    var n = +st.getAttribute('data-day'), lang = langOf(st), pane = st.querySelector('.pane[data-pane="' + (kind === 'tips' ? 'tips' : 'log') + '"]'); if (!pane) return;
    pane.innerHTML = linkPlaces(textOf(n, lang, kind).map(function (p) { return blocks(p, lang); }).join('\n'));
    if (kind === 'tips') st._editedTips = true; else st._edited = true;
  }
  function saveText(key, getTexts, lang, kind) {
    return postEdit(function () {
      var texts = getTexts();
      return typeof key === 'number' ? (kind === 'tips' ? { day: key, tips: texts } : { day: key, text: texts }) : { section: key, text: texts };
    }, lang).then(function () {
      if (typeof key === 'number') document.querySelectorAll('.stage[data-day="' + key + '"]').forEach(function (st) { if (kind === 'tips') st._editedTips = false; else st._edited = false; redrawLog(st, kind); });
      else document.querySelectorAll('[data-section="' + key + '"]').forEach(function (el) { el._edited = false; redrawSection(el); });
      render();
    });
  }
  /* the editor box: the text as written, with each picture token drawn as its picture. What is saved stays the plain
     text, and the layout rules are markdown's: pictures on one line sit side by side, a picture on a line of its own is
     a row of its own, a blank line ends a paragraph. A picture is one unit for the caret; its × takes it out. */
  var PIC_TOKEN = /\[\[photos?:([^\]|]+)\]\]/g;
  function editBox(value, lang) {
    var box = document.createElement('div'); box.className = 'edbox'; box.spellcheck = false;
    box.setAttribute('contenteditable', 'plaintext-only');
    if (box.contentEditable !== 'plaintext-only') box.setAttribute('contenteditable', 'true');  /* an older browser: rich mode, normalised on input */
    function pic(tok, ids) {
      var sp = document.createElement('span'); sp.className = 'edpic'; sp.contentEditable = 'false'; sp.setAttribute('data-src', tok);
      sp.innerHTML = ids.map(function (id) { var p = byId[id]; return p ? '<img src="' + esc(src(p.thumb)) + '" alt="" title="' + esc(caption(p, lang) || when(p)) + '">' : '<i>' + esc(id) + '</i>'; }).join('')
        + '<button type="button" class="edx" tabindex="-1" aria-label="' + esc(T[lang].removeLog) + '">×</button>';
      return sp;
    }
    function set(v) {
      box.textContent = ''; var pos = 0, m; PIC_TOKEN.lastIndex = 0;
      while ((m = PIC_TOKEN.exec(v))) {
        if (m.index > pos) box.appendChild(document.createTextNode(v.slice(pos, m.index)));
        box.appendChild(pic(m[0], m[1].split(',').map(function (x) { return x.trim(); }).filter(Boolean))); pos = m.index + m[0].length;
      }
      if (pos < v.length) box.appendChild(document.createTextNode(v.slice(pos)));
      box.appendChild(document.createElement('br'));  /* a last line break shows only with something after it; this one is never saved */
    }
    function text(root) {  /* the source text of a box or of a piece of it */
      var out = '';
      (function walk(n) {
        n.childNodes.forEach(function (c) {
          if (c.nodeType === 3) out += c.data.replace(/\u00a0/g, ' ');
          else if (c.classList && c.classList.contains('edpic')) out += c.getAttribute('data-src');
          else if (c.nodeName === 'BR') { if (c !== box.lastChild) out += '\n'; }
          else { if ((c.nodeName === 'DIV' || c.nodeName === 'P') && out && out.slice(-1) !== '\n') out += '\n'; walk(c); }
        });
      })(root);
      return out;
    }
    function offsetOf(node, off) { var r = document.createRange(); r.setStart(box, 0); r.setEnd(node, off); var d = document.createElement('div'); d.appendChild(r.cloneContents()); return text(d).length; }
    var last = null;  /* the selection as last seen inside the box, for a toolbar button that takes the focus away */
    function sel() {
      var s0 = window.getSelection();
      if (!s0.rangeCount || !box.contains(s0.anchorNode)) { if (last) return last.slice(); var n = text(box).length; return [n, n]; }
      var r = s0.getRangeAt(0), a = offsetOf(r.startContainer, r.startOffset), b = offsetOf(r.endContainer, r.endOffset); return [Math.min(a, b), Math.max(a, b)];
    }
    function point(at) {  /* a source offset as a place in the box; inside a picture's token means after the picture */
      var left = Math.max(0, at), kids = box.childNodes;
      for (var i = 0; i < kids.length; i++) {
        var c = kids[i], len = c.nodeType === 3 ? c.data.length : c.classList && c.classList.contains('edpic') ? c.getAttribute('data-src').length : c.nodeName === 'BR' && c !== box.lastChild ? 1 : 0;
        if (c.nodeType === 3 && left <= len) return [c, left];
        if (left === 0) return [box, i];
        if (left < len) return [box, i + 1];
        left -= len;
      }
      return [box, Math.max(0, kids.length - 1)];
    }
    function select(a, b, scroll) {
      var r = document.createRange(), p0 = point(a), p1 = point(b == null ? a : b);
      r.setStart(p0[0], p0[1]); r.setEnd(p1[0], p1[1]);
      box.focus({ preventScroll: true }); var s1 = window.getSelection(); s1.removeAllRanges(); s1.addRange(r); last = [a, b == null ? a : b];
      if (!scroll) return;
      var c = r.cloneRange(); c.collapse(true); var rect = c.getBoundingClientRect(); if (!rect.height) rect = (p0[0].nodeType === 1 ? p0[0] : p0[0].parentNode).getBoundingClientRect();
      if (rect.height) window.scrollBy({ top: rect.top - window.innerHeight / 2 });  /* the caret in the middle of the screen */
    }
    function caret(at) { select(at, at, true); }
    /* a finished selection shows the pictures inside it as their tokens, so they can be copied, cut, moved or edited as
       text; the rest of the box stays as it is. A plain caret again shows the pictures. The switch waits for the
       selection to be done (the button or key let go), because the layout changes under it. */
    var raw = false;
    function toRaw() {
      var se = sel(), r = window.getSelection().getRangeAt(0), hit = Array.prototype.filter.call(box.querySelectorAll('.edpic'), function (sp) { return r.intersectsNode(sp); });
      if (!hit.length) return;
      hit.forEach(function (sp) { sp.replaceWith(document.createTextNode(sp.getAttribute('data-src'))); });
      box.normalize(); raw = true; select(se[0], se[1]);  /* a token is as long as the picture counted, so the offsets hold */
    }
    function toRich() { var se = sel(), v = text(box); raw = false; set(v); select(se[0], se[1]); }
    function settle() {
      var s0 = window.getSelection(); if (!s0.rangeCount || !box.contains(s0.anchorNode)) return;
      last = sel();
      if (!s0.isCollapsed && box.querySelector('.edpic')) toRaw();
      else if (s0.isCollapsed && raw) toRich();
    }
    document.addEventListener('selectionchange', function () { var s0 = window.getSelection(); if (s0.rangeCount && box.contains(s0.anchorNode)) last = sel(); });
    ['mouseup', 'touchend', 'keyup'].forEach(function (t) { box.addEventListener(t, function () { setTimeout(settle, 0); }); });
    document.addEventListener('mouseup', function (e) { if (!box.contains(e.target)) setTimeout(settle, 0); });  /* a drag that ends outside the box */
    box.addEventListener('blur', function () { if (raw) { raw = false; set(text(box)); } });
    box.addEventListener('copy', function (e) { var s0 = window.getSelection(); if (!s0.rangeCount) return; var d = document.createElement('div'); d.appendChild(s0.getRangeAt(0).cloneContents()); e.clipboardData.setData('text/plain', text(d)); e.preventDefault(); });  /* pictures copy as their tokens */
    function tidy() {  /* a pasted or typed token becomes its picture, and rich mode's blocks become plain line breaks */
      if (raw) return;
      var messy = Array.prototype.some.call(box.childNodes, function (c) { return c.nodeType === 1 && !(c.classList.contains('edpic') || c.nodeName === 'BR') || c.nodeType === 3 && /\[\[photos?:[^\]|]+\]\]/.test(c.data); });
      if (!messy) return; var at = sel()[0]; set(text(box)); select(at, at);
    }
    /* undo and redo: the box rewrites itself (a picture taken out, a token turned into its picture), which the browser's own
       history cannot follow, so the box keeps its own: each change is a step, typing within a moment is one step */
    var hist = [], hi = -1, lastT = 0;
    function record(kind) {
      var v = text(box), se = sel(), typing = /^(insertText|deleteContent)/.test(kind || '');
      if (hi >= 0 && hist[hi].v === v) { hist[hi].se = se; return; }
      if (typing && hist[hi] && hist[hi].typing && Date.now() - lastT < 800) hist[hi] = { v: v, se: se, typing: true };
      else { hist.splice(hi + 1); hist.push({ v: v, se: se, typing: typing }); hi = hist.length - 1; }
      if (hist.length > 200) { hist.shift(); hi--; }
      lastT = Date.now();
    }
    function go(step) {
      var k = hi + step; if (k < 0 || k >= hist.length) return;
      hi = k; raw = false; set(hist[k].v); select(hist[k].se[0], hist[k].se[1], true); lastT = 0;
    }
    box.addEventListener('keydown', function (e) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      var k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); go(e.shiftKey ? 1 : -1); }
      else if (k === 'y' && e.ctrlKey && !e.metaKey) { e.preventDefault(); go(1); }
    });
    box.addEventListener('beforeinput', function (e) {  /* the Edit menu's Undo and Redo */
      if (e.inputType === 'historyUndo') { e.preventDefault(); go(-1); } else if (e.inputType === 'historyRedo') { e.preventDefault(); go(1); }
    });
    box.addEventListener('input', function (e) { tidy(); record(e.inputType); });
    box.addEventListener('click', function (e) { var x = e.target.closest('.edx'); if (!x) return; e.preventDefault(); var sp = x.closest('.edpic'); var at = offsetOf(sp, 0); var next = sp.nextSibling; if (next && next.nodeType === 3 && /^ /.test(next.data)) next.data = next.data.slice(1); sp.remove(); select(at, at); record('remove'); });  /* the caret where the picture was, and the view stays put */
    set(value); hist = [{ v: text(box), se: [0, 0], typing: false }]; hi = 0;
    return { el: box, get value() { return text(box); }, set value(v) { set(v); record('set'); }, sel: sel, caret: caret };
  }
  /* the editor: the day's paragraphs, blank lines between them; body.editing hides the dot rail meanwhile */
  function editing() { document.body.classList.toggle('editing', !!document.querySelector('.editor')); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.editbtn'); if (!b || !ME.editor) return;
    var box = b.closest('.stage, [data-section]'), on = box && box.querySelector('.tabs .on');
    openEditor(box, null, on && on.getAttribute('data-tab') === 'tips' ? 'tips' : 'log');  /* the pencil edits the tab that is showing: the log or the tips */
  });
  /* opens (or closes) the day's editor; `at` is a character position in the text to put the caret on */
  function openEditor(st, at, kind) {
    if (!st) return;
    kind = kind === 'tips' ? 'tips' : 'log';
    var isDay = st.hasAttribute('data-day'), n = isDay ? +st.getAttribute('data-day') : st.getAttribute('data-section'), lang = langOf(st);
    var b = isDay ? st.querySelector('.tabs .editbtn') : st.querySelector(':scope > .editbtn'), pane = isDay ? st.querySelector('.pane[data-pane="' + kind + '"]') : st.querySelector('.sectext');
    if (!b || !pane) return;
    var open = st.querySelector('.editor');
    if (open) {
      if (open.getAttribute('data-kind') === kind && at != null) { open._box.caret(at); return; }
      open.remove(); b.classList.remove('on'); st.querySelectorAll('.pane[hidden][data-pane="log"], .pane[hidden][data-pane="tips"]').forEach(function (x) { x.hidden = true; }); editing();
      if (open.getAttribute('data-kind') === kind && at == null) { if (isDay) window.gr52Map.showTab(st, kind); else pane.hidden = false; return; }  /* the same pencil again closes it */
    }
    if (isDay) window.gr52Map.showTab(st, kind);
    var ed = document.createElement('div'); ed.className = 'editor'; ed.setAttribute('data-kind', kind);
    ed.innerHTML = '<div class="row edbar"><button type="button" class="primary" data-act="save">' + T[lang].save + '</button><button type="button" data-act="cancel">' + T[lang].cancel + '</button><button type="button" data-act="pick">' + T[lang].addPic + '</button><span class="msg"></span></div><div class="hint">' + esc(T[lang].editHint) + '</div>';  /* the bar stays in view while the text scrolls */
    ed._orig = textOf(n, lang, kind).join('\n\n');  /* the text as opened: a save without changes only closes */
    var box = ed._box = editBox(ed._orig, lang); ed.insertBefore(box.el, ed.querySelector('.hint'));
    pane.hidden = true; pane.parentNode.insertBefore(ed, pane); b.classList.add('on'); editing();
    if (at != null) box.caret(at);
    ed.addEventListener('click', function (ev) {
      var act = ev.target.closest('[data-act]'); if (!act) return;
      if (act.getAttribute('data-act') === 'cancel' || act.getAttribute('data-act') === 'save' && box.value === ed._orig) { ed.remove(); b.classList.remove('on'); pane.hidden = false; editing(); return; }
      if (act.getAttribute('data-act') === 'save' && !box.value.trim() && !confirm(T[lang].emptyConfirm)) return;
      if (act.getAttribute('data-act') === 'pick') { pickPicture(isDay ? n : null, lang, box); return; }
      var paras = box.value.split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean), texts = {}; texts[lang] = paras;
      var msg = ed.querySelector('.msg'); msg.textContent = '…';
      saveText(n, function () {
        var current = textOf(n, lang, kind).join('\n\n');
        if (current !== ed._orig && current !== paras.join('\n\n')) throw new Error(T[lang].conflict);
        return texts;
      }, lang, kind).then(function () { ed.remove(); b.classList.remove('on'); pane.hidden = false; editing(); }, function (err) { msg.textContent = T[lang].saveFail + ' (' + (err && err.message || err) + ')'; });
    });
  }
  /* long press on the day's text: the editor opens with the caret where the finger was. The rendered paragraph is found
     in the day's source by its words, and the visible offset is walked back through the tokens to a source offset. */
  var TOKEN_OR_TAG = /\[\[([a-z]+):([^\]|]*)(?:\|([^\]]*))?\]\]|<[^>]+>/g;
  function visibleText(para) { return String(para).replace(TOKEN_OR_TAG, function (_, k, q, label) { return k == null ? '' : /^photos?$/.test(k) ? '' : (label != null ? label : q); }); }
  function sourceOffset(para, vis) {
    var re = new RegExp(TOKEN_OR_TAG.source, 'g'), pos = 0, seen = 0, m;
    while ((m = re.exec(para))) {
      var plain = m.index - pos; if (seen + plain >= vis) return pos + (vis - seen); seen += plain;
      var lab = m[1] == null || /^photos?$/.test(m[1]) ? 0 : (m[3] != null ? m[3] : m[2]).length; if (seen + lab > vis) return m.index; seen += lab;
      pos = m.index + m[0].length;
    }
    return Math.min(para.length, pos + Math.max(0, vis - seen));
  }
  function squash(s) { return String(s).replace(/[\s\u200e\u200f]+/g, ' ').replace(/[→←]/g, '').trim(); }
  function editAt(p, x, y) {
    var st = p.closest('.stage, [data-section]'); if (!st) return;
    var kind = p.closest('.pane[data-pane="tips"]') ? 'tips' : 'log';
    var lang = langOf(st), paras = textOf(st.hasAttribute('data-day') ? +st.getAttribute('data-day') : st.getAttribute('data-section'), lang, kind);
    var node = null, off = 0;
    try { if (document.caretPositionFromPoint) { var cp = document.caretPositionFromPoint(x, y); if (cp) { node = cp.offsetNode; off = cp.offset; } } else if (document.caretRangeFromPoint) { var cr = document.caretRangeFromPoint(x, y); if (cr) { node = cr.startContainer; off = cr.startOffset; } } } catch (e) { }
    var inP = 0; if (node && p.contains(node)) { var r = document.createRange(); r.setStart(p, 0); r.setEnd(node, off); inP = squash(r.toString()).length; }
    var head = squash(p.textContent).slice(0, 40), idx = -1, segStart = 0, total = 0;
    for (var i = 0; i < paras.length && idx < 0; i++) { var vis = squash(visibleText(paras[i])); var k = head ? vis.indexOf(head) : -1; if (k >= 0) { idx = i; segStart = k; } }
    if (idx < 0) { openEditor(st, 0, kind); return; }
    for (var j = 0; j < idx; j++) total += paras[j].length + 2;
    openEditor(st, total + sourceOffset(paras[idx], segStart + inP), kind);
  }
  /* the picker: the day's pictures in a grid; one tap puts its token where the cursor is */
  function pickPicture(n, lang, box) {
    var list = photos.filter(function (p) { return n == null || dayOf(p) == null || dayOf(p) === n; }), used = box.value;  /* the intro and outro may use any picture */
    var sh = sheetWrap.querySelector('.sheet'); sh.setAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
    sh.innerHTML = '<div class="who"><span>' + esc(T[lang].pickHint) + '</span></div><div class="pick">' + list.map(function (p) { return '<a href="#" data-pick="' + esc(p.id) + '" class="' + (used.indexOf('[[photo:' + p.id + ']]') >= 0 ? 'used' : '') + '" title="' + esc(caption(p, lang) || when(p)) + '"><img src="' + small(p) + '" alt="" loading="lazy"></a>'; }).join('') + '</div><button type="button" data-k="cancel" class="cancel">' + T[lang].cancel + '</button>';
    showSheet();
    sh.onclick = function (ev) {
      var a = ev.target.closest('a[data-pick]');
      if (a) {
        ev.preventDefault(); hideSheet();
        var tok = '[[photo:' + a.getAttribute('data-pick') + ']]', se = box.sel(), v = box.value, before = v.slice(0, se[0]), after = v.slice(se[1]);
        /* right after a picture: beside it, on the same line; anywhere else: a line of its own */
        var beside = /\]\][ \t]*$/.test(before), ins;
        if (beside) ins = (/[ \t]$/.test(before) ? '' : ' ') + tok;
        else ins = (before && !/\n$/.test(before) ? '\n' : '') + tok + (after && !/^\n/.test(after) ? '\n' : '');
        box.value = before + ins + after; box.caret(before.length + ins.length);
        return;
      }
      if (ev.target.closest('[data-k="cancel"]')) hideSheet();
    };
  }
  /* a picture in or out of the day's text, in every language; a hidden picture; a caption */
  var PHOTO_TOKEN = function (id) { return new RegExp('\\s*\\[\\[photo:' + id + '\\]\\]', 'g'); };
  function inLog(n, id) { return Object.keys(DAYS[n] ? DAYS[n].text || {} : {}).concat(Object.keys(EDITS.days[n] && EDITS.days[n].text || {})).some(function (lang) { return dayText(n, lang).some(function (p) { return p.indexOf('[[photo:' + id + ']]') >= 0; }); }); }
  function togglePhoto(n, id, on, lang) {
    return saveText(n, function () {
      var texts = {};
      Object.keys(T).forEach(function (l) {
        var paras = dayText(n, l).map(function (p) { return p.replace(PHOTO_TOKEN(id), ''); }).map(function (p) { return p.trim(); }).filter(Boolean);
        if (on) { if (paras.length) paras[paras.length - 1] += ' [[photo:' + id + ']]'; else paras.push('[[photo:' + id + ']]'); }
        texts[l] = paras;
      });
      return texts;
    }, lang);
  }
  function setHidden(id, hide, lang) { return postEdit({ photo: id, hide: hide }, lang).then(function () { indexPhotos(Object.values(byId)); render(); }); }
  function editCaption(id, lang) {
    var p = byId[id]; if (!p) return;
    var c = prompt(T[lang].captionPrompt, caption(p, lang)); if (c == null) return;
    var cap = {}; cap[lang] = c;
    return postEdit({ photo: id, caption: cap }, lang).then(render);
  }
  /* long press (or right click) on a picture opens the sheet */
  sheetWrap.addEventListener('click', function (e) { if (e.target === sheetWrap) hideSheet(); });
  /* a picture's place: the day's map comes up with a bar over it, and a tap on the map is the spot, saved for everyone */
  function setPlace(id, n, lang) {
    var G = window.gr52Map, p = byId[id]; if (!G || !p) return;
    if (n != null) G.openDay(n); else G.ensureVisible();
    setTimeout(function () {  /* the map box moves and redraws first */
      var app = G.app(visibleLang()); if (!app) return;
      var map = app.map, pos = place(p), el = map.getContainer();
      app.redraw(); if (pos) map.setView([pos.lat, pos.lon], Math.max(map.getZoom(), 14));
      var bar = document.createElement('div'); bar.className = 'placebar'; bar.setAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
      bar.innerHTML = '<img src="' + small(p) + '" alt=""><span>' + esc(T[lang].placeHint) + '</span><button type="button">' + esc(T[lang].cancel) + '</button>';
      document.body.appendChild(bar); el.classList.add('picking');
      function end() { map.off('click', onTap); bar.remove(); el.classList.remove('picking'); }
      function onTap(e) {
        end();
        postEdit({ photo: id, lat: e.latlng.lat, lon: e.latlng.lng }, lang).then(function () { render(); app.focus('ll:' + e.latlng.lat.toFixed(5) + ',' + e.latlng.lng.toFixed(5)); })
          .catch(function (err) { alert(T[lang].saveFail + ' (' + (err && err.message || err) + ')'); });
      }
      map.on('click', onTap); bar.querySelector('button').onclick = end;
    }, 450);
  }
  function openSheet(a) {
    var id = a.getAttribute('data-photo'), p = byId[id]; if (!p) return;
    var st = a.closest('.stage'), lang = langOf(a), n = st ? +st.getAttribute('data-day') : dayOf(p), hidden = !!(over[id] && over[id].hide), inline = !!a.closest('.photoref'), items = [];
    if (n != null && !hidden) items.push({ k: inline || inLog(n, id) ? 'remove' : 'add', t: T[lang][inline || inLog(n, id) ? 'removeLog' : 'addLog'] });
    items.push({ k: 'caption', t: T[lang].captionEdit });
    var pos = window.gr52Data ? place(p) : null; items.push({ k: 'place', t: T[lang][pos && !pos.est ? 'movePlace' : 'setPlace'] });  /* an estimated place counts as none */
    items.push({ k: coverId() === id ? 'uncover' : 'cover', t: T[lang][coverId() === id ? 'uncover' : 'cover'] });
    items.push({ k: hidden ? 'unhide' : 'hide', t: T[lang][hidden ? 'unhide' : 'hide'], cls: hidden ? '' : 'danger' });
    items.push({ k: 'cancel', t: T[lang].cancel, cls: 'cancel' });
    var sh = sheetWrap.querySelector('.sheet'); sh.setAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
    sh.innerHTML = '<div class="who"><img src="' + small(p) + '" alt=""><span>' + esc(caption(p, lang) || when(p) || id) + '</span></div>' + items.map(function (it) { return '<button type="button" data-k="' + it.k + '" class="' + (it.cls || '') + '">' + esc(it.t) + '</button>'; }).join('');
    showSheet();
    sh.onclick = function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return; var k = b.getAttribute('data-k'); hideSheet();
      var done = null;
      if (k === 'add') done = togglePhoto(n, id, true, lang); else if (k === 'remove') done = togglePhoto(n, id, false, lang);
      else if (k === 'hide') done = setHidden(id, true, lang); else if (k === 'unhide') done = setHidden(id, false, lang);
      else if (k === 'caption') done = editCaption(id, lang);
      else if (k === 'place') setPlace(id, n, lang);
      else if (k === 'cover') done = postEdit({ cover: id }, lang).then(function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
      else if (k === 'uncover') done = postEdit({ cover: null }, lang);
      if (done) done.catch(function (err) { alert(T[lang].saveFail + ' (' + (err && err.message || err) + ')'); });
    };
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.lk.multi'); if (!a) return;
    e.preventDefault(); e.stopPropagation();
    var lang = langOf(a), specs = []; try { specs = JSON.parse(a.getAttribute('data-links')); } catch (err) { }
    var sh = sheetWrap.querySelector('.sheet'); sh.setAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
    sh.innerHTML = '<div class="who"><span>' + esc(a.textContent) + '</span></div><div class="chips">' + specs.map(function (sp) {
      var t = T[lang][sp.k === 'map' ? 'onMap' : sp.k === 'gmaps' ? 'inGmaps' : 'openUrl'];
      return sp.k === 'map' ? '<a href="?map=' + esc(sp.q) + '" class="lk k-map" data-go="' + esc(sp.q) + '"><i class="ic-map"></i>' + t + '</a>' : '<a href="' + linkHref(sp) + '" class="lk k-' + sp.k + '" target="_blank" rel="noopener"><i class="ic-' + sp.k + '"></i>' + t + '</a>';
    }).join('') + '</div><button type="button" data-k="cancel" class="cancel">' + T[lang].cancel + '</button>';
    showSheet();
    sh.onclick = function (ev) {
      var g = ev.target.closest('a[data-go]'); if (g) { ev.preventDefault(); leaveQuietly(); if (window.gr52Nav) window.gr52Nav.go(g.getAttribute('data-go'), a); return; }
      if (ev.target.closest('a.lk')) { hideSheet(); return; }
      if (ev.target.closest('[data-k="cancel"]')) hideSheet();
    };
  }, true);
  var pressTimer = null, pressed = null, pressStart = null, pressEnd = 0;
  function pressTarget(e) { if (!ME.editor) return null; var a = e.target.closest && e.target.closest('a[data-photo]'); return a && !a.closest('#lightbox') && !a.closest('.leaflet-popup') ? a : null; }
  function textTarget(e) { if (!ME.editor) return null; var p = e.target.closest && e.target.closest('.pane[data-pane="log"] p, .pane[data-pane="tips"] p, .sectext p'); var box = p && p.closest('.stage, [data-section]'); return p && box && !e.target.closest('a, .photoref, .editor') && box.querySelector('.editbtn') ? p : null; }
  var lastPointer = 'mouse';
  document.addEventListener('pointerdown', function (e) {
    lastPointer = e.pointerType || 'mouse';
    var a = pressTarget(e), p = a ? null : textTarget(e); if ((!a && !p) || e.button > 0) return;
    pressed = null; pressStart = [e.clientX, e.clientY]; var x = e.clientX, y = e.clientY;
    if (p && lastPointer !== 'mouse') p.closest('.pane, .sectext').classList.add('pressing');  /* no text selection while the finger rests */
    clearTimeout(pressTimer); pressTimer = setTimeout(function () { pressed = a || p; if (a) openSheet(a); else editAt(p, x, y); }, 550);
  }, true);
  document.addEventListener('pointermove', function (e) { if (pressTimer && pressStart && Math.hypot(e.clientX - pressStart[0], e.clientY - pressStart[1]) > 12) { clearTimeout(pressTimer); pressTimer = null; } }, true);
  ['pointerup', 'pointercancel'].forEach(function (t) { document.addEventListener(t, function () { clearTimeout(pressTimer); pressTimer = null; if (pressed) pressEnd = Date.now(); document.querySelectorAll('.pane.pressing, .sectext.pressing').forEach(function (el) { el.classList.remove('pressing'); }); }, true); });
  /* the click that follows a long press is swallowed, but only the one right after it: a tap outside the sheet a moment later must close it */
  document.addEventListener('click', function (e) { var swallow = pressed && Date.now() - pressEnd < 500; pressed = null; if (swallow) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('contextmenu', function (e) {
    var a = pressTarget(e); if (a) { e.preventDefault(); clearTimeout(pressTimer); pressTimer = null; openSheet(a); return; }
    var p = lastPointer !== 'mouse' ? textTarget(e) : null; if (p) { e.preventDefault(); clearTimeout(pressTimer); pressTimer = null; pressed = p; pressEnd = Date.now(); editAt(p, e.clientX, e.clientY); }  /* the phone's own long press, ahead of our timer */
  });

  /* ---- weather history: the night spot and the day's high point on that date (ERA5) ---- */
  var ARCHIVE = 'https://archive-api.open-meteo.com/v1/archive';
  function lsGet(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function dayGeometry(n) {
    var G = window.gr52Map, D = window.gr52Data; if (!D) return null;
    var night = G.nightOf(n) || (n === 0 ? null : G.nights().filter(function (x) { return /^FINISH/.test(x.w.name); }).map(function (x) { return x.w; })[0]);
    if (!night) return null;
    var pts = [{ lat: night.lat, lon: night.lon, ele: night.ele != null ? night.ele : (G.nearest(night).pt.ele || 0) }];
    var r = G.dayRange(n);
    if (r && r.to - r.from > 200) { var hi = null; D.route.pts.forEach(function (p) { if (p.d >= r.from && p.d <= r.to && p.ele != null && (!hi || p.ele > hi.ele)) hi = p; }); if (hi) pts.push({ lat: hi.lat, lon: hi.lon, ele: hi.ele }); }
    return pts;
  }
  function dropWx(box) { var st = box.closest('.stage'), tab = st.querySelector('[data-tab="wx"]'); if (tab && tab.classList.contains('on')) window.gr52Map.showTab(st, 'log'); if (tab) tab.remove(); box.closest('.pane').remove(); }
  function drawHours(canvas, loc, date) {
    var hs = []; loc.hourly.time.forEach(function (t, i) { if (t.indexOf(date) === 0) hs.push({ h: +t.slice(11, 13), temp: loc.hourly.temperature_2m[i], rain: loc.hourly.precipitation[i] || 0 }); });
    var dpr = window.devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !hs.length) return;
    canvas.width = W * dpr; canvas.height = H * dpr; var c = canvas.getContext('2d'); c.scale(dpr, dpr); c.direction = 'ltr';
    var cs = getComputedStyle(document.documentElement), ink = cs.getPropertyValue('--ink').trim(), muted = cs.getPropertyValue('--muted').trim(), line = cs.getPropertyValue('--line').trim(), lake = cs.getPropertyValue('--lake').trim();
    var L0 = 34, R0 = 30, T0 = 8, B0 = 18, temps = hs.map(function (r) { return r.temp; }).filter(function (v) { return v != null; });
    var tMin = Math.floor(Math.min.apply(null, temps) / 5) * 5 - 5, tMax = Math.ceil(Math.max.apply(null, temps) / 5) * 5 + 5, pMax = Math.max(2, Math.max.apply(null, hs.map(function (r) { return r.rain; })));
    var x = function (h) { return L0 + h / 23 * (W - L0 - R0); }, y = function (t) { return T0 + (1 - (t - tMin) / (tMax - tMin)) * (H - T0 - B0); }, yP = function (p) { return H - B0 - p / pMax * (H - T0 - B0) * 0.6; };
    c.clearRect(0, 0, W, H); c.strokeStyle = line; c.fillStyle = muted; c.font = '10px IBM Plex Mono, monospace'; c.lineWidth = 1;
    for (var h = 0; h <= 23; h += 3) { c.beginPath(); c.moveTo(x(h), T0); c.lineTo(x(h), H - B0); c.stroke(); c.textAlign = 'center'; c.fillText(h + ':00', x(h), H - 5); }
    c.textAlign = 'right'; c.fillText(tMax + '°', L0 - 4, y(tMax) + 4); c.fillText(tMin + '°', L0 - 4, y(tMin) + 4); c.textAlign = 'left'; c.fillText(pMax.toFixed(0) + ' mm', W - R0 + 4, yP(pMax) + 4);
    hs.forEach(function (r) { if (r.rain > 0) { c.fillStyle = lake; c.globalAlpha = .55; c.fillRect(x(r.h) - 3, yP(r.rain), 6, H - B0 - yP(r.rain)); c.globalAlpha = 1; } });
    c.beginPath(); var started = false; hs.forEach(function (r) { if (r.temp == null) return; if (!started) { c.moveTo(x(r.h), y(r.temp)); started = true; } else c.lineTo(x(r.h), y(r.temp)); }); c.strokeStyle = ink; c.lineWidth = 1.6; c.stroke();
  }
  function renderWx(box, locs, pts, date) {
    var lang = langOf(box), L0 = T[lang], N = locs[0], H = locs[1], iN = N.daily.time.indexOf(date);
    if (iN < 0 || N.daily.temperature_2m_max[iN] == null) return false;
    function row(k, loc, ele) { var i = loc.daily.time.indexOf(date); return '<span><span class="wxk">' + k + '</span> ' + Math.round(ele) + ' m: <b>' + Math.round(loc.daily.temperature_2m_min[i]) + '–' + Math.round(loc.daily.temperature_2m_max[i]) + ' °C</b>, ' + (L0.codes[loc.daily.weather_code[i]] || loc.daily.weather_code[i] || '') + '</span>'; }
    var rows = [row(L0.night, N, pts[0].ele)];
    if (H) rows.push(row(L0.high, H, pts[1].ele));
    var src = H || N, i = src.daily.time.indexOf(date);
    rows.push('<span><span class="wxk">' + L0.rain + '</span> ' + (src.daily.precipitation_sum[i] || 0).toFixed(1) + ' mm</span>');
    rows.push('<span><span class="wxk">' + L0.gusts + '</span> ' + Math.round(src.daily.wind_gusts_10m_max[i] || 0) + ' km/h</span>');
    if (N.daily.sunrise && N.daily.sunrise[iN]) rows.push('<span><span class="wxk">' + L0.sun + '</span> ' + N.daily.sunrise[iN].slice(11) + '–' + N.daily.sunset[iN].slice(11) + '</span>');
    box.innerHTML = '<div class="wxrow">' + rows.join('') + '</div><canvas class="wxhist"></canvas><div class="wxlegend">' + L0.hourly + ' · ' + L0.source + '</div>';
    var cv = box.querySelector('canvas'); function draw() { if (cv.clientWidth) drawHours(cv, src, date); }
    draw(); box.closest('.stage').addEventListener('trek:wxshown', draw); window.addEventListener('resize', draw);
    return true;
  }
  function weather() {
    document.querySelectorAll('.wxh[data-day]').forEach(function (box) {
      var n = +box.getAttribute('data-day'), date = box.closest('.stage').getAttribute('data-date'), pts = dayGeometry(n);
      if (!pts || !date) { dropWx(box); return; }
      var key = (TREK.slug || 'trek') + '-logwx-' + n + '-' + date, cached = lsGet(key);
      function paint(locs) { if (!renderWx(box, locs, pts, date)) dropWx(box); }
      if (cached) { paint(cached); return; }
      var u = ARCHIVE + '?latitude=' + pts.map(function (p) { return p.lat.toFixed(4); }).join(',') + '&longitude=' + pts.map(function (p) { return p.lon.toFixed(4); }).join(',') + '&elevation=' + pts.map(function (p) { return Math.round(p.ele); }).join(',')
        + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_gusts_10m_max,sunrise,sunset&hourly=temperature_2m,precipitation&timezone=' + encodeURIComponent(TREK.timezone || 'auto') + '&wind_speed_unit=kmh&start_date=' + date + '&end_date=' + date;
      fetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) { var locs = Array.isArray(j) ? j : [j]; if (locs[0].daily.temperature_2m_max[0] != null) lsSet(key, locs); paint(locs); }).catch(function () { dropWx(box); });
    });
  }

  /* ---- upload: into the site's kitshn uploads, three at a time, then the index is re-read.
     A zip (a Google Photos album download, for one) is unpacked here entry by entry; a picture's
     sidecar JSON, when the zip has one, supplies the place and time the picture itself may lack. ---- */
  var IMG = /\.(jpe?g|png|heic|heif|webp|avif|tiff?)$/i, VID = /\.(mp4|mov|m4v|webm|3gp|mkv)$/i;
  function localStamp(epoch) {
    /* the picture's own time is local; a sidecar epoch becomes local time in the trek's zone */
    try { var parts = new Intl.DateTimeFormat('en-GB', { timeZone: TREK.timezone && TREK.timezone !== 'auto' ? TREK.timezone : undefined, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(new Date(epoch * 1000)), o = {}; parts.forEach(function (p) { o[p.type] = p.value; }); return o.year + '-' + o.month + '-' + o.day + 'T' + (o.hour === '24' ? '00' : o.hour) + ':' + o.minute + ':' + o.second; } catch (e) { return null; }
  }
  function sidecarFields(meta) {
    var f = {}, g = meta && (meta.geoDataExif && meta.geoDataExif.latitude ? meta.geoDataExif : meta.geoData);
    if (g && (g.latitude || g.longitude)) { f.lat = g.latitude; f.lon = g.longitude; if (g.altitude) f.alt = g.altitude; }
    var t = meta && meta.photoTakenTime && meta.photoTakenTime.timestamp; if (t) { var s = localStamp(+t); if (s) f.taken = s; }
    return f;
  }
  /* zip.min.js is 73 KB that only an editor's Google Takeout upload needs, so it loads then */
  function loadZip() {
    if (window.zip) return Promise.resolve();
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = '/vendor/zip.min.js'; s.onload = ok; s.onerror = function () { no(new Error('zip support did not load')); }; document.head.appendChild(s); });
  }
  function unzip(file, onEntry) { return loadZip().then(function () { return unzipNow(file, onEntry); }); }
  function unzipNow(file, onEntry) {
    var reader = new zip.ZipReader(new zip.BlobReader(file));
    return reader.getEntries().then(function (entries) {
      var metas = {}, pics = [];
      entries.forEach(function (e) { if (e.directory || /(^|\/)(__MACOSX|\.)/.test(e.filename)) return; var base = e.filename.split('/').pop(); if (/\.json$/i.test(base)) metas[base.toLowerCase()] = e; else if (IMG.test(base) || VID.test(base)) pics.push(e); });
      function metaFor(base) {
        var b = base.toLowerCase(), stem = b.replace(/\.[^.]+$/, ''), keys = Object.keys(metas);
        var k = keys.filter(function (x) { return x === b + '.json' || x === b + '.supplemental-metadata.json' || x === stem + '.json' || (x.indexOf(b + '.') === 0 && /\.json$/.test(x)); })[0];
        return k ? metas[k].getData(new zip.TextWriter()).then(function (t) { try { return JSON.parse(t); } catch (e) { return null; } }) : Promise.resolve(null);
      }
      var i = 0;
      return (function step() {
        if (i >= pics.length) return reader.close().then(function () { return pics.length; });
        var e = pics[i++], base = e.filename.split('/').pop();
        return Promise.all([e.getData(new zip.BlobWriter()), metaFor(base)]).then(function (r) { return onEntry(new File([r[0]], base), sidecarFields(r[1]), i, pics.length); }).then(step);
      })();
    });
  }
  /* ---- the browser does what the old uploader service did: it reads the time and place, makes the sizes the page
     shows (2000 px, 800 px, a 200 px square for the map), and sends them to the site's uploads, with one row of the
     collection `photos` per item. The row id is <user>-<id>, and the id is the start of the file's SHA-1, as before.
     Known limits: a video goes up as it was taken (no web copy; at most MAX_BYTES), and a picture's original stays on
     the phone. Revisit when kitshn can run a media job for a site. ---- */
  var MAX_BYTES = 100 * 1024 * 1024;  /* uploads.maxBytes in kitshn.recipe.ts */
  function sha1Id(buf) {
    return crypto.subtle.digest('SHA-1', buf).then(function (d) { return Array.prototype.map.call(new Uint8Array(d), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('').slice(0, 12); });
  }
  /* HEIC/HEIF store an EXIF item with a variable offset before its TIFF header.
     Look for either byte order in the container. Skip false matches in compressed data. */
  function heifInfo(buf) {
    var bytes = new Uint8Array(buf), v = new DataView(buf);
    for (var i = bytes.indexOf(42, 8); i !== -1 && i + 5 < bytes.length; i = bytes.indexOf(42, i + 1)) {
      var start = v.getUint32(i - 2) === 0x49492A00 ? i - 2 : v.getUint32(i - 3) === 0x4D4D002A ? i - 3 : -1;
      if (start < 0) continue;
      try {
        var info = tiffInfo(v, start);
        if (info.taken || info.lat != null) return info;
      } catch (e) { }
    }
    return {};
  }
  /* Read EXIF before native decoding strips the metadata. */
  function exifOf(buf) {
    try {
      var v = new DataView(buf), off = 2;
      if (v.byteLength >= 12 && v.getUint32(4) === 0x66747970) return heifInfo(buf);  /* ftyp */
      if (v.getUint16(0) !== 0xFFD8) return {};
      while (off + 10 <= v.byteLength) {
        var marker = v.getUint16(off);
        if (marker === 0xFFE1 && v.getUint32(off + 4) === 0x45786966) return tiffInfo(v, off + 10);
        if ((marker & 0xFF00) !== 0xFF00 || marker === 0xFFDA) return {};
        off += 2 + v.getUint16(off + 2);
      }
    } catch (e) { }
    return {};
  }
  function tiffInfo(v, t) {
    var le = v.getUint16(t) === 0x4949, out = {};
    function u16(o) { return v.getUint16(t + o, le); }
    function u32(o) { return v.getUint32(t + o, le); }
    function dir(o) { var tags = {}, n = u16(o); for (var i = 0; i < n; i++) tags[u16(o + 2 + i * 12)] = o + 2 + i * 12; return tags; }
    function ascii(e) { var n = u32(e + 4), o = n > 4 ? u32(e + 8) : e + 8, s = ''; for (var i = 0; i < n - 1; i++) s += String.fromCharCode(v.getUint8(t + o + i)); return s; }
    function rat(e, i) { var o = u32(e + 8) + i * 8; return u32(o) / u32(o + 4); }
    var ifd0 = dir(u32(4)), exif = ifd0[0x8769] ? dir(u32(ifd0[0x8769] + 8)) : {}, gps = ifd0[0x8825] ? dir(u32(ifd0[0x8825] + 8)) : {};
    var te = exif[0x9003] || exif[0x9004] || ifd0[0x0132], s = te ? ascii(te) : '';
    if (/^\d{4}:\d\d:\d\d \d\d:\d\d:\d\d/.test(s)) out.taken = s.slice(0, 4) + '-' + s.slice(5, 7) + '-' + s.slice(8, 10) + 'T' + s.slice(11, 19);
    if (gps[2] && gps[4]) {
      var lat = rat(gps[2], 0) + rat(gps[2], 1) / 60 + rat(gps[2], 2) / 3600, lon = rat(gps[4], 0) + rat(gps[4], 1) / 60 + rat(gps[4], 2) / 3600;
      if (gps[1] && ascii(gps[1]) === 'S') lat = -lat;
      if (gps[3] && ascii(gps[3]) === 'W') lon = -lon;
      if (isFinite(lat) && isFinite(lon) && (lat || lon)) { out.lat = Math.round(lat * 1e6) / 1e6; out.lon = Math.round(lon * 1e6) / 1e6; }
      if (gps[6]) { var alt = rat(gps[6], 0); if (isFinite(alt)) out.alt = Math.round(gps[5] && v.getUint8(t + gps[5] + 8) === 1 ? -alt : alt); }
    }
    return out;
  }
  /* a video's time (mvhd, seconds since 1904, UTC → the trek's local time) and place (an ISO 6709 string that phones
     write into moov); {} when the file is not MP4 or QuickTime */
  function videoInfo(f) {
    function box(at) { return f.slice(at, at + 16).arrayBuffer().then(function (b) { var v = new DataView(b); if (b.byteLength < 8) return null; var size = v.getUint32(0), type = String.fromCharCode(v.getUint8(4), v.getUint8(5), v.getUint8(6), v.getUint8(7)); if (size === 1 && b.byteLength >= 16) size = v.getUint32(8) * 4294967296 + v.getUint32(12); return size >= 8 ? { at: at, size: size, type: type } : null; }); }
    function find(at) { return at + 8 > f.size ? Promise.resolve(null) : box(at).then(function (b) { return !b ? null : b.type === 'moov' ? b : find(at + b.size); }); }
    return find(0).then(function (moov) {
      if (!moov || moov.size > 32 * 1024 * 1024) return {};
      return f.slice(moov.at, moov.at + moov.size).arrayBuffer().then(function (buf) {
        var bytes = new Uint8Array(buf), out = {}, text = '';
        for (var i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i]);
        var m = text.indexOf('mvhd');
        if (m > 0) { var v = new DataView(buf, m + 4), secs = v.getUint8(0) === 1 ? v.getUint32(4) * 4294967296 + v.getUint32(8) : v.getUint32(4); if (secs > 0) out.taken = localStamp(secs - 2082844800); }
        var g = /([+-]\d{1,2}\.\d+)([+-]\d{1,3}\.\d+)/.exec(text);
        if (g) { out.lat = Math.round(+g[1] * 1e6) / 1e6; out.lon = Math.round(+g[2] * 1e6) / 1e6; }
        return out;
      });
    }).catch(function () { return {}; });
  }
  /* a still as a JPEG, at most max px on the long side, or the middle square when square */
  function jpeg(still, max, square, quality) {
    var sw = still.width, sh = still.height, sx = 0, sy = 0;
    if (square) { var side = Math.min(sw, sh); sx = (sw - side) / 2; sy = (sh - side) / 2; sw = sh = side; }
    var scale = Math.min(1, max / Math.max(sw, sh)), c = document.createElement('canvas');
    c.width = Math.round(sw * scale); c.height = Math.round(sh * scale);
    var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(still, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok({ blob: b, canvas: c }); else no(new Error('JPEG')); }, 'image/jpeg', quality); });
  }
  /* a frame of the video at 1 s (or its middle when shorter), and its length */
  function frameOf(f) {
    return new Promise(function (ok, no) {
      var url = URL.createObjectURL(f), v = document.createElement('video'), timer = setTimeout(function () { done(new Error('timeout')); }, 30000);
      function done(err, val) {
        if (timer === null) { if (val) val.still.close(); return; }
        clearTimeout(timer); timer = null;
        v.onloadedmetadata = v.onseeked = v.onerror = null;
        URL.revokeObjectURL(url); v.removeAttribute('src');
        if (err) no(err); else ok(val);
      }
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.onloadedmetadata = function () { v.currentTime = Math.min(1, (v.duration || 0) / 2); };
      v.onseeked = function () { createImageBitmap(v).then(function (bmp) { done(null, { still: bmp, dur: isFinite(v.duration) ? Math.round(v.duration * 10) / 10 : null }); }, done); };
      v.onerror = function () { done(new Error('video')); };
      v.src = url;
    });
  }
  /* A ZIP or file picker can omit the type or send a generic one. Inline playback needs video/*. */
  function videoType(name) {
    var ext = (name.split('.').pop() || '').toLowerCase();
    return { mov: 'video/quicktime', webm: 'video/webm', '3gp': 'video/3gpp', mkv: 'video/x-matroska' }[ext] || 'video/mp4';
  }
  /* one picture or video → its row (rec) and the files to send under rec's keys. fields: the sidecar's time and place */
  async function prepare(f, id, buf, fields, lang) {
    var video = VID.test(f.name) || f.type.startsWith('video/');
    if (video && !f.type.startsWith('video/')) f = new File([f], f.name, { type: videoType(f.name) });
    var metadata = video ? videoInfo(f) : exifOf(buf);
    var rec = { id: id, user: USER, name: f.name.slice(0, 80), taken: null, lat: null, lon: null };
    var frame, web;
    try { frame = video ? await frameOf(f) : { still: await createImageBitmap(f) }; }
    catch (e) { throw new Error(T[lang].cannotRead); }
    try { web = await jpeg(frame.still, video ? 1280 : 2000, false, 0.86); }
    finally { frame.still.close(); }
    var info = await metadata;
    /* Prefer the original photo EXIF. Video sidecars already use the trek's local time. */
    ['taken', 'lat', 'lon', 'alt'].forEach(function (k) {
      var mine = info[k], side = (fields || {})[k] == null || fields[k] === '' ? null : (k === 'taken' ? fields[k] : Math.round(+fields[k] * 1e6) / 1e6);
      rec[k] = video ? (side != null ? side : mine != null ? mine : null) : (mine != null ? mine : side);
    });
    if (rec.taken && !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(rec.taken)) rec.taken = null;
    var sizes = await Promise.all([jpeg(web.canvas, 800, false, 0.82), jpeg(web.canvas, 200, true, 0.78)]);
    rec.w = web.canvas.width; rec.h = web.canvas.height;
    var files = { thumb: sizes[0].blob, small: sizes[1].blob, file: video ? f : web.blob };
    if (video) { rec.kind = 'video'; rec.dur = frame.dur; files.poster = web.blob; }
    return { rec: rec, files: files };
  }
  /* a call of kitshn, tried again twice on a network failure or a 5xx */
  function retried(call, tries) {
    return call().catch(function (e) {
      if (tries > 0 && (!e || !e.status || e.status >= 500)) return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return retried(call, tries - 1); });
      throw e;
    });
  }
  /* The caller deletes the IDs left in sent. Keep the files on a match or an unknown
     result. A refusal, a missing row or a competing row leaves our IDs for cleanup. */
  async function publish(col, rowId, rec, sent) {
    rec.uploads = sent.slice();
    var uncertain = false;
    try {
      await retried(function () {
        return col.add(rec, { id: rowId }).catch(function (e) {
          if (!e.status || e.status >= 500) uncertain = true;
          throw e;
        });
      }, 2);
    } catch (e) {
      if (!uncertain) {
        if (e.status === 409 && e.code === 'exists') return 'skip';
        throw e;
      }
      var saved;
      try { saved = (await col.get(rowId)).data; }
      catch (readError) {
        if (readError.status !== 404) sent.length = 0;
        throw e;
      }
      if (!saved || typeof saved.file !== 'string' || !saved.file) { sent.length = 0; throw e; }
      if (saved.file !== rec.file) return 'skip';
    }
    sent.length = 0;
    return 'done';
  }
  async function rowExists(col, rowId) {
    try { await col.get(rowId); return true; }
    catch (e) { if (e.status === 404) return false; throw e; }
  }
  async function send(f, fields, row, lang) {
    function say(s) { row.textContent = f.name + ' · ' + s; }
    var sent = [], k;
    try {
      k = await kit();
      if (!k) throw new Error(T[lang].noSite);
      say(T[lang].preparing);
      if (f.size > MAX_BYTES) throw new Error(T[lang].tooLarge);
      var buf = await f.arrayBuffer(), id = await sha1Id(buf);
      var col = k.collection('photos'), rowId = USER + '-' + id, how = 'skip';
      /* Check the archive and live rows before decoding even a renamed file. */
      if (!byId[id] && !await rowExists(col, rowId)) {
        var item = await prepare(f, id, buf, fields, lang), keys = Object.keys(item.files);
        for (const [i, key] of keys.entries()) {
          say(T[lang].uploading + ' ' + (i + 1) + ' / ' + keys.length);
          const name = key === 'file' && item.rec.kind === 'video' ? f.name : id + { file: '.jpg', poster: '.jpg', thumb: '.t.jpg', small: '.s.jpg' }[key];
          var u = await retried(function () { return k.upload(item.files[key], { filename: name }); }, 2);
          sent.push(u.id); item.rec[key] = u.url;
        }
        how = await publish(col, rowId, item.rec, sent);
      }
      say(how === 'skip' ? T[lang].skipped : T[lang].done);
      return how;
    } catch (e) {
      var err = refused(e, lang); say(T[lang].failed + ' (' + err.message.slice(0, 80) + ')'); row.className = 'bad'; return 'failed';
    } finally {
      await Promise.all(sent.map(function (id) { return k.deleteUpload(id).catch(function () { }); }));
    }
  }
  function pool(items, n, work) {
    /* run work(item) over the list, n at a time, in order of start */
    var i = 0, results = [];
    function next() { if (i >= items.length) return Promise.resolve(); var k = i++; return Promise.resolve(work(items[k], k)).then(function (r) { results[k] = r; return next(); }); }
    var lanes = []; for (var j = 0; j < Math.min(n, items.length); j++) lanes.push(next());
    return Promise.all(lanes).then(function () { return results; });
  }
  var PARALLEL = 3;
  document.querySelectorAll('.upload input[type=file]').forEach(function (input) {
    input.addEventListener('change', function () {
      if (!ME.editor) return;
      var files = Array.prototype.slice.call(input.files), list = input.closest('.upload').querySelector('.uplist'), lang = langOf(input);
      function rowFor(name) { var row = document.createElement('div'); row.textContent = name + ' · ' + T[lang].uploading + ' 0 %'; list.appendChild(row); return row; }
      function summary(row, name, sent, skipped, failed) {
        row.textContent = name + ' · ' + sent + ' ' + T[lang].photos + ' · ' + T[lang].done + (skipped ? ' · ' + skipped + ' ' + T[lang].skipped : '') + (failed ? ' · ' + failed + ' ' + T[lang].failed : '');
      }
      var zips = files.filter(function (f) { return /\.zip$/i.test(f.name); }), pics = files.filter(function (f) { return !/\.zip$/i.test(f.name); });
      pool(pics, PARALLEL, function (f) { return send(f, null, rowFor(f.name), lang); }).then(function (res) {
        function count(status) { return res.filter(function (s) { return s === status; }).length; }
        if (pics.length) summary(rowFor(''), T[lang].photos, count('done'), count('skip'), count('failed'));
        return zips.reduce(function (chain, z) {
          return chain.then(function () {
            var zrow = rowFor(z.name), sent = 0, skipped = 0, failed = 0, queue = [];
            /* the zip is read entry by entry; what the log already has is skipped, the rest goes up three at a time */
            return unzip(z, function (pic, fields, n, total) {
              zrow.textContent = z.name + ' · ' + n + ' / ' + total + (skipped ? ' · ' + skipped + ' ' + T[lang].skipped : '');
              var p = send(pic, fields, rowFor(pic.name), lang).then(function (how) {
                if (how === 'done') sent++; else if (how === 'skip') skipped++; else failed++;
              });
              queue.push(p); p.then(function () { queue.splice(queue.indexOf(p), 1); });
              return queue.length >= PARALLEL ? Promise.race(queue) : null;
            }).then(function () { return Promise.all(queue); })
              .then(function () { summary(zrow, z.name, sent, skipped, failed); }, function (e) { zrow.textContent = z.name + ' · ' + T[lang].failed + ' (' + (e && e.message || e) + ')'; });
          });
        }, Promise.resolve());
      }).then(loadIndex).then(function (records) {
        if (readFailed) showIdentity(identity);
        else { indexPhotos(records); render(); }
      });
      input.value = '';
    });
  });
  function indexPhotos(records) {
    byId = Object.create(null); photos = []; hiddenPics = [];
    records.forEach(function (p) { if (p && p.id) byId[p.id] = p; });
    Object.values(byId).sort(function (a, b) {
      var x = a.taken || '9', y = b.taken || '9';
      return x < y ? -1 : x > y ? 1 : 0;
    }).forEach(function (p) {
      (over[p.id] && over[p.id].hide ? hiddenPics : photos).push(p);
    });
    indexed = true; applyCover();
  }
  /* the pictures: the static photos/index.json (a frozen log), then the rows of this log in the collection photos */
  function livePhotos() {
    return kit().then(function (k) {
      if (!k) return lsGet(BASE + 'uploads');
      var col = k.collection('photos'), all = [];
      function page(cursor) {
        return col.list({ where: { user: USER }, sort: 'createdAt', dir: 'asc', limit: 200, cursor: cursor }).then(function (res) {
          res.rows.forEach(function (r) { all.push(r.data); });
          return res.cursor ? page(res.cursor) : all;
        });
      }
      return snapshot(BASE + 'uploads', page(null));
    });
  }
  function loadIndex() {
    return Promise.all([frozen('index.json'), livePhotos()]).then(function (r) {
      return (r[0] || []).concat(r[1] || []);
    });
  }

  /* the route's distance (unless the log gives one) and climb for each walking day, around the chips written in the log */
  function routeChips() {
    var G = window.gr52Map;
    document.querySelectorAll('.stage[data-day] .stats').forEach(function (st) {
      var n = +st.closest('.stage').getAttribute('data-day'), s = G.dayStats(n);
      if (!s || s.km < 0.2 || st.querySelector('.auto')) return;
      var lang = langOf(st), hasKm = Array.prototype.some.call(st.querySelectorAll('.st'), function (x) { return /km|ק"מ/.test(x.textContent); });
      if (!hasKm) { var km = document.createElement('span'); km.className = 'auto'; km.setAttribute('dir', 'ltr'); km.textContent = '≈' + s.km.toFixed(s.km < 10 ? 1 : 0) + ' ' + (lang === 'he' ? 'ק"מ' : 'km'); st.insertBefore(km, st.firstChild); }
      var chip = document.createElement('span'); chip.className = 'auto'; chip.setAttribute('dir', 'ltr'); chip.textContent = '+' + Math.round(s.ascent).toLocaleString('en') + ' / −' + Math.round(s.descent).toLocaleString('en') + ' m';
      st.appendChild(chip);
    });
  }

  /* ---- the map tracks the story: beside the text (body.spine-on) with the Track button on, the map glides to
     the picture nearest the reading line whenever that picture changes, and stays there between pictures; before
     a day's first picture it shows the day's stretch. Snapping, not scrolling: one flight per picture. ---- */
  var trackKey = null, trackTimer = null;
  function trackStops() {
    var w = document.querySelector('.wrap:not([hidden]) .main'); if (!w) return [];
    return Array.prototype.filter.call(w.querySelectorAll('a.inpic[data-photo], .gallery .tile[data-photo]'), function (a) { return a.offsetParent !== null && !a.classList.contains('hid'); });
  }
  /* the picture under the reading line (nearest to it on screen), and the last one above the screen */
  function nearPicture() {
    var y = window.innerHeight * 0.42, best = null, bd = Infinity, above = null;
    trackStops().forEach(function (a) {
      var r = a.getBoundingClientRect();
      if (r.bottom < 0) { above = a; return; } if (r.top > window.innerHeight) return;
      var d = Math.abs((r.top + r.bottom) / 2 - y); if (d < bd) { bd = d; best = a; }
    });
    return { best: best, above: above };
  }
  function trackNow(force) {
    var G = window.gr52Map;
    if (!G || !G.tracking() || !document.body.classList.contains('spine-on') || !window.gr52Data) { trackKey = null; return; }
    var app = G.app(visibleLang()); if (!app || !app.trackTo) return;
    var near = nearPicture(), a = near.best || near.above, p = a && byId[a.getAttribute('data-photo')], n = app.scope();
    if (p && n != null && dayOf(p) !== n) p = null;  /* the last picture above is another day's: this day has not shown one yet */
    var pos = p && place(p), key = pos ? p.id : 'scope:' + n;
    if (!force && key === trackKey && !pos) return;  /* the same overview again: leave the map as the reader left it */
    trackKey = key; app.trackTo(pos || null);  /* a picture: the map itself decides whether it is still in view */
  }
  window.addEventListener('scroll', function () { clearTimeout(trackTimer); trackTimer = setTimeout(function () { trackNow(false); }, 140); }, { passive: true });
  /* a very light buzz as a picture passes the reading line, on any screen: the same moment the map beside the story moves */
  var picKey = null, picBorn = Date.now(), picTimer = null;
  function picPass() {
    if (Date.now() - picBorn < 3000 || document.body.classList.contains('lbopen')) return;
    var a = nearPicture().best, key = a ? a.getAttribute('data-photo') : null;
    if (!key || key === picKey) return;  /* a stretch of text with no picture on screen keeps the last picture, so the next one still buzzes */
    var first = picKey === null; picKey = key;
    if (!first) { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { } }  /* the picture already under the eye after load does not buzz */
  }
  window.addEventListener('scroll', function () { if (picTimer) return; picTimer = setTimeout(function () { picTimer = null; picPass(); }, 90); }, { passive: true });
  document.addEventListener('trek:scope', function () { setTimeout(function () { trackNow(true); }, 0); });  /* the day changed under the reader: the map has not moved yet */
  document.addEventListener('trek:track', function (e) { if (e.detail.on) trackNow(true); else trackKey = null; });
  window.addEventListener('resize', function () { clearTimeout(trackTimer); trackTimer = setTimeout(function () { trackNow(false); }, 200); });
  /* the foot of the page: the cast link */
  document.querySelectorAll('.wrap > .main').forEach(function (main) {
    var lang = langOf(main), p = document.createElement('p'); p.className = 'foot';
    p.innerHTML = '<a href="#" class="castlink">' + esc(T[lang].cast) + '</a><span class="casthow" hidden></span>'
      + (TREK.repo || TREK.templateRepo ? '<span class="repos">' + (TREK.repo ? '<a href="https://github.com/' + esc(TREK.repo) + '" rel="noopener">' + esc(T[lang].siteRepo) + '</a>' : '')
        + (TREK.templateRepo ? '<a href="https://github.com/' + esc(TREK.templateRepo) + '" rel="noopener">' + esc(T[lang].templateRepo) + '</a>' : '') + '</span>' : '');
    main.appendChild(p);
  });
  /* comments: giscus, one GitHub Discussion for the story (trek.json "comments"). One iframe, above the foot of the
     visible language, made again in the other language on a switch; it loads only when the reader nears it */
  if (TREK.comments) (function () {
    var C = TREK.comments, box = document.createElement('section'), near = false;
    box.className = 'comments';
    function mount() {
      var main = document.querySelector('.wrap:not([hidden]) > .main'); if (!main) return;
      var lang = langOf(main);
      main.insertBefore(box, main.querySelector('.foot'));
      box.innerHTML = '<h2>' + esc(T[lang].comments) + '</h2>';
      if (!near) return;
      var s = document.createElement('script'), a = { repo: C.repo, 'repo-id': C.repoId, category: C.category, 'category-id': C.categoryId,
        mapping: 'specific', term: C.term, strict: '1', 'reactions-enabled': '1', 'emit-metadata': '0', 'input-position': 'top',
        theme: 'preferred_color_scheme', lang: lang, loading: 'lazy' };
      s.src = 'https://giscus.app/client.js'; s.async = true; s.crossOrigin = 'anonymous';
      Object.keys(a).forEach(function (k) { s.setAttribute('data-' + k, a[k]); });
      box.appendChild(s);
    }
    mount();
    new IntersectionObserver(function (es, io) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); near = true; mount(); } }, { rootMargin: '800px 0px' }).observe(box);
    document.addEventListener('trek:lang', function () { setTimeout(mount, 0); });
  })();
  /* ---- cast to a TV, from the link at the foot of the page. Three ways, the first that the browser has:
     1. Google Cast (Chrome and Edge on a phone or computer, a Chromecast or a cast-capable TV on the same network),
        when trek.json names a receiver app (castAppId) registered for https://<host>/?cast=1: the TV opens this page
        and the phone keeps it on its own spot: the block under the eye, the language, the picture open in the lightbox.
     2. The Presentation API (desktop Chrome): the same page, the same messages, through the browser's own cast dialog.
     3. Nothing of the kind: the address to open in the TV's browser. ---- */
  var CAST = new URL(location.href).searchParams.get('cast') === '1', CAST_APP = TREK.castAppId || null, CAST_NS = 'urn:x-cast:com.trek.story';
  var castConn = null, castReq = null, castCtx = null, castSession = null, castTimer = null, castLast = '';
  function castUrl() { return location.origin + location.pathname + '?cast=1'; }
  function isBlock(el) { return el.nodeType === 1 && !el.matches('.editor, .editbtn, script, style'); }
  function blockAddr(el) {  /* a stable address for a block: the day and pane (or the section) and its place in it */
    if (el.matches('.stage[data-day]')) return 'd' + el.getAttribute('data-day');
    if (el.matches('h2[id]')) return '#' + el.id.replace(/^he-/, '');
    var pane = el.closest('.pane, .sectext'), box = pane && pane.closest('.stage[data-day], [data-section]'); if (!box) return null;
    var kids = Array.prototype.filter.call(pane.children, isBlock);
    return (box.hasAttribute('data-day') ? 'd' + box.getAttribute('data-day') + ':' + pane.getAttribute('data-pane') : box.getAttribute('data-section')) + ':' + kids.indexOf(el);
  }
  function blockAt(addr) {
    var lang = visibleLang(), w = document.getElementById(lang); if (!w || !addr) return null;
    if (addr.charAt(0) === '#') return document.getElementById((lang === 'he' ? 'he-' : '') + addr.slice(1));
    var m = /^d(\d+)(?::(\w+):(\d+))?$/.exec(addr);
    if (m) { var st = w.querySelector('.stage[data-day="' + m[1] + '"]'); if (!st || !m[2]) return st; var pane = st.querySelector('.pane[data-pane="' + m[2] + '"]'); return pane ? Array.prototype.filter.call(pane.children, isBlock)[+m[3]] || st : st; }
    var ms = /^([\w-]+):(\d+)$/.exec(addr), sec = ms && w.querySelector('[data-section="' + ms[1] + '"] .sectext');
    return sec ? Array.prototype.filter.call(sec.children, isBlock)[+ms[2]] || sec : null;
  }
  function readingBlock() {  /* the block under the reading line on the phone */
    var w = document.querySelector('.wrap:not([hidden]) .main'); if (!w) return null;
    var y = window.innerHeight * 0.3, best = null, bd = Infinity;
    Array.prototype.forEach.call(w.querySelectorAll('.stage[data-day], h2[id], .pane:not([hidden]) > *, .sectext > *'), function (el) {
      if (el.offsetParent === null || !isBlock(el)) return; var r = el.getBoundingClientRect(), d = r.top <= y && r.bottom >= y ? 0 : Math.min(Math.abs(r.top - y), Math.abs(r.bottom - y));
      if (d <= bd) { bd = d; best = el; }  /* a block inside the day card comes later and wins over the card itself */
    });
    return best;
  }
  function castState() { var b = readingBlock(); return { lang: visibleLang(), at: b ? blockAddr(b) : null, open: lb.hidden ? null : (cur.list[cur.i] || {}).id || null }; }
  function castOn() { return !!(castSession || castConn); }
  function castSend(m) { try { if (castSession) castSession.sendMessage(CAST_NS, m); else if (castConn) castConn.send(JSON.stringify(m)); } catch (e) { } }
  function castSync() {
    if (!castOn()) return; clearTimeout(castTimer);
    castTimer = setTimeout(function () { if (!castOn()) return; var st = castState(), m = JSON.stringify(st); if (m === castLast) return; castLast = m; castSend(st); }, 120);
  }
  function castMark(on) { document.body.classList.toggle('casting', on); document.querySelectorAll('.castlink').forEach(function (a) { a.textContent = T[langOf(a)][on ? 'casting' : 'cast']; }); }
  function castTake(c) {  /* a Presentation API connection */
    castConn = c; castLast = ''; castMark(true); try { sessionStorage.setItem('trek.cast', c.id); } catch (e) { }
    c.onclose = c.onterminate = function () { if (castConn === c) { castConn = null; castMark(false); try { sessionStorage.removeItem('trek.cast'); } catch (e) { } } };
    if (c.state === 'connected') castSync(); else c.onconnect = castSync;
  }
  function castStart() {
    if (castSession) { try { castSession.endSession(true); } catch (e) { } return; }
    if (castConn) { try { castConn.terminate(); } catch (e) { castConn.close(); } return; }
    if (castCtx) { castCtx.requestSession().catch(function () { }); return; }
    if (castReq) castReq.start().then(castTake).catch(function () { });
  }
  if (!CAST && CAST_APP && /Chrome\/|Edg\//.test(navigator.userAgent)) {
    /* Google Cast: the browser's own device picker; the sender library calls back once it is in */
    window.__onGCastApiAvailable = function (ok) {
      if (!ok || !window.cast || !cast.framework) return;
      castCtx = cast.framework.CastContext.getInstance();
      castCtx.setOptions({ receiverApplicationId: CAST_APP, autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED });
      castCtx.addEventListener(cast.framework.CastContextEventType.SESSION_STATE_CHANGED, function (e) {
        var st = e.sessionState;
        if (st === 'SESSION_STARTED' || st === 'SESSION_RESUMED') { castSession = castCtx.getCurrentSession(); castLast = ''; castMark(true); castSync(); }
        else if (st === 'SESSION_ENDED' || st === 'SESSION_START_FAILED') { castSession = null; castMark(false); }
      });
      document.querySelectorAll('.foot .castlink').forEach(function (a) { var l = document.createElement('google-cast-launcher'); l.setAttribute('aria-hidden', 'true'); a.appendChild(l); });  /* the native cast icon, lit when a device is near */
      window.addEventListener('scroll', castSync, { passive: true }); document.addEventListener('trek:lang', function () { setTimeout(castSync, 50); });
    };
    var sc = document.createElement('script'); sc.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1'; sc.async = true; document.head.appendChild(sc);
  } else if (!CAST && window.PresentationRequest) {
    try { castReq = new PresentationRequest([castUrl()]); navigator.presentation.defaultRequest = castReq; } catch (e) { castReq = null; }
    if (castReq) {
      try { var old = sessionStorage.getItem('trek.cast'); if (old) castReq.reconnect(old).then(castTake).catch(function () { }); } catch (e) { }
      window.addEventListener('scroll', castSync, { passive: true }); document.addEventListener('trek:lang', function () { setTimeout(castSync, 50); });
    }
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.castlink'); if (!a) return; e.preventDefault();
    if (castCtx || castReq || castOn()) return castStart();
    var how = a.parentNode.querySelector('.casthow'); how.textContent = T[langOf(a)].castHow.replace('{url}', location.host + location.pathname); how.hidden = !how.hidden;  /* no way to cast from here: the address for the TV's browser */
  });
  if (CAST) (function () {  /* this page is on the TV: follow the phone */
    var pending = null;
    function follow(m) {
      if (typeof m === 'string') { try { m = JSON.parse(m); } catch (e) { return; } }
      if (!m) return;
      if (m.lang && m.lang !== visibleLang()) { var lb0 = document.getElementById('langbtn'); if (lb0) { lb0.click(); pending = m; setTimeout(function () { if (pending === m) { pending = null; follow(m); } }, 200); return; } }
      var el = m.at ? blockAt(m.at) : null;
      if (el) {
        document.querySelectorAll('.tvcur').forEach(function (x) { x.classList.remove('tvcur'); }); el.classList.add('tvcur');
        var top = el.getBoundingClientRect().top + window.scrollY - (el.matches('.stage, h2') ? 24 : window.innerHeight * 0.2);
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
      var p = m.open && byId[m.open];
      if (p) { if (lb.hidden || (cur.list[cur.i] || {}).id !== p.id) { var n = dayOf(p), list = photos.filter(function (x) { return dayOf(x) === n; }); open(list.length ? list : [p], Math.max(0, list.indexOf(p)), true); } }
      else if (!lb.hidden) { lbStop(); lb.hidden = true; document.body.classList.remove('lbopen'); }
    }
    document.body.classList.add('castee');
    if (CAST_APP) {  /* launched by a Chromecast: the receiver library must be started within seconds */
      var rc = document.createElement('script'); rc.src = 'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js';
      rc.onload = function () { try { var ctx = cast.framework.CastReceiverContext.getInstance(); ctx.addCustomMessageListener(CAST_NS, function (e) { follow(e.data); }); ctx.start({ disableIdleTimeout: true }); } catch (err) { } };
      document.head.appendChild(rc);
    }
    if (navigator.presentation && navigator.presentation.receiver) {
      var hook = function (c) { c.onmessage = function (e) { follow(e.data); }; };
      navigator.presentation.receiver.connectionList.then(function (list) { list.connections.forEach(hook); list.onconnectionavailable = function (e) { hook(e.connection); }; });
    }
    window.gr52CastFollow = follow;
  })();
  /* ---- a remote control (or the arrow keys): left and right jump between days, OK opens the picture under the frame,
     Back closes it, anywhere; on a television (html.tv) up and down also walk the story block by block and the map
     tracks along. Elsewhere up and down stay the browser's own scrolling. ---- */
  (function () {
    var cur = null, busy = 0, TVKEYS = document.documentElement.classList.contains('tv');
    function blocks() {
      var w = document.querySelector('.wrap:not([hidden]) .main'); if (!w) return [];
      return Array.prototype.filter.call(w.querySelectorAll('h2[id], .stage[data-day], .pane p, .pane .photoref, .pane .photos, .sectext p, .sectext .photoref, .sectext .photos, .facts'), function (el) {
        return el.offsetParent !== null && !el.closest('.photos .photoref, .editor, .hiddenpics, .signin, .foot, .wx, .wxh') && !(el.matches('.photoref') && el.hidden);
      });
    }
    function set(el) { if (cur) cur.classList.remove('tvcur'); cur = el; if (el) el.classList.add('tvcur'); }
    function index(list) {
      var i = cur ? list.indexOf(cur) : -1; if (i >= 0) return i;
      var y = window.innerHeight * 0.2, best = 0, bd = Infinity;  /* nothing lit yet: the block nearest the reading line */
      list.forEach(function (el, k) { var d = Math.abs(el.getBoundingClientRect().top - y); if (d < bd) { bd = d; best = k; } });
      return best;
    }
    function goTo(list, i) {
      i = Math.max(0, Math.min(list.length - 1, i)); var el = list[i]; if (!el) return; set(el);
      var top = el.getBoundingClientRect().top + window.scrollY - (el.matches('.stage, h2') ? 24 : window.innerHeight * 0.2);
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
    function step(d) { var list = blocks(); if (!list.length) return; goTo(list, (cur ? index(list) : index(list) - Math.max(0, d)) + d); }
    function day(d) {
      var list = blocks(), stages = list.filter(function (el) { return el.matches('.stage'); }); if (!stages.length) return;
      var here = cur ? cur.closest('.stage') : null, i = here ? stages.indexOf(here) : -1;
      if (i < 0) { var y = window.innerHeight * 0.2, bd = Infinity; stages.forEach(function (st, k) { var dd = st.getBoundingClientRect().top - y; if (dd <= 1 && -dd < bd) { bd = -dd; i = k; } }); }
      var j = Math.max(0, Math.min(stages.length - 1, i + d)); goTo(list, list.indexOf(stages[j]));
    }
    document.addEventListener('keydown', function (e) {
      if (!lb.hidden || !sheetWrap.hidden || e.altKey || e.ctrlKey || e.metaKey || (e.target.closest && e.target.closest('input,textarea,select,[contenteditable],.leaflet-container'))) return;
      var k = e.key;
      if ((k === 'ArrowDown' || k === 'ArrowUp') && TVKEYS) { e.preventDefault(); if (Date.now() < busy) return; busy = Date.now() + 240; step(k === 'ArrowDown' ? 1 : -1); return; }
      if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); if (Date.now() < busy) return; busy = Date.now() + 300; day(k === 'ArrowRight' ? 1 : -1); return; }
      if (k === 'Enter' && cur && !(e.target.closest && e.target.closest('button,a'))) { var a = cur.querySelector('a.inpic[data-photo]'); if (a) { e.preventDefault(); a.click(); } return; }
      if (isBack(e) && cur && !e.lbClosed) { e.preventDefault(); set(null); }  /* the same press already closed the lightbox: the frame stays */
    });
    document.addEventListener('trek:lang', function () { set(null); });
  })();

  /* ---- boot ---- */
  Promise.all([loadEdits(), loadIndex(), whoami()]).then(function (r) {
    indexPhotos(r[1]); showIdentity(r[2]); render();
    var id = new URL(location.href).searchParams.get('photo'), p = id && byId[id]; if (!p) return;
    var n = dayOf(p), list = photos.filter(function (x) { return dayOf(x) === n; }), i = Math.max(0, list.indexOf(p));
    var st = n != null && document.querySelector('.wrap:not([hidden]) .stage[data-day="' + n + '"]'); if (st) st.scrollIntoView({ block: 'start' });
    open(list.length ? list : [p], i, true);
  });
  function onGpx() { weather(); render(); routeChips(); }
  if (window.gr52Data) onGpx(); else document.addEventListener('trek:gpx', onGpx);
})();
