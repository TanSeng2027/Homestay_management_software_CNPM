// Người phụ trách: Nguyễn Đức Trọng
/** aria-describedby cho ô nhập: đọc kèm dòng lỗi/gợi ý khi dùng trình đọc màn hình. */
export default function describedBy(id, hint, error) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
