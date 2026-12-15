// Người phụ trách: Lữ Chiến Tấn Sang
// Bảng mã lỗi nghiệp vụ dùng chung. Mỗi mã có HTTP status và câu báo mặc định tiếng Việt.
// Client hiển thị câu lỗi theo `error.code` (xem client/src/constants/errorMessages.js của Trọng).
//
// Mỗi người THÊM mã lỗi của module mình vào khu vực tương ứng, không sửa mã của người khác.
// Quy ước tên: <NHOM>_<MO_TA>, viết hoa, không dấu.

const ERROR_CODES = {
  // ===== Chung =====
  VALIDATION_ERROR: { status: 400, message: 'Dữ liệu không hợp lệ' },
  NOT_FOUND: { status: 404, message: 'Không tìm thấy dữ liệu' },
  ROUTE_NOT_FOUND: { status: 404, message: 'Không tìm thấy đường dẫn API' },
  DUPLICATE_ENTRY: { status: 409, message: 'Dữ liệu đã tồn tại' },
  CONFLICT: { status: 409, message: 'Dữ liệu đã bị thay đổi, vui lòng tải lại' },
  INTERNAL_ERROR: { status: 500, message: 'Lỗi máy chủ, vui lòng thử lại sau' },

  // ===== Xác thực & phân quyền (Sang) =====
  UNAUTHORIZED: { status: 401, message: 'Vui lòng đăng nhập để tiếp tục' },
  TOKEN_EXPIRED: { status: 401, message: 'Phiên đăng nhập đã hết hạn' },
  TOKEN_INVALID: { status: 401, message: 'Phiên đăng nhập không hợp lệ' },
  FORBIDDEN: { status: 403, message: 'Bạn không có quyền truy cập chức năng này' },
  AUTH_INVALID_CREDENTIALS: { status: 401, message: 'Email hoặc mật khẩu không đúng' },
  AUTH_ACCOUNT_TEMP_LOCKED: { status: 423, message: 'Tài khoản tạm khóa do nhập sai mật khẩu nhiều lần' },
  AUTH_ACCOUNT_LOCKED: { status: 403, message: 'Tài khoản đã bị khóa, liên hệ Quản trị viên' },
  AUTH_STAFF_INACTIVE: { status: 403, message: 'Nhân viên đã nghỉ việc nên tài khoản không dùng được, liên hệ Quản trị viên' },
  AUTH_EMAIL_EXISTS: { status: 409, message: 'Email này đã được đăng ký' },
  AUTH_PHONE_EXISTS: { status: 409, message: 'Số điện thoại này đã được đăng ký' },
  AUTH_EMAIL_NOT_FOUND: { status: 404, message: 'Email chưa đăng ký tài khoản' },
  AUTH_RESET_CODE_INVALID: { status: 400, message: 'Mã xác nhận không đúng hoặc đã hết hạn' },
  AUTH_RESET_TOO_SOON: { status: 429, message: 'Vui lòng chờ trước khi gửi lại mã' },
  AUTH_PASSWORD_TOO_SHORT: { status: 400, message: 'Mật khẩu quá ngắn' },
  AUTH_WRONG_CURRENT_PASSWORD: { status: 400, message: 'Mật khẩu hiện tại không đúng' },

  // ===== Tài khoản, vai trò, tham số, kiểm duyệt (Sang) =====
  USER_NOT_FOUND: { status: 404, message: 'Không tìm thấy tài khoản' },
  USER_CANNOT_LOCK_SELF: { status: 400, message: 'Không thể tự khóa tài khoản của mình' },
  USER_CANNOT_CHANGE_OWN_ROLE: { status: 400, message: 'Không thể tự đổi vai trò của mình' },
  USER_ADMIN_ROLE_LOCKED: { status: 403, message: 'Không tạo hay nâng tài khoản lên quản trị viên trên hệ thống; quản trị viên chỉ thêm trực tiếp trong cơ sở dữ liệu' },
  USER_ADMIN_PROTECTED: { status: 403, message: 'Không được sửa, khóa hay mở khóa tài khoản của quản trị viên khác' },
  ROLE_NOT_FOUND: { status: 404, message: 'Không tìm thấy vai trò' },
  ROLE_ADMIN_LOCKOUT: { status: 400, message: 'Quyền của Quản trị viên là mặc định, không sửa được' },
  FUNCTION_NOT_FOUND: { status: 400, message: 'Mã chức năng không tồn tại' },
  PARAM_NOT_FOUND: { status: 404, message: 'Không tìm thấy tham số' },
  PARAM_INVALID_VALUE: { status: 400, message: 'Giá trị tham số không hợp lệ' },
  AUDIT_LOG_NOT_FOUND: { status: 404, message: 'Không tìm thấy bản ghi nhật ký' },
  HOMESTAY_NOT_FOUND: { status: 404, message: 'Không tìm thấy homestay' },
  MODERATION_INVALID_STATE: { status: 409, message: 'Homestay không ở trạng thái chờ duyệt' },
  REVIEW_NOT_FOUND: { status: 404, message: 'Không tìm thấy đánh giá' },

  // ===== Trọng thêm mã lỗi search, review ở đây =====
  SEARCH_INVALID_DATES: { status: 400, message: 'Ngày trả phòng phải sau ngày nhận phòng' },
  REVIEW_BOOKING_NOT_FOUND: { status: 404, message: 'Không tìm thấy đơn đặt phòng của bạn' },
  REVIEW_NOT_ALLOWED: { status: 409, message: 'Chỉ đánh giá được đơn đã hoàn tất (đã trả phòng)' },
  REVIEW_EXPIRED: { status: 409, message: 'Đã quá hạn gửi đánh giá cho đơn này' },
  REVIEW_ALREADY_EXISTS: { status: 409, message: 'Bạn đã gửi đánh giá cho đơn này rồi' },
  REVIEW_INVALID_CRITERIA: { status: 400, message: 'Vui lòng chọn mức hài lòng cho đủ các tiêu chí' },

  // ===== Tài thêm mã lỗi homestay, room, booking, customer ở đây =====

  // ===== Nhân thêm mã lỗi stay, service, housekeeping, payment, invoice ở đây =====

  // ===== Nam thêm mã lỗi approval, transaction, report, staff, supply, handover ở đây =====
};

// ERR.AUTH_INVALID_CREDENTIALS === 'AUTH_INVALID_CREDENTIALS' – dùng để có gợi ý tên khi gõ code.
const ERR = Object.freeze(
  Object.fromEntries(Object.keys(ERROR_CODES).map((code) => [code, code])),
);

module.exports = { ERROR_CODES, ERR };
