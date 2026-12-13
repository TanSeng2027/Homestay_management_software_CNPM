module.exports = (sequelize, DataTypes) => {
  const Homestay = sequelize.define(
    'Homestay',
    {
      MaHomestay: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      TenHomestay: { type: DataTypes.STRING(150), allowNull: false },
      DiaChi: { type: DataTypes.STRING(255), allowNull: false },
      KhuVuc: { type: DataTypes.STRING(100) }, // ví dụ "Đà Lạt", dùng cho tìm kiếm
      MoTa: { type: DataTypes.TEXT },
      GioNhanPhong: { type: DataTypes.STRING(5), allowNull: false, defaultValue: '14:00' },
      GioTraPhong: { type: DataTypes.STRING(5), allowNull: false, defaultValue: '12:00' },
      Hotline: { type: DataTypes.STRING(20) },
      TienNghi: { type: DataTypes.JSON, allowNull: false, defaultValue: [] }, // ['WIFI', 'BEP_AN', ...]
      HinhAnh: { type: DataTypes.JSON, allowNull: false, defaultValue: [] }, // [{ duongDan, laAnhBia }]
      MaChuSoHuu: { type: DataTypes.STRING(10) }, // MaND của Chủ Homestay
      TrangThaiDuyet: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'NHAP' },
      LyDoTuChoi: { type: DataTypes.STRING(500) },
      NgayGuiDuyet: { type: DataTypes.DATE },
    },
    { tableName: 'Homestay', timestamps: true, createdAt: 'NgayTao', updatedAt: 'NgayCapNhat' },
  );

  Homestay.associate = (m) => {
    Homestay.hasMany(m.LoaiPhong, { foreignKey: 'MaHomestay', as: 'loaiPhongs' });
    Homestay.hasMany(m.Phong, { foreignKey: 'MaHomestay', as: 'phongs' });
  };

  return Homestay;
};
