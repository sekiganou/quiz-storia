"use client";

import { useEffect } from "react";
import { Question } from "@/app/actions/questions";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import { IconPlayerPlayFilled, IconX } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@workspace/ui/components/form";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { Switch } from "@workspace/ui/components/switch";
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group";

const DEFAULT_COUNT = 10;

const filterQuestions = (questions: Question[], includeAi: boolean) =>
  includeAi ? questions : questions.filter((q) => !q.aiGenerated);

/**
 * Popup mostrato prima dell'inizio di un quiz per scegliere quante domande fare
 * e se includere quelle generate con IA.
 * `onConfirm` riceve le domande utilizzabili e il numero scelto,
 * oppure `undefined` se l'utente sceglie "tutte".
 */
export function QuestionCountDialog({
  open,
  onOpenChange,
  questions,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  questions: Question[];
  onConfirm: (questions: Question[], count?: number) => void;
}) {
  const hasAiQuestions = questions.some((q) => q.aiGenerated);

  const FormSchema = z
    .object({
      includeAi: z.boolean(),
      mode: z.enum(["all", "custom"]),
      count: z.string(),
    })
    .superRefine(({ includeAi, mode, count }, ctx) => {
      if (mode === "all") return;
      const maxQuestions = filterQuestions(questions, includeAi).length;
      const value = Number(count);
      if (!Number.isInteger(value) || value < 1 || value > maxQuestions) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["count"],
          message: `Inserisci un numero intero tra 1 e ${maxQuestions}.`,
        });
      }
    });

  const defaultValues: z.infer<typeof FormSchema> = {
    includeAi: true,
    mode: "custom",
    count: String(Math.min(DEFAULT_COUNT, questions.length)),
  };

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues,
  });

  // Riparte dai valori di default ogni volta che il popup viene riaperto.
  useEffect(() => {
    if (open) form.reset(defaultValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const mode = form.watch("mode");
  const includeAi = form.watch("includeAi");
  const maxQuestions = filterQuestions(questions, includeAi).length;

  const onSubmit = (data: z.infer<typeof FormSchema>) => {
    onConfirm(
      filterQuestions(questions, data.includeAi),
      data.mode === "all" ? undefined : Number(data.count)
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Quante domande vuoi fare?</DialogTitle>
              <DialogDescription>
                Sono disponibili {maxQuestions} domand
                {maxQuestions === 1 ? "a" : "e"}.
              </DialogDescription>
            </DialogHeader>

            {hasAiQuestions && (
              <FormField
                control={form.control}
                name="includeAi"
                render={({ field }) => (
                  <FieldLabel htmlFor="include-ai">
                    <Field orientation="horizontal">
                      <FieldContent>
                        <FieldTitle>Domande generate con IA</FieldTitle>
                        <FieldDescription>
                          Includi anche le domande non prese dagli esami reali.
                        </FieldDescription>
                      </FieldContent>
                      <Switch
                        id="include-ai"
                        checked={field.value}
                        onCheckedChange={(checked) => {
                          field.onChange(checked);
                          // Riconvalida il numero con il nuovo massimo.
                          if (form.formState.isSubmitted) form.trigger("count");
                        }}
                      />
                    </Field>
                  </FieldLabel>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="mode"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <RadioGroup
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormItem className="flex items-center gap-2">
                        <FormControl>
                          <RadioGroupItem value="custom" />
                        </FormControl>
                        <FormLabel className="font-normal">
                          Scegli un numero
                        </FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center gap-2">
                        <FormControl>
                          <RadioGroupItem value="all" />
                        </FormControl>
                        <FormLabel className="font-normal">
                          Tutte ({maxQuestions})
                        </FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="count"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Numero di domande</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={maxQuestions}
                      step={1}
                      {...field}
                      disabled={mode === "all"}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  <IconX />
                  Annulla
                </Button>
              </DialogClose>
              <Button type="submit" disabled={maxQuestions === 0}>
                <IconPlayerPlayFilled />
                Inizia
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
