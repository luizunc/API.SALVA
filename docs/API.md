# Documentação Completa da API

## Sobre

Esta API foi desenvolvida pela **Salva Soluções** para gerenciar atualizações automáticas das aplicações desenvolvidas pela equipe. Ela fornece endpoints para upload, verificação, download e gerenciamento de versões de aplicações.

## Base URL

```
https://sua-api.netlify.app/.netlify/functions
```

## Autenticação

Atualmente, a API não requer autenticação. Para produção, considere implementar autenticação via API keys ou JWT.

## Formato de Resposta

Todas as respostas seguem o formato:

```json
{
  "success": true|false,
  "data": { ... },
  "error": { ... },
  "timestamp": "2024-01-15T10:30:00.000Z",
  "meta": {
    "requestId": "abc123"
  }
}
```

## Códigos de Status HTTP

- `200` - Sucesso
- `201` - Criado com sucesso
- `400` - Requisição inválida
- `404` - Recurso não encontrado
- `405` - Método não permitido
- `500` - Erro interno do servidor

---

## Endpoints

### 1. Upload de Arquivo

**POST** `/upload-file`

Faz upload de um arquivo e registra automaticamente a versão.

#### Request

**Content-Type:** `multipart/form-data`

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| `appId` | string | Sim | ID da aplicação (máx. 50 caracteres, alfanumérico) |
| `version` | string | Sim | Versão no formato x.y.z |
| `file` | file | Sim | Arquivo a ser enviado (.exe, .zip, .msi, etc.) |
| `releaseNotes` | string | Não | Notas da versão (máx. 5000 caracteres) |
| `forceUpdate` | boolean | Não | Se a atualização é obrigatória (padrão: false) |

**Limites:**
- Tamanho máximo do arquivo: 100MB
- Tipos permitidos: .exe, .zip, .msi, .dmg, .pkg, .deb, .rpm, .apk, .tar, .gz, .7z, .rar

#### Response

**Status:** `201 Created`

```json
{
  "success": true,
  "data": {
    "message": "Arquivo e versão registrados com sucesso",
    "appId": "minha-app",
    "version": {
      "version": "1.0.0",
      "downloadUrl": "/.netlify/functions/download-file?appId=minha-app&fileName=minha-app_1.0.0_app_abc123.exe",
      "fileName": "minha-app_1.0.0_app_abc123.exe",
      "originalFileName": "app.exe",
      "fileSize": 5242880,
      "contentType": "application/x-msdownload",
      "releaseNotes": "Primeira versão",
      "forceUpdate": false,
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    },
    "fileInfo": {
      "fileName": "minha-app_1.0.0_app_abc123.exe",
      "originalFileName": "app.exe",
      "size": 5242880,
      "downloadUrl": "/.netlify/functions/download-file?appId=minha-app&fileName=minha-app_1.0.0_app_abc123.exe"
    },
    "totalVersions": 1
  },
  "timestamp": "2024-01-15T10:30:00.000Z",
  "meta": {
    "requestId": "abc123"
  }
}
```

**Erros:**

| Status | Código | Descrição |
|--------|--------|-----------|
| 400 | `VALIDATION_ERROR` | Dados inválidos |
| 400 | `INVALID_CONTENT_TYPE` | Content-Type deve ser multipart/form-data |
| 400 | `EMPTY_BODY` | Body vazio |
| 500 | `INTERNAL_ERROR` | Erro interno |

---

### 2. Verificar Atualização

**GET** `/check-update?appId={appId}&currentVersion={version}`

**POST** `/check-update`

Verifica se há uma atualização disponível.

#### Request

**GET:**
- Query Parameters:
  - `appId` (string, obrigatório)
  - `currentVersion` (string, obrigatório)

**POST:**
```json
{
  "appId": "minha-app",
  "currentVersion": "1.0.0"
}
```

#### Response

**Status:** `200 OK`

**Com atualização disponível:**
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
      "fileName": "minha-app_1.1.0_app_def456.exe",
      "originalFileName": "app.exe",
      "fileSize": 5242880,
      "releaseNotes": "Correções de bugs",
      "forceUpdate": false,
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Sem atualização:**
```json
{
  "success": true,
  "data": {
    "hasUpdate": false,
    "currentVersion": "1.1.0",
    "latestVersion": "1.1.0",
    "message": "Você está usando a versão mais recente"
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Erros:**

| Status | Código | Descrição |
|--------|--------|-----------|
| 400 | `VALIDATION_ERROR` | Parâmetros inválidos |
| 400 | `INVALID_JSON` | Body JSON inválido (POST) |

---

### 3. Download de Arquivo

**GET** `/download-file?appId={appId}&fileName={fileName}`

Baixa um arquivo específico.

#### Request

**Query Parameters:**
- `appId` (string, obrigatório)
- `fileName` (string, obrigatório)

#### Response

**Status:** `200 OK`

**Headers:**
- `Content-Type`: Tipo MIME do arquivo
- `Content-Disposition`: `attachment; filename="..."`
- `Content-Length`: Tamanho do arquivo em bytes

**Body:** Arquivo binário

**Erros:**

| Status | Código | Descrição |
|--------|--------|-----------|
| 400 | `VALIDATION_ERROR` | Parâmetros inválidos |
| 404 | `FILE_NOT_FOUND` | Arquivo não encontrado |

---

### 4. Listar Versões

**GET** `/get-versions?appId={appId}&latestOnly={true|false}`

Lista todas as versões de uma aplicação.

#### Request

**Query Parameters:**
- `appId` (string, obrigatório)
- `latestOnly` (boolean, opcional): Se `true`, retorna apenas a última versão

#### Response

**Status:** `200 OK`

**Todas as versões:**
```json
{
  "success": true,
  "data": {
    "appId": "minha-app",
    "versions": [
      {
        "version": "1.1.0",
        "downloadUrl": "...",
        "fileName": "...",
        "originalFileName": "app.exe",
        "fileSize": 5242880,
        "releaseNotes": "Correções",
        "forceUpdate": false,
        "createdAt": "2024-01-15T10:30:00.000Z",
        "updatedAt": "2024-01-15T10:30:00.000Z"
      },
      {
        "version": "1.0.0",
        "downloadUrl": "...",
        "fileName": "...",
        "originalFileName": "app.exe",
        "fileSize": 5242880,
        "releaseNotes": "Primeira versão",
        "forceUpdate": false,
        "createdAt": "2024-01-10T10:30:00.000Z",
        "updatedAt": "2024-01-10T10:30:00.000Z"
      }
    ],
    "totalVersions": 2,
    "latestVersion": { ... }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Apenas última versão (`latestOnly=true`):**
```json
{
  "success": true,
  "data": {
    "latestVersion": {
      "version": "1.1.0",
      "downloadUrl": "...",
      ...
    }
  }
}
```

**Nenhuma versão encontrada:**
```json
{
  "success": true,
  "data": {
    "appId": "minha-app",
    "versions": [],
    "message": "Nenhuma versão encontrada para esta aplicação"
  }
}
```

**Erros:**

| Status | Código | Descrição |
|--------|--------|-----------|
| 400 | `INVALID_APP_ID` | appId inválido |
| 404 | `NO_VERSIONS_FOUND` | Nenhuma versão encontrada (apenas quando `latestOnly=true`) |

---

### 5. Registrar Versão (sem upload)

**POST** `/register-version`

Registra uma versão sem fazer upload de arquivo.

#### Request

```json
{
  "appId": "minha-app",
  "version": "1.0.0",
  "downloadUrl": "https://exemplo.com/app-v1.0.0.exe",
  "releaseNotes": "Primeira versão",
  "forceUpdate": false
}
```

#### Response

**Status:** `201 Created`

```json
{
  "success": true,
  "data": {
    "message": "Versão registrada com sucesso",
    "appId": "minha-app",
    "version": {
      "version": "1.0.0",
      "downloadUrl": "https://exemplo.com/app-v1.0.0.exe",
      "releaseNotes": "Primeira versão",
      "forceUpdate": false
    },
    "totalVersions": 1,
    "note": "Para upload de arquivos, use o endpoint /upload-file"
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Erros:**

| Status | Código | Descrição |
|--------|--------|-----------|
| 400 | `VALIDATION_ERROR` | Dados inválidos |
| 400 | `INVALID_JSON` | Body JSON inválido |

---

## Códigos de Erro

Todos os erros seguem o formato:

```json
{
  "success": false,
  "error": {
    "message": "Mensagem de erro",
    "code": "ERROR_CODE",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "details": {
      "errors": ["Lista de erros específicos"]
    }
  }
}
```

### Códigos de Erro Comuns

| Código | Status | Descrição |
|--------|--------|-----------|
| `VALIDATION_ERROR` | 400 | Dados de entrada inválidos |
| `METHOD_NOT_ALLOWED` | 405 | Método HTTP não permitido |
| `INVALID_CONTENT_TYPE` | 400 | Content-Type inválido |
| `INVALID_JSON` | 400 | Body JSON inválido |
| `INVALID_APP_ID` | 400 | appId inválido |
| `NO_VERSIONS_FOUND` | 404 | Nenhuma versão encontrada |
| `FILE_NOT_FOUND` | 404 | Arquivo não encontrado |
| `EMPTY_BODY` | 400 | Body vazio |
| `MISSING_BOUNDARY` | 400 | Boundary não encontrado (multipart) |
| `INTERNAL_ERROR` | 500 | Erro interno do servidor |

---

## Rate Limiting

Atualmente não há rate limiting implementado. Para produção com alto tráfego, considere implementar:

- Limite de requisições por IP
- Limite de uploads por appId
- Throttling baseado em tempo

---

## CORS

A API tem CORS habilitado para todos os origens (`*`). Headers CORS:

- `Access-Control-Allow-Origin: *`
- `Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS`
- `Access-Control-Allow-Headers: Content-Type, Authorization`

---

## Limites e Quotas

### Plano Gratuito do Netlify

- **Tempo de execução:** 10 segundos por função
- **Tamanho de arquivo:** Limitado pelo timeout
- **Armazenamento:** Temporário (`/tmp`)

### Recomendações

Para produção:
- Use Netlify Blob Storage para arquivos
- Migre para banco de dados real (FaunaDB, MongoDB Atlas, etc.)
- Considere upgrade do plano Netlify para timeouts maiores

---

## Changelog

### v1.0.0 (2024-01-15)
- Upload de arquivos
- Verificação de atualizações
- Download de arquivos
- Listagem de versões
- Registro de versões sem upload
- Validação robusta
- Logs estruturados
- Tratamento de erros padronizado

---

**Última atualização:** 2024-01-15

