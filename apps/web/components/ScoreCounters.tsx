import { IconCheck, IconX } from "@tabler/icons-react";

/** Green and red counters of right and wrong answers. */
export default function ScoreCounters({
  correct,
  wrong,
}: {
  correct: number;
  wrong: number;
}) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2 text-green-600">
        <IconCheck />
        <span className="font-semibold">{correct}</span>
      </div>
      <div className="flex items-center gap-2 text-red-600">
        <IconX />
        <span className="font-semibold">{wrong}</span>
      </div>
    </div>
  );
}
