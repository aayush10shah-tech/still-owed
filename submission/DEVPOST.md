# Still Owed

Tagline: Paste a college aid offer. See what is free, what is a loan, and what you would still owe.

Track: Everyday Life and Learning

## The problem
A college sends an aid offer that says you have $1,900 left to pay. The real price may be $30,900 a year, because the letter also took off loans, a loan your parent would need, and pay from a job you have not found yet.

This is common, and it is documented:
- An estimated 91% of U.S. colleges leave the net price out of their offers or make it look lower than it is (GAO-23-104708, 2022).
- uAspire read 211 offers for fall 2025 and found 11 different ways of working out what a student pays (Caution: Prices May Vary, December 2025).
- 455 colleges used 136 names for one federal loan. 24 of those names never say "loan" (New America and uAspire, 2018).

The evidence is published research. I have not interviewed users yet; that is the first step in the plan.

## What it does
Paste an offer, or choose a PDF. Still Owed:
- marks every line as free money, a student loan, a parent loan, a job, a cost, or unclear, and says why
- works backwards to show what the college subtracted to reach its number
- rewrites the letter in a clear order: whole cost, free money, your price, ways to pay
- checks it against the ten practices GAO used, and writes the questions to ask the aid office
- puts offers side by side

You can correct any line and every number follows. The letter stays in your browser.

## How it was built
Plain HTML, CSS and JavaScript, with no server and no build step. pdf.js reads PDFs. The reading is done by a list of rules, not AI, so each answer comes with its reason. A name that does not say whether it is repaid is never counted as free money until you decide.

## How well it works
I froze the rules, then opened six published offers I had not looked at. On their 50 aid lines, the first run got 39 types and 49 yearly amounts right. No loan or job was counted as free money. After I fixed the misses it gets 49 types right, but that is no longer a fair test, because the fixes came from those lines. All 136 published loan names are read as loans; that list was used to write the rules. The data and the script are in the repo.

## Challenges
Real letters are messy. PDFs put two tables on one line, split a name over two lines, or list Fall, Spring and a total. One sample letter's own subtraction was off by $1,000, so the page now says when a letter's lines do not add up to its price.

## Business
Free for families, with no ads, lender referrals or data sales. Schools and college-access programs would pay for a counselor pack, which is planned and not built. The test price is $199 a school a year. At 1% of the 23,810 U.S. public secondary and high schools, that is about $47,400 a year. This is an estimate; nobody has agreed to pay. The one-page brief has the full plan, the sources and the point at which I would stop.

## Limits
A reading aid, not financial advice. It cannot read photos or scans. Six offers are a small test. The three example colleges are made up.

## What's next
January: ask five counselors to try it, and score 30 more letters. February: fixes, Spanish, a draft counselor pack. March: three free school pilots.

## Tools, AI and outside work
Solo project by Aayush Shah, built on December 31, 2026, during the event. This project was made by Aayush Shah with the assistance of Claude Code, which did the research, code, writing and video at Aayush's direction. No AI runs in the product. The video voice is synthetic (Kokoro). Outside work: pdf.js (Apache 2.0), Schibsted Grotesk and Source Serif 4 fonts (OFL). The video shows a sample offer published by the University of South Florida, which has no link to this project.

## Links
- Try it: https://aayush10shah-tech.github.io/still-owed/
- Demo video (2:18): https://youtu.be/dSwcgyXu7rQ
- One-page business brief (PDF): https://aayush10shah-tech.github.io/still-owed/brief/StillOwed_Business_Brief.pdf
- Code: https://github.com/aayush10shah-tech/still-owed

Built with: javascript, html, css, pdf.js, github-pages, node.js, claude-code
