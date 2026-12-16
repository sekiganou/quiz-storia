"use client";

import { useEffect, useState } from "react";
import {
  IconArrowsShuffle,
  IconChartDots2,
  IconList,
  IconSchool,
  IconTrashFilled,
  IconX,
} from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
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
import type { Question } from "@/lib/types";
import { statsStorage } from "@/lib/stats";
import { buildExam, ExamPartId } from "@/lib/exam";
import Quiz from "@/components/Quiz";
import Stats from "@/components/Stats";
import ExamQuiz from "@/components/ExamQuiz";
import { ChooseTopics } from "@/components/ChooseTopics";
import { QuestionCountDialog } from "@/components/QuestionCountDialog";
import { ExamDialog } from "@/components/ExamDialog";

// What is shown under the buttons. Quizzes lock the buttons until closed.
type View =
  | { kind: "none" }
  | { kind: "stats" }
  | { kind: "topics" }
  | { kind: "random"; questions: Question[]; count?: number }
  | { kind: "exam"; questions: Question[] };

export default function Page() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [view, setView] = useState<View>({ kind: "none" });
  const [openRandomDialog, setOpenRandomDialog] = useState(false);
  const [openExamDialog, setOpenExamDialog] = useState(false);
  const locked = view.kind !== "none" && view.kind !== "stats";

  useEffect(() => {
    fetch("/api/questions")
      .then((res) => res.json() as Promise<Question[]>)
      .then(setQuestions);
  }, []);

  const closeView = () => setView({ kind: "none" });

  const handleResetStats = () => {
    statsStorage.clear();
    closeView();
  };

  const handleStartRandom = (quizQuestions: Question[], count?: number) => {
    setOpenRandomDialog(false);
    setView({ kind: "random", questions: quizQuestions, count });
  };

  const handleStartExam = (available: Question[], parts: ExamPartId[]) => {
    setOpenExamDialog(false);
    setView({ kind: "exam", questions: buildExam(available, parts) });
  };

  return (
    <>
      <header className="flex items-center justify-between p-4 border-b gap-2">
        <div className="flex items-center gap-2">
          <img src="/icon0.svg" alt="Logo" className="h-7 w-auto" />
          <h1 className="text-2xl font-bold">Quiz Storia</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setView({ kind: "stats" })}>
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
          Metti alla prova le tue conoscenze con tutte le domande reali
          d&apos;esame!
        </p>
        <div className="flex flex-col gap-4 sm:flex-row">
          <Button onClick={() => setOpenRandomDialog(true)} disabled={locked}>
            <IconArrowsShuffle />
            Domande Casuali
          </Button>
          <Button onClick={() => setView({ kind: "topics" })} disabled={locked}>
            <IconList />
            Scegli Argomento
          </Button>
          <Button onClick={() => setOpenExamDialog(true)} disabled={locked}>
            <IconSchool />
            Simulazione d&apos;esame
          </Button>
        </div>
        <QuestionCountDialog
          open={openRandomDialog}
          onOpenChange={setOpenRandomDialog}
          questions={questions}
          onConfirm={handleStartRandom}
        />
        <ExamDialog
          open={openExamDialog}
          onOpenChange={setOpenExamDialog}
          questions={questions}
          onConfirm={handleStartExam}
        />
        <div className="mt-6 w-full max-w-2xl px-2 sm:px-0">
          {view.kind === "random" && (
            <Quiz
              questions={view.questions}
              quizQuestions={view.count}
              handleReset={closeView}
            />
          )}
          {view.kind === "exam" && (
            <ExamQuiz questions={view.questions} handleReset={closeView} />
          )}
          {view.kind === "topics" && (
            <ChooseTopics questions={questions} handleReset={closeView} />
          )}
          {view.kind === "stats" && (
            <Stats questions={questions} handleClose={closeView} />
          )}
        </div>
        <footer className="my-8 w-full flex flex-col items-center gap-2 text-sm text-gray-500">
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
        </footer>
      </main>
    </>
  );
}
