import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { BulkActionBar } from './components/BulkActionBar';
import { EnterpriseQuestionGrid } from './components/EnterpriseQuestionGrid';
import { FilterPanel } from './components/FilterPanel';
import { GridToolbar } from './components/GridToolbar';
import { Pagination } from './components/Pagination';
import { PerformanceHud } from './components/PerformanceHud';
import { ToastContainer } from './components/ToastContainer';
import {
  DEFAULT_DATASET_SIZE,
  DEFAULT_VISIBLE_COLUMNS,
  type OptionalColumnKey,
} from './constants/question';
import {
  DEFAULT_TOAST_DURATION_MS,
  useQuestionEngine,
} from './hooks/useQuestionEngine';
import type {
  Question,
  RowDensity,
  ToastMessage,
  ViewMode,
} from './types/question';
import { loadFromIndexedDB, saveToIndexedDB } from './utils/draftStorage';

const QuestionFormDialog = lazy(() =>
  import('./components/QuestionFormDialog').then((m) => ({
    default: m.QuestionFormDialog,
  })),
);

const QuestionDetailDrawer = lazy(() =>
  import('./components/QuestionDetailDrawer').then((m) => ({
    default: m.QuestionDetailDrawer,
  })),
);

interface AppProps {
  initialDatasetSize?: number;
}

interface UiPreferences {
  viewMode: ViewMode;
  density: RowDensity;
  visibleColumns: Record<OptionalColumnKey, boolean>;
  toastDurationMs?: number;
}

const UI_PREF_KEY = 'grid-ui-preferences';

export function App({ initialDatasetSize = DEFAULT_DATASET_SIZE }: AppProps) {
  const engine = useQuestionEngine(initialDatasetSize);
  const [density, setDensity] = useState<RowDensity>('compact');
  const [visibleColumns, setVisibleColumns] = useState<
    Record<OptionalColumnKey, boolean>
  >(DEFAULT_VISIBLE_COLUMNS);
  const [toastDurationMs, setToastDurationMs] = useState<number>(
    DEFAULT_TOAST_DURATION_MS,
  );
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(
    null,
  );

  useEffect(() => {
    void loadFromIndexedDB<UiPreferences>(UI_PREF_KEY).then((prefs) => {
      if (!prefs) {
        return;
      }
      if (prefs.viewMode === 'virtual' || prefs.viewMode === 'paginated') {
        engine.setViewMode(prefs.viewMode);
      }
      if (prefs.density === 'compact' || prefs.density === 'comfortable') {
        setDensity(prefs.density);
      }
      if (prefs.visibleColumns) {
        setVisibleColumns((prev) => ({ ...prev, ...prefs.visibleColumns }));
      }
      if (typeof prefs.toastDurationMs === 'number') {
        setToastDurationMs(prefs.toastDurationMs);
      }
    });
    // Chỉ nạp preference 1 lần khi mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistPrefs = useCallback(
    (
      nextViewMode: ViewMode,
      nextDensity: RowDensity,
      nextCols: Record<OptionalColumnKey, boolean>,
      nextToastDurationMs: number,
    ) => {
      void saveToIndexedDB<UiPreferences>(UI_PREF_KEY, {
        viewMode: nextViewMode,
        density: nextDensity,
        visibleColumns: nextCols,
        toastDurationMs: nextToastDurationMs,
      });
    },
    [],
  );

  const handleChangeViewMode = useCallback(
    (mode: ViewMode) => {
      engine.setViewMode(mode);
      persistPrefs(mode, density, visibleColumns, toastDurationMs);
    },
    [engine, density, visibleColumns, toastDurationMs, persistPrefs],
  );

  const handleChangeDensity = useCallback(
    (nextDensity: RowDensity) => {
      setDensity(nextDensity);
      persistPrefs(
        engine.viewMode,
        nextDensity,
        visibleColumns,
        toastDurationMs,
      );
    },
    [engine.viewMode, visibleColumns, toastDurationMs, persistPrefs],
  );

  const handleToggleColumn = useCallback(
    (col: OptionalColumnKey) => {
      setVisibleColumns((prev) => {
        const next = { ...prev, [col]: !prev[col] };
        persistPrefs(engine.viewMode, density, next, toastDurationMs);
        return next;
      });
    },
    [engine.viewMode, density, toastDurationMs, persistPrefs],
  );

  const handleChangeToastDuration = useCallback(
    (nextDurationMs: number) => {
      setToastDurationMs(nextDurationMs);
      persistPrefs(engine.viewMode, density, visibleColumns, nextDurationMs);
      engine.showToast({
        tone: 'info',
        durationMs: nextDurationMs,
        message:
          nextDurationMs > 0
            ? `Đã đặt thời gian tự tắt thông báo: ${Math.round(nextDurationMs / 1000)} giây.`
            : 'Đã chuyển thông báo sang chế độ giữ cố định (tắt thủ công).',
      });
    },
    [engine, density, visibleColumns, persistPrefs],
  );

  const hasActiveFilter =
    engine.filters.keyword.trim().length > 0 ||
    engine.filters.subjects.length > 0 ||
    engine.filters.gradeLevels.length > 0 ||
    engine.filters.bloomLevels.length > 0 ||
    engine.filters.difficulties.length > 0 ||
    engine.filters.questionTypes.length > 0 ||
    engine.filters.statuses.length > 0 ||
    Boolean(engine.filters.hasImageOnly);

  const emptyMessage = hasActiveFilter
    ? 'Không tìm thấy câu hỏi phù hợp với bộ lọc đa thuộc tính hiện tại.'
    : 'Ngân hàng câu hỏi hiện đang trống.';

  const handleToastAction = useCallback(
    (toast: ToastMessage) => {
      if (toast.actionType === 'undo') {
        engine.undoLastDelete();
        engine.dismissToast(toast.id);
        return;
      }
      if (toast.actionType === 'reset_filters') {
        engine.resetAllFilters();
        engine.dismissToast(toast.id);
      }
    },
    [engine],
  );

  return (
    <div className="app-shell">
      <header className="page-header">
        <div>
          <div className="brand-eyebrow">Question Bank Management Module</div>
          <h1 className="page-title">Ngân hàng câu hỏi</h1>
          <p className="page-subtitle">
            Kiến trúc Web Worker + Packed Columnar + Bitset + Scaled Virtual Grid hỗ trợ tới 10.000.000 bản ghi không giật lag
          </p>
        </div>
      </header>

      <PerformanceHud
        datasetSize={engine.datasetSize}
        telemetry={engine.telemetry}
        isBuilding={engine.isBuilding}
        buildProgress={engine.buildProgress}
        isQuerying={engine.isQuerying}
        hasCustomMutations={engine.hasCustomMutations}
        onChangeScale={engine.setDatasetSize}
      />

      <main className="card">
        <FilterPanel
          filters={engine.filters}
          facetCounts={engine.facetCounts}
          onChangeFilters={engine.updateFilters}
          onResetAll={engine.resetAllFilters}
        />

        <GridToolbar
          viewMode={engine.viewMode}
          density={density}
          visibleColumns={visibleColumns}
          toastDurationMs={toastDurationMs}
          onChangeViewMode={handleChangeViewMode}
          onChangeDensity={handleChangeDensity}
          onToggleColumn={handleToggleColumn}
          onChangeToastDuration={handleChangeToastDuration}
          onOpenAddDialog={() => setIsAddDialogOpen(true)}
        />

        <BulkActionBar
          selectedCount={engine.telemetry.selectedCount}
          activeInUseSelectedCount={engine.telemetry.activeInUseSelectedCount}
          matchedRecords={engine.telemetry.matchedRecords}
          onSelectAllMatched={engine.selectAllMatched}
          onClearSelection={engine.clearSelection}
          onBulkUpdateStatus={engine.bulkUpdateStatus}
          onBulkUpdateDifficulty={engine.bulkUpdateDifficulty}
          onBulkDelete={engine.bulkDeleteSelected}
        />

        <EnterpriseQuestionGrid
          viewMode={engine.viewMode}
          density={density}
          visibleColumns={visibleColumns}
          matchedCount={engine.matchedCount}
          queryRevision={engine.queryRevision}
          windowStart={engine.windowStart}
          windowRows={engine.windowRows}
          activeWindowIndices={engine.activeWindowIndices}
          selectedMap={engine.selectedMap}
          sortField={engine.sortField}
          sortDirection={engine.sortDirection}
          emptyMessage={emptyMessage}
          hasActiveFilter={hasActiveFilter}
          onResetFilters={engine.resetAllFilters}
          onVirtualRangeChange={engine.setVirtualRange}
          onToggleSort={engine.toggleSort}
          onToggleSelectRow={engine.toggleRowSelection}
          onSelectVisibleRows={engine.selectVisibleWindow}
          onOpenDetail={setSelectedQuestion}
        />

        {engine.viewMode === 'paginated' && (
          <Pagination
            currentPage={engine.currentPage}
            totalPages={engine.totalPages}
            totalItems={engine.telemetry.matchedRecords}
            pageSize={engine.pageSize}
            onPageSizeChange={engine.setPageSize}
            onPreviousPage={engine.goToPreviousPage}
            onNextPage={engine.goToNextPage}
          />
        )}
      </main>

      <Suspense fallback={null}>
        {isAddDialogOpen && (
          <QuestionFormDialog
            isOpen={isAddDialogOpen}
            onClose={() => setIsAddDialogOpen(false)}
            onSubmit={engine.addQuestion}
          />
        )}

        {selectedQuestion && (
          <QuestionDetailDrawer
            question={selectedQuestion}
            onClose={() => setSelectedQuestion(null)}
            onUpdate={engine.updateQuestion}
            onCloneVersion={engine.cloneQuestionVersion}
            onDelete={engine.deleteQuestion}
          />
        )}
      </Suspense>
      <ToastContainer
        toasts={engine.toasts}
        defaultDurationMs={toastDurationMs}
        onAction={handleToastAction}
        onDismiss={engine.dismissToast}
      />
    </div>
  );
}

export default App;
