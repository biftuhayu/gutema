import { ActionForm } from '@/components/ActionForm';
import { createUser } from '../../actions';

export default function CreateUserPage() {
  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">TEAM ACCESS</p>
          <h1>Create account</h1>
          <p className="page-subtitle">Create an account for an administrator or operator.</p>
        </div>
      </header>
      <section className="panel">
        <ActionForm action={createUser} submit="Create account">
          <div className="grid">
            <label>Name<input name="name" required minLength={2} /></label>
            <label>Email<input name="email" type="email" required /></label>
            <label>Temporary password<input name="password" type="password" minLength={8} required autoComplete="new-password" /></label>
            <label>Role
              <select name="role" defaultValue="operator"><option value="operator">Operator</option><option value="admin">Admin</option></select>
            </label>
          </div>
        </ActionForm>
      </section>
    </>
  );
}
