import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { PublicMediaItem } from '@/lib/public-media';
import MediaVideo from './MediaVideo';
import styles from './Media.module.css';

type Props = {
    items: PublicMediaItem[];
    index: number | null;
    onChange: (index: number | null) => void;
};

/** Full-screen viewer that shows each upload at its original proportions. */
export default function MediaLightbox({ items, index, onChange }: Props) {
    const item = index === null ? null : items[index];

    useEffect(() => {
        if (index === null) return undefined;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onChange(null);
            if (event.key === 'ArrowRight') onChange((index + 1) % items.length);
            if (event.key === 'ArrowLeft') onChange((index - 1 + items.length) % items.length);
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [index, items.length, onChange]);

    if (!item || index === null) return null;

    return (
        <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label="Media viewer" onClick={() => onChange(null)}>
            <button type="button" className={styles.lightboxClose} onClick={() => onChange(null)} aria-label="Close viewer">
                <X size={22} />
            </button>
            {items.length > 1 && (
                <>
                    <button
                        type="button"
                        className={`${styles.lightboxNav} ${styles.lightboxPrev}`}
                        onClick={(event) => { event.stopPropagation(); onChange((index - 1 + items.length) % items.length); }}
                        aria-label="Previous"
                    >
                        <ChevronLeft size={26} />
                    </button>
                    <button
                        type="button"
                        className={`${styles.lightboxNav} ${styles.lightboxNext}`}
                        onClick={(event) => { event.stopPropagation(); onChange((index + 1) % items.length); }}
                        aria-label="Next"
                    >
                        <ChevronRight size={26} />
                    </button>
                </>
            )}
            <figure className={styles.lightboxFigure} onClick={(event) => event.stopPropagation()}>
                {item.type === 'video' ? (
                    <MediaVideo key={item.id} src={item.url} className={styles.lightboxMedia} />
                ) : (
                    <img src={item.url} alt={item.description || 'African Girl Rise photo'} className={styles.lightboxMedia} />
                )}
                {(item.description || item.eventTitle) && (
                    <figcaption className={styles.lightboxCaption}>
                        {item.description}
                        {item.eventTitle && <span>{item.eventTitle}</span>}
                    </figcaption>
                )}
                <span className={styles.lightboxCount}>{index + 1} / {items.length}</span>
            </figure>
        </div>
    );
}
