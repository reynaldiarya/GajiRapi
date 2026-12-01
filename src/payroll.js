const amountNumber = new Intl.NumberFormat('id-ID');
const monthName = new Intl.DateTimeFormat('id-ID', { month: 'long', timeZone: 'UTC' });
const months = Array.from({ length: 12 }, (_, index) =>
  monthName.format(new Date(Date.UTC(2000, index, 1)))
);
const paymentDate = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});
const jakartaPeriod = new Intl.DateTimeFormat('en-CA', {
  month: 'numeric',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

const slipLabels = {
  month: 'Slip gaji untuk bulan',
  employee: 'Rincian karyawan',
  earnings: 'Rincian penghasilan',
  net: 'Take Home Pay',
  formula: 'Total pendapatan dikurangi total pengurangan',
  notes: 'Catatan',
};

export function getCurrentPeriod(now = new Date()) {
  const parts = jakartaPeriod.formatToParts(now);
  const month = Number(parts.find(({ type }) => type === 'month').value);
  const year = parts.find(({ type }) => type === 'year').value;
  return { month: String(month), year };
}

export function formatPeriod(month, year) {
  const name = months[Number(month) - 1];
  return name && /^[1-9][0-9]{3}$/.test(year) ? `${name} ${year}` : '';
}

export function formatAmount(amount) {
  return amountNumber.format(amount);
}

export function formatRupiah(amount) {
  return amount < 0n ? `-Rp ${formatAmount(-amount)}` : `Rp ${formatAmount(amount)}`;
}

export function parseRupiah(raw) {
  const text = raw.trim();
  if (!text) return undefined;
  const amount = text.replace(/^rp\s*/i, '');
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(amount)) return null;
  const digits = amount.replaceAll('.', '');
  return digits.length <= 15 ? BigInt(digits) : null;
}

function formatPaymentDate(raw) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw ?? '')) return '';
  const date = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) return '';
  return paymentDate.format(date);
}

function employeeDetails(fields) {
  return [
    ['Nama karyawan', fields.employee || '-'],
    ['ID karyawan', fields['employee-id']],
    ['Jabatan', fields.role],
    ['Departemen', fields.department],
  ].filter(([, detail]) => detail);
}

export function buildSlip(fields, income, deductions, extraDetails = []) {
  const total = (entries) => entries.reduce((sum, { amount }) => sum + amount, 0n);
  const incomeTotal = total(income);
  const deductionsTotal = total(deductions);
  const date = formatPaymentDate(fields['pay-date']);
  const paymentDetails = [...extraDetails];
  if (date) paymentDetails.push(['Tanggal bayar', date]);

  const cells = (entry) => (entry ? [entry.name, formatAmount(entry.amount)] : ['', '']);
  const ledgerRows = Array.from(
    { length: Math.max(1, income.length, deductions.length) },
    (_, index) => [...cells(income[index]), ...cells(deductions[index])]
  );
  const signatures = [
    { label: 'Disetujui oleh', name: fields.approver, role: fields['approver-role'] },
    { label: 'Diterima oleh', name: fields.recipient, role: fields['recipient-role'] },
  ];
  return {
    company: fields.company,
    phone: fields.phone,
    employee: fields.employee,
    period: formatPeriod(fields.month, fields.year),
    periodId: `${fields.year}-${fields.month.padStart(2, '0')}`,
    labels: slipLabels,
    details: [employeeDetails(fields), paymentDetails],
    ledger: {
      headings: ['Pendapatan', 'Jumlah', 'Pengurangan', 'Jumlah'],
      rows: ledgerRows,
      totals: [
        'Total pendapatan',
        formatRupiah(incomeTotal),
        'Total pengurangan',
        formatRupiah(deductionsTotal),
      ],
    },
    hasIncome: income.length > 0,
    incomeTotal,
    deductionsTotal,
    net: incomeTotal - deductionsTotal,
    notes: fields.notes ?? '',
    signatures: signatures.some(({ name, role }) => name || role) ? signatures : [],
    logo: fields.logo ?? '',
  };
}
