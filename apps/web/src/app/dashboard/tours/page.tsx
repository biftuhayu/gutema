import type { ReactNode } from 'react';
import { DeleteButton, EditButton, StatusSelect } from '@/components/common/Buttons';
import { ActionForm } from '@/components/common/ActionForm';
import { CurrencyInput } from '@/components/common/CurrencyInput';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import { PlanTourDialog } from '@/components/tours/PlanTourDialog';
import { ToursSectionTabs } from '@/components/tours/ToursSectionTabs';
import { ToursOverviewDashboard } from '@/components/tours/ToursOverviewDashboard';
import { VisitedPlacesFootprint } from '@/components/tours/VisitedPlacesFootprint';
import { VisitedPlaces } from '@/components/tours/VisitedPlaces';
import { api, getMe, money } from '@/lib/api';
import type { Resource, Role, Tour, VisitedPlace } from '@app/types';
import { deleteTour, setTourStatus, updateTour } from '../actions';

const STATUS = ['planned', 'ongoing', 'completed', 'cancelled'].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }));
type ToursTab = 'tour-analytics' | 'tour-overview' | 'visited' | 'visited-places' | 'my-footprint';
const TOURS_TABS: ToursTab[] = ['tour-analytics', 'tour-overview', 'visited', 'visited-places', 'my-footprint'];

function ToursTable({
  entries,
  role,
  exportMenu,
  showOwner = false,
  decorated = false,
  toolbarAction,
  emptyMessage,
}: {
  entries: { tour: Tour; profit: number }[];
  role: Role;
  exportMenu: ReactNode;
  showOwner?: boolean;
  decorated?: boolean;
  toolbarAction?: ReactNode;
  emptyMessage?: string;
}) {
  if (entries.length === 0) {
    return (
      <>
        {toolbarAction && <div className="tours-table-toolbar">{toolbarAction}</div>}
        <p className="empty">{emptyMessage ?? 'No tours in this section yet.'}</p>
      </>
    );
  }

  return (
    <div className="tours-table-expandable" data-expandable-graph>
      <div className="tours-table-toolbar">
        {toolbarAction}
        {exportMenu}
        <GraphExpandButton viewName="tour table" />
      </div>
      <div className={`tours-table-scroll${decorated ? ' tours-table-scroll--visited' : ''}`}>
        <table className={`tours-table${showOwner ? ' tours-table-with-owner' : ''}${decorated ? ' tours-table--visited' : ''}`}>
          <thead>
            <tr>
              <th className="tour-col-departure"><span className="tour-header-label">Departure</span></th>
              <th className="tour-col-destination"><span className="tour-header-label">Destination</span></th>
              <th className="tour-col-dates"><span className="tour-header-label">Dates</span></th>
              <th className="tour-col-price num"><span className="tour-header-label">Price</span></th>
              <th className="tour-col-resources"><span className="tour-header-label">Resources</span></th>
              <th className="tour-col-description"><span className="tour-header-label">Description</span></th>
              {showOwner && <th className="tour-col-owner"><span className="tour-header-label">Owner</span></th>}
              <th className="tour-col-status"><span className="tour-header-label">Status</span></th>
              {role === 'admin' && (
                <th className="tour-col-actions">
                  <span className={decorated ? 'tour-header-label' : 'sr-only'}>Actions</span>
                </th>
              )}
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
                      <EditButton title={`Edit tour to ${tour.destination}`} eyebrow="" dialogClassName="plan-tour-dialog">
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

export default async function ToursPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string | string[] }>;
}) {
  const params = await searchParams;
  const requestedSection = Array.isArray(params.section) ? params.section[0] : params.section;
  const activeTab = TOURS_TABS.find((tab) => tab === requestedSection) ?? 'tour-overview';
  const needsTours = activeTab === 'tour-overview' || activeTab === 'visited' || activeTab === 'tour-analytics';
  const needsVisitedPlaces = activeTab === 'visited-places' || activeTab === 'my-footprint' || activeTab === 'tour-analytics';
  const needsTourMoney = activeTab === 'tour-overview' || activeTab === 'visited';
  const mePromise = getMe();
  const resourcesPromise = activeTab === 'tour-overview'
    ? api<Resource[]>('/resources/tour-options')
    : Promise.resolve<Resource[]>([]);
  const [me, tours, resources, visitedPlaces, tourMoney] = await Promise.all([
    mePromise,
    needsTours ? api<Tour[]>('/tours') : Promise.resolve<Tour[]>([]),
    resourcesPromise,
    needsVisitedPlaces ? api<VisitedPlace[]>('/visited-places') : Promise.resolve<VisitedPlace[]>([]),
    needsTourMoney
      ? api<{ tourId: number; profit: number }[]>('/tours/money-summary')
      : Promise.resolve<{ tourId: number; profit: number }[]>([]),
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
  const tourExportColumns = ['Tour', 'Departure', 'Destination', 'Start date', 'End date', 'Price', 'Resources', 'Profit', 'Status', 'Description'];
  const overviewExportMenu = (
    <DataExportMenu
      className="tours-page-export"
      title="Trip"
      sections={[
        {
          title: 'Trip',
          columns: tourExportColumns,
          rows: exportTourRows(overviewTours),
        },
      ]}
    />
  );
  const visitedToursExportMenu = (
    <DataExportMenu
      className="tours-page-export"
      title="Visited tours"
      sections={[
        {
          title: 'Visited tours',
          columns: tourExportColumns,
          rows: exportTourRows(visitedTours),
        },
      ]}
    />
  );

  return (
    <div className="finance-layout tours-layout">
      <div className="finance-page tours-page">
        {me.role === 'admin' && <PlanTourDialog resources={resources} />}
        <ToursSectionTabs
          activeTab={activeTab}
          overview={activeTab === 'tour-analytics' ? (
            <section className="panel">
              <ToursOverviewDashboard tours={tours} visitedPlaces={visitedPlaces} />
            </section>
          ) : null}
          dashboard={activeTab === 'tour-overview' ? (
            <section className="panel">
              <ToursTable
                entries={overviewTours}
                role={me.role}
                decorated
                exportMenu={overviewExportMenu}
                emptyMessage={me.role === 'admin'
                  ? 'No upcoming tours yet. Use Plan a tour to create one.'
                  : 'No tours in your plan yet.'}
                toolbarAction={me.role === 'admin' ? (
                  <a
                    className="btn btn-secondary tours-plan-action"
                    href="#plan-a-tour"
                    aria-label="Plan a tour"
                    title="Plan a tour"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </a>
                ) : undefined}
              />
            </section>
          ) : null}
          visitedTours={activeTab === 'visited' ? (
            <section className="panel">
              <div className="visited-section-heading">
                <h2>Visited tours</h2>
              </div>
              <ToursTable entries={visitedTours} role={me.role} showOwner decorated exportMenu={visitedToursExportMenu} />
            </section>
          ) : null}
          visitedPlaces={activeTab === 'visited-places' ? (
            <section className="panel">
              <VisitedPlaces places={visitedPlaces} role={me.role} ownerEmail={me.email} />
            </section>
          ) : null}
          footprint={activeTab === 'my-footprint' ? (
            <section className="panel">
              <VisitedPlacesFootprint places={visitedPlaces} />
            </section>
          ) : null}
        />
      </div>
    </div>
  );
}
