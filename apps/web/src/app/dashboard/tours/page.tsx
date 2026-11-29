import { DeleteButton, StatusSelect } from '@/components/common/Buttons';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { PlanTourDialog } from '@/components/tours/PlanTourDialog';
import { ToursSectionNav } from '@/components/tours/ToursSectionNav';
import { VisitedPlaces } from '@/components/tours/VisitedPlaces';
import { api, getMe, money } from '@/lib/api';
import type { Resource, Role, Tour, VisitedPlace } from '@app/types';
import { deleteTour, setTourStatus } from '../actions';

const STATUS = ['planned', 'ongoing', 'completed', 'cancelled'].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }));

function ToursTable({
  entries,
  role,
  showOwner = false,
}: {
  entries: { tour: Tour; profit: number }[];
  role: Role;
  showOwner?: boolean;
}) {
  if (entries.length === 0) return <p className="empty">No tours in this section yet.</p>;

  return (
    <table>
      <thead><tr><th>Tour</th><th>Destination</th><th>Dates</th><th className="num">Price</th><th className="num">Seats</th><th>Resources</th><th className="num">Profit</th>{showOwner && <th>Owner</th>}<th>Status</th><th></th></tr></thead>
      <tbody>{entries.map(({ tour, profit }) => {
        return (
          <tr key={tour.id}>
            <td>{tour.name}</td><td>{tour.destination}</td><td>{tour.startDate} to {tour.endDate}</td>
            <td className="num">{money(tour.price)}</td><td className="num">{tour.capacity}</td>
            <td className="wrap">{tour.resources.map((resource) => resource.name).join(', ') || '-'}</td>
            <td className={`num ${profit >= 0 ? 'good' : 'bad'}`}>{money(profit)}</td>{showOwner && <td>{tour.createdByName ?? 'Unknown'}</td>}
            <td><StatusSelect action={setTourStatus.bind(null, tour.id)} name="status" value={tour.status} options={STATUS} /></td>
            <td>{role === 'admin' && <DeleteButton action={deleteTour.bind(null, tour.id)} what={tour.name} />}</td>
          </tr>
        );
      })}</tbody>
    </table>
  );
}

export default async function ToursPage() {
  const [me, tours, resources, visitedPlaces, tourMoney] = await Promise.all([
    getMe(),
    api<Tour[]>('/tours'),
    api<Resource[]>('/resources/tour-options'),
    api<VisitedPlace[]>('/visited-places'),
    api<{ tourId: number; profit: number }[]>('/tours/money-summary'),
  ]);
  const tourProfits = new Map(tourMoney.map(({ tourId, profit }) => [tourId, profit]));
  const entries = tours.map((tour) => ({
    tour,
    profit: tourProfits.get(tour.id) ?? 0,
  }));
  const overviewTours = entries.filter(({ tour }) => tour.status !== 'completed');
  const visitedTours = entries.filter(({ tour }) => tour.status === 'completed');
  const exportTourRows = (records: typeof entries) => records.map(({ tour, profit }) => [
    tour.name,
    tour.destination,
    tour.startDate,
    tour.endDate,
    tour.price,
    tour.capacity,
    tour.resources.map((resource) => resource.name).join(', '),
    profit,
    tour.status,
    tour.description ?? '',
  ]);

  return (
    <div className="finance-layout">
      <ToursSectionNav />
      <div className="finance-page tours-page">
        <header className="page-heading">
          <h1>Business Ideas</h1>
          <DataExportMenu
            title="Business ideas"
            sections={[
              {
                title: 'Active and planned tours',
                columns: ['Tour', 'Destination', 'Start date', 'End date', 'Price', 'Seats', 'Resources', 'Profit', 'Status', 'Description'],
                rows: exportTourRows(overviewTours),
              },
              {
                title: 'Visited tours',
                columns: ['Tour', 'Destination', 'Start date', 'End date', 'Price', 'Seats', 'Resources', 'Profit', 'Status', 'Description'],
                rows: exportTourRows(visitedTours),
              },
              {
                title: 'Visited places',
                columns: ['Place', 'Location', 'Visited date', 'Date precision', 'Latitude', 'Longitude', 'Connected places', 'Notes'],
                rows: visitedPlaces.map((place) => [
                  place.name,
                  place.location ?? '',
                  place.visitedDate ?? '',
                  place.visitedDatePrecision ?? '',
                  place.latitude ?? '',
                  place.longitude ?? '',
                  [...place.linkedPlaces, ...place.linkedFrom].map(({ name }) => name).join(', '),
                  place.description ?? '',
                ]),
              },
            ]}
          />
        </header>
        <PlanTourDialog resources={resources} />
        <section className="panel scroll" id="tour-overview">
          <h2>Dashboard</h2>
          {overviewTours.length === 0 ? <p className="empty">No upcoming tours yet. Plan your first one below.</p> : (
            <ToursTable entries={overviewTours} role={me.role} />
          )}
        </section>

        <section className="panel scroll" id="visited">
          <div className="visited-section-heading">
            <h2>Visited</h2>
            <a className="btn btn-secondary" href="#plan-a-tour">Plan a tour</a>
          </div>
          <ToursTable entries={visitedTours} role={me.role} showOwner />
          <div className="visited-places-section">
            <h2>Visited places</h2>
            <VisitedPlaces places={visitedPlaces} role={me.role} />
          </div>
        </section>
      </div>
    </div>
  );
}
