import { rawParser } from "@beancount-js/codemirror-lang-beancount";
import { readString } from "@beancount-js/parser";
import type { SyntaxNodeRef } from "@lezer/common";

export function run(context: {
  source: { path: string; version: string; text: string };
}) {
  const { path, version, text } = context.source;
  if (!/\.(?:bean|beancount|ledger)$/i.test(path)) {
    throw new Error("Expected a saved ledger file");
  }
  const tree = rawParser.parse(text);
  const includes: string[] = [];
  const diagnostics: { from: number; to: number; message: string }[] = [];
  let directiveCount = 0;
  for (let node = tree.topNode.firstChild; node; node = node.nextSibling) {
    if (
      node.type.isError ||
      node.name === "Comment" ||
      node.name === "DocumentMarkup"
    ) {
      continue;
    }
    directiveCount += 1;
    const argument = node.name === "Include" && node.getChild("String");
    if (argument)
      includes.push(readString(text.slice(argument.from, argument.to)));
  }
  tree.iterate({
    enter(node: SyntaxNodeRef) {
      if (node.type.isError) {
        diagnostics.push({
          from: node.from,
          to: node.to,
          message: "Invalid ledger syntax",
        });
      }
    },
  });
  return {
    path,
    revision: version,
    directive_count: directiveCount,
    includes,
    diagnostics,
  };
}
