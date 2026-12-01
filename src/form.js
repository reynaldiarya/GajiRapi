import { buildSlip, formatAmount, formatPeriod, getCurrentPeriod, parseRupiah } from './payroll.js';

const incomeDefaults = [
  { name: 'Gaji pokok', amount: 7500000n },
  { name: 'Tunjangan makan', amount: 750000n },
];
const deductionDefaults = [
  { name: 'PPh 21', amount: 225000n },
  { name: 'BPJS Kesehatan', amount: 75000n },
];
const fieldNames = [
  'company',
  'phone',
  'month',
  'year',
  'pay-date',
  'employee',
  'employee-id',
  'role',
  'department',
  'notes',
  'approver',
  'approver-role',
  'recipient',
  'recipient-role',
];

async function readLogo(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 480 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function createPayrollForm(form, { onEdit, onLogoLoading, notify }) {
  const field = (name) => form.elements.namedItem(name);
  const logoInput = form.querySelector('#company-logo');
  const thumbnail = form.querySelector('#logo-thumbnail');
  const uploadIcon = form.querySelector('#logo-upload-icon');
  const logoLabel = form.querySelector('#logo-label');
  const removeLogo = form.querySelector('#remove-logo');
  const detailTemplate = document.querySelector('#details-row-template');
  const moneyTemplate = document.querySelector('#money-row-template');
  const groups = {
    details: { list: form.querySelector('#employee-details'), label: 'rincian' },
    income: { list: form.querySelector('#income-list'), label: 'penghasilan' },
    deductions: { list: form.querySelector('#deductions-list'), label: 'potongan' },
  };

  const { month, year } = getCurrentPeriod();
  const exampleFields = {
    company: 'PT Nusa Karya',
    phone: '021 5550 2468',
    month,
    year,
    'pay-date': `${year}-${month.padStart(2, '0')}-28`,
    employee: 'Nadia Pratama',
    'employee-id': 'KRY-024',
    role: 'Staf Operasional',
    department: 'Operasional',
    notes: 'Gaji dibayarkan melalui transfer bank.',
    approver: 'Intan Sari',
    'approver-role': 'Manajer HR',
    recipient: 'Nadia Pratama',
    'recipient-role': 'Staf Operasional',
  };
  const exampleDetails = [
    ['Golongan', 'Golongan 3'],
    ['Periode cut-off', `01-28 ${formatPeriod(month, year)}`],
  ];
  const example = buildSlip(exampleFields, incomeDefaults, deductionDefaults, exampleDetails);

  let logo = '';
  let logoAttempt = 0;

  function appendEntry(groupName, entry = {}) {
    const group = groups[groupName];
    const isDetail = groupName === 'details';
    const template = isDetail ? detailTemplate : moneyTemplate;
    const row = template.content.firstElementChild.cloneNode(true);
    const name = row.querySelector('.item-name');
    const content = row.querySelector(isDetail ? '.item-value' : '.item-amount');
    name.setAttribute('aria-label', `Nama ${group.label}`);
    name.value = entry.name ?? '';
    if (isDetail) {
      content.setAttribute('aria-label', 'Keterangan rincian');
      content.value = entry.value ?? '';
    } else {
      content.setAttribute('aria-label', `Nominal ${group.label} dalam rupiah`);
      content.value = entry.amount === undefined ? '' : formatAmount(entry.amount);
    }
    const remove = row.querySelector('.delete-entry');
    remove.setAttribute('aria-label', `Hapus ${group.label}`);
    remove.title = `Hapus ${group.label}`;
    remove.addEventListener('click', () => {
      const nextRow = row.nextElementSibling ?? row.previousElementSibling;
      row.remove();
      onEdit();
      (nextRow?.querySelector('input') ?? form.querySelector(`[data-add="${groupName}"]`)).focus();
    });
    group.list.append(row);
    return row;
  }

  function readMoney(groupName) {
    const entries = [];
    for (const row of groups[groupName].list.children) {
      const name = row.querySelector('.item-name');
      const input = row.querySelector('.item-amount');
      const label = name.value.trim();
      const amount = parseRupiah(input.value);
      input.setCustomValidity(
        amount === null
          ? 'Masukkan nominal rupiah bulat, maksimal 15 digit. Contoh: 1.500.000.'
          : ''
      );
      name.setCustomValidity(
        typeof amount === 'bigint' && !label ? 'Masukkan nama komponen ini.' : ''
      );
      if (label && typeof amount === 'bigint') entries.push({ name: label, amount });
    }
    return entries;
  }

  function readExtraDetails() {
    const details = [];
    for (const row of groups.details.list.children) {
      const name = row.querySelector('.item-name');
      const value = row.querySelector('.item-value');
      const label = name.value.trim();
      const detail = value.value.trim();
      name.setCustomValidity(detail && !label ? 'Masukkan nama rincian ini.' : '');
      value.setCustomValidity(label && !detail ? 'Masukkan keterangan rincian ini.' : '');
      if (label && detail) details.push([label, detail]);
    }
    return details;
  }

  function read() {
    const fields = Object.fromEntries(fieldNames.map((name) => [name, field(name).value.trim()]));
    for (const name of ['company', 'employee']) {
      field(name).setCustomValidity(
        field(name).value && !fields[name] ? 'Isi kolom ini dengan nama yang valid.' : ''
      );
    }
    fields.logo = logo;
    return buildSlip(fields, readMoney('income'), readMoney('deductions'), readExtraDetails());
  }

  function updateLogo() {
    const hasLogo = Boolean(logo);
    if (hasLogo) thumbnail.src = logo;
    else thumbnail.removeAttribute('src');
    thumbnail.hidden = !hasLogo;
    uploadIcon.hidden = hasLogo;
    removeLogo.hidden = !hasLogo;
    logoLabel.textContent = hasLogo ? 'Ganti logo' : 'Unggah logo';
  }

  function clearLogo() {
    logoAttempt += 1;
    logo = '';
    logoInput.value = '';
    updateLogo();
    onLogoLoading(false);
  }

  function reset(useExample) {
    form.reset();
    form.querySelector('.optional-section').open = false;
    clearLogo();
    field('month').value = month;
    field('year').value = year;
    if (useExample) {
      for (const [name, text] of Object.entries(exampleFields)) field(name).value = text;
    }
    for (const group of Object.values(groups)) group.list.replaceChildren();
    if (useExample) {
      for (const [name, value] of exampleDetails) appendEntry('details', { name, value });
    }
    for (const [group, entries] of [
      ['income', incomeDefaults],
      ['deductions', deductionDefaults],
    ]) {
      for (const { name, amount } of entries)
        appendEntry(group, { name, amount: useExample ? amount : undefined });
    }
  }

  function focusIncome() {
    const amount =
      groups.income.list.querySelector('.item-amount') ??
      appendEntry('income').querySelector('.item-amount');
    amount.focus();
  }

  form.addEventListener('input', (event) => {
    if (event.target !== logoInput) onEdit();
  });

  form.addEventListener('focusin', ({ target }) => {
    if (!target.matches('.item-amount')) return;
    const amount = parseRupiah(target.value);
    if (typeof amount !== 'bigint' || target.value === amount.toString()) return;
    const digitsBefore = (position) => target.value.slice(0, position).replace(/\D/g, '').length;
    const start = digitsBefore(target.selectionStart);
    const end = digitsBefore(target.selectionEnd);
    target.value = amount.toString();
    target.setSelectionRange(start, end);
  });

  form.addEventListener('focusout', ({ target }) => {
    if (!target.matches('.item-amount')) return;
    const amount = parseRupiah(target.value);
    if (typeof amount === 'bigint') target.value = formatAmount(amount);
  });

  for (const button of form.querySelectorAll('[data-add]')) {
    button.addEventListener('click', () => {
      const row = appendEntry(button.dataset.add);
      onEdit();
      row.querySelector('.item-name').focus();
    });
  }

  logoInput.addEventListener('change', async () => {
    const [file] = logoInput.files;
    if (!file) return;
    const attempt = ++logoAttempt;
    const supported = file.type
      ? /^image\/(?:png|jpeg|svg\+xml)$/.test(file.type)
      : /\.(?:png|jpe?g|svg)$/i.test(file.name);
    if (!supported || file.size > 1048576) {
      notify('Pilih logo PNG, JPG, atau SVG dengan ukuran maksimal 1 MB.', 'error');
      logoInput.value = '';
      onLogoLoading(false);
      return;
    }
    onLogoLoading(true);
    try {
      const data = await readLogo(file);
      if (attempt !== logoAttempt) return;
      logo = data;
      updateLogo();
      onEdit();
    } catch {
      if (attempt === logoAttempt)
        notify('Logo tidak bisa dibuka. Pilih file gambar lain.', 'error');
    } finally {
      if (attempt === logoAttempt) {
        logoInput.value = '';
        onLogoLoading(false);
      }
    }
  });

  removeLogo.addEventListener('click', () => {
    clearLogo();
    onEdit();
    logoInput.focus();
  });

  return { read, reset, focusIncome, example };
}
