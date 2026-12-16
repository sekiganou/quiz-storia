import { IconX } from "@tabler/icons-react";
import { Card, CardContent, CardHeader } from "@workspace/ui/components/card";
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { Label } from "@workspace/ui/components/label";
import { Button } from "@workspace/ui/components/button";
import type { Question, UserAnswer } from "@/lib/types";
import { getChain, isAnswered } from "@/lib/quiz";
import { scrollToTop } from "@/lib/scrollToTop";
import ClozeText from "./ClozeText";
import AiBadge from "./AiBadge";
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

/** Every question with the user's answers and the solutions. */
export default function ReviewQuiz({
  questions,
  userAnswers,
  handleReset,
}: {
  questions: Question[];
  userAnswers: UserAnswer[];
  handleReset: () => void;
}) {
  const correct = userAnswers.filter((a) => a.isCorrect).length;
  // Answers left empty (allowed in the exam simulation) are not wrong.
  const wrong = userAnswers.filter((a) => !a.isCorrect && isAnswered(a)).length;
  const answerIdsOf = (question: Question) =>
    userAnswers.find((a) => a.questionId === question.id)?.answerIds ?? [];

  const handleClose = () => {
    handleReset();
    scrollToTop();
  };

  return (
    <>
      <div className="flex items-center justify-between gap-4 mb-2">
        <h2 className="text-xl font-semibold mb-2">Revisione del Quiz</h2>
        <ScoreCounters correct={correct} wrong={wrong} />
      </div>
      <hr className="my-4 ml-4 mr-4" />
      {questions.map((question, index) => (
        <div key={question.id} className="mb-2">
          <h3 className="text-md font-medium mb-4">
            Domanda {index + 1} di {questions.length} - {question.topic}
            {question.aiGenerated && <AiBadge />}
          </h3>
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
      <div className="mb-4 flex justify-center">
        <Button
          variant="outline"
          onClick={handleClose}
          className="w-full sm:w-auto"
        >
          <IconX />
          Chiudi
        </Button>
      </div>
    </>
  );
}
