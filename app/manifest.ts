import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Random Melon',
    short_name: 'Random Melon',
    description: 'Random outcomes stirred by strangers.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#124b35',
    theme_color: '#124b35',
    icons: [
      {src:'/icons/random-melon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
      {src:'/icons/random-melon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
      {src:'/icons/random-melon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
    ],
  };
}
