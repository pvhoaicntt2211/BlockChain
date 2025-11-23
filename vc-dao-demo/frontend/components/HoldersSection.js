import React from 'react';

export default function HoldersSection({
  tokenHolders = [],
  totalSupply = '0',
  circulatingSupply = '0',
  isLoading = false,
  onRefresh,
}) {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <div className="flex items-center gap-3">
            <svg className="w-7 h-7 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <h2 className="text-slate-800 text-2xl font-bold">Người Sở Hữu Token VCDAO</h2>
          </div>
          <div className="flex items-center space-x-4 mt-2 text-sm">
            <p className="text-gray-400">
              <span className="font-semibold text-slate-700">Đang lưu hành:</span>{' '}
              {parseFloat(circulatingSupply || '0').toLocaleString()} VCDAO
            </p>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            * Tỷ lệ % được tính dựa trên số token đang lưu hành (không bao gồm token dự trữ của quỹ)
          </p>
        </div>
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-semibold transition-colors duration-200 disabled:opacity-50"
        >
           Làm Mới
        </button>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-slate-300 mx-auto mb-4"></div>
          <h3 className="text-xl font-semibold mb-2">Đang Tải Danh Sách...</h3>
          <p className="text-gray-400">Vui lòng đợi trong giây lát</p>
        </div>
      ) : tokenHolders.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-20 h-20 bg-slate-100 rounded-full mx-auto mb-4 flex items-center justify-center">
            <svg className="w-10 h-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold mb-2 text-slate-700">Chưa Tìm Thấy Người Sở Hữu</h3>
          <p className="text-gray-400 mb-4">Click "Làm Mới" để tải danh sách người sở hữu token</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="bg-slate-50 rounded-lg p-4 mb-4">
            <div className="grid grid-cols-3 gap-4 text-sm font-semibold text-slate-700">
              <div>Địa Chỉ</div>
              <div className="text-right">Số Dư</div>
              <div className="text-right">Tỷ Lệ</div>
            </div>
          </div>

          {tokenHolders.map((holder, index) => (
            <div key={holder.address} className="bg-white rounded-lg p-4 border border-slate-200 hover:border-slate-300 transition-colors duration-200">
              <div className="grid grid-cols-3 gap-4 items-center">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center font-bold text-slate-700">
                    #{index + 1}
                  </div>
                  <div>
                    <p className="font-mono text-sm">{holder.address.slice(0, 6)}...{holder.address.slice(-4)}</p>
                    <a
                      href={`https://coston-explorer.flare.network/address/${holder.address}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-slate-700 hover:text-slate-600"
                    >
                      Xem trên chi tiết ↗
                    </a>
                  </div>
                </div>

                <div className="text-right">
                  <p className="font-semibold text-lg">{parseFloat(holder.balance).toFixed(2)}</p>
                  <p className="text-xs text-gray-400">VCDAO</p>
                </div>

                <div className="text-right">
                  <p className="font-semibold text-lg text-slate-700">{holder.percentage}%</p>
                  <div className="mt-1 w-full bg-slate-100 rounded-full h-2">
                    <div
                      className="bg-slate-600 h-2 rounded-full"
                      style={{ width: `${Math.min(holder.percentage, 100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div className="mt-6 p-4 bg-transparent rounded-lg border border-slate-200">
            <p className="text-slate-700 text-sm text-center">
              Tổng số người sở hữu: <strong>{tokenHolders.length}</strong> địa chỉ
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
