// Hạng mục doanh thu và thuế suất (hộ kinh doanh nộp thuế GTGT, TNCN theo tỷ lệ % trên doanh thu).
module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'HangMucDoanhThu',
    {
      MaHangMuc: { type: DataTypes.STRING(20), primaryKey: true }, // TIEN_PHONG, AN_UONG, THUE_XE, GIAT_UI, TOUR, DEN_BU, KHAC
      TenHangMuc: { type: DataTypes.STRING(100), allowNull: false },
      ThueSuatGTGT: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0 }, // %
      ThueSuatTNCN: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0 }, // %
      ThuTu: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    { tableName: 'HangMucDoanhThu', timestamps: false },
  );
