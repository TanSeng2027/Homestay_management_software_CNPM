// Người phụ trách: Nguyễn Đức Trọng
// Tạo thông báo cho khách từ chính các đơn đặt phòng của tài khoản đang đăng nhập (MH36).
// Hệ thống chưa có bảng ThongBao, nên thông báo được suy ra từ trạng thái đơn:
//   chờ xác nhận, đã xác nhận, nhắc lịch nhận phòng, tiền cọc, đang lưu trú, mời đánh giá, đã hủy.
// Mỗi tài khoản chỉ thấy thông báo về đơn của mình; tài khoản mới chưa đặt phòng thì chưa có thông báo.
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';

const MOT_NGAY = 24 * 60 * 60 * 1000;

/** 'YYYY-MM-DD' (giờ địa phương) của một Date */
function ngayCuaThoiDiem(d) {
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Thời điểm ISO lúc 'gio' (HH:mm) của ngày 'YYYY-MM-DD' theo giờ máy */
function thoiDiemCuaNgay(ngay, gio = '00:00') {
  const [y, m, d] = String(ngay).slice(0, 10).split('-').map(Number);
  const [hh, mm] = String(gio).split(':').map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0).toISOString();
}

/** Số ngày từ hôm nay tới ngày 'YYYY-MM-DD' (0 = hôm nay, 1 = ngày mai, âm = đã qua) */
function soNgayToi(ngay, now) {
  const homNay = Date.parse(`${ngayCuaThoiDiem(now)}T00:00:00Z`);
  return Math.round((Date.parse(`${String(ngay).slice(0, 10)}T00:00:00Z`) - homNay) / MOT_NGAY);
}

const tenHomestay = (don) => don?.phong?.homestay?.TenHomestay || 'Góc Nhỏ';
const linkDon = (maDP) => `/don-cua-toi/${maDP}`;

/**
 * @param {object}   p
 * @param {object[]} p.sapToi    đơn tab Sắp tới (CHO_XAC_NHAN, DA_XAC_NHAN, DANG_O)
 * @param {object[]} p.hoanTat   đơn tab Đã hoàn tất
 * @param {object[]} p.daHuy     đơn tab Đã hủy
 * @param {Set<string>} p.duocDanhGia  mã đơn hoàn tất còn được đánh giá (UC24)
 * @param {Date}     p.now
 * @returns {object[]} [{ id, loai, tieuDe, moTa, thoiGian, daDoc, link }]
 */
export function taoThongBaoKhach({ sapToi = [], hoanTat = [], daHuy = [], duocDanhGia = new Set(), now = new Date() }) {
  const ds = [];
  const them = (tb) => ds.push({ daDoc: false, ...tb });

  sapToi.forEach((don) => {
    const { MaDP: ma, MaTT: tt } = don;
    const homestay = tenHomestay(don);
    const gioNhan = don?.phong?.homestay?.GioNhanPhong || '14:00';
    const ngayNhan = formatDate(don.NgayNhan);

    if (tt === 'CHO_XAC_NHAN') {
      them({
        id: `${ma}-CHO_XAC_NHAN`,
        loai: 'DAT_PHONG',
        tieuDe: `Đơn ${ma} đang chờ xác nhận`,
        moTa: `${homestay}, nhận phòng ${ngayNhan}. Lễ tân sẽ xác nhận đơn sớm nhất.`,
        thoiGian: don.NgayTao,
        link: linkDon(ma),
      });
    }

    if (tt === 'DA_XAC_NHAN') {
      them({
        id: `${ma}-DA_XAC_NHAN`,
        loai: 'DAT_PHONG',
        tieuDe: `Đơn ${ma} đã được xác nhận`,
        moTa: `${homestay} đã xác nhận đơn của bạn, nhận phòng ${ngayNhan}.`,
        thoiGian: don.NgayXacNhan || don.NgayCapNhat || don.NgayTao,
        link: linkDon(ma),
      });
      const conLai = soNgayToi(don.NgayNhan, now);
      if (conLai === 0 || conLai === 1) {
        them({
          id: `${ma}-NHAC_LICH`,
          loai: 'DAT_PHONG',
          tieuDe: `Nhắc lịch: nhận phòng ${conLai === 0 ? 'hôm nay' : 'ngày mai'} lúc ${gioNhan}`,
          moTa: `${homestay} – đơn ${ma}. Nhớ mang CCCD khi nhận phòng.`,
          // Nhắc lúc 8:00 sáng nay (nếu chưa tới 8:00 thì tính là vừa xong)
          thoiGian: new Date(Math.min(Date.parse(thoiDiemCuaNgay(ngayCuaThoiDiem(now), '08:00')), now.getTime())).toISOString(),
          link: linkDon(ma),
        });
      }
    }

    if (tt === 'CHO_XAC_NHAN' || tt === 'DA_XAC_NHAN') {
      const daThu = Number(don.tienCocDaThu) || 0;
      const coc = Number(don.TienCoc) || 0;
      if (daThu <= 0 && coc > 0) {
        them({
          id: `${ma}-CHO_COC`,
          loai: 'THANH_TOAN',
          tieuDe: `Thanh toán tiền cọc cho đơn ${ma}`,
          moTa: `Cần đặt cọc ${formatMoney(coc)} để giữ phòng tại ${homestay}.`,
          thoiGian: don.NgayTao,
          link: `/thanh-toan/${ma}`,
        });
      } else if (daThu > 0) {
        them({
          id: `${ma}-DA_COC`,
          loai: 'THANH_TOAN',
          tieuDe: `Đã nhận tiền cọc ${formatMoney(daThu)} – đơn ${ma}`,
          moTa: `Góc Nhỏ đã ghi nhận tiền cọc cho đơn ${ma} tại ${homestay}.`,
          thoiGian: don.NgayCapNhat || don.NgayTao,
          link: linkDon(ma),
        });
      }
    }

    if (tt === 'DANG_O') {
      them({
        id: `${ma}-DANG_O`,
        loai: 'DAT_PHONG',
        tieuDe: `Chào mừng bạn đến ${homestay}`,
        moTa: `Bạn đang lưu trú (đơn ${ma}), trả phòng ngày ${formatDate(don.NgayTra)}.`,
        thoiGian: thoiDiemCuaNgay(don.NgayNhan, gioNhan),
        link: linkDon(ma),
      });
    }
  });

  hoanTat
    .filter((don) => duocDanhGia.has(don.MaDP))
    .forEach((don) => {
      const homestay = tenHomestay(don);
      them({
        id: `${don.MaDP}-MOI_DANH_GIA`,
        loai: 'DANH_GIA',
        tieuDe: `Hãy đánh giá kỳ lưu trú tại ${homestay}`,
        moTa: `Đơn ${don.MaDP} – bạn có 14 ngày sau ngày trả phòng để gửi đánh giá.`,
        thoiGian: thoiDiemCuaNgay(don.NgayTra, '12:00'),
        link: `/reviews/new/${don.MaDP}`,
      });
    });

  daHuy.forEach((don) => {
    const hoan = Number(don.TienHoanDuKien) || 0;
    them({
      id: `${don.MaDP}-DA_HUY`,
      loai: hoan > 0 ? 'THANH_TOAN' : 'DAT_PHONG',
      tieuDe: `Đơn ${don.MaDP} đã được hủy`,
      moTa: hoan > 0 ? `Khoản hoàn dự kiến ${formatMoney(hoan)} đang chờ phê duyệt.` : `${tenHomestay(don)} – đơn không có khoản hoàn.`,
      thoiGian: don.NgayHuy || don.NgayCapNhat || don.NgayTao,
      link: linkDon(don.MaDP),
    });
  });

  return ds;
}

/** Đơn hoàn tất có ngày trả trong vòng 'soNgay' ngày gần đây (chỉ những đơn này mới cần hỏi quyền đánh giá) */
export function donHoanTatGanDay(hoanTat = [], now = new Date(), soNgay = 14) {
  return hoanTat.filter((don) => {
    const n = soNgayToi(don.NgayTra, now);
    return n <= 0 && n >= -soNgay;
  });
}
