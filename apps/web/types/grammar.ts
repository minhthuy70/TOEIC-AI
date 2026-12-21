// ===========================================
// Grammar Category
// ===========================================

export interface GrammarCategory {
  id: number;
  name: string;
  description: string | null;
  stage: number;
  displayOrder: number | null;

  totalLessons: number;
  completedLessons: number;
  progress: number;
}

// ===========================================
// Grammar Dashboard Types
// ===========================================

export interface GrammarTopicSummary {
  id: number;
  name: string;
  description: string | null;
  stage: number;
  displayOrder: number | null;
  totalLessons: number;
  completedLessons: number;
  progress: number;
  accuracy: number;
  isMastered: boolean;
  isLearning: boolean;
  isNotStarted: boolean;
  isWeak: boolean;
  lastStudied: string | null;
  nextLesson: {
    id: number;
    title: string;
  } | null;
}

export interface GrammarStageStats {
  stage: number;
  name: string;
  range: string;
  title: string;
  color: string;
  isCurrent: boolean;
  totalCategories: number;
  completedCategories: number;
  totalLessons: number;
  completedLessons: number;
  progress: number;
  accuracy: number;
  topics: GrammarTopicSummary[];
}

export interface GrammarRecentActivity {
  id: number;
  lessonId: number;
  lessonTitle: string;
  categoryId: number;
  categoryName: string;
  stage: number;
  score: number;
  lastStudied: string;
}

export interface GrammarDashboardData {
  success: boolean;
  userStage: number;
  overview: {
    totalCategories: number;
    masteredCategories: number;
    learningCategories: number;
    notStartedCategories: number;
    weakCategories: number;
    totalLessons: number;
    completedLessons: number;
    overallProgress: number;
    overallAccuracy: number;
  };
  accuracy: {
    overall: number;
    totalScored: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
  };
  masteredTopics: GrammarTopicSummary[];
  learningTopics: GrammarTopicSummary[];
  weakTopics: GrammarTopicSummary[];
  notStartedTopics: GrammarTopicSummary[];
  stages: GrammarStageStats[];
  recentActivities: GrammarRecentActivity[];
}

// ===========================================
// Grammar Lesson
// ===========================================

export interface GrammarLesson {
  id: number;
  title: string;
  content: string | null;
  displayOrder: number | null;
  testId: number | null;

  completed: boolean;
  score: number;
  lastStudied: string | null;
  difficulty?: string;
  isFavorite?: boolean;
}

// ===========================================
// Grammar Category Detail
// ===========================================

export interface GrammarCategoryDetail {
  id: number;
  name: string;
  description: string | null;
  stage: number;
  displayOrder: number | null;
  difficulty?: string;

  totalLessons: number;
  completedLessons: number;
  progress: number;

  lessons: GrammarLesson[];
}

// ===========================================
// Grammar Lesson Detail
// ===========================================

export interface GrammarLessonDetail {
  id: number;
  title: string;
  content: string | null;
  displayOrder: number | null;
  testId: number | null;
  difficulty: string;
  lessonIndex: number;
  totalLessonsInCategory: number;

  category: {
    id: number;
    name: string;
    description?: string | null;
    stage: number;
  };

  progress: {
    completed: boolean;
    score: number;
    lastStudied: string | null;
  };

  previousLesson: {
    id: number;
    title: string;
  } | null;

  nextLesson: {
    id: number;
    title: string;
  } | null;

  siblingLessons: {
    id: number;
    title: string;
    order: number;
    completed: boolean;
    score: number;
  }[];

  relatedCategories: {
    id: number;
    name: string;
    stage: number;
    description: string | null;
  }[];
}

// ===========================================
// Grammar Exercises Types
// ===========================================

export interface GrammarExerciseTopic {
  id: number;
  name: string;
  description: string | null;
  stage: number;
  difficulty: string;
  totalLessons: number;
  completedLessons: number;
  progress: number;
  accuracy: number;
  estimatedQuestions: number;
}

export interface GrammarExerciseOption {
  id: number;
  label: string;
  text: string;
}

export interface GrammarExerciseQuestion {
  id: number;
  questionNumber: number;
  questionText: string;
  options: GrammarExerciseOption[];
  knowledge?: string;
}

export interface GrammarExerciseSession {
  success: boolean;
  categoryId: number | null;
  categoryName: string;
  stage: number;
  difficulty: string;
  totalQuestions: number;
  isTimed: boolean;
  timeLimitSeconds: number | null;
  questions: GrammarExerciseQuestion[];
}

export interface GrammarExerciseResultItem {
  questionId: number;
  questionText: string;
  selectedOptionId: number;
  selectedLabel: string;
  selectedText: string;
  correctOptionId: number;
  correctLabel: string;
  correctText: string;
  isCorrect: boolean;
  explanation: string;
  grammarRule: string;
  relatedExample: string;
  options: {
    id: number;
    label: string;
    text: string;
    isCorrect: boolean;
  }[];
}

export interface GrammarExerciseSubmitResult {
  success: boolean;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  score: number;
  accuracy: number;
  durationSeconds: number;
  pointsAwarded?: number;
  xpAwarded?: number;
  currentStreak?: number;
  results: GrammarExerciseResultItem[];
  incorrectQuestions: GrammarExerciseResultItem[];
}

export interface StartGrammarExerciseDto {
  categoryId?: number;
  stage?: number;
  difficulty?: string;
  questionCount?: number;
  isTimed?: boolean;
}

export interface SubmitGrammarExerciseDto {
  categoryId?: number;
  answers: {
    questionId: number;
    optionId: number;
  }[];
  durationSeconds?: number;
}

// ===========================================
// Grammar Reference Types
// ===========================================

export interface GrammarReferenceRuleSummary {
  id: number;
  title: string;
  category: string;
  categoryLabel: string;
  stage: number;
  summary: string;
  formula: string;
  examplesCount: number;
  exceptionsCount: number;
}

export interface GrammarReferenceDetail {
  id: number;
  title: string;
  category: string;
  categoryLabel: string;
  stage: number;
  summary: string;
  formula: string;
  explanation: string;
  quickTable: {
    headers: string[];
    rows: string[][];
  };
  examples: {
    en: string;
    vi: string;
    analysis?: string;
  }[];
  exceptions: string[];
  commonErrors: {
    incorrect: string;
    correct: string;
    note: string;
  }[];
  toeicTips: string[];
}