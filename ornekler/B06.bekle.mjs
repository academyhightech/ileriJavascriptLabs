export async function waitForBoth(panel, mail, ms) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error("Süre doldu"));
    }, ms);
  });
  try {
    const pair = Promise.all([panel, mail]);
    return await Promise.race([pair, limit]);
  } finally {
    clearTimeout(timer);
  }
}
