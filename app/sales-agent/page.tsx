"use client"

import { useState, useCallback } from "react"
import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { Zap, Send, Loader2, CheckCircle } from "lucide-react"
import { useRFP, type RFP } from "@/contexts/rfp-context"

// Mock data for RFP generation
const mockRFPTemplates = [
  {
    titles: [
      "Enterprise Cloud Migration RFP",
      "Multi-Cloud Infrastructure RFP", 
      "Cloud Security Assessment RFP",
      "Hybrid Cloud Implementation RFP"
    ],
    industries: ["Technology", "Finance", "Healthcare"],
    budgets: ["$1M - $3M", "$2.5M - $5M", "$5M - $10M", "$10M+"],
    budgetValues: [2000000, 3750000, 7500000, 15000000]
  },
  {
    titles: [
      "Data Center Consolidation RFP",
      "Edge Computing Infrastructure RFP",
      "Network Modernization RFP", 
      "Infrastructure Automation RFP"
    ],
    industries: ["Infrastructure", "Manufacturing", "Government"],
    budgets: ["$500K - $2M", "$2M - $8M", "$5M - $15M"],
    budgetValues: [1250000, 5000000, 10000000]
  },
  {
    titles: [
      "Security Operations Center RFP",
      "Cybersecurity Assessment RFP",
      "Zero Trust Implementation RFP",
      "Managed Security Services RFP"
    ],
    industries: ["Security", "Finance", "Healthcare", "Government"],
    budgets: ["$1M - $3M", "$3M - $7M", "$5M - $12M"],
    budgetValues: [2000000, 5000000, 8500000]
  },
  {
    titles: [
      "Digital Transformation Initiative RFP",
      "Enterprise Software Development RFP",
      "Custom Application Development RFP",
      "Legacy System Modernization RFP"
    ],
    industries: ["Technology", "Retail", "Manufacturing"],
    budgets: ["$800K - $2.5M", "$2M - $6M", "$4M - $10M"],
    budgetValues: [1650000, 4000000, 7000000]
  },
  {
    titles: [
      "AI/ML Platform Development RFP",
      "Business Intelligence Solution RFP",
      "Data Analytics Platform RFP",
      "Predictive Analytics Implementation RFP"
    ],
    industries: ["Technology", "Finance", "Healthcare", "Retail"],
    budgets: ["$1.5M - $4M", "$3M - $8M", "$6M - $15M"],
    budgetValues: [2750000, 5500000, 10500000]
  }
]

export default function SalesAgentPage() {
  const { addRfp, updateRfpStatus, getRfpsByStatus } = useRFP()
  const [isScanning, setIsScanning] = useState(false)
  const [scanningUrl, setScanningUrl] = useState<string | null>(null)
  const [scannedUrls, setScannedUrls] = useState<Set<string>>(new Set())
  const [sendingRfps, setSendingRfps] = useState<Set<string>>(new Set())
  
  const urlsToScan = [
    "psu.edu/rfp", 
    "enterprise.gov/procurement", 
    "consulting-firms.org/tenders",
    "federal-contracts.gov/opportunities",
    "industry-rfps.com/latest"
  ]

  const discoveredRfps = getRfpsByStatus("Discovered")

  // Generate a random deadline within next 90 days
  const generateRandomDeadline = useCallback(() => {
    const minDays = 10 // At least 10 days from now
    const maxDays = 90 // Within 90 days
    const randomDays = Math.floor(Math.random() * (maxDays - minDays + 1)) + minDays
    const deadline = new Date(Date.now() + randomDays * 24 * 60 * 60 * 1000)
    return deadline.toISOString().split('T')[0]
  }, [])

  // Generate mock RFP from template
  const generateMockRfp = useCallback((sourceUrl: string): Omit<RFP, 'id' | 'discoveredAt' | 'lastUpdated'> => {
    const template = mockRFPTemplates[Math.floor(Math.random() * mockRFPTemplates.length)]
    const titleIndex = Math.floor(Math.random() * template.titles.length)
    const industryIndex = Math.floor(Math.random() * template.industries.length)
    const budgetIndex = Math.floor(Math.random() * template.budgets.length)
    
    return {
      title: template.titles[titleIndex],
      industry: template.industries[industryIndex],
      budget: template.budgets[budgetIndex],
      budgetValue: template.budgetValues[budgetIndex] || template.budgetValues[0],
      deadline: generateRandomDeadline(),
      summary: `Enterprise-level ${template.industries[industryIndex].toLowerCase()} solution requiring comprehensive technical expertise and strategic implementation.`,
      status: "Discovered",
      sourceUrl
    }
  }, [generateRandomDeadline])

  // Simulate RFP scanning process
  const startScan = useCallback(async () => {
    if (isScanning) return
    
    setIsScanning(true)
    setScannedUrls(new Set())
    
    for (const url of urlsToScan) {
      setScanningUrl(url)
      
      // Simulate scanning delay (2-3 seconds)
      await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 1000))
      
      // 70% chance of finding an RFP per URL
      if (Math.random() > 0.3) {
        const mockRfp = generateMockRfp(url)
        addRfp(mockRfp)
      }
      
      setScannedUrls(prev => new Set([...prev, url]))
    }
    
    setScanningUrl(null)
    setIsScanning(false)
  }, [isScanning, addRfp, generateMockRfp])

  // Send RFP to Master Agent
  const sendToMasterAgent = useCallback(async (rfpId: string) => {
    setSendingRfps(prev => new Set([...prev, rfpId]))
    
    // Simulate sending delay
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    updateRfpStatus(rfpId, "Sent")
    setSendingRfps(prev => {
      const newSet = new Set(prev)
      newSet.delete(rfpId)
      return newSet
    })
  }, [updateRfpStatus])

  // Sort RFPs by budget value (highest first)
  const sortedRfps = [...discoveredRfps].sort((a, b) => b.budgetValue - a.budgetValue)

  const getBudgetColor = (budget: string) => {
    if (budget.includes("$10M+") || budget.includes("$15M")) return "text-green-600 dark:text-green-400"
    if (budget.includes("$5M") || budget.includes("$8M")) return "text-blue-600 dark:text-blue-400"
    return "text-accent"
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Sales Agent - RFP Discovery</h1>
            <p className="text-muted-foreground">Automated RFP detection and opportunity scanning</p>
          </div>
          <div className="flex items-center gap-2 mt-4 md:mt-0">
            <span className="text-sm text-muted-foreground">
              {discoveredRfps.length} RFPs discovered
            </span>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Panel - URL Scanning */}
          <div className="lg:col-span-1">
            <div className="bg-card border border-border rounded-lg p-6 glass sticky top-24">
              <h2 className="text-lg font-semibold text-foreground mb-4">Scan URLs</h2>
              <div className="space-y-3 mb-6">
                {urlsToScan.map((url, idx) => (
                  <div key={idx} className={`flex items-center gap-2 p-3 rounded-lg transition-all duration-300 ${
                    scanningUrl === url 
                      ? 'bg-purple-100 dark:bg-purple-950 ring-2 ring-purple-200 dark:ring-purple-800' 
                      : scannedUrls.has(url)
                        ? 'bg-green-100 dark:bg-green-950'
                        : 'bg-muted/30'
                  }`}>
                    {scanningUrl === url ? (
                      <Loader2 className="w-4 h-4 text-purple-600 animate-spin" />
                    ) : scannedUrls.has(url) ? (
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    ) : (
                      <Zap className="w-4 h-4 text-accent" />
                    )}
                    <span className="text-sm text-foreground font-medium truncate">{url}</span>
                  </div>
                ))}
              </div>
              <Button 
                onClick={startScan}
                disabled={isScanning}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50"
              >
                {isScanning ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Scanning...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    Start Scan
                  </>
                )}
              </Button>
              {isScanning && scanningUrl && (
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  Scanning {scanningUrl}...
                </p>
              )}
            </div>
          </div>

          {/* Right Panel - Detected RFPs */}
          <div className="lg:col-span-2">
            {sortedRfps.length === 0 ? (
              <div className="bg-card border border-border rounded-lg p-8 glass text-center">
                <Zap className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No RFPs Discovered Yet</h3>
                <p className="text-muted-foreground">Click "Start Scan" to begin discovering RFP opportunities</p>
              </div>
            ) : (
              <div className="space-y-4">
                {sortedRfps.map((rfp) => (
                  <div
                    key={rfp.id}
                    className="bg-card border border-border rounded-lg p-6 glass hover:border-primary/50 transition-all duration-300"
                  >
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
                      <div className="flex-1">
                        <div className="flex items-start gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-foreground">{rfp.title}</h3>
                          {rfp.budgetValue >= 10000000 && (
                            <span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-300 text-xs font-semibold rounded">
                              HIGH VALUE
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{rfp.summary}</p>
                        {rfp.sourceUrl && (
                          <p className="text-xs text-muted-foreground">
                            Source: {rfp.sourceUrl}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Deadline</p>
                        <p className="text-sm font-semibold text-foreground">{rfp.deadline}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4 py-4 border-t border-b border-border">
                      <div>
                        <p className="text-xs text-muted-foreground">Industry</p>
                        <p className="text-sm font-medium text-foreground">{rfp.industry}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Budget Range</p>
                        <p className={`text-sm font-medium ${getBudgetColor(rfp.budget)}`}>
                          {rfp.budget}
                        </p>
                      </div>
                    </div>

                    <Button 
                      onClick={() => sendToMasterAgent(rfp.id)}
                      disabled={sendingRfps.has(rfp.id) || rfp.status === "Sent"}
                      className={`w-full transition-all duration-300 ${
                        rfp.status === "Sent" 
                          ? "bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-950" 
                          : "bg-accent hover:bg-accent/90 text-accent-foreground"
                      }`}
                    >
                      {sendingRfps.has(rfp.id) ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Sending...
                        </>
                      ) : rfp.status === "Sent" ? (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Sent to Master Agent
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Send to Master Agent
                        </>
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
