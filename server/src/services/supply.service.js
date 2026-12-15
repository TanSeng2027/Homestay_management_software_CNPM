// UC19 – Vật tư và đồ vải: tồn kho, nhập/xuất, đề xuất bổ sung.
const { Op, fn, col } = require('sequelize');
const db = require('../config/db');
const models = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const approvalService = require('./approval.service');
const codeGenerator = require('../utils/codeGenerator');
const { today, atTime } = require('../utils/date');
const { SUPPLY_TX_TYPE, APPROVAL_TYPE, APPROVAL_STATUS } = require('../constants/status');

const { VatTu, LoaiVatTu, TonKhoVatTu, GiaoDichVatTu, YeuCauPheDuyet, Phong } = models;

function monthRange(month = today().slice(0, 7)) {
  const [y, m] = month.split('-').map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  return { start: atTime(`${month}-01`), end: atTime(`${next}-01`) };
}

const isLow = (ton, nguong) => ton < nguong;

/** DuLieu của đề xuất: cột JSON, nhưng có driver trả về chuỗi – đọc an toàn để không ra "null chai". */
function readDuLieu(v) {
  if (typeof v !== 'string') return v || {};
  try { return JSON.parse(v) || {}; } catch { return {}; }
}
const soLuongCuaDeXuat = (duLieu) => {
  const n = Number(readDuLieu(duLieu).soLuong);
  return Number.isInteger(n) && n > 0 ? n : null;
};

// ---------- Danh mục, tồn kho ----------

async function listSupplyTypes() {
  return LoaiVatTu.findAll({ order: [['TenLoaiVT', 'ASC']] });
}

async function listSupplies({ maLoaiVT, q } = {}) {
  const where = {};
  if (maLoaiVT) where.MaLoaiVT = maLoaiVT;
  if (q) where[Op.or] = [{ TenVT: { [Op.like]: `%${q}%` } }, { MaVT: { [Op.like]: `%${q}%` } }];
  const items = await VatTu.findAll({
    where,
    include: [{ model: TonKhoVatTu, as: 'tonKho' }, { model: LoaiVatTu, as: 'loai' }],
    order: [['MaVT', 'ASC']],
  });
  const rows = items.map((v) => {
    const ton = v.tonKho?.SoLuongTon ?? 0;
    return { ...v.toJSON(), soLuongTon: ton, duoiNguong: isLow(ton, v.NguongToiThieu) };
  });

  const { start, end } = monthRange();
  const [choDuyet, xuat] = await Promise.all([
    YeuCauPheDuyet.count({ where: { Loai: APPROVAL_TYPE.VAT_TU, TrangThai: APPROVAL_STATUS.CHO_DUYET } }),
    GiaoDichVatTu.sum('SoLuong', { where: { Loai: SUPPLY_TX_TYPE.XUAT, ThoiGian: { [Op.gte]: start, [Op.lt]: end } } }),
  ]);
  const all = where.MaLoaiVT || q ? (await listSuppliesRaw()) : rows;
  return {
    rows,
    thongKe: {
      tongMatHang: all.length,
      duoiNguong: all.filter((r) => r.duoiNguong).length,
      choDuyet,
      giaTriTon: all.reduce((s, r) => s + r.soLuongTon * r.DonGia, 0),
      xuatTrongThang: Number(xuat || 0),
    },
  };
}

async function listSuppliesRaw() {
  const items = await VatTu.findAll({ include: [{ model: TonKhoVatTu, as: 'tonKho' }] });
  return items.map((v) => ({ DonGia: v.DonGia, soLuongTon: v.tonKho?.SoLuongTon ?? 0, duoiNguong: isLow(v.tonKho?.SoLuongTon ?? 0, v.NguongToiThieu) }));
}

async function nextSupplyCode(t) {
  const rows = await VatTu.findAll({ attributes: ['MaVT'], where: { MaVT: { [Op.like]: 'VT%' } }, transaction: t });
  const max = rows.reduce((mx, r) => Math.max(mx, Number(r.MaVT.slice(2)) || 0), 0);
  return `VT${String(max + 1).padStart(2, '0')}`;
}

async function createSupply(data, user) {
  const item = await db.transaction(async (t) => {
    const maVT = data.maVT || (await nextSupplyCode(t));
    if (await VatTu.findByPk(maVT, { transaction: t })) throw new AppError('SUPPLY_CODE_EXISTS', `Mã ${maVT} đã tồn tại`, 409);
    const created = await VatTu.create(
      { MaVT: maVT, TenVT: data.tenVT, MaLoaiVT: data.maLoaiVT, DonViTinh: data.donViTinh, NguongToiThieu: data.nguongToiThieu || 0, DonGia: data.donGia || 0 },
      { transaction: t },
    );
    await TonKhoVatTu.create({ MaVT: maVT, SoLuongTon: 0 }, { transaction: t });
    return created;
  });
  await auditLogService.log(user.maND, 'THEM', 'VatTu', item.MaVT, null, item.toJSON());
  return item;
}

async function updateSupply(maVT, data, user) {
  const item = await VatTu.findByPk(maVT);
  if (!item) throw new AppError('SUPPLY_NOT_FOUND', 'Không tìm thấy vật tư', 404);
  const map = { tenVT: 'TenVT', maLoaiVT: 'MaLoaiVT', donViTinh: 'DonViTinh', nguongToiThieu: 'NguongToiThieu', donGia: 'DonGia', dangDung: 'DangDung' };
  const row = {};
  Object.entries(map).forEach(([k, c]) => {
    if (data[k] !== undefined) row[c] = data[k];
  });
  const before = item.toJSON();
  await item.update(row);
  await auditLogService.log(user.maND, 'SUA', 'VatTu', maVT, before, item.toJSON());
  return item;
}

// ---------- Nhập / xuất ----------

async function lockStock(maVT, t) {
  let stock = await TonKhoVatTu.findByPk(maVT, { transaction: t, lock: t.LOCK.UPDATE });
  if (!stock) stock = await TonKhoVatTu.create({ MaVT: maVT, SoLuongTon: 0 }, { transaction: t });
  return stock;
}

/** Nhập kho nhiều dòng trong transaction của bên gọi (dùng cả khi duyệt đề xuất). */
async function importInTx({ nhaCungCap, items, ghiChu }, userId, t) {
  const maPhieu = await codeGenerator.generate(GiaoDichVatTu, 'MaPhieu', 'PN', t);
  const now = new Date();
  for (const it of items) {
    const item = await VatTu.findByPk(it.maVT, { transaction: t });
    if (!item) throw new AppError('SUPPLY_NOT_FOUND', `Không tìm thấy vật tư ${it.maVT}`, 404);
    const stock = await lockStock(it.maVT, t);
    await stock.update({ SoLuongTon: stock.SoLuongTon + it.soLuong }, { transaction: t });
    const donGia = it.donGia ?? item.DonGia;
    if (it.donGia !== undefined && it.donGia !== item.DonGia) await item.update({ DonGia: it.donGia }, { transaction: t });
    await GiaoDichVatTu.create(
      { MaPhieu: maPhieu, Loai: SUPPLY_TX_TYPE.NHAP, MaVT: it.maVT, SoLuong: it.soLuong, DonGia: donGia, NhaCungCap: nhaCungCap || null, GhiChu: ghiChu || null, NguoiThucHien: userId, ThoiGian: now },
      { transaction: t },
    );
  }
  return { maPhieu, tongTien: items.reduce((s, it) => s + it.soLuong * (it.donGia || 0), 0) };
}

async function importStock(data, user) {
  const result = await db.transaction((t) => importInTx(data, user.maND, t));
  await auditLogService.log(user.maND, 'THEM', 'GiaoDichVatTu', result.maPhieu, null, data);
  return result;
}

/** Xuất cho phòng; mỗi dòng không được vượt tồn kho. */
async function exportToRoom({ maPhong, items, ghiChu }, user) {
  const result = await db.transaction(async (t) => {
    const room = await Phong.findByPk(maPhong, { transaction: t });
    if (!room) throw new AppError('ROOM_NOT_FOUND', 'Không tìm thấy phòng', 404);
    const maPhieu = await codeGenerator.generate(GiaoDichVatTu, 'MaPhieu', 'PX', t);
    const now = new Date();
    for (const it of items) {
      const item = await VatTu.findByPk(it.maVT, { transaction: t });
      if (!item) throw new AppError('SUPPLY_NOT_FOUND', `Không tìm thấy vật tư ${it.maVT}`, 404);
      const stock = await lockStock(it.maVT, t);
      if (it.soLuong > stock.SoLuongTon) {
        throw new AppError('SUPPLY_NOT_ENOUGH', `Số lượng xuất ${item.TenVT} vượt tồn kho (còn ${stock.SoLuongTon})`, 422);
      }
      await stock.update({ SoLuongTon: stock.SoLuongTon - it.soLuong }, { transaction: t });
      await GiaoDichVatTu.create(
        { MaPhieu: maPhieu, Loai: SUPPLY_TX_TYPE.XUAT, MaVT: it.maVT, SoLuong: it.soLuong, DonGia: item.DonGia, MaPhong: maPhong, GhiChu: ghiChu || null, NguoiThucHien: user.maND, ThoiGian: now },
        { transaction: t },
      );
    }
    return { maPhieu, phong: room.SoPhong };
  });
  await auditLogService.log(user.maND, 'THEM', 'GiaoDichVatTu', result.maPhieu, null, { maPhong, items });
  return result;
}

async function listMovements({ loai, maVT, tuNgay, denNgay, page = 1, pageSize = 20 } = {}) {
  const where = {};
  if (loai) where.Loai = loai;
  if (maVT) where.MaVT = maVT;
  if (tuNgay || denNgay) {
    where.ThoiGian = {};
    if (tuNgay) where.ThoiGian[Op.gte] = atTime(tuNgay);
    if (denNgay) where.ThoiGian[Op.lt] = new Date(atTime(denNgay).getTime() + 86400000);
  }
  const limit = Math.min(Number(pageSize) || 20, 100);
  const { rows, count } = await GiaoDichVatTu.findAndCountAll({
    where,
    include: [{ model: VatTu, as: 'vatTu', attributes: ['TenVT', 'DonViTinh'] }, { model: Phong, as: 'phong', attributes: ['SoPhong'] }],
    order: [['ThoiGian', 'DESC'], ['MaGDVT', 'DESC']],
    limit,
    offset: (Math.max(Number(page) || 1, 1) - 1) * limit,
  });
  // Bảng chỉ lưu mã người thực hiện: tra tên để hiển thị
  const ids = [...new Set(rows.map((r) => r.NguoiThucHien).filter(Boolean))];
  const users = ids.length ? await db.query('SELECT MaND, HoTen FROM NguoiDung WHERE MaND IN (?)', [ids]) : [];
  const tenTheoMa = Object.fromEntries(users.map((u) => [u.MaND ?? u.maND, u.HoTen ?? u.hoTen]));
  const data = rows.map((r) => ({ ...r.toJSON(), tenNguoiThucHien: tenTheoMa[r.NguoiThucHien] || null }));
  return { rows: data, meta: { page: Number(page) || 1, pageSize: limit, total: count } };
}

/** Top vật tư xuất nhiều nhất trong tháng, dạng { nhan, giaTri } cho biểu đồ cột. */
async function topExports({ thang } = {}) {
  const { start, end } = monthRange(thang);
  const rows = await GiaoDichVatTu.findAll({
    where: { Loai: SUPPLY_TX_TYPE.XUAT, ThoiGian: { [Op.gte]: start, [Op.lt]: end } },
    attributes: ['MaVT', [fn('SUM', col('SoLuong')), 'tong']],
    group: ['MaVT'],
    order: [[fn('SUM', col('SoLuong')), 'DESC']],
    limit: 5,
    raw: true,
  });
  const items = rows.length ? await VatTu.findAll({ where: { MaVT: rows.map((r) => r.MaVT) }, attributes: ['MaVT', 'TenVT'] }) : [];
  return rows.map((r) => ({ nhan: items.find((i) => i.MaVT === r.MaVT)?.TenVT || r.MaVT, giaTri: Number(r.tong) }));
}

// ---------- Đề xuất bổ sung ----------

async function createRequest({ maVT, soLuong, lyDo }, user) {
  const item = await VatTu.findByPk(maVT);
  if (!item) throw new AppError('SUPPLY_NOT_FOUND', 'Không tìm thấy vật tư', 404);
  return db.transaction((t) =>
    approvalService.create(
      { loai: APPROVAL_TYPE.VAT_TU, maThamChieu: maVT, soTien: soLuong * item.DonGia, lyDo: `Bổ sung ${soLuong} ${item.DonViTinh} ${item.TenVT}: ${lyDo}`, nguoiDeXuat: user.maND, duLieu: { soLuong, lyDoGoc: lyDo } },
      t,
    ),
  );
}

async function listRequests({ chiCuaToi, trangThai } = {}, user) {
  const where = { Loai: APPROVAL_TYPE.VAT_TU };
  if (trangThai) where.TrangThai = trangThai;
  if (String(chiCuaToi) === 'true') where.NguoiDeXuat = user.maND;
  const rows = await YeuCauPheDuyet.findAll({ where, order: [['NgayTao', 'DESC']] });
  const items = rows.length ? await VatTu.findAll({ where: { MaVT: [...new Set(rows.map((r) => r.MaThamChieu))] }, include: [{ model: TonKhoVatTu, as: 'tonKho' }] }) : [];
  const staff = rows.length ? await models.NhanVien.findAll({ where: { MaND: [...new Set(rows.map((r) => r.NguoiDeXuat).filter(Boolean))] } }) : [];
  return rows.map((r) => {
    const it = items.find((i) => i.MaVT === r.MaThamChieu);
    return {
      ...r.toJSON(),
      tenVT: it?.TenVT,
      donVi: it?.DonViTinh,
      tonHienTai: it?.tonKho?.SoLuongTon ?? 0,
      soLuongDeXuat: soLuongCuaDeXuat(r.DuLieu),
      nguoiDeXuatTen: staff.find((s) => s.MaND === r.NguoiDeXuat)?.HoTen || null,
    };
  });
}

// Đề xuất được duyệt: nhập kho số lượng đề xuất, ghi nhà cung cấp người duyệt nhập
approvalService.onApproved(APPROVAL_TYPE.VAT_TU, async (yeuCau, t) => {
  const nhaCungCap = yeuCau.boSung?.nhaCungCap?.trim();
  if (!nhaCungCap || nhaCungCap.length < 2) {
    throw new AppError('SUPPLIER_REQUIRED', 'Nhập nhà cung cấp khi duyệt bổ sung vật tư', 400);
  }
  // Không nhập kho 0 khi đề xuất thiếu số lượng: báo lỗi để người duyệt từ chối và nhân viên gửi lại
  const soLuong = soLuongCuaDeXuat(yeuCau.duLieu);
  if (!soLuong) throw new AppError('SUPPLY_REQUEST_INVALID', 'Đề xuất không có số lượng hợp lệ, hãy từ chối để nhân viên gửi lại', 400);
  await importInTx(
    { nhaCungCap, items: [{ maVT: yeuCau.maThamChieu, soLuong }], ghiChu: `Nhập theo đề xuất YC${yeuCau.maYC}` },
    yeuCau.nguoiDuyet,
    t,
  );
});

module.exports = {
  isLow,
  listSupplyTypes,
  listSupplies,
  createSupply,
  updateSupply,
  importStock,
  exportToRoom,
  listMovements,
  topExports,
  createRequest,
  listRequests,
};
