import React from 'react';
import { LayoutDashboard, Home, BookOpen, CalendarRange, Trash2, LogOut, User as UserIcon } from 'lucide-react';
import { cn } from '../../lib/utils';
import { storageService } from '../../services/storageService';
import { authService } from '../../services/authService';
import { User } from '../../types';

interface NavbarProps {
  currentPage: string;
  setPage: (page: string) => void;
  currentUser: User | null;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPage, setPage, currentUser, onLogout }) => {
  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'quiz', label: 'Practice', icon: BookOpen },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'plan', label: 'Study Plan', icon: CalendarRange },
  ];

  const isAuthPage = ['landing', 'login', 'register'].includes(currentPage);

  return (
    <nav className="fixed top-6 left-1/2 -translate-x-1/2 z-40 w-full max-w-4xl px-4">
      <div className="glass rounded-2xl p-2 flex items-center justify-between card-shadow">
        <div className="flex items-center gap-2">
          <div 
            onClick={() => setPage(currentUser ? 'home' : 'landing')}
            className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200 cursor-pointer"
          >
             <BookOpen className="w-5 h-5 text-white" />
          </div>
          {!isAuthPage && (
            <div className="hidden sm:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;
                
                return (
                  <button
                    key={item.id}
                    onClick={() => setPage(item.id)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-300 text-sm font-bold",
                      isActive 
                        ? "bg-emerald-600 text-white shadow-lg shadow-emerald-100" 
                        : "text-slate-400 hover:text-emerald-600"
                    )}
                  >
                    <Icon className={cn("w-4 h-4", isActive ? "text-white" : "text-slate-400")} />
                    <span className={cn(isActive ? "block" : "hidden lg:block")}>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          {currentUser ? (
            <>
              <button 
                onClick={() => setPage('profile')}
                className={cn(
                  "flex items-center gap-3 px-3 py-1.5 rounded-xl border transition-all",
                  currentPage === 'profile' 
                    ? "bg-emerald-50 border-emerald-200" 
                    : "bg-white/50 border-slate-100 hover:border-emerald-200"
                )}
              >
                <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-600">
                  <UserIcon className="w-4 h-4" />
                </div>
                <div className="hidden sm:flex flex-col items-start">
                  <span className="text-[10px] font-bold text-slate-400 uppercase leading-none">Student</span>
                  <span className="text-xs font-bold text-slate-700">{currentUser.name}</span>
                </div>
              </button>
              <button 
                onClick={onLogout}
                className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                title="Log Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setPage('login')}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:text-emerald-600"
              >
                Log In
              </button>
              <button 
                onClick={() => setPage('register')}
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-emerald-200"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};
