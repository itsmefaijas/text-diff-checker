# Text Diff Checker

Compare two versions of a quotation, contract, article or code and see exactly what changed. Runs fully in your browser.

**Live demo:** https://itsmefaijas.github.io/text-diff-checker/

## Features

- Side-by-side view with line numbers and word-level highlights inside changed lines
- Unified diff (`diff -u` format) to copy or download, which `patch` can apply
- Word view for prose, with deletions and insertions inline
- Character view for codes, invoice numbers and IDs
- "Only changes" folds long unchanged stretches; next and previous change buttons
- Similarity score (how alike the two texts are)
- Merge: pick the original, the changed or both for each change, then copy or download the merged text
- Ignore spacing, case, blank lines or punctuation
- Print a report
- Works with any script (Arabic, Malayalam, emoji)
- Load either side from a file, swap sides, try the sample

## How it works

`diff.js` is a small Myers O(ND) diff with common prefix/suffix trimming. Tests check it against a dynamic-programming LCS on random inputs and apply the unified output with GNU `patch`.

```js
const Diff = require('./diff.js');
const ops = Diff.lineDiff(oldText, newText, { ignoreWs: true });
Diff.unified(ops, 'old.txt', 'new.txt');
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
