"use client"

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Calendar as CalendarIcon, Download, RefreshCw } from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'

export type BillingPeriod = 'current_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'last_12_months' | 'year_to_date' | 'custom'
export type Currency = 'USD' | 'INR' | 'BOTH'

interface BillingPeriodFilterProps {
  onPeriodChange: (period: BillingPeriod, startDate?: Date, endDate?: Date) => void
  onCurrencyChange: (currency: Currency) => void
  onRefresh?: () => void
  onExport?: () => void
  loading?: boolean
  currentPeriod?: BillingPeriod
  currentCurrency?: Currency
}

export function BillingPeriodFilter({
  onPeriodChange,
  onCurrencyChange,
  onRefresh,
  onExport,
  loading = false,
  currentPeriod = 'current_month',
  currentCurrency = 'USD',
}: BillingPeriodFilterProps) {
  const [period, setPeriod] = useState<BillingPeriod>(currentPeriod)
  const [currency, setCurrency] = useState<Currency>(currentCurrency)
  const [customStartDate, setCustomStartDate] = useState<Date>()
  const [customEndDate, setCustomEndDate] = useState<Date>()
  const [showCustomDatePicker, setShowCustomDatePicker] = useState(false)

  const handlePeriodChange = (newPeriod: BillingPeriod) => {
    setPeriod(newPeriod)
    if (newPeriod === 'custom') {
      setShowCustomDatePicker(true)
    } else {
      setShowCustomDatePicker(false)
      onPeriodChange(newPeriod)
    }
  }

  const handleCurrencyChange = (newCurrency: Currency) => {
    setCurrency(newCurrency)
    onCurrencyChange(newCurrency)
  }

  const applyCustomDateRange = () => {
    if (customStartDate && customEndDate) {
      onPeriodChange('custom', customStartDate, customEndDate)
      setShowCustomDatePicker(false)
    }
  }

  const getPeriodLabel = () => {
    if (period === 'custom' && customStartDate && customEndDate) {
      return `${format(customStartDate, 'MMM dd, yyyy')} - ${format(customEndDate, 'MMM dd, yyyy')}`
    }

    const labels: Record<BillingPeriod, string> = {
      current_month: 'Current Month',
      last_month: 'Last Month',
      last_3_months: 'Last 3 Months',
      last_6_months: 'Last 6 Months',
      last_12_months: 'Last 12 Months',
      year_to_date: 'Year to Date',
      custom: 'Custom Range',
    }
    return labels[period]
  }

  return (
    <div className="flex flex-wrap items-center gap-3 p-4 bg-white rounded-lg border shadow-sm">
      <div className="flex items-center space-x-2">
        <CalendarIcon className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium">Billing Period:</span>
      </div>

      <Select value={period} onValueChange={(value) => handlePeriodChange(value as BillingPeriod)}>
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Select period" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="current_month">📅 Current Month</SelectItem>
          <SelectItem value="last_month">📆 Last Month</SelectItem>
          <SelectItem value="last_3_months">🗓️ Last 3 Months</SelectItem>
          <SelectItem value="last_6_months">📊 Last 6 Months</SelectItem>
          <SelectItem value="last_12_months">📈 Last 12 Months</SelectItem>
          <SelectItem value="year_to_date">🗓️ Year to Date</SelectItem>
          <SelectItem value="custom">🎯 Custom Range</SelectItem>
        </SelectContent>
      </Select>

      {showCustomDatePicker && (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'w-[280px] justify-start text-left font-normal',
                !customStartDate && !customEndDate && 'text-muted-foreground'
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {customStartDate && customEndDate
                ? `${format(customStartDate, 'PPP')} - ${format(customEndDate, 'PPP')}`
                : <span>Pick date range</span>
              }
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <div className="p-3 space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  Start Date
                </label>
                <Calendar
                  mode="single"
                  selected={customStartDate}
                  onSelect={setCustomStartDate}
                  initialFocus
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  End Date
                </label>
                <Calendar
                  mode="single"
                  selected={customEndDate}
                  onSelect={setCustomEndDate}
                  disabled={(date) =>
                    customStartDate ? date < customStartDate : false
                  }
                />
              </div>
              <Button
                onClick={applyCustomDateRange}
                disabled={!customStartDate || !customEndDate}
                className="w-full"
              >
                Apply Date Range
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      )}

      <div className="h-6 w-px bg-gray-300" />

      <div className="flex items-center space-x-2">
        <span className="text-sm font-medium">Currency:</span>
      </div>

      <Select value={currency} onValueChange={(value) => handleCurrencyChange(value as Currency)}>
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="Currency" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="USD">💵 USD</SelectItem>
          <SelectItem value="INR">₹ INR</SelectItem>
          <SelectItem value="BOTH">🌐 Both</SelectItem>
        </SelectContent>
      </Select>

      <div className="ml-auto flex items-center space-x-2">
        {onRefresh && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw className={cn('h-4 w-4 mr-2', loading && 'animate-spin')} />
            Refresh
          </Button>
        )}

        {onExport && (
          <Button
            variant="outline"
            size="sm"
            onClick={onExport}
            disabled={loading}
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        )}
      </div>

      <div className="w-full text-xs text-muted-foreground pt-2 border-t">
        <span className="font-medium">Current Selection:</span> {getPeriodLabel()} | {currency === 'BOTH' ? 'USD & INR' : currency}
      </div>
    </div>
  )
}

// Helper component for displaying costs in multiple currencies
interface CostDisplayProps {
  amountUSD: number
  currency: Currency
  exchangeRate?: number
  className?: string
  showCurrencyCode?: boolean
}

export function CostDisplay({
  amountUSD,
  currency,
  exchangeRate = 83.5, // Default INR exchange rate
  className = '',
  showCurrencyCode = true,
}: CostDisplayProps) {
  const formatCurrency = (amount: number, curr: 'USD' | 'INR') => {
    if (curr === 'USD') {
      return showCurrencyCode
        ? `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`
        : `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    } else {
      const inrAmount = amount * exchangeRate
      return showCurrencyCode
        ? `₹${inrAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} INR`
        : `₹${inrAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    }
  }

  if (currency === 'BOTH') {
    return (
      <div className={cn('space-y-1', className)}>
        <div className="font-semibold text-green-600">
          {formatCurrency(amountUSD, 'USD')}
        </div>
        <div className="text-sm text-muted-foreground">
          {formatCurrency(amountUSD, 'INR')}
        </div>
      </div>
    )
  }

  return (
    <div className={cn('font-semibold text-green-600', className)}>
      {formatCurrency(amountUSD, currency as 'USD' | 'INR')}
    </div>
  )
}
