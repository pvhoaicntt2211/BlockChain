export default function StatCard({ label, value, subLabel, className = '' }) {
  return (
    <div className={`gradient-border rounded-2xl card-hover ${className}`}>
      <div className="gradient-border-content rounded-2xl glass p-6 relative overflow-hidden">
        <div className="relative z-10 flex flex-col items-start justify-center">
          <p className="text-sm font-medium mb-2">{label}</p>
          <p className="text-2xl md:text-3xl font-bold text-navy mb-1">{value}</p>
          {subLabel && (
            <p className="text-xs text-navy/50">{subLabel}</p>
          )}
        </div>
      </div>
    </div>
  );
}
