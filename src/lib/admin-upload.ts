import { supabase } from './supabase';
import { getMediaTypeForUpload, MAX_MEDIA_FILE_BYTES } from './media';

export type UploadOptions = {
    description?: string;
    eventId?: string | null;
    albumId?: string | null;
    /** false = store the file but keep it out of the public gallery (covers, product photos). */
    register?: boolean;
};

export type UploadResult = {
    url: string;
    media?: { id: string; url: string; type: 'image' | 'video'; description: string | null; event_id?: string | null; album_id?: string | null };
};

export class AdminSessionExpiredError extends Error {}

async function postJson(body: Record<string, unknown>) {
    const response = await fetch('/api/admin/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
    });
    if (response.status === 401) {
        window.location.assign('/admin/login');
        throw new AdminSessionExpiredError('Session expired.');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Upload failed.');
    return data;
}

export function validateUploadFile(file: File): string | null {
    if (!getMediaTypeForUpload(file.name, file.type)) {
        return `${file.name}: unsupported file. Allowed: JPEG, PNG, GIF, WebP, AVIF images and MP4, WebM, OGG, MOV videos.`;
    }
    if (file.size > MAX_MEDIA_FILE_BYTES) {
        return `${file.name}: file too large. Maximum upload size is 25 MB per file.`;
    }
    return null;
}

/**
 * Uploads straight from the browser to Supabase Storage with a signed URL.
 * The original file bytes are stored untouched, so images keep their full
 * resolution and proportions.
 */
export async function uploadAdminMedia(file: File, options: UploadOptions = {}): Promise<UploadResult> {
    const invalid = validateUploadFile(file);
    if (invalid) throw new Error(invalid);

    const prepared = await postJson({ action: 'prepare', fileName: file.name, contentType: file.type, size: file.size });

    const { error: uploadError } = await supabase.storage
        .from(prepared.bucket)
        .uploadToSignedUrl(prepared.path, prepared.token, file, { contentType: file.type });
    if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`);

    const completed = await postJson({
        action: 'complete',
        path: prepared.path,
        contentType: file.type,
        description: options.description ?? '',
        event_id: options.eventId || null,
        album_id: options.albumId || null,
        register: options.register !== false,
    });

    return { url: completed.media?.url ?? completed.url, media: completed.media };
}
