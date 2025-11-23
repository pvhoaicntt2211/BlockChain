export default function WelcomeSection({ onConnect }) {
  return (
    <div className="text-center py-24 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Hero Icon */}
        <div className="relative mb-12">
          <div className="w-32 h-32 bg-white rounded-3xl mx-auto mb-8 flex items-center justify-center shadow">
            <svg className="w-12 h-12 text-slate-700" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" fill="currentColor" />
            </svg>
          </div>
        </div>

        {/* Hero Text */}
        <h2 className="text-5xl md:text-6xl font-bold mb-6 text-slate-800">
          Chào mừng đến Quỹ VC-DAO
        </h2>
        <p className="text-2xl md:text-3xl text-slate-600 font-semibold mb-6">
          Quỹ Đầu Tư Mạo Hiểm Phi Tập Trung
        </p>
        <p className="text-lg text-slate-600 mb-12 max-w-2xl mx-auto leading-relaxed">
          Mua token VCDAO để trở thành thành viên quỹ. Tham gia quyết định đầu tư vào các dự án blockchain tiềm năng cùng cộng đồng.
        </p>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="glass card-hover rounded-2xl p-8 text-center">
            <div className="w-12 h-12 bg-slate-100 rounded-lg mx-auto mb-4 flex items-center justify-center">
            </div>
            <h3 className="text-xl font-bold mb-3 text-slate-800">Mua Token Quỹ</h3>
            <p className="text-slate-500 mb-2">Giá cố định</p>
            <p className="text-slate-700 font-bold text-lg">0.001 CFLR/token</p>
          </div>

          <div className="glass card-hover rounded-2xl p-8 text-center">
            <div className="w-12 h-12 bg-slate-100 rounded-lg mx-auto mb-4 flex items-center justify-center"></div>
            <h3 className="text-xl font-bold mb-3 text-slate-800">Biểu Quyết Đầu Tư</h3>
            <p className="text-slate-500 mb-2">Quyết định dự án</p>
            <p className="text-slate-700 font-bold text-lg">1 người = 1 phiếu</p>
          </div>

          <div className="glass card-hover rounded-2xl p-8 text-center">
            <div className="w-12 h-12 bg-slate-100 rounded-lg mx-auto mb-4 flex items-center justify-center"></div>
            <h3 className="text-xl font-bold mb-3 text-slate-800">Quản Trị Minh Bạch</h3>
            <p className="text-slate-500 mb-2">Mọi quyết định</p>
            <p className="text-slate-700 font-bold text-lg">đều on-chain</p>
          </div>
        </div>

        {/* CTA Button */}
        <button
          onClick={onConnect}
          className="btn-primary px-12 py-4 rounded-2xl font-bold text-xl mb-8 flex items-center justify-center mx-auto space-x-3 group"
        >
          <span>Kết Nối Ví Để Bắt Đầu</span>
        </button>

        {/* Instructions */}
        <div className="glass rounded-2xl p-6 max-w-lg mx-auto">
          <h4 className="text-lg font-semibold mb-4 text-slate-800">Hướng dẫn cài đặt:</h4>
          <div className="space-y-3 text-sm">
            <div className="flex items-center space-x-3">
              <span className="text-slate-700 text-lg">✓</span>
              <span className="text-slate-600">Đảm bảo bạn đã cài đặt <strong className="text-slate-700">MetaMask</strong></span>
            </div>
            <div className="flex items-center space-x-3">
              <span className="text-slate-700 text-lg">✓</span>
              <span className="text-slate-600">Chuyển sang mạng <strong className="text-slate-700">Songbird Coston Testnet</strong></span>
            </div>
            <div className="flex items-center space-x-3">
              <span className="text-slate-700 text-lg">✓</span>
              <span className="text-slate-600">
                Nhận CFLR test miễn phí từ{' '}
                <a 
                  href="https://faucet.flare.network/" 
                  target="_blank" 
                  rel="noreferrer" 
                  className="text-slate-700 hover:text-slate-600 underline font-semibold"
                >
                  Coston Faucet
                </a>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
