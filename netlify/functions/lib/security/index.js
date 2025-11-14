/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * Sistema de rate limiting básico
 * API de Atualização Automática de Aplicações - Salva Soluções
 */

const fs = require('fs');
const path = require('path');

const RATE_LIMIT_FILE = path.join('/tmp', 'rate-limit.json');
const DEFAULT_LIMITS = {
  requestsPerMinute: 60,
  requestsPerHour: 1000,
  uploadsPerHour: 10
};

// Inicializar arquivo de rate limit
function initRateLimitStorage() {
  if (!fs.existsSync(RATE_LIMIT_FILE)) {
    fs.writeFileSync(RATE_LIMIT_FILE, JSON.stringify({}, null, 2));
  }
}

// Obter IP do cliente
function getClientIP(event) {
  return event.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
         event.headers['x-real-ip'] ||
         event.clientContext?.ip ||
         'unknown';
}

// Obter dados de rate limit
function getRateLimitData() {
  initRateLimitStorage();
  try {
    const data = fs.readFileSync(RATE_LIMIT_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return {};
  }
}

// Salvar dados de rate limit
function saveRateLimitData(data) {
  initRateLimitStorage();
  fs.writeFileSync(RATE_LIMIT_FILE, JSON.stringify(data, null, 2));
}

// Limpar registros antigos (mais de 1 hora)
function cleanOldRecords(data) {
  const now = Date.now();
  const oneHourAgo = now - (60 * 60 * 1000);
  
  for (const ip in data) {
    if (data[ip].requests) {
      data[ip].requests = data[ip].requests.filter(ts => ts > oneHourAgo);
    }
    if (data[ip].uploads) {
      data[ip].uploads = data[ip].uploads.filter(ts => ts > oneHourAgo);
    }
    
    // Remover IP se não tiver mais registros
    if ((!data[ip].requests || data[ip].requests.length === 0) &&
        (!data[ip].uploads || data[ip].uploads.length === 0)) {
      delete data[ip];
    }
  }
}

// Verificar rate limit
function checkRateLimit(event, isUpload = false) {
  const clientIP = getClientIP(event);
  const now = Date.now();
  const oneMinuteAgo = now - (60 * 1000);
  const oneHourAgo = now - (60 * 60 * 1000);

  let data = getRateLimitData();
  
  // Limpar registros antigos
  cleanOldRecords(data);

  // Inicializar dados do IP se não existir
  if (!data[clientIP]) {
    data[clientIP] = {
      requests: [],
      uploads: []
    };
  }

  const ipData = data[clientIP];

  if (isUpload) {
    // Rate limit para uploads
    const uploadsLastHour = ipData.uploads.filter(ts => ts > oneHourAgo).length;
    const limit = parseInt(process.env.RATE_LIMIT_UPLOADS_PER_HOUR) || DEFAULT_LIMITS.uploadsPerHour;

    if (uploadsLastHour >= limit) {
      return {
        allowed: false,
        limit: limit,
        remaining: 0,
        resetAt: new Date(ipData.uploads[0] + (60 * 60 * 1000)).toISOString(),
        message: `Limite de uploads excedido. Máximo: ${limit} por hora.`
      };
    }

    // Registrar upload
    ipData.uploads.push(now);
    ipData.uploads = ipData.uploads.filter(ts => ts > oneHourAgo);
  } else {
    // Rate limit para requisições gerais
    const requestsLastMinute = ipData.requests.filter(ts => ts > oneMinuteAgo).length;
    const requestsLastHour = ipData.requests.filter(ts => ts > oneHourAgo).length;
    
    const limitPerMinute = parseInt(process.env.RATE_LIMIT_PER_MINUTE) || DEFAULT_LIMITS.requestsPerMinute;
    const limitPerHour = parseInt(process.env.RATE_LIMIT_PER_HOUR) || DEFAULT_LIMITS.requestsPerHour;

    if (requestsLastMinute >= limitPerMinute) {
      return {
        allowed: false,
        limit: limitPerMinute,
        remaining: 0,
        resetAt: new Date(ipData.requests[0] + (60 * 1000)).toISOString(),
        message: `Limite de requisições excedido. Máximo: ${limitPerMinute} por minuto.`
      };
    }

    if (requestsLastHour >= limitPerHour) {
      return {
        allowed: false,
        limit: limitPerHour,
        remaining: 0,
        resetAt: new Date(ipData.requests[0] + (60 * 60 * 1000)).toISOString(),
        message: `Limite de requisições excedido. Máximo: ${limitPerHour} por hora.`
      };
    }

    // Registrar requisição
    ipData.requests.push(now);
    ipData.requests = ipData.requests.filter(ts => ts > oneHourAgo);
  }

  // Salvar dados atualizados
  saveRateLimitData(data);

  return {
    allowed: true,
    remaining: isUpload ? 
      (parseInt(process.env.RATE_LIMIT_UPLOADS_PER_HOUR) || DEFAULT_LIMITS.uploadsPerHour) - 
      ipData.uploads.filter(ts => ts > oneHourAgo).length :
      (parseInt(process.env.RATE_LIMIT_PER_MINUTE) || DEFAULT_LIMITS.requestsPerMinute) - 
      ipData.requests.filter(ts => ts > oneMinuteAgo).length
  };
}

module.exports = {
  checkRateLimit,
  getClientIP
};

