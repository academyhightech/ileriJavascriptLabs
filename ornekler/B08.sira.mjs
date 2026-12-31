import { command, createPanel } from "./B08.desen.mjs";

const panel = createPanel();
const stop = panel.subscribe(x => console.log("Ekran", x));
panel.subscribe(x => console.log("Günlük", x));

let selected = "A";
const first = command(selected, 7, panel);
selected = "B";
const second = command(selected, 7, panel);
console.log("Seçim", selected);
console.log(await first());
stop();
console.log(await second());
