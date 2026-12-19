import { useEffect, useRef, useState } from 'react';
import { ExternalLink, ImagePlus, Loader2, RotateCcw } from 'lucide-react';
import { AdminSessionExpiredError, uploadAdminMedia } from '@/lib/admin-upload';
import { PROGRAM_PHOTOS, programPhotoKey } from '@/lib/program-photos';
import styles from './ProgramPhotosPage.module.css';

type SiteImage = { key: string; image_url: string; updated_at?: string | null };

async function adminJson(url: string, init: RequestInit = {}) {
    const res = await fetch(url, { cache: 'no-store', ...init, headers: { 'Content-Type': 'application/json', ...(init.headers || {}) } });
    if (res.status === 401) { window.location.assign('/admin/login'); throw new AdminSessionExpiredError('Session expired.'); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed.');
    return data;
}

/** Lets the admin replace the photo shown for each programme on /programs. */
export default function AdminProgramPhotosPage() {
    const [images, setImages] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);
    const [hint, setHint] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [targetId, setTargetId] = useState<string | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const load = async () => {
        try {
            const data = await adminJson('/api/admin?action=site_images');
            const map: Record<string, string> = {};
            for (const row of (data.images || []) as SiteImage[]) map[row.key] = row.image_url;
            setImages(map);
            setHint(data.setupRequired ? data.hint : null);
            setError(null);
        } catch (err) {
            if (!(err instanceof AdminSessionExpiredError)) setError(err instanceof Error ? err.message : 'Could not load program photos.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const pickFile = (programId: string) => {
        setTargetId(programId);
        fileRef.current?.click();
    };

    const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        const programId = targetId;
        event.target.value = '';
        if (!file || !programId) return;
        if (!file.type.startsWith('image/')) { alert('Please choose a photo (JPEG, PNG, WebP…).'); return; }

        setBusyId(programId);
        try {
            const { url } = await uploadAdminMedia(file, { register: false });
            const key = programPhotoKey(programId);
            await adminJson('/api/admin?action=site_images', { method: 'PUT', body: JSON.stringify({ key, image_url: url }) });
            setImages((current) => ({ ...current, [key]: url }));
        } catch (err) {
            if (!(err instanceof AdminSessionExpiredError)) alert(err instanceof Error ? err.message : 'Could not change the photo.');
        } finally {
            setBusyId(null);
            setTargetId(null);
        }
    };

    const reset = async (programId: string, title: string) => {
        if (!confirm(`Go back to the original photo for "${title}"?`)) return;
        const key = programPhotoKey(programId);
        setBusyId(programId);
        try {
            await adminJson('/api/admin?action=site_images', { method: 'DELETE', body: JSON.stringify({ key }) });
            setImages((current) => {
                const next = { ...current };
                delete next[key];
                return next;
            });
        } catch (err) {
            if (!(err instanceof AdminSessionExpiredError)) alert(err instanceof Error ? err.message : 'Could not reset the photo.');
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}>Program Photos</h1>
                    <p className={styles.subtitle}>
                        Choose the photo shown in each programme&apos;s circle panel on the <a href="/programs" target="_blank" rel="noreferrer">Programs page</a> and
                        at the top of its own page. Landscape photos with faces near the centre look best.
                    </p>
                </div>
            </div>

            {hint && <p className={styles.notice}>{hint}</p>}
            {error && <p className={styles.notice}>{error}</p>}

            <input ref={fileRef} type="file" accept="image/*" className={styles.hiddenInput} onChange={onFile} aria-label="Choose a program photo" />

            <div className={styles.grid}>
                {PROGRAM_PHOTOS.map((program) => {
                    const custom = images[programPhotoKey(program.id)];
                    const busy = busyId === program.id;
                    return (
                        <article key={program.id} className={styles.card}>
                            <div className={styles.photo}>
                                <img src={custom || program.defaultImage} alt={program.alt} />
                                <span className={`${styles.badge} ${custom ? styles.badgeCustom : ''}`}>{custom ? 'Your photo' : 'Original photo'}</span>
                                {busy && <div className={styles.busy}><Loader2 size={26} className={styles.spin} /></div>}
                            </div>
                            <div className={styles.body}>
                                <span className={styles.number}>{program.number}</span>
                                <h2 className={styles.programTitle}>{program.title}</h2>
                                <div className={styles.actions}>
                                    <button type="button" className={styles.primaryBtn} onClick={() => pickFile(program.id)} disabled={busy || loading || Boolean(hint)}>
                                        <ImagePlus size={16} /> {custom ? 'Change photo' : 'Upload photo'}
                                    </button>
                                    {custom && (
                                        <button type="button" className={styles.ghostBtn} onClick={() => reset(program.id, program.title)} disabled={busy}>
                                            <RotateCcw size={15} /> Use original
                                        </button>
                                    )}
                                    <a href={`/programs/${program.id}`} target="_blank" rel="noreferrer" className={styles.linkBtn} aria-label={`View ${program.title}`}>
                                        <ExternalLink size={15} />
                                    </a>
                                </div>
                            </div>
                        </article>
                    );
                })}
            </div>
        </div>
    );
}
