import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "@workspace/ui/components/field";
import { Switch } from "@workspace/ui/components/switch";

/** Switch to include the questions generated with AI (tag "A: true"). */
export function AiQuestionsSwitch({
  checked,
  onCheckedChange,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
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
          checked={checked}
          onCheckedChange={onCheckedChange}
        />
      </Field>
    </FieldLabel>
  );
}
