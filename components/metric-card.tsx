interface MetricCardProps {
  label: string
  value: string | number
  change?: string
  trend?: "up" | "down"
}

export function MetricCard({ label, value, change, trend }: MetricCardProps) {
  return (
    <div className="bg-card border border-border rounded-lg p-6 glass">
      <p className="text-sm text-muted-foreground font-medium">{label}</p>
      <p className="text-3xl font-bold text-foreground mt-2">{value}</p>
      {change && (
        <p
          className={`text-xs font-medium mt-2 ${trend === "up" ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}
        >
          {trend === "up" ? "+" : ""}
          {change}
        </p>
      )}
    </div>
  )
}
