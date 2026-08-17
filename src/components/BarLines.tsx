/**
 * Bar lines. A ruler running the height of a section — four measures wide,
 * ticked top and bottom. This is the grid the layout is actually built on,
 * left visible on purpose.
 */
export function BarLines({ count = 4 }: { count?: number }) {
  return (
    <div className="barlines" aria-hidden="true">
      {Array.from({ length: count - 1 }, (_, i) => (
        <i key={i} style={{ left: `${((i + 1) / count) * 100}%` }} />
      ))}
    </div>
  );
}
