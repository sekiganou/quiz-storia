import { IconCheck, IconX } from "@tabler/icons-react";

/** Check next to a correct answer, cross next to a wrong selected one. */
export default function AnswerMark({
  isCorrect,
  isSelected,
}: {
  isCorrect: boolean;
  isSelected: boolean;
}) {
  if (isCorrect) return <IconCheck className="shrink-0 text-green-600" />;
  if (isSelected) return <IconX className="shrink-0 text-red-600" />;
  return null;
}
