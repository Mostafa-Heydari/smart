/**
 * API Error Handler Utility
 * بہتر error handling کے ساتھ logging
 */

import logger from './logger';

export interface ApiError {
  status: number;
  message: string;
  details?: string;
}

/**
 * API response کو handle کریں
 */
export const handleApiResponse = async <T>(
  response: Response,
  context: string
): Promise<T> => {
  const duration = performance.now();
  logger.logApiCall(
    'API',
    response.url,
    response.status,
    Math.round(duration)
  );

  if (!response.ok) {
    const error: ApiError = {
      status: response.status,
      message: `API خطا: ${response.status}`,
      details: await response.text()
    };
    logger.error(`API خطا در ${context}`, new Error(error.message), {
      context,
      data: error
    });
    throw error;
  }

  try {
    return await response.json();
  } catch (error) {
    logger.error(`JSON parse خطا در ${context}`, error as Error, { context });
    throw {
      status: response.status,
      message: 'جواب تجزیہ نہیں ہو سکا',
      details: String(error)
    };
  }
};

/**
 * Fetch wrapper کے ساتھ error handling
 */
export const apiFetch = async <T>(
  url: string,
  options?: RequestInit,
  context: string = 'API Call'
): Promise<T> => {
  try {
    logger.debug(`شروع: ${url}`, { context });
    const startTime = performance.now();

    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers
      },
      ...options
    });

    const result = await handleApiResponse<T>(response, context);
    const duration = performance.now() - startTime;
    logger.logPerformance(`${context} - ${url}`, duration);

    return result;
  } catch (error) {
    logger.error(`${context} میں خطا`, error as Error, { context });
    throw error;
  }
};

/**
 * Safe error message برائے UI
 */
export const getSafeErrorMessage = (error: any): string => {
  if (error instanceof Error) {
    return error.message || 'نامعلوم خطا';
  }

  if (typeof error === 'object' && error !== null) {
    if ('message' in error) {
      return error.message as string;
    }
    if ('details' in error) {
      return error.details as string;
    }
  }

  if (typeof error === 'string') {
    return error;
  }

  return 'نامعلوم خطا رخ داده';
};
