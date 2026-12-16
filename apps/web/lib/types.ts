export type QuestionType = "choice" | "cloze";

export interface Answer {
  id: number;
  answerText: string;
  isCorrect: boolean;
  // Cloze only: the blank numbers this option correctly fills.
  blanks: number[];
}

export interface Question {
  id: number;
  type: QuestionType;
  topic: string;
  image: string | null;
  content: string;
  multipleAnswers: boolean;
  // Not a real exam question: generated with AI.
  aiGenerated: boolean;
  followUpQuestion: Question | null;
  answers: Answer[];
}

export interface UserAnswer {
  questionId: number;
  // For cloze questions the index is the blank number - 1: a blank left
  // empty is a hole in the array.
  answerIds: number[];
  isCorrect: boolean;
}
