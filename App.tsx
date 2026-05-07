import React, { useState, useEffect } from 'react';
import { Home } from './pages/Home';
import { QuizPage } from './pages/QuizPage';
import { DashboardPage } from './pages/DashboardPage';
import { StudyPlanPage } from './pages/StudyPlanPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { Navbar } from './components/layout/Navbar';
import { ChatbotWidget } from './components/chatbot/ChatbotWidget';
import { geminiService } from './services/geminiService';
import { storageService } from './services/storageService';
import { authService } from './services/authService';
import { UserSession, Question, Difficulty } from './types';

export default function App() {
  const [currentPage, setCurrentPage] = useState('landing');
  const [session, setSession] = useState<UserSession>({
    currentUser: authService.getAuthUser(),
    history: [],
    mastery: []
  });
  const [isLoading, setIsLoading] = useState(false);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);

  // Initialize Auth Sync
  useEffect(() => {
    const unsubscribe = authService.init((user) => {
      setSession(prev => ({ ...prev, currentUser: user }));
    });

    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // Sync session metrics when current user changes or page changes
  useEffect(() => {
    const syncData = async () => {
      const data = await storageService.getSession();
      setSession(data);

      // Auto-redirect if logged in and on landing/auth pages
      if (data.currentUser && ['landing', 'login', 'register'].includes(currentPage)) {
        setCurrentPage('home');
      }
      // Auto-redirect if NOT logged in and on protected pages
      if (!data.currentUser && !['landing', 'login', 'register'].includes(currentPage)) {
        setCurrentPage('landing');
      }
    };
    
    syncData();
  }, [currentPage, session.currentUser?.id]);

  const handleLogout = async () => {
    await authService.logout();
    setCurrentPage('landing');
  };

  const handleUserUpdate = (updatedUser: any) => {
    setSession(prev => ({ ...prev, currentUser: updatedUser }));
  };

  const handleStartQuiz = async (mode: 'upload' | 'topic', source: string, difficulty: Difficulty) => {
    setIsLoading(true);
    try {
      const questions = await geminiService.generateQuestions(source, mode, difficulty);
      if (questions && questions.length > 0) {
        setActiveQuestions(questions);
        setCurrentPage('quiz');
      } else {
        alert("Gemini couldn't generate questions for this input. Please try a more specific topic.");
      }
    } catch (error) {
      console.error(error);
      alert("Failed to generate questions. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'landing':
        return <LandingPage onStart={() => setCurrentPage('register')} />;
      case 'login':
        return <LoginPage onSuccess={() => setCurrentPage('home')} onSwitch={() => setCurrentPage('register')} />;
      case 'register':
        return <RegisterPage onSuccess={() => setCurrentPage('home')} onSwitch={() => setCurrentPage('login')} />;
      case 'profile':
        return session.currentUser ? <ProfilePage currentUser={session.currentUser} onUpdate={handleUserUpdate} /> : null;
      case 'home':
        return <Home onStart={handleStartQuiz} isLoading={isLoading} />;
      case 'quiz':
        return (
          <QuizPage 
            initialQuestions={activeQuestions} 
            onFinish={() => setCurrentPage('dashboard')}
            setPage={setCurrentPage}
          />
        );
      case 'dashboard':
        return <DashboardPage mastery={session.mastery} history={session.history} setPage={setCurrentPage} />;
      case 'plan':
        return <StudyPlanPage mastery={session.mastery} history={session.history} initialPlan={session.currentStudyPlan} />;
      default:
        return <Home onStart={handleStartQuiz} isLoading={isLoading} />;
    }
  };

  return (
    <div className="relative bg-slate-50 min-h-screen">
      <Navbar 
        currentPage={currentPage} 
        setPage={setCurrentPage} 
        currentUser={session.currentUser}
        onLogout={handleLogout}
      />
      
      <main>
        {renderPage()}
      </main>

      {session.currentUser && <ChatbotWidget />}
      
      {/* Footer info */}
      <footer className="py-10 text-center text-slate-400 text-xs font-medium">
        EduGenius AI © 2026 • Powered by Gemini Flash 1.5
      </footer>
    </div>
  );
}
