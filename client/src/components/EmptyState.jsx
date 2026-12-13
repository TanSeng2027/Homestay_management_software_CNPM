// Người phụ trách: Nguyễn Đức Trọng
// Trạng thái rỗng: biểu tượng + tiêu đề + mô tả + nút gợi ý.
//   <EmptyState title="Không tìm thấy homestay phù hợp" description="Thử nới rộng ngày hoặc mức giá"
//               action={<Button onClick={xoaLoc}>Xóa bộ lọc</Button>} />
import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title = 'Chưa có dữ liệu', description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon" aria-hidden="true">
        <Icon size={26} />
      </div>
      <p className="empty-state__title">{title}</p>
      {description && <p>{description}</p>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  );
}
