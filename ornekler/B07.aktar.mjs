export async function sendRows(buffers, transfer) {
  const url = new URL("./B07.posta.mjs", import.meta.url);
  const worker = new Worker(url, { type: "module" });
  try {
    return await new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => {
        if (data.name === "TypeError") reject(new TypeError(data.error));
        else if (data.error) reject(new Error(data.error));
        else resolve(data.records);
      };
      worker.onerror = () => reject(new Error("İşçi çalışmadı"));
      worker.onmessageerror = () => reject(new Error("Yanıt okunamadı"));
      worker.postMessage(buffers, transfer ? buffers : []);
    });
  } finally {
    worker.terminate();
  }
}

export async function compare() {
  const bytes = new TextEncoder().encode("Şile;3\r\nİzmir;1");
  const results = [];
  for (const transfer of [false, true]) {
    const parts = [bytes.slice(0, 1).buffer, bytes.slice(1).buffer];
    const records = await sendRows(parts, transfer);
    results.push({ transfer, sizes: parts.map(b => b.byteLength), records });
  }
  return results;
}
