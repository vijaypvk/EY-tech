"use client"

import { useState, useCallback, useEffect } from "react"
import { Navigation } from "@/components/navigation"
import { MetricCard } from "@/components/metric-card"
import { AgentStatusCard } from "@/components/agent-status-card"
import { Button } from "@/components/ui/button"
import { Zap, Loader2 } from "lucide-react"
import Link from "next/link"
import { useRFP } from "@/contexts/rfp-context"

type RFPStatus = "Pending" | "In Review" | "Matching" | "Complete"
type AgentStatus = "active" | "pending" | "complete" | "processing"

interface DashboardRFP {
  id: number
  name: string
  deadline: string
  status: RFPStatus
  matchPercentage: number
  lastUpdated: string
}

interface Agent {
  name: string
  status: AgentStatus
  description: string
  icon: string
  href: string
}

// Mock RFP data generator
const generateMockRFP = (id: number): DashboardRFP => {
  const rfpNames = [
    "Enterprise Cloud Infrastructure RFP",
    "Data Analytics Platform RFP",
    "Security Solutions RFP",
    "Digital Transformation Initiative",
    "Cybersecurity Assessment RFP",
    "AI/ML Platform Development",
    "Enterprise Software Migration",
    "DevOps Automation Platform",
    "Customer Portal Development",
    "Business Intelligence Solution"
  ]
  
  const randomName = rfpNames[Math.floor(Math.random() * rfpNames.length)]
  const randomDays = Math.floor(Math.random() * 120) + 10 // 10-130 days from now
  const deadline = new Date(Date.now() + randomDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  const matchPercentage = Math.floor(Math.random() * 30) + 70 // 70-100%
  
  return {
    id,
    name: randomName,
    deadline,
    status: "Pending",
    matchPercentage,
    lastUpdated: "Just now"
  }
}

export default function Dashboard() {
  const { rfps: contextRfps, sentRfps } = useRFP()
  
  const [rfps, setRfps] = useState<DashboardRFP[]>([
    {
      id: 1,
      name: "Enterprise Cloud Infrastructure RFP",
      deadline: "2024-12-15",
      status: "In Review",
      matchPercentage: 92,
      lastUpdated: "2 hours ago",
    },
    {
      id: 2,
      name: "Data Analytics Platform RFP",
      deadline: "2024-12-20",
      status: "Pending",
      matchPercentage: 78,
      lastUpdated: "4 hours ago",
    },
    {
      id: 3,
      name: "Security Solutions RFP",
      deadline: "2024-12-25",
      status: "Matching",
      matchPercentage: 85,
      lastUpdated: "1 hour ago",
    },
  ])

  const [agents, setAgents] = useState<Agent[]>([
    {
      name: "Sales Agent",
      status: "active",
      description: "Scanning URLs for RFP opportunities",
      icon: "🔍",
      href: "/sales-agent",
    },
    {
      name: "Technical Agent",
      status: "pending",
      description: "Processing technical specifications",
      icon: "⚙️",
      href: "/technical-agent",
    },
    {
      name: "Pricing Agent",
      status: "pending",
      description: "Calculating cost structures",
      icon: "💰",
      href: "/pricing-agent",
    },
    {
      name: "Master Agent",
      status: "pending",
      description: "Consolidating final response",
      icon: "🎯",
      href: "/master-agent",
    },
  ])

  const [metrics, setMetrics] = useState({
    rfpsIdentified: 24,
    rfpsDueSoon: 8,
    technicalMatches: 19,
    pricingGenerated: 16
  })

  const [isProcessing, setIsProcessing] = useState(false)

  // Calculate RFPs due soon (within 90 days) - including both dashboard and context RFPs
  const calculateRfpsDueSoon = useCallback((dashboardRfpList: DashboardRFP[]) => {
    const now = new Date()
    const ninetyDaysFromNow = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000)
    
    // Count dashboard RFPs
    const dashboardCount = dashboardRfpList.filter(rfp => {
      const deadline = new Date(rfp.deadline)
      return deadline >= now && deadline <= ninetyDaysFromNow
    }).length
    
    // Count context RFPs (discovered and sent)
    const contextCount = contextRfps.filter(rfp => {
      const deadline = new Date(rfp.deadline)
      return deadline >= now && deadline <= ninetyDaysFromNow
    }).length
    
    return dashboardCount + contextCount
  }, [contextRfps])

  // Update metrics when context RFPs change
  useEffect(() => {
    setMetrics(prev => ({
      ...prev,
      rfpsIdentified: prev.rfpsIdentified + contextRfps.length,
      rfpsDueSoon: calculateRfpsDueSoon(rfps)
    }))
  }, [contextRfps.length, rfps, calculateRfpsDueSoon])

  // Combine dashboard RFPs with sent RFPs from context for display
  const allDisplayRfps = [
    ...rfps,
    ...sentRfps.map((rfp, index) => ({
      id: 1000 + index, // Ensure unique IDs
      name: rfp.title,
      deadline: rfp.deadline,
      status: "Matching" as RFPStatus,
      matchPercentage: Math.floor(Math.random() * 30) + 70,
      lastUpdated: "From Sales Agent"
    }))
  ]

  // Update agent status
  const updateAgentStatus = useCallback((agentName: string, status: AgentStatus) => {
    setAgents(prev => prev.map(agent => 
      agent.name === agentName ? { ...agent, status } : agent
    ))
  }, [])

  // Simulate agent workflow
  const simulateWorkflow = useCallback(async () => {
    setIsProcessing(true)
    
    // Generate new RFP
    const newRfp = generateMockRFP(Date.now())
    setRfps(prev => {
      const updated = [newRfp, ...prev]
      // Update metrics
      setMetrics(prevMetrics => ({
        ...prevMetrics,
        rfpsIdentified: prevMetrics.rfpsIdentified + 1,
        rfpsDueSoon: calculateRfpsDueSoon(updated)
      }))
      return updated
    })

    // Start Sales Agent
    updateAgentStatus("Sales Agent", "processing")
    
    // Simulate Sales Agent processing
    await new Promise(resolve => setTimeout(resolve, 2000))
    updateAgentStatus("Sales Agent", "complete")
    updateAgentStatus("Technical Agent", "processing")
    
    // Update Technical Matches
    setMetrics(prev => ({ ...prev, technicalMatches: prev.technicalMatches + 1 }))
    
    // Simulate Technical Agent processing
    await new Promise(resolve => setTimeout(resolve, 1500))
    updateAgentStatus("Technical Agent", "complete")
    updateAgentStatus("Pricing Agent", "processing")
    
    // Update Pricing Generated
    setMetrics(prev => ({ ...prev, pricingGenerated: prev.pricingGenerated + 1 }))
    
    // Simulate Pricing Agent processing
    await new Promise(resolve => setTimeout(resolve, 1800))
    updateAgentStatus("Pricing Agent", "complete")
    updateAgentStatus("Master Agent", "processing")
    
    // Simulate Master Agent processing
    await new Promise(resolve => setTimeout(resolve, 1000))
    updateAgentStatus("Master Agent", "complete")
    
    // Update the new RFP status to complete
    setRfps(prev => prev.map(rfp => 
      rfp.id === newRfp.id 
        ? { ...rfp, status: "Complete", lastUpdated: "Just completed" }
        : rfp
    ))
    
    setIsProcessing(false)
    
    // Reset agents after a delay
    setTimeout(() => {
      setAgents(prev => prev.map(agent => ({
        ...agent,
        status: agent.name === "Sales Agent" ? "active" : "pending"
      })))
    }, 3000)
  }, [updateAgentStatus, calculateRfpsDueSoon])

  // Start new RFP scan
  const startNewRfpScan = useCallback(() => {
    if (!isProcessing) {
      simulateWorkflow()
    }
  }, [isProcessing, simulateWorkflow])

  // Get match percentage color
  const getMatchColor = (match: number) => {
    if (match >= 90) return "text-green-600 dark:text-green-400"
    if (match >= 70) return "text-yellow-600 dark:text-yellow-400"
    return "text-red-600 dark:text-red-400"
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">RFP Automation Dashboard</h1>
            <p className="text-muted-foreground mt-2">Monitor your AI agents and manage RFP responses</p>
          </div>
          <Button 
            onClick={startNewRfpScan}
            disabled={isProcessing}
            className="bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 mr-2" />
                Start New RFP Scan
              </>
            )}
          </Button>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <MetricCard 
            label="RFPs Identified" 
            value={metrics.rfpsIdentified} 
            change="+3 this week" 
            trend="up" 
          />
          <MetricCard 
            label="RFPs Due Soon" 
            value={metrics.rfpsDueSoon} 
            change="+2 urgent" 
            trend="up" 
          />
          <MetricCard 
            label="Technical Matches" 
            value={metrics.technicalMatches} 
            change="92% avg match" 
            trend="up" 
          />
          <MetricCard 
            label="Pricing Generated" 
            value={metrics.pricingGenerated} 
            change="+4 today" 
            trend="up" 
          />
        </div>

        {/* Agent Status Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-4">Agent Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {agents.map((agent) => (
              <Link key={agent.href} href={agent.href}>
                <AgentStatusCard
                  name={agent.name}
                  status={agent.status}
                  description={agent.description}
                  icon={agent.icon}
                />
              </Link>
            ))}
          </div>
        </div>

        {/* Recent RFPs Table */}
        <div className="bg-card border border-border rounded-lg overflow-hidden glass">
          <div className="px-6 py-4 border-b border-border">
            <h3 className="text-lg font-semibold text-foreground">Recent RFPs</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">RFP Name</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">Deadline</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">Match %</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {allDisplayRfps.map((rfp, index) => (
                  <tr 
                    key={rfp.id} 
                    className={`border-b border-border hover:bg-muted/20 transition-all duration-300 ${
                      index === 0 && rfp.lastUpdated === "Just now" 
                        ? "bg-primary/5 animate-pulse" 
                        : rfp.lastUpdated === "From Sales Agent"
                          ? "bg-accent/5"
                          : ""
                    }`}
                  >
                    <td className="px-6 py-4 text-sm font-medium text-foreground">
                      <div className="flex items-center gap-2">
                        {rfp.name}
                        {rfp.lastUpdated === "From Sales Agent" && (
                          <span className="px-2 py-1 bg-accent/10 text-accent text-xs font-semibold rounded">
                            Sales Discovery
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{rfp.deadline}</td>
                    <td className="px-6 py-4 text-sm">
                      <span
                        className={`px-2 py-1 rounded text-xs font-semibold transition-colors ${
                          rfp.status === "Complete"
                            ? "bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300"
                            : rfp.status === "In Review"
                              ? "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300"
                              : rfp.status === "Matching"
                                ? "bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300"
                                : "bg-yellow-100 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-300"
                        }`}
                      >
                        {rfp.status}
                      </span>
                    </td>
                    <td className={`px-6 py-4 text-sm font-semibold transition-colors ${getMatchColor(rfp.matchPercentage)}`}>
                      {rfp.matchPercentage}%
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{rfp.lastUpdated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  )
}
