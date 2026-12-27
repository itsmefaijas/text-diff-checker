/* Myers diff for lines and words. Browser: window.Diff. Node: require('./diff.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Diff = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /** ops: [{t:'=',a,b}|{t:'-',a}|{t:'+',b}] using item keys for comparison */
  function diff(A, B, key) {
    key = key || function (x) { return x; };
    var ka = A.map(key), kb = B.map(key), pre = 0, suf = 0;
    while (pre < ka.length && pre < kb.length && ka[pre] === kb[pre]) pre++;
    while (suf < ka.length - pre && suf < kb.length - pre && ka[ka.length - 1 - suf] === kb[kb.length - 1 - suf]) suf++;
    var a = ka.slice(pre, ka.length - suf), b = kb.slice(pre, kb.length - suf), n = a.length, m = b.length, max = n + m, v = { 1: 0 }, trace = [];
    outer: for (var d = 0; d <= max; d++) {
      trace.push(Object.assign({}, v));
      for (var k = -d; k <= d; k += 2) {
        var x = (k === -d || (k !== d && v[k - 1] < v[k + 1])) ? v[k + 1] : v[k - 1] + 1, y = x - k;
        while (x < n && y < m && a[x] === b[y]) { x++; y++; }
        v[k] = x;
        if (x >= n && y >= m) break outer;
      }
    }
    var mid = [], X = n, Y = m;
    for (var D = trace.length - 1; D > 0; D--) {
      var vv = trace[D], kk = X - Y, prevK = (kk === -D || (kk !== D && vv[kk - 1] < vv[kk + 1])) ? kk + 1 : kk - 1;
      var px = vv[prevK], py = px - prevK;
      while (X > px && Y > py) { mid.push({ t: '=', i: X - 1, j: Y - 1 }); X--; Y--; }
      if (X === px) mid.push({ t: '+', j: Y - 1 }); else mid.push({ t: '-', i: X - 1 });
      X = px; Y = py;
    }
    while (X > 0 && Y > 0) { mid.push({ t: '=', i: X - 1, j: Y - 1 }); X--; Y--; }
    mid.reverse();
    var ops = [];
    for (var i = 0; i < pre; i++) ops.push({ t: '=', a: A[i], b: B[i] });
    mid.forEach(function (o) { if (o.t === '=') ops.push({ t: '=', a: A[pre + o.i], b: B[pre + o.j] }); else if (o.t === '-') ops.push({ t: '-', a: A[pre + o.i] }); else ops.push({ t: '+', b: B[pre + o.j] }); });
    for (i = 0; i < suf; i++) ops.push({ t: '=', a: A[A.length - suf + i], b: B[B.length - suf + i] });
    return ops;
  }
  function norm(opts) { return function (s) { var x = s; if (opts.ignoreWs) x = x.replace(/\s+/g, ' ').trim(); if (opts.ignoreCase) x = x.toLowerCase(); if (opts.ignorePunct) x = x.replace(/[^\p{L}\p{M}\p{N}\s]/gu, ''); return x; }; }
  function lines(t) { var s = String(t).replace(/\r\n?/g, '\n'); if (s === '') return []; return s.split('\n'); }
  function words(t) { return String(t).match(/\s+|[\p{L}\p{M}\p{N}_]+|[^\s\p{L}\p{M}\p{N}_]/gu) || []; }
  function lineDiff(a, b, opts) {
    opts = opts || {};
    var A = lines(a), B = lines(b);
    if (opts.ignoreBlank) { A = A.filter(function (x) { return x.trim() !== ''; }); B = B.filter(function (x) { return x.trim() !== ''; }); }
    return diff(A, B, norm(opts));
  }
  function wordDiff(a, b, opts) { return diff(words(a), words(b), norm(opts || {})); }
  function stats(ops) { var s = { same: 0, added: 0, removed: 0 }; ops.forEach(function (o) { if (o.t === '=') s.same++; else if (o.t === '+') s.added++; else s.removed++; }); return s; }
  /** pair runs of - and + into side-by-side rows with line numbers */
  function rows(ops) {
    var out = [], ln = 0, rn = 0, i = 0;
    while (i < ops.length) {
      if (ops[i].t === '=') { ln++; rn++; out.push({ type: 'same', left: ops[i].a, right: ops[i].b, ln: ln, rn: rn }); i++; continue; }
      var del = [], ins = [];
      while (i < ops.length && ops[i].t !== '=') { if (ops[i].t === '-') del.push(ops[i].a); else ins.push(ops[i].b); i++; }
      for (var k = 0; k < Math.max(del.length, ins.length); k++) {
        var r = { type: k < del.length && k < ins.length ? 'change' : k < del.length ? 'del' : 'add' };
        if (k < del.length) { r.left = del[k]; r.ln = ++ln; }
        if (k < ins.length) { r.right = ins[k]; r.rn = ++rn; }
        out.push(r);
      }
    }
    return out;
  }
  /** unified diff text (like `diff -u`) */
  function unified(ops, nameA, nameB, context) {
    context = context == null ? 3 : context;
    var items = [], ln = 0, rn = 0;
    ops.forEach(function (o) { if (o.t === '=') { ln++; rn++; items.push({ t: ' ', s: o.a, l: ln, r: rn }); } else if (o.t === '-') { ln++; items.push({ t: '-', s: o.a, l: ln, r: rn }); } else { rn++; items.push({ t: '+', s: o.b, l: ln, r: rn }); } });
    var changed = items.map(function (x, i) { return x.t !== ' ' ? i : -1; }).filter(function (i) { return i >= 0; });
    if (!changed.length) return '';
    var out = ['--- ' + (nameA || 'a'), '+++ ' + (nameB || 'b')], start = 0;
    while (start < changed.length) {
      var end = start;
      while (end + 1 < changed.length && changed[end + 1] - changed[end] <= context * 2 + 1) end++;
      var from = Math.max(0, changed[start] - context), to = Math.min(items.length - 1, changed[end] + context), body = items.slice(from, to + 1);
      var aLen = body.filter(function (x) { return x.t !== '+'; }).length, bLen = body.filter(function (x) { return x.t !== '-'; }).length;
      var aStart = aLen ? body.filter(function (x) { return x.t !== '+'; })[0].l : (from ? items[from - 1].l : 0);
      var bStart = bLen ? body.filter(function (x) { return x.t !== '-'; })[0].r : (from ? items[from - 1].r : 0);
      out.push('@@ -' + aStart + (aLen === 1 ? '' : ',' + aLen) + ' +' + bStart + (bLen === 1 ? '' : ',' + bLen) + ' @@');
      body.forEach(function (x) { out.push(x.t + x.s); });
      start = end + 1;
    }
    return out.join('\n') + '\n';
  }

  function charDiff(a, b, opts) { var o = opts || {}; return diff(Array.from(String(a)), Array.from(String(b)), function (c) { return o.ignoreCase ? c.toLowerCase() : c; }); }
  /** How alike two texts are, 0 to 100, from the share of items kept. */
  function similarity(ops) {
    var s = stats(ops), total = s.same * 2 + s.added + s.removed;
    return total ? Math.round(s.same * 2 / total * 1000) / 10 : 100;
  }
  /** Hide long runs of unchanged rows, keeping `ctx` rows around each change. */
  function foldRows(rs, ctx) {
    ctx = ctx == null ? 3 : ctx;
    var keep = rs.map(function (r) { return r.type !== 'same'; }), out = [], i;
    rs.forEach(function (r, k) { if (r.type !== 'same') for (i = Math.max(0, k - ctx); i <= Math.min(rs.length - 1, k + ctx); i++) keep[i] = true; });
    for (i = 0; i < rs.length; i++) {
      if (keep[i]) { out.push(rs[i]); continue; }
      var j = i; while (j < rs.length && !keep[j]) j++;
      out.push({ type: 'fold', count: j - i }); i = j - 1;
    }
    return out;
  }
  /** Group a diff into change blocks: [{ type: 'same', lines } | { type: 'change', id, left, right }]. */
  function blocks(ops) {
    var out = [], id = 0, i = 0;
    while (i < ops.length) {
      if (ops[i].t === '=') { var same = []; while (i < ops.length && ops[i].t === '=') { same.push(ops[i].b); i++; } out.push({ type: 'same', lines: same }); continue; }
      var l = [], r = []; while (i < ops.length && ops[i].t !== '=') { if (ops[i].t === '-') l.push(ops[i].a); else r.push(ops[i].b); i++; }
      out.push({ type: 'change', id: id++, left: l, right: r });
    }
    return out;
  }
  /** Build a merged text: for each change block keep 'left', 'right' (default) or 'both'. */
  function merge(bl, choices) {
    var out = [];
    bl.forEach(function (b) {
      if (b.type === 'same') { out.push.apply(out, b.lines); return; }
      var c = (choices || {})[b.id] || 'right';
      if (c === 'left' || c === 'both') out.push.apply(out, b.left);
      if (c === 'right' || c === 'both') out.push.apply(out, b.right);
    });
    return out.join('\n');
  }

  return { charDiff: charDiff, similarity: similarity, foldRows: foldRows, blocks: blocks, merge: merge, diff: diff, lines: lines, words: words, lineDiff: lineDiff, wordDiff: wordDiff, stats: stats, rows: rows, unified: unified };
});
