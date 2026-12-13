// Người phụ trách: Lữ Chiến Tấn Sang
// Nhật ký hệ thống. Hàm cung cấp cho cả nhóm:
//
//   const auditLogService = require('../services/auditLog.service');
//   const { AUDIT_ACTION } = auditLogService;
//   await auditLogService.log(req.user.maND, AUDIT_ACTION.SUA, 'DatPhong', maDP,
//     { maTTDP: 'CHO_XAC_NHAN' }, { maTTDP: 'DA_XAC_NHAN' },
//     { t, ip: req.ip, maCN: CN.DAT_PHONG });
//
// - truoc / sau: object nhỏ chỉ gồm các trường thay đổi (đừng ghi mật khẩu, token).
// - Tham số thứ 7 (tùy chọn): { t, ip, maCN }. Có `t` thì ghi trong cùng transaction: nghiệp vụ
//   rollback thì nhật ký cũng rollback. Không có `t` thì lỗi ghi nhật ký chỉ in ra console,
//   không làm hỏng thao tác chính.

const NhatKyHeThong = require('../models/NhatKyHeThong');
const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');

const AUDIT_ACTION = Object.freeze({
  DANG_NHAP: 'DANG_NHAP',
  DANG_KY: 'DANG_KY',
  THEM: 'THEM',
  SUA: 'SUA',
  XOA: 'XOA',
  DUYET: 'DUYET',
  TU_CHOI: 'TU_CHOI',
  KHOA: 'KHOA',
  MO_KHOA: 'MO_KHOA',
  DOI_MAT_KHAU: 'DOI_MAT_KHAU',
});

const SENSITIVE_KEYS = ['matKhau', 'maDatLai', 'token', 'resetToken'];

function stripSensitive(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const copy = { ...obj };
  SENSITIVE_KEYS.forEach((k) => {
    if (k in copy) copy[k] = '***';
  });
  return copy;
}

const MA_BAN_GHI_MAX = 255; // độ dài cột NhatKyHeThong.MaBanGhi

/** Mã bản ghi về chuỗi, cắt bớt nếu quá dài (vd danh sách nhiều mã giao dịch) để không làm hỏng transaction. */
function normalizeRecordId(maBanGhi) {
  if (maBanGhi === null || maBanGhi === undefined) return null;
  const text = String(maBanGhi);
  return text.length > MA_BAN_GHI_MAX ? `${text.slice(0, MA_BAN_GHI_MAX - 1)}…` : text;
}

async function log(maND, hanhDong, bang, maBanGhi, truoc = null, sau = null, options = {}) {
  const { t = null, ip = null, maCN = null } = options;
  const entry = {
    maND,
    maCN,
    hanhDong,
    bang,
    maBanGhi: normalizeRecordId(maBanGhi),
    giaTriTruoc: stripSensitive(truoc),
    giaTriSau: stripSensitive(sau),
    diaChiIP: ip,
  };

  if (t) return NhatKyHeThong.create(entry, t);

  try {
    return await NhatKyHeThong.create(entry);
  } catch (err) {
    console.error('[auditLog] Không ghi được nhật ký:', err.message, entry);
    return null;
  }
}

async function list(filters) {
  return NhatKyHeThong.list(filters);
}

async function detail(maNK) {
  const row = await NhatKyHeThong.findById(maNK);
  if (!row) throw new AppError(ERR.AUDIT_LOG_NOT_FOUND);
  return row;
}

function csvCell(value) {
  if (value === null || value === undefined) return '';
  const text = value instanceof Date ? formatDateTime(value) : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function formatDateTime(d) {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Xuất CSV (UTF-8 có BOM để Excel đọc đúng tiếng Việt). */
async function exportCsv(filters) {
  const { rows } = await NhatKyHeThong.list({ ...filters, limit: 10000, offset: 0 });
  const header = ['Thời gian', 'Người dùng', 'Vai trò', 'Chức năng', 'Hành động', 'Bảng', 'Bản ghi', 'Địa chỉ IP'];
  const lines = rows.map((r) =>
    [r.thoiGian, r.hoTen, r.tenVT, r.tenCN, r.hanhDong, r.bang, r.maBanGhi, r.diaChiIP].map(csvCell).join(','),
  );
  return `\uFEFF${[header.join(','), ...lines].join('\r\n')}`;
}

/** Lấy maND và IP từ request – tiện truyền vào log(). */
function fromReq(req) {
  return { maND: req.user ? req.user.maND : null, ip: req.ip };
}

module.exports = { log, list, detail, exportCsv, fromReq, AUDIT_ACTION };
