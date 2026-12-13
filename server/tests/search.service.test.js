// Người phụ trách: Nguyễn Đức Trọng
// Kiểm thử UC05, UC06 – phần tính toán không cần CSDL (repo và model được mock).

jest.mock('../src/config/db', () => ({ query: jest.fn(), queryOne: jest.fn() }));
jest.mock('../src/services/param.service', () => ({ get: jest.fn(async (ma, def) => def) }));

const searchService = require('../src/services/search.service');

describe('countNights', () => {
  test('2 đêm từ 08/10 đến 10/10', () => {
    expect(searchService.countNights('2026-10-08', '2026-10-10')).toBe(2);
  });
  test('qua tháng', () => {
    expect(searchService.countNights('2026-11-30', '2026-12-02')).toBe(2);
  });
  test('thiếu ngày trả về 0', () => {
    expect(searchService.countNights(null, '2026-12-02')).toBe(0);
  });
});

describe('toArray (cột JSON)', () => {
  test('MySQL trả mảng, MariaDB trả chuỗi', () => {
    expect(searchService.toArray(['Wifi'])).toEqual(['Wifi']);
    expect(searchService.toArray('["Wifi","Bếp ăn"]')).toEqual(['Wifi', 'Bếp ăn']);
    expect(searchService.toArray('hỏng')).toEqual([]);
    expect(searchService.toArray(null)).toEqual([]);
  });
});

describe('search', () => {
  afterEach(() => jest.restoreAllMocks());

  test('ngày trả trước ngày nhận -> SEARCH_INVALID_DATES', async () => {
    await expect(searchService.search({ ngayNhan: '2026-10-10', ngayTra: '2026-10-08' })).rejects.toMatchObject({
      code: 'SEARCH_INVALID_DATES',
    });
  });

  test('tính tổng tiền theo số đêm và tách tiện nghi', async () => {
    const spy = jest.spyOn(searchService.repo, 'searchHomestays').mockResolvedValue({
      total: 1,
      rows: [{ maHomestay: 'HM000001', tenHomestay: 'Góc Nhỏ', tienNghi: '["Wifi"]', giaTu: 600000, soPhongTrong: 2, diemTB: 4.8, soDanhGia: 3 }],
    });
    const { items, meta } = await searchService.search({
      ngayNhan: '2026-10-08',
      ngayTra: '2026-10-10',
      tienNghi: 'Wifi, Bếp ăn',
    });
    expect(spy.mock.calls[0][0].tienNghi).toEqual(['Wifi', 'Bếp ăn']);
    expect(items[0]).toMatchObject({ soDem: 2, tongTien: 1200000, tienNghi: ['Wifi'] });
    expect(meta.total).toBe(1);
  });
});

describe('groupRoomsByType', () => {
  const rooms = [
    { maLoaiPhong: 'LP02', tenLoaiPhong: 'Phòng đôi', maPhong: 'P101', soPhong: 'P101', sucChua: 2, giaMoiDem: 600000, biTrung: 0 },
    { maLoaiPhong: 'LP02', tenLoaiPhong: 'Phòng đôi', maPhong: 'P102', soPhong: 'P102', sucChua: 2, giaMoiDem: 600000, biTrung: 1 },
    { maLoaiPhong: 'LP04', tenLoaiPhong: 'Phòng gia đình', maPhong: 'P201', soPhong: 'P201', sucChua: 6, giaMoiDem: 1200000, biTrung: 0 },
  ];

  test('phòng bị trùng lịch không còn trống', () => {
    const [doi, giaDinh] = searchService.groupRoomsByType(rooms, null);
    expect(doi.soPhongTrong).toBe(1);
    expect(doi.phong.map((p) => p.conTrong)).toEqual([true, false]);
    expect(giaDinh.soPhongTrong).toBe(1);
  });

  test('phòng không đủ sức chứa không còn trống', () => {
    const [doi, giaDinh] = searchService.groupRoomsByType(rooms, 4);
    expect(doi.soPhongTrong).toBe(0);
    expect(giaDinh.soPhongTrong).toBe(1);
  });
});
