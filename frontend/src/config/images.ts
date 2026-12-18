export interface ImageEntry {
  src: string;
  alt: string;
  category: string;
}

export const IMAGES: Record<string, ImageEntry> = {
  'hero.main': {
    src: '/images/studio.jpg',
    alt: 'Creator filming in a modern content studio with lighting and camera setup',
    category: 'hero',
  },
  'hero.studio': {
    src: '/images/studio.jpg',
    alt: 'Modern creator production studio equipment and lighting',
    category: 'studio',
  },
  'category.cafe': {
    src: '/images/food.jpg',
    alt: 'Artisan cafe and restaurant food photography',
    category: 'Food & Cafe',
  },
  'category.fashion': {
    src: '/images/fashion.jpg',
    alt: 'Curated clothing rack and fashion boutique apparel',
    category: 'Fashion & Apparel',
  },
  'category.fitness': {
    src: '/images/fitness.jpg',
    alt: 'Strength and functional training fitness studio',
    category: 'Fitness & Wellness',
  },
  'category.travel': {
    src: '/images/travel.jpg',
    alt: 'Boutique resort and scenic travel hospitality destination',
    category: 'Hospitality & Travel',
  },
  'category.beauty': {
    src: '/images/beauty.jpg',
    alt: 'Clean beauty salon and skincare treatment studio',
    category: 'Beauty & Salon',
  },
};

export function resolveCampaignImage(key?: string | null, industry?: string | null): ImageEntry {
  if (key && IMAGES[key]) return IMAGES[key];
  const ind = (industry || '').toLowerCase();
  if (ind.includes('food') || ind.includes('cafe')) return IMAGES['category.cafe'];
  if (ind.includes('fashion') || ind.includes('apparel') || ind.includes('d2c')) return IMAGES['category.fashion'];
  if (ind.includes('fit') || ind.includes('gym')) return IMAGES['category.fitness'];
  if (ind.includes('travel') || ind.includes('hospitality') || ind.includes('hotel')) return IMAGES['category.travel'];
  if (ind.includes('beauty') || ind.includes('salon')) return IMAGES['category.beauty'];
  return IMAGES['hero.studio'];
}

export function resolveCreatorImage(avatarUrl?: string | null, niche?: string | null): ImageEntry {
  if (avatarUrl && avatarUrl.startsWith('/images/')) {
    return {
      src: avatarUrl,
      alt: `${niche || 'Creator'} portfolio highlight`,
      category: niche || 'Creator',
    };
  }
  const n = (niche || '').toLowerCase();
  if (n.includes('food')) return IMAGES['category.cafe'];
  if (n.includes('fashion')) return IMAGES['category.fashion'];
  if (n.includes('fit')) return IMAGES['category.fitness'];
  if (n.includes('travel')) return IMAGES['category.travel'];
  if (n.includes('beauty')) return IMAGES['category.beauty'];
  return IMAGES['hero.studio'];
}
