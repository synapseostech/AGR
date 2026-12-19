import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAdminSupabase } from '../supabase.server.js';
import { normalizeMediaUrl, normalizeMediaUrls } from '../media.js';

const MISSING_TABLE_HINT = 'The product catalogue is not set up yet. Run supabase/2026-12-product-catalogue.sql in the Supabase SQL editor.';
const VALID_STATUSES = new Set(['published', 'draft']);

function cleanText(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

function isMissingTable(message: string | undefined): boolean {
    return Boolean(message && /products/i.test(message) && /(does not exist|schema cache|could not find)/i.test(message));
}

function toRecord(body: Record<string, unknown>) {
    const status = cleanText(body.status) || 'published';
    return {
        name: cleanText(body.name),
        category: cleanText(body.category) || 'Reusable Pads',
        description: cleanText(body.description) || null,
        features: cleanText(body.features) || null,
        sizes: cleanText(body.sizes) || null,
        price: cleanText(body.price) || null,
        image_url: normalizeMediaUrl(cleanText(body.image_url)) || null,
        status,
        sort_order: Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0,
    };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    const supabase = getAdminSupabase();

    if (req.method === 'GET') {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .order('category', { ascending: true })
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: false });
        if (error) {
            if (isMissingTable(error.message)) return res.json({ products: [], setupRequired: true, hint: MISSING_TABLE_HINT });
            return res.status(500).json({ error: error.message });
        }
        return res.json({ products: (data || []).map((p) => normalizeMediaUrls(p, ['image_url'])) });
    }

    if (req.method === 'POST' || req.method === 'PUT') {
        const body = (req.body || {}) as Record<string, unknown>;
        const record = toRecord(body);
        if (!record.name) return res.status(400).json({ error: 'Product name is required.' });
        if (!VALID_STATUSES.has(record.status)) return res.status(400).json({ error: 'Invalid product status.' });
        const id = cleanText(body.id);
        if (req.method === 'PUT' && !id) return res.status(400).json({ error: 'Product id is required.' });

        const query = req.method === 'POST'
            ? supabase.from('products').insert(record)
            : supabase.from('products').update(record).eq('id', id);
        const { data, error } = await query.select('*').single();
        if (error) {
            return res.status(isMissingTable(error.message) ? 503 : 500).json({ error: isMissingTable(error.message) ? MISSING_TABLE_HINT : error.message });
        }
        return res.status(req.method === 'POST' ? 201 : 200).json({ product: normalizeMediaUrls(data, ['image_url']) });
    }

    if (req.method === 'DELETE') {
        const id = cleanText((req.body || {}).id) || cleanText(req.query.id);
        if (!id) return res.status(400).json({ error: 'Product id is required.' });
        const { error } = await supabase.from('products').delete().eq('id', id);
        if (error) return res.status(500).json({ error: error.message });
        return res.json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
}
