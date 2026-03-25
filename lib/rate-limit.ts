// Utilitaire pour ajouter les headers de rate limiting aux réponses API
export function addRateLimitHeaders(response: Response, method: string) {
  const RATE_LIMITS = {
    GET: { requests: 100, windowMs: 60 * 1000 },
    POST: { requests: 20, windowMs: 60 * 1000 },
    PUT: { requests: 20, windowMs: 60 * 1000 },
    PATCH: { requests: 20, windowMs: 60 * 1000 },
    DELETE: { requests: 10, windowMs: 60 * 1000 },
  };

  const limit = RATE_LIMITS[method as keyof typeof RATE_LIMITS] || RATE_LIMITS.GET;
  
  response.headers.set('X-RateLimit-Limit', String(limit.requests));
  response.headers.set('X-RateLimit-Window', String(limit.windowMs / 1000));
  
  return response;
}

// Fonction pour créer une réponse avec rate limiting info
export function createRateLimitedResponse(error: string, statusCode: number = 500) {
  return new Response(
    JSON.stringify({ 
      error,
      timestamp: new Date().toISOString(),
      rateLimited: false 
    }),
    { 
      status: statusCode,
      headers: {
        'Content-Type': 'application/json'
      }
    }
  );
}