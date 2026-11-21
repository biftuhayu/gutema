import { ActionForm } from '@/components/ActionForm';
import { CurrencyInput } from '@/components/CurrencyInput';
import { DeleteButton, StatusSelect } from '@/components/Buttons';
import { NavigationIcon } from '@/components/NavigationIcon';
import { api, getMe, money } from '@/lib/api';
import type { Resource, Role } from '@/lib/types';
import { createResource, deleteResource, setResourceStatus } from '../actions';

const STATUS = [
  { value: 'available', label: 'Available' },
  { value: 'in_use', label: 'In use' },
  { value: 'maintenance', label: 'Maintenance' },
];

const LOCATIONS = ['Home', 'Gutema', 'Asanti', 'Biftu', 'Hayu', 'disposal'];

function ResourceTable({ resources, role }: { resources: Resource[]; role: Role }) {
  if (resources.length === 0) return <p className="empty">No resources in this section yet.</p>;

  return (
    <table>
      <thead><tr><th>Name</th><th>Type</th><th className="num">Qty</th><th>Location</th><th className="num">Cost/day</th><th>Status</th><th></th></tr></thead>
      <tbody>{resources.map((resource) => (
        <tr key={resource.id}>
          <td>{resource.name}</td><td>{resource.type}</td><td className="num">{resource.quantity}{resource.unit ? ` ${resource.unit}` : ''}</td>
          <td>{resource.location ?? '-'}</td><td className="num">{money(resource.costPerDay)}</td>
          <td><StatusSelect action={setResourceStatus.bind(null, resource.id)} name="status" value={resource.status} options={STATUS} /></td>
          <td>{role === 'admin' && <DeleteButton action={deleteResource.bind(null, resource.id)} what={resource.name} />}</td>
        </tr>
      ))}</tbody>
    </table>
  );
}

export default async function ResourcesPage() {
  const [me, resources] = await Promise.all([getMe(), api<Resource[]>('/resources')]);
  const resourcesByLocation = (location: string) => resources.filter(
    (resource) => resource.location?.trim().toLowerCase() === location.toLowerCase(),
  );

  return (
    <div className="finance-layout">
      <nav className="finance-sidenav" aria-label="Management sections">
        <p className="finance-sidenav-title">Management</p>
        <a href="#resource-overview"><NavigationIcon name="overview" />Overview</a>
        {LOCATIONS.map((location) => (
          <a key={location} href={`#resource-${location.toLowerCase()}`}><NavigationIcon name="resources" />{location}</a>
        ))}
      </nav>
      <div className="finance-page">
        <h1>Management</h1>
        <section className="panel" id="resource-overview">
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
              <label>Cost per day<CurrencyInput name="costPerDay" type="number" min={0} step="0.01" defaultValue={0} /></label>
            </div>
            <label>Notes<input name="notes" /></label>
          </ActionForm>
          <h2>Overview</h2>
          <div className="scroll">
            {resources.length === 0 ? <p className="empty">No resources yet. Add your first vehicle, room or team member above.</p> : (
              <ResourceTable resources={resources} role={me.role} />
            )}
          </div>
        </section>
        {LOCATIONS.map((location) => (
          <section className="panel scroll" id={`resource-${location.toLowerCase()}`} key={location}>
            <h2>{location}</h2>
            <ResourceTable resources={resourcesByLocation(location)} role={me.role} />
          </section>
        ))}
      </div>
    </div>
  );
}
