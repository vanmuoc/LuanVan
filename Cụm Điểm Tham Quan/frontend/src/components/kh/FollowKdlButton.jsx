import { FavoriteToggleButton } from './FavoriteToggleButton';

/** Nút Theo dõi / Bỏ theo dõi Khu du lịch (đồng bộ cột khudulich.kdl_theodoi ở BE). */
export function FollowKdlButton({ slug, count = 0, className = '' }) {
  return (
    <FavoriteToggleButton
      type="khu-du-lich"
      slug={slug}
      count={count}
      mode="follow"
      className={className}
    />
  );
}
