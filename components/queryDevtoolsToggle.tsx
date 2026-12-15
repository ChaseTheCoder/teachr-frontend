'use client'

import React, { useEffect, useState } from 'react';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

const STORAGE_KEY = 'teachr-query-devtools-visible';

// Query devtools stay hidden (so they don't cover the mobile nav while testing) until
// Alt+Shift+D (Option+Shift+D on Mac) is pressed; the choice persists across reloads.
// ReactQueryDevtools renders nothing in production builds, so this is dev-only either way.
export default function QueryDevtoolsToggle() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(localStorage.getItem(STORAGE_KEY) === 'true');

    const handleKeyDown = (event: KeyboardEvent) => {
      // event.code, not event.key: on Mac, Option changes the typed character
      if (event.altKey && event.shiftKey && event.code === 'KeyD') {
        event.preventDefault();
        setVisible((prev) => {
          localStorage.setItem(STORAGE_KEY, String(!prev));
          return !prev;
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return visible ? <ReactQueryDevtools /> : null;
}
