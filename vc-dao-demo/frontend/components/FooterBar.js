export default function FooterBar() {
  return (
    <footer className="bg-white border-t border-gray-100 mt-16 relative">
      <div className="relative z-10 container mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-6 md:space-y-0">
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-200 shadow-sm">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                <circle cx="12" cy="12" r="9" stroke="#94a3b8" strokeWidth="1" fill="#fff" />
                <text x="12" y="15" textAnchor="middle" fontSize="9" fontFamily="Inter, sans-serif" fill="#475569">VC</text>
              </svg>
            </div>
            <div>
              <p className="text-lg font-bold text-slate-800">VC-DAO Fund</p>
              <p className="text-sm text-slate-500 font-medium">Xây dựng trên Songbird Coston Testnet</p>
              <div className="flex items-center space-x-4 mt-2 text-xs text-slate-500">
               
              </div>
            </div>
          </div>

          <div className="text-center md:text-right">
            <div className="text-slate-500 text-sm font-medium">© 2025 VC-DAO Fund</div>
            
           
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-100 text-xs text-slate-500">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-2 md:space-y-0">
            <div>Quỹ đầu tư mạo hiểm trên blockchain</div>
            <div className="flex items-center space-x-1"><span>Powered by</span><span className="font-medium"> Flare Network</span></div>
          </div>
        </div>
      </div>
    </footer>
  );
}
