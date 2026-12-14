// Người phụ trách: Lữ Chiến Tấn Sang
// MH29 – Quản lý đánh giá (UC26). Lọc số sao, trạng thái (Hiển thị / Đã ẩn / Bị báo cáo), homestay, khoảng ngày.
// Mỗi thẻ: khách, homestay, sao, 4 tiêu chí, ý kiến rút gọn 2 dòng; thao tác Ẩn / Hiện lại / Xóa (kèm lý do).

import { useCallback, useEffect, useState } from 'react';
import useAuth from '../../hooks/useAuth';
import moderationApi from '../../services/moderationApi';
import { getApiError } from '../../services/api';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/admin.css';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'HIEN_THI', label: 'Hiển thị' },
  { value: 'DA_AN', label: 'Đã ẩn' },
  { value: 'BI_BAO_CAO', label: 'Bị báo cáo' },
];

const MUC_DO_CLASS = { HAI_LONG: 'chip-green', BINH_THUONG: 'chip-yellow', KHONG_HAI_LONG: 'chip-red' };

function pad(n) {
  return String(n).padStart(2, '0');
}

function formatDate(value) {
  const d = new Date(value);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function Stars({ value }) {
  return (
    <span className="stars" aria-label={`${value} sao`}>
      {'★'.repeat(value)}
      <span className="stars__empty">{'★'.repeat(5 - value)}</span>
    </span>
  );
}

/** Hộp thoại nhập lý do cho Ẩn / Xóa */
function ReasonDialog({ mode, review, onClose, onConfirm }) {
  const [lyDo, setLyDo] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const isDelete = mode === 'delete';

  const submit = async () => {
    if (lyDo.trim().length < 3) {
      setError(isDelete ? 'Vui lòng nhập lý do vi phạm' : 'Vui lòng nhập lý do ẩn');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onConfirm(lyDo.trim());
    } catch (err) {
      setError(getApiError(err).message);
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="reason-title">
        <h2 id="reason-title" className="modal-title">
          {isDelete ? 'Xóa đánh giá?' : 'Ẩn đánh giá?'}
        </h2>
        <p>
          Đánh giá {review.soSao} sao của <strong>{review.tenKhach}</strong> cho {review.tenHomestay}.
          {isDelete ? ' Đánh giá sẽ không còn hiển thị và không thể khôi phục trên giao diện.' : ' Khách khác sẽ không thấy đánh giá này.'}
        </p>
        <div className="form-field">
          <label className="form-label" htmlFor="reason-input">
            {isDelete ? 'Lý do vi phạm' : 'Lý do ẩn'} <span className="required">*</span>
          </label>
          <input
            id="reason-input"
            className={`form-input${error ? ' is-invalid' : ''}`}
            value={lyDo}
            onChange={(e) => setLyDo(e.target.value)}
            placeholder="Ví dụ: Ngôn từ không phù hợp"
            autoFocus
          />
          {error && <p className="form-error">{error}</p>}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="button" className={`btn ${isDelete ? 'btn-danger' : 'btn-primary'}`} onClick={submit} disabled={saving}>
            {saving ? 'Đang xử lý…' : isDelete ? 'Xóa' : 'Ẩn'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ReviewCard({ review, canEdit, canDelete, onHide, onShow, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const long = review.yKien && review.yKien.length > 180;

  return (
    <article className={`card review-card${review.biBaoCao ? ' review-card--reported' : ''}`}>
      <header className="review-card__header">
        <div>
          <strong>{review.tenKhach}</strong> · {review.tenHomestay}
          <div className="text-muted">Đơn {review.maDP} · {formatDate(review.ngayGui)}</div>
        </div>
        <div className="review-card__badges">
          {review.biBaoCao && (
            <span className="badge badge-red">Bị báo cáo{review.lyDoBaoCao ? `: ${review.lyDoBaoCao}` : ''}</span>
          )}
          <span className={`badge ${review.trangThai === 'HIEN_THI' ? 'badge-green' : 'badge-gray'}`}>
            {review.trangThai === 'HIEN_THI' ? 'Hiển thị' : 'Đã ẩn'}
          </span>
        </div>
      </header>

      <Stars value={review.soSao} />

      {review.tieuChi.length > 0 && (
        <div className="chip-list">
          {review.tieuChi.map((c) => (
            <span key={c.maTieuChi} className={`chip chip-sm ${MUC_DO_CLASS[c.maMucDo] || ''}`}>
              {c.tenTieuChi}: {c.tenMucDo}
            </span>
          ))}
        </div>
      )}

      {review.yKien && (
        <p className={`review-card__text${expanded ? '' : ' line-clamp-2'}`}>{review.yKien}</p>
      )}
      {long && (
        <button type="button" className="btn btn-link" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Thu gọn' : 'Xem thêm'}
        </button>
      )}
      {review.lyDoXuLy && <p className="form-hint">Lý do xử lý: {review.lyDoXuLy}</p>}

      <footer className="review-card__actions">
        {canEdit && review.trangThai === 'HIEN_THI' && (
          <button type="button" className="btn btn-secondary" onClick={() => onHide(review)}>Ẩn</button>
        )}
        {canEdit && (review.trangThai === 'DA_AN' || review.biBaoCao) && (
          <button type="button" className="btn btn-secondary" onClick={() => onShow(review)}>Hiện lại</button>
        )}
        {canDelete && (
          <button type="button" className="btn btn-danger-outline" onClick={() => onDelete(review)}>Xóa</button>
        )}
      </footer>
    </article>
  );
}

export default function MH29ReviewModerationPage() {
  const { can } = useAuth();
  const canEdit = can(CN.QUAN_LY_DANH_GIA, ACTION.SUA);
  const canDelete = can(CN.QUAN_LY_DANH_GIA, ACTION.XOA);

  const emptyFilters = { soSao: '', trangThai: '', maHomestay: '', tuNgay: '', denNgay: '' };
  const [filters, setFilters] = useState(emptyFilters);
  const [query, setQuery] = useState({ ...emptyFilters, page: 1 });
  const [homestays, setHomestays] = useState([]);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [dialog, setDialog] = useState(null); // { mode: 'hide' | 'delete', review }

  useEffect(() => {
    // Danh sách homestay đã duyệt cho bộ lọc (chỉ cần khi có quyền xem kiểm duyệt)
    if (!can(CN.KIEM_DUYET_HOMESTAY, ACTION.XEM)) return;
    moderationApi
      .listHomestays({ trangThai: 'DA_DUYET', pageSize: 100 })
      .then((res) => setHomestays(res.data))
      .catch(() => {});
  }, [can]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { ...query, pageSize: PAGE_SIZE };
      if (!params.soSao) delete params.soSao;
      const res = await moderationApi.listReviews(params);
      setRows(res.data);
      setMeta(res.meta);
    } catch (err) {
      setMessage({ kind: 'error', text: getApiError(err).message });
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (name) => (e) => setFilters((f) => ({ ...f, [name]: e.target.value }));

  const afterAction = (text) => {
    setDialog(null);
    setMessage({ kind: 'success', text });
    load();
  };

  const showAgain = async (review) => {
    try {
      const res = await moderationApi.setReviewVisibility(review.maDG, { trangThai: 'HIEN_THI' });
      afterAction(res.message);
    } catch (err) {
      setMessage({ kind: 'error', text: getApiError(err).message });
    }
  };

  const confirmDialog = async (lyDo) => {
    const { mode, review } = dialog;
    const res = mode === 'delete'
      ? await moderationApi.deleteReview(review.maDG, lyDo)
      : await moderationApi.setReviewVisibility(review.maDG, { trangThai: 'DA_AN', lyDo });
    afterAction(res.message);
  };

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>Đánh giá & kiểm duyệt</span> / <span>Quản lý đánh giá</span>
      </nav>
      <div className="page-header">
        <h1 className="page-title">Quản lý đánh giá</h1>
      </div>

      {message && <div className={`alert alert-${message.kind}`} role="status">{message.text}</div>}

      <form
        className="card toolbar toolbar--grid"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery({ ...filters, page: 1 });
        }}
      >
        <label className="toolbar__field">
          Số sao
        <select className="form-input" value={filters.soSao} onChange={setFilter('soSao')}>
          <option value="">Tất cả số sao</option>
          {[5, 4, 3, 2, 1].map((s) => (
            <option key={s} value={s}>{s} sao</option>
          ))}
        </select>
        </label>
        <label className="toolbar__field">
          Trạng thái
        <select className="form-input" value={filters.trangThai} onChange={setFilter('trangThai')}>
          <option value="">Tất cả trạng thái</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        </label>
        <label className="toolbar__field">
          Homestay
        <select className="form-input" value={filters.maHomestay} onChange={setFilter('maHomestay')}>
          <option value="">Tất cả homestay</option>
          {homestays.map((h) => (
            <option key={h.maHomestay} value={h.maHomestay}>{h.tenHomestay}</option>
          ))}
        </select>
        </label>
        <label className="toolbar__field">
          Từ ngày
          <input type="date" className="form-input" value={filters.tuNgay} onChange={setFilter('tuNgay')} />
        </label>
        <label className="toolbar__field">
          Đến ngày
          <input type="date" className="form-input" value={filters.denNgay} onChange={setFilter('denNgay')} />
        </label>
        <button type="submit" className="btn btn-primary">Lọc</button>
      </form>

      {loading && <p className="table-empty">Đang tải…</p>}
      {!loading && rows.length === 0 && (
        <div className="empty-state"><p>Không có đánh giá phù hợp bộ lọc.</p></div>
      )}

      <div className="card-list">
        {!loading &&
          rows.map((r) => (
            <ReviewCard
              key={r.maDG}
              review={r}
              canEdit={canEdit}
              canDelete={canDelete}
              onHide={(review) => setDialog({ mode: 'hide', review })}
              onShow={showAgain}
              onDelete={(review) => setDialog({ mode: 'delete', review })}
            />
          ))}
      </div>

      {meta.totalPages > 1 && (
        <div className="pagination">
          <span className="pagination__info">Tổng {meta.total} đánh giá</span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={meta.page <= 1}
            onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}
          >
            Trước
          </button>
          <span>Trang {meta.page}/{meta.totalPages}</span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={meta.page >= meta.totalPages}
            onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
          >
            Sau
          </button>
        </div>
      )}

      {dialog && (
        <ReasonDialog mode={dialog.mode} review={dialog.review} onClose={() => setDialog(null)} onConfirm={confirmDialog} />
      )}
    </div>
  );
}
