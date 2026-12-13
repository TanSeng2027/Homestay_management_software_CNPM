// Người phụ trách: Nguyễn Đức Trọng
// Các hàm tiện ích tính toán và hook dùng chung cho các biểu đồ.

import { useEffect, useRef, useState } from 'react';

export function normalizeChartData(data) {
  if (!Array.isArray(data)) {
    return [];
  }

  return data
    .filter(
      (item) =>
        item &&
        item.nhan !== undefined &&
        typeof item.giaTri === 'number' &&
        Number.isFinite(item.giaTri)
    )
    .map((item) => ({
      nhan: String(item.nhan),
      giaTri: item.giaTri,
    }));
}

export function getNiceScale(maxValue, targetIntervals = 4) {
  const giaTriLonNhat =
    Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 1;

  const soKhoang = Math.max(2, targetIntervals);
  const buocTho = giaTriLonNhat / soKhoang;

  const bac = Math.floor(Math.log10(buocTho));
  const donVi = 10 ** bac;
  const phanLe = buocTho / donVi;

  let phanLeDep = 1;

  if (phanLe <= 1) {
    phanLeDep = 1;
  } else if (phanLe <= 2) {
    phanLeDep = 2;
  } else if (phanLe <= 2.5) {
    phanLeDep = 2.5;
  } else if (phanLe <= 5) {
    phanLeDep = 5;
  } else {
    phanLeDep = 10;
  }

  const step = phanLeDep * donVi;
  const max = Math.max(step, Math.ceil(giaTriLonNhat / step) * step);
  const soVach = Math.round(max / step);

  const ticks = Array.from({ length: soVach + 1 }, (_, index) =>
    Number((index * step).toPrecision(12))
  );

  return {
    min: 0,
    max,
    step,
    ticks,
  };
}

export function getVisibleLabelIndices(
  count,
  availableWidth,
  minLabelWidth = 60
) {
  if (count <= 0) {
    return new Set();
  }

  const maxLabels = Math.max(
    2,
    Math.floor(availableWidth / minLabelWidth)
  );

  if (count <= maxLabels) {
    return new Set(Array.from({ length: count }, (_, index) => index));
  }

  const step = Math.ceil((count - 1) / (maxLabels - 1));
  const indices = [];

  for (let index = 0; index < count; index += step) {
    indices.push(index);
  }

  if (indices[indices.length - 1] !== count - 1) {
    indices.push(count - 1);
  }

  return new Set(indices);
}

export function truncateChartLabel(value, maxChars = 18) {
  const label = String(value);

  if (label.length <= maxChars) {
    return label;
  }

  if (maxChars <= 1) {
    return '…';
  }

  return `${label.slice(0, maxChars - 1)}…`;
}

export function getMonthCalendarInfo(thang) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(thang || ''));

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);

  if (month < 1 || month > 12) {
    return null;
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDay = new Date(year, month - 1, 1).getDay();

  // JavaScript: CN = 0, T2 = 1, ..., T7 = 6.
  // Chuyển thành: T2 = 0, ..., CN = 6.
  const offset = (firstDay + 6) % 7;

  const weekCount = Math.ceil((offset + daysInMonth) / 7);

  return {
    year,
    month,
    daysInMonth,
    offset,
    weekCount,
  };
}

export function useChartWidth(initialWidth = 640) {
  const containerRef = useRef(null);
  const [width, setWidth] = useState(initialWidth);

  useEffect(() => {
    const element = containerRef.current;

    if (!element) {
      return undefined;
    }

    const capNhatChieuRong = () => {
      const measuredWidth = element.getBoundingClientRect().width;

      if (measuredWidth > 0) {
        const nextWidth = Math.round(measuredWidth);

        setWidth((currentWidth) =>
          currentWidth === nextWidth ? currentWidth : nextWidth
        );
      }
    };

    capNhatChieuRong();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', capNhatChieuRong);

      return () => {
        window.removeEventListener('resize', capNhatChieuRong);
      };
    }

    const observer = new ResizeObserver(() => {
      capNhatChieuRong();
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, []);

  return {
    containerRef,
    width,
  };
}
