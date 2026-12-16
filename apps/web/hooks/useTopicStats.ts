import { useEffect, useState } from "react";
import type { Question } from "@/lib/types";
import { statsStorage } from "@/lib/stats";

/** Saved statistics, with an entry for every topic of the questions. */
export function useTopicStats(questions: Question[]) {
  const [stats, setStats] = useState(() => statsStorage.list());

  useEffect(() => {
    statsStorage.ensureTopics(questions.map((q) => q.topic));
    setStats(statsStorage.list());
  }, [questions]);

  return stats;
}
