import type { Metadata, Viewport } from 'next';
import Footer from '@/components/Footer/Footer';
import Header from '@/components/Header/Header';
import { fontVariables } from '@/lib/fonts';
import { DataStoreProvider } from '@/store/DataStore';
import './globals.scss';
import styles from './layout.module.scss';

export const metadata: Metadata = {
  title: 'Anastasi Tattoo',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={fontVariables}>
      <head>
        <meta httpEquiv="Permissions-Policy" content="interest-cohort=()" />
      </head>
      <body>
        <DataStoreProvider>
          <div className={styles.root}>
            <Header />
            <main className={styles.main}>{children}</main>
            <Footer />
          </div>
        </DataStoreProvider>
      </body>
    </html>
  );
}
