export const phase = (
  r: { opens_at: string; closes_at: string },
  now: number,
) =>
  now < Date.parse(r.opens_at)
    ? "upcoming"
    : now < Date.parse(r.closes_at)
      ? "open"
      : "closed";
// The award for a correct answer on the given attempt: 100%, 80%, then 60%.
export const award = (points: number, attempt: number) =>
  (points * (6 - attempt)) / 5;
// Enough of a season to reward showing up, with room for an exam week.
export const counted = (rounds: number) => Math.ceil(rounds * 0.75);
