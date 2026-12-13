// Một nhân viên trực một ca trong một ngày; kèm giờ chấm công vào/ra.
module.exports = (sequelize, DataTypes) => {
  const PhanCa = sequelize.define(
    'PhanCa',
    {
      MaPC: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      MaNV: { type: DataTypes.STRING(10), allowNull: false },
      MaCa: { type: DataTypes.STRING(10), allowNull: false },
      Ngay: { type: DataTypes.DATEONLY, allowNull: false },
      GioVao: { type: DataTypes.DATE },
      GioRa: { type: DataTypes.DATE },
      TrangThaiChamCong: { type: DataTypes.STRING(20) }, // DUNG_GIO | DI_TRE | VANG
      NguoiPhan: { type: DataTypes.STRING(10) },
    },
    { tableName: 'PhanCa', timestamps: false, indexes: [{ unique: true, fields: ['MaNV', 'MaCa', 'Ngay'] }, { fields: ['Ngay'] }] },
  );
  PhanCa.associate = (m) => {
    PhanCa.belongsTo(m.NhanVien, { foreignKey: 'MaNV', as: 'nhanVien' });
    PhanCa.belongsTo(m.CaTruc, { foreignKey: 'MaCa', as: 'ca' });
  };
  return PhanCa;
};
