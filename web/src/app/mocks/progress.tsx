/** Which screen you're on, along the top. */
export function Progress({ index, count }: { index: number; count: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-5 top-[calc(env(safe-area-inset-top)+1rem)] z-20 flex gap-1">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`h-[3px] flex-1 ${i <= index ? "bg-white" : "bg-white/30"}`} />
      ))}
    </div>
  );
}
