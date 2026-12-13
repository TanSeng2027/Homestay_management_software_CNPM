// Người phụ trách: Nguyễn Đức Trọng
// Component hiển thị một dòng thông báo và xử lý thao tác mở thông báo.

import { useNavigate } from 'react-router-dom';
import { formatRelativeTime } from './formatRelativeTime';
import { layThongTinLoaiThongBao } from './notificationHelpers';
import './NotificationItem.css';

export default function NotificationItem({
  thongBao,
  onMarkRead,
  onClose,
}) {
  const navigate = useNavigate();

  const {
    id,
    loai,
    tieuDe,
    moTa,
    thoiGian,
    daDoc,
    link,
  } = thongBao;

  const { Icon, iconClass } = layThongTinLoaiThongBao(loai);

  const xuLyMoThongBao = () => {
    onMarkRead?.(id);
    onClose?.();

    if (link) {
      navigate(link);
    }
  };

  return (
    <li className={`noti-item ${daDoc ? '' : 'noti-item--unread'}`}>
      <button
        type="button"
        className="noti-item__button"
        onClick={xuLyMoThongBao}
        aria-label={`${tieuDe}. ${daDoc ? 'Đã đọc' : 'Chưa đọc'}`}
        title={tieuDe}
      >
        <span
          className={`noti-item__icon ${iconClass}`}
          aria-hidden="true"
        >
          <Icon size={19} strokeWidth={2} />
        </span>

        <span className="noti-item__content">
          <span className="noti-item__heading">
            <span className="noti-item__title">
              {tieuDe}
            </span>

            {!daDoc && (
              <span
                className="noti-item__unread-dot"
                aria-label="Chưa đọc"
                title="Chưa đọc"
              />
            )}
          </span>

          <span
            className="noti-item__description"
            title={moTa}
          >
            {moTa}
          </span>

          <span className="noti-item__time">
            {formatRelativeTime(thoiGian)}
          </span>
        </span>
      </button>
    </li>
  );
}
