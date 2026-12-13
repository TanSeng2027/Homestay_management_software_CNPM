const Joi = require('joi');

const period = Joi.object({
  ky: Joi.string().valid('NGAY', 'THANG', 'NAM').default('THANG').label('Kỳ'),
  giaTri: Joi.string().pattern(/^\d{4}(-\d{2}(-\d{2})?)?$/).required().label('Giá trị kỳ'),
});
const dashboardQuery = Joi.object({
  ky: Joi.string().valid('NGAY', 'THANG', 'NAM').default('THANG'),
  giaTri: Joi.string().pattern(/^\d{4}(-\d{2}(-\d{2})?)?$/),
});
const occupancyQuery = Joi.object({ thang: Joi.string().pattern(/^\d{4}-\d{2}$/).required().label('Tháng') });
const saveTax = Joi.object({ ky: Joi.string().valid('THANG', 'NAM').required(), giaTri: Joi.string().pattern(/^\d{4}(-\d{2})?$/).required() });

module.exports = { period, dashboardQuery, occupancyQuery, saveTax };
