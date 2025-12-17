"use client"

import { useState, useCallback, useEffect } from "react"
import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { Upload, CheckCircle, FileText, Loader2, Send, Star } from "lucide-react"
import { useRFP, type TechnicalSpecs, type OEMSku, type SkuMatch } from "@/contexts/rfp-context"

// Mock technical specifications that would be extracted from PDF
const mockRfpSpecs: TechnicalSpecs[] = [
  {
    processor: "Intel Xeon Platinum 8480+",
    ram: "512GB minimum",
    storage: "200TB NVMe SSD",
    additionalRequirements: "Enterprise-grade redundancy, 99.9% uptime"
  },
  {
    processor: "Intel Xeon Gold 6448Y",
    ram: "384GB minimum", 
    storage: "150TB SSD",
    additionalRequirements: "High-performance computing, GPU acceleration ready"
  },
  {
    processor: "Intel Xeon Silver 4314",
    ram: "256GB minimum",
    storage: "100TB SSD",
    additionalRequirements: "Standard enterprise deployment"
  }
]

export default function TechnicalAgentPage() {
  const { 
    sentRfps, 
    selectedSkus, 
    setSelectedSkus, 
    currentRfpSpecs, 
    setCurrentRfpSpecs,
    updateRfpTechnicalSpecs 
  } = useRFP()
  
  const [isUploading, setIsUploading] = useState(false)
  const [isParsing, setParsing] = useState(false)
  const [isMatching, setIsMatching] = useState(false)
  const [rfpSpecs, setRfpSpecs] = useState<TechnicalSpecs | null>(null)
  const [skuMatches, setSkuMatches] = useState<SkuMatch[]>([])
  const [oemSkus, setOemSkus] = useState<OEMSku[]>([])

  // Load OEM SKU data
  useEffect(() => {
    const loadSkuData = async () => {
      try {
        const response = await fetch('/data/oem-skus.json')
        const data = await response.json()
        setOemSkus(data.skus)
      } catch (error) {
        // Fallback to inline data if file loading fails
        const fallbackSkus: OEMSku[] = [
          {
            id: "DL380G11-001",
            brand: "HPE ProLiant DL380 Gen11",
            category: "Server",
            processor: "Intel Xeon Platinum 8480+",
            processorCores: 56,
            processorSpeed: "2.0GHz",
            ram: "512GB",
            ramType: "DDR5",
            storage: "200TB SSD",
            storageType: "NVMe SSD",
            price: 185000,
            availability: "In Stock"
          },
          {
            id: "R750XA-001",
            brand: "Dell PowerEdge R750xa",
            category: "Server",
            processor: "Intel Xeon Platinum 8380",
            processorCores: 40,
            processorSpeed: "2.3GHz",
            ram: "1024GB",
            ramType: "DDR4",
            storage: "300TB SSD",
            storageType: "NVMe SSD",
            price: 245000,
            availability: "In Stock"
          },
          {
            id: "DL380G11-002",
            brand: "HPE ProLiant DL380 Gen11",
            category: "Server",
            processor: "Intel Xeon Gold 6448Y",
            processorCores: 32,
            processorSpeed: "2.1GHz",
            ram: "384GB",
            ramType: "DDR5",
            storage: "150TB SSD",
            storageType: "NVMe SSD",
            price: 145000,
            availability: "In Stock"
          }
        ]
        setOemSkus(fallbackSkus)
      }
    }
    loadSkuData()
  }, [])

  // Scoring functions
  const scoreProcessor = useCallback((rfpProcessor: string, skuProcessor: string): number => {
    const rfpLower = rfpProcessor.toLowerCase()
    const skuLower = skuProcessor.toLowerCase()
    
    // Exact match
    if (rfpLower === skuLower) return 100
    
    // Extract processor family and model for comparison
    const extractProcessorInfo = (proc: string) => {
      const matches = proc.match(/(xeon|core)\s*(platinum|gold|silver)?\s*(\d+)/i)
      if (!matches) return null
      return {
        family: matches[1].toLowerCase(),
        tier: matches[2]?.toLowerCase() || '',
        model: parseInt(matches[3])
      }
    }
    
    const rfpInfo = extractProcessorInfo(rfpProcessor)
    const skuInfo = extractProcessorInfo(skuProcessor)
    
    if (!rfpInfo || !skuInfo) {
      // Fallback to string similarity
      if (skuLower.includes(rfpLower.split(' ')[0])) return 70
      return 30
    }
    
    // Same family bonus
    if (rfpInfo.family === skuInfo.family) {
      // Tier comparison (Platinum > Gold > Silver)
      const tierScore = { 'platinum': 3, 'gold': 2, 'silver': 1 }
      const rfpTier = tierScore[rfpInfo.tier as keyof typeof tierScore] || 0
      const skuTier = tierScore[skuInfo.tier as keyof typeof tierScore] || 0
      
      if (skuTier >= rfpTier) {
        // Model number comparison
        if (skuInfo.model >= rfpInfo.model) return 95
        return 80
      }
      return 70
    }
    
    return 50
  }, [])

  const scoreRam = useCallback((rfpRam: string, skuRam: string): number => {
    const extractGb = (ram: string): number => {
      const match = ram.match(/(\d+)\s*GB/i)
      return match ? parseInt(match[1]) : 0
    }
    
    const rfpGb = extractGb(rfpRam)
    const skuGb = extractGb(skuRam)
    
    if (rfpGb === 0 || skuGb === 0) return 50
    
    if (skuGb >= rfpGb) {
      // Perfect match or higher
      if (skuGb === rfpGb) return 100
      if (skuGb <= rfpGb * 1.5) return 95 // Within 50% over requirement
      return 90 // Significantly higher (good for future-proofing)
    } else {
      // Below requirement
      const ratio = skuGb / rfpGb
      if (ratio >= 0.9) return 80 // 90% or more
      if (ratio >= 0.8) return 60 // 80% or more
      if (ratio >= 0.7) return 40 // 70% or more
      return 20 // Below 70%
    }
  }, [])

  const scoreStorage = useCallback((rfpStorage: string, skuStorage: string): number => {
    const extractTb = (storage: string): number => {
      const match = storage.match(/(\d+)\s*TB/i)
      return match ? parseInt(match[1]) : 0
    }
    
    const rfpTb = extractTb(rfpStorage)
    const skuTb = extractTb(skuStorage)
    
    if (rfpTb === 0 || skuTb === 0) return 50
    
    // Storage type bonus
    let typeBonus = 0
    if (rfpStorage.toLowerCase().includes('nvme') && skuStorage.toLowerCase().includes('nvme')) {
      typeBonus = 10
    } else if (rfpStorage.toLowerCase().includes('ssd') && skuStorage.toLowerCase().includes('ssd')) {
      typeBonus = 5
    }
    
    if (skuTb >= rfpTb) {
      // Perfect match or higher
      if (skuTb === rfpTb) return Math.min(100, 100 + typeBonus)
      if (skuTb <= rfpTb * 1.5) return Math.min(100, 95 + typeBonus)
      return Math.min(100, 90 + typeBonus)
    } else {
      // Below requirement
      const ratio = skuTb / rfpTb
      if (ratio >= 0.9) return Math.min(100, 75 + typeBonus)
      if (ratio >= 0.8) return Math.min(100, 55 + typeBonus)
      if (ratio >= 0.7) return Math.min(100, 35 + typeBonus)
      return Math.min(100, 15 + typeBonus)
    }
  }, [])

  // Calculate match percentage for a SKU
  const calculateMatch = useCallback((specs: TechnicalSpecs, sku: OEMSku): SkuMatch => {
    const processorScore = scoreProcessor(specs.processor, sku.processor)
    const ramScore = scoreRam(specs.ram, sku.ram)
    const storageScore = scoreStorage(specs.storage, sku.storage)
    
    const matchPercentage = Math.round((processorScore + ramScore + storageScore) / 3)
    
    return {
      sku,
      matchPercentage,
      processorScore,
      ramScore,
      storageScore
    }
  }, [scoreProcessor, scoreRam, scoreStorage])

  // Simulate PDF upload and parsing
  const handlePdfUpload = useCallback(async () => {
    setIsUploading(true)
    
    // Simulate upload time
    await new Promise(resolve => setTimeout(resolve, 2000))
    setIsUploading(false)
    setParsing(true)
    
    // Simulate parsing time
    await new Promise(resolve => setTimeout(resolve, 3000))
    
    // Use random mock specs
    const randomSpecs = mockRfpSpecs[Math.floor(Math.random() * mockRfpSpecs.length)]
    setRfpSpecs(randomSpecs)
    setCurrentRfpSpecs(randomSpecs)
    setParsing(false)
    
    // Start matching
    setIsMatching(true)
    await new Promise(resolve => setTimeout(resolve, 1500))
    
    // Calculate matches
    if (oemSkus.length > 0) {
      const matches = oemSkus.map(sku => calculateMatch(randomSpecs, sku))
        .sort((a, b) => b.matchPercentage - a.matchPercentage)
        .slice(0, 5) // Top 5 matches
      
      // Mark best match as recommended
      if (matches.length > 0) {
        matches[0].isRecommended = true
      }
      
      setSkuMatches(matches)
    }
    
    setIsMatching(false)
  }, [oemSkus, calculateMatch, setCurrentRfpSpecs])

  // Send selected SKUs to pricing agent
  const sendToPricingAgent = useCallback(async (selectedMatches: SkuMatch[]) => {
    setSelectedSkus(selectedMatches)
    
    // Update the first sent RFP with technical specs if available
    if (sentRfps.length > 0 && rfpSpecs) {
      updateRfpTechnicalSpecs(sentRfps[0].id, rfpSpecs)
    }
    
    // Show success feedback (you could add a toast notification here)
    console.log('Sent to Pricing Agent:', selectedMatches)
  }, [setSelectedSkus, sentRfps, rfpSpecs, updateRfpTechnicalSpecs])

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-600 dark:text-green-400"
    if (score >= 70) return "text-yellow-600 dark:text-yellow-400"
    return "text-red-600 dark:text-red-400"
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0
    }).format(price)
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Technical Agent - SKU Matching</h1>
            <p className="text-muted-foreground">RFP technical specifications and product matching</p>
          </div>
          <div className="flex items-center gap-2 mt-4 md:mt-0">
            {sentRfps.length > 0 && (
              <span className="text-sm text-muted-foreground">
                {sentRfps.length} RFP{sentRfps.length > 1 ? 's' : ''} from Sales Agent
              </span>
            )}
          </div>
        </div>

        {/* Upload Section */}
        <div 
          onClick={!isUploading && !isParsing ? handlePdfUpload : undefined}
          className={`bg-card border-2 border-dashed border-border rounded-lg p-8 mb-8 glass text-center transition-all duration-300 ${
            !isUploading && !isParsing 
              ? 'hover:border-primary/50 cursor-pointer hover:bg-primary/5' 
              : 'opacity-75'
          }`}
        >
          {isUploading ? (
            <>
              <Loader2 className="w-12 h-12 text-primary mx-auto mb-3 animate-spin" />
              <p className="text-lg font-semibold text-foreground">Uploading RFP PDF...</p>
              <p className="text-sm text-muted-foreground mt-2">Processing file upload</p>
            </>
          ) : isParsing ? (
            <>
              <FileText className="w-12 h-12 text-primary mx-auto mb-3 animate-pulse" />
              <p className="text-lg font-semibold text-foreground">Parsing Technical Specifications...</p>
              <p className="text-sm text-muted-foreground mt-2">Extracting processor, RAM, and storage requirements</p>
            </>
          ) : rfpSpecs ? (
            <>
              <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-3" />
              <p className="text-lg font-semibold text-foreground">RFP Specifications Parsed Successfully</p>
              <p className="text-sm text-muted-foreground mt-2">Technical requirements extracted and ready for matching</p>
            </>
          ) : (
            <>
              <Upload className="w-12 h-12 text-primary mx-auto mb-3" />
              <p className="text-lg font-semibold text-foreground">Upload RFP PDF</p>
              <p className="text-sm text-muted-foreground mt-2">Click to upload and parse technical specifications</p>
            </>
          )}
        </div>

        {rfpSpecs && (
          <>
            {/* RFP Specifications */}
            <div className="bg-card border border-border rounded-lg p-6 glass mb-8">
              <h2 className="text-xl font-semibold text-foreground mb-4">Parsed RFP Technical Specifications</h2>
              <div className="grid md:grid-cols-3 gap-4 mb-4">
                <div className="bg-muted/30 rounded-lg p-4">
                  <p className="text-xs text-muted-foreground uppercase font-semibold mb-2">Processor</p>
                  <p className="text-sm font-medium text-foreground">{rfpSpecs.processor}</p>
                </div>
                <div className="bg-muted/30 rounded-lg p-4">
                  <p className="text-xs text-muted-foreground uppercase font-semibold mb-2">RAM</p>
                  <p className="text-sm font-medium text-foreground">{rfpSpecs.ram}</p>
                </div>
                <div className="bg-muted/30 rounded-lg p-4">
                  <p className="text-xs text-muted-foreground uppercase font-semibold mb-2">Storage</p>
                  <p className="text-sm font-medium text-foreground">{rfpSpecs.storage}</p>
                </div>
              </div>
              {rfpSpecs.additionalRequirements && (
                <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
                  <p className="text-xs text-blue-600 dark:text-blue-400 uppercase font-semibold mb-2">Additional Requirements</p>
                  <p className="text-sm text-blue-800 dark:text-blue-200">{rfpSpecs.additionalRequirements}</p>
                </div>
              )}
            </div>

            {/* SKU Matching Results */}
            {isMatching ? (
              <div className="bg-card border border-border rounded-lg p-8 glass text-center">
                <Loader2 className="w-12 h-12 text-primary mx-auto mb-3 animate-spin" />
                <p className="text-lg font-semibold text-foreground">Matching SKUs...</p>
                <p className="text-sm text-muted-foreground mt-2">Analyzing {oemSkus.length} available products</p>
              </div>
            ) : skuMatches.length > 0 && (
              <div className="bg-card border border-border rounded-lg p-6 glass">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-foreground">Top SKU Matches</h2>
                  <Button 
                    onClick={() => sendToPricingAgent(skuMatches.slice(0, 3))}
                    className="bg-accent hover:bg-accent/90 text-accent-foreground"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Send Top 3 to Pricing Agent
                  </Button>
                </div>
                
                <div className="space-y-4 mb-6">
                  {skuMatches.slice(0, 3).map((match, idx) => (
                    <div
                      key={match.sku.id}
                      className={`p-6 rounded-lg border transition-all duration-300 ${
                        match.isRecommended
                          ? "bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800 ring-2 ring-green-100 dark:ring-green-900"
                          : "bg-muted/30 border-border hover:border-primary/30"
                      }`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-lg font-semibold text-foreground">{match.sku.brand}</h3>
                            {match.isRecommended && (
                              <>
                                <Star className="w-5 h-5 text-yellow-500 fill-current" />
                                <span className="px-2 py-1 bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300 text-xs font-semibold rounded">
                                  BEST FIT
                                </span>
                              </>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">SKU: {match.sku.id}</p>
                          <div className="flex items-center gap-4 text-sm">
                            <span className="text-muted-foreground">Price: <span className="font-semibold text-foreground">{formatPrice(match.sku.price)}</span></span>
                            <span className={`font-semibold ${
                              match.sku.availability === 'In Stock' 
                                ? 'text-green-600 dark:text-green-400' 
                                : match.sku.availability === 'Limited'
                                  ? 'text-yellow-600 dark:text-yellow-400'
                                  : 'text-red-600 dark:text-red-400'
                            }`}>
                              {match.sku.availability}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-2xl font-bold ${getScoreColor(match.matchPercentage)}`}>
                            {match.matchPercentage}%
                          </div>
                          <p className="text-xs text-muted-foreground">Overall Match</p>
                        </div>
                      </div>

                      {/* Detailed Specifications Comparison */}
                      <div className="border-t border-border pt-4">
                        <h4 className="text-sm font-semibold text-foreground mb-3">Specification Comparison</h4>
                        <div className="grid md:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-muted-foreground uppercase font-semibold">Processor</span>
                              <span className={`text-xs font-bold ${getScoreColor(match.processorScore)}`}>
                                {match.processorScore}%
                              </span>
                            </div>
                            <div className="text-xs space-y-1">
                              <div><span className="text-muted-foreground">Required:</span> {rfpSpecs.processor}</div>
                              <div><span className="text-muted-foreground">Available:</span> {match.sku.processor}</div>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-muted-foreground uppercase font-semibold">RAM</span>
                              <span className={`text-xs font-bold ${getScoreColor(match.ramScore)}`}>
                                {match.ramScore}%
                              </span>
                            </div>
                            <div className="text-xs space-y-1">
                              <div><span className="text-muted-foreground">Required:</span> {rfpSpecs.ram}</div>
                              <div><span className="text-muted-foreground">Available:</span> {match.sku.ram} {match.sku.ramType}</div>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-muted-foreground uppercase font-semibold">Storage</span>
                              <span className={`text-xs font-bold ${getScoreColor(match.storageScore)}`}>
                                {match.storageScore}%
                              </span>
                            </div>
                            <div className="text-xs space-y-1">
                              <div><span className="text-muted-foreground">Required:</span> {rfpSpecs.storage}</div>
                              <div><span className="text-muted-foreground">Available:</span> {match.sku.storage} {match.sku.storageType}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* All Matches Summary */}
                {skuMatches.length > 3 && (
                  <div className="border-t border-border pt-4">
                    <h4 className="text-sm font-semibold text-foreground mb-3">Additional Matches</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {skuMatches.slice(3).map((match) => (
                        <div key={match.sku.id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                          <div>
                            <p className="text-sm font-medium text-foreground">{match.sku.brand}</p>
                            <p className="text-xs text-muted-foreground">{match.sku.id}</p>
                          </div>
                          <div className="text-right">
                            <span className={`text-sm font-bold ${getScoreColor(match.matchPercentage)}`}>
                              {match.matchPercentage}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {!rfpSpecs && !isUploading && !isParsing && (
          <div className="bg-card border border-border rounded-lg p-8 glass text-center">
            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-semibold text-foreground mb-2">Ready for Technical Analysis</h3>
            <p className="text-muted-foreground">Upload an RFP PDF to extract technical specifications and find matching SKUs</p>
          </div>
        )}
      </main>
    </div>
  )
}
