import { createApp, ref } from "vue";
import { initial, loading, search } from "./B11.ts";

createApp({
  setup() {
    const state = ref(initial);
    async function submit(event: SubmitEvent) {
      if (state.value.busy) return;
      const pending = search(event.currentTarget as HTMLFormElement);
      state.value = loading;
      state.value = await pending;
    }
    return { state, submit };
  },
  template: `
    <form @submit.prevent="submit">
      <label>Salon sayısı<input name="n" value="7" :readonly="state.busy"></label>
      <button :disabled="state.busy">Tara</button>
      <output>{{ state.text }}</output>
    </form>`
}).mount("#vue");
