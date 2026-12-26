import React, { useState, useEffect } from 'react';
import { getPublicGallery } from '../services/api';
import {
  HorizontalScrollGallery,
  type HorizontalGalleryPhoto,
} from '../components/HorizontalScrollGallery';
import fallbackMouImg from '../assets/hero/mou-signing-ceremony.webp';

const DEFAULT_MOU_PHOTOS: HorizontalGalleryPhoto[] = [
  {
    id: 'default-mou-1',
    src: fallbackMouImg,
    title: 'Institutional MoU Signing Ceremony',
    alt: 'Institutional partnership MoU signing ceremony with collegiate leadership',
  },
];

export const MouSignUps: React.FC = () => {
  const [photos, setPhotos] = useState<HorizontalGalleryPhoto[]>(DEFAULT_MOU_PHOTOS);

  useEffect(() => {
    let active = true;
    getPublicGallery('mou')
      .then((items) => {
        if (!active || items.length === 0) return;
        setPhotos(
          items.map((item) => ({
            id: item.id,
            src: item.src,
            alt: item.alt_text,
            title: item.title,
          }))
        );
      })
      .catch(() => {
        // Keep built-in fallback image if gallery API is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <HorizontalScrollGallery
      id="mou-sign-ups"
      badge="INSTITUTIONAL PARTNERSHIPS"
      title="MoU Sign Ups"
      description="Formal collaborations with colleges and universities to bring structured training, mentorship, and placement readiness to campus."
      photos={photos}
      sectionClassName="bg-white border-t border-border-subtle"
    />
  );
};
