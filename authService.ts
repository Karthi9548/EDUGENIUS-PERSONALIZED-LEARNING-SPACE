import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile as updateFBProfile,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { auth, db, isConfigured } from '../lib/firebase';
import { User } from '../types';

const AUTH_TOKEN_KEY = 'edugenius_auth_user';

interface FirestoreErrorInfo {
  error: string;
  operationType: 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';
  path: string | null;
  authInfo: {
    userId: string | null;
    email: string | null;
    emailVerified: boolean;
    isAnonymous: boolean;
  }
}

export const handleFirestoreError = (error: any, operation: FirestoreErrorInfo['operationType'], path: string | null = null) => {
  if (error.code === 'permission-denied') {
    const errorInfo: FirestoreErrorInfo = {
      error: error.message,
      operationType: operation,
      path: path,
      authInfo: {
        userId: auth.currentUser?.uid || null,
        email: auth.currentUser?.email || null,
        emailVerified: auth.currentUser?.emailVerified || false,
        isAnonymous: auth.currentUser?.isAnonymous || false,
      }
    };
    throw new Error(`Cloud Firestore Permission Denied: ${JSON.stringify(errorInfo, null, 2)}`);
  }
  throw error;
};

// Helper to normalize Firestore data (convert Timestamps to numbers)
const normalizeUser = (data: any): User => {
  return {
    ...data,
    joinedAt: data.joinedAt instanceof Timestamp ? data.joinedAt.toMillis() : data.joinedAt
  };
};

export const authService = {
  // Initialization helper to sync Firebase auth state with local session
  init: (onUserChange: (user: User | null) => void) => {
    if (!isConfigured) {
      const saved = authService.getAuthUser();
      onUserChange(saved);
      return;
    }

    return onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', fbUser.uid));
          if (userDoc.exists()) {
            const userData = normalizeUser(userDoc.data());
            authService.setAuthUser(userData);
            onUserChange(userData);
          } else {
            onUserChange(null);
          }
        } catch (error) {
          console.error("Auth init error:", error);
          onUserChange(null);
        }
      } else {
        authService.logout();
        onUserChange(null);
      }
    });
  },

  register: async (userData: Omit<User, 'id' | 'joinedAt'>): Promise<User> => {
    if (!isConfigured) {
      // Fallback code...
      const users = authService.getAllUsers();
      if (users.find(u => u.email === userData.email)) throw new Error('User already exists');
      const newUser: User = { ...userData, id: Math.random().toString(36).substr(2, 9), joinedAt: Date.now() };
      users.push(newUser);
      localStorage.setItem('edugenius_users', JSON.stringify(users));
      authService.setAuthUser(newUser);
      return newUser;
    }

    const { email, password, name, department, institute, age, phone } = userData;
    if (!password) throw new Error('Password is required');

    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const fbUser = userCredential.user;

    try {
      await updateFBProfile(fbUser, { displayName: name });

      const newUser: User = {
        id: fbUser.uid,
        email,
        name,
        department: department || "",
        institute: institute || "",
        age: age ? Number(age) : undefined,
        phone: phone || "",
        joinedAt: Date.now()
      };

      await setDoc(doc(db, 'users', fbUser.uid), {
        ...newUser,
        joinedAt: serverTimestamp()
      });

      authService.setAuthUser(newUser);
      return newUser;
    } catch (error) {
      return handleFirestoreError(error, 'create', `users/${fbUser.uid}`);
    }
  },

  updateProfile: async (updates: Partial<User>): Promise<User> => {
    const currentUser = authService.getAuthUser();
    if (!currentUser) throw new Error('Not authenticated');

    if (!isConfigured) {
      const users = authService.getAllUsers();
      const userIndex = users.findIndex(u => u.id === currentUser.id);
      if (userIndex === -1) throw new Error('User not found');
      const updatedUser = { ...users[userIndex], ...updates };
      users[userIndex] = updatedUser;
      localStorage.setItem('edugenius_users', JSON.stringify(users));
      authService.setAuthUser(updatedUser);
      return updatedUser;
    }

    try {
      const userRef = doc(db, 'users', currentUser.id);
      const cleanedUpdates = { ...updates };
      delete cleanedUpdates.id;
      delete cleanedUpdates.email;
      delete cleanedUpdates.joinedAt;

      await updateDoc(userRef, cleanedUpdates);
      
      if (updates.name && auth.currentUser) {
        await updateFBProfile(auth.currentUser, { displayName: updates.name });
      }

      const updatedUser = { ...currentUser, ...updates };
      authService.setAuthUser(updatedUser);
      return updatedUser;
    } catch (error) {
      return handleFirestoreError(error, 'update', `users/${currentUser.id}`);
    }
  },

  login: async (email: string, password: string): Promise<User> => {
    if (!isConfigured) {
      const users = authService.getAllUsers();
      const user = users.find(u => u.email === email && u.password === password);
      if (!user) throw new Error('Invalid email or password');
      authService.setAuthUser(user);
      return user;
    }

    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const fbUser = userCredential.user;
    
    try {
      const userDoc = await getDoc(doc(db, 'users', fbUser.uid));
      if (!userDoc.exists()) throw new Error('User profile not found in database');
      
      const userData = normalizeUser(userDoc.data());
      authService.setAuthUser(userData);
      return userData;
    } catch (error) {
      return handleFirestoreError(error, 'get', `users/${fbUser.uid}`);
    }
  },

  logout: async () => {
    if (isConfigured) {
      await signOut(auth);
    }
    localStorage.removeItem(AUTH_TOKEN_KEY);
  },

  getAuthUser: (): User | null => {
    const raw = localStorage.getItem(AUTH_TOKEN_KEY);
    return raw ? JSON.parse(raw) : null;
  },

  setAuthUser: (user: User) => {
    localStorage.setItem(AUTH_TOKEN_KEY, JSON.stringify(user));
  },

  getAllUsers: (): User[] => {
    const raw = localStorage.getItem('edugenius_users');
    return raw ? JSON.parse(raw) : [];
  }
};
