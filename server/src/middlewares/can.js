// Người phụ trách: Lữ Chiến Tấn Sang
// Phân quyền theo chức năng: can(maCN, hanhDong). Đặt sau middleware `auth`.
//
//   const can = require('../middlewares/can');
//   const { CN, ACTION } = require('../constants/permissions');
//   router.get('/', auth, can(CN.DAT_PHONG, ACTION.XEM), controller.list);
//   router.post('/:id/confirm', auth, can(CN.DAT_PHONG, ACTION.DUYET), controller.confirm);
//
// Có thể truyền nhiều cặp, chỉ cần thỏa một: can.any([CN.BAO_CAO, 'xem'], [CN.GIAO_DICH, 'xem'])
// Hành động viết hoa ('XEM', 'DUYET') cũng được, tự đổi về chữ thường.

const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');
const { ACTIONS } = require('../constants/permissions');
const roleService = require('../services/role.service');

function normalizeAction(hanhDong) {
  const value = typeof hanhDong === 'string' ? hanhDong.toLowerCase() : hanhDong;
  if (!ACTIONS.includes(value)) {
    throw new Error(`can(): hành động "${hanhDong}" không hợp lệ, dùng một trong ${ACTIONS.join(', ')}`);
  }
  return value;
}

function assertFeature(maCN) {
  if (typeof maCN !== 'string' || !maCN) {
    throw new Error('can(): thiếu mã chức năng – kiểm tra tên trong constants/permissions.js');
  }
}

async function hasPermission(maVT, maCN, hanhDong) {
  const quyen = await roleService.getPermissionMap(maVT);
  const key = typeof hanhDong === 'string' ? hanhDong.toLowerCase() : hanhDong;
  return Boolean(quyen[maCN] && quyen[maCN][key]);
}

function can(maCN, action) {
  assertFeature(maCN);
  const hanhDong = normalizeAction(action);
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

can.any = (...input) => {
  const pairs = input.map(([maCN, hanhDong]) => {
    assertFeature(maCN);
    return [maCN, normalizeAction(hanhDong)];
  });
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
