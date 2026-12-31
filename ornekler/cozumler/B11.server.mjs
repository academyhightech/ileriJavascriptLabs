import { createDemo } from "../B11.server.mjs";

(await createDemo(true)).listen(8112, "127.0.0.1", () => {
  console.log("http://127.0.0.1:8112/");
});
