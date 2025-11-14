/**
 * Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções
 * 
 * Abstração para banco de dados persistente
 * API de Atualização Automática de Aplicações - Salva Soluções
 * 
 * Esta é uma camada de abstração que permite migrar facilmente
 * de armazenamento em arquivo para banco de dados real.
 */

const { readData, writeData } = require('./index');

/**
 * Configuração do banco de dados
 * Para usar banco de dados real, configure as variáveis de ambiente:
 * - DB_TYPE: 'file' (padrão), 'fauna', 'mongodb', 'supabase', etc.
 * - DB_CONNECTION_STRING: String de conexão do banco
 */
const DB_TYPE = process.env.DB_TYPE || 'file';

/**
 * Interface unificada para operações de banco de dados
 * Atualmente usa armazenamento em arquivo, mas pode ser facilmente
 * migrado para banco de dados real
 */
const database = {
  /**
   * Obter versões de uma aplicação
   */
  async getAppVersions(appId) {
    if (DB_TYPE === 'file') {
      const data = readData();
      return data[appId] || [];
    }
    
    // Aqui você pode adicionar implementações para outros bancos
    // Exemplo: FaunaDB, MongoDB, Supabase, etc.
    throw new Error(`DB_TYPE ${DB_TYPE} não implementado ainda`);
  },

  /**
   * Adicionar versão de uma aplicação
   */
  async addAppVersion(appId, versionData) {
    if (DB_TYPE === 'file') {
      const data = readData();
      
      if (!data[appId]) {
        data[appId] = [];
      }
      
      // Verificar se a versão já existe
      const existingVersion = data[appId].find(v => v.version === versionData.version);
      if (existingVersion) {
        Object.assign(existingVersion, versionData, { updatedAt: new Date().toISOString() });
      } else {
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
    
    throw new Error(`DB_TYPE ${DB_TYPE} não implementado ainda`);
  },

  /**
   * Obter última versão de uma aplicação
   */
  async getLatestVersion(appId) {
    const versions = await this.getAppVersions(appId);
    if (versions.length === 0) {
      return null;
    }
    return versions[0];
  }
};

module.exports = database;

