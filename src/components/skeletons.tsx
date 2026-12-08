// Grey shapes that hold the layout while a page loads. Screen readers get the label only.

function Bar({ className }: { className: string }) {
  return <span className={`sk ${className}`} />;
}

function Label({ text }: { text: string }) {
  return (
    <p className="sr" role="status">
      {text}
    </p>
  );
}

export function NovelGridSkeleton() {
  return (
    <main className="loading-page">
      <Label text="Loading novels…" />
      <div aria-hidden="true">
        <Bar className="sk-title" />
        <div className="sk-grid">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index}>
              <Bar className="sk-cover" />
              <Bar className="sk-name" />
              <Bar className="sk-meta" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

export function ListRows() {
  return (
    <>
      <Label text="Loading…" />
      <div aria-hidden="true">
        <Bar className="sk-title" />
        <div>
          {Array.from({ length: 6 }, (_, index) => (
            <div className="sk-row" key={index}>
              <Bar className="sk-number" />
              <Bar className="sk-line" />
              <Bar className="sk-end" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function ChapterListSkeleton() {
  return (
    <main className="loading-page">
      <ListRows />
    </main>
  );
}

export function ChapterTextSkeleton() {
  return (
    <main className="loading-page loading-text">
      <Label text="Loading chapter…" />
      <div aria-hidden="true" className="sk-text">
        <Bar className="sk-title" />
        {Array.from({ length: 12 }, (_, index) => (
          <Bar key={index} className={index % 4 === 3 ? "sk-para sk-short" : "sk-para"} />
        ))}
      </div>
    </main>
  );
}
