export const departments = [
  { name: "FERI Collector", slug: "feri", short: "FERI" },
  { name: "POSH Signature", slug: "posh", short: "POSH" },
  { name: "Watch & Bracelet Sets", slug: "sets", short: "Gift Sets" },
];

export const departmentBySlug = Object.fromEntries(departments.map((d) => [d.slug, d]));
