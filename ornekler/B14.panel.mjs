const el = id => document.getElementById(id);
let rooms = [];
let version = 0;
function draw() {
  const min = el("minimum").valueAsNumber || 0;
  const list = el("rooms");
  list.replaceChildren();
  for (const { id, used, capacity } of rooms) {
    if (capacity - used < min) continue;
    const item = document.createElement("li");
    item.textContent = id + " · " + used + "/" + capacity + " dolu";
    const bar = document.createElement("progress");
    bar.max = capacity;
    bar.value = used;
    bar.setAttribute("aria-label", id + " salonu doluluğu");
    item.append(bar);
    list.append(item);
  }
  if (!list.children.length) list.textContent = "Uygun salon yok.";
}
async function reload() {
  const id = ++version;
  try {
    const response = await fetch("/rooms");
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (id !== version) return;
    rooms = data;
    draw();
  } catch {
    if (id !== version) return;
    rooms = [];
    el("rooms").textContent = "Doluluk alınamadı. Yenileyin.";
  }
}
el("minimum").oninput = draw;
el("reload").onclick = reload;
reload();

document.querySelector("form").onsubmit = async event => {
  event.preventDefault();
  if (el("submit").disabled) return;
  const controller = new AbortController();
  const status = el("status");
  el("submit").disabled = true;
  el("cancel").disabled = false;
  el("cancel").onclick = () => controller.abort();
  status.textContent = "Yanıt bekleniyor…";
  try {
    const response = await fetch("/reservations", {
      method: "POST", signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ room: el("room").value, count: el("count").valueAsNumber })
    });
    if (response.status === 201) status.textContent = "Rezervasyon kaydedildi.";
    else if (response.status === 409) status.textContent = "Yeterli yer yok.";
    else if (response.status === 503) status.textContent = "Veritabanı meşgul. Bir saniye bekleyin.";
    else if (response.status === 400) status.textContent = "Salon ve sayıyı kontrol edin.";
    else throw new Error();
  } catch {
    const why = controller.signal.aborted ? "Bekleme iptal edildi." : "Yanıt doğrulanamadı.";
    status.textContent = why + " Satışı tekrar etmeden önce kaydı kontrol edin.";
  } finally {
    el("cancel").disabled = true;
    el("cancel").onclick = null;
    el("submit").disabled = false;
    reload();
  }
};

el("report").onclick = () => {
  const worker = new Worker("/worker.js");
  el("report").disabled = true;
  el("summary").textContent = "Taranıyor…";
  function finish(text) {
    el("summary").textContent = text;
    worker.terminate();
    el("report").disabled = false;
  }
  worker.onmessage = ({ data }) => {
    if (data === "started") {
      el("summary").textContent = "100000 örnek kayıt hazır. Tarama sürüyor…";
      return;
    }
    finish(data + " örnek kayıtta doluluk en az %80.");
  };
  worker.onerror = () => finish("Rapor hazırlanamadı.");
  worker.postMessage(1_000_000);
};
