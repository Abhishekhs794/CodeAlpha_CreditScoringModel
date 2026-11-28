const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
})

export function formatINR(value: number): string {
  return inr.format(value)
}

export function formatINRCompact(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1_00_00_000) {
    const cr = value / 1_00_00_000
    return `₹${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2)} Cr`
  }
  if (abs >= 1_00_000) {
    const lakh = value / 1_00_000
    return `₹${lakh % 1 === 0 ? lakh.toFixed(0) : lakh.toFixed(2)} L`
  }
  if (abs >= 1_000) {
    const thousand = value / 1_000
    return `₹${thousand % 1 === 0 ? thousand.toFixed(0) : thousand.toFixed(1)}K`
  }
  return formatINR(value)
}
