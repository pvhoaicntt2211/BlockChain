import { formatAddress, formatNumber } from '../utils/format';
import { NAV_TABS } from '../utils/constants';

export default function HeaderBar({ isConnected, account, cfrlBalance, onConnect, activeTab, onTabSelect }) {
  return (
    <header className="bg-white sticky top-0 z-50 border-b border-gray-100 shadow-sm">
      <div className="container mx-auto px-4 py-3">
        <div className="flex justify-around items-center">
          <div className="flex items-center gap-10">
            <div className="flex items-center space-x-3">
              <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center border border-gray-100 shadow-sm">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                  <circle cx="12" cy="12" r="10" stroke="#334155" strokeWidth="1.2" fill="#fff" />
                  <text x="12" y="16" textAnchor="middle" fontSize="10" fontFamily="Inter, sans-serif" fill="#334155">VC</text>
                </svg>
              </div>
              <div>
                <h1 className="text-lg font-bold bg-gradient-to-r from-teal-600 to-teal-800 bg-clip-text text-transparent">
                  VC-DAO Fund
                </h1>
                <p className="text-xs font-medium" style={{color: 'var(--accent)'}}>Quỹ Đầu Tư Phi Tập Trung</p>
              </div>
            </div>

            {/* Navigation Tabs - show when connected, inline with logo */}
            {isConnected && (
              <nav className="flex items-center gap-3 overflow-x-auto bg-gradient-to-r from-teal-50/50 via-blue-50/50 to-purple-50/50 rounded-xl p-3">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const iconColor = isActive ? 'white' : '#1f2937';
              
              // Define SVG icons for each tab
              const getIcon = () => {
                switch(tab.id) {
                  case 'dashboard':
                    return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M9 22V12h6v10" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
                  case 'invest':
                    return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10" stroke={iconColor} strokeWidth="2"/><path d="M12 6v6l4 2" stroke={iconColor} strokeWidth="2" strokeLinecap="round"/></svg>;
                  case 'refund':
                    return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 14l-5-5 5-5" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M20 20v-7a4 4 0 0 0-4-4H4" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
                  case 'proposals':
                    return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M14 2v6h6M16 13H8m8 4H8" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
                  case 'winners':
                    return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M22 4L12 14.01l-3-3" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
                  case 'create':
                    return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 5v14m7-7H5" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
                  case 'holders':
                    return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="9" cy="7" r="4" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M23 21v-2a4 4 0 0 0-3-3.87m-4-12a4 4 0 0 1 0 7.75" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
                  default:
                    return null;
                }
              };
              
              return (
                <button
                  key={tab.id}
                  onClick={() => onTabSelect(tab.id)}
                  className={`group flex items-center gap-2 px-5 py-3 rounded-xl font-medium transition-all duration-200 ease-out whitespace-nowrap relative ${
                    isActive
                      ? 'btn-accent text-white shadow-lg'
                      : 'bg-white shadow-md hover:shadow-lg border border-gray-200 hover:-translate-y-0.5 hover:border-teal-300'
                  }`}
                  style={!isActive ? {color: 'var(--text-strong)'} : {}}
                >
                  {getIcon()}
                  <span className="text-sm font-medium">{tab.label}</span>
                </button>
              );
            })}
          </nav>
            )}
          </div>

          {/* Connection info on the right */}
          <div className="flex flex-col items-end gap-1">
            {isConnected ? (
              <>
                <div className="flex items-center bg-white/80 backdrop-blur-sm rounded-full px-3 py-1.5 border text-xs font-medium shadow-sm" style={{borderColor: 'rgba(4,122,110,0.1)', color: 'var(--text-strong)'}}>
                  <span className="flex items-center">
                    <span className="w-2 h-2 rounded-full mr-2" style={{background: 'var(--accent)'}}></span>
                    <span style={{color: 'var(--text-strong)', fontWeight: 600}}>Đã kết nối</span>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium">
                  <span className="font-mono truncate max-w-[120px]" style={{color: 'var(--text-strong)'}}>{formatAddress(account)}</span>
                  
                </div>
              </>
            ) : (
              <button
                onClick={onConnect}
                className="px-4 py-2 btn-accent btn-soft rounded-md font-semibold text-sm flex items-center"
              >
                <svg className="mr-2" width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                  <path d="M12 2v6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <rect x="4" y="10" width="16" height="10" rx="2" stroke="white" strokeWidth="1.5" />
                </svg>
                <span>Kết Nối Ví</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
