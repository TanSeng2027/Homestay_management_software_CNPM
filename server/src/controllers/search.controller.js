// Người phụ trách: Nguyễn Đức Trọng
// Controller module search: UC05 tìm homestay, UC06 xem chi tiết homestay.

const searchService = require('../services/search.service');
const { asyncHandler } = require('../middlewares/errorHandler');

// GET /api/homestays?diaDiem&ngayNhan&ngayTra&soKhach&giaMin&giaMax&tienNghi&soSao&loaiPhong&sapXep&page&pageSize
const search = asyncHandler(async (req, res) => {
  const { items, meta } = await searchService.search(req.query);
  res.json({ data: items, meta });
});

// GET /api/homestays/:id?ngayNhan&ngayTra&soKhach
const detail = asyncHandler(async (req, res) => {
  res.json({ data: await searchService.getDetail(req.params.id, req.query) });
});

module.exports = { search, detail };
