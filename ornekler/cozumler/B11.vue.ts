import { createApp, ref } from "vue";
import { initial, loading, search } from "../B11.ts";

createApp({
  setup() {
    const state = ref(initial);
    const last = ref("Yok");
    async function submit(event: SubmitEvent) {
      if (state.value.busy) return;
      const pending = search(event.currentTarget as HTMLFormElement);
      state.value = loading;
      const result = await pending;
      state.value = result;
      if (result.kind === "success") last.value = result.text;
    }
    return { state, last, submit };
  },
  template: `
    <form @submit.prevent="submit">
      <label>Salon sayısı<input name="n" value="7" :readonly="state.busy"></label>
      <button :disabled="state.busy">Tara</button>
      <output>{{ state.text }}</output>
      <div class="history"><strong>Son başarılı tarama</strong><span>{{ last }}</span></div>
    </form>`
}).mount("#vue");

import { grade } from "./B11.lab.ts";

createApp({
  setup() {
    const text = ref("Henüz hesaplanmadı.");
    function submit(event: SubmitEvent) {
      text.value = grade(event.currentTarget as HTMLFormElement);
    }
    return { text, submit };
  },
  template: `
    <form class="exam" @submit.prevent="submit">
      <label>Doğru<input name="correct" inputmode="numeric"></label>
      <label>Yanlış<input name="wrong" inputmode="numeric"></label>
      <button>Hesapla</button>
      <output>{{ text }}</output>
    </form>`
}).mount("#vue-grade");
