import type { OrderStatus } from '$lib/types.js';

/** Shapes of kelas-api /api/admin/* responses used by the admin panel. */

export type Paged<T> = { items: T[]; total: number; page: number; pageSize: number; totalPages: number };

export type AdminOrderRow = {
	id: string;
	orderNo: string;
	buyerEmail: string;
	buyerName: string;
	total: number;
	discount: number;
	status: OrderStatus;
	createdAt: string;
	paidAt: string | null;
	/** kind OTHER = produk lain: product/planCode are null, title names it */
	items: { planCode: string | null; product: { title: string } | null; kind?: 'COURSE' | 'OTHER'; title?: string }[];
	/** Order attributed to an affiliate (locked when the order is created) and the commission it earns */
	affiliate?: { id: string; name: string; email: string } | null;
	affiliateCommission?: number;
};

export type AdminPayment = {
	id: string;
	invoiceNo: string;
	providerRef: string | null;
	method: string | null;
	amount: number;
	status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' | string;
	payUrl: string | null;
	rawResponse: unknown;
	paidAt: string | null;
	expiresAt: string | null;
	createdAt: string;
};

export type AdminOrder = {
	id: string;
	orderNo: string;
	userId: string | null;
	buyerEmail: string;
	buyerName: string;
	buyerPhone: string | null;
	subtotal: number;
	discount: number;
	total: number;
	currency: string;
	status: OrderStatus;
	paidAt: string | null;
	expiresAt: string | null;
	createdAt: string;
	items: {
		id: string;
		/** null for a produk lain (kind OTHER) */
		planCode: string | null;
		tier: number | null;
		unitPrice: number;
		qty: number;
		product: { slug: string; title: string } | null;
		kind?: 'COURSE' | 'OTHER';
		title?: string;
	}[];
	payments: AdminPayment[];
	enrollments: { id: string; status: string; planCode: string; tier: number }[];
	coupon: { id: string; code: string; type?: string; value?: number } | null;
	user: { id: string; email: string; name: string } | null;
	/** Order attributed to an affiliate (locked when the order is created) and the commission it earns */
	affiliate?: { id: string; name: string; email: string } | null;
	affiliateCommission?: number;
	refund: { id: string; amount: number; reason: string; createdAt: string } | null;
};

export type AdminPlan = {
	id: string;
	productId: string;
	code: string;
	name: string;
	tier: number;
	price: number;
	isActive: boolean;
};

export type AdminProduct = {
	id: string;
	slug: string;
	position: number;
	title: string;
	description: string | null;
	coverUrl: string | null;
	compareAtPrice: number | null;
	isPublished: boolean;
	brandProfileEnabled: boolean;
	createdAt: string;
	updatedAt: string;
	plans: AdminPlan[];
};

export type AdminStats = {
	range: { from: string; to: string; timeZone: string };
	revenue: { gross: number; refunded: number; net: number; couponDiscount: number };
	orders: {
		created: number;
		byStatus: Partial<Record<OrderStatus, number>>;
		paid: number;
		/** percent, e.g. 55.6 */
		conversionRate: number;
		averageOrderValue: number;
	};
	users: { newBuyers: number; activeMembers: number };
	topProducts: { slug: string; title: string; orders: number; revenue: number }[];
	daily: { date: string; orders: number; revenue: number }[];
};

export type AdminModule = {
	id: string;
	productId: string;
	title: string;
	summary: string | null;
	position: number;
	minTier: number;
	isPublished: boolean;
	lessons: { id: string; slug: string; title: string; position: number; isPublished: boolean }[];
};

export type AdminMedia = {
	id: string;
	kind: 'VIDEO' | 'IMAGE' | 'FILE';
	provider: 'YOUTUBE' | 'BUNNY' | 'VIMEO' | 'CLOUDFLARE' | 'S3' | 'R2';
	ref: string;
	filename: string | null;
	mimeType: string | null;
	sizeBytes: number | null;
	durationSec: number | null;
	createdAt: string;
};

export type AdminBlock = { type: 'MARKDOWN' | 'CALLOUT' | 'CODE' | 'IMAGE' | 'LINK'; content: Record<string, unknown> };

export type AdminLesson = {
	id: string;
	moduleId: string;
	slug: string;
	title: string;
	summary: string | null;
	position: number;
	type: 'VIDEO' | 'TEXT';
	videoAssetId: string | null;
	thumbnailAssetId: string | null;
	durationSec: number | null;
	minTier: number;
	isPreview: boolean;
	isPublished: boolean;
	unlockAfterLessonId: string | null;
	blocks: (AdminBlock & { id: string; position: number })[];
	resources: { id: string; title: string; url: string; type: string | null; position: number }[];
	videoAsset: AdminMedia | null;
	thumbnailAsset?: AdminMedia | null;
};

export type AdminGlossaryTerm = {
	id: string;
	term: string;
	category: string;
	definition: string;
	example: string | null;
	lessonIds: string[];
	visualAssetId: string | null;
	minTier: number;
	position: number;
	isPublished: boolean;
};

export type AdminPrompt = {
	id: string;
	title: string;
	description: string | null;
	content: string;
	tags: string[];
	lessonId: string | null;
	minTier: number;
	isPublished: boolean;
	position: number;
};
export type AdminPromptCategory = { id: string; name: string; position: number; prompts: AdminPrompt[] };

export type AdminStyleEntry = {
	id: string;
	name: string;
	tagline: string | null;
	description: string | null;
	suitedFor: string | null;
	group: string | null;
	tags: string[];
	promptText: string | null;
	revisionPrompt: string | null;
	settings: Record<string, unknown> | null;
	minTier: number;
	position: number;
	videoAssetId: string | null;
	previewAssetId: string | null;
	videoAsset: AdminMedia | null;
	previewAsset: AdminMedia | null;
	hasFile: boolean;
	fileSize: number | null;
};
export type AdminStyleSheet = {
	id: string;
	title: string;
	description: string | null;
	isPublished: boolean;
	position: number;
	entries: AdminStyleEntry[];
};

export type AdminDownload = {
	id: string;
	title: string;
	description: string | null;
	assetId: string;
	minTier: number;
	isPublished: boolean;
	position: number;
	asset: { id: string; filename: string | null; mimeType: string | null; sizeBytes: number | null };
};
export type AdminDownloadGroup = { id: string; name: string; position: number; downloads: AdminDownload[] };

export type AdminCoupon = {
	id: string;
	code: string;
	affiliateName: string | null;
	affiliateUserId?: string | null;
	commissionPercent?: number;
	type: 'PERCENT' | 'FIXED';
	value: number;
	maxUses: number | null;
	productId: string | null;
	validFrom: string | null;
	validUntil: string | null;
	isActive: boolean;
	product: { slug: string; title: string } | null;
	/** UPGRADE: only takes money off a plan upgrade (never a bundle or a first purchase) */
	appliesTo?: 'ANY' | 'UPGRADE';
	/** UPGRADE only: the member must have got the class from this bundle */
	requiresBundleId?: string | null;
	requiresBundle?: { slug: string; title: string } | null;
	/** Paid orders that used it */
	usedCount: number;
	paidRevenue: number;
};

export type AdminUserRow = {
	id: string;
	email: string;
	name: string;
	phone: string | null;
	role: 'USER' | 'AFFILIATE' | 'SUPERADMIN';
	isActive: boolean;
	lastLoginAt: string | null;
	createdAt: string;
	_count: { enrollments: number; orders: number };
};

export type AdminEnrollment = {
	id: string;
	userId: string;
	productId: string;
	planCode: string;
	tier: number;
	status: 'ACTIVE' | 'REVOKED' | 'EXPIRED' | string;
	orderId: string | null;
	grantedAt: string;
	expiresAt: string | null;
	product: { slug: string; title: string };
	user?: { id: string; email: string; name: string };
};

export type AdminUser = AdminUserRow & {
	updatedAt: string;
	enrollments: AdminEnrollment[];
	orders: { id: string; orderNo: string; status: import('$lib/types.js').OrderStatus; total: number; createdAt: string; paidAt: string | null }[];
	activeSessions: number;
};

export type AdminAuditLog = {
	id: string;
	actorId: string | null;
	action: string;
	targetType: string;
	targetId: string;
	meta: Record<string, unknown> | null;
	createdAt: string;
	actor: { email: string; name: string } | null;
};

/** An affiliate account with its commission balance */
export type AdminAffiliate = {
	id: string;
	name: string;
	email: string;
	role: 'USER' | 'AFFILIATE' | 'SUPERADMIN';
	isActive: boolean;
	orderCount: number;
	earned: number;
	paid: number;
	due: number;
};

/** Admin → Produk lain row (GET /admin/other-products) */
export type AdminOtherProduct = import('$lib/other-products.js').OtherProduct & {
	isActive: boolean;
	position?: number;
	longDescription?: string | null;
	_count?: { files: number; purchases: number; orderItems: number; bundleItems: number };
};

export type AdminOtherProductFile = {
	id: string;
	title: string;
	position: number;
	assetId: string;
	sizeBytes: number | null;
	asset: { id: string; filename: string | null; mimeType: string | null; sizeBytes: number | null };
};

/** GET /admin/other-products/:id */
export type AdminOtherProductDetail = AdminOtherProduct & { files: AdminOtherProductFile[] };

/** GET /admin/service-orders row */
export type ServiceFulfillment = 'NEW' | 'IN_PROGRESS' | 'DONE';
export type AdminServiceOrder = {
	orderNo: string;
	buyerName: string;
	buyerEmail: string;
	paidAt: string | null;
	product: { id: string; slug: string; title: string };
	fulfillment: ServiceFulfillment;
	brief: string | null;
	deliveryNote: string | null;
};
