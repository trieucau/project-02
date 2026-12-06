import { Filter, Image as ImageIcon, Search, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import {
  BLOOM_OPTIONS,
  DIFFICULTY_OPTIONS,
  GRADE_OPTIONS,
  QUESTION_TYPE_CONFIG,
  QUESTION_TYPE_OPTIONS,
  STATUS_CONFIG,
  STATUS_OPTIONS,
  SUBJECT_OPTIONS,
} from '../constants/question';
import type {
  BloomLevel,
  DifficultyLevel,
  FacetCounts,
  GradeLevel,
  QuestionFilters,
  QuestionStatus,
  QuestionSubject,
  QuestionType,
} from '../types/question';
import { formatNumber } from '../utils/format';

interface FilterPanelProps {
  filters: QuestionFilters;
  facetCounts: FacetCounts | null;
  onChangeFilters: (
    updater: QuestionFilters | ((prev: QuestionFilters) => QuestionFilters),
  ) => void;
  onResetAll: () => void;
}

export function FilterPanel({
  filters,
  facetCounts,
  onChangeFilters,
  onResetAll,
}: FilterPanelProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const setSingleFacet = <K extends Exclude<keyof QuestionFilters, 'keyword'>>(
    key: K,
    value: string,
  ) => {
    onChangeFilters((prev) => ({
      ...prev,
      [key]: value === 'ALL' ? [] : [value],
    }));
  };

  const activeChips: { label: string; onRemove: () => void }[] = [];

  if (filters.keyword.trim()) {
    activeChips.push({
      label: `Từ khóa: "${filters.keyword.trim()}"`,
      onRemove: () => onChangeFilters((prev) => ({ ...prev, keyword: '' })),
    });
  }
  filters.subjects.forEach((item) => {
    activeChips.push({
      label: `Môn: ${item}`,
      onRemove: () =>
        onChangeFilters((prev) => ({
          ...prev,
          subjects: prev.subjects.filter((s) => s !== item),
        })),
    });
  });
  filters.gradeLevels.forEach((item) => {
    activeChips.push({
      label: `Khối: ${item}`,
      onRemove: () =>
        onChangeFilters((prev) => ({
          ...prev,
          gradeLevels: prev.gradeLevels.filter((g) => g !== item),
        })),
    });
  });
  filters.bloomLevels.forEach((item) => {
    activeChips.push({
      label: `Bloom: ${item}`,
      onRemove: () =>
        onChangeFilters((prev) => ({
          ...prev,
          bloomLevels: prev.bloomLevels.filter((b) => b !== item),
        })),
    });
  });
  filters.difficulties.forEach((item) => {
    activeChips.push({
      label: `Độ khó: ${item}`,
      onRemove: () =>
        onChangeFilters((prev) => ({
          ...prev,
          difficulties: prev.difficulties.filter((d) => d !== item),
        })),
    });
  });
  filters.questionTypes.forEach((item) => {
    activeChips.push({
      label: `Loại: ${QUESTION_TYPE_CONFIG[item].shortLabel}`,
      onRemove: () =>
        onChangeFilters((prev) => ({
          ...prev,
          questionTypes: prev.questionTypes.filter((t) => t !== item),
        })),
    });
  });
  filters.statuses.forEach((item) => {
    activeChips.push({
      label: `Trạng thái: ${STATUS_CONFIG[item].label}`,
      onRemove: () =>
        onChangeFilters((prev) => ({
          ...prev,
          statuses: prev.statuses.filter((st) => st !== item),
        })),
    });
  });
  if (filters.hasImageOnly) {
    activeChips.push({
      label: 'Chỉ câu có hình ảnh',
      onRemove: () =>
        onChangeFilters((prev) => ({ ...prev, hasImageOnly: false })),
    });
  }

  const facetLabel = (base: string, count: number | undefined) =>
    count !== undefined ? `${base} (${formatNumber(count)})` : base;

  return (
    <section className="filter-panel" aria-label="Tìm kiếm và bộ lọc đa thuộc tính">
      <div className="filter-grid">
        <div className="field-group field-search-wide">
          <label htmlFor="question-search" className="field-label">
            Tìm kiếm nhanh <kbd className="kbd-hint">Ctrl+K</kbd>
          </label>
          <div className="search-input-wrap">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              ref={searchInputRef}
              id="question-search"
              type="text"
              className="control-input control-input--with-icon"
              placeholder="Tìm nội dung, mã (VD: Q0000500, TOAN-12-000010), chuyên đề, tác giả..."
              value={filters.keyword}
              onChange={(event) =>
                onChangeFilters((prev) => ({
                  ...prev,
                  keyword: event.target.value,
                }))
              }
            />
            {filters.keyword.length > 0 && (
              <button
                type="button"
                className="clear-search-btn"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() =>
                  onChangeFilters((prev) => ({ ...prev, keyword: '' }))
                }
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="filter-subject" className="field-label">
            Môn học
          </label>
          <select
            id="filter-subject"
            className="control-select"
            value={filters.subjects[0] ?? 'ALL'}
            onChange={(e) =>
              setSingleFacet('subjects', e.target.value as QuestionSubject | 'ALL')
            }
          >
            <option value="ALL">Tất cả môn học</option>
            {SUBJECT_OPTIONS.map((subj) => (
              <option key={subj} value={subj}>
                {facetLabel(subj, facetCounts?.subjects[subj])}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="filter-grade" className="field-label">
            Khối lớp
          </label>
          <select
            id="filter-grade"
            className="control-select"
            value={filters.gradeLevels[0] ?? 'ALL'}
            onChange={(e) =>
              setSingleFacet('gradeLevels', e.target.value as GradeLevel | 'ALL')
            }
          >
            <option value="ALL">Tất cả khối</option>
            {GRADE_OPTIONS.map((grade) => (
              <option key={grade} value={grade}>
                {facetLabel(grade, facetCounts?.gradeLevels[grade])}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="filter-bloom" className="field-label">
            Thang Bloom
          </label>
          <select
            id="filter-bloom"
            className="control-select"
            value={filters.bloomLevels[0] ?? 'ALL'}
            onChange={(e) =>
              setSingleFacet('bloomLevels', e.target.value as BloomLevel | 'ALL')
            }
          >
            <option value="ALL">Tất cả mức Bloom</option>
            {BLOOM_OPTIONS.map((bloom) => (
              <option key={bloom} value={bloom}>
                {facetLabel(bloom, facetCounts?.bloomLevels[bloom])}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="filter-difficulty" className="field-label">
            Độ khó
          </label>
          <select
            id="filter-difficulty"
            className="control-select"
            value={filters.difficulties[0] ?? 'ALL'}
            onChange={(e) =>
              setSingleFacet(
                'difficulties',
                e.target.value as DifficultyLevel | 'ALL',
              )
            }
          >
            <option value="ALL">Tất cả độ khó</option>
            {DIFFICULTY_OPTIONS.map((diff) => (
              <option key={diff} value={diff}>
                {facetLabel(diff, facetCounts?.difficulties[diff])}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="filter-type" className="field-label">
            Loại câu hỏi
          </label>
          <select
            id="filter-type"
            className="control-select"
            value={filters.questionTypes[0] ?? 'ALL'}
            onChange={(e) =>
              setSingleFacet(
                'questionTypes',
                e.target.value as QuestionType | 'ALL',
              )
            }
          >
            <option value="ALL">Tất cả loại</option>
            {QUESTION_TYPE_OPTIONS.map((type) => (
              <option key={type} value={type}>
                {facetLabel(
                  QUESTION_TYPE_CONFIG[type].shortLabel,
                  facetCounts?.questionTypes[type],
                )}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="filter-status" className="field-label">
            Trạng thái
          </label>
          <select
            id="filter-status"
            className="control-select"
            value={filters.statuses[0] ?? 'ALL'}
            onChange={(e) =>
              setSingleFacet('statuses', e.target.value as QuestionStatus | 'ALL')
            }
          >
            <option value="ALL">Tất cả trạng thái</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {facetLabel(
                  STATUS_CONFIG[status].label,
                  facetCounts?.statuses[status],
                )}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="filter-secondary-row">
        <button
          type="button"
          className={`filter-toggle-chip${
            filters.hasImageOnly ? ' filter-toggle-chip--active' : ''
          }`}
          aria-pressed={Boolean(filters.hasImageOnly)}
          onClick={() =>
            onChangeFilters((prev) => ({
              ...prev,
              hasImageOnly: !prev.hasImageOnly,
            }))
          }
        >
          <ImageIcon size={13} aria-hidden="true" />
          Chỉ câu có hình ảnh
        </button>
      </div>

      {activeChips.length > 0 && (
        <div className="active-chips-bar">
          <span className="chips-prefix">
            <Filter size={13} aria-hidden="true" /> Đang lọc:
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              className="filter-chip"
              onClick={chip.onRemove}
            >
              <span>{chip.label}</span>
              <X size={12} aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            className="btn-link-clear"
            onClick={onResetAll}
          >
            Xóa tất cả bộ lọc
          </button>
        </div>
      )}
    </section>
  );
}
