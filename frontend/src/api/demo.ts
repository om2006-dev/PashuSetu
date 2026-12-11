// Seeded test accounts (../../data.py, also listed in README.md). Only imported behind
// import.meta.env.DEV, so they are not part of a production build.
// District and state accounts have no default password: they are set in the backend .env.
export const demoAccounts = [
  { role: 'farmer', label: 'Farmer', username: 'farmer_bengaluru_urban_1', password: 'farmer123' },
  { role: 'vet', label: 'Veterinarian', username: 'vet_bengaluru_urban_1', password: 'vet123' },
] as const
