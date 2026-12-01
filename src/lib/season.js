// A little season awareness: December is ours for the tree and the snow.
// Christmas runs from the 1st of December until the 6th of January.
export function isChristmasSeason(date = new Date()) {
  const month = date.getMonth(); // 0 = January
  if (month === 11) return true; // December
  return month === 0 && date.getDate() <= 6; // the first days of January
}
