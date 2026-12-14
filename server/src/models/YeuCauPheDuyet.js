// Yêu cầu chờ chủ homestay duyệt: HOAN_TIEN, DEN_BU, GIAM_GIA, GIA_HAN, VAT_TU, DOI_CA…
module.exports = (sequelize, DataTypes) => {
  const YeuCauPheDuyet = sequelize.define(
    'YeuCauPheDuyet',
    {
      MaYC: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      Loai: { type: DataTypes.STRING(20), allowNull: false },
      MaThamChieu: { type: DataTypes.STRING(20), allowNull: false }, // MaDP, MaLS, MaHD, MaHoSo, MaVT…
      SoTien: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      LyDo: { type: DataTypes.STRING(500), allowNull: false },
      DuLieu: { type: DataTypes.JSON }, // thông tin thêm theo loại (số lượng vật tư, ngày đổi ca…)
      NguoiDeXuat: { type: DataTypes.STRING(10) },
      TrangThai: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'CHO_DUYET' },
      NguoiDuyet: { type: DataTypes.STRING(10) },
      YKien: { type: DataTypes.STRING(500) },
      ThoiGianDuyet: { type: DataTypes.DATE },
      TrangThaiXuLy: { type: DataTypes.STRING(20) }, // việc sau duyệt, ví dụ hoàn tiền: CHO_XU_LY | DA_XU_LY
      LichSu: { type: DataTypes.JSON, allowNull: false, defaultValue: [] }, // [{ thoiGian, hanhDong, nguoi, ghiChu }]
    },
    {
      tableName: 'YeuCauPheDuyet',
      timestamps: true,
      createdAt: 'NgayTao',
      updatedAt: 'NgayCapNhat',
      indexes: [{ fields: ['TrangThai', 'Loai'] }, { fields: ['Loai', 'MaThamChieu'] }],
    },
  );
  return YeuCauPheDuyet;
};
