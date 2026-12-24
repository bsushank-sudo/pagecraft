import { describe, expect, it } from 'vitest';
import {
  allocateUniqueFilename,
  collectReferencedAssetIds,
  computeScaledDimensions,
  validateImageFile,
} from './assetStore';
import { Project } from '../shared/schema';

describe('assetStore helpers', () => {
  it('scales oversized dimensions proportionally while preserving small ones', () => {
    expect(computeScaledDimensions(3200, 1600, 1600)).toEqual({
      width: 1600,
      height: 800,
      scaled: true,
    });
    expect(computeScaledDimensions(1200, 2400, 1600)).toEqual({
      width: 800,
      height: 1600,
      scaled: true,
    });
    expect(computeScaledDimensions(800, 600, 1600)).toEqual({
      width: 800,
      height: 600,
      scaled: false,
    });
  });

  it('slugifies and deduplicates filenames cleanly', () => {
    const used = new Set<string>();
    expect(allocateUniqueFilename('photo.png', used)).toBe('photo.png');
    expect(allocateUniqueFilename('photo.png', used)).toBe('photo-2.png');
    expect(allocateUniqueFilename('photo.png', used)).toBe('photo-3.png');
    expect(allocateUniqueFilename('My Résumé (1).JPG', used)).toBe('my-resume-1.jpg');
  });

  it('validates allowed image MIME types and gives friendly HEIC errors', () => {
    expect(validateImageFile({ name: 'a.png', type: 'image/png', size: 1024 }).ok).toBe(true);
    expect(validateImageFile({ name: 'a.jpg', type: 'image/jpeg', size: 1024 }).ok).toBe(true);
    expect(validateImageFile({ name: 'a.webp', type: 'image/webp', size: 1024 }).ok).toBe(true);
    expect(validateImageFile({ name: 'a.gif', type: 'image/gif', size: 1024 }).ok).toBe(true);
    expect(validateImageFile({ name: 'a.svg', type: 'image/svg+xml', size: 1024 }).ok).toBe(true);

    const heic = validateImageFile({ name: 'IMG_001.HEIC', type: 'image/heic', size: 2000 });
    expect(heic.ok).toBe(false);
    if (!heic.ok) {
      expect(heic.error).toMatch(/HEIC/i);
      expect(heic.error).toMatch(/PNG|JPG|WebP/i);
    }

    expect(validateImageFile({ name: 'doc.pdf', type: 'application/pdf', size: 500 }).ok).toBe(
      false
    );
    expect(
      validateImageFile({ name: 'huge.png', type: 'image/png', size: 26 * 1024 * 1024 }).ok
    ).toBe(false);
  });

  it('collects all referenced asset IDs across layouts and freeform elements', () => {
    const project: Project = {
      version: '1.0',
      meta: {
        title: 'Test',
        description: '',
        faviconEmoji: '✨',
        themeId: 'warm-editorial',
        playbackMode: 'scroll',
        deckTransition: 'slide',
        ambientEffect: 'none',
        enableParallax: false,
        showProgressBar: true,
      },
      introReveal: {
        enabled: false,
        style: 'envelope',
        headline: '',
        subtext: '',
        buttonLabel: 'Open',
      },
      sections: [
        {
          id: 's1',
          name: 'Hero',
          stageHeight: 'standard',
          layout: {
            type: 'hero-split',
            slots: {
              eyebrow: '',
              heading: 'Hi',
              body: '',
              ctaLabel: '',
              ctaAction: { type: 'link', value: '' },
              portraitAssetId: 'img-hero',
            },
          },
          elements: [
            {
              id: 'e1',
              kind: 'image',
              assetId: 'img-el',
              alt: 'Note photo',
              fit: 'cover',
              borderRadius: 8,
              frameStyle: 'polaroid',
              x: 0,
              y: 0,
              width: 200,
              height: 200,
              rotation: 0,
              zIndex: 1,
              opacity: 1,
              parallaxSpeed: 0,
              animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
            },
          ],
        },
        {
          id: 's2',
          name: 'Cards',
          stageHeight: 'standard',
          layout: {
            type: 'grid-cards',
            slots: {
              eyebrow: '',
              heading: '',
              items: [
                {
                  id: 'c1',
                  title: 'Card',
                  subtitle: '',
                  description: '',
                  tags: [],
                  imageAssetId: 'img-card',
                },
              ],
            },
          },
          elements: [],
        },
        {
          id: 's3',
          name: 'Gallery',
          stageHeight: 'standard',
          layout: {
            type: 'gallery',
            slots: {
              eyebrow: '',
              heading: '',
              items: [{ id: 'g1', imageAssetId: 'img-gal', caption: '', alt: '' }],
            },
          },
          elements: [],
        },
      ],
    };

    const refs = collectReferencedAssetIds(project);
    expect([...refs].sort()).toEqual(['img-card', 'img-el', 'img-gal', 'img-hero']);
  });
});
