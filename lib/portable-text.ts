import type { BlockContent } from "@/sanity.types";

/** Single node inside a Sanity Portable Text `BlockContent` array. */
type Block = BlockContent[number];

/**
 * The plain text of a Portable Text block, ignoring marks and non-span children.
 *
 * @param block - Portable Text block node to flatten.
 * @returns Trimmed plain-text string extracted from the block spans.
 */
function blockText(block: Extract<Block, { _type: "block" }>) {
  return (block.children ?? [])
    .map((child) => (typeof child.text === "string" ? child.text : ""))
    .join("")
    .trim();
}

/**
 * The first body paragraph of a Portable Text field, used where a document has no summary field of
 * its own. Returns null when there is no prose to show.
 *
 * @param blocks - Portable Text block array to inspect.
 * @returns Text of the first non-empty normal paragraph, or `null` if none exists.
 */
export function firstParagraph(blocks: BlockContent | null | undefined) {
  if (!blocks) return null;

  for (const block of blocks) {
    if (block._type !== "block" || block.style !== "normal" || block.listItem) continue;
    const text = blockText(block);
    if (text) return text;
  }

  return null;
}

/**
 * Splits the lead paragraph off a Portable Text field: the lesson page shows it as the summary
 * under the title, so the body must not repeat it.
 *
 * @param blocks - Portable Text block array to split.
 * @returns Object containing the extracted `lead` string and remaining `rest` blocks (or `null`).
 */
export function splitLeadParagraph(blocks: BlockContent | null | undefined) {
  const lead = firstParagraph(blocks);
  if (!blocks || !lead) return { lead: null, rest: blocks ?? null };

  const index = blocks.findIndex(
    (block) =>
      block._type === "block" &&
      block.style === "normal" &&
      !block.listItem &&
      blockText(block) === lead,
  );

  const rest = index < 0 ? blocks : [...blocks.slice(0, index), ...blocks.slice(index + 1)];
  return { lead, rest: rest.length > 0 ? rest : null };
}

/**
 * Truncates to a whole word, for metadata descriptions.
 *
 * @param text - Input text to shorten.
 * @param maxLength - Maximum character length before truncation.
 * @returns Original text when within limit, otherwise word-clipped text ending with `"…"`.
 */
export function truncate(text: string, maxLength: number) {
  if (text.length <= maxLength) return text;
  const clipped = text.slice(0, maxLength);
  return `${clipped.slice(0, clipped.lastIndexOf(" "))}…`;
}
