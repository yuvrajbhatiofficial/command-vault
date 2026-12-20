/* ======================================================================
   CONFIG: your branding. Change these, then see README.md.
   ====================================================================== */
var CONFIG = {
  appName: 'Command Vault',          // shown in the app
  tagline: 'The commands you always forget. Search, tap, copied.',
  supportUrl: '',                    // optional, e.g. 'https://yourname.gumroad.com' (shown in Settings)
  supportLabel: 'Get help',
  storageKey: 'cvault_v1'            // change only if you run two copies on one domain
};
var APP_VERSION = '1.0.0';

(function () {
  'use strict';
  var LIB = window.CV_LIBRARY, K = window.CVCore;
  var html = document.documentElement;
  var view = document.getElementById('view');
  var scroller = document.getElementById('scroll');
  var OWN_COLOR = '#ff9500';

  // ---------------------------------------------------------------- helpers
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function safeUrl(u) { return /^https:\/\//.test(String(u || '')) ? String(u) : ''; }
  function uid() { return 'u:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function closest(el, sel) {
    while (el && el !== document) { if (el.matches && el.matches(sel)) return el; el = el.parentNode; }
    return null;
  }
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg; t.style.display = 'block';
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.style.display = 'none'; }, 2600);
  }
  function ago(ts) {
    var s = Math.max(0, (Date.now() - ts) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    var d = Math.floor(s / 86400);
    if (d < 7) return d === 1 ? 'yesterday' : d + ' days ago';
    return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }
  function codeHtml(cmd) {
    return K.pieces(cmd).map(function (p) { return p.blank ? '<span class="b">' + esc(p.t) + '</span>' : esc(p.t); }).join('');
  }

  // ---------------------------------------------------------------- storage
  var store = {
    get: function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
    set: function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };
  var data = null;
  function blank() {
    return { v: 1, own: [], favs: {}, uses: {}, recent: [], overrides: {}, hidden: {}, hiddenCats: {}, lastVals: {},
      settings: { theme: 'auto', tap: 'copy' }, created: Date.now() };
  }
  function isObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }
  function load() {
    var raw = store.get(CONFIG.storageKey), d = null;
    if (raw) { try { d = JSON.parse(raw); } catch (e) { d = null; } }
    data = normalize(isObj(d) ? d : blank());
  }
  function normalize(d) {
    var b = blank();
    ['favs', 'uses', 'overrides', 'hidden', 'hiddenCats', 'lastVals', 'settings'].forEach(function (k) { if (!isObj(d[k])) d[k] = b[k]; });
    if (['auto', 'light', 'dark'].indexOf(d.settings.theme) < 0) d.settings.theme = 'auto';
    if (['copy', 'details'].indexOf(d.settings.tap) < 0) d.settings.tap = 'copy';
    d.own = Array.isArray(d.own) ? d.own.filter(function (c) { return c && c.id && typeof c.cmd === 'string'; }) : [];
    d.own.forEach(function (c) { c.tags = Array.isArray(c.tags) ? c.tags : []; c.title = c.title || c.cmd.slice(0, 60); c.desc = c.desc || ''; c.cat = c.cat || ''; });
    d.recent = Array.isArray(d.recent) ? d.recent.filter(function (r) { return r && typeof r.text === 'string'; }).slice(0, 40) : [];
    return d;
  }
  var saveFailed = false;
  function save() {
    var ok = store.set(CONFIG.storageKey, JSON.stringify(data));
    if (!ok && !saveFailed) { saveFailed = true; toast('Couldn\'t save on this device. Private browsing or full storage?'); }
    if (ok) saveFailed = false;
    rebuild();
  }

  // ---------------------------------------------------------------- the command list
  var ALL = [], BYID = {}, CATS = {};
  LIB.cats.forEach(function (c) { CATS[c.id] = c; });
  function catOf(it) {
    if (CATS[it.cat]) return CATS[it.cat];
    var name = it.cat || 'My commands';
    return { id: 'own:' + name.toLowerCase(), name: name, color: OWN_COLOR, icon: name.charAt(0).toUpperCase(), own: true };
  }
  function rebuild() {
    ALL = []; BYID = {};
    LIB.commands.forEach(function (c) {
      if (data.hidden[c.id] || data.hiddenCats[c.cat]) return;
      var o = data.overrides[c.id];
      var it = { id: c.id, builtin: true, edited: !!o, cat: c.cat, title: o ? o.title : c.title, cmd: o ? o.cmd : c.cmd, desc: o ? o.desc : c.desc, tags: o ? o.tags : c.tags };
      ALL.push(K.prep(it, catOf(it).name)); BYID[it.id] = it;
    });
    data.own.forEach(function (c) {
      var it = { id: c.id, builtin: false, cat: c.cat, title: c.title, cmd: c.cmd, desc: c.desc, tags: c.tags };
      ALL.push(K.prep(it, catOf(it).name)); BYID[it.id] = it;
    });
  }
  function boost(it) { return (data.favs[it.id] ? 3 : 0) + Math.min(data.uses[it.id] || 0, 10) * 0.3 + (it.builtin ? 0 : 1); }
  function careful(it) { return (it.tags || []).indexOf('careful') >= 0; }
  function catList() {
    var out = [], counts = {}, own = {};
    ALL.forEach(function (it) { var c = catOf(it); counts[c.id] = (counts[c.id] || 0) + 1; if (c.own) own[c.id] = c; });
    LIB.cats.forEach(function (c) { if (counts[c.id]) out.push({ c: c, n: counts[c.id] }); });
    Object.keys(own).sort().forEach(function (k) { out.unshift({ c: own[k], n: counts[k] }); });
    return out;
  }

  // ---------------------------------------------------------------- copying
  function legacyCopy(text) {
    var ta = document.createElement('textarea'), ok = false;
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.contentEditable = 'true';
    ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0';
    document.body.appendChild(ta);
    try {
      var range = document.createRange();
      range.selectNodeContents(ta);
      var sel = window.getSelection();
      sel.removeAllRanges(); sel.addRange(range);
      ta.setSelectionRange(0, text.length);
      ok = document.execCommand && document.execCommand('copy');
    } catch (e) { ok = false; }
    ta.parentNode.removeChild(ta);
    try { window.getSelection().removeAllRanges(); } catch (e) { /* nothing */ }
    return !!ok;
  }
  // Copy right away inside the tap, so iPhones allow it. Falls back to a select-and-copy box.
  function copyText(text, done) {
    var finish = function () { if (done) done(); };
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(finish, function () { if (legacyCopy(text)) finish(); else manualCopy(text); });
      return;
    }
    if (legacyCopy(text)) finish(); else manualCopy(text);
  }
  function manualCopy(text) {
    openSheet('Copy', '<p class="hint" style="margin:0 2px 10px">Your browser blocked copying. Tap in the box, Select All, then Copy.</p>' +
      '<textarea class="code" readonly id="copyBox" style="min-height:160px">' + esc(text) + '</textarea>');
    var b = $('copyBox'); try { b.focus(); b.select(); } catch (e) { /* nothing */ }
  }
  function remember(it, text) {
    data.uses[it.id] = (data.uses[it.id] || 0) + 1;
    data.recent = data.recent.filter(function (r) { return r.text !== text; });
    data.recent.unshift({ id: it.id, title: it.title, text: text, at: Date.now() });
    if (data.recent.length > 40) data.recent.length = 40;
    save();
  }
  function flash(id) {
    var rows = view.querySelectorAll('.crow');
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].getAttribute('data-id') === id) {
        (function (r) { r.className += ' copied'; setTimeout(function () { r.className = r.className.replace(/ copied/g, ''); }, 1300); })(rows[i]);
      }
    }
  }
  function short(t) { t = t.replace(/\s+/g, ' ').trim(); return t.length > 46 ? t.slice(0, 45) + '…' : t; }
  // Copy a command: straight away if it has no blanks, otherwise ask for them first.
  function useCommand(it) {
    if (!it) return;
    if (K.blanks(it.cmd).length) { fillSheet(it); return; }
    copyText(it.cmd, function () { remember(it, it.cmd); flash(it.id); toast('Copied: ' + short(it.cmd)); });
  }

  // ---------------------------------------------------------------- theme
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function applyTheme() {
    var t = data.settings.theme, dark = t === 'dark' || (t === 'auto' && mq && mq.matches);
    html.setAttribute('data-theme', dark ? 'dark' : 'light');
    $('themeColor').setAttribute('content', dark ? '#000000' : '#f2f2f7');
  }
  if (mq) {
    var onMq = function () { if (data && data.settings.theme === 'auto') applyTheme(); };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  }

  // ---------------------------------------------------------------- icons
  var IC = {
    vault: '<svg class="ic" viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M7.5 9.5l3 2.5-3 2.5M12.5 15h4"/></svg>',
    saved: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 4.5l2.3 4.7 5.2.8-3.8 3.6.9 5.1L12 16.3l-4.6 2.4.9-5.1-3.8-3.6 5.2-.8z"/></svg>',
    recent: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    settings: '<svg class="ic" viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
    chev: '<svg class="ic sm chev" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    plus: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    more: '<svg class="ic" viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/></svg>',
    check: '<svg class="ic" viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
    search: '<svg class="ic sm" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/></svg>',
    star: '<svg class="star" viewBox="0 0 24 24"><path d="M12 3.8l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7.9-5.6-4-3.9 5.6-.8z"/></svg>'
  };
  var TABS = [['vault', 'Commands', IC.vault], ['saved', 'Saved', IC.saved], ['recent', 'Recent', IC.recent], ['settings', 'Settings', IC.settings]];

  // ---------------------------------------------------------------- navigation
  var state = { view: 'vault', cat: '', q: '', sel: -1, stack: [], results: [] };
  var ROOT = { vault: 1, saved: 1, recent: 1, settings: 1 };
  function go(v, opts) {
    opts = opts || {};
    if (opts.push) state.stack.push({ view: state.view, cat: state.cat });
    else if (opts.root) state.stack = [];
    state.view = v;
    if (opts.cat !== undefined) state.cat = opts.cat;
    state.sel = -1;
    render();
    scroller.scrollTop = 0;
  }
  function back() {
    var p = state.stack.pop();
    if (!p) { go('vault', { root: true }); return; }
    state.view = p.view; state.cat = p.cat; render();
  }
  function labelFor(v) { return v === 'saved' ? 'Saved' : v === 'recent' ? 'Recent' : v === 'settings' ? 'Settings' : 'Commands'; }
  function chrome(title, right) {
    $('barTitle').textContent = title;
    $('bar').className = 'glass' + (scroller.scrollTop > 30 ? ' scrolled' : '');
    var root = ROOT[state.view];
    $('backBtn').className = 'bbtn' + (root ? ' hide' : '');
    if (!root) { var p = state.stack[state.stack.length - 1]; $('backLabel').textContent = p ? labelFor(p.view) : 'Commands'; }
    $('barRight').innerHTML = right || '';
    var active = root ? state.view : (state.stack[0] ? state.stack[0].view : 'vault'), tabsHtml = '', sideHtml = '';
    TABS.forEach(function (t) {
      tabsHtml += '<button type="button" data-tab="' + t[0] + '" class="' + (active === t[0] ? 'on' : '') + '">' + t[2] + '<span>' + t[1] + '</span></button>';
      sideHtml += '<button type="button" class="sItem' + (active === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[2] + '<span>' + t[1] + '</span></button>';
    });
    $('tabs').innerHTML = tabsHtml;
    $('sideNav').innerHTML = sideHtml;
  }
  var VIEWS = {};
  function render() { (VIEWS[state.view] || VIEWS.vault)(); }

  // ---------------------------------------------------------------- rows
  function row(it, opts) {
    opts = opts || {};
    var text = opts.text || it.cmd, meta = [];
    if (opts.showCat) meta.push(esc(catOf(it).name));
    if (opts.when) meta.push(esc(ago(opts.when)));
    if (!it.builtin && !opts.showCat) meta.push('Mine');
    if (it.edited) meta.push('Edited');
    return '<div class="crow" role="button" tabindex="-1" data-act="tap" data-id="' + esc(it.id) + '"' + (opts.text ? ' data-text="' + esc(opts.text) + '"' : '') + '>' +
      (data.favs[it.id] ? IC.star : '') +
      '<div class="grow"><div class="t">' + esc(it.title) + (careful(it) ? ' <span class="tag bad">Careful</span>' : '') + '</div>' +
      '<div class="code">' + (opts.text ? esc(text) : codeHtml(text)) + '</div>' +
      (meta.length ? '<div class="meta">' + meta.join(' · ') + '</div>' : '') + '</div>' +
      '<button type="button" class="ibtn more" aria-label="Details" data-act="info" data-id="' + esc(it.id) + '">' + IC.more + '</button>' +
      '<span class="ibtn ok" aria-hidden="true">' + IC.check + '</span></div>';
  }
  function list(items, opts) {
    return items.length ? '<div class="group">' + items.map(function (it) { return row(it, opts); }).join('') + '</div>' : '';
  }

  // ---------------------------------------------------------------- views
  VIEWS.vault = function () {
    chrome('Commands', '<button class="bbtn" type="button" data-act="newCmd" aria-label="Add a command">' + IC.plus + '</button>');
    view.innerHTML = '<h1 class="large">' + esc(CONFIG.appName) + '</h1>' +
      '<div class="stickySearch"><label class="searchBox">' + IC.search +
      '<input type="search" id="q" placeholder="Search ' + ALL.length + ' commands" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" value="' + esc(state.q) + '">' +
      '<button type="button" class="clr' + (state.q ? '' : ' hide') + '" data-act="clearQ" aria-label="Clear">✕</button></label></div>' +
      '<div id="results"></div>';
    drawResults();
  };
  function drawResults() {
    var box = $('results');
    if (!box) return;
    var q = state.q.trim(), h = '';
    if (q) {
      state.results = K.search(ALL, q, boost).slice(0, 80);
      if (state.sel >= state.results.length) state.sel = state.results.length - 1;
      h = state.results.length ? '<div class="count">' + plural(state.results.length, 'match', 'matches') + (state.results.length === 80 ? ' (first 80)' : '') + '</div>' + list(state.results, { showCat: true }) :
        '<div class="empty big2"><b>Nothing for “' + esc(q) + '”</b>Try fewer or other words, or add it yourself.<div class="btns" style="justify-content:center"><button class="btn primary" type="button" data-act="newCmd">Add a command</button></div></div>';
    } else {
      state.results = [];
      var favs = ALL.filter(function (it) { return data.favs[it.id]; });
      if (favs.length) h += '<h2 class="sec">Saved' + (favs.length > 5 ? '<button class="link act" type="button" data-tab="saved">See all</button>' : '') + '</h2>' + list(favs.slice(0, 5));
      var rec = recentItems().slice(0, 4);
      if (rec.length) h += '<h2 class="sec">Recently copied<button class="link act" type="button" data-tab="recent">See all</button></h2>' + '<div class="group">' + rec.map(function (r) { return row(r.it, { text: r.text, when: r.at }); }).join('') + '</div>';
      if (!favs.length && !rec.length) h += '<div class="banner"><div class="grow"><b>Tap any command to copy it.</b>Words in blue are blanks. You fill them in before it copies. Tap ··· for details, saving and editing.</div></div>';
      h += '<h2 class="sec">Categories</h2><div class="catGrid">' + catList().map(function (x) {
        return '<button type="button" class="catTile" data-act="openCat" data-cat="' + esc(x.c.id) + '"><div class="catIc" style="background:' + esc(x.c.color) + '">' + esc(x.c.icon) + '</div><div><b>' + esc(x.c.name) + '</b><span>' + x.n + '</span></div></button>';
      }).join('') + '</div>';
    }
    box.innerHTML = h;
    markSel();
  }
  function markSel() {
    var rows = $('results') ? $('results').querySelectorAll('.crow') : [];
    var show = !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    for (var i = 0; i < rows.length; i++) rows[i].className = rows[i].className.replace(/ sel/g, '') + (show && i === state.sel ? ' sel' : '');
    if (state.sel >= 0 && rows[state.sel] && rows[state.sel].scrollIntoView) rows[state.sel].scrollIntoView({ block: 'nearest' });
  }
  function recentItems() {
    return data.recent.map(function (r) {
      var it = BYID[r.id] || { id: r.id, title: r.title || 'Copied', cmd: r.text, tags: [], builtin: false, gone: true, cat: '' };
      return { it: it, text: r.text, at: r.at };
    });
  }
  VIEWS.cat = function () {
    var items = ALL.filter(function (it) { return catOf(it).id === state.cat; });
    var c = items.length ? catOf(items[0]) : CATS[state.cat] || { name: 'Category' };
    chrome(c.name, '<button class="bbtn" type="button" data-act="newCmd" aria-label="Add a command">' + IC.plus + '</button>');
    view.innerHTML = '<h1 class="large">' + esc(c.name) + '</h1><p class="sub">' + plural(items.length, 'command') + '</p>' +
      (items.length ? list(items) : '<p class="empty">Nothing here yet.</p>');
  };
  VIEWS.saved = function () {
    chrome('Saved', '<button class="bbtn" type="button" data-act="newCmd" aria-label="Add a command">' + IC.plus + '</button>');
    var favs = ALL.filter(function (it) { return data.favs[it.id]; });
    var own = ALL.filter(function (it) { return !it.builtin; });
    view.innerHTML = '<h1 class="large">Saved</h1>' +
      '<h2 class="sec">Starred</h2>' + (favs.length ? list(favs, { showCat: true }) : '<div class="group"><p class="empty">Tap ··· on any command, then Star, to keep it here.</p></div>') +
      '<h2 class="sec">My commands<button class="link act" type="button" data-act="newCmd">Add</button></h2>' +
      (own.length ? list(own, { showCat: true }) : '<div class="group"><p class="empty">Add your own commands, scripts and snippets. Use {name} for a blank, like ssh deploy@{host}.</p></div>');
  };
  VIEWS.recent = function () {
    var rec = recentItems();
    chrome('Recent', rec.length ? '<button class="bbtn" type="button" data-act="clearRecent">Clear</button>' : '');
    view.innerHTML = '<h1 class="large">Recent</h1><p class="sub">Exactly what you copied, blanks filled in. Tap to copy again.</p>' +
      (rec.length ? '<div class="group">' + rec.map(function (r) { return row(r.it, { text: r.text, when: r.at }); }).join('') + '</div>' : '<div class="group"><p class="empty">Nothing copied yet.</p></div>');
  };
  function switchRow(id, on, t, t2, act) {
    return '<div class="cell"><div class="grow"><div class="t">' + esc(t) + '</div>' + (t2 ? '<div class="t2">' + esc(t2) + '</div>' : '') + '</div>' +
      '<label class="sw"><input type="checkbox" data-sw="' + esc(act) + '" data-id="' + esc(id) + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(t) + '"><i></i></label></div>';
  }
  function rowBtn(act, t, t2, danger) {
    return '<button type="button" class="cell tap" data-act="' + act + '"><div class="grow"><div class="t"' + (danger ? ' style="color:var(--red)"' : '') + '>' + esc(t) + '</div>' + (t2 ? '<div class="t2">' + esc(t2) + '</div>' : '') + '</div>' + IC.chev + '</button>';
  }
  VIEWS.settings = function () {
    chrome('Settings');
    var s = data.settings, hiddenN = Object.keys(data.hidden).length, editedN = Object.keys(data.overrides).length;
    var seg = function (act, cur, opts) { return '<div class="seg">' + opts.map(function (o) { return '<button type="button" data-act="' + act + '" data-v="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
    view.innerHTML = '<h1 class="large">Settings</h1>' +
      '<h3>Appearance</h3><div class="group pad">' + seg('theme', s.theme, [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']]) + '</div>' +
      '<h3>When you tap a command</h3><div class="group pad">' + seg('tap', s.tap, [['copy', 'Copy it'], ['details', 'Show details']]) + '</div>' +
      '<h3>Built-in categories</h3><div class="group">' + LIB.cats.map(function (c) {
        var n = LIB.commands.filter(function (x) { return x.cat === c.id; }).length;
        return switchRow(c.id, !data.hiddenCats[c.id], c.name, plural(n, 'command'), 'cat');
      }).join('') + '</div><p class="tiny" style="margin:-4px 16px 0">Turn off the ones you never use. They come back when you turn them on.</p>' +
      '<h3>Your data</h3><div class="group">' +
      rowBtn('exportOwn', 'Export my commands', plural(data.own.length, 'command') + ' as a file to share or keep') +
      rowBtn('backup', 'Back up everything', 'Your commands, stars, edits and recent list') +
      rowBtn('import', 'Import or restore', 'From a Command Vault file') +
      (hiddenN ? rowBtn('unhide', 'Show hidden commands', plural(hiddenN, 'built-in command') + ' hidden') : '') +
      (editedN ? rowBtn('resetEdits', 'Undo my edits to built-ins', plural(editedN, 'command') + ' edited') : '') +
      rowBtn('eraseAll', 'Erase everything', 'Stars, your commands and history on this device', true) + '</div>' +
      '<h3>About</h3><div class="group">' +
      '<div class="cell"><div class="grow"><div class="t">' + esc(CONFIG.appName) + '</div><div class="t2">Version ' + esc(APP_VERSION) + ' · ' + plural(LIB.commands.length, 'built-in command') + '</div></div></div>' +
      (safeUrl(CONFIG.supportUrl) ? '<a class="cell tap" href="' + esc(safeUrl(CONFIG.supportUrl)) + '" target="_blank" rel="noopener"><div class="grow"><div class="t" style="color:var(--blue)">' + esc(CONFIG.supportLabel) + '</div></div>' + IC.chev + '</a>' : '') +
      '</div><p class="tiny" style="margin:0 16px 20px">Works offline. Everything stays on this device. Nothing is sent anywhere.<br>On a computer: press / to search, arrow keys to move, Enter to copy.</p>';
  };

  // ---------------------------------------------------------------- sheets
  var sheetOnClose = null;
  function openSheet(title, body, right) {
    $('sheetTitle').textContent = title;
    $('sheetRight').innerHTML = right || '';
    $('sheetBody').innerHTML = body;
    $('sheetWrap').className = 'open';
    $('sheetBody').scrollTop = 0;
  }
  function closeSheet() {
    $('sheetWrap').className = '';
    $('sheetBody').innerHTML = '';
    var f = sheetOnClose; sheetOnClose = null;
    if (f) f();
  }
  function sheetOpen() { return $('sheetWrap').className === 'open'; }

  var cur = { id: '', fill: null };
  function detailSheet(it) {
    cur.id = it.id;
    var c = catOf(it), bl = K.blanks(it.cmd), fav = !!data.favs[it.id], canShare = !!navigator.share;
    openSheet('Command', '<h2 style="font-size:22px;margin:4px 2px 4px;line-height:1.25">' + esc(it.title) + '</h2>' +
      '<p class="muted" style="margin:0 2px 12px"><span class="tag" style="background:' + esc(c.color) + ';color:#fff">' + esc(c.name) + '</span>' +
      (careful(it) ? '<span class="tag bad">Careful</span>' : '') + (it.edited ? '<span class="tag">Edited</span>' : '') + (!it.builtin ? '<span class="tag">Mine</span>' : '') + '</p>' +
      '<pre class="big' + (it.cmd.indexOf('\n') >= 0 ? ' ml' : '') + '">' + codeHtml(it.cmd) + '</pre>' +
      (it.desc ? '<p style="margin:12px 2px;font-size:15px;color:var(--text2);white-space:pre-wrap">' + esc(it.desc) + '</p>' : '') +
      (bl.length ? '<p class="hint">' + plural(bl.length, 'blank') + ' to fill in: ' + bl.map(function (b) { return esc(K.label(b.name)); }).join(', ') + '</p>' : '') +
      '<div class="btns"><button class="btn primary big wide" type="button" data-act="copyCur">' + (bl.length ? 'Fill in and copy' : 'Copy') + '</button></div>' +
      '<div class="btns two"><button class="btn" type="button" data-act="favCur">' + (fav ? 'Unstar' : 'Star') + '</button>' +
      '<button class="btn" type="button" data-act="editCur">Edit</button></div>' +
      '<div class="btns two"><button class="btn" type="button" data-act="dupCur">Duplicate</button>' +
      (canShare ? '<button class="btn" type="button" data-act="shareCur">Share</button>' : '') + '</div>' +
      '<div class="btns">' + (it.builtin ? '<button class="btn danger wide" type="button" data-act="hideCur">Hide this command</button>' : '<button class="btn danger wide" type="button" data-act="delCur">Delete</button>') + '</div>' +
      (it.tags && it.tags.length ? '<p class="tiny" style="margin:14px 2px 0">Search words: ' + esc(it.tags.filter(function (t) { return t !== 'careful'; }).join(', ')) + '</p>' : ''));
  }
  function fillSheet(it) {
    cur.id = it.id;
    var bl = K.blanks(it.cmd);
    openSheet('Fill in', '<div class="t" style="font-weight:600;margin:2px 2px 10px">' + esc(it.title) + '</div>' +
      '<div class="fields">' + bl.map(function (b, i) {
        var v = data.lastVals[b.name] !== undefined ? data.lastVals[b.name] : '';
        return '<label class="l" for="f_' + i + '">' + esc(K.label(b.name)) + (b.def ? ' <span class="tiny">(default ' + esc(b.def) + ')</span>' : '') + '</label>' +
          '<input type="text" id="f_' + i + '" data-blank="' + esc(b.name) + '" value="' + esc(v) + '" placeholder="' + esc(b.def || K.label(b.name)) + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="' + (i === bl.length - 1 ? 'done' : 'next') + '">';
      }).join('') + '</div>' +
      '<label class="l">Will copy</label><pre class="big prev' + (it.cmd.indexOf('\n') >= 0 ? ' ml' : '') + '" id="fillPrev"></pre><p class="hint" id="fillHint"></p>' +
      '<div class="btns"><button class="btn primary big wide" type="button" data-act="copyFilled">Copy</button></div>' +
      '<div class="btns"><button class="link" type="button" data-act="copyRaw">Copy with blanks as they are</button></div>');
    updateFill();
    var first = $('f_0');
    if (first && !first.value) { try { first.focus(); } catch (e) { /* nothing */ } }
  }
  function fillValues() {
    var vals = {}, ins = $('sheetBody').querySelectorAll('[data-blank]');
    for (var i = 0; i < ins.length; i++) vals[ins[i].getAttribute('data-blank')] = ins[i].value;
    return vals;
  }
  function updateFill() {
    var it = BYID[cur.id], p = $('fillPrev');
    if (!it || !p) return;
    var vals = fillValues(), text = K.fill(it.cmd, vals), miss = K.unfilled(it.cmd, vals);
    p.innerHTML = codeHtml(text);
    $('fillHint').textContent = miss.length ? 'Still blank: ' + miss.map(K.label).join(', ') + '. It copies as it shows.' : '';
  }
  function copyFilled() {
    var it = BYID[cur.id];
    if (!it) return;
    var vals = fillValues(), text = K.fill(it.cmd, vals);
    Object.keys(vals).forEach(function (k) { if (vals[k] !== '') data.lastVals[k] = vals[k].slice(0, 500); });
    copyText(text, function () { remember(it, text); closeSheet(); render(); flash(it.id); toast('Copied: ' + short(text)); });
  }

  function editSheet(it, opts) {
    opts = opts || {};
    cur.id = it ? it.id : '';
    var catNow = it ? it.cat : (opts.cat || (state.view === 'cat' && CATS[state.cat] ? state.cat : ''));
    if (!it && state.view === 'cat' && !CATS[state.cat]) { var any = ALL.filter(function (x) { return catOf(x).id === state.cat; })[0]; if (any) catNow = any.cat; }
    var customs = {};
    data.own.forEach(function (c) { if (c.cat && !CATS[c.cat]) customs[c.cat] = 1; });
    var opt = function (v, t) { return '<option value="' + esc(v) + '"' + (v === catNow ? ' selected' : '') + '>' + esc(t) + '</option>'; };
    var builtinEdit = it && it.builtin;
    openSheet(it ? 'Edit' : 'New command',
      '<label class="l" for="eTitle">Name</label><input type="text" id="eTitle" maxlength="140" value="' + esc(it ? it.title : (opts.title || '')) + '" placeholder="For example: Deploy the API">' +
      '<label class="l" for="eCmd">Command</label><textarea class="code" id="eCmd" rows="4" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="ssh deploy@{host} \'cd app &amp;&amp; git pull\'">' + esc(it ? it.cmd : (opts.cmd || '')) + '</textarea>' +
      '<p class="hint" id="eBlanks">Put a word in braces for a blank, like {branch}. Add a default with {port=3000}.</p>' +
      '<label class="l" for="eDesc">Note (optional)</label><textarea id="eDesc" rows="2" style="min-height:64px">' + esc(it ? it.desc : (opts.desc || '')) + '</textarea>' +
      (builtinEdit ? '' : '<label class="l" for="eCat">Category</label><select id="eCat">' + opt('', 'My commands') + Object.keys(customs).sort().map(function (k) { return opt(k, k); }).join('') +
        LIB.cats.map(function (c) { return opt(c.id, c.name); }).join('') + '<option value="__new">New category…</option></select>' +
        '<input type="text" id="eCatNew" class="hide" maxlength="60" placeholder="Category name" style="margin-top:8px">') +
      '<label class="l" for="eTags">Search words (optional)</label><input type="text" id="eTags" value="' + esc(it ? (it.tags || []).join(', ') : '') + '" placeholder="deploy, prod" autocapitalize="off">' +
      '<div class="btns"><button class="btn primary big wide" type="button" data-act="saveEdit">Save</button></div>' +
      (builtinEdit && it.edited ? '<div class="btns"><button class="btn wide" type="button" data-act="restoreCur">Restore the original</button></div>' : '') +
      (builtinEdit ? '<p class="hint">Your edit replaces the built-in one on this device. You can restore the original any time.</p>' : ''));
    showBlanks();
  }
  function showBlanks() {
    var e = $('eCmd'), h = $('eBlanks');
    if (!e || !h) return;
    var bl = K.blanks(e.value);
    h.textContent = bl.length ? 'Blanks: ' + bl.map(function (b) { return b.name + (b.def ? ' (default ' + b.def + ')' : ''); }).join(', ') : 'Put a word in braces for a blank, like {branch}. Add a default with {port=3000}.';
  }
  function saveEdit() {
    var it = BYID[cur.id];
    var cmd = $('eCmd').value.replace(/\r\n?/g, '\n');
    if (!cmd.trim()) { toast('Type the command first.'); $('eCmd').focus(); return; }
    var c = K.cleanCommand({ title: $('eTitle').value, cmd: cmd, desc: $('eDesc').value, tags: $('eTags').value, cat: '' });
    if (it && it.builtin) {
      c.cat = it.cat;
      data.overrides[it.id] = c;
    } else {
      var sel = $('eCat').value, cat = sel === '__new' ? $('eCatNew').value.trim().slice(0, 60) : sel;
      if (it) {
        var own = data.own.filter(function (x) { return x.id === it.id; })[0];
        if (own) { own.title = c.title; own.cmd = c.cmd; own.desc = c.desc; own.tags = c.tags; own.cat = cat; own.updated = Date.now(); }
      } else {
        data.own.push({ id: uid(), title: c.title, cmd: c.cmd, desc: c.desc, tags: c.tags, cat: cat, created: Date.now() });
      }
    }
    save(); closeSheet(); render(); toast('Saved.');
  }

  // ---------------------------------------------------------------- import / export
  var lastExport = null;
  function stamp() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function ownForExport() { return data.own.map(function (c) { return { id: c.id, title: c.title, cmd: c.cmd, desc: c.desc, cat: c.cat, tags: c.tags }; }); }
  function exportSheet(name, text) {
    lastExport = { name: name, text: text, mime: 'application/json' };
    openSheet('Export', '<div class="group pad"><div class="t">' + esc(name) + '</div><div class="t2">' + Math.max(1, Math.round(text.length / 1024)) + ' KB</div></div>' +
      '<div class="btns"><button class="btn primary wide" type="button" data-act="saveFile">' + (canShareFiles() ? 'Save or share file' : 'Download file') + '</button>' +
      '<button class="btn wide" type="button" data-act="copyExport">Copy as text</button></div>' +
      '<p class="tiny" style="margin:12px 2px">On iPhone, pick <b>Save to Files</b> in the share menu. Bring it back with Import or restore.</p>');
  }
  function canShareFiles() {
    try {
      if (!navigator.canShare || !window.File) return false;
      if (!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) return false;
      return navigator.canShare({ files: [new File(['x'], 'x.txt', { type: 'text/plain' })] });
    } catch (e) { return false; }
  }
  function download(blob, name) {
    var a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
  }
  function saveFile() {
    var x = lastExport;
    if (!x) return;
    var blob = new Blob([x.text], { type: x.mime });
    if (canShareFiles()) {
      var file = new File([blob], x.name, { type: x.mime });
      navigator.share({ files: [file], title: x.name }).catch(function (e) { if (!e || e.name !== 'AbortError') download(blob, x.name); });
      return;
    }
    download(blob, x.name);
  }
  var pendingImport = null;
  function showImport(res) {
    if (res.error) { openSheet('Import', '<div class="banner" style="background:var(--redSoft)"><div class="grow"><b>Couldn\'t import</b>' + esc(res.error) + '</div></div>'); return; }
    pendingImport = res;
    if (res.kind === 'backup') {
      openSheet('Restore', '<div class="group pad"><div class="t">Backup file</div><div class="t2">' + plural(res.commands.length, 'command') + ' of yours, ' +
        plural(Object.keys(res.state.favs).length, 'star') + ', ' + plural(Object.keys(res.state.overrides).length, 'edit') + '</div></div>' +
        '<div class="btns"><button class="btn primary wide" type="button" data-act="doImport" data-v="merge">Add to what I have</button>' +
        '<button class="btn danger wide" type="button" data-act="doImport" data-v="replace">Replace everything on this device</button></div>');
    } else {
      doImport('merge');
    }
  }
  function doImport(mode) {
    var res = pendingImport;
    pendingImport = null;
    if (!res) return;
    var builtinCmds = LIB.commands.map(function (c) { return c.cmd; });
    if (mode === 'replace') {
      var keepTheme = data.settings.theme;
      data = blank(); data.settings.theme = keepTheme;
    }
    var idMap = {}, ownIds = (res.state && res.state.ownIds) || [];
    var before = data.own.length;
    var r = K.merge(data.own, res.commands, builtinCmds, uid);
    // keep stars and history pointing at the right commands
    data.own.slice(before).forEach(function (c) {
      for (var i = 0; i < res.commands.length; i++) if (res.commands[i].cmd === c.cmd && ownIds[i]) idMap[ownIds[i]] = c.id;
    });
    if (res.state) {
      var s = res.state, map = function (id) { return idMap[id] || id; };
      Object.keys(s.favs).forEach(function (id) { data.favs[map(id)] = 1; });
      Object.keys(s.uses).forEach(function (id) { data.uses[map(id)] = Math.max(data.uses[map(id)] || 0, s.uses[id]); });
      Object.keys(s.hidden).forEach(function (id) { data.hidden[id] = 1; });
      Object.keys(s.hiddenCats).forEach(function (id) { data.hiddenCats[id] = 1; });
      Object.keys(s.overrides).forEach(function (id) { if (!data.overrides[id]) data.overrides[id] = s.overrides[id]; });
      Object.keys(s.lastVals).forEach(function (k) { if (data.lastVals[k] === undefined) data.lastVals[k] = s.lastVals[k]; });
      if (mode === 'replace') {
        if (s.settings.theme) data.settings.theme = s.settings.theme;
        if (s.settings.tap) data.settings.tap = s.settings.tap;
        data.recent = s.recent.map(function (x) { return { id: map(x.id), title: x.title, text: x.text, at: x.at }; });
      }
    }
    save(); applyTheme(); closeSheet(); go('saved', { root: true });
    toast(mode === 'replace' ? 'Restored. ' + plural(r.added, 'command') + ' of yours.' : 'Added ' + plural(r.added, 'command') + (r.skipped ? ', skipped ' + r.skipped + ' already here' : '') + '.');
  }

  // ---------------------------------------------------------------- actions
  var ACT = {
    info: function (el) { var it = BYID[el.getAttribute('data-id')]; if (it) detailSheet(it); else toast('That command was deleted.'); },
    openCat: function (el) { go('cat', { push: true, cat: el.getAttribute('data-cat') }); },
    clearQ: function () { state.q = ''; state.sel = -1; var q = $('q'); if (q) { q.value = ''; q.focus(); } syncClear(); drawResults(); },
    newCmd: function () { editSheet(null); },
    copyCur: function () { var it = BYID[cur.id]; if (!it) return; if (K.blanks(it.cmd).length) fillSheet(it); else { closeSheet(); useCommand(it); } },
    favCur: function () {
      var it = BYID[cur.id]; if (!it) return;
      if (data.favs[it.id]) delete data.favs[it.id]; else data.favs[it.id] = 1;
      save(); detailSheet(it); render(); toast(data.favs[it.id] ? 'Starred.' : 'Removed from Saved.');
    },
    editCur: function () { var it = BYID[cur.id]; if (it) editSheet(it); },
    dupCur: function () { var it = BYID[cur.id]; if (it) editSheet(null, { title: it.title + ' (copy)', cmd: it.cmd, desc: it.desc, cat: it.builtin ? '' : it.cat }); },
    shareCur: function () { var it = BYID[cur.id]; if (it && navigator.share) navigator.share({ title: it.title, text: it.cmd }).catch(function () { /* closed */ }); },
    hideCur: function () {
      var it = BYID[cur.id]; if (!it) return;
      data.hidden[it.id] = 1; delete data.favs[it.id];
      save(); closeSheet(); render(); toast('Hidden. Bring it back in Settings.');
    },
    delCur: function () {
      var it = BYID[cur.id]; if (!it) return;
      if (!confirm('Delete “' + it.title + '”?')) return;
      data.own = data.own.filter(function (c) { return c.id !== it.id; }); delete data.favs[it.id];
      save(); closeSheet(); render(); toast('Deleted.');
    },
    restoreCur: function () { delete data.overrides[cur.id]; save(); closeSheet(); render(); toast('Original restored.'); },
    saveEdit: saveEdit,
    copyFilled: copyFilled,
    copyRaw: function () { var it = BYID[cur.id]; if (it) copyText(it.cmd, function () { remember(it, it.cmd); closeSheet(); render(); toast('Copied with blanks.'); }); },
    clearRecent: function () { if (!confirm('Clear the recent list?')) return; data.recent = []; save(); render(); },
    theme: function (el) { data.settings.theme = el.getAttribute('data-v'); save(); applyTheme(); render(); },
    exportOwn: function () {
      if (!data.own.length) { toast('Add a command of your own first.'); return; }
      exportSheet('my-commands-' + stamp() + '.json', JSON.stringify({ app: 'command-vault', kind: 'commands', version: 1, exported: new Date().toISOString(), commands: ownForExport() }, null, 2));
    },
    backup: function () {
      exportSheet('command-vault-backup-' + stamp() + '.json', JSON.stringify({ app: 'command-vault', kind: 'backup', version: 1, exported: new Date().toISOString(),
        commands: ownForExport(), favs: data.favs, uses: data.uses, recent: data.recent, overrides: data.overrides, hidden: data.hidden, hiddenCats: data.hiddenCats, lastVals: data.lastVals, settings: data.settings }, null, 2));
    },
    saveFile: saveFile,
    copyExport: function () { if (lastExport) copyText(lastExport.text, function () { toast('Copied. Paste it into Notes to keep it.'); }); },
    import: function () { var f = $('fileIn'); f.value = ''; f.click(); },
    doImport: function (el) {
      var mode = el.getAttribute('data-v');
      if (mode === 'replace' && !confirm('Replace your commands, stars and edits on this device with the backup?')) return;
      doImport(mode);
    },
    unhide: function () { var n = Object.keys(data.hidden).length; data.hidden = {}; save(); render(); toast(plural(n, 'command') + ' back.'); },
    resetEdits: function () { if (!confirm('Put every built-in command you edited back to the original?')) return; data.overrides = {}; save(); render(); toast('Done.'); },
    eraseAll: function () {
      if (!confirm('Erase your commands, stars, edits and history on this device? Back up first if you want to keep them.')) return;
      var keep = data.settings; data = blank(); data.settings = keep; save(); toast('Everything erased.'); go('vault', { root: true });
    }
  };
  // 'tap' is both a row action and a settings choice: the settings buttons carry data-v.
  ACT.tap = (function (rowTap) {
    return function (el) {
      if (el.hasAttribute('data-v')) { data.settings.tap = el.getAttribute('data-v'); save(); render(); return; }
      rowTap(el);
    };
  })(function (el) {
    var id = el.getAttribute('data-id'), it = BYID[id], text = el.getAttribute('data-text');
    if (text !== null) {
      var who = it || { id: id, title: 'Copied', cmd: text };
      copyText(text, function () { remember(who, text); if (state.view === 'recent') render(); flash(id); toast('Copied: ' + short(text)); });
      return;
    }
    if (!it) return;
    if (data.settings.tap === 'details') detailSheet(it); else useCommand(it);
  });

  document.addEventListener('click', function (e) {
    var tab = closest(e.target, '[data-tab]');
    if (tab) { if (sheetOpen()) closeSheet(); go(tab.getAttribute('data-tab'), { root: true }); return; }
    var el = closest(e.target, '[data-act]');
    if (!el || el.disabled) return;
    var fn = ACT[el.getAttribute('data-act')];
    if (fn) { e.preventDefault(); fn(el); }
  });
  $('backBtn').addEventListener('click', back);
  $('sheetClose').addEventListener('click', closeSheet);
  $('shade').addEventListener('click', closeSheet);
  function syncClear() { var b = view.querySelector('.clr'); if (b) b.className = 'clr' + (state.q ? '' : ' hide'); }
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'q') { state.q = t.value; state.sel = state.q.trim() ? 0 : -1; syncClear(); drawResults(); scroller.scrollTop = 0; return; }
    if (t.hasAttribute && t.hasAttribute('data-blank')) { updateFill(); return; }
    if (t.id === 'eCmd') showBlanks();
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'eCat') { $('eCatNew').className = t.value === '__new' ? '' : 'hide'; if (t.value === '__new') $('eCatNew').focus(); return; }
    if (t.getAttribute && t.getAttribute('data-sw') === 'cat') {
      var id = t.getAttribute('data-id');
      if (t.checked) delete data.hiddenCats[id]; else data.hiddenCats[id] = 1;
      save(); return;
    }
    if (t.id === 'fileIn') {
      var f = t.files && t.files[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { showImport({ error: 'That file is bigger than 5 MB.' }); return; }
      var rd = new FileReader();
      rd.onload = function () { showImport(K.readImport(String(rd.result || ''))); };
      rd.onerror = function () { showImport({ error: 'Couldn\'t read that file.' }); };
      rd.readAsText(f);
    }
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target, inField = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    if (e.key === 'Escape') {
      if (sheetOpen()) { closeSheet(); return; }
      if (t && t.id === 'q' && state.q) { ACT.clearQ(); return; }
    }
    if (sheetOpen()) {
      if (e.key === 'Enter' && t && t.hasAttribute && t.hasAttribute('data-blank')) {
        e.preventDefault();
        var ins = $('sheetBody').querySelectorAll('[data-blank]'), i = Array.prototype.indexOf.call(ins, t);
        if (i < ins.length - 1) ins[i + 1].focus(); else copyFilled();
      }
      return;
    }
    if (t && t.id === 'q') {
      var n = state.results.length;
      if (e.key === 'ArrowDown' && n) { e.preventDefault(); state.sel = Math.min(n - 1, state.sel + 1); markSel(); }
      else if (e.key === 'ArrowUp' && n) { e.preventDefault(); state.sel = Math.max(0, state.sel - 1); markSel(); }
      else if (e.key === 'Enter' && n) { e.preventDefault(); var it = state.results[Math.max(0, state.sel)]; if (it) { if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) t.blur(); useCommand(it); } }
      return;
    }
    if (inField || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/') {
      e.preventDefault();
      if (state.view !== 'vault') go('vault', { root: true });
      var q = $('q'); if (q) { q.focus(); q.select(); }
    }
  });
  scroller.addEventListener('scroll', function () {
    var b = $('bar'), on = scroller.scrollTop > 30;
    if (on !== / scrolled/.test(b.className)) b.className = b.className.replace(' scrolled', '') + (on ? ' scrolled' : '');
  }, { passive: true });
  function setH() { document.documentElement.style.setProperty('--appH', window.innerHeight + 'px'); }
  window.addEventListener('resize', setH);
  window.addEventListener('orientationchange', function () { setTimeout(setH, 300); });

  // ---------------------------------------------------------------- start
  load();
  rebuild();
  if (!store.get(CONFIG.storageKey)) store.set(CONFIG.storageKey, JSON.stringify(data));
  document.title = CONFIG.appName;
  $('brandName').textContent = CONFIG.appName;
  setH();
  applyTheme();
  render();
  window.__cv = { data: function () { return data; }, state: state, all: function () { return ALL; }, copyText: copyText, legacyCopy: legacyCopy };
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* offline mode not available */ }); });
  }
})();
