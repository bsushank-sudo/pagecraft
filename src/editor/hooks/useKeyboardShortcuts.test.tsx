import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';
import { createInitialEditorState } from '../editorStore';
import { createTemplateProject } from '../../shared/templates';

function Harness({
  selectedKind = 'element',
  dispatch,
  onEscape,
}: {
  selectedKind?: 'page' | 'section' | 'element';
  dispatch: ReturnType<typeof vi.fn>;
  onEscape?: () => void;
}) {
  const project = createTemplateProject('blank-canvas');
  const secId = project.sections[0].id;
  project.sections[0].elements.push({
    id: 'el-1',
    kind: 'text',
    text: 'Hi',
    fontRole: 'body',
    fontSize: 24,
    fontWeight: 500,
    color: '#111111',
    align: 'left',
    x: 100,
    y: 120,
    width: 200,
    height: 60,
    rotation: 0,
    zIndex: 1,
    opacity: 1,
    parallaxSpeed: 0,
    animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
  });
  const base = createInitialEditorState(project);
  const state = {
    ...base,
    selected:
      selectedKind === 'element'
        ? { kind: 'element' as const, sectionId: secId, elementId: 'el-1' }
        : selectedKind === 'section'
          ? { kind: 'section' as const, sectionId: secId }
          : { kind: 'page' as const },
  };
  useKeyboardShortcuts({ state, dispatch, onEscape });
  return <input aria-label="Editor input" />;
}

describe('useKeyboardShortcuts', () => {
  it('dispatches UNDO and REDO for Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y', () => {
    const dispatch = vi.fn();
    render(<Harness dispatch={dispatch} />);

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(dispatch).toHaveBeenCalledWith({ type: 'UNDO' });

    fireEvent.keyDown(window, { key: 'Z', ctrlKey: true, shiftKey: true });
    expect(dispatch).toHaveBeenCalledWith({ type: 'REDO' });

    fireEvent.keyDown(window, { key: 'y', ctrlKey: true });
    expect(dispatch).toHaveBeenCalledWith({ type: 'REDO' });
  });

  it('nudges selected element with Arrow keys and Shift+Arrow', () => {
    const dispatch = vi.fn();
    render(<Harness dispatch={dispatch} />);

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'UPDATE_ELEMENT',
        elementId: 'el-1',
        patch: { x: 101 },
      })
    );

    fireEvent.keyDown(window, { key: 'ArrowDown', shiftKey: true });
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'UPDATE_ELEMENT',
        elementId: 'el-1',
        patch: { y: 130 },
      })
    );
  });

  it('deletes selected element on Delete unless typing inside an input', () => {
    const dispatch = vi.fn();
    const { getByLabelText } = render(<Harness dispatch={dispatch} />);

    const input = getByLabelText('Editor input');
    fireEvent.keyDown(input, { key: 'Delete' });
    expect(dispatch).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'DELETE_ELEMENT' }));

    fireEvent.keyDown(window, { key: 'Delete' });
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'DELETE_ELEMENT', elementId: 'el-1' })
    );
  });

  it('calls onEscape or deselects on Escape', () => {
    const dispatch = vi.fn();
    const onEscape = vi.fn();
    render(<Harness dispatch={dispatch} onEscape={onEscape} />);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onEscape).toHaveBeenCalled();
  });
});
