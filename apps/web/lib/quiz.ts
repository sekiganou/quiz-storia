import { z, type ZodTypeAny } from "zod";
import { getClozeSolution } from "@/lib/cloze";
import { shuffleArray } from "@/lib/shuffleArray";
import type { Question, UserAnswer } from "@/lib/types";

/** Form value of a question: an answer id, or a list for checkboxes and cloze. */
export type AnswerValue = string | (string | undefined)[] | undefined;

export const filterQuestions = (questions: Question[], includeAi: boolean) =>
  includeAi ? questions : questions.filter((q) => !q.aiGenerated);

/** The question followed by its follow-up questions. */
export function getChain(question: Question): Question[] {
  return question.followUpQuestion
    ? [question, ...getChain(question.followUpQuestion)]
    : [question];
}

export function shuffleAnswers(question: Question): Question {
  return {
    ...question,
    answers: shuffleArray(question.answers),
    followUpQuestion: question.followUpQuestion
      ? shuffleAnswers(question.followUpQuestion)
      : null,
  };
}

export const shuffleQuestions = (questions: Question[]) =>
  shuffleArray(questions.map(shuffleAnswers));

/** Correct answer ids of every question and follow-up, by question id. */
export function mapCorrectAnswers(questions: Question[]) {
  return new Map(
    questions
      .flatMap(getChain)
      .map((question) => [question.id, getCorrectAnswerIds(question)]),
  );
}

function getCorrectAnswerIds(question: Question): number[] {
  return question.type === "cloze"
    ? getClozeSolution(question)
    : question.answers.filter((a) => a.isCorrect).map((a) => a.id);
}

/** Selected answer ids, keeping the blank positions of cloze questions. */
export function toAnswerIds(value: AnswerValue): number[] {
  if (!Array.isArray(value)) return value ? [Number(value)] : [];
  const ids: number[] = [];
  value.forEach((v, i) => {
    if (v !== undefined) ids[i] = Number(v);
  });
  return ids;
}

export const hasAnswerValue = (value: AnswerValue) =>
  Array.isArray(value) ? value.some((v) => v !== undefined) : !!value;

export const isAnswered = (answer: UserAnswer) =>
  answer.answerIds.some((id) => id !== undefined);

/** Cloze answers are compared blank by blank, the others as a set. */
export function isAnswerCorrect(
  question: Question,
  answerIds: number[],
  correctIds: number[],
) {
  if (question.type === "cloze") {
    return (
      answerIds.length === correctIds.length &&
      correctIds.every((id, i) => answerIds[i] === id)
    );
  }
  const selected = new Set(answerIds);
  return (
    selected.size === correctIds.length &&
    correctIds.every((id) => selected.has(id))
  );
}

export function toUserAnswer(
  question: Question,
  value: AnswerValue,
  correctAnswers: Map<number, number[]>,
): UserAnswer {
  const answerIds = toAnswerIds(value);
  return {
    questionId: question.id,
    answerIds,
    isCorrect: isAnswerCorrect(
      question,
      answerIds,
      correctAnswers.get(question.id) ?? [],
    ),
  };
}

/** Validation that asks for an answer to the question and its follow-ups. */
export function buildRequiredSchema(
  question: Question,
  correctAnswers: Map<number, number[]>,
) {
  const shape: Record<string, ZodTypeAny> = {};
  getChain(question).forEach((node) => {
    const answerIds = node.answers.map((a) => a.id.toString()) as [
      string,
      ...string[],
    ];
    const blanksCount = correctAnswers.get(node.id)?.length ?? 0;
    shape[`${node.id}`] =
      node.type === "cloze"
        ? z
            .array(z.enum(answerIds).optional(), {
              required_error: "Completa tutti gli spazi.",
            })
            .refine(
              (values) =>
                Array.from({ length: blanksCount }).every((_, i) => values[i]),
              { message: "Completa tutti gli spazi." },
            )
        : node.multipleAnswers
          ? z.array(z.enum(answerIds)).min(1, {
              message: "Seleziona almeno una risposta.",
            })
          : z.enum(answerIds, {
              required_error: "Rispondi a tutte le domande.",
            });
  });
  return z.object(shape);
}

export type QuestionStatus = "correct" | "wrong" | "unanswered";

/** Outcome of a question with its follow-ups: right only if all are right. */
export function getQuestionStatus(
  question: Question,
  userAnswers: UserAnswer[],
): QuestionStatus {
  const answers = getChain(question).map((node) =>
    userAnswers.find((a) => a.questionId === node.id),
  );
  if (!answers.some((a) => a && isAnswered(a))) return "unanswered";
  return answers.every((a) => a?.isCorrect) ? "correct" : "wrong";
}
