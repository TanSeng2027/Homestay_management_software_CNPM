// UC11 – Quản lý thông tin homestay (Chủ Homestay / Quản lý).
// Trạng thái kiểm duyệt do module moderation (Sang) đổi; module này chỉ gửi duyệt.
const { Homestay, LoaiPhong, Phong } = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const { HOMESTAY_STATUS } = require('../constants/status');

const OWNER_ROLE = 'CHU_HOMESTAY';

function toRow(data) {
  const map = {
    tenHomestay: 'TenHomestay',
    diaChi: 'DiaChi',
    khuVuc: 'KhuVuc',
    moTa: 'MoTa',
    gioNhanPhong: 'GioNhanPhong',
    gioTraPhong: 'GioTraPhong',
    hotline: 'Hotline',
    tienNghi: 'TienNghi',
    hinhAnh: 'HinhAnh',
  };
  const row = {};
  Object.entries(map).forEach(([key, column]) => {
    if (data[key] !== undefined) row[column] = data[key];
  });
  if (row.HinhAnh) row.HinhAnh = normalizeImages(row.HinhAnh);
  return row;
}

// Luôn có đúng một ảnh bìa nếu có ảnh
function normalizeImages(images) {
  const list = images.map((img) => ({ duongDan: img.duongDan, laAnhBia: Boolean(img.laAnhBia) }));
  if (list.length && !list.some((img) => img.laAnhBia)) list[0].laAnhBia = true;
  let coverSeen = false;
  return list.map((img) => {
    if (img.laAnhBia && coverSeen) return { ...img, laAnhBia: false };
    if (img.laAnhBia) coverSeen = true;
    return img;
  });
}

async function findOrFail(id) {
  const homestay = await Homestay.findByPk(id);
  if (!homestay) throw new AppError('HOMESTAY_NOT_FOUND', 'Không tìm thấy homestay', 404);
  return homestay;
}

function assertCanManage(homestay, user) {
  if (user.vaiTro === OWNER_ROLE && homestay.MaChuSoHuu !== user.maND) {
    throw new AppError('FORBIDDEN', 'Bạn không quản lý homestay này', 403);
  }
}

/** Chủ homestay thấy homestay của mình; Quản lý thấy tất cả. */
async function listForManager(user) {
  const where = user.vaiTro === OWNER_ROLE ? { MaChuSoHuu: user.maND } : {};
  return Homestay.findAll({ where, order: [['MaHomestay', 'ASC']] });
}

async function getForManage(id, user) {
  const homestay = await Homestay.findByPk(id, {
    include: [
      { model: LoaiPhong, as: 'loaiPhongs' },
      { model: Phong, as: 'phongs', attributes: ['MaPhong', 'SoPhong', 'MaLoaiPhong', 'GiaPhong', 'MaTT'] },
    ],
  });
  if (!homestay) throw new AppError('HOMESTAY_NOT_FOUND', 'Không tìm thấy homestay', 404);
  assertCanManage(homestay, user);
  return homestay;
}

async function create(data, user) {
  const homestay = await Homestay.create({
    ...toRow(data),
    MaChuSoHuu: user.maND,
    TrangThaiDuyet: HOMESTAY_STATUS.NHAP,
  });
  await auditLogService.log(user.maND, 'THEM', 'Homestay', homestay.MaHomestay, null, homestay.toJSON());
  return homestay;
}

async function update(id, data, user) {
  const homestay = await findOrFail(id);
  assertCanManage(homestay, user);
  const before = homestay.toJSON();
  await homestay.update(toRow(data));
  await auditLogService.log(user.maND, 'SUA', 'Homestay', homestay.MaHomestay, before, homestay.toJSON());
  return homestay;
}

async function addImages(id, paths, user) {
  if (!paths.length) throw new AppError('NO_IMAGE', 'Chưa chọn ảnh hợp lệ (JPG, PNG, WEBP, tối đa 5 MB)', 400);
  const homestay = await findOrFail(id);
  assertCanManage(homestay, user);
  const images = [...(homestay.HinhAnh || []), ...paths.map((duongDan) => ({ duongDan, laAnhBia: false }))];
  await homestay.update({ HinhAnh: normalizeImages(images) });
  return homestay;
}

/** Gửi kiểm duyệt: chỉ từ Nháp hoặc Bị từ chối, phải đủ thông tin tối thiểu. */
async function submit(id, user) {
  const homestay = await findOrFail(id);
  assertCanManage(homestay, user);

  const allowed = [HOMESTAY_STATUS.NHAP, HOMESTAY_STATUS.TU_CHOI];
  if (!allowed.includes(homestay.TrangThaiDuyet)) {
    throw new AppError('HOMESTAY_INVALID_STATUS', 'Homestay đang chờ duyệt hoặc đã được duyệt', 409);
  }
  const missing = [];
  if (!homestay.TenHomestay) missing.push('tên');
  if (!homestay.DiaChi) missing.push('địa chỉ');
  if (!homestay.MoTa) missing.push('mô tả');
  if (!(homestay.HinhAnh || []).length) missing.push('ít nhất 1 ảnh');
  if (missing.length) {
    throw new AppError('HOMESTAY_INCOMPLETE', `Cần bổ sung ${missing.join(', ')} trước khi gửi duyệt`, 422);
  }

  const before = homestay.toJSON();
  await homestay.update({
    TrangThaiDuyet: HOMESTAY_STATUS.CHO_DUYET,
    NgayGuiDuyet: new Date(),
    LyDoTuChoi: null,
  });
  await auditLogService.log(user.maND, 'SUA', 'Homestay', homestay.MaHomestay, before, homestay.toJSON());
  return homestay;
}

module.exports = { listForManager, getForManage, create, update, addImages, submit, normalizeImages };
