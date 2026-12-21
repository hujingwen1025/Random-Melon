import type { Metadata, Viewport } from 'next';
import '@fontsource/gabarito/800.css';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/700.css';
import './globals.css';
export const metadata:Metadata={title:'Random Melon',description:'A little input. A different possibility. Random outcomes stirred by strangers.',applicationName:'Random Melon',appleWebApp:{capable:true,title:'Random Melon',statusBarStyle:'default'}};
export const viewport:Viewport={themeColor:'#124b35'};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
