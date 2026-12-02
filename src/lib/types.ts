/** Response shapes from kelas-api used by the frontend. */

export type Plan = { code: string; name: string; tier: number; price: number };

export type CatalogItem = {
  slug: string;
  title: string;
  description: string | null;
  coverUrl: string | null;
  compareAtPrice: number | null;
  plans: Plan[];
  moduleCount: number;
  lessonCount: number;
  totalDurationSec: number;
  startingPrice: number | null;
};

/** One thing inside a bundle: a class at a plan, or a downloadable "produk lain". */
export type BundleCourseItem = {
  kind?: "COURSE";
  product: { slug: string; title: string; coverUrl: string | null; description?: string | null; moduleCount?: number; lessonCount?: number; totalDurationSec?: number };
  plan: { code: string; name: string; tier: number; price: number };
};
export type BundleOtherItem = {
  kind: "OTHER";
  otherProduct: { slug: string; kind: "DOWNLOAD"; title: string; description: string; coverUrl: string | null; icon: string; price: number };
};
export type BundleItem = BundleCourseItem | BundleOtherItem;

/** Promo bundle: several classes (each with a plan) and/or downloads for one fixed price. `worth` = their total. */
export type CatalogBundle = {
  slug: string;
  title: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  worth: number;
  coverUrl?: string | null;
  items: BundleItem[];
};

export type CatalogDetail = CatalogItem & {
  curriculum: {
    title: string;
    summary: string | null;
    minTier: number;
    lessons: {
      title: string;
      type: "VIDEO" | "TEXT";
      minTier: number;
      durationSec: number | null;
      isPreview: boolean;
      previewLessonId: string | null;
      /** Public thumbnail (null: a play-icon tile is shown) */
      thumbnailUrl?: string | null;
      thumbnail?: LessonThumbnail | null;
    }[];
  }[];
};

export type Quote = {
  /** null for a bundle or a produk lain */
  product: { slug: string; title: string } | null;
  /** Set when buying a produk lain (download or service) */
  otherProduct?: { slug: string; title: string; kind: "DOWNLOAD" | "SERVICE" } | null;
  plan: { code: string; name: string; tier: number } | null;
  /** Set when buying a bundle; `owned` = the signed-in buyer already has that class at that tier */
  bundle: {
    slug: string;
    title: string;
    items: ((BundleCourseItem | BundleOtherItem) & { owned: boolean })[];
  } | null;
  coupon: { code: string; type: "PERCENT" | "FIXED"; value: number } | null;
  /** Buyer who already owns a lower plan of this class: that plan and the amount taken off */
  upgrade?: { fromPlan: { code: string; name: string }; credit: number } | null;
  /** Signed-in upgrade without a coupon: the best upgrade coupon this member may use (send its code) */
  upgradeCoupon?: { code: string; discount: number } | null;
  /** What's charged before a coupon (price − upgrade credit) */
  subtotal: number;
  discount: number;
  total: number;
  currency: "IDR";
};

export type PaymentMethodGroup = "VA" | "QRIS" | "EWALLET" | "RETAIL" | "CARD";
export type PaymentMethod = {
  code: string;
  group: PaymentMethodGroup;
  name: string;
};

/** How to pay a pending order. Only REDIRECT for now: DOKU's page opened straight on the chosen method. */
export type Payment = {
  type: "REDIRECT";
  method: string;
  url: string;
  expiresAt: string;
};

export type CheckoutResult = {
  orderNo: string;
  status: "PENDING" | "PAID";
  total: number;
  expiresAt: string | null;
  /** Opens /checkout/pay/[orderNo]; only returned here, so it travels in the pay page URL. */
  viewToken: string;
  payUrl: string | null;
  payment: Payment | null;
};

export type OrderPayment = {
  orderNo: string;
  status: OrderStatus;
  total: number;
  expiresAt: string | null;
  /** null once the order is no longer PENDING */
  payment: Payment | null;
};

export type OrderStatus =
  "PENDING" | "PAID" | "EXPIRED" | "FAILED" | "REFUNDED";

export type Me = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: "USER" | "AFFILIATE" | "SUPERADMIN";
  createdAt: string;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  enrollments: {
    productId: string;
    planCode: string;
    tier: number;
    expiresAt: string | null;
    product: { slug: string; title: string };
  }[];
};

export type MyOrder = {
  orderNo: string;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  total: number;
  createdAt: string;
  paidAt: string | null;
  expiresAt: string | null;
  items: {
    planCode: string | null;
    unitPrice: number;
    /** null for a produk lain (kind OTHER) */
    product: { slug: string; title: string } | null;
    kind?: "COURSE" | "OTHER";
    title?: string;
  }[];
  paymentMethod: string | null;
  payUrl: string | null;
};

export type MyCourse = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  coverUrl: string | null;
  lessonCount: number;
  completedCount: number;
  progressPercent: number;
};

export type CourseLesson = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  position: number;
  type: "VIDEO" | "TEXT";
  minTier: number;
  isPreview: boolean;
  unlockAfterLessonId: string | null;
  durationSec: number | null;
  locked: boolean;
  completed: boolean;
  lastPositionSec: number;
  /** Null: a play-icon tile is shown */
  thumbnailUrl?: string | null;
      thumbnail?: LessonThumbnail | null;
};

export type Course = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  coverUrl: string | null;
  tier: number | null;
  /** Missing on older API versions: then every tool is shown */
  features?: CourseFeatures;
  modules: {
    id: string;
    title: string;
    summary: string | null;
    position: number;
    minTier: number;
    lessons: CourseLesson[];
  }[];
};

/** Lesson thumbnail: an image (incl. animated GIF/WebP) or a short muted teaser clip (≤ 60 s). */
export type LessonThumbnail = { kind: 'IMAGE' | 'VIDEO'; url: string; mimeType: string | null };

export type Media = {
  kind: "VIDEO" | "IMAGE" | "FILE";
  provider: "BUNNY" | "VIMEO" | "CLOUDFLARE" | "S3" | "R2" | "YOUTUBE";
  durationSec: number | null;
  url?: string;
  expiresAt?: string;
  ref?: string;
};

export type Block = {
  type: "MARKDOWN" | "CALLOUT" | "CODE" | "IMAGE" | "LINK";
  content: Record<string, unknown>;
  position: number;
};

export type PromptItem = {
  id: string;
  title: string;
  description: string | null;
  content: string;
  tags: string[];
  lessonId?: string | null;
  favorite?: boolean;
};

export type Lesson = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  type: "VIDEO" | "TEXT";
  isPreview: boolean;
  durationSec: number | null;
  video: Media | null;
  blocks: Block[];
  resources: { id: string; title: string; url: string; type: string }[];
  prompts: PromptItem[];
  checklist: { id: string; label: string; done: boolean }[];
  completed: boolean;
  lastPositionSec: number;
};

export type PromptCategory = {
  id: string;
  name: string;
  prompts: PromptItem[];
};

export type DownloadGroup = {
  id: string;
  name: string;
  downloads: {
    id: string;
    title: string;
    description: string | null;
    asset: {
      filename: string | null;
      mimeType: string | null;
      sizeBytes: number | null;
    };
  }[];
};

export type StyleEntry = {
  id: string;
  name: string;
  /** One line, e.g. "Bersih, terang, terasa mahal" */
  tagline: string | null;
  description: string | null;
  /** "Cocok untuk …" */
  suitedFor: string | null;
  /** Free text, e.g. Terang / Berani / Gelap / Kertas */
  group: string | null;
  tags: string[];
  video?: Media | null;
  videoUrl?: string | null;
  previewImage?: string | null;
  promptText: string | null;
  /** What "Salin prompt" copies: asks the AI to redo a video in this style */
  revisionPrompt: string | null;
  /** Has a recipe file (GET /style-entries/:id/file) */
  hasFile: boolean;
  settings: Record<string, unknown> | null;
  /** Older API responses */
  preview?: Media | null;
};

export type StyleSheet = {
  id: string;
  title: string;
  description: string | null;
  entries: StyleEntry[];
};

export type GlossaryTerm = {
  id: string;
  term: string;
  category: string;
  definition: string;
  /** "Bilang ke Claude": how to ask for it in a prompt */
  example: string | null;
  lessons: {
    id: string;
    slug: string;
    title: string;
    position: number;
    module: { position: number };
  }[];
  visual?: unknown;
};

export type BrandProfile = {
  brandName?: string;
  sells?: string;
  audience?: string;
  impressions?: string[];
  colors?: { caption?: string; accent?: string; box?: string };
  captionFont?: string;
  captionStyle?: string;
  transitions?: string[];
  sfx?: string[];
  music?: string;
  closingCta?: string;
  avoid?: string;
};

/** What a class offers at the member's tier; empty tools are hidden. */
export type CourseFeatures = {
  promptCount: number;
  styleCount: number;
  glossaryCount: number;
  downloadCount: number;
  checklistCount: number;
  hasBrand: boolean;
};

export type ChecklistItem = {
  id: string;
  label: string;
  lessonId: string | null;
  done: boolean;
};

export type Invoice = {
  invoiceNo: string;
  orderNo: string;
  issuedAt: string;
  status: 'PAID' | 'REFUNDED';
  seller: { name: string; address: string | null; email: string | null; phone: string | null; taxId: string | null };
  buyer: { name: string; email: string | null; phone: string | null };
  items: { title: string; planName: string; tier: number; qty: number; unitPrice: number; amount: number }[];
  subtotal: number;
  discount: number;
  coupon: { code: string } | null;
  total: number;
  currency: string;
  payment: { method: string | null; paidAt: string | null; invoiceNo: string | null } | null;
  refund: { amount: number; createdAt: string; reason?: string | null } | null;
};

// ── affiliate (creator dashboard) ──

/** A commission-earning order: paid, or partly refunded (commission adjusted). No buyer data. */
export type AffiliateOrder = {
  orderNo: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  paidAt: string | null;
  couponId: string | null;
  /** Frozen when the order was paid; lowered by refunds */
  commission: number;
  item: { kind: "COURSE" | "BUNDLE" | "OTHER"; title: string | null };
};

export type AffiliateCoupon = {
  id: string;
  code: string;
  affiliateName: string | null;
  commissionPercent: number;
  isActive: boolean;
  paidCount: number;
  paidRevenue: number;
  /** Commission earned through this coupon (before payouts) */
  commissionDue: number;
  /** The 20 latest commission-earning orders */
  orders: AffiliateOrder[];
};

/** earned − paid = due (can go negative after a refund on already-paid commission) */
export type AffiliateBalance = { earned: number; paid: number; due: number };

export type AffiliateDashboard = { summary: AffiliateBalance; coupons: AffiliateCoupon[] };

export type AffiliatePayout = { id: string; amount: number; paidAt: string; note: string | null; createdAt: string };

/** GET /auth/me/products: downloads owned, and one row per service order */
export type MyProduct = {
  product: { slug: string; title: string; kind: "DOWNLOAD" | "SERVICE"; coverUrl: string | null };
  purchasedAt: string;
  orderNo: string;
  files: { id: string; title: string; sizeBytes: number | null }[];
  service: null | { fulfillment: "NEW" | "IN_PROGRESS" | "DONE"; deliveryNote: string | null; brief: string | null };
};
