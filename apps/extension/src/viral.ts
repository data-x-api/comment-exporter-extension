// Which works did far better than one would expect: among the results of a search, against how many follow the author;
// on an account's own list, against what its other works get. Both are worked out from what the list itself brought:
// nothing more is asked for and nothing more is charged. The same reckoning as the public tool's
// (growth/platform-repos/viral-video-finder), so the two never say different things of one video.
import type { Item } from "./api.js";
import { PLATFORMS } from "./platforms.js";
import type { Job } from "./run.js";
import { figure, type Lang } from "./sheet.js";

export type By = "likes" | "views";
// Few followers and many likes: at most so many followers, at least so many likes (or views), at least so many times.
export interface Limits {
  fans: number;
  reach: number;
  times: number;
}
// Fewer followers than this count as this many: an account of three would otherwise always come first.
const FLOOR = 100;
// Fewer other works than this say nothing of what an account usually gets.
const OTHERS = 3;

const valueOf = (row: Item, by: By): number | null => (by === "views" ? figure(row.metrics?.views) : (figure(row.metrics?.likes) ?? figure(row.ext?.score)));
const followersOf = (row: Item): number | null => figure(row.author?.followers);
// Two decimals, one from ten up.
const rounded = (value: number): number => Number(value.toFixed(value >= 10 ? 1 : 2));
const platformOf = (job: Job): (typeof PLATFORMS)[number] | undefined => PLATFORMS.find((each) => each.id === job.platform);
const byOf = (job: Job): By => (platformOf(job)?.views ? "views" : "likes");

// What a search's results are weighed by, where they say how many follow each author; else nothing is offered of it.
export function fansBy(job: Job): By | null {
  if (job.kind !== "search" || !platformOf(job)?.pages.some((page) => page.search?.fans)) return null;
  return job.rows.some((row) => followersOf(row) !== null) ? byOf(job) : null;
}
export const limitsFor = (by: By, lang: Lang): Limits => ({ fans: lang === "zh" ? 10_000 : 100_000, reach: by === "views" ? 10_000 : 500, times: 1 });

// What an account's works are weighed by: the platform's own figure, or the other where the list has too few of it.
// Not on a page where many people post.
export function usualBy(job: Job): By | null {
  if (job.kind !== "posts" || job.page === "community" || job.page === "question") return null;
  const first = byOf(job);
  return ([first, first === "likes" ? "views" : "likes"] as const).find((by) => job.rows.filter((row) => valueOf(row, by) !== null).length > OTHERS) ?? null;
}
// Each work's figure over the median of the others' (itself left out).
function overUsual(rows: readonly Item[], by: By): (number | null)[] {
  const sorted = rows.flatMap((row) => valueOf(row, by) ?? []).sort((a, b) => a - b);
  const others = sorted.length - 1;
  return rows.map((row) => {
    const value = valueOf(row, by);
    if (value === null || others < OTHERS) return null;
    const own = sorted.indexOf(value);
    const at = (index: number): number => sorted[index < own ? index : index + 1]!;
    const usual = (at(Math.floor((others - 1) / 2)) + at(Math.ceil((others - 1) / 2))) / 2;
    return rounded(value / Math.max(usual, 1));
  });
}

// A job's rows as they are shown and written, each with where it stands in the job: with what was worked out of it
// (`fans`; `over` and `usual`, by likes or by views), and, where only the viral ones are kept, those, the most first.
export function weighed(job: Job): { row: Item; at: number }[] {
  const by = fansBy(job);
  if (by) {
    const all = job.rows.map((row, at) => {
      const [fans, value] = [followersOf(row), valueOf(row, by)];
      return { at, fans, value, times: fans === null || value === null ? null : rounded(value / Math.max(fans, FLOOR)), row };
    });
    const { low } = job;
    const kept = low ? all.filter(({ fans, value, times }) => fans !== null && fans <= low.fans && (value ?? 0) >= low.reach && (times ?? 0) >= low.times).sort((a, b) => b.times! - a.times!) : all;
    return kept.map(({ row, at, fans, times }) => ({ at, row: { ...row, fans, over: { [by]: times } } }));
  }
  const usual = usualBy(job);
  if (!usual) return job.rows.map((row, at) => ({ row, at }));
  const times = overUsual(job.rows, usual);
  return job.rows.map((row, at) => ({ at, row: { ...row, usual: { [usual]: times[at] } } }));
}
