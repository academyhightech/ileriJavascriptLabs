import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { publish } from "./B06.zincir.mjs";

test("Altı ileti zaman eşiğine bakmadan doğru sırada gelir", async () => {
  const path = fileURLToPath(new URL("./B06.sira.mjs", import.meta.url));
  const { stdout } = await promisify(execFile)(process.execPath, [path]);
  assert.deepEqual(stdout.trim().split(/\r?\n/),
    ["başla", "bitir", "söz", "dış", "iç", "zamanlayıcı"]);
});

test("Başarılı sonuç temizlikten sonra korunur", async () => {
  const log = [];
  assert.equal(await publish(Promise.resolve("A"), log, true), "A");
  assert.deepEqual(log, ["pano", "posta", "temizlik"]);
});

test("Pano hatası aynı then içindeki giriş işleyicisine gitmez", async () => {
  const log = [];
  const value = await publish(Promise.resolve(null), log, true);
  assert.equal(value, "Yedek kayıt");
  assert.deepEqual(log, ["pano", "Kayıt eksik", "temizlik"]);
});

test("Yeniden fırlatılan pano hatası çağırana ulaşır", async () => {
  const log = [];
  await assert.rejects(publish(Promise.resolve(null), log, false),
    { message: "Kayıt eksik" });
  assert.deepEqual(log, ["pano", "Kayıt eksik", "temizlik"]);
});

test("Girişteki ret aynı hata nesnesiyle iletilir", async () => {
  const log = [];
  const error = new Error("Bağlantı yok");
  await assert.rejects(publish(Promise.reject(error), log, false),
    reason => reason === error);
  assert.deepEqual(log, ["giriş", "Bağlantı yok", "temizlik"]);
});
