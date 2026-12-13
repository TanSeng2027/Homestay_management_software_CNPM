// Người phụ trách: Nguyễn Đức Trọng
// Component biểu đồ đường thể hiện dữ liệu biến động theo thời gian.

import { useState } from 'react';
import ChartTooltip from './ChartTooltip';
import {
  getNiceScale,
  getVisibleLabelIndices,
  normalizeChartData,
  useChartWidth,
} from './chartUtils';
import './charts.css';

export default function LineChart({
  data,
  height = 260,
  color = 'var(--chart-1)',
  formatValue = (value) => value,
  title,
  emptyText = 'Chưa có dữ liệu',
  area = true,
}) {
  const { containerRef, width } = useChartWidth();
  const [activeIndex, setActiveIndex] = useState(null);

  const chartData = normalizeChartData(data);

  if (chartData.length === 0) {
    return (
      <div
        ref={containerRef}
        className="chart-container chart-line-chart"
      >
        {title && <h3 className="chart-title">{title}</h3>}

        <div className="chart-empty-state" role="status">
          {emptyText}
        </div>
      </div>
    );
  }

  const chartWidth = Math.max(320, width);
  const chartHeight = Math.max(180, height);

  const margin = {
    top: 20,
    right: 20,
    bottom: 44,
    left: 86,
  };

  const plotLeft = margin.left;
  const plotRight = chartWidth - margin.right;
  const plotTop = margin.top;
  const plotBottom = chartHeight - margin.bottom;

  const plotWidth = plotRight - plotLeft;
  const plotHeight = plotBottom - plotTop;

  const maxValue = Math.max(
    0,
    ...chartData.map((item) => item.giaTri)
  );

  const scale = getNiceScale(maxValue, 4);

  const points = chartData.map((item, index) => {
    const x =
      chartData.length === 1
        ? plotLeft + plotWidth / 2
        : plotLeft + (index / (chartData.length - 1)) * plotWidth;

    const giaTriVe = Math.max(0, item.giaTri);
    const y = plotBottom - (giaTriVe / scale.max) * plotHeight;

    return {
      ...item,
      x,
      y,
    };
  });

  const linePath = points
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`
    )
    .join(' ');

  const areaPath =
    points.length > 0
      ? [
          `M ${points[0].x} ${plotBottom}`,
          ...points.map((point) => `L ${point.x} ${point.y}`),
          `L ${points[points.length - 1].x} ${plotBottom}`,
          'Z',
        ].join(' ')
      : '';

  const visibleLabelIndices = getVisibleLabelIndices(
    chartData.length,
    plotWidth,
    58
  );

  const highestPoint = chartData.reduce((highest, current) =>
    current.giaTri > highest.giaTri ? current : highest
  );

  const activePoint =
    activeIndex !== null ? points[activeIndex] : null;

  const tooltipLeft = activePoint
    ? Math.min(
        Math.max(activePoint.x, 82),
        chartWidth - 82
      )
    : 0;

  const tooltipTop = activePoint
    ? Math.max(plotTop + 28, activePoint.y - 8)
    : 0;

  const chartSummary = [
    title || 'Biểu đồ đường',
    `${chartData.length} điểm dữ liệu`,
    `cao nhất ${formatValue(highestPoint.giaTri)}`,
    `tại ${highestPoint.nhan}`,
  ].join(', ');

  return (
    <div
      ref={containerRef}
      className="chart-container chart-line-chart"
    >
      {title && <h3 className="chart-title">{title}</h3>}

      <div
        className="chart-line-plot"
        onMouseLeave={() => setActiveIndex(null)}
      >
        <svg
          className="chart-svg"
          width={chartWidth}
          height={chartHeight}
          role="img"
          aria-label={chartSummary}
        >
          {/* Đường lưới và nhãn trục Y */}
          <g aria-hidden="true">
            {scale.ticks.map((tick) => {
              const y =
                plotBottom - (tick / scale.max) * plotHeight;

              return (
                <g key={tick}>
                  <line
                    className="chart-grid-line"
                    x1={plotLeft}
                    y1={y}
                    x2={plotRight}
                    y2={y}
                  />

                  <text
                    className="chart-axis-label"
                    x={plotLeft - 10}
                    y={y}
                    textAnchor="end"
                    dominantBaseline="middle"
                  >
                    {formatValue(tick)}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Vùng tô phía dưới đường biểu diễn */}
          {area && (
            <path
              d={areaPath}
              fill={color}
              opacity={0.12}
            />
          )}

          {/* Đường biểu diễn */}
          <path
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Các điểm dữ liệu */}
          {points.map((point, index) => (
            <circle
              key={`${point.nhan}-${index}`}
              cx={point.x}
              cy={point.y}
              r={activeIndex === index ? 5 : 3.5}
              fill={color}
              className="chart-line-point"
            />
          ))}

          {/* Đường dóng theo điểm đang chọn */}
          {activePoint && (
            <line
              className="chart-crosshair"
              x1={activePoint.x}
              y1={plotTop}
              x2={activePoint.x}
              y2={plotBottom}
            />
          )}

          {/* Điểm đang được chọn */}
          {activePoint && (
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r={5}
              fill={color}
              stroke="var(--color-surface)"
              strokeWidth={2}
            />
          )}

          {/* Nhãn trục X */}
          <g aria-hidden="true">
            {points.map((point, index) => {
              if (!visibleLabelIndices.has(index)) {
                return null;
              }

              return (
                <text
                  key={`${point.nhan}-${index}-label`}
                  className="chart-axis-label"
                  x={point.x}
                  y={plotBottom + 26}
                  textAnchor="middle"
                >
                  {point.nhan}
                </text>
              );
            })}
          </g>

          {/* Vùng nhận tương tác rộng hơn điểm dữ liệu */}
          <g>
            {points.map((point, index) => {
              const left =
                index === 0
                  ? plotLeft
                  : (points[index - 1].x + point.x) / 2;

              const right =
                index === points.length - 1
                  ? plotRight
                  : (point.x + points[index + 1].x) / 2;

              return (
                <rect
                  key={`${point.nhan}-${index}-hit`}
                  className="chart-hit-area"
                  x={left}
                  y={plotTop}
                  width={Math.max(1, right - left)}
                  height={plotHeight}
                  tabIndex={0}
                  role="button"
                  aria-label={`${point.nhan}: ${formatValue(point.giaTri)}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                  onBlur={() => setActiveIndex(null)}
                  onClick={() => setActiveIndex(index)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      setActiveIndex(null);
                    }

                    if (
                      event.key === 'Enter' ||
                      event.key === ' '
                    ) {
                      event.preventDefault();
                      setActiveIndex(index);
                    }
                  }}
                />
              );
            })}
          </g>
        </svg>

        <ChartTooltip
          visible={Boolean(activePoint)}
          nhan={activePoint?.nhan || ''}
          giaTri={activePoint?.giaTri}
          formatValue={formatValue}
          left={tooltipLeft}
          top={tooltipTop}
          placement="top"
        />
      </div>

      {/* Bảng dữ liệu dành cho trình đọc màn hình */}
      <table className="chart-sr-only">
        <caption>{title || 'Dữ liệu biểu đồ đường'}</caption>
        <thead>
          <tr>
            <th scope="col">Nhãn</th>
            <th scope="col">Giá trị</th>
          </tr>
        </thead>
        <tbody>
          {chartData.map((item, index) => (
            <tr key={`${item.nhan}-${index}`}>
              <td>{item.nhan}</td>
              <td>{formatValue(item.giaTri)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
