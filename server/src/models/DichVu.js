module.exports = (sequelize, DataTypes) => {
  const DichVu = sequelize.define(
    'DichVu',
    {
      MaDV: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      TenDV: { type: DataTypes.STRING(150), allowNull: false },
      NhomDV: { type: DataTypes.STRING(20), allowNull: false }, // AN_UONG, DI_CHUYEN, GIAT_UI, TOUR, KHAC
      DonViTinh: { type: DataTypes.STRING(30), allowNull: false },
      DonGia: { type: DataTypes.INTEGER, allowNull: false },
      MaHangMuc: { type: DataTypes.STRING(20), allowNull: false }, // hạng mục doanh thu cho báo cáo thuế
      MoTa: { type: DataTypes.STRING(500) },
      HinhAnh: { type: DataTypes.STRING(255) },
      DangCungCap: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'DichVu', timestamps: false },
  );

  DichVu.associate = (m) => {
    DichVu.hasMany(m.SuDungDichVu, { foreignKey: 'MaDV', as: 'suDungs' });
  };

  return DichVu;
};
