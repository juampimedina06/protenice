import type { MetadataRoute } from 'next';
import { SEO_DESCRIPTION, SITE_NAME } from '@/config/seo';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} | Helado proteico artesanal`,
    short_name: SITE_NAME,
    description: SEO_DESCRIPTION,
    lang: 'es-AR',
    start_url: '/',
    display: 'standalone',
    background_color: '#0A1626',
    theme_color: '#0A1626',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
