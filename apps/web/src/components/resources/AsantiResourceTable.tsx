'use client';

import { useState } from 'react';
import { ActionForm } from '@/components/common/ActionForm';
import { DeleteButton, EditButton, StatusSelect } from '@/components/common/Buttons';
import type { Resource, ResourceLocation, Role } from '@app/types';
import { deleteResource, setResourceStatus, updateResourceItem } from '@/app/dashboard/actions';

const PAGE_SIZE = 10;
const STATUS = [
  { value: 'available', label: 'Available' },
  { value: 'in_use', label: 'In use' },
  { value: 'maintenance', label: 'Maintenance' },
];

export function AsantiResourceTable({
  resources,
  role,
  location,
  locations,
}: {
  resources: Resource[];
  role: Role;
  location: string;
  locations: ResourceLocation[];
}) {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLowerCase();
  const filteredResources = resources.filter((resource) =>
    [resource.name, resource.color, resource.notes, resource.date]
      .some((value) => value?.toLowerCase().includes(normalizedQuery)),
  );
  const pageCount = Math.max(1, Math.ceil(filteredResources.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visibleResources = filteredResources.slice(start, start + PAGE_SIZE);

  if (resources.length === 0) return <p className="empty">No goods registered for {location} yet.</p>;

  return (
    <div>
      <label className="asanti-search">
        Search goods
        <input
          type="search"
          value={query}
          aria-label="Search goods, colors, remarks, or dates"
          placeholder="Search goods, colors, remarks, or dates"
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setPage(1);
          }}
        />
      </label>
      {filteredResources.length === 0 ? (
        <p className="empty" role="status">No goods match “{query}”.</p>
      ) : (
        <>
          <div className="scroll">
            <table className="asanti-table">
              <thead>
                <tr>
                  <th scope="col">Goods</th><th scope="col" className="num">Amount</th>
                  <th scope="col">Color</th><th scope="col">Date</th><th scope="col">Remark</th>
                  <th scope="col">Status</th><th scope="col" aria-label="Actions"></th>
                </tr>
              </thead>
              <tbody>{visibleResources.map((resource) => (
                <tr key={resource.id}>
                  <td>{resource.name}</td>
                  <td className="num">{resource.quantity}{resource.unit ? ` ${resource.unit}` : ''}</td>
                  <td>{resource.color ?? '-'}</td><td>{resource.date?.slice(0, 10) ?? '-'}</td><td>{resource.notes ?? '-'}</td>
                  <td><StatusSelect action={setResourceStatus.bind(null, resource.id)} name="status" value={resource.status} options={STATUS} /></td>
                  <td>
                    <div className="asanti-row-actions">
                      <EditButton title={`Edit ${resource.name}`} eyebrow={`${location.toUpperCase()} GOODS`}>
                        <ActionForm
                          action={updateResourceItem.bind(null, resource.id)}
                          submit="Save changes"
                          resetOnSuccess={false}
                        >
                          <div className="grid">
                            <label>Goods<input name="goods" required minLength={2} defaultValue={resource.name} /></label>
                            <label>Amount<input name="amount" type="number" min={0} step={1} required defaultValue={resource.quantity} /></label>
                            <label>Color<input name="color" defaultValue={resource.color ?? ''} /></label>
                            <label>Date<input name="date" type="date" required defaultValue={resource.date?.slice(0, 10) ?? ''} /></label>
                            <label>Location
                              <select
                                name="location"
                                defaultValue={locations.find((item) => item.name.toLowerCase() === resource.location?.trim().toLowerCase())?.name ?? ''}
                              >
                                <option value="">Unassigned</option>
                                {locations.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
                              </select>
                            </label>
                          </div>
                          <label>Remark<textarea name="remark" rows={3} defaultValue={resource.notes ?? ''} /></label>
                        </ActionForm>
                      </EditButton>
                      {role === 'admin' && <DeleteButton action={deleteResource.bind(null, resource.id)} what={resource.name} />}
                    </div>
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
