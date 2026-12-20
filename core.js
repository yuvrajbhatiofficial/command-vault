/* Command Vault core: blanks ({name}), search, import and export.
   No screen code here, so it can be tested on its own.
   Written in older-style JavaScript so it runs on iOS 15 Safari (no lookbehind, no ?. or ??). */
(function (root) {
  'use strict';
  var NAME = /^[A-Za-z_][A-Za-z0-9_\-]*$/;

  // ---------------------------------------------------------------- blanks
  // A blank is {name} or {name=default}. These are left alone:
  //   ${VAR}  %{x}  {{.Go}}  {}  {a,b}  {1..5}  and \{name} (written as a plain {name}).
  function scan(cmd) {
    var s = String(cmd || ''), out = [], re = /\{([^{}\n]*)\}/g, m;
    while ((m = re.exec(s))) {
      var start = m.index, end = start + m[0].length;
      var prev = start > 0 ? s.charAt(start - 1) : '', next = s.charAt(end);
      if (prev === '$' || prev === '%' || prev === '{' || next === '}') continue;
      var inner = m[1], eq = inner.indexOf('='), name = eq < 0 ? inner : inner.slice(0, eq);
      var def = eq < 0 ? '' : inner.slice(eq + 1);
      if (!NAME.test(name)) continue;
      out.push({ name: name, def: def, start: start, end: end, escaped: prev === '\\' });
    }
    return out;
  }
  // The blanks to ask for, once each, in order. The first default given for a name wins.
  function blanks(cmd) {
    var seen = {}, list = [];
    scan(cmd).forEach(function (b) {
      if (b.escaped) return;
      if (seen[b.name]) { if (!seen[b.name].def && b.def) seen[b.name].def = b.def; return; }
      seen[b.name] = { name: b.name, def: b.def };
      list.push(seen[b.name]);
    });
    return list;
  }
  // Put the values in. Empty value: use the default; no default: leave {name} so it shows.
  function fill(cmd, values) {
    var s = String(cmd || ''), parts = [], pos = 0, defs = {};
    values = values || {};
    blanks(s).forEach(function (b) { defs[b.name] = b.def; });
    scan(s).forEach(function (b) {
      if (b.escaped) { parts.push(s.slice(pos, b.start - 1)); parts.push(s.slice(b.start, b.end)); pos = b.end; return; }
      var v = values[b.name];
      v = v === undefined || v === null ? '' : String(v);
      if (v === '') v = defs[b.name] || '';
      parts.push(s.slice(pos, b.start));
      parts.push(v === '' ? '{' + b.name + '}' : v);
      pos = b.end;
    });
    parts.push(s.slice(pos));
    return parts.join('');
  }
  function unfilled(cmd, values) {
    values = values || {};
    return blanks(cmd).filter(function (b) { return !String(values[b.name] || '').length && !b.def; }).map(function (b) { return b.name; });
  }
  // Split a command into text and blank pieces, for colouring on screen.
  function pieces(cmd) {
    var s = String(cmd || ''), out = [], pos = 0;
    scan(s).forEach(function (b) {
      if (b.escaped) { out.push({ t: s.slice(pos, b.start - 1) }); out.push({ t: s.slice(b.start, b.end) }); pos = b.end; return; }
      if (b.start > pos) out.push({ t: s.slice(pos, b.start) });
      out.push({ t: s.slice(b.start, b.end), blank: b.name });
      pos = b.end;
    });
    if (pos < s.length) out.push({ t: s.slice(pos) });
    return out;
  }
  function label(name) {
    var t = String(name).replace(/[_\-]+/g, ' ').trim();
    if (t === t.toUpperCase() && t.length > 1) return t;
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  // ---------------------------------------------------------------- search
  function norm(s) { return String(s || '').toLowerCase(); }
  function words(s) { return norm(s).split(/[^a-z0-9]+/).filter(Boolean); }
  function startsWord(hay, term) {
    var i = hay.indexOf(term);
    while (i >= 0) {
      if (i === 0 || /[^a-z0-9]/.test(hay.charAt(i - 1))) return true;
      i = hay.indexOf(term, i + 1);
    }
    return false;
  }
  function subseq(hay, term) {
    var j = 0;
    for (var i = 0; i < hay.length && j < term.length; i++) if (hay.charAt(i) === term.charAt(j)) j++;
    return j === term.length;
  }
  function termScore(it, term) {
    var a = rawScore(it, term);
    if (a < 10 && term.length > 3 && term.charAt(term.length - 1) === 's') a = Math.max(a, rawScore(it, term.slice(0, -1)));
    return a;
  }
  function rawScore(it, term) {
    var t = it._t, best = 0;
    if (startsWord(t.title, term)) best = 10;
    else if (t.title.indexOf(term) >= 0) best = 7;
    if (best < 8 && startsWord(t.cmd, term)) best = Math.max(best, 8);
    else if (best < 6 && t.cmd.indexOf(term) >= 0) best = Math.max(best, 5);
    if (best < 6 && startsWord(t.tags, term)) best = 6;
    if (best < 4 && t.cat.indexOf(term) >= 0) best = 4;
    if (best < 2 && t.desc.indexOf(term) >= 0) best = 2;
    if (!best && term.length >= 3 && (subseq(t.title, term) || subseq(t.head, term))) best = 1;
    return best;
  }
  function prep(it, catName) {
    it._t = { title: norm(it.title), cmd: norm(it.cmd), head: norm(it.cmd).split(/\s+/).slice(0, 2).join(' '), tags: norm((it.tags || []).join(' ')), desc: norm(it.desc), cat: norm(catName || it.cat) };
    return it;
  }
  // items need _t (call prep first). extra(it) can add a small boost (favourites, use count).
  function search(items, query, extra) {
    var q = norm(query).trim();
    if (!q) return [];
    var terms = q.split(/\s+/).filter(Boolean), res = [], exact = false;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], total = 0, ok = true, fuzzy = false;
      for (var k = 0; k < terms.length; k++) {
        var sc = termScore(it, terms[k]);
        if (!sc) { ok = false; break; }
        if (sc === 1) fuzzy = true;
        total += sc;
      }
      if (!ok) continue;
      if (norm(it.cmd).indexOf(q) === 0) total += 6;
      else if (terms.length > 1 && it._t.title.indexOf(q) >= 0) total += 5;
      if (extra) total += extra(it) || 0;
      if (!fuzzy) exact = true;
      res.push({ it: it, s: total, f: fuzzy });
    }
    // Loose (spelled-out-of-order) matches only show when nothing matches properly.
    if (exact) res = res.filter(function (r) { return !r.f; });
    res.sort(function (a, b) { return b.s - a.s || a.it.title.length - b.it.title.length || (a.it.title < b.it.title ? -1 : 1); });
    return res.map(function (r) { return r.it; });
  }

  // ---------------------------------------------------------------- import and export
  var LIMITS = { title: 140, cmd: 20000, desc: 2000, cat: 60, tag: 40, tags: 20, commands: 5000 };
  function str(v, max) { return typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, max) : ''; }
  function cleanTags(v) {
    var list = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[,\s]+/) : [];
    var out = [];
    list.forEach(function (t) { t = str(t, LIMITS.tag).trim().toLowerCase(); if (t && out.indexOf(t) < 0 && out.length < LIMITS.tags) out.push(t); });
    return out;
  }
  function cleanCommand(c) {
    if (!c || typeof c !== 'object') return null;
    var cmd = str(c.cmd !== undefined ? c.cmd : c.command, LIMITS.cmd).replace(/\r\n?/g, '\n');
    if (!cmd.trim()) return null;
    var title = str(c.title !== undefined ? c.title : c.name, LIMITS.title).trim();
    if (!title) title = cmd.split('\n')[0].slice(0, 60).trim();
    return {
      title: title, cmd: cmd,
      desc: str(c.desc !== undefined ? c.desc : c.description, LIMITS.desc).trim(),
      cat: str(c.cat !== undefined ? c.cat : c.category, LIMITS.cat).trim(),
      tags: cleanTags(c.tags)
    };
  }
  // Reads an imported file. Returns { kind: 'backup'|'commands', commands: [...], state: {...} } or { error }.
  function readImport(text) {
    var d;
    try { d = JSON.parse(String(text || '').replace(/^\uFEFF/, '')); } catch (e) { return { error: 'That file isn\'t valid JSON.' }; }
    var list = Array.isArray(d) ? d : d && Array.isArray(d.commands) ? d.commands : null;
    if (!list) return { error: 'No commands found in that file.' };
    var cmds = [], bad = 0;
    list.slice(0, LIMITS.commands).forEach(function (c) { var x = cleanCommand(c); if (x) cmds.push(x); else bad++; });
    var out = { kind: d && !Array.isArray(d) && d.kind === 'backup' ? 'backup' : 'commands', commands: cmds, skippedBad: bad };
    if (out.kind === 'backup') out.state = cleanState(d);
    if (!cmds.length && out.kind !== 'backup') return { error: 'No commands found in that file.' };
    return out;
  }
  function isObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }
  function cleanState(d) {
    var s = { favs: {}, hidden: {}, hiddenCats: {}, overrides: {}, lastVals: {}, settings: {}, uses: {} };
    ['favs', 'hidden', 'hiddenCats'].forEach(function (k) {
      if (isObj(d[k])) Object.keys(d[k]).slice(0, 5000).forEach(function (id) { if (d[k][id]) s[k][str(id, 200)] = 1; });
    });
    if (isObj(d.uses)) Object.keys(d.uses).slice(0, 5000).forEach(function (id) { var n = Number(d.uses[id]); if (n > 0) s.uses[str(id, 200)] = Math.min(Math.floor(n), 1e6); });
    if (isObj(d.overrides)) Object.keys(d.overrides).slice(0, 2000).forEach(function (id) { var c = cleanCommand(d.overrides[id]); if (c) s.overrides[str(id, 200)] = c; });
    if (isObj(d.lastVals)) Object.keys(d.lastVals).slice(0, 500).forEach(function (k) { if (NAME.test(k)) s.lastVals[k] = str(d.lastVals[k], 500); });
    if (isObj(d.settings)) {
      if (['auto', 'light', 'dark'].indexOf(d.settings.theme) >= 0) s.settings.theme = d.settings.theme;
      if (['copy', 'details'].indexOf(d.settings.tap) >= 0) s.settings.tap = d.settings.tap;
    }
    s.recent = Array.isArray(d.recent) ? d.recent.slice(0, 50).filter(function (r) { return r && typeof r.text === 'string'; })
      .map(function (r) { return { id: str(r.id, 200), text: str(r.text, LIMITS.cmd), title: str(r.title, LIMITS.title), at: Number(r.at) || 0 }; }) : [];
    s.ownIds = Array.isArray(d.commands) ? d.commands.map(function (c) { return c && typeof c.id === 'string' ? c.id.slice(0, 200) : ''; }) : [];
    return s;
  }
  // Adds incoming commands to own, skipping any whose command text is already there (built-in or own).
  function merge(own, incoming, existingCmds, makeId) {
    var have = {}, added = [], skipped = 0;
    (existingCmds || []).concat(own.map(function (c) { return c.cmd; })).forEach(function (t) { have[String(t).trim()] = 1; });
    incoming.forEach(function (c) {
      var key = c.cmd.trim();
      if (have[key]) { skipped++; return; }
      have[key] = 1;
      var x = { id: makeId(), title: c.title, cmd: c.cmd, desc: c.desc, cat: c.cat, tags: c.tags.slice(), created: Date.now() };
      own.push(x); added.push(x);
    });
    return { added: added.length, skipped: skipped, items: added };
  }

  root.CVCore = { scan: scan, blanks: blanks, fill: fill, unfilled: unfilled, pieces: pieces, label: label,
    prep: prep, search: search, words: words, readImport: readImport, cleanCommand: cleanCommand, merge: merge, LIMITS: LIMITS };
})(typeof window !== 'undefined' ? window : globalThis);
