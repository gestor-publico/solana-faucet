# Guia Completo - Solana Faucet Automation

## 📋 Visão Geral

Sistema automatizado para realizar airdrops de SOL na Devnet usando Solana CLI, com tratamento de erros, logging completo e geração de relatórios.

## 🚀 Funcionalidades

- ✅ Automação completa de airdrops para múltiplas carteiras
- ✅ Tratamento de rate limits e erros comuns
- ✅ Validação de endereços e saldos
- ✅ Geração de relatórios detalhados
- ✅ Sistema de retry automático
- ✅ Verificação no Solana Explorer
- ✅ Logging colorido e informativo

## 📦 Instalação

### 1. Clonar ou baixar o projeto
```bash
cd solana-faucet
```

### 2. Instalar dependências
```bash
npm install
```

### 3. Configurar Solana CLI
Siga o guia em `CONFIGURACAO.md` para instalar e configurar o Solana CLI.

## 🔧 Configuração Inicial

### Verificar Solana CLI
```bash
# Verificar versão
solana --version

# Configurar Devnet
solana config set --url https://api.devnet.solana.com

# Verificar configuração
solana config get
```

### Preparar arquivo de carteiras
Crie um arquivo `wallets.txt` com os endereços (um por linha):
```
7cJroMtfh3nrni9oyiQwsGiu9Awag6rdRn1yAAVtkmoR
Fo28zm3UsxuJgxQbPv3zY2ZbDhC24QcTQ8QA8VAWxHo4
... outros endereços ...
```

## 🎯 Uso

### 1. Executar testes (recomendado)
```bash
npm test
```

### 2. Executar airdrops
```bash
# Usar arquivo padrão (wallets.txt)
npm start

# Usar arquivo customizado
node faucet-automation.js -f minhas-carteiras.txt

# Especificar quantidade diferente de SOL
node faucet-automation.js -f minhas-carteiras.txt -a 2
```

### 3. Verificar resultados
```bash
# Gerar links de verificação a partir do relatório
node explorer-utils.js -r airdrop-report-YYYY-MM-DD.json

# Verificar saldos de carteiras
node explorer-utils.js -w wallets.txt
```

## 📊 Relatórios

O sistema gera relatórios automáticos com:
- ✅ Total de carteiras processadas
- ✅ Sucessos e falhas
- ✅ Taxa de sucesso
- ✅ Tempo de execução
- ✅ Erros específicos
- ✅ Recomendações personalizadas

### Exemplo de relatório:
```json
{
  "summary": {
    "totalWallets": 10,
    "successful": 8,
    "failed": 2,
    "successRate": "80.00%",
    "duration": "125.34 segundos"
  },
  "results": [
    {
      "walletAddress": "7cJroMtfh3nrni9oyiQwsGiu9Awag6rdRn1yAAVtkmoR",
      "status": "success",
      "timestamp": "2024-11-13T10:30:00.000Z",
      "amount": 1,
      "transaction": "1 SOL",
      "retryCount": 0
    }
  ],
  "recommendations": [
    "2 falhas por rate limit. Considere aguardar 24 horas ou usar VPN."
  ]
}
```

## ⚠️ Limitações e Considerações

### Limitações do Faucet Devnet
- **1 SOL por requisição**
- **Limite diário por IP** (2-5 SOL)
- **Cooldown de 24 horas** entre airdrops
- **Rate limiting** automático

### Soluções para Rate Limit
1. **Aguardar 24 horas** entre execuções
2. **Dividir carteiras** em lotes menores
3. **Usar VPN** (apenas para testes)
4. **Faucets alternativos** (ver CONFIGURACAO.md)

## 🔍 Verificação Manual

### Verificar no Solana Explorer
1. Acesse: https://explorer.solana.com/?cluster=devnet
2. Cole o endereço da carteira
3. Verifique o saldo e histórico

### Verificar via CLI
```bash
# Verificar saldo
solana balance CARTEIRA_ENDERECO

# Ver histórico
solana transaction-history CARTEIRA_ENDERECO
```

## 🛠️ Solução de Problemas

### "Solana CLI não encontrado"
- Instale o Solana CLI seguindo CONFIGURACAO.md
- Adicione ao PATH do sistema
- Reinicie o terminal

### "Rate limit exceeded"
- Aguarde 24 horas
- Reduza o número de carteiras
- Use VPN (apenas testes)

### "Airdrop failed"
- Verifique conexão com internet
- Confirme que está na Devnet
- Tente novamente mais tarde

### "Invalid wallet address"
- Verifique formato dos endereços
- Remova espaços em branco
- Use apenas endereços válidos da Devnet

## 📚 Comandos Úteis

```bash
# Executar sistema completo
npm start

# Testar sistema (modo simulação)
npm test

# Verificar relatórios
node explorer-utils.js -r airdrop-report-*.json

# Verificar saldos
node explorer-utils.js -w wallets.txt

# Ajuda
node faucet-automation.js --help
node explorer-utils.js --help
```

## 🔐 Segurança

- **Nunca compartilhe chaves privadas**
- **Use apenas carteiras de teste na Devnet**
- **Mantenha backups de chaves importantes**
- **Não use carteiras principais para testes**

## 📞 Suporte

Para problemas técnicos:
1. Execute `npm test` para diagnóstico
2. Verifique `CONFIGURACAO.md` para configuração
3. Confira logs de erro no terminal
4. Use Solana Explorer para verificar transações

## 📝 Notas Finais

Este sistema é para **uso em Devnet apenas**. Nunca tente usar em mainnet. O faucet Devnet é um recurso gratuito para desenvolvedores e pode estar sujeito a indisponibilidade temporária.

---

**Data da última atualização:** Novembro 2024
**Versão:** 1.0.0