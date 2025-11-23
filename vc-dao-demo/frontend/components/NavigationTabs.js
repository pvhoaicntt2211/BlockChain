import { NAV_TABS } from '../utils/constants';

export default function NavigationTabs({ activeTab, onSelect }) {
  const tabs = NAV_TABS;

  return (
    <div className="glass rounded-xl p-2 mb-6 border border-white/10 backdrop-blur-xl w-full">
      <div className="flex justify-between gap-1 w-full">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onSelect(tab.id)}
                className={`group flex-1 flex items-center justify-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all duration-300 transform relative overflow-hidden whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-red-500 text-white shadow-lg border border-red-500 transition-all duration-300'
                    : 'text-gray-300 hover:text-white hover:bg-white/10 backdrop-blur-sm border border-white/10 hover:border-white/20'
                }`}
          >
            {/* Background glow effect for active tab */}
                {activeTab === tab.id && (
                  <div className="absolute inset-0 bg-red-500 rounded-xl blur-sm -z-10 transition-all duration-300"></div>
            )}
            <span className={`text-sm transition-transform duration-300 ${
              activeTab === tab.id ? 'scale-110' : 'group-hover:scale-110'
            }`}>
              {tab.icon}
            </span>
            <span className="text-sm font-medium">{tab.label}</span>
            {/* Hover indicator */}
                <div className={`absolute bottom-0 left-0 h-0.5 transition-all duration-300 ${
                  activeTab === tab.id ? 'w-full bg-red-600' : 'w-0 group-hover:w-full bg-red-400'
                }`}></div>
          </button>
        ))}
      </div>
    </div>
  );
}
