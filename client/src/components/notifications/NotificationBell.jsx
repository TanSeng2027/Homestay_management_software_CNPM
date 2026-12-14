// Người phụ trách: Nguyễn Đức Trọng
// Component chuông thông báo và dropdown dành cho khách hàng hoặc nhân viên.

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useNotifications } from './useNotifications';
import { sapXepThongBaoMoiNhat } from './notificationHelpers';
import NotificationItem from './NotificationItem';
import './NotificationBell.css';

export default function NotificationBell({ kieu = 'khach', viewAllPath = '/notifications' }) {
  const [moDropdown, setMoDropdown] = useState(false);
  const khungChuongRef = useRef(null);
  const dropdownId = useId();

  const {
    items,
    unreadCount,
    markRead,
    markAllRead,
  } = useNotifications(kieu);

  const thongBaoMoiNhat = useMemo(
    () => sapXepThongBaoMoiNhat(items).slice(0, 5),
    [items]
  );

  const nhanDropdown = () => {
    setMoDropdown((giaTriCu) => !giaTriCu);
  };

  const dongDropdown = () => {
    setMoDropdown(false);
  };

  useEffect(() => {
    if (!moDropdown) {
      return undefined;
    }

    const xuLyBamBenNgoai = (event) => {
      if (
        khungChuongRef.current &&
        !khungChuongRef.current.contains(event.target)
      ) {
        setMoDropdown(false);
      }
    };

    const xuLyPhim = (event) => {
      if (event.key === 'Escape') {
        setMoDropdown(false);
      }
    };

    document.addEventListener('pointerdown', xuLyBamBenNgoai);
    document.addEventListener('keydown', xuLyPhim);

    return () => {
      document.removeEventListener('pointerdown', xuLyBamBenNgoai);
      document.removeEventListener('keydown', xuLyPhim);
    };
  }, [moDropdown]);

  // Nhân viên: vai trò không có thông báo nào liên quan thì không hiện chuông.
  // Khách luôn có chuông (tài khoản mới chưa đặt phòng sẽ thấy "Bạn chưa có thông báo nào").
  if (kieu !== 'khach' && items.length === 0) {
    return null;
  }

  return (
    <div className="noti-bell" ref={khungChuongRef}>
      <button
        type="button"
        className="noti-bell__trigger"
        onClick={nhanDropdown}
        aria-label={
          unreadCount > 0
            ? `Thông báo, ${unreadCount} thông báo chưa đọc`
            : 'Thông báo'
        }
        aria-haspopup="dialog"
        aria-expanded={moDropdown}
        aria-controls={dropdownId}
        title="Thông báo"
      >
        <Bell size={21} strokeWidth={1.9} aria-hidden="true" />

        {unreadCount > 0 && (
          <span
            className="noti-bell__badge"
            aria-hidden="true"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {moDropdown && (
        <div
          id={dropdownId}
          className="noti-bell__dropdown"
          role="dialog"
          aria-label="Danh sách thông báo"
        >
          <div className="noti-bell__header">
            <h2 className="noti-bell__title">
              Thông báo
            </h2>

            <button
              type="button"
              className="noti-bell__mark-all"
              onClick={markAllRead}
              disabled={unreadCount === 0}
            >
              Đánh dấu tất cả đã đọc
            </button>
          </div>

          {thongBaoMoiNhat.length > 0 ? (
            <ul
              className="noti-bell__list"
              aria-label="Năm thông báo mới nhất"
            >
              {thongBaoMoiNhat.map((thongBao) => (
                <NotificationItem
                  key={thongBao.id}
                  thongBao={thongBao}
                  onMarkRead={markRead}
                  onClose={dongDropdown}
                />
              ))}
            </ul>
          ) : (
            <div className="noti-bell__empty">
              Bạn chưa có thông báo nào.
            </div>
          )}

          <div className="noti-bell__footer">
            <Link
              to={viewAllPath}
              className="noti-bell__view-all"
              onClick={dongDropdown}
            >
              Xem tất cả
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
