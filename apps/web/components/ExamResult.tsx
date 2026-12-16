import type { Question, UserAnswer } from "@/lib/types";
import { isAnswered } from "@/lib/quiz";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { cn } from "@workspace/ui/lib/utils";
import { Separator } from "@workspace/ui/components/separator";
import { IconCheck, IconMinus, IconSchool, IconX } from "@tabler/icons-react";
import {
  computeExamResult,
  formatScore,
  getGradeLabel,
  roundGrade,
} from "@/lib/exam";

/** Riepilogo finale della simulazione: risposte giuste, sbagliate e voto. */
export default function ExamResult({
  questions,
  userAnswers,
}: {
  questions: Question[];
  userAnswers: UserAnswer[];
}) {
  const { parts, finalScore } = computeExamResult(questions, userAnswers);
  const correct = userAnswers.filter((answer) => answer.isCorrect).length;
  const unanswered = userAnswers.filter((answer) => !isAnswered(answer)).length;
  const wrong = userAnswers.length - correct - unanswered;
  const maxScore = parts[0]?.maxScore ?? 0;

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <IconSchool />
          Risultato della simulazione
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <div className="flex items-center gap-2 text-green-600">
            <IconCheck />
            <span className="font-semibold">{correct} giuste</span>
          </div>
          <div className="flex items-center gap-2 text-red-600">
            <IconX />
            <span className="font-semibold">{wrong} sbagliate</span>
          </div>
          {unanswered > 0 && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <IconMinus />
              <span className="font-semibold">{unanswered} senza risposta</span>
            </div>
          )}
        </div>
        {parts.length > 1 &&
          parts.map(({ part, score, maxScore }) => (
            <div key={part.id} className="flex justify-between">
              <span>{part.label}</span>
              <span className="font-medium">
                {formatScore(score)} / {maxScore}
              </span>
            </div>
          ))}
        <Separator />
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold">
            Voto finale
            {parts.length === 1
              ? ` (${parts[0]!.part.label.toLowerCase()})`
              : ""}
          </span>
          <div className="flex flex-col items-end">
            <span
              className={cn(
                "text-2xl font-bold",
                roundGrade(finalScore) < 18 && "text-red-600",
              )}
            >
              {getGradeLabel(finalScore)}
            </span>
            <span className="text-sm text-muted-foreground">
              {formatScore(finalScore)} / {maxScore} punti
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
