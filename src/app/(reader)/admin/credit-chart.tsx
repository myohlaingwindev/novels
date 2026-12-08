import { formatDay } from "@/services/credits/promotions";
import type { CreditDay } from "@/types/admin";

const width = 600;
const height = 160;
const series = [
  ["earned", "Earned"],
  ["spent", "Spent"],
] as const;

// The drawing stretches to its box, so lines keep their own width and every label is HTML.
export function CreditChart({ days }: { days: CreditDay[] }) {
  const top = Math.max(4, Math.ceil(Math.max(...days.flatMap((day) => [day.earned, day.spent])) / 4) * 4);
  const step = width / days.length;
  const x = (index: number) => (index + 0.5) * step;
  const y = (value: number) => height - (value / top) * (height - 4) - 2;
  const active = days.filter((day) => day.earned > 0 || day.spent > 0);
  return (
    <section className="dash-card" aria-labelledby="credit-chart">
      <div className="dash-card-head">
        <h2 id="credit-chart">Credits earned and spent</h2>
        <div className="chart-legend">
          {series.map(([id, label]) => (
            <span key={id}>
              <i className={`key-${id}`} />
              {label}
            </span>
          ))}
        </div>
      </div>
      <div className="chart">
        <div className="chart-scale" aria-hidden="true">
          <span>{top}</span>
          <span>{top / 2}</span>
          <span>0</span>
        </div>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Credits earned and spent each day over the last ${days.length} days`}
        >
          {[0, top / 2, top].map((value) => (
            <line key={value} className="chart-grid" x1="0" x2={width} y1={y(value)} y2={y(value)} />
          ))}
          {series.map(([id]) => (
            <polyline key={id} className={`chart-line key-${id}`} points={days.map((day, index) => `${x(index)},${y(day[id])}`).join(" ")} />
          ))}
          {days.map((day, index) => (
            <rect key={day.day} className="chart-day" x={index * step} y="0" width={step} height={height}>
              <title>{`${formatDay(day.day)}: ${day.earned} earned, ${day.spent} spent`}</title>
            </rect>
          ))}
        </svg>
      </div>
      <div className="chart-ends">
        <span>{formatDay(days[0].day)}</span>
        <span>Today</span>
      </div>
      <details className="chart-table">
        <summary>Show as a table</summary>
        {active.length === 0 ? (
          <p>No credits were earned or spent in this period.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Earned</th>
                <th scope="col">Spent</th>
              </tr>
            </thead>
            <tbody>
              {active.map((day) => (
                <tr key={day.day}>
                  <th scope="row">{formatDay(day.day)}</th>
                  <td>{day.earned}</td>
                  <td>{day.spent}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </details>
    </section>
  );
}
