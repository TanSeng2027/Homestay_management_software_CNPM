// Người phụ trách: Nguyễn Đức Trọng
// Câu báo lỗi tiếng Việt theo mã lỗi server trả về ({ error: { code, message } }).
// Server đã gửi kèm message tiếng Việt; bảng này dùng khi cần câu ngắn gọn hơn cho giao diện khách
// hoặc khi lỗi mạng / lỗi không có message.
//
//   import { errorMessage } from '../constants/errorMessages';
//   catch (err) { toast.error(errorMessage(err)); }

export const ERROR_MESSAGES = {
  // Chung
  NETWORK_ERROR: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại',
  INTERNAL_ERROR: 'Có lỗi xảy ra, vui lòng thử lại',
  VALIDATION_ERROR: 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại',
  UNAUTHORIZED: 'Vui lòng đăng nhập để tiếp tục',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này',
  NOT_FOUND: 'Không tìm thấy dữ liệu',

  // Trọng – tìm kiếm, đánh giá
  HOMESTAY_NOT_FOUND: 'Homestay không tồn tại hoặc chưa được duyệt',
  SEARCH_INVALID_DATES: 'Ngày trả phòng phải sau ngày nhận phòng',
  REVIEW_BOOKING_NOT_FOUND: 'Không tìm thấy đơn đặt phòng của bạn',
  REVIEW_NOT_ALLOWED: 'Chỉ đánh giá được đơn đã hoàn tất (đã trả phòng)',
  REVIEW_EXPIRED: 'Đã quá 14 ngày kể từ ngày trả phòng, không thể gửi đánh giá',
  REVIEW_ALREADY_EXISTS: 'Bạn đã gửi đánh giá cho đơn này rồi',
  REVIEW_INVALID_CRITERIA: 'Vui lòng chọn mức hài lòng cho đủ các tiêu chí',
};

/** Mã lỗi từ lỗi axios (api.js của Sang gắn sẵn error.apiError). */
export function errorCode(error) {
  return error?.apiError?.code || error?.response?.data?.error?.code || (error?.response ? 'INTERNAL_ERROR' : 'NETWORK_ERROR');
}

/** Câu lỗi để hiện cho người dùng: ưu tiên message server gửi, sau đó bảng trên, cuối cùng fallback. */
export function errorMessage(error, fallback = ERROR_MESSAGES.INTERNAL_ERROR) {
  const fromServer = error?.apiError?.message || error?.response?.data?.error?.message;
  if (fromServer && error?.response) return fromServer;
  return ERROR_MESSAGES[errorCode(error)] || fallback;
}

/** Câu lỗi theo mã (không có thì trả fallback). */
export function messageOf(code, fallback = ERROR_MESSAGES.INTERNAL_ERROR) {
  return ERROR_MESSAGES[code] || fallback;
}
