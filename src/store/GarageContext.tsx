import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import {
  createInitialGarageData,
  INITIAL_RECENT_PLACE_IDS,
  INITIAL_RECENT_SEARCHES,
} from '@/data/seed';
import type {
  GarageData,
  ListsSubtab,
  NewPartPrefill,
  Route,
  TabId,
} from '@/domain/types';
import {
  addLot,
  createPart,
  moveStock,
  type AddLotParams,
  type CreatePartParams,
  type MoveStockParams,
} from '@/domain/operations';
import { getNeedStats } from '@/domain/selectors';

export type ThemeMode = 'light' | 'dark';

interface AppState {
  data: GarageData;
  theme: ThemeMode;
  history: Route[];
  activeTab: TabId;
  lastProjectId: string;
  listsProjectId: string;
  listsSubtab: ListsSubtab;
  searchQuery: string;
  searchScopeProjectId: string | null;
  recentSearches: string[];
  recentPlaceIds: string[];
  storageQuery: string;
  scrollPositions: Record<number, number>;
  toast: string | null;
}

type Action =
  | { type: 'NAVIGATE'; route: Route; saveScroll?: number }
  | { type: 'REPLACE'; route: Route }
  | { type: 'GO_BACK' }
  | { type: 'SELECT_TAB'; tab: TabId }
  | { type: 'SET_THEME'; theme: ThemeMode }
  | { type: 'SET_SEARCH_QUERY'; query: string }
  | { type: 'SET_SEARCH_SCOPE'; projectId: string | null }
  | { type: 'ADD_RECENT_SEARCH'; term: string }
  | { type: 'CLEAR_RECENT_SEARCHES' }
  | { type: 'SET_STORAGE_QUERY'; query: string }
  | { type: 'SET_LISTS_PROJECT'; projectId: string }
  | { type: 'SET_LISTS_SUBTAB'; subtab: ListsSubtab }
  | { type: 'SET_DATA'; data: GarageData; touchPlaceId?: string | null }
  | { type: 'RESET_DEMO' }
  | { type: 'SET_TOAST'; message: string | null };

function inferTabForRoute(route: Route, fallback: TabId): TabId {
  switch (route.kind) {
    case 'garage':
    case 'unassigned':
    case 'backup':
      return 'garage';
    case 'project':
    case 'category':
      return 'catalog';
    case 'storage':
    case 'place':
      return 'storage';
    case 'lists':
      return 'lists';
    default:
      return fallback;
  }
}

function pushRecentPlace(
  current: string[],
  placeId: string | null | undefined
): string[] {
  if (!placeId) return current;
  return [placeId, ...current.filter((id) => id !== placeId)].slice(0, 6);
}

function createInitialState(theme: ThemeMode = 'light'): AppState {
  const data = createInitialGarageData();
  const defaultProjectId = data.projects[0]?.id ?? 'e30';
  return {
    data,
    theme,
    history: [{ kind: 'garage' }],
    activeTab: 'garage',
    lastProjectId: defaultProjectId,
    listsProjectId: defaultProjectId,
    listsSubtab: 'buy',
    searchQuery: '',
    searchScopeProjectId: null,
    recentSearches: [...INITIAL_RECENT_SEARCHES],
    recentPlaceIds: [...INITIAL_RECENT_PLACE_IDS],
    storageQuery: '',
    scrollPositions: {},
    toast: null,
  };
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'NAVIGATE': {
      const nextTab = inferTabForRoute(action.route, state.activeTab);
      const nextProjectId =
        action.route.kind === 'project' || action.route.kind === 'category'
          ? action.route.projectId
          : state.lastProjectId;
      const nextListsProjectId =
        action.route.kind === 'lists'
          ? action.route.projectId
          : state.listsProjectId;
      const nextListsSubtab =
        action.route.kind === 'lists'
          ? action.route.subtab
          : state.listsSubtab;

      const curIndex = state.history.length - 1;
      const scrollPositions =
        action.saveScroll !== undefined
          ? { ...state.scrollPositions, [curIndex]: action.saveScroll }
          : state.scrollPositions;

      return {
        ...state,
        history: [...state.history, action.route],
        activeTab: nextTab,
        lastProjectId: nextProjectId,
        listsProjectId: nextListsProjectId,
        listsSubtab: nextListsSubtab,
        scrollPositions,
      };
    }

    case 'REPLACE': {
      const nextHistory = state.history.slice(0, -1);
      nextHistory.push(action.route);
      return {
        ...state,
        history: nextHistory,
        activeTab: inferTabForRoute(action.route, state.activeTab),
      };
    }

    case 'GO_BACK': {
      if (state.history.length <= 1) {
        return {
          ...state,
          history: [{ kind: 'garage' }],
          activeTab: 'garage',
        };
      }
      const nextHistory = state.history.slice(0, -1);
      const top = nextHistory[nextHistory.length - 1];
      return {
        ...state,
        history: nextHistory,
        activeTab: inferTabForRoute(top, state.activeTab),
      };
    }

    case 'SELECT_TAB': {
      let rootRoute: Route;
      if (action.tab === 'garage') {
        rootRoute = { kind: 'garage' };
      } else if (action.tab === 'catalog') {
        rootRoute = { kind: 'project', projectId: state.lastProjectId };
      } else if (action.tab === 'storage') {
        rootRoute = { kind: 'storage' };
      } else {
        rootRoute = {
          kind: 'lists',
          projectId: state.listsProjectId,
          subtab: state.listsSubtab,
        };
      }
      return {
        ...state,
        history: [rootRoute],
        activeTab: action.tab,
        scrollPositions: {},
      };
    }

    case 'SET_THEME':
      return { ...state, theme: action.theme };

    case 'SET_SEARCH_QUERY':
      return { ...state, searchQuery: action.query };

    case 'SET_SEARCH_SCOPE':
      return { ...state, searchScopeProjectId: action.projectId };

    case 'ADD_RECENT_SEARCH': {
      const trimmed = action.term.trim();
      if (!trimmed) return state;
      const next = [
        trimmed,
        ...state.recentSearches.filter(
          (t) => t.toLowerCase() !== trimmed.toLowerCase()
        ),
      ].slice(0, 6);
      return { ...state, recentSearches: next };
    }

    case 'CLEAR_RECENT_SEARCHES':
      return { ...state, recentSearches: [] };

    case 'SET_STORAGE_QUERY':
      return { ...state, storageQuery: action.query };

    case 'SET_LISTS_PROJECT': {
      const top = state.history[state.history.length - 1];
      const nextHistory =
        top.kind === 'lists'
          ? [...state.history.slice(0, -1), { ...top, projectId: action.projectId }]
          : state.history;
      return {
        ...state,
        listsProjectId: action.projectId,
        history: nextHistory,
      };
    }

    case 'SET_LISTS_SUBTAB': {
      const top = state.history[state.history.length - 1];
      const nextHistory =
        top.kind === 'lists'
          ? [...state.history.slice(0, -1), { ...top, subtab: action.subtab }]
          : state.history;
      return {
        ...state,
        listsSubtab: action.subtab,
        history: nextHistory,
      };
    }

    case 'SET_DATA':
      return {
        ...state,
        data: action.data,
        recentPlaceIds: pushRecentPlace(state.recentPlaceIds, action.touchPlaceId),
      };

    case 'RESET_DEMO':
      return createInitialState(state.theme);

    case 'SET_TOAST':
      return { ...state, toast: action.message };

    default:
      return state;
  }
}

interface GarageContextValue {
  state: AppState;
  currentRoute: Route;
  previousRoute: Route | null;
  navigate: (route: Route) => void;
  replace: (route: Route) => void;
  goBack: () => void;
  selectTab: (tab: TabId) => void;
  openNewPart: (prefill?: NewPartPrefill) => void;
  setTheme: (theme: ThemeMode) => void;
  setSearchQuery: (query: string) => void;
  setSearchScope: (projectId: string | null) => void;
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;
  setStorageQuery: (query: string) => void;
  setListsProject: (projectId: string) => void;
  setListsSubtab: (subtab: ListsSubtab) => void;
  performMoveStock: (params: MoveStockParams) => { ok: boolean; error?: string };
  performAddLot: (
    params: AddLotParams
  ) => { ok: boolean; completedNow?: boolean; error?: string };
  performCreatePart: (
    params: CreatePartParams
  ) => { ok: boolean; partId?: string; needId?: string | null; error?: string };
  resetDemo: () => void;
  showToast: (message: string) => void;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
}

const GarageContext = createContext<GarageContextValue | null>(null);

export function GarageProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () =>
    createInitialState('light')
  );
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const currentRoute = state.history[state.history.length - 1];
  const previousRoute =
    state.history.length > 1 ? state.history[state.history.length - 2] : null;

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute(
        'content',
        state.theme === 'dark' ? '#17191b' : '#f6f5f1'
      );
    }
  }, [state.theme]);

  // Restore saved scroll position when popping back, or scroll to top on new route
  const historyLen = state.history.length;
  const savedScroll = state.scrollPositions[historyLen - 1];
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    if (savedScroll !== undefined) {
      el.scrollTop = savedScroll;
    } else {
      el.scrollTop = 0;
    }
  }, [historyLen, currentRoute.kind, savedScroll]);

  const showToast = useCallback((message: string) => {
    dispatch({ type: 'SET_TOAST', message });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      dispatch({ type: 'SET_TOAST', message: null });
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const navigate = useCallback((route: Route) => {
    const saveScroll = scrollContainerRef.current?.scrollTop ?? 0;
    dispatch({ type: 'NAVIGATE', route, saveScroll });
  }, []);

  const replace = useCallback((route: Route) => {
    dispatch({ type: 'REPLACE', route });
  }, []);

  const goBack = useCallback(() => {
    dispatch({ type: 'GO_BACK' });
  }, []);

  const selectTab = useCallback((tab: TabId) => {
    dispatch({ type: 'SELECT_TAB', tab });
  }, []);

  const openNewPart = useCallback(
    (explicitPrefill?: NewPartPrefill) => {
      let prefill: NewPartPrefill = { ...explicitPrefill };
      if (!explicitPrefill) {
        if (currentRoute.kind === 'category') {
          prefill = {
            projectId: currentRoute.projectId,
            categoryId: currentRoute.categoryId,
          };
        } else if (
          currentRoute.kind === 'place' &&
          currentRoute.placeId !== 'unplaced'
        ) {
          prefill = { placeId: currentRoute.placeId };
        }
      }
      navigate({ kind: 'newPart', prefill });
    },
    [currentRoute, navigate]
  );

  const performMoveStock = useCallback(
    (params: MoveStockParams) => {
      const res = moveStock(state.data, params);
      if (res.error) return { ok: false, error: res.error };
      dispatch({
        type: 'SET_DATA',
        data: res.data,
        touchPlaceId: params.targetPlaceId,
      });
      return { ok: true };
    },
    [state.data]
  );

  const performAddLot = useCallback(
    (params: AddLotParams) => {
      const prevDeficit = params.needId
        ? getNeedStats(state.data, params.needId).deficit
        : 0;
      const res = addLot(state.data, params);
      if (res.error) return { ok: false, error: res.error };
      const nextDeficit = params.needId
        ? getNeedStats(res.data, params.needId).deficit
        : 0;
      const completedNow = Boolean(
        params.needId && prevDeficit > 0 && nextDeficit === 0
      );
      dispatch({
        type: 'SET_DATA',
        data: res.data,
        touchPlaceId: params.placeId,
      });
      return { ok: true, completedNow };
    },
    [state.data]
  );

  const performCreatePart = useCallback(
    (params: CreatePartParams) => {
      const res = createPart(state.data, params);
      if (res.error || !res.partId) {
        return { ok: false, error: res.error ?? 'Ошибка создания детали' };
      }
      dispatch({
        type: 'SET_DATA',
        data: res.data,
        touchPlaceId: params.placeId,
      });
      return { ok: true, partId: res.partId, needId: res.needId ?? null };
    },
    [state.data]
  );

  const resetDemo = useCallback(() => {
    dispatch({ type: 'RESET_DEMO' });
    showToast('Демо-данные сброшены');
  }, [showToast]);

  const value = useMemo<GarageContextValue>(
    () => ({
      state,
      currentRoute,
      previousRoute,
      navigate,
      replace,
      goBack,
      selectTab,
      openNewPart,
      setTheme: (theme) => dispatch({ type: 'SET_THEME', theme }),
      setSearchQuery: (query) => dispatch({ type: 'SET_SEARCH_QUERY', query }),
      setSearchScope: (projectId) =>
        dispatch({ type: 'SET_SEARCH_SCOPE', projectId }),
      addRecentSearch: (term) => dispatch({ type: 'ADD_RECENT_SEARCH', term }),
      clearRecentSearches: () => dispatch({ type: 'CLEAR_RECENT_SEARCHES' }),
      setStorageQuery: (query) => dispatch({ type: 'SET_STORAGE_QUERY', query }),
      setListsProject: (projectId) =>
        dispatch({ type: 'SET_LISTS_PROJECT', projectId }),
      setListsSubtab: (subtab) =>
        dispatch({ type: 'SET_LISTS_SUBTAB', subtab }),
      performMoveStock,
      performAddLot,
      performCreatePart,
      resetDemo,
      showToast,
      scrollContainerRef,
    }),
    [
      state,
      currentRoute,
      previousRoute,
      navigate,
      replace,
      goBack,
      selectTab,
      openNewPart,
      performMoveStock,
      performAddLot,
      performCreatePart,
      resetDemo,
      showToast,
    ]
  );

  return (
    <GarageContext.Provider value={value}>{children}</GarageContext.Provider>
  );
}

export function useGarage(): GarageContextValue {
  const ctx = useContext(GarageContext);
  if (!ctx) throw new Error('useGarage must be used inside GarageProvider');
  return ctx;
}
