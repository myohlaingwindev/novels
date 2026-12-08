export type AdminNovelStatus = "published" | "draft" | "unpublished";

export type AdminNovel = {
  id: number;
  slug: string;
  title: string;
  author: string;
  genres: string[];
  status: AdminNovelStatus;
  chapters: number;
  updatedAt: number;
};

export type CreditDay = { day: string; earned: number; spent: number };

export type TopNovel = { id: number; title: string; author: string; readers: number; rating: number | null };

export type Dashboard = {
  users: number;
  publishedNovels: number;
  creditsToday: number;
  openReports: number;
  reportedReviews: number;
  promotionsEnding: number;
  creditDays: CreditDay[];
  topNovels: TopNovel[];
};
