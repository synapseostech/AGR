/**
 * The six programmes shown on /programs, with their built-in photos.
 * Admins can replace any photo from Admin → Program Photos; the choice is
 * stored in the site_images table under programPhotoKey(id).
 */
export type ProgramPhoto = {
    id: string;
    number: string;
    title: string;
    defaultImage: string;
    alt: string;
};

export const PROGRAM_PHOTOS: ProgramPhoto[] = [
    { id: 'rise-rooms', number: '01', title: 'The Rise Room Initiative', defaultImage: '/images/agr-photo-1.jpg', alt: 'Girls together in a Rise Room' },
    { id: 'academic-rescue', number: '02', title: 'Academic Rescue Program', defaultImage: '/images/agr-photo-3.jpg', alt: 'Educational support session' },
    { id: 'leadership-life-skills', number: '03', title: 'Leadership & Life Skills Program', defaultImage: '/images/program-3.jpg', alt: 'Girls learning practical skills' },
    { id: 'health-wellness', number: '04', title: 'Health & Wellness Program', defaultImage: '/images/worthy-dream.jpg', alt: 'A girl rising with confidence' },
    { id: 'future-pathways', number: '05', title: 'Future Pathways Program', defaultImage: '/images/agr-photo-4.jpg', alt: 'Mentorship session' },
    { id: 'rise-brothers', number: '06', title: 'Rise Brothers', defaultImage: '/images/programs/rise-brothers/rise-brothers-1.jpg', alt: 'Rise Brothers session' },
];

export function programPhotoKey(id: string) {
    return `program:${id}`;
}

/** The admin's photo for a programme if one is set, otherwise the built-in one. */
export function resolveProgramPhoto(id: string, siteImages: Record<string, string> = {}) {
    const program = PROGRAM_PHOTOS.find((p) => p.id === id);
    return {
        src: siteImages[programPhotoKey(id)] || program?.defaultImage || '/images/hero-bg.jpg',
        alt: program?.alt || 'African Girl Rise programme',
    };
}
