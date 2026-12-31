export function countFits(n) {
  if (!Number.isSafeInteger(n) || n < 1 || n > 200_000_000) {
    throw new RangeError("Kayıt sayısı geçersiz");
  }
  let count = 0;
  for (let i = 0; i < n; i++) {
    const occupied = 20 + (i % 5);
    if (24 - occupied >= 3) count++;
  }
  return count;
}

export function measure(n) {
  const start = performance.now();
  const count = countFits(n);
  return { count, compute: performance.now() - start };
}
