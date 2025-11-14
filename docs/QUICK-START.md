# Quick Start - 5 Minutos

Guia rápido para começar a usar a API de atualização automática da **Salva Soluções** em 5 minutos.

## Sobre

Esta API foi desenvolvida pela **Salva Soluções** para gerenciar atualizações automáticas das aplicações desenvolvidas pela equipe. Use este guia para começar rapidamente.

## 1. Deploy no Netlify (2 minutos)

### Opção A: Via Netlify CLI

```bash
# Instalar Netlify CLI
npm install -g netlify-cli

# Login
netlify login

# Deploy
netlify deploy --prod
```

### Opção B: Via GitHub

1. Crie um repositório no GitHub
2. Faça push do código
3. Acesse [app.netlify.com](https://app.netlify.com)
4. Clique em "New site from Git"
5. Conecte seu repositório
6. Deploy automático!

## 2. Obter URL da API (30 segundos)

Após o deploy, sua API estará em:
```
https://seu-projeto.netlify.app/.netlify/functions
```

## 3. Fazer Upload da Primeira Versão (1 minuto)

```javascript
const formData = new FormData();
formData.append('appId', 'minha-app');
formData.append('version', '1.0.0');
formData.append('file', arquivoExe);
formData.append('releaseNotes', 'Primeira versão');

const response = await fetch(
  'https://seu-projeto.netlify.app/.netlify/functions/upload-file',
  { method: 'POST', body: formData }
);

const data = await response.json();
console.log('Upload realizado!', data);
```

## 4. Verificar Atualizações na Aplicação (1 minuto)

```javascript
// Na aplicação do usuário
async function verificarAtualizacao() {
  const response = await fetch(
    'https://seu-projeto.netlify.app/.netlify/functions/check-update?appId=minha-app&currentVersion=1.0.0'
  );
  
  const data = await response.json();
  
  if (data.success && data.data.hasUpdate) {
    alert(`Nova versão ${data.data.latestVersion} disponível!`);
    window.location.href = data.data.updateInfo.downloadUrl;
  }
}

// Verificar a cada 30 minutos
setInterval(verificarAtualizacao, 30 * 60 * 1000);
```

## 5. Lançar Nova Versão (30 segundos)

```javascript
const formData = new FormData();
formData.append('appId', 'minha-app');
formData.append('version', '1.1.0');
formData.append('file', novoArquivoExe);
formData.append('releaseNotes', 'Correções de bugs');

await fetch(
  'https://seu-projeto.netlify.app/.netlify/functions/upload-file',
  { method: 'POST', body: formData }
);
```

**Pronto!** Agora todos os usuários com versão 1.0.0 serão notificados sobre a 1.1.0 na próxima verificação.

---

## Próximos Passos

- Leia o [Guia Completo de Integração](./INTEGRACAO.md)
- Consulte a [Documentação da API](./API.md)

---

## Precisa de Ajuda?

- Verifique a [Documentação Completa](./INTEGRACAO.md)
- Veja [Troubleshooting](./INTEGRACAO.md#troubleshooting)

