// node tests/pdf2txt.mjs in.pdf > out.txt   (the same reader the page uses)
import { readFileSync } from 'node:fs'; import { readPdf } from '../js/pdf.js';
const pdfjs = await import('../vendor/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
process.stdout.write(await readPdf(new Uint8Array(readFileSync(process.argv[2])), pdfjs));
