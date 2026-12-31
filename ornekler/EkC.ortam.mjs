// Aynı işlev Node.js, tarayıcı sayfası ve işçi içinde çağrılır.
export async function probe() {
  let remaining = null;
  if (typeof Promise.withResolvers === "function") {
    const { promise, resolve } = Promise.withResolvers();
    resolve(24 - 20);
    remaining = await promise;
  }
  const label = typeof document === "undefined" ? null : document.createElement("output");
  if (label && remaining !== null) label.textContent = String(remaining);
  return { remaining, text: label?.textContent ?? null, fetch: typeof fetch };
}

if (import.meta.main) console.log(process.version, await probe());
