## Objetivo
Configurar a Solana CLI em Windows, preparar o ambiente Devnet, verificar compatibilidade e executar airdrops de 1 SOL para as carteiras fornecidas, com validação no Explorer e logs detalhados.

## Preparação
- Confirmar pré‑requisitos: `Node >= 16`, privilégios de PowerShell e conectividade à internet.
- Garantir que testes ocorrerão na Devnet (não existe faucet de SOL na mainnet).

## Instalação da Solana CLI
- Windows (PowerShell):
  - `iwr -useb https://release.solana.com/v1.18.4/solana-install-init.ps1 | iex`
- Verificar instalação:
  - `solana --version`
  - `solana cluster-version`

## Configuração de Cluster e RPC
- Definir Devnet como cluster padrão:
  - `solana config set --url https://api.devnet.solana.com`
- Verificar configuração atual:
  - `solana config get`
- (Opcional) alternar para Testnet ou Mainnet quando necessário:
  - Testnet: `solana config set --url https://api.testnet.solana.com`
  - Mainnet: `solana config set --url https://api.mainnet-beta.solana.com` (sem faucet)
- Verificar taxas de rede (Devnet):
  - `solana fees -u https://api.devnet.solana.com`

## Configuração da Carteira Padrão
- Gerar chave (opcional para operações de airdrop, mas útil para comandos gerais):
  - `solana-keygen new --outfile "$env:USERPROFILE\.config\solana\id.json"`
- Definir como keypair padrão:
  - `solana config set --keypair "$env:USERPROFILE\.config\solana\id.json"`
- Verificar endereço padrão:
  - `solana address`

## Verificação de Saldos (Carteiras Alvo)
- Para cada carteira, executar:
  - `solana balance <ENDERECO> -u https://api.devnet.solana.com`
- Carteiras:
  - `7cJroMtfh3nrni9oyiQwsGiu9Awag6rdRn1yAAVtkmoR`
  - `Fo28zm3UsxuJgxQbPv3zY2ZbDhC24QcTQ8QA8VAWxHo4`
  - `7KQPFStzPbxqdegedGvh6pG9Lz1c3bR3ecsnkJcZoKPa`
  - `EPAgKoB9n4SGMpTH3HSJQiCLHLUT9a12PwipzrsSRGHF`
  - `GfY4wH8bG8eK9dyTc3BLYnJtL9BpGjHioGHkDMvydN5G`
  - `B4sArvGEEmXis59ca2LK1gf2rMHC2VwAoXn392mcjaH2`
  - `FrfTLFYBANzjNVw9MFA2K1DwNeaX5YoYeLxV1XHpAUUn`
  - `4GzNhoFSBPXjjECgcPKyV2iWE5aXcWctwGQ7Q5enhBPa`
  - `E1zQXRHX6vWZYPPpLvaNbjxzMZmhQcm2AdAre3F4c6J5`
  - `6kL89dhkxvy3zBheJXCyxWxr7t7ugduCGE8ry2ZyYZgq`

## Execução dos Airdrops (Devnet)
- Airdrop por CLI (1 SOL cada):
  - `solana airdrop 1 <ENDERECO> --url https://api.devnet.solana.com`
- Alternativas caso rate limit:
  - `https://faucet.solana.com` (Web)
  - `https://solfaucet.com` / `https://devnetfaucet.org` / QuickNode Faucet
- Execução em lote com script Node.js (opcional, já preparado):
  - `node faucet-automation.js -f wallets.txt -a 1`
  - Logs e relatório gerados automaticamente.

## Validação das Transações
- Conferir assinatura retornada pelo CLI (quando exibida) e confirmar:
  - `solana confirm <ASSINATURA> -u https://api.devnet.solana.com`
- Validar em Explorer:
  - `https://explorer.solana.com/?cluster=devnet`
  - Endereço: `https://explorer.solana.com/address/<ENDERECO>?cluster=devnet`
  - Transação: `https://explorer.solana.com/tx/<ASSINATURA>?cluster=devnet`

## Verificação Final de Saldos
- Reconsultar saldo após cada airdrop:
  - `solana balance <ENDERECO> -u https://api.devnet.solana.com`
- Gerar relatório consolidado (se usar script): arquivo `airdrop-report-YYYY-MM-DD.json` e links com `explorer-utils.js`.

## Logs e Auditoria
- CLI: registrar stdout/stderr por carteira.
- Script: relatório JSON com `summary`, `results` (sucesso/falha, timestamp, tentativas) e recomendações.
- Guardar evidências: assinatura por transação quando disponível.

## Limitações e Contingência
- Faucet Devnet: 1 SOL por requisição; limite diário por IP; sujeito a rate limit.
- Estratégias:
  - Aguardar entre requisições (5–10s)
  - Lotes menores
  - Repetir com backoff exponencial
  - Usar faucets alternativos

## Critérios de Aceite
- `solana --version` e `solana cluster-version` retornam valores válidos.
- `solana config get` mostra Devnet configurado e keypair padrão setado.
- Todos os endereços processados com retorno de airdrop (ou motivo de falha registrado).
- Assinaturas confirmadas quando disponíveis e saldos atualizados no Explorer.
- Relatório final com status de cada carteira e logs acessíveis.

## Próximo Passo
Após sua confirmação, executo os comandos de configuração, rodo os airdrops na Devnet e entrego o relatório com validação no Explorer e verificação de saldos para todas as carteiras.