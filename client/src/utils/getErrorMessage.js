// Lấy câu báo lỗi tiếng Việt từ lỗi axios. Server trả { error: { code, message } }.
export default function getErrorMessage(error, fallback = 'Có lỗi xảy ra, vui lòng thử lại') {
  const body = error?.response?.data;
  if (body?.error?.message) return body.error.message;
  if (body?.message) return body.message;
  if (error?.request && !error?.response) return 'Không kết nối được máy chủ';
  return fallback;
}

export function getErrorCode(error) {
  return error?.response?.data?.error?.code;
}
