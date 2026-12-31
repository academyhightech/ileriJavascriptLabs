import { createRoom } from "./B03.mjs";
import { watchOccupancy } from "./B05.pano.mjs";

const panel = watchOccupancy(createRoom(),
  free => console.log("Boş yer", free));

setTimeout(() => console.log("Zamanlayıcı"), 0);
Promise.resolve().then(() => console.log("Mikro görev"));
panel.occupied = 21;
panel.occupied = 21;
console.log("Atamalar bitti");
