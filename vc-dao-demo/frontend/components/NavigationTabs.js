import { NAV_TABS } from '../utils/constants';

export default function NavigationTabs({ activeTab, onSelect }) {
  const tabs = NAV_TABS;

  return (
    <div className="glass rounded-xl p-2 mb-6 border border-white/6 backdrop-blur-xl w-full">
      <div className="flex justify-between gap-1 w-full">
        {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onSelect(tab.id)}
                    className={`group flex-1 flex items-center justify-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all duration-300 transform relative overflow-hidden whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'bg-pastel-500 text-navy shadow border border-pastel-500 transition-all duration-300'
                        : 'text-navy/60 hover:text-navy hover:bg-white/50 border border-transparent'
                    }`}
              >
                {/* Background glow effect for active tab (subtle) */}
                    {activeTab === tab.id && (
                      <div className="absolute inset-0 bg-pastel-300/50 rounded-xl blur-sm -z-10 transition-all duration-300"></div>
                  )}
                <span className={`text-sm transition-transform duration-300 ${
                  activeTab === tab.id ? 'scale-110' : 'group-hover:scale-110'
                }`}>
                  {tab.icon}
                </span>
                <span className="text-sm font-medium">{tab.label}</span>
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
