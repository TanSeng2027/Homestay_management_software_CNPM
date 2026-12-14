// Người phụ trách: Lữ Chiến Tấn Sang
// MH05 – Phân quyền (UC04). Cột trái: vai trò. Phần chính: ma trận chức năng × (Xem, Thêm, Sửa, Xóa, Duyệt, Xuất),
// nhóm theo 6 nhóm, thu gọn được, ô tick đầu nhóm chọn cả nhóm. Thanh dưới dính đếm số thay đổi chưa lưu.

import { useCallback, useEffect, useMemo, useState } from 'react';
import useAuth from '../../hooks/useAuth';
import roleApi from '../../services/roleApi';
import { getApiError } from '../../services/api';
import { CN, ACTION, ACTION_LABELS, ROLE } from '../../constants/permissions';
import '../../styles/admin.css';

const ACTION_KEYS = ACTION_LABELS.map((a) => a.key);

function cloneGroups(groups) {
  return groups.map((g) => ({ ...g, chucNang: g.chucNang.map((c) => ({ ...c })) }));
}

function flatten(groups) {
  return groups.flatMap((g) => g.chucNang);
}

function countChanges(current, original) {
  const orig = new Map(flatten(original).map((c) => [c.maCN, c]));
  return flatten(current).reduce((sum, c) => {
    const o = orig.get(c.maCN) || {};
    return sum + ACTION_KEYS.filter((k) => Boolean(c[k]) !== Boolean(o[k])).length;
  }, 0);
}

export default function MH05PermissionPage() {
  const { can } = useAuth();
  const canEdit = can(CN.PHAN_QUYEN, ACTION.SUA);

  const [roles, setRoles] = useState([]);
  const [selected, setSelected] = useState('');
  const [original, setOriginal] = useState([]);
  const [groups, setGroups] = useState([]);
  const [collapsed, setCollapsed] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  // Quyền của Quản trị viên là mặc định: xem được nhưng không sửa
  const locked = selected === ROLE.QUAN_TRI;
  const editable = canEdit && !locked;

  useEffect(() => {
    roleApi
      .list()
      .then((res) => {
        setRoles(res.data);
        const firstStaff = res.data.find((r) => r.laNhanVien) || res.data[0];
        if (firstStaff) setSelected(firstStaff.maVT);
      })
      .catch((err) => setMessage({ kind: 'error', text: getApiError(err).message }));
  }, []);

  const loadMatrix = useCallback(async (maVT) => {
    if (!maVT) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await roleApi.getPermissions(maVT);
      setOriginal(res.data.nhom);
      setGroups(cloneGroups(res.data.nhom));
    } catch (err) {
      setMessage({ kind: 'error', text: getApiError(err).message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatrix(selected);
  }, [selected, loadMatrix]);

  const changes = useMemo(() => countChanges(groups, original), [groups, original]);

  const selectRole = (maVT) => {
    if (maVT === selected) return;
    // eslint-disable-next-line no-alert
    if (changes > 0 && !window.confirm(`Có ${changes} thay đổi chưa lưu. Bỏ các thay đổi này?`)) return;
    setSelected(maVT);
  };

  const toggleCell = (gi, ci, key) => {
    setGroups((prev) => {
      const next = cloneGroups(prev);
      const row = next[gi].chucNang[ci];
      row[key] = !row[key];
      // Bật quyền bất kỳ thì tự bật "Xem"; tắt "Xem" thì tắt hết quyền của dòng
      if (key !== ACTION.XEM && row[key]) row.xem = true;
      if (key === ACTION.XEM && !row.xem) ACTION_KEYS.forEach((k) => { row[k] = false; });
      return next;
    });
  };

  const groupState = (group) => {
    const cells = group.chucNang.flatMap((c) => ACTION_KEYS.map((k) => Boolean(c[k])));
    const on = cells.filter(Boolean).length;
    return { all: on === cells.length, some: on > 0 && on < cells.length };
  };

  const toggleGroup = (gi) => {
    setGroups((prev) => {
      const next = cloneGroups(prev);
      const { all } = groupState(next[gi]);
      next[gi].chucNang.forEach((c) => ACTION_KEYS.forEach((k) => { c[k] = !all; }));
      return next;
    });
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const quyen = flatten(groups).map((c) => ({
        maCN: c.maCN,
        ...ACTION_KEYS.reduce((acc, k) => ({ ...acc, [k]: Boolean(c[k]) }), {}),
      }));
      const res = await roleApi.updatePermissions(selected, quyen);
      setOriginal(res.data.nhom);
      setGroups(cloneGroups(res.data.nhom));
      setMessage({ kind: 'success', text: res.message || 'Đã lưu phân quyền' });
    } catch (err) {
      setMessage({ kind: 'error', text: getApiError(err).message });
    } finally {
      setSaving(false);
    }
  };

  const selectedRole = roles.find((r) => r.maVT === selected);

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>Tài khoản & phân quyền</span> / <span>Phân quyền</span>
      </nav>
      <div className="page-header">
        <h1 className="page-title">Phân quyền</h1>
      </div>

      {message && <div className={`alert alert-${message.kind}`} role="status">{message.text}</div>}

      <div className="permission-layout">
        <aside className="card permission-roles" aria-label="Danh sách vai trò">
          {roles.map((r) => (
            <button
              type="button"
              key={r.maVT}
              className={`permission-roles__item${r.maVT === selected ? ' active' : ''}`}
              onClick={() => selectRole(r.maVT)}
            >
              <span>{r.tenVT}</span>
              <span className="text-muted">{r.soTaiKhoan} tài khoản</span>
            </button>
          ))}
        </aside>

        <section className="card permission-matrix">
          <h2 className="card-title">
            Quyền của vai trò: {selectedRole ? selectedRole.tenVT : '…'}
            {locked && <span className="badge badge-gray"> Mặc định</span>}
            {!locked && !canEdit && <span className="badge badge-gray"> Chỉ xem</span>}
          </h2>
          {locked && (
            <p className="form-hint">Quyền của Quản trị viên được cài sẵn khi khởi tạo hệ thống, chỉ xem, không sửa ở đây.</p>
          )}

          {loading ? (
            <p className="table-empty">Đang tải ma trận quyền…</p>
          ) : (
            <table className="table table-matrix">
              <thead>
                <tr>
                  <th>Chức năng</th>
                  {ACTION_LABELS.map((a) => (
                    <th key={a.key} className="text-center">{a.label}</th>
                  ))}
                </tr>
              </thead>
              {groups.map((g, gi) => {
                const state = groupState(g);
                const isCollapsed = collapsed[g.tenNhom];
                return (
                  <tbody key={g.tenNhom}>
                    <tr className="table-group-row">
                      <th colSpan={ACTION_KEYS.length + 1}>
                        <input
                          type="checkbox"
                          checked={state.all}
                          ref={(el) => {
                            if (el) el.indeterminate = state.some;
                          }}
                          disabled={!editable}
                          onChange={() => toggleGroup(gi)}
                          aria-label={`Chọn cả nhóm ${g.tenNhom}`}
                        />{' '}
                        <button
                          type="button"
                          className="btn btn-link"
                          onClick={() => setCollapsed((c) => ({ ...c, [g.tenNhom]: !c[g.tenNhom] }))}
                          aria-expanded={!isCollapsed}
                        >
                          {isCollapsed ? '▸' : '▾'} {g.tenNhom} ({g.chucNang.length})
                        </button>
                      </th>
                    </tr>
                    {!isCollapsed &&
                      g.chucNang.map((c, ci) => (
                        <tr key={c.maCN}>
                          <td>
                            <span className="text-muted">{c.maCN}</span> {c.tenCN}
                          </td>
                          {ACTION_KEYS.map((k) => (
                            <td key={k} className="text-center">
                              <input
                                type="checkbox"
                                checked={Boolean(c[k])}
                                disabled={!editable}
                                onChange={() => toggleCell(gi, ci, k)}
                                aria-label={`${c.tenCN} – ${ACTION_LABELS.find((a) => a.key === k).label}`}
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                  </tbody>
                );
              })}
            </table>
          )}
        </section>
      </div>

      {editable && changes > 0 && (
        <div className="sticky-action-bar" role="region" aria-label="Thay đổi chưa lưu">
          <span>Có {changes} thay đổi chưa lưu</span>
          <div>
            <button type="button" className="btn btn-secondary" onClick={() => setGroups(cloneGroups(original))}>
              Hủy
            </button>
            <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? 'Đang lưu…' : 'Lưu phân quyền'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
