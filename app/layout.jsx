import '@/styles/base.scss';
import styles from '@/styles/app.module.scss';
import { AppHeaderWidget } from '@/widgets/app-header/AppHeaderWidget.jsx';
import { AppHotkeys } from '@/widgets/app-hotkeys/AppHotkeys.jsx';
import { Providers } from './providers.jsx';

export const metadata = {
  title: 'Кластеризация точек на мишенном поле',
  description:
    'Пространственный анализ точек падения и локальная кластеризация',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru">
      <body>
        <Providers>
          <div className={styles.root}>
            <AppHeaderWidget />
            <AppHotkeys />
            {children}
          </div>
        </Providers>
      </body>
    </html>
  );
}
