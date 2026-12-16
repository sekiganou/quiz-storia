// Per-topic answer statistics, saved in the browser's localStorage.

const STATS_KEY = "stats_by_topic";

export interface TopicStats {
  topic: string;
  totalCorrectAnswers: number;
  totalAnswers: number;
}

function read(): Map<string, TopicStats> {
  try {
    const parsed = JSON.parse(localStorage.getItem(STATS_KEY) ?? "[]");
    return new Map(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Map();
  }
}

function write(stats: Map<string, TopicStats>) {
  localStorage.setItem(STATS_KEY, JSON.stringify(Array.from(stats.entries())));
}

export const statsStorage = {
  /** Adds answers to a topic's totals. */
  add(stat: TopicStats) {
    const stats = read();
    const existing = stats.get(stat.topic);
    stats.set(
      stat.topic,
      existing
        ? {
            ...existing,
            totalAnswers: existing.totalAnswers + stat.totalAnswers,
            totalCorrectAnswers:
              existing.totalCorrectAnswers + stat.totalCorrectAnswers,
          }
        : stat,
    );
    write(stats);
  },
  /** Makes sure every topic has an entry, also with no answers yet. */
  ensureTopics(topics: string[]) {
    const stats = read();
    const missing = [...new Set(topics)].filter((topic) => !stats.has(topic));
    if (missing.length === 0) return;
    missing.forEach((topic) =>
      stats.set(topic, { topic, totalCorrectAnswers: 0, totalAnswers: 0 }),
    );
    write(stats);
  },
  clear() {
    localStorage.removeItem(STATS_KEY);
  },
  /** All topics, sorted by name. */
  list(): TopicStats[] {
    return Array.from(read().values()).sort((a, b) =>
      a.topic.localeCompare(b.topic),
    );
  },
};

/** "-" when nothing has been answered yet. */
export const formatCount = (stat: TopicStats, value: number) =>
  stat.totalAnswers > 0 ? String(value) : "-";

export const formatSuccessRate = (stat: TopicStats) =>
  stat.totalAnswers > 0
    ? `${((stat.totalCorrectAnswers / stat.totalAnswers) * 100).toFixed(2)} %`
    : "- %";
