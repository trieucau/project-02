import { useState } from 'react';
import { AddQuestionDialog } from './components/AddQuestionDialog';
import { Pagination } from './components/Pagination';
import { QuestionTable } from './components/QuestionTable';
import { QuestionToolbar } from './components/QuestionToolbar';
import { MOCK_QUESTIONS } from './data/mockQuestions';
import { useQuestionGrid } from './hooks/useQuestionGrid';

export function App() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const {
    totalAllItems,
    searchKeyword,
    selectedSubject,
    paginatedQuestions,
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    setSearchKeyword,
    clearSearch,
    setSelectedSubject,
    goToPreviousPage,
    goToNextPage,
    addQuestion,
  } = useQuestionGrid(MOCK_QUESTIONS);

  const isFiltered =
    searchKeyword.trim().length > 0 || selectedSubject !== 'ALL';

  const emptyMessage = isFiltered
    ? 'Không tìm thấy câu hỏi phù hợp với điều kiện tìm kiếm hoặc lọc.'
    : 'Không có dữ liệu câu hỏi.';

  return (
    <div className="app-shell">
      <header className="page-header">
        <div>
          <h1 className="page-title">Quản lý câu hỏi</h1>
          <p className="page-subtitle">
            Danh sách câu hỏi hệ thống quản trị (Tổng số: {totalAllItems} câu hỏi)
          </p>
        </div>
      </header>

      <main className="card">
        <QuestionToolbar
          searchKeyword={searchKeyword}
          selectedSubject={selectedSubject}
          onSearchChange={setSearchKeyword}
          onClearSearch={clearSearch}
          onSubjectChange={setSelectedSubject}
          onOpenAddDialog={() => setIsAddDialogOpen(true)}
        />

        <QuestionTable
          data={paginatedQuestions}
          emptyMessage={emptyMessage}
        />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPreviousPage={goToPreviousPage}
          onNextPage={goToNextPage}
        />
      </main>

      <AddQuestionDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onSubmit={addQuestion}
      />
    </div>
  );
}

export default App;
