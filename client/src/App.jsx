// Người phụ trách: Nguyễn Đức Trọng
// Gốc ứng dụng: AuthProvider (Sang) bọc toàn bộ định tuyến; <Toaster /> hiện thông báo nổi cho mọi trang.
import { AuthProvider } from './context/AuthContext';
import AppRoutes from './routes/AppRoutes';
import { Toaster } from './components/Toast';

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
      <Toaster />
    </AuthProvider>
  );
}
