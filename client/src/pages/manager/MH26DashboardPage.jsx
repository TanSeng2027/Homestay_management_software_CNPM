// MH26 – Tổng quan kinh doanh (trang chủ của Chủ Homestay và Quản lý, UC23)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '../../components/Card';
import StatCard from '../../components/StatCard';
import Skeleton from '../../components/Skeleton';
import LineChart from '../../components/charts/LineChart';
import BarChart from '../../components/charts/BarChart';
import { toast } from '../../components/Toast';
import reportApi from '../../services/reportApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import getErrorMessage from '../../utils/getErrorMessage';
import { approvalTypeLabel } from '../../constants/approval';
import { PATHS } from '../../constants/paths';
import '../../styles/pages.css';

const PERIOD_LABEL = { NGAY: 'hôm qua', THANG: 'tháng trước', NAM: 'năm trước' };

function compareText(value, unit, period) {
  if (value == null) return 'chưa có số liệu kỳ trước';
  const arrow = value > 0 ? '▲' : value < 0 ? '▼' : '•';
  return `${arrow} ${Math.abs(value).toLocaleString('vi-VN')}${unit} so với ${period}`;
}

export default function MH26DashboardPage() {
  const [ky, setKy] = useState('THANG');
  const [data, setData] = useState(null);

  useEffect(() => {
    setData(null);
    reportApi
      .dashboard(ky)
      .then(({ data: res }) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [ky]);

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Tài chính &amp; báo cáo</span>
          <span>Tổng quan</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Tổng quan kinh doanh{data ? ` – ${data.nhan}` : ''}</h1>
          <div className="row" style={{ gap: 6 }}>
            {[['NGAY', 'Ngày'], ['THANG', 'Tháng'], ['NAM', 'Năm']].map(([v, l]) => (
              <button key={v} type="button" className={`chip ${ky === v ? 'active' : ''}`} onClick={() => setKy(v)}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      {!data ? (
        <Skeleton rows={12} />
      ) : (
        <>
          <div className="grid cols-4">
            <StatCard label="Doanh thu" value={formatMoney(data.the.doanhThu.giaTri)} compare={compareText(data.the.doanhThu.soSanh, '%', PERIOD_LABEL[ky])} tone={data.the.doanhThu.soSanh < 0 ? 'danger' : 'success'} />
            <StatCard label="Công suất phòng" value={`${data.the.congSuat.giaTri}%`} compare={compareText(data.the.congSuat.soSanh, ' điểm', PERIOD_LABEL[ky])} />
            <StatCard label="Số đơn" value={data.the.soDon.giaTri} unit="đơn" compare={compareText(data.the.soDon.soSanh, '', PERIOD_LABEL[ky])} />
            <StatCard label="Điểm đánh giá" value={data.the.diemDanhGia.giaTri != null ? `${data.the.diemDanhGia.giaTri}/5` : '—'} compare={compareText(data.the.diemDanhGia.soSanh, '', PERIOD_LABEL[ky])} />
          </div>

          <div className="split-8-4">
            <Card title={ky === 'NAM' ? 'Doanh thu theo tháng' : 'Doanh thu theo ngày'}>
              <LineChart data={data.doanhThuTheoNgay} height={260} valueFormatter={formatMoney} />
            </Card>
            <Card title="Công suất theo loại phòng (%)">
              <BarChart data={data.congSuatTheoLoaiPhong} height={260} valueFormatter={(v) => `${v}%`} />
            </Card>
          </div>

          <div className="grid cols-2">
            <Card title={`Yêu cầu chờ phê duyệt (${data.yeuCauChoDuyet.soLuong})`} extra={<Link to={PATHS.APPROVALS}>Xem tất cả</Link>}>
              {data.yeuCauChoDuyet.ds.length === 0 && <p className="muted">Không có yêu cầu chờ duyệt.</p>}
              {data.yeuCauChoDuyet.ds.map((y) => (
                <div key={y.MaYC} className="row-between" style={{ padding: '6px 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span>{approvalTypeLabel(y.Loai)} – {y.MaThamChieu}</span>
                  {y.SoTien > 0 && <span className="money">{formatMoney(y.SoTien)}</span>}
                </div>
              ))}
            </Card>
            <Card title={`Đơn chờ xác nhận (${data.donChoXacNhan.soLuong})`} extra={<Link to={PATHS.CONFIRM_BOOKING}>Xem tất cả</Link>}>
              {data.donChoXacNhan.ds.length === 0 && <p className="muted">Không có đơn chờ xác nhận.</p>}
              {data.donChoXacNhan.ds.map((b) => (
                <div key={b.MaDP} className="row-between" style={{ padding: '6px 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span>{b.MaDP} – {b.khachHang?.HoTen} · {b.phong?.SoPhong}</span>
                  <span className="muted">{formatDate(b.NgayNhan)}</span>
                </div>
              ))}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
