module.exports = (sequelize, DataTypes) => {
  const ChiTietThueDoanhThu = sequelize.define(
    'ChiTietThueDoanhThu',
    {
      MaCT: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      MaBC: { type: DataTypes.INTEGER, allowNull: false },
      MaHangMuc: { type: DataTypes.STRING(20), allowNull: false },
      DoanhThu: { type: DataTypes.INTEGER, allowNull: false },
      ThueSuatGTGT: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
      ThueGTGT: { type: DataTypes.INTEGER, allowNull: false },
      ThueSuatTNCN: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
      ThueTNCN: { type: DataTypes.INTEGER, allowNull: false },
    },
    { tableName: 'ChiTietThueDoanhThu', timestamps: false },
  );
  ChiTietThueDoanhThu.associate = (m) => {
    ChiTietThueDoanhThu.belongsTo(m.ThueDoanhThu, { foreignKey: 'MaBC', as: 'baoCao' });
    ChiTietThueDoanhThu.belongsTo(m.HangMucDoanhThu, { foreignKey: 'MaHangMuc', as: 'hangMuc' });
  };
  return ChiTietThueDoanhThu;
};
