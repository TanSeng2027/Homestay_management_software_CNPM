// Người phụ trách: Lữ Chiến Tấn Sang
// Kiểm tra dữ liệu vào bằng joi. Lỗi trả về 400 VALIDATION_ERROR kèm danh sách lỗi từng ô:
//   { "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [ { "field": "email", "message": "..." } ] } }
//
//   const validate = require('../middlewares/validate');
//   const schema = require('../validators/booking.schema');
//   router.post('/', auth, validate(schema.create), controller.create);              // req.body
//   router.get('/', auth, validate(schema.list, 'query'), controller.list);          // req.query
//   router.get('/:id', auth, validate(schema.idParam, 'params'), controller.detail); // req.params
//
// Giá trị sau khi validate (đã ép kiểu, cắt khoảng trắng, gán mặc định) được ghi đè vào req[source].
// Đặt nhãn tiếng Việt cho ô bằng .label('Họ và tên') để câu lỗi dễ đọc.

const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');

const MESSAGES_VI = {
  'any.required': '{{#label}} là bắt buộc',
  'any.only': '{{#label}} không hợp lệ',
  'any.invalid': '{{#label}} không hợp lệ',
  'string.base': '{{#label}} phải là chuỗi',
  'string.empty': '{{#label}} không được để trống',
  'string.min': '{{#label}} tối thiểu {{#limit}} ký tự',
  'string.max': '{{#label}} tối đa {{#limit}} ký tự',
  'string.email': '{{#label}} không đúng định dạng email',
  'string.pattern.base': '{{#label}} không đúng định dạng',
  'string.pattern.name': '{{#label}} không đúng định dạng',
  'number.base': '{{#label}} phải là số',
  'number.integer': '{{#label}} phải là số nguyên',
  'number.min': '{{#label}} phải lớn hơn hoặc bằng {{#limit}}',
  'number.max': '{{#label}} phải nhỏ hơn hoặc bằng {{#limit}}',
  'number.positive': '{{#label}} phải lớn hơn 0',
  'date.base': '{{#label}} không phải ngày hợp lệ',
  'date.greater': '{{#label}} phải sau {{#limit}}',
  'date.min': '{{#label}} không được trước {{#limit}}',
  'boolean.base': '{{#label}} phải là đúng/sai',
  'array.base': '{{#label}} phải là danh sách',
  'array.min': '{{#label}} cần ít nhất {{#limit}} phần tử',
  'object.unknown': 'Trường {{#label}} không được phép',
};

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
      messages: MESSAGES_VI,
      errors: { wrap: { label: false } },
    });

    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message,
      }));
      return next(new AppError(ERR.VALIDATION_ERROR, { details }));
    }

    // Express 4 cho phép gán lại req.query; giữ nguyên object để tương thích router.
    if (source === 'query') {
      Object.keys(req.query).forEach((k) => delete req.query[k]);
      Object.assign(req.query, value);
    } else {
      req[source] = value;
    }
    return next();
  };
}

validate.MESSAGES_VI = MESSAGES_VI;

module.exports = validate;
