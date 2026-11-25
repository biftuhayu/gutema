import Link from 'next/link';
import { BlogSlider } from '@/components/blog/BlogSlider';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { api, getMe, money } from '@/lib/api';
import type { Resource, SliderPhoto, Summary, Tour } from '@app/types';

export default async function Overview() {
  const [me, summary, resources, tours, slides] = await Promise.all([
    getMe(),
    api<Summary>('/finance/summary'),
    api<Resource[]>('/resources'),
    api<Tour[]>('/tours'),
    api<SliderPhoto[]>('/blog/slider?audience=dashboard').catch((error: unknown) => {
      console.error('Unable to load dashboard featured photos:', error);
      return [];
    }),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const upcomingTours = tours.filter((t) => t.startDate >= today && t.status !== 'cancelled').reverse();
  const upcoming = upcomingTours.slice(0, 5);
  const availableResources = resources.filter((resource) => resource.status === 'available').length;

  return (
    <>
      {slides.length > 0 ? (
        <BlogSlider slides={slides} />
      ) : (
        <section className="panel dashboard-slider-empty">
          <div>
            <p className="eyebrow">DASHBOARD HIGHLIGHTS</p>
            <h2>Featured photos</h2>
            <p>No dashboard slides yet. Add photos to create an internal slideshow.</p>
          </div>
          {me.role === 'admin' && (
            <Link className="action-link" href="/dashboard/blog/slider/dashboard">
              Manage dashboard slides
            </Link>
          )}
        </section>
      )}
      <div className="dashboard-export-toolbar">
        <DataExportMenu
          title="Dashboard overview"
          sections={[
            {
              title: 'Summary',
              columns: ['Metric', 'Value'],
              rows: [
                ['Income', summary.income],
                ['Expenses', summary.expense],
                ['Balance', summary.balance],
                ['Available resources', availableResources],
                ['Total resources', resources.length],
              ],
            },
            {
              title: 'Upcoming tours',
              columns: ['Tour', 'Destination', 'Starts', 'Status', 'Price'],
              rows: upcomingTours.map((tour) => [
                tour.name,
                tour.destination,
                tour.startDate,
                tour.status,
                tour.price,
              ]),
            },
            {
              title: 'Monthly cash flow',
              columns: ['Month', 'Income', 'Expenses', 'Net'],
              rows: summary.monthly.map((month) => [
                month.month,
                month.income,
                month.expense,
                month.income - month.expense,
              ]),
            },
          ]}
        />
      </div>
      <div className="stats">
        <div className="stat"><b className="good">{money(summary.income)}</b><span>Income</span></div>
        <div className="stat"><b className="bad">{money(summary.expense)}</b><span>Expenses</span></div>
        <div className="stat"><b>{money(summary.balance)}</b><span>Balance</span></div>
        <div className="stat"><b>{availableResources} of {resources.length}</b><span>Resources available</span></div>
      </div>

      <section className="panel">
        <h2>Upcoming tours</h2>
        {upcoming.length === 0 ? (
          <p className="empty">No upcoming tours. <Link href="/dashboard/tours">Plan one</Link>.</p>
        ) : (
          <div className="scroll"><table>
            <thead><tr><th>Tour</th><th>Destination</th><th>Starts</th><th>Status</th></tr></thead>
            <tbody>{upcoming.map((t) => (
              <tr key={t.id}><td>{t.name}</td><td>{t.destination}</td><td>{t.startDate}</td><td><span className="badge">{t.status}</span></td></tr>
            ))}</tbody>
          </table></div>
        )}
      </section>

      <section className="panel">
        <h2>Money by month</h2>
        {summary.monthly.length === 0 ? (
          <p className="empty">No transactions yet. <Link href="/dashboard/finance">Record one</Link>.</p>
        ) : (
          <div className="scroll"><table>
            <thead><tr><th>Month</th><th className="num">Income</th><th className="num">Expenses</th><th className="num">Net</th></tr></thead>
            <tbody>{summary.monthly.map((m) => (
              <tr key={m.month}>
                <td>{m.month}</td><td className="num">{money(m.income)}</td><td className="num">{money(m.expense)}</td>
                <td className={`num ${m.income - m.expense >= 0 ? 'good' : 'bad'}`}>{money(m.income - m.expense)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
