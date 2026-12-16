import { readFileSync } from "fs";
import path from "path";
import { getClozeBlanks } from "@/lib/cloze";
import type { Answer, Question } from "@/lib/types";

/**
 * Parser of public/questions.txt. Each line starts with a prefix:
 * Q question, C cloze question, U follow-up question, T/F right/wrong answer,
 * I image, N topic, M multiple answers, A generated with AI,
 * <n> solution of cloze blank n, O wrong cloze option.
 */

const QUESTIONS_FILE = path.join(process.cwd(), "public", "questions.txt");
const IMAGE_PATH_PREFIX = "/images/";
const LINE_PREFIX_REGEX = /^([A-Z]|\d+):/;
const BLANK_PREFIX_REGEX = /^\d+$/;

type Prefix =
  | "Q"
  | "C"
  | "U"
  | "T"
  | "F"
  | "I"
  | "N"
  | "M"
  | "A"
  | "O"
  | "blank";

const PREFIXES = new Set<string>([
  "Q",
  "C",
  "U",
  "T",
  "F",
  "I",
  "N",
  "M",
  "A",
  "O",
]);

export async function getQuestions(): Promise<Question[]> {
  return parseQuestions(readFileSync(QUESTIONS_FILE, "utf-8"));
}

export function parseQuestions(fileContent: string): Question[] {
  const questions: Question[] = [];
  let nextId = 0;
  let current: Question | null = null;

  const newQuestion = (fields: Partial<Question>): Question => ({
    id: nextId++,
    type: "choice",
    topic: "",
    image: null,
    content: "",
    multipleAnswers: false,
    aiGenerated: false,
    followUpQuestion: null,
    answers: [],
    ...fields,
  });

  const requireQuestion = (what: string, line: string): Question => {
    if (!current) throw new Error(`${what} without a main question: ${line}`);
    return current;
  };

  const requireChoice = (what: string, line: string): Question => {
    const question = requireQuestion(what, line);
    if (question.type === "cloze") {
      throw new Error(`${what} is not allowed in cloze questions: ${line}`);
    }
    return question;
  };

  const requireTrue = (text: string, what: string) => {
    if (text !== "true") throw new Error(`${what} marker must be 'true'`);
  };

  const addAnswer = (question: Question, answer: Omit<Answer, "id">) => {
    const created = { id: question.answers.length + 1, ...answer };
    question.answers.push(created);
    return created;
  };

  fileContent
    .split("\n")
    .filter((line) => line.trim() !== "")
    .forEach((line) => {
      const rawPrefix = line.match(LINE_PREFIX_REGEX)?.[1];
      const isBlank = !!rawPrefix && BLANK_PREFIX_REGEX.test(rawPrefix);
      if (!rawPrefix || (!PREFIXES.has(rawPrefix) && !isBlank)) {
        throw new Error(`Invalid line format: ${line}`);
      }
      const prefix = (isBlank ? "blank" : rawPrefix) as Prefix;
      const text = line.slice(rawPrefix.length + 1).trim();

      switch (prefix) {
        case "Q":
        case "C":
          current = newQuestion({
            type: prefix === "C" ? "cloze" : "choice",
            content: text,
          });
          questions.push(current);
          break;
        case "U": {
          const parent = requireChoice("Follow-up question", line);
          const followUp = newQuestion({
            topic: parent.topic,
            content: text,
            aiGenerated: parent.aiGenerated,
          });
          parent.followUpQuestion = followUp;
          current = followUp;
          break;
        }
        case "T":
        case "F":
          addAnswer(requireChoice("T/F answer", line), {
            answerText: text,
            isCorrect: prefix === "T",
            blanks: [],
          });
          break;
        case "I":
          requireQuestion("Image", line).image = IMAGE_PATH_PREFIX + text;
          break;
        case "N":
          requireQuestion("Topic", line).topic = text;
          break;
        case "M":
          requireTrue(text, "Multiple-answer");
          requireQuestion("Multiple-answer marker", line).multipleAnswers =
            true;
          break;
        case "A":
          requireTrue(text, "AI-generated");
          requireQuestion("AI-generated marker", line).aiGenerated = true;
          break;
        case "blank":
        case "O": {
          const question = requireQuestion("Cloze option", line);
          if (question.type !== "cloze") {
            throw new Error(`Cloze option without a cloze question: ${line}`);
          }
          // The same text may be the right fill for several blanks: keep one option.
          const option =
            question.answers.find((answer) => answer.answerText === text) ??
            addAnswer(question, {
              answerText: text,
              isCorrect: false,
              blanks: [],
            });
          if (prefix === "blank") {
            option.blanks.push(Number(rawPrefix));
            option.isCorrect = true;
          }
          break;
        }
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
    [...blanks]
      .sort((a, b) => a - b)
      .some((blank, index) => blank !== expected[index])
  ) {
    throw new Error(
      `Cloze blanks must be numbered (1)..(n) exactly once: ${question.content}`,
    );
  }
  expected.forEach((blank) => {
    const solutions = question.answers.filter((answer) =>
      answer.blanks.includes(blank),
    );
    if (solutions.length !== 1) {
      throw new Error(
        `Cloze blank (${blank}) must have exactly one solution: ${question.content}`,
      );
    }
  });
  question.answers.forEach((answer) => {
    if (answer.blanks.some((blank) => blank > blanks.length)) {
      throw new Error(
        `Cloze solution for a blank missing from the text: ${answer.answerText}`,
      );
    }
  });
}
