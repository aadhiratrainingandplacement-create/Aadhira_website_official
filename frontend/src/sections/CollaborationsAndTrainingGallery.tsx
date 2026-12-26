import React, { useState, useEffect } from 'react';
import { getPublicGallery } from '../services/api';
import {
  HorizontalScrollGallery,
  type HorizontalGalleryPhoto,
} from '../components/HorizontalScrollGallery';
import fallbackImg1 from '../assets/hero/kailash-college-training.webp';
import fallbackImg2 from '../assets/hero/classroom-training.webp';
import fallbackImg3 from '../assets/hero/sri-kailash-recruitment-batch.webp';
import fallbackImg4 from '../assets/hero/institutional-seminar-hall.webp';

const DEFAULT_ABOUT_PHOTOS: HorizontalGalleryPhoto[] = [
  {
    id: 'default-about-1',
    src: fallbackImg1,
    title: 'Kailash College Training Cohort',
    alt: 'College collaboration training cohort with Aadhira instructors',
  },
  {
    id: 'default-about-2',
    src: fallbackImg2,
    title: 'Classroom Technical Training',
    alt: 'Practical technical training session conducted for students with laptops',
  },
  {
    id: 'default-about-3',
    src: fallbackImg3,
    title: 'Sri Kailash Recruitment Batch',
    alt: 'Campus collaboration and recruitment training batch at Sri Kailash College',
  },
  {
    id: 'default-about-4',
    src: fallbackImg4,
    title: 'Placement Orientation Seminar',
    alt: 'Student assembly and placement orientation program in college auditorium',
  },
];

export const CollaborationsAndTrainingGallery: React.FC = () => {
  const [photos, setPhotos] = useState<HorizontalGalleryPhoto[]>(DEFAULT_ABOUT_PHOTOS);

  useEffect(() => {
    let active = true;
    getPublicGallery('about')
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
        // Keep built-in fallback images if gallery API is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <HorizontalScrollGallery
      id="collaborations-training-gallery"
      badge="CAMPUS GALLERY"
      title="Collaborations & Training Gallery"
      description="Highlights from our collaborations with colleges and moments captured during conducted courses and hands-on training sessions."
      photos={photos}
      sectionClassName="bg-surface-subtle border-y border-border-subtle"
    />
  );
};
