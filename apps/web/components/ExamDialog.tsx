"use client";

import { useState } from "react";
import type { Question } from "@/lib/types";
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
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field";
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group";
import { filterQuestions } from "@/lib/quiz";
import {
  EXAM_PARTS,
  ExamPartId,
  getPartMaxScore,
  getPartQuestions,
} from "@/lib/exam";
import { AiQuestionsSwitch } from "./AiQuestionsSwitch";

type PartsChoice = "both" | ExamPartId;

const PART_OPTIONS: {
  value: PartsChoice;
  title: string;
  parts: ExamPartId[];
}[] = [
  {
    value: "both",
    title: "Entrambe le parti",
    parts: EXAM_PARTS.map((part) => part.id),
  },
  ...EXAM_PARTS.map((part) => ({
    value: part.id,
    title: `Solo ${part.label.toLowerCase()}`,
    parts: [part.id],
  })),
];

const describeParts = (parts: ExamPartId[]) =>
  EXAM_PARTS.filter((part) => parts.includes(part.id))
    .map(
      (part) =>
        `${part.questionCount} domande da ${part.questionPoints} punti (${getPartMaxScore(part)})`,
    )
    .join(" + ");

/**
 * Popup mostrato prima della simulazione d'esame: permette di scegliere
 * se includere le domande generate con IA e quali parti dell'esame fare.
 */
export function ExamDialog({
  open,
  onOpenChange,
  questions,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  questions: Question[];
  onConfirm: (questions: Question[], parts: ExamPartId[]) => void;
}) {
  const hasAiQuestions = questions.some((q) => q.aiGenerated);
  const [includeAi, setIncludeAi] = useState(true);
  const [partsChoice, setPartsChoice] = useState<PartsChoice>("both");

  const handleOpenChange = (value: boolean) => {
    // Riparte dai valori di default ogni volta che il popup viene riaperto.
    if (value) {
      setIncludeAi(true);
      setPartsChoice("both");
    }
    onOpenChange(value);
  };

  const available = filterQuestions(questions, includeAi);
  const selectedParts =
    PART_OPTIONS.find((option) => option.value === partsChoice)?.parts ?? [];
  const missingPart = EXAM_PARTS.find(
    (part) =>
      selectedParts.includes(part.id) &&
      getPartQuestions(available, part).length < part.questionCount,
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!missingPart) onConfirm(available, selectedParts);
          }}
        >
          <DialogHeader>
            <DialogTitle>Simulazione d&apos;esame</DialogTitle>
            <DialogDescription>
              Ogni parte vale 32 punti. Il voto finale è la media delle parti
              svolte e le soluzioni sono mostrate solo alla fine.
            </DialogDescription>
          </DialogHeader>

          {hasAiQuestions && (
            <AiQuestionsSwitch
              checked={includeAi}
              onCheckedChange={setIncludeAi}
            />
          )}

          <RadioGroup
            value={partsChoice}
            onValueChange={(value) => setPartsChoice(value as PartsChoice)}
          >
            {PART_OPTIONS.map((option) => (
              <Field key={option.value} orientation="horizontal">
                <RadioGroupItem
                  value={option.value}
                  id={`exam-${option.value}`}
                />
                <FieldContent>
                  <FieldLabel
                    htmlFor={`exam-${option.value}`}
                    className="font-normal"
                  >
                    {option.title}
                  </FieldLabel>
                  <FieldDescription>
                    {describeParts(option.parts)}
                  </FieldDescription>
                </FieldContent>
              </Field>
            ))}
          </RadioGroup>

          {missingPart && (
            <p className="text-sm text-destructive">
              Non ci sono abbastanza domande per la{" "}
              {missingPart.label.toLowerCase()}.
            </p>
          )}

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                <IconX />
                Annulla
              </Button>
            </DialogClose>
            <Button type="submit" disabled={!!missingPart}>
              <IconPlayerPlayFilled />
              Inizia
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
