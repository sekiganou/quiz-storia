"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  IconChevronLeft,
  IconChevronRight,
  IconEraser,
  IconX,
} from "@tabler/icons-react";
import { Card } from "@workspace/ui/components/card";
import { Progress } from "@workspace/ui/components/progress";
import { Button } from "@workspace/ui/components/button";
import { Form } from "@workspace/ui/components/form";
import type { Question, UserAnswer } from "@/lib/types";
import {
  AnswerValue,
  getChain,
  hasAnswerValue,
  isAnswered,
  mapCorrectAnswers,
  shuffleAnswers,
  toUserAnswer,
} from "@/lib/quiz";
import { getQuestionPart } from "@/lib/exam";
import { statsStorage } from "@/lib/stats";
import { scrollToTop } from "@/lib/scrollToTop";
import QuestionFields from "./QuestionFields";
import ReviewQuiz from "./ReviewQuiz";
import ExamResult from "./ExamResult";
import ExamNavigator from "./ExamNavigator";
import ExamSubmitDialog from "./ExamSubmitDialog";
import AiBadge from "./AiBadge";

/**
 * Simulazione d'esame: si può navigare liberamente tra le domande, lasciarle
 * vuote e le soluzioni si vedono solo dopo la consegna.
 */
export default function ExamQuiz({
  questions,
  handleReset,
}: {
  questions: Question[];
  handleReset: () => void;
}) {
  const [examQuestions] = useState(() => questions.map(shuffleAnswers));
  const [correctAnswers] = useState(() => mapCorrectAnswers(examQuestions));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>();

  // No validation: every answer can be left empty.
  const form = useForm<Record<string, AnswerValue>>({ defaultValues: {} });
  const values = form.watch();

  const total = examQuestions.length;
  const currentQuestion = examQuestions[currentIndex]!;
  const currentPart = getQuestionPart(currentQuestion);
  const isQuestionAnswered = (question: Question) =>
    getChain(question).some((node) => hasAnswerValue(values[`${node.id}`]));
  const answeredCount = examQuestions.filter(isQuestionAnswered).length;

  const goTo = (index: number) => {
    setCurrentIndex(index);
    scrollToTop();
  };

  const clearCurrentAnswer = () =>
    getChain(currentQuestion).forEach((node) =>
      form.setValue(`${node.id}`, undefined),
    );

  const handleSubmitExam = () => {
    const formValues = form.getValues();
    const answersOf = (question: Question) =>
      getChain(question).map((node) =>
        toUserAnswer(node, formValues[`${node.id}`], correctAnswers),
      );

    // Le statistiche tengono conto solo delle risposte date.
    examQuestions.forEach((question) => {
      const answered = answersOf(question).filter(isAnswered);
      if (answered.length === 0) return;
      statsStorage.add({
        topic: question.topic,
        totalCorrectAnswers: answered.filter((a) => a.isCorrect).length,
        totalAnswers: answered.length,
      });
    });

    setUserAnswers(examQuestions.flatMap(answersOf));
    scrollToTop();
  };

  if (userAnswers) {
    return (
      <div className="mt-6 w-full max-w-2xl">
        <ExamResult questions={examQuestions} userAnswers={userAnswers} />
        <ReviewQuiz
          questions={examQuestions}
          userAnswers={userAnswers}
          handleReset={handleReset}
        />
      </div>
    );
  }

  return (
    <>
      <h2 className="text-xl font-semibold mb-2">
        Simulazione d&apos;esame ({total} domande)
      </h2>
      <div className="flex items-center gap-4 mb-4">
        <Progress value={(answeredCount / total) * 100} className="flex-1" />
        <span className="text-sm text-muted-foreground">
          {answeredCount}/{total} risposte
        </span>
      </div>

      <ExamNavigator
        questions={examQuestions}
        currentIndex={currentIndex}
        isAnswered={isQuestionAnswered}
        onSelect={goTo}
      />

      <h3 className="text-md font-medium mb-4">
        Domanda {currentIndex + 1} di {total}
        {currentPart && ` (${currentPart.label.toLowerCase()})`} -{" "}
        {currentQuestion.topic}
        {currentQuestion.aiGenerated && <AiBadge />}
      </h3>

      <Form {...form}>
        <form onSubmit={(event) => event.preventDefault()}>
          <Card key={currentQuestion.id}>
            <QuestionFields
              question={currentQuestion}
              form={form}
              correctAnswers={correctAnswers}
            />
          </Card>

          <div className="mt-2 flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!isQuestionAnswered(currentQuestion)}
              onClick={clearCurrentAnswer}
            >
              <IconEraser />
              Lascia vuota
            </Button>
          </div>

          <div className="mt-4 mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={currentIndex === 0}
                onClick={() => goTo(currentIndex - 1)}
                className="flex-1 sm:flex-none"
              >
                <IconChevronLeft />
                Precedente
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={currentIndex === total - 1}
                onClick={() => goTo(currentIndex + 1)}
                className="flex-1 sm:flex-none"
              >
                Successiva
                <IconChevronRight />
              </Button>
            </div>
            <div className="flex gap-2">
              <ExamSubmitDialog
                unansweredCount={total - answeredCount}
                onConfirm={handleSubmitExam}
              />
              <Button
                type="button"
                variant="destructive"
                onClick={handleReset}
                className="flex-1 sm:flex-none"
              >
                <IconX />
                Abbandona
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </>
  );
}
