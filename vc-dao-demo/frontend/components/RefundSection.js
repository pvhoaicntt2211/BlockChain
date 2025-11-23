import React, { useState } from 'react';

export default function RefundSection({ 
  refund, 
  isLoading, 
  tokenBalance, 
  hasActiveProposals 
}) {
  const [refundAmount, setRefundAmount] = useState('');

  const handleRefund = () => {
    if (refundAmount && parseFloat(refundAmount) > 0) {
      refund({ tokenAmount: refundAmount });
      setRefundAmount('');
    }
  };

  const maxRefundable = parseFloat(tokenBalance || '0');
  const estimatedCFLR = parseFloat(refundAmount || 0) * 0.001 * 0.9;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-slate-700 text-3xl font-bold mb-3">Rút Tiền (Refund)</h2>
        <p className="text-slate-500 text-lg">
          Đổi token VCDAO lấy lại 90% số CFLR đã đầu tư
        </p>
      </div>

      {/* Voting Warning */}
      {hasActiveProposals && (
        <div className="mb-6 p-5 bg-slate-50 border-2 border-slate-200 rounded-xl">
          <div className="flex items-start space-x-3">
            <div className="flex-1">
              <p className="text-slate-700 font-bold text-lg mb-2">Không thể rút tiền</p>
              <p className="text-slate-500">
                Hiện có đề xuất đang trong thời gian vote. Bạn cần đợi đến khi tất cả các đề xuất kết thúc mới có thể rút tiền.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Refund Info Card */}
      <div className="bg-white rounded-xl p-6 mb-6 border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex-1">
            <p className="text-slate-700 text-sm font-semibold mb-1">CHÍNH SÁCH HOÀN TIỀN</p>
            <p className="text-2xl font-bold mb-2">Hoàn 90% CFLR</p>
            <p className="text-lg text-slate-500 font-semibold">1 VCDAO = 0.0009 CFLR</p>
          </div>
          
        </div>
        <div className="bg-slate-50 rounded-lg p-4 mt-4">
          <p className="text-slate-600 mb-2">
            <span className="text-slate-700 font-semibold">Lưu ý:</span>
          </p>
          <ul className="text-slate-500 text-sm space-y-1">
            <li>• Token VCDAO của bạn sẽ bị burn (xóa vĩnh viễn)</li>
            <li>• Bạn nhận lại 90% số CFLR (10% phí giao dịch)</li>
            <li>• Không thể rút khi có đề xuất đang vote</li>
            <li>• Giao dịch không thể hoàn tác</li>
          </ul>
        </div>
      </div>

      {/* Refund Form */}
      <div className="bg-gradient-to-br from-slate-50 to-blue-50 rounded-xl p-6 mb-6 border-2 border-slate-200 shadow-lg">
        <label className="block text-sm font-medium mb-3 text-slate-700">
          Số Token VCDAO Muốn Rút
        </label>
        
        <div className="flex items-center space-x-3 mb-4">
          <input
            type="number"
            value={refundAmount}
            onChange={(e) => setRefundAmount(e.target.value)}
            placeholder="0.0"
            step="0.01"
            min="0"
            max={maxRefundable}
            disabled={isLoading || hasActiveProposals}
            className="flex-1 bg-white border-2 border-slate-300 rounded-lg px-4 py-3 text-lg text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <button
            onClick={() => setRefundAmount(maxRefundable.toString())}
            disabled={isLoading || hasActiveProposals || maxRefundable <= 0}
            className="px-4 py-3 bg-gradient-to-r from-teal-500 to-blue-500 hover:from-teal-600 hover:to-blue-600 text-white rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
          >
            MAX
          </button>
        </div>

        <div className="flex justify-between text-sm text-slate-500 mb-4">
          <span>Số dư khả dụng:</span>
          <span className="font-mono font-semibold text-slate-700">{maxRefundable.toFixed(2)} VCDAO</span>
        </div>

        {/* Estimation */}
        {parseFloat(refundAmount || 0) > 0 && (
          <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 mb-4 border border-slate-200">
            <div className="flex justify-between items-center mb-2">
              <span className="text-slate-600">Bạn trả:</span>
              <span className="font-mono font-semibold text-slate-800">{parseFloat(refundAmount).toFixed(2)} VCDAO</span>
            </div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-slate-600">Bạn nhận (90%):</span>
              <span className="font-mono font-semibold text-teal-600">{estimatedCFLR.toFixed(6)} CFLR</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-200">
              <span className="text-slate-500 text-xs">Phí dịch vụ (10%):</span>
              <span className="font-mono text-xs text-slate-500">{(parseFloat(refundAmount) * 0.001 * 0.1).toFixed(6)} CFLR</span>
            </div>
          </div>
        )}

        <button
          onClick={handleRefund}
          disabled={
            isLoading || 
            hasActiveProposals || 
            !refundAmount || 
            parseFloat(refundAmount) <= 0 || 
            parseFloat(refundAmount) > maxRefundable
          }
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl py-4 font-bold text-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-xl"
        >
          {isLoading ? (
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>
              Đang xử lý...
            </div>
          ) : hasActiveProposals ? (
            'Không thể rút khi có đề xuất đang vote'
          ) : (
            <div className="flex items-center justify-center space-x-2">
              <span>RÚT {estimatedCFLR > 0 ? `${estimatedCFLR.toFixed(6)} CFLR` : 'TIỀN'}</span>
            </div>
          )}
        </button>
      </div>

      {/* Important Warnings */}
      <div className="space-y-3">
        <div className="p-4 bg-transparent rounded-lg border border-slate-200">
          <div className="flex items-start space-x-3">
            <div className="flex-1">
              <p className="text-slate-700 font-semibold mb-1">Không Thể Hoàn Tác</p>
              <p className="text-slate-600 text-sm">Token sẽ bị burn vĩnh viễn. Hãy chắc chắn trước khi thực hiện!</p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-transparent rounded-lg border border-slate-200">
          <div className="flex items-start space-x-3">
            <div className="flex-1">
              <p className="text-slate-700 font-semibold mb-1">Mất Quyền Biểu Quyết</p>
              <p className="text-slate-600 text-sm">Sau khi rút, bạn sẽ mất quyền vote và tạo đề xuất tương ứng với số token đã rút</p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-transparent rounded-lg border border-slate-200">
          <div className="flex items-start space-x-3">
            <div className="flex-1">
              <p className="text-slate-700 font-semibold mb-1">Phí Gas</p>
              <p className="text-slate-600 text-sm">Cần ~0.001-0.003 CFLR để trả phí giao dịch blockchain</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
