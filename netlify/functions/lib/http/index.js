/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * Utilitário para criar respostas HTTP padronizadas
 * API de Atualização Automática de Aplicações - Salva Soluções
 */

function success(data, statusCode = 200, meta = {}) {
  const response = {
    success: true,
    data,
    timestamp: new Date().toISOString()
  };

  if (Object.keys(meta).length > 0) {
    response.meta = meta;
  }

  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY'
    },
    body: JSON.stringify(response)
  };
}

function error(message, statusCode = 400, errorCode = null, details = {}) {
  const response = {
    success: false,
    error: {
      message,
      code: errorCode || `HTTP_${statusCode}`,
      timestamp: new Date().toISOString()
    }
  };

  if (Object.keys(details).length > 0) {
    response.error.details = details;
  }

  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY'
    },
    body: JSON.stringify(response)
  };
}

function handleCORS() {
  return {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Max-Age': '86400'
    },
    body: ''
  };
}

module.exports = {
  success,
  error,
  handleCORS
};


