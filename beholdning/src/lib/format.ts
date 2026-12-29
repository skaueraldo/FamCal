const nok = new Intl.NumberFormat("nb-NO", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compact = new Intl.NumberFormat("nb-NO", {
  maximumFractionDigits: 0,
});

const qtyFmt = new Intl.NumberFormat("nb-NO", {
  maximumFractionDigits: 4,
});

export function money(value: number, hidden = false): string {
  if (hidden) return "••••";
  return nok.format(value);
}

export function moneyShort(value: number, hidden = false): string {
  if (hidden) return "••••";
  return compact.format(value);
}

export function qty(value: number): string {
  return qtyFmt.format(value);
}

export function pct(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${nok.format(value)} %`;
}

export function signedMoney(value: number, hidden = false): string {
  if (hidden) return "••••";
  const sign = value > 0 ? "+" : "";
  return `${sign}${nok.format(value)}`;
}

export function tone(value: number): "up" | "down" | "flat" {
  if (value > 0.0000001) return "up";
  if (value < -0.0000001) return "down";
  return "flat";
}

export function when(iso: string): string {
  return new Intl.DateTimeFormat("nb-NO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
