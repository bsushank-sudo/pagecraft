import { describe, expect, it } from 'vitest';
import { composeSharedCss, renderProjectHtml } from './renderHtml';
import { generateRuntimeJs } from './runtimeJs';
import { createTemplateProject, createDefaultSection } from '../shared/templates';

describe('static HTML exporter', () => {
  it('emits clean offline HTML with zero fetch calls and zero studio UI', () => {
    const project = createTemplateProject('digital-resume');
    const html = renderProjectHtml(project, { assetUrlMap: {} });

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('data-theme="warm-editorial"');
    expect(html).toContain('data-mode="scroll"');
    expect(html).toContain('./styles.css');
    expect(html).toContain('./app.js');
    expect(html).not.toContain('fetch(');
    expect(html).not.toContain('Export ZIP');
    expect(html).not.toContain('Edit this page');
  });

  it('escapes malicious script payloads across metadata, headings, and elements', () => {
    const project = createTemplateProject('blank-canvas');
    project.meta.title = `<script>alert("xss")</script>`;
    project.sections[0].elements.push({
      id: 'el-1',
      kind: 'text',
      text: '<img src=x onerror=alert(1)> **safe**',
      fontRole: 'body',
      fontSize: 24,
      fontWeight: 400,
      color: '#111111',
      align: 'left',
      x: 100,
      y: 100,
      width: 300,
      height: 80,
      rotation: 0,
      zIndex: 1,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'fade', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
    });
    project.sections[0].elements.push({
      id: 'el-btn',
      kind: 'button',
      label: 'Click <script>',
      action: { type: 'link', value: 'javascript:alert(1)' },
      style: 'solid',
      x: 100,
      y: 220,
      width: 200,
      height: 50,
      rotation: 0,
      zIndex: 2,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
    });

    const html = renderProjectHtml(project, { assetUrlMap: {} });
    expect(html).not.toContain('<script>alert("xss")</script>');
    expect(html).not.toContain('<img src=x onerror=alert(1)>');
    expect(html).not.toContain('javascript:alert(1)');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('<strong>safe</strong>');
  });

  it('injects only validated theme override colors as CSS variables', () => {
    const project = createTemplateProject('blank-canvas');
    project.meta.themeOverrides = {
      accentColor: '#ff0066',
      bgColor: 'bad;color:red',
    };
    const html = renderProjectHtml(project, { assetUrlMap: {} });
    expect(html).toContain('--pc-accent:#ff0066');
    expect(html).not.toContain('bad;color:red');
  });

  it('renders intro reveal overlay for Love Letter and omits when disabled', () => {
    const letter = createTemplateProject('love-letter');
    const letterHtml = renderProjectHtml(letter, { assetUrlMap: {} });
    expect(letterHtml).toContain('pc-reveal-overlay');
    expect(letterHtml).toContain('pc-envelope-flap');
    expect(letterHtml).toContain('data-mode="deck"');

    const resume = createTemplateProject('digital-resume');
    const resumeHtml = renderProjectHtml(resume, { assetUrlMap: {} });
    expect(resumeHtml).not.toContain('pc-reveal-overlay');
  });

  it('renders all 8 layouts and marks freeform elements with mobile roles', () => {
    const project = createTemplateProject('blank-canvas');
    project.sections = [
      createDefaultSection('hero-split'),
      createDefaultSection('hero-centered'),
      createDefaultSection('letter-card'),
      createDefaultSection('timeline'),
      createDefaultSection('grid-cards'),
      createDefaultSection('gallery'),
      createDefaultSection('quote-spotlight'),
      createDefaultSection('blank'),
    ];
    project.sections[7].elements.push({
      id: 'st-1',
      kind: 'sticker',
      stickerId: 'heart',
      color: '#db2777',
      x: 50,
      y: 50,
      width: 60,
      height: 60,
      rotation: 0,
      zIndex: 1,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'spring', durationMs: 500, delayMs: 0, hoverEffect: 'wiggle' },
    });
    project.sections[7].elements.push({
      id: 'tx-1',
      kind: 'text',
      text: 'Note',
      fontRole: 'body',
      fontSize: 22,
      fontWeight: 500,
      color: '#111111',
      align: 'left',
      x: 200,
      y: 120,
      width: 200,
      height: 60,
      rotation: 0,
      zIndex: 2,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'rise', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
    });

    const html = renderProjectHtml(project, { assetUrlMap: {} });
    expect(html).toContain('pc-layout-hero-split');
    expect(html).toContain('pc-layout-hero-centered');
    expect(html).toContain('pc-layout-letter-card');
    expect(html).toContain('pc-layout-timeline');
    expect(html).toContain('pc-layout-grid-cards');
    expect(html).toContain('pc-layout-gallery');
    expect(html).toContain('pc-layout-quote-spotlight');
    expect(html).toContain('pc-layout-blank');
    expect(html).toContain('data-mobile-role="decor"');
    expect(html).toContain('data-mobile-role="content"');
  });

  it('handles dangling goto-section button targets safely', () => {
    const project = createTemplateProject('blank-canvas');
    project.sections[0].elements.push({
      id: 'btn-dangling',
      kind: 'button',
      label: 'Missing Target',
      action: { type: 'goto-section', value: 'does-not-exist' },
      style: 'solid',
      x: 100,
      y: 100,
      width: 180,
      height: 50,
      rotation: 0,
      zIndex: 1,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
    });
    const html = renderProjectHtml(project, { assetUrlMap: {} });
    expect(html).toContain('Missing Target');
    expect(html).not.toContain('data-goto="does-not-exist"');
  });

  it('supports inline mode for srcDoc preview and composes shared CSS + zero-fetch runtime JS', () => {
    const project = createTemplateProject('digital-resume');
    const css = composeSharedCss();
    const js = generateRuntimeJs();
    expect(css).toContain('[data-theme=\'warm-editorial\']');
    expect(js).not.toContain('fetch(');
    expect(js).toContain('prefers-reduced-motion');
    expect(js).toContain('execCommand');

    const inlineHtml = renderProjectHtml(project, {
      assetUrlMap: {},
      inlineStyles: css,
      inlineScript: js,
    });
    expect(inlineHtml).toContain('<style>');
    expect(inlineHtml).toContain('<script>');
    expect(inlineHtml).not.toContain('href="./styles.css"');
  });
});
