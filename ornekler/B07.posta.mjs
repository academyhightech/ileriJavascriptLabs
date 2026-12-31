import { rows } from "./B07.csv.mjs";

self.onmessage = async ({ data }) => {
  try {
    const records = [];
    for await (const row of rows(data)) records.push(row);
    self.postMessage({ records });
  } catch (error) {
    self.postMessage({ error: error.message, name: error.name });
  }
};
