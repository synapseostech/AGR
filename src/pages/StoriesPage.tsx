import { useEffect, useState, lazy, Suspense } from 'react';
import { User, Calendar, ArrowRight } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import PageHero from '@/components/PageHero';
import { fetchPublicCms, type PublicStory } from '@/lib/public-cms';
import CirclePanel, { CIRCLE_TONES } from '@/components/CirclePanel';
import styles from './StoriesPage.module.css';

const DonationModal = lazy(() => import('@/components/DonationModal'));

type Story = PublicStory;

// Stories without a cover photo borrow one of ours so every panel has a photo.
const FALLBACK_COVERS = ['/images/agr-photo-2.jpg', '/images/agr-photo-1.jpg', '/images/about-us.jpg', '/images/agr-photo-4.jpg'];

function StoryCard({ story, index }: { story: Story; index: number }) {
    const [expanded, setExpanded] = useState(false);
    const html = story.content || '';
    const plainText = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const excerpt = plainText.length > 150 ? `${plainText.slice(0, 150).replace(/\s+\S*$/, '')}…` : plainText;

    return (
        <article className={styles.storyBlock}>
            <CirclePanel
                image={story.image_url || FALLBACK_COVERS[index % FALLBACK_COVERS.length]}
                imageAlt={story.title}
                tone={CIRCLE_TONES[(index + 2) % CIRCLE_TONES.length]}
                side={index % 2 === 0 ? 'right' : 'left'}
                title={story.title}
                actions={(
                    <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
                        {expanded ? 'Show Less' : 'Read More'}
                    </button>
                )}
            >
                <div className={styles.circleMeta}>
                    <span><User size={13} /> {story.author || 'African Girl Rise'}</span>
                    <span><Calendar size={13} /> {formatDate(story.created_at)}</span>
                </div>
                {!expanded && excerpt && <p>{excerpt}</p>}
            </CirclePanel>

            {expanded && (
                <div className={styles.storyBody}>
                    <div className={styles.content} dangerouslySetInnerHTML={{ __html: html }} />
                    <button className={styles.readMoreBtn} onClick={() => setExpanded(false)}>
                        Show Less <ArrowRight size={14} className={styles.inlineIconTrailing} />
                    </button>
                </div>
            )}
        </article>
    );
}

export default function StoriesPage() {
    const [stories, setStories] = useState<Story[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isDonationModalOpen, setIsDonationModalOpen] = useState(false);

    useEffect(() => {
        let mounted = true;

        fetchPublicCms()
            .then((data) => {
                if (!mounted) return;
                setStories(data.stories);
                setError(null);
            })
            .catch(() => {
                if (!mounted) return;
                setStories([]);
                setError('Stories are temporarily unavailable.');
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });

        return () => {
            mounted = false;
        };
    }, []);

    return (
        <div className={styles.container}>
            <PageHero
                eyebrow="Voices of Change"
                title="Stories of Rise"
            />
            <section className={`${styles.storyGrid} ${styles.storyGridTopPad}`}>
                {loading ? (
                    <div className={styles.loadingState}>Loading stories...</div>
                ) : error ? (
                    <div className={styles.loadingState}>{error}</div>
                ) : stories.length === 0 ? (
                    <div className={styles.loadingState}>No published stories yet. Check back soon.</div>
                ) : (
                    <div className={styles.storyGridInner}>
                        {stories.map((story, index) => <StoryCard key={story.id} story={story} index={index} />)}
                    </div>
                )}
            </section>

            <section className={styles.ctaBanner}>
                <p className={styles.ctaBannerEyebrow}>Every Story Continues</p>
                <h2 className={styles.ctaBannerTitle}>Be the reason a girl <span className="text-gradient">writes her next chapter</span></h2>
                <button className="btn-premium" onClick={() => setIsDonationModalOpen(true)}>
                    Support a Story <ArrowRight size={18} className={styles.inlineIconTrailing} />
                </button>
            </section>

            {isDonationModalOpen && (
                <Suspense fallback={null}>
                    <DonationModal isOpen={isDonationModalOpen} onClose={() => setIsDonationModalOpen(false)} />
                </Suspense>
            )}
        </div>
    );
}
