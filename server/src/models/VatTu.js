module.exports = (sequelize, DataTypes) => {
  const VatTu = sequelize.define(
    'VatTu',
    {
      MaVT: { type: DataTypes.STRING(10), primaryKey: true }, // VT01
      TenVT: { type: DataTypes.STRING(150), allowNull: false },
      MaLoaiVT: { type: DataTypes.STRING(20), allowNull: false },
      DonViTinh: { type: DataTypes.STRING(30), allowNull: false },
      NguongToiThieu: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      DonGia: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 }, // giá nhập gần nhất
      DangDung: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'VatTu', timestamps: false },
  );
  VatTu.associate = (m) => {
    VatTu.belongsTo(m.LoaiVatTu, { foreignKey: 'MaLoaiVT', as: 'loai' });
    VatTu.hasOne(m.TonKhoVatTu, { foreignKey: 'MaVT', as: 'tonKho' });
  };
  return VatTu;
};
