'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useBallisticsDataset } from '../../features/dataset/useBallisticsDataset.js';

const isEditing = (element) =>
  Boolean(
    element &&
      (element.tagName === 'INPUT' ||
        element.tagName === 'SELECT' ||
        element.tagName === 'TEXTAREA' ||
        element.isContentEditable),
  );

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

export function AppHotkeys() {
  const router = useRouter();
  const pathname = usePathname() ?? '/';
  const { dataset } = useBallisticsDataset();

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        isEditing(event.target)
      ) {
        return;
      }

      const targetIds = dataset?.targetIds ?? [];
      const currentTargetId = readTargetId(pathname);
      const currentIndex = currentTargetId
        ? targetIds.indexOf(currentTargetId)
        : -1;

      switch (event.key) {
        case '1':
          router.push('/');
          break;

        case '2': {
          if (currentIndex >= 0) {
            break;
          }

          if (targetIds[0]) {
            router.push(
              `/target/${encodeURIComponent(
                targetIds[0],
              )}`,
            );
          }
          break;
        }

        case '3':
          router.push('/statistics');
          break;

        case 'ArrowLeft': {
          const previousTargetId =
            currentIndex > 0
              ? targetIds[currentIndex - 1]
              : null;

          if (previousTargetId) {
            event.preventDefault();
            router.push(
              `/target/${encodeURIComponent(
                previousTargetId,
              )}`,
            );
          }
          break;
        }

        case 'ArrowRight': {
          const nextTargetId =
            currentIndex >= 0 &&
            currentIndex < targetIds.length - 1
              ? targetIds[currentIndex + 1]
              : null;

          if (nextTargetId) {
            event.preventDefault();
            router.push(
              `/target/${encodeURIComponent(
                nextTargetId,
              )}`,
            );
          }
          break;
        }

        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener(
        'keydown',
        handleKeyDown,
      );
    };
  }, [dataset, pathname, router]);

  return null;
}
