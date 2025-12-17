"use client"

import { useState, useCallback, useEffect, useMemo } from "react"
import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"
import { Download, Calculator, FileText, Loader2, Send, DollarSign, TrendingUp } from "lucide-react"
import { useRFP, type PricingData, type SkuPricingItem } from "@/contexts/rfp-context"

interface PricingTables {
  testCosts: Record<string, { baseTestCost: number; extendedTestCost: number }>
  serviceCosts: Record<string, { installationCost: number; configurationCost: number; migrationCost: number }>
  supportCosts: {
    year1: Record<string, { basicSupport: number; premiumSupport: number; enterpriseSupport: number }>
  }
  margins: {
    hardware: number
    services: number
    support: number
  }
  discounts: {
    volume: Record<string, number>
    enterprise: number
    government: number
  }
}

export default function PricingAgentPage() {
  const { 
    selectedSkus, 
    pricingData, 
    setPricingData,
    sentRfps 
  } = useRFP()
  
  const [pricingTables, setPricingTables] = useState<PricingTables | null>(null)
  const [isCalculating, setIsCalculating] = useState(false)
  const [isGeneratingReport, setIsGeneratingReport] = useState(false)
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [supportLevel, setSupportLevel] = useState<'basicSupport' | 'premiumSupport' | 'enterpriseSupport'>('premiumSupport')
  const [discountType, setDiscountType] = useState<'none' | 'enterprise' | 'government'>('none')

  // Load pricing tables
  useEffect(() => {
    const loadPricingTables = async () => {
      try {
        const response = await fetch('/data/pricing-tables.json')
        const data = await response.json()
        setPricingTables(data)
      } catch (error) {
        // Fallback to inline pricing data
        const fallbackTables: PricingTables = {
          testCosts: {
            "DL380G11-001": { baseTestCost: 15000, extendedTestCost: 8000 },
            "R750XA-001": { baseTestCost: 18000, extendedTestCost: 10000 },
            "DL380G11-002": { baseTestCost: 12000, extendedTestCost: 6000 }
          },
          serviceCosts: {
            "DL380G11-001": { installationCost: 12000, configurationCost: 8000, migrationCost: 15000 },
            "R750XA-001": { installationCost: 15000, configurationCost: 10000, migrationCost: 18000 },
            "DL380G11-002": { installationCost: 10000, configurationCost: 6000, migrationCost: 12000 }
          },
          supportCosts: {
            year1: {
              "DL380G11-001": { basicSupport: 18500, premiumSupport: 27750, enterpriseSupport: 37000 },
              "R750XA-001": { basicSupport: 24500, premiumSupport: 36750, enterpriseSupport: 49000 },
              "DL380G11-002": { basicSupport: 14500, premiumSupport: 21750, enterpriseSupport: 29000 }
            }
          },
          margins: { hardware: 0.25, services: 0.35, support: 0.40 },
          discounts: { 
            volume: { "5-10": 0.05, "11-20": 0.08, "21-50": 0.12, "51+": 0.15 },
            enterprise: 0.10, 
            government: 0.15 
          }
        }
        setPricingTables(fallbackTables)
      }
    }
    loadPricingTables()
  }, [])

  // Initialize quantities when SKUs are loaded
  useEffect(() => {
    if (selectedSkus.length > 0) {
      const initialQuantities: Record<string, number> = {}
      selectedSkus.forEach(skuMatch => {
        initialQuantities[skuMatch.sku.id] = 1
      })
      setQuantities(initialQuantities)
    }
  }, [selectedSkus])

  // Calculate volume discount
  const getVolumeDiscount = useCallback((totalQuantity: number): number => {
    if (!pricingTables) return 0
    
    if (totalQuantity >= 51) return pricingTables.discounts.volume["51+"]
    if (totalQuantity >= 21) return pricingTables.discounts.volume["21-50"]
    if (totalQuantity >= 11) return pricingTables.discounts.volume["11-20"]
    if (totalQuantity >= 5) return pricingTables.discounts.volume["5-10"]
    return 0
  }, [pricingTables])

  // Calculate pricing data
  const calculatedPricing = useMemo((): PricingData | null => {
    if (!pricingTables || selectedSkus.length === 0) return null

    const skuPricing: SkuPricingItem[] = selectedSkus.map(skuMatch => {
      const quantity = quantities[skuMatch.sku.id] || 1
      const sku = skuMatch.sku
      
      // Unit price from SKU
      const unitPrice = sku.price
      
      // Test costs
      const testCostData = pricingTables.testCosts[sku.id] || { baseTestCost: 10000, extendedTestCost: 5000 }
      const testCost = testCostData.baseTestCost + testCostData.extendedTestCost
      
      // Service costs
      const serviceCostData = pricingTables.serviceCosts[sku.id] || { installationCost: 8000, configurationCost: 5000, migrationCost: 10000 }
      const serviceCost = serviceCostData.installationCost + serviceCostData.configurationCost + serviceCostData.migrationCost
      
      // Support costs
      const supportCostData = pricingTables.supportCosts.year1[sku.id] || { basicSupport: 10000, premiumSupport: 15000, enterpriseSupport: 20000 }
      const supportCost = supportCostData[supportLevel]
      
      const subtotal = (unitPrice * quantity) + testCost + serviceCost + (supportCost * quantity)
      
      return {
        sku,
        quantity,
        unitPrice,
        testCost,
        serviceCost,
        supportCost,
        subtotal
      }
    })

    // Calculate totals
    const totalUnitCost = skuPricing.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0)
    const totalTestCost = skuPricing.reduce((sum, item) => sum + item.testCost, 0)
    const totalServiceCost = skuPricing.reduce((sum, item) => sum + item.serviceCost, 0)
    const totalSupportCost = skuPricing.reduce((sum, item) => sum + (item.supportCost * item.quantity), 0)
    
    const subtotalBeforeMargins = totalUnitCost + totalTestCost + totalServiceCost + totalSupportCost
    
    // Apply margins
    const hardwareWithMargin = totalUnitCost * (1 + pricingTables.margins.hardware)
    const servicesWithMargin = (totalTestCost + totalServiceCost) * (1 + pricingTables.margins.services)
    const supportWithMargin = totalSupportCost * (1 + pricingTables.margins.support)
    
    const totalWithMargins = hardwareWithMargin + servicesWithMargin + supportWithMargin
    
    // Apply discounts
    const totalQuantity = Object.values(quantities).reduce((sum, qty) => sum + qty, 0)
    const volumeDiscount = getVolumeDiscount(totalQuantity)
    const additionalDiscount = discountType !== 'none' ? pricingTables.discounts[discountType] : 0
    const totalDiscount = volumeDiscount + additionalDiscount
    
    const finalPrice = totalWithMargins * (1 - totalDiscount)
    const margin = (finalPrice - subtotalBeforeMargins) / finalPrice
    
    return {
      skuPricing,
      totalUnitCost,
      totalTestCost,
      totalServiceCost,
      totalSupportCost,
      grandTotal: subtotalBeforeMargins,
      margin,
      finalPrice,
      generatedAt: new Date().toISOString()
    }
  }, [pricingTables, selectedSkus, quantities, supportLevel, discountType, getVolumeDiscount])

  // Update quantity for a SKU
  const updateQuantity = useCallback((skuId: string, quantity: number) => {
    setQuantities(prev => ({ ...prev, [skuId]: Math.max(1, quantity) }))
  }, [])

  // Calculate pricing
  const calculatePricing = useCallback(async () => {
    if (!calculatedPricing) return
    
    setIsCalculating(true)
    await new Promise(resolve => setTimeout(resolve, 2000)) // Simulate calculation time
    setPricingData(calculatedPricing)
    setIsCalculating(false)
  }, [calculatedPricing, setPricingData])

  // Generate pricing report
  const generatePricingReport = useCallback(async () => {
    setIsGeneratingReport(true)
    await new Promise(resolve => setTimeout(resolve, 3000)) // Simulate report generation
    
    // Here you would typically generate and download a PDF report
    console.log('Generated Pricing Report:', pricingData)
    setIsGeneratingReport(false)
  }, [pricingData])

  // Prepare chart data
  const chartData = useMemo(() => {
    if (!calculatedPricing) return []
    
    return [
      { component: 'Hardware', cost: calculatedPricing.totalUnitCost, color: '#8884d8' },
      { component: 'Testing', cost: calculatedPricing.totalTestCost, color: '#82ca9d' },
      { component: 'Services', cost: calculatedPricing.totalServiceCost, color: '#ffc658' },
      { component: 'Support', cost: calculatedPricing.totalSupportCost, color: '#ff7c7c' }
    ]
  }, [calculatedPricing])

  const pieChartData = useMemo(() => {
    if (!calculatedPricing) return []
    
    return chartData.map(item => ({
      name: item.component,
      value: item.cost,
      fill: item.color
    }))
  }, [chartData, calculatedPricing])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0
    }).format(amount)
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Pricing Agent - Cost Analysis</h1>
            <p className="text-muted-foreground">Comprehensive pricing breakdown and cost optimization</p>
          </div>
          <div className="flex items-center gap-2 mt-4 md:mt-0">
            {selectedSkus.length > 0 && (
              <span className="text-sm text-muted-foreground">
                {selectedSkus.length} SKU{selectedSkus.length > 1 ? 's' : ''} from Technical Agent
              </span>
            )}
          </div>
        </div>

        {selectedSkus.length === 0 ? (
          <div className="bg-card border border-border rounded-lg p-8 glass text-center">
            <Calculator className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No SKUs Selected</h3>
            <p className="text-muted-foreground">Please select SKUs from the Technical Agent to begin pricing analysis</p>
          </div>
        ) : (
          <>
            {/* Configuration Panel */}
            <div className="bg-card border border-border rounded-lg p-6 glass mb-8">
              <h2 className="text-lg font-semibold text-foreground mb-4">Pricing Configuration</h2>
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Support Level</label>
                  <select 
                    value={supportLevel}
                    onChange={(e) => setSupportLevel(e.target.value as any)}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="basicSupport">Basic Support</option>
                    <option value="premiumSupport">Premium Support</option>
                    <option value="enterpriseSupport">Enterprise Support</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Discount Type</label>
                  <select 
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as any)}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="none">No Discount</option>
                    <option value="enterprise">Enterprise (10%)</option>
                    <option value="government">Government (15%)</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <Button 
                    onClick={calculatePricing}
                    disabled={isCalculating || !pricingTables}
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50"
                  >
                    {isCalculating ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Calculating...
                      </>
                    ) : (
                      <>
                        <Calculator className="w-4 h-4 mr-2" />
                        Calculate Pricing
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            {/* Selected SKUs Configuration */}
            <div className="bg-card border border-border rounded-lg p-6 glass mb-8">
              <h2 className="text-lg font-semibold text-foreground mb-4">Selected SKUs</h2>
              <div className="space-y-4">
                {selectedSkus.map((skuMatch) => (
                  <div key={skuMatch.sku.id} className="border border-border rounded-lg p-4 bg-muted/30">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground mb-1">{skuMatch.sku.brand}</h3>
                        <p className="text-sm text-muted-foreground mb-2">SKU: {skuMatch.sku.id}</p>
                        <p className="text-sm text-muted-foreground">Match: <span className="text-accent font-semibold">{skuMatch.matchPercentage}%</span></p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">Unit Price</label>
                          <p className="font-semibold text-foreground">{formatCurrency(skuMatch.sku.price)}</p>
                        </div>
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">Quantity</label>
                          <input
                            type="number"
                            min="1"
                            value={quantities[skuMatch.sku.id] || 1}
                            onChange={(e) => updateQuantity(skuMatch.sku.id, parseInt(e.target.value))}
                            className="w-20 px-2 py-1 border border-border rounded text-center bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">Subtotal</label>
                          <p className="font-bold text-accent">
                            {formatCurrency(skuMatch.sku.price * (quantities[skuMatch.sku.id] || 1))}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {calculatedPricing && (
              <>
                {/* Pricing Charts */}
                <div className="grid lg:grid-cols-2 gap-8 mb-8">
                  <div className="bg-card border border-border rounded-lg p-6 glass">
                    <h2 className="text-lg font-semibold text-foreground mb-4">Cost Distribution</h2>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis 
                          dataKey="component" 
                          tick={{ fill: 'var(--foreground)', fontSize: 12 }}
                        />
                        <YAxis 
                          tick={{ fill: 'var(--foreground)', fontSize: 12 }}
                          tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            border: `1px solid var(--border)`,
                            borderRadius: "8px",
                            color: "var(--foreground)"
                          }}
                          formatter={(value: number) => [formatCurrency(value), "Cost"]}
                        />
                        <Bar 
                          dataKey="cost" 
                          fill="var(--primary)"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="bg-card border border-border rounded-lg p-6 glass">
                    <h2 className="text-lg font-semibold text-foreground mb-4">Cost Breakdown</h2>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={pieChartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {pieChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value: number) => [formatCurrency(value), "Cost"]}
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            border: `1px solid var(--border)`,
                            borderRadius: "8px",
                            color: "var(--foreground)"
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="mt-4 space-y-2">
                      {pieChartData.map((entry, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: entry.fill }}
                            />
                            <span className="text-sm text-foreground">{entry.name}</span>
                          </div>
                          <span className="text-sm font-semibold text-foreground">
                            {formatCurrency(entry.value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Summary and Actions */}
                <div className="grid md:grid-cols-2 gap-6 mb-8">
                  <div className="bg-card border border-border rounded-lg p-6 glass">
                    <h3 className="text-lg font-semibold text-foreground mb-4">Pricing Summary</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Subtotal:</span>
                        <span className="font-semibold text-foreground">{formatCurrency(calculatedPricing.grandTotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Margin:</span>
                        <span className="font-semibold text-green-600">{(calculatedPricing.margin * 100).toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between border-t border-border pt-3">
                        <span className="text-lg font-semibold text-foreground">Final Price:</span>
                        <span className="text-2xl font-bold text-primary">{formatCurrency(calculatedPricing.finalPrice)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-card border border-border rounded-lg p-6 glass">
                    <h3 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h3>
                    <div className="space-y-3">
                      <Button 
                        onClick={generatePricingReport}
                        disabled={isGeneratingReport}
                        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        {isGeneratingReport ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Generating Report...
                          </>
                        ) : (
                          <>
                            <Download className="w-4 h-4 mr-2" />
                            Generate Pricing Report
                          </>
                        )}
                      </Button>
                      <Button 
                        variant="outline"
                        className="w-full border-accent text-accent hover:bg-accent/10"
                      >
                        <Send className="w-4 h-4 mr-2" />
                        Send to Master Agent
                      </Button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}
