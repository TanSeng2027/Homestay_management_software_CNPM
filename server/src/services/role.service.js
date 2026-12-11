// Người phụ trách: Lữ Chiến Tấn Sang
// Vai trò và ma trận phân quyền (UC04, MH05). Middleware can() đọc quyền qua getPermissionMap().

const db = require('../config/db');
const VaiTro = require('../models/VaiTro');
const ChucNang = require('../models/ChucNang');
const PhanQuyen = require('../models/PhanQuyen');
const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');
const { CN, ACTIONS, ROLE } = require('../constants/permissions');
const auditLogService = require('./auditLog.service');

// Cache quyền theo vai trò: Map<maVT, { [maCN]: { xem, them, ... } }>
const permissionCache = new Map();

function clearCache(maVT) {
  if (maVT) permissionCache.delete(maVT);
  else permissionCache.clear();
}

/** { CN01: { xem: true, them: false, ... }, ... } – dùng trong can() */
async function getPermissionMap(maVT) {
  if (permissionCache.has(maVT)) return permissionCache.get(maVT);
  const rows = await PhanQuyen.findByRole(maVT);
  const map = {};
  rows.forEach((r) => {
    map[r.maCN] = ACTIONS.reduce((acc, a) => ({ ...acc, [a]: r[a] }), {});
  });
  permissionCache.set(maVT, map);
  return map;
}

/** Danh sách quyền gọn để gửi về client: [{ maCN, xem, them, ... }] (chỉ các chức năng có ít nhất 1 quyền). */
async function getPermissionList(maVT) {
  const map = await getPermissionMap(maVT);
  return Object.entries(map).map(([maCN, q]) => ({ maCN, ...q }));
}

async function listRoles() {
  return VaiTro.findAll();
}

/** Ma trận cho MH05: chức năng nhóm theo 6 nhóm, mỗi dòng có cờ 6 hành động. */
async function getRolePermissions(maVT) {
  const vaiTro = await VaiTro.findById(maVT);
  if (!vaiTro) throw new AppError(ERR.ROLE_NOT_FOUND);

  const [chucNang, quyen] = await Promise.all([ChucNang.findAll(), PhanQuyen.findByRole(maVT)]);
  const quyenMap = new Map(quyen.map((q) => [q.maCN, q]));

  const nhom = [];
  const byName = new Map();
  chucNang.forEach((cn) => {
    if (!byName.has(cn.nhom)) {
      const g = { tenNhom: cn.nhom, chucNang: [] };
      byName.set(cn.nhom, g);
      nhom.push(g);
    }
    const q = quyenMap.get(cn.maCN) || {};
    byName.get(cn.nhom).chucNang.push({
      maCN: cn.maCN,
      tenCN: cn.tenCN,
      ...ACTIONS.reduce((acc, a) => ({ ...acc, [a]: Boolean(q[a]) }), {}),
    });
  });

  return { vaiTro, nhom };
}

/**
 * Lưu toàn bộ ma trận quyền của một vai trò.
 * @param {string} maVT
 * @param {Array<{maCN, xem, them, sua, xoa, duyet, xuat}>} quyen
 * @param {{maND, ip}} actor
 */
async function updateRolePermissions(maVT, quyen, actor) {
  const vaiTro = await VaiTro.findById(maVT);
  if (!vaiTro) throw new AppError(ERR.ROLE_NOT_FOUND);

  const all = await ChucNang.findAll();
  const validCodes = new Set(all.map((c) => c.maCN));
  const unknown = quyen.filter((q) => !validCodes.has(q.maCN)).map((q) => q.maCN);
  if (unknown.length) {
    throw new AppError(ERR.FUNCTION_NOT_FOUND, { details: { maCN: unknown } });
  }

  // Không cho Quản trị viên tự khóa mình khỏi màn phân quyền.
  if (maVT === ROLE.QUAN_TRI) {
    const pq = quyen.find((q) => q.maCN === CN.PHAN_QUYEN);
    if (!pq || !pq.xem || !pq.sua) throw new AppError(ERR.ROLE_ADMIN_LOCKOUT);
  }

  const before = await getPermissionList(maVT);

  await db.transaction(async (t) => {
    await PhanQuyen.replaceForRole(maVT, quyen, t);
    await auditLogService.log(
      actor.maND,
      auditLogService.AUDIT_ACTION.SUA,
      'PhanQuyen',
      maVT,
      { quyen: before },
      { quyen: quyen.filter((q) => ACTIONS.some((a) => q[a])) },
      { t, ip: actor.ip, maCN: CN.PHAN_QUYEN },
    );
  });

  clearCache(maVT);
  return getRolePermissions(maVT);
}

module.exports = {
  getPermissionMap,
  getPermissionList,
  listRoles,
  getRolePermissions,
  updateRolePermissions,
  clearCache,
};
