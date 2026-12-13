// Người phụ trách: Nguyễn Đức Trọng
// Nghiệp vụ UC24 – Đánh giá sau lưu trú (phiếu BM05).
//
// Điều kiện được đánh giá (QĐ về đánh giá):
// - Đơn thuộc về chính khách đang đăng nhập (KhachHang.MaND = người dùng).
// - Đơn ở trạng thái HOAN_TAT (đã trả phòng).
// - Đơn chưa có đánh giá (mỗi đơn tối đa 1 đánh giá – ràng buộc UQ_DanhGia_MaDP).
// - Hôm nay chưa quá TS_DG03 ngày (mặc định 14) kể từ ngày trả phòng.
// Nội dung: số sao 1–5, đủ mọi tiêu chí trong TieuChiDanhGia, mức độ có trong MucDoHaiLong,
// ý kiến không quá TS_DG01 ký tự (mặc định 1000).

const db = require('../config/db');
const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');
const { BOOKING_STATUS } = require('../constants/status');
const { generateCode, PREFIX } = require('../utils/codeGenerator');
const paramService = require('./param.service');
const auditLogService = require('./auditLog.service');
const DanhGia = require('../models/DanhGia');
const ChiTietDanhGia = require('../models/ChiTietDanhGia');
const TieuChiDanhGia = require('../models/TieuChiDanhGia');
const MucDoHaiLong = require('../models/MucDoHaiLong');
const { coverOf } = require('./search.service');

const COMPLETED = BOOKING_STATUS.HOAN_TAT;

// Lý do không được đánh giá – client đổi sang câu hiển thị.
const REASON = Object.freeze({
  NOT_COMPLETED: 'NOT_COMPLETED',
  EXPIRED: 'EXPIRED',
  ALREADY_REVIEWED: 'ALREADY_REVIEWED',
});

// Đọc KhachHang/DatPhong bằng SQL theo cột bảng của Tài (homestay của đơn lấy qua Phong.MaHomestay,
// ảnh bìa lấy từ Homestay.HinhAnh). Alias giữ tên cũ (MaHomestay, MaTTDP, AnhBia) cho phần xử lý bên dưới.
const repo = {
  async findCustomerByUser(maND, t = null) {
    return db.queryOne('SELECT MaKH, HoTen FROM KhachHang WHERE MaND = ?', [maND], t);
  },

  async findBookingOfCustomer(maDP, maKH, t = null) {
    const row = await db.queryOne(
      `SELECT d.MaDP, d.MaKH, p.MaHomestay, d.MaPhong, d.MaTT AS MaTTDP,
              DATE_FORMAT(d.NgayNhan, '%Y-%m-%d') AS NgayNhan,
              DATE_FORMAT(d.NgayTra, '%Y-%m-%d') AS NgayTra,
              DATEDIFF(d.NgayTra, d.NgayNhan) AS SoDem,
              d.SoNguoiLon, d.SoTreEm, d.TongTienPhong,
              h.TenHomestay, h.DiaChi, h.HinhAnh,
              p.SoPhong, lp.TenLoaiPhong
         FROM DatPhong d
         JOIN Phong p ON p.MaPhong = d.MaPhong
         JOIN Homestay h ON h.MaHomestay = p.MaHomestay
         LEFT JOIN LoaiPhong lp ON lp.MaLoaiPhong = p.MaLoaiPhong
        WHERE d.MaDP = ? AND d.MaKH = ?`,
      [maDP, maKH],
      t,
    );
    if (row) row.anhBia = coverOf(row.hinhAnh);
    return row;
  },
};

/** 'YYYY-MM-DD' + n ngày -> 'YYYY-MM-DD' */
function addDays(ymd, n) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Ngày hôm nay theo giờ Việt Nam, dạng 'YYYY-MM-DD'. */
function todayVN(now = new Date()) {
  return new Date(now.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

/**
 * Xét một đơn có được đánh giá không (hàm thuần, dễ kiểm thử).
 * @returns {{ duocDanhGia:boolean, lyDo:string|null, hanDanhGia:string }}
 */
function evaluateEligibility({ maTTDP, ngayTra, daDanhGia, soNgayHan, today }) {
  const hanDanhGia = addDays(ngayTra, soNgayHan);
  let lyDo = null;
  if (daDanhGia) lyDo = REASON.ALREADY_REVIEWED;
  else if (maTTDP !== COMPLETED) lyDo = REASON.NOT_COMPLETED;
  else if (today > hanDanhGia) lyDo = REASON.EXPIRED;
  return { duocDanhGia: lyDo === null, lyDo, hanDanhGia };
}

async function loadOwnBooking(maND, maDP, t = null) {
  const khach = await repo.findCustomerByUser(maND, t);
  if (!khach) throw new AppError(ERR.REVIEW_BOOKING_NOT_FOUND);
  const don = await repo.findBookingOfCustomer(maDP, khach.maKH, t);
  if (!don) throw new AppError(ERR.REVIEW_BOOKING_NOT_FOUND);
  return { khach, don };
}

/** GET /reviews/criteria – dữ liệu để vẽ phiếu đánh giá (MH27). */
async function getCriteria() {
  const [tieuChi, mucDo, soKyTuToiDa, soNgayHan] = await Promise.all([
    TieuChiDanhGia.findAll(),
    MucDoHaiLong.findAll(),
    paramService.get('TS_DG01', 1000),
    paramService.get('TS_DG03', 14),
  ]);
  return { tieuChi, mucDo, soKyTuToiDa: Number(soKyTuToiDa), soNgayHan: Number(soNgayHan) };
}

/** GET /reviews/eligibility/:maDP – thông tin đơn + có được đánh giá không. */
async function checkEligibility(user, maDP) {
  const { don } = await loadOwnBooking(user.maND, maDP);
  const [daCo, soNgayHan] = await Promise.all([DanhGia.findByBooking(maDP), paramService.get('TS_DG03', 14)]);
  const result = evaluateEligibility({
    maTTDP: don.maTTDP,
    ngayTra: don.ngayTra,
    daDanhGia: Boolean(daCo),
    soNgayHan: Number(soNgayHan),
    today: todayVN(),
  });

  return {
    ...result,
    soNgayHan: Number(soNgayHan),
    danhGia: daCo ? { maDG: daCo.maDG, ngayGui: daCo.ngayGui } : null,
    don: {
      maDP: don.maDP,
      maHomestay: don.maHomestay,
      tenHomestay: don.tenHomestay,
      diaChi: don.diaChi,
      anhBia: don.anhBia,
      soPhong: don.soPhong,
      tenLoaiPhong: don.tenLoaiPhong,
      ngayNhan: don.ngayNhan,
      ngayTra: don.ngayTra,
      soDem: Number(don.soDem),
      soKhach: Number(don.soNguoiLon || 0) + Number(don.soTreEm || 0),
      tongTienPhong: Number(don.tongTienPhong),
      trangThai: don.maTTDP,
    },
  };
}

/** Kiểm tra phần chi tiết: đủ mọi tiêu chí, mức độ hợp lệ. */
function assertCriteria(chiTiet, tieuChi, mucDo) {
  const validLevels = new Set(mucDo.map((m) => m.maMucDo));
  const sent = new Map(chiTiet.map((c) => [c.maTieuChi, c.maMucDo]));
  const missing = tieuChi.filter((tc) => !sent.has(tc.maTieuChi));
  const unknown = chiTiet.filter((c) => !tieuChi.some((tc) => tc.maTieuChi === c.maTieuChi));
  const badLevel = chiTiet.filter((c) => !validLevels.has(c.maMucDo));

  if (missing.length || unknown.length || badLevel.length) {
    throw new AppError(ERR.REVIEW_INVALID_CRITERIA, {
      details: [
        ...missing.map((tc) => ({ field: `chiTiet.${tc.maTieuChi}`, message: `Chưa chọn mức cho "${tc.tenTieuChi}"` })),
        ...unknown.map((c) => ({ field: `chiTiet.${c.maTieuChi}`, message: 'Tiêu chí không tồn tại' })),
        ...badLevel.map((c) => ({ field: `chiTiet.${c.maTieuChi}`, message: 'Mức độ hài lòng không hợp lệ' })),
      ],
    });
  }
}

/** POST /reviews – gửi đánh giá. */
async function create(user, body, { ip } = {}) {
  const { maDP, soSao, chiTiet } = body;
  const yKien = (body.yKien || '').trim();

  const [tieuChi, mucDo, soKyTuToiDa, soNgayHan] = await Promise.all([
    TieuChiDanhGia.findAll(),
    MucDoHaiLong.findAll(),
    paramService.get('TS_DG01', 1000),
    paramService.get('TS_DG03', 14),
  ]);

  if (yKien.length > Number(soKyTuToiDa)) {
    throw new AppError(ERR.VALIDATION_ERROR, {
      details: [{ field: 'yKien', message: `Ý kiến tối đa ${soKyTuToiDa} ký tự` }],
    });
  }
  assertCriteria(chiTiet, tieuChi, mucDo);

  try {
    return await db.transaction(async (t) => {
      const { khach, don } = await loadOwnBooking(user.maND, maDP, t);
      const daCo = await DanhGia.findByBooking(maDP, t);
      const { lyDo, hanDanhGia } = evaluateEligibility({
        maTTDP: don.maTTDP,
        ngayTra: don.ngayTra,
        daDanhGia: Boolean(daCo),
        soNgayHan: Number(soNgayHan),
        today: todayVN(),
      });
      if (lyDo === REASON.ALREADY_REVIEWED) throw new AppError(ERR.REVIEW_ALREADY_EXISTS);
      if (lyDo === REASON.NOT_COMPLETED) throw new AppError(ERR.REVIEW_NOT_ALLOWED);
      if (lyDo === REASON.EXPIRED) {
        throw new AppError(ERR.REVIEW_EXPIRED, {
          message: `Đã quá ${soNgayHan} ngày kể từ ngày trả phòng (hạn ${hanDanhGia}), không thể gửi đánh giá`,
        });
      }

      const maDG = await generateCode(PREFIX.DANH_GIA, t);
      await DanhGia.create({ maDG, maDP, maKH: khach.maKH, maHomestay: don.maHomestay, soSao, yKien }, t);
      await ChiTietDanhGia.createMany(maDG, chiTiet, t);
      await auditLogService.log(
        user.maND,
        auditLogService.AUDIT_ACTION.THEM,
        'DanhGia',
        maDG,
        null,
        { maDP, soSao },
        { t, ip },
      );
      return { maDG, maDP, soSao };
    });
  } catch (err) {
    // Hai yêu cầu gửi cùng lúc: yêu cầu sau vướng ràng buộc UNIQUE(MaDP)
    if (err && err.code === 'ER_DUP_ENTRY') throw new AppError(ERR.REVIEW_ALREADY_EXISTS);
    throw err;
  }
}

module.exports = { getCriteria, checkEligibility, create, evaluateEligibility, addDays, todayVN, REASON, repo };
