// Người phụ trách: Nguyễn Đức Trọng
// Component lịch nhiệt thể hiện công suất phòng theo từng ngày trong tháng.

import { useState } from 'react';
import ChartTooltip from './ChartTooltip';
import {
  getMonthCalendarInfo,
  useChartWidth,
} from './chartUtils';
import './charts.css';

export default function HeatmapCalendar({
  data,
  thang,
  formatValue = (value) => `${value}%`,
}) {
  const { containerRef, width } = useChartWidth();
  const [tooltip, setTooltip] = useState(null);

  const monthInfo = getMonthCalendarInfo(thang);

  const chartWidth = Math.max(320, width);

  if (!monthInfo) {
    return (
      <div
        ref={containerRef}
        className="chart-container chart-heatmap-calendar"
      >
        <div className="chart-empty-state" role="status">
          Tháng không hợp lệ. Vui lòng sử dụng định dạng YYYY-MM.
        </div>
      </div>
    );
  }

  const validData = Array.isArray(data)
    ? data.filter(
        (item) =>
          item &&
          typeof item.ngay === 'string' &&
          Number.isFinite(item.giaTri)
      )
    : [];

  const dataMap = new Map(
    validData.map((item) => [
      item.ngay,
      Math.min(100, Math.max(0, item.giaTri)),
    ])
  );

  const calendarDays = Array.from(
    { length: monthInfo.daysInMonth },
    (_, index) => {
      const day = index + 1;

      const ngay = [
        monthInfo.year,
        String(monthInfo.month).padStart(2, '0'),
        String(day).padStart(2, '0'),
      ].join('-');

      const coDuLieu = dataMap.has(ngay);

      return {
        ngay,
        day,
        giaTri: coDuLieu ? dataMap.get(ngay) : null,
        coDuLieu,
        viTri: monthInfo.offset + index,
      };
    }
  );

  if (validData.length === 0) {
    return (
      <div
        ref={containerRef}
        className="chart-container chart-heatmap-calendar"
      >
        <h3 className="chart-title">
          Tháng {monthInfo.month}/{monthInfo.year}
        </h3>

        <div className="chart-empty-state" role="status">
          Chưa có dữ liệu
        </div>
      </div>
    );
  }

  const cellGap = 6;
  const cellSize = Math.min(
    44,
    (chartWidth - 24 - cellGap * 6) / 7
  );

  const gridWidth = cellSize * 7 + cellGap * 6;
  const startX = (chartWidth - gridWidth) / 2;

  const gridTop = 32;

  const chartHeight =
    gridTop +
    monthInfo.weekCount * cellSize +
    (monthInfo.weekCount - 1) * cellGap +
    12;

  const weekdayLabels = [
    'T2',
    'T3',
    'T4',
    'T5',
    'T6',
    'T7',
    'CN',
  ];

  const maxDay = calendarDays.reduce(
    (highest, current) => {
      if (!current.coDuLieu) {
        return highest;
      }

      if (!highest || current.giaTri > highest.giaTri) {
        return current;
      }

      return highest;
    },
    null
  );

  const chartSummary = [
    `Lịch nhiệt công suất phòng tháng ${monthInfo.month}/${monthInfo.year}`,
    `có dữ liệu ${calendarDays.filter((item) => item.coDuLieu).length} ngày`,
    maxDay
      ? `cao nhất ${formatValue(maxDay.giaTri)} ngày ${maxDay.ngay}`
      : '',
  ]
    .filter(Boolean)
    .join(', ');


  const hienTooltip = (item, column, row) => {
    const left =
      startX +
      column * (cellSize + cellGap) +
      cellSize / 2;

    const cellTop =
      gridTop + row * (cellSize + cellGap);

    setTooltip({
      ngay: item.ngay,
      giaTri: item.giaTri,
      khongCoDuLieu: !item.coDuLieu,
      left,
      top:
        row === 0
          ? cellTop + cellSize
          : cellTop - 4,
      placement: row === 0 ? 'bottom' : 'top',
    });
  };

  return (
    <div
      ref={containerRef}
      className="chart-container chart-heatmap-calendar"
      onMouseLeave={() => setTooltip(null)}
    >
      <h3 className="chart-title">
        Tháng {monthInfo.month}/{monthInfo.year}
      </h3>

      <div className="chart-heatmap-wrap">
        <svg
          className="chart-svg chart-heatmap-svg"
          width={chartWidth}
          height={chartHeight}
          role="img"
          aria-label={chartSummary}
        >
          {/* Tiêu đề các ngày trong tuần */}
          <g aria-hidden="true">
            {weekdayLabels.map((label, index) => {
              const x =
                startX +
                index * (cellSize + cellGap) +
                cellSize / 2;

              return (
                <text
                  key={label}
                  className="chart-heatmap-weekday"
                  x={x}
                  y={16}
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {label}
                </text>
              );
            })}
          </g>

          {/* Các ô ngày trong tháng */}
          {calendarDays.map((item) => {
            const column = item.viTri % 7;
            const row = Math.floor(item.viTri / 7);

            const x =
              startX + column * (cellSize + cellGap);

            const y =
              gridTop + row * (cellSize + cellGap);

            const intensity = item.coDuLieu
              ? 8 + (item.giaTri / 100) * 82
              : 0;

            const cellColor = item.coDuLieu
              ? `color-mix(in srgb, var(--chart-1) ${intensity}%, var(--color-surface))`
              : 'var(--color-gray-light)';

            const textColor =
              item.coDuLieu && item.giaTri >= 62
                ? 'var(--color-surface)'
                : 'var(--color-text)';

            const giaTriHienThi = item.coDuLieu
              ? formatValue(item.giaTri)
              : 'Chưa có dữ liệu';

            const ariaLabel = `${item.ngay}, ${giaTriHienThi}`;

            return (
              <g key={item.ngay}>
                <rect
                  className="chart-heatmap-cell"
                  x={x}
                  y={y}
                  width={cellSize}
                  height={cellSize}
                  rx={4}
                  fill={cellColor}
                  tabIndex={0}
                  role="button"
                  aria-label={ariaLabel}
                  onMouseEnter={() =>
                    hienTooltip(item, column, row)
                  }
                  onFocus={() =>
                    hienTooltip(item, column, row)
                  }
                  onBlur={() => setTooltip(null)}
                  onClick={() =>
                    hienTooltip(item, column, row)
                  }
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      setTooltip(null);
                    }

                    if (
                      event.key === 'Enter' ||
                      event.key === ' '
                    ) {
                      event.preventDefault();
                      hienTooltip(item, column, row);
                    }
                  }}
                />

                <text
                  className="chart-heatmap-day"
                  x={x + cellSize / 2}
                  y={y + cellSize / 2}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={textColor}
                  pointerEvents="none"
                >
                  {item.day}
                </text>
              </g>
            );
          })}
        </svg>

        <ChartTooltip
          visible={Boolean(tooltip)}
          nhan={
            tooltip
              ? tooltip.ngay.split('-').reverse().join('/')
              : ''
          }
          giaTri={tooltip?.giaTri}
          formatValue={formatValue}
          khongCoDuLieu={tooltip?.khongCoDuLieu}
          left={tooltip?.left || 0}
          top={tooltip?.top || 0}
          placement={tooltip?.placement || 'top'}
        />
      </div>

      {/* Thang chú thích màu */}
      <div
        className="chart-heatmap-legend"
        aria-label="Thang màu công suất từ 0 phần trăm đến 100 phần trăm"
      >
        <span>0%</span>

        <div className="chart-heatmap-legend-gradient" />

        <span>100%</span>
      </div>

      {/* Bảng dữ liệu dành cho trình đọc màn hình */}
      <table className="chart-sr-only">
        <caption>
          Công suất phòng tháng {monthInfo.month}/{monthInfo.year}
        </caption>
        <thead>
          <tr>
            <th scope="col">Ngày</th>
            <th scope="col">Công suất</th>
          </tr>
        </thead>
        <tbody>
          {calendarDays.map((item) => (
            <tr key={item.ngay}>
              <td>{item.ngay}</td>
              <td>
                {item.coDuLieu
                  ? formatValue(item.giaTri)
                  : 'Chưa có dữ liệu'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

    </div>
  );
}
