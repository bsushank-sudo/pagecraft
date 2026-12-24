import { describe, expect, it } from 'vitest';
import {
  MAX_HISTORY,
  createInitialEditorState,
  editorReducer,
} from './editorStore';
import { createTemplateProject } from '../shared/templates';
import { TextElement } from '../shared/schema';

describe('editorStore', () => {
  it('supports undo/redo capped at MAX_HISTORY and clears future on new edit', () => {
    let state = createInitialEditorState(createTemplateProject('blank-canvas'));
    expect(state.isDirty).toBe(false);

    for (let i = 1; i <= MAX_HISTORY + 5; i++) {
      state = editorReducer(state, {
        type: 'UPDATE_META',
        patch: { title: `Title ${i}` },
      });
    }

    expect(state.isDirty).toBe(true);
    expect(state.historyPast.length).toBe(MAX_HISTORY);
    expect(state.project.meta.title).toBe(`Title ${MAX_HISTORY + 5}`);

    state = editorReducer(state, { type: 'UNDO' });
    expect(state.project.meta.title).toBe(`Title ${MAX_HISTORY + 4}`);
    expect(state.historyFuture.length).toBe(1);

    state = editorReducer(state, { type: 'REDO' });
    expect(state.project.meta.title).toBe(`Title ${MAX_HISTORY + 5}`);

    state = editorReducer(state, { type: 'UNDO' });
    state = editorReducer(state, { type: 'UPDATE_META', patch: { title: 'Fork' } });
    expect(state.historyFuture.length).toBe(0);

    state = editorReducer(state, { type: 'MARK_SAVED' });
    expect(state.isDirty).toBe(false);
  });

  it('refuses to delete the last remaining section', () => {
    const state = createInitialEditorState(createTemplateProject('blank-canvas'));
    const onlyId = state.project.sections[0].id;
    const next = editorReducer(state, { type: 'DELETE_SECTION', sectionId: onlyId });
    expect(next.project.sections.length).toBe(1);
    expect(next.project.sections[0].id).toBe(onlyId);
  });

  it('moves and duplicates sections cleanly', () => {
    let state = createInitialEditorState(createTemplateProject('digital-resume'));
    const firstId = state.project.sections[0].id;
    const secondId = state.project.sections[1].id;

    state = editorReducer(state, {
      type: 'MOVE_SECTION',
      sectionId: firstId,
      direction: 'down',
    });
    expect(state.project.sections[0].id).toBe(secondId);
    expect(state.project.sections[1].id).toBe(firstId);

    const beforeCount = state.project.sections.length;
    state = editorReducer(state, { type: 'DUPLICATE_SECTION', sectionId: secondId });
    expect(state.project.sections.length).toBe(beforeCount + 1);
  });

  it('switches section layout while preserving common heading, body, and image fields', () => {
    let state = createInitialEditorState(createTemplateProject('digital-resume'));
    const hero = state.project.sections[0];
    expect(hero.layout.type).toBe('hero-split');

    state = editorReducer(state, {
      type: 'SWITCH_SECTION_LAYOUT',
      sectionId: hero.id,
      layoutType: 'hero-centered',
    });
    const centered = state.project.sections[0].layout;
    expect(centered.type).toBe('hero-centered');
    if (centered.type === 'hero-centered') {
      expect(centered.slots.heading).toBe('Aarav Mehta');
      expect(centered.slots.body).toContain('creative tools');
    }

    state = editorReducer(state, {
      type: 'SWITCH_SECTION_LAYOUT',
      sectionId: hero.id,
      layoutType: 'quote-spotlight',
    });
    const quote = state.project.sections[0].layout;
    expect(quote.type).toBe('quote-spotlight');
    if (quote.type === 'quote-spotlight') {
      expect(quote.slots.quote).toBe('Aarav Mehta');
    }
  });

  it('adds, duplicates (offset +24), and reorders freeform elements', () => {
    let state = createInitialEditorState(createTemplateProject('blank-canvas'));
    const secId = state.project.sections[0].id;

    const el: TextElement = {
      id: 'el-a',
      kind: 'text',
      text: 'Hello',
      fontRole: 'body',
      fontSize: 28,
      fontWeight: 600,
      color: '#111111',
      align: 'left',
      x: 100,
      y: 120,
      width: 220,
      height: 60,
      rotation: 0,
      zIndex: 1,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
    };

    state = editorReducer(state, { type: 'ADD_ELEMENT', sectionId: secId, element: el });
    expect(state.selected).toEqual({ kind: 'element', sectionId: secId, elementId: 'el-a' });

    state = editorReducer(state, {
      type: 'DUPLICATE_ELEMENT',
      sectionId: secId,
      elementId: 'el-a',
    });
    const elements = state.project.sections[0].elements;
    expect(elements.length).toBe(2);
    expect(elements[1].x).toBe(124);
    expect(elements[1].y).toBe(144);
    expect(elements[1].id).not.toBe('el-a');

    state = editorReducer(state, {
      type: 'REORDER_ELEMENT',
      sectionId: secId,
      elementId: 'el-a',
      order: 'front',
    });
    const aAfter = state.project.sections[0].elements.find((e) => e.id === 'el-a')!;
    const bAfter = state.project.sections[0].elements.find((e) => e.id !== 'el-a')!;
    expect(aAfter.zIndex).toBeGreaterThan(bAfter.zIndex);
  });
});
