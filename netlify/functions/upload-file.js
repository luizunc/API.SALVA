/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * API de Atualização Automática de Aplicações
 * Desenvolvida para Salva Soluções
 */

const { success, error, handleCORS } = require('./lib/http');
const { generateFileName, saveFile, getDownloadUrl } = require('./lib/storage/file');
const { addAppVersion } = require('./lib/storage');
const { validateUploadData, sanitizeString } = require('./lib/validation');
const logger = require('./lib/logging');
const { requireAuth } = require('./lib/auth');
const { checkRateLimit } = require('./lib/security');

// Parse multipart/form-data manualmente (simplificado)
function parseMultipartFormData(body, boundary) {
  const parts = body.split(`--${boundary}`);
  const fields = {};
  let fileData = null;
  let fileName = null;
  let contentType = null;

  for (const part of parts) {
    if (!part || part.trim() === '' || part.trim() === '--') continue;

    const [headers, ...contentParts] = part.split('\r\n\r\n');
    const content = contentParts.join('\r\n\r\n').trim();
    
    if (!content || content.length === 0) continue;

    // Extrair nome do campo
    const nameMatch = headers.match(/name="([^"]+)"/);
    if (!nameMatch) continue;
    
    const fieldName = nameMatch[1];

    // Verificar se é arquivo
    const filenameMatch = headers.match(/filename="([^"]+)"/);
    const contentTypeMatch = headers.match(/Content-Type:\s*([^\r\n]+)/);

    if (filenameMatch) {
      // É um arquivo
      fileName = filenameMatch[1];
      contentType = contentTypeMatch ? contentTypeMatch[1] : 'application/octet-stream';
      fileData = Buffer.from(content, 'binary');
    } else {
      // É um campo de texto
      fields[fieldName] = content.replace(/\r\n$/, '');
    }
  }

  return { fields, fileData, fileName, contentType };
}

exports.handler = async (event, context) => {
  const requestId = context.requestId || Math.random().toString(36).substring(7);
  
  logger.info('Upload request received', { requestId, method: event.httpMethod });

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

  // Verificar rate limit (upload tem limite mais restritivo)
  const rateLimit = checkRateLimit(event, true);
  if (!rateLimit.allowed) {
    logger.warn('Rate limit exceeded', { requestId, message: rateLimit.message });
    return error(rateLimit.message, 429, 'RATE_LIMIT_EXCEEDED', {
      limit: rateLimit.limit,
      resetAt: rateLimit.resetAt
    });
  }

  try {
    const contentType = event.headers['content-type'] || event.headers['Content-Type'] || '';
    
    // Verificar se é multipart/form-data
    if (!contentType.includes('multipart/form-data')) {
      logger.warn('Invalid content type', { requestId, contentType });
      return error('Content-Type deve ser multipart/form-data', 400, 'INVALID_CONTENT_TYPE');
    }

    const boundary = contentType.split('boundary=')[1]?.trim();
    if (!boundary) {
      logger.warn('Boundary not found', { requestId });
      return error('Boundary não encontrado no Content-Type', 400, 'MISSING_BOUNDARY');
    }

    // Parse do body
    const body = event.isBase64Encoded 
      ? Buffer.from(event.body, 'base64').toString('binary')
      : event.body;

    if (!body || body.length === 0) {
      logger.warn('Empty body', { requestId });
      return error('Body da requisição está vazio', 400, 'EMPTY_BODY');
    }

    const { fields, fileData, fileName, contentType: fileContentType } = parseMultipartFormData(body, boundary);

    // Validação robusta
    const validation = validateUploadData(fields, fileData, fileName);
    if (!validation.isValid) {
      logger.warn('Validation failed', { requestId, errors: validation.errors });
      return error('Dados inválidos', 400, 'VALIDATION_ERROR', { errors: validation.errors });
    }

    // Sanitizar campos de texto
    const sanitizedAppId = sanitizeString(fields.appId, 50);
    const sanitizedVersion = fields.version.trim();
    const sanitizedReleaseNotes = sanitizeString(fields.releaseNotes || 'Sem notas de versão', 5000);

    logger.info('Processing upload', { 
      requestId, 
      appId: sanitizedAppId, 
      version: sanitizedVersion,
      fileName,
      fileSize: fileData.length 
    });

    // Gerar nome único para o arquivo
    const uniqueFileName = generateFileName(fileName, sanitizedAppId, sanitizedVersion);
    
    // Salvar arquivo (já calcula hash automaticamente)
    const fileInfo = saveFile(fileData, uniqueFileName, sanitizedAppId, sanitizedVersion);

    // Obter URL base (se disponível)
    const host = event.headers['host'] || event.headers['Host'] || '';
    const protocol = event.headers['x-forwarded-proto'] || 'https';
    const baseUrl = host ? `${protocol}://${host}` : null;

    // Criar URL de download
    const downloadUrl = getDownloadUrl(sanitizedAppId, uniqueFileName, baseUrl);

    // Registrar versão no sistema (incluindo hash)
    const versionData = {
      version: sanitizedVersion,
      downloadUrl: downloadUrl,
      fileName: uniqueFileName,
      originalFileName: fileName,
      fileSize: fileInfo.size,
      fileHash: fileInfo.hash, // Hash SHA-256 do arquivo
      contentType: fileContentType || 'application/octet-stream',
      releaseNotes: sanitizedReleaseNotes,
      forceUpdate: fields.forceUpdate === 'true' || fields.forceUpdate === true
    };

    const updatedVersions = addAppVersion(sanitizedAppId, versionData);

    logger.info('Upload successful', { 
      requestId, 
      appId: sanitizedAppId, 
      version: sanitizedVersion,
      totalVersions: updatedVersions.length 
    });

    return success({
      message: 'Arquivo e versão registrados com sucesso',
      appId: sanitizedAppId,
      version: versionData,
      fileInfo: {
        fileName: uniqueFileName,
        originalFileName: fileName,
        size: fileInfo.size,
        hash: fileInfo.hash,
        downloadUrl: downloadUrl
      },
      totalVersions: updatedVersions.length,
      rateLimit: {
        remaining: rateLimit.remaining
      }
    }, 201, { requestId });

  } catch (err) {
    logger.error('Upload error', err, { requestId });
    return error('Erro interno do servidor', 500, 'INTERNAL_ERROR', {
      message: process.env.NODE_ENV === 'development' ? err.message : 'Erro ao processar upload'
    });
  }
};

