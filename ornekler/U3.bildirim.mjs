import { WebSocketServer, WebSocket } from "ws";
import { once } from "node:events";

export async function notifications() {
  const server = new WebSocketServer({ host: "127.0.0.1", port: 0, maxPayload: 256 });
  server.on("connection", socket => {
    socket.on("error", () => socket.terminate());
    socket.on("message", (data, binary) => {
      if (binary || data.toString() !== "abone") return socket.close(1008, "Komut");
      socket.subscribed = true;
      socket.send("hazır");
    });
  });
  await once(server, "listening");
  return {
    url: "ws://127.0.0.1:" + server.address().port,
    publish(free) {
      if (!Number.isSafeInteger(free) || free < 0) throw new RangeError("Kontenjan");
      for (const client of server.clients) {
        if (client.subscribed && client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({ free }));
        }
      }
    },
    close() {
      for (const client of server.clients) client.terminate();
      return new Promise(resolve => server.close(resolve));
    }
  };
}
