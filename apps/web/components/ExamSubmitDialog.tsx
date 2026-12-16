import { IconSend, IconX } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog";

/** "Consegna" button, with a confirmation that counts the empty answers. */
export default function ExamSubmitDialog({
  unansweredCount,
  onConfirm,
}: {
  unansweredCount: number;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" className="flex-1 sm:flex-none">
          <IconSend />
          Consegna
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Consegnare la simulazione?</AlertDialogTitle>
          <AlertDialogDescription>
            {unansweredCount === 0
              ? "Hai risposto a tutte le domande."
              : `Hai ${unansweredCount} domand${unansweredCount === 1 ? "a" : "e"} senza risposta, che varranno 0 punti.`}{" "}
            Dopo la consegna non potrai più modificare le risposte.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>
            <IconX />
            Annulla
          </AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            <IconSend />
            Consegna
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
