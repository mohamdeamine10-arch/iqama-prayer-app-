import React from 'react';
import { Home, BookOpen, Compass, Settings } from 'lucide-react';
import { triggerHaptic } from '../utils/audioNotification';

export type MainTab = 'home' | 'quran' | 'mosques' | 'settings';

interface BottomNavProps {
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChangeTab }) => {
  const tabs = [
    { id: 'home' as MainTab, label: 'الرئيسية', icon: Home },
    { id: 'quran' as MainTab, label: 'القرآن', icon: BookOpen },
    { id: 'mosques' as MainTab, label: 'المساجد', icon: Compass },
    { id: 'settings' as MainTab, label: 'الإعدادات', icon: Settings },
  ];

  const handleTabClick = (tabId: MainTab) => {
    triggerHaptic('tap');
    onChangeTab(tabId);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#07130F]/95 backdrop-blur-lg border-t border-[#1A382C] pb-safe">
      <div className="max-w-md mx-auto grid grid-cols-4 min-h-16 h-auto items-stretch px-1 py-1 gap-0.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => handleTabClick(tab.id)}
              className={`flex min-w-0 flex-col items-center justify-center min-h-[48px] h-auto px-0.5 py-1 gap-0.5 transition-all active:scale-95 ${
                isActive
                  ? 'text-[#D4AF37]'
                  : 'text-[#D9CCA7]/60 hover:text-[#FAF8F5]'
              }`}
              aria-label={tab.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <div
                className={`w-9 h-7 rounded-full flex items-center justify-center transition-all ${
                  isActive ? 'bg-[#153A2D] text-[#D4AF37]' : 'text-inherit'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span
                className={`text-[11px] leading-tight text-center whitespace-normal break-words mt-0.5 tracking-tight ${
                  isActive ? 'font-bold text-[#E5C358]' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
