import api from './api';

const invoiceApi = {
  list: (params) => api.get('/invoices', { params }),
  get: (maHD) => api.get(`/invoices/${maHD}`),
  pdf: (maHD) => api.get(`/invoices/${maHD}/pdf`, { responseType: 'blob' }),
};

/** Mở PDF hóa đơn ở tab mới; print = true thì gọi hộp thoại in. */
export async function openInvoicePdf(maHD, { print = false, download = false } = {}) {
  const res = await invoiceApi.pdf(maHD);
  const url = URL.createObjectURL(res.data);
  if (download) {
    const a = document.createElement('a');
    a.href = url;
    a.download = `${maHD}.pdf`;
    a.click();
  } else {
    const win = window.open(url, '_blank');
    if (print && win) win.addEventListener('load', () => win.print());
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export default invoiceApi;
