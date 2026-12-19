// Turns engine results into everything the results page shows: totals, reasons,
// risk notes and trade-offs. All text is built from rules, never by an LLM.

import { calculateLine, compareOptions, meetsRequirement } from "./engine/calculate";
import type {
  LeverSavings,
  LineResult,
  Model,
  ModelOption,
  Retirement,
  TaskType,
  WorkloadLine,
} from "./engine/types";
import { formatMoney, formatPercent } from "./format";
import { modelName, PROVIDER_NAMES, TASK_IN_TEXT, TIER_LABELS } from "./labels";

/** Above this monthly saving we show the Meterline offer. From the brief. */
export const METERLINE_THRESHOLD = 1000;
/** Below this monthly saving we say it is not worth much. From the brief. */
export const LOW_SAVINGS_THRESHOLD = 50;
/** Our own rule: saving less than 5% of the bill counts as already efficient. */
export const EFFICIENT_SHARE = 0.05;

export type Verdict =
  | "big" // over $1,000 a month: show Meterline
  | "normal"
  | "small" // under $50 a month
  | "efficient" // little or nothing left to save
  | "too_weak"; // nothing to save, because a model in use is below the quality asked for

export interface Risk {
  level: "Lower risk" | "Medium risk" | "Higher risk";
  note: string;
}

export interface OptionReport extends ModelOption {
  name: string;
  provider: string;
  inputPrice: number;
  outputPrice: number;
  isCurrent: boolean;
  isRecommended: boolean;
  thinEvidence: boolean;
  tradeOff: string;
}

export interface LineReport {
  line: WorkloadLine;
  result: LineResult;
  reason: string;
  /** Companies this line would start using. */
  newProviders: string[];
  switchRisk: Risk | null;
  routingNote: string | null;
  /** We suggest no switch, but the model in use is rated below the quality asked for. */
  staysBelowNeed: boolean;
  /** Names of recommended models whose tier rests on thin evidence. */
  thinEvidence: string[];
  /** Set when the model in use today fails this kind of task. */
  currentModelWarning: string | null;
  options: OptionReport[];
}

/** A model in use today that its provider is shutting down. */
export interface RetiringModel extends Retirement {
  name: string;
  provider: string;
  /** Numbers of the workloads on it, counting from 1. */
  workloads: number[];
  /** Those where we found nothing cheaper, so the user must move without a saving. */
  withoutSwitch: number[];
}

export interface Report {
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  levers: LeverSavings;
  meterlineMonthlySaving: number;
  /** The part of monthlySavings Meterline's gateway can deliver: choosing the model per request. */
  gatewayMonthlySaving: number;
  verdict: Verdict;
  retiring: RetiringModel[];
  lines: LineReport[];
}

function findModel(id: string, catalog: Model[]): Model {
  const model = catalog.find((m) => m.id === id);
  if (!model) throw new Error(`Unknown model: ${id}`);
  return model;
}

/** Tier name for the middle of a sentence: "good enough". */
function tierInText(model: Model, task: TaskType): string {
  const tier = model.tier[task];
  return tier ? TIER_LABELS[tier].toLowerCase() : "unrated";
}

/** 1.5 -> "1.5x", 3.0 -> "3x" */
function times(ratio: number): string {
  return `${ratio.toFixed(1).replace(/\.0$/, "")}x`;
}

/** Quality risk of moving a task from one model to another, based on their tiers. */
function assessSwitch(from: Model, to: Model, task: TaskType): Risk {
  const before = from.tier[task];
  const after = to.tier[task];
  const work = TASK_IN_TEXT[task];

  if (after === "budget") {
    return {
      level: "Higher risk",
      note: `We rate ${modelName(to.id)} budget for ${work}, so expect more mistakes.`,
    };
  }
  if (before === undefined) {
    return {
      level: "Medium risk",
      note: `We have no rating for ${modelName(from.id)} because it is an older model, so we can't say how the quality compares.`,
    };
  }
  if (after === "good_enough" && before === "frontier") {
    return {
      level: "Medium risk",
      note: `This moves ${work} from a frontier model to one we rate good enough, so hard requests may get worse.`,
    };
  }
  return {
    level: "Lower risk",
    note: `${modelName(to.id)} is in the same or a higher quality tier for ${work}, but its answers will still differ.`,
  };
}

/** One sentence on why we recommend this. */
function explain(
  line: WorkloadLine,
  result: LineResult,
  catalog: Model[],
  staysBelowNeed: boolean,
): string {
  const current = modelName(result.currentModelId);

  if (result.recommendedModelId !== result.currentModelId) {
    const recommended = findModel(result.recommendedModelId, catalog);
    const cut = formatPercent(result.savings.downgrade / result.currentMonthlyCost);
    return `${modelName(recommended.id)} is the cheapest switch that meets your quality need: we rate it ${tierInText(recommended, line.taskType)} for ${TASK_IN_TEXT[line.taskType]}, and its list price is ${cut} lower than ${current} for this workload.`;
  }

  const levers: string[] = [];
  if (result.savings.routing > 0) levers.push("routing easy requests");
  if (result.savings.caching > 0) levers.push("caching");
  if (result.savings.batch > 0) levers.push("batch pricing");
  if (staysBelowNeed) {
    const tier = tierInText(findModel(result.currentModelId, catalog), line.taskType);
    return `We rate ${current} ${tier} for ${TASK_IN_TEXT[line.taskType]}, below the quality you asked for, and every model that meets it costs more.`;
  }
  if (findModel(result.currentModelId, catalog).retirement) {
    const noSwitch = `${current} is being shut down, and we found no cheaper model that meets your quality need.`;
    return result.totalSavings >= 0.005
      ? `${noSwitch} Until you move, you can still save with the steps below.`
      : `${noSwitch} Use the list below to plan your move.`;
  }
  if (levers.length === 0) {
    return `Keep ${current}: we found nothing that would lower this bill and still meet your quality need.`;
  }
  const list = new Intl.ListFormat("en", { type: "conjunction" }).format(levers);
  return `Keep ${current}: no full switch would cost less and meet your quality need, so the saving comes from ${list}.`;
}

function describeTradeOff(
  option: ModelOption,
  cheapest: ModelOption,
  model: Model,
  current: Model,
): string {
  const parts: string[] = [];
  const ratio = cheapest.monthlyCost > 0 ? option.monthlyCost / cheapest.monthlyCost : 1;
  if (ratio <= 1.005) parts.push("Lowest cost that meets your quality need");
  else if (ratio < 2) parts.push(`Costs ${formatPercent(ratio - 1)} more than the cheapest`);
  else parts.push(`Costs ${times(ratio)} as much as the cheapest`);

  if (option.tier === "frontier" && cheapest.tier !== "frontier") {
    parts.push("stronger on hard requests");
  }
  if (option.tier === "budget") parts.push("expect more mistakes");

  if (model.id === current.id) parts.push("nothing to migrate");
  else if (model.provider === current.provider) parts.push("same provider as today");
  else parts.push(`needs ${PROVIDER_NAMES[model.provider]} set up`);
  return `${parts.join("; ")}.`;
}

function buildOptions(line: WorkloadLine, result: LineResult, catalog: Model[]): OptionReport[] {
  const current = findModel(line.modelId, catalog);
  const options = compareOptions(line, catalog);
  return options.map((option) => {
    const model = findModel(option.modelId, catalog);
    return {
      ...option,
      name: modelName(model.id),
      provider: PROVIDER_NAMES[model.provider],
      inputPrice: model.inputPrice,
      outputPrice: model.outputPrice,
      isCurrent: model.id === current.id,
      isRecommended: model.id === result.recommendedModelId,
      thinEvidence: model.thinEvidence?.includes(line.taskType) ?? false,
      tradeOff: describeTradeOff(option, options[0], model, current),
    };
  });
}

function warnIfNotSuitable(
  line: WorkloadLine,
  result: LineResult,
  catalog: Model[],
): string | null {
  const current = findModel(line.modelId, catalog);
  if (current.tier[line.taskType] !== "not_suitable") return null;

  const intro = `${modelName(current.id)} scored below our minimum for ${TASK_IN_TEXT[line.taskType]}.`;
  if (result.recommendedModelId !== current.id) {
    return `${intro} The switch below would move you to a stronger model.`;
  }
  const [stronger] = compareOptions({ ...line, qualityRequirement: "good_enough" }, catalog, 1);
  if (!stronger) return `${intro} Test a stronger model, even if it costs more.`;
  const extra = stronger.monthlyCost - result.optimizedMonthlyCost;
  const price = extra > 0 ? `, even though it costs about ${formatMoney(extra)} a month more` : "";
  return `${intro} Test a stronger model such as ${modelName(stronger.modelId)}${price}.`;
}

function buildLine(
  line: WorkloadLine,
  catalog: Model[],
  providersInUse: Set<Model["provider"]>,
): LineReport {
  const result = calculateLine(line, catalog);
  const current = findModel(result.currentModelId, catalog);
  const recommended = findModel(result.recommendedModelId, catalog);
  const routed = result.routedModelId ? findModel(result.routedModelId, catalog) : null;
  const switched = recommended.id !== current.id;
  const isRated = current.tier[line.taskType] !== undefined;
  const staysBelowNeed = !switched && isRated && !meetsRequirement(current, line);

  // Models this line would start sending traffic to.
  const targets: Model[] = [];
  if (switched) targets.push(recommended);
  if (routed && routed.id !== current.id) targets.push(routed);

  const newProviders = targets
    .filter((m) => !providersInUse.has(m.provider))
    .map((m) => PROVIDER_NAMES[m.provider]);

  return {
    line,
    result,
    reason: explain(line, result, catalog, staysBelowNeed),
    newProviders: [...new Set(newProviders)],
    switchRisk: switched ? assessSwitch(current, recommended, line.taskType) : null,
    routingNote: routed
      ? `Easy requests would go to ${modelName(routed.id)}, which we rate ${tierInText(routed, line.taskType)} for ${TASK_IN_TEXT[line.taskType]}. Check that hard requests are not sent there by mistake.`
      : null,
    staysBelowNeed,
    thinEvidence: targets
      .filter((m) => m.thinEvidence?.includes(line.taskType))
      .map((m) => modelName(m.id)),
    currentModelWarning: warnIfNotSuitable(line, result, catalog),
    options: buildOptions(line, result, catalog),
  };
}

function listRetiring(lines: LineReport[], catalog: Model[]): RetiringModel[] {
  const found = new Map<string, RetiringModel>();
  lines.forEach(({ result }, index) => {
    const model = findModel(result.currentModelId, catalog);
    if (!model.retirement) return;
    const entry = found.get(model.id) ?? {
      ...model.retirement,
      name: modelName(model.id),
      provider: PROVIDER_NAMES[model.provider],
      workloads: [],
      withoutSwitch: [],
    };
    entry.workloads.push(index + 1);
    if (result.recommendedModelId === model.id) entry.withoutSwitch.push(index + 1);
    found.set(model.id, entry);
  });
  return [...found.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function pickVerdict(savings: number, current: number, lines: LineReport[]): Verdict {
  if (savings > METERLINE_THRESHOLD) return "big";
  if (savings < EFFICIENT_SHARE * current || savings < 0.005) {
    return lines.some((l) => l.staysBelowNeed) ? "too_weak" : "efficient";
  }
  return savings < LOW_SAVINGS_THRESHOLD ? "small" : "normal";
}

export function buildReport(workload: WorkloadLine[], catalog: Model[]): Report {
  const providersInUse = new Set(workload.map((l) => findModel(l.modelId, catalog).provider));
  const lines = workload.map((l) => buildLine(l, catalog, providersInUse));
  const sum = (pick: (result: LineResult) => number) =>
    lines.reduce((total, l) => total + pick(l.result), 0);

  const currentMonthlyCost = sum((r) => r.currentMonthlyCost);
  const monthlySavings = sum((r) => r.totalSavings);
  return {
    currentMonthlyCost,
    optimizedMonthlyCost: sum((r) => r.optimizedMonthlyCost),
    monthlySavings,
    annualSavings: monthlySavings * 12,
    levers: {
      downgrade: sum((r) => r.savings.downgrade),
      routing: sum((r) => r.savings.routing),
      caching: sum((r) => r.savings.caching),
      batch: sum((r) => r.savings.batch),
    },
    meterlineMonthlySaving: sum((r) => r.meterline.saving),
    gatewayMonthlySaving: sum((r) => r.savings.downgrade + r.savings.routing),
    verdict: pickVerdict(monthlySavings, currentMonthlyCost, lines),
    retiring: listRetiring(lines, catalog),
    lines,
  };
}

export interface Migration {
  cost: number;
  /** First-year savings minus the one-off migration cost. Can be negative. */
  firstYearNet: number;
  /** null when there are no savings to pay it back with. */
  paybackMonths: number | null;
}

/** One-off cost of making the changes (engineer time), set against the savings. */
export function migrationPayback(
  monthlySavings: number,
  hours: number,
  hourlyRate: number,
): Migration {
  const cost = hours * hourlyRate;
  return {
    cost,
    firstYearNet: monthlySavings * 12 - cost,
    paybackMonths: monthlySavings > 0 ? cost / monthlySavings : null,
  };
}
