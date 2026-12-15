// MH25 – Báo cáo doanh thu và thuế (UC23, BM06)
import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import BarChart from '../../components/charts/BarChart';
import { toast } from '../../components/Toast';
import reportApi from '../../services/reportApi';
import formatMoney, { formatMoneyShort } from '../../utils/formatMoney';
import formatDateTime from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';
import exportCsv from '../../utils/exportCsv';
import { todayStr } from '../../utils/dateOnly';
import useAuth from '../../hooks/useAuth';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/pages.css';

const pct = (v) => `${Number(v).toLocaleString('vi-VN')}%`;
const DEFAULT_VALUE = { NGAY: todayStr(), THANG: todayStr().slice(0, 7), NAM: todayStr().slice(0, 4) };

export default function MH25RevenueReportPage() {
  const { can } = useAuth();
  // Chốt báo cáo thuế ghi dữ liệu nên cần quyền thêm báo cáo (lễ tân); quản trị viên chỉ xem
  const canLock = can(CN.BAO_CAO, ACTION.THEM);
  const [loai, setLoai] = useState('TAX'); // REVENUE | TAX
  const [ky, setKy] = useState('THANG');
  const [giaTri, setGiaTri] = useState(DEFAULT_VALUE.THANG);
  const [query, setQuery] = useState({ loai: 'TAX', ky: 'THANG', giaTri: DEFAULT_VALUE.THANG });
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    setData(null);
    const call = query.loai === 'TAX' ? reportApi.tax : reportApi.revenue;
    call(query.ky, query.giaTri)
      .then(({ data: res }) => setData(res.data))
      .catch((err) => {
        toast.error(getErrorMessage(err));
        setData({ rows: [], tong: {} });
      });
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  async function lock() {
    try {
      await reportApi.saveTax(query.ky, query.giaTri);
      toast.success('Đã chốt báo cáo thuế kỳ này');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const isTax = query.loai === 'TAX';
  const total = isTax ? data?.tong || {} : { doanhThu: data?.tong || 0 };

  function exportExcel() {
    const header = isTax ? ['Hạng mục', 'Doanh thu', 'Thuế suất GTGT (%)', 'Thuế GTGT', 'Thuế suất TNCN (%)', 'Thuế TNCN', 'Tổng thuế'] : ['Hạng mục', 'Doanh thu'];
    const rows = data.rows.map((r) => (isTax ? [r.tenHangMuc, r.doanhThu, r.thueSuatGTGT, r.thueGTGT, r.thueSuatTNCN, r.thueTNCN, r.tongThue] : [r.tenHangMuc, r.doanhThu]));
    rows.push(isTax ? ['Tổng cộng', total.doanhThu, '', total.thueGTGT, '', total.thueTNCN, total.tongThue] : ['Tổng cộng', total.doanhThu]);
    exportCsv(`bao-cao-${isTax ? 'thue' : 'doanh-thu'}-${query.giaTri}.csv`, header, rows);
  }

  const inputType = { NGAY: 'date', THANG: 'month', NAM: 'number' }[ky];
  const num = { textAlign: 'right', padding: '10px 8px', borderBottom: '1px solid #F1F5F9', fontVariantNumeric: 'tabular-nums' };
  const cell = { padding: '10px 8px', borderBottom: '1px solid #F1F5F9' };

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Tài chính &amp; báo cáo</span>
          <span>Doanh thu &amp; thuế</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Báo cáo doanh thu và thuế</h1>
          <p className="print-only muted" style={{ margin: 0 }}>
            Homestay Góc Nhỏ{data?.nhan ? ` · ${data.nhan}` : ''} · In lúc {formatDateTime(new Date())}
          </p>
          <div className="pg-actions">
            <Button variant="secondary" disabled={!data?.rows?.length} onClick={exportExcel} title="Tệp CSV, mở được bằng Excel">Xuất CSV (Excel)</Button>
            <Button variant="secondary" disabled={!data?.rows?.length} onClick={() => window.print()}>Xuất PDF</Button>
          </div>
        </div>
      </div>

      <Card className="no-print">
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <div>
            <div className="muted" style={{ marginBottom: 6 }}>Loại báo cáo</div>
            <div className="row" style={{ gap: 6 }}>
              <button type="button" className={`chip ${loai === 'REVENUE' ? 'active' : ''}`} onClick={() => setLoai('REVENUE')}>Doanh thu</button>
              <button type="button" className={`chip ${loai === 'TAX' ? 'active' : ''}`} onClick={() => setLoai('TAX')}>Nghĩa vụ thuế</button>
            </div>
          </div>
          <div>
            <div className="muted" style={{ marginBottom: 6 }}>Kỳ</div>
            <div className="row" style={{ gap: 6 }}>
              {[['NGAY', 'Ngày'], ['THANG', 'Tháng'], ['NAM', 'Năm']].map(([v, l]) => (
                <button key={v} type="button" className={`chip ${ky === v ? 'active' : ''}`} onClick={() => { setKy(v); setGiaTri(DEFAULT_VALUE[v]); }}>{l}</button>
              ))}
            </div>
          </div>
          <div style={{ width: 180 }}>
            <Input type={inputType} value={giaTri} onChange={(e) => setGiaTri(e.target.value)} />
          </div>
          <Button onClick={() => setQuery({ loai, ky, giaTri })}>Xem báo cáo</Button>
        </div>
      </Card>

      {!data ? (
        <Skeleton rows={10} />
      ) : !data.rows?.length ? (
        <EmptyState title="Kỳ này chưa có hóa đơn" description="Doanh thu tính theo hóa đơn đã thanh toán trong kỳ." />
      ) : (
        <>
          <Card title={`Doanh thu theo hạng mục – ${data.nhan}`}>
            <BarChart data={data.bieuDo} height={220} formatValue={formatMoneyShort} />
          </Card>
          {isTax && data.daChot?.coPhatSinh && (
            <div className="alert alert-warning" role="status">
              Bản chốt lúc {formatDateTime(data.daChot.ngayLap)}: doanh thu {formatMoney(data.daChot.tongDoanhThu)}, thuế GTGT {formatMoney(data.daChot.tongThueGTGT)}, thuế TNCN {formatMoney(data.daChot.tongThueTNCN)}.
              {' '}Bảng dưới là số liệu hiện tại, đã có hóa đơn phát sinh sau khi chốt.
            </div>
          )}
          <Card
            title={isTax ? `Nghĩa vụ thuế – ${data.nhan}` : `Doanh thu – ${data.nhan}`}
            extra={
              isTax &&
              (data.daChot ? (
                <span className="row" style={{ gap: 8 }}>
                  <span className="muted">Đã chốt lúc {formatDateTime(data.daChot.ngayLap)}</span>
                  {data.daChot.coPhatSinh && canLock && query.ky !== 'NGAY' && (
                    <Button size="sm" variant="secondary" onClick={lock}>Chốt lại</Button>
                  )}
                </span>
              ) : (
                canLock && query.ky !== 'NGAY' && <Button size="sm" variant="secondary" onClick={lock}>Chốt báo cáo kỳ này</Button>
              ))
            }
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ color: '#64748B' }}>
                  <th style={{ ...cell, textAlign: 'left' }}>Hạng mục doanh thu</th>
                  <th style={num}>Doanh thu</th>
                  {isTax && (
                    <>
                      <th style={num}>Thuế suất GTGT</th>
                      <th style={num}>Thuế GTGT</th>
                      <th style={num}>Thuế suất TNCN</th>
                      <th style={num}>Thuế TNCN</th>
                      <th style={num}>Tổng thuế phải nộp</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.maHangMuc}>
                    <td style={cell}>{r.tenHangMuc}</td>
                    <td style={num}>{formatMoney(r.doanhThu)}</td>
                    {isTax && (
                      <>
                        <td style={num}>{pct(r.thueSuatGTGT)}</td>
                        <td style={num}>{formatMoney(r.thueGTGT)}</td>
                        <td style={num}>{pct(r.thueSuatTNCN)}</td>
                        <td style={num}>{formatMoney(r.thueTNCN)}</td>
                        <td style={num}>{formatMoney(r.tongThue)}</td>
                      </>
                    )}
                  </tr>
                ))}
                <tr style={{ fontWeight: 700 }}>
                  <td style={cell}>Tổng cộng</td>
                  <td style={num}>{formatMoney(total.doanhThu)}</td>
                  {isTax && (
                    <>
                      <td style={num} />
                      <td style={num}>{formatMoney(total.thueGTGT)}</td>
                      <td style={num} />
                      <td style={num}>{formatMoney(total.thueTNCN)}</td>
                      <td style={num}>{formatMoney(total.tongThue)}</td>
                    </>
                  )}
                </tr>
              </tbody>
            </table>
            <p className="muted">
              {data.soHoaDon} hóa đơn đã thanh toán{data.giamGiaDaTru ? `; đã trừ giảm giá ${formatMoney(data.giamGiaDaTru)} chia theo tỷ lệ các hạng mục` : ''}. Thuế suất lấy theo bảng hạng mục doanh thu.
            </p>
          </Card>
        </>
      )}
    </div>
  );
}
