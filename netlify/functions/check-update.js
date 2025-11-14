/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * API de Atualização Automática de Aplicações
 * Desenvolvida para Salva Soluções
 */

const { success, error, handleCORS } = require('./lib/http');
const { checkForUpdate } = require('./lib/storage');
const { validateCheckUpdateParams } = require('./lib/validation');
const logger = require('./lib/logging');
const { requireAuth } = require('./lib/auth');
const { checkRateLimit } = require('./lib/security');

exports.handler = async (event, context) => {
  const requestId = context.requestId || Math.random().toString(36).substring(7);
  
  logger.info('Check update request received', { requestId, method: event.httpMethod });

  // Lidar com CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return handleCORS();
  }

  // Aceitar GET e POST
  if (event.httpMethod !== 'GET' && event.httpMethod !== 'POST') {
    logger.warn('Method not allowed', { requestId, method: event.httpMethod });
    return error('Método não permitido. Use GET ou POST.', 405, 'METHOD_NOT_ALLOWED');
  }

  // Verificar autenticação
  const auth = requireAuth(event);
  if (!auth.authorized) {
    logger.warn('Unauthorized request', { requestId });
    return error(auth.error.message, auth.error.statusCode, auth.error.code);
  }

  // Verificar rate limit
  const rateLimit = checkRateLimit(event, false);
  if (!rateLimit.allowed) {
    logger.warn('Rate limit exceeded', { requestId, message: rateLimit.message });
    return error(rateLimit.message, 429, 'RATE_LIMIT_EXCEEDED', {
      limit: rateLimit.limit,
      resetAt: rateLimit.resetAt
    });
  }

  try {
    let appId, currentVersion;

    if (event.httpMethod === 'GET') {
      // Parâmetros da query string
      appId = event.queryStringParameters?.appId;
      currentVersion = event.queryStringParameters?.currentVersion;
    } else {
      // Dados do body
      try {
        const body = JSON.parse(event.body || '{}');
        appId = body.appId;
        currentVersion = body.currentVersion;
      } catch (parseError) {
        logger.warn('Invalid JSON body', { requestId });
        return error('Body JSON inválido', 400, 'INVALID_JSON');
      }
    }

    // Validação robusta
    const validation = validateCheckUpdateParams(appId, currentVersion);
    if (!validation.isValid) {
      logger.warn('Validation failed', { requestId, errors: validation.errors });
      return error('Parâmetros inválidos', 400, 'VALIDATION_ERROR', { errors: validation.errors });
    }

    logger.info('Checking for update', { requestId, appId, currentVersion });

    // Verificar atualização
    const updateInfo = checkForUpdate(appId, currentVersion);

    logger.info('Update check completed', { 
      requestId, 
      appId, 
      hasUpdate: updateInfo.hasUpdate,
      latestVersion: updateInfo.latestVersion 
    });

    return success(updateInfo, 200, { 
      requestId,
      rateLimit: {
        remaining: rateLimit.remaining
      }
    });

  } catch (err) {
    logger.error('Check update error', err, { requestId });
    return error('Erro interno do servidor', 500, 'INTERNAL_ERROR', {
      message: process.env.NODE_ENV === 'development' ? err.message : 'Erro ao verificar atualização'
    });
  }
};

