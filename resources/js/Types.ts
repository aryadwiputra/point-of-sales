/**
 * Shared entity shapes returned by Inertia page props.
 *
 * These mirror the API/serializer output used across dashboard pages. Keep them
 * structural (no imports from models) so they stay a pure contract for the
 * frontend. Extend as more pages get typed.
 */

export type Id = number | string;

export type NamedEntity = {
    id: Id;
    name: string;
};

export type GeoEntity = {
    code: string;
    name: string;
};

export type TierOption = {
    value: string;
    label: string;
};

export type CustomerVoucherEntity = {
    id: Id;
    code: string;
    name: string;
    customer?: { id: Id; name: string; no_telp?: string | null } | null;
    discount_type?: string;
    discount_value?: number;
    is_used?: boolean;
    is_active?: boolean;
    starts_at?: string | null;
    expires_at?: string | null;
    minimum_order?: number;
};

export type ProductEntity = {
    id: Id;
    image?: string | null;
    barcode?: string | null;
    sku?: string | null;
    title: string;
    description?: string | null;
    buy_price?: number;
    sell_price?: number;
    category_id?: Id | null;
    stock?: number;
    tax_type?: string;
    tax_rate?: number | string;
    min_stock?: number | string | null;
    max_stock?: number | string | null;
    is_composite?: boolean;
    track_stock?: boolean;
    components?: { id: Id; pivot?: { qty?: number } }[];
    units?: ({ id: Id; unit_id?: Id; is_base?: boolean; code?: string; sell_price?: number | string; barcode?: string | null; pivot?: { is_base?: boolean; conversion_factor?: number; sell_price?: number | string; barcode?: string | null } })[];
    [key: string]: unknown;
};

export type PricingRuleEntity = {
    id: Id;
    name: string;
    kind?: string;
    discount_type?: string;
    discount_value?: number | string;
    buy_get_items_count?: number;
    target_type?: string;
    customer_scope?: string;
    category?: NamedEntity | null;
    product?: NamedEntity | null;
    priority?: number;
    starts_at?: string | null;
    status_label?: string;
    [key: string]: unknown;
};

export type AuditLogEntity = {
    id: Id;
    description?: string;
    event?: string;
    created_at?: string;
    [key: string]: unknown;
};

export type PayableEntity = {
    id: Id;
    document_number?: string;
    supplier?: NamedEntity | null;
    total?: number;
    remaining?: number;
    due_date?: string | null;
    status?: string;
    [key: string]: unknown;
};

export type CustomerEntity = {
    id: Id;
    name: string;
    no_telp?: string | null;
    is_loyalty_member?: boolean;
    loyalty_points?: number;
    loyalty_tier?: string | null;
    member_code?: string | null;
    [key: string]: unknown;
};

export type OutletEntity = {
    id: Id;
    code: string;
    name: string;
};

export type RoleEntity = NamedEntity & {
    permissions?: NamedEntity[];
};

export type UserEntity = {
    id: Id;
    name: string;
    email: string;
    avatar?: string | null;
    roles?: RoleEntity[];
    outlets?: (OutletEntity & { pivot?: { is_default?: boolean } })[];
    default_outlet_id?: Id | null;
};

export type CategoryEntity = NamedEntity;

export type PaginationMeta = {
    current_page?: number;
    last_page?: number;
    per_page?: number;
    total?: number;
    from?: number | null;
    to?: number | null;
};

export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type Paginated<T> = {
    data: T[];
    links?: PaginationLink[];
    meta?: PaginationMeta;
    total?: number;
    current_page?: number;
    last_page?: number;
    per_page?: number;
    from?: number | null;
    to?: number | null;
};

export type AgingBucket = {
    bucket: string;
    count: number;
    total: number;
    paid: number;
    remaining: number;
};

export type AgingSummary = AgingBucket[];

export type NotificationItem = {
    id: Id;
    title: string;
    subtitle?: string;
    time?: string;
    status?: string;
    aging_bucket?: string;
};