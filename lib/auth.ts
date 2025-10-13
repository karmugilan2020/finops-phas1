/**
 * Authentication Utilities
 * Helper functions for extracting tenant and user context from requests
 */

import { NextRequest } from 'next/server';
import { db } from './db';
import { verifyToken, extractToken } from './jwt';

export interface AuthContext {
  userId: string;
  tenantId: string;
  email: string;
  role: string;
}

/**
 * Get authentication context from JWT token
 */
export async function getAuthContext(request: NextRequest): Promise<AuthContext | null> {
  try {
    // Extract token from cookie or Authorization header
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('auth-token')?.value;
    const token = extractToken(authHeader, cookieToken);

    if (token) {
      // Verify and decode JWT token
      const payload = verifyToken(token);
      if (payload) {
        return {
          userId: payload.userId,
          tenantId: payload.tenantId,
          email: payload.email,
          role: payload.role,
        };
      }
    }

    // Fallback for development: use headers or defaults
    if (process.env.NODE_ENV === 'development') {
      // Check for user ID in header
      const userIdHeader = request.headers.get('x-user-id');
      const tenantIdHeader = request.headers.get('x-tenant-id');

      if (userIdHeader && tenantIdHeader) {
        const user = await db.user.findUnique({
          where: { id: userIdHeader },
          select: { email: true, role: true, tenantId: true },
        });

        if (user) {
          return {
            userId: userIdHeader,
            tenantId: user.tenantId,
            email: user.email,
            role: user.role,
          };
        }
      }

      // Ultimate fallback: default to admin@acme.com
      const defaultUser = await db.user.findUnique({
        where: { email: 'admin@acme.com' },
        select: { id: true, email: true, role: true, tenantId: true },
      });

      if (defaultUser) {
        return {
          userId: defaultUser.id,
          tenantId: defaultUser.tenantId,
          email: defaultUser.email,
          role: defaultUser.role,
        };
      }
    }

    return null;
  } catch (error) {
    console.error('Error getting auth context:', error);
    return null;
  }
}

/**
 * Get tenant ID from request (uses JWT or falls back to development defaults)
 */
export async function getTenantIdFromRequest(request: NextRequest): Promise<string | null> {
  const context = await getAuthContext(request);
  return context?.tenantId || null;
}

/**
 * Get user ID from request (uses JWT or falls back to development defaults)
 */
export async function getUserIdFromRequest(request: NextRequest): Promise<string | null> {
  const context = await getAuthContext(request);
  return context?.userId || null;
}

/**
 * Require authentication
 * Returns auth context or throws error
 */
export async function requireAuth(request: NextRequest): Promise<AuthContext> {
  const context = await getAuthContext(request);

  if (!context) {
    throw new Error('Unauthorized: Missing or invalid authentication');
  }

  return context;
}
