// Kasıtlı hata. Aynı gişede doluluk değişebilir.
export function staleDisplay() {
  const cache = new Map();
  return desk => {
    if (!cache.has(desk)) cache.set(desk, desk.available());
    return cache.get(desk);
  };
}

// format aynı boş yer sayısına her zaman aynı metni vermeli.
export function createDisplay(format) {
  const cache = new Map();

  function show(desk) {
    const free = desk.available();
    const last = cache.get(desk);
    if (last && last.free === free) return last.text;

    const text = format(free);
    cache.set(desk, { free, text });
    return text;
  }

  return {
    show,
    remove: desk => cache.delete(desk),
    clear: () => cache.clear(),
    count: () => cache.size
  };
}
