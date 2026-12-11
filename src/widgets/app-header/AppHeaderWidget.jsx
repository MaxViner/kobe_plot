'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChartColumn,
  EyeOff,
  Grid3x3,
  Radar,
  Settings2,
  X,
} from 'lucide-react';
import { SceneSettingsMenu } from '../scenesettingpanel/SceneSettingsMenu.jsx';
import { ClusteringSettingsMenu } from '../clustering-settings-menu/ClusteringSettingsMenu.jsx';
import { TargetNavigation } from '../../components/data/tst/parts/TargetNavigation.jsx';
import { useBallisticsDataset } from '../../features/dataset/useBallisticsDataset.js';
import { useGridSettingsStore } from '../../stores/useGridSettingsStore.js';
import { useClusteringSettingsStore } from '../../stores/useClusteringSettingsStore.js';
import {
  selectTotalExcludedCount,
  useExcludedShotsStore,
} from '../../stores/useExcludedShotsStore.js';
import styles from './AppHeaderWidget.module.scss';

const getNavItems = (targetId) => [
  {
    href: '/',
    label: 'Панорама',
    icon: <Grid3x3 size={16} />,
    isActive: (pathname) => pathname === '/',
  },
  {
    href: targetId
      ? `/target/${encodeURIComponent(targetId)}`
      : '/target',
    label: 'Мишень',
    icon: <Radar size={16} />,
    isActive: (pathname) =>
      pathname.startsWith('/target'),
  },
  {
    href: '/statistics',
    label: 'Статистика',
    icon: <ChartColumn size={16} />,
    isActive: (pathname) =>
      pathname.startsWith('/statistics'),
  },
];

const readTargetId = (pathname) => {
  if (!pathname.startsWith('/target/')) {
    return null;
  }

  const rawTargetId = pathname
    .split('/')
    .filter(Boolean)[1];

  if (!rawTargetId) {
    return null;
  }

  try {
    return decodeURIComponent(rawTargetId);
  } catch {
    return rawTargetId;
  }
};

export function AppHeaderWidget() {
  const pathname = usePathname() ?? '/';
  const router = useRouter();

  const [isMobileSettingsOpen, setIsMobileSettingsOpen] =
    useState(false);

  const { dataset } = useBallisticsDataset();

  const gridSettings = useGridSettingsStore();
  const updateGridSettings = useGridSettingsStore(
    (state) => state.updateGridSettings,
  );

  const clusteringSettings =
    useClusteringSettingsStore();
  const updateClusteringSettings =
    useClusteringSettingsStore(
      (state) => state.updateClusteringSettings,
    );

  const excludedCount = useExcludedShotsStore(
    selectTotalExcludedCount,
  );

  const currentTargetId = readTargetId(pathname);

  const targetIds = dataset?.targetIds ?? [];
  const currentIndex = currentTargetId
    ? targetIds.indexOf(currentTargetId)
    : -1;

  const previousTargetId =
    currentIndex > 0
      ? targetIds[currentIndex - 1]
      : null;

  const nextTargetId =
    currentIndex >= 0 &&
    currentIndex < targetIds.length - 1
      ? targetIds[currentIndex + 1]
      : null;

  const navItems = getNavItems(
    currentIndex >= 0 ? currentTargetId : null,
  );

  useEffect(() => {
    if (!isMobileSettingsOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMobileSettingsOpen(false);
      }
    };

    document.addEventListener(
      'keydown',
      handleKeyDown,
    );

    return () => {
      document.removeEventListener(
        'keydown',
        handleKeyDown,
      );
    };
  }, [isMobileSettingsOpen]);

  const isTargetMode = pathname.startsWith('/target');

  const openTarget = (targetId) => {
    if (!targetId) {
      return;
    }

    router.push(
      `/target/${encodeURIComponent(targetId)}`,
    );
  };

  return (
    <header className={styles.header}>
      <div className={styles.headerTop}>
        <div className={styles.branding}>
          <h1 className={styles.title}>
            Кластеризация точек на мишенном поле
          </h1>

          <p className={styles.subtitle}>
            Пространственный анализ точек падения и
            локальная кластеризация
          </p>
        </div>

        <div className={styles.desktopActions}>
          {excludedCount > 0 && (
            <span
              className={styles.excludedBadge}
              title="Точек исключено из расчёта"
            >
              <EyeOff size={13} />
              {excludedCount}
            </span>
          )}

          <SceneSettingsMenu
            settings={gridSettings}
            onChange={updateGridSettings}
          />

          <ClusteringSettingsMenu
            settings={clusteringSettings}
            onChange={updateClusteringSettings}
          />
        </div>

        <button
          type="button"
          className={styles.mobileSettingsButton}
          onClick={() =>
            setIsMobileSettingsOpen(true)
          }
          aria-label="Открыть настройки"
        >
          <Settings2 size={18} />
        </button>
      </div>

      {isTargetMode &&
        currentTargetId &&
        currentIndex >= 0 && (
          <div className={styles.mobileNavigation}>
            <TargetNavigation
              targetId={currentTargetId}
              currentIndex={currentIndex}
              totalCount={targetIds.length}
              previousTargetId={previousTargetId}
              nextTargetId={nextTargetId}
              canGoPrevious={Boolean(previousTargetId)}
              canGoNext={Boolean(nextTargetId)}
              onBack={() => router.push('/')}
              onSelectTarget={openTarget}
            />
          </div>
        )}

      <nav
        className={styles.switcher}
        aria-label="Переключение режима просмотра"
      >
        {navItems.map(({ href, label, icon, isActive }) => {
          const active = isActive(pathname);

          return (
            <Link
              key={label}
              href={href}
              className={[
                styles.modeButton,
                active ? styles.modeButtonActive : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-current={active ? 'page' : undefined}
            >
              {icon}
              {label}
            </Link>
          );
        })}
      </nav>

      {isMobileSettingsOpen && (
        <div
          className={styles.mobileSettingsOverlay}
          role="dialog"
          aria-modal="true"
          aria-label="Настройки"
        >
          <div
            className={styles.mobileSettingsPanel}
          >
            <div
              className={
                styles.mobileSettingsHeader
              }
            >
              <span>Настройки</span>

              <button
                type="button"
                className={
                  styles.mobileSettingsClose
                }
                onClick={() =>
                  setIsMobileSettingsOpen(false)
                }
                aria-label="Закрыть настройки"
              >
                <X size={18} />
              </button>
            </div>

            <div
              className={
                styles.mobileSettingsContent
              }
            >
              <SceneSettingsMenu
                settings={gridSettings}
                onChange={updateGridSettings}
              />

              <ClusteringSettingsMenu
                settings={clusteringSettings}
                onChange={
                  updateClusteringSettings
                }
              />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
