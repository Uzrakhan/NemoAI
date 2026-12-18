import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function makeSamplePdf(now = new Date()) {
  const date = [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  const lines = [
    'Nemo fictional bank statement',
    date + ' Payroll +$2400.00',
    date + ' Whole Foods -$72.50',
    date + ' Netflix -$14.99',
  ];
  const stream = 'BT /F1 12 Tf 50 750 Td ' + lines.map((line,i) =>
    (i ? '0 -22 Td ' : '') + '(' + line.replace(/[\\()]/g, '\\$&') + ') Tj'
  ).join(' ') + ' ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + Buffer.byteLength(stream) + ' >>\nstream\n' + stream + '\nendstream',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((obj,i) => { offsets.push(Buffer.byteLength(pdf)); pdf += (i+1) + ' 0 obj\n' + obj + '\nendobj\n'; });
  const xref = Buffer.byteLength(pdf);
  pdf += 'xref\n0 6\n0000000000 65535 f \n' +
    offsets.slice(1).map(n => String(n).padStart(10,'0') + ' 00000 n \n').join('') +
    'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
  return Buffer.from(pdf);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv.includes('--write')) {
  await writeFile('docs/sample-statement.pdf', makeSamplePdf());
  console.log('Wrote docs/sample-statement.pdf with fictional transactions.');
}
