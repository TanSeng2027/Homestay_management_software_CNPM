// Người phụ trách: Lữ Chiến Tấn Sang
// MH28 – Kiểm duyệt Homestay (UC25). Tab Chờ duyệt / Đã duyệt / Bị từ chối, danh sách thẻ ngang.
// Màn chi tiết: thông tin BM02 chỉ đọc + checklist kiểm tra; Duyệt hoặc Từ chối (bắt buộc lý do).

import { useCallback, useEffect, useState } from 'react';
import useAuth from '../../hooks/useAuth';
import moderationApi from '../../services/moderationApi';
import { getApiError } from '../../services/api';
import { CN, ACTION } from '../../constants/permissions';
import HomestayImage from '../../components/homestay/HomestayImage';
import '../../styles/admin.css';

const TABS = [
  { value: 'CHO_DUYET', label: 'Chờ duyệt' },
  { value: 'DA_DUYET', label: 'Đã duyệt' },
  { value: 'TU_CHOI', label: 'Bị từ chối' },
];

const STATUS_BADGE = {
  CHO_DUYET: { label: 'Chờ duyệt', cls: 'badge-yellow' },
  DA_DUYET: { label: 'Đã duyệt', cls: 'badge-green' },
  TU_CHOI: { label: 'Bị từ chối', cls: 'badge-red' },
};

const CHECKLIST = [
  { key: 'anhRoRang', label: 'Ảnh rõ ràng, đúng thực tế' },
  { key: 'diaChiHopLe', label: 'Địa chỉ hợp lệ' },
  { key: 'giaHopLy', label: 'Giá hợp lý' },
  { key: 'moTaHopLe', label: 'Mô tả không vi phạm' },
];

function pad(n) {
  return String(n).padStart(2, '0');
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function formatMoney(n) {
  return `${Number(n || 0).toLocaleString('vi-VN')} đ`;
}

function StatusBadge({ value }) {
  const s = STATUS_BADGE[value] || { label: value, cls: 'badge-gray' };
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}

// ---------------------------------------------------------------------------
// Hộp thoại từ chối
// ---------------------------------------------------------------------------
function RejectDialog({ homestay, onClose, onSubmit }) {
  const [lyDo, setLyDo] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (lyDo.trim().length < 5) {
      setError('Vui lòng nhập lý do (tối thiểu 5 ký tự)');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSubmit(lyDo.trim());
    } catch (err) {
      setError(getApiError(err).message);
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="reject-title">
        <h2 id="reject-title" className="modal-title">Từ chối “{homestay.tenHomestay}”</h2>
        <div className="form-field">
          <label className="form-label" htmlFor="reject-reason">Lý do từ chối <span className="required">*</span></label>
          <textarea
            id="reject-reason"
            className={`form-input${error ? ' is-invalid' : ''}`}
            rows={4}
            value={lyDo}
            onChange={(e) => setLyDo(e.target.value)}
            placeholder="Ví dụ: Ảnh phòng mờ, chưa có ảnh phòng tắm…"
            autoFocus
          />
          <p className="form-hint">Lý do sẽ gửi cho chủ homestay.</p>
          {error && <p className="form-error">{error}</p>}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="button" className="btn btn-danger" onClick={submit} disabled={saving}>
            {saving ? 'Đang gửi…' : 'Từ chối'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Màn chi tiết hồ sơ homestay
// ---------------------------------------------------------------------------
function HomestayDetail({ id, canApprove, onBack, onDecided }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [checklist, setChecklist] = useState({ anhRoRang: false, diaChiHopLe: false, giaHopLy: false, moTaHopLe: false });
  const [rejecting, setRejecting] = useState(false);
  const [approving, setApproving] = useState(false);

  useEffect(() => {
    moderationApi
      .getHomestay(id)
      .then((res) => {
        setData(res.data);
        if (res.data.ketQuaKiemTra) setChecklist((c) => ({ ...c, ...res.data.ketQuaKiemTra }));
      })
      .catch((err) => setError(getApiError(err).message));
  }, [id]);

  const approve = async () => {
    setApproving(true);
    setError('');
    try {
      const res = await moderationApi.approveHomestay(id, { ketQuaKiemTra: checklist });
      onDecided(res.message || 'Đã duyệt homestay');
    } catch (err) {
      setError(getApiError(err).message);
    } finally {
      setApproving(false);
    }
  };

  const reject = async (lyDo) => {
    const res = await moderationApi.rejectHomestay(id, { lyDo, ketQuaKiemTra: checklist });
    setRejecting(false);
    onDecided(res.message || 'Đã từ chối homestay');
  };

  if (error && !data) return <div className="alert alert-error">{error}</div>;
  if (!data) return <p className="table-empty">Đang tải hồ sơ…</p>;

  const pending = data.trangThaiDuyet === 'CHO_DUYET';
  const allChecked = CHECKLIST.every((c) => checklist[c.key]);
  const tienNghi = Array.isArray(data.tienNghi) ? data.tienNghi : [];

  return (
    <div className="moderation-detail">
      <div className="page-header">
        <button type="button" className="btn btn-link" onClick={onBack}>← Quay lại danh sách</button>
        <StatusBadge value={data.trangThaiDuyet} />
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <div className="grid-2-1">
        <div>
          <section className="card">
            <h2 className="card-title">{data.tenHomestay}</h2>
            <dl className="detail-list">
              <dt>Địa chỉ</dt><dd>{data.diaChi}</dd>
              <dt>Chủ sở hữu</dt><dd>{data.tenChuSoHuu} · {data.sdtChuSoHuu} · {data.emailChuSoHuu}</dd>
              <dt>Giờ nhận / trả phòng</dt><dd>{String(data.gioNhanPhong).slice(0, 5)} / {String(data.gioTraPhong).slice(0, 5)}</dd>
              <dt>Ngày gửi duyệt</dt><dd>{formatDate(data.ngayGuiDuyet)}</dd>
              {data.lyDoTuChoi && (<><dt>Lý do từ chối</dt><dd className="text-danger">{data.lyDoTuChoi}</dd></>)}
            </dl>
            <h3 className="section-title">Mô tả</h3>
            <p>{data.moTa || 'Chưa có mô tả'}</p>
            <h3 className="section-title">Tiện nghi</h3>
            <div className="chip-list">
              {tienNghi.length ? tienNghi.map((t) => <span key={t} className="chip">{t}</span>) : <span className="text-muted">—</span>}
            </div>
          </section>

          <section className="card">
            <h3 className="card-title">Thư viện ảnh ({data.anh.length})</h3>
            <div className="image-grid">
              {data.anh.map((a, i) => (
                <figure key={a.maAnh} className="image-grid__item">
                  <HomestayImage src={a.duongDan} seed={data.maHomestay} index={i} alt={`Ảnh ${data.tenHomestay}`} />
                  {Boolean(a.laAnhBia) && <figcaption className="badge badge-blue">Ảnh bìa</figcaption>}
                </figure>
              ))}
              {data.anh.length === 0 && <p className="text-muted">Chưa tải ảnh.</p>}
            </div>
          </section>

          <section className="card">
            <h3 className="card-title">Danh sách phòng và giá ({data.phong.length})</h3>
            <table className="table">
              <thead>
                <tr><th>Phòng</th><th>Loại phòng</th><th>Tầng</th><th>Sức chứa</th><th className="text-right">Giá/đêm</th></tr>
              </thead>
              <tbody>
                {data.phong.map((p) => (
                  <tr key={p.maPhong}>
                    <td>{p.soPhong}</td>
                    <td>{p.tenLoaiPhong}</td>
                    <td>{p.tang ?? '—'}</td>
                    <td>{p.sucChua} khách</td>
                    <td className="text-right">{formatMoney(p.giaMoiDem)}</td>
                  </tr>
                ))}
                {data.phong.length === 0 && <tr><td colSpan={5} className="table-empty">Chưa khai báo phòng</td></tr>}
              </tbody>
            </table>
          </section>
        </div>

        <aside className="card sticky-card">
          <h3 className="card-title">Checklist kiểm tra</h3>
          {CHECKLIST.map((c) => (
            <label key={c.key} className="checkbox-row">
              <input
                type="checkbox"
                checked={Boolean(checklist[c.key])}
                disabled={!pending || !canApprove}
                onChange={() => setChecklist((s) => ({ ...s, [c.key]: !s[c.key] }))}
              />{' '}
              {c.label}
            </label>
          ))}

          {pending && canApprove && (
            <div className="stack-actions">
              {!allChecked && <p className="form-hint">Tick đủ 4 mục để duyệt.</p>}
              <button type="button" className="btn btn-primary btn-block" onClick={approve} disabled={!allChecked || approving}>
                {approving ? 'Đang duyệt…' : 'Duyệt'}
              </button>
              <button type="button" className="btn btn-danger-outline btn-block" onClick={() => setRejecting(true)}>
                Từ chối
              </button>
            </div>
          )}
          {!pending && (
            <p className="text-muted">
              Đã xử lý ngày {formatDate(data.ngayDuyet)}{data.tenNguoiDuyet ? ` bởi ${data.tenNguoiDuyet}` : ''}.
            </p>
          )}
        </aside>
      </div>

      {rejecting && <RejectDialog homestay={data} onClose={() => setRejecting(false)} onSubmit={reject} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Trang chính
// ---------------------------------------------------------------------------
export default function MH28HomestayModerationPage() {
  const { can } = useAuth();
  const canApprove = can(CN.KIEM_DUYET_HOMESTAY, ACTION.DUYET);

  const [tab, setTab] = useState('CHO_DUYET');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0, demTheoTrangThai: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await moderationApi.listHomestays({ trangThai: tab, page, pageSize: 10 });
      setRows(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(getApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [tab, page]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = meta.demTheoTrangThai || {};

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>Đánh giá & kiểm duyệt</span> / <span>Kiểm duyệt homestay</span>
      </nav>
      <div className="page-header">
        <h1 className="page-title">Kiểm duyệt Homestay</h1>
      </div>

      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      {openId ? (
        <HomestayDetail
          id={openId}
          canApprove={canApprove}
          onBack={() => setOpenId(null)}
          onDecided={(msg) => {
            setNotice(msg);
            setOpenId(null);
            load();
          }}
        />
      ) : (
        <>
          <div className="tabs" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={tab === t.value}
                className={`tab${tab === t.value ? ' active' : ''}`}
                onClick={() => {
                  setTab(t.value);
                  setPage(1);
                }}
              >
                {t.label}
                {counts[t.value] !== undefined ? ` (${counts[t.value]})` : ''}
              </button>
            ))}
          </div>

          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {loading && <p className="table-empty">Đang tải…</p>}
          {!loading && rows.length === 0 && (
            <div className="empty-state">
              <p>Không có homestay nào ở mục này.</p>
            </div>
          )}

          <div className="card-list">
            {!loading &&
              rows.map((h) => (
                <article key={h.maHomestay} className="card card-horizontal">
                  <div className="card-horizontal__media">
                    {/* Ảnh chưa tải lên hoặc hỏng thì dùng ảnh minh họa, không để lộ chữ thay thế */}
                    <HomestayImage src={h.anhBia} seed={h.maHomestay} alt={`Ảnh bìa ${h.tenHomestay}`} />
                  </div>
                  <div className="card-horizontal__body">
                    <h2 className="card-title">{h.tenHomestay}</h2>
                    <p className="text-muted">{h.diaChi}</p>
                    <p>Chủ sở hữu: {h.tenChuSoHuu} · {h.soPhong} phòng</p>
                    <p className="text-muted">Ngày gửi: {formatDate(h.ngayGuiDuyet)}</p>
                    {h.lyDoTuChoi && <p className="text-danger">Lý do từ chối: {h.lyDoTuChoi}</p>}
                  </div>
                  <div className="card-horizontal__actions">
                    <StatusBadge value={h.trangThaiDuyet} />
                    <button type="button" className="btn btn-primary" onClick={() => { setNotice(''); setOpenId(h.maHomestay); }}>
                      Xem hồ sơ
                    </button>
                  </div>
                </article>
              ))}
          </div>

          {meta.totalPages > 1 && (
            <div className="pagination">
              <button type="button" className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Trước
              </button>
              <span>Trang {meta.page}/{meta.totalPages}</span>
              <button type="button" className="btn btn-secondary" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>
                Sau
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
