// MH15 – Sơ đồ phòng hôm nay (trang đầu của lễ tân, UC15)
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Modal from '../../components/Modal';
import StatCard from '../../components/StatCard';
import Skeleton from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import stayApi from '../../services/stayApi';
import formatDate from '../../utils/formatDate';
import getErrorMessage from '../../utils/getErrorMessage';
import formatDuration from '../../utils/formatDuration';
import { PATHS, toPath } from '../../constants/paths';
import { ROOM_COLORS, ROOM_LABELS } from '../../constants/roomColors';
import '../../styles/pages.css';

function RoomCard({ room, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick(room)}
      style={{
        textAlign: 'left',
        padding: 12,
        borderRadius: 8,
        border: '1px solid #E2E8F0',
        borderLeft: `4px solid ${ROOM_COLORS[room.trangThai] || '#94A3B8'}`,
        background: '#fff',
        cursor: 'pointer',
        minHeight: 104,
        font: 'inherit',
      }}
    >
      <div className="row-between">
        <strong style={{ fontSize: 18 }}>{room.soPhong}</strong>
        {room.traPhongHomNay && <span className="muted">Trả hôm nay</span>}
      </div>
      <div className="muted">{room.loaiPhong}</div>
      <div style={{ margin: '6px 0' }}>
        <StatusBadge type="room" status={room.trangThai} />
      </div>
      {room.khach && <div style={{ fontSize: 13 }}>{room.khach}</div>}
    </button>
  );
}

export default function MH15RoomBoardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('');
  const [panel, setPanel] = useState(null);

  useEffect(() => {
    stayApi
      .today()
      .then(({ data: res }) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  const floors = useMemo(() => {
    if (!data) return [];
    const rooms = data.phong.filter((r) => !filter || r.trangThai === filter);
    const byFloor = {};
    rooms.forEach((r) => {
      byFloor[r.tang] = [...(byFloor[r.tang] || []), r];
    });
    return Object.entries(byFloor).sort(([a], [b]) => Number(a) - Number(b));
  }, [data, filter]);

  if (!data) return <Skeleton rows={12} />;
  const s = data.thongKe;
  const goCheckIn = (maDP) => navigate(`${PATHS.CHECK_IN}?q=${maDP}`);
  const goCheckOut = (maHoSo) => navigate(toPath(PATHS.CHECK_OUT_STAY, { maHoSo }));

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Vận hành lưu trú</span>
          <span>Sơ đồ phòng</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Sơ đồ phòng hôm nay – {formatDate(data.ngay)}</h1>
          <Button onClick={() => navigate(PATHS.WALK_IN_BOOKING)}>+ Đặt phòng tại quầy</Button>
        </div>
      </div>

      <div className="grid cols-4">
        <StatCard label="Khách đến hôm nay" value={s.khachDen} unit="khách" />
        <StatCard label="Khách đi hôm nay" value={s.khachDi} unit="khách" compare={`Đã trả ${s.daTra}`} />
        <StatCard label="Phòng trống" value={`${s.phongTrong}/${s.tongPhong}`} unit="phòng" />
        <StatCard label="Chờ dọn" value={s.choDon} unit="phòng" tone={s.choDon ? 'warning' : 'default'} />
      </div>

      <div className="split-8-4">
        <Card>
          <div className="row" style={{ marginBottom: 16 }}>
            <button type="button" className={`chip ${filter === '' ? 'active' : ''}`} onClick={() => setFilter('')}>Tất cả</button>
            {Object.entries(ROOM_LABELS).map(([code, label]) => (
              <button key={code} type="button" className={`chip ${filter === code ? 'active' : ''}`} onClick={() => setFilter(code)}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: ROOM_COLORS[code] }} />
                {label}
              </button>
            ))}
          </div>
          {floors.length === 0 && <p className="muted">Không có phòng ở trạng thái này.</p>}
          {floors.map(([floor, rooms]) => (
            <div key={floor} style={{ marginBottom: 16 }}>
              <h4 style={{ margin: '0 0 8px' }}>Tầng {floor}</h4>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 12 }}>
                {rooms.map((room) => (
                  <RoomCard key={room.maPhong} room={room} onClick={setPanel} />
                ))}
              </div>
            </div>
          ))}
        </Card>

        <div className="grid">
          <Card title={`Khách đến (${data.khachDen.length})`}>
            {data.khachDen.length === 0 && <p className="muted">Không có khách đến.</p>}
            {data.khachDen.map((a) => (
              <div key={a.maDP} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid #F1F5F9' }}>
                <div>
                  <strong>{a.phong}</strong> · {a.khach}
                  <div className="muted">
                    {a.maDP} · {a.soKhach} khách{a.treHen ? ` · trễ hẹn từ ${formatDate(a.ngayNhan)}` : ''}
                  </div>
                </div>
                <Button size="sm" onClick={() => goCheckIn(a.maDP)}>Nhận phòng</Button>
              </div>
            ))}
          </Card>
          <Card title={`Khách đi (${data.khachDi.length})`}>
            {data.khachDi.length === 0 && <p className="muted">Không có khách trả phòng.</p>}
            {data.khachDi.map((d) => (
              <div key={d.maHoSo} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid #F1F5F9' }}>
                <div>
                  <strong>{d.phong}</strong> · {d.khach}
                  <div className="muted">
                    {d.maHoSo}
                    {d.quaGioPhut > 0 && <span className="error-text"> · quá giờ {formatDuration(d.quaGioPhut)}</span>}
                  </div>
                </div>
                {d.trangThai === 'DA_TRA_PHONG' ? (
                  <StatusBadge type="stay" status={d.trangThai} />
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => goCheckOut(d.maHoSo)}>Trả phòng</Button>
                )}
              </div>
            ))}
          </Card>
        </div>
      </div>

      <Modal open={Boolean(panel)} variant="drawer" width={400} title={panel ? `Phòng ${panel.soPhong}` : ''} onClose={() => setPanel(null)}>
        {panel && (
          <div className="grid">
            <dl className="kv" style={{ gridTemplateColumns: '100px 1fr' }}>
              <dt>Loại phòng</dt>
              <dd>{panel.loaiPhong}</dd>
              <dt>Trạng thái</dt>
              <dd><StatusBadge type="room" status={panel.trangThai} /></dd>
              <dt>Khách</dt>
              <dd>{panel.khach || '—'}</dd>
              <dt>Đơn / hồ sơ</dt>
              <dd>{panel.maHoSo || panel.maDP || '—'}</dd>
            </dl>
            {panel.trangThai === 'DA_DAT' && <Button onClick={() => goCheckIn(panel.maDP)}>Nhận phòng</Button>}
            {panel.trangThai === 'DANG_CO_KHACH' && (
              <>
                <Button onClick={() => goCheckOut(panel.maHoSo)}>Trả phòng</Button>
                <Button variant="secondary" onClick={() => navigate(`${PATHS.SERVICE_RECORD}?hoSo=${panel.maHoSo}`)}>Ghi nhận dịch vụ</Button>
              </>
            )}
            {panel.trangThai === 'SAN_SANG' && (
              <Button variant="secondary" onClick={() => navigate(PATHS.WALK_IN_BOOKING)}>Đặt phòng tại quầy</Button>
            )}
            {['CHO_DON', 'DANG_DON'].includes(panel.trangThai) && <p className="muted">Phòng đang chờ Buồng phòng xử lý.</p>}
            {panel.trangThai === 'BAO_TRI' && <p className="muted">Phòng đang bảo trì, Quản lý mở lại ở trang Phòng.</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
