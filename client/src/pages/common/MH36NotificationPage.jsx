// Người phụ trách: Nguyễn Đức Trọng
// Trang MH36 hiển thị, lọc và quản lý thông báo của khách hàng hoặc nhân viên.

import { useMemo, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { EmptyState, Tabs } from '../../components';
import { useNotifications } from '../../components/notifications/useNotifications';
import NotificationItem from '../../components/notifications/NotificationItem';
import {
  locThongBaoTheoTab,
  taoDanhSachTabThongBao,
  taoNhomThongBao,
} from '../../components/notifications/notificationHelpers';
import './MH36NotificationPage.css';

export default function MH36NotificationPage({ kieu = 'khach' }) {
  const [tabHienTai, setTabHienTai] = useState('tatCa');

  const {
    items,
    unreadCount,
    markRead,
    markAllRead,
  } = useNotifications(kieu);

  const danhSachTab = useMemo(
    () => taoDanhSachTabThongBao(items),
    [items]
  );

  const danhSachDaLoc = useMemo(
    () => locThongBaoTheoTab(items, tabHienTai),
    [items, tabHienTai]
  );

  const cacNhomThongBao = useMemo(
    () => taoNhomThongBao(danhSachDaLoc),
    [danhSachDaLoc]
  );

  return (
    <div className="noti-page">
      <header className="noti-page__header">
        <div className="noti-page__heading">
          <h1 className="noti-page__title">
            Thông báo
          </h1>

          <p className="noti-page__subtitle">
            Theo dõi các cập nhật liên quan đến đặt phòng, thanh toán và hoạt động của Góc Nhỏ.
          </p>
        </div>

        <button
          type="button"
          className="noti-page__mark-all"
          onClick={markAllRead}
          disabled={unreadCount === 0}
        >
          <CheckCheck size={17} aria-hidden="true" />
          <span>Đánh dấu tất cả đã đọc</span>
        </button>
      </header>

      <div className="noti-page__tabs">
        <Tabs
          items={danhSachTab}
          value={tabHienTai}
          onChange={setTabHienTai}
          variant="segmented"
        />
      </div>

      {danhSachDaLoc.length === 0 ? (
        <div className="noti-page__empty">
          <EmptyState
            icon={Bell}
            title="Không có thông báo nào"
            description="Hiện tại không có thông báo phù hợp với mục đang chọn."
          />
        </div>
      ) : (
        <div className="noti-page__groups">
          {cacNhomThongBao.map((nhom) => (
            <section
              className="noti-page__group"
              key={nhom.tieuDe}
              aria-label={nhom.tieuDe}
            >
              <div className="noti-page__group-heading">
                <h2 className="noti-page__group-title">
                  {nhom.tieuDe}
                </h2>

                <span className="noti-page__group-count">
                  {nhom.items.length}
                </span>
              </div>

              <ul className="noti-page__list">
                {nhom.items.map((thongBao) => (
                  <NotificationItem
                    key={thongBao.id}
                    thongBao={thongBao}
                    onMarkRead={markRead}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
