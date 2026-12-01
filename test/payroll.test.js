import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSlip, formatRupiah, getCurrentPeriod, parseRupiah } from '../src/payroll.js';

const fields = {
  company: 'PT Nusa Karya',
  employee: 'Nadia Pratama',
  month: '12',
  year: '2026',
  'employee-id': 'KRY-024',
  'pay-date': '2026-12-28',
};

test('menerima rupiah bulat hingga 15 digit dan membedakan isian kosong', () => {
  assert.equal(parseRupiah(' Rp 8.250.000 '), 8250000n);
  assert.equal(parseRupiah('8250000'), 8250000n);
  assert.equal(parseRupiah('0'), 0n);
  assert.equal(parseRupiah('999.999.999.999.999'), 999999999999999n);
  assert.equal(parseRupiah('  '), undefined);
  for (const invalid of ['Rp', '-10', '1.00', '10,50', '1,000', '1000000000000000']) {
    assert.equal(parseRupiah(invalid), null, invalid);
  }
});

test('menjaga jumlah rupiah secara persis saat total melampaui batas bilangan aman', () => {
  const income = Array.from({ length: 10 }, () => ({ name: 'Unit', amount: 999999999999999n }));
  const slip = buildSlip(fields, income, [{ name: 'Potongan', amount: 7n }]);
  assert.equal(slip.incomeTotal, 9999999999999990n);
  assert.equal(slip.net, 9999999999999983n);
  assert.equal(formatRupiah(slip.net), 'Rp 9.999.999.999.999.983');
});

test('menyelaraskan komponen berdampingan ketika jumlah baris berbeda', () => {
  const detail = ['Golongan', 'Golongan 3'];
  const slip = buildSlip(
    fields,
    [{ name: 'Gaji pokok', amount: 7500000n }],
    [
      { name: 'PPh 21', amount: 225000n },
      { name: 'BPJS Kesehatan', amount: 75000n },
    ],
    [detail]
  );

  assert.deepEqual(slip.ledger.rows, [
    ['Gaji pokok', '7.500.000', 'PPh 21', '225.000'],
    ['', '', 'BPJS Kesehatan', '75.000'],
  ]);
  assert.deepEqual(slip.ledger.totals, [
    'Total pendapatan',
    'Rp 7.500.000',
    'Total pengurangan',
    'Rp 300.000',
  ]);
  assert.deepEqual(slip.details, [
    [
      ['Nama karyawan', 'Nadia Pratama'],
      ['ID karyawan', 'KRY-024'],
    ],
    [detail, ['Tanggal bayar', '28/12/2026']],
  ]);
  assert.equal(slip.net, 7200000n);
});

test('menghitung kekurangan sebagai gaji bersih negatif', () => {
  const slip = buildSlip(
    fields,
    [{ name: 'Gaji pokok', amount: 0n }],
    [{ name: 'Penyesuaian', amount: 100000n }]
  );
  assert.equal(slip.hasIncome, true);
  assert.equal(formatRupiah(slip.net), '-Rp 100.000');
  assert.equal(buildSlip(fields, [], []).hasIncome, false);
});

test('periode awal mengikuti pergantian bulan di Jakarta', () => {
  assert.deepEqual(getCurrentPeriod(new Date('2026-11-30T17:01:00Z')), {
    month: '12',
    year: '2026',
  });
  const slip = buildSlip({ ...fields, 'pay-date': '2026-02-30' }, [], []);
  assert.equal(slip.period, 'Desember 2026');
  assert.equal(slip.periodId, '2026-12');
  assert.deepEqual(slip.details[1], []);
});
