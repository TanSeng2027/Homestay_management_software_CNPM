module.exports = (sequelize, DataTypes) => {
  const HoaDon = sequelize.define(
    'HoaDon',
    {
      MaHD: { type: DataTypes.STRING(10), primaryKey: true }, // HD000001
      MaHoSo: { type: DataTypes.STRING(10), allowNull: false },
      MaDP: { type: DataTypes.STRING(10), allowNull: false },
      TienPhong: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      TienDichVu: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      TienDenBu: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      TamTinh: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      GiamGiaDeXuat: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      GiamGia: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 }, // phần giảm đã được tính
      LyDoGiamGia: { type: DataTypes.STRING(255) },
      TrangThaiGiamGia: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'KHONG' },
      TienCocTru: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      ThucThu: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 }, // âm = phải hoàn lại khách
      MaTT: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'CHO_THANH_TOAN' },
      GhiChu: { type: DataTypes.STRING(500) },
      TenCongTy: { type: DataTypes.STRING(200) },
      MaSoThue: { type: DataTypes.STRING(20) },
      DiaChiXuatHD: { type: DataTypes.STRING(255) },
      NguoiLap: { type: DataTypes.STRING(10) },
      NgayThanhToan: { type: DataTypes.DATE },
    },
    { tableName: 'HoaDon', timestamps: true, createdAt: 'NgayLap', updatedAt: 'NgayCapNhat' },
  );

  HoaDon.associate = (m) => {
    HoaDon.belongsTo(m.HoSoLuuTru, { foreignKey: 'MaHoSo', as: 'hoSo' });
    HoaDon.belongsTo(m.DatPhong, { foreignKey: 'MaDP', as: 'datPhong' });
    HoaDon.hasMany(m.ChiTietHoaDon, { foreignKey: 'MaHD', as: 'chiTiets' });
    HoaDon.hasMany(m.GiaoDichThanhToan, { foreignKey: 'MaHD', as: 'giaoDichs' });
  };

  return HoaDon;
};
