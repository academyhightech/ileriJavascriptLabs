import { useState, type SubmitEvent } from "react";
import { createRoot } from "react-dom/client";
import { initial, loading, search } from "../B11.ts";

function Panel() {
  const [state, setState] = useState(initial);
  const [last, setLast] = useState("Yok");
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.busy) return;
    const pending = search(event.currentTarget);
    setState(loading);
    const result = await pending;
    setState(result);
    if (result.kind === "success") setLast(result.text);
  }
  return <form onSubmit={submit}>
    <label>Salon sayısı<input name="n" defaultValue="7" readOnly={state.busy} /></label>
    <button disabled={state.busy}>Tara</button>
    <output>{state.text}</output>
      <div className="history"><strong>Son başarılı tarama</strong><span>{last}</span></div>
  </form>;
}

createRoot(document.getElementById("react")!).render(<Panel />);

import { grade } from "./B11.lab.ts";

function Exam() {
  const [text, setText] = useState("Henüz hesaplanmadı.");
  return <form className="exam" onSubmit={event => {
    event.preventDefault();
    setText(grade(event.currentTarget));
  }}>
    <label>Doğru<input name="correct" inputMode="numeric" /></label>
    <label>Yanlış<input name="wrong" inputMode="numeric" /></label>
    <button>Hesapla</button>
    <output>{text}</output>
  </form>;
}

createRoot(document.getElementById("react-grade")!).render(<Exam />);
