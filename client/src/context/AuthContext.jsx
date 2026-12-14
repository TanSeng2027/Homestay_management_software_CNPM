// Người phụ trách: Lữ Chiến Tấn Sang
// Lưu người đăng nhập, vai trò và danh sách quyền cho toàn app. Dùng qua hook useAuth():
//   const { user, isAuthenticated, can, hasRole, login, logout } = useAuth();
//   can(CN.DAT_PHONG, ACTION.DUYET) -> true/false
//   hasRole(ROLE.LE_TAN, ROLE.QUAN_TRI) -> true/false

import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { AUTH_EXPIRED_EVENT, clearToken, getToken, setToken } from '../services/api';
import authApi from '../services/authApi';
import userApi from '../services/userApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [permissions, setPermissions] = useState([]); // [{ maCN, xem, them, sua, xoa, duyet, xuat }]
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const applySession = useCallback((session) => {
    setUser(session ? session.user : null);
    setPermissions(session && session.quyen ? session.quyen : []);
  }, []);

  /** Đọc lại phiên từ server (GET /me). Gọi khi mở app hoặc sau khi sửa hồ sơ. */
  const refresh = useCallback(async () => {
    if (!getToken()) {
      applySession(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await userApi.getMe();
      applySession(res.data);
      return res.data;
    } catch (_) {
      clearToken();
      applySession(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [applySession]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // api.js phát sự kiện khi nhận 401 lúc đang đăng nhập -> hiện hộp thoại "Phiên đăng nhập hết hạn"
  useEffect(() => {
    const onExpired = () => {
      setSessionExpired(true);
      applySession(null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [applySession]);

  const login = useCallback(
    async (email, matKhau) => {
      const res = await authApi.login({ email, matKhau });
      setToken(res.data.token);
      applySession(res.data);
      setSessionExpired(false);
      return res.data;
    },
    [applySession],
  );

  const logout = useCallback(() => {
    clearToken();
    applySession(null);
  }, [applySession]);

  /** Cập nhật thông tin hiển thị (họ tên, SĐT) sau khi sửa hồ sơ mà không cần gọi lại API. */
  const updateUser = useCallback((patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const can = useCallback(
    (maCN, hanhDong = 'xem') => permissions.some((q) => q.maCN === maCN && Boolean(q[hanhDong])),
    [permissions],
  );

  const hasRole = useCallback((...roles) => Boolean(user && roles.includes(user.maVT)), [user]);

  const value = useMemo(
    () => ({
      user,
      permissions,
      loading,
      isAuthenticated: Boolean(user),
      isStaff: Boolean(user && user.laNhanVien),
      sessionExpired,
      dismissSessionExpired: () => setSessionExpired(false),
      login,
      logout,
      refresh,
      updateUser,
      can,
      hasRole,
    }),
    [user, permissions, loading, sessionExpired, login, logout, refresh, updateUser, can, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthContext;
