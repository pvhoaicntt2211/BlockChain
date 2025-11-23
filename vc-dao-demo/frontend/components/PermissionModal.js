import React from 'react';

export default function PermissionModal({
  isOpen,
  onClose,
  tokenBalance,
  circulatingSupply,
  formatNumber,
  tokenHolders,
  account
}) {
  if (!isOpen) return null;
  const circulating = parseFloat(circulatingSupply);
  const balance = parseFloat(tokenBalance);
  const percentage = circulating > 0 ? (balance / circulating) * 100 : 0;
  
  // Kiểm tra điều kiện: < 1000 thì không cho phép, >= 1000 thì check top 2
  const isBelowThreshold = circulating < 1000;
  let userRank = null;
  let isInTop2 = false;
  
  if (!isBelowThreshold && tokenHolders && account) {
    const sortedHolders = [...tokenHolders].sort((a, b) => parseFloat(b.balance) - parseFloat(a.balance));
    const userIndex = sortedHolders.findIndex(h => h.address.toLowerCase() === account.toLowerCase());
    userRank = userIndex >= 0 ? userIndex + 1 : null;
    isInTop2 = userRank && userRank <= 2;
  }
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black bg-opacity-40" onClick={onClose}></div>
      <div className="relative bg-white border border-slate-200 rounded-xl shadow max-w-md w-full mx-4 transform transition-all">
        <div className="p-6">
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-slate-700" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
          <h3 className="text-xl font-bold text-center mb-3 text-slate-800">Không Đủ Quyền Tạo Đề Xuất</h3>
          
          {isBelowThreshold ? (
            <p className="text-slate-600 text-center mb-6">
              Token đang lưu hành phải <span className="text-slate-700 font-bold">≥ 1000 VCDAO</span> thì mới có thể tạo đề xuất. Hiện tại: <span className="text-slate-700 font-bold">{formatNumber(circulatingSupply, 2)} VCDAO</span>
            </p>
          ) : (
            <p className="text-slate-600 text-center mb-6">
              Token đang lưu hành ≥ 1000 VCDAO. Chỉ <span className="text-slate-700 font-bold">2 người có nhiều token nhất</span> được tạo đề xuất.
            </p>
          )}
          
          <div className="bg-slate-50 rounded-lg p-4 mb-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-slate-500 text-sm">Số dư của bạn:</span>
              <span className="font-mono font-semibold text-slate-700">{formatNumber(tokenBalance, 2)} VCDAO</span>
            </div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-slate-500 text-sm">Token đang lưu hành:</span>
              <span className="font-mono font-semibold text-slate-700">{formatNumber(circulatingSupply, 2)} VCDAO</span>
            </div>
            
            {isBelowThreshold ? (
              <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                <span className="text-slate-500 text-sm">Cần thêm:</span>
                <span className="font-mono font-bold text-slate-700">
                  {formatNumber((1000 - circulating).toFixed(2), 2)} VCDAO
                </span>
              </div>
            ) : (
              <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                <span className="text-slate-500 text-sm">Xếp hạng của bạn:</span>
                <span className={`font-mono font-bold ${isInTop2 ? 'text-slate-700' : 'text-slate-500'}`}>
                  {userRank ? `#${userRank}` : 'N/A'}
                </span>
              </div>
            )}
          </div>
          <button onClick={onClose} className="w-full px-6 py-3 bg-slate-800 text-white rounded-lg font-semibold hover:bg-slate-900 transition-all duration-200">Đã Hiểu</button>
        </div>
      </div>
    </div>
  );
}
