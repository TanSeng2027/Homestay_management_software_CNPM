// Người phụ trách: Nguyễn Đức Trọng
// Ảnh homestay: thử ảnh thật trên server, lỗi/không có thì dùng ảnh minh họa có sẵn trong /public.
import { useState } from 'react';
import { imageUrl, placeholderImage } from '../../utils/image';

export default function HomestayImage({ src, seed, index = 0, alt = '', className = '', ...rest }) {
  const [failed, setFailed] = useState(false);
  const url = !src || failed ? placeholderImage(seed, index) : imageUrl(src);
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      className={`hs-img ${className}`}
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
