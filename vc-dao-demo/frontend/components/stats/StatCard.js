export default function StatCard({ label, value, subLabel }) {
  return (
    <div className="glass rounded-2xl p-6 border border-white/10 card-hover group relative overflow-hidden">
      <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-50 transition-opacity duration-300 rounded-2xl"></div>
      <div className="relative z-10 flex flex-col items-start justify-center">
        <p className="text-gray-300 text-sm font-medium mb-2 group-hover:text-white transition-colors duration-300">{label}</p>
        <p className="text-2xl md:text-3xl font-bold text-white mb-1 group-hover:scale-105 transition-transform duration-300">{value}</p>
        {subLabel && (
          <p className="text-xs text-gray-400 group-hover:text-gray-300 transition-colors duration-300">{subLabel}</p>
        )}
      </div>
    </div>
  );
}
