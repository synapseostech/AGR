import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAdminSupabase } from '../supabase.server.js';
import { normalizeMediaUrl, normalizeMediaUrls } from '../media.js';

const MISSING_TABLE_HINT = 'Changeable page photos are not set up yet. Run supabase/2026-12-site-images.sql in the Supabase SQL editor.';
const KEY_PATTERN = /^[a-z]+:[a-z0-9-]{1,60}$/;

function isMissingTable(message: string | undefined): boolean {
    return Boolean(message && /site_images/i.test(message) && /(does not exist|schema cache|could not find)/i.test(message));
}

function cleanKey(value: unknown): string {
    const key = typeof value === 'string' ? value.trim() : '';
    return KEY_PATTERN.test(key) ? key : '';
}

/** Admin CRUD for page photos keyed like "program:rise-rooms". */
export default async function handler(req: VercelRequest, res: VercelResponse) {
    const supabase = getAdminSupabase();

    if (req.method === 'GET') {
        const { data, error } = await supabase.from('site_images').select('*');
        if (error) {
            if (isMissingTable(error.message)) return res.json({ images: [], setupRequired: true, hint: MISSING_TABLE_HINT });
            return res.status(500).json({ error: error.message });
        }
        return res.json({ images: (data || []).map((row) => normalizeMediaUrls(row, ['image_url'])) });
    }

    if (req.method === 'PUT') {
        const body = (req.body || {}) as Record<string, unknown>;
        const key = cleanKey(body.key);
        const imageUrl = normalizeMediaUrl(typeof body.image_url === 'string' ? body.image_url.trim() : '');
        if (!key) return res.status(400).json({ error: 'A valid image key is required.' });
        if (!imageUrl) return res.status(400).json({ error: 'An image URL is required.' });

        const { data, error } = await supabase
            .from('site_images')
            .upsert({ key, image_url: imageUrl, updated_at: new Date().toISOString() }, { onConflict: 'key' })
            .select('*')
            .single();
        if (error) {
            return res.status(isMissingTable(error.message) ? 503 : 500).json({ error: isMissingTable(error.message) ? MISSING_TABLE_HINT : error.message });
        }
        return res.json({ image: normalizeMediaUrls(data, ['image_url']) });
    }

    if (req.method === 'DELETE') {
        const key = cleanKey((req.body || {}).key) || cleanKey(req.query.key);
        if (!key) return res.status(400).json({ error: 'A valid image key is required.' });
        const { error } = await supabase.from('site_images').delete().eq('key', key);
        if (error) return res.status(500).json({ error: error.message });
        return res.json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
}
