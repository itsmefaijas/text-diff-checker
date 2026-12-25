(function () {
  'use strict';
  var D = window.Diff, $ = function (id) { return document.getElementById(id); }, timer = null, lastUnified = '';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function opts() { return { ignoreWs: $('ws').checked, ignoreCase: $('case').checked }; }
  function inline(a, b) {
    var ops = D.wordDiff(a, b, opts()), L = document.createDocumentFragment(), R = document.createDocumentFragment();
    ops.forEach(function (o) { if (o.t === '=') { L.appendChild(document.createTextNode(o.a)); R.appendChild(document.createTextNode(o.b)); } else if (o.t === '-') L.appendChild(el('del', null, o.a)); else R.appendChild(el('ins', null, o.b)); });
    return [L, R];
  }
  function side(ops) {
    var t = el('table', 'd');
    D.rows(ops).forEach(function (r) {
      var tr = el('tr'), l = el('td', r.type === 'same' ? '' : r.left != null ? 'del' : ''), rt = el('td', r.type === 'same' ? '' : r.right != null ? 'add' : '');
      if (r.type === 'change' && r.left.length + r.right.length < 4000) { var p = inline(r.left, r.right); l.appendChild(p[0]); rt.appendChild(p[1]); }
      else { l.textContent = r.left != null ? r.left : ''; rt.textContent = r.right != null ? r.right : ''; }
      tr.appendChild(el('td', 'n', r.ln || '')); tr.appendChild(l); tr.appendChild(el('td', 'n', r.rn || '')); tr.appendChild(rt); t.appendChild(tr);
    });
    return t;
  }
  function words() {
    var box = el('div', 'prose');
    D.wordDiff($('a').value, $('b').value, opts()).forEach(function (o) { box.appendChild(o.t === '=' ? document.createTextNode(o.b) : o.t === '-' ? el('del', null, o.a) : el('ins', null, o.b)); });
    return box;
  }
  function render() {
    var a = $('a').value, b = $('b').value, ops = D.lineDiff(a, b, opts()), s = D.stats(ops), out = $('out');
    lastUnified = D.unified(ops, 'original', 'changed');
    $('stats').textContent = !s.added && !s.removed ? 'The two texts are the same' + (opts().ignoreWs || opts().ignoreCase ? ' (with the options above).' : '.') : s.removed + ' line(s) removed, ' + s.added + ' added, ' + s.same + ' unchanged.';
    out.textContent = '';
    var v = $('view').value;
    if (v === 'unified') out.appendChild(el('pre', 'u', lastUnified || 'No differences.'));
    else if (v === 'words') out.appendChild(words());
    else out.appendChild(side(ops));
  }
  function soon() { clearTimeout(timer); timer = setTimeout(render, 150); }
  ['a', 'b'].forEach(function (id) { $(id).addEventListener('input', soon); });
  ['view', 'ws', 'case'].forEach(function (id) { $(id).addEventListener('change', render); });
  $('swap').onclick = function () { var t = $('a').value; $('a').value = $('b').value; $('b').value = t; render(); };
  $('sample').onclick = function () {
    $('a').value = 'Quotation for Al Noor Trading\nItem: Website design\nPrice: OMR 350\nDelivery: 14 days\nPayment: 50% advance';
    $('b').value = 'Quotation for Al Noor Trading LLC\nItem: Website design\nPrice: OMR 320\nDelivery: 10 days\nPayment: 50% advance\nValid until 31 January';
    render();
  };
  [['fa', 'a'], ['fb', 'b']].forEach(function (p) { $(p[0]).addEventListener('change', function () { var f = $(p[0]).files[0]; if (f) f.text().then(function (t) { $(p[1]).value = t; render(); }); }); });
  $('copy').onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText(lastUnified); };
  $('dl').onclick = function () { var x = document.createElement('a'); x.href = URL.createObjectURL(new Blob([lastUnified], { type: 'text/x-diff' })); x.download = 'changes.diff'; x.click(); };
  render();
})();
