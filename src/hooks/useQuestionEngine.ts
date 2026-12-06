import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react';
import {
  DEFAULT_DATASET_SIZE,
  EMPTY_FILTERS,
} from '../constants/question';
import { QuestionEngine } from '../engine/QuestionEngine';
import type { WorkerRequest, WorkerResponse } from '../engine/workerProtocol';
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
  ToastMessage,
  ViewMode,
} from '../types/question';

export const DEFAULT_TOAST_DURATION_MS = 5000;
const MAX_VISIBLE_TOASTS = 4;

const INITIAL_TELEMETRY: EngineTelemetry = {
  totalRecords: 0,
  matchedRecords: 0,
  selectedCount: 0,
  activeInUseSelectedCount: 0,
  indexBuildTimeMs: 0,
  lastQueryTimeMs: 0,
  estimatedMemoryMb: 0,
};

export function useQuestionEngine(initialScale = DEFAULT_DATASET_SIZE) {
  const [datasetSize, setDatasetSize] = useState<number>(initialScale);
  const [filters, setFiltersState] = useState<QuestionFilters>(EMPTY_FILTERS);
  const [sortField, setSortFieldState] =
    useState<QuestionSortField>('rowIndex');
  const [sortDirection, setSortDirectionState] =
    useState<SortDirection>('desc');

  const [viewMode, setViewMode] = useState<ViewMode>('virtual');
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSizeState] = useState(25);
  const [virtualRange, setVirtualRange] = useState<{
    start: number;
    end: number;
  }>({ start: 0, end: 35 });

  const [matchedCount, setMatchedCount] = useState(0);
  const [queryRevision, setQueryRevision] = useState(0);
  const [windowStart, setWindowStart] = useState(0);
  const [windowRows, setWindowRows] = useState<Question[]>([]);
  const [selectedMap, setSelectedMap] = useState<Record<number, boolean>>({});
  const [facetCounts, setFacetCounts] = useState<FacetCounts | null>(null);
  const [telemetry, setTelemetry] = useState<EngineTelemetry>(INITIAL_TELEMETRY);

  const [isBuilding, setIsBuilding] = useState(true);
  const [buildProgress, setBuildProgress] = useState(0);
  const [isQuerying, setIsQuerying] = useState(false);
  const [hasCustomMutations, setHasCustomMutations] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [, startTransition] = useTransition();

  const workerRef = useRef<Worker | null>(null);
  const fallbackEngineRef = useRef<QuestionEngine | null>(null);
  const requestIdRef = useRef(0);
  const latestQueryIdRef = useRef(0);
  const latestWindowIdRef = useRef(0);
  const filtersRef = useRef(filters);
  const sortFieldRef = useRef(sortField);
  const sortDirectionRef = useRef(sortDirection);

  filtersRef.current = filters;
  sortFieldRef.current = sortField;
  sortDirectionRef.current = sortDirection;

  const showToast = useCallback((next: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    setToasts((prev) => [{ ...next, id }, ...prev].slice(0, MAX_VISIBLE_TOASTS));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const buildMutationToast = useCallback(
    (
      action: WorkerResponse & { type: 'MUTATION_DONE' },
    ): Omit<ToastMessage, 'id'> | null => {
      if (action.action === 'add' && action.question) {
        if (action.matchesActiveFilters === false) {
          return {
            tone: 'warning',
            message: `Đã thêm câu hỏi ${action.question.code}, nhưng không hiển thị ở danh sách hiện tại vì đang bật bộ lọc.`,
            actionType: 'reset_filters',
            actionLabel: 'Bỏ bộ lọc để xem',
          };
        }
        return {
          tone: 'success',
          message: `Đã thêm thành công câu hỏi ${action.question.code}.`,
        };
      }

      if (action.action === 'update' && action.question) {
        if (action.matchesActiveFilters === false) {
          return {
            tone: 'warning',
            message: `Đã cập nhật câu hỏi ${action.question.code}, nhưng câu hỏi hiện bị ẩn bởi bộ lọc đang áp dụng.`,
            actionType: 'reset_filters',
            actionLabel: 'Bỏ bộ lọc để xem',
          };
        }
        return {
          tone: 'success',
          message: `Đã cập nhật thành công câu hỏi ${action.question.code}.`,
        };
      }

      if (action.action === 'clone' && action.question) {
        if (action.matchesActiveFilters === false) {
          return {
            tone: 'warning',
            message: `Đã nhân bản phiên bản v${action.question.version} (${action.question.code}) ở trạng thái Bản nháp, nhưng đang bị ẩn bởi bộ lọc.`,
            actionType: 'reset_filters',
            actionLabel: 'Bỏ bộ lọc để xem',
          };
        }
        return {
          tone: 'success',
          message: `Đã tạo phiên bản v${action.question.version} (${action.question.code}) ở trạng thái Bản nháp.`,
        };
      }

      if (action.action === 'delete' || action.action === 'bulk_delete') {
        if (action.affectedCount > 0) {
          const isBulk = action.action === 'bulk_delete';
          return {
            tone: 'warning',
            message: isBulk
              ? `Đã xóa hàng loạt ${action.affectedCount.toLocaleString('vi-VN')} câu hỏi khỏi danh sách.`
              : `Đã xóa ${action.affectedCount.toLocaleString('vi-VN')} câu hỏi khỏi danh sách.`,
            actionType: 'undo',
            actionLabel: 'Hoàn tác',
          };
        }
        return {
          tone: 'error',
          message: 'Không có câu hỏi hợp lệ nào được xóa.',
        };
      }

      if (action.action === 'undo') {
        if (action.affectedCount > 0) {
          return {
            tone: 'success',
            message: `Đã khôi phục ${action.affectedCount.toLocaleString('vi-VN')} câu hỏi.`,
          };
        }
        return {
          tone: 'warning',
          message: 'Không còn dữ liệu xóa gần đây để hoàn tác.',
        };
      }

      if (action.action === 'bulk_status') {
        return action.affectedCount > 0
          ? {
              tone: 'success',
              message: `Đã cập nhật trạng thái cho ${action.affectedCount.toLocaleString('vi-VN')} câu hỏi.`,
            }
          : {
              tone: 'warning',
              message: 'Chưa có câu hỏi nào được chọn để cập nhật trạng thái.',
            };
      }

      if (action.action === 'bulk_difficulty') {
        return action.affectedCount > 0
          ? {
              tone: 'success',
              message: `Đã cập nhật độ khó cho ${action.affectedCount.toLocaleString('vi-VN')} câu hỏi.`,
            }
          : {
              tone: 'warning',
              message: 'Chưa có câu hỏi nào được chọn để cập nhật độ khó.',
            };
      }

      return null;
    },
    [],
  );

  const nextId = () => {
    requestIdRef.current += 1;
    return requestIdRef.current;
  };

  const dispatchToEngine = useCallback(
    (req: WorkerRequest) => {
      if (workerRef.current) {
        workerRef.current.postMessage(req);
        return;
      }

      const engine =
        fallbackEngineRef.current ??
        (fallbackEngineRef.current = new QuestionEngine());

      queueMicrotask(() => {
        switch (req.type) {
          case 'INIT': {
            engine.initDataset(req.count, (percent) => {
              setBuildProgress(percent);
            });
            setIsBuilding(false);
            setBuildProgress(100);
            const qRes = engine.query(
              filtersRef.current,
              sortFieldRef.current,
              sortDirectionRef.current,
            );
            setMatchedCount(qRes.matchedRecords);
            setQueryRevision((r) => r + 1);
            setFacetCounts(qRes.facetCounts);
            setTelemetry(qRes.telemetry);
            break;
          }
          case 'QUERY': {
            const qRes = engine.query(
              req.filters,
              req.sortField,
              req.sortDirection,
            );
            if (req.requestId === latestQueryIdRef.current) {
              setMatchedCount(qRes.matchedRecords);
              setQueryRevision((r) => r + 1);
              setFacetCounts(qRes.facetCounts);
              setTelemetry(qRes.telemetry);
              setIsQuerying(false);
            }
            break;
          }
          case 'GET_WINDOW': {
            if (req.requestId === latestWindowIdRef.current) {
              const win = engine.getWindow(req.start, req.end);
              setWindowStart(req.start);
              setWindowRows(win.rows);
              setSelectedMap(win.selectedMap);
            }
            break;
          }
          case 'ADD_QUESTION': {
            const created = engine.addQuestion(req.input);
            setHasCustomMutations(true);
            const matches = engine.matchesFilters(
              created.rowIndex,
              req.activeFilters,
            );
            const qRes = engine.query(
              filtersRef.current,
              sortFieldRef.current,
              sortDirectionRef.current,
            );
            setMatchedCount(qRes.matchedRecords);
            setQueryRevision((r) => r + 1);
            setFacetCounts(qRes.facetCounts);
            setTelemetry(qRes.telemetry);
            const nextToast = buildMutationToast({
              type: 'MUTATION_DONE',
              requestId: req.requestId,
              action: 'add',
              affectedCount: 1,
              question: created,
              matchesActiveFilters: matches,
              telemetry: qRes.telemetry,
            });
            if (nextToast) {
              showToast(nextToast);
            }
            break;
          }
          case 'UPDATE_QUESTION': {
            const updated = engine.updateQuestion(req.rowIndex, req.input);
            setHasCustomMutations(true);
            const matches = engine.matchesFilters(
              updated.rowIndex,
              req.activeFilters,
            );
            const qRes = engine.query(
              filtersRef.current,
              sortFieldRef.current,
              sortDirectionRef.current,
            );
            setMatchedCount(qRes.matchedRecords);
            setQueryRevision((r) => r + 1);
            setFacetCounts(qRes.facetCounts);
            setTelemetry(qRes.telemetry);
            const nextToast = buildMutationToast({
              type: 'MUTATION_DONE',
              requestId: req.requestId,
              action: 'update',
              affectedCount: 1,
              question: updated,
              matchesActiveFilters: matches,
              telemetry: qRes.telemetry,
            });
            if (nextToast) {
              showToast(nextToast);
            }
            break;
          }
          case 'CLONE_QUESTION': {
            const cloned = engine.cloneAsNewVersion(req.rowIndex);
            setHasCustomMutations(true);
            const matches = engine.matchesFilters(
              cloned.rowIndex,
              req.activeFilters,
            );
            const qRes = engine.query(
              filtersRef.current,
              sortFieldRef.current,
              sortDirectionRef.current,
            );
            setMatchedCount(qRes.matchedRecords);
            setQueryRevision((r) => r + 1);
            setFacetCounts(qRes.facetCounts);
            setTelemetry(qRes.telemetry);
            const nextToast = buildMutationToast({
              type: 'MUTATION_DONE',
              requestId: req.requestId,
              action: 'clone',
              affectedCount: 1,
              question: cloned,
              matchesActiveFilters: matches,
              telemetry: qRes.telemetry,
            });
            if (nextToast) {
              showToast(nextToast);
            }
            break;
          }
          case 'DELETE_ROWS': {
            const count = engine.deleteRows(req.rowIndices);
            if (count > 0) {
              setHasCustomMutations(true);
            }
            const qRes = engine.query(
              filtersRef.current,
              sortFieldRef.current,
              sortDirectionRef.current,
            );
            setMatchedCount(qRes.matchedRecords);
            setQueryRevision((r) => r + 1);
            setFacetCounts(qRes.facetCounts);
            setTelemetry(qRes.telemetry);
            const nextToast = buildMutationToast({
              type: 'MUTATION_DONE',
              requestId: req.requestId,
              action: 'delete',
              affectedCount: count,
              telemetry: qRes.telemetry,
            });
            if (nextToast) {
              showToast(nextToast);
            }
            break;
          }
          case 'UNDO_DELETE': {
            const count = engine.undoLastDelete();
            const qRes = engine.query(
              filtersRef.current,
              sortFieldRef.current,
              sortDirectionRef.current,
            );
            setMatchedCount(qRes.matchedRecords);
            setQueryRevision((r) => r + 1);
            setFacetCounts(qRes.facetCounts);
            setTelemetry(qRes.telemetry);
            const nextToast = buildMutationToast({
              type: 'MUTATION_DONE',
              requestId: req.requestId,
              action: 'undo',
              affectedCount: count,
              telemetry: qRes.telemetry,
            });
            if (nextToast) {
              showToast(nextToast);
            }
            break;
          }
          case 'TOGGLE_SELECT': {
            engine.toggleRowSelection(req.rowIndex);
            setSelectedMap(engine.getSelectedRowSet(req.visibleIndices));
            const tel = engine.getTelemetry(0);
            setTelemetry((prev) => ({
              ...prev,
              selectedCount: tel.selectedCount,
              activeInUseSelectedCount: tel.activeInUseSelectedCount,
            }));
            break;
          }
          case 'SELECT_ROWS': {
            engine.selectRows(req.rowIndices, req.selected);
            setSelectedMap(engine.getSelectedRowSet(req.visibleIndices));
            const tel = engine.getTelemetry(0);
            setTelemetry((prev) => ({
              ...prev,
              selectedCount: tel.selectedCount,
              activeInUseSelectedCount: tel.activeInUseSelectedCount,
            }));
            break;
          }
          case 'SELECT_ALL_MATCHED': {
            engine.selectAllMatched();
            setSelectedMap(engine.getSelectedRowSet(req.visibleIndices));
            const tel = engine.getTelemetry(0);
            setTelemetry((prev) => ({
              ...prev,
              selectedCount: tel.selectedCount,
              activeInUseSelectedCount: tel.activeInUseSelectedCount,
            }));
            break;
          }
          case 'CLEAR_SELECTION': {
            engine.clearSelection();
            setSelectedMap({});
            setTelemetry((prev) => ({
              ...prev,
              selectedCount: 0,
              activeInUseSelectedCount: 0,
            }));
            break;
          }
          case 'BULK_UPDATE_STATUS': {
            const count = engine.bulkUpdateStatus(req.status);
            if (count > 0) {
              setHasCustomMutations(true);
            }
            const qRes = engine.query(
              filtersRef.current,
              sortFieldRef.current,
              sortDirectionRef.current,
            );
            setMatchedCount(qRes.matchedRecords);
            setQueryRevision((r) => r + 1);
            setFacetCounts(qRes.facetCounts);
            setTelemetry(qRes.telemetry);
            const nextToast = buildMutationToast({
              type: 'MUTATION_DONE',
              requestId: req.requestId,
              action: 'bulk_status',
              affectedCount: count,
              telemetry: qRes.telemetry,
            });
            if (nextToast) {
              showToast(nextToast);
            }
            break;
          }
          case 'BULK_UPDATE_DIFFICULTY': {
            const count = engine.bulkUpdateDifficulty(req.difficulty);
            if (count > 0) {
              setHasCustomMutations(true);
            }
            const qRes = engine.query(
              filtersRef.current,
              sortFieldRef.current,
              sortDirectionRef.current,
            );
            setMatchedCount(qRes.matchedRecords);
            setQueryRevision((r) => r + 1);
            setFacetCounts(qRes.facetCounts);
            setTelemetry(qRes.telemetry);
            const nextToast = buildMutationToast({
              type: 'MUTATION_DONE',
              requestId: req.requestId,
              action: 'bulk_difficulty',
              affectedCount: count,
              telemetry: qRes.telemetry,
            });
            if (nextToast) {
              showToast(nextToast);
            }
            break;
          }
          case 'BULK_DELETE': {
            const count = engine.bulkDeleteSelected();
            if (count > 0) {
              setHasCustomMutations(true);
            }
            const qRes = engine.query(
              filtersRef.current,
              sortFieldRef.current,
              sortDirectionRef.current,
            );
            setMatchedCount(qRes.matchedRecords);
            setQueryRevision((r) => r + 1);
            setFacetCounts(qRes.facetCounts);
            setTelemetry(qRes.telemetry);
            setSelectedMap({});
            const nextToast = buildMutationToast({
              type: 'MUTATION_DONE',
              requestId: req.requestId,
              action: 'bulk_delete',
              affectedCount: count,
              telemetry: qRes.telemetry,
            });
            if (nextToast) {
              showToast(nextToast);
            }
            break;
          }
        }
      });
    },
    [buildMutationToast, showToast],
  );

  const runQuery = useCallback(
    (
      nextFilters: QuestionFilters,
      nextSortField: QuestionSortField,
      nextSortDir: SortDirection,
    ) => {
      const id = nextId();
      latestQueryIdRef.current = id;
      setIsQuerying(true);
      dispatchToEngine({
        type: 'QUERY',
        requestId: id,
        filters: nextFilters,
        sortField: nextSortField,
        sortDirection: nextSortDir,
      });
    },
    [dispatchToEngine],
  );

  useEffect(() => {
    setIsBuilding(true);
    setBuildProgress(0);
    setHasCustomMutations(false);
    setWindowRows([]);
    setSelectedMap({});

    if (typeof Worker !== 'undefined') {
      const worker = new Worker(
        new URL('../engine/questionEngine.worker.ts', import.meta.url),
        { type: 'module' },
      );
      workerRef.current = worker;

      worker.onerror = () => {
        setIsBuilding(false);
        setIsQuerying(false);
        showToast({
          tone: 'error',
          message:
            'Web Worker gặp lỗi xử lý dữ liệu hoặc thiếu bộ nhớ. Vui lòng thử giảm quy mô hoặc tải lại trang.',
        });
      };

      worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const msg = event.data;

        switch (msg.type) {
          case 'INIT_PROGRESS': {
            setBuildProgress(msg.percent);
            break;
          }
          case 'INIT_DONE': {
            setIsBuilding(false);
            setBuildProgress(100);
            setTelemetry(msg.telemetry);
            runQuery(
              filtersRef.current,
              sortFieldRef.current,
              sortDirectionRef.current,
            );
            break;
          }
          case 'QUERY_DONE': {
            if (msg.requestId !== latestQueryIdRef.current) {
              return;
            }
            startTransition(() => {
              setMatchedCount(msg.matchedRecords);
              setQueryRevision((r) => r + 1);
              setFacetCounts(msg.facetCounts);
              setTelemetry(msg.telemetry);
              setIsQuerying(false);
            });
            break;
          }
          case 'WINDOW_DONE': {
            if (msg.requestId !== latestWindowIdRef.current) {
              return;
            }
            setWindowStart(msg.start);
            setWindowRows(msg.rows);
            setSelectedMap(msg.selectedMap);
            break;
          }
          case 'MUTATION_DONE': {
            if (msg.action !== 'undo' && msg.affectedCount > 0) {
              setHasCustomMutations(true);
            }
            const nextToast = buildMutationToast(msg);
            if (nextToast) {
              showToast(nextToast);
            }
            runQuery(
              filtersRef.current,
              sortFieldRef.current,
              sortDirectionRef.current,
            );
            break;
          }
          case 'SELECTION_DONE': {
            setSelectedMap(msg.selectedMap);
            setTelemetry((prev) => ({
              ...prev,
              selectedCount: msg.selectedCount,
              activeInUseSelectedCount: msg.activeInUseSelectedCount,
            }));
            break;
          }
        }
      };

      worker.postMessage({
        type: 'INIT',
        requestId: nextId(),
        count: datasetSize,
      } satisfies WorkerRequest);

      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    }

    dispatchToEngine({
      type: 'INIT',
      requestId: nextId(),
      count: datasetSize,
    });
    return undefined;
  }, [datasetSize, dispatchToEngine, runQuery, buildMutationToast, showToast]);

  const totalPages = Math.max(1, Math.ceil(matchedCount / pageSize));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);

  const requestedWindow = useMemo(() => {
    if (matchedCount === 0) {
      return { start: 0, end: 0 };
    }
    if (viewMode === 'paginated') {
      const start = safePageIndex * pageSize;
      return { start, end: Math.min(matchedCount, start + pageSize) };
    }
    const start = Math.max(0, Math.min(virtualRange.start, matchedCount - 1));
    const end = Math.min(matchedCount, Math.max(start + 1, virtualRange.end));
    return { start, end };
  }, [
    matchedCount,
    viewMode,
    safePageIndex,
    pageSize,
    virtualRange.start,
    virtualRange.end,
  ]);

  useEffect(() => {
    if (isBuilding) {
      return;
    }
    if (requestedWindow.end <= requestedWindow.start) {
      setWindowRows([]);
      setSelectedMap({});
      return;
    }
    const id = nextId();
    latestWindowIdRef.current = id;
    dispatchToEngine({
      type: 'GET_WINDOW',
      requestId: id,
      start: requestedWindow.start,
      end: requestedWindow.end,
    });
  }, [
    requestedWindow.start,
    requestedWindow.end,
    queryRevision,
    isBuilding,
    dispatchToEngine,
  ]);

  const activeWindowIndices = useMemo(
    () => windowRows.map((row) => row.rowIndex),
    [windowRows],
  );

  const updateFilters = useCallback(
    (updater: QuestionFilters | ((prev: QuestionFilters) => QuestionFilters)) => {
      setFiltersState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        setPageIndex(0);
        runQuery(next, sortFieldRef.current, sortDirectionRef.current);
        return next;
      });
    },
    [runQuery],
  );

  const resetAllFilters = useCallback(() => {
    setFiltersState(EMPTY_FILTERS);
    setPageIndex(0);
    runQuery(EMPTY_FILTERS, sortFieldRef.current, sortDirectionRef.current);
  }, [runQuery]);

  const toggleSort = useCallback(
    (field: QuestionSortField) => {
      let nextDir: SortDirection = 'desc';
      if (sortFieldRef.current === field) {
        nextDir = sortDirectionRef.current === 'asc' ? 'desc' : 'asc';
      } else if (field === 'rowIndex') {
        nextDir = 'desc';
      } else {
        nextDir = 'asc';
      }
      setSortFieldState(field);
      setSortDirectionState(nextDir);
      setPageIndex(0);
      runQuery(filtersRef.current, field, nextDir);
    },
    [runQuery],
  );

  const setPageSize = useCallback((nextSize: number) => {
    setPageSizeState(nextSize);
    setPageIndex(0);
  }, []);

  const goToPreviousPage = useCallback(() => {
    setPageIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const goToNextPage = useCallback(() => {
    setPageIndex((prev) => Math.min(totalPages - 1, prev + 1));
  }, [totalPages]);

  const addQuestion = useCallback(
    (input: QuestionMutationInput) => {
      setPageIndex(0);
      dispatchToEngine({
        type: 'ADD_QUESTION',
        requestId: nextId(),
        input,
        activeFilters: filtersRef.current,
      });
    },
    [dispatchToEngine],
  );

  const updateQuestion = useCallback(
    (rowIndex: number, input: QuestionMutationInput) => {
      dispatchToEngine({
        type: 'UPDATE_QUESTION',
        requestId: nextId(),
        rowIndex,
        input,
        activeFilters: filtersRef.current,
      });
    },
    [dispatchToEngine],
  );

  const cloneQuestionVersion = useCallback(
    (rowIndex: number) => {
      setPageIndex(0);
      dispatchToEngine({
        type: 'CLONE_QUESTION',
        requestId: nextId(),
        rowIndex,
        activeFilters: filtersRef.current,
      });
    },
    [dispatchToEngine],
  );

  const deleteQuestion = useCallback(
    (rowIndex: number) => {
      dispatchToEngine({
        type: 'DELETE_ROWS',
        requestId: nextId(),
        rowIndices: [rowIndex],
      });
    },
    [dispatchToEngine],
  );

  const undoLastDelete = useCallback(() => {
    dispatchToEngine({ type: 'UNDO_DELETE', requestId: nextId() });
  }, [dispatchToEngine]);

  const toggleRowSelection = useCallback(
    (rowIndex: number) => {
      dispatchToEngine({
        type: 'TOGGLE_SELECT',
        requestId: nextId(),
        rowIndex,
        visibleIndices: activeWindowIndices,
      });
    },
    [activeWindowIndices, dispatchToEngine],
  );

  const selectVisibleWindow = useCallback(
    (selected: boolean) => {
      dispatchToEngine({
        type: 'SELECT_ROWS',
        requestId: nextId(),
        rowIndices: activeWindowIndices,
        selected,
        visibleIndices: activeWindowIndices,
      });
    },
    [activeWindowIndices, dispatchToEngine],
  );

  const selectAllMatched = useCallback(() => {
    dispatchToEngine({
      type: 'SELECT_ALL_MATCHED',
      requestId: nextId(),
      visibleIndices: activeWindowIndices,
    });
  }, [activeWindowIndices, dispatchToEngine]);

  const clearSelection = useCallback(() => {
    dispatchToEngine({
      type: 'CLEAR_SELECTION',
      requestId: nextId(),
      visibleIndices: activeWindowIndices,
    });
  }, [activeWindowIndices, dispatchToEngine]);

  const bulkUpdateStatus = useCallback(
    (status: QuestionStatus) => {
      dispatchToEngine({
        type: 'BULK_UPDATE_STATUS',
        requestId: nextId(),
        status,
      });
    },
    [dispatchToEngine],
  );

  const bulkUpdateDifficulty = useCallback(
    (difficulty: DifficultyLevel) => {
      dispatchToEngine({
        type: 'BULK_UPDATE_DIFFICULTY',
        requestId: nextId(),
        difficulty,
      });
    },
    [dispatchToEngine],
  );

  const bulkDeleteSelected = useCallback(() => {
    dispatchToEngine({
      type: 'BULK_DELETE',
      requestId: nextId(),
    });
  }, [dispatchToEngine]);

  return {
    datasetSize,
    setDatasetSize,
    hasCustomMutations,
    filters,
    updateFilters,
    resetAllFilters,
    sortField,
    sortDirection,
    toggleSort,
    viewMode,
    setViewMode,
    currentPage: safePageIndex + 1,
    totalPages,
    pageSize,
    setPageSize,
    goToPreviousPage,
    goToNextPage,
    matchedCount,
    queryRevision,
    windowStart,
    windowRows,
    activeWindowIndices,
    setVirtualRange,
    selectedMap,
    facetCounts,
    telemetry,
    isBuilding,
    buildProgress,
    isQuerying,
    toasts,
    showToast,
    dismissToast,
    addQuestion,
    updateQuestion,
    cloneQuestionVersion,
    deleteQuestion,
    undoLastDelete,
    toggleRowSelection,
    selectVisibleWindow,
    selectAllMatched,
    clearSelection,
    bulkUpdateStatus,
    bulkUpdateDifficulty,
    bulkDeleteSelected,
  };
}
