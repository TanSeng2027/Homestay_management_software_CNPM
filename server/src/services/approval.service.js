// UC21 – Phê duyệt yêu cầu (Quản lý).
// Hàm cung cấp cho người khác:
//   create({ loai, maThamChieu, soTien, lyDo, nguoiDeXuat, duLieu }, t) → { maYC, ... }
//   onApproved(loai, handler), onRejected(loai, handler); handler(yeuCau, t) chạy trong transaction duyệt.
const { fn, col } = require('sequelize');
const db = require('../config/db');
const models = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const { APPROVAL_STATUS, APPROVAL_TYPE } = require('../constants/status');

const { YeuCauPheDuyet } = models;

const approvedHandlers = {};
const rejectedHandlers = {};

function onApproved(loai, handler) {
  (approvedHandlers[loai] = approvedHandlers[loai] || []).push(handler);
}

function onRejected(loai, handler) {
  (rejectedHandlers[loai] = rejectedHandlers[loai] || []).push(handler);
}

/** Dạng gọn truyền cho handler của module khác. */
function toPayload(row) {
  return {
    maYC: row.MaYC,
    loai: row.Loai,
    maThamChieu: row.MaThamChieu,
    soTien: row.SoTien,
    lyDo: row.LyDo,
    duLieu: row.DuLieu,
    nguoiDeXuat: row.NguoiDeXuat,
    trangThai: row.TrangThai,
    nguoiDuyet: row.NguoiDuyet,
    yKien: row.YKien,
  };
}

function historyEntry(hanhDong, nguoi, ghiChu) {
  return { thoiGian: new Date().toISOString(), hanhDong, nguoi, ghiChu: ghiChu || null };
}

/**
 * Tạo yêu cầu chờ duyệt. Gọi trong transaction của bên gọi.
 * Một tham chiếu (cùng loại) chỉ có một yêu cầu đang chờ: gọi lại thì cập nhật số tiền, lý do.
 */
async function create({ loai, maThamChieu, soTien = 0, lyDo, nguoiDeXuat, duLieu = null }, t = null) {
  if (!Object.values(APPROVAL_TYPE).includes(loai)) throw new AppError('APPROVAL_INVALID_TYPE', `Loại yêu cầu không hợp lệ: ${loai}`, 400);
  if (!lyDo) throw new AppError('APPROVAL_REASON_REQUIRED', 'Yêu cầu phê duyệt cần lý do', 400);

  const pending = await YeuCauPheDuyet.findOne({
    where: { Loai: loai, MaThamChieu: String(maThamChieu), TrangThai: APPROVAL_STATUS.CHO_DUYET },
    transaction: t,
  });
  if (pending) {
    await pending.update(
      { SoTien: soTien, LyDo: lyDo, DuLieu: duLieu, LichSu: [...pending.LichSu, historyEntry('CAP_NHAT', nguoiDeXuat, lyDo)] },
      { transaction: t },
    );
    return { ...pending.toJSON(), maYC: pending.MaYC };
  }

  const row = await YeuCauPheDuyet.create(
    {
      Loai: loai,
      MaThamChieu: String(maThamChieu),
      SoTien: soTien,
      LyDo: lyDo,
      DuLieu: duLieu,
      NguoiDeXuat: nguoiDeXuat,
      TrangThai: APPROVAL_STATUS.CHO_DUYET,
      LichSu: [historyEntry('DE_XUAT', nguoiDeXuat, lyDo)],
    },
    { transaction: t },
  );
  return { ...row.toJSON(), maYC: row.MaYC };
}

/** Danh sách yêu cầu (MH22) kèm số đếm đang chờ theo loại cho các chip lọc. */
async function list({ loai, trangThai = APPROVAL_STATUS.CHO_DUYET, page = 1, pageSize = 50 } = {}) {
  const where = {};
  if (trangThai) where.TrangThai = trangThai;
  if (loai) where.Loai = loai;
  const limit = Math.min(Number(pageSize) || 50, 100);
  const { rows, count } = await YeuCauPheDuyet.findAndCountAll({
    where,
    order: [['NgayTao', trangThai === APPROVAL_STATUS.CHO_DUYET ? 'ASC' : 'DESC']],
    limit,
    offset: (Math.max(Number(page) || 1, 1) - 1) * limit,
  });
  const grouped = await YeuCauPheDuyet.findAll({
    where: { TrangThai: APPROVAL_STATUS.CHO_DUYET },
    attributes: ['Loai', [fn('COUNT', col('MaYC')), 'soLuong']],
    group: ['Loai'],
    raw: true,
  });
  const counts = Object.fromEntries(Object.values(APPROVAL_TYPE).map((l) => [l, 0]));
  grouped.forEach((g) => {
    counts[g.Loai] = Number(g.soLuong);
  });
  return { rows: await withNames(rows), counts, meta: { page: Number(page) || 1, pageSize: limit, total: count } };
}

/** Gắn họ tên người đề xuất / người duyệt (theo hồ sơ nhân viên có MaND). */
async function withNames(rows) {
  const ids = [...new Set(rows.flatMap((r) => [r.NguoiDeXuat, r.NguoiDuyet]).filter(Boolean))];
  const staff = ids.length ? await models.NhanVien.findAll({ where: { MaND: ids }, attributes: ['MaND', 'HoTen', 'ChucVu'] }) : [];
  const byId = Object.fromEntries(staff.map((s) => [s.MaND, s]));
  return rows.map((r) => ({
    ...r.toJSON(),
    nguoiDeXuatTen: byId[r.NguoiDeXuat]?.HoTen || null,
    nguoiDeXuatChucVu: byId[r.NguoiDeXuat]?.ChucVu || null,
    nguoiDuyetTen: byId[r.NguoiDuyet]?.HoTen || null,
  }));
}

/** Thông tin liên quan để Quản lý quyết định: đơn, hồ sơ, ảnh minh chứng… */
async function loadContext(row) {
  const m = models;
  const ref = row.MaThamChieu;
  switch (row.Loai) {
    case APPROVAL_TYPE.HOAN_TIEN: {
      const dp = m.DatPhong && (await m.DatPhong.findByPk(ref, { include: [{ model: m.KhachHang, as: 'khachHang' }, { model: m.Phong, as: 'phong', attributes: ['SoPhong'] }] }));
      return dp ? { maDP: dp.MaDP, khach: dp.khachHang?.HoTen, soDienThoai: dp.khachHang?.SoDienThoai, phong: dp.phong?.SoPhong, ngayNhan: dp.NgayNhan, ngayTra: dp.NgayTra, trangThaiDon: dp.MaTT } : null;
    }
    case APPROVAL_TYPE.DEN_BU: {
      const task = m.LichSuDonPhong && (await m.LichSuDonPhong.findByPk(Number(ref), { include: [{ model: m.Phong, as: 'phong', attributes: ['SoPhong'] }, { model: m.HoSoLuuTru, as: 'hoSo', attributes: ['MaHoSo', 'MaDP'] }] }));
      return task ? { phong: task.phong?.SoPhong, maHoSo: task.MaHoSo, maDP: task.hoSo?.MaDP, moTa: task.MoTaHuHong, hinhAnh: task.HinhAnh, nguoiKiemTra: task.NguoiThucHien, thoiGian: task.ThoiGianKetThuc } : null;
    }
    case APPROVAL_TYPE.GIAM_GIA: {
      const hd = m.HoaDon && (await m.HoaDon.findByPk(ref));
      return hd ? { maHD: hd.MaHD, maDP: hd.MaDP, tamTinh: hd.TamTinh, lyDoGiamGia: hd.LyDoGiamGia, phanTram: hd.TamTinh ? Math.round((row.SoTien / hd.TamTinh) * 1000) / 10 : null } : null;
    }
    case APPROVAL_TYPE.DOI_CHINH_SACH_GIA: {
      const lp = m.LoaiPhong && (await m.LoaiPhong.findByPk(Number(ref), { include: [{ model: m.Homestay, as: 'homestay', attributes: ['TenHomestay'] }] }));
      if (!lp) return null;
      // Phòng đang theo giá loại phòng sẽ được áp giá mới khi duyệt; phòng đặt giá riêng giữ nguyên
      const phongs = await m.Phong.findAll({ where: { MaLoaiPhong: lp.MaLoaiPhong }, attributes: ['GiaPhong'] });
      return {
        tenLoaiPhong: lp.TenLoaiPhong, homestay: lp.homestay?.TenHomestay, giaCu: row.DuLieu?.giaCu, giaHienTai: lp.GiaCoBan, giaMoi: row.SoTien,
        soPhong: phongs.length, soPhongTheoGiaLoai: phongs.filter((p) => p.GiaPhong === lp.GiaCoBan).length,
      };
    }
    case APPROVAL_TYPE.VAT_TU: {
      const vt = m.VatTu && (await m.VatTu.findByPk(ref, { include: [{ model: m.TonKhoVatTu, as: 'tonKho' }] }));
      return vt ? { maVT: vt.MaVT, tenVT: vt.TenVT, donVi: vt.DonViTinh, tonHienTai: vt.tonKho?.SoLuongTon ?? 0, nguong: vt.NguongToiThieu } : null;
    }
    default:
      return null;
  }
}

async function getDetail(maYC) {
  const row = await YeuCauPheDuyet.findByPk(maYC);
  if (!row) throw new AppError('APPROVAL_NOT_FOUND', 'Không tìm thấy yêu cầu', 404);
  const [named] = await withNames([row]);
  return { ...named, thamChieu: await loadContext(row) };
}

const ACTIONS = {
  approve: { trangThai: APPROVAL_STATUS.DA_DUYET, hanhDong: 'DUYET', canYKien: false },
  reject: { trangThai: APPROVAL_STATUS.TU_CHOI, hanhDong: 'TU_CHOI', canYKien: true },
  return: { trangThai: APPROVAL_STATUS.TRA_VE, hanhDong: 'TRA_VE', canYKien: true },
};

/**
 * Duyệt / Từ chối / Trả về. Handler của module liên quan chạy trong cùng transaction.
 * `extra`: dữ liệu người duyệt nhập thêm, handler đọc ở `yeuCau.boSung` (VD { nhaCungCap } khi duyệt vật tư).
 */
async function decide(maYC, action, yKien, user, extra = {}) {
  const cfg = ACTIONS[action];
  if (!cfg) throw new AppError('APPROVAL_INVALID_ACTION', 'Thao tác không hợp lệ', 400);
  if (cfg.canYKien && !yKien?.trim()) {
    throw new AppError('APPROVAL_COMMENT_REQUIRED', 'Cần nhập ý kiến người duyệt khi từ chối hoặc trả về', 400);
  }

  const row = await db.transaction(async (t) => {
    const yc = await YeuCauPheDuyet.findByPk(maYC, { transaction: t, lock: t.LOCK.UPDATE });
    if (!yc) throw new AppError('APPROVAL_NOT_FOUND', 'Không tìm thấy yêu cầu', 404);
    if (yc.TrangThai !== APPROVAL_STATUS.CHO_DUYET) throw new AppError('APPROVAL_ALREADY_DECIDED', 'Yêu cầu đã được xử lý', 409);
    if (yc.NguoiDeXuat && yc.NguoiDeXuat === user.maND) {
      throw new AppError('APPROVAL_SELF', 'Không tự duyệt yêu cầu do mình đề xuất', 403);
    }

    await yc.update(
      {
        TrangThai: cfg.trangThai,
        NguoiDuyet: user.maND,
        YKien: yKien?.trim() || null,
        ThoiGianDuyet: new Date(),
        LichSu: [...yc.LichSu, historyEntry(cfg.hanhDong, user.maND, yKien)],
      },
      { transaction: t },
    );

    const handlers = action === 'approve' ? approvedHandlers[yc.Loai] : action === 'reject' ? rejectedHandlers[yc.Loai] : null;
    for (const handler of handlers || []) {
      await handler({ ...toPayload(yc), boSung: extra }, t);
    }
    return yc;
  });

  await auditLogService.log(user.maND, 'DUYET', 'YeuCauPheDuyet', maYC, { TrangThai: APPROVAL_STATUS.CHO_DUYET }, { TrangThai: row.TrangThai, YKien: row.YKien });
  return row;
}

/** Yêu cầu do người dùng tạo từ màn hình (đổi chính sách giá, đổi ca…). */
async function createFromUser(data, user) {
  let payload = data;
  if (data.loai === APPROVAL_TYPE.DOI_CHINH_SACH_GIA) {
    // Đề xuất đổi giá: maThamChieu là mã loại phòng, soTien là giá mới mỗi đêm
    const type = await models.LoaiPhong.findByPk(Number(data.maThamChieu));
    if (!type) throw new AppError('ROOM_TYPE_NOT_FOUND', 'Không tìm thấy loại phòng', 404);
    const giaMoi = Number(data.soTien);
    if (!Number.isInteger(giaMoi) || giaMoi < 10000) throw new AppError('PRICE_INVALID', 'Giá mới phải từ 10.000 đ trở lên', 400);
    if (giaMoi === type.GiaCoBan) throw new AppError('PRICE_UNCHANGED', 'Giá mới đang trùng giá hiện tại', 400);
    payload = { ...data, maThamChieu: String(type.MaLoaiPhong), duLieu: { tenLoaiPhong: type.TenLoaiPhong, giaCu: type.GiaCoBan, giaMoi } };
  }
  return db.transaction((t) => create({ ...payload, nguoiDeXuat: user.maND }, t));
}

module.exports = { create, onApproved, onRejected, list, getDetail, decide, createFromUser, toPayload };
