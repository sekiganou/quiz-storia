"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconCheck, IconPlayerPlayFilled, IconX } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@workspace/ui/components/form";
import { Checkbox } from "@workspace/ui/components/checkbox";
import type { Question } from "@/lib/types";
import { formatCount, TopicStats } from "@/lib/stats";
import { useTopicStats } from "@/hooks/useTopicStats";
import { QuestionCountDialog } from "./QuestionCountDialog";
import Quiz from "./Quiz";

const FormSchema = z.object({
  topics: z.array(z.string()).min(1, {
    message: "Seleziona almeno un argomento.",
  }),
});

type FormValues = z.infer<typeof FormSchema>;

function TopicCounters({ stat }: { stat?: TopicStats }) {
  const cell = "w-4 flex justify-center text-gray-500";
  return (
    <>
      <span className={cell}>
        <IconCheck size={16} />
      </span>
      <span className={cell}>
        {stat ? formatCount(stat, stat.totalCorrectAnswers) : "-"}
      </span>
      <span className={cell}>
        <IconX size={16} />
      </span>
      <span className={cell}>
        {stat
          ? formatCount(stat, stat.totalAnswers - stat.totalCorrectAnswers)
          : "-"}
      </span>
    </>
  );
}

export const ChooseTopics = ({
  questions,
  handleReset,
}: {
  questions: Question[];
  handleReset: () => void;
}) => {
  const stats = useTopicStats(questions);
  const topics = [...new Set(questions.map((q) => q.topic))].sort((a, b) =>
    a.localeCompare(b),
  );
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [openCountDialog, setOpenCountDialog] = useState(false);
  const [quiz, setQuiz] = useState<{ questions: Question[]; count?: number }>();

  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { topics },
  });

  const onSubmit = (data: FormValues) => {
    setSelectedTopics(data.topics);
    setOpenCountDialog(true);
  };

  const handleStartQuiz = (quizQuestions: Question[], count?: number) => {
    setOpenCountDialog(false);
    setQuiz({ questions: quizQuestions, count });
  };

  if (quiz) {
    return (
      <Quiz
        questions={quiz.questions}
        quizQuestions={quiz.count}
        handleReset={handleReset}
      />
    );
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">
        Scegli gli argomenti del quiz
      </h2>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <FormField
            control={form.control}
            name="topics"
            render={({ field }) => {
              const selected = field.value ?? [];
              const allSelected = topics.every((t) => selected.includes(t));
              const toggle = (topic: string, checked: boolean) =>
                field.onChange(
                  checked
                    ? [...selected, topic]
                    : selected.filter((value) => value !== topic),
                );

              return (
                <FormItem>
                  <FormItem className="flex flex-row items-center gap-2">
                    <FormControl>
                      <Checkbox
                        className="ml-4"
                        checked={allSelected}
                        onCheckedChange={(checked) =>
                          field.onChange(checked === true ? topics : [])
                        }
                      />
                    </FormControl>
                    <FormLabel className="text-sm font-semibold">
                      Seleziona tutti
                    </FormLabel>
                  </FormItem>
                  {topics.map((topic) => (
                    <FormItem
                      key={topic}
                      className="flex flex-row items-center gap-2"
                    >
                      <FormControl>
                        <Checkbox
                          className="ml-4"
                          checked={selected.includes(topic)}
                          onCheckedChange={(checked) =>
                            toggle(topic, checked === true)
                          }
                        />
                      </FormControl>
                      <FormLabel className="text-sm font-normal flex items-center gap-2 w-full mr-2">
                        <span className="flex-1">{topic}</span>
                        <TopicCounters
                          stat={stats.find((stat) => stat.topic === topic)}
                        />
                      </FormLabel>
                    </FormItem>
                  ))}
                  <FormMessage />
                </FormItem>
              );
            }}
          />
          <hr className="my-4" />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
            <Button type="submit" className="w-full sm:w-auto">
              <IconPlayerPlayFilled />
              Inizia il quiz
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              className="w-full sm:w-auto"
            >
              <IconX />
              Chiudi
            </Button>
          </div>
        </form>
      </Form>
      <QuestionCountDialog
        open={openCountDialog}
        onOpenChange={setOpenCountDialog}
        questions={questions.filter((q) => selectedTopics.includes(q.topic))}
        onConfirm={handleStartQuiz}
      />
    </div>
  );
};
