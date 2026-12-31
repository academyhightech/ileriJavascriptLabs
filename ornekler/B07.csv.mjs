// Tırnaksız, noktalı virgülle ayrılmış kısa kayıtlar.
export async function* rows(chunks) {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let tail = "";
  for await (const chunk of chunks) {
    const text = tail + decoder.decode(chunk, { stream: true });
    const lines = text.split("\n");
    tail = lines.pop();
    for (const line of lines) yield line.replace(/\r$/, "").split(";");
  }
  tail += decoder.decode();
  if (tail) yield tail.replace(/\r$/, "").split(";");
}
