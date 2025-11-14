/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * API de Atualização Automática de Aplicações
 * Desenvolvida para Salva Soluções
 */

const { error, handleCORS } = require('./utils/response');
const { getFile } = require('./utils/fileStorage');

exports.handler = async (event, context) => {
  // Lidar com CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return handleCORS();
  }

  // Apenas aceitar GET
  if (event.httpMethod !== 'GET') {
    return error('Método não permitido. Use GET.', 405);
  }

  try {
    const appId = event.queryStringParameters?.appId;
    const fileName = event.queryStringParameters?.fileName;

    if (!appId || !fileName) {
      return error('appId e fileName são obrigatórios', 400);
    }

    // Obter arquivo
    const file = getFile(appId, fileName);

    if (!file) {
      return error('Arquivo não encontrado', 404);
    }

    // Determinar content-type baseado na extensão
    const ext = fileName.split('.').pop().toLowerCase();
    const contentTypes = {
      'exe': 'application/x-msdownload',
      'zip': 'application/zip',
      'msi': 'application/x-msi',
      'dmg': 'application/x-apple-diskimage',
      'pkg': 'application/x-newton-compatible-pkg',
      'deb': 'application/vnd.debian.binary-package',
      'rpm': 'application/x-rpm',
      'apk': 'application/vnd.android.package-archive',
      'app': 'application/x-apple-diskimage'
    };

    const contentType = contentTypes[ext] || 'application/octet-stream';

    // Retornar arquivo
    return {
      statusCode: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': file.stats.size.toString(),
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600'
      },
      body: file.buffer.toString('base64'),
      isBase64Encoded: true
    };

  } catch (err) {
    console.error('Erro ao baixar arquivo:', err);
    return error('Erro interno do servidor: ' + err.message, 500);
  }
};

