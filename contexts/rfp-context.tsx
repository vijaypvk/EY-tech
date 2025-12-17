"use client"

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'

export type RFPStatus = "Discovered" | "Sent" | "In Review" | "Matching" | "Complete"

export interface RFP {
  id: string
  title: string
  industry: string
  budget: string
  deadline: string
  summary: string
  status: RFPStatus
  sourceUrl?: string
  discoveredAt: string
  lastUpdated: string
  budgetValue: number // For sorting by budget
  technicalSpecs?: TechnicalSpecs
}

export interface TechnicalSpecs {
  processor: string
  ram: string
  storage: string
  additionalRequirements?: string
}

export interface OEMSku {
  id: string
  brand: string
  category: string
  processor: string
  processorCores: number
  processorSpeed: string
  ram: string
  ramType: string
  storage: string
  storageType: string
  price: number
  availability: string
}

export interface SkuMatch {
  sku: OEMSku
  matchPercentage: number
  processorScore: number
  ramScore: number
  storageScore: number
  isRecommended?: boolean
}

export interface PricingData {
  skuPricing: SkuPricingItem[]
  totalUnitCost: number
  totalTestCost: number
  totalServiceCost: number
  totalSupportCost: number
  grandTotal: number
  margin: number
  finalPrice: number
  generatedAt: string
}

export interface SkuPricingItem {
  sku: OEMSku
  quantity: number
  unitPrice: number
  testCost: number
  serviceCost: number
  supportCost: number
  subtotal: number
}

export interface ConsolidatedResponse {
  rfpDetails: RFP | null
  selectedSkus: SkuMatch[]
  pricingData: PricingData | null
  executiveSummary: string
  recommendedSolutions: RecommendedSolution[]
  testingCriteria: TestingCriteria
  generatedAt: string
  agentOrchestration: AgentOrchestrationSummary
}

export interface RecommendedSolution {
  sku: OEMSku
  matchPercentage: number
  justification: string
  technicalFit: string
  pricingDetails: {
    unitPrice: number
    quantity: number
    totalCost: number
    supportLevel: string
  }
}

export interface TestingCriteria {
  factoryAcceptance: string[]
  performanceValidation: string[]
  securityCompliance: string[]
  deploymentSteps: string[]
  acceptanceCriteria: string[]
}

export interface AgentOrchestrationSummary {
  salesAgent: {
    rfpsDiscovered: number
    sourceUrls: string[]
    completedAt: string
  }
  technicalAgent: {
    skusAnalyzed: number
    bestMatch: number
    averageMatch: number
    completedAt: string
  }
  pricingAgent: {
    totalValue: number
    margin: number
    discountsApplied: string[]
    completedAt: string
  }
}

export interface RFPContextType {
  rfps: RFP[]
  addRfp: (rfp: Omit<RFP, 'id' | 'discoveredAt' | 'lastUpdated'>) => void
  updateRfpStatus: (id: string, status: RFPStatus) => void
  updateRfpTechnicalSpecs: (id: string, specs: TechnicalSpecs) => void
  getRfpsByStatus: (status: RFPStatus) => RFP[]
  sentRfps: RFP[]
  clearRfps: () => void
  selectedSkus: SkuMatch[]
  setSelectedSkus: (skus: SkuMatch[]) => void
  currentRfpSpecs: TechnicalSpecs | null
  setCurrentRfpSpecs: (specs: TechnicalSpecs | null) => void
  pricingData: PricingData | null
  setPricingData: (pricing: PricingData) => void
  consolidatedResponse: ConsolidatedResponse | null
  setConsolidatedResponse: (response: ConsolidatedResponse) => void
  generateConsolidatedResponse: () => ConsolidatedResponse | null
}

const RFPContext = createContext<RFPContextType | undefined>(undefined)

export function useRFP() {
  const context = useContext(RFPContext)
  if (context === undefined) {
    throw new Error('useRFP must be used within an RFPProvider')
  }
  return context
}

export function RFPProvider({ children }: { children: ReactNode }) {
  const [rfps, setRfps] = useState<RFP[]>([])
  const [selectedSkus, setSelectedSkus] = useState<SkuMatch[]>([])
  const [currentRfpSpecs, setCurrentRfpSpecs] = useState<TechnicalSpecs | null>(null)
  const [pricingData, setPricingData] = useState<PricingData | null>(null)
  const [consolidatedResponse, setConsolidatedResponse] = useState<ConsolidatedResponse | null>(null)

  const addRfp = useCallback((rfpData: Omit<RFP, 'id' | 'discoveredAt' | 'lastUpdated'>) => {
    const newRfp: RFP = {
      ...rfpData,
      id: `rfp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      discoveredAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    }
    setRfps(prev => [newRfp, ...prev])
  }, [])

  const updateRfpStatus = useCallback((id: string, status: RFPStatus) => {
    setRfps(prev => prev.map(rfp => 
      rfp.id === id 
        ? { ...rfp, status, lastUpdated: new Date().toISOString() }
        : rfp
    ))
  }, [])

  const updateRfpTechnicalSpecs = useCallback((id: string, specs: TechnicalSpecs) => {
    setRfps(prev => prev.map(rfp => 
      rfp.id === id 
        ? { ...rfp, technicalSpecs: specs, lastUpdated: new Date().toISOString() }
        : rfp
    ))
  }, [])

  const getRfpsByStatus = useCallback((status: RFPStatus) => {
    return rfps.filter(rfp => rfp.status === status)
  }, [rfps])

  const sentRfps = rfps.filter(rfp => rfp.status === "Sent")

  const clearRfps = useCallback(() => {
    setRfps([])
  }, [])

  const generateConsolidatedResponse = useCallback((): ConsolidatedResponse | null => {
    const primaryRfp = sentRfps[0] || rfps[0]
    if (!primaryRfp || selectedSkus.length === 0 || !pricingData) {
      return null
    }

    // Generate executive summary
    const executiveSummary = `In response to your ${primaryRfp.industry.toLowerCase()} infrastructure requirements, our AI-powered agent orchestration system has analyzed your specifications and identified optimal solutions. Through automated discovery, technical matching, and comprehensive pricing analysis, we present a tailored solution that meets ${Math.round(selectedSkus.reduce((sum, sku) => sum + sku.matchPercentage, 0) / selectedSkus.length)}% of your stated requirements with enterprise-grade reliability and competitive pricing.`

    // Generate recommended solutions
    const recommendedSolutions: RecommendedSolution[] = selectedSkus.slice(0, 3).map(skuMatch => ({
      sku: skuMatch.sku,
      matchPercentage: skuMatch.matchPercentage,
      justification: `This solution provides ${skuMatch.matchPercentage}% technical alignment with your RFP specifications, offering ${skuMatch.sku.processor} processing power, ${skuMatch.sku.ram} ${skuMatch.sku.ramType} memory, and ${skuMatch.sku.storage} ${skuMatch.sku.storageType} storage capacity.`,
      technicalFit: `Processor: ${skuMatch.processorScore}% match, Memory: ${skuMatch.ramScore}% match, Storage: ${skuMatch.storageScore}% match`,
      pricingDetails: {
        unitPrice: skuMatch.sku.price,
        quantity: pricingData.skuPricing.find(p => p.sku.id === skuMatch.sku.id)?.quantity || 1,
        totalCost: (pricingData.skuPricing.find(p => p.sku.id === skuMatch.sku.id)?.subtotal || skuMatch.sku.price),
        supportLevel: "Premium Support"
      }
    }))

    // Generate testing criteria
    const testingCriteria: TestingCriteria = {
      factoryAcceptance: [
        "30-day comprehensive factory acceptance testing",
        "Performance benchmarking against RFP specifications",
        "Quality assurance and burn-in testing",
        "Documentation and certification review"
      ],
      performanceValidation: [
        "CPU performance validation under peak loads",
        "Memory throughput and latency testing",
        "Storage I/O performance verification",
        "Network connectivity and bandwidth testing"
      ],
      securityCompliance: [
        "Security configuration baseline validation",
        "Vulnerability assessment and remediation",
        "Compliance verification (SOC 2, ISO 27001)",
        "Penetration testing and security audit"
      ],
      deploymentSteps: [
        "Site survey and infrastructure assessment",
        "Equipment delivery and staging",
        "Professional installation and configuration",
        "Data migration and system integration",
        "User training and knowledge transfer"
      ],
      acceptanceCriteria: [
        "All performance metrics meet or exceed RFP requirements",
        "Security compliance verified and documented",
        "24/7 support infrastructure operational",
        "User acceptance testing completed successfully",
        "Documentation and training materials delivered"
      ]
    }

    // Generate agent orchestration summary
    const agentOrchestration: AgentOrchestrationSummary = {
      salesAgent: {
        rfpsDiscovered: rfps.length,
        sourceUrls: rfps.map(rfp => rfp.sourceUrl).filter(Boolean) as string[],
        completedAt: new Date().toISOString()
      },
      technicalAgent: {
        skusAnalyzed: selectedSkus.length,
        bestMatch: Math.max(...selectedSkus.map(sku => sku.matchPercentage)),
        averageMatch: Math.round(selectedSkus.reduce((sum, sku) => sum + sku.matchPercentage, 0) / selectedSkus.length),
        completedAt: new Date().toISOString()
      },
      pricingAgent: {
        totalValue: pricingData.finalPrice,
        margin: pricingData.margin,
        discountsApplied: ["Volume Discount", "Enterprise Pricing"],
        completedAt: new Date().toISOString()
      }
    }

    return {
      rfpDetails: primaryRfp,
      selectedSkus,
      pricingData,
      executiveSummary,
      recommendedSolutions,
      testingCriteria,
      generatedAt: new Date().toISOString(),
      agentOrchestration
    }
  }, [rfps, sentRfps, selectedSkus, pricingData])

  const value: RFPContextType = {
    rfps,
    addRfp,
    updateRfpStatus,
    updateRfpTechnicalSpecs,
    getRfpsByStatus,
    sentRfps,
    clearRfps,
    selectedSkus,
    setSelectedSkus,
    currentRfpSpecs,
    setCurrentRfpSpecs,
    pricingData,
    setPricingData,
    consolidatedResponse,
    setConsolidatedResponse,
    generateConsolidatedResponse
  }

  return (
    <RFPContext.Provider value={value}>
      {children}
    </RFPContext.Provider>
  )
}