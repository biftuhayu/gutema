'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { api } from '@/lib/api';
import type { FormState } from '@/lib/types';

const str = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? '').trim();
  return v === '' ? undefined : v;
};
const num = (f: FormData, k: string) => {
  const v = str(f, k);
  return v === undefined ? undefined : Number(v);
};

async function run(path: string, method: string, body: unknown | undefined, revalidate: string): Promise<FormState> {
  try {
    await api(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath(revalidate);
  return { ok: true };
}

// ---- resources ----
export async function createResource(_: FormState, f: FormData) {
  return run('/resources', 'POST', {
    name: str(f, 'name'), type: str(f, 'type'), quantity: num(f, 'quantity'), unit: str(f, 'unit'),
    location: str(f, 'location'), costPerDay: num(f, 'costPerDay'), notes: str(f, 'notes'),
  }, '/dashboard/resources');
}
export async function setResourceStatus(id: number, f: FormData) {
  await run(`/resources/${id}`, 'PATCH', { status: str(f, 'status') }, '/dashboard/resources');
}
export async function deleteResource(id: number) {
  await run(`/resources/${id}`, 'DELETE', undefined, '/dashboard/resources');
}

// ---- finance ----
export async function createTransaction(_: FormState, f: FormData) {
  return run('/finance/transactions', 'POST', {
    type: str(f, 'type'), category: str(f, 'category'), amount: num(f, 'amount'),
    date: str(f, 'date'), description: str(f, 'description'), tourId: num(f, 'tourId'),
  }, '/dashboard/finance');
}
export async function createExpense(_: FormState, f: FormData) {
  return run('/finance/transactions', 'POST', {
    type: 'expense', category: str(f, 'category'), amount: num(f, 'amount'),
    date: str(f, 'date'), description: str(f, 'description'), tourId: num(f, 'tourId'),
  }, '/dashboard/finance');
}
export async function createSavingsGoal(_: FormState, f: FormData) {
  return run('/finance/savings', 'POST', {
    name: str(f, 'name'), targetAmount: num(f, 'targetAmount'),
    bankName: str(f, 'bankName'), accountNumber: str(f, 'accountNumber'),
    accountStatus: str(f, 'accountStatus'),
    targetDate: str(f, 'targetDate'), description: str(f, 'description'),
  }, '/dashboard/finance');
}
export async function createOtherSaving(_: FormState, f: FormData) {
  return run('/finance/savings/other', 'POST', {
    name: str(f, 'name'), amount: num(f, 'amount'), description: str(f, 'description'),
  }, '/dashboard/finance');
}
export async function updateOtherSaving(id: number, _: FormState, f: FormData) {
  return run(`/finance/savings/other/${id}`, 'PATCH', {
    name: str(f, 'name'),
    amount: num(f, 'amount'),
    description: String(f.get('description') ?? '').trim(),
  }, '/dashboard/finance');
}
export async function addSavingsContribution(id: number, _: FormState, f: FormData) {
  return run(`/finance/savings/${id}/contributions`, 'POST', {
    amount: num(f, 'amount'),
  }, '/dashboard/finance');
}
export async function updateSavingsAccount(id: number, _: FormState, f: FormData) {
  return run(`/finance/savings/${id}`, 'PATCH', {
    bankName: String(f.get('bankName') ?? '').trim(),
    accountNumber: String(f.get('accountNumber') ?? '').trim(),
    accountStatus: str(f, 'accountStatus'),
  }, '/dashboard/finance');
}
export async function updateSavingsGoal(id: number, _: FormState, f: FormData) {
  const result = await run(`/finance/savings/goals/${id}`, 'PATCH', {
    name: str(f, 'name'),
    targetAmount: num(f, 'targetAmount'),
    currentAmount: num(f, 'currentAmount'),
    targetDate: String(f.get('targetDate') ?? '').trim() || null,
    description: String(f.get('description') ?? '').trim() || null,
  }, '/dashboard/finance');
  if (result?.ok) redirect('/dashboard/finance#saving');
  return result;
}
export async function deleteSavingsGoal(id: number) {
  const result = await run(`/finance/savings/${id}`, 'DELETE', undefined, '/dashboard/finance');
  if (result?.error) throw new Error(result.error);
}
export async function deleteOtherSaving(id: number) {
  const result = await run(`/finance/savings/other/${id}`, 'DELETE', undefined, '/dashboard/finance');
  if (result?.error) throw new Error(result.error);
}
export async function updateTransaction(id: number, _: FormState, f: FormData) {
  return run(`/finance/transactions/${id}`, 'PATCH', {
    category: str(f, 'category'), amount: num(f, 'amount'), date: str(f, 'date'),
    description: str(f, 'description'), tourId: num(f, 'tourId'),
  }, '/dashboard/finance');
}
export async function deleteTransaction(id: number) {
  await run(`/finance/transactions/${id}`, 'DELETE', undefined, '/dashboard/finance');
}

// ---- tours ----
export async function createTour(_: FormState, f: FormData) {
  const resourceIds = f.getAll('resourceIds').map(Number);
  return run('/tours', 'POST', {
    name: str(f, 'name'), destination: str(f, 'destination'), startDate: str(f, 'startDate'),
    endDate: str(f, 'endDate'), price: num(f, 'price'), capacity: num(f, 'capacity'),
    description: str(f, 'description'), resourceIds,
  }, '/dashboard/tours');
}
export async function setTourStatus(id: number, f: FormData) {
  await run(`/tours/${id}`, 'PATCH', { status: str(f, 'status') }, '/dashboard/tours');
}
export async function deleteTour(id: number) {
  await run(`/tours/${id}`, 'DELETE', undefined, '/dashboard/tours');
}

// ---- blog posts ----
export async function createPost(_: FormState, f: FormData) {
  return run('/posts', 'POST', {
    title: str(f, 'title'), excerpt: str(f, 'excerpt'), content: str(f, 'content'),
    published: f.get('published') === 'on',
  }, '/dashboard/blog/posts');
}
export async function togglePost(id: number, published: boolean) {
  await run(`/posts/${id}`, 'PATCH', { published: !published }, '/dashboard/blog/posts');
  revalidatePath('/');
}
export async function deletePost(id: number) {
  await run(`/posts/${id}`, 'DELETE', undefined, '/dashboard/blog/posts');
  revalidatePath('/dashboard/blog/view');
  revalidatePath('/');
}
export async function updateBlogSettings(_: FormState, f: FormData) {
  const result = await run('/posts/settings', 'PATCH', {
    title: str(f, 'title'), description: str(f, 'description') ?? '',
  }, '/dashboard/blog/settings');
  if (result?.ok) revalidatePath('/dashboard/blog/view');
  return result;
}
export async function updateSocialMediaSettings(_: FormState, f: FormData) {
  const fields = [
    'telegramUrl', 'whatsappUrl', 'linkedinUrl', 'facebookUrl', 'instagramUrl',
    'wechatUrl', 'youtubeUrl', 'tiktokUrl', 'xUrl',
  ] as const;
  const socialLinks = Object.fromEntries(fields.map((field) => {
    const value = String(f.get(field) ?? '').trim();
    return [field, value || null];
  }));
  let customSocialLinks: { name: string; url: string }[];
  try {
    const rawCustomLinks = String(f.get('customSocialLinks') ?? '[]');
    const parsed: unknown = JSON.parse(rawCustomLinks);
    if (!Array.isArray(parsed)) return { error: 'Custom social links must be a list.' };
    const normalizedLinks = parsed.map((link): { name: string; url: string } => {
      if (!link || typeof link !== 'object' || !('name' in link) || !('url' in link)
        || typeof link.name !== 'string' || typeof link.url !== 'string') {
        throw new Error('Each custom social link needs a name and URL.');
      }
      return { name: link.name.trim(), url: link.url.trim() };
    });
    customSocialLinks = normalizedLinks.filter(({ name, url }) => name !== '' || url !== '');
    if (customSocialLinks.some(({ name, url }) => name === '' || url === '')) {
      return { error: 'For each custom link, enter both a platform name and URL, or leave both blank.' };
    }
  } catch (cause) {
    return { error: cause instanceof Error ? cause.message : 'Custom social links are invalid.' };
  }
  const result = await run('/posts/social-settings', 'PATCH', {
    ...socialLinks,
    customSocialLinks,
  }, '/dashboard/blog/settings/social-media');
  if (result?.ok) {
    revalidatePath('/dashboard', 'layout');
  }
  return result;
}
// ---- users (admin) ----
export async function createUser(_: FormState, f: FormData) {
  return run('/users', 'POST', {
    name: str(f, 'name'), email: str(f, 'email'), password: str(f, 'password'), role: str(f, 'role'),
  }, '/dashboard/users');
}
export async function updateUser(id: number, _: FormState, f: FormData) {
  const result = await run(`/users/${id}`, 'PATCH', {
    name: str(f, 'name'), email: str(f, 'email'), password: str(f, 'password'), role: str(f, 'role'),
  }, '/dashboard/users/manage');
  if (!result?.ok) return result;
  revalidatePath('/dashboard/users/manage');
  revalidatePath('/dashboard/users');
  redirect('/dashboard/users/manage');
}
export async function toggleUser(id: number, active: boolean) {
  await run(`/users/${id}`, 'PATCH', { active: !active }, '/dashboard/users');
}
export async function deleteUser(id: number) {
  await run(`/users/${id}`, 'DELETE', undefined, '/dashboard/users');
}

export async function updateProfile(_: FormState, f: FormData) {
  const result = await run('/auth/me', 'PATCH', {
    name: str(f, 'name'), email: str(f, 'email'), password: str(f, 'password'),
  }, '/dashboard/profile');
  if (result?.ok) {
    revalidatePath('/dashboard');
    revalidatePath('/dashboard/profile');
  }
  return result;
}
