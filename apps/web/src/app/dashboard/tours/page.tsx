import { DeleteButton, EditButton, StatusSelect } from '@/components/common/Buttons';
import { ActionForm } from '@/components/common/ActionForm';
import { CurrencyInput } from '@/components/common/CurrencyInput';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import { PlanTourDialog } from '@/components/tours/PlanTourDialog';
import { ToursSectionTabs } from '@/components/tours/ToursSectionTabs';
import { VisitedPlacesFootprint } from '@/components/tours/VisitedPlacesFootprint';
import { VisitedPlaces } from '@/components/tours/VisitedPlaces';
import { api, getMe, money } from '@/lib/api';
import type { Resource, Role, Tour, VisitedPlace } from '@app/types';
import { deleteTour, setTourStatus, updateTour } from '../actions';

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
    <div className="tours-table-expandable" data-expandable-graph>
      <div className="tours-table-toolbar">
        <GraphExpandButton viewName="tour table" />
      </div>
      <div className="tours-table-scroll">
        <table className={`tours-table${showOwner ? ' tours-table-with-owner' : ''}`}>
          <thead>
            <tr>
              <th className="tour-col-departure">Departure</th>
              <th className="tour-col-destination">Destination</th>
              <th className="tour-col-dates">Dates</th>
              <th className="tour-col-price num">Price</th>
              <th className="tour-col-resources">Resources</th>
              <th className="tour-col-description">Description</th>
              {showOwner && <th className="tour-col-owner">Owner</th>}
              <th className="tour-col-status">Status</th>
              {role === 'admin' && <th className="tour-col-actions"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {entries.map(({ tour, profit }) => (
              <tr key={tour.id}>
                <td>{tour.departure}</td>
                <td>{tour.destination}</td>
                <td>{tour.startDate} to {tour.endDate}</td>
                <td className="num">{money(tour.price)}</td>
                <td className="tour-resource-cell">
                  {tour.resources.length > 0 ? (
                    <ul className="tour-resource-list">
                      {tour.resources.map((resource) => (
                        <li key={resource.id}>{resource.name}</li>
                      ))}
                    </ul>
                  ) : <span className="tour-no-resources">No resources</span>}
                </td>
                <td className="tour-description-cell">{tour.description || 'No description'}</td>
                {showOwner && <td>{tour.createdByName ?? 'Unknown'}</td>}
                <td>{role === 'admin'
                  ? <StatusSelect action={setTourStatus.bind(null, tour.id)} name="status" value={tour.status} options={STATUS} />
                  : tour.status[0].toUpperCase() + tour.status.slice(1)}
                </td>
                {role === 'admin' && (
                  <td className="tour-actions-cell">
                    <div className="tour-row-actions">
                      <EditButton title={`Edit tour to ${tour.destination}`} eyebrow="TOUR DETAILS" dialogClassName="plan-tour-dialog">
                        <ActionForm action={updateTour.bind(null, tour.id)} submit="Save changes" className="stack plan-tour-form">
                          <div className="grid">
                            <label>Departure<input name="departure" required minLength={2} defaultValue={tour.departure} /></label>
                            <label>Destination<input name="destination" required minLength={2} defaultValue={tour.destination} /></label>
                            <label>Start date<input name="startDate" type="date" required defaultValue={tour.startDate.slice(0, 10)} /></label>
                            <label>End date<input name="endDate" type="date" required defaultValue={tour.endDate.slice(0, 10)} /></label>
                            <label>Estimation Expence<CurrencyInput name="price" type="number" min={0} step="0.01" defaultValue={tour.price} /></label>
                            <label>
                              Profit
                              <CurrencyInput
                                name="profitOverride"
                                type="number"
                                step="0.01"
                                defaultValue={tour.profitOverride ?? ''}
                                placeholder={profit.toFixed(2)}
                              />
                            </label>
                          </div>
                          <label>Description<textarea name="description" rows={3} defaultValue={tour.description ?? ''} /></label>
                        </ActionForm>
                      </EditButton>
                      <DeleteButton action={deleteTour.bind(null, tour.id)} what={tour.name} />
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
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
    profit: tour.profitOverride ?? tourProfits.get(tour.id) ?? 0,
  }));
  const overviewTours = entries.filter(({ tour }) => tour.status !== 'completed');
  const visitedTours = entries.filter(({ tour }) => tour.status === 'completed');
  const exportTourRows = (records: typeof entries) => records.map(({ tour, profit }) => [
    tour.name,
    tour.departure,
    tour.destination,
    tour.startDate,
    tour.endDate,
    tour.price,
    tour.resources.map((resource) => resource.name).join(', '),
    profit,
    tour.status,
    tour.description ?? '',
  ]);
  const exportMenu = (
    <DataExportMenu
      className="tours-page-export"
      title="Business ideas"
      sections={[
        {
          title: 'Active and planned tours',
          columns: ['Tour', 'Departure', 'Destination', 'Start date', 'End date', 'Price', 'Resources', 'Profit', 'Status', 'Description'],
          rows: exportTourRows(overviewTours),
        },
        {
          title: 'Visited tours',
          columns: ['Tour', 'Departure', 'Destination', 'Start date', 'End date', 'Price', 'Resources', 'Profit', 'Status', 'Description'],
          rows: exportTourRows(visitedTours),
        },
        {
          title: 'Visited places',
          columns: ['Place', 'Location', 'Start date', 'End date', 'Latitude', 'Longitude', 'Connected places', 'Notes'],
          rows: visitedPlaces.map((place) => [
            place.name,
            place.location ?? '',
            place.startDate ?? '',
            place.endDate ?? '',
            place.latitude ?? '',
            place.longitude ?? '',
            [...place.linkedPlaces, ...place.linkedFrom].map(({ name }) => name).join(', '),
            place.description ?? '',
          ]),
        },
      ]}
    />
  );

  return (
    <div className="finance-layout tours-layout">
      <div className="finance-page tours-page">
        {me.role === 'admin' && <PlanTourDialog resources={resources} />}
        <ToursSectionTabs
          exportMenu={exportMenu}
          dashboard={
            <section className="panel">
              <h2>Dashboard</h2>
              {overviewTours.length === 0 ? (
                <p className="empty">{me.role === 'admin' ? 'No upcoming tours yet. Plan your first one below.' : 'No tours in your plan yet.'}</p>
              ) : (
                <ToursTable entries={overviewTours} role={me.role} />
              )}
            </section>
          }
          visitedTours={
            <section className="panel">
              <div className="visited-section-heading">
                <h2>Visited tours</h2>
                {me.role === 'admin' && <a className="btn btn-secondary" href="#plan-a-tour">Plan a tour</a>}
              </div>
              <ToursTable entries={visitedTours} role={me.role} showOwner />
            </section>
          }
          visitedPlaces={
            <section className="panel">
              <VisitedPlaces places={visitedPlaces} role={me.role} />
            </section>
          }
          footprint={
            <section className="panel">
              <VisitedPlacesFootprint places={visitedPlaces} />
            </section>
          }
        />
      </div>
    </div>
  );
}
