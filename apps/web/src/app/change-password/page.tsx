import { redirect } from 'next/navigation';
import { getToken } from '@/lib/api';

export default async function ChangePasswordPage() {
  if (!(await getToken())) redirect('/');
  redirect('/?passwordChange=required');
}
