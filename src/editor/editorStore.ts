import {
  FreeformElement,
  IntroReveal,
  LayoutType,
  Project,
  ProjectMeta,
  Section,
  StageHeight,
  createId,
} from '../shared/schema';
import { createDefaultSection } from '../shared/templates';

export const MAX_HISTORY = 50;

export type Selection =
  | { kind: 'page' }
  | { kind: 'section'; sectionId: string }
  | { kind: 'element'; sectionId: string; elementId: string };

export interface EditorState {
  project: Project;
  selected: Selection;
  historyPast: Project[];
  historyFuture: Project[];
  isDirty: boolean;
  missingAssetIds: string[];
}

export type EditorAction =
  | { type: 'LOAD_PROJECT'; project: Project; missingAssetIds?: string[] }
  | { type: 'MARK_SAVED' }
  | { type: 'SELECT'; selection: Selection }
  | { type: 'UPDATE_META'; patch: Partial<ProjectMeta> }
  | { type: 'UPDATE_INTRO_REVEAL'; patch: Partial<IntroReveal> }
  | { type: 'ADD_SECTION'; layoutType: LayoutType; afterSectionId?: string }
  | { type: 'DELETE_SECTION'; sectionId: string }
  | { type: 'DUPLICATE_SECTION'; sectionId: string }
  | { type: 'MOVE_SECTION'; sectionId: string; direction: 'up' | 'down' }
  | { type: 'UPDATE_SECTION'; sectionId: string; updater: (section: Section) => Section }
  | { type: 'SET_STAGE_HEIGHT'; sectionId: string; stageHeight: StageHeight }
  | { type: 'SWITCH_SECTION_LAYOUT'; sectionId: string; layoutType: LayoutType }
  | { type: 'ADD_ELEMENT'; sectionId: string; element: FreeformElement }
  | {
      type: 'UPDATE_ELEMENT';
      sectionId: string;
      elementId: string;
      patch: Partial<FreeformElement>;
      skipHistory?: boolean;
    }
  | { type: 'DELETE_ELEMENT'; sectionId: string; elementId: string }
  | { type: 'DUPLICATE_ELEMENT'; sectionId: string; elementId: string }
  | {
      type: 'REORDER_ELEMENT';
      sectionId: string;
      elementId: string;
      order: 'front' | 'back' | 'forward' | 'backward';
    }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'COMMIT_HISTORY'; snapshot: Project }
  | { type: 'SET_MISSING_ASSETS'; missingAssetIds: string[] }
  | { type: 'CLEAR_MISSING_ASSET'; assetId: string };

function cloneProject(project: Project): Project {
  if (typeof structuredClone === 'function') {
    return structuredClone(project);
  }
  return JSON.parse(JSON.stringify(project)) as Project;
}

function pushHistory(state: EditorState, nextProject: Project): EditorState {
  const past = [...state.historyPast, cloneProject(state.project)];
  if (past.length > MAX_HISTORY) {
    past.splice(0, past.length - MAX_HISTORY);
  }
  return {
    ...state,
    project: nextProject,
    historyPast: past,
    historyFuture: [],
    isDirty: true,
  };
}

function extractCommonFields(section: Section): {
  heading?: string;
  body?: string;
  imageAssetId?: string;
} {
  const { layout } = section;
  switch (layout.type) {
    case 'hero-split':
      return {
        heading: layout.slots.heading,
        body: layout.slots.body,
        imageAssetId: layout.slots.portraitAssetId,
      };
    case 'hero-centered':
      return {
        heading: layout.slots.heading,
        body: layout.slots.body,
        imageAssetId: layout.slots.imageAssetId,
      };
    case 'letter-card':
      return {
        heading: layout.slots.salutation,
        body: layout.slots.body,
      };
    case 'timeline':
    case 'grid-cards':
    case 'gallery':
      return {
        heading: layout.slots.heading,
      };
    case 'quote-spotlight':
      return {
        heading: layout.slots.quote,
        body: layout.slots.subtext,
      };
    case 'blank':
    default:
      return {};
  }
}

function applyCommonFields(
  target: Section,
  common: { heading?: string; body?: string; imageAssetId?: string }
): Section {
  const { layout } = target;
  switch (layout.type) {
    case 'hero-split':
      return {
        ...target,
        layout: {
          type: 'hero-split',
          slots: {
            ...layout.slots,
            ...(common.heading ? { heading: common.heading } : {}),
            ...(common.body ? { body: common.body } : {}),
            ...(common.imageAssetId ? { portraitAssetId: common.imageAssetId } : {}),
          },
        },
      };
    case 'hero-centered':
      return {
        ...target,
        layout: {
          type: 'hero-centered',
          slots: {
            ...layout.slots,
            ...(common.heading ? { heading: common.heading } : {}),
            ...(common.body ? { body: common.body } : {}),
            ...(common.imageAssetId ? { imageAssetId: common.imageAssetId } : {}),
          },
        },
      };
    case 'letter-card':
      return {
        ...target,
        layout: {
          type: 'letter-card',
          slots: {
            ...layout.slots,
            ...(common.heading ? { salutation: common.heading } : {}),
            ...(common.body ? { body: common.body } : {}),
          },
        },
      };
    case 'timeline':
      return {
        ...target,
        layout: {
          type: 'timeline',
          slots: {
            ...layout.slots,
            ...(common.heading ? { heading: common.heading } : {}),
          },
        },
      };
    case 'grid-cards':
      return {
        ...target,
        layout: {
          type: 'grid-cards',
          slots: {
            ...layout.slots,
            ...(common.heading ? { heading: common.heading } : {}),
          },
        },
      };
    case 'gallery':
      return {
        ...target,
        layout: {
          type: 'gallery',
          slots: {
            ...layout.slots,
            ...(common.heading ? { heading: common.heading } : {}),
          },
        },
      };
    case 'quote-spotlight':
      return {
        ...target,
        layout: {
          type: 'quote-spotlight',
          slots: {
            ...layout.slots,
            ...(common.heading ? { quote: common.heading } : {}),
            ...(common.body ? { subtext: common.body } : {}),
          },
        },
      };
    case 'blank':
    default:
      return target;
  }
}

export function createInitialEditorState(project: Project): EditorState {
  return {
    project: cloneProject(project),
    selected: { kind: 'page' },
    historyPast: [],
    historyFuture: [],
    isDirty: false,
    missingAssetIds: [],
  };
}

function clampSelection(project: Project, selected: Selection): Selection {
  if (selected.kind === 'page') return selected;
  const sec = project.sections.find((s) => s.id === selected.sectionId);
  if (!sec) {
    return project.sections[0]
      ? { kind: 'section', sectionId: project.sections[0].id }
      : { kind: 'page' };
  }
  if (selected.kind === 'element') {
    const exists = sec.elements.some((el) => el.id === selected.elementId);
    if (!exists) return { kind: 'section', sectionId: sec.id };
  }
  return selected;
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'LOAD_PROJECT':
      return {
        project: cloneProject(action.project),
        selected: { kind: 'page' },
        historyPast: [],
        historyFuture: [],
        isDirty: false,
        missingAssetIds: action.missingAssetIds ?? [],
      };

    case 'MARK_SAVED':
      return { ...state, isDirty: false };

    case 'SELECT':
      return { ...state, selected: action.selection };

    case 'UPDATE_META': {
      const next = cloneProject(state.project);
      next.meta = { ...next.meta, ...action.patch };
      return pushHistory(state, next);
    }

    case 'UPDATE_INTRO_REVEAL': {
      const next = cloneProject(state.project);
      next.introReveal = { ...next.introReveal, ...action.patch };
      return pushHistory(state, next);
    }

    case 'ADD_SECTION': {
      const created = createDefaultSection(action.layoutType);
      const next = cloneProject(state.project);
      const idx = action.afterSectionId
        ? next.sections.findIndex((s) => s.id === action.afterSectionId)
        : next.sections.length - 1;
      const insertAt = idx >= 0 ? idx + 1 : next.sections.length;
      next.sections.splice(insertAt, 0, created);
      return {
        ...pushHistory(state, next),
        selected: { kind: 'section', sectionId: created.id },
      };
    }

    case 'DELETE_SECTION': {
      if (state.project.sections.length <= 1) {
        return state;
      }
      const next = cloneProject(state.project);
      const idx = next.sections.findIndex((s) => s.id === action.sectionId);
      if (idx === -1) return state;
      next.sections.splice(idx, 1);
      const fallback = next.sections[Math.min(idx, next.sections.length - 1)];
      const selected: Selection =
        state.selected.kind !== 'page' && state.selected.sectionId === action.sectionId
          ? { kind: 'section', sectionId: fallback.id }
          : state.selected;
      return { ...pushHistory(state, next), selected };
    }

    case 'DUPLICATE_SECTION': {
      const next = cloneProject(state.project);
      const idx = next.sections.findIndex((s) => s.id === action.sectionId);
      if (idx === -1) return state;
      const copy = structuredClone(next.sections[idx]);
      copy.id = createId('sec');
      copy.name = `${copy.name} Copy`;
      copy.elements = copy.elements.map((el) => ({ ...el, id: createId('el') }));
      next.sections.splice(idx + 1, 0, copy);
      return {
        ...pushHistory(state, next),
        selected: { kind: 'section', sectionId: copy.id },
      };
    }

    case 'MOVE_SECTION': {
      const next = cloneProject(state.project);
      const idx = next.sections.findIndex((s) => s.id === action.sectionId);
      if (idx === -1) return state;
      const targetIdx = action.direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= next.sections.length) return state;
      const [moved] = next.sections.splice(idx, 1);
      next.sections.splice(targetIdx, 0, moved);
      return pushHistory(state, next);
    }

    case 'UPDATE_SECTION': {
      const next = cloneProject(state.project);
      const idx = next.sections.findIndex((s) => s.id === action.sectionId);
      if (idx === -1) return state;
      next.sections[idx] = action.updater(next.sections[idx]);
      return pushHistory(state, next);
    }

    case 'SET_STAGE_HEIGHT': {
      const next = cloneProject(state.project);
      const sec = next.sections.find((s) => s.id === action.sectionId);
      if (!sec) return state;
      sec.stageHeight = action.stageHeight;
      return pushHistory(state, next);
    }

    case 'SWITCH_SECTION_LAYOUT': {
      const next = cloneProject(state.project);
      const idx = next.sections.findIndex((s) => s.id === action.sectionId);
      if (idx === -1) return state;
      const existing = next.sections[idx];
      if (existing.layout.type === action.layoutType) return state;
      const common = extractCommonFields(existing);
      const templateSection = createDefaultSection(action.layoutType, existing.name);
      const merged = applyCommonFields(
        {
          ...templateSection,
          id: existing.id,
          name: existing.name,
          stageHeight: existing.stageHeight,
          backgroundOverride: existing.backgroundOverride,
          elements: existing.elements,
        },
        common
      );
      next.sections[idx] = merged;
      return pushHistory(state, next);
    }

    case 'ADD_ELEMENT': {
      const next = cloneProject(state.project);
      const sec = next.sections.find((s) => s.id === action.sectionId);
      if (!sec) return state;
      const maxZ = sec.elements.reduce((m, el) => Math.max(m, el.zIndex), 3);
      const element = { ...action.element, zIndex: action.element.zIndex || maxZ + 1 };
      sec.elements.push(element);
      return {
        ...pushHistory(state, next),
        selected: { kind: 'element', sectionId: sec.id, elementId: element.id },
      };
    }

    case 'UPDATE_ELEMENT': {
      const next = cloneProject(state.project);
      const sec = next.sections.find((s) => s.id === action.sectionId);
      if (!sec) return state;
      const idx = sec.elements.findIndex((el) => el.id === action.elementId);
      if (idx === -1) return state;
      sec.elements[idx] = {
        ...sec.elements[idx],
        ...action.patch,
      } as FreeformElement;
      if (action.skipHistory) {
        return { ...state, project: next, isDirty: true };
      }
      return pushHistory(state, next);
    }

    case 'DELETE_ELEMENT': {
      const next = cloneProject(state.project);
      const sec = next.sections.find((s) => s.id === action.sectionId);
      if (!sec) return state;
      sec.elements = sec.elements.filter((el) => el.id !== action.elementId);
      const selected: Selection =
        state.selected.kind === 'element' && state.selected.elementId === action.elementId
          ? { kind: 'section', sectionId: sec.id }
          : state.selected;
      return { ...pushHistory(state, next), selected };
    }

    case 'DUPLICATE_ELEMENT': {
      const next = cloneProject(state.project);
      const sec = next.sections.find((s) => s.id === action.sectionId);
      if (!sec) return state;
      const orig = sec.elements.find((el) => el.id === action.elementId);
      if (!orig) return state;
      const maxZ = sec.elements.reduce((m, el) => Math.max(m, el.zIndex), 3);
      const copy: FreeformElement = {
        ...structuredClone(orig),
        id: createId('el'),
        x: orig.x + 24,
        y: orig.y + 24,
        zIndex: maxZ + 1,
      };
      sec.elements.push(copy);
      return {
        ...pushHistory(state, next),
        selected: { kind: 'element', sectionId: sec.id, elementId: copy.id },
      };
    }

    case 'REORDER_ELEMENT': {
      const next = cloneProject(state.project);
      const sec = next.sections.find((s) => s.id === action.sectionId);
      if (!sec) return state;
      const sorted = [...sec.elements].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((el) => el.id === action.elementId);
      if (idx === -1) return state;
      const [item] = sorted.splice(idx, 1);
      if (action.order === 'front') sorted.push(item);
      else if (action.order === 'back') sorted.unshift(item);
      else if (action.order === 'forward') sorted.splice(Math.min(sorted.length, idx + 1), 0, item);
      else sorted.splice(Math.max(0, idx - 1), 0, item);
      sorted.forEach((el, i) => {
        el.zIndex = i + 1;
      });
      sec.elements = sorted;
      return pushHistory(state, next);
    }

    case 'UNDO': {
      if (state.historyPast.length === 0) return state;
      const previous = state.historyPast[state.historyPast.length - 1];
      const restored = cloneProject(previous);
      return {
        ...state,
        project: restored,
        selected: clampSelection(restored, state.selected),
        historyPast: state.historyPast.slice(0, -1),
        historyFuture: [cloneProject(state.project), ...state.historyFuture],
        isDirty: true,
      };
    }

    case 'REDO': {
      if (state.historyFuture.length === 0) return state;
      const [next, ...rest] = state.historyFuture;
      const restored = cloneProject(next);
      return {
        ...state,
        project: restored,
        selected: clampSelection(restored, state.selected),
        historyPast: [...state.historyPast, cloneProject(state.project)],
        historyFuture: rest,
        isDirty: true,
      };
    }

    case 'COMMIT_HISTORY': {
      const past = [...state.historyPast, cloneProject(action.snapshot)];
      if (past.length > MAX_HISTORY) {
        past.splice(0, past.length - MAX_HISTORY);
      }
      return {
        ...state,
        historyPast: past,
        historyFuture: [],
        isDirty: true,
      };
    }

    case 'SET_MISSING_ASSETS':
      return { ...state, missingAssetIds: action.missingAssetIds };

    case 'CLEAR_MISSING_ASSET':
      return {
        ...state,
        missingAssetIds: state.missingAssetIds.filter((id) => id !== action.assetId),
      };

    default:
      return state;
  }
}
