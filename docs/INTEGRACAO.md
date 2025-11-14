# Guia Completo de Integração

## Índice

1. [Introdução](#introdução)
2. [Configuração Inicial](#configuração-inicial)
3. [Endpoints da API](#endpoints-da-api)
4. [Integração Passo a Passo](#integração-passo-a-passo)
5. [Exemplos por Linguagem](#exemplos-por-linguagem)
6. [Tratamento de Erros](#tratamento-de-erros)
7. [Melhores Práticas](#melhores-práticas)
8. [Troubleshooting](#troubleshooting)

---

## Introdução

Esta API foi desenvolvida pela **Salva Soluções** para gerenciar atualizações automáticas das aplicações desenvolvidas pela equipe. Com esta solução, é possível distribuir e gerenciar versões de aplicações de forma centralizada e eficiente.

### Objetivo

A API permite:

- Fazer upload de arquivos (.exe, .zip, .msi, etc.)
- Registrar versões de aplicações
- Verificar se há atualizações disponíveis
- Baixar arquivos de atualização
- Listar todas as versões de uma aplicação

### Base URL

Após o deploy no Netlify, sua API estará disponível em:

```
https://sua-api.netlify.app/.netlify/functions
```

---

## Configuração Inicial

### 1. Obter URL da API

Após fazer deploy no Netlify, você receberá uma URL como:
```
https://seu-projeto.netlify.app
```

A base URL da API será:
```
https://seu-projeto.netlify.app/.netlify/functions
```

### 2. Identificar sua Aplicação

Cada aplicação precisa de um **appId único**. Escolha um identificador:

- Use apenas letras, números, hífen e underscore
- Máximo de 50 caracteres
- Exemplos: `minha-app`, `app-desktop`, `my_app_v2`

### 3. Formato de Versão

Use o formato **SemVer** (Semantic Versioning):
- Formato: `x.y.z` (ex: `1.0.0`, `2.1.3`)
- Onde:
  - `x` = Major (mudanças incompatíveis)
  - `y` = Minor (novas funcionalidades)
  - `z` = Patch (correções)

---

## Endpoints da API

### 1. Upload de Arquivo e Registrar Versão

**POST** `/.netlify/functions/upload-file`

Faz upload de um arquivo e registra automaticamente a versão.

**Content-Type:** `multipart/form-data`

**Campos:**
- `appId` (string, obrigatório): ID da aplicação
- `version` (string, obrigatório): Versão no formato x.y.z
- `file` (file, obrigatório): Arquivo a ser enviado
- `releaseNotes` (string, opcional): Notas da versão
- `forceUpdate` (boolean, opcional): Se a atualização é obrigatória

**Resposta de Sucesso (201):**
```json
{
  "success": true,
  "data": {
    "message": "Arquivo e versão registrados com sucesso",
    "appId": "minha-app",
    "version": {
      "version": "1.0.0",
      "downloadUrl": "/.netlify/functions/download-file?...",
      "fileName": "minha-app_1.0.0_app_abc123.exe",
      "originalFileName": "app.exe",
      "fileSize": 5242880,
      "releaseNotes": "Primeira versão",
      "forceUpdate": false
    },
    "fileInfo": {
      "fileName": "minha-app_1.0.0_app_abc123.exe",
      "originalFileName": "app.exe",
      "size": 5242880,
      "downloadUrl": "/.netlify/functions/download-file?..."
    },
    "totalVersions": 1
  },
  "timestamp": "2024-01-15T10:30:00.000Z",
  "meta": {
    "requestId": "abc123"
  }
}
```

---

### 2. Verificar Atualização

**GET** `/.netlify/functions/check-update?appId={appId}&currentVersion={version}`

**POST** `/.netlify/functions/check-update`

Verifica se há uma atualização disponível para a versão atual.

**Parâmetros (GET) ou Body (POST):**
- `appId` (string, obrigatório): ID da aplicação
- `currentVersion` (string, obrigatório): Versão atual da aplicação

**Resposta de Sucesso (200):**
```json
{
  "success": true,
  "data": {
    "hasUpdate": true,
    "currentVersion": "1.0.0",
    "latestVersion": "1.1.0",
    "updateInfo": {
      "version": "1.1.0",
      "downloadUrl": "/.netlify/functions/download-file?...",
      "releaseNotes": "Correções de bugs",
      "forceUpdate": false,
      "fileName": "minha-app_1.1.0_app_def456.exe"
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Resposta quando não há atualização:**
```json
{
  "success": true,
  "data": {
    "hasUpdate": false,
    "currentVersion": "1.1.0",
    "latestVersion": "1.1.0",
    "message": "Você está usando a versão mais recente"
  }
}
```

---

### 3. Download de Arquivo

**GET** `/.netlify/functions/download-file?appId={appId}&fileName={fileName}`

Baixa um arquivo específico.

**Parâmetros:**
- `appId` (string, obrigatório): ID da aplicação
- `fileName` (string, obrigatório): Nome do arquivo (retornado no upload)

**Resposta:** Arquivo binário com headers apropriados

---

### 4. Listar Versões

**GET** `/.netlify/functions/get-versions?appId={appId}&latestOnly={true|false}`

Lista todas as versões de uma aplicação.

**Parâmetros:**
- `appId` (string, obrigatório): ID da aplicação
- `latestOnly` (boolean, opcional): Se `true`, retorna apenas a última versão

**Resposta de Sucesso (200):**
```json
{
  "success": true,
  "data": {
    "appId": "minha-app",
    "versions": [
      {
        "version": "1.1.0",
        "downloadUrl": "...",
        "releaseNotes": "Correções",
        "forceUpdate": false,
        "createdAt": "2024-01-15T10:30:00.000Z"
      },
      {
        "version": "1.0.0",
        "downloadUrl": "...",
        "releaseNotes": "Primeira versão",
        "forceUpdate": false,
        "createdAt": "2024-01-10T10:30:00.000Z"
      }
    ],
    "totalVersions": 2,
    "latestVersion": { ... }
  }
}
```

---

### 5. Registrar Versão (sem upload)

**POST** `/.netlify/functions/register-version`

Registra uma versão sem fazer upload de arquivo (quando o arquivo já está hospedado em outro lugar).

**Body (JSON):**
```json
{
  "appId": "minha-app",
  "version": "1.0.0",
  "downloadUrl": "https://exemplo.com/app-v1.0.0.exe",
  "releaseNotes": "Primeira versão",
  "forceUpdate": false
}
```

---

## Integração Passo a Passo

### Passo 1: Fazer Upload da Primeira Versão

Quando você lança sua aplicação pela primeira vez:

```javascript
const formData = new FormData();
formData.append('appId', 'minha-app');
formData.append('version', '1.0.0');
formData.append('file', arquivoExe);
formData.append('releaseNotes', 'Primeira versão da aplicação');

const response = await fetch('https://sua-api.netlify.app/.netlify/functions/upload-file', {
  method: 'POST',
  body: formData
});

const data = await response.json();
if (data.success) {
  console.log('Versão 1.0.0 registrada com sucesso!');
}
```

### Passo 2: Implementar Verificação de Atualizações na Aplicação

Na aplicação do usuário, implemente verificação periódica:

```javascript
// Verificar ao iniciar
async function verificarAtualizacao() {
  const response = await fetch(
    `https://sua-api.netlify.app/.netlify/functions/check-update?appId=minha-app&currentVersion=1.0.0`
  );
  
  const data = await response.json();
  
  if (data.success && data.data.hasUpdate) {
    // Mostrar notificação ao usuário
    const confirmar = confirm(
      `Nova versão ${data.data.latestVersion} disponível!\n\n` +
      `${data.data.updateInfo.releaseNotes}\n\n` +
      `Deseja atualizar agora?`
    );
    
    if (confirmar) {
      window.location.href = data.data.updateInfo.downloadUrl;
    }
  }
}

// Verificar ao iniciar aplicação
verificarAtualizacao();

// Verificar periodicamente (a cada 30 minutos)
setInterval(verificarAtualizacao, 30 * 60 * 1000);
```

### Passo 3: Lançar Nova Versão

Quando você lançar a versão 1.1.0:

```javascript
const formData = new FormData();
formData.append('appId', 'minha-app');
formData.append('version', '1.1.0');
formData.append('file', novoArquivoExe);
formData.append('releaseNotes', 'Correções de bugs e melhorias');
formData.append('forceUpdate', 'false');

await fetch('https://sua-api.netlify.app/.netlify/functions/upload-file', {
  method: 'POST',
  body: formData
});
```

Agora, quando usuários com versão 1.0.0 verificarem atualizações, serão notificados sobre a 1.1.0!

---

## Exemplos de Integração

### JavaScript/TypeScript

```javascript
// Verificar atualização
async function verificarAtualizacao(apiBaseUrl, appId, currentVersion) {
  const response = await fetch(
    `${apiBaseUrl}/check-update?appId=${appId}&currentVersion=${currentVersion}`
  );
  const data = await response.json();
  
  if (data.success && data.data.hasUpdate) {
    return {
      available: true,
      latestVersion: data.data.latestVersion,
      updateInfo: data.data.updateInfo
    };
  }
  return { available: false };
}

// Upload de arquivo
async function fazerUpload(apiBaseUrl, appId, version, file, releaseNotes) {
  const formData = new FormData();
  formData.append('appId', appId);
  formData.append('version', version);
  formData.append('file', file);
  formData.append('releaseNotes', releaseNotes || '');
  
  const response = await fetch(`${apiBaseUrl}/upload-file`, {
    method: 'POST',
    body: formData
  });
  
  return await response.json();
}
```

### Python

```python
import requests

def verificar_atualizacao(api_base_url, app_id, current_version):
    url = f"{api_base_url}/check-update"
    params = {"appId": app_id, "currentVersion": current_version}
    response = requests.get(url, params=params)
    data = response.json()
    
    if data.get("success") and data["data"].get("hasUpdate"):
        return {
            "available": True,
            "latest_version": data["data"]["latestVersion"],
            "update_info": data["data"]["updateInfo"]
        }
    return {"available": False}

def fazer_upload(api_base_url, app_id, version, file_path, release_notes=""):
    url = f"{api_base_url}/upload-file"
    with open(file_path, 'rb') as f:
        files = {'file': f}
        data = {
            'appId': app_id,
            'version': version,
            'releaseNotes': release_notes
        }
        response = requests.post(url, files=files, data=data)
    return response.json()
```

---

## Autenticação

A API suporta autenticação via API Key (opcional).

### Configuração

1. Configure a variável de ambiente `API_KEY` no Netlify
2. Envie a API Key em todas as requisições

### Uso

**JavaScript:**
```javascript
const apiKey = 'sua-chave-aqui';

// Via header (recomendado)
const response = await fetch(url, {
  headers: {
    'X-API-Key': apiKey
  }
});

// Via query parameter
const response = await fetch(`${url}?apiKey=${apiKey}`);
```

**Python:**
```python
headers = {
    'X-API-Key': 'sua-chave-aqui'
}
response = requests.get(url, headers=headers)
```

**Nota:** Se `API_KEY` não estiver configurada, a autenticação é desabilitada.

## Rate Limiting

A API implementa rate limiting para proteger contra abuso.

**Limites Padrão:**
- 60 requisições por minuto
- 1000 requisições por hora
- 10 uploads por hora

**Configuração:**
Configure via variáveis de ambiente no Netlify:
- `RATE_LIMIT_PER_MINUTE`
- `RATE_LIMIT_PER_HOUR`
- `RATE_LIMIT_UPLOADS_PER_HOUR`

**Resposta quando limite excedido (429):**
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Limite de requisições excedido...",
    "details": {
      "limit": 60,
      "resetAt": "2024-01-15T10:31:00.000Z"
    }
  }
}
```

## Validação de Integridade de Arquivos

Todos os arquivos têm hash SHA-256 calculado automaticamente.

**No upload:**
```json
{
  "success": true,
  "data": {
    "fileInfo": {
      "hash": "abc123def456...",
      ...
    }
  }
}
```

**No download:**
- Header `X-File-Hash` contém o hash do arquivo
- Valide o hash para garantir integridade

**Validação opcional no download:**
```
/.netlify/functions/download-file?appId=minha-app&fileName=arquivo.exe&hash=abc123...
```

## Tratamento de Erros

### Códigos de Erro

A API retorna códigos de erro padronizados:

| Código | Descrição |
|--------|-----------|
| `VALIDATION_ERROR` | Dados inválidos na requisição |
| `METHOD_NOT_ALLOWED` | Método HTTP não permitido |
| `INVALID_CONTENT_TYPE` | Content-Type inválido |
| `INVALID_JSON` | Body JSON inválido |
| `INVALID_APP_ID` | appId inválido |
| `NO_VERSIONS_FOUND` | Nenhuma versão encontrada |
| `UNAUTHORIZED` | API Key inválida ou não fornecida |
| `RATE_LIMIT_EXCEEDED` | Limite de requisições excedido |
| `FILE_INTEGRITY_FAILED` | Hash do arquivo não confere |
| `INTERNAL_ERROR` | Erro interno do servidor |

### Exemplo de Resposta de Erro

```json
{
  "success": false,
  "error": {
    "message": "Dados inválidos",
    "code": "VALIDATION_ERROR",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "details": {
      "errors": [
        "version inválida. Use o formato x.y.z",
        "appId inválido"
      ]
    }
  }
}
```

### Tratamento no Código

```javascript
async function verificarAtualizacao() {
  try {
    const response = await fetch(url);
    const data = await response.json();

    if (!data.success) {
      // Tratar erro
      switch (data.error.code) {
        case 'VALIDATION_ERROR':
          console.error('Dados inválidos:', data.error.details.errors);
          break;
        case 'NO_VERSIONS_FOUND':
          console.log('Nenhuma versão encontrada');
          break;
        default:
          console.error('Erro:', data.error.message);
      }
      return;
    }

    // Processar sucesso
    if (data.data.hasUpdate) {
      // Mostrar notificação
    }
  } catch (error) {
    console.error('Erro de rede:', error);
  }
}
```

---

## Melhores Práticas

### 1. Verificação de Atualizações

**Faça:**
- Verificar ao iniciar a aplicação
- Verificar periodicamente (15-30 minutos)
- Verificar quando o usuário solicitar manualmente

**Evite:**
- Verificar muito frequentemente (menos de 5 minutos)
- Bloquear a UI durante a verificação
- Forçar atualização sem avisar o usuário (exceto se `forceUpdate: true`)

### 2. Notificação ao Usuário

**Faça:**
- Mostrar versão atual vs. nova versão
- Exibir notas da versão (releaseNotes)
- Permitir que o usuário escolha quando atualizar
- Respeitar `forceUpdate: true` para atualizações críticas

### 3. Download de Atualizações

**Faça:**
- Mostrar progresso do download
- Validar integridade do arquivo (hash, checksum)
- Fazer backup antes de atualizar
- Permitir cancelar o download

### 4. Versionamento

**Faça:**
- Usar SemVer corretamente
- Incrementar versão de forma consistente
- Documentar mudanças em `releaseNotes`
- Marcar atualizações críticas com `forceUpdate: true`

---

## Troubleshooting

### Problema: "appId inválido"

**Solução:**
- Use apenas letras, números, hífen e underscore
- Máximo de 50 caracteres
- Não use espaços ou caracteres especiais

### Problema: "version inválida"

**Solução:**
- Use formato x.y.z (ex: 1.0.0)
- Não use letras ou caracteres especiais
- Não use "v1.0.0" (sem o "v")

### Problema: Arquivo não encontrado no download

**Solução:**
- Verifique se o fileName está correto
- Use o fileName retornado no upload
- Verifique se o appId está correto

### Problema: CORS Error

**Solução:**
- A API já tem CORS habilitado
- Verifique se está usando a URL correta
- Certifique-se de que o método HTTP está correto

### Problema: Timeout em uploads grandes

**Solução:**
- Netlify Functions tem limite de 10 segundos (plano gratuito)
- Para arquivos grandes, considere usar Netlify Blob Storage
- Ou hospedar arquivos em outro serviço (S3, Cloudinary)

---

## Recursos Adicionais

- [Documentação da API](./API.md)
- [Guia de Deploy](../README.md#deploy)

---

**Precisa de ajuda?** Abra uma issue no repositório ou consulte a documentação completa.

