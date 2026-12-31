export function notify(room, size, log) {
  const decision = room.request(size);
  const saved = room.available();
  log.push(["karar", decision]);

  return new Promise(resolve => {
    setTimeout(() => {
      log.push(["zamanlayıcı", room.available()]);
      resolve();
    }, 0);
    queueMicrotask(() => log.push(["kayıt", saved]));
    Promise.resolve().then(() => log.push(["güncel", room.available()]));
  });
}
