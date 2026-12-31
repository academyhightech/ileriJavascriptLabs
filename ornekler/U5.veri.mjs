import { rows } from "./B07.csv.mjs";
import { createReadStream } from "node:fs";

export async function summarize(chunks) {
  let count = 0n, total = 0n;
  for await (const fields of rows(chunks)) {
    const [name, cents] = fields;
    if (fields.length !== 2 || !name || !/^[0-9]{1,16}$/.test(cents)) {
      throw new Error("Geçersiz satır " + (count + 1n));
    }
    count++;
    total += BigInt(cents);
  }
  return { count, total };
}

if (import.meta.main) {
  if (!process.argv[2]) {
    console.error("Kullanım: node ornekler/U5.veri.mjs satis.txt");
    process.exitCode = 1;
  } else {
    console.log(await summarize(createReadStream(process.argv[2])));
  }
}
