import Link from "next/link";

export function ResultPages({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  const step = (target: number, label: string, mark: string) =>
    target >= 1 && target <= pages ? (
      <Link className="pg" href={href(target)} aria-label={label}>
        {mark}
      </Link>
    ) : (
      <span className="pg pg-off" aria-hidden="true">
        {mark}
      </span>
    );
  return (
    <nav className="result-pages" aria-label="Result pages">
      {step(page - 1, "Previous page", "‹")}
      {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
        <Link
          key={number}
          className={number === page ? "pg pg-on" : "pg"}
          href={href(number)}
          aria-label={`Page ${number}`}
          aria-current={number === page ? "page" : undefined}
        >
          {number}
        </Link>
      ))}
      {step(page + 1, "Next page", "›")}
    </nav>
  );
}
