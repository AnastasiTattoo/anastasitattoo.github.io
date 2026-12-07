import type { Metadata, Viewport } from 'next';
import Nav from '@/components/Nav/Nav';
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
    <html lang="en">
      <head>
        <meta httpEquiv="Permissions-Policy" content="interest-cohort=()" />
      </head>
      <body>
        <DataStoreProvider>
          <div className={styles.root}>
            <Nav />
            <main className={styles.main}>{children}</main>
          </div>
        </DataStoreProvider>
      </body>
    </html>
  );
}
