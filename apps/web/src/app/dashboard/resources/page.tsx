import { ActionForm } from '@/components/ActionForm';
import { DeleteButton, StatusSelect } from '@/components/Buttons';
import { api, getMe, money } from '@/lib/api';
import type { Resource } from '@/lib/types';
import { createResource, deleteResource, setResourceStatus } from '../actions';

const STATUS = [
  { value: 'available', label: 'Available' },
  { value: 'in_use', label: 'In use' },
  { value: 'maintenance', label: 'Maintenance' },
];

export default async function ResourcesPage() {
  const [me, resources] = await Promise.all([getMe(), api<Resource[]>('/resources')]);
  return (
    <>
      <h1>Resources</h1>
      <section className="panel">
        <h2>Add a resource</h2>
        <ActionForm action={createResource} submit="Add resource">
          <div className="grid">
            <label>Name<input name="name" required minLength={2} /></label>
            <label>Type
              <select name="type" defaultValue="other">
                <option value="vehicle">Vehicle</option><option value="equipment">Equipment</option>
                <option value="staff">Staff</option><option value="room">Room</option><option value="other">Other</option>
              </select>
            </label>
            <label>Quantity<input name="quantity" type="number" min={0} defaultValue={1} /></label>
            <label>Unit<input name="unit" placeholder="seats, units, hours" /></label>
            <label>Location<input name="location" /></label>
            <label>Cost per day<input name="costPerDay" type="number" min={0} step="0.01" defaultValue={0} /></label>
          </div>
          <label>Notes<input name="notes" /></label>
        </ActionForm>
      </section>

      <section className="panel scroll">
        {resources.length === 0 ? <p className="empty">No resources yet. Add your first vehicle, room or team member above.</p> : (
          <table>
            <thead><tr><th>Name</th><th>Type</th><th className="num">Qty</th><th>Location</th><th className="num">Cost/day</th><th>Status</th><th></th></tr></thead>
            <tbody>{resources.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td><td>{r.type}</td><td className="num">{r.quantity}{r.unit ? ` ${r.unit}` : ''}</td>
                <td>{r.location ?? '-'}</td><td className="num">{money(r.costPerDay)}</td>
                <td><StatusSelect action={setResourceStatus.bind(null, r.id)} name="status" value={r.status} options={STATUS} /></td>
                <td>{me.role === 'admin' && <DeleteButton action={deleteResource.bind(null, r.id)} what={r.name} />}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </>
  );
}
