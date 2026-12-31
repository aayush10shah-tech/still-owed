# How the reader was tested

`unsub-names.txt`: the 136 names for one federal loan, copied from Box 2 of *Decoding the Cost of College* (New America and uAspire, 2018).

`heldout.json`: the money lines of six published offers, with the right answer for each of 50 aid lines, set by hand. The rules were written and committed (`5f1cf20`) before these six were opened. Five are samples published by colleges or in public guides, and one is a redacted scan in a uAspire report. The Geneseo page was retyped as a table; the rest came through the PDF reader.

`first-run.txt`: what the committed rules scored the first time. To repeat it:

    mkdir frozen && for f in classify parse analyze; do git show 5f1cf20:js/$f.js > frozen/$f.js; done
    node evidence/heldout.mjs frozen

`node evidence/heldout.mjs` scores the current rules.
