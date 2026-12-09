export function ChapterArticle({
  title,
  body,
  className,
  language = "my",
}: {
  title: string;
  body: string;
  className?: string;
  language?: "my" | "en";
}) {
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
  return (
    <article lang={language} className={className}>
      <h1>{title}</h1>
      {paragraphs.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </article>
  );
}

export function ChapterView({
  title,
  body,
  novelSlug,
  prevNumber,
  nextNumber,
  className,
  language = "my",
}: {
  title: string;
  body: string;
  novelSlug: string;
  prevNumber: number | null;
  nextNumber: number | null;
  className?: string;
  language?: "my" | "en";
}) {
  return (
    <>
      <ChapterArticle title={title} body={body} className={className} language={language} />
      <nav className="chapter-nav" aria-label="Chapter navigation">
        {prevNumber !== null ? (
          <a className="btn2" href={`/novels/${novelSlug}/chapters/${prevNumber}${language === "en" ? "?lang=en" : ""}`}>
            <span className="label-long">← Previous chapter</span>
            <span className="label-short">← Previous</span>
          </a>
        ) : (
          <span />
        )}
        {nextNumber !== null ? (
          <a className="btn" href={`/novels/${novelSlug}/chapters/${nextNumber}${language === "en" ? "?lang=en" : ""}`}>
            <span className="label-long">Next chapter →</span>
            <span className="label-short">Next →</span>
          </a>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}
