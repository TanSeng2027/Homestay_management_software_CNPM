// Người phụ trách: Nguyễn Đức Trọng
// MH06 – Trang chủ (UC05): banner + thanh tìm kiếm nổi, bộ lọc bên trái, lưới homestay 3 cột.
// Bấm "Tìm phòng" chuyển sang MH33 (/search?...) kèm điều kiện trên URL.
// Bộ lọc bên trái lọc ngay danh sách homestay trên trang chủ.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BadgePercent, MapPinned, ShieldCheck, SearchX } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import searchApi from '../../services/searchApi';
import { errorMessage } from '../../constants/errorMessages';
import { EMPTY_FILTERS, toApiParams, toQueryString } from '../../utils/searchParams';
import SearchBar from '../../components/homestay/SearchBar';
import FilterPanel from '../../components/homestay/FilterPanel';
import HomestayCard from '../../components/homestay/HomestayCard';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';

const PAGE_SIZE = 9;

const PERKS = [
  { icon: ShieldCheck, title: 'Homestay đã kiểm duyệt', text: 'Chỉ hiển thị homestay được quản trị viên duyệt thông tin và hình ảnh.' },
  { icon: BadgePercent, title: 'Cọc 50%, hủy miễn phí', text: 'Hủy trước 24 giờ được hoàn 100% tiền cọc.' },
  { icon: MapPinned, title: 'Ngay trung tâm Đà Lạt', text: 'Dễ đi chợ đêm, hồ Xuân Hương và các đồi chè.' },
];

export default function MH06HomePage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS });

  const { data, loading, error, reload } = useFetch(
    () => searchApi.search(toApiParams(filters, PAGE_SIZE)),
    [filters.giaMin, filters.giaMax, filters.tienNghi.join(','), filters.soSao, filters.loaiPhong, filters.page],
  );
  const items = data?.data || [];
  const total = data?.meta?.total || 0;

  const changeFilter = (patch) => setFilters((f) => ({ ...f, ...patch, page: 1 }));
  const resetFilters = () => setFilters({ ...EMPTY_FILTERS });

  const goSearch = (values) => navigate(`/search?${toQueryString(values)}`);

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-hero__bg" aria-hidden>
          <img src="/images/homestay/placeholder-6.svg" alt="" />
        </div>
        <div className="home-hero__text">
          <span className="home-hero__eyebrow">Homestay Góc Nhỏ · Đà Lạt</span>
          <h1>Tìm một góc nhỏ bình yên giữa phố núi</h1>
          <p>Đặt phòng nhanh, xem phòng trống theo ngày, cọc 50% và hủy miễn phí trước 24 giờ.</p>
        </div>
      </section>

      <div className="home-search">
        <SearchBar initial={EMPTY_FILTERS} onSearch={goSearch} />
      </div>

      <section className="home-section" aria-labelledby="home-list-title">
        <div className="home-section__head">
          <div>
            <h2 id="home-list-title">Homestay nổi bật</h2>
            <p>{loading ? 'Đang tải…' : `${total} homestay đang nhận khách`}</p>
          </div>
        </div>

        <div className="results-layout">
          <FilterPanel values={filters} onChange={changeFilter} onReset={resetFilters} showRoomType={false} freeCancel={false} />

          <div>
            {loading && (
              <div className="results-grid results-grid--loading" aria-busy="true">
                {Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton-card" />)}
              </div>
            )}

            {!loading && error && (
              <EmptyState
                title="Không tải được danh sách homestay"
                description={errorMessage(error)}
                action={<button type="button" className="btn btn-primary" onClick={reload}>Thử lại</button>}
              />
            )}

            {!loading && !error && items.length === 0 && (
              <EmptyState
                icon={SearchX}
                title="Không tìm thấy homestay phù hợp"
                description="Thử nới rộng ngày hoặc mức giá"
                action={<button type="button" className="btn btn-secondary" onClick={resetFilters}>Xóa bộ lọc</button>}
              />
            )}

            {!loading && !error && items.length > 0 && (
              <>
                <div className="results-grid">
                  {items.map((item) => <HomestayCard key={item.maHomestay} item={item} />)}
                </div>
                {total > PAGE_SIZE && (
                  <Pagination page={filters.page} pageSize={PAGE_SIZE} total={total} onChange={(page) => setFilters((f) => ({ ...f, page }))} />
                )}
              </>
            )}
          </div>
        </div>
      </section>

      <section className="home-section home-perks" aria-label="Vì sao chọn Góc Nhỏ">
        {PERKS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="home-perk">
            <span className="home-perk__icon"><Icon size={22} aria-hidden /></span>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
