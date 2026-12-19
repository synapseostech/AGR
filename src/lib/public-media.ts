export type PublicMediaItem = {
    id: string;
    url: string;
    type: 'image' | 'video';
    description: string | null;
    created_at?: string | null;
    eventTitle?: string | null;
};

export type PublicProduct = {
    id: string;
    name: string;
    category: string;
    description: string | null;
    features: string | null;
    sizes: string | null;
    price: string | null;
    image_url: string | null;
    sort_order?: number | null;
};

/** Pads lead the catalogue; every other category follows alphabetically. */
export const PRODUCT_CATEGORY_ORDER = ['Reusable Pads', 'Disposable Pads', 'Dignity Kits', 'Underwear & Accessories', 'Hygiene Essentials'];

export function groupProductsByCategory(products: PublicProduct[]): Array<{ category: string; products: PublicProduct[] }> {
    // Group case-insensitively so "reusable pads" and "Reusable Pads" share a section.
    const groups = new Map<string, PublicProduct[]>();
    const labels = new Map<string, string>();
    for (const product of products) {
        const label = product.category?.trim() || 'Other';
        const key = label.toLowerCase();
        if (!labels.has(key)) labels.set(key, PRODUCT_CATEGORY_ORDER.find((c) => c.toLowerCase() === key) ?? label);
        const list = groups.get(key) ?? [];
        list.push(product);
        groups.set(key, list);
    }
    const rank = (category: string) => {
        const index = PRODUCT_CATEGORY_ORDER.findIndex((c) => c.toLowerCase() === category.toLowerCase());
        if (index >= 0) return index;
        return /pad/i.test(category) ? PRODUCT_CATEGORY_ORDER.length - 0.5 : PRODUCT_CATEGORY_ORDER.length;
    };
    return [...groups.entries()]
        .map(([key, list]) => ({ category: labels.get(key) ?? key, products: list }))
        .sort((a, b) => rank(a.category) - rank(b.category) || a.category.localeCompare(b.category));
}

export function splitList(value: string | null | undefined, separator: RegExp): string[] {
    return (value || '').split(separator).map((part) => part.trim()).filter(Boolean);
}

export type PublicProjectItem = {
    id: string;
    title: string;
    description: string | null;
    image_url?: string | null;
    status?: string | null;
    pillar_number?: number | null;
};

type PublicEventMedia = {
    title?: string | null;
    gallery?: PublicMediaItem[] | null;
};

type PublicMediaPayload = {
    media?: PublicMediaItem[] | null;
    events?: PublicEventMedia[] | null;
};

/**
 * Merge standalone gallery uploads with event-linked photos, de-duplicated by id.
 * Admin uploads were disappearing from the homepage because it only read `data.media`
 * (rows with a null event_id), while event-linked rows lived only on event galleries.
 */
export function collectPublicMedia(data: PublicMediaPayload | null | undefined): PublicMediaItem[] {
    const seen = new Set<string>();
    const items: PublicMediaItem[] = [];

    const push = (item: PublicMediaItem | null | undefined, eventTitle: string | null) => {
        if (!item?.id || !item.url || seen.has(item.id)) return;
        seen.add(item.id);
        items.push({ ...item, eventTitle });
    };

    for (const item of data?.media || []) {
        push(item, item.eventTitle ?? null);
    }

    for (const event of data?.events || []) {
        const eventTitle = event.title?.trim() || null;
        for (const item of event.gallery || []) {
            push(item, eventTitle);
        }
    }

    return items;
}

export function isPublishedProject(project: PublicProjectItem | null | undefined): boolean {
    if (!project?.id || !project.title) return false;
    return project.status !== 'draft';
}

export function collectPublishedProjects(data: { projects?: PublicProjectItem[] | null } | null | undefined): PublicProjectItem[] {
    return (data?.projects || []).filter(isPublishedProject);
}
