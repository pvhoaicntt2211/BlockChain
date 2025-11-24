import { NAV_TABS } from '../utils/constants';

export default function NavigationTabs({ activeTab, onSelect }) {
  const tabs = NAV_TABS;

  return (
    <div className="glass rounded-xl p-1.5 mb-6 border border-white/6 backdrop-blur-xl w-full">
      <div className="grid grid-cols-6 gap-1 w-full">
        {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onSelect(tab.id)}
                    className={`group flex items-center justify-center space-x-1.5 px-2 py-1.5 rounded-lg font-medium transition-all duration-300 transform relative overflow-hidden ${
                      activeTab === tab.id
                        ? 'bg-pastel-500 text-navy shadow border border-pastel-500 transition-all duration-300'
                        : 'text-navy/60 hover:text-navy hover:bg-white/50 border border-transparent'
                    }`}
              >
                {/* Background glow effect for active tab (subtle) */}
                    {activeTab === tab.id && (
                      <div className="absolute inset-0 bg-pastel-300/50 rounded-xl blur-sm -z-10 transition-all duration-300"></div>
                  )}
                <span className={`text-xs transition-transform duration-300 ${
                  activeTab === tab.id ? 'scale-105' : 'group-hover:scale-105'
                }`}>
                  {tab.icon}
                </span>
                <span className="text-xs font-medium whitespace-nowrap">{tab.label}</span>
                {/* Hover indicator */}
                    <div className={`absolute bottom-0 left-0 h-0.5 transition-all duration-300 ${
                      activeTab === tab.id ? 'w-full bg-slate-800' : 'w-0 group-hover:w-full bg-slate-300'
                    }`}></div>
              </button>
            ))}
      </div>
    </div>
  );
}
