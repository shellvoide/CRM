/** CRM pipeline + taxonomy shared by the UI, API and seed. */

export interface StatusMeta {
  value: string;
  label: string;
  /** Hex used for the badge + pipeline accents. */
  color: string;
}

export const STATUSES: StatusMeta[] = [
  { value: "NEW", label: "New", color: "#22d3ee" },
  { value: "REVIEWING", label: "Reviewing", color: "#a78bfa" },
  { value: "CONTACTED", label: "Contacted", color: "#fbbf24" },
  { value: "QUALIFIED", label: "Qualified", color: "#4ade80" },
  { value: "WON", label: "Won", color: "#34d399" },
  { value: "ARCHIVED", label: "Archived", color: "#6b7a82" },
];

export const STATUS_VALUES = STATUSES.map((s) => s.value);

export function statusMeta(value: string): StatusMeta {
  return STATUSES.find((s) => s.value === value) ?? STATUSES[STATUSES.length - 1];
}

export interface PriorityMeta {
  value: string;
  label: string;
  color: string;
}

export const PRIORITIES: PriorityMeta[] = [
  { value: "HIGH", label: "High", color: "#f87171" },
  { value: "MEDIUM", label: "Medium", color: "#fbbf24" },
  { value: "LOW", label: "Low", color: "#6b7a82" },
];

export function priorityMeta(value: string): PriorityMeta {
  return PRIORITIES.find((p) => p.value === value) ?? PRIORITIES[1];
}

export const SECTORS = [
  "AI",
  "Fintech",
  "Healthtech",
  "Cybersecurity",
  "Climate",
  "Devtools",
  "SaaS",
  "Robotics",
  "Biotech",
  "Consumer",
] as const;

export const ROUND_TYPES = [
  "Pre-seed",
  "Seed",
  "Series A",
  "Series B",
  "Series C",
  "Series D+",
  "Growth",
] as const;
