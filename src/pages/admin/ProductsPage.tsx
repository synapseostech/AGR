import { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus, Loader2, Package, Pencil, Plus, Trash2, X } from 'lucide-react';
import { AdminSessionExpiredError, uploadAdminMedia } from '@/lib/admin-upload';
import { groupProductsByCategory, PRODUCT_CATEGORY_ORDER, type PublicProduct } from '@/lib/public-media';
import styles from './ProductsPage.module.css';

type Product = PublicProduct & { status: 'published' | 'draft' };

type FormState = {
    id?: string;
    name: string;
    category: string;
    description: string;
    features: string;
    sizes: string;
    price: string;
    image_url: string;
    status: 'published' | 'draft';
    sort_order: number;
};

const EMPTY_FORM: FormState = {
    name: '',
    category: PRODUCT_CATEGORY_ORDER[0],
    description: '',
    features: '',
    sizes: '',
    price: '',
    image_url: '',
    status: 'published',
    sort_order: 0,
};

async function adminJson(url: string, init: RequestInit = {}) {
    const res = await fetch(url, { cache: 'no-store', ...init, headers: { 'Content-Type': 'application/json', ...(init.headers || {}) } });
    if (res.status === 401) { window.location.assign('/admin/login'); throw new AdminSessionExpiredError('Session expired.'); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed.');
    return data;
}

export default function AdminProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [hint, setHint] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [form, setForm] = useState<FormState | null>(null);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);

    const load = async () => {
        try {
            const data = await adminJson('/api/admin?action=products');
            setProducts(data.products || []);
            setHint(data.setupRequired ? data.hint : null);
            setError(null);
        } catch (err) {
            if (!(err instanceof AdminSessionExpiredError)) setError(err instanceof Error ? err.message : 'Could not load products.');
        }
    };

    useEffect(() => { load(); }, []);

    const groups = useMemo(() => groupProductsByCategory(products) as Array<{ category: string; products: Product[] }>, [products]);
    const knownCategories = useMemo(
        () => [...new Set([...PRODUCT_CATEGORY_ORDER, ...products.map((p) => p.category)])],
        [products],
    );

    const edit = (product: Product) => setForm({
        id: product.id,
        name: product.name,
        category: product.category,
        description: product.description || '',
        features: product.features || '',
        sizes: product.sizes || '',
        price: product.price || '',
        image_url: product.image_url || '',
        status: product.status,
        sort_order: product.sort_order ?? 0,
    });

    const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !form) return;
        setUploading(true);
        try {
            const { url } = await uploadAdminMedia(file, { register: false });
            setForm((current) => current ? { ...current, image_url: url } : current);
        } catch (err) {
            if (!(err instanceof AdminSessionExpiredError)) alert(err instanceof Error ? err.message : 'Upload failed.');
        } finally {
            setUploading(false);
            if (fileRef.current) fileRef.current.value = '';
        }
    };

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form) return;
        setSaving(true);
        try {
            await adminJson('/api/admin?action=products', { method: form.id ? 'PUT' : 'POST', body: JSON.stringify(form) });
            setForm(null);
            await load();
        } catch (err) {
            if (!(err instanceof AdminSessionExpiredError)) alert(err instanceof Error ? err.message : 'Could not save product.');
        } finally {
            setSaving(false);
        }
    };

    const remove = async (product: Product) => {
        if (!confirm(`Remove "${product.name}" from the catalogue?`)) return;
        try {
            await adminJson('/api/admin?action=products', { method: 'DELETE', body: JSON.stringify({ id: product.id }) });
            setProducts((current) => current.filter((p) => p.id !== product.id));
        } catch (err) {
            if (!(err instanceof AdminSessionExpiredError)) alert(err instanceof Error ? err.message : 'Could not delete product.');
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}>Product Catalogue</h1>
                    <p className={styles.subtitle}>Everything AGR makes — pads, kits and accessories — grouped by category on the public <a href="/catalogue" target="_blank" rel="noreferrer">catalogue page</a>.</p>
                </div>
                <button type="button" className={styles.primaryBtn} onClick={() => setForm({ ...EMPTY_FORM })} disabled={Boolean(hint)}>
                    <Plus size={18} /> Add product
                </button>
            </div>

            {hint && <p className={styles.setupHint}>{hint}</p>}
            {error && <p className={styles.setupHint}>{error}</p>}

            {form && (
                <form className={styles.formCard} onSubmit={save}>
                    <div className={styles.formHeader}>
                        <h2>{form.id ? 'Edit product' : 'New product'}</h2>
                        <button type="button" className={styles.iconBtn} onClick={() => setForm(null)} aria-label="Close form"><X size={18} /></button>
                    </div>
                    <div className={styles.formGrid}>
                        <div className={styles.imagePicker}>
                            {form.image_url ? <img src={form.image_url} alt="Product preview" /> : <Package size={40} />}
                            <button type="button" className={styles.ghostBtn} onClick={() => fileRef.current?.click()} disabled={uploading}>
                                {uploading ? <Loader2 size={14} className={styles.spin} /> : <ImagePlus size={14} />}
                                {form.image_url ? 'Change photo' : 'Add photo'}
                            </button>
                            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleImage} />
                        </div>
                        <div className={styles.fields}>
                            <label className={styles.field}>
                                <span>Product name</span>
                                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Rise Reusable Pad — Day" />
                            </label>
                            <label className={styles.field}>
                                <span>Category</span>
                                <input list="product-categories" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                                <datalist id="product-categories">
                                    {knownCategories.map((c) => <option key={c} value={c} />)}
                                </datalist>
                            </label>
                            <label className={`${styles.field} ${styles.fieldWide}`}>
                                <span>Description</span>
                                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What it is, who it's for, how it's made" />
                            </label>
                            <label className={`${styles.field} ${styles.fieldWide}`}>
                                <span>Features (one per line)</span>
                                <textarea rows={4} value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder={'Washable and reusable for up to 12 months\nSoft cotton top layer\nLeak-proof backing'} />
                            </label>
                            <label className={styles.field}>
                                <span>Sizes / variants (comma separated)</span>
                                <input value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} placeholder="Regular, Heavy, Night" />
                            </label>
                            <label className={styles.field}>
                                <span>Price (optional)</span>
                                <input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="UGX 15,000 / pack of 4" />
                            </label>
                            <label className={styles.field}>
                                <span>Visibility</span>
                                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as FormState['status'] })}>
                                    <option value="published">Published</option>
                                    <option value="draft">Draft (hidden)</option>
                                </select>
                            </label>
                            <label className={styles.field}>
                                <span>Order within category</span>
                                <input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) || 0 })} />
                            </label>
                        </div>
                    </div>
                    <div className={styles.formActions}>
                        <button type="submit" className={styles.primaryBtn} disabled={saving || uploading}>{saving ? 'Saving…' : 'Save product'}</button>
                        <button type="button" className={styles.ghostBtn} onClick={() => setForm(null)}>Cancel</button>
                    </div>
                </form>
            )}

            {!hint && products.length === 0 && !form && (
                <div className={styles.empty}>
                    <Package size={32} />
                    <p>No products yet. Start with your pads — add one product per pad type or size range.</p>
                </div>
            )}

            {groups.map((group) => (
                <section key={group.category} className={styles.group}>
                    <h2 className={styles.groupTitle}>{group.category} <span>{group.products.length}</span></h2>
                    <div className={styles.grid}>
                        {group.products.map((product) => (
                            <article key={product.id} className={styles.card}>
                                <div className={styles.cardImage}>
                                    {product.image_url ? <img src={product.image_url} alt={product.name} loading="lazy" /> : <Package size={32} />}
                                    {product.status === 'draft' && <span className={styles.draftBadge}>Draft</span>}
                                </div>
                                <div className={styles.cardBody}>
                                    <h3>{product.name}</h3>
                                    {product.price && <p className={styles.price}>{product.price}</p>}
                                    {product.description && <p className={styles.desc}>{product.description}</p>}
                                </div>
                                <div className={styles.cardActions}>
                                    <button type="button" className={styles.ghostBtn} onClick={() => edit(product)}><Pencil size={14} /> Edit</button>
                                    <button type="button" className={`${styles.ghostBtn} ${styles.dangerBtn}`} onClick={() => remove(product)}><Trash2 size={14} /> Delete</button>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
}
