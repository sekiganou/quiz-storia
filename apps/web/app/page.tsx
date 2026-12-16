"use client";

import Quiz from "@/components/Quiz";
import Stats from "@/components/Stats";
import { Button } from "@workspace/ui/components/button";
import { useEffect, useState } from "react";
import { statsByTopicStorage } from "./actions/stats";
import { ChooseTopics } from "@/components/ChooseTopics";
import { QuestionCountDialog } from "@/components/QuestionCountDialog";
import { ExamDialog } from "@/components/ExamDialog";
import ExamQuiz from "@/components/ExamQuiz";
import { buildExam, ExamPartId } from "@/lib/exam";
import {
  IconArrowsShuffle,
  IconChartDots2,
  IconList,
  IconSchool,
  IconTrashFilled,
  IconX,
} from "@tabler/icons-react";
import { Question } from "./actions/questions";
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

export default function Page() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [openRandomQuiz, setOpenRandomQuiz] = useState(false);
  const [openExam, setOpenExam] = useState(false);
  const [openExamDialog, setOpenExamDialog] = useState(false);
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [openStats, setOpenStats] = useState(false);
  const [openChooseTopicQuiz, setOpenChooseTopicQuiz] = useState(false);
  const [locked, setLocked] = useState(false);
  const [openRandomCountDialog, setOpenRandomCountDialog] = useState(false);
  const [randomQuizCount, setRandomQuizCount] = useState<number>();
  const [randomQuizQuestions, setRandomQuizQuestions] = useState<Question[]>(
    []
  );

  const handleResetStats = () => {
    statsByTopicStorage.clear();
    setOpenStats(false);
  };

  const handleOpenChooseTopicQuiz = () => {
    setOpenChooseTopicQuiz(true);
    setOpenRandomQuiz(false);
    setOpenExam(false);
    setOpenStats(false);
    setLocked(true);
  };

  const handleOpenRandomQuiz = (quizQuestions: Question[], count?: number) => {
    setRandomQuizQuestions(quizQuestions);
    setRandomQuizCount(count);
    setOpenRandomCountDialog(false);
    setOpenRandomQuiz(true);
    setOpenStats(false);
    setOpenChooseTopicQuiz(false);
    setLocked(true);
  };

  const handleOpenStats = () => {
    setOpenStats(true);
    setOpenExam(false);
    setOpenRandomQuiz(false);
    setOpenChooseTopicQuiz(false);
    setLocked(false);
  };

  const handleOpenExam = (
    availableQuestions: Question[],
    parts: ExamPartId[]
  ) => {
    setExamQuestions(buildExam(availableQuestions, parts));
    setOpenExamDialog(false);
    setOpenExam(true);
    setOpenStats(false);
    setOpenRandomQuiz(false);
    setOpenChooseTopicQuiz(false);
    setLocked(true);
  };

  const handleResetQuestions = () => {
    setOpenRandomQuiz(false);
    setOpenExam(false);
    setOpenStats(false);
    setOpenChooseTopicQuiz(false);
    setLocked(false);
    setQuestions([]);
  };

  useEffect(() => {
    async function fetchQuestions() {
      const res = await fetch("/api/questions");
      const questions = (await res.json()) as Question[];
      setQuestions(questions);
    }

    fetchQuestions();
  }, [locked]);
  return (
    <>
      <header className="flex items-center justify-between p-4 border-b gap-2">
        <div className="flex items-center gap-2">
          <img src="/icon0.svg" alt="Logo" className="h-7 w-auto" />
          <h1 className="text-2xl font-bold">Quiz Storia</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleOpenStats}>
            <IconChartDots2 />
            <span className="hidden sm:inline">Statistiche</span>
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <IconTrashFilled />
                <span className="hidden sm:inline">Reset</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Conferma Reset</AlertDialogTitle>
                <AlertDialogDescription>
                  Sei sicuro di voler resettare le statistiche? Questa azione
                  non può essere annullata.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>
                  <IconX /> Annulla
                </AlertDialogCancel>
                <AlertDialogAction onClick={handleResetStats}>
                  <IconTrashFilled />
                  Conferma
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </header>
      <main className="flex flex-col items-center w-full mt-8">
        <p className="mb-6 text-lg text-center max-w-xl">
          Metti alla prova le tue conoscenze con tutte le domande reali d'esame!
        </p>
        <div className="flex flex-col gap-4 sm:flex-row">
          <Button
            onClick={() => setOpenRandomCountDialog(true)}
            disabled={locked}
          >
            <IconArrowsShuffle />
            Domande Casuali
          </Button>
          <Button disabled={locked} onClick={handleOpenChooseTopicQuiz}>
            <IconList />
            Scegli Argomento
          </Button>
          <Button onClick={() => setOpenExamDialog(true)} disabled={locked}>
            <IconSchool />
            Simulazione d&apos;esame
          </Button>
        </div>
        <QuestionCountDialog
          open={openRandomCountDialog}
          onOpenChange={setOpenRandomCountDialog}
          questions={questions}
          onConfirm={handleOpenRandomQuiz}
        />
        <ExamDialog
          open={openExamDialog}
          onOpenChange={setOpenExamDialog}
          questions={questions}
          onConfirm={handleOpenExam}
        />
        <div className="mt-6 w-full max-w-2xl px-2 sm:px-0">
          {openRandomQuiz && (
            <Quiz
              questions={randomQuizQuestions}
              quizQuestions={randomQuizCount}
              handleReset={handleResetQuestions}
            />
          )}
          {openExam && (
            <ExamQuiz
              questions={examQuestions}
              handleReset={handleResetQuestions}
            />
          )}
          {openChooseTopicQuiz && (
            <ChooseTopics
              questions={questions}
              handleReset={handleResetQuestions}
            />
          )}
          {openStats && (
            <Stats
              questions={questions}
              handleClose={() => setOpenStats(false)}
            />
          )}
        </div>
        <footer className="my-8 w-full flex flex-col items-center gap-2 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <span>
              <span className="font-semibold text-gray-700">Quiz Storia</span>{" "}
              &mdash; Made by{" "}
              <a
                href="https://github.com/sekiganou"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-white"
              >
                sekiganou
              </a>
            </span>
          </div>
        </footer>
      </main>
    </>
  );
}
