module.exports = (sequelize, DataTypes) => {
  const HoSoLuuTru = sequelize.define(
    'HoSoLuuTru',
    {
      MaHoSo: { type: DataTypes.STRING(10), primaryKey: true }, // HS000001
      MaDP: { type: DataTypes.STRING(10), allowNull: false, unique: true },
      MaPhong: { type: DataTypes.INTEGER, allowNull: false }, // phòng thực tế khi nhận
      MaKH: { type: DataTypes.STRING(10), allowNull: false },
      GioNhanThucTe: { type: DataTypes.DATE, allowNull: false },
      GioTraThucTe: { type: DataTypes.DATE },
      CCCDDoiChieu: { type: DataTypes.STRING(20), allowNull: false },
      SoDemTinhTien: { type: DataTypes.INTEGER }, // null = theo đơn; đặt khi khách trả sớm
      GhiChu: { type: DataTypes.TEXT },
      NguoiNhanPhong: { type: DataTypes.STRING(10) },
      NguoiTraPhong: { type: DataTypes.STRING(10) },
      TrangThai: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'DANG_LUU_TRU' },
    },
    { tableName: 'HoSoLuuTru', timestamps: true, createdAt: 'NgayTao', updatedAt: 'NgayCapNhat' },
  );

  HoSoLuuTru.associate = (m) => {
    HoSoLuuTru.belongsTo(m.DatPhong, { foreignKey: 'MaDP', as: 'datPhong' });
    HoSoLuuTru.belongsTo(m.Phong, { foreignKey: 'MaPhong', as: 'phong' });
    HoSoLuuTru.belongsTo(m.KhachHang, { foreignKey: 'MaKH', as: 'khachHang' });
    HoSoLuuTru.hasMany(m.SuDungDichVu, { foreignKey: 'MaHoSo', as: 'dichVus' });
    HoSoLuuTru.hasMany(m.LichSuDonPhong, { foreignKey: 'MaHoSo', as: 'lichSuDonPhongs' });
    HoSoLuuTru.hasMany(m.HoaDon, { foreignKey: 'MaHoSo', as: 'hoaDons' });
  };

  return HoSoLuuTru;
};
