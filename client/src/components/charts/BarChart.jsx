// Người phụ trách: Nguyễn Đức Trọng
// Component biểu đồ cột dọc và thanh ngang cho dữ liệu phân loại.
// Prop `max` (tùy chọn): cố định đầu trục giá trị, VD max={100} cho dữ liệu phần trăm.

import { useState } from 'react';
import ChartTooltip from './ChartTooltip';
import {
  getNiceScale,
  getVisibleLabelIndices,
  normalizeChartData,
  truncateChartLabel,
  useChartWidth,
} from './chartUtils';
import './charts.css';

export default function BarChart({
  data,
  height = 260,
  color = 'var(--chart-1)',
  formatValue = (value) => value,
  title,
  emptyText = 'Chưa có dữ liệu',
  horizontal = false,
  max,
}) {
  const { containerRef, width } = useChartWidth();
  const [activeIndex, setActiveIndex] = useState(null);

  const chartData = normalizeChartData(data);

  if (chartData.length === 0) {
    return (
      <div
        ref={containerRef}
        className="chart-container chart-bar-chart"
      >
        {title && <h3 className="chart-title">{title}</h3>}

        <div className="chart-empty-state" role="status">
          {emptyText}
        </div>
      </div>
    );
  }

  const chartWidth = Math.max(320, width);

  const maxValue = Math.max(
    0,
    ...chartData.map((item) => item.giaTri)
  );

  const highestItem = chartData.reduce((highest, current) =>
    current.giaTri > highest.giaTri ? current : highest
  );

  const chartSummary = [
    title || 'Biểu đồ cột',
    `${chartData.length} hạng mục`,
    `cao nhất ${formatValue(highestItem.giaTri)}`,
    `tại ${highestItem.nhan}`,
  ].join(', ');

  if (horizontal) {
    const chartHeight = Math.max(
      height,
      20 + 38 + chartData.length * 38
    );

    const margin = {
      top: 20,
      right: 28,
      bottom: 38,
      left: Math.min(220, Math.max(120, chartWidth * 0.24)),
    };

    const plotLeft = margin.left;
    const plotRight = chartWidth - margin.right;
    const plotTop = margin.top;
    const plotBottom = chartHeight - margin.bottom;

    const plotWidth = plotRight - plotLeft;
    const plotHeight = plotBottom - plotTop;

    // Chừa khoảng trống bên phải cho nhãn giá trị cuối thanh.
    const scale = max ? getNiceScale(max, 4) : getNiceScale(maxValue * 1.3, 4);

    const rowHeight = plotHeight / chartData.length;
    const barHeight = Math.min(24, rowHeight * 0.62);

    const bars = chartData.map((item, index) => {
      const centerY = plotTop + (index + 0.5) * rowHeight;
      const barWidth = (Math.max(0, item.giaTri) / scale.max) * plotWidth;
      const barY = centerY - barHeight / 2;
      const barEnd = plotLeft + barWidth;

      return {
        ...item,
        centerY,
        barY,
        barWidth,
        barEnd,
      };
    });

    const activeBar =
      activeIndex !== null ? bars[activeIndex] : null;

    const tooltipLeft = activeBar
      ? Math.min(
          Math.max(activeBar.barEnd, plotLeft + 40),
          chartWidth - 82
        )
      : 0;

    const tooltipTop = activeBar
      ? activeBar.centerY - 8
      : 0;

    const maxLabelChars = Math.max(
      5,
      Math.floor((margin.left - 20) / 6.2)
    );

    return (
      <div
        ref={containerRef}
        className="chart-container chart-bar-chart"
      >
        {title && <h3 className="chart-title">{title}</h3>}

        <div
          className="chart-bar-plot"
          onMouseLeave={() => setActiveIndex(null)}
        >
          <svg
            className="chart-svg"
            width={chartWidth}
            height={chartHeight}
            role="img"
            aria-label={chartSummary}
          >
            {/* Đường lưới và trục giá trị */}
            <g aria-hidden="true">
              {scale.ticks.map((tick) => {
                const x =
                  plotLeft + (tick / scale.max) * plotWidth;

                return (
                  <g key={tick}>
                    <line
                      className="chart-grid-line chart-grid-vertical"
                      x1={x}
                      y1={plotTop}
                      x2={x}
                      y2={plotBottom}
                    />

                    <text
                      className="chart-axis-label"
                      x={x}
                      y={plotBottom + 24}
                      textAnchor="middle"
                    >
                      {formatValue(tick)}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Nhãn và thanh ngang */}
            {bars.map((bar, index) => (
              <g key={`${bar.nhan}-${index}`}>
                <text
                  className="chart-axis-label chart-horizontal-label"
                  x={plotLeft - 12}
                  y={bar.centerY}
                  textAnchor="end"
                  dominantBaseline="middle"
                >
                  <title>{bar.nhan}</title>
                  {truncateChartLabel(bar.nhan, maxLabelChars)}
                </text>

                <rect
                  className="chart-bar-shape"
                  x={plotLeft}
                  y={bar.barY}
                  width={bar.barWidth}
                  height={barHeight}
                  rx={4}
                  fill={color}
                  opacity={activeIndex === index ? 0.82 : 1}
                />

                {/* Giá trị ở cuối thanh */}
                <text
                  className="chart-bar-value"
                  x={bar.barEnd + 8}
                  y={bar.centerY}
                  textAnchor="start"
                  dominantBaseline="middle"
                >
                  {formatValue(bar.giaTri)}
                </text>
              </g>
            ))}

            {/* Vùng nhận tương tác theo từng hàng */}
            <g>
              {bars.map((bar, index) => (
                <rect
                  key={`${bar.nhan}-${index}-hit`}
                  className="chart-hit-area"
                  x={plotLeft}
                  y={plotTop + index * rowHeight}
                  width={plotWidth}
                  height={rowHeight}
                  tabIndex={0}
                  role="button"
                  aria-label={`${bar.nhan}: ${formatValue(bar.giaTri)}`}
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
              ))}
            </g>
          </svg>

          <ChartTooltip
            visible={Boolean(activeBar)}
            nhan={activeBar?.nhan || ''}
            giaTri={activeBar?.giaTri}
            formatValue={formatValue}
            left={tooltipLeft}
            top={tooltipTop}
            placement="top"
          />
        </div>

        <table className="chart-sr-only">
          <caption>{title || 'Dữ liệu biểu đồ thanh ngang'}</caption>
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

  // Chế độ biểu đồ cột dọc.
  const chartHeight = Math.max(180, height);

  const margin = {
    top: 20,
    right: 20,
    bottom: 54,
    left: 86,
  };

  const plotLeft = margin.left;
  const plotRight = chartWidth - margin.right;
  const plotTop = margin.top;
  const plotBottom = chartHeight - margin.bottom;

  const plotWidth = plotRight - plotLeft;
  const plotHeight = plotBottom - plotTop;

  const scale = getNiceScale(max || maxValue, 4);
  const bandWidth = plotWidth / chartData.length;

  const barWidth = Math.max(
    1,
    Math.min(56, bandWidth - 2, bandWidth * 0.72)
  );

  const bars = chartData.map((item, index) => {
    const barHeight =
      (Math.max(0, item.giaTri) / scale.max) * plotHeight;

    const barX =
      plotLeft +
      index * bandWidth +
      (bandWidth - barWidth) / 2;

    const barY = plotBottom - barHeight;
    const centerX = barX + barWidth / 2;

    return {
      ...item,
      barX,
      barY,
      barHeight,
      centerX,
    };
  });

  const visibleLabelIndices = getVisibleLabelIndices(
    chartData.length,
    plotWidth,
    76
  );

  const activeBar =
    activeIndex !== null ? bars[activeIndex] : null;

  const tooltipLeft = activeBar
    ? Math.min(
        Math.max(activeBar.centerX, 82),
        chartWidth - 82
      )
    : 0;

  const tooltipTop = activeBar
    ? Math.max(plotTop + 28, activeBar.barY - 8)
    : 0;

  const maxLabelChars = Math.max(
    5,
    Math.floor((bandWidth - 10) / 7)
  );

  return (
    <div
      ref={containerRef}
      className="chart-container chart-bar-chart"
    >
      {title && <h3 className="chart-title">{title}</h3>}

      <div
        className="chart-bar-plot"
        onMouseLeave={() => setActiveIndex(null)}
      >
        <svg
          className="chart-svg"
          width={chartWidth}
          height={chartHeight}
          role="img"
          aria-label={chartSummary}
        >
          {/* Đường lưới và trục Y */}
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

          {/* Các cột dữ liệu */}
          {bars.map((bar, index) => (
            <g key={`${bar.nhan}-${index}`}>
              <rect
                className="chart-bar-shape"
                x={bar.barX}
                y={bar.barY}
                width={barWidth}
                height={Math.max(0, bar.barHeight)}
                rx={4}
                fill={color}
                opacity={activeIndex === index ? 0.82 : 1}
              />
            </g>
          ))}

          {/* Nhãn trục X */}
          <g aria-hidden="true">
            {bars.map((bar, index) => {
              if (!visibleLabelIndices.has(index)) {
                return null;
              }

              return (
                <text
                  key={`${bar.nhan}-${index}-label`}
                  className="chart-axis-label"
                  x={bar.centerX}
                  y={plotBottom + 24}
                  textAnchor="middle"
                >
                  <title>{bar.nhan}</title>
                  {truncateChartLabel(bar.nhan, maxLabelChars)}
                </text>
              );
            })}
          </g>

          {/* Vùng nhận tương tác theo từng cột */}
          <g>
            {bars.map((bar, index) => (
              <rect
                key={`${bar.nhan}-${index}-hit`}
                className="chart-hit-area"
                x={plotLeft + index * bandWidth}
                y={plotTop}
                width={bandWidth}
                height={plotHeight}
                tabIndex={0}
                role="button"
                aria-label={`${bar.nhan}: ${formatValue(bar.giaTri)}`}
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
            ))}
          </g>
        </svg>

        <ChartTooltip
          visible={Boolean(activeBar)}
          nhan={activeBar?.nhan || ''}
          giaTri={activeBar?.giaTri}
          formatValue={formatValue}
          left={tooltipLeft}
          top={tooltipTop}
          placement="top"
        />
      </div>

      <table className="chart-sr-only">
        <caption>{title || 'Dữ liệu biểu đồ cột dọc'}</caption>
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
