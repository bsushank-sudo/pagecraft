import { describe, expect, it } from 'vitest';
import {
  STARTER_TEMPLATES,
  createDefaultSection,
  createTemplateProject,
} from './templates';
import { LayoutType, validateProject } from './schema';

describe('starter templates', () => {
  it('defines all 5 starter templates with valid schemas', () => {
    expect(STARTER_TEMPLATES.map((t) => t.id)).toEqual([
      'digital-resume',
      'love-letter',
      'mini-portfolio',
      'event-invite',
      'blank-canvas',
    ]);

    for (const tpl of STARTER_TEMPLATES) {
      const project = tpl.create();
      const result = validateProject(project);
      expect(result.ok, `Template ${tpl.id} failed validation`).toBe(true);
    }
  });

  it('configures Digital Resume and Love Letter per the design spec', () => {
    const resume = createTemplateProject('digital-resume');
    expect(resume.meta.themeId).toBe('warm-editorial');
    expect(resume.meta.playbackMode).toBe('scroll');
    expect(resume.sections.some((s) => s.layout.type === 'timeline')).toBe(true);
    expect(resume.sections.some((s) => s.layout.type === 'grid-cards')).toBe(true);
    expect(resume.sections.some((s) => s.elements.length > 0)).toBe(true);

    const letter = createTemplateProject('love-letter');
    expect(letter.meta.themeId).toBe('soft-romantic');
    expect(letter.meta.playbackMode).toBe('deck');
    expect(letter.introReveal.enabled).toBe(true);
    expect(letter.introReveal.style).toBe('envelope');
    expect(letter.meta.ambientEffect).toBe('petals');
  });

  it('produces fresh independent IDs on repeated calls', () => {
    const a = createTemplateProject('digital-resume');
    const b = createTemplateProject('digital-resume');
    expect(a.sections[0].id).not.toBe(b.sections[0].id);
  });

  it('creates valid default sections for all 8 layout types', () => {
    const layouts: LayoutType[] = [
      'hero-split',
      'hero-centered',
      'letter-card',
      'timeline',
      'grid-cards',
      'gallery',
      'quote-spotlight',
      'blank',
    ];
    for (const lt of layouts) {
      const sec = createDefaultSection(lt);
      expect(sec.layout.type).toBe(lt);
      expect(sec.stageHeight).toBe('standard');
      expect(Array.isArray(sec.elements)).toBe(true);
    }
  });
});
