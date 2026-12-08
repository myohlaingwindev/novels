export function genreLabel(genres: { slug: string; label: string }[], slug: string): string {
  return genres.find((genre) => genre.slug === slug)?.label ?? slug;
}

export function genreLabels(genres: { slug: string; label: string }[], slugs: string[]): string {
  return slugs.map((slug) => genreLabel(genres, slug)).join(", ");
}

type Branch = { slug: string; parentSlug: string };

// A genre's slug plus those of its sub-genres. Sub-genres are one level deep.
export function familySlugs(genres: Branch[], slug: string): string[] {
  return [slug, ...genres.filter((genre) => genre.parentSlug === slug).map((genre) => genre.slug)];
}

// Each top-level genre followed by its sub-genres, keeping the list's order.
export function genreTree<T extends Branch>(genres: T[]): T[] {
  return genres
    .filter((genre) => !genre.parentSlug)
    .flatMap((parent) => [parent, ...genres.filter((genre) => genre.parentSlug === parent.slug)]);
}
