module.exports = (sequelize, DataTypes) => {
  const ChiTietHoaDon = sequelize.define(
    'ChiTietHoaDon',
    {
      MaCTHD: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      MaHD: { type: DataTypes.STRING(10), allowNull: false },
      STT: { type: DataTypes.INTEGER, allowNull: false },
      LoaiKhoan: { type: DataTypes.STRING(20), allowNull: false }, // TIEN_PHONG, DICH_VU, DEN_BU
      TenKhoan: { type: DataTypes.STRING(200), allowNull: false },
      DonVi: { type: DataTypes.STRING(30) },
      SoLuong: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      DonGia: { type: DataTypes.INTEGER, allowNull: false },
      ThanhTien: { type: DataTypes.INTEGER, allowNull: false },
      MaHangMuc: { type: DataTypes.STRING(20) }, // hạng mục doanh thu, Nam dùng cho báo cáo
      GhiChu: { type: DataTypes.STRING(255) },
    },
    { tableName: 'ChiTietHoaDon', timestamps: false },
  );

  ChiTietHoaDon.associate = (m) => {
    ChiTietHoaDon.belongsTo(m.HoaDon, { foreignKey: 'MaHD', as: 'hoaDon' });
  };

  return ChiTietHoaDon;
};
