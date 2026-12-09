import type { AppDb } from "@/db/client";
import type { CreditDay, Dashboard, TopNovel } from "@/types/admin";
import { displayAuthor } from "@/services/reading/author";
import { weeklyReaders } from "@/services/reading/popularity";
import { reviewStats } from "@/services/reading/reviews";

const dayMs = 24 * 60 * 60 * 1000;
// Days are counted in Thailand time, which is when the daily credits reset.
const offsetMs = 7 * 60 * 60 * 1000;
const chartDays = 30;

function dayOf(time: number): string {
  return new Date(time + offsetMs).toISOString().slice(0, 10);
}

// Every credit added counts as earned. Only chapter unlocks count as spent, so an admin
// taking credits back is not shown as spending.
async function creditDays(db: AppDb, now: number): Promise<CreditDay[]> {
  const days = Array.from({ length: chartDays }, (_, index) => ({
    day: dayOf(now - (chartDays - 1 - index) * dayMs),
    earned: 0,
    spent: 0,
  }));
  const byDay = new Map(days.map((item) => [item.day, item]));
  const since = Date.parse(`${days[0].day}T00:00:00Z`) - offsetMs;
  const entries = await db.creditEntry.findMany({
    where: { createdAt: { gte: since } },
    select: { amount: true, kind: true, createdAt: true },
  });
  for (const entry of entries) {
    const day = byDay.get(dayOf(Number(entry.createdAt)));
    if (!day) continue;
    if (entry.amount > 0) day.earned += entry.amount;
    else if (entry.kind === "unlock") day.spent -= entry.amount;
  }
  return days;
}

async function topNovels(db: AppDb, now: number): Promise<TopNovel[]> {
  const readers = await weeklyReaders(db, now);
  if (readers.size === 0) return [];
  const novels = await db.novel.findMany({
    where: { hidden: false, OR: [{ titleMy: { not: "" } }, { title: { not: "" } }] },
    select: { id: true, title: true, titleMy: true, originAuthor: true, owner: { select: { name: true, email: true } } },
  });
  const ratings = await reviewStats(db);
  return novels
    .map((novel) => ({
      id: Number(novel.id),
      title: novel.title || novel.titleMy,
      author: novel.originAuthor.trim() || displayAuthor(novel.owner),
      readers: readers.get(Number(novel.id)) ?? 0,
      rating: ratings.get(Number(novel.id))?.average ?? null,
    }))
    .filter((novel) => novel.readers > 0)
    .sort((a, b) => b.readers - a.readers || (b.rating ?? 0) - (a.rating ?? 0) || a.id - b.id)
    .slice(0, 5);
}

export async function adminDashboard(db: AppDb, now = Date.now()): Promise<Dashboard> {
  const today = dayOf(now);
  const weekEnd = dayOf(now + 6 * dayMs);
  const days = await creditDays(db, now);
  const reports = await db.reviewReport.findMany({
    where: { review: { hidden: false } },
    select: { reviewId: true },
  });
  return {
    users: await db.user.count(),
    publishedNovels: await db.novel.count({ where: { hidden: false, OR: [{ titleMy: { not: "" } }, { title: { not: "" } }] } }),
    creditsToday: days[days.length - 1].earned,
    openReports: reports.length,
    reportedReviews: new Set(reports.map((report) => report.reviewId)).size,
    promotionsEnding: await db.promotion.count({ where: { active: true, endsOn: { gte: today, lte: weekEnd } } }),
    creditDays: days,
    topNovels: await topNovels(db, now),
  };
}
