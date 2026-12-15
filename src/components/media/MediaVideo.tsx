import { useState } from 'react';
import { PlayCircle } from 'lucide-react';
import styles from './MediaVideo.module.css';

type Props = {
    src: string;
    className?: string;
    title?: string;
};

/**
 * Admin-uploaded video.
 * - Loads only metadata until played and shows the first frame as a poster.
 * - Offers the file as MP4 first: iPhone .mov files are usually H.264 in an
 *   MP4-compatible container, and Chrome only tries to play them when told so.
 * - If the browser still can't decode it (e.g. HEVC in Chrome), shows a link
 *   that opens the original video instead of a broken player.
 */
export default function MediaVideo({ src, className, title }: Props) {
    const [failed, setFailed] = useState(false);
    const frameSrc = src.includes('#') ? src : `${src}#t=0.1`;

    if (failed) {
        return (
            <a href={src} target="_blank" rel="noreferrer" className={`${styles.videoFallback} ${className ?? ''}`}>
                <PlayCircle size={36} />
                <span>Open video</span>
                <small>This format can&apos;t play inline in your browser.</small>
            </a>
        );
    }

    return (
        <video className={className} controls playsInline preload="metadata" title={title} onError={() => setFailed(true)}>
            <source src={frameSrc} type="video/mp4" />
            {/* Untyped fallback; its error means every source failed. */}
            <source src={frameSrc} onError={() => setFailed(true)} />
        </video>
    );
}
