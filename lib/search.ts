// The backend's `search_tasks` rules, for demo mode. Keep in step with
// helper-bhai-backend (…_task_search.sql).
import type { Category, Row } from "@/lib/api/types";

/** How alike a close spelling must be, from 0 to 1. */
const closeEnough = 0.45;

/** Lower case, one Unicode form, punctuation to single spaces, a space at both ends. */
const clean = (s: string) =>
  ` ${s.normalize("NFC").toLowerCase().replace(/[\u200B-\u200D]+/g, "").replace(/[\u0001-\u002F\u003A-\u0040\u005B-\u0060\u007B-\u00BF\u0964\u0965\u09F3\u2010-\u206F]+/g, " ").trim()} `;

/** Each word's three-letter pieces, in order, as Postgres's pg_trgm cuts them. */
const trigrams = (text: string) =>
  text.split(" ").filter(Boolean).flatMap((word) => {
    const c = [..."  ", ...word, " "];
    return c.slice(2).map((_, i) => c.slice(i, i + 3).join(""));
  });

/** pg_trgm's word_similarity: how alike `word` is to the closest stretch of `text`. */
function similarity(word: string, text: string) {
  const wanted = new Set(trigrams(word));
  const found = trigrams(text);
  let best = 0;
  for (let from = 0; from < found.length; from++) {
    if (!wanted.has(found[from])) continue;
    const seen = new Set<string>();
    let shared = 0;
    for (let to = from; to < found.length; to++) {
      if (!seen.has(found[to])) {
        seen.add(found[to]);
        if (wanted.has(found[to])) shared++;
      }
      best = Math.max(best, shared / (wanted.size + seen.size - shared));
    }
  }
  return best;
}

const exact = (word: string) => {
  const length = [...word].length;
  const part = length < 3 ? ` ${word} ` : length === 3 ? ` ${word}` : word;
  return (text: string) => text.includes(part);
};

/** The tasks among `tasks` that match `query`, in the same order. */
export function searchTasks<T extends Pick<Row<"tasks">, "title" | "description" | "district" | "area" | "show_area" | "category_id">>(query: string, tasks: T[], categories: Category[]): T[] {
  const words = clean(query.slice(0, 100)).split(" ").filter(Boolean).slice(0, 8);
  if (!words.length) return tasks;
  const names = new Map(categories.map((c) => [c.id, clean(`${c.name_en} ${c.name_bn}`)]));
  const texts = tasks.map((task) => ({
    task,
    text: clean(`${task.title} ${task.description} ${task.district} ${(task.show_area && task.area) || ""}`),
    category: names.get(task.category_id) ?? "",
  }));

  let result: Set<T> | undefined;
  for (const word of words) {
    const matching = (test: (text: string) => boolean) => texts.filter((x) => test(x.text) || test(x.category)).map((x) => x.task);
    let hits = matching(exact(word));
    if (!hits.length && [...word].length >= 4) hits = matching((text) => similarity(word, text) >= closeEnough);
    // A word that matches nothing is ignored.
    if (!hits.length) continue;
    const next = new Set(hits);
    result = result ? new Set([...result].filter((t) => next.has(t))) : next;
  }
  return tasks.filter((t) => result?.has(t));
}
