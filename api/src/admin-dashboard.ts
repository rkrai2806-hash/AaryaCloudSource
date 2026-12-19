export function dashboardMonths(now: Date) {
  return Array.from({ length: 6 }, (_, index) => {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1));
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 4 + index, 1));
    return { start, end };
  });
}
