import { formatAddress, formatNumber } from '../utils/format';
import CONTRACT_ADDRESSES from '../src/config/contract-addresses.json';

export default function HeaderBar({ isConnected, account, cfrlBalance, onConnect }) {
  return (
    <header className="glass border-b border-white/10 backdrop-blur-xl sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-red-500 via-red-600 to-red-800 rounded-lg flex items-center justify-center animate-pulse-glow shadow-lg">
              <span className="text-lg font-bold animate-float">🚀</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-red-500">
                VC-DAO Fund
              </h1>
              <p className="text-xs text-gray-300 font-medium">Quỹ Đầu Tư Phi Tập Trung • Coston Testnet</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {isConnected ? (
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-black/40 backdrop-blur-sm rounded-full px-4 py-2 border border-white/15 shadow text-xs font-medium text-white min-w-0">
                  <span className="flex items-center mr-2">
                    <span className="w-2 h-2 bg-emerald-400 rounded-full mr-1 animate-pulse"></span>
                    <span className="text-emerald-400 font-semibold">Đã kết nối</span>
                  </span>
                  <span className="font-mono text-xs text-white truncate max-w-[90px]">{formatAddress(account)}</span>
                  <span className="ml-2 text-blue-300 font-medium whitespace-nowrap">{formatNumber(cfrlBalance, 4)} CFLR</span>
                </div>
                <button
                  onClick={onConnect}
                  className="flex items-center gap-1 px-4 py-2 bg-black/40 backdrop-blur-sm rounded-full border border-white/15 shadow text-xs font-medium text-white hover:bg-white/10 hover:border-white/30 transition-all duration-200"
                  style={{height: '40px'}}
                >
                  <span className="text-base">🔄</span>
                  <span>Kết Nối Lại</span>
                </button>
              </div>
            ) : (
              <button
                onClick={onConnect}
                className="btn-primary px-6 py-2 rounded-lg font-semibold text-sm flex items-center space-x-2"
              >
                <span>🔐</span>
                <span>Kết Nối Ví</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
