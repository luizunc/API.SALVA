/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * API de Atualização Automática de Aplicações
 * Desenvolvida para Salva Soluções
 */

const { success, error, handleCORS } = require('./utils/response');
const { addAppVersion } = require('./utils/storage');
const { validateVersionData, sanitizeString } = require('./utils/validator');
const logger = require('./utils/logger');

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
    }, 201, { requestId });

  } catch (err) {
    logger.error('Register version error', err, { requestId });
    return error('Erro interno do servidor', 500, 'INTERNAL_ERROR', {
      message: process.env.NODE_ENV === 'development' ? err.message : 'Erro ao registrar versão'
    });
  }
};

