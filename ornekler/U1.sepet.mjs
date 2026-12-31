function positive(n) {
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError("Geçersiz adet");
  return n;
}

export function warehouse(entries) {
  const stock = new Map(entries);
  for (const n of stock.values()) {
    if (!Number.isSafeInteger(n) || n < 0) throw new RangeError("Geçersiz stok");
  }
  return {
    available: sku => stock.get(sku),
    cart() {
      const lines = new Map();
      return {
        add(sku, quantity) {
          if (!stock.has(sku)) throw new RangeError("Bilinmeyen ürün");
          const total = (lines.get(sku) ?? 0) + positive(quantity);
          lines.set(sku, positive(total));
        },
        checkout() {
          if (!lines.size) throw new Error("Boş sepet");
          for (const [sku, n] of lines) {
            if (stock.get(sku) < n) throw new Error("Yetersiz stok");
          }
          for (const [sku, n] of lines) stock.set(sku, stock.get(sku) - n);
          lines.clear();
        }
      };
    }
  };
}
