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

const INITIAL_TELEMETRY: EngineTelemetry = {
  totalRecords: 0,
  matchedRecords: 0,
  selectedCount: 0,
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

  const [matchedIndices, setMatchedIndices] = useState<Int32Array>(
    () => new Int32Array(0),
  );
  const [rowsByIndex, setRowsByIndex] = useState<Record<number, Question>>({});
  const [selectedMap, setSelectedMap] = useState<Record<number, boolean>>({});
  const [facetCounts, setFacetCounts] = useState<FacetCounts | null>(null);
  const [telemetry, setTelemetry] = useState<EngineTelemetry>(INITIAL_TELEMETRY);

  const [isBuilding, setIsBuilding] = useState(true);
  const [buildProgress, setBuildProgress] = useState(0);
  const [isQuerying, setIsQuerying] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [, startTransition] = useTransition();

  const workerRef = useRef<Worker | null>(null);
  const fallbackEngineRef = useRef<QuestionEngine | null>(null);
  const requestIdRef = useRef(0);
  const latestQueryIdRef = useRef(0);
  const latestRowsIdRef = useRef(0);
  const filtersRef = useRef(filters);
  const sortFieldRef = useRef(sortField);
  const sortDirectionRef = useRef(sortDirection);

  filtersRef.current = filters;
  sortFieldRef.current = sortField;
  sortDirectionRef.current = sortDirection;

  const showToast = useCallback(
    (
      message: string,
      tone: ToastMessage['tone'] = 'success',
      canUndo = false,
    ) => {
      setToast({
        id: String(Date.now()),
        message,
        tone,
        canUndo,
      });
    },
    [],
  );

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const nextId = () => {
    requestIdRef.current += 1;
    return requestIdRef.current;
  };

  const dispatchToEngine = useCallback((req: WorkerRequest) => {
    if (workerRef.current) {
      workerRef.current.postMessage(req);
      return;
    }

    // Fallback đồng bộ/microtask trong môi trường không có Worker (VD: jsdom tests)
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
          setMatchedIndices(qRes.indices);
          setFacetCounts(qRes.facetCounts);
          setTelemetry(qRes.telemetry);
          break;
        }
        case 'QUERY': {
          const qRes = engine.query(req.filters, req.sortField, req.sortDirection);
          if (req.requestId === latestQueryIdRef.current) {
            setMatchedIndices(qRes.indices);
            setFacetCounts(qRes.facetCounts);
            setTelemetry(qRes.telemetry);
            setIsQuerying(false);
          }
          break;
        }
        case 'GET_ROWS': {
          if (req.requestId === latestRowsIdRef.current) {
            const rows = engine.getRows(req.indices);
            const nextMap: Record<number, Question> = {};
            for (const row of rows) {
              nextMap[row.rowIndex] = row;
            }
            setRowsByIndex(nextMap);
            setSelectedMap(engine.getSelectedRowSet(req.indices));
          }
          break;
        }
        case 'ADD_QUESTION': {
          const created = engine.addQuestion(req.input);
          const qRes = engine.query(
            filtersRef.current,
            sortFieldRef.current,
            sortDirectionRef.current,
          );
          setMatchedIndices(qRes.indices);
          setFacetCounts(qRes.facetCounts);
          setTelemetry(qRes.telemetry);
          showToast(`Đã thêm câu hỏi ${created.code}.`);
          break;
        }
        case 'UPDATE_QUESTION': {
          const updated = engine.updateQuestion(req.rowIndex, req.input);
          const qRes = engine.query(
            filtersRef.current,
            sortFieldRef.current,
            sortDirectionRef.current,
          );
          setMatchedIndices(qRes.indices);
          setFacetCounts(qRes.facetCounts);
          setTelemetry(qRes.telemetry);
          showToast(`Đã cập nhật câu hỏi ${updated.code}.`);
          break;
        }
        case 'CLONE_QUESTION': {
          const cloned = engine.cloneAsNewVersion(req.rowIndex);
          const qRes = engine.query(
            filtersRef.current,
            sortFieldRef.current,
            sortDirectionRef.current,
          );
          setMatchedIndices(qRes.indices);
          setFacetCounts(qRes.facetCounts);
          setTelemetry(qRes.telemetry);
          showToast(
            `Đã tạo phiên bản v${cloned.version} (${cloned.code}) ở trạng thái Bản nháp.`,
            'info',
          );
          break;
        }
        case 'DELETE_ROWS': {
          const count = engine.deleteRows(req.rowIndices);
          const qRes = engine.query(
            filtersRef.current,
            sortFieldRef.current,
            sortDirectionRef.current,
          );
          setMatchedIndices(qRes.indices);
          setFacetCounts(qRes.facetCounts);
          setTelemetry(qRes.telemetry);
          if (count > 0) {
            showToast(`Đã xóa ${count.toLocaleString('vi-VN')} câu hỏi.`, 'warning', true);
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
          setMatchedIndices(qRes.indices);
          setFacetCounts(qRes.facetCounts);
          setTelemetry(qRes.telemetry);
          if (count > 0) {
            showToast(`Đã khôi phục ${count.toLocaleString('vi-VN')} câu hỏi.`, 'info');
          }
          break;
        }
        case 'TOGGLE_SELECT': {
          engine.toggleRowSelection(req.rowIndex);
          setSelectedMap(engine.getSelectedRowSet(req.visibleIndices));
          setTelemetry((prev) => ({
            ...prev,
            selectedCount: engine.getTelemetry(prev.matchedRecords).selectedCount,
          }));
          break;
        }
        case 'SELECT_ROWS': {
          engine.selectRows(req.rowIndices, req.selected);
          setSelectedMap(engine.getSelectedRowSet(req.visibleIndices));
          setTelemetry((prev) => ({
            ...prev,
            selectedCount: engine.getTelemetry(prev.matchedRecords).selectedCount,
          }));
          break;
        }
        case 'SELECT_ALL_MATCHED': {
          engine.selectAllMatched();
          setSelectedMap(engine.getSelectedRowSet(req.visibleIndices));
          setTelemetry((prev) => ({
            ...prev,
            selectedCount: engine.getTelemetry(prev.matchedRecords).selectedCount,
          }));
          break;
        }
        case 'CLEAR_SELECTION': {
          engine.clearSelection();
          setSelectedMap({});
          setTelemetry((prev) => ({ ...prev, selectedCount: 0 }));
          break;
        }
        case 'BULK_UPDATE_STATUS': {
          const count = engine.bulkUpdateStatus(req.status);
          const qRes = engine.query(
            filtersRef.current,
            sortFieldRef.current,
            sortDirectionRef.current,
          );
          setMatchedIndices(qRes.indices);
          setFacetCounts(qRes.facetCounts);
          setTelemetry(qRes.telemetry);
          showToast(
            `Đã cập nhật trạng thái cho ${count.toLocaleString('vi-VN')} câu hỏi.`,
          );
          break;
        }
        case 'BULK_UPDATE_DIFFICULTY': {
          const count = engine.bulkUpdateDifficulty(req.difficulty);
          const qRes = engine.query(
            filtersRef.current,
            sortFieldRef.current,
            sortDirectionRef.current,
          );
          setMatchedIndices(qRes.indices);
          setFacetCounts(qRes.facetCounts);
          setTelemetry(qRes.telemetry);
          showToast(
            `Đã cập nhật độ khó cho ${count.toLocaleString('vi-VN')} câu hỏi.`,
          );
          break;
        }
        case 'BULK_DELETE': {
          const count = engine.bulkDeleteSelected();
          const qRes = engine.query(
            filtersRef.current,
            sortFieldRef.current,
            sortDirectionRef.current,
          );
          setMatchedIndices(qRes.indices);
          setFacetCounts(qRes.facetCounts);
          setTelemetry(qRes.telemetry);
          setSelectedMap({});
          if (count > 0) {
            showToast(
              `Đã xóa hàng loạt ${count.toLocaleString('vi-VN')} câu hỏi.`,
              'warning',
              true,
            );
          }
          break;
        }
      }
    });
  }, [showToast]);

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

  // Khởi tạo Worker & nạp dữ liệu theo datasetSize
  useEffect(() => {
    setIsBuilding(true);
    setBuildProgress(0);
    setRowsByIndex({});
    setSelectedMap({});

    if (typeof Worker !== 'undefined') {
      const worker = new Worker(
        new URL('../engine/questionEngine.worker.ts', import.meta.url),
        { type: 'module' },
      );
      workerRef.current = worker;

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
            const indices = new Int32Array(msg.indicesBuffer);
            startTransition(() => {
              setMatchedIndices(indices);
              setFacetCounts(msg.facetCounts);
              setTelemetry(msg.telemetry);
              setIsQuerying(false);
            });
            break;
          }
          case 'ROWS_DONE': {
            if (msg.requestId !== latestRowsIdRef.current) {
              return;
            }
            const nextMap: Record<number, Question> = {};
            for (const row of msg.rows) {
              nextMap[row.rowIndex] = row;
            }
            setRowsByIndex(nextMap);
            setSelectedMap(msg.selectedMap);
            break;
          }
          case 'MUTATION_DONE': {
            if (msg.action === 'add' && msg.question) {
              showToast(`Đã thêm câu hỏi ${msg.question.code}.`);
            } else if (msg.action === 'update' && msg.question) {
              showToast(`Đã cập nhật câu hỏi ${msg.question.code}.`);
            } else if (msg.action === 'clone' && msg.question) {
              showToast(
                `Đã nhân bản phiên bản v${msg.question.version} (${msg.question.code}) ở trạng thái Bản nháp.`,
                'info',
              );
            } else if (
              (msg.action === 'delete' || msg.action === 'bulk_delete') &&
              msg.affectedCount > 0
            ) {
              showToast(
                `Đã xóa ${msg.affectedCount.toLocaleString('vi-VN')} câu hỏi.`,
                'warning',
                true,
              );
            } else if (msg.action === 'undo' && msg.affectedCount > 0) {
              showToast(
                `Đã khôi phục ${msg.affectedCount.toLocaleString('vi-VN')} câu hỏi.`,
                'info',
              );
            } else if (msg.action === 'bulk_status') {
              showToast(
                `Đã đổi trạng thái cho ${msg.affectedCount.toLocaleString('vi-VN')} câu hỏi.`,
              );
            } else if (msg.action === 'bulk_difficulty') {
              showToast(
                `Đã đổi độ khó cho ${msg.affectedCount.toLocaleString('vi-VN')} câu hỏi.`,
              );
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
  }, [datasetSize, dispatchToEngine, runQuery, showToast]);

  // Tính toán dải index đang cần hydrate (Virtual viewport hoặc Trang hiện tại)
  const totalMatched = matchedIndices.length;
  const totalPages = Math.max(1, Math.ceil(totalMatched / pageSize));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);

  const activeWindowIndices = useMemo(() => {
    if (totalMatched === 0) {
      return [];
    }

    let start = 0;
    let end = 0;
    if (viewMode === 'paginated') {
      start = safePageIndex * pageSize;
      end = Math.min(totalMatched, start + pageSize);
    } else {
      start = Math.max(0, Math.min(virtualRange.start, totalMatched - 1));
      end = Math.min(totalMatched, Math.max(start + 1, virtualRange.end));
    }

    const slice: number[] = [];
    for (let i = start; i < end; i++) {
      slice.push(matchedIndices[i]);
    }
    return slice;
  }, [
    matchedIndices,
    totalMatched,
    viewMode,
    safePageIndex,
    pageSize,
    virtualRange.start,
    virtualRange.end,
  ]);

  // Hydrate các dòng đang hiển thị từ Worker/Engine
  useEffect(() => {
    if (isBuilding) {
      return;
    }
    if (activeWindowIndices.length === 0) {
      setRowsByIndex({});
      setSelectedMap({});
      return;
    }
    const id = nextId();
    latestRowsIdRef.current = id;
    dispatchToEngine({
      type: 'GET_ROWS',
      requestId: id,
      indices: activeWindowIndices,
    });
  }, [activeWindowIndices, isBuilding, dispatchToEngine]);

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

  const paginatedRows = useMemo(() => {
    if (viewMode !== 'paginated') {
      return [];
    }
    return activeWindowIndices
      .map((idx) => rowsByIndex[idx])
      .filter((row): row is Question => Boolean(row));
  }, [viewMode, activeWindowIndices, rowsByIndex]);

  return {
    datasetSize,
    setDatasetSize,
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
    matchedIndices,
    rowsByIndex,
    paginatedRows,
    activeWindowIndices,
    setVirtualRange,
    selectedMap,
    facetCounts,
    telemetry,
    isBuilding,
    buildProgress,
    isQuerying,
    toast,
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
