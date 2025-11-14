/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * API de Atualização Automática de Aplicações
 * Desenvolvida para Salva Soluções
 */

const { success, error, handleCORS } = require('./lib/http');
const { getAppVersions, getLatestVersion } = require('./lib/storage');
const { isValidAppId } = require('./lib/validation');
const logger = require('./lib/logging');
const { requireAuth } = require('./lib/auth');
const { checkRateLimit } = require('./lib/security');

exports.handler = async (event, context) => {
  const requestId = context.requestId || Math.random().toString(36).substring(7);
  
  logger.info('Get versions request received', { requestId, method: event.httpMethod });

  // Lidar com CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return handleCORS();
  }

  // Apenas aceitar GET
  if (event.httpMethod !== 'GET') {
    logger.warn('Method not allowed', { requestId, method: event.httpMethod });
    return error('Método não permitido. Use GET.', 405, 'METHOD_NOT_ALLOWED');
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
    const appId = event.queryStringParameters?.appId;
    const latestOnly = event.queryStringParameters?.latestOnly === 'true';

    if (!appId || !isValidAppId(appId)) {
      logger.warn('Invalid appId', { requestId, appId });
      return error('appId é obrigatório e deve ser válido', 400, 'INVALID_APP_ID');
    }

    logger.info('Fetching versions', { requestId, appId, latestOnly });

    if (latestOnly) {
      const latest = getLatestVersion(appId);
      if (!latest) {
        logger.info('No versions found', { requestId, appId });
        return error('Nenhuma versão encontrada para esta aplicação', 404, 'NO_VERSIONS_FOUND');
      }
      return success({ latestVersion: latest }, 200, { requestId });
    }

    const versions = getAppVersions(appId);
    
    if (versions.length === 0) {
      logger.info('No versions found', { requestId, appId });
      return success({ 
        appId, 
        versions: [],
        message: 'Nenhuma versão encontrada para esta aplicação'
      }, 200, { requestId });
    }

    logger.info('Versions retrieved', { requestId, appId, totalVersions: versions.length });

    return success({
      appId,
      versions,
      totalVersions: versions.length,
      latestVersion: versions[0]
    }, 200, { 
      requestId,
      rateLimit: {
        remaining: rateLimit.remaining
      }
    });

  } catch (err) {
    logger.error('Get versions error', err, { requestId });
    return error('Erro interno do servidor', 500, 'INTERNAL_ERROR', {
      message: process.env.NODE_ENV === 'development' ? err.message : 'Erro ao obter versões'
    });
  }
};

