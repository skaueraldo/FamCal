"use client";

type Point = { t: number; v: number };

export function Chart({
  points,
  compare,
  height = 220,
}: {
  points: Point[];
  compare?: Point[];
  height?: number;
}) {
  if (points.length < 2) {
    return <div className="chart-empty">Ingen kursdata for perioden.</div>;
  }
  const width = 800;
  const pad = 8;
  const series = [points, compare ?? []].filter((s) => s.length > 1);
  const values = series.flatMap((s) => s.map((p) => p.v));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const t0 = Math.min(...series.flatMap((s) => s.map((p) => p.t)));
  const t1 = Math.max(...series.flatMap((s) => s.map((p) => p.t)));
  const tw = t1 - t0 || 1;

  function path(data: Point[]) {
    return data
      .map((p, i) => {
        const x = pad + ((p.t - t0) / tw) * (width - pad * 2);
        const y = pad + (1 - (p.v - min) / span) * (height - pad * 2);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }

  const up = points[points.length - 1].v >= points[0].v;
  const stroke = up ? "var(--up)" : "var(--down)";

  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img">
      {compare && compare.length > 1 ? (
        <path d={path(compare)} fill="none" stroke="var(--muted)" strokeWidth="1.5" opacity="0.7" />
      ) : null}
      <path d={path(points)} fill="none" stroke={stroke} strokeWidth="2.2" />
    </svg>
  );
}
