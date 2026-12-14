// Người phụ trách: Nguyễn Đức Trọng
// Trang /dev/components: xem toàn bộ component dùng chung và cách gọi, để cả nhóm dùng đúng và giống nhau.
// Trang chỉ dành cho lúc phát triển, không có trong menu.
import { useState } from 'react';
import { BedDouble } from 'lucide-react';
import {
  Breadcrumb, Button, Card, Checkbox, ConfirmDialog, DatePicker, DateRangePicker, EmptyState, Input, Modal,
  NumberStepper, Pagination, SearchInput, Select, Skeleton, StatCard, StatusBadge, Stepper, Table, Tabs, Timeline, toast,
} from '../../components';
import { STATUS } from '../../constants/status';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import ChartsDemo from '../../components/charts/ChartsDemo';

const ROOMS = [
  { MaPhong: 'P101', Loai: 'Phòng đôi', SucChua: 2, Gia: 600000, TrangThai: 'SAN_SANG' },
  { MaPhong: 'P102', Loai: 'Phòng đôi', SucChua: 2, Gia: 600000, TrangThai: 'DANG_CO_KHACH' },
  { MaPhong: 'P201', Loai: 'Phòng gia đình', SucChua: 6, Gia: 1200000, TrangThai: 'DA_DAT' },
  { MaPhong: 'P202', Loai: 'Phòng gia đình', SucChua: 6, Gia: 1200000, TrangThai: 'CHO_DON' },
  { MaPhong: 'P204', Loai: 'Phòng đôi view đồi', SucChua: 2, Gia: 750000, TrangThai: 'DANG_DON' },
  { MaPhong: 'P305', Loai: 'Phòng đơn', SucChua: 1, Gia: 400000, TrangThai: 'BAO_TRI' },
];

const LY_DO = [
  { value: 'DOI_KE_HOACH', label: 'Thay đổi kế hoạch' },
  { value: 'TIM_CHO_KHAC', label: 'Đã tìm được chỗ khác' },
  { value: 'KHAC', label: 'Lý do khác' },
];

function Section({ title, code, children }) {
  return (
    <Card title={title}>
      <div className="grid">{children}</div>
      {code && (
        <pre className="font-mono" style={{ marginTop: 16, padding: 12, background: 'var(--color-bg)', borderRadius: 8, fontSize: 12, overflowX: 'auto' }}>
          {code}
        </pre>
      )}
    </Card>
  );
}

export default function DevComponentsPage() {
  const [hoTen, setHoTen] = useState('');
  const [lyDo, setLyDo] = useState('');
  const [ngay, setNgay] = useState('');
  const [range, setRange] = useState({ from: '', to: '' });
  const [nguoiLon, setNguoiLon] = useState(2);
  const [dongY, setDongY] = useState(false);
  const [tab, setTab] = useState('all');
  const [ky, setKy] = useState('thang');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="page" style={{ maxWidth: 1180, margin: '0 auto', padding: '32px' }}>
      <div>
        <Breadcrumb items={[{ label: 'Phát triển', to: '/dev/components' }, { label: 'Design system' }]} />
        <h1 className="page-title">Design system – Homestay Góc Nhỏ</h1>
        <p className="page-subtitle">
          Mọi component nằm trong <code>client/src/components</code>. Import: <code>import Button from '../../components/Button'</code> hoặc{' '}
          <code>{"import { Button, Card } from '../../components'"}</code>. Tiền: {formatMoney(1200000)} · Ngày: {formatDate('2026-10-08')}
        </p>
      </div>

      <Section title="Nút" code={`<Button>Lưu</Button>  <Button variant="secondary|ghost|danger|danger-outline|accent">…</Button>\n<Button size="sm|lg" loading={dangLuu} disabled>…</Button>`}>
        <div className="row">
          <Button>Nút chính</Button>
          <Button variant="secondary">Nút phụ</Button>
          <Button variant="ghost">Nút chữ</Button>
          <Button variant="accent">Nút nhấn</Button>
          <Button variant="danger">Xóa</Button>
          <Button variant="danger-outline">Từ chối</Button>
        </div>
        <div className="row">
          <Button size="sm">Nhỏ</Button>
          <Button size="lg">Lớn – 44 px</Button>
          <Button disabled>Bị khóa</Button>
          <Button loading>Đang lưu</Button>
        </div>
      </Section>

      <Section title="Ô nhập" code={`<Input label="Họ tên" required value={v} onChange={(e) => setV(e.target.value)} error={loi} hint="…" />\n<Select label="Lý do" options={[{ value, label }]} placeholder="Chọn lý do" … />\n<DatePicker label="Ngày nhận" value={ngay} onChange={setNgay} />   // onChange nhận chuỗi YYYY-MM-DD\n<NumberStepper label="Người lớn" min={1} max={6} value={n} onChange={setN} />   // onChange nhận số`}>
        <div className="grid cols-3">
          <Input label="Họ tên khách" required placeholder="Nguyễn Văn A" value={hoTen} onChange={(e) => setHoTen(e.target.value)} hint="Như trên CCCD" />
          <Input label="Số điện thoại" required value="09012" onChange={() => {}} error="Số điện thoại phải có 10–11 chữ số" />
          <Input label="Email" value="nguyenvana@gmail.com" disabled onChange={() => {}} />
          <Select label="Lý do hủy" required placeholder="Chọn lý do" options={LY_DO} value={lyDo} onChange={(e) => setLyDo(e.target.value)} />
          <DatePicker label="Ngày nhận" required value={ngay} onChange={setNgay} />
          <NumberStepper label="Người lớn" min={1} max={6} value={nguoiLon} onChange={setNguoiLon} />
        </div>
        <DateRangePicker from={range.from} to={range.to} onChange={setRange} />
        <div className="grid cols-2">
          <Input label="Ghi chú" multiline rows={3} placeholder="Giờ đến dự kiến, yêu cầu thêm…" />
          <div className="grid">
            <SearchInput placeholder="Mã đơn, tên khách, số phòng" aria-label="Tìm kiếm" />
            <Checkbox label="Tôi đồng ý chính sách đặt và hủy phòng" checked={dongY} onChange={(e) => setDongY(e.target.checked)} />
          </div>
        </div>
      </Section>

      <Section title="Tab, breadcrumb" code={`<Tabs value={tab} onChange={setTab} items={[{ value: 'all', label: 'Tất cả', count: 48 }]} />\n<Tabs variant="segmented" … />`}>
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'all', label: 'Tất cả', count: 48 },
            { value: 'cho', label: 'Chờ xác nhận', count: 2 },
            { value: 'xn', label: 'Đã xác nhận', count: 9 },
            { value: 'huy', label: 'Đã hủy', count: 4 },
          ]}
        />
        <Tabs variant="segmented" value={ky} onChange={setKy} items={[{ value: 'ngay', label: 'Ngày' }, { value: 'thang', label: 'Tháng' }, { value: 'nam', label: 'Năm' }]} />
        <Breadcrumb items={[{ label: 'Vận hành lưu trú', to: '/dev/components' }, { label: 'Trả phòng' }]} />
      </Section>

      <Section title="Nhãn trạng thái" code={`<StatusBadge type="booking" status="CHO_XAC_NHAN" />   // bảng nhãn: constants/status.js`}>
        {Object.entries(STATUS).map(([type, map]) => (
          <div key={type} className="row">
            <span className="muted" style={{ width: 80 }}>{type}</span>
            {Object.keys(map).map((code) => (
              <StatusBadge key={code} type={type} status={code} />
            ))}
          </div>
        ))}
      </Section>

      <Section title="Thẻ số liệu" code={`<StatCard label="Doanh thu" value="45.600.000 đ" compare="▲ 12% so với tháng trước" tone="success" />`}>
        <div className="grid cols-4">
          <StatCard label="Doanh thu tháng" value="45.600.000 đ" compare="▲ 12% so với tháng trước" />
          <StatCard label="Công suất phòng" value="72" unit="%" compare="▲ 5 điểm" tone="success" />
          <StatCard label="Số đơn" value={38} unit="đơn" compare="▼ 3 so với tháng trước" tone="warning" />
          <StatCard label="Quá giờ trả (12:00)" value={1} unit="phòng" compare="Cần xử lý ngay" tone="danger" icon={BedDouble} />
        </div>
      </Section>

      <Section title="Bảng và phân trang" code={`<Table rowKey="MaPhong" columns={[{ key, title, render, align }]} data={rows} loading={dangTai} emptyText="…" onRowClick={…} />\n<Pagination page={trang} pageSize={10} total={48} onChange={setTrang} />`}>
        <Table
          rowKey="MaPhong"
          onRowClick={(r) => toast(`Bấm dòng ${r.MaPhong}`)}
          columns={[
            { key: 'MaPhong', title: 'Mã phòng' },
            { key: 'Loai', title: 'Loại phòng' },
            { key: 'SucChua', title: 'Sức chứa', align: 'center' },
            { key: 'Gia', title: 'Giá/đêm', align: 'right', render: (r) => <span className="money">{formatMoney(r.Gia)}</span> },
            { key: 'TrangThai', title: 'Trạng thái', render: (r) => <StatusBadge type="room" status={r.TrangThai} /> },
          ]}
          data={ROOMS}
        />
        <Pagination page={page} pageSize={6} total={48} onChange={setPage} />
        <div className="grid cols-2">
          <Table columns={[{ key: 'a', title: 'Đang tải' }]} data={[]} loading />
          <Table columns={[{ key: 'a', title: 'Bảng rỗng' }]} data={[]} emptyText="Không có đơn phù hợp" />
        </div>
      </Section>

      <Section title="Thẻ, trạng thái rỗng, đang tải">
        <div className="grid cols-3">
          <Card title="Thông tin lưu trú" extra={<Button size="sm" variant="ghost">Sửa</Button>}>
            <dl className="kv">
              <dt>Khách</dt>
              <dd>Nguyễn Văn A</dd>
              <dt>Phòng</dt>
              <dd>P101 – Phòng đôi</dd>
              <dt>Tiền cọc</dt>
              <dd className="money">{formatMoney(600000)}</dd>
            </dl>
          </Card>
          <Card>
            <EmptyState title="Không tìm thấy homestay phù hợp" description="Thử nới rộng ngày hoặc mức giá" action={<Button variant="secondary">Xóa bộ lọc</Button>} />
          </Card>
          <Card title="Đang tải">
            <Skeleton rows={5} />
          </Card>
        </div>
      </Section>

      <Section title="Stepper, dòng thời gian" code={`<Stepper steps={['Chọn phòng', 'Thông tin khách', 'Xác nhận']} current={1} />   // current đếm từ 0\n<Timeline items={[{ time: '11:02', title: 'Lễ tân gửi yêu cầu' }]} />`}>
        <Stepper steps={['Chọn khách', 'Kiểm tra phòng', 'Bảng kê chi phí', 'Thanh toán', 'Hoàn tất']} current={2} />
        <Timeline
          items={[
            { time: '11:02', title: 'Lễ tân gửi yêu cầu kiểm tra' },
            { time: '11:05', title: 'Lê Văn C nhận việc' },
            { time: '11:15', title: 'Có kết quả', description: 'Vỡ 1 ly thủy tinh – đề xuất đền bù 100.000 đ' },
          ]}
        />
      </Section>

      <Section title="Hộp thoại, drawer, thông báo nổi" code={`<Modal open={mo} title="…" onClose={dong} footer={…}>…</Modal>   // variant="drawer" để trượt từ phải\n<ConfirmDialog open danger title="Xóa?" onConfirm={…} onCancel={…} />\ntoast.success('Đã lưu')   toast.error('…')   toast.warning('…')`}>
        <div className="row">
          <Button variant="secondary" onClick={() => setModal(true)}>Mở hộp thoại</Button>
          <Button variant="secondary" onClick={() => setDrawer(true)}>Mở drawer</Button>
          <Button variant="danger-outline" onClick={() => setConfirm(true)}>Hộp thoại xác nhận</Button>
          <Button variant="ghost" onClick={() => toast.success('Đã trả phòng P101 – phòng chuyển sang Chờ dọn')}>Toast thành công</Button>
          <Button variant="ghost" onClick={() => toast.error('Thanh toán không thành công – thử lại hoặc đổi phương thức')}>Toast lỗi</Button>
          <Button variant="ghost" onClick={() => toast.warning('Phí đền bù chưa được duyệt')}>Toast cảnh báo</Button>
        </div>
      </Section>

      <Modal
        open={modal}
        title="Thêm dịch vụ phát sinh"
        onClose={() => setModal(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>Hủy</Button>
            <Button onClick={() => { setModal(false); toast.success('Đã thêm dịch vụ'); }}>Lưu</Button>
          </>
        }
      >
        <Select label="Dịch vụ" required placeholder="Chọn dịch vụ" options={['Thuê xe máy', 'Giặt ủi', 'Ăn sáng']} />
        <NumberStepper label="Số lượng" min={1} max={10} value={1} onChange={() => {}} />
      </Modal>
      <Modal open={drawer} variant="drawer" width={480} title="Đơn DP001" onClose={() => setDrawer(false)} footer={<Button onClick={() => setDrawer(false)}>Đóng</Button>}>
        <StatusBadge type="booking" status="DANG_O" />
        <Timeline items={[{ time: '01/10 20:15', title: 'Đặt phòng' }, { time: '01/10 20:18', title: 'Nộp cọc' }, { time: '01/10 21:02', title: 'Xác nhận' }]} />
      </Modal>
      <ConfirmDialog
        open={confirm}
        danger
        title="Hủy đặt phòng?"
        message="Tiền hoàn dự kiến: 600.000 đ (hủy trước 24 giờ). Khoản hoàn tiền cần chủ homestay phê duyệt."
        confirmText="Xác nhận hủy"
        cancelText="Giữ đơn"
        onConfirm={() => { setConfirm(false); toast.success('Đã gửi yêu cầu hủy'); }}
        onCancel={() => setConfirm(false)}
      />

      <section style={{ marginTop: 32 }}>
        <ChartsDemo />
      </section>
    </div>
  );
}
