// MH44 – Báo cáo công suất phòng và dịch vụ (UC23)
import { useEffect, useMemo, useState } from 'react';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Table from '../../components/Table';
import StatCard from '../../components/StatCard';
import Skeleton from '../../components/Skeleton';
import BarChart from '../../components/charts/BarChart';
import { toast } from '../../components/Toast';
import reportApi from '../../services/reportApi';
import formatMoney, { formatMoneyShort } from '../../utils/formatMoney';
import getErrorMessage from '../../utils/getErrorMessage';
import { todayStr } from '../../utils/dateOnly';
import '../../styles/pages.css';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const signed = (v, unit) => (v == null ? 'chưa có số liệu tháng trước' : `${v > 0 ? '▲' : v < 0 ? '▼' : '•'} ${Math.abs(v)}${unit} so với tháng trước`);

/** Lịch tháng tô đậm nhạt theo % phòng có khách mỗi ngày */
function Heatmap({ days }) {
  if (!days.length) return null;
  const firstDow = (new Date(`${days[0].ngay}T00:00:00Z`).getUTCDay() + 6) % 7;
  const cells = [...Array(firstDow).fill(null), ...days];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
      {WEEKDAYS.map((w) => (
        <div key={w} className="muted" style={{ textAlign: 'center', fontSize: 12 }}>{w}</div>
      ))}
      {cells.map((d, i) =>
        d ? (
          <div
            key={d.ngay}
            title={`${d.ngay.slice(8)}/${d.ngay.slice(5, 7)}: ${d.phanTram}% phòng có khách`}
            style={{ height: 40, borderRadius: 6, background: `rgba(15, 118, 110, ${0.08 + (d.phanTram / 100) * 0.92})`, color: d.phanTram > 55 ? '#fff' : '#0F172A', fontSize: 12, padding: 4 }}
          >
            {Number(d.ngay.slice(8))}
            <div style={{ fontSize: 11 }}>{d.phanTram}%</div>
          </div>
        ) : (
          <div key={`e${i}`} />
        ),
      )}
    </div>
  );
}

export default function MH44OccupancyReportPage() {
  const [thang, setThang] = useState(todayStr().slice(0, 7));
  const [data, setData] = useState(null);
  const [sort, setSort] = useState({ key: 'soPhong', dir: 1 });

  useEffect(() => {
    setData(null);
    reportApi
      .occupancy(thang)
      .then(({ data: res }) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [thang]);

  const rooms = useMemo(() => {
    if (!data) return [];
    return [...data.theoPhong].sort((a, b) => (a[sort.key] > b[sort.key] ? 1 : a[sort.key] < b[sort.key] ? -1 : 0) * sort.dir);
  }, [data, sort]);

  const sortable = (key, title, align) => ({
    key,
    align,
    title: (
      <button type="button" style={{ border: 0, background: 'none', font: 'inherit', fontWeight: 600, cursor: 'pointer' }} onClick={() => setSort((s) => ({ key, dir: s.key === key ? -s.dir : 1 }))}>
        {title} {sort.key === key ? (sort.dir > 0 ? '▲' : '▼') : ''}
      </button>
    ),
  });

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Tài chính &amp; báo cáo</span>
          <span>Công suất &amp; dịch vụ</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Báo cáo công suất phòng và dịch vụ</h1>
          <p className="print-only muted" style={{ margin: 0 }}>
            Homestay Góc Nhỏ{data?.nhan ? ` · ${data.nhan}` : ''} · In lúc {new Date().toLocaleString('vi-VN')}
          </p>
          <div className="pg-actions">
            <div style={{ width: 170 }}>
              <Input type="month" value={thang} onChange={(e) => setThang(e.target.value)} />
            </div>
            <Button variant="secondary" onClick={() => window.print()}>Xuất PDF</Button>
          </div>
        </div>
      </div>

      {!data ? (
        <Skeleton rows={12} />
      ) : (
        <>
          <div className="grid cols-4">
            <StatCard label="Công suất phòng" value={`${data.kpi.congSuat}%`} compare={signed(data.soSanh.congSuat, ' điểm')} />
            <StatCard label="Giá phòng bình quân" value={formatMoney(data.kpi.giaBinhQuan)} compare={signed(data.soSanh.giaBinhQuan, '%')} />
            <StatCard label="Doanh thu/phòng sẵn có (RevPAR)" value={formatMoney(data.kpi.revPAR)} compare={signed(data.soSanh.revPAR, '%')} />
            <StatCard label="Tỷ lệ hủy" value={`${data.kpi.tyLeHuy}%`} compare={signed(data.soSanh.tyLeHuy, ' điểm')} tone={data.kpi.tyLeHuy > 10 ? 'warning' : 'default'} />
          </div>

          <div className="grid cols-3">
            <Card title={`Phòng có khách theo ngày – ${data.nhan}`}>
              <Heatmap days={data.theoNgay} />
            </Card>
            <Card title="Công suất theo loại phòng (%)">
              <BarChart data={data.theoLoaiPhong} height={260} horizontal max={100} formatValue={(v) => `${v}%`} />
            </Card>
            <Card title="Doanh thu dịch vụ theo nhóm">
              {data.dichVuTheoNhom.length ? <BarChart data={data.dichVuTheoNhom} height={260} formatValue={formatMoneyShort} /> : <p className="muted">Chưa có doanh thu dịch vụ.</p>}
            </Card>
          </div>

          <Card title="Theo từng phòng">
            <Table
              rowKey="maPhong"
              data={rooms}
              columns={[
                { ...sortable('soPhong', 'Phòng'), render: (r) => <strong>{r.soPhong}</strong> },
                { ...sortable('tenHomestay', 'Homestay') },
                { key: 'loaiPhong', title: 'Loại phòng' },
                { ...sortable('demCoKhach', 'Số đêm có khách', 'right') },
                { ...sortable('congSuat', 'Công suất %', 'right'), render: (r) => `${r.congSuat}%` },
                { ...sortable('doanhThuPhong', 'Doanh thu phòng', 'right'), render: (r) => formatMoney(r.doanhThuPhong) },
                { ...sortable('doanhThuDichVu', 'Doanh thu dịch vụ', 'right'), render: (r) => formatMoney(r.doanhThuDichVu) },
                { ...sortable('soLanBaoTri', 'Số lần bảo trì', 'right') },
              ]}
            />
          </Card>
        </>
      )}
    </div>
  );
}
