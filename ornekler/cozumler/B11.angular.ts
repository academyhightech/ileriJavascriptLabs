import "@angular/compiler";
import { Component, signal } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { initial, loading, search } from "../B11.ts";

@Component({
  selector: "report-panel",
  template: `
    <form (submit)="submit($event)">
      <label>Salon sayısı<input name="n" value="7" [readOnly]="state().busy"></label>
      <button [disabled]="state().busy">Tara</button>
      <output>{{ state().text }}</output>
      <div class="history"><strong>Son başarılı tarama</strong><span>{{ last() }}</span></div>
    </form>`
})
class Panel {
  state = signal(initial);
  last = signal("Yok");
  async submit(event: SubmitEvent) {
    event.preventDefault();
    if (this.state().busy) return;
    const pending = search(event.currentTarget as HTMLFormElement);
    this.state.set(loading);
    const result = await pending;
    this.state.set(result);
    if (result.kind === "success") this.last.set(result.text);
  }
}

bootstrapApplication(Panel);
