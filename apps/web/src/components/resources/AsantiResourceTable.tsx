'use client';

import { useState } from 'react';
import { ActionForm } from '@/components/common/ActionForm';
import { DeleteButton, EditButton, StatusSelect } from '@/components/common/Buttons';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { CurrentPasswordField } from '@/components/common/CurrentPasswordField';
import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import type { Resource, ResourceLocation, Role } from '@app/types';
import { deleteResource, moveResource, setResourceDisposal, setResourceStatus, updateResourceItem } from '@/app/dashboard/actions';

const PAGE_SIZE = 10;
const STATUS = [
  { value: 'available', label: 'Available' },
  { value: 'in_use', label: 'In use' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'new', label: 'New' },
  { value: 'excellent', label: 'Excellent' },
  { value: 'good', label: 'Good' },
  { value: 'faded_worn', label: 'Faded / Worn' },
  { value: 'damaged_needs_repair', label: 'Damaged / Needs Repair' },
  { value: 'retired_end_of_life', label: 'Retired / End of Life' },
];
const formatPrice = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function AsantiResourceTable({
  resources,
  role,
  location,
  locations,
  moveLocations,
  disposalMode = false,
  readOnly = false,
}: {
  resources: Resource[];
  role: Role;
  location: string;
  locations: ResourceLocation[];
  moveLocations: ResourceLocation[];
  disposalMode?: boolean;
  readOnly?: boolean;
}) {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLowerCase();
  const filteredResources = resources
    .filter((resource) =>
      [resource.name, resource.unit, resource.color, resource.notes, resource.date]
        .some((value) => value?.toLowerCase().includes(normalizedQuery)),
    )
    .sort((a, b) =>
      (b.date?.slice(0, 10) ?? '').localeCompare(a.date?.slice(0, 10) ?? '') ||
      a.name.localeCompare(b.name),
    );
  const pageCount = Math.max(1, Math.ceil(filteredResources.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visibleResources = filteredResources.slice(start, start + PAGE_SIZE);
  const exportColumns = [
    'Goods',
    'Quantity',
    'Price (ETB)',
    'Color',
    'Date',
    'Remark',
    ...(disposalMode ? ['Location'] : []),
    'Status',
  ];
  const exportRows = filteredResources.map((resource) => [
    resource.name,
    `${resource.quantity.toLocaleString('en-US', { maximumFractionDigits: 3 })}${resource.unit ? ` ${resource.unit}` : ''}`,
    resource.purchaseAmount,
    resource.color ?? '',
    resource.date?.slice(0, 10) ?? '',
    resource.notes ?? '',
    ...(disposalMode ? [resource.location?.trim() || 'Home'] : []),
    resource.status,
  ]);

  if (resources.length === 0) {
    return (
      <p className="empty">
        {disposalMode ? 'No goods marked for disposal.' : `No goods registered for ${location} yet.`}
      </p>
    );
  }

  return (
    <div data-expandable-graph>
      <div className="asanti-table-toolbar">
        <label className="asanti-search">
          Search goods
          <input
            type="search"
            value={query}
            aria-label="Search goods, units, colors, remarks, or dates"
            placeholder="Search goods, units, colors, remarks, or dates"
            onChange={(event) => {
              setQuery(event.currentTarget.value);
              setPage(1);
            }}
          />
        </label>
        <div className="asanti-table-toolbar-actions">
          <GraphExpandButton viewName="goods table" />
          <DataExportMenu
            title={`${location} goods`}
            sections={[{ title: `${location} goods`, columns: exportColumns, rows: exportRows }]}
          />
        </div>
      </div>
      {filteredResources.length === 0 ? (
        <p className="empty" role="status">No goods match “{query}”.</p>
      ) : (
        <>
          <div className="scroll">
            <table className="asanti-table resource-goods-table">
              <thead>
                <tr>
                  <th scope="col">Goods</th><th scope="col" className="num">Quantity</th>
                  <th scope="col" className="num">Price (ETB)</th>
                  <th scope="col">Color</th><th scope="col" aria-sort="descending">Date</th><th scope="col">Remark</th>
                  {disposalMode && <th scope="col">Location</th>}
                  <th scope="col">{readOnly ? 'Status' : 'Manage'}</th>
                </tr>
              </thead>
              <tbody>{visibleResources.map((resource) => (
                <tr key={resource.id}>
                  <td>{resource.name}</td>
                  <td className="num">{resource.quantity.toLocaleString('en-US', { maximumFractionDigits: 3 })}{resource.unit ? ` ${resource.unit}` : ''}</td>
                  <td className="num">{formatPrice.format(resource.purchaseAmount)}</td>
                  <td>{resource.color ?? '-'}</td><td>{resource.date?.slice(0, 10) ?? '-'}</td><td>{resource.notes ?? '-'}</td>
                  {disposalMode && <td>{resource.location?.trim() || 'Home'}</td>}
                  <td className={readOnly ? undefined : 'resource-controls-cell'}>
                    {readOnly ? (
                      <span className={`badge ${resource.status}`}>
                        {STATUS.find(({ value }) => value === resource.status)?.label ?? resource.status}
                      </span>
                    ) : (
                    <div className="resource-row-controls">
                      <StatusSelect action={setResourceStatus.bind(null, resource.id)} name="status" value={resource.status} options={STATUS} />
                    <div className="asanti-row-actions">
                      {role === 'admin' && (
                        <EditButton
                          title={disposalMode ? `Return ${resource.name} to inventory` : `Dispose ${resource.name}`}
                          eyebrow="CONFIRM RESOURCE CHANGE"
                          buttonLabel={disposalMode ? 'Return to inventory' : 'Dispose'}
                          buttonClassName="btn btn-secondary resource-disposal-trigger"
                        >
                          <ActionForm
                            action={setResourceDisposal.bind(null, resource.id)}
                            submit={disposalMode ? 'Return to inventory' : 'Dispose'}
                            className="stack resource-disposal-form"
                          >
                            <p className="meta">
                              {disposalMode
                                ? 'This will return the good to active inventory.'
                                : 'This will remove the good from active inventory.'}
                            </p>
                            <CurrentPasswordField />
                            <input type="hidden" name="dispose" value={String(!disposalMode)} />
                          </ActionForm>
                        </EditButton>
                      )}
                      {moveLocations.length > 0 && (
                        <EditButton
                          title={`Give ${resource.name}`}
                          eyebrow="GIVE GOODS"
                          buttonLabel="Give"
                        >
                          <ActionForm
                            action={moveResource.bind(null, resource.id)}
                            submit="Give goods"
                          >
                            <label>Destination
                              <select name="location" required defaultValue="">
                                <option value="" disabled>Choose a destination</option>
                                {moveLocations.map((item) => (
                                  <option key={item.name} value={item.name}>
                                    {item.ownerName ? `${item.name} — ${item.ownerName}` : item.name}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <CurrentPasswordField />
                          </ActionForm>
                        </EditButton>
                      )}
                      {!disposalMode && <EditButton title={`Edit ${resource.name}`} eyebrow={`${location.toUpperCase()}'S GOODS`} dialogClassName="resource-edit-dialog">
                        <ActionForm
                          action={updateResourceItem.bind(null, resource.id)}
                          submit="Save changes"
                          resetOnSuccess={false}
                          className="stack resource-edit-form"
                        >
                          <div className="grid">
                            <label><span className="resource-field-label">Goods<span className="required-field-marker" aria-hidden="true">*</span></span><input name="goods" required minLength={2} defaultValue={resource.name} /></label>
                            <label><span className="resource-field-label">Quantity<span className="required-field-marker" aria-hidden="true">*</span></span><input name="quantity" type="number" min={0} step="0.001" required defaultValue={resource.quantity} /></label>
                            <label>Unit<input name="unit" maxLength={40} defaultValue={resource.unit ?? ''} placeholder="pcs, m, L, kg" /></label>
                            <label><span className="resource-field-label">Price (ETB)<span className="required-field-marker" aria-hidden="true">*</span></span><input name="purchaseAmount" type="number" min={0} step="0.01" required defaultValue={resource.purchaseAmount} /></label>
                            <label>Color<input name="color" defaultValue={resource.color ?? ''} /></label>
                            <label><span className="resource-field-label">Date<span className="required-field-marker" aria-hidden="true">*</span></span><input name="date" type="date" required defaultValue={resource.date?.slice(0, 10) ?? ''} /></label>
                          </div>
                          <div className="resource-edit-details">
                            <label>Location
                              <select
                                name="location"
                                defaultValue={locations.find((item) => item.name.toLowerCase() === resource.location?.trim().toLowerCase())?.name ?? ''}
                              >
                                <option value="">Unassigned</option>
                                {locations.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
                              </select>
                            </label>
                            <label className="resource-edit-remark">Remark<textarea name="remark" rows={2} defaultValue={resource.notes ?? ''} /></label>
                          </div>
                          <CurrentPasswordField />
                        </ActionForm>
                      </EditButton>}
                      {role === 'admin' && <DeleteButton action={deleteResource.bind(null, resource.id)} what={resource.name} />}
                    </div>
                    </div>
                    )}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <nav className="asanti-pagination" aria-label="Goods table pages">
            <span>Showing {start + 1}–{Math.min(start + PAGE_SIZE, filteredResources.length)} of {filteredResources.length}</span>
            <div>
              <button
                className="btn asanti-page-button"
                type="button"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </button>
              <span aria-live="polite">Page {currentPage} of {pageCount}</span>
              <button
                className="btn asanti-page-button"
                type="button"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === pageCount}
              >
                Next
              </button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
