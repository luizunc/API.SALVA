/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * API de Atualização Automática de Aplicações
 * Desenvolvida para Salva Soluções
 */

const { error, handleCORS } = require('./lib/http');
const { getFile, validateFileIntegrity } = require('./lib/storage/file');
const { isValidAppId } = require('./lib/validation');
const logger = require('./lib/logging');
const { requireAuth } = require('./lib/auth');
const { checkRateLimit } = require('./lib/security');
const path = require('path');

exports.handler = async (event, context) => {
  const requestId = context.requestId || Math.random().toString(36).substring(7);
  
  logger.info('Download file request received', { requestId, method: event.httpMethod });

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
    const fileName = event.queryStringParameters?.fileName;

    // Validação
    if (!appId || !isValidAppId(appId)) {
      logger.warn('Invalid appId', { requestId, appId });
      return error('appId é obrigatório e deve ser válido', 400, 'INVALID_APP_ID');
    }

    if (!fileName || typeof fileName !== 'string' || fileName.trim().length === 0) {
      logger.warn('Invalid fileName', { requestId });
      return error('fileName é obrigatório', 400, 'INVALID_FILE_NAME');
    }

    // Sanitizar fileName para prevenir path traversal
    const sanitizedFileName = path.basename(fileName);

    logger.info('Fetching file', { requestId, appId, fileName: sanitizedFileName });

    // Obter arquivo
    const file = getFile(appId, sanitizedFileName);

    if (!file) {
      logger.warn('File not found', { requestId, appId, fileName: sanitizedFileName });
      return error('Arquivo não encontrado', 404, 'FILE_NOT_FOUND');
    }

    // Validar integridade do arquivo (se hash esperado for fornecido)
    const expectedHash = event.queryStringParameters?.hash;
    if (expectedHash) {
      const integrityCheck = validateFileIntegrity(file.buffer, expectedHash);
      if (!integrityCheck.valid) {
        logger.warn('File integrity check failed', { 
          requestId, 
          expectedHash, 
          actualHash: integrityCheck.actualHash 
        });
        return error('Arquivo corrompido ou alterado', 422, 'FILE_INTEGRITY_FAILED', {
          expectedHash,
          actualHash: integrityCheck.actualHash
        });
      }
      logger.info('File integrity validated', { requestId, hash: file.hash });
    }

    // Determinar content-type baseado na extensão
    const ext = sanitizedFileName.split('.').pop().toLowerCase();
    const contentTypes = {
      'exe': 'application/x-msdownload',
      'zip': 'application/zip',
      'msi': 'application/x-msi',
      'dmg': 'application/x-apple-diskimage',
      'pkg': 'application/x-newton-compatible-pkg',
      'deb': 'application/vnd.debian.binary-package',
      'rpm': 'application/x-rpm',
      'apk': 'application/vnd.android.package-archive',
      'app': 'application/x-apple-diskimage',
      'tar': 'application/x-tar',
      'gz': 'application/gzip',
      '7z': 'application/x-7z-compressed',
      'rar': 'application/x-rar-compressed'
    };

    const contentType = contentTypes[ext] || 'application/octet-stream';

    logger.info('File download successful', { 
      requestId, 
      appId, 
      fileName: sanitizedFileName,
      fileSize: file.stats.size 
    });

    // Retornar arquivo
    return {
      statusCode: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${sanitizedFileName}"`,
        'Content-Length': file.stats.size.toString(),
        'X-File-Hash': file.hash, // Hash SHA-256 do arquivo
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600',
        'X-Content-Type-Options': 'nosniff'
      },
      body: file.buffer.toString('base64'),
      isBase64Encoded: true
    };

  } catch (err) {
    logger.error('Download file error', err, { requestId });
    return error('Erro interno do servidor', 500, 'INTERNAL_ERROR', {
      message: process.env.NODE_ENV === 'development' ? err.message : 'Erro ao baixar arquivo'
    });
  }
};

