/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * Sistema de logs estruturado
 * API de Atualização Automática de Aplicações - Salva Soluções
 */

function getTimestamp() {
  return new Date().toISOString();
}

function formatLog(level, message, data = {}) {
  return {
    timestamp: getTimestamp(),
    level,
    message,
    ...data
  };
}

const logger = {
  info(message, data = {}) {
    const log = formatLog('INFO', message, data);
    console.log(JSON.stringify(log));
  },

  error(message, error = null, data = {}) {
    const log = formatLog('ERROR', message, {
      ...data,
      error: error ? {
        message: error.message,
        stack: error.stack
      } : null
    });
    console.error(JSON.stringify(log));
  },

  warn(message, data = {}) {
    const log = formatLog('WARN', message, data);
    console.warn(JSON.stringify(log));
  },

  debug(message, data = {}) {
    const log = formatLog('DEBUG', message, data);
    console.log(JSON.stringify(log));
  }
};

module.exports = logger;

