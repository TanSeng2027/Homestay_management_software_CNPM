// UC23 – Báo cáo doanh thu, thuế, công suất phòng, dashboard.
// Doanh thu tính theo hóa đơn ĐÃ THANH TOÁN, ghi nhận theo ngày thanh toán (NgayThanhToan).
const { Op } = require('sequelize');
const db = require('../config/db');
const models = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const { addDays, atTime, today, nightsBetween } = require('../utils/date');
const { BOOKING_STATUS, INVOICE_STATUS, APPROVAL_STATUS, HOUSEKEEPING_TASK, INSPECTION_RESULT } = require('../constants/status');

const { HoaDon, ChiTietHoaDon, HangMucDoanhThu, ThueDoanhThu, ChiTietThueDoanhThu, DatPhong, Phong, LoaiPhong, HoSoLuuTru, YeuCauPheDuyet, LichSuDonPhong, KhachHang, Homestay } = models;

const STAYED = [BOOKING_STATUS.DANG_O, BOOKING_STATUS.HOAN_TAT];

// ---------- Hàm thuần (có kiểm thử) ----------

/** Khoảng thời gian của kỳ. ky: NGAY ('2026-10-08'), THANG ('2026-10'), NAM ('2026'). to là ngày ngay sau kỳ. */
function periodRange(ky, value) {
  if (ky === 'NGAY') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new AppError('INVALID_PERIOD', 'Ngày có dạng YYYY-MM-DD', 400);
    return { from: value, to: addDays(value, 1), label: `${value.slice(8)}/${value.slice(5, 7)}/${value.slice(0, 4)}` };
  }
  if (ky === 'THANG') {
    if (!/^\d{4}-\d{2}$/.test(value)) throw new AppError('INVALID_PERIOD', 'Tháng có dạng YYYY-MM', 400);
    const [y, m] = value.split('-').map(Number);
    const to = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
    return { from: `${value}-01`, to, label: `Tháng ${value.slice(5)}/${value.slice(0, 4)}` };
  }
  if (ky === 'NAM') {
    if (!/^\d{4}$/.test(value)) throw new AppError('INVALID_PERIOD', 'Năm có dạng YYYY', 400);
    return { from: `${value}-01-01`, to: `${Number(value) + 1}-01-01`, label: `Năm ${value}` };
  }
  throw new AppError('INVALID_PERIOD', 'Kỳ báo cáo phải là NGAY, THANG hoặc NAM', 400);
}

/** Giá trị của kỳ liền trước (để so sánh). */
function previousValue(ky, value) {
  if (ky === 'NGAY') return addDays(value, -1);
  if (ky === 'THANG') {
    const [y, m] = value.split('-').map(Number);
    return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
  }
  return String(Number(value) - 1);
}

/** Chia giảm giá cho các hạng mục theo tỷ lệ doanh thu; phần lẻ dồn vào hạng mục lớn nhất. */
function allocateDiscount(byCategory, discount) {
  const total = Object.values(byCategory).reduce((s, v) => s + v, 0);
  if (!discount || !total) return { ...byCategory };
  const result = {};
  let allocated = 0;
  Object.entries(byCategory).forEach(([k, v]) => {
    const part = Math.floor((discount * v) / total);
    result[k] = v - part;
    allocated += part;
  });
  const largest = Object.keys(byCategory).reduce((a, b) => (byCategory[a] >= byCategory[b] ? a : b));
  result[largest] -= discount - allocated;
  return result;
}

/** Thuế theo hạng mục: thuế = doanh thu × thuế suất %, làm tròn tới đồng. */
function computeTax(revenueByCategory, categories) {
  const rows = categories
    .map((c) => {
      const doanhThu = revenueByCategory[c.MaHangMuc] || 0;
      const gtgt = Number(c.ThueSuatGTGT);
      const tncn = Number(c.ThueSuatTNCN);
      const thueGTGT = Math.round((doanhThu * gtgt) / 100);
      const thueTNCN = Math.round((doanhThu * tncn) / 100);
      return { maHangMuc: c.MaHangMuc, tenHangMuc: c.TenHangMuc, doanhThu, thueSuatGTGT: gtgt, thueGTGT, thueSuatTNCN: tncn, thueTNCN, tongThue: thueGTGT + thueTNCN };
    })
    .filter((r) => r.doanhThu !== 0);
  const sumOf = (k) => rows.reduce((s, r) => s + r[k], 0);
  return { rows, tong: { doanhThu: sumOf('doanhThu'), thueGTGT: sumOf('thueGTGT'), thueTNCN: sumOf('thueTNCN'), tongThue: sumOf('tongThue') } };
}

/** Số đêm của [nhận, trả) nằm trong [from, to). */
function nightsInRange(ngayNhan, ngayTra, from, to) {
  const start = ngayNhan > from ? ngayNhan : from;
  const end = ngayTra < to ? ngayTra : to;
  return end > start ? nightsBetween(start, end) : 0;
}

function percentChange(current, previous) {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

// ---------- Truy vấn ----------

function paidInvoiceWhere(from, to) {
  return { MaTT: INVOICE_STATUS.DA_THANH_TOAN, NgayThanhToan: { [Op.gte]: atTime(from), [Op.lt]: atTime(to) } };
}

async function categories() {
  return HangMucDoanhThu.findAll({ order: [['ThuTu', 'ASC']] });
}

/** Doanh thu theo hạng mục (đã trừ giảm giá phân bổ). */
async function revenueByCategory(from, to) {
  const invoices = await HoaDon.findAll({ where: paidInvoiceWhere(from, to), include: [{ model: ChiTietHoaDon, as: 'chiTiets' }] });
  const gross = {};
  let discount = 0;
  invoices.forEach((inv) => {
    discount += inv.GiamGia;
    inv.chiTiets.forEach((ct) => {
      const key = ct.MaHangMuc || 'KHAC';
      gross[key] = (gross[key] || 0) + ct.ThanhTien;
    });
  });
  return { net: allocateDiscount(gross, discount), gross, discount, soHoaDon: invoices.length };
}

async function revenueReport({ ky = 'THANG', giaTri }) {
  const range = periodRange(ky, giaTri);
  const [{ net, discount, soHoaDon }, cats] = await Promise.all([revenueByCategory(range.from, range.to), categories()]);
  const known = new Set(cats.map((c) => c.MaHangMuc));
  const rows = [
    ...cats.map((c) => ({ maHangMuc: c.MaHangMuc, tenHangMuc: c.TenHangMuc, doanhThu: net[c.MaHangMuc] || 0 })),
    ...Object.keys(net).filter((k) => !known.has(k)).map((k) => ({ maHangMuc: k, tenHangMuc: k, doanhThu: net[k] })),
  ].filter((r) => r.doanhThu !== 0);
  return {
    ky,
    giaTri,
    nhan: range.label,
    rows,
    tong: rows.reduce((s, r) => s + r.doanhThu, 0),
    giamGiaDaTru: discount,
    soHoaDon,
    bieuDo: rows.map((r) => ({ nhan: r.tenHangMuc, giaTri: r.doanhThu })),
  };
}

async function taxReport({ ky = 'THANG', giaTri }) {
  const range = periodRange(ky, giaTri);
  const [{ net, soHoaDon }, cats] = await Promise.all([revenueByCategory(range.from, range.to), categories()]);
  const tax = computeTax(net, cats);
  const saved = await ThueDoanhThu.findOne({ where: { LoaiKy: ky, Ky: giaTri }, order: [['NgayLap', 'DESC']] });
  // Bản đã chốt giữ nguyên số liệu lúc chốt; nếu sau đó có hóa đơn mới thì báo "có phát sinh" để không nhầm số mới là số đã chốt
  const daChot = saved
    ? {
        maBC: saved.MaBC,
        ngayLap: saved.NgayLap,
        tongDoanhThu: saved.TongDoanhThu,
        tongThueGTGT: saved.TongThueGTGT,
        tongThueTNCN: saved.TongThueTNCN,
        coPhatSinh: [['TongDoanhThu', 'doanhThu'], ['TongThueGTGT', 'thueGTGT'], ['TongThueTNCN', 'thueTNCN']]
          .some(([c, k]) => Math.round(Number(saved[c])) !== Math.round(Number(tax.tong[k]))),
      }
    : null;
  return { ky, giaTri, nhan: range.label, ...tax, soHoaDon, bieuDo: tax.rows.map((r) => ({ nhan: r.tenHangMuc, giaTri: r.doanhThu })), daChot };
}

/** Chốt báo cáo thuế (lưu bản số liệu tại thời điểm chốt). */
async function saveTaxReport({ ky, giaTri }, user) {
  if (!['THANG', 'NAM'].includes(ky)) throw new AppError('INVALID_PERIOD', 'Chỉ chốt báo cáo thuế theo tháng hoặc năm', 400);
  const report = await taxReport({ ky, giaTri });
  const saved = await db.transaction(async (t) => {
    const bc = await ThueDoanhThu.create(
      { LoaiKy: ky, Ky: giaTri, TongDoanhThu: report.tong.doanhThu, TongThueGTGT: report.tong.thueGTGT, TongThueTNCN: report.tong.thueTNCN, NguoiLap: user.maND },
      { transaction: t },
    );
    await ChiTietThueDoanhThu.bulkCreate(
      report.rows.map((r) => ({ MaBC: bc.MaBC, MaHangMuc: r.maHangMuc, DoanhThu: r.doanhThu, ThueSuatGTGT: r.thueSuatGTGT, ThueGTGT: r.thueGTGT, ThueSuatTNCN: r.thueSuatTNCN, ThueTNCN: r.thueTNCN })),
      { transaction: t },
    );
    return bc;
  });
  await auditLogService.log(user.maND, 'THEM', 'ThueDoanhThu', saved.MaBC, null, report.tong);
  return { maBC: saved.MaBC, ...report };
}

// ---------- Công suất phòng ----------

async function occupancyCore(from, to) {
  const days = nightsBetween(from, to);
  const [rooms, bookings, invoices, created, maintenance] = await Promise.all([
    Phong.findAll({
      include: [
        { model: LoaiPhong, as: 'loaiPhong', attributes: ['MaLoaiPhong', 'TenLoaiPhong'] },
        { model: Homestay, as: 'homestay', attributes: ['TenHomestay'] },
      ],
      order: [['MaHomestay', 'ASC'], ['SoPhong', 'ASC']],
    }),
    DatPhong.findAll({ where: { MaTT: { [Op.in]: STAYED }, NgayNhan: { [Op.lt]: to }, NgayTra: { [Op.gt]: from } }, attributes: ['MaDP', 'MaPhong', 'NgayNhan', 'NgayTra'] }),
    HoaDon.findAll({ where: paidInvoiceWhere(from, to), include: [{ model: ChiTietHoaDon, as: 'chiTiets' }, { model: HoSoLuuTru, as: 'hoSo', attributes: ['MaPhong'] }] }),
    DatPhong.findAll({ where: { NgayTao: { [Op.gte]: atTime(from), [Op.lt]: atTime(to) } }, attributes: ['MaTT'] }),
    LichSuDonPhong.findAll({
      where: { LoaiCongViec: HOUSEKEEPING_TASK.DON_PHONG, KetQua: INSPECTION_RESULT.HU_HONG, ThoiGianKetThuc: { [Op.gte]: atTime(from), [Op.lt]: atTime(to) } },
      attributes: ['MaPhong'],
    }),
  ]);

  const perRoom = Object.fromEntries(rooms.map((r) => [r.MaPhong, { dem: 0, tienPhong: 0, tienDichVu: 0, baoTri: 0 }]));
  const perDay = {};
  for (let d = from; d < to; d = addDays(d, 1)) perDay[d] = 0;
  bookings.forEach((b) => {
    const n = nightsInRange(b.NgayNhan, b.NgayTra, from, to);
    if (perRoom[b.MaPhong]) perRoom[b.MaPhong].dem += n;
    for (let d = b.NgayNhan > from ? b.NgayNhan : from; d < b.NgayTra && d < to; d = addDays(d, 1)) perDay[d] += 1;
  });
  const serviceGroups = {};
  invoices.forEach((inv) => {
    const room = perRoom[inv.hoSo?.MaPhong];
    inv.chiTiets.forEach((ct) => {
      if (ct.LoaiKhoan === 'TIEN_PHONG') {
        if (room) room.tienPhong += ct.ThanhTien;
      } else if (ct.LoaiKhoan === 'DICH_VU') {
        if (room) room.tienDichVu += ct.ThanhTien;
        serviceGroups[ct.MaHangMuc || 'KHAC'] = (serviceGroups[ct.MaHangMuc || 'KHAC'] || 0) + ct.ThanhTien;
      }
    });
  });
  maintenance.forEach((mt) => {
    if (perRoom[mt.MaPhong]) perRoom[mt.MaPhong].baoTri += 1;
  });

  const roomCount = rooms.length || 1;
  const soldNights = Object.values(perRoom).reduce((s, r) => s + r.dem, 0);
  const roomRevenue = Object.values(perRoom).reduce((s, r) => s + r.tienPhong, 0);
  const cancelled = created.filter((b) => b.MaTT === BOOKING_STATUS.DA_HUY).length;

  return {
    days,
    rooms,
    perRoom,
    perDay,
    serviceGroups,
    kpi: {
      congSuat: Math.round((soldNights / (roomCount * days)) * 1000) / 10,
      giaBinhQuan: soldNights ? Math.round(roomRevenue / soldNights) : 0,
      revPAR: Math.round(roomRevenue / (roomCount * days)),
      tyLeHuy: created.length ? Math.round((cancelled / created.length) * 1000) / 10 : 0,
      demDaBan: soldNights,
      doanhThuPhong: roomRevenue,
    },
  };
}

async function occupancyReport({ thang }) {
  const range = periodRange('THANG', thang);
  const prev = periodRange('THANG', previousValue('THANG', thang));
  const [cur, before, cats] = await Promise.all([occupancyCore(range.from, range.to), occupancyCore(prev.from, prev.to), categories()]);
  const catName = Object.fromEntries(cats.map((c) => [c.MaHangMuc, c.TenHangMuc]));

  const byType = {};
  cur.rooms.forEach((r) => {
    const key = r.loaiPhong?.TenLoaiPhong || 'Khác';
    byType[key] = byType[key] || { dem: 0, phong: 0 };
    byType[key].dem += cur.perRoom[r.MaPhong].dem;
    byType[key].phong += 1;
  });
  const roomCount = cur.rooms.length || 1;

  return {
    thang,
    nhan: range.label,
    kpi: cur.kpi,
    kyTruoc: before.kpi,
    soSanh: {
      congSuat: Math.round((cur.kpi.congSuat - before.kpi.congSuat) * 10) / 10,
      giaBinhQuan: percentChange(cur.kpi.giaBinhQuan, before.kpi.giaBinhQuan),
      revPAR: percentChange(cur.kpi.revPAR, before.kpi.revPAR),
      tyLeHuy: Math.round((cur.kpi.tyLeHuy - before.kpi.tyLeHuy) * 10) / 10,
    },
    theoNgay: Object.entries(cur.perDay).map(([ngay, soPhong]) => ({ ngay, phanTram: Math.round((soPhong / roomCount) * 1000) / 10 })),
    theoLoaiPhong: Object.entries(byType).map(([nhan, v]) => ({ nhan, giaTri: Math.round((v.dem / (v.phong * cur.days)) * 1000) / 10 })),
    dichVuTheoNhom: Object.entries(cur.serviceGroups).map(([k, v]) => ({ nhan: catName[k] || k, giaTri: v })),
    theoPhong: cur.rooms.map((r) => {
      const p = cur.perRoom[r.MaPhong];
      return { maPhong: r.MaPhong, soPhong: r.SoPhong, tenHomestay: r.homestay?.TenHomestay, loaiPhong: r.loaiPhong?.TenLoaiPhong, demCoKhach: p.dem, congSuat: Math.round((p.dem / cur.days) * 1000) / 10, doanhThuPhong: p.tienPhong, doanhThuDichVu: p.tienDichVu, soLanBaoTri: p.baoTri };
    }),
  };
}

// ---------- Dashboard (MH26) ----------

async function totalRevenue(from, to) {
  const invoices = await HoaDon.findAll({ where: paidInvoiceWhere(from, to), attributes: ['TamTinh', 'GiamGia', 'NgayThanhToan'] });
  return invoices;
}

async function averageRating(from, to) {
  const { DanhGia } = models;
  if (!DanhGia) {
    // Bảng DanhGia của Trọng đọc bằng SQL (không có model Sequelize): điểm TB các đánh giá đang hiển thị
    if (typeof db.queryOne !== 'function') return null;
    const row = await db.queryOne(
      "SELECT AVG(SoSao) AS DiemTB FROM DanhGia WHERE TrangThai = 'HIEN_THI' AND NgayGui >= ? AND NgayGui < ?",
      [atTime(from), atTime(to)],
    );
    return row && row.diemTB !== null ? Math.round(Number(row.diemTB) * 10) / 10 : null;
  }
  const attrs = DanhGia.getAttributes();
  const starCol = ['SoSao', 'MucHaiLong', 'DiemTong'].find((c) => attrs[c]);
  const timeCol = ['NgayDanhGia', 'NgayTao', 'createdAt'].find((c) => attrs[c]);
  if (!starCol) return null;
  const where = timeCol ? { [timeCol]: { [Op.gte]: atTime(from), [Op.lt]: atTime(to) } } : {};
  const rows = await DanhGia.findAll({ where, attributes: [starCol] });
  if (!rows.length) return null;
  return Math.round((rows.reduce((s, r) => s + Number(r[starCol] || 0), 0) / rows.length) * 10) / 10;
}

async function dashboard({ ky = 'THANG', giaTri }) {
  const value = giaTri || (ky === 'NGAY' ? today() : ky === 'NAM' ? today().slice(0, 4) : today().slice(0, 7));
  const range = periodRange(ky, value);
  const prev = periodRange(ky, previousValue(ky, value));

  const sumRev = (list) => list.reduce((s, i) => s + i.TamTinh - i.GiamGia, 0);
  const [curInv, prevInv, curOcc, prevOcc, curBookings, prevBookings, rating, prevRating] = await Promise.all([
    totalRevenue(range.from, range.to),
    totalRevenue(prev.from, prev.to),
    occupancyCore(range.from, range.to),
    occupancyCore(prev.from, prev.to),
    DatPhong.count({ where: { NgayTao: { [Op.gte]: atTime(range.from), [Op.lt]: atTime(range.to) }, MaTT: { [Op.ne]: BOOKING_STATUS.DA_HUY } } }),
    DatPhong.count({ where: { NgayTao: { [Op.gte]: atTime(prev.from), [Op.lt]: atTime(prev.to) }, MaTT: { [Op.ne]: BOOKING_STATUS.DA_HUY } } }),
    averageRating(range.from, range.to),
    averageRating(prev.from, prev.to),
  ]);

  // Biểu đồ đường: theo ngày (kỳ ngày: 7 ngày gần nhất; kỳ năm: theo tháng)
  let line;
  if (ky === 'NAM') {
    line = Array.from({ length: 12 }, (_, i) => {
      const m = `${value}-${String(i + 1).padStart(2, '0')}`;
      return { nhan: `T${i + 1}`, giaTri: sumRev(curInv.filter((inv) => new Date(inv.NgayThanhToan) >= atTime(`${m}-01`) && new Date(inv.NgayThanhToan) < atTime(periodRange('THANG', m).to))) };
    });
  } else {
    const start = ky === 'NGAY' ? addDays(value, -6) : range.from;
    const end = range.to;
    const invs = ky === 'NGAY' ? await totalRevenue(start, end) : curInv;
    line = [];
    for (let d = start; d < end; d = addDays(d, 1)) {
      line.push({ nhan: `${d.slice(8)}/${d.slice(5, 7)}`, giaTri: sumRev(invs.filter((inv) => new Date(inv.NgayThanhToan) >= atTime(d) && new Date(inv.NgayThanhToan) < atTime(addDays(d, 1)))) });
    }
  }

  const byType = {};
  curOcc.rooms.forEach((r) => {
    const key = r.loaiPhong?.TenLoaiPhong || 'Khác';
    byType[key] = byType[key] || { dem: 0, phong: 0 };
    byType[key].dem += curOcc.perRoom[r.MaPhong].dem;
    byType[key].phong += 1;
  });

  const [pendingApprovals, pendingApprovalCount, pendingBookings, pendingBookingCount] = await Promise.all([
    YeuCauPheDuyet.findAll({ where: { TrangThai: APPROVAL_STATUS.CHO_DUYET }, order: [['NgayTao', 'ASC']], limit: 5 }),
    YeuCauPheDuyet.count({ where: { TrangThai: APPROVAL_STATUS.CHO_DUYET } }),
    DatPhong.findAll({ where: { MaTT: BOOKING_STATUS.CHO_XAC_NHAN }, include: [{ model: KhachHang, as: 'khachHang', attributes: ['HoTen'] }, { model: Phong, as: 'phong', attributes: ['SoPhong'] }], order: [['NgayTao', 'ASC']], limit: 5 }),
    DatPhong.count({ where: { MaTT: BOOKING_STATUS.CHO_XAC_NHAN } }),
  ]);

  const revenue = sumRev(curInv);
  const prevRevenue = sumRev(prevInv);
  return {
    ky,
    giaTri: value,
    nhan: range.label,
    the: {
      doanhThu: { giaTri: revenue, soSanh: percentChange(revenue, prevRevenue) },
      congSuat: { giaTri: curOcc.kpi.congSuat, soSanh: Math.round((curOcc.kpi.congSuat - prevOcc.kpi.congSuat) * 10) / 10 },
      soDon: { giaTri: curBookings, soSanh: curBookings - prevBookings },
      diemDanhGia: { giaTri: rating, soSanh: rating != null && prevRating != null ? Math.round((rating - prevRating) * 10) / 10 : null },
    },
    doanhThuTheoNgay: line,
    congSuatTheoLoaiPhong: Object.entries(byType).map(([nhan, v]) => ({ nhan, giaTri: Math.round((v.dem / (v.phong * curOcc.days)) * 1000) / 10 })),
    yeuCauChoDuyet: { soLuong: pendingApprovalCount, ds: pendingApprovals },
    donChoXacNhan: { soLuong: pendingBookingCount, ds: pendingBookings },
  };
}

module.exports = {
  periodRange,
  previousValue,
  allocateDiscount,
  computeTax,
  nightsInRange,
  percentChange,
  revenueReport,
  taxReport,
  saveTaxReport,
  occupancyReport,
  dashboard,
};
