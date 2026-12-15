// Hóa đơn (BM04): danh sách, chi tiết, xuất PDF. Lập hóa đơn nằm ở checkout.service.
const fs = require('fs');
const { Op } = require('sequelize');
const models = require('../models');
const AppError = require('../utils/AppError');
const { formatVND } = require('../utils/money');
const { TRANSACTION_TYPE } = require('../constants/status');
const { addDays } = require('../utils/date');

const { HoaDon, ChiTietHoaDon, GiaoDichThanhToan, DatPhong, KhachHang, HoSoLuuTru, Phong, Homestay } = models;

const CUSTOMER_ROLE = 'KHACH_HANG';
const METHOD_LABELS = { TIEN_MAT: 'Tiền mặt', CHUYEN_KHOAN: 'Chuyển khoản', VI_DIEN_TU: 'Ví điện tử' };

const invoiceInclude = [
  { model: DatPhong, as: 'datPhong', attributes: ['MaDP', 'MaKH', 'NgayNhan', 'NgayTra', 'SoDem'], include: [{ model: KhachHang, as: 'khachHang' }] },
  {
    model: HoSoLuuTru,
    as: 'hoSo',
    attributes: ['MaHoSo', 'SoDemTinhTien', 'GioNhanThucTe', 'GioTraThucTe'],
    include: [{ model: Phong, as: 'phong', attributes: ['SoPhong'], include: [{ model: Homestay, as: 'homestay', attributes: ['TenHomestay', 'DiaChi', 'Hotline'] }] }],
  },
];

async function listInvoices({ q, trangThai, page = 1, pageSize = 20 } = {}, user = null) {
  const where = {};
  let include = invoiceInclude;
  // Khách chỉ thấy hóa đơn của đơn mình đặt (nhân viên thấy tất cả)
  if (user?.vaiTro === CUSTOMER_ROLE) {
    const customer = await KhachHang.findOne({ where: { MaND: user.maND } });
    const limitEmpty = Math.min(Number(pageSize) || 20, 100);
    if (!customer) return { rows: [], meta: { page: Number(page) || 1, pageSize: limitEmpty, total: 0 } };
    include = invoiceInclude.map((inc) => (inc.as === 'datPhong' ? { ...inc, where: { MaKH: customer.MaKH }, required: true } : inc));
  }
  if (trangThai) where.MaTT = trangThai;
  if (q) {
    const like = { [Op.like]: `%${q}%` };
    where[Op.or] = [{ MaHD: like }, { MaDP: like }, { '$datPhong.khachHang.HoTen$': like }, { '$hoSo.phong.SoPhong$': like }];
  }
  const limit = Math.min(Number(pageSize) || 20, 100);
  const { rows, count } = await HoaDon.findAndCountAll({
    where,
    include,
    order: [['NgayLap', 'DESC']],
    limit,
    offset: (Math.max(Number(page) || 1, 1) - 1) * limit,
    distinct: true,
  });
  return { rows, meta: { page: Number(page) || 1, pageSize: limit, total: count } };
}

async function getInvoice(maHD, user) {
  const invoice = await HoaDon.findByPk(maHD, {
    include: [
      ...invoiceInclude,
      { model: ChiTietHoaDon, as: 'chiTiets' },
      { model: GiaoDichThanhToan, as: 'giaoDichs' },
    ],
    order: [[{ model: ChiTietHoaDon, as: 'chiTiets' }, 'STT', 'ASC']],
  });
  if (!invoice) throw new AppError('INVOICE_NOT_FOUND', 'Không tìm thấy hóa đơn', 404);
  if (user?.vaiTro === CUSTOMER_ROLE) {
    const customer = await KhachHang.findOne({ where: { MaND: user.maND } });
    if (!customer || customer.MaKH !== invoice.datPhong?.MaKH) throw new AppError('FORBIDDEN', 'Bạn không có quyền xem hóa đơn này', 403);
  }
  return invoice;
}

// Font có dấu tiếng Việt: đặt INVOICE_FONT hoặc cài gói dejavu-fonts-ttf; Windows có sẵn Arial
function resolveFont(bold) {
  const tryResolve = (p) => {
    try {
      return require.resolve(p);
    } catch {
      return null;
    }
  };
  const candidates = [
    bold ? process.env.INVOICE_FONT_BOLD : process.env.INVOICE_FONT,
    tryResolve(`dejavu-fonts-ttf/ttf/DejaVuSans${bold ? '-Bold' : ''}.ttf`),
    `/usr/share/fonts/truetype/dejavu/DejaVuSans${bold ? '-Bold' : ''}.ttf`,
    `C:\\Windows\\Fonts\\${bold ? 'arialbd' : 'arial'}.ttf`,
    `/System/Library/Fonts/Supplemental/Arial${bold ? ' Bold' : ''}.ttf`,
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

const dateVN = (d) => (d ? new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(d)) : '');
const timeVN = (d) => (d ? new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(d)) : '');
const dayOnly = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '');

/** Ghi PDF hóa đơn A4 vào stream (res của Express). */
async function writePdf(maHD, user, stream) {
  // Nạp khi cần để server vẫn chạy nếu máy chưa cài pdfkit. Dùng pdfkit 0.15.x (CommonJS, chạy được trên Node 18/20)
  const PDFDocument = require('pdfkit');
  const inv = await getInvoice(maHD, user);
  const regular = resolveFont(false);
  const bold = resolveFont(true);
  const doc = new PDFDocument({ size: 'A4', margin: 48 });
  if (regular) doc.registerFont('vn', regular);
  if (bold) doc.registerFont('vn-bold', bold);
  const font = (b) => doc.font(b ? (bold ? 'vn-bold' : 'Helvetica-Bold') : regular ? 'vn' : 'Helvetica');
  doc.pipe(stream);

  const homestay = inv.hoSo?.phong?.homestay || {};
  const khach = inv.datPhong?.khachHang || {};
  font(true).fontSize(18).fillColor('#0F766E').text(homestay.TenHomestay || 'Homestay Góc Nhỏ');
  font(false).fontSize(10).fillColor('#64748B').text([homestay.DiaChi, homestay.Hotline && `Hotline ${homestay.Hotline}`].filter(Boolean).join(' · '));
  doc.moveDown(1.2);
  font(true).fontSize(16).fillColor('#0F172A').text(`HÓA ĐƠN THANH TOÁN – ${inv.MaHD}`, { align: 'center' });
  font(false).fontSize(10).fillColor('#64748B').text(`Ngày lập ${dateVN(inv.NgayLap)}${inv.NgayThanhToan ? ` · Thanh toán ${timeVN(inv.NgayThanhToan)} ${dateVN(inv.NgayThanhToan)}` : ''}`, { align: 'center' });
  doc.moveDown(1);

  font(false).fontSize(11).fillColor('#0F172A');
  doc.text(`Khách hàng: ${khach.HoTen || ''}    SĐT: ${khach.SoDienThoai || ''}`);
  // Trả sớm: ngày ra tính theo số đêm tính tiền, không theo ngày trả dự kiến của đơn
  const soDem = inv.hoSo?.SoDemTinhTien || inv.datPhong?.SoDem;
  const ngayRa = inv.datPhong?.NgayNhan && soDem ? addDays(inv.datPhong.NgayNhan, soDem) : inv.datPhong?.NgayTra;
  doc.text(`Phòng: ${inv.hoSo?.phong?.SoPhong || ''}    Đơn: ${inv.MaDP}    Lưu trú: ${dayOnly(inv.datPhong?.NgayNhan)} – ${dayOnly(ngayRa)} (${soDem} đêm)`);
  if (inv.TenCongTy) doc.text(`Đơn vị: ${inv.TenCongTy}    MST: ${inv.MaSoThue || ''}    Địa chỉ: ${inv.DiaChiXuatHD || ''}`);
  doc.moveDown(0.8);

  const cols = [48, 78, 300, 350, 390, 470];
  const row = (cells, isBold = false) => {
    const y = doc.y;
    font(isBold).fontSize(10);
    doc.text(cells[0], cols[0], y, { width: 28 });
    doc.text(cells[1], cols[1], y, { width: 218 });
    doc.text(cells[2], cols[2], y, { width: 48 });
    doc.text(cells[3], cols[3], y, { width: 38, align: 'right' });
    doc.text(cells[4], cols[4], y, { width: 76, align: 'right' });
    doc.text(cells[5], cols[5], y, { width: 77, align: 'right' });
    doc.moveDown(0.4);
    doc.x = 48;
  };
  row(['STT', 'Khoản mục', 'Đơn vị', 'SL', 'Đơn giá', 'Thành tiền'], true);
  doc.moveTo(48, doc.y).lineTo(547, doc.y).strokeColor('#E2E8F0').stroke();
  doc.moveDown(0.3);
  inv.chiTiets.forEach((ct) => row([String(ct.STT), ct.TenKhoan, ct.DonVi || '', String(ct.SoLuong), formatVND(ct.DonGia), formatVND(ct.ThanhTien)]));
  doc.moveTo(48, doc.y).lineTo(547, doc.y).stroke();
  doc.moveDown(0.5);

  const total = (label, value, isBold = false, color = '#0F172A') => {
    const y = doc.y;
    font(isBold).fontSize(isBold ? 12 : 10).fillColor(color);
    doc.text(label, 300, y, { width: 160 });
    doc.text(value, 440, y, { width: 107, align: 'right' });
    doc.moveDown(0.3);
  };
  total('Tạm tính', formatVND(inv.TamTinh));
  if (inv.GiamGia) total(`Giảm giá${inv.LyDoGiamGia ? ` (${inv.LyDoGiamGia})` : ''}`, formatVND(-inv.GiamGia));
  total('Trừ tiền cọc', formatVND(-inv.TienCocTru));
  total(inv.ThucThu >= 0 ? 'TỔNG THỰC THU' : 'HOÀN LẠI KHÁCH', formatVND(Math.abs(inv.ThucThu)), true, '#D97706');
  doc.x = 48;
  doc.moveDown(1);

  const methods = [...new Set(inv.giaoDichs.filter((g) => g.MaLoaiGD !== TRANSACTION_TYPE.THU_COC).map((g) => METHOD_LABELS[g.MaPT]))];
  font(false).fontSize(10).fillColor('#0F172A').text(`Phương thức: ${methods.join(', ') || '—'}`);
  const lastTx = inv.giaoDichs[inv.giaoDichs.length - 1];
  if (lastTx) doc.text(`Mã giao dịch: ${lastTx.MaGD}`);
  if (inv.GhiChu) doc.text(`Ghi chú: ${inv.GhiChu}`);
  doc.moveDown(2);
  font(true).text('Lễ tân', 400, doc.y, { width: 147, align: 'center' });
  font(false).fontSize(9).fillColor('#64748B').text('(Ký và ghi rõ họ tên)', 400, doc.y, { width: 147, align: 'center' });
  doc.end();
}

module.exports = { listInvoices, getInvoice, writePdf };
