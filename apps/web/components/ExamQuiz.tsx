"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Question, UserAnswer } from "@/app/actions/questions";
import { Card } from "@workspace/ui/components/card";
import { Progress } from "@workspace/ui/components/progress";
import { Button } from "@workspace/ui/components/button";
import { Form } from "@workspace/ui/components/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog";
import {
  IconChevronLeft,
  IconChevronRight,
  IconEraser,
  IconSend,
  IconX,
} from "@tabler/icons-react";
import { cn } from "@workspace/ui/lib/utils";
import { statsByTopicStorage } from "@/app/actions/stats";
import { getQuestionPart } from "@/lib/exam";
import { mapCorrectAnswers, shuffleAnswers } from "./Quiz";
import { renderQuestion } from "./renderQuestion";
import ReviewQuiz from "./ReviewQuiz";
import ExamResult from "./ExamResult";
import AiBadge from "./AiBadge";

type FieldValue = string | (string | undefined)[] | undefined;
type ExamValues = Record<string, FieldValue>;

function getChain(question: Question): Question[] {
  return question.followUpQuestion
    ? [question, ...getChain(question.followUpQuestion)]
    : [question];
}

const hasValue = (value: FieldValue) =>
  Array.isArray(value) ? value.some((v) => v !== undefined) : !!value;

// Selected answer ids. For cloze questions the index is the blank number - 1,
// so a blank left empty stays a hole in the array.
function toAnswerIds(value: FieldValue): number[] {
  if (!Array.isArray(value)) return value ? [Number(value)] : [];
  const ids: number[] = [];
  value.forEach((v, i) => {
    if (v !== undefined) ids[i] = Number(v);
  });
  return ids;
}

function isAnswerCorrect(
  question: Question,
  answerIds: number[],
  correctIds: number[]
) {
  if (question.type === "cloze") {
    return correctIds.every((id, i) => answerIds[i] === id);
  }
  return (
    answerIds.length === correctIds.length &&
    answerIds.every((id) => correctIds.includes(id))
  );
}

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
  const [examQuestions] = useState(() =>
    questions.map((question) => shuffleAnswers({ question }))
  );
  const [correctAnswers] = useState(() => mapCorrectAnswers(examQuestions));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>();

  // No validation: every answer can be left empty.
  const form = useForm<ExamValues>({ defaultValues: {} });
  const values = form.watch();

  const isAnswered = (question: Question) =>
    getChain(question).some((node) => hasValue(values[`${node.id}`]));
  const answeredCount = examQuestions.filter(isAnswered).length;
  const unansweredCount = examQuestions.length - answeredCount;

  const currentQuestion = examQuestions[currentIndex]!;
  const currentPart = getQuestionPart(currentQuestion);
  const isLast = currentIndex === examQuestions.length - 1;

  const scrollToTop = () =>
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

  const clearCurrentAnswer = () =>
    getChain(currentQuestion).forEach((node) =>
      form.setValue(`${node.id}`, undefined)
    );

  const goTo = (index: number) => {
    setCurrentIndex(index);
    scrollToTop();
  };

  const handleSubmitExam = () => {
    const formValues = form.getValues();
    const answers = examQuestions.flatMap(getChain).map((node) => {
      const answerIds = toAnswerIds(formValues[`${node.id}`]);
      return {
        questionId: node.id,
        answerIds,
        isCorrect: isAnswerCorrect(
          node,
          answerIds,
          correctAnswers.get(node.id) ?? []
        ),
      };
    });

    // Le statistiche tengono conto solo delle domande a cui si è risposto.
    examQuestions.forEach((question) => {
      const answered = getChain(question)
        .map((node) => answers.find((a) => a.questionId === node.id)!)
        .filter((answer) => answer.answerIds.some((id) => id !== undefined));
      if (answered.length === 0) return;
      statsByTopicStorage.add({
        topic: question.topic,
        totalCorrectAnswers: answered.filter((a) => a.isCorrect).length,
        totalAnswers: answered.length,
      });
    });

    setUserAnswers(answers);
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
        Simulazione d&apos;esame ({examQuestions.length} domande)
      </h2>
      <div className="flex items-center gap-4 mb-4">
        <Progress
          value={(answeredCount / examQuestions.length) * 100}
          className="flex-1"
        />
        <span className="text-sm text-muted-foreground">
          {answeredCount}/{examQuestions.length} risposte
        </span>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {examQuestions.map((question, index) => (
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
            className={cn(
              index > 0 &&
              getQuestionPart(question) !==
              getQuestionPart(examQuestions[index - 1]!) &&
              "ml-4"
            )}
            onClick={() => goTo(index)}
            aria-label={`Vai alla domanda ${index + 1}`}
          >
            {index + 1}
          </Button>
        ))}
      </div>

      <h3 className="text-md font-medium mb-4">
        Domanda {currentIndex + 1} di {examQuestions.length}
        {currentPart && ` (${currentPart.label.toLowerCase()})`} -{" "}
        {currentQuestion.topic}
        {currentQuestion.aiGenerated && <AiBadge />}
      </h3>

      <Form {...form}>
        <form onSubmit={(event) => event.preventDefault()}>
          <Card key={currentQuestion.id}>
            {renderQuestion(
              currentQuestion,
              `${currentQuestion.id}`,
              form,
              correctAnswers,
              false
            )}
          </Card>

          <div className="mt-2 flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!isAnswered(currentQuestion)}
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
                disabled={isLast}
                onClick={() => goTo(currentIndex + 1)}
                className="flex-1 sm:flex-none"
              >
                Successiva
                <IconChevronRight />
              </Button>
            </div>
            <div className="flex gap-2">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button type="button" className="flex-1 sm:flex-none">
                    <IconSend />
                    Consegna
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Consegnare la simulazione?</AlertDialogTitle>
                    <AlertDialogDescription>
                      {unansweredCount === 0
                        ? "Hai risposto a tutte le domande."
                        : `Hai ${unansweredCount} domand${unansweredCount === 1 ? "a" : "e"} senza risposta, che varranno 0 punti.`}{" "}
                      Dopo la consegna non potrai più modificare le risposte.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>
                      <IconX />
                      Annulla
                    </AlertDialogCancel>
                    <AlertDialogAction onClick={handleSubmitExam}>
                      <IconSend />
                      Consegna
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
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
