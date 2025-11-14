# Documentação da API Atualizador de Aplicações - Salva Soluções

Bem-vindo à documentação completa da API de atualização automática desenvolvida pela **Salva Soluções**! 

Esta API foi criada especificamente para gerenciar atualizações automáticas das aplicações desenvolvidas pela equipe da Salva Soluções, permitindo distribuição e gerenciamento centralizado de versões.

Este guia irá ajudá-lo a integrar e usar a API de forma eficiente.

## Começando

### Novo na API?

1. **Comece pelo Quick Start** - [Guia Rápido (5 minutos)](./QUICK-START.md)
2. **Leia o Guia de Integração** - [Integração Completa](./INTEGRACAO.md)
3. **Consulte a Referência** - [Documentação da API](./API.md)

## Documentação Disponível

### [Quick Start](./QUICK-START.md)
Guia rápido para começar em 5 minutos. Ideal para quem quer testar rapidamente.

**Conteúdo:**
- Deploy no Netlify
- Primeiro upload
- Verificação de atualizações
- Lançar nova versão

### [Guia de Integração](./INTEGRACAO.md)
Guia completo passo a passo para integrar a API na sua aplicação.

**Conteúdo:**
- Configuração inicial
- Endpoints detalhados
- Exemplos por linguagem (JavaScript, Python, C#, Node.js)
- Tratamento de erros
- Melhores práticas
- Troubleshooting

### [Documentação da API](./API.md)
Referência completa de todos os endpoints da API.

**Conteúdo:**
- Especificação completa de cada endpoint
- Parâmetros e tipos
- Exemplos de requisição/resposta
- Códigos de erro
- Limites e quotas

## Exemplos de Código

Exemplos práticos estão disponíveis na documentação:

- **JavaScript/TypeScript** - Veja [Guia de Integração - Exemplos](./INTEGRACAO.md#exemplos-de-integração)
- **Python** - Veja [Guia de Integração - Exemplos](./INTEGRACAO.md#exemplos-de-integração)

## Fluxo de Trabalho Típico

### 1. Desenvolvedor Lança Versão

```javascript
// Upload da versão 1.0.0
const formData = new FormData();
formData.append('appId', 'minha-app');
formData.append('version', '1.0.0');
formData.append('file', arquivoExe);
formData.append('releaseNotes', 'Primeira versão');

await fetch('/.netlify/functions/upload-file', {
  method: 'POST',
  body: formData
});
```

### 2. Aplicação do Usuário Verifica Atualizações

```javascript
// Verificar periodicamente
const response = await fetch(
  '/.netlify/functions/check-update?appId=minha-app&currentVersion=1.0.0'
);
const data = await response.json();

if (data.data.hasUpdate) {
  // Notificar usuário e oferecer download
}
```

### 3. Desenvolvedor Lança Nova Versão

```javascript
// Upload da versão 1.1.0
formData.append('version', '1.1.0');
// ... usuários serão notificados na próxima verificação
```

## Navegação Rápida

### Por Tarefa

- **Quero começar agora** → [Quick Start](./QUICK-START.md)
- **Quero integrar na minha app** → [Guia de Integração](./INTEGRACAO.md)
- **Preciso da referência da API** → [Documentação da API](./API.md)
- **Quero ver exemplos** → [Guia de Integração - Exemplos](./INTEGRACAO.md#exemplos-de-integração)
- **Tenho um problema** → [Troubleshooting](./INTEGRACAO.md#troubleshooting)

### Por Endpoint

- **Upload de arquivo** → [API.md - Upload](./API.md#1-upload-de-arquivo)
- **Verificar atualização** → [API.md - Check Update](./API.md#2-verificar-atualização)
- **Download de arquivo** → [API.md - Download](./API.md#3-download-de-arquivo)
- **Listar versões** → [API.md - Get Versions](./API.md#4-listar-versões)
- **Registrar versão** → [API.md - Register Version](./API.md#5-registrar-versão-sem-upload)

### Por Linguagem

- **JavaScript/TypeScript** → [Integração - Exemplos](./INTEGRACAO.md#exemplos-de-integração)
- **Python** → [Integração - Exemplos](./INTEGRACAO.md#exemplos-de-integração)

## Checklist de Integração

Use este checklist para garantir que você integrou tudo corretamente:

- [ ] Deploy realizado no Netlify
- [ ] URL da API obtida
- [ ] Primeira versão enviada com sucesso
- [ ] Verificação de atualizações implementada na aplicação
- [ ] Verificação periódica configurada
- [ ] Tratamento de erros implementado
- [ ] Notificação ao usuário implementada
- [ ] Download de atualização funcionando
- [ ] Testado com múltiplas versões

## Precisa de Ajuda?

### Problemas Comuns

1. **"appId inválido"** → Verifique formato (alfanumérico, hífen, underscore)
2. **"version inválida"** → Use formato x.y.z (ex: 1.0.0)
3. **CORS Error** → API já tem CORS habilitado, verifique URL
4. **Arquivo não encontrado** → Use fileName retornado no upload

### Recursos

- [Troubleshooting Completo](./INTEGRACAO.md#troubleshooting)
- Abra uma issue no repositório
- Consulte a documentação completa

## Atualizações da Documentação

Esta documentação é atualizada regularmente. Última atualização: **2024-01-15**

### Changelog

- **v1.0.0** (2024-01-15)
  - Documentação inicial completa
  - Guias de integração
  - Exemplos para múltiplas linguagens
  - Troubleshooting

---

**Boa integração!**

