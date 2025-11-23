import React from 'react';

export default function StatusToast({ status, show, onClose }) {
  if (!status || !show) return null;
  
  // Determine toast type and styling
  const isError = /lỗi|thất bại|hủy|không thể|vượt quá|insufficient|contract revert/i.test(status);
  const isWarning = /chưa|không có|token mới|đang index|không đủ|cảnh báo/i.test(status);
  const isSuccess = /thành công|hoàn tiền thành công|đã chuyển tiền|thắng/i.test(status);
  
  let toastStyle = '';
  let iconColor = '';
  let borderColor = '';
  
  if (isError) {
    toastStyle = 'from-slate-100/40 to-slate-100/40';
    iconColor = 'bg-slate-400';
    borderColor = 'border-slate-200';
  } else if (isWarning) {
    toastStyle = 'from-slate-100/30 to-slate-100/30';
    iconColor = 'bg-slate-400';
    borderColor = 'border-slate-200';
  } else if (isSuccess) {
    toastStyle = 'from-slate-100/20 to-slate-100/20';
    iconColor = 'bg-slate-400';
    borderColor = 'border-slate-200';
  } else {
    toastStyle = 'from-slate-100/20 to-slate-100/20';
    iconColor = 'bg-slate-400';
    borderColor = 'border-slate-200';
  }
  
  return (
    <div className={`fixed bottom-6 right-6 glass backdrop-blur-xl rounded-2xl p-5 max-w-sm shadow-2xl animate-slide-up border ${borderColor} z-50`}>
      {/* Background glow */}
      <div className={`absolute inset-0 bg-gradient-to-br ${toastStyle} rounded-2xl`}></div>
      
      <div className="relative z-10 flex items-center justify-between space-x-4">
        <div className="flex items-center space-x-4 flex-1">
          <div className={`w-4 h-4 rounded-full animate-pulse ${iconColor} shadow-sm`}></div>
          <p className="text-sm font-medium text-slate-800 flex-1 leading-relaxed">{status}</p>
        </div>
        <button 
          onClick={onClose} 
          className="text-gray-300 hover:text-white transition-all duration-300 hover:bg-white/10 rounded-lg p-1 ml-2 group hover:scale-110"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:rotate-90 transition-transform duration-300" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
    </div>
  );
}
