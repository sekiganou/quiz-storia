import { ReactNode } from "react";
import { IconCheck, IconX } from "@tabler/icons-react";
import { Card, CardContent, CardHeader } from "@workspace/ui/components/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import type { Question } from "@/lib/types";
import { formatCount, formatSuccessRate, TopicStats } from "@/lib/stats";
import { useTopicStats } from "@/hooks/useTopicStats";

function StatCard({
  header,
  value,
  icon,
  className,
}: {
  header: string;
  value: string;
  icon?: ReactNode;
  className: string;
}) {
  return (
    <Card className="flex-1">
      <div className="flex items-center h-full font-semibold">
        <div>
          <CardHeader>{header}</CardHeader>
          <CardContent>
            <div className={cn("flex items-center gap-2", className)}>
              {icon}
              {value}
            </div>
          </CardContent>
        </div>
      </div>
    </Card>
  );
}

export default function Stats({
  handleClose,
  questions,
}: {
  handleClose: () => void;
  questions: Question[];
}) {
  const stats = useTopicStats(questions);
  const totals: TopicStats = {
    topic: "",
    totalAnswers: stats.reduce((sum, stat) => sum + stat.totalAnswers, 0),
    totalCorrectAnswers: stats.reduce(
      (sum, stat) => sum + stat.totalCorrectAnswers,
      0,
    ),
  };
  const wrongOf = (stat: TopicStats) =>
    stat.totalAnswers - stat.totalCorrectAnswers;

  return (
    <>
      <h2 className="text-xl font-semibold">Statistiche Quiz</h2>
      <div className="my-8 flex flex-col sm:flex-row gap-4">
        <StatCard
          header="Risposte totali"
          value={formatCount(totals, totals.totalAnswers)}
          className="text-blue-600"
        />
        <StatCard
          header="Risposte corrette"
          value={formatCount(totals, totals.totalCorrectAnswers)}
          icon={<IconCheck />}
          className="text-green-600"
        />
        <StatCard
          header="Risposte errate"
          value={formatCount(totals, wrongOf(totals))}
          icon={<IconX />}
          className="text-red-600"
        />
        <StatCard
          header="Percentuale successo"
          value={formatSuccessRate(totals)}
          className="text-blue-600"
        />
      </div>

      <Table>
        <TableCaption>Statistiche per ogni tipologia di domanda</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Titolo</TableHead>
            <TableHead>R. totali</TableHead>
            <TableHead>R. corrette</TableHead>
            <TableHead>R. errate</TableHead>
            <TableHead>P. successo</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {stats.map((stat) => (
            <TableRow key={stat.topic}>
              <TableCell className="font-medium whitespace-pre-line break-words max-w-xs">
                {stat.topic}
              </TableCell>
              <TableCell>{formatCount(stat, stat.totalAnswers)}</TableCell>
              <TableCell>
                {formatCount(stat, stat.totalCorrectAnswers)}
              </TableCell>
              <TableCell>{formatCount(stat, wrongOf(stat))}</TableCell>
              <TableCell>{formatSuccessRate(stat)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="my-4 flex justify-center">
        <Button
          variant="outline"
          onClick={handleClose}
          className="w-full sm:w-auto"
        >
          <IconX />
          Chiudi
        </Button>
      </div>
    </>
  );
}
