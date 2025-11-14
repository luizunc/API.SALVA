/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * Sistema de armazenamento de dados
 * API de Atualização Automática de Aplicações - Salva Soluções
 */

const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join('/tmp', 'app-versions.json');

// Inicializar arquivo de dados se não existir
function initStorage() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({}, null, 2));
  }
}

// Ler dados
function readData() {
  initStorage();
  try {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return {};
  }
}

// Escrever dados
function writeData(data) {
  initStorage();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Obter versões de uma aplicação
function getAppVersions(appId) {
  const data = readData();
  return data[appId] || [];
}

// Adicionar versão de uma aplicação
function addAppVersion(appId, versionData) {
  const data = readData();
  
  if (!data[appId]) {
    data[appId] = [];
  }
  
  // Verificar se a versão já existe
  const existingVersion = data[appId].find(v => v.version === versionData.version);
  if (existingVersion) {
    // Atualizar versão existente
    Object.assign(existingVersion, versionData, { updatedAt: new Date().toISOString() });
  } else {
    // Adicionar nova versão
    data[appId].push({
      ...versionData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }
  
  // Ordenar versões por data (mais recente primeiro)
  data[appId].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  
  writeData(data);
  return data[appId];
}

// Obter última versão de uma aplicação
function getLatestVersion(appId) {
  const versions = getAppVersions(appId);
  if (versions.length === 0) {
    return null;
  }
  return versions[0]; // Já está ordenado por data
}

// Comparar versões (formato semver: x.y.z)
function compareVersions(version1, version2) {
  const v1parts = version1.split('.').map(Number);
  const v2parts = version2.split('.').map(Number);
  
  for (let i = 0; i < Math.max(v1parts.length, v2parts.length); i++) {
    const v1part = v1parts[i] || 0;
    const v2part = v2parts[i] || 0;
    
    if (v1part > v2part) return 1;
    if (v1part < v2part) return -1;
  }
  
  return 0;
}

// Verificar se há atualização disponível
function checkForUpdate(appId, currentVersion) {
  const latest = getLatestVersion(appId);
  if (!latest) {
    return { hasUpdate: false, message: 'Nenhuma versão encontrada para esta aplicação' };
  }
  
  const comparison = compareVersions(latest.version, currentVersion);
  if (comparison > 0) {
    return {
      hasUpdate: true,
      latestVersion: latest.version,
      currentVersion: currentVersion,
      updateInfo: latest
    };
  }
  
  return {
    hasUpdate: false,
    latestVersion: latest.version,
    currentVersion: currentVersion,
    message: 'Você está usando a versão mais recente'
  };
}

module.exports = {
  getAppVersions,
  addAppVersion,
  getLatestVersion,
  checkForUpdate,
  readData
};

