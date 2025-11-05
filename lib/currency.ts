/**
 * Currency Exchange Service
 *
 * Provides real-time currency conversion for FinOps cost reporting
 * Supports USD to INR conversion with caching
 */

import { CacheService } from './cache'

// Default fallback rate (updated monthly)
const DEFAULT_USD_TO_INR_RATE = 83.5

// Exchange rate cache TTL (24 hours)
const EXCHANGE_RATE_CACHE_TTL = 86400

export interface ExchangeRate {
  rate: number
  base: string
  target: string
  lastUpdated: Date
  source: string
}

/**
 * Fetch live USD to INR exchange rate
 * Uses exchangerate-api.com (free tier: 1,500 requests/month)
 * Falls back to default rate if API fails
 */
export async function getExchangeRate(): Promise<ExchangeRate> {
  try {
    // Check cache first
    const cacheKey = 'exchange_rate:USD_INR'
    const cached = await CacheService.get('system', cacheKey)

    if (cached) {
      console.log('💱 Using cached exchange rate:', cached.rate)
      return cached as ExchangeRate
    }

    // Fetch from API
    console.log('💱 Fetching live exchange rate from API...')
    const response = await fetch(
      'https://api.exchangerate-api.com/v4/latest/USD',
      { next: { revalidate: 3600 } } // Revalidate every hour
    )

    if (!response.ok) {
      throw new Error(`Exchange rate API failed: ${response.status}`)
    }

    const data = await response.json()
    const rate = data.rates.INR

    if (!rate || isNaN(rate)) {
      throw new Error('Invalid exchange rate received')
    }

    const exchangeRate: ExchangeRate = {
      rate,
      base: 'USD',
      target: 'INR',
      lastUpdated: new Date(),
      source: 'exchangerate-api.com',
    }

    // Cache for 24 hours
    await CacheService.set('system', cacheKey, exchangeRate, EXCHANGE_RATE_CACHE_TTL)

    console.log(`✅ Live exchange rate fetched: 1 USD = ₹${rate.toFixed(2)} INR`)
    return exchangeRate

  } catch (error) {
    console.error('⚠️ Failed to fetch live exchange rate, using fallback:', error)

    // Return fallback rate
    return {
      rate: DEFAULT_USD_TO_INR_RATE,
      base: 'USD',
      target: 'INR',
      lastUpdated: new Date(),
      source: 'fallback',
    }
  }
}

/**
 * Convert USD to INR
 */
export async function convertUSDtoINR(amountUSD: number): Promise<number> {
  const exchangeRate = await getExchangeRate()
  return amountUSD * exchangeRate.rate
}

/**
 * Convert INR to USD
 */
export async function convertINRtoUSD(amountINR: number): Promise<number> {
  const exchangeRate = await getExchangeRate()
  return amountINR / exchangeRate.rate
}

/**
 * Format currency amount with proper symbols and locale
 */
export function formatCurrency(
  amount: number,
  currency: 'USD' | 'INR',
  options?: {
    showSymbol?: boolean
    showCode?: boolean
    decimals?: number
  }
): string {
  const {
    showSymbol = true,
    showCode = false,
    decimals = 2,
  } = options || {}

  const formatted = amount.toLocaleString(
    currency === 'USD' ? 'en-US' : 'en-IN',
    {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }
  )

  let result = ''

  if (showSymbol) {
    result = currency === 'USD' ? `$${formatted}` : `₹${formatted}`
  } else {
    result = formatted
  }

  if (showCode) {
    result = `${result} ${currency}`
  }

  return result
}

/**
 * Format amount in both currencies
 */
export async function formatBothCurrencies(
  amountUSD: number,
  options?: {
    decimals?: number
    showCode?: boolean
  }
): Promise<string> {
  const amountINR = await convertUSDtoINR(amountUSD)

  const usdFormatted = formatCurrency(amountUSD, 'USD', options)
  const inrFormatted = formatCurrency(amountINR, 'INR', options)

  return `${usdFormatted} / ${inrFormatted}`
}

/**
 * Get currency symbol
 */
export function getCurrencySymbol(currency: 'USD' | 'INR'): string {
  return currency === 'USD' ? '$' : '₹'
}

/**
 * Calculate date ranges for billing periods
 */
export function calculateBillingPeriod(
  period: 'current_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'last_12_months' | 'year_to_date'
): { startDate: string; endDate: string } {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  let startDate: Date
  let endDate: Date

  switch (period) {
    case 'current_month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
      endDate = today
      break

    case 'last_month':
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      endDate = new Date(now.getFullYear(), now.getMonth(), 0)
      break

    case 'last_3_months':
      startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1)
      endDate = today
      break

    case 'last_6_months':
      startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1)
      endDate = today
      break

    case 'last_12_months':
      startDate = new Date(now.getFullYear(), now.getMonth() - 12, 1)
      endDate = today
      break

    case 'year_to_date':
      startDate = new Date(now.getFullYear(), 0, 1)
      endDate = today
      break

    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
      endDate = today
  }

  return {
    startDate: startDate.toISOString().split('T')[0],
    endDate: endDate.toISOString().split('T')[0],
  }
}
