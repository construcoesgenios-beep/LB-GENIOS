export function chooseFeaturedNews<T extends { id: string }>(
  items: T[],
  previousId: string | null,
  random: () => number = Math.random,
): T | null {
  if (items.length === 0) return null;
  const alternatives = items.filter((item) => item.id !== previousId);
  const pool = alternatives.length > 0 ? alternatives : items;
  const index = Math.min(Math.floor(random() * pool.length), pool.length - 1);
  return pool[index] ?? null;
}
