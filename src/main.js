import './styles.css';
import { createPayrollForm } from './form.js';
import { formatRupiah } from './payroll.js';
import { downloadSlipPdf } from './pdf.js';
import { renderSlipPreview } from './preview.js';

const form = document.querySelector('#payroll-form');
const downloadButton = document.querySelector('#download-pdf');
const downloadLabel = downloadButton.querySelector('span');
const preview = document.querySelector('#slip-preview');
const previewState = document.querySelector('#preview-state');
const previewDialog = document.querySelector('#preview-dialog');
const expandedSlip = document.querySelector('#expanded-slip');
const notification = document.querySelector('#notification');
const replaceDialog = document.querySelector('#replace-dialog');
const incomeOutput = document.querySelector('#income-total');
const deductionsOutput = document.querySelector('#deductions-total');
const netOutput = document.querySelector('#net-total');

let draftState = 'empty';
let isReadingLogo = false;
let isDownloading = false;
let pendingReplacement;
let notificationTimer;

const payrollForm = createPayrollForm(form, {
  onEdit: markEdited,
  onLogoLoading(loading) {
    isReadingLogo = loading;
    updateDownloadButton();
  },
  notify,
});

function render() {
  const slip = payrollForm.read();
  incomeOutput.value = formatRupiah(slip.incomeTotal);
  deductionsOutput.value = formatRupiah(slip.deductionsTotal);
  netOutput.value = formatRupiah(slip.net);
  renderSlipPreview(preview, draftState === 'empty' ? payrollForm.example : slip);
  previewState.textContent = draftState === 'draft' ? 'Langsung' : 'Contoh';
  previewState.dataset.example = String(draftState !== 'draft');
}

function markEdited() {
  draftState = 'draft';
  render();
}

function notify(message, type = 'success') {
  window.clearTimeout(notificationTimer);
  notification.dataset.type = type;
  notification.hidden = false;
  notification.textContent = message;
  notificationTimer = window.setTimeout(() => {
    notification.hidden = true;
  }, 5200);
}

function updateDownloadButton() {
  downloadButton.disabled = isDownloading || isReadingLogo;
  downloadLabel.textContent = isDownloading ? 'Menyiapkan PDF…' : 'Unduh PDF';
}

function setDraft(useExample) {
  payrollForm.reset(useExample);
  draftState = useExample ? 'sample' : 'empty';
  render();
}

function replaceDraft(useExample) {
  if (draftState === 'empty') {
    setDraft(useExample);
    if (useExample) notify('Data contoh sudah diisi.');
    return;
  }
  pendingReplacement = useExample;
  document.querySelector('#replace-title').textContent = useExample
    ? 'Ganti isian dengan contoh?'
    : 'Reset formulir?';
  document.querySelector('#replace-message').textContent = useExample
    ? 'Isian saat ini akan diganti dengan data contoh.'
    : 'Semua isian akan dikosongkan.';
  document.querySelector('#replace-confirm').textContent = useExample
    ? 'Isi contoh'
    : 'Reset formulir';
  replaceDialog.returnValue = '';
  replaceDialog.showModal();
}

document.querySelector('#fill-example').addEventListener('click', () => replaceDraft(true));
document.querySelector('#reset-form').addEventListener('click', () => replaceDraft(false));
document
  .querySelector('#open-guide')
  .addEventListener('click', () => document.querySelector('#guide-dialog').showModal());
document.querySelector('#expand-preview').addEventListener('click', () => {
  expandedSlip.replaceChildren(
    ...Array.from(preview.children, (element) => element.cloneNode(true))
  );
  previewDialog.showModal();
});
previewDialog.addEventListener('close', () => expandedSlip.replaceChildren());
replaceDialog.addEventListener('close', () => {
  if (replaceDialog.returnValue !== 'confirm') return;
  setDraft(pendingReplacement);
  notify(pendingReplacement ? 'Data contoh sudah diisi.' : 'Formulir sudah direset.');
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (isDownloading || isReadingLogo) return;
  const slip = payrollForm.read();
  if (!form.reportValidity()) return;
  if (!slip.hasIncome) {
    payrollForm.focusIncome();
    notify('Isi sedikitnya satu komponen penghasilan.', 'error');
    return;
  }

  isDownloading = true;
  updateDownloadButton();
  try {
    await downloadSlipPdf(slip);
    notify('Slip gaji berhasil dibuat.');
  } catch {
    notify('PDF gagal dibuat. Coba unduh kembali.', 'error');
  } finally {
    isDownloading = false;
    updateDownloadButton();
  }
});

setDraft(false);
