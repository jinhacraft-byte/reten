export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`font-stationery text-[19px] font-medium tracking-[0.14em] text-ink ${className}`}>
      RE<span className="text-point">:</span>TEN
    </span>
  );
}
