// Một dòng nhập hoặc xuất kho. Các dòng cùng phiếu chung MaPhieu.
module.exports = (sequelize, DataTypes) => {
  const GiaoDichVatTu = sequelize.define(
    'GiaoDichVatTu',
    {
      MaGDVT: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      MaPhieu: { type: DataTypes.STRING(20), allowNull: false }, // PN000001 / PX000001
      Loai: { type: DataTypes.STRING(10), allowNull: false }, // NHAP | XUAT
      MaVT: { type: DataTypes.STRING(10), allowNull: false },
      SoLuong: { type: DataTypes.INTEGER, allowNull: false },
      DonGia: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      MaPhong: { type: DataTypes.INTEGER }, // xuất cho phòng
      NhaCungCap: { type: DataTypes.STRING(150) },
      GhiChu: { type: DataTypes.STRING(255) },
      NguoiThucHien: { type: DataTypes.STRING(10) },
      ThoiGian: { type: DataTypes.DATE, allowNull: false },
    },
    { tableName: 'GiaoDichVatTu', timestamps: false, indexes: [{ fields: ['MaVT'] }, { fields: ['ThoiGian'] }] },
  );
  GiaoDichVatTu.associate = (m) => {
    GiaoDichVatTu.belongsTo(m.VatTu, { foreignKey: 'MaVT', as: 'vatTu' });
    GiaoDichVatTu.belongsTo(m.Phong, { foreignKey: 'MaPhong', as: 'phong' });
  };
  return GiaoDichVatTu;
};
