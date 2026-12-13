// Người phụ trách: Nguyễn Đức Trọng
// Nghiệp vụ UC05 – Tìm kiếm homestay và UC06 – Xem chi tiết homestay (phía khách, không cần đăng nhập).
//
// Quy tắc:
// - QĐ03: khách chỉ thấy homestay đã được duyệt (TrangThaiDuyet = 'DA_DUYET').
// - Phòng "phù hợp" khi: không bảo trì, sức chứa >= số khách, và không trùng lịch với đơn đang giữ phòng
//   (đơn A trùng khoảng [ngayNhan, ngayTra) khi A.NgayNhan < ngayTra VÀ A.NgayTra > ngayNhan).
// - Giá "từ" của homestay = giá/đêm thấp nhất trong các phòng phù hợp.
//
// Phần đọc Homestay/Phong/DatPhong viết SQL trong `repo` bên dưới, theo cột của bảng Tài
// (Phong.GiaPhong, Phong.MaTT, DatPhong.MaTT, ảnh trong Homestay.HinhAnh). Cột trả về giữ alias cũ
// (GiaMoiDem, AnhDaiDien…) để phần xử lý phía dưới không phải đổi.

const db = require('../config/db');
const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');
const { ACTIVE_BOOKING_STATUSES, HOMESTAY_STATUS, ROOM_STATUS } = require('../constants/status');
const { getPaging, buildMeta } = require('../utils/pagination');
const paramService = require('./param.service');
const DanhGia = require('../models/DanhGia');
const ChiTietDanhGia = require('../models/ChiTietDanhGia');

const MAINTENANCE = (ROOM_STATUS && ROOM_STATUS.BAO_TRI) || 'BAO_TRI';
const APPROVED = HOMESTAY_STATUS.DA_DUYET;

// ---------------------------------------------------------------------------------------------
// Tiện ích nhỏ
// ---------------------------------------------------------------------------------------------

/** Cột JSON: MySQL trả về mảng, MariaDB trả về chuỗi – đưa cả hai về mảng. */
function toArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }
  return [];
}

/** Cột Homestay.HinhAnh: [{ duongDan, laAnhBia }] (hoặc mảng chuỗi) -> danh sách ảnh, ảnh bìa đứng đầu. */
function imagesOf(value) {
  const list = toArray(value)
    .map((img, i) => (typeof img === 'string' ? { duongDan: img, laAnhBia: i === 0 } : img))
    .filter((img) => img && img.duongDan)
    .map((img, i) => ({ maAnh: i + 1, duongDan: img.duongDan, laAnhBia: Boolean(img.laAnhBia) }));
  return list.sort((a, b) => Number(b.laAnhBia) - Number(a.laAnhBia));
}

/** Đường dẫn ảnh bìa (hoặc null). */
function coverOf(value) {
  const [first] = imagesOf(value);
  return first ? first.duongDan : null;
}

/** Số đêm giữa hai ngày 'YYYY-MM-DD'. */
function countNights(ngayNhan, ngayTra) {
  if (!ngayNhan || !ngayTra) return 0;
  const ms = Date.parse(`${ngayTra}T00:00:00Z`) - Date.parse(`${ngayNhan}T00:00:00Z`);
  return Math.round(ms / 86400000);
}

function assertDates(ngayNhan, ngayTra) {
  if (ngayNhan && ngayTra && countNights(ngayNhan, ngayTra) <= 0) {
    throw new AppError(ERR.SEARCH_INVALID_DATES);
  }
}

/** Điều kiện "phòng còn trống" dùng trong SQL. Trả về { sql, params }. */
function freeRoomCondition(alias, ngayNhan, ngayTra) {
  if (!ngayNhan || !ngayTra) return { sql: '', params: [] };
  return {
    sql: ` AND NOT EXISTS (
             SELECT 1 FROM DatPhong d
              WHERE d.MaPhong = ${alias}.MaPhong
                AND d.MaTT IN (?)
                AND d.NgayNhan < ? AND d.NgayTra > ?)`,
    params: [ACTIVE_BOOKING_STATUSES, ngayTra, ngayNhan],
  };
}

// ---------------------------------------------------------------------------------------------
// repo – truy vấn tạm (xem GHI CHÚ TẠM ở đầu file)
// ---------------------------------------------------------------------------------------------

const repo = {
  /** Danh sách homestay phù hợp + tổng số dòng. */
  async searchHomestays(filters, paging) {
    const { diaDiem, ngayNhan, ngayTra, soKhach, giaMin, giaMax, tienNghi, soSao, loaiPhong, sapXep } = filters;

    // 1) Điều kiện trên phòng (gộp theo homestay ở bảng con `pr`)
    const free = freeRoomCondition('p', ngayNhan, ngayTra);
    let roomWhere = 'p.MaTT <> ?';
    const roomParams = [MAINTENANCE];
    if (soKhach) {
      roomWhere += ' AND p.SucChua >= ?';
      roomParams.push(soKhach);
    }
    if (loaiPhong) {
      roomWhere += ' AND lp.TenLoaiPhong LIKE ?';
      roomParams.push(`%${loaiPhong}%`);
    }
    roomWhere += free.sql;
    roomParams.push(...free.params);

    // 2) Điều kiện trên homestay
    let where = 'h.TrangThaiDuyet = ?';
    const params = [APPROVED];
    if (diaDiem) {
      where += ' AND (h.KhuVuc LIKE ? OR h.DiaChi LIKE ? OR h.TenHomestay LIKE ?)';
      params.push(`%${diaDiem}%`, `%${diaDiem}%`, `%${diaDiem}%`);
    }
    tienNghi.forEach((ten) => {
      where += ' AND JSON_CONTAINS(h.TienNghi, JSON_QUOTE(?))';
      params.push(ten);
    });
    if (giaMin !== undefined) {
      where += ' AND pr.GiaTu >= ?';
      params.push(giaMin);
    }
    if (giaMax !== undefined) {
      where += ' AND pr.GiaTu <= ?';
      params.push(giaMax);
    }
    if (soSao) {
      where += ' AND COALESCE(r.DiemTB, 0) >= ?';
      params.push(soSao);
    }

    const from = `
      FROM Homestay h
      JOIN (
        SELECT p.MaHomestay, MIN(p.GiaPhong) AS GiaTu, COUNT(*) AS SoPhongTrong
          FROM Phong p
          JOIN LoaiPhong lp ON lp.MaLoaiPhong = p.MaLoaiPhong
         WHERE ${roomWhere}
         GROUP BY p.MaHomestay
      ) pr ON pr.MaHomestay = h.MaHomestay
      LEFT JOIN (
        SELECT MaHomestay, ROUND(AVG(SoSao), 1) AS DiemTB, COUNT(*) AS SoDanhGia
          FROM DanhGia WHERE TrangThai = 'HIEN_THI'
         GROUP BY MaHomestay
      ) r ON r.MaHomestay = h.MaHomestay
     WHERE ${where}`;

    const ORDER = {
      phu_hop: 'COALESCE(r.DiemTB, 0) DESC, COALESCE(r.SoDanhGia, 0) DESC, pr.GiaTu ASC',
      gia_tang: 'pr.GiaTu ASC, h.TenHomestay ASC',
      gia_giam: 'pr.GiaTu DESC, h.TenHomestay ASC',
      danh_gia: 'COALESCE(r.DiemTB, 0) DESC, COALESCE(r.SoDanhGia, 0) DESC',
    };

    const allParams = [...roomParams, ...params];
    const countRow = await db.queryOne(`SELECT COUNT(*) AS Tong ${from}`, allParams);
    const rows = await db.query(
      `SELECT h.MaHomestay, h.TenHomestay, h.DiaChi, h.KhuVuc, h.MoTa, h.TienNghi, h.HinhAnh,
              pr.GiaTu, pr.SoPhongTrong,
              COALESCE(r.DiemTB, 0) AS DiemTB, COALESCE(r.SoDanhGia, 0) AS SoDanhGia
       ${from}
       ORDER BY ${ORDER[sapXep] || ORDER.phu_hop}
       LIMIT ? OFFSET ?`,
      [...allParams, paging.limit, paging.offset],
    );
    return { rows, total: Number(countRow ? countRow.tong : 0) };
  },

  async findApprovedHomestay(maHomestay) {
    return db.queryOne(
      `SELECT MaHomestay, TenHomestay, DiaChi, KhuVuc, MoTa, TienNghi,
              GioNhanPhong, GioTraPhong, Hotline, Email
         FROM Homestay WHERE MaHomestay = ? AND TrangThaiDuyet = ?`,
      [maHomestay, APPROVED],
    );
  },

  async findImages(maHomestay) {
    const row = await db.queryOne('SELECT HinhAnh FROM Homestay WHERE MaHomestay = ?', [maHomestay]);
    return row ? imagesOf(row.hinhAnh) : [];
  },

  /** Mọi phòng (trừ bảo trì) của homestay, kèm cờ BiTrung khi có ngày. */
  async findRooms(maHomestay, ngayNhan, ngayTra) {
    const hasDates = Boolean(ngayNhan && ngayTra);
    const busy = hasDates
      ? `EXISTS (SELECT 1 FROM DatPhong d WHERE d.MaPhong = p.MaPhong AND d.MaTT IN (?)
                  AND d.NgayNhan < ? AND d.NgayTra > ?)`
      : '0';
    const params = hasDates ? [ACTIVE_BOOKING_STATUSES, ngayTra, ngayNhan] : [];
    return db.query(
      `SELECT p.MaPhong, p.SoPhong, p.Tang, p.SucChua, p.GiaPhong AS GiaMoiDem,
              lp.MaLoaiPhong, lp.TenLoaiPhong, lp.DienTich, lp.LoaiGiuong, lp.TienNghi AS TienNghiPhong,
              lp.HinhAnh AS AnhDaiDien, lp.MoTa AS MoTaLoaiPhong,
              ${busy} AS BiTrung
         FROM Phong p
         JOIN LoaiPhong lp ON lp.MaLoaiPhong = p.MaLoaiPhong
        WHERE p.MaHomestay = ? AND p.MaTT <> ?
        ORDER BY p.GiaPhong ASC, p.SoPhong ASC`,
      [...params, maHomestay, MAINTENANCE],
    );
  },
};

// ---------------------------------------------------------------------------------------------
// UC05 – Tìm kiếm
// ---------------------------------------------------------------------------------------------

/**
 * @param {object} query  Đã qua validate(search.schema.search, 'query')
 * @returns {{ items: object[], meta: object }}
 */
async function search(query = {}) {
  const ngayNhan = query.ngayNhan || null;
  const ngayTra = query.ngayTra || null;
  assertDates(ngayNhan, ngayTra);

  const filters = {
    diaDiem: (query.diaDiem || '').trim(),
    ngayNhan,
    ngayTra,
    soKhach: query.soKhach || null,
    giaMin: query.giaMin,
    giaMax: query.giaMax,
    tienNghi: (query.tienNghi || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    soSao: query.soSao || null,
    loaiPhong: (query.loaiPhong || '').trim(),
    sapXep: query.sapXep || 'phu_hop',
  };
  const paging = getPaging({ page: query.page, pageSize: query.pageSize || 9 });
  const soDem = countNights(ngayNhan, ngayTra);

  const { rows, total } = await repo.searchHomestays(filters, paging);
  const items = rows.map((r) => ({
    maHomestay: r.maHomestay,
    tenHomestay: r.tenHomestay,
    diaChi: r.diaChi,
    khuVuc: r.khuVuc,
    moTa: r.moTa,
    anhBia: r.anhBia || coverOf(r.hinhAnh),
    tienNghi: toArray(r.tienNghi),
    diemTB: Number(r.diemTB) || 0,
    soDanhGia: Number(r.soDanhGia) || 0,
    giaTu: Number(r.giaTu),
    soPhongTrong: Number(r.soPhongTrong),
    soDem,
    tongTien: soDem > 0 ? Number(r.giaTu) * soDem : null,
  }));

  return { items, meta: buildMeta(paging.page, paging.pageSize, total) };
}

// ---------------------------------------------------------------------------------------------
// UC06 – Chi tiết homestay
// ---------------------------------------------------------------------------------------------

/** Gom phòng theo loại phòng cho màn hình MH07. */
function groupRoomsByType(rooms, soKhach) {
  const byType = new Map();
  rooms.forEach((p) => {
    const fits = !soKhach || p.sucChua >= soKhach;
    const conTrong = !Number(p.biTrung) && fits;
    if (!byType.has(p.maLoaiPhong)) {
      byType.set(p.maLoaiPhong, {
        maLoaiPhong: p.maLoaiPhong,
        tenLoaiPhong: p.tenLoaiPhong,
        sucChua: p.sucChua,
        dienTich: p.dienTich !== null ? Number(p.dienTich) : null,
        loaiGiuong: p.loaiGiuong,
        tienNghi: toArray(p.tienNghiPhong),
        anhDaiDien: p.anhDaiDien,
        moTa: p.moTaLoaiPhong,
        giaTu: Number(p.giaMoiDem),
        soPhongTrong: 0,
        phong: [],
      });
    }
    const type = byType.get(p.maLoaiPhong);
    type.giaTu = Math.min(type.giaTu, Number(p.giaMoiDem));
    type.sucChua = Math.max(type.sucChua, p.sucChua);
    if (conTrong) type.soPhongTrong += 1;
    type.phong.push({
      maPhong: p.maPhong,
      soPhong: p.soPhong,
      tang: p.tang,
      sucChua: p.sucChua,
      giaMoiDem: Number(p.giaMoiDem),
      conTrong,
    });
  });
  return [...byType.values()].sort((a, b) => a.giaTu - b.giaTu);
}

/** Phần đánh giá hiển thị ở MH07: điểm, phân bố sao, tỷ lệ hài lòng theo tiêu chí, đánh giá mới nhất. */
async function buildReviewSummary(maHomestay) {
  const [stats, phanBoSao, tieuChiRows, moiNhat] = await Promise.all([
    DanhGia.statsByHomestays([maHomestay]),
    DanhGia.starDistribution(maHomestay),
    ChiTietDanhGia.satisfactionByCriteria(maHomestay),
    DanhGia.listVisibleByHomestay(maHomestay, 10),
  ]);
  const chiTiet = await ChiTietDanhGia.findByReviewIds(moiNhat.map((d) => d.maDG));
  const s = stats[maHomestay] || { diemTB: 0, soDanhGia: 0 };

  return {
    diemTB: s.diemTB,
    soDanhGia: s.soDanhGia,
    phanBoSao,
    tieuChi: tieuChiRows.map((tc) => ({
      maTieuChi: tc.maTieuChi,
      tenTieuChi: tc.tenTieuChi,
      soPhieu: Number(tc.soPhieu) || 0,
      tyLeHaiLong: Number(tc.soPhieu) ? Math.round((Number(tc.soHaiLong) * 100) / Number(tc.soPhieu)) : null,
    })),
    moiNhat: moiNhat.map((d) => ({
      maDG: d.maDG,
      tenKhach: d.tenKhach,
      soSao: d.soSao,
      yKien: d.yKien,
      ngayGui: d.ngayGui,
      chiTiet: chiTiet
        .filter((c) => c.maDG === d.maDG)
        .map(({ maTieuChi, tenTieuChi, maMucDo, tenMucDo }) => ({ maTieuChi, tenTieuChi, maMucDo, tenMucDo })),
    })),
  };
}

/**
 * @param {string} maHomestay
 * @param {{ngayNhan?:string, ngayTra?:string, soKhach?:number}} query
 */
async function getDetail(maHomestay, query = {}) {
  const ngayNhan = query.ngayNhan || null;
  const ngayTra = query.ngayTra || null;
  assertDates(ngayNhan, ngayTra);

  const homestay = await repo.findApprovedHomestay(maHomestay);
  if (!homestay) throw new AppError(ERR.HOMESTAY_NOT_FOUND);

  const [images, rooms, danhGia, tyLeCoc, gioHuyMienPhi, tyLeHoanCoc] = await Promise.all([
    repo.findImages(maHomestay),
    repo.findRooms(maHomestay, ngayNhan, ngayTra),
    buildReviewSummary(maHomestay),
    paramService.get('TS_DP01', 50),
    paramService.get('TS_DP02', 24),
    paramService.get('TS_DP03', 100),
  ]);

  const loaiPhong = groupRoomsByType(rooms, query.soKhach || null);
  const giaTu = rooms.length ? Math.min(...rooms.map((p) => Number(p.giaMoiDem))) : null;

  return {
    ...homestay,
    tienNghi: toArray(homestay.tienNghi),
    anh: images.map((a) => ({ maAnh: a.maAnh, duongDan: a.duongDan, laAnhBia: Boolean(a.laAnhBia) })),
    giaTu,
    soDem: countNights(ngayNhan, ngayTra),
    loaiPhong,
    danhGia,
    chinhSach: {
      tyLeCoc: Number(tyLeCoc),
      gioHuyMienPhi: Number(gioHuyMienPhi),
      tyLeHoanCoc: Number(tyLeHoanCoc),
      gioNhanPhong: homestay.gioNhanPhong,
      gioTraPhong: homestay.gioTraPhong,
    },
  };
}

module.exports = { search, getDetail, countNights, toArray, imagesOf, coverOf, groupRoomsByType, repo };
