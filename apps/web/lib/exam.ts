import type { Question, UserAnswer } from "@/app/actions/questions";
import { getClozeSolution } from "@/lib/cloze";
import { shuffleArray } from "@/lib/shuffleArray";

export type ExamPartId = "pt1" | "pt2";

export interface ExamPart {
  id: ExamPartId;
  label: string;
  questionCount: number;
  questionPoints: number;
}

export const EXAM_PARTS: ExamPart[] = [
  { id: "pt1", label: "Prima parte", questionCount: 16, questionPoints: 2 },
  { id: "pt2", label: "Seconda parte", questionCount: 4, questionPoints: 8 },
];

export const getPartMaxScore = (part: ExamPart) =>
  part.questionCount * part.questionPoints;

// The topic starts with the part, e.g. "pt1 - Storia dei sistemi operativi".
export const getQuestionPart = (question: Question) =>
  EXAM_PARTS.find((part) => question.topic.startsWith(part.id));

export const getPartQuestions = (questions: Question[], part: ExamPart) =>
  questions.filter((question) => getQuestionPart(question)?.id === part.id);

/** Random questions for each chosen part, the first part first. */
export function buildExam(questions: Question[], partIds: ExamPartId[]) {
  return EXAM_PARTS.filter((part) => partIds.includes(part.id)).flatMap(
    (part) =>
      shuffleArray(getPartQuestions(questions, part)).slice(
        0,
        part.questionCount
      )
  );
}

function getChain(question: Question): Question[] {
  return question.followUpQuestion
    ? [question, ...getChain(question.followUpQuestion)]
    : [question];
}

/**
 * Points earned on a question worth `points`.
 * Each correct answer (or correctly filled blank) is worth points / total
 * correct answers; follow-up questions split the points equally.
 * In multiple-answer questions each wrong choice takes away one correct
 * answer's worth, but never below zero for that question.
 */
export function scoreQuestion(
  question: Question,
  userAnswers: UserAnswer[],
  points: number
): number {
  const chain = getChain(question);
  const share = points / chain.length;
  return chain.reduce((total, node) => {
    const selected =
      userAnswers.find((answer) => answer.questionId === node.id)?.answerIds ??
      [];
    if (node.type === "cloze") {
      const solution = getClozeSolution(node);
      const filled = solution.filter((id, i) => selected[i] === id).length;
      return total + (share * filled) / solution.length;
    }
    const correctIds = node.answers
      .filter((answer) => answer.isCorrect)
      .map((answer) => answer.id);
    if (correctIds.length === 0) return total;
    const hits = correctIds.filter((id) => selected.includes(id)).length;
    const misses = selected.filter((id) => !correctIds.includes(id)).length;
    return total + (share * Math.max(0, hits - misses)) / correctIds.length;
  }, 0);
}

export interface ExamPartResult {
  part: ExamPart;
  score: number;
  maxScore: number;
}

export function computeExamResult(
  questions: Question[],
  userAnswers: UserAnswer[]
) {
  const parts: ExamPartResult[] = EXAM_PARTS.flatMap((part) => {
    const partQuestions = getPartQuestions(questions, part);
    if (partQuestions.length === 0) return [];
    const score = partQuestions.reduce(
      (total, question) =>
        total + scoreQuestion(question, userAnswers, part.questionPoints),
      0
    );
    return [{ part, score, maxScore: getPartMaxScore(part) }];
  });
  const finalScore =
    parts.reduce((total, result) => total + result.score, 0) /
    Math.max(parts.length, 1);
  return { parts, finalScore };
}

export const formatScore = (score: number) =>
  score.toLocaleString("it-IT", { maximumFractionDigits: 2 });

const EPSILON = 1e-9;

/** Arrotonda per eccesso solo se la parte decimale supera 0,5. */
export function roundGrade(score: number) {
  const floor = Math.floor(score + EPSILON);
  return score - floor > 0.5 + EPSILON ? floor + 1 : floor;
}

/** Voto finale come sul libretto: lode sopra 30, insufficiente sotto 18. */
export function getGradeLabel(score: number) {
  const grade = roundGrade(score);
  if (grade > 30) return "30 e lode";
  if (grade >= 18) return String(grade);
  return "Insufficiente";
}
