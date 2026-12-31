import { watchOccupancy } from "./B05.pano.mjs";

export function course(capacity, eligible) {
  if (!Number.isSafeInteger(capacity) || capacity < 1) throw new RangeError("Kontenjan");
  const students = new Set();
  const changes = [];
  const panel = watchOccupancy({ capacity, occupied: 0 }, free => changes.push(free));
  return {
    history: () => changes.slice(),
    enroll(id, credits) {
      if (typeof id !== "string" || !/^[0-9]{6}$/.test(id) ||
          !Number.isSafeInteger(credits) || credits < 0) throw new TypeError("Öğrenci");
      if (students.has(id)) return "kayıtlı";
      const allowed = eligible(credits);
      // Eşzamansız kurallar desteklenmez. Reddedilen işi sahipsiz bırakmayın.
      if (allowed instanceof Promise) allowed.catch(() => {});
      if (allowed !== true) return "ön koşul";
      if (students.size >= capacity) return "dolu";
      students.add(id);
      panel.occupied = students.size;
      return "kabul";
    },
    drop(id) {
      if (!students.delete(id)) return false;
      panel.occupied = students.size;
      return true;
    }
  };
}
