// Người phụ trách: Nguyễn Đức Trọng
// Ảnh đại diện có menu thả xuống (Hồ sơ, Đơn của tôi, Đăng xuất). Dùng chung cho 2 khung trang.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut } from 'lucide-react';
import useAuth from '../hooks/useAuth';

const initialOf = (name = '') => (name.trim().split(/\s+/).pop() || '?').charAt(0).toUpperCase();

export default function UserMenu({ items = [], showRole = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const name = user?.hoTen || user?.email || 'Tài khoản';
  const onLogout = () => {
    setOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <div className="user-menu" ref={ref}>
      <button type="button" className="user-menu__trigger" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu">
        <span className="avatar avatar-sm">{initialOf(name)}</span>
        <span className="sl-user">
          <span className="sl-user__name">{name}</span>
          {showRole && user?.tenVT && <span className="sl-user__role">– {user.tenVT}</span>}
        </span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="user-menu__panel" role="menu">
          <div className="user-menu__head">
            <strong>{name}</strong>
            <p className="text-muted">{user?.email}</p>
          </div>
          {items.map((it) => (
            <Link key={it.path} to={it.path} className="user-menu__item" role="menuitem" onClick={() => setOpen(false)}>
              {it.label}
            </Link>
          ))}
          <button type="button" className="user-menu__item danger" role="menuitem" onClick={onLogout}>
            <LogOut size={16} /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
