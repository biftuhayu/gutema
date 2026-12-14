'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { API_URL, getToken } from '@/lib/api';
import type { FormState } from '@app/types';

export async function changePassword(_: FormState, formData: FormData) {
  const newPassword = String(formData.get('newPassword') ?? '');
  const confirmPassword = String(formData.get('confirmPassword') ?? '');
  if (newPassword !== confirmPassword) return { error: 'New password and confirmation do not match.' };

  const token = await getToken();
  if (!token) return { error: 'Please sign in again to change your password.' };
  const response = await fetch(`${API_URL}/auth/me/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ newPassword, confirmPassword }),
    cache: 'no-store',
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    return { error: message ?? `Password change failed (${response.status}).` };
  }
  revalidatePath('/dashboard', 'layout');
  redirect('/dashboard');
}
