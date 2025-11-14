/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * Sistema de armazenamento de arquivos
 * API de Atualização Automática de Aplicações - Salva Soluções
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Diretório para armazenar arquivos temporariamente
// Em produção, use Netlify Blob Storage ou serviço externo
const UPLOAD_DIR = path.join('/tmp', 'app-uploads');

// Garantir que o diretório existe
function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

// Gerar nome único para arquivo
function generateFileName(originalName, appId, version) {
  const ext = path.extname(originalName);
  const baseName = path.basename(originalName, ext);
  const hash = crypto.randomBytes(8).toString('hex');
  return `${appId}_${version}_${baseName}_${hash}${ext}`;
}

// Salvar arquivo
function saveFile(fileBuffer, fileName, appId, version) {
  ensureUploadDir();
  
  const appDir = path.join(UPLOAD_DIR, appId);
  if (!fs.existsSync(appDir)) {
    fs.mkdirSync(appDir, { recursive: true });
  }
  
  const filePath = path.join(appDir, fileName);
  fs.writeFileSync(filePath, fileBuffer);
  
  return {
    fileName,
    filePath,
    size: fileBuffer.length,
    uploadedAt: new Date().toISOString()
  };
}

// Obter arquivo
function getFile(appId, fileName) {
  const filePath = path.join(UPLOAD_DIR, appId, fileName);
  
  if (!fs.existsSync(filePath)) {
    return null;
  }
  
  return {
    filePath,
    buffer: fs.readFileSync(filePath),
    stats: fs.statSync(filePath)
  };
}

// Obter URL de download (para Netlify, retorna endpoint da função)
function getDownloadUrl(appId, fileName, baseUrl) {
  // Se baseUrl não for fornecido, retorna caminho relativo
  if (!baseUrl) {
    return `/.netlify/functions/download-file?appId=${appId}&fileName=${encodeURIComponent(fileName)}`;
  }
  return `${baseUrl}/.netlify/functions/download-file?appId=${appId}&fileName=${encodeURIComponent(fileName)}`;
}

// Listar arquivos de uma aplicação
function listFiles(appId) {
  const appDir = path.join(UPLOAD_DIR, appId);
  
  if (!fs.existsSync(appDir)) {
    return [];
  }
  
  const files = fs.readdirSync(appDir);
  return files.map(fileName => {
    const filePath = path.join(appDir, fileName);
    const stats = fs.statSync(filePath);
    return {
      fileName,
      size: stats.size,
      uploadedAt: stats.birthtime.toISOString()
    };
  });
}

// Deletar arquivo
function deleteFile(appId, fileName) {
  const filePath = path.join(UPLOAD_DIR, appId, fileName);
  
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    return true;
  }
  
  return false;
}

// Deletar todos os arquivos de uma aplicação
function deleteAppFiles(appId) {
  const appDir = path.join(UPLOAD_DIR, appId);
  
  if (fs.existsSync(appDir)) {
    fs.rmSync(appDir, { recursive: true, force: true });
    return true;
  }
  
  return false;
}

module.exports = {
  generateFileName,
  saveFile,
  getFile,
  getDownloadUrl,
  listFiles,
  deleteFile,
  deleteAppFiles,
  ensureUploadDir
};

