import assert from 'node:assert/strict';
import test from 'node:test';
import pdfMake from 'pdfmake/build/pdfmake.js';
import fonts from 'pdfmake/build/vfs_fonts.js';
import { buildSlip } from '../src/payroll.js';
import { createSlipPdfDefinition } from '../src/pdf.js';

test('template slip A4 dapat dirender dengan font PDF yang dibundel', async () => {
  pdfMake.addVirtualFileSystem(fonts);
  const slip = buildSlip(
    {
      company: 'PT Nusa Karya',
      employee: 'Nadia Pratama',
      month: '12',
      year: '2026',
      notes: 'Gaji dibayarkan melalui transfer bank.',
      approver: 'Intan Sari',
    },
    [{ name: 'Gaji pokok', amount: 8250000n }],
    [{ name: 'Potongan', amount: 300000n }]
  );
  const definition = createSlipPdfDefinition(slip);
  assert.equal(definition.pageSize, 'A4');
  const content = JSON.stringify(definition.content);
  assert.match(content, /Take Home Pay/);
  assert.match(content, /Rp 7\.950\.000/);
  assert.match(content, /Intan Sari/);

  const bytes = await new Promise((resolve) => pdfMake.createPdf(definition).getBuffer(resolve));
  assert.equal(bytes.toString('ascii', 0, 5), '%PDF-');
  assert.ok(bytes.length > 1000);
});
