import { useEffect } from 'react';
import { EditorAction, EditorState } from '../editorStore';

interface UseKeyboardShortcutsOptions {
  state: EditorState;
  dispatch: (action: EditorAction) => void;
  disabled?: boolean;
  onEscape?: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function useKeyboardShortcuts({
  state,
  dispatch,
  disabled = false,
  onEscape,
}: UseKeyboardShortcutsOptions) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (onEscape) {
          onEscape();
        } else {
          dispatch({ type: 'SELECT', selection: { kind: 'page' } });
        }
        return;
      }

      if (disabled) return;

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (isEditableTarget(e.target)) return;
        e.preventDefault();
        dispatch({ type: 'UNDO' });
        return;
      }
      if ((mod && e.key.toLowerCase() === 'z' && e.shiftKey) || (mod && e.key.toLowerCase() === 'y')) {
        if (isEditableTarget(e.target)) return;
        e.preventDefault();
        dispatch({ type: 'REDO' });
        return;
      }

      if (isEditableTarget(e.target)) return;

      if (state.selected.kind !== 'element') return;
      const { sectionId, elementId } = state.selected;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        dispatch({ type: 'DELETE_ELEMENT', sectionId, elementId });
        return;
      }

      const step = e.shiftKey ? 10 : 1;
      const sec = state.project.sections.find((s) => s.id === sectionId);
      const el = sec?.elements.find((item) => item.id === elementId);
      if (!el) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        dispatch({ type: 'UPDATE_ELEMENT', sectionId, elementId, patch: { x: el.x - step } });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        dispatch({ type: 'UPDATE_ELEMENT', sectionId, elementId, patch: { x: el.x + step } });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        dispatch({ type: 'UPDATE_ELEMENT', sectionId, elementId, patch: { y: el.y - step } });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        dispatch({ type: 'UPDATE_ELEMENT', sectionId, elementId, patch: { y: el.y + step } });
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state, dispatch, disabled, onEscape]);
}
