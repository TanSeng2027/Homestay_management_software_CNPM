// Người phụ trách: Lữ Chiến Tấn Sang
// Controller module param: cấu hình tham số (MH30).

const paramService = require('../services/param.service');
const { asyncHandler } = require('../middlewares/errorHandler');

// Tham số client được đọc không cần đăng nhập (trang đăng ký, đặt phòng, chính sách).
const PUBLIC_PARAMS = ['TS_TK01', 'TS_DP01', 'TS_DP02', 'TS_DP03', 'TS_PH01', 'TS_PH02', 'TS_DG01', 'TS_DG03'];

const list = asyncHandler(async (req, res) => {
  res.json({ data: await paramService.listGrouped() });
});

const listPublic = asyncHandler(async (req, res) => {
  const values = {};
  for (const ma of PUBLIC_PARAMS) {
    // eslint-disable-next-line no-await-in-loop
    values[ma] = await paramService.get(ma, null);
  }
  res.json({ data: values });
});

const update = asyncHandler(async (req, res) => {
  const data = await paramService.update(req.params.id, req.body, { maND: req.user.maND, ip: req.ip });
  res.json({ data, message: 'Đã cập nhật tham số' });
});

module.exports = { list, listPublic, update };
