// Người phụ trách: Nguyễn Đức Trọng
// Khung trang nhân viên / quản lý: thanh bên trái 248 px (6 nhóm menu, chỉ hiện mục có quyền xem)
// + thanh trên (tìm nhanh, chuông, "Tên – Vai trò") + nội dung. Trang con hiện ở <Outlet />.
// Menu lấy từ constants/menu.js (Sang): thêm màn hình mới thì thêm dòng ở đó, không sửa file này.
import { useMemo } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Bell } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { buildStaffMenu, CUSTOMER_ACCOUNT_MENU, getHomePath } from '../constants/menu';
import SearchInput from '../components/SearchInput';
import Brand from './Brand';
import UserMenu from './UserMenu';
import menuIcon from './menuIcons';
import './layout.css';

export default function StaffLayout({ children, notificationCount = 0 }) {
  const { user, can } = useAuth();
  const groups = useMemo(() => buildStaffMenu(can, user), [can, user]);
  const accountMenu = CUSTOMER_ACCOUNT_MENU.filter((it) => it.path === '/profile');

  return (
    <div className="sl">
      <aside className="sl-sidebar">
        <div className="sl-sidebar__brand">
          <Brand to={getHomePath(user?.maVT)} />
        </div>
        <nav className="sl-nav" aria-label="Menu nhân viên">
          {groups.length === 0 && <p className="sl-empty">Tài khoản chưa được cấp quyền chức năng nào.</p>}
          {groups.map((group) => {
            const GroupIcon = menuIcon(group.icon);
            return (
              <div key={group.key || group.label}>
                <p className="sl-group__label">
                  <GroupIcon size={14} aria-hidden="true" />
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const Icon = menuIcon(item.icon);
                  return (
                    <NavLink key={item.path} to={item.path} className="sl-link">
                      <Icon size={18} aria-hidden="true" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </aside>

      <div className="sl-body">
        <header className="sl-topbar">
          <SearchInput placeholder="Tìm nhanh mã đơn, tên khách, số phòng…" aria-label="Tìm nhanh" />
          <div className="cl-actions">
            <button type="button" className="icon-btn" aria-label={`Thông báo${notificationCount ? ` (${notificationCount} chưa đọc)` : ''}`}>
              <Bell size={20} />
              {notificationCount > 0 && <span className="icon-btn__count">{notificationCount}</span>}
            </button>
            <UserMenu items={accountMenu} showRole />
          </div>
        </header>
        <main className="sl-main">{children ?? <Outlet />}</main>
      </div>
    </div>
  );
}
