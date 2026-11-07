import { SignInForm } from '@/components/SignInForm';

export default function LoginPage() {
  return (
    <main className="login">
      <h1>Sign in</h1>
      <p className="meta">For admins and operators.</p>
      <SignInForm />
    </main>
  );
}
