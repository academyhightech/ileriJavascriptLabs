import { useState, type SubmitEvent } from "react";
import { createRoot } from "react-dom/client";
import { initial, loading, search } from "./B11.ts";

function Panel() {
  const [state, setState] = useState(initial);
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.busy) return;
    const pending = search(event.currentTarget);
    setState(loading);
    setState(await pending);
  }
  return <form onSubmit={submit}>
    <label>Salon sayısı<input name="n" defaultValue="7" readOnly={state.busy} /></label>
    <button disabled={state.busy}>Tara</button>
    <output>{state.text}</output>
  </form>;
}

createRoot(document.getElementById("react")!).render(<Panel />);
