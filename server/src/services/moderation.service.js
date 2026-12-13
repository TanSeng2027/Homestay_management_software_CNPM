// Người phụ trách: Lữ Chiến Tấn Sang
// UC25 Kiểm duyệt homestay (MH28), UC26 Quản lý đánh giá (MH29).
//
// Module này chỉ đọc và cập nhật CỘT TRẠNG THÁI của bảng Homestay (Tài) và DanhGia (Trọng).
// Các câu SQL gom trong `repo` bên dưới. Khi model Homestay / DanhGia của hai bạn có hàm tương ứng,
// thay phần thân hàm trong repo bằng lời gọi model đó; phần service phía dưới giữ nguyên.

const db = require('../config/db');
const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');
const { CN } = require('../constants/permissions');
const auditLogService = require('./auditLog.service');
const { imagesOf, coverOf } = require('./search.service'); // đọc ảnh từ cột Homestay.HinhAnh

const { AUDIT_ACTION } = auditLogService;

const HOMESTAY_STATUS = Object.freeze({
  NHAP: 'NHAP',
  CHO_DUYET: 'CHO_DUYET',
  DA_DUYET: 'DA_DUYET',
  TU_CHOI: 'TU_CHOI',
});

const REVIEW_STATUS = Object.freeze({
  HIEN_THI: 'HIEN_THI',
  DA_AN: 'DA_AN',
  DA_XOA: 'DA_XOA',
});

// ---------------------------------------------------------------------------
// Truy vấn dữ liệu (tạm đặt ở đây, sẽ chuyển sang model Homestay / DanhGia)
// ---------------------------------------------------------------------------
const repo = {
  async countHomestaysByStatus() {
    const rows = await db.query(
      `SELECT TrangThaiDuyet, COUNT(*) AS SoLuong FROM Homestay
        WHERE TrangThaiDuyet <> 'NHAP' GROUP BY TrangThaiDuyet`,
    );
    const out = { CHO_DUYET: 0, DA_DUYET: 0, TU_CHOI: 0 };
    rows.forEach((r) => {
      out[r.trangThaiDuyet] = r.soLuong;
    });
    return out;
  },

  async listHomestays({ trangThai, q, limit, offset }) {
    const where = ["h.TrangThaiDuyet <> 'NHAP'"];
    const params = [];
    if (trangThai) {
      where.push('h.TrangThaiDuyet = ?');
      params.push(trangThai);
    }
    if (q) {
      where.push('(h.TenHomestay LIKE ? OR h.DiaChi LIKE ? OR n.HoTen LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    const whereSql = `WHERE ${where.join(' AND ')}`;
    const from = 'FROM Homestay h JOIN NguoiDung n ON n.MaND = h.MaChuSoHuu';

    const rows = await db.query(
      `SELECT h.MaHomestay, h.TenHomestay, h.DiaChi, h.KhuVuc, h.TrangThaiDuyet, h.LyDoTuChoi,
              h.NgayGuiDuyet, h.NgayDuyet, h.MaChuSoHuu, n.HoTen AS TenChuSoHuu,
              h.HinhAnh,
              (SELECT COUNT(*) FROM Phong p WHERE p.MaHomestay = h.MaHomestay) AS SoPhong
         ${from} ${whereSql}
        ORDER BY h.NgayGuiDuyet DESC
        LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    rows.forEach((r) => {
      r.anhBia = coverOf(r.hinhAnh);
      delete r.hinhAnh;
    });
    const countRow = await db.queryOne(`SELECT COUNT(*) AS Total ${from} ${whereSql}`, params);
    return { rows, total: countRow.total };
  },

  async findHomestay(maHomestay, t = null) {
    return db.queryOne(
      `SELECT h.*, n.HoTen AS TenChuSoHuu, n.Email AS EmailChuSoHuu, n.SoDienThoai AS SdtChuSoHuu,
              d.HoTen AS TenNguoiDuyet
         FROM Homestay h
         JOIN NguoiDung n ON n.MaND = h.MaChuSoHuu
         LEFT JOIN NguoiDung d ON d.MaND = h.NguoiDuyet
        WHERE h.MaHomestay = ?`,
      [maHomestay],
      t,
    );
  },

  async findHomestayImages(maHomestay) {
    const row = await db.queryOne('SELECT HinhAnh FROM Homestay WHERE MaHomestay = ?', [maHomestay]);
    return row ? imagesOf(row.hinhAnh).map((img, i) => ({ ...img, thuTu: i + 1 })) : [];
  },

  async findHomestayRooms(maHomestay) {
    return db.query(
      `SELECT p.MaPhong, p.SoPhong, p.Tang, p.SucChua, p.GiaPhong AS GiaMoiDem, p.MaTT, l.TenLoaiPhong
         FROM Phong p JOIN LoaiPhong l ON l.MaLoaiPhong = p.MaLoaiPhong
        WHERE p.MaHomestay = ? ORDER BY p.SoPhong`,
      [maHomestay],
    );
  },

  async setHomestayStatus(maHomestay, { trangThaiDuyet, lyDoTuChoi, ketQuaKiemTra, nguoiDuyet }, t) {
    return db.query(
      `UPDATE Homestay
          SET TrangThaiDuyet = ?, LyDoTuChoi = ?, KetQuaKiemTra = ?, NguoiDuyet = ?, NgayDuyet = NOW()
        WHERE MaHomestay = ?`,
      [trangThaiDuyet, lyDoTuChoi || null, ketQuaKiemTra ? JSON.stringify(ketQuaKiemTra) : null, nguoiDuyet, maHomestay],
      t,
    );
  },

  async listReviews({ soSao, trangThai, maHomestay, tuNgay, denNgay, q, limit, offset }) {
    const where = ["d.TrangThai <> 'DA_XOA'"];
    const params = [];
    if (soSao) {
      where.push('d.SoSao = ?');
      params.push(soSao);
    }
    if (trangThai === 'BI_BAO_CAO') {
      where.push('d.BiBaoCao = 1');
    } else if (trangThai) {
      where.push('d.TrangThai = ?');
      params.push(trangThai);
    }
    if (maHomestay) {
      where.push('d.MaHomestay = ?');
      params.push(maHomestay);
    }
    if (tuNgay) {
      where.push('d.NgayGui >= ?');
      params.push(`${tuNgay} 00:00:00`);
    }
    if (denNgay) {
      where.push('d.NgayGui <= ?');
      params.push(`${denNgay} 23:59:59`);
    }
    if (q) {
      where.push('(k.HoTen LIKE ? OR d.YKien LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }
    const whereSql = `WHERE ${where.join(' AND ')}`;
    const from = `FROM DanhGia d
                  JOIN KhachHang k ON k.MaKH = d.MaKH
                  JOIN Homestay h ON h.MaHomestay = d.MaHomestay`;

    const rows = await db.query(
      `SELECT d.MaDG, d.MaDP, d.MaKH, k.HoTen AS TenKhach, d.MaHomestay, h.TenHomestay,
              d.SoSao, d.YKien, d.NgayGui, d.TrangThai, d.BiBaoCao, d.LyDoBaoCao, d.LyDoXuLy, d.NgayXuLy
         ${from} ${whereSql}
        ORDER BY d.BiBaoCao DESC, d.NgayGui DESC
        LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    const countRow = await db.queryOne(`SELECT COUNT(*) AS Total ${from} ${whereSql}`, params);
    return { rows, total: countRow.total };
  },

  async findReviewCriteria(maDGList) {
    if (!maDGList.length) return [];
    return db.query(
      `SELECT c.MaDG, c.MaTieuChi, t.TenTieuChi, c.MaMucDo, m.TenMucDo
         FROM ChiTietDanhGia c
         JOIN TieuChiDanhGia t ON t.MaTieuChi = c.MaTieuChi
         JOIN MucDoHaiLong m ON m.MaMucDo = c.MaMucDo
        WHERE c.MaDG IN (?)
        ORDER BY t.ThuTu`,
      [maDGList],
    );
  },

  async findReview(maDG, t = null) {
    return db.queryOne(
      'SELECT MaDG, MaHomestay, SoSao, TrangThai, BiBaoCao, LyDoXuLy FROM DanhGia WHERE MaDG = ?',
      [maDG],
      t,
    );
  },

  async setReviewStatus(maDG, { trangThai, biBaoCao, lyDoXuLy, nguoiXuLy }, t) {
    return db.query(
      `UPDATE DanhGia
          SET TrangThai = ?, BiBaoCao = COALESCE(?, BiBaoCao), LyDoXuLy = ?, NguoiXuLy = ?, NgayXuLy = NOW()
        WHERE MaDG = ?`,
      [trangThai, biBaoCao === undefined ? null : biBaoCao, lyDoXuLy || null, nguoiXuLy, maDG],
      t,
    );
  },
};

// ---------------------------------------------------------------------------
// UC25 – Kiểm duyệt homestay
// ---------------------------------------------------------------------------

async function listHomestays(filters) {
  const [{ rows, total }, demTheoTrangThai] = await Promise.all([
    repo.listHomestays(filters),
    repo.countHomestaysByStatus(),
  ]);
  return { rows, total, demTheoTrangThai };
}

async function getHomestay(maHomestay) {
  const homestay = await repo.findHomestay(maHomestay);
  if (!homestay) throw new AppError(ERR.HOMESTAY_NOT_FOUND);
  const [anh, phong] = await Promise.all([
    repo.findHomestayImages(maHomestay),
    repo.findHomestayRooms(maHomestay),
  ]);
  return { ...homestay, anh, phong };
}

async function decide(actor, maHomestay, { trangThaiDuyet, lyDo, ketQuaKiemTra }) {
  return db.transaction(async (t) => {
    // FOR UPDATE: tránh hai quản trị viên duyệt cùng lúc
    const current = await db.queryOne(
      'SELECT MaHomestay, TrangThaiDuyet FROM Homestay WHERE MaHomestay = ? FOR UPDATE',
      [maHomestay],
      t,
    );
    if (!current) throw new AppError(ERR.HOMESTAY_NOT_FOUND);
    if (current.trangThaiDuyet !== HOMESTAY_STATUS.CHO_DUYET) {
      throw new AppError(ERR.MODERATION_INVALID_STATE, { details: { trangThaiHienTai: current.trangThaiDuyet } });
    }

    await repo.setHomestayStatus(maHomestay, {
      trangThaiDuyet,
      lyDoTuChoi: trangThaiDuyet === HOMESTAY_STATUS.TU_CHOI ? lyDo : null,
      ketQuaKiemTra,
      nguoiDuyet: actor.maND,
    }, t);

    await auditLogService.log(
      actor.maND,
      trangThaiDuyet === HOMESTAY_STATUS.DA_DUYET ? AUDIT_ACTION.DUYET : AUDIT_ACTION.TU_CHOI,
      'Homestay',
      maHomestay,
      { trangThaiDuyet: current.trangThaiDuyet },
      { trangThaiDuyet, lyDoTuChoi: lyDo || null },
      { t, ip: actor.ip, maCN: CN.KIEM_DUYET_HOMESTAY },
    );

    return repo.findHomestay(maHomestay, t);
  });
}

async function approveHomestay(actor, maHomestay, { ketQuaKiemTra } = {}) {
  return decide(actor, maHomestay, { trangThaiDuyet: HOMESTAY_STATUS.DA_DUYET, ketQuaKiemTra });
}

async function rejectHomestay(actor, maHomestay, { lyDo, ketQuaKiemTra }) {
  return decide(actor, maHomestay, { trangThaiDuyet: HOMESTAY_STATUS.TU_CHOI, lyDo, ketQuaKiemTra });
}

// ---------------------------------------------------------------------------
// UC26 – Quản lý đánh giá
// ---------------------------------------------------------------------------

async function listReviews(filters) {
  const { rows, total } = await repo.listReviews(filters);
  const criteria = await repo.findReviewCriteria(rows.map((r) => r.maDG));
  const byReview = new Map();
  criteria.forEach((c) => {
    if (!byReview.has(c.maDG)) byReview.set(c.maDG, []);
    byReview.get(c.maDG).push({ maTieuChi: c.maTieuChi, tenTieuChi: c.tenTieuChi, maMucDo: c.maMucDo, tenMucDo: c.tenMucDo });
  });
  return {
    rows: rows.map((r) => ({ ...r, biBaoCao: Boolean(r.biBaoCao), tieuChi: byReview.get(r.maDG) || [] })),
    total,
  };
}

async function changeReviewStatus(actor, maDG, { trangThai, lyDo }) {
  return db.transaction(async (t) => {
    const before = await repo.findReview(maDG, t);
    if (!before || before.trangThai === REVIEW_STATUS.DA_XOA) throw new AppError(ERR.REVIEW_NOT_FOUND);

    // Hiện lại nghĩa là đã xem xét báo cáo -> bỏ cờ "Bị báo cáo".
    const biBaoCao = trangThai === REVIEW_STATUS.HIEN_THI ? 0 : undefined;
    await repo.setReviewStatus(maDG, { trangThai, biBaoCao, lyDoXuLy: lyDo, nguoiXuLy: actor.maND }, t);

    await auditLogService.log(
      actor.maND,
      trangThai === REVIEW_STATUS.DA_XOA ? AUDIT_ACTION.XOA : AUDIT_ACTION.SUA,
      'DanhGia',
      maDG,
      { trangThai: before.trangThai, biBaoCao: Boolean(before.biBaoCao) },
      { trangThai, lyDoXuLy: lyDo || null },
      { t, ip: actor.ip, maCN: CN.QUAN_LY_DANH_GIA },
    );
    return { maDG, trangThai };
  });
}

async function setReviewVisibility(actor, maDG, { trangThai, lyDo }) {
  return changeReviewStatus(actor, maDG, { trangThai, lyDo });
}

/** Xóa mềm: đánh giá chuyển sang DA_XOA, vẫn còn trong CSDL để tra cứu. */
async function deleteReview(actor, maDG, { lyDo }) {
  return changeReviewStatus(actor, maDG, { trangThai: REVIEW_STATUS.DA_XOA, lyDo });
}

module.exports = {
  listHomestays,
  getHomestay,
  approveHomestay,
  rejectHomestay,
  listReviews,
  setReviewVisibility,
  deleteReview,
  HOMESTAY_STATUS,
  REVIEW_STATUS,
};
