/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * Sistema de validação robusto para a API
 * API de Atualização Automática de Aplicações - Salva Soluções
 */

/**
 * Valida formato de versão SemVer (x.y.z)
 */
function isValidVersion(version) {
  if (!version || typeof version !== 'string') {
    return false;
  }
  const versionRegex = /^\d+\.\d+\.\d+$/;
  return versionRegex.test(version.trim());
}

/**
 * Valida appId (alfanumérico, hífen, underscore, até 50 caracteres)
 */
function isValidAppId(appId) {
  if (!appId || typeof appId !== 'string') {
    return false;
  }
  const appIdRegex = /^[a-zA-Z0-9_-]{1,50}$/;
  return appId.trim().length > 0 && appIdRegex.test(appId);
}

/**
 * Sanitiza string para prevenir injection
 */
function sanitizeString(str, maxLength = 1000) {
  if (!str || typeof str !== 'string') {
    return '';
  }
  // Remove caracteres perigosos e limita tamanho
  return str
    .trim()
    .slice(0, maxLength)
    .replace(/[<>]/g, ''); // Remove < e >
}

/**
 * Valida URL
 */
function isValidUrl(url) {
  if (!url || typeof url !== 'string') {
    return false;
  }
  try {
    const urlObj = new URL(url);
    return ['http:', 'https:'].includes(urlObj.protocol);
  } catch {
    return false;
  }
}

/**
 * Valida tamanho de arquivo (em bytes)
 */
function isValidFileSize(size, maxSizeMB = 100) {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return size > 0 && size <= maxSizeBytes;
}

/**
 * Valida tipo de arquivo permitido
 */
function isValidFileType(fileName) {
  if (!fileName || typeof fileName !== 'string') {
    return false;
  }
  const allowedExtensions = [
    '.exe', '.zip', '.msi', '.dmg', '.pkg', 
    '.deb', '.rpm', '.apk', '.app', '.tar', 
    '.gz', '.7z', '.rar'
  ];
  const ext = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
  return allowedExtensions.includes(ext);
}

/**
 * Valida objeto de versão completo
 */
function validateVersionData(versionData) {
  const errors = [];

  if (!versionData.appId || !isValidAppId(versionData.appId)) {
    errors.push('appId inválido. Deve ser alfanumérico com hífen/underscore, até 50 caracteres.');
  }

  if (!versionData.version || !isValidVersion(versionData.version)) {
    errors.push('version inválida. Use o formato x.y.z (ex: 1.0.0)');
  }

  if (versionData.downloadUrl && !isValidUrl(versionData.downloadUrl)) {
    errors.push('downloadUrl inválida. Deve ser uma URL HTTP/HTTPS válida.');
  }

  if (versionData.releaseNotes) {
    const sanitized = sanitizeString(versionData.releaseNotes, 5000);
    if (sanitized.length === 0 && versionData.releaseNotes.length > 0) {
      errors.push('releaseNotes contém caracteres inválidos.');
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Valida parâmetros de verificação de atualização
 */
function validateCheckUpdateParams(appId, currentVersion) {
  const errors = [];

  if (!appId || !isValidAppId(appId)) {
    errors.push('appId inválido');
  }

  if (!currentVersion || !isValidVersion(currentVersion)) {
    errors.push('currentVersion inválida. Use o formato x.y.z');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Valida dados de upload de arquivo
 */
function validateUploadData(fields, fileData, fileName) {
  const errors = [];

  if (!fields.appId || !isValidAppId(fields.appId)) {
    errors.push('appId inválido');
  }

  if (!fields.version || !isValidVersion(fields.version)) {
    errors.push('version inválida. Use o formato x.y.z');
  }

  if (!fileData || !Buffer.isBuffer(fileData)) {
    errors.push('Arquivo inválido ou não fornecido');
  } else {
    if (!isValidFileSize(fileData.length)) {
      errors.push(`Arquivo muito grande. Tamanho máximo: 100MB`);
    }
  }

  if (!fileName || !isValidFileType(fileName)) {
    errors.push('Tipo de arquivo não permitido. Use: .exe, .zip, .msi, .dmg, .pkg, .deb, .rpm, .apk');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

module.exports = {
  isValidVersion,
  isValidAppId,
  isValidUrl,
  isValidFileSize,
  isValidFileType,
  sanitizeString,
  validateVersionData,
  validateCheckUpdateParams,
  validateUploadData
};

