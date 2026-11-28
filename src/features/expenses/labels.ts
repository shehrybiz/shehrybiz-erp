import type { ExpenseCategory, ExpenseMethod } from "./types";

const CATEGORY_KEY = {
  Rent: "catRent",
  Electricity: "catElectricity",
  "Utility/Service": "catUtility",
  Maintenance: "catMaintenance",
  "Government Fees": "catGovernment",
  Other: "catOther",
} as const;

const METHOD_KEY = {
  Cash: "methodCash",
  Card: "methodCard",
  Transfer: "methodTransfer",
} as const;

type ExpenseLabels = Record<
  (typeof CATEGORY_KEY)[ExpenseCategory] | (typeof METHOD_KEY)[ExpenseMethod],
  string
>;

export function categoryLabel(category: ExpenseCategory, labels: ExpenseLabels): string {
  return labels[CATEGORY_KEY[category]];
}

export function methodLabel(method: ExpenseMethod, labels: ExpenseLabels): string {
  return labels[METHOD_KEY[method]];
}
