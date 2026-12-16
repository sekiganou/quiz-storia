import type { Question } from "@/lib/types";
import AiBadge from "./AiBadge";

/** "Domanda 3 di 20 - <argomento>", with the AI badge when needed. */
export default function QuestionHeading({
  question,
  index,
  total,
  detail,
}: {
  question: Question;
  // 0-based position of the question.
  index: number;
  total: number;
  // Optional text after the count, e.g. the exam part.
  detail?: string;
}) {
  return (
    <h3 className="text-md font-medium mb-4">
      Domanda {index + 1} di {total}
      {detail && ` (${detail})`} - {"["}{question.topic}{"]"}
      {question.aiGenerated && <AiBadge />}
    </h3>
  );
}
