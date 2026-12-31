export async function report(n, scan) {
  const result = await scan(n);
  return { scanned: n, suitable: result.count };
}
