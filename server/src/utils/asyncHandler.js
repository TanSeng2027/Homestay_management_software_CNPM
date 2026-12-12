// Bọc controller async để lỗi được chuyển cho errorHandler chung qua next(err).
module.exports = function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
};
