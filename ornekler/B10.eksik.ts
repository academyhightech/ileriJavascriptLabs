import { unreachable, type Result, type Counter } from "./B10.sonuc.ts";

type Screen = Result<Counter> | { kind: "loading" };

export function title(state: Screen): string {
  switch (state.kind) {
    case "ok": return "Uygun: " + state.data.suitable;
    case "error": return state.message;
    default: return unreachable(state);
  }
}
