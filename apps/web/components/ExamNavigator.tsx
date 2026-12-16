import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import type { Question } from "@/lib/types";
import { getQuestionPart } from "@/lib/exam";

/** Numbered buttons to jump between the questions, split by exam part. */
export default function ExamNavigator({
  questions,
  currentIndex,
  isAnswered,
  onSelect,
}: {
  questions: Question[];
  currentIndex: number;
  isAnswered: (question: Question) => boolean;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {questions.map((question, index) => {
        const startsPart =
          index > 0 &&
          getQuestionPart(question) !== getQuestionPart(questions[index - 1]!);
        return (
          <Button
            key={question.id}
            type="button"
            size="icon-sm"
            variant={
              index === currentIndex
                ? "default"
                : isAnswered(question)
                  ? "secondary"
                  : "outline"
            }
            className={cn(startsPart && "ml-4")}
            onClick={() => onSelect(index)}
            aria-label={`Vai alla domanda ${index + 1}`}
          >
            {index + 1}
          </Button>
        );
      })}
    </div>
  );
}
