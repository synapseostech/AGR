import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, X } from 'lucide-react';
import styles from './CatalogueBubble.module.css';

const DISMISS_KEY = 'agr-catalogue-bubble-dismissed';

function wasDismissed() {
    try {
        return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
        return false;
    }
}

/** Floating round shortcut to the product catalogue; can be closed for the visit. */
export default function CatalogueBubble() {
    const { pathname } = useLocation();
    const [dismissed, setDismissed] = useState(wasDismissed);

    if (dismissed || pathname.startsWith('/catalogue')) return null;

    const dismiss = () => {
        setDismissed(true);
        try {
            sessionStorage.setItem(DISMISS_KEY, '1');
        } catch {
            /* private mode: just hide for now */
        }
    };

    return (
        <div className={styles.wrap}>
            <Link to="/catalogue" className={styles.bubble} aria-label="Open our product catalogue">
                <ShoppingBag size={18} />
                <span>Product catalogue</span>
            </Link>
            <button type="button" className={styles.close} onClick={dismiss} aria-label="Hide catalogue shortcut">
                <X size={12} />
            </button>
        </div>
    );
}
