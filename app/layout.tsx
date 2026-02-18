import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Loondry',
  description: 'Submit and track laundry orders',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Loondry',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#000000',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang='en'>
      <head>
        <link rel='apple-touch-icon' href='/icon-192x192.png' />

        <link
          rel='apple-touch-startup-image'
          media='screen and (device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)'
          href='splash-screen-x.png'
        />
        <link
          rel='apple-touch-startup-image'
          media='screen and (device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)'
          href='splash-screen-y.png'
        />
      </head>
      <body className='bg-black text-white selection:bg-blue-500/30 pt-8'>
        <main>{children}</main>
      </body>
    </html>
  );
}
