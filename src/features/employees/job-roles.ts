/** Seed work roles for employee job_position select. */
export const JOB_ROLE_SEEDS = [
  "Manager",
  "Supervisor",
  "Cashier",
  "Chef",
  "Cook",
  "Waiter",
  "Driver",
  "Cleaner",
  "Accountant",
  "Security",
  "Other",
] as const;

export const JOB_ADD_VALUE = "__add_role__";

export function mergeJobRoles(...lists: Array<Iterable<string | null | undefined>>): string[] {
  const set = new Set<string>();
  for (const list of lists) {
    for (const raw of list) {
      const value = raw?.trim();
      if (value) set.add(value);
    }
  }
  for (const seed of JOB_ROLE_SEEDS) set.add(seed);
  return [...set].sort((a, b) => a.localeCompare(b));
}
