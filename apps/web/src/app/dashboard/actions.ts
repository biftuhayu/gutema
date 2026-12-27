'use server';

import { revalidatePath } from 'next/cache';
import { API_URL, api, getToken } from '@/lib/api';
import type { DnsAddressCategory, FormState, VisitedPlaceCoordinate } from '@app/types';
import { verifyCurrentPassword } from '@/lib/password';

const str = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? '').trim();
  return v === '' ? undefined : v;
};
const strList = (f: FormData, k: string) => f.getAll(k)
  .filter((value): value is string => typeof value === 'string')
  .map((value) => value.trim())
  .filter(Boolean);
const visitedPlaceCoordinates = (f: FormData) => {
  const latitudes = f.getAll('coordinateLatitudes');
  const longitudes = f.getAll('coordinateLongitudes');
  const names = f.getAll('coordinateNames');
  const coordinateTransportMethods = (index: number) => (
    strList(f, `coordinateTransportMethods_${index}`)
  );
  const coordinateTransportMethodCounts = (
    index: number,
    methods: string[],
  ) => Object.fromEntries(
    methods.map((method) => {
      const value = f.get(`coordinateTransportMethodCount_${index}_${method}`);
      return [method, value === null ? 1 : Number(value)];
    }),
  );
  return Array.from({ length: Math.max(latitudes.length, longitudes.length) }, (_, index) => {
    const latitude = latitudes[index];
    const longitude = longitudes[index];
    const name = names[index];
    const transportMethods = coordinateTransportMethods(index);
    return {
      latitude: typeof latitude === 'string' && latitude.trim() ? Number(latitude) : null,
      longitude: typeof longitude === 'string' && longitude.trim() ? Number(longitude) : null,
      name: typeof name === 'string' && name.trim() ? name.trim() : null,
      stayedOvernight: f.get(`coordinateStayedOvernight_${index}`) === 'on',
      ...(transportMethods.length > 0
        ? { transportMethods, transportMethodCounts: coordinateTransportMethodCounts(index, transportMethods) }
        : {}),
    };
  }).filter(({ latitude, longitude }) => latitude !== null || longitude !== null);
};
const hasTransportOnCoordinateWithoutGps = (f: FormData) => {
  const latitudes = f.getAll('coordinateLatitudes');
  const longitudes = f.getAll('coordinateLongitudes');
  return Array.from({ length: Math.max(latitudes.length, longitudes.length) }, (_, index) => {
    const latitude = latitudes[index];
    const longitude = longitudes[index];
    return strList(f, `coordinateTransportMethods_${index}`).length > 0
      && (
        typeof latitude !== 'string'
        || !latitude.trim()
        || typeof longitude !== 'string'
        || !longitude.trim()
      );
  }).some(Boolean);
};
const hasNamedCoordinateWithoutGps = (f: FormData) => {
  const latitudes = f.getAll('coordinateLatitudes');
  const longitudes = f.getAll('coordinateLongitudes');
  return f.getAll('coordinateNames').some((name, index) => {
    if (typeof name !== 'string' || !name.trim()) return false;
    const latitude = latitudes[index];
    const longitude = longitudes[index];
    return typeof latitude !== 'string'
      || !latitude.trim()
      || typeof longitude !== 'string'
      || !longitude.trim();
  });
};
const visitedPlaceStayedOvernight = (f: FormData) => {
  const rowCount = Math.max(
    f.getAll('coordinateLatitudes').length,
    f.getAll('coordinateLongitudes').length,
  );
  return Array.from(
    { length: rowCount },
    (_, index) => f.get(`coordinateStayedOvernight_${index}`) === 'on',
  ).some(Boolean);
};
const transportMethodCounts = (f: FormData, methods: string[]) => Object.fromEntries(
  methods.map((method) => {
    const value = f.get(`transportMethodCount_${method}`);
    return [method, value === null ? 1 : Number(value)];
  }),
);
const legacyVisitTransport = (f: FormData) => {
  if (f.get('hasLegacyTransport') !== 'true') return {};
  const methods = strList(f, 'transportMethods');
  return {
    transportMethods: methods,
    transportMethodCounts: transportMethodCounts(f, methods),
  };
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

async function runMultipart(
  path: string,
  method: string,
  body: FormData,
  revalidate: string,
): Promise<FormState> {
  let response: Response;
  try {
    const token = await getToken();
    response = await fetch(`${API_URL}${path}`, {
      method,
      body,
      cache: 'no-store',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Upload failed.' };
  }

  if (!response.ok) {
    const result = await response.json().catch(() => null);
    const message = Array.isArray(result?.message)
      ? result.message.join(', ')
      : result?.message;
    return { error: message ?? `Request failed (${response.status})` };
  }

  await response.arrayBuffer();
  revalidatePath(revalidate);
  return { ok: true };
}

async function deleteWithPassword(
  path: string,
  formData: FormData,
  revalidate: string,
): Promise<FormState> {
  const passwordError = await verifyCurrentPassword(formData, 'password');
  if (passwordError) return passwordError;
  return run(path, 'DELETE', undefined, revalidate);
}

// ---- resources ----
export async function createResource(_: FormState, f: FormData) {
  return run('/resources', 'POST', {
    name: str(f, 'name'), type: str(f, 'type'), quantity: num(f, 'quantity'), unit: str(f, 'unit'),
    location: str(f, 'location'), costPerDay: num(f, 'costPerDay'), purchaseAmount: num(f, 'purchaseAmount'),
    notes: str(f, 'notes'),
  }, '/dashboard/resources');
}
export async function createResourceAtLocation(location: string, _: FormState, f: FormData) {
  return run('/resources', 'POST', {
    name: str(f, 'goods'), quantity: num(f, 'quantity'), unit: str(f, 'unit'),
    color: str(f, 'color'), date: str(f, 'date'),
    purchaseAmount: num(f, 'purchaseAmount'), notes: str(f, 'remark'), location,
  }, '/dashboard/resources');
}
export async function createResourceAtHome(_: FormState, f: FormData) {
  return run('/resources', 'POST', {
    name: str(f, 'goods'), quantity: num(f, 'quantity'), unit: str(f, 'unit'),
    color: str(f, 'color'), date: str(f, 'date'),
    purchaseAmount: num(f, 'purchaseAmount'), notes: str(f, 'remark'),
    location: str(f, 'location'),
  }, '/dashboard/resources');
}
export async function updateResourceItem(id: number, _: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  return run(`/resources/${id}`, 'PATCH', {
    name: str(f, 'goods'),
    quantity: num(f, 'quantity'),
    unit: String(f.get('unit') ?? '').trim() || null,
    purchaseAmount: num(f, 'purchaseAmount'),
    color: String(f.get('color') ?? '').trim() || null,
    date: String(f.get('date') ?? '').trim() || null,
    notes: String(f.get('remark') ?? '').trim() || null,
    location: String(f.get('location') ?? '').trim() || null,
  }, '/dashboard/resources');
}
export async function moveResource(id: number, _: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  return run(`/resources/${id}`, 'PATCH', {
    location: str(f, 'location'),
  }, '/dashboard/resources');
}
export async function addResourceLocation(_: FormState, f: FormData) {
  const result = await run('/resource-locations', 'POST', {
    name: str(f, 'name'),
    ownerId: num(f, 'ownerId') ?? null,
  }, '/dashboard/settings');
  if (result?.ok) revalidatePath('/dashboard/resources');
  return result;
}
export async function renameResourceLocation(currentName: string, _: FormState, f: FormData) {
  const result = await run('/resource-locations', 'PATCH', {
    currentName,
    name: str(f, 'name'),
    ownerId: String(f.get('ownerId') ?? '').trim() === '' ? null : num(f, 'ownerId'),
  }, '/dashboard/settings');
  if (result?.ok) revalidatePath('/dashboard/resources');
  return result;
}
export async function deleteResourceLocation(name: string, _: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f, 'password');
  if (passwordError) return passwordError;
  const result = await run('/resource-locations', 'DELETE', { name }, '/dashboard/settings');
  if (result?.ok) revalidatePath('/dashboard/resources');
  return result;
}
export async function moveResourceLocation(name: string, direction: 'up' | 'down', f: FormData): Promise<void> {
  const result = await run('/resource-locations/move', 'PATCH', { name, direction }, '/dashboard/settings');
  if (result?.ok) revalidatePath('/dashboard/resources');
}
export async function setResourceStatus(id: number, _: FormState, f: FormData) {
  const status = str(f, 'status')?.toLowerCase().replace(/\s+/g, '_');
  return run(`/resources/${id}`, 'PATCH', { status }, '/dashboard/resources');
}
export async function setResourceDisposal(id: number, _: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  return run(`/resources/${id}/disposal`, 'PATCH', {
    dispose: str(f, 'dispose') === 'true',
  }, '/dashboard/resources');
}
export async function deleteResource(id: number, _: FormState, formData: FormData) {
  return deleteWithPassword(`/resources/${id}`, formData, '/dashboard/resources');
}

// ---- finance ----
export async function createTransaction(_: FormState, f: FormData) {
  return run('/finance/transactions', 'POST', {
    type: str(f, 'type'), category: str(f, 'category'), amount: num(f, 'amount'),
    date: str(f, 'date'), description: str(f, 'description'), tourId: num(f, 'tourId'),
  }, '/dashboard/finance');
}
export async function createDebt(_: FormState, f: FormData) {
  return run('/finance/debts', 'POST', {
    direction: str(f, 'direction'),
    source: str(f, 'source'),
    title: str(f, 'title'),
    counterparty: str(f, 'counterparty'),
    principalAmount: num(f, 'principalAmount'),
    annualInterestRate: num(f, 'annualInterestRate'),
    startDate: str(f, 'startDate'),
    dueDate: str(f, 'dueDate') ?? null,
    description: str(f, 'description') ?? null,
  }, '/dashboard/finance');
}
export async function createMissedContributionDebts(_: FormState, f: FormData) {
  return run('/finance/debts/missed-contributions', 'POST', {
    edirNameId: num(f, 'edirNameId'),
    months: f.getAll('months').map((month) => String(month).trim()),
  }, '/dashboard/finance');
}
export async function updateDebt(id: number, _: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  return run(`/finance/debts/${id}`, 'PATCH', {
    source: str(f, 'source'),
    title: str(f, 'title'),
    counterparty: str(f, 'counterparty'),
    annualInterestRate: num(f, 'annualInterestRate') ?? null,
    startDate: str(f, 'startDate'),
    dueDate: str(f, 'dueDate') ?? null,
    description: str(f, 'description') ?? null,
  }, '/dashboard/finance');
}
export async function recordDebtPayment(id: number, _: FormState, f: FormData) {
  return run(`/finance/debts/${id}/payments`, 'POST', {
    amount: num(f, 'amount'),
    date: str(f, 'date'),
    note: str(f, 'note') ?? null,
  }, '/dashboard/finance');
}
export async function deleteDebt(id: number, _: FormState, formData: FormData) {
  return deleteWithPassword(`/finance/debts/${id}`, formData, '/dashboard/finance');
}
export async function createInvestment(_: FormState, f: FormData) {
  return run('/finance/investments', 'POST', {
    title: str(f, 'title'),
    type: str(f, 'type'),
    provider: String(f.get('provider') ?? '').trim() || null,
    investedAmount: num(f, 'investedAmount'),
    currentValue: num(f, 'currentValue'),
    startDate: str(f, 'startDate'),
    targetDate: String(f.get('targetDate') ?? '').trim() || null,
    status: str(f, 'status') ?? 'active',
    description: String(f.get('description') ?? '').trim() || null,
  }, '/dashboard/finance');
}
export async function updateInvestment(id: number, _: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  return run(`/finance/investments/${id}`, 'PATCH', {
    title: str(f, 'title'),
    type: str(f, 'type'),
    provider: String(f.get('provider') ?? '').trim() || null,
    investedAmount: num(f, 'investedAmount'),
    currentValue: num(f, 'currentValue'),
    startDate: str(f, 'startDate'),
    targetDate: String(f.get('targetDate') ?? '').trim() || null,
    status: str(f, 'status'),
    description: String(f.get('description') ?? '').trim() || null,
  }, '/dashboard/finance');
}
export async function deleteInvestment(
  id: number,
  _: FormState,
  formData: FormData,
) {
  return deleteWithPassword(
    `/finance/investments/${id}`,
    formData,
    '/dashboard/finance',
  );
}
export async function createBusinessInitiative(_: FormState, f: FormData) {
  return run('/finance/business-initiatives', 'POST', {
    title: str(f, 'title'),
    sector: str(f, 'sector'),
    location: String(f.get('location') ?? '').trim() || null,
    capitalInvested: num(f, 'capitalInvested'),
    revenueToDate: num(f, 'revenueToDate'),
    operatingCosts: num(f, 'operatingCosts'),
    startDate: str(f, 'startDate'),
    status: str(f, 'status') ?? 'planned',
    description: String(f.get('description') ?? '').trim() || null,
  }, '/dashboard/finance');
}
export async function updateBusinessInitiative(
  id: number,
  _: FormState,
  f: FormData,
) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  return run(`/finance/business-initiatives/${id}`, 'PATCH', {
    title: str(f, 'title'),
    sector: str(f, 'sector'),
    location: String(f.get('location') ?? '').trim() || null,
    capitalInvested: num(f, 'capitalInvested'),
    revenueToDate: num(f, 'revenueToDate'),
    operatingCosts: num(f, 'operatingCosts'),
    startDate: str(f, 'startDate'),
    status: str(f, 'status'),
    description: String(f.get('description') ?? '').trim() || null,
  }, '/dashboard/finance');
}
export async function deleteBusinessInitiative(
  id: number,
  _: FormState,
  formData: FormData,
) {
  return deleteWithPassword(
    `/finance/business-initiatives/${id}`,
    formData,
    '/dashboard/finance',
  );
}
export async function createExpense(_: FormState, f: FormData) {
  return run('/finance/transactions', 'POST', {
    type: 'expense', category: str(f, 'category'), amount: num(f, 'amount'),
    date: str(f, 'date'), todayAt: str(f, 'todayAt'), description: str(f, 'description'), tourId: num(f, 'tourId'),
  }, '/dashboard/finance');
}
export async function createSavingsGoal(_: FormState, f: FormData) {
  const body = new FormData();
  for (const key of ['name', 'bankName', 'accountNumber', 'accountStatus', 'logoFit', 'logoScale']) {
    body.append(key, String(f.get(key) ?? '').trim());
  }
  const logo = f.get('logo');
  if (logo instanceof File && logo.size > 0) body.append('logo', logo, logo.name);
  return runMultipart('/finance/savings', 'POST', body, '/dashboard/finance');
}
export async function createOtherSaving(_: FormState, f: FormData) {
  return run('/finance/savings/other', 'POST', {
    name: str(f, 'name'), amount: num(f, 'amount'), description: str(f, 'description'),
    specialContributionAmount: num(f, 'specialContributionAmount') ?? null,
    period: str(f, 'period'), datePrecision: str(f, 'datePrecision'),
  }, '/dashboard/finance');
}
export async function createEdirName(_: FormState, f: FormData) {
  const defaultContributionAmount = str(f, 'defaultContributionAmount');
  const defaultSpecialContributionAmount = str(
    f,
    'defaultSpecialContributionAmount',
  );
  const result = await run('/finance/savings/edir-names', 'POST', {
    name: str(f, 'name'),
    defaultContributionAmount:
      defaultContributionAmount === undefined
        ? null
        : Number(defaultContributionAmount),
    defaultSpecialContributionAmount:
      defaultSpecialContributionAmount === undefined
        ? null
        : Number(defaultSpecialContributionAmount),
    defaultOverduePenaltyRate:
      num(f, 'defaultOverduePenaltyRate') ?? null,
  }, '/dashboard/settings');
  if (result?.ok) revalidatePath('/dashboard/finance');
  return result;
}
export async function updateEdirName(id: number, _: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  const defaultContributionAmount = str(f, 'defaultContributionAmount');
  const defaultSpecialContributionAmount = str(
    f,
    'defaultSpecialContributionAmount',
  );
  const result = await run(`/finance/savings/edir-names/${id}`, 'PATCH', {
    name: str(f, 'name'),
    defaultContributionAmount:
      defaultContributionAmount === undefined
        ? null
        : Number(defaultContributionAmount),
    defaultSpecialContributionAmount:
      defaultSpecialContributionAmount === undefined
        ? null
        : Number(defaultSpecialContributionAmount),
    defaultOverduePenaltyRate:
      num(f, 'defaultOverduePenaltyRate') ?? null,
  }, '/dashboard/settings');
  if (result?.ok) revalidatePath('/dashboard/finance');
  return result;
}
export async function updateOtherSaving(id: number, _: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  return run(`/finance/savings/other/${id}`, 'PATCH', {
    name: str(f, 'name'),
    amount: num(f, 'amount'),
    specialContributionAmount: num(f, 'specialContributionAmount') ?? null,
    description: String(f.get('description') ?? '').trim(),
    period: str(f, 'period'),
    datePrecision: str(f, 'datePrecision'),
  }, '/dashboard/finance');
}
export async function addSavingsContribution(id: number, _: FormState, f: FormData) {
  return run(`/finance/savings/${id}/contributions`, 'POST', {
    amount: num(f, 'amount'),
    period: str(f, 'period'),
    datePrecision: str(f, 'datePrecision'),
  }, '/dashboard/finance');
}
export async function updateSavingsContributionMonth(
  id: number,
  month: string,
  _: FormState,
  f: FormData,
) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  return run(`/finance/savings/${id}/contributions/${month}`, 'PATCH', {
    amount: num(f, 'amount'),
  }, '/dashboard/finance');
}
export async function updateSavingsContributionYear(
  id: number,
  year: string,
  _: FormState,
  f: FormData,
) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  return run(`/finance/savings/${id}/contributions/year/${year}`, 'PATCH', {
    amount: num(f, 'amount'),
  }, '/dashboard/finance');
}
export async function updateSavingsAccount(id: number, _: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  const body = new FormData();
  for (const key of ['name', 'bankName', 'accountNumber', 'accountStatus', 'logoFit', 'logoScale']) {
    body.append(key, String(f.get(key) ?? '').trim());
  }
  const logo = f.get('logo');
  if (logo instanceof File && logo.size > 0) body.append('logo', logo, logo.name);
  return runMultipart(`/finance/savings/${id}`, 'PATCH', body, '/dashboard/finance');
}
export async function updateSavingsGoal(id: number, _: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  return updateSavingsGoalWithoutPassword(id, f);
}

async function updateSavingsGoalWithoutPassword(id: number, f: FormData) {
  const result = await run(`/finance/savings/goals/${id}`, 'PATCH', {
    name: str(f, 'name'),
    targetAmount: num(f, 'targetAmount'),
    currentAmount: num(f, 'currentAmount'),
    targetDate: String(f.get('targetDate') ?? '').trim() || null,
    description: String(f.get('description') ?? '').trim() || null,
  }, '/dashboard/finance');
  if (result?.ok) revalidatePath('/dashboard', 'layout');
  return result;
}

export async function createSavingsPlan(id: number, _: FormState, f: FormData) {
  return updateSavingsGoalWithoutPassword(id, f);
}
export async function resetSavingsGoal(id: number, _: FormState, formData: FormData) {
  const passwordError = await verifyCurrentPassword(formData, 'password');
  if (passwordError) return passwordError;
  return run(`/finance/savings/goals/${id}`, 'PATCH', { currentAmount: 0 }, '/dashboard/finance');
}
export async function deleteSavingsGoal(id: number, _: FormState, formData: FormData) {
  return deleteWithPassword(`/finance/savings/${id}`, formData, '/dashboard/finance');
}
export async function deleteOtherSaving(id: number, _: FormState, formData: FormData) {
  return deleteWithPassword(`/finance/savings/other/${id}`, formData, '/dashboard/finance');
}
export async function deleteEdirName(id: number, _: FormState, formData: FormData) {
  const passwordError = await verifyCurrentPassword(formData);
  if (passwordError) return passwordError;
  const result = await run(
    `/finance/savings/edir-names/${id}`,
    'DELETE',
    undefined,
    '/dashboard/settings',
  );
  if (result?.ok) revalidatePath('/dashboard/finance');
  return result;
}
export async function updateTransaction(id: number, _: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  const date = str(f, 'date');
  const result = await run(`/finance/transactions/${id}`, 'PATCH', {
    category: str(f, 'category'), amount: num(f, 'amount'), date,
    todayAt: str(f, 'todayAt'),
    description: String(f.get('description') ?? '').trim() || null,
    tourId: num(f, 'tourId'),
  }, '/dashboard/finance');
  if (result?.ok) {
    revalidatePath('/dashboard/finance', 'layout');
  }
  return result;
}
export async function deleteTransaction(id: number, _: FormState, formData: FormData) {
  return deleteWithPassword(`/finance/transactions/${id}`, formData, '/dashboard/finance');
}

// ---- tours ----
export async function createTour(_: FormState, f: FormData) {
  const resourceIds = f.getAll('resourceIds').map(Number);
  const departure = str(f, 'departure');
  const destination = str(f, 'destination');
  return run('/tours', 'POST', {
    name: destination, departure, destination, startDate: str(f, 'startDate'),
    endDate: str(f, 'endDate'), price: num(f, 'price'),
    description: str(f, 'description'), resourceIds,
  }, '/dashboard/tours');
}
export async function updateTour(id: number, _: FormState, f: FormData) {
  const departure = str(f, 'departure');
  const destination = str(f, 'destination');
  return run(`/tours/${id}`, 'PATCH', {
    name: destination, departure, destination, startDate: str(f, 'startDate'),
    endDate: str(f, 'endDate'), price: num(f, 'price'),
    profitOverride: num(f, 'profitOverride') ?? null,
    description: String(f.get('description') ?? '').trim() || null,
  }, '/dashboard/tours');
}
export async function setTourStatus(id: number, _: FormState, f: FormData) {
  return run(`/tours/${id}`, 'PATCH', { status: str(f, 'status') }, '/dashboard/tours');
}
export async function deleteTour(id: number, _: FormState, formData: FormData) {
  return deleteWithPassword(`/tours/${id}`, formData, '/dashboard/tours');
}

export async function createVisitedPlace(_: FormState, f: FormData) {
  if (hasTransportOnCoordinateWithoutGps(f)) {
    return { error: 'Add both GPS coordinates for each stop with transport methods.' };
  }
  if (hasNamedCoordinateWithoutGps(f)) {
    return { error: 'Enter both GPS coordinates for each named stop.' };
  }
  const coordinates = visitedPlaceCoordinates(f);
  return run('/visited-places', 'POST', {
    name: str(f, 'name'),
    location: str(f, 'location') ?? null,
    latitude: coordinates[0]?.latitude ?? null,
    longitude: coordinates[0]?.longitude ?? null,
    coordinates,
    stayedOvernight: visitedPlaceStayedOvernight(f),
    startDate: str(f, 'startDate') ?? null,
    endDate: str(f, 'endDate') ?? null,
    description: str(f, 'description') ?? null,
    connectedResidenceNames: strList(f, 'connectedResidenceNames'),
  }, '/dashboard/tours');
}
export async function updateVisitedPlace(id: number, _: FormState, f: FormData) {
  if (hasTransportOnCoordinateWithoutGps(f)) {
    return { error: 'Add both GPS coordinates for each stop with transport methods.' };
  }
  if (hasNamedCoordinateWithoutGps(f)) {
    return { error: 'Enter both GPS coordinates for each named stop.' };
  }
  const coordinates = visitedPlaceCoordinates(f);
  return run(`/visited-places/${id}`, 'PATCH', {
    name: str(f, 'name'),
    location: str(f, 'location') ?? null,
    latitude: coordinates[0]?.latitude ?? null,
    longitude: coordinates[0]?.longitude ?? null,
    coordinates,
    stayedOvernight: visitedPlaceStayedOvernight(f),
    ...legacyVisitTransport(f),
    startDate: str(f, 'startDate') ?? null,
    endDate: str(f, 'endDate') ?? null,
    description: str(f, 'description') ?? null,
    connectedResidenceNames: strList(f, 'connectedResidenceNames'),
  }, '/dashboard/tours');
}
export async function setVisitedPlaceCoordinateStay(
  id: number,
  coordinates: VisitedPlaceCoordinate[],
  coordinateIndex: number,
  stayedOvernight: boolean,
) {
  if (!Number.isInteger(coordinateIndex) || coordinateIndex < 0 || coordinateIndex >= coordinates.length) {
    return { error: 'Could not find that visited stop.' };
  }
  const updatedCoordinates = coordinates.map((coordinate, index) => (
    index === coordinateIndex ? { ...coordinate, stayedOvernight } : coordinate
  ));
  return run(`/visited-places/${id}`, 'PATCH', {
    coordinates: updatedCoordinates,
    stayedOvernight: updatedCoordinates.some((coordinate) => coordinate.stayedOvernight),
  }, '/dashboard/tours');
}
export async function moveVisitedPlaceCoordinate(
  id: number,
  coordinates: VisitedPlaceCoordinate[],
  coordinateIndex: number,
  direction: -1 | 1,
) {
  if (
    !Array.isArray(coordinates)
    || !Number.isInteger(coordinateIndex)
    || coordinateIndex < 0
    || coordinateIndex >= coordinates.length
    || (direction !== -1 && direction !== 1)
  ) {
    return { error: 'Could not move that visited stop.' };
  }
  const targetIndex = coordinateIndex + direction;
  if (targetIndex < 0 || targetIndex >= coordinates.length) {
    return { error: 'That visited stop is already at the end of the route.' };
  }
  const updatedCoordinates = [...coordinates];
  [updatedCoordinates[coordinateIndex], updatedCoordinates[targetIndex]] = [
    updatedCoordinates[targetIndex],
    updatedCoordinates[coordinateIndex],
  ];
  return run(`/visited-places/${id}`, 'PATCH', {
    coordinates: updatedCoordinates,
    stayedOvernight: updatedCoordinates.some((coordinate) => coordinate.stayedOvernight),
  }, '/dashboard/tours');
}
export async function deleteVisitedPlace(id: number, _: FormState, formData: FormData) {
  return deleteWithPassword(`/visited-places/${id}`, formData, '/dashboard/tours');
}

// ---- blog posts ----
export async function createPost(_: FormState, f: FormData) {
  return run('/posts', 'POST', {
    title: str(f, 'title'), excerpt: str(f, 'excerpt'), content: str(f, 'content'),
    published: f.get('published') === 'on',
  }, '/dashboard/blog/posts');
}
export async function updateBlogPost(
  id: number,
  slug: string,
  _: FormState,
  f: FormData,
) {
  const result = await run(`/posts/${id}`, 'PATCH', {
    title: String(f.get('title') ?? '').trim(),
    excerpt: String(f.get('excerpt') ?? '').trim(),
    content: String(f.get('content') ?? '').trim(),
  }, '/dashboard/blog/posts');
  if (result?.ok) {
    revalidatePath('/dashboard/blog/view');
    revalidatePath(`/dashboard/blog/view/${encodeURIComponent(slug)}`);
    revalidatePath(`/blog/${encodeURIComponent(slug)}`);
    revalidatePath('/');
  }
  return result;
}
export async function togglePost(id: number, published: boolean) {
  await run(`/posts/${id}`, 'PATCH', { published: !published }, '/dashboard/blog/posts');
  revalidatePath('/');
}
export async function deletePost(id: number, _: FormState, formData: FormData) {
  const result = await deleteWithPassword(`/posts/${id}`, formData, '/dashboard/blog/posts');
  if (result?.ok) {
    revalidatePath('/dashboard/blog/view');
    revalidatePath('/');
  }
  return result;
}
export async function createBlogIdea(_: FormState, f: FormData) {
  return run('/blog-ideas', 'POST', {
    title: str(f, 'title'),
    notes: str(f, 'notes') ?? null,
  }, '/dashboard/blog/posts');
}
export async function updateBlogIdea(id: number, _: FormState, f: FormData) {
  return run(`/blog-ideas/${id}`, 'PATCH', {
    title: str(f, 'title'),
    notes: str(f, 'notes') ?? null,
  }, '/dashboard/blog/posts');
}
export async function deleteBlogIdea(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`/blog-ideas/${id}`, f, '/dashboard/blog/posts');
}
export async function setBlogPostReaction(id: number, slug: string, _: FormState, formData: FormData) {
  return run(`/posts/${id}/reactions`, 'POST', {
    reaction: str(formData, 'reaction'),
    emoji: str(formData, 'emoji'),
  }, `/dashboard/blog/view/${encodeURIComponent(slug)}`);
}
export async function addBlogPostComment(id: number, slug: string, _: FormState, formData: FormData) {
  const photo = formData.get('photo');
  if (photo && typeof photo !== 'string' && photo.size === 0) {
    formData.delete('photo');
  }
  return runMultipart(
    `/posts/${id}/comments`,
    'POST',
    formData,
    `/dashboard/blog/view/${encodeURIComponent(slug)}`,
  );
}
export async function deleteBlogPostComment(
  postId: number,
  commentId: number,
  slug: string,
  _: FormState,
  formData: FormData,
) {
  return deleteWithPassword(
    `/posts/${postId}/comments/${commentId}`,
    formData,
    `/dashboard/blog/view/${encodeURIComponent(slug)}`,
  );
}
export async function updateBlogPostComment(
  postId: number,
  commentId: number,
  slug: string,
  _: FormState,
  formData: FormData,
) {
  return run(
    `/posts/${postId}/comments/${commentId}`,
    'PATCH',
    { content: String(formData.get('content') ?? '').trim() },
    `/dashboard/blog/view/${encodeURIComponent(slug)}`,
  );
}
export async function updateBlogSettings(_: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  const result = await run('/posts/settings', 'PATCH', {
    title: str(f, 'title'), description: str(f, 'description') ?? '',
  }, '/dashboard/blog/settings');
  if (result?.ok) revalidatePath('/dashboard/blog/view');
  return result;
}
export async function updateSocialMediaSettings(_: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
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
  const body = new FormData();
  body.set('name', str(f, 'name') ?? '');
  body.set('email', str(f, 'email') ?? '');
  body.set('password', str(f, 'password') ?? '');
  body.set('role', str(f, 'role') ?? '');
  const photo = f.get('photo');
  if (photo instanceof File && photo.size > 0) body.set('photo', photo);
  return runMultipart('/users', 'POST', body, '/dashboard/users');
}
export async function updateUser(id: number, _: FormState, f: FormData) {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  const result = await run(`/users/${id}`, 'PATCH', {
    name: str(f, 'name'), email: str(f, 'email'), password: str(f, 'password'), role: str(f, 'role'),
  }, '/dashboard/users/manage');
  if (!result?.ok) return result;
  revalidatePath('/dashboard/users');
  return result;
}

export async function toggleUser(id: number, active: boolean) {
  await run(`/users/${id}`, 'PATCH', { active: !active }, '/dashboard/users');
}
export async function deleteUser(id: number, _: FormState, formData: FormData) {
  return deleteWithPassword(`/users/${id}`, formData, '/dashboard/users');
}

// ---- DNS address book (admin) ----
function secretValue(f: FormData) {
  const value = f.get('secret');
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

const accountCategoryPath = (category: DnsAddressCategory) =>
  `/dashboard/users/${category === 'dns' ? 'dns-address' : category}`;

async function createAccountRecord(category: DnsAddressCategory, f: FormData) {
  const status = str(f, 'status');
  if (!status) return { error: 'Select an account status.' };
  return run('/dns-address', 'POST', {
    category,
    name: str(f, 'name'),
    email: str(f, 'email') ?? null,
    provider: str(f, 'provider') ?? null,
    platform: str(f, 'platform') ?? null,
    username: str(f, 'username') ?? null,
    profileUrl: str(f, 'profileUrl') ?? null,
    domain: str(f, 'domain') ?? null,
    registrar: str(f, 'registrar') ?? null,
    hostingProvider: str(f, 'hostingProvider') ?? null,
    adminUrl: str(f, 'adminUrl') ?? null,
    expiryDate: str(f, 'expiryDate') ?? null,
    status,
    links: str(f, 'links') ?? null,
    purpose: str(f, 'purpose') ?? null,
    dnsDetails: str(f, 'dnsDetails') ?? null,
    notes: str(f, 'notes') ?? null,
    secret: secretValue(f),
  }, accountCategoryPath(category));
}

async function updateAccountRecord(
  category: DnsAddressCategory,
  id: number,
  f: FormData,
) {
  const status = str(f, 'status');
  if (!status) return { error: 'Select an account status.' };
  const secret = secretValue(f);
  const clearSecret = f.get('clearSecret') === 'on';
  if (secret !== undefined || clearSecret) {
    const passwordError = await verifyCurrentPassword(f);
    if (passwordError) return passwordError;
  }
  return run(`/dns-address/${id}`, 'PATCH', {
    name: str(f, 'name'),
    email: str(f, 'email') ?? null,
    provider: str(f, 'provider') ?? null,
    platform: str(f, 'platform') ?? null,
    username: str(f, 'username') ?? null,
    profileUrl: str(f, 'profileUrl') ?? null,
    domain: str(f, 'domain') ?? null,
    registrar: str(f, 'registrar') ?? null,
    hostingProvider: str(f, 'hostingProvider') ?? null,
    adminUrl: str(f, 'adminUrl') ?? null,
    expiryDate: str(f, 'expiryDate') ?? null,
    status,
    links: str(f, 'links') ?? null,
    purpose: str(f, 'purpose') ?? null,
    dnsDetails: str(f, 'dnsDetails') ?? null,
    notes: str(f, 'notes') ?? null,
    secret,
    clearSecret,
  }, accountCategoryPath(category));
}

export async function createDnsAddress(_: FormState, f: FormData) {
  return createAccountRecord('dns', f);
}
export async function createSocialAccount(_: FormState, f: FormData) {
  return createAccountRecord('social', f);
}
export async function createWebsiteAccount(_: FormState, f: FormData) {
  return createAccountRecord('website', f);
}

export async function updateDnsAddress(id: number, _: FormState, f: FormData) {
  return updateAccountRecord('dns', id, f);
}
export async function updateSocialAccount(id: number, _: FormState, f: FormData) {
  return updateAccountRecord('social', id, f);
}
export async function updateWebsiteAccount(id: number, _: FormState, f: FormData) {
  return updateAccountRecord('website', id, f);
}

export async function reorderDnsAddressRecords(ids: number[]): Promise<FormState> {
  return run(
    '/dns-address/order',
    'PATCH',
    { category: 'dns', ids },
    '/dashboard/users/dns-address',
  );
}

async function deleteAccountRecord(
  category: DnsAddressCategory,
  id: number,
  f: FormData,
) {
  return deleteWithPassword(
    `/dns-address/${id}`,
    f,
    accountCategoryPath(category),
  );
}

export async function deleteDnsAddress(id: number, _: FormState, f: FormData) {
  return deleteAccountRecord('dns', id, f);
}
export async function deleteSocialAccount(id: number, _: FormState, f: FormData) {
  return deleteAccountRecord('social', id, f);
}
export async function deleteWebsiteAccount(id: number, _: FormState, f: FormData) {
  return deleteAccountRecord('website', id, f);
}

export async function revealDnsAddressSecret(
  id: number,
  _: FormState,
  f: FormData,
): Promise<FormState & { secret?: string }> {
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  try {
    const result = await api<{ secret: string }>(`/dns-address/${id}/secret`);
    return { ok: true, secret: result.secret };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Could not reveal this secret.',
    };
  }
}

export async function updateProfile(_: FormState, f: FormData) {
  const password = String(f.get('password') ?? '');
  const confirmPassword = String(f.get('confirmPassword') ?? '');
  if (password !== confirmPassword && (password || confirmPassword)) {
    return { error: 'New password and confirmation do not match.' };
  }
  const passwordError = await verifyCurrentPassword(f);
  if (passwordError) return passwordError;
  const result = await run('/auth/me', 'PATCH', {
    name: str(f, 'name'), email: str(f, 'email'), password: password || undefined,
  }, '/dashboard/profile');
  if (result?.ok) {
    revalidatePath('/dashboard');
    revalidatePath('/dashboard/profile');
  }
  return result;
}

export async function createPhoneBookEntry(_: FormState, f: FormData) {
  return run('/phone-book', 'POST', {
    name: str(f, 'name'),
    phone: str(f, 'phone'),
    group: str(f, 'group'),
    remark: str(f, 'remark'),
  }, '/dashboard/phone-book');
}

export async function updatePhoneBookEntry(id: number, _: FormState, f: FormData) {
  return run(`/phone-book/${id}`, 'PATCH', {
    name: str(f, 'name'),
    phone: str(f, 'phone'),
    group: str(f, 'group'),
    remark: String(f.get('remark') ?? '').trim() || null,
  }, '/dashboard/phone-book');
}

export async function updatePhoneBookGroup(id: number, _: FormState, f: FormData) {
  return run(`/phone-book/${id}`, 'PATCH', {
    group: str(f, 'group'),
  }, '/dashboard/phone-book');
}

export async function deletePhoneBookEntry(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`/phone-book/${id}`, f, '/dashboard/phone-book');
}

export async function createBook(_: FormState, f: FormData) {
  return run('/books', 'POST', {
    title: str(f, 'title'),
    author: str(f, 'author'),
    isbn: str(f, 'isbn') ?? null,
    publisher: str(f, 'publisher') ?? null,
    category: str(f, 'category') ?? null,
    publishedYear: num(f, 'publishedYear') ?? null,
    boughtDate: str(f, 'boughtDate') ?? null,
    price: num(f, 'price') ?? null,
    quantity: num(f, 'quantity') ?? 1,
    notes: str(f, 'notes') ?? null,
  }, '/dashboard/books');
}

export async function updateBook(id: number, _: FormState, f: FormData) {
  return run(`/books/${id}`, 'PATCH', {
    title: str(f, 'title'),
    author: str(f, 'author'),
    isbn: str(f, 'isbn') ?? null,
    publisher: str(f, 'publisher') ?? null,
    category: str(f, 'category') ?? null,
    publishedYear: num(f, 'publishedYear') ?? null,
    boughtDate: str(f, 'boughtDate') ?? null,
    price: num(f, 'price') ?? null,
    quantity: num(f, 'quantity'),
    notes: str(f, 'notes') ?? null,
  }, '/dashboard/books');
}

export async function deleteBook(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`/books/${id}`, f, '/dashboard/books');
}

const investmentManagementPath = '/investment-management';
const refreshInvestmentManagement = '/dashboard/finance';

export async function createInvestorProfile(_: FormState, f: FormData) {
  return run(`${investmentManagementPath}/investors`, 'POST', {
    userId: num(f, 'userId'),
    notes: str(f, 'notes') ?? null,
  }, refreshInvestmentManagement);
}
export async function updateInvestorProfile(id: number, _: FormState, f: FormData) {
  return run(`${investmentManagementPath}/investors/${id}`, 'PATCH', {
    notes: str(f, 'notes') ?? null,
  }, refreshInvestmentManagement);
}
export async function deleteInvestorProfile(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`${investmentManagementPath}/investors/${id}`, f, refreshInvestmentManagement);
}
export async function createInvestmentProject(_: FormState, f: FormData) {
  return run(`${investmentManagementPath}/projects`, 'POST', {
    name: str(f, 'name'),
    investmentTypeId: num(f, 'investmentTypeId'),
    location: str(f, 'location') ?? null,
    startDate: str(f, 'startDate'),
    targetDate: str(f, 'targetDate') ?? null,
    status: str(f, 'status'),
    description: str(f, 'description') ?? null,
  }, refreshInvestmentManagement);
}
export async function updateInvestmentProject(id: number, _: FormState, f: FormData) {
  return run(`${investmentManagementPath}/projects/${id}`, 'PATCH', {
    name: str(f, 'name'),
    investmentTypeId: num(f, 'investmentTypeId'),
    location: str(f, 'location') ?? null,
    startDate: str(f, 'startDate'),
    targetDate: str(f, 'targetDate') ?? null,
    status: str(f, 'status'),
    description: str(f, 'description') ?? null,
  }, refreshInvestmentManagement);
}
export async function deleteInvestmentProject(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`${investmentManagementPath}/projects/${id}`, f, refreshInvestmentManagement);
}
export async function createManagedInvestment(_: FormState, f: FormData) {
  return run(`${investmentManagementPath}/investments`, 'POST', {
    projectId: num(f, 'projectId'),
    investorId: num(f, 'investorId'),
    initialContribution: num(f, 'initialContribution'),
    currentValue: num(f, 'currentValue'),
    currency: str(f, 'currency') ?? 'ETB',
    startDate: str(f, 'startDate'),
    status: str(f, 'status'),
    notes: str(f, 'notes') ?? null,
  }, refreshInvestmentManagement);
}
export async function updateManagedInvestment(id: number, _: FormState, f: FormData) {
  return run(`${investmentManagementPath}/investments/${id}`, 'PATCH', {
    currentValue: num(f, 'currentValue'),
    startDate: str(f, 'startDate'),
    status: str(f, 'status'),
    notes: str(f, 'notes') ?? null,
  }, refreshInvestmentManagement);
}
export async function deleteManagedInvestment(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`${investmentManagementPath}/investments/${id}`, f, refreshInvestmentManagement);
}
export async function createInvestmentTransaction(id: number, _: FormState, f: FormData) {
  return run(`${investmentManagementPath}/investments/${id}/transactions`, 'POST', {
    type: str(f, 'type'),
    amount: num(f, 'amount'),
    date: str(f, 'date'),
    note: str(f, 'note') ?? null,
  }, refreshInvestmentManagement);
}
export async function createInvestmentTransactionForAllocation(_: FormState, f: FormData) {
  const id = num(f, 'investmentId');
  if (id === undefined || !Number.isSafeInteger(id) || id <= 0) {
    return { error: 'Select a valid investment allocation.' };
  }
  return run(`${investmentManagementPath}/investments/${id}/transactions`, 'POST', {
    type: str(f, 'type'),
    amount: num(f, 'amount'),
    date: str(f, 'date'),
    note: str(f, 'note') ?? null,
  }, refreshInvestmentManagement);
}
export async function deleteInvestmentTransaction(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`${investmentManagementPath}/transactions/${id}`, f, refreshInvestmentManagement);
}
export async function createProjectExpense(_: FormState, f: FormData) {
  return run(`${investmentManagementPath}/projects/expenses`, 'POST', {
    projectId: num(f, 'projectId'),
    title: str(f, 'title'),
    category: str(f, 'category') ?? null,
    amount: num(f, 'amount'),
    date: str(f, 'date'),
    payee: str(f, 'payee') ?? null,
    notes: str(f, 'notes') ?? null,
  }, refreshInvestmentManagement);
}
export async function updateProjectExpense(id: number, _: FormState, f: FormData) {
  return run(`${investmentManagementPath}/projects/expenses/${id}`, 'PATCH', {
    title: str(f, 'title'),
    category: str(f, 'category') ?? null,
    amount: num(f, 'amount'),
    date: str(f, 'date'),
    payee: str(f, 'payee') ?? null,
    notes: str(f, 'notes') ?? null,
  }, refreshInvestmentManagement);
}
export async function deleteProjectExpense(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`${investmentManagementPath}/projects/expenses/${id}`, f, refreshInvestmentManagement);
}
export async function createProjectRevenue(_: FormState, f: FormData) {
  return run(`${investmentManagementPath}/projects/revenues`, 'POST', {
    projectId: num(f, 'projectId'),
    title: str(f, 'title'),
    category: str(f, 'category') ?? null,
    amount: num(f, 'amount'),
    date: str(f, 'date'),
    source: str(f, 'source') ?? null,
    notes: str(f, 'notes') ?? null,
  }, refreshInvestmentManagement);
}
export async function updateProjectRevenue(id: number, _: FormState, f: FormData) {
  return run(`${investmentManagementPath}/projects/revenues/${id}`, 'PATCH', {
    title: str(f, 'title'),
    category: str(f, 'category') ?? null,
    amount: num(f, 'amount'),
    date: str(f, 'date'),
    source: str(f, 'source') ?? null,
    notes: str(f, 'notes') ?? null,
  }, refreshInvestmentManagement);
}
export async function deleteProjectRevenue(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`${investmentManagementPath}/projects/revenues/${id}`, f, refreshInvestmentManagement);
}
export async function createInvestmentAsset(_: FormState, f: FormData) {
  return run(`${investmentManagementPath}/projects/assets`, 'POST', {
    projectId: num(f, 'projectId'),
    name: str(f, 'name'),
    category: str(f, 'category') ?? null,
    purchaseDate: str(f, 'purchaseDate'),
    purchaseValue: num(f, 'purchaseValue'),
    currentValue: num(f, 'currentValue'),
    status: str(f, 'status'),
    notes: str(f, 'notes') ?? null,
  }, refreshInvestmentManagement);
}
export async function updateInvestmentAsset(id: number, _: FormState, f: FormData) {
  return run(`${investmentManagementPath}/projects/assets/${id}`, 'PATCH', {
    name: str(f, 'name'),
    category: str(f, 'category') ?? null,
    purchaseDate: str(f, 'purchaseDate'),
    purchaseValue: num(f, 'purchaseValue'),
    currentValue: num(f, 'currentValue'),
    status: str(f, 'status'),
    notes: str(f, 'notes') ?? null,
  }, refreshInvestmentManagement);
}
export async function deleteInvestmentAsset(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`${investmentManagementPath}/projects/assets/${id}`, f, refreshInvestmentManagement);
}
export async function createInvestmentReturn(id: number, _: FormState, f: FormData) {
  return run(`${investmentManagementPath}/investments/${id}/returns`, 'POST', {
    type: str(f, 'type'),
    amount: num(f, 'amount'),
    date: str(f, 'date'),
    notes: str(f, 'notes') ?? null,
  }, refreshInvestmentManagement);
}
export async function createInvestmentReturnForAllocation(_: FormState, f: FormData) {
  const id = num(f, 'investmentId');
  if (id === undefined || !Number.isSafeInteger(id) || id <= 0) {
    return { error: 'Select a valid investment allocation.' };
  }
  return run(`${investmentManagementPath}/investments/${id}/returns`, 'POST', {
    type: str(f, 'type'),
    amount: num(f, 'amount'),
    date: str(f, 'date'),
    notes: str(f, 'notes') ?? null,
  }, refreshInvestmentManagement);
}
export async function deleteInvestmentReturn(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`${investmentManagementPath}/returns/${id}`, f, refreshInvestmentManagement);
}
export async function createInvestmentRisk(_: FormState, f: FormData) {
  return run(`${investmentManagementPath}/projects/risks`, 'POST', {
    projectId: num(f, 'projectId'),
    title: str(f, 'title'),
    category: str(f, 'category') ?? null,
    likelihood: num(f, 'likelihood'),
    impact: num(f, 'impact'),
    mitigation: str(f, 'mitigation') ?? null,
    status: str(f, 'status'),
    reviewDate: str(f, 'reviewDate') ?? null,
  }, refreshInvestmentManagement);
}
export async function updateInvestmentRisk(id: number, _: FormState, f: FormData) {
  return run(`${investmentManagementPath}/projects/risks/${id}`, 'PATCH', {
    title: str(f, 'title'),
    category: str(f, 'category') ?? null,
    likelihood: num(f, 'likelihood'),
    impact: num(f, 'impact'),
    mitigation: str(f, 'mitigation') ?? null,
    status: str(f, 'status'),
    reviewDate: str(f, 'reviewDate') ?? null,
  }, refreshInvestmentManagement);
}
export async function deleteInvestmentRisk(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`${investmentManagementPath}/projects/risks/${id}`, f, refreshInvestmentManagement);
}
export async function createInvestmentReport(_: FormState, f: FormData) {
  return run(`${investmentManagementPath}/reports`, 'POST', {
    title: str(f, 'title'),
    periodStart: str(f, 'periodStart') ?? null,
    periodEnd: str(f, 'periodEnd') ?? null,
  }, refreshInvestmentManagement);
}
export async function deleteInvestmentReport(id: number, _: FormState, f: FormData) {
  return deleteWithPassword(`${investmentManagementPath}/reports/${id}`, f, refreshInvestmentManagement);
}
