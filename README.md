# Still Owed

Paste a college's financial aid offer. See which lines are free money and which are loans, how the letter reached its bottom line, and the price you would really pay.

**Try it:** https://aayush10shah-tech.github.io/still-owed/ (it opens on three made-up offers)

[Demo video](https://youtu.be/dSwcgyXu7rQ) (2:18) and [one-page business brief](https://aayush10shah-tech.github.io/still-owed/brief/StillOwed_Business_Brief.pdf). Made for VentureForge: Winter Break Startup Challenge.

## The problem

- An estimated 91% of U.S. colleges leave the net price out of their aid offers or make it look lower than it is. [GAO-23-104708, 2022](https://www.gao.gov/products/gao-23-104708)
- In 211 offers for fall 2025, uAspire found 11 different ways of working out what a student would pay. [Caution: Prices May Vary, 2025](https://www.uaspire.org/getattachment/c370b855-eae5-4a48-b5dd-56055effb412/Caution-Prices-May-Vary-Dec-2025.pdf)
- 455 colleges used 136 names for one federal loan. 24 of those names do not contain the word "loan". [Decoding the Cost of College, 2018](https://www.uaspire.org/getattachment/fdc6e2a5-e4fc-4390-ae17-de4b9b9df9da/Decoding-the-Cost-of-College.pdf)

## What it does

1. Reads pasted text or a PDF, in the page. Nothing is sent.
2. Marks each line as free money, a student loan, a parent loan, a job, a cost, or unclear, and says why. You can correct any line.
3. Works backwards to find what the letter subtracted to reach its own figure.
4. Rewrites the offer: whole cost, free money, price, then ways to pay.
5. Checks the letter against the ten practices GAO used, and writes the questions to ask.
6. Puts offers side by side.

A name that does not say whether it is repaid is **never** counted as free money until you decide.

## How well it reads

| Test | Result |
|---|---|
| The 136 published names for the unsubsidized loan | 136 read as a loan. This list was used to write the rules. |
| 50 aid lines from six published offers not looked at while the rules were written, **first run** | 39 types right (78%), 49 amounts right. No loan or job was counted as free money. |
| The same 50 lines after fixing the misses | 49 types right. This is no longer a fair test, because the fixes came from these lines. |

Data, script and the first-run output are in [`evidence/`](evidence/).

## Limits

- Not financial advice. Check every line against your letter.
- It cannot read photos or scanned PDFs.
- Six published sample offers are a small test. Real letters will bring new names.
- The ten checks look for words and numbers. They are not GAO's own review.
- One year only. Prices and grants change. Loan limits and rates are the federal ones for 2026–27.
- Nobody outside the project has tested it yet.

## Run it

It is a static page with no build step. `python -m http.server` in this folder, then open it. Tests: `npm test` (Node 20 or later).

## Credits

Built December 31, 2026 by Aayush Shah with the assistance of Claude Code, which did the research, code, writing and video at Aayush's direction. No AI runs in the product. [pdf.js](https://github.com/mozilla/pdf.js) (Apache 2.0) reads PDFs. Fonts: Schibsted Grotesk and Source Serif 4 (OFL). MIT licence.
