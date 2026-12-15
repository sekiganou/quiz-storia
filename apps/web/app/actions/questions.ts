"use server";

import { readFileSync } from "fs";
import path from "path";
import { getClozeBlanks } from "@/lib/cloze";

export interface UserAnswer {
  questionId: number;
  answerIds: number[];
  isCorrect: boolean;
}

interface Answer {
  id: number;
  answerText: string;
  isCorrect: boolean;
  // Cloze only: the blank numbers this option correctly fills.
  blanks: number[];
}

export type QuestionType = "choice" | "cloze";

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

const QUESTION_LETTER = "Q";
const FOLLOWUPQUESTION_LETTER = "U";
const TRUEANSWER_LETTER = "T";
const FALSEANSWER_LETTER = "F";
const IMAGE_LETTER = "I";
const TOPIC_LETTER = "N";
const MULTIPLE_ANSWERS_LETTER = "M";
const AI_GENERATED_LETTER = "A";
const CLOZE_QUESTION_LETTER = "C";
const CLOZE_WRONG_OPTION_LETTER = "O";
const LINE_PREFIX_REGEX = /^([A-Z]|\d+):/;
const IMAGE_PATH_PREFIX = "/images/";

export async function getQuestions() {
  const fullPath = path.join(process.cwd(), "public", "questions.txt");
  return await loadQuestionsFromFile(fullPath);
}

async function loadQuestionsFromFile(fullPath: string): Promise<Question[]> {
  let questionId = 0;
  let fileContent = readFileSync(fullPath, "utf-8");
  const lines = fileContent.split("\n").filter((line) => line.trim() !== "");
  let questions: Question[] = [];
  let currentQuestion: Question | null = null;
  lines.forEach((line) => {
    const prefix = line.match(LINE_PREFIX_REGEX)?.[1];
    if (
      !prefix ||
      ![
        QUESTION_LETTER,
        FOLLOWUPQUESTION_LETTER,
        TRUEANSWER_LETTER,
        FALSEANSWER_LETTER,
        IMAGE_LETTER,
        TOPIC_LETTER,
        MULTIPLE_ANSWERS_LETTER,
        AI_GENERATED_LETTER,
        CLOZE_QUESTION_LETTER,
        CLOZE_WRONG_OPTION_LETTER,
      ].includes(prefix) && !/^\d+$/.test(prefix)
    ) {
      throw new Error(`Invalid line format: ${line}`);
    }
    let currentText = line.slice(prefix.length + 1).trim();
    let currentLetter = /^\d+$/.test(prefix) ? "blank" : prefix;
    switch (currentLetter) {
      case QUESTION_LETTER:
      case CLOZE_QUESTION_LETTER: {
        currentQuestion = {
          id: questionId++,
          type: currentLetter === CLOZE_QUESTION_LETTER ? "cloze" : "choice",
          topic: "",
          image: null,
          content: currentText,
          multipleAnswers: false,
          aiGenerated: false,
          followUpQuestion: null,
          answers: [],
        };
        questions.push(currentQuestion);
        break;
      }
      case FOLLOWUPQUESTION_LETTER: {
        if (!currentQuestion) {
          throw new Error("Follow-up question without a main question");
        }
        if (currentQuestion.type === "cloze") {
          throw new Error(`Follow-up questions are not supported after cloze questions: ${line}`);
        }
        const followUpQuestion: Question = {
          id: questionId++,
          type: "choice",
          topic: currentQuestion.topic,
          content: currentText,
          image: null,
          multipleAnswers: false,
          aiGenerated: currentQuestion.aiGenerated,
          followUpQuestion: null,
          answers: [],
        };
        currentQuestion.followUpQuestion = followUpQuestion;
        currentQuestion = followUpQuestion;
        break;
      }
      case TRUEANSWER_LETTER: {
        if (!currentQuestion) {
          throw new Error("True answer without a main question");
        }
        if (currentQuestion.type === "cloze") {
          throw new Error(`T/F answers are not allowed in cloze questions: ${line}`);
        }
        currentQuestion.answers.push({
          id: currentQuestion.answers.length + 1,
          answerText: currentText,
          isCorrect: true,
          blanks: [],
        });
        break;
      }
      case FALSEANSWER_LETTER: {
        if (!currentQuestion) {
          throw new Error("False answer without a main question");
        }
        if (currentQuestion.type === "cloze") {
          throw new Error(`T/F answers are not allowed in cloze questions: ${line}`);
        }
        currentQuestion.answers.push({
          id: currentQuestion.answers.length + 1,
          answerText: currentText,
          isCorrect: false,
          blanks: [],
        });
        break;
      }
      case IMAGE_LETTER: {
        if (!currentQuestion) {
          throw new Error("Image without a main question");
        }
        const imagePath = IMAGE_PATH_PREFIX + currentText;
        currentQuestion.image = imagePath;
        break;
      }
      case TOPIC_LETTER: {
        if (!currentQuestion) {
          throw new Error("Title without a main question");
        }
        currentQuestion.topic = currentText;
        break;
      }
      case MULTIPLE_ANSWERS_LETTER: {
        if (!currentQuestion) {
          throw new Error("Multiple-answer marker without a main question");
        }
        if (currentText !== "true") {
          throw new Error("Multiple-answer marker must be 'true'");
        }
        currentQuestion.multipleAnswers = true;
        break;
      }
      case AI_GENERATED_LETTER: {
        if (!currentQuestion) {
          throw new Error("AI-generated marker without a main question");
        }
        if (currentText !== "true") {
          throw new Error("AI-generated marker must be 'true'");
        }
        currentQuestion.aiGenerated = true;
        break;
      }
      case "blank":
      case CLOZE_WRONG_OPTION_LETTER: {
        if (!currentQuestion || currentQuestion.type !== "cloze") {
          throw new Error(`Cloze option without a cloze question: ${line}`);
        }
        const blank = currentLetter === "blank" ? Number(prefix) : null;
        // The same text may be the right fill for several blanks: keep one option.
        let option = currentQuestion.answers.find(
          (answer) => answer.answerText === currentText
        );
        if (!option) {
          option = {
            id: currentQuestion.answers.length + 1,
            answerText: currentText,
            isCorrect: false,
            blanks: [],
          };
          currentQuestion.answers.push(option);
        }
        if (blank !== null) {
          option.blanks.push(blank);
          option.isCorrect = true;
        }
        break;
      }
      default:
        break;
    }
  });
  questions.filter((q) => q.type === "cloze").forEach(validateCloze);
  return questions;
}

function validateCloze(question: Question) {
  const blanks = getClozeBlanks(question.content);
  const expected = blanks.map((_, index) => index + 1);
  if (
    blanks.length === 0 ||
    [...blanks].sort((a, b) => a - b).some((blank, index) => blank !== expected[index])
  ) {
    throw new Error(
      `Cloze blanks must be numbered (1)..(n) exactly once: ${question.content}`
    );
  }
  expected.forEach((blank) => {
    const solutions = question.answers.filter((answer) => answer.blanks.includes(blank));
    if (solutions.length !== 1) {
      throw new Error(
        `Cloze blank (${blank}) must have exactly one solution: ${question.content}`
      );
    }
  });
  question.answers.forEach((answer) => {
    if (answer.blanks.some((blank) => blank > blanks.length)) {
      throw new Error(
        `Cloze solution for a blank missing from the text: ${answer.answerText}`
      );
    }
  });
}
