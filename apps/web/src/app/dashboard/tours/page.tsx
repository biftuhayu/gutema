import { ActionForm } from '@/components/common/ActionForm';
import { CurrencyInput } from '@/components/common/CurrencyInput';
import { DeleteButton, StatusSelect } from '@/components/common/Buttons';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { CollapsibleSideNav } from '@/components/common/CollapsibleSideNav';
import { NavigationIcon } from '@/components/common/NavigationIcon';
import { VisitedPlaces } from '@/components/tours/VisitedPlaces';
import { api, getMe, money } from '@/lib/api';
import type { Resource, Role, Tour, VisitedPlace } from '@app/types';
import { createTour, deleteTour, setTourStatus } from '../actions';

const STATUS = ['planned', 'ongoing', 'completed', 'cancelled'].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }));

function ToursTable({ entries, role }: { entries: { tour: Tour; profit: number }[]; role: Role }) {
  if (entries.length === 0) return <p className="empty">No tours in this section yet.</p>;

  return (
    <table>
      <thead><tr><th>Tour</th><th>Destination</th><th>Dates</th><th className="num">Price</th><th className="num">Seats</th><th>Resources</th><th className="num">Profit</th><th>Status</th><th></th></tr></thead>
      <tbody>{entries.map(({ tour, profit }) => {
        return (
          <tr key={tour.id}>
            <td>{tour.name}</td><td>{tour.destination}</td><td>{tour.startDate} to {tour.endDate}</td>
            <td className="num">{money(tour.price)}</td><td className="num">{tour.capacity}</td>
            <td className="wrap">{tour.resources.map((resource) => resource.name).join(', ') || '-'}</td>
            <td className={`num ${profit >= 0 ? 'good' : 'bad'}`}>{money(profit)}</td>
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
      <CollapsibleSideNav title="Business Ideas" ariaLabel="Business idea sections">
        <a href="#tour-overview"><NavigationIcon name="overview" /><span className="finance-sidenav-label">Tour overview</span></a>
        <a href="#plan-a-tour"><NavigationIcon name="tours" /><span className="finance-sidenav-label">Plan a tour</span></a>
        <a href="#visited"><NavigationIcon name="overview" /><span className="finance-sidenav-label">Visited</span></a>
      </CollapsibleSideNav>
      <div className="finance-page">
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
        <section className="panel scroll" id="tour-overview">
          <h2>Tour overview</h2>
          {overviewTours.length === 0 ? <p className="empty">No upcoming tours yet. Plan your first one below.</p> : (
            <ToursTable entries={overviewTours} role={me.role} />
          )}
        </section>

        <section className="panel" id="plan-a-tour">
          <h2>Plan a tour</h2>
          <ActionForm action={createTour} submit="Create tour">
            <div className="grid">
              <label>Name<input name="name" required minLength={2} /></label>
              <label>Destination<input name="destination" required minLength={2} /></label>
              <label>Start date<input name="startDate" type="date" required /></label>
              <label>End date<input name="endDate" type="date" required /></label>
              <label>Price per person<CurrencyInput name="price" type="number" min={0} step="0.01" defaultValue={0} /></label>
              <label>Capacity<input name="capacity" type="number" min={0} defaultValue={0} /></label>
            </div>
            <label>Description<input name="description" /></label>
            {resources.length > 0 && (
              <fieldset className="check" style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="meta">Resources for this tour</legend>
                {resources.map((resource) => (
                  <label key={resource.id}><input type="checkbox" name="resourceIds" value={resource.id} />{resource.name}</label>
                ))}
              </fieldset>
            )}
          </ActionForm>
        </section>

        <section className="panel scroll" id="visited">
          <h2>Visited</h2>
          <ToursTable entries={visitedTours} role={me.role} />
          <div className="visited-places-section">
            <h2>Visited places</h2>
            <VisitedPlaces places={visitedPlaces} role={me.role} />
          </div>
        </section>
      </div>
    </div>
  );
}
