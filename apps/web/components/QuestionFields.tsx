import { Fragment } from "react";
import { UseFormReturn } from "react-hook-form";
import { CardContent, CardHeader } from "@workspace/ui/components/card";
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@workspace/ui/components/form";
import { Label } from "@workspace/ui/components/label";
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group";
import { Checkbox } from "@workspace/ui/components/checkbox";
import type { Question } from "@/lib/types";
import { type AnswerValue, getChain, toAnswerIds } from "@/lib/quiz";
import ClozeText from "./ClozeText";
import AnswerMark from "./AnswerMark";
import QuestionImage from "./QuestionImage";

type QuizForm = UseFormReturn<Record<string, AnswerValue>>;

/**
 * Form fields of a question and its follow-ups (field name = question id).
 * With `showResult` the fields are locked and the solutions are shown.
 */
export default function QuestionFields({
  question,
  form,
  correctAnswers,
  showResult = false,
}: {
  question: Question;
  form: QuizForm;
  correctAnswers: Map<number, number[]>;
  showResult?: boolean;
}) {
  return getChain(question).map((node, index) => (
    <Fragment key={node.id}>
      {index > 0 && <hr className="my-4 ml-4 mr-4" />}
      <SingleQuestionField
        question={node}
        form={form}
        correctIds={correctAnswers.get(node.id) ?? []}
        showResult={showResult}
      />
    </Fragment>
  ));
}

function SingleQuestionField({
  question,
  form,
  correctIds,
  showResult,
}: {
  question: Question;
  form: QuizForm;
  correctIds: number[];
  showResult: boolean;
}) {
  return (
    <FormField
      control={form.control}
      name={`${question.id}`}
      render={({ field }) => {
        const selectedIds = toAnswerIds(field.value);

        if (question.type === "cloze") {
          return (
            <FormItem>
              <CardContent>
                <ClozeText
                  question={question}
                  values={selectedIds}
                  onChange={(values) =>
                    field.onChange(values.map((value) => value?.toString()))
                  }
                  disabled={showResult}
                  showResult={showResult}
                />
                <FormMessage className="ml-4 mt-2" />
              </CardContent>
            </FormItem>
          );
        }

        const options = question.answers.map((answer, index) => {
          const id = `${question.id}-answer-${index}`;
          const isSelected = selectedIds.includes(answer.id);
          return (
            <div className="flex items-center gap-3" key={answer.id}>
              {question.multipleAnswers ? (
                <Checkbox
                  id={id}
                  checked={isSelected}
                  disabled={showResult}
                  onCheckedChange={(checked) =>
                    field.onChange(
                      (checked
                        ? [...selectedIds, answer.id]
                        : selectedIds.filter(
                            (selected) => selected !== answer.id,
                          )
                      ).map(String),
                    )
                  }
                />
              ) : (
                <RadioGroupItem value={answer.id.toString()} id={id} />
              )}
              <Label
                className="peer-disabled:cursor-default peer-disabled:opacity-100"
                htmlFor={id}
              >
                {answer.answerText}
              </Label>
              {showResult && (
                <AnswerMark
                  isCorrect={correctIds.includes(answer.id)}
                  isSelected={isSelected}
                />
              )}
            </div>
          );
        });

        return (
          <FormItem>
            <CardHeader>{question.content}</CardHeader>
            {question.image && <QuestionImage src={question.image} />}
            <CardContent>
              {question.multipleAnswers ? (
                <div className="flex flex-col gap-2">{options}</div>
              ) : (
                <FormControl>
                  <RadioGroup
                    value={typeof field.value === "string" ? field.value : ""}
                    onValueChange={field.onChange}
                    disabled={showResult}
                  >
                    {options}
                  </RadioGroup>
                </FormControl>
              )}
              <FormMessage className="ml-4 mt-2" />
            </CardContent>
          </FormItem>
        );
      }}
    />
  );
}
