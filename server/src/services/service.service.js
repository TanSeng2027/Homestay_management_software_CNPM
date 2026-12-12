// Danh mục dịch vụ và bảng giá (MH40). Ghi nhận sử dụng dịch vụ nằm ở stay.service.
const { Op, fn, col } = require('sequelize');
const { DichVu, SuDungDichVu } = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const { today } = require('../utils/date');

const FIELD_MAP = {
  tenDV: 'TenDV',
  nhomDV: 'NhomDV',
  donViTinh: 'DonViTinh',
  donGia: 'DonGia',
  maHangMuc: 'MaHangMuc',
  moTa: 'MoTa',
  hinhAnh: 'HinhAnh',
  dangCungCap: 'DangCungCap',
};

function toRow(data) {
  const row = {};
  Object.entries(FIELD_MAP).forEach(([key, column]) => {
    if (data[key] !== undefined) row[column] = data[key];
  });
  return row;
}

/** Ngày đầu tháng hiện tại và đầu tháng sau theo giờ Việt Nam. */
function currentMonthRange() {
  const [y, m] = today().split('-').map(Number);
  const start = new Date(`${y}-${String(m).padStart(2, '0')}-01T00:00:00+07:00`);
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  return { start, end: new Date(`${next}T00:00:00+07:00`) };
}

async function listServices({ nhomDV, dangCungCap, q } = {}) {
  const where = {};
  if (nhomDV) where.NhomDV = nhomDV;
  if (dangCungCap !== undefined && dangCungCap !== '') where.DangCungCap = String(dangCungCap) === 'true';
  if (q) where.TenDV = { [Op.like]: `%${q}%` };

  const services = await DichVu.findAll({ where, order: [['NhomDV', 'ASC'], ['TenDV', 'ASC']] });
  if (!services.length) return [];

  const { start, end } = currentMonthRange();
  const usage = await SuDungDichVu.findAll({
    attributes: ['MaDV', [fn('COUNT', col('MaSD')), 'soLan']],
    where: {
      MaDV: { [Op.in]: services.map((s) => s.MaDV) },
      DaHuy: false,
      ThoiGian: { [Op.gte]: start, [Op.lt]: end },
    },
    group: ['MaDV'],
    raw: true,
  });
  const countById = Object.fromEntries(usage.map((u) => [u.MaDV, Number(u.soLan)]));
  return services.map((s) => ({ ...s.toJSON(), soLanDungThangNay: countById[s.MaDV] || 0 }));
}

async function getService(id, t = null) {
  const service = await DichVu.findByPk(id, { transaction: t });
  if (!service) throw new AppError('SERVICE_NOT_FOUND', 'Không tìm thấy dịch vụ', 404);
  return service;
}

async function createService(data, user) {
  const service = await DichVu.create(toRow({ dangCungCap: true, ...data }));
  await auditLogService.log(user.maND, 'THEM', 'DichVu', service.MaDV, null, service.toJSON());
  return service;
}

/** Đổi giá chỉ áp dụng cho lần ghi sau; dòng đã ghi giữ đơn giá cũ (SuDungDichVu.DonGia). */
async function updateService(id, data, user) {
  const service = await getService(id);
  const before = service.toJSON();
  await service.update(toRow(data));
  await auditLogService.log(user.maND, 'SUA', 'DichVu', service.MaDV, before, service.toJSON());
  return service;
}

module.exports = { listServices, getService, createService, updateService };
