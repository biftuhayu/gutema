export type Role = "admin" | "operator";
export type Me = { id: number; email: string; name: string; role: Role; mustChangePassword?: boolean; mfaEnabled?: boolean };
export type ResidencePeriod = {
  placeName: string;
  fromYear: number;
  toYear: number | null;
  latitude: number;
  longitude: number;
  tripDistancePerYearKm: number | null;
};
export const PHONE_BOOK_GROUPS = [
  { value: "family", label: "Family" },
  { value: "nearby", label: "Nearby" },
  { value: "staff", label: "Staff" },
  { value: "friends", label: "Friends" },
  { value: "countryside", label: "Countryside" },
  { value: "business", label: "Business" },
  { value: "client", label: "Client" },
  { value: "vendor", label: "vendor" },
  { value: "community", label: "Community" },
  { value: "school", label: "School" },

  { value: "institution", label: "Institution" },
  { value: "other", label: "Other" },
] as const;
export type PhoneBookGroup = (typeof PHONE_BOOK_GROUPS)[number]["value"];
export type PhoneBookContact = {
  id: number;
  phone: string;
  name: string;
  group: PhoneBookGroup;
  remark: string | null;
};
export type Book = {
  id: number;
  title: string;
  author: string;
  isbn: string | null;
  publisher: string | null;
  category: string | null;
  publishedYear: number | null;
  boughtDate: string | null;
  price: number | null;
  quantity: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Post = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  published: boolean;
  authorName: string;
  createdById?: number | null;
  createdAt: string;
  updatedAt?: string;
  sliderPhotoMimeType?: string | null;
  sliderPhotoTitle?: string | null;
  sliderPhotoDescription?: string | null;
  sliderPhotos?: { id: number; title: string; description: string }[];
};
export type BlogIdea = {
  id: number;
  title: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};
export type BlogPostEngagement = {
  reactionCounts: {
    like: number;
    love: number;
    dislike: number;
    emojis: Record<string, number>;
  };
  myReaction: {
    reaction: "like" | "love" | "dislike" | "emoji";
    emoji: string | null;
  } | null;
  comments: {
    id: number;
    userId: number;
    authorName: string;
    content: string;
    hasPhoto: boolean;
    createdAt: string;
    updatedAt: string | null;
  }[];
};
export type SocialMediaSettings = {
  telegramUrl: string | null;
  whatsappUrl: string | null;
  linkedinUrl: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  wechatUrl: string | null;
  youtubeUrl: string | null;
  tiktokUrl: string | null;
  xUrl: string | null;
  customSocialLinks: { name: string; url: string }[] | null;
};
export type BlogSettings = {
  title: string;
  description: string;
} & SocialMediaSettings;
export type SliderAudience = "homepage" | "dashboard";
export type SliderPhotoFitMode = "fit" | "fill";
export type SliderPhoto = {
  id: string;
  photoId: number | null;
  legacyPostId: number | null;
  createdAt: string;
  photoUrl: string;
  photoTitle: string;
  photoDescription: string;
  cropX: number;
  cropY: number;
  rotation: number;
  fitMode: SliderPhotoFitMode;
  isPinned: boolean;
};
export type Resource = {
  id: number;
  name: string;
  type: string;
  quantity: number;
  unit: string | null;
  status:
    | "available"
    | "in_use"
    | "maintenance"
    | "new"
    | "excellent"
    | "good"
    | "faded_worn"
    | "damaged_needs_repair"
    | "retired_end_of_life";
  location: string | null;
  color: string | null;
  date: string | null;
  costPerDay: number;
  purchaseAmount: number;
  notes: string | null;
  createdById?: number | null;
};
export type ResourceLocation = {
  name: string;
  ownerId: number | null;
  ownerName: string | null;
};
export type Tour = {
  id: number;
  name: string;
  departure: string;
  destination: string;
  startDate: string;
  endDate: string;
  price: number;
  profitOverride: number | null;
  capacity: number;
  status: "planned" | "ongoing" | "completed" | "cancelled";
  description: string | null;
  resources: Resource[];
  createdById?: number | null;
  createdByName?: string | null;
};
export type VisitedPlace = {
  id: number;
  name: string;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  coordinates?: VisitedPlaceCoordinate[] | null;
  stayedOvernight?: boolean;
  transportMethods: VisitedPlaceTransportMethod[] | null;
  transportMethodCounts?: Partial<Record<VisitedPlaceTransportMethod, number>> | null;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  connectedResidenceNames: string[] | null;
  linkedPlaces: { id: number; name: string }[];
  linkedFrom: { id: number; name: string }[];
};
export type VisitedPlaceCoordinate = {
  latitude: number;
  longitude: number;
  name?: string | null;
  stayedOvernight?: boolean;
  transportMethods?: VisitedPlaceTransportMethod[];
  transportMethodCounts?: Partial<Record<VisitedPlaceTransportMethod, number>> | null;
};
export type VisitedPlaceTransportMethod =
  | "foot"
  | "car"
  | "plane"
  | "ship"
  | "train"
  | "horse"
  | "trucks"
  | "jet"
  | "helicopter"
  | "naval_defense"
  | "others";
export type Transaction = {
  id: number;
  type: "income" | "expense";
  category: string;
  amount: number;
  description: string | null;
  date: string;
  todayAt: string | null;
  tourId: number | null;
  tour: Tour | null;
  edirSavingId: number | null;
  edirContributionKind: "contribution" | "special" | null;
  createdBy: string;
  createdById?: number | null;
};
export type SavingsGoal = {
  id: number;
  name: string;
  targetAmount: number | null;
  currentAmount: number;
  bankName: string | null;
  accountNumber: string | null;
  accountStatus: "open" | "closed";
  targetDate: string | null;
  description: string | null;
  createdBy: string;
  createdById?: number | null;
  createdAt: string;
  logoMimeType?: string | null;
  logoFit?: SavingsLogoFit;
  logoScale?: SavingsLogoScale;
};
export type SavingsLogoFit = "contain" | "cover";
export type SavingsLogoScale = "small" | "normal" | "large";
export type SavingsDatePrecision = "day" | "month" | "year";
export type SavingsContributionMonth = {
  accountId: number;
  month: string;
  datePrecision: SavingsDatePrecision;
  amount: number;
};
export type OtherSaving = {
  id: number;
  name: string;
  amount: number;
  specialContributionAmount: number | null;
  description: string | null;
  date: string | null;
  datePrecision: SavingsDatePrecision | null;
  createdBy: string;
  createdById?: number | null;
  createdAt: string;
};
export type EdirName = {
  id: number;
  name: string;
  defaultContributionAmount: number | null;
  defaultSpecialContributionAmount: number | null;
  defaultOverduePenaltyRate: number | null;
  createdAt: string;
};
export type DebtDirection = "borrowed" | "lent";
export type DebtSource =
  | "wallet"
  | "bank"
  | "people"
  | "organization"
  | "missed_contribution";
export type DebtPayment = {
  id: number;
  debtId: number;
  edirSavingId?: number | null;
  amount: number;
  date: string;
  note: string | null;
  createdBy: string;
  createdById?: number | null;
  createdAt: string;
};
export type Debt = {
  id: number;
  direction: DebtDirection;
  source: DebtSource | null;
  edirNameId: number | null;
  contributionMonth: string | null;
  title: string;
  counterparty: string;
  principalAmount: number;
  balance: number;
  annualInterestRate: number | null;
  overduePenaltyAppliedAt: string | null;
  startDate: string;
  dueDate: string | null;
  description: string | null;
  createdBy: string;
  createdById?: number | null;
  createdAt: string;
  payments: DebtPayment[];
};
export type InvestmentType =
  | "business"
  | "agriculture"
  | "real_estate"
  | "stocks"
  | "bonds"
  | "plc"
  | "cooperative"
  | "energy"
  | "import_export"
  | "financial"
  | "other";
export type InvestmentStatus = "planned" | "active" | "paused" | "exited";
export type Investment = {
  id: number;
  title: string;
  type: InvestmentType;
  provider: string | null;
  investedAmount: number;
  currentValue: number;
  startDate: string;
  targetDate: string | null;
  status: InvestmentStatus;
  description: string | null;
  createdBy: string;
  createdById?: number | null;
  createdAt: string;
  updatedAt: string;
};
export type BusinessSector =
  | "retail"
  | "agriculture"
  | "services"
  | "manufacturing"
  | "transport"
  | "hospitality"
  | "technology"
  | "other";
export type BusinessStatus = "planned" | "active" | "paused" | "closed";
export type BusinessInitiative = {
  id: number;
  title: string;
  sector: BusinessSector;
  location: string | null;
  capitalInvested: number;
  revenueToDate: number;
  operatingCosts: number;
  startDate: string;
  status: BusinessStatus;
  description: string | null;
  createdBy: string;
  createdById?: number | null;
  createdAt: string;
  updatedAt: string;
};
export const DNS_ADDRESS_STATUSES = [
  "active",
  "used",
  "locked",
  "other",
] as const;
export type DnsAddressStatus = (typeof DNS_ADDRESS_STATUSES)[number];
export const DNS_ADDRESS_CATEGORIES = ["dns", "social", "website"] as const;
export type DnsAddressCategory = (typeof DNS_ADDRESS_CATEGORIES)[number];
export const DNS_ADDRESS_STATUS_LABELS: Record<DnsAddressStatus, string> = {
  active: "Active",
  used: "Used",
  locked: "Locked",
  other: "Other",
};
export type DnsAddressRecord = {
  id: number;
  category: DnsAddressCategory;
  name: string;
  email: string | null;
  provider: string | null;
  platform: string | null;
  username: string | null;
  profileUrl: string | null;
  domain: string | null;
  registrar: string | null;
  hostingProvider: string | null;
  adminUrl: string | null;
  expiryDate: string | null;
  status: DnsAddressStatus;
  links: string | null;
  purpose: string | null;
  dnsDetails: string | null;
  notes: string | null;
  hasSecret: boolean;
  createdAt: string;
  updatedAt: string;
};
export type Summary = {
  income: number;
  expense: number;
  balance: number;
  monthly: { month: string; income: number; expense: number }[];
  incomeByCategory: { category: string; total: number }[];
};
export type ExpenseSummary = {
  today: number;
  month: number;
  dailyCount: number;
  monthCount: number;
};
export type User = {
  id: number;
  email: string;
  name: string;
  role: Role;
  active: boolean;
  permanentlyLocked: boolean;
  mustChangePassword?: boolean;
  createdAt: string;
};
export type SecuritySettings = {
  id: number;
  inactivityTimeoutMinutes: number;
  failedLoginLimit: number;
  permanentLockoutLimit: number;
  lockoutDurationMinutes: number;
  maxBrowserSessions: number;
  minimumPasswordLength: number;
  passwordHistoryCount: number;
  passwordRequiresUppercase: boolean;
  passwordRequiresLowercase: boolean;
  passwordRequiresNumber: boolean;
  passwordRequiresSymbol: boolean;
  signInRateLimitAttempts: number;
  signInRateLimitWindowMinutes: number;
  requireMfaForAdmins: boolean;
};
export type PasswordPolicy = Pick<
  SecuritySettings,
  | "minimumPasswordLength"
  | "passwordRequiresUppercase"
  | "passwordRequiresLowercase"
  | "passwordRequiresNumber"
  | "passwordRequiresSymbol"
>;
export type SecurityAuditEvent = {
  id: number;
  actorUserId: number | null;
  targetUserId: number | null;
  eventType: string;
  ipHash: string | null;
  details: string | null;
  createdAt: string;
  sessionDurationMinutes?: number | null;
};

export type FormState = { error?: string; ok?: boolean } | undefined;

export type InvestmentManagementType = {
  id: number;
  code: string;
  name: string;
  description: string | null;
  active: boolean;
  sortOrder: number;
};
export type InvestmentManagementUser = Pick<User, "id" | "name" | "email">;
export type InvestorProfile = {
  id: number;
  userId: number | null;
  user: InvestmentManagementUser | null;
  notes: string | null;
};
export type InvestmentProjectRecord = {
  id: number;
  name: string;
  investmentTypeId: number;
  investmentType: InvestmentManagementType;
  location: string | null;
  startDate: string;
  targetDate: string | null;
  status: "planned" | "active" | "paused" | "completed" | "cancelled";
  description: string | null;
};
export type ManagedInvestment = {
  id: number;
  projectId: number;
  project: InvestmentProjectRecord;
  investorId: number | null;
  investor: InvestorProfile | null;
  principalBalance: number;
  currentValue: number;
  currency: string;
  startDate: string;
  status: "active" | "paused" | "exited";
  notes: string | null;
};
export type InvestmentTransactionRecord = {
  id: number;
  investmentId: number;
  type: "contribution" | "withdrawal";
  amount: number;
  date: string;
  note: string | null;
};
export type ProjectExpenseRecord = {
  id: number;
  projectId: number;
  project: InvestmentProjectRecord;
  title: string;
  category: string | null;
  amount: number;
  date: string;
  payee: string | null;
  notes: string | null;
};
export type ProjectRevenueRecord = {
  id: number;
  projectId: number;
  project: InvestmentProjectRecord;
  title: string;
  category: string | null;
  amount: number;
  date: string;
  source: string | null;
  notes: string | null;
};
export type InvestmentAssetRecord = {
  id: number;
  projectId: number;
  project: InvestmentProjectRecord;
  name: string;
  category: string | null;
  purchaseDate: string;
  purchaseValue: number;
  currentValue: number;
  status: "active" | "disposed" | "written_off";
  notes: string | null;
};
export type InvestmentReturnRecord = {
  id: number;
  investmentId: number;
  type: "dividend" | "interest" | "capital_gain" | "other";
  amount: number;
  date: string;
  notes: string | null;
};
export type InvestmentRiskRecord = {
  id: number;
  projectId: number;
  project: InvestmentProjectRecord;
  title: string;
  category: string | null;
  likelihood: number;
  impact: number;
  mitigation: string | null;
  status: "open" | "mitigating" | "accepted" | "closed";
  reviewDate: string | null;
};
export type InvestmentReportRecord = {
  id: number;
  title: string;
  reportType: string;
  periodStart: string | null;
  periodEnd: string | null;
  data: Record<string, unknown>;
  createdAt: string;
};
