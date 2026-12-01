import { formatRupiah } from './payroll.js';

function node(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

function previewHeader(slip) {
  const company = node('div', 'paper-company');
  if (slip.logo) {
    const image = node('img', 'paper-logo');
    image.src = slip.logo;
    image.alt = '';
    company.append(image);
  }
  const identity = node('div', 'paper-identity');
  identity.append(node('strong', '', slip.company || 'Nama perusahaan'));
  if (slip.phone) identity.append(node('p', '', slip.phone));
  company.append(identity);

  const period = node('div', 'paper-period');
  period.append(node('p', '', slip.labels.month), node('strong', '', slip.period || '-'));
  const header = node('header', 'paper-header');
  header.append(company, period);
  return header;
}

function previewDetails(slip) {
  const section = node('section', 'paper-details-section');
  const columns = node('div', 'paper-details');
  for (const details of slip.details) {
    const list = node('dl', 'paper-facts');
    for (const [label, description] of details) {
      const pair = node('div');
      const separator = node('span', 'paper-separator', ':');
      separator.setAttribute('aria-hidden', 'true');
      const value = node('dd');
      value.append(separator, node('span', '', description));
      pair.append(node('dt', '', label), value);
      list.append(pair);
    }
    columns.append(list);
  }
  section.append(node('h3', 'paper-section-title', slip.labels.employee), columns);
  return section;
}

function previewLedger(slip) {
  const section = node('section', 'paper-earnings');
  const table = node('table', 'paper-ledger');
  table.setAttribute('aria-label', slip.labels.earnings);
  const columns = table.appendChild(node('colgroup'));
  for (let index = 0; index < 4; index += 1) columns.append(node('col'));

  const header = table.createTHead().insertRow();
  for (const title of slip.ledger.headings) {
    const heading = node('th', '', title);
    heading.scope = 'col';
    header.append(heading);
  }
  const body = table.createTBody();
  for (const row of slip.ledger.rows) {
    const record = body.insertRow();
    for (const text of row) record.insertCell().textContent = text;
  }
  const totals = table.createTFoot().insertRow();
  for (const text of slip.ledger.totals) totals.insertCell().textContent = text;

  const net = node('div', 'paper-net');
  const label = node('div', 'paper-net-label');
  label.append(node('strong', '', slip.labels.net), node('p', '', slip.labels.formula));
  net.append(label, node('strong', 'paper-net-value', formatRupiah(slip.net)));
  section.append(node('h3', 'paper-section-title', slip.labels.earnings), table, net);
  return section;
}

function previewClosing(slip) {
  const closing = node('footer', 'paper-closing');
  closing.classList.toggle('paper-closing-signed', slip.signatures.length > 0);
  const notes = node('div', 'paper-notes');
  if (slip.notes) {
    notes.append(node('strong', '', slip.labels.notes), node('p', '', slip.notes));
  }
  closing.append(notes);
  for (const { label, name, role } of slip.signatures) {
    const signature = node('div', 'paper-signature');
    if (name || role) {
      const identity = node('div', 'paper-signature-identity');
      if (name) identity.append(node('strong', '', name));
      if (role) identity.append(node('p', '', role));
      signature.append(node('p', '', label), identity);
    }
    closing.append(signature);
  }
  return closing;
}

export function renderSlipPreview(preview, slip) {
  preview.replaceChildren(previewHeader(slip), previewDetails(slip), previewLedger(slip));
  if (slip.notes || slip.signatures.length) preview.append(previewClosing(slip));
}
