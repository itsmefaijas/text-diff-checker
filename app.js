(function () {
  'use strict';
  var D = window.Diff, $ = function (id) { return document.getElementById(id); }, timer = null, lastUnified = '';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function opts() { return { ignoreWs: $('ws').checked, ignoreCase: $('case').checked, ignoreBlank: $('blank').checked, ignorePunct: $('punct').checked }; }
  var choices = {}, cur = -1;
  function inline(a, b) {
    var ops = D.wordDiff(a, b, opts()), L = document.createDocumentFragment(), R = document.createDocumentFragment();
    ops.forEach(function (o) { if (o.t === '=') { L.appendChild(document.createTextNode(o.a)); R.appendChild(document.createTextNode(o.b)); } else if (o.t === '-') L.appendChild(el('del', null, o.a)); else R.appendChild(el('ins', null, o.b)); });
    return [L, R];
  }
  function side(ops) {
    var t = el('table', 'd');
    var rs = D.rows(ops); if ($('fold').checked) rs = D.foldRows(rs, 3);
    rs.forEach(function (r) {
      if (r.type === 'fold') { var f = el('tr', 'fold'), td = el('td', null, '⋯ ' + r.count + ' unchanged line(s)'); td.colSpan = 4; f.appendChild(td); t.appendChild(f); return; }
      var tr = el('tr', r.type === 'same' ? null : 'chg'), l = el('td', r.type === 'same' ? '' : r.left != null ? 'del' : ''), rt = el('td', r.type === 'same' ? '' : r.right != null ? 'add' : '');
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
  function chars() {
    var box = el('div', 'prose mono');
    D.charDiff($('a').value, $('b').value, opts()).forEach(function (o) { box.appendChild(o.t === '=' ? document.createTextNode(o.b) : o.t === '-' ? el('del', null, o.a) : el('ins', null, o.b)); });
    return box;
  }
  function mergeUi(ops) {
    var bl = D.blocks(ops), box = $('merge'); box.textContent = '';
    bl.forEach(function (b) {
      if (b.type !== 'change') return;
      var d = el('div', 'mblock'), head = el('div', 'row');
      head.appendChild(el('strong', null, 'Change ' + (b.id + 1)));
      ['left', 'right', 'both'].forEach(function (c) {
        var lab = el('label'), r = el('input'); r.type = 'radio'; r.name = 'm' + b.id; r.value = c; r.checked = (choices[b.id] || 'right') === c;
        r.onchange = function () { choices[b.id] = c; $('merged').value = D.merge(bl, choices); };
        lab.appendChild(r); lab.appendChild(document.createTextNode(' ' + { left: 'Original', right: 'Changed', both: 'Both' }[c])); head.appendChild(lab);
      });
      d.appendChild(head);
      if (b.left.length) d.appendChild(el('pre', 'mdel', b.left.join('\n')));
      if (b.right.length) d.appendChild(el('pre', 'mins', b.right.join('\n')));
      box.appendChild(d);
    });
    if (!box.children.length) box.appendChild(el('p', 'note', 'No changes to merge.'));
    $('merged').value = D.merge(bl, choices);
    return bl;
  }
  var lastBlocks = [];
  function jump(dir) {
    var list = $('out').querySelectorAll('tr.chg, del, ins'); if (!list.length) { $('pos').textContent = ''; return; }
    cur = (cur + dir + list.length) % list.length; list[cur].scrollIntoView({ block: 'center', behavior: 'smooth' });
    Array.prototype.forEach.call(list, function (x) { x.classList.remove('here'); }); list[cur].classList.add('here');
    $('pos').textContent = (cur + 1) + ' of ' + list.length;
  }
  function render() {
    var a = $('a').value, b = $('b').value, ops = D.lineDiff(a, b, opts()), s = D.stats(ops), out = $('out');
    lastUnified = D.unified(ops, 'original', 'changed');
    var o = opts(), anyOpt = o.ignoreWs || o.ignoreCase || o.ignoreBlank || o.ignorePunct;
    $('stats').textContent = !s.added && !s.removed ? 'The two texts are the same' + (anyOpt ? ' (with the options above).' : '.') : s.removed + ' line(s) removed, ' + s.added + ' added, ' + s.same + ' unchanged · ' + D.similarity(ops) + '% alike.';
    lastBlocks = mergeUi(D.lineDiff(a, b, {})); cur = -1; $('pos').textContent = '';
    out.textContent = '';
    var v = $('view').value;
    if (v === 'unified') out.appendChild(el('pre', 'u', lastUnified || 'No differences.'));
    else if (v === 'words') out.appendChild(words());
    else if (v === 'chars') out.appendChild(chars());
    else out.appendChild(side(ops));
  }
  function soon() { clearTimeout(timer); timer = setTimeout(render, 150); }
  ['a', 'b'].forEach(function (id) { $(id).addEventListener('input', soon); });
  ['view', 'ws', 'case', 'blank', 'punct', 'fold'].forEach(function (id) { $(id).addEventListener('change', render); });
  ['a', 'b'].forEach(function (id) { $(id).addEventListener('input', function () { choices = {}; }); });
  $('next').onclick = function () { jump(1); }; $('prev').onclick = function () { jump(-1); };
  $('print').onclick = function () { window.print(); };
  $('allLeft').onclick = function () { lastBlocks.forEach(function (b) { if (b.type === 'change') choices[b.id] = 'left'; }); mergeUi(D.lineDiff($('a').value, $('b').value, {})); };
  $('allRight').onclick = function () { choices = {}; mergeUi(D.lineDiff($('a').value, $('b').value, {})); };
  $('copyMerged').onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText($('merged').value); };
  $('dlMerged').onclick = function () { var x = document.createElement('a'); x.href = URL.createObjectURL(new Blob([$('merged').value], { type: 'text/plain' })); x.download = 'merged.txt'; document.body.appendChild(x); x.click(); x.remove(); };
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
