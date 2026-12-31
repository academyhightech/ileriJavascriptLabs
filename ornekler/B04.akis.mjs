import { Readable, Writable } from "node:stream";
import { once } from "node:events";

export function* tickets() {
  let n = 1n;
  while (true) yield n++;
}

export async function* labels(source, log) {
  try {
    for await (const chunk of source) {
      log.bytes += chunk.length;
      for (const byte of chunk) {
        log.rows++;
        yield String.fromCharCode(byte);
      }
    }
  } finally {
    log.closed++;
  }
}

export async function readUntil(target) {
  const log = { bytes: 0, rows: 0, closed: 0 };
  const source = Readable.from([Buffer.from("ABCD")]);
  const seen = [];
  for await (const name of labels(source, log)) {
    seen.push(name);
    if (name === target) break;
  }
  return { seen, ...log };
}

export async function writeSlowly(limit = 1) {
  const events = [];
  const sink = new Writable({
    highWaterMark: limit,
    write(chunk, encoding, done) {
      setImmediate(() => {
        events.push("bitti " + chunk);
        done();
      });
    }
  });

  for (const name of ["A", "B"]) {
    const ready = sink.write(name);
    events.push(name + " " + ready);
    if (!ready) {
      await once(sink, "drain");
      events.push("drain");
    }
  }
  const finished = once(sink, "finish");
  sink.end();
  await finished;
  return events;
}

if (import.meta.main) {
  for (const n of tickets()) {
    console.log(n);
    if (n === 3n) break;
  }
  console.log(await readUntil("C"));
  console.log(await writeSlowly());
}
