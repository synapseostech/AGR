import { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, MapPin, X, ArrowRight } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import PageHero from '@/components/PageHero';
import TickerBanner from '@/components/TickerBanner';
import { fetchPublicCms, type PublicEvent } from '@/lib/public-cms';
import styles from './EventsPage.module.css';
import MediaVideo from '@/components/media/MediaVideo';

const DonationModal = lazy(() => import('@/components/DonationModal'));

type Event = PublicEvent;

function getProgressPercent(event: Event) { 
    if (!event.goal_amount) return 0; 
    return Math.min(Math.round((event.current_amount / event.goal_amount) * 100), 100); 
}

function EventCard({ evt, onClick }: { evt: Event; onClick: () => void }) {
    return (
        <div className={styles.eventCard} onClick={onClick}>
            <div className={styles.eventCover}>
                {evt.cover_image && <img src={evt.cover_image} alt={evt.title} />}
            </div>
            <div className={styles.eventCardBody}>
                <span className={`${styles.statusBadge} ${styles[evt.status]}`}>{evt.status}</span>
                <h3 className={styles.eventTitle}>{evt.title}</h3>
                <div className={styles.eventDate}><Calendar size={14} /> {formatDate(evt.event_date)}</div>
                {evt.location && <div className={styles.eventLocation}><MapPin size={14} /> {evt.location}</div>}
                <p className={styles.eventDescription}>
                    {evt.description
                        ? `${evt.description.slice(0, 120)}${evt.description.length > 120 ? '...' : ''}`
                        : 'Event details coming soon.'}
                </p>
                <div className={styles.tapHint}>View Details <ArrowRight size={14} /></div>
            </div>
        </div>
    );
}

function EventDetailModal({ event, onClose, onDonate }: { event: Event | null; onClose: () => void; onDonate: (e: Event) => void }) {
    useEffect(() => {
        if (!event) return;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = 'unset'; };
    }, [event]);

    if (!event) return null;
    const pct = getProgressPercent(event);

    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <button className={styles.modalClose} onClick={onClose} aria-label="Close"><X size={24} /></button>
                <div className={styles.modalCover}>
                    {event.cover_image && <img src={event.cover_image} alt={event.title} className={styles.modalImg} />}
                </div>
                <div className={styles.modalBody}>
                    <span className={`${styles.statusBadge} ${styles[event.status]}`}>{event.status}</span>
                    <h2 className={styles.modalTitle}>{event.title}</h2>
                    <div className={styles.modalMeta}>
                        <span className={styles.modalMetaItem}><Calendar size={18} /> {formatDate(event.event_date)}</span>
                        {event.location && <span className={styles.modalMetaItem}><MapPin size={18} /> {event.location}</span>}
                    </div>
                    <p className={`${styles.modalDescription} ${styles.modalDescriptionLarge}`}>{event.description || 'Event details coming soon.'}</p>

                    {event.gallery && event.gallery.length > 0 && (
                        <div className={styles.eventGallery}>
                            <h3 className={styles.eventGalleryTitle}>Gallery</h3>
                            <div className={styles.eventGalleryGrid}>
                                {event.gallery.map((item) => (
                                    <figure key={item.id} className={styles.eventGalleryItem}>
                                        {item.type === 'video' ? (
                                            <MediaVideo src={item.url} className={styles.eventGalleryMedia} />
                                        ) : (
                                            <img src={item.url} alt={item.description || event.title} className={styles.eventGalleryMedia} loading="lazy" />
                                        )}
                                        {item.description && <figcaption>{item.description}</figcaption>}
                                    </figure>
                                ))}
                            </div>
                        </div>
                    )}
                    
                    {event.goal_amount > 0 && (
                        <div className={styles.modalGoal}>
                            <span className={styles.modalGoalLabel}>FUNDRAISING PROGRESS</span>
                            <div className={styles.modalProgressRow}>
                                <span>{pct}% Towards Goal</span>
                            </div>
                            <progress className={styles.progressBar} value={pct} max={100} />
                        </div>
                    )}

                    {event.status !== 'completed' && (
                        <button className={`btn-premium ${styles.modalDonateBtn}`} onClick={() => onDonate(event)}>
                            Donate to Event
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function EventsPage() {
    const [events, setEvents] = useState<Event[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
    const [donationTarget, setDonationTarget] = useState<Event | null>(null);

    useEffect(() => {
        let mounted = true;

        fetchPublicCms()
            .then((data) => {
                if (!mounted) return;
                setEvents(data.events);
                setError(null);
            })
            .catch(() => {
                if (!mounted) return;
                setEvents([]);
                setError('Events are temporarily unavailable.');
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });

        return () => {
            mounted = false;
        };
    }, []);

    const upcoming = events.filter(e => e.status === 'upcoming');
    const completed = events.filter(e => e.status === 'completed');

    return (
        <div className={styles.container}>
            <PageHero
                eyebrow="Our Calendar"
                title="Moments of Impact"
            />
            <TickerBanner accent="teal" />
            <section className={`${styles.eventSection} ${styles.eventSectionPad}`}>
                {loading ? (
                    <div className={styles.loadingEvents}>Loading events...</div>
                ) : error ? (
                    <div className={styles.loadingEvents}>{error}</div>
                ) : upcoming.length === 0 && completed.length === 0 ? (
                    <div className={styles.loadingEvents}>No published events yet. Check back soon.</div>
                ) : (
                    <>
                        {upcoming.length > 0 && (
                            <div className={styles.sectionMarginTop}>
                                <h2 className={styles.sectionHeading}>Upcoming</h2>
                                <div className={styles.eventGrid}>
                                    {upcoming.map(evt => <EventCard key={evt.id} evt={evt} onClick={() => setSelectedEvent(evt)} />)}
                                </div>
                            </div>
                        )}

                        {completed.length > 0 && (
                            <div className={styles.sectionMarginTop}>
                                <h2 className={styles.sectionHeading}>Past Impact</h2>
                                <div className={styles.eventGrid}>
                                    {completed.map(evt => <EventCard key={evt.id} evt={evt} onClick={() => setSelectedEvent(evt)} />)}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </section>

            {selectedEvent && createPortal(
                <EventDetailModal 
                    event={selectedEvent} 
                    onClose={() => setSelectedEvent(null)} 
                    onDonate={evt => { setSelectedEvent(null); setDonationTarget(evt); }} 
                />, 
                document.body
            )}

            {donationTarget && (
                <Suspense fallback={null}>
                    <DonationModal 
                        isOpen={Boolean(donationTarget)} 
                        onClose={() => setDonationTarget(null)} 
                        eventId={donationTarget.id} 
                        eventTitle={donationTarget.title} 
                    />
                </Suspense>
            )}
        </div>
    );
}
