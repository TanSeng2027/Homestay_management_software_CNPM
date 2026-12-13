module.exports = (sequelize, DataTypes) => {
  const NhanVien = sequelize.define(
    'NhanVien',
    {
      MaNV: { type: DataTypes.STRING(10), primaryKey: true }, // NV000001
      MaND: { type: DataTypes.STRING(10), unique: true }, // tài khoản đăng nhập (Sang)
      HoTen: { type: DataTypes.STRING(100), allowNull: false },
      ChucVu: { type: DataTypes.STRING(30), allowNull: false }, // LE_TAN, BUONG_PHONG, PHUC_VU, KE_TOAN, QUAN_LY
      SoDienThoai: { type: DataTypes.STRING(15) },
      Email: { type: DataTypes.STRING(150) },
      NgayVaoLam: { type: DataTypes.DATEONLY },
      DangLamViec: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'NhanVien', timestamps: true, createdAt: 'NgayTao', updatedAt: 'NgayCapNhat' },
  );
  NhanVien.associate = (m) => {
    NhanVien.hasMany(m.PhanCa, { foreignKey: 'MaNV', as: 'phanCas' });
  };
  return NhanVien;
};
