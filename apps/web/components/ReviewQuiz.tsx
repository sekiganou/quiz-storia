import { useState } from "react";
import { IconEye, IconEyeOff, IconX } from "@tabler/icons-react";
import { Card, CardContent, CardHeader } from "@workspace/ui/components/card";
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { Label } from "@workspace/ui/components/label";
import { Button } from "@workspace/ui/components/button";
import type { Question, UserAnswer } from "@/lib/types";
import {
  getChain,
  getQuestionStatus,
  isAnswered,
  type QuestionStatus,
} from "@/lib/quiz";
import { scrollToTop } from "@/lib/scrollToTop";
import ClozeText from "./ClozeText";
import QuestionHeading from "./QuestionHeading";
import ReviewFilter from "./ReviewFilter";
import AnswerMark from "./AnswerMark";
import QuestionImage from "./QuestionImage";
import ScoreCounters from "./ScoreCounters";

function ReviewAnswers({
  question,
  answerIds,
}: {
  question: Question;
  answerIds: number[];
}) {
  if (question.type === "cloze") {
    return (
      <CardContent>
        <ClozeText question={question} values={answerIds} disabled showResult />
      </CardContent>
    );
  }

  const options = question.answers.map((answer, index) => {
    const id = `review-${question.id}-answer-${index}`;
    return (
      <div className="flex items-center gap-3" key={answer.id}>
        {question.multipleAnswers ? (
          <Checkbox checked={answerIds.includes(answer.id)} disabled id={id} />
        ) : (
          <RadioGroupItem value={answer.id.toString()} id={id} />
        )}
        <Label
          className="peer-disabled:cursor-default peer-disabled:opacity-100"
          htmlFor={id}
        >
          {answer.answerText}
        </Label>
        <AnswerMark
          isCorrect={answer.isCorrect}
          isSelected={answerIds.includes(answer.id)}
        />
      </div>
    );
  });

  return (
    <>
      <CardHeader>{question.content}</CardHeader>
      <CardContent>
        {question.image && <QuestionImage src={question.image} />}
        {question.multipleAnswers ? (
          <div className="flex flex-col gap-2">{options}</div>
        ) : (
          <RadioGroup disabled defaultValue={answerIds[0]?.toString()}>
            {options}
          </RadioGroup>
        )}
      </CardContent>
    </>
  );
}

/**
 * Results of a finished quiz. The review of every question is hidden until
 * the user opens it, and can be filtered by outcome.
 */
export default function ReviewQuiz({
  questions,
  userAnswers,
  handleReset,
  showUnanswered = false,
  defaultOpen = true,
}: {
  questions: Question[];
  userAnswers: UserAnswer[];
  handleReset: () => void;
  // Offer the "senza risposta" filter (exam simulation).
  showUnanswered?: boolean;
  // Whether the list of questions starts open.
  defaultOpen?: boolean;
}) {
  const statuses: QuestionStatus[] = showUnanswered
    ? ["correct", "wrong", "unanswered"]
    : ["correct", "wrong"];
  const [openReview, setOpenReview] = useState(defaultOpen);
  const [filter, setFilter] = useState<QuestionStatus[]>(statuses);

  const correct = userAnswers.filter((a) => a.isCorrect).length;
  // Answers left empty (allowed in the exam simulation) are not wrong.
  const wrong = userAnswers.filter((a) => !a.isCorrect && isAnswered(a)).length;
  const answerIdsOf = (question: Question) =>
    userAnswers.find((a) => a.questionId === question.id)?.answerIds ?? [];

  const reviewed = questions.map((question, index) => ({
    question,
    index,
    status: getQuestionStatus(question, userAnswers),
  }));
  const counts = Object.fromEntries(
    (["correct", "wrong", "unanswered"] as const).map((status) => [
      status,
      reviewed.filter((item) => item.status === status).length,
    ]),
  ) as Record<QuestionStatus, number>;
  const visible = reviewed.filter((item) => filter.includes(item.status));

  const handleClose = () => {
    handleReset();
    scrollToTop();
  };

  const closeButton = (
    <Button
      variant="outline"
      onClick={handleClose}
      className="w-full sm:w-auto"
    >
      <IconX />
      Chiudi
    </Button>
  );

  return (
    <>
      <div className="flex items-center justify-between gap-4 mb-2">
        <h2 className="text-xl font-semibold mb-2">Risultati del quiz</h2>
        <ScoreCounters correct={correct} wrong={wrong} />
      </div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button
          variant={openReview ? "secondary" : "default"}
          onClick={() => setOpenReview(!openReview)}
          className="w-full sm:w-auto"
        >
          {openReview ? <IconEyeOff /> : <IconEye />}
          {openReview ? "Nascondi revisione" : "Rivedi quiz"}
        </Button>
        {openReview && (
          <ReviewFilter
            statuses={statuses}
            selected={filter}
            counts={counts}
            onChange={setFilter}
          />
        )}
        <div className="sm:ml-auto">{closeButton}</div>
      </div>

      {openReview && (
        <>
          <hr className="my-4 ml-4 mr-4" />
          {visible.length === 0 && (
            <p className="mb-4 text-center text-sm text-muted-foreground">
              Nessuna domanda corrisponde al filtro.
            </p>
          )}
          {visible.map(({ question, index }) => (
            <div key={question.id} className="mb-2">
              <QuestionHeading
                question={question}
                index={index}
                total={questions.length}
              />
              <Card className="mb-4">
                {getChain(question).map((node) => (
                  <ReviewAnswers
                    key={node.id}
                    question={node}
                    answerIds={answerIdsOf(node)}
                  />
                ))}
              </Card>
            </div>
          ))}
          {visible.length > 0 && (
            <div className="mb-4 flex justify-center">{closeButton}</div>
          )}
        </>
      )}
    </>
  );
}
