import { QuestionEngine } from './QuestionEngine';
import type { WorkerRequest, WorkerResponse } from './workerProtocol';

const engine = new QuestionEngine();
let activeInitId = 0;

function post(message: WorkerResponse): void {
  self.postMessage(message);
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;

  switch (req.type) {
    case 'INIT': {
      activeInitId = req.requestId;
      const completed = await engine.initDatasetAsync(
        req.count,
        (percent) => {
          if (req.requestId === activeInitId) {
            post({ type: 'INIT_PROGRESS', requestId: req.requestId, percent });
          }
        },
        () => req.requestId !== activeInitId,
      );
      if (completed) {
        post({
          type: 'INIT_DONE',
          requestId: req.requestId,
          telemetry: engine.getTelemetry(engine.getActiveCount()),
        });
      }
      break;
    }

    case 'QUERY': {
      const { matchedRecords, facetCounts, telemetry } = engine.query(
        req.filters,
        req.sortField,
        req.sortDirection,
      );
      post({
        type: 'QUERY_DONE',
        requestId: req.requestId,
        matchedRecords,
        facetCounts,
        telemetry,
      });
      break;
    }

    case 'GET_WINDOW': {
      const { rows, selectedMap } = engine.getWindow(req.start, req.end);
      post({
        type: 'WINDOW_DONE',
        requestId: req.requestId,
        start: req.start,
        rows,
        selectedMap,
      });
      break;
    }

    case 'ADD_QUESTION': {
      const question = engine.addQuestion(req.input);
      post({
        type: 'MUTATION_DONE',
        requestId: req.requestId,
        action: 'add',
        affectedCount: 1,
        question,
        matchesActiveFilters: engine.matchesFilters(
          question.rowIndex,
          req.activeFilters,
        ),
        telemetry: engine.getTelemetry(engine.getActiveCount()),
      });
      break;
    }

    case 'UPDATE_QUESTION': {
      const question = engine.updateQuestion(req.rowIndex, req.input);
      post({
        type: 'MUTATION_DONE',
        requestId: req.requestId,
        action: 'update',
        affectedCount: 1,
        question,
        matchesActiveFilters: engine.matchesFilters(
          question.rowIndex,
          req.activeFilters,
        ),
        telemetry: engine.getTelemetry(engine.getActiveCount()),
      });
      break;
    }

    case 'CLONE_QUESTION': {
      const question = engine.cloneAsNewVersion(req.rowIndex);
      post({
        type: 'MUTATION_DONE',
        requestId: req.requestId,
        action: 'clone',
        affectedCount: 1,
        question,
        matchesActiveFilters: engine.matchesFilters(
          question.rowIndex,
          req.activeFilters,
        ),
        telemetry: engine.getTelemetry(engine.getActiveCount()),
      });
      break;
    }

    case 'DELETE_ROWS': {
      const affectedCount = engine.deleteRows(req.rowIndices);
      post({
        type: 'MUTATION_DONE',
        requestId: req.requestId,
        action: 'delete',
        affectedCount,
        telemetry: engine.getTelemetry(engine.getActiveCount()),
      });
      break;
    }

    case 'UNDO_DELETE': {
      const affectedCount = engine.undoLastDelete();
      post({
        type: 'MUTATION_DONE',
        requestId: req.requestId,
        action: 'undo',
        affectedCount,
        telemetry: engine.getTelemetry(engine.getActiveCount()),
      });
      break;
    }

    case 'TOGGLE_SELECT': {
      engine.toggleRowSelection(req.rowIndex);
      const selectedMap = engine.getSelectedRowSet(req.visibleIndices);
      const tel = engine.getTelemetry(0);
      post({
        type: 'SELECTION_DONE',
        requestId: req.requestId,
        selectedCount: tel.selectedCount,
        activeInUseSelectedCount: tel.activeInUseSelectedCount,
        selectedMap,
      });
      break;
    }

    case 'SELECT_ROWS': {
      engine.selectRows(req.rowIndices, req.selected);
      const selectedMap = engine.getSelectedRowSet(req.visibleIndices);
      const tel = engine.getTelemetry(0);
      post({
        type: 'SELECTION_DONE',
        requestId: req.requestId,
        selectedCount: tel.selectedCount,
        activeInUseSelectedCount: tel.activeInUseSelectedCount,
        selectedMap,
      });
      break;
    }

    case 'SELECT_ALL_MATCHED': {
      engine.selectAllMatched();
      const selectedMap = engine.getSelectedRowSet(req.visibleIndices);
      const tel = engine.getTelemetry(0);
      post({
        type: 'SELECTION_DONE',
        requestId: req.requestId,
        selectedCount: tel.selectedCount,
        activeInUseSelectedCount: tel.activeInUseSelectedCount,
        selectedMap,
      });
      break;
    }

    case 'CLEAR_SELECTION': {
      engine.clearSelection();
      post({
        type: 'SELECTION_DONE',
        requestId: req.requestId,
        selectedCount: 0,
        activeInUseSelectedCount: 0,
        selectedMap: {},
      });
      break;
    }

    case 'BULK_UPDATE_STATUS': {
      const affectedCount = engine.bulkUpdateStatus(req.status);
      post({
        type: 'MUTATION_DONE',
        requestId: req.requestId,
        action: 'bulk_status',
        affectedCount,
        telemetry: engine.getTelemetry(engine.getActiveCount()),
      });
      break;
    }

    case 'BULK_UPDATE_DIFFICULTY': {
      const affectedCount = engine.bulkUpdateDifficulty(req.difficulty);
      post({
        type: 'MUTATION_DONE',
        requestId: req.requestId,
        action: 'bulk_difficulty',
        affectedCount,
        telemetry: engine.getTelemetry(engine.getActiveCount()),
      });
      break;
    }

    case 'BULK_DELETE': {
      const affectedCount = engine.bulkDeleteSelected();
      post({
        type: 'MUTATION_DONE',
        requestId: req.requestId,
        action: 'bulk_delete',
        affectedCount,
        telemetry: engine.getTelemetry(engine.getActiveCount()),
      });
      break;
    }
  }
};
