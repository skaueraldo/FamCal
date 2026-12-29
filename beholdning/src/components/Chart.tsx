"use client";

import { useMemo, useRef, useState } from "react";

export type Point = { t: number; v: number };

function formatStamp(t: number, intraday: boolean) {
  return new Intl.DateTimeFormat("nb-NO", intraday
    ? { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }
    : { day: "2-digit", month: "short", year: "numeric" }).format(new Date(t));
}

function formatValue(v: number) {
  return new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
}

export function Chart({
  points,
  compare,
  height = 280,
}: {
  points: Point[];
  compare?: Point[];
  height?: number;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const model = useMemo(() => {
    if (points.length < 2) return null;
    const width = 800;
    const padX = 8;
    const padY = 16;
    const series = [points, compare ?? []].filter((s) => s.length > 1);
    const values = series.flatMap((s) => s.map((p) => p.v));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const t0 = Math.min(...series.flatMap((s) => s.map((p) => p.t)));
    const t1 = Math.max(...series.flatMap((s) => s.map((p) => p.t)));
    const tw = t1 - t0 || 1;
    const xOf = (t: number) => padX + ((t - t0) / tw) * (width - padX * 2);
    const yOf = (v: number) => padY + (1 - (v - min) / span) * (height - padY * 2);
    const path = (data: Point[]) =>
      data
        .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.t).toFixed(1)},${yOf(p.v).toFixed(1)}`)
        .join(" ");
    const area = `${path(points)} L${xOf(points[points.length - 1].t).toFixed(1)},${height - 2} L${xOf(points[0].t).toFixed(1)},${height - 2} Z`;
    return { width, path, area, xOf, yOf, min, max };
  }, [points, compare, height]);

  if (!model) return <div className="chart-empty">Ingen kursdata for perioden.</div>;

  const up = points[points.length - 1].v >= points[0].v;
  const stroke = up ? "var(--up)" : "var(--down)";
  const active = hover != null ? points[Math.max(0, Math.min(points.length - 1, hover))] : null;
  const base = points[0].v || 1;
  const intraday = points[points.length - 1].t - points[0].t < 3 * 86_400_000;

  function locate(clientX: number) {
    const box = wrap.current?.getBoundingClientRect();
    if (!box) return;
    const ratio = Math.max(0, Math.min(1, (clientX - box.left) / box.width));
    setHover(Math.round(ratio * (points.length - 1)));
  }

  return (
    <div
      className="chart-wrap"
      ref={wrap}
      onPointerMove={(e) => locate(e.clientX)}
      onPointerLeave={() => setHover(null)}
      onPointerDown={(e) => locate(e.clientX)}
    >
      <svg className="chart" viewBox={`0 0 ${model.width} ${height}`} preserveAspectRatio="none" role="img">
        <path d={model.area} fill={stroke} opacity="0.08" />
        {compare && compare.length > 1 ? (
          <path d={model.path(compare)} fill="none" stroke="var(--muted)" strokeWidth="1.4" opacity="0.75" />
        ) : null}
        <path d={model.path(points)} fill="none" stroke={stroke} strokeWidth="2" />
        {active ? (
          <>
            <line
              x1={model.xOf(active.t)}
              x2={model.xOf(active.t)}
              y1="0"
              y2={height}
              stroke="var(--ink)"
              strokeWidth="1"
              opacity="0.35"
            />
            <circle cx={model.xOf(active.t)} cy={model.yOf(active.v)} r="3.5" fill={stroke} />
          </>
        ) : null}
      </svg>
      {active ? (
        <div className="chart-tip" style={{ left: `${(model.xOf(active.t) / model.width) * 100}%` }}>
          <strong>{formatValue(active.v)}</strong>
          <span>{formatStamp(active.t, intraday)}</span>
          <span className={active.v - base >= 0 ? "up" : "down"}>
            {(((active.v - base) / base) * 100).toFixed(2).replace(".", ",")} %
          </span>
        </div>
      ) : (
        <div className="chart-scale">
          <span>{formatValue(model.max)}</span>
          <span>{formatValue(model.min)}</span>
        </div>
      )}
    </div>
  );
}

export function RangeBrush({
  points,
  from,
  to,
  onChange,
}: {
  points: Point[];
  from: number;
  to: number;
  onChange: (from: number, to: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<"from" | "to" | "window" | null>(null);
  const origin = useRef({ x: 0, from: 0, to: 0 });

  if (points.length < 2) return null;
  const t0 = points[0].t;
  const t1 = points[points.length - 1].t;
  const span = t1 - t0 || 1;
  const left = ((Math.max(t0, from) - t0) / span) * 100;
  const right = ((Math.min(t1, to) - t0) / span) * 100;

  function timeAt(clientX: number) {
    const box = track.current?.getBoundingClientRect();
    if (!box) return t0;
    const ratio = Math.max(0, Math.min(1, (clientX - box.left) / box.width));
    return t0 + ratio * span;
  }

  function onPointerDown(kind: "from" | "to" | "window", clientX: number) {
    drag.current = kind;
    origin.current = { x: clientX, from, to };
  }

  function onPointerMove(clientX: number) {
    if (!drag.current) return;
    if (drag.current === "from") {
      onChange(Math.min(timeAt(clientX), to - 86_400_000), to);
      return;
    }
    if (drag.current === "to") {
      onChange(from, Math.max(timeAt(clientX), from + 86_400_000));
      return;
    }
    const box = track.current?.getBoundingClientRect();
    if (!box) return;
    const delta = ((clientX - origin.current.x) / box.width) * span;
    let nextFrom = origin.current.from + delta;
    let nextTo = origin.current.to + delta;
    if (nextFrom < t0) {
      nextTo += t0 - nextFrom;
      nextFrom = t0;
    }
    if (nextTo > t1) {
      nextFrom -= nextTo - t1;
      nextTo = t1;
    }
    onChange(nextFrom, nextTo);
  }

  return (
    <div className="brush">
      <div className="brush-labels">
        <span>{formatStamp(from, false)}</span>
        <span>Dra for å velge datoer</span>
        <span>{formatStamp(to, false)}</span>
      </div>
      <div
        className="brush-track"
        ref={track}
        onPointerMove={(e) => onPointerMove(e.clientX)}
        onPointerUp={() => {
          drag.current = null;
        }}
      >
        <svg viewBox="0 0 800 36" preserveAspectRatio="none" aria-hidden="true">
          <path
            d={points
              .map((p, i) => {
                const x = ((p.t - t0) / span) * 800;
                const min = Math.min(...points.map((row) => row.v));
                const max = Math.max(...points.map((row) => row.v));
                const y = 32 - ((p.v - min) / (max - min || 1)) * 28;
                return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(" ")}
            fill="none"
            stroke="var(--muted)"
            strokeWidth="1.2"
          />
        </svg>
        <div
          className="brush-window"
          style={{ left: `${left}%`, width: `${Math.max(2, right - left)}%` }}
          onPointerDown={(e) => {
            track.current?.setPointerCapture(e.pointerId);
            onPointerDown("window", e.clientX);
          }}
        />
        <button
          type="button"
          className="brush-handle"
          style={{ left: `${left}%` }}
          aria-label="Fra dato"
          onPointerDown={(e) => {
            track.current?.setPointerCapture(e.pointerId);
            onPointerDown("from", e.clientX);
          }}
        />
        <button
          type="button"
          className="brush-handle"
          style={{ left: `${right}%` }}
          aria-label="Til dato"
          onPointerDown={(e) => {
            track.current?.setPointerCapture(e.pointerId);
            onPointerDown("to", e.clientX);
          }}
        />
      </div>
    </div>
  );
}
