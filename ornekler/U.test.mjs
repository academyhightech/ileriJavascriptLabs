import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { Readable } from "node:stream";
import { warehouse } from "./U1.sepet.mjs";
import { course } from "./U2.kayit.mjs";
import { notifications } from "./U3.bildirim.mjs";
import { cachedJSON } from "./U4.api.mjs";
import { summarize } from "./U5.veri.mjs";

test("Son ürünü ikinci sepet aldıysa ilk sepetin diğer satırı da korunur", () => {
  const store = warehouse([["kalem", 3], ["kitap", 2]]);
  const a = store.cart(), b = store.cart();
  a.add("kalem", 1);
  a.add("kitap", 1);
  a.add("kitap", 1);
  b.add("kitap", 1);
  b.checkout();
  assert.throws(() => a.checkout(), /stok/);
  assert.equal(store.available("kalem"), 3);
  assert.equal(store.available("kitap"), 1);
  assert.throws(() => b.checkout(), /Boş/);
});

test("Tür dönüşümü, taşma ve katalog dışı ürün reddedilir", () => {
  const cart = warehouse([["A", 1]]).cart();
  for (const n of [0, -1, "1", 1.5, NaN, Infinity, 2 ** 53]) {
    assert.throws(() => cart.add("A", n), RangeError);
  }
  assert.throws(() => cart.add("__proto__", 1), /ürün/);
});

test("Ön koşul, mükerrer kayıt, kontenjan ve bırakma", () => {
  const js = course(1, n => n >= 30);
  assert.equal(js.enroll("000001", 29), "ön koşul");
  assert.equal(js.enroll("000001", 30), "kabul");
  assert.equal(js.enroll("000001", 30), "kayıtlı");
  assert.equal(js.enroll("000002", 40), "dolu");
  assert.ok(js.drop("000001"));
  assert.equal(js.drop("000001"), false);
  assert.equal(js.enroll("000002", 40), "kabul");
  assert.deepEqual(js.history(), [0, 1, 0]);
});

test("Numaranın başındaki sıfırlar anlamlıdır", () => {
  const js = course(1, () => true);
  for (const id of [123456, "1", "12345a", "123456 "]) {
    assert.throws(() => js.enroll(id, 0), TypeError);
  }
  assert.deepEqual(js.history(), []);
});

async function connect(t) {
  const bus = await notifications();
  t.after(() => bus.close());
  const client = new WebSocket(bus.url);
  await once(client, "open");
  return { bus, client };
}

test("Abonelik onayından sonra boş kontenjan iletilir", { timeout: 5000 }, async t => {
  const { bus, client } = await connect(t);
  client.send("abone");
  assert.equal((await once(client, "message"))[0].data, "hazır");
  assert.throws(() => bus.publish(-1), RangeError);
  const next = once(client, "message");
  bus.publish(0);
  assert.deepEqual(JSON.parse((await next)[0].data), { free: 0 });
  client.close();
  await once(client, "close");
});

test("Bilinmeyen komut bağlantıyı 1008 ile kapatır", { timeout: 5000 }, async t => {
  const { client } = await connect(t);
  client.send("yaz");
  assert.equal((await once(client, "close"))[0].code, 1008);
});

test("Eşzamanlı okumalar tek istek yapar, sonuçları paylaşmaz", async () => {
  let calls = 0, time = 0;
  const get = cachedJSON(() => Response.json({ n: ++calls }), 10, () => time);
  const [a, b] = await Promise.all([get("/a"), get("/a")]);
  a.n = 99;
  assert.equal(b.n, 1);
  time = 9;
  assert.equal((await get("/a")).n, 1);
  time = 10;
  assert.equal((await get("/a")).n, 2);
});

test("HTTP hatasından sonra yeniden denenir, en eski kayıt çıkar", async () => {
  let calls = 0;
  const get = cachedJSON(() => ++calls === 1 ? new Response(null, { status: 503 })
    : Response.json(calls), 10, () => 0, 1);
  await assert.rejects(get("/a"), /503/);
  assert.equal(await get("/a"), 2);
  assert.equal(await get("/b"), 3);
  assert.equal(await get("/a"), 4);
});

test("100 bin satırda toplam güvenli Number aralığını aşar", async () => {
  function* batches() {
    const block = Buffer.from("çay;100000000001\n".repeat(1000));
    for (let i = 0; i < 100; i++) yield block;
  }
  assert.deepEqual(await summarize(Readable.from(batches())),
    { count: 100000n, total: 10000000000100000n });
});

test("UTF-8 karakteri iki parçaya bölünebilir, son satırda LF gerekmiyor", async () => {
  const bytes = Buffer.from("çay;15\r\nsu;2");
  assert.deepEqual(await summarize([bytes.subarray(0, 1), bytes.subarray(1)]),
    { count: 2n, total: 17n });
});

test("Bozuk satırda üretici kapanır", async () => {
  let closed = false;
  async function* input() {
    try { yield Buffer.from("su;2\nsu;-1"); yield Buffer.from("\n"); }
    finally { closed = true; }
  }
  await assert.rejects(summarize(input()), /satır 2/);
  assert.ok(closed);
});


test("Sıfır stok listelenir ama satın alınamaz", () => {
  const store = warehouse([["A", 0]]);
  assert.equal(store.available("A"), 0);
  const cart = store.cart();
  cart.add("A", 1);
  assert.throws(() => cart.checkout(), /stok/);
  assert.throws(() => cart.add("A", 0), RangeError);
  for (const n of [-1, 1.2, "0", 2 ** 53]) assert.throws(() => warehouse([["A", n]]), RangeError);
});

test("Ayrı sepet satırları toplanırken taşma yakalanır", () => {
  const cart = warehouse([["A", Number.MAX_SAFE_INTEGER]]).cart();
  cart.add("A", Number.MAX_SAFE_INTEGER);
  assert.throws(() => cart.add("A", 1), RangeError);
  cart.checkout();
});

test("Yalnızca mantıksal doğru döndüren senkron kural kayda izin verir", () => {
  for (const rule of [async () => false, () => "evet", () => 1]) {
    const js = course(1, rule);
    assert.equal(js.enroll("000001", 0), "ön koşul");
    assert.deepEqual(js.history(), []);
  }
});

test("Kredi, kontenjan ve geçmişin kopyası korunur", () => {
  assert.throws(() => course(0, () => true), RangeError);
  const js = course(1, () => true);
  for (const n of [-1, 1.5, Infinity]) assert.throws(() => js.enroll("000001", n), TypeError);
  js.enroll("000001", 1);
  js.history().pop();
  assert.deepEqual(js.history(), [0]);
});

test("Yayın yalnızca abone olan iki istemciye ulaşır", { timeout: 5000 }, async t => {
  const { bus, client } = await connect(t);
  const others = [new WebSocket(bus.url), new WebSocket(bus.url)];
  await Promise.all(others.map(c => once(c, "open")));
  const subscribers = [client, others[0]];
  async function subscribe(c) {
    const ready = once(c, "message");
    c.send("abone");
    assert.equal((await ready)[0].data, "hazır");
  }
  await Promise.all(subscribers.map(subscribe));
  const received = [];
  others[1].addEventListener("message", e => received.push(e.data));
  const next = subscribers.map(c => once(c, "message"));
  bus.publish(2);
  for (const [event] of await Promise.all(next)) assert.deepEqual(JSON.parse(event.data), { free: 2 });
  // Aynı bağlantıda onay, önceki tüm mesajlardan sonra gelir.
  await subscribe(others[1]);
  assert.deepEqual(received, ["hazır"]);
});

for (const [message, code] of [[new Uint8Array([97, 98, 111, 110, 101]), 1008], ["x".repeat(300), 1009]]) {
  test("WebSocket geçersiz çerçeveyi reddeder " + code, { timeout: 5000 }, async t => {
    const { client } = await connect(t);
    const closed = once(client, "close");
    client.send(message);
    assert.equal((await closed)[0].code, code);
  });
}

test("Önbellek isabeti iç içe değerleri de kopyalar", async () => {
  const get = cachedJSON(() => Response.json({ item: { n: 1 } }), 10, () => 0);
  await get("/a");
  (await get("/a")).item.n = 99;
  assert.equal((await get("/a")).item.n, 1);
});

test("Bekleyen istekler adrese göre ayrılır", async () => {
  const get = cachedJSON(url => Response.json(url), 10);
  assert.deepEqual(await Promise.all([get("/a"), get("/b")]), ["/a", "/b"]);
});

test("Ömür yanıtla başlar ve isabet FIFO sırasını değiştirmez", async () => {
  let time = 0, calls = 0;
  const get = cachedJSON(() => {
    time += 20;
    return Response.json(++calls);
  }, 50, () => time, 2);
  await get("/a");
  await get("/b");
  time = 50;
  assert.equal(await get("/a"), 1);
  await get("/c");
  assert.equal(await get("/a"), 4);
});

test("Yenilenen kayıt FIFO kuyruğunun sonuna geçer", async () => {
  let time = 0, calls = 0;
  const get = cachedJSON(() => Response.json(++calls), 10, () => time, 2);
  await get("/a");
  time = 5;
  await get("/b");
  time = 10;
  await get("/a");
  await get("/c");
  assert.equal(await get("/a"), 3);
  assert.equal(await get("/b"), 5);
});

test("Geçersiz önbellek sınırları reddedilir", () => {
  for (const n of [0, -1, 1.5, Infinity]) {
    assert.throws(() => cachedJSON(fetch, n), RangeError);
    assert.throws(() => cachedJSON(fetch, 10, Date.now, n), RangeError);
  }
});

test("HTTP hatasında okunmayan gövde kapatılır", async () => {
  let cancelled = false;
  const body = new ReadableStream({ cancel() { cancelled = true; } });
  const get = cachedJSON(() => new Response(body, { status: 503 }), 10);
  await assert.rejects(get("/a"), /503/);
  assert.ok(cancelled);
});

test("Zaman aşımından sonra aynı adres yeniden istenebilir", async () => {
  let calls = 0;
  const get = cachedJSON((url, { signal }) => {
    if (++calls > 1) return Response.json(url);
    return new Promise((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    });
  }, 10, Date.now, 1, 25);
  await assert.rejects(get("/a"), { name: "TimeoutError" });
  assert.equal(await get("/a"), "/a");
});

test("Fazla alan, boş ürün, uzun tutar ve boş satır reddedilir", async () => {
  for (const line of ["a;1;2", ";1", "a;12345678901234567", "\n"]) {
    await assert.rejects(summarize([Buffer.from(line)]), /satır 1/);
  }
});
