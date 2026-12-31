self.onmessage = ({ data: size }) => {
  const history = Uint8Array.from({ length: size }, (_, i) => {
    if (i === 100_000) self.postMessage("started");
    return i % 25;
  });
  let busy = 0;
  for (const used of history) {
    if (used / 24 >= 0.8) busy++;
  }
  self.postMessage(busy);
};
