// Người phụ trách: Nguyễn Đức Trọng
// Trang demo hiển thị các loại biểu đồ của dự án Homestay Góc Nhỏ.

import LineChart from './LineChart';
import BarChart from './BarChart';
import HeatmapCalendar from './HeatmapCalendar';
import {
  doanhThuNgay,
  doanhThuHangMuc,
  congSuatLoaiPhong,
  duLieuNhietThang10,
} from './chartsDemoData';
import { formatMoneyShort } from '../../utils/formatMoney';
import './charts.css';

export default function ChartsDemo() {
  return (
    <div className="chart-demo-page">
      <header className="chart-demo-header">
        <h1 className="chart-demo-heading">
          Demo biểu đồ
        </h1>

        <p className="chart-demo-description">
          Kiểm tra các component biểu đồ dùng chung cho hệ thống
          Homestay Góc Nhỏ.
        </p>
      </header>

      <div className="chart-demo-grid">
        {/* Biểu đồ đường doanh thu theo ngày */}
        <section className="card chart-demo-card chart-demo-wide">
          <LineChart
            data={doanhThuNgay}
            height={280}
            title="Doanh thu theo ngày"
            color="var(--chart-1)"
            formatValue={formatMoneyShort}
            area
          />
        </section>

        {/* Biểu đồ cột doanh thu theo hạng mục */}
        <section className="card chart-demo-card">
          <BarChart
            data={doanhThuHangMuc}
            height={280}
            title="Doanh thu theo hạng mục"
            color="var(--chart-2)"
            formatValue={formatMoneyShort}
          />
        </section>

        {/* Biểu đồ thanh ngang công suất loại phòng */}
        <section className="card chart-demo-card">
          <BarChart
            data={congSuatLoaiPhong}
            height={280}
            title="Công suất theo loại phòng"
            color="var(--chart-3)"
            formatValue={(value) => `${value}%`}
            horizontal
            max={100}
          />
        </section>

        {/* Lịch nhiệt công suất tháng 10/2026 */}
        <section className="card chart-demo-card chart-demo-wide">
          <HeatmapCalendar
            data={duLieuNhietThang10}
            thang="2026-10"
            formatValue={(value) => `${value}%`}
          />
        </section>
      </div>
    </div>
  );
}
