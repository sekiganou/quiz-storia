import { IconSparkles } from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";

export default function AiBadge() {
  return (
    <Badge className="ml-2 align-middle bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
      <IconSparkles size={14} />
      Generata con AI
    </Badge>
  );
}
