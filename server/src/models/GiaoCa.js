module.exports = (sequelize, DataTypes) => {
  const GiaoCa = sequelize.define(
    'GiaoCa',
    {
      MaGC: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      MaCa: { type: DataTypes.STRING(10), allowNull: false },
      Ngay: { type: DataTypes.DATEONLY, allowNull: false },
      NguoiBanGiao: { type: DataTypes.STRING(10), allowNull: false }, // MaNV
      NguoiNhan: { type: DataTypes.STRING(10), allowNull: false },
      TienMatHeThong: { type: DataTypes.INTEGER, allowNull: false },
      TienMatThucDem: { type: DataTypes.INTEGER, allowNull: false },
      ChenhLech: { type: DataTypes.INTEGER, allowNull: false },
      NoiDung: { type: DataTypes.TEXT, allowNull: false },
      GiaiTrinh: { type: DataTypes.TEXT },
      TomTat: { type: DataTypes.JSON, allowNull: false, defaultValue: {} }, // số liệu ca do hệ thống tổng hợp
      TrangThai: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'CHO_XAC_NHAN' }, // DA_NHAN | SAI_LECH
      ThoiGianNhan: { type: DataTypes.DATE },
      GhiChuNguoiNhan: { type: DataTypes.STRING(500) },
    },
    { tableName: 'GiaoCa', timestamps: true, createdAt: 'ThoiGianGui', updatedAt: 'NgayCapNhat' },
  );
  GiaoCa.associate = (m) => {
    GiaoCa.belongsTo(m.CaTruc, { foreignKey: 'MaCa', as: 'ca' });
    GiaoCa.belongsTo(m.NhanVien, { foreignKey: 'NguoiBanGiao', as: 'banGiao' });
    GiaoCa.belongsTo(m.NhanVien, { foreignKey: 'NguoiNhan', as: 'nhan' });
  };
  return GiaoCa;
};
