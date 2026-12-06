import type {
  DifficultyLevel,
  EngineTelemetry,
  FacetCounts,
  Question,
  QuestionFilters,
  QuestionMutationInput,
  QuestionSortField,
  QuestionStatus,
  SortDirection,
} from '../types/question';

export type WorkerRequest =
  | { type: 'INIT'; requestId: number; count: number }
  | {
      type: 'QUERY';
      requestId: number;
      filters: QuestionFilters;
      sortField: QuestionSortField;
      sortDirection: SortDirection;
    }
  | { type: 'GET_WINDOW'; requestId: number; start: number; end: number }
  | {
      type: 'ADD_QUESTION';
      requestId: number;
      input: QuestionMutationInput;
      activeFilters: QuestionFilters;
    }
  | {
      type: 'UPDATE_QUESTION';
      requestId: number;
      rowIndex: number;
      input: QuestionMutationInput;
      activeFilters: QuestionFilters;
    }
  | {
      type: 'CLONE_QUESTION';
      requestId: number;
      rowIndex: number;
      activeFilters: QuestionFilters;
    }
  | { type: 'DELETE_ROWS'; requestId: number; rowIndices: number[] }
  | { type: 'UNDO_DELETE'; requestId: number }
  | {
      type: 'TOGGLE_SELECT';
      requestId: number;
      rowIndex: number;
      visibleIndices: number[];
    }
  | {
      type: 'SELECT_ROWS';
      requestId: number;
      rowIndices: number[];
      selected: boolean;
      visibleIndices: number[];
    }
  | {
      type: 'SELECT_ALL_MATCHED';
      requestId: number;
      visibleIndices: number[];
    }
  | { type: 'CLEAR_SELECTION'; requestId: number; visibleIndices: number[] }
  | {
      type: 'BULK_UPDATE_STATUS';
      requestId: number;
      status: QuestionStatus;
    }
  | {
      type: 'BULK_UPDATE_DIFFICULTY';
      requestId: number;
      difficulty: DifficultyLevel;
    }
  | { type: 'BULK_DELETE'; requestId: number };

export type WorkerResponse =
  | { type: 'INIT_PROGRESS'; requestId: number; percent: number }
  | { type: 'INIT_DONE'; requestId: number; telemetry: EngineTelemetry }
  | {
      type: 'QUERY_DONE';
      requestId: number;
      matchedRecords: number;
      facetCounts: FacetCounts;
      telemetry: EngineTelemetry;
    }
  | {
      type: 'WINDOW_DONE';
      requestId: number;
      start: number;
      rows: Question[];
      selectedMap: Record<number, boolean>;
    }
  | {
      type: 'MUTATION_DONE';
      requestId: number;
      action:
        | 'add'
        | 'update'
        | 'clone'
        | 'delete'
        | 'undo'
        | 'bulk_status'
        | 'bulk_difficulty'
        | 'bulk_delete';
      affectedCount: number;
      question?: Question;
      matchesActiveFilters?: boolean;
      telemetry: EngineTelemetry;
    }
  | {
      type: 'SELECTION_DONE';
      requestId: number;
      selectedCount: number;
      activeInUseSelectedCount: number;
      selectedMap: Record<number, boolean>;
    };
