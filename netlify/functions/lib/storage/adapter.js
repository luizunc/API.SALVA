/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * Adaptador para armazenamento de arquivos persistente
 * API de Atualização Automática de Aplicações - Salva Soluções
 * 
 * Esta é uma camada de abstração que permite migrar facilmente
 * de armazenamento em arquivo para storage persistente.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/**
 * Configuração do storage
 * Para usar storage persistente, configure as variáveis de ambiente:
 * - STORAGE_TYPE: 'file' (padrão), 'blob', 's3', 'cloudinary', 'supabase', etc.
 * - STORAGE_CONFIG: Configuração JSON do storage escolhido
 */
const STORAGE_TYPE = process.env.STORAGE_TYPE || 'file';

/**
 * Interface unificada para operações de storage
 * Atualmente usa sistema de arquivos, mas pode ser facilmente
 * migrado para storage persistente (Netlify Blob, S3, Cloudinary, etc.)
 */
const storageAdapter = {
  /**
   * Salvar arquivo
   */
  async saveFile(fileBuffer, fileName, appId, version) {
    if (STORAGE_TYPE === 'file') {
      // Implementação atual (temporária)
      const UPLOAD_DIR = path.join('/tmp', 'app-uploads');
      const appDir = path.join(UPLOAD_DIR, appId);
      
      if (!fs.existsSync(appDir)) {
        fs.mkdirSync(appDir, { recursive: true });
      }
      
      const filePath = path.join(appDir, fileName);
      fs.writeFileSync(filePath, fileBuffer);
      
      const fileHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      
      return {
        fileName,
        filePath,
        size: fileBuffer.length,
        hash: fileHash,
        uploadedAt: new Date().toISOString()
      };
    }
    
    // Aqui você pode adicionar implementações para outros storages
    // Exemplo: Netlify Blob, AWS S3, Cloudinary, Supabase Storage, etc.
    throw new Error(`STORAGE_TYPE ${STORAGE_TYPE} não implementado ainda`);
  },

  /**
   * Obter arquivo
   */
  async getFile(appId, fileName) {
    if (STORAGE_TYPE === 'file') {
      // Implementação atual (temporária)
      const UPLOAD_DIR = path.join('/tmp', 'app-uploads');
      const filePath = path.join(UPLOAD_DIR, appId, fileName);
      
      if (!fs.existsSync(filePath)) {
        return null;
      }
      
      const buffer = fs.readFileSync(filePath);
      const stats = fs.statSync(filePath);
      const hash = crypto.createHash('sha256').update(buffer).digest('hex');
      
      return {
        filePath,
        buffer,
        stats,
        hash
      };
    }
    
    throw new Error(`STORAGE_TYPE ${STORAGE_TYPE} não implementado ainda`);
  },

  /**
   * Obter URL de download
   */
  getDownloadUrl(appId, fileName, baseUrl) {
    if (STORAGE_TYPE === 'file') {
      // Retorna endpoint da função de download
      if (!baseUrl) {
        return `/.netlify/functions/download-file?appId=${appId}&fileName=${encodeURIComponent(fileName)}`;
      }
      return `${baseUrl}/.netlify/functions/download-file?appId=${appId}&fileName=${encodeURIComponent(fileName)}`;
    }
    
    // Para outros storages, retornaria URL direta do storage
    throw new Error(`STORAGE_TYPE ${STORAGE_TYPE} não implementado ainda`);
  },

  /**
   * Deletar arquivo
   */
  async deleteFile(appId, fileName) {
    if (STORAGE_TYPE === 'file') {
      const UPLOAD_DIR = path.join('/tmp', 'app-uploads');
      const filePath = path.join(UPLOAD_DIR, appId, fileName);
      
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return true;
      }
      return false;
    }
    
    throw new Error(`STORAGE_TYPE ${STORAGE_TYPE} não implementado ainda`);
  }
};

module.exports = storageAdapter;

