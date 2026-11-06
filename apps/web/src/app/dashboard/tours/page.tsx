import { ActionForm } from '@/components/ActionForm';
import { DeleteButton, StatusSelect } from '@/components/Buttons';
import { api, getMe, money } from '@/lib/api';
import type { Resource, Tour } from '@/lib/types';
import { createTour, deleteTour, setTourStatus } from '../actions';

const STATUS = ['planned', 'ongoing', 'completed', 'cancelled'].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }));

export default async function ToursPage() {
  const [me, tours, resources] = await Promise.all([getMe(), api<Tour[]>('/tours'), api<Resource[]>('/resources')]);
  const profits = await Promise.all(tours.map((t) => api<{ profit: number }>(`/tours/${t.id}/money`).then((m) => m.profit)));

  return (
    <>
      <h1>Tours</h1>
      <section className="panel">
        <h2>Plan a tour</h2>
        <ActionForm action={createTour} submit="Create tour">
          <div className="grid">
            <label>Name<input name="name" required minLength={2} /></label>
            <label>Destination<input name="destination" required minLength={2} /></label>
            <label>Start date<input name="startDate" type="date" required /></label>
            <label>End date<input name="endDate" type="date" required /></label>
            <label>Price per person<input name="price" type="number" min={0} step="0.01" defaultValue={0} /></label>
            <label>Capacity<input name="capacity" type="number" min={0} defaultValue={0} /></label>
          </div>
          <label>Description<input name="description" /></label>
          {resources.length > 0 && (
            <fieldset className="check" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="meta">Resources for this tour</legend>
              {resources.map((r) => (
                <label key={r.id}><input type="checkbox" name="resourceIds" value={r.id} />{r.name}</label>
              ))}
            </fieldset>
          )}
        </ActionForm>
      </section>

      <section className="panel scroll">
        {tours.length === 0 ? <p className="empty">No tours yet. Plan your first one above.</p> : (
          <table>
            <thead><tr><th>Tour</th><th>Destination</th><th>Dates</th><th className="num">Price</th><th className="num">Seats</th><th>Resources</th><th className="num">Profit</th><th>Status</th><th></th></tr></thead>
            <tbody>{tours.map((t, i) => (
              <tr key={t.id}>
                <td>{t.name}</td><td>{t.destination}</td><td>{t.startDate} to {t.endDate}</td>
                <td className="num">{money(t.price)}</td><td className="num">{t.capacity}</td>
                <td className="wrap">{t.resources.map((r) => r.name).join(', ') || '-'}</td>
                <td className={`num ${profits[i] >= 0 ? 'good' : 'bad'}`}>{money(profits[i])}</td>
                <td><StatusSelect action={setTourStatus.bind(null, t.id)} name="status" value={t.status} options={STATUS} /></td>
                <td>{me.role === 'admin' && <DeleteButton action={deleteTour.bind(null, t.id)} what={t.name} />}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </>
  );
}
