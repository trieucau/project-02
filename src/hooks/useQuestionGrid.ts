import { useCallback, useMemo, useState } from 'react';
import { PAGE_SIZE } from '../constants/question';
import type {
  NewQuestionInput,
  Question,
  QuestionSubject,
} from '../types/question';
import { generateNextQuestionId, getTodayIsoDate } from '../utils/format';

export type SubjectFilterValue = QuestionSubject | 'ALL';

export interface PaginationState {
  pageIndex: number;
  pageSize: number;
}

export function useQuestionGrid(initialQuestions: Question[]) {
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [searchKeyword, setSearchKeywordState] = useState('');
  const [selectedSubject, setSelectedSubjectState] =
    useState<SubjectFilterValue>('ALL');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const filteredQuestions = useMemo(() => {
    const normalizedKeyword = searchKeyword.trim().toLowerCase();

    return questions.filter((question) => {
      const matchesSubject =
        selectedSubject === 'ALL' || question.subject === selectedSubject;
      if (!matchesSubject) {
        return false;
      }

      if (!normalizedKeyword) {
        return true;
      }

      return question.content.toLowerCase().includes(normalizedKeyword);
    });
  }, [questions, searchKeyword, selectedSubject]);

  const totalItems = filteredQuestions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pagination.pageSize));
  const safePageIndex = Math.min(pagination.pageIndex, totalPages - 1);
  const currentPage = safePageIndex + 1;

  const paginatedQuestions = useMemo(() => {
    const start = safePageIndex * pagination.pageSize;
    return filteredQuestions.slice(start, start + pagination.pageSize);
  }, [filteredQuestions, safePageIndex, pagination.pageSize]);

  const setSearchKeyword = useCallback((keyword: string) => {
    setSearchKeywordState(keyword);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, []);

  const clearSearch = useCallback(() => {
    setSearchKeywordState('');
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, []);

  const setSelectedSubject = useCallback((subject: SubjectFilterValue) => {
    setSelectedSubjectState(subject);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, []);

  const goToPage = useCallback(
    (targetPage: number) => {
      const clampedPage = Math.max(1, Math.min(targetPage, totalPages));
      setPagination((prev) => ({ ...prev, pageIndex: clampedPage - 1 }));
    },
    [totalPages],
  );

  const goToPreviousPage = useCallback(() => {
    setPagination((prev) => ({
      ...prev,
      pageIndex: Math.max(0, prev.pageIndex - 1),
    }));
  }, []);

  const goToNextPage = useCallback(() => {
    setPagination((prev) => ({
      ...prev,
      pageIndex: Math.min(totalPages - 1, prev.pageIndex + 1),
    }));
  }, [totalPages]);

  const addQuestion = useCallback((input: NewQuestionInput) => {
    setQuestions((prev) => {
      const nextQuestion: Question = {
        id: generateNextQuestionId(prev),
        content: input.content.trim(),
        subject: input.subject,
        createdAt: getTodayIsoDate(),
        status: input.status,
      };
      return [nextQuestion, ...prev];
    });
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, []);

  return {
    totalAllItems: questions.length,
    searchKeyword,
    selectedSubject,
    filteredQuestions,
    paginatedQuestions,
    currentPage,
    totalPages,
    totalItems,
    pageSize: pagination.pageSize,
    setSearchKeyword,
    clearSearch,
    setSelectedSubject,
    goToPage,
    goToPreviousPage,
    goToNextPage,
    addQuestion,
  };
}
