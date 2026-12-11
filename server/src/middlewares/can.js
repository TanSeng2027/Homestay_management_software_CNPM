// Người phụ trách: Lữ Chiến Tấn Sang
// Phân quyền theo chức năng: can(maCN, hanhDong). Đặt sau middleware `auth`.
//
//   const can = require('../middlewares/can');
//   const { CN, ACTION } = require('../constants/permissions');
//   router.get('/', auth, can(CN.DAT_PHONG, ACTION.XEM), controller.list);
//   router.post('/:id/confirm', auth, can(CN.DAT_PHONG, ACTION.DUYET), controller.confirm);
//
// Có thể truyền nhiều cặp, chỉ cần thỏa một: can.any([CN.BAO_CAO, 'xem'], [CN.GIAO_DICH, 'xem'])

const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');
const { ACTIONS } = require('../constants/permissions');
const roleService = require('../services/role.service');

function assertAction(hanhDong) {
  if (!ACTIONS.includes(hanhDong)) {
    throw new Error(`can(): hành động "${hanhDong}" không hợp lệ, dùng một trong ${ACTIONS.join(', ')}`);
  }
}

async function hasPermission(maVT, maCN, hanhDong) {
  const quyen = await roleService.getPermissionMap(maVT);
  return Boolean(quyen[maCN] && quyen[maCN][hanhDong]);
}

function can(maCN, hanhDong) {
  assertAction(hanhDong);
  return async (req, res, next) => {
    try {
      if (!req.user) throw new AppError(ERR.UNAUTHORIZED);
      const ok = await hasPermission(req.user.maVT, maCN, hanhDong);
      if (!ok) {
        throw new AppError(ERR.FORBIDDEN, {
          details: { maCN, hanhDong, vaiTro: req.user.tenVT },
        });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

can.any = (...pairs) => {
  pairs.forEach(([, hanhDong]) => assertAction(hanhDong));
  return async (req, res, next) => {
    try {
      if (!req.user) throw new AppError(ERR.UNAUTHORIZED);
      for (const [maCN, hanhDong] of pairs) {
        // eslint-disable-next-line no-await-in-loop
        if (await hasPermission(req.user.maVT, maCN, hanhDong)) return next();
      }
      throw new AppError(ERR.FORBIDDEN, { details: { vaiTro: req.user.tenVT } });
    } catch (err) {
      return next(err);
    }
  };
};

can.hasPermission = hasPermission;

module.exports = can;
