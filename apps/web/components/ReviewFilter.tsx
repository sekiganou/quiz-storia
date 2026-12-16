import { IconFilter } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import type { QuestionStatus } from "@/lib/quiz";

const STATUS_LABELS: Record<QuestionStatus, string> = {
  correct: "Corrette",
  wrong: "Errate",
  unanswered: "Senza risposta",
};

/** Dropdown to show only some kinds of questions in the review. */
export default function ReviewFilter({
  statuses,
  selected,
  counts,
  onChange,
}: {
  statuses: QuestionStatus[];
  selected: QuestionStatus[];
  counts: Record<QuestionStatus, number>;
  onChange: (selected: QuestionStatus[]) => void;
}) {
  const toggle = (status: QuestionStatus, checked: boolean) =>
    onChange(
      checked
        ? [...selected, status]
        : selected.filter((value) => value !== status),
    );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="w-full sm:w-auto">
          <IconFilter />
          Filtra ({selected.length}/{statuses.length})
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>Mostra le domande</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {statuses.map((status) => (
          <DropdownMenuCheckboxItem
            key={status}
            checked={selected.includes(status)}
            onCheckedChange={(checked) => toggle(status, checked)}
            // Keep the menu open to pick more than one option.
            onSelect={(event) => event.preventDefault()}
          >
            {STATUS_LABELS[status]} ({counts[status]})
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
