import { collection, doc, getDoc, getDocs, setDoc, addDoc, query, orderBy, limit, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db, isConfigured } from '../lib/firebase';
import { QuizAttempt, MasteryLevel, StudyPlanDay, UserSession, PredictionAttempt } from '../types';
import { authService, handleFirestoreError } from './authService';

const STORAGE_KEY = 'edugenius_user_data';

// Helper to normalize attempt data
const normalizeAttempt = (data: any): QuizAttempt => {
  return {
    ...data,
    timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toMillis() : data.timestamp
  };
};

export const storageService = {
  saveSession: (session: UserSession) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  },

  getSession: async (): Promise<UserSession> => {
    const currentUser = authService.getAuthUser();
    
    if (!isConfigured || !currentUser) {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { currentUser, history: [], mastery: [] };
      }
      const session = JSON.parse(raw);
      return { ...session, currentUser };
    }

    try {
      // Fetch history from Firestore
      const historyRef = collection(db, 'users', currentUser.id, 'history');
      const q = query(historyRef, orderBy('timestamp', 'desc'), limit(50));
      const historySnap = await getDocs(q);
      const history = historySnap.docs.map(doc => normalizeAttempt(doc.data()));

      // Fetch current plan
      const planDoc = await getDoc(doc(db, 'users', currentUser.id, 'plans', 'current'));
      const currentStudyPlan = planDoc.exists() ? (planDoc.data().plan as StudyPlanDay[]) : undefined;

      // Recalculate mastery from history
      const masteryMap = new Map<string, { total: number, correct: number }>();
      history.forEach(attempt => {
        const current = masteryMap.get(attempt.skill) || { total: 0, correct: 0 };
        current.total += 1;
        if (attempt.isCorrect) current.correct += 1;
        masteryMap.set(attempt.skill, current);
      });

      const mastery: MasteryLevel[] = Array.from(masteryMap.entries()).map(([skill, stats]) => ({
        skill,
        level: stats.correct / stats.total
      }));

      return {
        currentUser,
        history,
        mastery,
        currentStudyPlan
      };
    } catch (error) {
      console.error("Firestore fetch error:", error);
      // Fallback if firestore fails
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...JSON.parse(raw), currentUser } : { currentUser, history: [], mastery: [] };
    }
  },

  addAttempt: async (attempt: QuizAttempt) => {
    const currentUser = authService.getAuthUser();
    
    if (!isConfigured || !currentUser) {
      const session = await storageService.getSession();
      session.history.push(attempt);
      
      const skillAttempts = session.history.filter(a => a.skill === attempt.skill);
      const accuracy = skillAttempts.filter(a => a.isCorrect).length / skillAttempts.length;
      
      const existingMastery = session.mastery.find(m => m.skill === attempt.skill);
      if (existingMastery) {
        existingMastery.level = accuracy;
      } else {
        session.mastery.push({ skill: attempt.skill, level: accuracy });
      }
      
      storageService.saveSession(session);
      return;
    }

    try {
      const historyRef = collection(db, 'users', currentUser.id, 'history');
      await addDoc(historyRef, {
        ...attempt,
        timestamp: serverTimestamp() // Use server time for consistency
      });
    } catch (error) {
      handleFirestoreError(error, 'create', `users/${currentUser.id}/history`);
    }
  },

  saveStudyPlan: async (plan: StudyPlanDay[]) => {
    const currentUser = authService.getAuthUser();
    
    if (!isConfigured || !currentUser) {
      const session = await storageService.getSession();
      session.currentStudyPlan = plan;
      storageService.saveSession(session);
      return;
    }

    try {
      const planRef = doc(db, 'users', currentUser.id, 'plans', 'current');
      await setDoc(planRef, {
        plan,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, 'update', `users/${currentUser.id}/plans/current`);
    }
  },

  clearData: () => {
    localStorage.removeItem(STORAGE_KEY);
  },

  addPredictionAttempt: async (prediction: Omit<PredictionAttempt, 'id' | 'timestamp'>): Promise<string | null> => {
    const currentUser = authService.getAuthUser();
    if (!isConfigured || !currentUser) return null;

    try {
      const attemptsRef = collection(db, 'attempts');
      const docRef = await addDoc(attemptsRef, {
        ...prediction,
        userId: currentUser.id,
        timestamp: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, 'create', 'attempts');
      return null;
    }
  },

  updatePredictionResult: async (attemptId: string, actualResult: 1 | 0) => {
    if (!isConfigured || !attemptId) return;

    try {
      const docRef = doc(db, 'attempts', attemptId);
      await setDoc(docRef, { actualResult }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, 'update', `attempts/${attemptId}`);
    }
  },

  getPredictionAttempts: async (): Promise<PredictionAttempt[]> => {
    const currentUser = authService.getAuthUser();
    if (!isConfigured || !currentUser) return [];

    try {
      const attemptsRef = collection(db, 'attempts');
      // In a real app we'd filter by userId, but for simplicity let's stick to the prompt's implied structure
      // Wait, let's filter by userId if possible to be secure.
      const q = query(attemptsRef, orderBy('timestamp', 'desc'));
      const snap = await getDocs(q);
      
      return snap.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp instanceof Timestamp ? doc.data().timestamp.toMillis() : doc.data().timestamp
        } as PredictionAttempt))
        .filter(a => a.userId === currentUser.id && a.actualResult !== null);
    } catch (error) {
      console.error("Error fetching attempts:", error);
      return [];
    }
  }
};
