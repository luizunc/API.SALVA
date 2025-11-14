/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * API de Atualização Automática de Aplicações
 * Desenvolvida para Salva Soluções
 */

const { success, error, handleCORS } = require('./lib/http');
const { addAppVersion } = require('./lib/storage');
const { validateVersionData, sanitizeString } = require('./lib/validation');
const logger = require('./lib/logging');
const { requireAuth } = require('./lib/auth');
const { checkRateLimit } = require('./lib/security');

exports.handler = async (event, context) => {
  const requestId = context.requestId || Math.random().toString(36).substring(7);
  
  logger.info('Register version request received', { requestId, method: event.httpMethod });

  // Lidar com CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return handleCORS();
  }

  // Apenas aceitar POST
  if (event.httpMethod !== 'POST') {
    logger.warn('Method not allowed', { requestId, method: event.httpMethod });
    return error('Método não permitido. Use POST.', 405, 'METHOD_NOT_ALLOWED');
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
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch (parseError) {
      logger.warn('Invalid JSON body', { requestId });
      return error('Body JSON inválido', 400, 'INVALID_JSON');
    }

    const { appId, version, downloadUrl, releaseNotes, forceUpdate } = body;

    // Preparar dados para validação
    const versionData = {
      appId,
      version,
      downloadUrl: downloadUrl || null,
      releaseNotes: releaseNotes || 'Sem notas de versão',
      forceUpdate: forceUpdate || false
    };

    // Validação robusta
    const validation = validateVersionData(versionData);
    if (!validation.isValid) {
      logger.warn('Validation failed', { requestId, errors: validation.errors });
      return error('Dados inválidos', 400, 'VALIDATION_ERROR', { errors: validation.errors });
    }

    // Sanitizar dados
    const sanitizedVersionData = {
      version: version.trim(),
      downloadUrl: downloadUrl || null,
      releaseNotes: sanitizeString(releaseNotes || 'Sem notas de versão', 5000),
      forceUpdate: forceUpdate || false
    };

    logger.info('Registering version', { 
      requestId, 
      appId, 
      version: sanitizedVersionData.version 
    });

    const updatedVersions = addAppVersion(appId, sanitizedVersionData);

    logger.info('Version registered successfully', { 
      requestId, 
      appId, 
      version: sanitizedVersionData.version,
      totalVersions: updatedVersions.length 
    });

    return success({
      message: 'Versão registrada com sucesso',
      appId,
      version: sanitizedVersionData,
      totalVersions: updatedVersions.length,
      note: 'Para upload de arquivos, use o endpoint /upload-file'
    }, 201, { 
      requestId,
      rateLimit: {
        remaining: rateLimit.remaining
      }
    });

  } catch (err) {
    logger.error('Register version error', err, { requestId });
    return error('Erro interno do servidor', 500, 'INTERNAL_ERROR', {
      message: process.env.NODE_ENV === 'development' ? err.message : 'Erro ao registrar versão'
    });
  }
};

