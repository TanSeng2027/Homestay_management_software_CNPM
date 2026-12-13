// Người phụ trách: Nguyễn Đức Trọng
// MH33 – Kết quả tìm kiếm (UC05). Điều kiện tìm nằm trên URL (/search?diaDiem=...&ngayNhan=...),
// nên F5 hoặc gửi link cho người khác vẫn ra đúng kết quả.
// Bố cục: thanh tóm tắt + "Sửa" | bộ lọc trái | danh sách thẻ ngang | bản đồ ghim giá bên phải.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, MapPin, Pencil, SearchX, Users } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import searchApi from '../../services/searchApi';
import { errorMessage } from '../../constants/errorMessages';
import { formatShortDate } from '../../utils/formatDate';
import { EMPTY_FILTERS, SORT_OPTIONS, readSearch, toApiParams, toQueryString } from '../../utils/searchParams';
import SearchBar from '../../components/homestay/SearchBar';
import FilterPanel from '../../components/homestay/FilterPanel';
import HomestayCard from '../../components/homestay/HomestayCard';
import PriceMap from '../../components/homestay/PriceMap';
import { guestLabel } from '../../components/homestay/GuestPicker';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import Skeleton from '../../components/Skeleton';
import Tabs from '../../components/Tabs';

const PAGE_SIZE = 6;

export default function MH33SearchResultPage() {
  const [params, setParams] = useSearchParams();
  const values = readSearch(params);
  const [editing, setEditing] = useState(false);
  const [activeId, setActiveId] = useState(null);

  const qs = params.toString();
  const { data, loading, error, reload } = useFetch(() => searchApi.search(toApiParams(values, PAGE_SIZE)), [qs]);
  const items = data?.data || [];
  const total = data?.meta?.total || 0;

  // Đổi điều kiện = ghi lại URL; useFetch tự tải lại vì qs đổi.
  const update = (patch, { resetPage = true } = {}) => {
    const next = { ...values, ...patch };
    if (resetPage) next.page = 1;
    setParams(toQueryString(next));
  };
  const resetFilters = () =>
    update({ giaMin: '', giaMax: '', tienNghi: [], soSao: '', loaiPhong: '', sapXep: EMPTY_FILTERS.sapXep });

  // Link sang MH07 mang theo ngày + số khách để trang chi tiết tính sẵn tiền
  const detailSearch = new URLSearchParams(
    Object.fromEntries(
      Object.entries({
        ngayNhan: values.ngayNhan,
        ngayTra: values.ngayTra,
        soNguoiLon: values.soNguoiLon,
        soTreEm: values.soTreEm || '',
      }).filter(([, v]) => v !== '' && v !== undefined),
    ),
  ).toString();

  const dateText =
    values.ngayNhan && values.ngayTra
      ? `${formatShortDate(values.ngayNhan)} – ${formatShortDate(values.ngayTra)}/${values.ngayTra.slice(0, 4)}`
      : 'Chưa chọn ngày';

  return (
    <div className="sr-page">
      {editing ? (
        <SearchBar
          variant="inline"
          initial={values}
          onSearch={(v) => {
            setEditing(false);
            update(v);
          }}
        />
      ) : (
        <div className="sr-summary">
          <div className="sr-summary__text">
            <span><MapPin size={16} aria-hidden /> {values.diaDiem || 'Mọi địa điểm'}</span>
            <span aria-hidden>·</span>
            <span><CalendarDays size={16} aria-hidden /> {dateText}</span>
            <span aria-hidden>·</span>
            <span><Users size={16} aria-hidden /> {guestLabel(values.soNguoiLon, values.soTreEm)}</span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>
            <Pencil size={14} aria-hidden /> Sửa
          </button>
        </div>
      )}

      <div className="sr-toolbar">
        <h1 aria-live="polite">{loading ? 'Đang tìm…' : `${total} homestay phù hợp`}</h1>
        <div className="sr-toolbar__sort">
          <span>Sắp xếp:</span>
          <Tabs variant="segmented" value={values.sapXep} onChange={(sapXep) => update({ sapXep })} items={SORT_OPTIONS} />
        </div>
      </div>

      <div className="sr-layout">
        <FilterPanel values={values} onChange={update} onReset={resetFilters} />

        <div className="sr-list">
          {loading && Array.from({ length: 3 }, (_, i) => <div key={i} className="card"><Skeleton rows={5} /></div>)}

          {!loading && error && (
            <EmptyState
              title="Không tải được kết quả"
              description={errorMessage(error)}
              action={<button type="button" className="btn btn-primary" onClick={reload}>Thử lại</button>}
            />
          )}

          {!loading && !error && items.length === 0 && (
            <div className="card">
              <EmptyState
                icon={SearchX}
                title="Không tìm thấy homestay phù hợp"
                description="Thử nới rộng ngày hoặc mức giá, hoặc bỏ bớt tiện nghi."
                action={<button type="button" className="btn btn-primary" onClick={resetFilters}>Xóa bộ lọc</button>}
              />
            </div>
          )}

          {!loading &&
            !error &&
            items.map((item) => (
              <HomestayCard
                key={item.maHomestay}
                item={item}
                variant="list"
                linkSearch={detailSearch}
                highlighted={activeId === item.maHomestay}
                onHover={setActiveId}
              />
            ))}

          {!loading && total > PAGE_SIZE && (
            <Pagination page={values.page} pageSize={PAGE_SIZE} total={total} onChange={(page) => update({ page }, { resetPage: false })} />
          )}
        </div>

        <div className="sr-map">
          <PriceMap
            items={items}
            activeId={activeId}
            title={values.diaDiem || 'Lâm Đồng'}
            onPinClick={(item) => {
              setActiveId(item.maHomestay);
              document.getElementById(`hs-${item.maHomestay}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
          />
        </div>
      </div>
    </div>
  );
}
