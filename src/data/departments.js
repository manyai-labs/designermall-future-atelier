export const departments = [
  { name: "Watches", slug: "watches", short: "Watches" },
  { name: "Shoes", slug: "shoes", short: "Shoes" },
];
export const departmentBySlug = Object.fromEntries(departments.map((d) => [d.slug, d]));
