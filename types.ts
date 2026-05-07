export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: string; // The text of the correct option
  explanation: string;
  skill: string;
  difficulty: Difficulty;
}

export interface PredictionAttempt {
  id?: string;
  userId: string;
  questionId: string;
  skill: string;
  predictedProbability: number;
  actualResult: 1 | 0 | null;
  timestamp: number;
}

export interface QuizAttempt {
  questionId: string;
  skill: string;
  isCorrect: boolean;
  userAnswer: string;
  confidence: 'Low' | 'Medium' | 'High';
  timestamp: number;
  mistakeType?: 'conceptual' | 'calculation' | 'guess' | 'none';
  analysis?: string;
}

export interface MasteryLevel {
  skill: string;
  level: number; // 0 to 1
}

export interface StudyPlanDay {
  day: string;
  topics: string[];
  schedule: { time: string; activity: string }[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export interface User {
  id: string;
  email: string;
  password?: string;
  name: string;
  department?: string;
  institute?: string;
  age?: number;
  phone?: string;
  joinedAt: number;
}

export interface UserSession {
  currentUser: User | null;
  history: QuizAttempt[];
  mastery: MasteryLevel[];
  currentStudyPlan?: StudyPlanDay[];
}
