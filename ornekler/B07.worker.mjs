import { measure } from "./B07.mjs";

self.onmessage = ({ data }) => {
  self.postMessage(measure(data));
};
