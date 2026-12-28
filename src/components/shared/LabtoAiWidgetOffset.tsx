'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Positions the labtoai floating chat launcher on the bottom-left and keeps it
 * above MobileBottomNav (and above the sticky apply bar on /jobs/[id]) on mobile viewports.
 */
export default function LabtoAiWidgetOffset() {
  const pathname = usePathname();
  const hasJobStickyBar = Boolean(pathname && /^\/jobs\/[^/]+/.test(pathname) && ![
    '/jobs/bachelor-degree',
    '/jobs/diploma-pass',
    '/jobs/hsc-pass',
    '/jobs/jsc-pass',
    '/jobs/masters-degree',
    '/jobs/no-experience',
    '/jobs/ssc-pass',
  ].includes(pathname));

  useEffect(() => {
    const STYLE_ID = 'cs-labtoai-mobile-offset';
    const HOST_ID = 'ai-shopping-widget-host';
    const mobileBottom = hasJobStickyBar ? '156px' : '82px';

    const applyOffset = (): boolean => {
      const host = document.getElementById(HOST_ID);
      const shadow = host?.shadowRoot;
      if (!shadow) return false;

      let style = shadow.getElementById(STYLE_ID) as HTMLStyleElement | null;
      if (!style) {
        style = document.createElement('style');
        style.id = STYLE_ID;
        shadow.appendChild(style);
      }
      style.textContent = `
        #ai-shopping-widget-container > div {
          left: 16px !important;
          right: auto !important;
        }
        @media (max-width: 767px) {
          #ai-shopping-widget-container > div {
            bottom: calc(${mobileBottom} + env(safe-area-inset-bottom, 0px)) !important;
            left: 10px !important;
            right: auto !important;
            opacity: 0.92;
          }
          #ai-shopping-widget-container button {
            width: 44px !important;
            height: 44px !important;
            min-width: 44px !important;
            min-height: 44px !important;
          }
        }
      `;
      return true;
    };

    if (applyOffset()) return;

    const observer = new MutationObserver(() => {
      if (applyOffset()) {
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    const interval = window.setInterval(() => {
      if (applyOffset()) {
        window.clearInterval(interval);
        observer.disconnect();
      }
    }, 300);
    const timeout = window.setTimeout(() => {
      window.clearInterval(interval);
      observer.disconnect();
    }, 15000);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
      observer.disconnect();
    };
  }, [hasJobStickyBar]);

  return null;
}
