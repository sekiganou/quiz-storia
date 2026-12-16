import type { Question } from "@/lib/types";

// Matches a blank like "(2) __________" and captures its number.
const CLOZE_BLANK_REGEX = /\((\d+)\)\s*_+/g;

export type ClozeSegment =
  | { kind: "text"; text: string }
  | { kind: "blank"; blank: number };

export function getClozeBlanks(content: string): number[] {
  return [...content.matchAll(CLOZE_BLANK_REGEX)].map((match) =>
    Number(match[1]),
  );
}

export function splitClozeContent(content: string): ClozeSegment[] {
  const segments: ClozeSegment[] = [];
  let lastIndex = 0;
  for (const match of content.matchAll(CLOZE_BLANK_REGEX)) {
    if (match.index > lastIndex) {
      segments.push({
        kind: "text",
        text: content.slice(lastIndex, match.index),
      });
    }
    segments.push({ kind: "blank", blank: Number(match[1]) });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < content.length) {
    segments.push({ kind: "text", text: content.slice(lastIndex) });
  }
  return segments;
}

// Correct answer id for each blank, indexed by blank number - 1.
export function getClozeSolution(question: Question): number[] {
  return getClozeBlanks(question.content)
    .sort((a, b) => a - b)
    .map(
      (blank) =>
        question.answers.find((answer) => answer.blanks.includes(blank))!.id,
    );
}
