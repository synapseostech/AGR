import type { ReactNode } from 'react';
import styles from './CirclePanel.module.css';

export type CircleTone = 'pink' | 'glass' | 'purple' | 'blush';

/** Rotates tones so neighbouring panels never share a circle colour. */
export const CIRCLE_TONES: CircleTone[] = ['purple', 'glass', 'pink', 'blush'];

type Props = {
    image: string;
    imageAlt: string;
    tone?: CircleTone;
    /** Which side of the photo the circle sits on (desktop). */
    side?: 'left' | 'right';
    eyebrow?: ReactNode;
    title: ReactNode;
    children?: ReactNode;
    actions?: ReactNode;
    id?: string;
};

/**
 * A full-width rounded photo panel with a large solid circle overlapping it.
 * On phones the circle centres itself and overlaps the bottom of the photo.
 */
export default function CirclePanel({ image, imageAlt, tone = 'pink', side = 'left', eyebrow, title, children, actions, id }: Props) {
    return (
        <div id={id} className={`${styles.panel} ${side === 'right' ? styles.right : styles.left}`}>
            <img src={image} alt={imageAlt} className={styles.photo} loading="lazy" decoding="async" />
            <div className={styles.veil} aria-hidden="true" />
            <div className={`${styles.circle} ${styles[tone]}`}>
                <div className={styles.circleInner}>
                    {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
                    <h3 className={styles.title}>{title}</h3>
                    {children && <div className={styles.text}>{children}</div>}
                    {actions && <div className={styles.actions}>{actions}</div>}
                </div>
            </div>
        </div>
    );
}
