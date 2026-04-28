import "./Skeleton.css";

// Reusable skeleton loader — used while data is fetching
export const SkeletonCard = () => (
  <div className="skeleton-card">
    <div className="skeleton-line w-60" />
    <div className="skeleton-line w-40" />
    <div className="skeleton-line w-80" />
  </div>
);

export const SkeletonRow = () => (
  <div className="skeleton-row">
    <div className="skeleton-line w-30" />
    <div className="skeleton-line w-20" />
    <div className="skeleton-line w-25" />
  </div>
);