import { useRef, useState, type SubmitEvent } from "react";
import { createRoot } from "react-dom/client";
import { initial, loading, searchSize } from "./B11.ts";

function Race() {
  const latest = useRef(0);
  const [state, setState] = useState(initial);
  const [query, setQuery] = useState("");
  const [finished, setFinished] = useState(0);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const n = String(new FormData(event.currentTarget).get("n"));
    const id = ++latest.current;
    setQuery(n);
    setState(loading);
    const result = await searchSize(n);
    setFinished(total => total + 1);
    if (id === latest.current) setState(result);
  }

  return <>
    <form onSubmit={submit}>
      <label>Salon sayısı<input name="n" defaultValue="7" /></label>
      <button>Tara</button>
      <output aria-live="polite">{state.text}</output>
    </form>
    <p>Son gönderilen: {query}</p>
    <p>Tamamlanan: {finished}</p>
  </>;
}

function Experiment() {
  const [visible, setVisible] = useState(true);
  return <>
    <h2>Yanıt yarışı · React</h2>
    <p>İlk tarama sürerken yeni bir sayı gönderebilirsiniz.
      Son gönderdiğiniz sayının sonucu ekranda kalır.</p>
    <button aria-expanded={visible} onClick={() => setVisible(!visible)}>
      {visible ? "Paneli kaldır" : "Paneli aç"}
    </button>
    {visible && <Race />}
  </>;
}

createRoot(document.getElementById("race")!).render(<Experiment />);
