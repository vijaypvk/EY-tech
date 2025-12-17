"use client"

import { useState, useEffect, useCallback } from "react"
import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { Download, Eye, FileText, CheckCircle, Loader2, Settings, TrendingUp, Users, Zap, Clock } from "lucide-react"
import { useRFP, type ConsolidatedResponse } from "@/contexts/rfp-context"

export default function MasterAgentPage() {
  const { 
    sentRfps, 
    selectedSkus, 
    pricingData, 
    consolidatedResponse,
    setConsolidatedResponse,
    generateConsolidatedResponse 
  } = useRFP()
  
  const [isGenerating, setIsGenerating] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [showFullSummary, setShowFullSummary] = useState(false)
  const [response, setResponse] = useState<ConsolidatedResponse | null>(null)

  // Generate consolidated response when data is available
  useEffect(() => {
    if (sentRfps.length > 0 && selectedSkus.length > 0 && pricingData && !consolidatedResponse) {
      const generated = generateConsolidatedResponse()
      if (generated) {
        setConsolidatedResponse(generated)
        setResponse(generated)
      }
    } else if (consolidatedResponse) {
      setResponse(consolidatedResponse)
    }
  }, [sentRfps, selectedSkus, pricingData, consolidatedResponse, generateConsolidatedResponse, setConsolidatedResponse])

  // Manually generate response
  const handleGenerateResponse = useCallback(async () => {
    setIsGenerating(true)
    await new Promise(resolve => setTimeout(resolve, 3000)) // Simulate AI processing
    
    const generated = generateConsolidatedResponse()
    if (generated) {
      setConsolidatedResponse(generated)
      setResponse(generated)
    }
    setIsGenerating(false)
  }, [generateConsolidatedResponse, setConsolidatedResponse])

  // Download RFP response
  const handleDownloadResponse = useCallback(async () => {
    setIsDownloading(true)
    await new Promise(resolve => setTimeout(resolve, 2500)) // Simulate PDF generation
    
    // Here you would typically generate and download a PDF
    console.log('Generated RFP Response PDF:', response)
    setIsDownloading(false)
  }, [response])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(1)}%`
  }

  const getDataAvailability = () => {
    return {
      rfpData: sentRfps.length > 0,
      technicalData: selectedSkus.length > 0,
      pricingData: pricingData !== null,
      hasAllData: sentRfps.length > 0 && selectedSkus.length > 0 && pricingData !== null
    }
  }

  const dataStatus = getDataAvailability()

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Master Agent - Final RFP Response</h1>
            <p className="text-muted-foreground">AI-orchestrated consolidated response summary</p>
          </div>
          <div className="flex items-center gap-2 mt-4 md:mt-0">
            {response && (
              <span className="text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                <CheckCircle className="w-4 h-4" />
                Response Generated
              </span>
            )}
          </div>
        </div>

        {/* Data Availability Status */}
        <div className="bg-card border border-border rounded-lg p-6 glass mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-4">Agent Data Status</h2>
          <div className="grid md:grid-cols-3 gap-4">
            <div className={`p-4 rounded-lg border-2 ${dataStatus.rfpData ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950' : 'border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950'}`}>
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-5 h-5" />
                <span className="font-semibold">Sales Agent</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {dataStatus.rfpData ? `${sentRfps.length} RFP${sentRfps.length > 1 ? 's' : ''} available` : 'No RFP data'}
              </p>
            </div>
            <div className={`p-4 rounded-lg border-2 ${dataStatus.technicalData ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950' : 'border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950'}`}>
              <div className="flex items-center gap-2 mb-2">
                <Settings className="w-5 h-5" />
                <span className="font-semibold">Technical Agent</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {dataStatus.technicalData ? `${selectedSkus.length} SKU${selectedSkus.length > 1 ? 's' : ''} matched` : 'No SKU data'}
              </p>
            </div>
            <div className={`p-4 rounded-lg border-2 ${dataStatus.pricingData ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950' : 'border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950'}`}>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-5 h-5" />
                <span className="font-semibold">Pricing Agent</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {dataStatus.pricingData ? `${formatCurrency(pricingData.finalPrice)} calculated` : 'No pricing data'}
              </p>
            </div>
          </div>
        </div>

        {!dataStatus.hasAllData ? (
          <div className="bg-card border border-border rounded-lg p-8 glass text-center">
            <Zap className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-semibold text-foreground mb-2">Waiting for Agent Data</h3>
            <p className="text-muted-foreground mb-4">
              Complete the workflow through Sales → Technical → Pricing agents to generate the consolidated response
            </p>
            <Button 
              onClick={handleGenerateResponse}
              disabled={isGenerating || !dataStatus.hasAllData}
              className="bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating Response...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 mr-2" />
                  Generate Response
                </>
              )}
            </Button>
          </div>
        ) : response ? (
          <>
            {/* Executive Summary */}
            <div className="bg-card border border-border rounded-lg p-6 glass mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-foreground">Executive Summary</h2>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  Generated {new Date(response.generatedAt).toLocaleString()}
                </div>
              </div>
              <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-foreground leading-relaxed">{response.executiveSummary}</p>
              </div>
            </div>

            {/* Recommended Solutions */}
            <div className="bg-card border border-border rounded-lg p-6 glass mb-8">
              <h2 className="text-xl font-semibold text-foreground mb-4">Recommended Solutions</h2>
              <div className="space-y-4">
                {response.recommendedSolutions.map((solution, idx) => (
                  <div key={solution.sku.id} className="border border-border rounded-lg p-6 hover:border-primary/50 transition-all duration-300">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-foreground text-lg">{solution.sku.brand}</h3>
                          {idx === 0 && (
                            <span className="px-2 py-1 bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300 text-xs font-semibold rounded">
                              PRIMARY RECOMMENDATION
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">SKU: {solution.sku.id}</p>
                        <p className="text-sm text-foreground mb-3">{solution.justification}</p>
                        <div className="text-xs text-muted-foreground">
                          <p>{solution.technicalFit}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-green-600 dark:text-green-400 mb-1">
                          {solution.matchPercentage}%
                        </div>
                        <p className="text-xs text-muted-foreground mb-3">Technical Match</p>
                        <div className="space-y-1 text-sm">
                          <p className="text-muted-foreground">Qty: <span className="text-foreground font-semibold">{solution.pricingDetails.quantity}</span></p>
                          <p className="text-muted-foreground">Unit: <span className="text-foreground font-semibold">{formatCurrency(solution.pricingDetails.unitPrice)}</span></p>
                          <p className="text-accent font-bold">{formatCurrency(solution.pricingDetails.totalCost)}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pricing Summary */}
            <div className="grid lg:grid-cols-2 gap-8 mb-8">
              <div className="bg-card border border-border rounded-lg p-6 glass">
                <h2 className="text-xl font-semibold text-foreground mb-4">Pricing Summary</h2>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Hardware Cost:</span>
                    <span className="font-semibold text-foreground">{formatCurrency(response.pricingData.totalUnitCost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Testing & Validation:</span>
                    <span className="font-semibold text-foreground">{formatCurrency(response.pricingData.totalTestCost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Services & Deployment:</span>
                    <span className="font-semibold text-foreground">{formatCurrency(response.pricingData.totalServiceCost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Support (Year 1):</span>
                    <span className="font-semibold text-foreground">{formatCurrency(response.pricingData.totalSupportCost)}</span>
                  </div>
                  <div className="border-t border-border pt-3 flex justify-between">
                    <span className="text-lg font-semibold text-foreground">Total Investment:</span>
                    <span className="text-2xl font-bold text-primary">{formatCurrency(response.pricingData.finalPrice)}</span>
                  </div>
                  <div className="text-center">
                    <span className="text-sm text-green-600 dark:text-green-400">
                      Margin: {formatPercentage(response.pricingData.margin)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-card border border-border rounded-lg p-6 glass">
                <h3 className="text-lg font-semibold text-foreground mb-4">Agent Orchestration Summary</h3>
                <div className="space-y-4">
                  <div className="border border-border rounded-lg p-3 bg-muted/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="w-4 h-4 text-blue-600" />
                      <span className="font-medium text-foreground">Sales Agent</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Discovered {response.agentOrchestration.salesAgent.rfpsDiscovered} RFPs from {response.agentOrchestration.salesAgent.sourceUrls.length} sources
                    </p>
                  </div>
                  <div className="border border-border rounded-lg p-3 bg-muted/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Settings className="w-4 h-4 text-green-600" />
                      <span className="font-medium text-foreground">Technical Agent</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Analyzed {response.agentOrchestration.technicalAgent.skusAnalyzed} SKUs, best match: {response.agentOrchestration.technicalAgent.bestMatch}%
                    </p>
                  </div>
                  <div className="border border-border rounded-lg p-3 bg-muted/20">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-4 h-4 text-purple-600" />
                      <span className="font-medium text-foreground">Pricing Agent</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Calculated {formatCurrency(response.agentOrchestration.pricingAgent.totalValue)} with {formatPercentage(response.agentOrchestration.pricingAgent.margin)} margin
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Testing & Acceptance */}
            <div className="bg-card border border-border rounded-lg p-6 glass mb-8">
              <h2 className="text-xl font-semibold text-foreground mb-4">Testing & Acceptance Criteria</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    Factory Acceptance
                  </h3>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    {response.testingCriteria.factoryAcceptance.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-green-600 mt-1">•</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-blue-600" />
                    Performance Validation
                  </h3>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    {response.testingCriteria.performanceValidation.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-blue-600 mt-1">•</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-purple-600" />
                    Security Compliance
                  </h3>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    {response.testingCriteria.securityCompliance.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-purple-600 mt-1">•</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col md:flex-row gap-4">
              <Button 
                onClick={handleDownloadResponse}
                disabled={isDownloading}
                className="bg-primary hover:bg-primary/90 text-primary-foreground flex-1 md:flex-none"
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating PDF...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    Download RFP Response
                  </>
                )}
              </Button>
              <Button 
                variant="outline"
                onClick={() => setShowFullSummary(!showFullSummary)}
                className="flex-1 md:flex-none bg-transparent"
              >
                <Eye className="w-4 h-4 mr-2" />
                {showFullSummary ? 'Hide' : 'View'} Consolidated Summary
              </Button>
            </div>

            {/* Full Summary Modal/Expanded View */}
            {showFullSummary && (
              <div className="mt-8 bg-card border border-border rounded-lg p-6 glass">
                <h3 className="text-lg font-semibold text-foreground mb-4">Complete RFP Response Data</h3>
                <div className="bg-muted/30 rounded-lg p-4 overflow-auto">
                  <pre className="text-xs text-foreground whitespace-pre-wrap">
                    {JSON.stringify(response, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </>
        ) : null}
      </main>
    </div>
  )
}
