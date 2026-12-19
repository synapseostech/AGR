import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Heart, Package, Sparkles } from 'lucide-react';
import PageHero from '@/components/PageHero';
import MediaLightbox from '@/components/media/MediaLightbox';
import { fetchPublicCms } from '@/lib/public-cms';
import { groupProductsByCategory, splitList, type PublicMediaItem, type PublicProduct } from '@/lib/public-media';
import styles from './CataloguePage.module.css';

function slugify(value: string) {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export default function CataloguePage() {
    const [products, setProducts] = useState<PublicProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeCategory, setActiveCategory] = useState<string | null>(null);
    const [viewer, setViewer] = useState<{ items: PublicMediaItem[]; index: number } | null>(null);

    useEffect(() => {
        let mounted = true;
        fetchPublicCms()
            .then((data) => { if (mounted) setProducts(data.products); })
            .catch(() => { if (mounted) setError('The catalogue is temporarily unavailable.'); })
            .finally(() => { if (mounted) setLoading(false); });
        return () => { mounted = false; };
    }, []);

    const groups = useMemo(() => groupProductsByCategory(products), [products]);
    const visibleGroups = activeCategory ? groups.filter((g) => g.category === activeCategory) : groups;

    const openImage = (product: PublicProduct) => {
        if (!product.image_url) return;
        setViewer({ items: [{ id: product.id, url: product.image_url, type: 'image', description: product.name }], index: 0 });
    };

    return (
        <div className={styles.page}>
            <PageHero
                eyebrow="Rise Made · Catalogue"
                title="Products made with care, for every girl."
                description="Reusable pads, dignity kits and essentials sewn and assembled by our teams in Uganda. Every purchase keeps a girl in school."
                backgroundImage={products.find((p) => p.image_url)?.image_url || '/images/agr-photo-3.jpg'}
            />

            <section className={styles.intro}>
                <div className={styles.introCard}>
                    <Sparkles size={20} />
                    <p><strong>Pads first.</strong> Our catalogue is organised by product family so schools, partners and families can find the right fit quickly.</p>
                </div>
                <div className={styles.introCard}>
                    <Heart size={20} />
                    <p><strong>Bulk & partner orders.</strong> Ordering for a school or programme? Send an enquiry and we'll prepare a quote.</p>
                </div>
            </section>

            {groups.length > 1 && (
                <nav className={styles.tabs} aria-label="Product categories">
                    <button type="button" className={`${styles.tab} ${!activeCategory ? styles.tabActive : ''}`} onClick={() => setActiveCategory(null)}>
                        All products
                    </button>
                    {groups.map((group) => (
                        <button
                            key={group.category}
                            type="button"
                            className={`${styles.tab} ${activeCategory === group.category ? styles.tabActive : ''}`}
                            onClick={() => setActiveCategory(group.category)}
                        >
                            {group.category} <span>{group.products.length}</span>
                        </button>
                    ))}
                </nav>
            )}

            <div className={styles.catalogue}>
                {loading && <div className={styles.state}><Package size={28} /><p>Loading catalogue…</p></div>}
                {!loading && error && <div className={styles.state}><Package size={28} /><p>{error}</p></div>}
                {!loading && !error && groups.length === 0 && (
                    <div className={styles.state}>
                        <Package size={28} />
                        <p>Our product catalogue is being prepared. In the meantime, contact us about reusable pads and dignity kits.</p>
                        <Link to="/contact?message=I'd%20like%20to%20know%20more%20about%20your%20pads%20and%20dignity%20kits." className="btn-premium">Enquire now</Link>
                    </div>
                )}

                {visibleGroups.map((group, groupIndex) => (
                    <section key={group.category} id={slugify(group.category)} className={styles.category}>
                        <header className={styles.categoryHeader}>
                            <span className={styles.categoryNumber}>{String(groupIndex + 1).padStart(2, '0')}</span>
                            <div>
                                <h2 className="heading-section">{group.category}</h2>
                                <p>{group.products.length} {group.products.length === 1 ? 'product' : 'products'}</p>
                            </div>
                        </header>

                        <div className={styles.grid}>
                            {group.products.map((product) => {
                                const features = splitList(product.features, /\r?\n/);
                                const sizes = splitList(product.sizes, /,/);
                                const enquiry = `/contact?message=${encodeURIComponent(`Hello, I'd like to order or learn more about: ${product.name}${sizes.length ? ` (sizes: ${sizes.join(', ')})` : ''}.`)}`;
                                return (
                                    <article key={product.id} className={styles.card}>
                                        <button type="button" className={styles.cardImage} onClick={() => openImage(product)} disabled={!product.image_url} aria-label={`View ${product.name} photo`}>
                                            {product.image_url
                                                ? <img src={product.image_url} alt={product.name} loading="lazy" />
                                                : <Package size={40} />}
                                        </button>
                                        <div className={styles.cardBody}>
                                            <div className={styles.cardTitleRow}>
                                                <h3>{product.name}</h3>
                                                {product.price && <span className={styles.price}>{product.price}</span>}
                                            </div>
                                            {product.description && <p className={styles.description}>{product.description}</p>}
                                            {features.length > 0 && (
                                                <ul className={styles.features}>
                                                    {features.map((feature) => <li key={feature}><Check size={14} />{feature}</li>)}
                                                </ul>
                                            )}
                                            {sizes.length > 0 && (
                                                <div className={styles.sizes}>
                                                    {sizes.map((size) => <span key={size}>{size}</span>)}
                                                </div>
                                            )}
                                        </div>
                                        <Link to={enquiry} className={styles.enquire}>Enquire / Order</Link>
                                    </article>
                                );
                            })}
                        </div>
                    </section>
                ))}
            </div>

            <MediaLightbox items={viewer?.items ?? []} index={viewer?.index ?? null} onChange={(index) => setViewer(index === null ? null : viewer && { ...viewer, index })} />
        </div>
    );
}
