import type React from "react"
import { CheckCircle, Clock, AlertCircle, Loader2 } from "lucide-react"

interface AgentStatusProps {
  name: string
  status: "active" | "pending" | "complete" | "processing"
  description: string
  icon: React.ReactNode
}

export function AgentStatusCard({ name, status, description, icon }: AgentStatusProps) {
  const statusConfig = {
    active: {
      label: "Active",
      color: "bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400",
      Icon: Clock,
      animate: false,
    },
    processing: {
      label: "Processing...",
      color: "bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400",
      Icon: Loader2,
      animate: true,
    },
    pending: {
      label: "Pending",
      color: "bg-yellow-50 dark:bg-yellow-950 text-yellow-600 dark:text-yellow-400",
      Icon: AlertCircle,
      animate: false,
    },
    complete: {
      label: "Complete",
      color: "bg-green-50 dark:bg-green-950 text-green-600 dark:text-green-400",
      Icon: CheckCircle,
      animate: false,
    },
  }

  const config = statusConfig[status]

  return (
    <div className={`bg-card border border-border rounded-lg p-6 glass hover:border-primary/50 transition-all duration-300 ${
      status === 'processing' ? 'ring-2 ring-purple-200 dark:ring-purple-800 animate-pulse' : ''
    }`}>
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary text-xl transition-all duration-300 ${
          status === 'processing' ? 'bg-purple-100 dark:bg-purple-900' : ''
        }`}>
          {icon}
        </div>
        <div className={`text-xs font-semibold px-3 py-1 rounded-full ${config.color} flex items-center gap-1 transition-all duration-300`}>
          <config.Icon size={14} className={config.animate ? "animate-spin" : ""} />
          {config.label}
        </div>
      </div>
      <h3 className="font-semibold text-foreground mb-2">{name}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}
