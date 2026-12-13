// Người phụ trách: Nguyễn Đức Trọng
// Hàm định dạng thời gian thông báo theo thời gian tương đối.

const MOT_PHUT = 60 * 1000;
const MOT_GIO = 60 * MOT_PHUT;
const MOT_NGAY = 24 * MOT_GIO;
const BAY_NGAY = 7 * MOT_NGAY;

const themSoKhong = (giaTri) => String(giaTri).padStart(2, '0');

export function formatRelativeTime(thoiGian, thoiDiemHienTai = new Date()) {
  const ngayThongBao = new Date(thoiGian);

  if (Number.isNaN(ngayThongBao.getTime())) {
    return '';
  }

  const chenhlech = thoiDiemHienTai.getTime() - ngayThongBao.getTime();

  if (chenhlech < MOT_PHUT) {
    return 'Vừa xong';
  }

  if (chenhlech < MOT_GIO) {
    const soPhut = Math.floor(chenhlech / MOT_PHUT);
    return `${soPhut} phút trước`;
  }

  if (chenhlech < MOT_NGAY) {
    const soGio = Math.floor(chenhlech / MOT_GIO);
    return `${soGio} giờ trước`;
  }

  if (chenhlech <= BAY_NGAY) {
    const ngayHienTai = new Date(thoiDiemHienTai);
    const dauNgayHienTai = new Date(
      ngayHienTai.getFullYear(),
      ngayHienTai.getMonth(),
      ngayHienTai.getDate()
    );

    const dauNgayThongBao = new Date(
      ngayThongBao.getFullYear(),
      ngayThongBao.getMonth(),
      ngayThongBao.getDate()
    );

    const soNgayLich = Math.floor(
      (dauNgayHienTai.getTime() - dauNgayThongBao.getTime()) / MOT_NGAY
    );

    if (soNgayLich === 1) {
      return 'Hôm qua';
    }

    const soNgay = Math.floor(chenhlech / MOT_NGAY);
    return `${soNgay} ngày trước`;
  }

  return [
    themSoKhong(ngayThongBao.getDate()),
    themSoKhong(ngayThongBao.getMonth() + 1),
    ngayThongBao.getFullYear(),
  ].join('/');
}
