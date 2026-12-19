// One workload line in the form.

import { MODELS } from "@/lib/engine/models";
import type { Model, Provider, QualityRequirement, TaskType } from "@/lib/engine/types";
import { formatMoney } from "@/lib/format";
import { modelName, PROVIDER_NAMES, QUALITY_LABELS, TASK_LABELS } from "@/lib/labels";
import type { FormLine, InferrableField, LineErrors } from "@/lib/workload-form";
import { NumberField, PercentField, SelectField } from "./fields";

// Only providers that have models in the catalog, in catalog order.
const PROVIDERS = [...new Set(MODELS.map((m) => m.provider))];

function ModelOptions({ models }: { models: Model[] }) {
  return models.map((m) => (
    <option key={m.id} value={m.id}>
      {modelName(m.id)}
    </option>
  ));
}

function LabelOptions({ labels }: { labels: Record<string, string> }) {
  return Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
}

interface Props {
  line: FormLine;
  number: number;
  errors: LineErrors;
  onChange: (changes: Partial<FormLine>) => void;
  /** Left out when this is the only line. */
  onRemove?: () => void;
}

export function WorkloadLineFields({ line, number, errors, onChange, onRemove }: Props) {
  const model = MODELS.find((m) => m.id === line.modelId)!;
  const siblings = MODELS.filter((m) => m.provider === model.provider);
  const current = siblings.filter((m) => !m.legacy);
  const older = siblings.filter((m) => m.legacy);

  const isInferred = (field: InferrableField) => line.inferred?.includes(field);

  const changeProvider = (provider: Provider) =>
    onChange({ modelId: MODELS.find((m) => m.provider === provider && !m.legacy)!.id });

  return (
    <fieldset className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <legend className="sr-only">Workload {number}</legend>
      <div className="flex min-h-11 items-center justify-between">
        <h3 className="text-lg font-semibold">Workload {number}</h3>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="h-11 cursor-pointer rounded-lg px-3 text-sm font-medium text-danger hover:bg-danger-soft"
          >
            Remove<span className="sr-only"> workload {number}</span>
          </button>
        )}
      </div>

      <div className="mt-3 grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <SelectField
          id={`${line.id}-provider`}
          inferred={isInferred("modelId")}
          label="Provider"
          value={model.provider}
          onChange={(v) => changeProvider(v as Provider)}
        >
          {PROVIDERS.map((p) => (
            <option key={p} value={p}>
              {PROVIDER_NAMES[p]}
              {p === "together" && " (open-weight models)"}
            </option>
          ))}
        </SelectField>
        <SelectField
          id={`${line.id}-model`}
          inferred={isInferred("modelId")}
          label="Model you use today"
          value={line.modelId}
          onChange={(modelId) => onChange({ modelId })}
          help={`${formatMoney(model.inputPrice)} in, ${formatMoney(model.outputPrice)} out per 1M tokens`}
        >
          {older.length === 0 ? (
            <ModelOptions models={current} />
          ) : (
            <>
              <optgroup label="Current models">
                <ModelOptions models={current} />
              </optgroup>
              <optgroup label="Older models">
                <ModelOptions models={older} />
              </optgroup>
            </>
          )}
        </SelectField>
        <SelectField
          id={`${line.id}-task`}
          inferred={isInferred("taskType")}
          label="What it does"
          value={line.taskType}
          onChange={(v) => onChange({ taskType: v as TaskType })}
        >
          <LabelOptions labels={TASK_LABELS} />
        </SelectField>
        <SelectField
          id={`${line.id}-quality`}
          inferred={isInferred("quality")}
          label="Quality you need"
          value={line.quality}
          onChange={(v) => onChange({ quality: v as QualityRequirement })}
        >
          <LabelOptions labels={QUALITY_LABELS} />
        </SelectField>
      </div>

      <div className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-3">
        <NumberField
          id={`${line.id}-requests`}
          inferred={isInferred("requests")}
          label="Requests per month"
          value={line.requests}
          onChange={(requests) => onChange({ requests })}
          error={errors.requests}
        />
        <NumberField
          id={`${line.id}-inputTokens`}
          inferred={isInferred("inputTokens")}
          label="Input tokens per request"
          help="Average. 1,000 tokens is about 750 English words."
          value={line.inputTokens}
          onChange={(inputTokens) => onChange({ inputTokens })}
          error={errors.inputTokens}
        />
        <NumberField
          id={`${line.id}-outputTokens`}
          inferred={isInferred("outputTokens")}
          label="Output tokens per request"
          help="Average. Include reasoning tokens if your model uses them."
          value={line.outputTokens}
          onChange={(outputTokens) => onChange({ outputTokens })}
          error={errors.outputTokens}
        />
      </div>

      <div className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">
        <PercentField
          id={`${line.id}-prefix`}
          inferred={isInferred("prefixPercent")}
          label="Input that repeats every time"
          help="The part of the input that is the same on every request, like a system prompt or shared documents."
          value={line.prefixPercent}
          onChange={(prefixPercent) => onChange({ prefixPercent })}
        />
        <PercentField
          id={`${line.id}-deferrable`}
          inferred={isInferred("deferrablePercent")}
          label="Requests that can wait up to 24 hours"
          help="Work nobody is waiting for, like nightly reports or bulk tagging. Live chat is 0%."
          value={line.deferrablePercent}
          onChange={(deferrablePercent) => onChange({ deferrablePercent })}
        />
      </div>
    </fieldset>
  );
}
