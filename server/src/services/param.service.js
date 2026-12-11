// Người phụ trách: Lữ Chiến Tấn Sang
// Tham số hệ thống. Hàm cung cấp cho cả nhóm:
//
//   const paramService = require('../services/param.service');
//   const tyLeCoc = await paramService.get('TS_DP01');      // 50 (number)
//   const gioNhan = await paramService.get('TS_PH01');      // '14:00' (string)
//
// Giá trị số trả về kiểu number, CHUOI trả về string. Tham số được cache trong bộ nhớ và
// tự làm mới khi Quản trị viên sửa qua API (PUT /params/:ma).

const ThamSo = require('../models/ThamSo');
const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');
const auditLogService = require('./auditLog.service');
const { CN } = require('../constants/permissions');

let cache = null;

function parseValue(row) {
  if (!row) return undefined;
  if (row.kieuDuLieu === 'SO_NGUYEN') return parseInt(row.giaTri, 10);
  if (row.kieuDuLieu === 'SO_THUC') return parseFloat(row.giaTri);
  return row.giaTri;
}

async function loadCache() {
  const rows = await ThamSo.findAll();
  cache = new Map(rows.map((r) => [r.maTS, r]));
  return cache;
}

function clearCache() {
  cache = null;
}

/**
 * Lấy giá trị một tham số.
 * @param {string} maTS  Ví dụ 'TS_DP01'
 * @param {*} [defaultValue] Trả về khi tham số chưa có trong CSDL; không truyền thì ném lỗi.
 */
async function get(maTS, defaultValue) {
  if (!cache) await loadCache();
  const row = cache.get(maTS);
  if (!row) {
    if (defaultValue !== undefined) return defaultValue;
    throw new AppError(ERR.PARAM_NOT_FOUND, { message: `Chưa cấu hình tham số ${maTS}` });
  }
  return parseValue(row);
}

/** Lấy nhiều tham số một lần: await getMany(['TS_TK02', 'TS_TK03']) -> { TS_TK02: 5, TS_TK03: 15 } */
async function getMany(maList) {
  const out = {};
  for (const ma of maList) {
    // eslint-disable-next-line no-await-in-loop
    out[ma] = await get(ma);
  }
  return out;
}

/** Danh sách cho MH30, nhóm theo thẻ. */
async function listGrouped() {
  const rows = await ThamSo.findAll();
  const groups = [];
  const byName = new Map();
  rows.forEach((r) => {
    if (!byName.has(r.nhom)) {
      const g = { nhom: r.nhom, thamSo: [] };
      byName.set(r.nhom, g);
      groups.push(g);
    }
    byName.get(r.nhom).thamSo.push(r);
  });
  return groups;
}

function validateValue(row, raw) {
  const text = String(raw).trim();
  if (text === '') {
    throw new AppError(ERR.PARAM_INVALID_VALUE, { message: 'Giá trị không được để trống' });
  }

  if (row.kieuDuLieu === 'CHUOI') {
    if (row.maTS.startsWith('TS_PH') && !/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) {
      throw new AppError(ERR.PARAM_INVALID_VALUE, { message: 'Giờ phải có dạng HH:mm, ví dụ 14:00' });
    }
    return text;
  }

  const num = Number(text.replace(',', '.'));
  if (!Number.isFinite(num) || (row.kieuDuLieu === 'SO_NGUYEN' && !Number.isInteger(num))) {
    throw new AppError(ERR.PARAM_INVALID_VALUE, {
      message: row.kieuDuLieu === 'SO_NGUYEN' ? 'Giá trị phải là số nguyên' : 'Giá trị phải là số',
    });
  }
  if (row.giaTriMin !== null && num < row.giaTriMin) {
    throw new AppError(ERR.PARAM_INVALID_VALUE, {
      message: `Giá trị tối thiểu là ${row.giaTriMin}${row.donVi ? ` ${row.donVi}` : ''}`,
    });
  }
  if (row.giaTriMax !== null && num > row.giaTriMax) {
    throw new AppError(ERR.PARAM_INVALID_VALUE, {
      message: `Giá trị tối đa là ${row.giaTriMax}${row.donVi ? ` ${row.donVi}` : ''}`,
    });
  }
  return String(num);
}

async function update(maTS, { giaTri, ghiChu }, actor) {
  const row = await ThamSo.findById(maTS);
  if (!row) throw new AppError(ERR.PARAM_NOT_FOUND);

  const newValue = validateValue(row, giaTri);
  await ThamSo.update(maTS, { giaTri: newValue, ghiChu, nguoiCapNhat: actor.maND });
  clearCache();

  await auditLogService.log(
    actor.maND,
    auditLogService.AUDIT_ACTION.SUA,
    'ThamSo',
    maTS,
    { giaTri: row.giaTri, ghiChu: row.ghiChu },
    { giaTri: newValue, ghiChu: ghiChu !== undefined ? ghiChu : row.ghiChu },
    { ip: actor.ip, maCN: CN.THAM_SO },
  );

  return ThamSo.findById(maTS);
}

module.exports = { get, getMany, listGrouped, update, clearCache };
