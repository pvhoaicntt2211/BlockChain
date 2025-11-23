export default function TransactionPreparer({ onReady }) {
  return (
    <div className="glass rounded-xl p-6 border border-slate-200 bg-white">
      <div className="flex items-center space-x-4">
        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center">
        </div>
        <div className="flex-1">
          <h3 className="text-xl font-bold text-slate-800 mb-2">
            Đề xuất thắng cuộc
          </h3>
          <p className="text-slate-600 mb-4">
            Hệ thống sẽ tự động gửi yêu cầu chuyển tiền. Bạn chỉ cần xác nhận <strong>một lần</strong> trong MetaMask.
          </p>
          <div className="flex items-center space-x-2 text-sm text-slate-500">
            <span>Giao dịch sẽ được gửi trong vài giây...</span>
          </div>
        </div>
      </div>
    </div>
  );
}