import { service } from "./B14.mjs";

// Yalnızca kabul deneyinin alt süreci olarak çalışır.
if (!process.send) throw new Error("node --test ornekler/EkB.kabul.mjs");

let blocked = false;
const gate = Promise.withResolvers();
const server = service(process.argv[2], {
  beforeWrite() {
    if (blocked) {
      process.send("ready");
      return gate.promise;
    }
  }
});
process.on("message", command => {
  if (command === "wait") {
    blocked = true;
    process.send("waiting");
  }
  if (command === "write") {
    blocked = false;
    gate.resolve();
  }
  if (command === "stop") {
    gate.resolve();
    server.close(() => process.disconnect());
  }
});
process.on("disconnect", () => {
  gate.resolve();
  if (server.listening) server.close();
});
server.listen(0, "127.0.0.1", () => process.send(server.address().port));
