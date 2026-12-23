import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PROTENICE, helado proteico en Córdoba',
  description:
    'Helado proteico artesanal en Córdoba Capital, hecho con whey y leche. 30 g de proteína en cada pote de 1/4 kg.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-AR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Jersey+10&family=Space+Grotesk:wght@500;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
