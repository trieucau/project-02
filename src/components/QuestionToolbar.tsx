import { SUBJECT_OPTIONS } from '../constants/question';
import type { SubjectFilterValue } from '../hooks/useQuestionGrid';

interface QuestionToolbarProps {
  searchKeyword: string;
  selectedSubject: SubjectFilterValue;
  onSearchChange: (keyword: string) => void;
  onClearSearch: () => void;
  onSubjectChange: (subject: SubjectFilterValue) => void;
  onOpenAddDialog: () => void;
}

export function QuestionToolbar({
  searchKeyword,
  selectedSubject,
  onSearchChange,
  onClearSearch,
  onSubjectChange,
  onOpenAddDialog,
}: QuestionToolbarProps) {
  return (
    <section className="toolbar" aria-label="Bộ công cụ tìm kiếm và lọc">
      <div className="toolbar-controls">
        <div className="field-group field-search">
          <label htmlFor="question-search" className="field-label">
            Tìm kiếm
          </label>
          <div className="search-input-wrap">
            <input
              id="question-search"
              type="text"
              className="control-input"
              placeholder="Tìm theo nội dung câu hỏi..."
              value={searchKeyword}
              onChange={(event) => onSearchChange(event.target.value)}
            />
            {searchKeyword.length > 0 && (
              <button
                type="button"
                className="clear-search-btn"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={onClearSearch}
              >
                ×
              </button>
            )}
          </div>
        </div>

        <div className="field-group field-subject">
          <label htmlFor="subject-filter" className="field-label">
            Môn học
          </label>
          <select
            id="subject-filter"
            className="control-select"
            value={selectedSubject}
            onChange={(event) =>
              onSubjectChange(event.target.value as SubjectFilterValue)
            }
          >
            <option value="ALL">Tất cả môn học</option>
            {SUBJECT_OPTIONS.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="toolbar-actions">
        <button
          type="button"
          className="btn-primary"
          onClick={onOpenAddDialog}
        >
          Thêm mới
        </button>
      </div>
    </section>
  );
}
