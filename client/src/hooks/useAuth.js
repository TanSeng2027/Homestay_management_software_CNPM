// Người phụ trách: Lữ Chiến Tấn Sang
// Hook lấy thông tin đăng nhập: const { user, can, hasRole, login, logout } = useAuth();

import { useContext } from 'react';
import AuthContext from '../context/AuthContext';

export default function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth() phải dùng bên trong <AuthProvider>');
  }
  return ctx;
}
