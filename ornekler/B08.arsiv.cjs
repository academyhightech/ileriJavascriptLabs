module.exports = id => {
  if (id === "A") return { total: 7, hits: 3 };
  if (id === "B") return { total: 7, hits: 0 };
  throw new RangeError("Tarama bulunamadı");
};
