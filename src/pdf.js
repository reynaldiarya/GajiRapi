import { formatRupiah } from './payroll.js';

const colors = {
  ink: '#243047',
  muted: '#4c5d73',
  line: '#d4dce4',
  soft: '#eff3f7',
  net: '#e7f2e9',
  netInk: '#234b37',
};
const marginX = 32;
const contentWidth = 595.28 - marginX * 2;
let loading;

function loadPdfMake() {
  loading ??= Promise.all([
    import('pdfmake/build/pdfmake.js'),
    import('pdfmake/build/vfs_fonts.js'),
  ])
    .then(([{ default: pdfMake }, { default: fonts }]) => {
      pdfMake.addVirtualFileSystem(fonts);
      return pdfMake;
    })
    .catch((error) => {
      loading = undefined;
      throw error;
    });
  return loading;
}

function wrapLongWords(text, limit = 14) {
  return text.replace(/\S+/gu, (word) => {
    const characters = Array.from(word);
    if (characters.length <= limit) return word;
    const chunks = [];
    for (let index = 0; index < characters.length; index += limit) {
      chunks.push(characters.slice(index, index + limit).join(''));
    }
    return chunks.join('\u200b');
  });
}

function documentHeading(slip) {
  const company = {
    width: '*',
    stack: [
      { text: wrapLongWords(slip.company), fontSize: 11, bold: true },
      ...(slip.phone
        ? [{ text: wrapLongWords(slip.phone), color: colors.muted, margin: [0, 3, 0, 0] }]
        : []),
    ],
  };
  const identity = slip.logo
    ? {
        width: '*',
        columnGap: 11,
        columns: [
          { image: slip.logo, fit: [96, 47], width: 'auto' },
          {
            width: 1,
            canvas: [
              { type: 'line', x1: 0, y1: 1, x2: 0, y2: 33, lineColor: colors.line, lineWidth: 0.6 },
            ],
          },
          { ...company, margin: [0, 3, 0, 0] },
        ],
      }
    : company;
  const period = {
    width: 148,
    alignment: 'right',
    stack: [
      { text: slip.labels.month, color: colors.muted },
      { text: slip.period, fontSize: 15, bold: true, margin: [0, 3, 0, 0] },
    ],
  };
  return { columns: [identity, period], columnGap: 16, margin: [0, 0, 0, 22] };
}

function detailsColumn(details) {
  if (!details.length) return { text: '', width: '*' };
  return {
    width: '*',
    table: {
      widths: [90, 7, '*'],
      dontBreakRows: true,
      body: details.map(([label, description]) => [
        { text: wrapLongWords(label, 11), color: colors.muted },
        { text: ':', color: colors.muted },
        { text: wrapLongWords(description), bold: true },
      ]),
    },
    layout: {
      hLineWidth: () => 0,
      vLineWidth: () => 0,
      paddingLeft: () => 0,
      paddingRight: () => 4,
      paddingTop: () => 4,
      paddingBottom: () => 4,
    },
  };
}

function documentLedger(ledger) {
  const rows = [ledger.headings, ...ledger.rows, ledger.totals];
  const last = rows.length - 1;
  const body = rows.map((row, index) =>
    row.map((text, column) => ({
      text: column % 2 ? text : wrapLongWords(text),
      alignment: column % 2 ? 'right' : 'left',
      bold: index === 0 || index === last || column % 2 === 1,
      fontSize: column % 2 && text.length > 19 ? 8.7 : 10,
    }))
  );
  return {
    table: {
      widths: ['*', 108, '*', 108],
      headerRows: 1,
      keepWithHeaderRows: 1,
      dontBreakRows: true,
      body,
    },
    layout: {
      fillColor: (row) => (row === 0 || row === last ? colors.soft : null),
      hLineWidth: (line) => (line === 0 || line === 1 || line >= last ? 0.65 : 0),
      vLineWidth: (column) => (column % 2 === 0 ? 0.65 : 0),
      hLineColor: () => colors.line,
      vLineColor: () => colors.line,
      paddingLeft: () => 10,
      paddingRight: () => 10,
      paddingTop: () => 6,
      paddingBottom: () => 6,
    },
  };
}

function netAmount(labels, amount) {
  return {
    table: {
      widths: ['*', 153],
      dontBreakRows: true,
      body: [
        [
          {
            stack: [
              { text: labels.net, fontSize: 13, bold: true },
              { text: labels.formula, fontSize: 9, color: colors.muted, margin: [0, 3, 0, 0] },
            ],
          },
          {
            text: amount,
            fontSize: amount.length > 21 ? 11 : 14,
            bold: true,
            color: colors.netInk,
            alignment: 'right',
            margin: [0, 6, 0, 0],
          },
        ],
      ],
    },
    layout: {
      hLineWidth: () => 0.65,
      vLineWidth: () => 0.65,
      hLineColor: () => colors.line,
      vLineColor: () => colors.line,
      fillColor: (row, table, column) => (column === 1 ? colors.net : null),
      paddingLeft: () => 10,
      paddingRight: () => 10,
      paddingTop: () => 10,
      paddingBottom: () => 10,
    },
    margin: [0, 13, 0, 0],
  };
}

function documentClosing(slip) {
  const notes = slip.notes
    ? [
        { text: slip.labels.notes, bold: true, margin: [0, 0, 0, 4] },
        { text: wrapLongWords(slip.notes, 22), color: colors.muted },
      ]
    : [{ text: '' }];
  const margin = [0, 26, 0, 0];
  if (!slip.signatures.length) return { stack: notes, margin };

  const columnGap = 16;
  const signatureWidth = 117;
  const signatures = slip.signatures.map(({ label, name, role }) => {
    if (!name && !role) return { text: '', width: signatureWidth };
    return {
      width: signatureWidth,
      stack: [
        { text: label, color: colors.muted, margin: [0, 0, 0, 33] },
        {
          canvas: [
            {
              type: 'line',
              x1: 0,
              y1: 0,
              x2: signatureWidth,
              y2: 0,
              lineColor: colors.line,
              lineWidth: 0.65,
            },
          ],
        },
        ...(name ? [{ text: wrapLongWords(name, 11), bold: true, margin: [0, 4, 0, 0] }] : []),
        ...(role
          ? [
              {
                text: wrapLongWords(role, 11),
                fontSize: 9,
                color: colors.muted,
                margin: [0, 2, 0, 0],
              },
            ]
          : []),
      ],
    };
  });
  return {
    columns: [
      { width: '*', stack: notes },
      {
        width: signatureWidth * 2 + columnGap,
        stack: [{ columns: signatures, columnGap, unbreakable: true }],
      },
    ],
    columnGap,
    margin,
  };
}

export function createSlipPdfDefinition(slip) {
  const content = [
    documentHeading(slip),
    { text: slip.labels.employee, style: 'sectionTitle', margin: [0, 0, 0, 3] },
    { columns: slip.details.map(detailsColumn), columnGap: 16 },
    {
      canvas: [
        {
          type: 'line',
          x1: 0,
          y1: 0,
          x2: contentWidth,
          y2: 0,
          lineColor: colors.line,
          lineWidth: 0.65,
        },
      ],
      margin: [0, 13, 0, 15],
    },
    { text: slip.labels.earnings, style: 'sectionTitle', margin: [0, 0, 0, 7] },
    documentLedger(slip.ledger),
    netAmount(slip.labels, formatRupiah(slip.net)),
  ];
  if (slip.notes || slip.signatures.length) content.push(documentClosing(slip));

  return {
    pageSize: 'A4',
    pageMargins: [marginX, 30, marginX, 36],
    info: { title: `Slip Gaji - ${slip.employee} - ${slip.period}`, creator: 'GajiRapi' },
    defaultStyle: { font: 'Roboto', fontSize: 10, color: colors.ink, lineHeight: 1.13 },
    styles: { sectionTitle: { fontSize: 11, bold: true } },
    footer: (page, count) =>
      count > 1
        ? {
            text: `Halaman ${page} dari ${count}`,
            alignment: 'right',
            color: colors.muted,
            fontSize: 9,
            margin: [marginX, 10, marginX, 0],
          }
        : null,
    content,
  };
}

export async function downloadSlipPdf(slip) {
  const pdfMake = await loadPdfMake();
  const name = slip.employee
    .normalize('NFKC')
    .toLocaleLowerCase('id-ID')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
  const employee = Array.from(name).slice(0, 60).join('').replace(/-$/, '') || 'karyawan';
  const file = `slip-gaji-${employee}-${slip.periodId}.pdf`;
  await new Promise((resolve) =>
    pdfMake.createPdf(createSlipPdfDefinition(slip)).download(file, resolve)
  );
}
