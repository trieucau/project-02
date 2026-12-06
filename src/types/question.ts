export type QuestionSubject =
  | 'Toán học'
  | 'Vật lý'
  | 'Hóa học'
  | 'Tiếng Anh'
  | 'Sinh học'
  | 'Ngữ văn';

export type QuestionStatus = 'active' | 'draft' | 'inactive';

export interface Question {
  id: string;
  content: string;
  subject: QuestionSubject;
  createdAt: string;
  status: QuestionStatus;
}

export interface NewQuestionInput {
  content: string;
  subject: QuestionSubject;
  status: QuestionStatus;
}

export interface QuestionFormValues {
  content: string;
  subject: QuestionSubject | '';
  status: QuestionStatus | '';
}

export type QuestionFormErrors = Partial<Record<keyof QuestionFormValues, string>>;
