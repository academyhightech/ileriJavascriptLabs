export function publish(input, log, recover) {
  return input
    .then(value => {
      log.push("pano");
      if (value === null) throw new Error("Kayıt eksik");
      return value;
    }, error => {
      log.push("giriş");
      throw error;
    })
    .then(value => {
      log.push("posta");
      return value;
    })
    .catch(error => {
      log.push(error.message);
      if (!recover) throw error;
      return "Yedek kayıt";
    })
    .finally(() => log.push("temizlik"));
}
