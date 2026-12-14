// Người phụ trách: Nguyễn Đức Trọng
// Khung trang nhân viên / quản lý: thanh bên trái 264 px (6 nhóm menu thu gọn được, chỉ hiện mục có quyền xem)
// + thanh trên (tìm nhanh, chuông, "Tên – Vai trò") + nội dung. Trang con hiện ở <Outlet />.
// Menu lấy từ constants/menu.js (Sang): thêm màn hình mới thì thêm dòng ở đó, không sửa file này.
import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import NotificationBell from '../components/notifications/NotificationBell';
import useAuth from '../hooks/useAuth';
import { buildStaffMenu, CUSTOMER_ACCOUNT_MENU, getHomePath } from '../constants/menu';
import { ACTION, CN, ROLE } from '../constants/permissions';
import { PATHS } from '../constants/paths';
import SearchInput from '../components/SearchInput';
import Brand from './Brand';
import UserMenu from './UserMenu';
import menuIcon from './menuIcons';
import './layout.css';

export default function StaffLayout({ children }) {
  const { user, can } = useAuth();
  const groups = useMemo(() => buildStaffMenu(can, user), [can, user]);
  const accountMenu = CUSTOMER_ACCOUNT_MENU.filter((it) => it.path === '/profile');
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // Ô "Tìm nhanh" tìm đơn đặt phòng theo mã đơn, tên khách, SĐT, số phòng -> mở Danh sách đơn đã lọc.
  // Chỉ lễ tân (người làm thủ tục cho khách, có quyền xác nhận đơn) mới cần ô này;
  // quản trị viên chỉ xem đơn qua menu Danh sách đơn, nhân viên không xem đơn.
  const canSearchBookings = can(CN.DAT_PHONG, ACTION.DUYET);
  const [quickQ, setQuickQ] = useState('');
  const submitQuickSearch = (e) => {
    e.preventDefault();
    const q = quickQ.trim();
    navigate(q ? `${PATHS.BOOKING_LIST}?q=${encodeURIComponent(q)}` : PATHS.BOOKING_LIST);
  };

  // Thu gọn nhóm: menu ngắn (lễ tân, nhân viên) mở hết; menu dài (quản trị viên) chỉ mở nhóm
  // đang đứng và các nhóm người dùng tự mở (nhớ trong localStorage).
  const totalItems = groups.reduce((n, g) => n + g.items.length, 0);
  const collapsible = totalItems > 12;
  const activeKey = groups.find((g) => g.items.some((it) => pathname === it.path || pathname.startsWith(`${it.path}/`)))?.key;
  const [openKeys, setOpenKeys] = useState(() => readOpenGroups());
  useEffect(() => {
    if (activeKey && !openKeys.includes(activeKey)) setOpenKeys((keys) => [...keys, activeKey]);
  }, [activeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleGroup = (key) => {
    setOpenKeys((keys) => {
      const next = keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key];
      saveOpenGroups(next);
      return next;
    });
  };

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
            const isOpen = !collapsible || openKeys.includes(group.key);
            const label = (
              <>
                <GroupIcon size={14} aria-hidden="true" />
                <span className="sl-group__text" title={group.label}>{group.label}</span>
              </>
            );
            return (
              <div key={group.key || group.label} className={`sl-group${isOpen ? ' is-open' : ''}`}>
                {collapsible ? (
                  <button type="button" className="sl-group__label sl-group__toggle" aria-expanded={isOpen} onClick={() => toggleGroup(group.key)}>
                    {label}
                    <ChevronDown size={14} className="sl-group__chevron" aria-hidden="true" />
                  </button>
                ) : (
                  <p className="sl-group__label">{label}</p>
                )}
                {isOpen && group.items.map((item) => {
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
          {canSearchBookings ? (
            <form onSubmit={submitQuickSearch} role="search">
              <SearchInput
                placeholder="Tìm nhanh mã đơn, tên khách, SĐT… (Enter)"
                aria-label="Tìm nhanh đơn đặt phòng"
                value={quickQ}
                onChange={(e) => setQuickQ(e.target.value)}
              />
            </form>
          ) : (
            <span />
          )}
          <div className="cl-actions">
            {/* Thông báo mẫu là việc vận hành (đơn mới, phòng cần dọn…); quản trị viên không trực ca nên ẩn */}
            {user?.maVT !== ROLE.QUAN_TRI && <NotificationBell kieu="nhanVien" viewAllPath="/staff/notifications" />}
            <UserMenu items={accountMenu} showRole />
          </div>
        </header>
        <main className="sl-main">{children ?? <Outlet />}</main>
      </div>
    </div>
  );
}

const OPEN_GROUPS_KEY = 'gocnho:sidebar-open';

function readOpenGroups() {
  try {
    const v = JSON.parse(window.localStorage.getItem(OPEN_GROUPS_KEY) || '[]');
    return Array.isArray(v) ? v.filter((k) => typeof k === 'string') : [];
  } catch {
    return [];
  }
}

function saveOpenGroups(keys) {
  try {
    window.localStorage.setItem(OPEN_GROUPS_KEY, JSON.stringify(keys));
  } catch {
    // Trình duyệt chặn lưu trữ thì chỉ không nhớ trạng thái, menu vẫn dùng được.
  }
}
