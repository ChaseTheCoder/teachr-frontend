'use client'

import React, { useEffect } from 'react';

declare global {
  interface Window {
    adsbygoogle: unknown[];
  }
}

// The adsbygoogle.js loader is included once in app/layout.tsx.
// Inline <script> tags rendered by a component never execute, so the slot is filled from an effect instead.
const FeedAd: React.FC = () => {
  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {
      // ad blockers or a slot that was already filled
      console.error('AdSense push failed:', e);
    }
  }, []);

  return (
    <ins className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-format="fluid"
        data-ad-layout-key="-gu+2+s-57+8q"
        data-ad-client="ca-pub-6866843689498036"
        data-ad-slot="6983473682"></ins>
  );
};

export default FeedAd;
