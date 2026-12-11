// Người phụ trách: Lữ Chiến Tấn Sang
// Joi schema cho module role (MH05 ma trận phân quyền).

const Joi = require('joi');

const idParam = Joi.object({
  id: Joi.string().trim().max(5).required().label('Mã vai trò'),
});

const flag = Joi.boolean().default(false);

const updatePermissions = Joi.object({
  quyen: Joi.array()
    .items(
      Joi.object({
        maCN: Joi.string().trim().pattern(/^CN\d{2}$/).required().label('Mã chức năng'),
        xem: flag,
        them: flag,
        sua: flag,
        xoa: flag,
        duyet: flag,
        xuat: flag,
      }),
    )
    .unique('maCN')
    .required()
    .label('Danh sách quyền'),
});

module.exports = { idParam, updatePermissions };
