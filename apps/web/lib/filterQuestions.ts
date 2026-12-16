import type { Question } from "@/app/actions/questions";

export const filterQuestions = (questions: Question[], includeAi: boolean) =>
  includeAi ? questions : questions.filter((q) => !q.aiGenerated);
