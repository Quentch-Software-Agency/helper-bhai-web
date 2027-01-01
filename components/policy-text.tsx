/**
 * Policy page text as admins write it: "## " is a heading, "- " a bullet,
 * "> " a highlighted notice, and a blank line ends a paragraph. Paragraphs
 * before the first heading are the introduction. Nothing is read as HTML.
 */
type Block = { kind: "heading" | "text" | "list" | "notice"; lines: string[] };

function blocks(text: string) {
  const found: Block[] = [];
  let open = false; // whether the last block can take another line
  for (const line of text.split("\n").map((l) => l.trim())) {
    if (!line) {
      open = false;
      continue;
    }
    const [, mark, rest] = /^(#{1,6}|[-*>])\s+(.*)$/.exec(line) ?? [null, "", line];
    const kind = !mark ? "text" : mark === ">" ? "notice" : mark.startsWith("#") ? "heading" : "list";
    const last = found.at(-1);
    if (open && last?.kind === kind && kind !== "heading") last.lines.push(rest);
    else found.push({ kind, lines: [rest] });
    open = true;
  }
  return found;
}

export function PolicyText({ text }: { text: string }) {
  const all = blocks(text);
  const heading = all.findIndex((b) => b.kind === "heading");
  return (
    <div className="break-words [&>*:first-child]:mt-0">
      {all.map((block, i) => {
        if (block.kind === "heading") return <h2 key={i} className="mt-6 text-lg font-bold">{block.lines[0]}</h2>;
        if (block.kind === "list") return <ul key={i} className="mt-1.5 list-disc space-y-1 pl-5">{block.lines.map((line, n) => <li key={n}>{line}</li>)}</ul>;
        if (block.kind === "notice") return <p key={i} className="mt-6 rounded-xl bg-accent-soft p-4 whitespace-pre-line text-accent-ink">{block.lines.join("\n")}</p>;
        return <p key={i} className={`mt-1.5 whitespace-pre-line ${heading === -1 || i < heading ? "font-medium" : ""}`}>{block.lines.join("\n")}</p>;
      })}
    </div>
  );
}
