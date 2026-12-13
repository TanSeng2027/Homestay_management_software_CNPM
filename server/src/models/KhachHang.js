module.exports = (sequelize, DataTypes) => {
  const KhachHang = sequelize.define(
    'KhachHang',
    {
      MaKH: { type: DataTypes.STRING(10), primaryKey: true }, // KH000001
      MaND: { type: DataTypes.STRING(10), unique: true }, // null với khách vãng lai chưa có tài khoản
      HoTen: { type: DataTypes.STRING(100), allowNull: false },
      SoDienThoai: { type: DataTypes.STRING(15), allowNull: false },
      Email: { type: DataTypes.STRING(150) },
      CCCD: { type: DataTypes.STRING(20) },
      QuocTich: { type: DataTypes.STRING(50), defaultValue: 'Việt Nam' },
      GhiChu: { type: DataTypes.STRING(500) },
    },
    { tableName: 'KhachHang', timestamps: true, createdAt: 'NgayTao', updatedAt: 'NgayCapNhat' },
  );

  KhachHang.associate = (m) => {
    KhachHang.hasMany(m.DatPhong, { foreignKey: 'MaKH', as: 'datPhongs' });
  };

  return KhachHang;
};
