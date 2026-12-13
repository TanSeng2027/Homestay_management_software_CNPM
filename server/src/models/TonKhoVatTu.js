module.exports = (sequelize, DataTypes) => {
  const TonKhoVatTu = sequelize.define(
    'TonKhoVatTu',
    {
      MaVT: { type: DataTypes.STRING(10), primaryKey: true },
      SoLuongTon: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    { tableName: 'TonKhoVatTu', timestamps: true, createdAt: false, updatedAt: 'NgayCapNhat' },
  );
  TonKhoVatTu.associate = (m) => {
    TonKhoVatTu.belongsTo(m.VatTu, { foreignKey: 'MaVT', as: 'vatTu' });
  };
  return TonKhoVatTu;
};
