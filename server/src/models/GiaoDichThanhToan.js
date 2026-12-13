module.exports = (sequelize, DataTypes) => {
  const GiaoDichThanhToan = sequelize.define(
    'GiaoDichThanhToan',
    {
      MaGD: { type: DataTypes.STRING(30), primaryKey: true }, // TXN-20261010-089
      MaHD: { type: DataTypes.STRING(10) },
      MaDP: { type: DataTypes.STRING(10) },
      MaLoaiGD: { type: DataTypes.STRING(20), allowNull: false }, // THU_COC, THANH_TOAN, HOAN_TIEN
      MaPT: { type: DataTypes.STRING(20), allowNull: false }, // TIEN_MAT, CHUYEN_KHOAN, VI_DIEN_TU
      SoTien: { type: DataTypes.INTEGER, allowNull: false }, // luôn dương, chiều tiền theo MaLoaiGD
      ThoiGian: { type: DataTypes.DATE, allowNull: false },
      NoiDung: { type: DataTypes.STRING(255) },
      NguoiThu: { type: DataTypes.STRING(10) },
      TrangThaiDoiSoat: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'CHO_DOI_SOAT' },
      GhiChuDoiSoat: { type: DataTypes.STRING(500) },
    },
    {
      tableName: 'GiaoDichThanhToan',
      timestamps: false,
      indexes: [{ fields: ['MaDP'] }, { fields: ['MaHD'] }, { fields: ['ThoiGian'] }],
    },
  );

  GiaoDichThanhToan.associate = (m) => {
    GiaoDichThanhToan.belongsTo(m.HoaDon, { foreignKey: 'MaHD', as: 'hoaDon' });
    GiaoDichThanhToan.belongsTo(m.DatPhong, { foreignKey: 'MaDP', as: 'datPhong' });
    GiaoDichThanhToan.belongsTo(m.PhuongThucThanhToan, { foreignKey: 'MaPT', as: 'phuongThuc' });
    GiaoDichThanhToan.belongsTo(m.LoaiGiaoDich, { foreignKey: 'MaLoaiGD', as: 'loai' });
  };

  return GiaoDichThanhToan;
};
