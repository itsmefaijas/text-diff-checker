const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../diff.js');
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');

test('basic line diff', () => {
  const ops = D.lineDiff('a\nb\nc', 'a\nx\nc');
  assert.deepEqual(ops.map(o => o.t), ['=', '-', '+', '=']);
  assert.deepEqual(D.stats(ops), { same: 2, added: 1, removed: 1 });
  assert.deepEqual(D.lineDiff('', 'x').map(o => o.t), ['+']);
});

test('options', () => {
  assert.deepEqual(D.stats(D.lineDiff('Hello  World', 'hello world', { ignoreWs: true, ignoreCase: true })), { same: 1, added: 0, removed: 0 });
});

test('minimal edit on random inputs', () => {
  for (let r = 0; r < 200; r++) {
    const rand = () => Array.from({ length: Math.floor(Math.random() * 12) }, () => 'abc'[Math.floor(Math.random() * 3)]);
    const a = rand(), b = rand(), ops = D.diff(a, b);
    assert.deepEqual(ops.filter(o => o.t !== '+').map(o => o.a), a);
    assert.deepEqual(ops.filter(o => o.t !== '-').map(o => o.b), b);
    // LCS by DP equals number of '=' ops
    const L = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) L[i][j] = a[i - 1] === b[j - 1] ? L[i - 1][j - 1] + 1 : Math.max(L[i - 1][j], L[i][j - 1]);
    assert.equal(ops.filter(o => o.t === '=').length, L[a.length][b.length]);
  }
});

test('rows and words', () => {
  const r = D.rows(D.lineDiff('a\nb\nc', 'a\nB\nc\nd'));
  assert.deepEqual(r.map(x => x.type), ['same', 'change', 'same', 'add']);
  assert.equal(r[3].rn, 4);
  assert.deepEqual(D.words('مرحبا, world'), ['مرحبا', ',', ' ', 'world']);
  assert.deepEqual(D.wordDiff('the cat sat', 'the dog sat').filter(o => o.t !== '=').map(o => o.a || o.b), ['cat', 'dog']);
});

test('unified output applies with patch', () => {
  let hasPatch = true; try { execFileSync('patch', ['--version']); } catch (e) { hasPatch = false; }
  const a = Array.from({ length: 30 }, (_, i) => 'line ' + i).join('\n') + '\n';
  const b = a.replace('line 3\n', 'LINE three\n').replace('line 20\n', '').replace('line 28\n', 'line 28\nnew\n');
  const u = D.unified(D.lineDiff(a.slice(0, -1), b.slice(0, -1)), 'a.txt', 'b.txt');
  assert.match(u, /^--- a.txt\n\+\+\+ b.txt\n@@ -1,7 \+1,7 @@/);
  if (!hasPatch) return;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'd-')); fs.writeFileSync(path.join(dir, 'a.txt'), a); fs.writeFileSync(path.join(dir, 'p.diff'), u);
  execFileSync('patch', ['a.txt', 'p.diff'], { cwd: dir });
  assert.equal(fs.readFileSync(path.join(dir, 'a.txt'), 'utf8'), b);
});
