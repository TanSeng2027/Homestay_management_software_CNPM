// Người phụ trách: Lữ Chiến Tấn Sang
// Bắt lỗi khi vẽ trang để không bị màn hình trắng: hiện thông báo kèm nút tải lại.
// Lỗi tải code trang (thường gặp sau khi git pull trong lúc Vite đang chạy) thì tự tải lại trang một lần.
import { Component } from 'react';

const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|Failed to fetch|Outdated Optimize Dep|ChunkLoadError/i;
const RELOAD_KEY = 'gocnho_reload_at';

/** Tải lại trang, nhưng không quá 1 lần trong 10 giây để tránh vòng lặp tải lại. */
export function reloadOnce() {
  const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
  if (Date.now() - last < 10000) return false;
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  window.location.reload();
  return true;
}

// Vite báo lỗi tải trước module (code cũ sau khi đổi file) qua sự kiện này
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    if (reloadOnce()) event.preventDefault();
  });
}

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    if (CHUNK_ERROR.test(String(error?.message || error))) reloadOnce();
    console.error('Lỗi hiển thị trang:', error);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="page-error" role="alert" style={{ maxWidth: 560, margin: '80px auto', padding: 24, textAlign: 'center' }}>
        <h2 style={{ marginTop: 0 }}>Trang gặp lỗi khi hiển thị</h2>
        <p className="muted">Bấm tải lại trang. Nếu vẫn lỗi, chụp màn hình dòng bên dưới gửi nhóm phát triển.</p>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, textAlign: 'left', background: 'var(--color-gray-light, #F1F5F9)', padding: 12, borderRadius: 8 }}>
          {String(error?.message || error)}
        </pre>
        <div className="row" style={{ justifyContent: 'center', gap: 12, marginTop: 16 }}>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Tải lại trang</button>
          <button type="button" className="btn btn-secondary" onClick={() => { window.location.href = '/'; }}>Về trang chủ</button>
        </div>
      </div>
    );
  }
}
