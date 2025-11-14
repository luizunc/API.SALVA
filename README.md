# API Atualizador de Aplicações - Salva Soluções

API robusta desenvolvida pela **Salva Soluções** para gerenciar atualizações automáticas das aplicações desenvolvidas pela equipe. Hospedada no Netlify, esta API permite distribuir e gerenciar versões de aplicações de forma centralizada e eficiente.

## Sobre

Esta API foi desenvolvida especificamente pela **Salva Soluções** para facilitar o gerenciamento de atualizações automáticas das aplicações desenvolvidas pela equipe. Com esta solução, é possível:

- Distribuir novas versões de aplicações de forma centralizada
- Notificar usuários automaticamente sobre atualizações disponíveis
- Gerenciar múltiplas versões de diferentes aplicações
- Controlar atualizações obrigatórias quando necessário

## Características

- **Totalmente Gratuita** - Usa o plano gratuito do Netlify
- **Serverless** - Funções serverless que escalam automaticamente
- **CORS Habilitado** - Pronto para uso em aplicações web
- **Robusta e Segura** - Validações, sanitização, logs estruturados
- **Fácil de Integrar** - Documentação completa e exemplos para múltiplas linguagens
- **Upload de Arquivos** - Suporte para .exe, .zip, .msi, .dmg, .pkg, .deb, .rpm, .apk
- **Verificação Automática** - Sistema completo de verificação de atualizações

## Documentação

- [Guia de Integração](./docs/INTEGRACAO.md) - Passo a passo para integrar
- [Documentação da API](./docs/API.md) - Referência completa dos endpoints
- [Quick Start](./docs/QUICK-START.md) - Comece em 5 minutos

## Deploy no Netlify

### Método 1: Via Netlify CLI

1. Instale o Netlify CLI:
```bash
npm install -g netlify-cli
```

2. Faça login no Netlify:
```bash
netlify login
```

3. Inicialize o projeto:
```bash
netlify init
```

4. Faça o deploy:
```bash
netlify deploy --prod
```

### Método 2: Via GitHub

1. Crie um repositório no GitHub
2. Faça push deste código
3. Acesse [Netlify](https://app.netlify.com)
4. Clique em "New site from Git"
5. Conecte seu repositório
6. O Netlify detectará automaticamente as configurações

## Endpoints da API

### 1. Upload de Arquivo e Registrar Versão (RECOMENDADO)

**POST** `/.netlify/functions/upload-file`

Faz upload de um arquivo (.exe, .zip, .msi, etc.) e registra automaticamente a versão no sistema.

**Form Data (multipart/form-data):**
- `appId` (obrigatório): ID da aplicação
- `version` (obrigatório): Versão no formato x.y.z (ex: 1.0.0)
- `file` (obrigatório): Arquivo a ser enviado
- `releaseNotes` (opcional): Notas da versão
- `forceUpdate` (opcional): true/false - Se a atualização é obrigatória

**Exemplo JavaScript:**
```javascript
const formData = new FormData();
formData.append('appId', 'minha-app');
formData.append('version', '1.0.0');
formData.append('file', fileInput.files[0]);
formData.append('releaseNotes', 'Primeira versão');
formData.append('forceUpdate', 'false');

const response = await fetch('/.netlify/functions/upload-file', {
  method: 'POST',
  body: formData
});
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "message": "Arquivo e versão registrados com sucesso",
    "appId": "minha-app",
    "version": { ... },
    "fileInfo": {
      "fileName": "minha-app_1.0.0_app_abc123.exe",
      "originalFileName": "app.exe",
      "size": 5242880,
      "downloadUrl": "/.netlify/functions/download-file?..."
    },
    "totalVersions": 1
  }
}
```

### 2. Download de Arquivo

**GET** `/.netlify/functions/download-file?appId=minha-app&fileName=arquivo.exe`

Baixa um arquivo específico de uma aplicação.

**Query Parameters:**
- `appId` (obrigatório): ID da aplicação
- `fileName` (obrigatório): Nome do arquivo (retornado no upload)

### 3. Registrar Nova Versão (sem upload)

**POST** `/.netlify/functions/register-version`

Registra uma nova versão de uma aplicação no sistema (sem fazer upload de arquivo). Use quando o arquivo já está hospedado em outro lugar.

**Body:**
```json
{
  "appId": "minha-app",
  "version": "1.0.0",
  "downloadUrl": "https://exemplo.com/app-v1.0.0.exe",
  "releaseNotes": "Primeira versão da aplicação",
  "forceUpdate": false
}
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "message": "Versão registrada com sucesso",
    "appId": "minha-app",
    "version": { ... },
    "totalVersions": 1
  }
}
```

### 4. Verificar Atualização

**GET** `/.netlify/functions/check-update?appId=minha-app&currentVersion=1.0.0`

**POST** `/.netlify/functions/check-update`

Verifica se há uma atualização disponível.

**Query Parameters (GET) ou Body (POST):**
- `appId` (obrigatório): ID da aplicação
- `currentVersion` (obrigatório): Versão atual

**Resposta (com atualização):**
```json
{
  "success": true,
  "data": {
    "hasUpdate": true,
    "latestVersion": "1.1.0",
    "currentVersion": "1.0.0",
    "updateInfo": {
      "version": "1.1.0",
      "downloadUrl": "...",
      "releaseNotes": "...",
      "forceUpdate": false
    }
  }
}
```

### 5. Listar Versões

**GET** `/.netlify/functions/get-versions?appId=minha-app&latestOnly=false`

Lista todas as versões de uma aplicação.

**Query Parameters:**
- `appId` (obrigatório): ID da aplicação
- `latestOnly` (opcional): Se "true", retorna apenas a última versão

## Exemplo de Uso

### JavaScript/TypeScript

```javascript
// Upload de arquivo (.exe, .zip, etc.)
async function uploadAppFile(appId, version, file, releaseNotes) {
  const formData = new FormData();
  formData.append('appId', appId);
  formData.append('version', version);
  formData.append('file', file);
  formData.append('releaseNotes', releaseNotes || 'Sem notas');
  formData.append('forceUpdate', 'false');

  const response = await fetch(
    'https://sua-api.netlify.app/.netlify/functions/upload-file',
    {
      method: 'POST',
      body: formData
    }
  );
  
  const data = await response.json();
  if (data.success) {
    console.log('Arquivo enviado! URL:', data.data.fileInfo.downloadUrl);
  }
  return data;
}

// Verificar atualização
async function checkForUpdate(appId, currentVersion) {
  const response = await fetch(
    `https://sua-api.netlify.app/.netlify/functions/check-update?appId=${appId}&currentVersion=${currentVersion}`
  );
  const data = await response.json();
  
  if (data.success && data.data.hasUpdate) {
    console.log('Nova versão disponível:', data.data.latestVersion);
    console.log('Download:', data.data.updateInfo.downloadUrl);
    
    // Baixar arquivo automaticamente
    if (data.data.updateInfo.downloadUrl) {
      window.location.href = data.data.updateInfo.downloadUrl;
    }
  }
}

// Exemplo completo: Upload e verificação
const fileInput = document.querySelector('input[type="file"]');
await uploadAppFile('minha-app', '1.0.0', fileInput.files[0], 'Primeira versão');
await checkForUpdate('minha-app', '0.9.0');
```

### Python

```python
import requests

def check_for_update(app_id, current_version):
    url = f"https://sua-api.netlify.app/.netlify/functions/check-update"
    params = {
        "appId": app_id,
        "currentVersion": current_version
    }
    response = requests.get(url, params=params)
    data = response.json()
    
    if data["success"] and data["data"]["hasUpdate"]:
        print(f"Nova versão disponível: {data['data']['latestVersion']}")
        return data["data"]["updateInfo"]
    return None
```

## Recursos Implementados

### Autenticação (Opcional)
- Autenticação via API Key
- Configure `API_KEY` no Netlify para habilitar
- Se não configurada, API funciona sem autenticação

### Rate Limiting
- Limite de requisições por minuto/hora
- Limite de uploads por hora
- Configurável via variáveis de ambiente

### Validação de Integridade
- Hash SHA-256 calculado automaticamente em todos os uploads
- Validação de integridade no download (opcional)
- Header `X-File-Hash` retornado em downloads

### Preparado para Migração
- Abstração para banco de dados persistente
- Abstração para armazenamento persistente
- Fácil migração para FaunaDB, MongoDB, S3, etc.

## Limitações do Armazenamento Atual

O sistema atual usa armazenamento temporário:

- **Dados (JSON)**: Armazenados em `/tmp` - podem ser perdidos após inatividade
- **Arquivos**: Armazenados em `/tmp/app-uploads` - podem ser perdidos após inatividade
- **Solução**: Use as abstrações em `lib/storage/database.js` e `lib/storage/adapter.js` para migrar facilmente

### Soluções Recomendadas para Produção:

**Para Dados (Versões):**
1. **FaunaDB** - Banco de dados serverless gratuito
2. **MongoDB Atlas** - Plano gratuito disponível
3. **Supabase** - Backend gratuito com PostgreSQL
4. **PlanetScale** - MySQL serverless gratuito

**Para Arquivos:**
1. **Netlify Blob Storage** - Integrado, gratuito até 25GB
2. **Cloudinary** - Plano gratuito disponível (25GB)
3. **Supabase Storage** - Gratuito até 1GB
4. **AWS S3** - Tier gratuito (5GB por 12 meses)
5. **GitHub Releases** - Gratuito para projetos open source

## Desenvolvimento Local

1. Instale as dependências:
```bash
npm install
```

2. Execute o servidor de desenvolvimento:
```bash
npm run dev
```

3. Acesse `http://localhost:8888` para ver a documentação

## Como Funciona a Notificação de Atualizações

### Importante: Não é Automático!

A API **não notifica automaticamente** os usuários. A aplicação do usuário precisa verificar periodicamente se há atualizações disponíveis.

### Fluxo:

1. **Você lança versão 1.1.0** → Faz upload via API
2. **Usuário com versão 1.0.0** → Aplicação verifica atualizações (periódica ou manual)
3. **API retorna** → `hasUpdate: true` com informações da versão 1.1.0
4. **Aplicação notifica** → Usuário vê notificação e pode atualizar

### Implementação Recomendada:

```javascript
// Verificar a cada 30 minutos + ao iniciar
const atualizador = new SistemaAtualizacao('minha-app', '1.0.0', {
  intervaloMinutos: 30,
  verificarAoIniciar: true
});
atualizador.iniciar();
```

## Formato de Versão

As versões devem seguir o formato **SemVer** (Semantic Versioning):
- Formato: `x.y.z` (ex: `1.0.0`, `2.1.3`)
- Onde:
  - `x` = Major (mudanças incompatíveis)
  - `y` = Minor (novas funcionalidades compatíveis)
  - `z` = Patch (correções de bugs)

## Quick Start

Quer começar rapidamente? Veja o [Guia Rápido](./docs/QUICK-START.md) (5 minutos).

## Documentação Completa

- [Guia de Integração](./docs/INTEGRACAO.md) - Guia completo passo a passo
- [Documentação da API](./docs/API.md) - Referência completa dos endpoints
- [Quick Start](./docs/QUICK-START.md) - Comece em 5 minutos

## Estrutura do Projeto

```
API.SALVA/
├── netlify/
│   └── functions/              # Funções serverless
│       ├── upload-file.js       # Upload de arquivos
│       ├── check-update.js      # Verificar atualizações
│       ├── download-file.js     # Download de arquivos
│       ├── get-versions.js      # Listar versões
│       ├── register-version.js  # Registrar versão
│       └── lib/                  # Bibliotecas e utilitários organizados
│           ├── auth/             # Autenticação
│           │   └── index.js      # API Key authentication
│           ├── storage/           # Armazenamento
│           │   ├── index.js      # Armazenamento de dados (versões)
│           │   ├── file.js       # Armazenamento de arquivos
│           │   ├── database.js   # Abstração para banco de dados
│           │   └── adapter.js    # Abstração para storage persistente
│           ├── validation/       # Validação
│           │   └── index.js      # Validações e sanitização
│           ├── security/         # Segurança
│           │   └── index.js      # Rate limiting
│           ├── logging/          # Logs
│           │   └── index.js      # Sistema de logs estruturado
│           └── http/             # HTTP
│               └── index.js      # Respostas HTTP padronizadas
├── docs/                        # Documentação
│   ├── INTEGRACAO.md           # Guia de integração
│   ├── API.md                  # Referência da API
│   └── QUICK-START.md          # Guia rápido
├── public/                      # Arquivos estáticos
│   └── index.html              # Documentação interativa
├── netlify.toml                 # Configuração Netlify
├── package.json                 # Dependências
└── README.md                    # Este arquivo
```

## Segurança

A API inclui:

- **Autenticação via API Key** (opcional, configurável)
- **Rate Limiting** para proteção contra abuso
- **Validação de hash SHA-256** para integridade de arquivos
- Validação robusta de entrada
- Sanitização de dados
- Headers de segurança (X-Content-Type-Options, X-Frame-Options)
- Logs estruturados para auditoria
- Tratamento de erros padronizado
- CORS configurado corretamente
- Proteção contra path traversal

## Status e Monitoramento

A API retorna informações úteis em cada resposta:

- `requestId` - ID único da requisição (para rastreamento)
- `timestamp` - Timestamp da resposta
- Códigos de erro padronizados

## Casos de Uso

- Aplicações desktop (Windows, macOS, Linux)
- Aplicações mobile (Android, iOS)
- Plugins e extensões
- Ferramentas de desenvolvimento
- Qualquer aplicação que precise de atualizações automáticas

## Contribuindo

Contribuições são bem-vindas! Sinta-se à vontade para:

- Reportar bugs
- Sugerir funcionalidades
- Melhorar documentação
- Enviar pull requests

## Licença

MIT

## Desenvolvido por

**Luiz Unc (luizunc)** e **Salva Soluções**

Esta API foi desenvolvida por **Luiz Unc (luizunc)** em colaboração com a **Salva Soluções** para gerenciar atualizações automáticas das aplicações desenvolvidas pela equipe da empresa.

### Copyright

Copyright (c) 2024 Luiz Unc (luizunc) e Salva Soluções

Todos os direitos reservados.

## Agradecimentos

- Netlify por fornecer hospedagem serverless gratuita
- Comunidade open source

---

**Desenvolvido pela equipe Salva Soluções**

