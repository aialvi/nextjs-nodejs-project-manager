/**
 * Service proxy utilities
 * Proxies requests to backend services with proper headers
 */

import { Request, Response } from 'express';
import http from 'http';
import https from 'https';
import { URL } from 'url';
import { env } from '../config/env';
import { AuthenticatedRequest, addAuthHeaders } from '../middleware/authProxy';

/**
 * Proxy options
 */
export interface ProxyOptions {
  /**
   * Target service URL
   */
  target: string;
  /**
   * Path prefix to strip
   */
  pathPrefix?: string;
  /**
   * Whether to add X-Forwarded-* headers
   */
  xfwd?: boolean;
  /**
   * Request timeout in ms
   */
  timeout?: number;
}

/**
 * Create a proxy handler for a service
 */
export function createProxy(options: ProxyOptions) {
  return async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { target, pathPrefix = '', timeout = 30000 } = options;

    // Build target URL
    const path = req.path.startsWith(pathPrefix)
      ? req.path.substring(pathPrefix.length)
      : req.path;
    const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
    const targetUrl = new URL(path + query, target);

    // Prepare headers
    const headers: Record<string, string> = {
      ...req.headers as Record<string, string>,
      host: targetUrl.host,
    };

    // Add auth headers if user is authenticated
    const authHeaders = addAuthHeaders(req, headers);
    Object.assign(headers, authHeaders);

    // Add X-Forwarded headers
    if (options.xfwd !== false) {
      headers['x-forwarded-for'] = req.ip || req.socket.remoteAddress || '';
      headers['x-forwarded-host'] = req.get('host') || '';
      headers['x-forwarded-proto'] = req.protocol;
    }

    // Prepare request options
    const isHttps = targetUrl.protocol === 'https:';
    const httpModule = isHttps ? https : http;

    const requestOptions = {
      method: req.method,
      headers,
      timeout,
    };

    // Create the request
    const proxyReq = httpModule.request(
      targetUrl,
      requestOptions,
      (proxyRes) => {
        // Forward status code
        res.status(proxyRes.statusCode || 200);

        // Forward headers
        const skipHeaders = ['connection', 'keep-alive', 'transfer-encoding', 'upgrade'];
        Object.keys(proxyRes.headers).forEach((key) => {
          if (!skipHeaders.includes(key.toLowerCase())) {
            const value = proxyRes.headers[key];
            if (typeof value === 'string' || Array.isArray(value)) {
              res.setHeader(key, value);
            }
          }
        });

        // Forward body
        proxyRes.pipe(res);
      }
    );

    // Handle errors
    proxyReq.on('error', (error) => {
      console.error('[Proxy] Error:', {
        target: target,
        path: req.path,
        error: error.message,
      });

      if (!res.headersSent) {
        res.status(502).json({
          error: 'Bad Gateway',
          message: 'Failed to reach backend service',
        });
      }
    });

    // Handle timeout
    proxyReq.on('timeout', () => {
      proxyReq.destroy();

      if (!res.headersSent) {
        res.status(504).json({
          error: 'Gateway Timeout',
          message: 'Backend service took too long to respond',
        });
      }
    });

    // Forward request body
    if (req.body) {
      proxyReq.write(JSON.stringify(req.body));
    } else if (req.readable) {
      req.pipe(proxyReq);
    } else {
      proxyReq.end();
    }

    proxyReq.end();
  };
}

/**
 * Proxy configuration for all services
 */
export const serviceProxies = {
  auth: createProxy({
    target: env.AUTH_SERVICE_URL,
    pathPrefix: '/api/auth',
  }),
  tasks: createProxy({
    target: env.TASK_SERVICE_URL,
    pathPrefix: '/api/tasks',
  }),
  ai: createProxy({
    target: env.AI_SERVICE_URL,
    pathPrefix: '/api/ai',
  }),
};

/**
 * Health check for a service
 */
export async function checkServiceHealth(serviceUrl: string): Promise<boolean> {
  return new Promise((resolve) => {
    const url = new URL('/health', serviceUrl);
    const httpModule = url.protocol === 'https:' ? https : http;

    const req = httpModule.get(url, (res) => {
      resolve(res.statusCode === 200);
      req.destroy();
    });

    req.on('error', () => resolve(false));
    req.setTimeout(5000, () => {
      req.destroy();
      resolve(false);
    });
  });
}
