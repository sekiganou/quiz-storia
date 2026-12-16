import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconCheck, IconChevronRight, IconX } from "@tabler/icons-react";
import { Card } from "@workspace/ui/components/card";
import { Progress } from "@workspace/ui/components/progress";
import { Button } from "@workspace/ui/components/button";
import { Form } from "@workspace/ui/components/form";
import type { Question, UserAnswer } from "@/lib/types";
import {
  AnswerValue,
  buildRequiredSchema,
  getChain,
  mapCorrectAnswers,
  shuffleQuestions,
  toUserAnswer,
} from "@/lib/quiz";
import { statsStorage } from "@/lib/stats";
import { scrollToTop } from "@/lib/scrollToTop";
import QuestionFields from "./QuestionFields";
import ReviewQuiz from "./ReviewQuiz";
import AiBadge from "./AiBadge";
import ScoreCounters from "./ScoreCounters";

/** Quiz one question at a time, with the solution shown after each answer. */
export default function Quiz({
  questions,
  quizQuestions,
  handleReset,
}: {
  questions: Question[];
  quizQuestions?: number;
  handleReset: () => void;
}) {
  const [quizSet] = useState(() =>
    shuffleQuestions(questions).slice(0, quizQuestions ?? questions.length),
  );
  const [correctAnswers] = useState(() => mapCorrectAnswers(quizSet));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [openReview, setOpenReview] = useState(false);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);

  const total = quizSet.length;
  const currentQuestion = quizSet[currentIndex]!;
  const isLast = currentIndex >= total - 1;
  const correctCount = userAnswers.filter((a) => a.isCorrect).length;
  const answeredQuestions = currentIndex + (showResult ? 1 : 0);

  const form = useForm<Record<string, AnswerValue>>({
    resolver: zodResolver(buildRequiredSchema(currentQuestion, correctAnswers)),
  });

  const handleNext = () => {
    setCurrentIndex(currentIndex + 1);
    setShowResult(false);
    form.reset();
    scrollToTop();
  };

  const handleOpenReview = () => {
    setOpenReview(true);
    scrollToTop();
  };

  const onSubmit = (data: Record<string, AnswerValue>) => {
    const answers = getChain(currentQuestion).map((node) =>
      toUserAnswer(node, data[`${node.id}`], correctAnswers),
    );
    statsStorage.add({
      topic: currentQuestion.topic,
      totalCorrectAnswers: answers.filter((a) => a.isCorrect).length,
      totalAnswers: answers.length,
    });
    setUserAnswers((prev) => [...prev, ...answers]);
    setShowResult(true);
    scrollToTop();
  };

  if (openReview) {
    return (
      <div className="mt-6 w-full max-w-2xl">
        <ReviewQuiz
          questions={quizSet}
          userAnswers={userAnswers}
          handleReset={handleReset}
        />
      </div>
    );
  }

  return (
    <>
      <h2 className="text-xl font-semibold mb-2">
        Quiz casuale ({total} domand{total === 1 ? "a" : "e"})
      </h2>
      <div className="flex items-center gap-4 mb-2">
        <Progress
          value={Math.round((answeredQuestions / total) * 100)}
          className="flex-1"
        />
        <ScoreCounters
          correct={correctCount}
          wrong={userAnswers.length - correctCount}
        />
      </div>
      <h3 className="text-md font-medium mb-4">
        Domanda {currentIndex + 1} di {total} - {currentQuestion.topic}
        {currentQuestion.aiGenerated && <AiBadge />}
      </h3>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card>
            <QuestionFields
              question={currentQuestion}
              form={form}
              correctAnswers={correctAnswers}
              showResult={showResult}
            />
          </Card>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
            <Button
              variant="outline"
              type="submit"
              disabled={showResult}
              className="w-full sm:w-auto"
            >
              <IconCheck />
              Invia Risposta
            </Button>
            {showResult && (
              <Button
                type="button"
                onClick={isLast ? handleOpenReview : handleNext}
                className="w-full sm:w-auto sm:mr-32"
              >
                <IconChevronRight />
                {isLast ? "Rivedi Risultati" : "Domanda Successiva"}
              </Button>
            )}
            <Button type="button" variant="destructive" onClick={handleReset}>
              <IconX />
              Abbandona
            </Button>
          </div>
        </form>
      </Form>
    </>
  );
}
