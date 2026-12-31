export async function runSequential(startPanel, startMail) {
  const panel = await startPanel();
  const mail = await startMail();
  return [panel, mail];
}

export async function runConcurrent(startPanel, startMail) {
  return Promise.all([startPanel(), startMail()]);
}

export async function measure(task, now = () => performance.now()) {
  const start = now();
  const result = await task();
  return { result, elapsedMs: now() - start };
}

const wait = (ms, value) => new Promise(resolve => {
  setTimeout(() => resolve(value), ms);
});

if (import.meta.main) {
  const startPanel = () => wait(40, "pano hazır");
  const startMail = () => wait(60, "posta gönderildi");

  const sequential = await measure(() => runSequential(startPanel, startMail));
  const concurrent = await measure(() => runConcurrent(startPanel, startMail));

  console.log(`sıralı: ${sequential.elapsedMs.toFixed(2)} ms | ${sequential.result.join(", ")}`);
  console.log(`birlikte: ${concurrent.elapsedMs.toFixed(2)} ms | ${concurrent.result.join(", ")}`);
}
