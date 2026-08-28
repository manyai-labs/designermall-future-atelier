export const departments = [
  { name: "Jewellery & Watches", slug: "jewellery-watches", short: "Jewellery" },
  { name: "Bags & Wallets", slug: "bags-wallets", short: "Bags" },
  { name: "Shoes", slug: "shoes", short: "Shoes" },
  { name: "Accessories", slug: "accessories", short: "Accessories" },
  { name: "Care & Maintenance", slug: "care-maintenance", short: "Care" },
];

export const departmentBySlug = Object.fromEntries(
  departments.map((department) => [department.slug, department]),
);
