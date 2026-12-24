import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Inspector } from './Inspector';
import { MarkdownField } from './MarkdownField';
import { createInitialEditorState } from '../editorStore';
import { createTemplateProject } from '../../shared/templates';

describe('Inspector', () => {
  it('renders page theme presets, overrides, mode, ambient, and reveal controls when page selected', () => {
    const state = createInitialEditorState(createTemplateProject('digital-resume'));
    const dispatch = vi.fn();
    render(
      <Inspector
        state={state}
        dispatch={dispatch}
        assets={new Map()}
        activeSectionId={state.project.sections[0].id}
        onPickImage={vi.fn()}
        onReplayMotion={vi.fn()}
      />
    );

    expect(screen.getByText('Warm Editorial')).toBeInTheDocument();
    expect(screen.getByText('Midnight Keynote')).toBeInTheDocument();
    expect(screen.getByText('Soft Romantic')).toBeInTheDocument();
    expect(screen.getByText('Retro Scrapbook')).toBeInTheDocument();
    expect(screen.getByText('Swiss Minimal')).toBeInTheDocument();
    expect(screen.getByText('Neo-Brutalist')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Soft Romantic'));
    expect(dispatch).toHaveBeenCalledWith({
      type: 'UPDATE_META',
      patch: { themeId: 'soft-romantic' },
    });

    expect(screen.getByLabelText(/Accent Color/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Background Color/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Font Pairing/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Ambient Effect/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Intro Reveal/i)).toBeInTheDocument();
  });

  it('shows layout switcher and stage height toggle when a section is selected', () => {
    const project = createTemplateProject('digital-resume');
    const secId = project.sections[0].id;
    const state = {
      ...createInitialEditorState(project),
      selected: { kind: 'section' as const, sectionId: secId },
    };
    const dispatch = vi.fn();
    render(
      <Inspector
        state={state}
        dispatch={dispatch}
        assets={new Map()}
        activeSectionId={secId}
        onPickImage={vi.fn()}
        onReplayMotion={vi.fn()}
      />
    );

    const layoutSelect = screen.getByLabelText(/Layout/i);
    expect(layoutSelect).toBeInTheDocument();
    fireEvent.change(layoutSelect, { target: { value: 'quote-spotlight' } });
    expect(dispatch).toHaveBeenCalledWith({
      type: 'SWITCH_SECTION_LAYOUT',
      sectionId: secId,
      layoutType: 'quote-spotlight',
    });

    expect(screen.getByRole('button', { name: /Tall/i })).toBeInTheDocument();
  });

  it('shows action controls when a button element is selected', () => {
    const project = createTemplateProject('blank-canvas');
    const secId = project.sections[0].id;
    project.sections[0].elements.push({
      id: 'btn-1',
      kind: 'button',
      label: 'Say Hi',
      action: { type: 'copy', value: 'hi@example.com' },
      style: 'solid',
      x: 100,
      y: 100,
      width: 200,
      height: 52,
      rotation: 0,
      zIndex: 1,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'rise', durationMs: 600, delayMs: 0, hoverEffect: 'lift' },
    });
    const state = {
      ...createInitialEditorState(project),
      selected: { kind: 'element' as const, sectionId: secId, elementId: 'btn-1' },
    };
    render(
      <Inspector
        state={state}
        dispatch={vi.fn()}
        assets={new Map()}
        activeSectionId={secId}
        onPickImage={vi.fn()}
        onReplayMotion={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/Button Action/i)).toBeInTheDocument();
  });
});

describe('MarkdownField', () => {
  it('wraps selected text with bold or italic markdown markers', () => {
    const onChange = vi.fn();
    render(<MarkdownField label="Body" value="hello world" onChange={onChange} />);

    const textarea = screen.getByLabelText('Body') as HTMLTextAreaElement;
    textarea.setSelectionRange(0, 5);
    fireEvent.click(screen.getByRole('button', { name: 'Bold' }));
    expect(onChange).toHaveBeenCalledWith('**hello** world');

    textarea.setSelectionRange(6, 11);
    fireEvent.click(screen.getByRole('button', { name: 'Italic' }));
    expect(onChange).toHaveBeenCalledWith('hello *world*');
  });
});
