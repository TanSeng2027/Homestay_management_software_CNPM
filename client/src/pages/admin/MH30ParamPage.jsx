// Người phụ trách: Lữ Chiến Tấn Sang
// MH30 – Cấu hình tham số. Thẻ theo nhóm (Tài khoản, Nhân sự, Phòng, Vật tư, Đặt phòng, Thu chi, Đánh giá),
// sửa trực tiếp trên dòng: bút -> ô nhập + ✔ / ✖. Lưu xong hiện "Cập nhật bởi … lúc …".

import { useEffect, useState } from 'react';
import useAuth from '../../hooks/useAuth';
import paramApi from '../../services/paramApi';
import { getApiError } from '../../services/api';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/admin.css';

function pad(n) {
  return String(n).padStart(2, '0');
}

function formatUpdated(row) {
  if (!row.ngayCapNhat) return '';
  const d = new Date(row.ngayCapNhat);
  const when = `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  return `Cập nhật bởi ${row.tenNguoiCapNhat || 'hệ thống'} lúc ${when}`;
}

function ParamRow({ row, canEdit, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(row.giaTri);
  const [note, setNote] = useState(row.ghiChu || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const cancel = () => {
    setEditing(false);
    setValue(row.giaTri);
    setNote(row.ghiChu || '');
    setError('');
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await paramApi.update(row.maTS, { giaTri: String(value).trim(), ghiChu: note.trim() || null });
      onSaved(res.data);
      setEditing(false);
    } catch (err) {
      setError(getApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter') save();
    if (e.key === 'Escape') cancel();
  };

  return (
    <tr>
      <td className="font-mono">{row.maTS}</td>
      <td>{row.moTa}</td>
      <td>
        {editing ? (
          <div className="inline-edit">
            <input
              className={`form-input form-input-sm${error ? ' is-invalid' : ''}`}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={onKeyDown}
              inputMode={row.kieuDuLieu === 'CHUOI' ? 'text' : 'decimal'}
              aria-label={`Giá trị ${row.maTS}`}
              autoFocus
            />
            {row.donVi && <span className="text-muted"> {row.donVi}</span>}
            {error && <p className="form-error">{error}</p>}
          </div>
        ) : (
          <strong>
            {row.giaTri}
            {row.donVi ? ` ${row.donVi}` : ''}
          </strong>
        )}
      </td>
      <td>
        {editing ? (
          <input
            className="form-input form-input-sm"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label={`Ghi chú ${row.maTS}`}
          />
        ) : (
          <>
            {row.ghiChu}
            {row.ngayCapNhat && <p className="form-hint">{formatUpdated(row)}</p>}
          </>
        )}
      </td>
      <td className="text-right">
        {canEdit &&
          (editing ? (
            <>
              <button type="button" className="btn btn-icon" onClick={save} disabled={saving} aria-label="Lưu">✔</button>
              <button type="button" className="btn btn-icon" onClick={cancel} aria-label="Hủy">✖</button>
            </>
          ) : (
            <button type="button" className="btn btn-icon" onClick={() => setEditing(true)} aria-label={`Sửa ${row.maTS}`}>
              ✎
            </button>
          ))}
      </td>
    </tr>
  );
}

export default function MH30ParamPage() {
  const { can } = useAuth();
  const canEdit = can(CN.THAM_SO, ACTION.SUA);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    paramApi
      .list()
      .then((res) => setGroups(res.data))
      .catch((err) => setMessage({ kind: 'error', text: getApiError(err).message }))
      .finally(() => setLoading(false));
  }, []);

  const onSaved = (updated) => {
    setGroups((prev) =>
      prev.map((g) => ({ ...g, thamSo: g.thamSo.map((t) => (t.maTS === updated.maTS ? updated : t)) })),
    );
    setMessage({ kind: 'success', text: `Đã cập nhật ${updated.maTS} – ${updated.moTa}` });
  };

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>Tài khoản & phân quyền</span> / <span>Cấu hình tham số</span>
      </nav>
      <div className="page-header">
        <h1 className="page-title">Cấu hình tham số</h1>
      </div>

      {message && <div className={`alert alert-${message.kind}`} role="status">{message.text}</div>}
      {loading && <p className="table-empty">Đang tải tham số…</p>}

      {groups.map((g) => (
        <section className="card param-group" key={g.nhom}>
          <h2 className="card-title">{g.nhom}</h2>
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 110 }}>Mã</th>
                <th>Mô tả</th>
                <th style={{ width: 180 }}>Giá trị</th>
                <th>Ghi chú</th>
                <th style={{ width: 90 }} aria-label="Thao tác" />
              </tr>
            </thead>
            <tbody>
              {g.thamSo.map((row) => (
                <ParamRow key={`${row.maTS}-${row.ngayCapNhat || ''}`} row={row} canEdit={canEdit} onSaved={onSaved} />
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
