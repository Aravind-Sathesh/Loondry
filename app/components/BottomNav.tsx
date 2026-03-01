'use client';

import { FilePlus2, ListOrdered, User } from 'lucide-react';

interface BottomNavProps {
  activeScreen: 'submit' | 'history' | 'profile';
  onScreenChange: (screen: 'submit' | 'history' | 'profile') => void;
}

export default function BottomNav({
  activeScreen,
  onScreenChange,
}: BottomNavProps) {
  const navItems = [
    { id: 'submit', icon: FilePlus2, label: 'New Order' },
    { id: 'history', icon: ListOrdered, label: 'History' },
    { id: 'profile', icon: User, label: 'Profile' },
  ] as const;

  return (
    <div className='fixed bottom-6 left-1/2 -translate-x-1/2 z-40'>
      <div className='flex items-center gap-1 px-4 h-16 bg-[#111111] border border-zinc-800 rounded-full shadow-2xl backdrop-blur-xl'>
        {navItems.map(({ id, icon: Icon, label }) => {
          const isActive = activeScreen === id;
          return (
            <button
              key={id}
              onClick={() => onScreenChange(id)}
              className={`flex flex-col items-center justify-center gap-1 py-2 w-[64px] rounded-full transition-all`}
            >
              <Icon
                size={20}
                className={`transition-colors ${
                  isActive
                    ? 'text-blue-500'
                    : 'text-zinc-500 group-hover:text-zinc-400'
                }`}
              />
              <span
                className={`text-[10px] font-medium transition-colors ${
                  isActive ? 'text-blue-500' : 'text-zinc-500'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
