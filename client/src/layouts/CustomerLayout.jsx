// Người phụ trách: Nguyễn Đức Trọng
// Khung trang khách hàng: header (logo, menu, chuông, đăng nhập/ảnh đại diện) + nội dung + footer 4 cột.
// AppRoutes bọc các trang khách trong <Route element={<CustomerLayout />}>; trang con hiện ở <Outlet />.
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import NotificationBell from '../components/notifications/NotificationBell';
import useAuth from '../hooks/useAuth';
import { CUSTOMER_ACCOUNT_MENU, CUSTOMER_MENU, getHomePath } from '../constants/menu';
import { ROLE } from '../constants/permissions';
import { SITE } from '../constants/site';
import Brand from './Brand';
import UserMenu from './UserMenu';
import './layout.css';

export default function CustomerLayout({ children }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  // Nhân viên, quản trị viên xem trang khách vẫn cần lối quay về khu làm việc của mình
  const isStaff = Boolean(user && user.maVT && user.maVT !== ROLE.KHACH_HANG);
  const accountMenu = isStaff
    ? [{ label: 'Trang quản lý', path: getHomePath(user.maVT) }, ...CUSTOMER_ACCOUNT_MENU.filter((it) => it.path === '/profile')]
    : CUSTOMER_ACCOUNT_MENU;

  return (
    <div className="cl">
      <header className="cl-header">
        <div className="cl-header__inner">
          <Brand />
          <nav className="cl-nav" aria-label="Menu chính">
            {CUSTOMER_MENU.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                // "/policy" và "/policy#lien-he" cùng trang: chỉ tô mục khớp cả phần #
                className={({ isActive }) => {
                  const [, hash] = item.path.split('#');
                  const on = isActive && (hash ? location.hash === `#${hash}` : !CUSTOMER_MENU.some((m) => m.path === `${item.path}${location.hash}` && location.hash));
                  return on ? 'active' : '';
                }}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="cl-actions">
            {/* Thông báo gắn với tài khoản khách: chưa đăng nhập hoặc là nhân viên (đang xem trang khách) thì không hiện chuông */}
            {isAuthenticated && !isStaff && <NotificationBell kieu="khach" />}
            {isAuthenticated ? (
              <UserMenu items={accountMenu} />
            ) : (
              <Link to="/login" state={{ from: location }} className="btn btn-primary">
                Đăng nhập
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="cl-main">{children ?? <Outlet />}</main>

      <footer className="cl-footer">
        <div className="cl-footer__inner">
          <div>
            <Brand />
            <p>{SITE.gioiThieu}</p>
          </div>
          <div>
            <h4>Liên kết nhanh</h4>
            <ul>
              {CUSTOMER_MENU.map((item) => (
                <li key={item.path}>
                  <Link to={item.path}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Chính sách</h4>
            <ul>
              <li><Link to="/policy#dat-huy">Đặt và hủy phòng</Link></li>
              <li><Link to="/policy#thanh-toan">Thanh toán</Link></li>
              <li><Link to="/policy#quy-dinh">Quy định lưu trú</Link></li>
              <li><Link to="/policy#hoi-dap">Câu hỏi thường gặp</Link></li>
            </ul>
          </div>
          <div>
            <h4>Liên hệ</h4>
            <ul className="cl-footer__contact">
              <li><Phone size={16} /> <a href={`tel:${SITE.hotline.replace(/\s/g, '')}`}>{SITE.hotline}</a></li>
              <li><Mail size={16} /> <a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
              <li><MapPin size={16} /> <span>{SITE.diaChi}</span></li>
            </ul>
          </div>
        </div>
        <div className="cl-footer__bottom">© {new Date().getFullYear()} Homestay Góc Nhỏ. Đồ án môn Nhập môn Công nghệ phần mềm.</div>
      </footer>
    </div>
  );
}
