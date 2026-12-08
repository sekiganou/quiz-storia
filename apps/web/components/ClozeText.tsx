import { Question } from "@/app/actions/questions";
import { getClozeSolution, splitClozeContent } from "@/lib/cloze";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { IconCheck, IconX } from "@tabler/icons-react";
import { Fragment } from "react";

// Renders a cloze question: the text with a Select for each blank.
// `values` holds the chosen answer id for each blank (index = blank number - 1).
export default function ClozeText({
  question,
  values,
  onChange,
  disabled = false,
  showResult = false,
}: {
  question: Question;
  values: (number | undefined)[];
  onChange?: (values: (number | undefined)[]) => void;
  disabled?: boolean;
  showResult?: boolean;
}) {
  const solution = getClozeSolution(question);

  return (
    <div className="leading-10">
      {splitClozeContent(question.content).map((segment, index) => {
        if (segment.kind === "text") {
          return <Fragment key={index}>{segment.text}</Fragment>;
        }
        const blankIndex = segment.blank - 1;
        const selectedId = values[blankIndex];
        const correctId = solution[blankIndex];
        const isCorrect = selectedId === correctId;
        const correctText = question.answers.find(
          (answer) => answer.id === correctId
        )?.answerText;
        return (
          <span
            key={index}
            className="inline-flex max-w-full items-center gap-1 align-middle mx-1"
          >
            <Select
              value={selectedId?.toString() ?? ""}
              onValueChange={(value) => {
                const nextValues = [...values];
                nextValues[blankIndex] = Number(value);
                onChange?.(nextValues);
              }}
              disabled={disabled}
            >
              <SelectTrigger
                aria-label={`Spazio ${segment.blank}`}
                className="min-w-40 max-w-full disabled:cursor-default disabled:opacity-100"
              >
                <SelectValue placeholder={`(${segment.blank}) Seleziona…`} />
              </SelectTrigger>
              <SelectContent>
                {question.answers.map((answer) => (
                  <SelectItem key={answer.id} value={answer.id.toString()}>
                    {answer.answerText}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {showResult && isCorrect && (
              <IconCheck className="shrink-0 text-green-600" />
            )}
            {showResult && !isCorrect && (
              <>
                <IconX className="shrink-0 text-red-600" />
                <span className="text-sm text-green-600 leading-tight">
                  {correctText}
                </span>
              </>
            )}
          </span>
        );
      })}
    </div>
  );
}
