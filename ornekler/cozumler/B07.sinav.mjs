export function countPassed(n) {
  if (!Number.isSafeInteger(n) || n < 1 || n > 200_000_000) {
    throw new RangeError("Kayıt sayısı geçersiz");
  }
  let count = 0;
  for (let i = 0; i < n; i++) {
    if (i % 101 >= 60) count++;
  }
  return count;
}

export function measure(n) {
  const start = performance.now();
  const count = countPassed(n);
  return { count, compute: performance.now() - start };
}
