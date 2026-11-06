import { ActionForm } from '@/components/ActionForm';
import { DeleteButton } from '@/components/Buttons';
import { api, getMe, money } from '@/lib/api';
import type { Summary, Tour, Transaction } from '@/lib/types';
import { createTransaction, deleteTransaction } from '../actions';

export default async function FinancePage() {
  const [me, summary, txs, tours] = await Promise.all([
    getMe(), api<Summary>('/finance/summary'), api<Transaction[]>('/finance/transactions'), api<Tour[]>('/tours'),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <>
      <h1>Finance</h1>
      <div className="stats">
        <div className="stat"><b className="good">{money(summary.income)}</b><span>Income</span></div>
        <div className="stat"><b className="bad">{money(summary.expense)}</b><span>Expenses</span></div>
        <div className="stat"><b>{money(summary.balance)}</b><span>Balance</span></div>
      </div>

      <section className="panel">
        <h2>Record a transaction</h2>
        <ActionForm action={createTransaction} submit="Save transaction">
          <div className="grid">
            <label>Type
              <select name="type" defaultValue="income"><option value="income">Income</option><option value="expense">Expense</option></select>
            </label>
            <label>Category<input name="category" required placeholder="Tour fees, fuel, salaries" /></label>
            <label>Amount<input name="amount" type="number" step="0.01" min="0.01" required /></label>
            <label>Date<input name="date" type="date" defaultValue={today} required /></label>
            <label>Tour (optional)
              <select name="tourId" defaultValue="">
                <option value="">Not linked to a tour</option>
                {tours.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </label>
          </div>
          <label>Description<input name="description" /></label>
        </ActionForm>
      </section>

      <section className="panel scroll">
        {txs.length === 0 ? <p className="empty">No transactions yet. Record your first one above.</p> : (
          <table>
            <thead><tr><th>Date</th><th>Category</th><th>Tour</th><th>Note</th><th className="num">Amount</th><th>By</th><th></th></tr></thead>
            <tbody>{txs.map((t) => (
              <tr key={t.id}>
                <td>{t.date}</td><td>{t.category}</td><td>{t.tour?.name ?? '-'}</td><td className="wrap">{t.description ?? ''}</td>
                <td className={`num ${t.type === 'income' ? 'good' : 'bad'}`}>{t.type === 'income' ? '+' : '-'}{money(t.amount)}</td>
                <td>{t.createdBy}</td>
                <td>{me.role === 'admin' && <DeleteButton action={deleteTransaction.bind(null, t.id)} what="this transaction" />}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </>
  );
}
