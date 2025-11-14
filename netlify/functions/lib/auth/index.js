/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * Sistema de autenticação básico
 * API de Atualização Automática de Aplicações - Salva Soluções
 */

/**
 * Valida API Key
 * 
 * Para usar: Configure a variável de ambiente API_KEY no Netlify
 * Ou defina NETLIFY_API_KEY no netlify.toml
 */
function validateApiKey(event) {
  // Obter API Key do header ou query parameter
  const apiKey = event.headers['x-api-key'] || 
                 event.headers['X-API-Key'] ||
                 event.queryStringParameters?.apiKey;

  // Obter API Key esperada do ambiente
  const expectedApiKey = process.env.API_KEY || process.env.NETLIFY_API_KEY;

  // Se não houver API_KEY configurada, autenticação está desabilitada
  if (!expectedApiKey) {
    return { valid: true, message: 'Autenticação não configurada' };
  }

  // Validar API Key
  if (!apiKey || apiKey !== expectedApiKey) {
    return { 
      valid: false, 
      message: 'API Key inválida ou não fornecida' 
    };
  }

  return { valid: true, message: 'Autenticado com sucesso' };
}

/**
 * Middleware de autenticação
 */
function requireAuth(event) {
  const authResult = validateApiKey(event);
  
  if (!authResult.valid) {
    return {
      authorized: false,
      error: {
        message: authResult.message,
        code: 'UNAUTHORIZED',
        statusCode: 401
      }
    };
  }

  return { authorized: true };
}

module.exports = {
  validateApiKey,
  requireAuth
};

