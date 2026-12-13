// Người phụ trách: Nguyễn Đức Trọng
// Gọi API kèm trạng thái đang tải / lỗi, để trang nào cũng hiện đủ 3 trạng thái: Skeleton, lỗi, có dữ liệu.
//
//   const { data, loading, error, reload } = useFetch(() => bookingApi.get(id), [id]);
//   if (loading) return <Skeleton rows={6} />;
//   if (error) return <EmptyState title="Không tải được dữ liệu" description={getErrorMessage(error)} />;
import { useCallback, useEffect, useRef, useState } from 'react';

export default function useFetch(fetcher, deps = [], { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(null);
  const requestId = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current();
      if (id === requestId.current) setData(result);
    } catch (err) {
      if (id === requestId.current) setError(err);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps do trang truyền vào
  }, [enabled, run, ...deps]);

  return { data, loading, error, reload: run, setData };
}
