/**
 * Script automatizado para airdrop de SOL na Testnet usando Solana CLI
 * Autor: Sistema de Automação Solana
 * Data: 2024
 * Atualizado: Configurado para Testnet
 */

const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const axios = require('axios');
const yargs = require('yargs/yargs');
const { hideBin } = require('yargs/helpers');

/**
 * Configurações do script
 */
const CONFIG = {
  // Rede: TESTNET (alterado de DEVNET)
  NETWORK: 'testnet',
  // URLs RPC alternativas para Testnet (fallback se a principal falhar)
  TESTNET_URLS: [
    'https://api.testnet.solana.com',
    'https://solana-testnet-rpc.allthatnode.com',
    'https://rpc.ankr.com/solana_testnet',
    'https://testnet.helius-rpc.com/?api-key=free'
  ],
  TESTNET_URL: 'https://api.testnet.solana.com', // URL padrão Testnet
  // Mantido para compatibilidade (usando Testnet)
  DEVNET_URLS: [
    'https://api.testnet.solana.com',
    'https://solana-testnet-rpc.allthatnode.com',
    'https://rpc.ankr.com/solana_testnet'
  ],
  DEVNET_URL: 'https://api.testnet.solana.com', // URL padrão (Testnet)
  AIRDROP_AMOUNT: 2, // 2 SOL por airdrop na Testnet (limite padrão)
  DELAY_BETWEEN_REQUESTS: 15000, // 15 segundos entre requisições (aumentado para evitar rate limit)
  MAX_RETRIES: 3,
  RETRY_DELAY: 30000, // 30 segundos entre tentativas (aumentado)
  RPC_TIMEOUT: 30000, // 30 segundos de timeout para RPC
  // Caminho do Solana CLI instalado no sistema
  SOLANA_CLI_PATH: process.env.SOLANA_CLI_PATH || 'C:\\solana-cli-v1.18.18\\solana-release\\bin',
  SOLANA_EXE: process.env.SOLANA_EXE || 'C:\\solana-cli-v1.18.18\\solana-release\\bin\\solana.exe',
  SOLANA_KEYGEN_EXE: process.env.SOLANA_KEYGEN_EXE || 'C:\\solana-cli-v1.18.18\\solana-release\\bin\\solana-keygen.exe'
};

/**
 * Classe principal para gerenciar airdrops automatizados
 */
class SolanaFaucetAutomation {
  constructor() {
    this.results = [];
    this.successCount = 0;
    this.failureCount = 0;
    this.startTime = new Date();
  }

  /**
   * Executa comando no terminal e retorna promise
   * @param {string} command - Comando a ser executado
   * @param {boolean} useSolanaPath - Se true, substitui 'solana' pelo caminho completo
   * @returns {Promise<string>} Saída do comando
   */
  executeCommand(command, useSolanaPath = true) {
    return new Promise((resolve, reject) => {
      // Substituir comandos 'solana' pelo caminho completo se necessário
      let finalCommand = command;
      if (useSolanaPath) {
        // Substituir 'solana ' pelo caminho completo do executável
        finalCommand = command.replace(/^solana\s+/, `${CONFIG.SOLANA_EXE} `);
        // Substituir 'solana-keygen ' pelo caminho completo
        finalCommand = finalCommand.replace(/^solana-keygen\s+/, `${CONFIG.SOLANA_KEYGEN_EXE} `);
      }
      
      // Adicionar caminho do Solana ao PATH do ambiente se necessário
      const env = { ...process.env };
      if (!process.env.PATH.includes(CONFIG.SOLANA_CLI_PATH)) {
        env.PATH = `${CONFIG.SOLANA_CLI_PATH};${process.env.PATH}`;
      }
      
      exec(finalCommand, { env, windowsHide: true }, (error, stdout, stderr) => {
        if (error) {
          reject(new Error(`Erro ao executar comando: ${error.message}`));
        } else if (stderr && !stdout) {
          // stderr pode conter avisos, mas se não houver stdout, é erro
          reject(new Error(`Erro no comando: ${stderr}`));
        } else {
          resolve(stdout.trim());
        }
      });
    });
  }

  /**
   * Verifica se o Solana CLI está instalado e configurado
   * @returns {Promise<boolean>} Status da verificação
   */
  async checkSolanaCLI() {
    try {
      console.log(chalk.blue('🔍 Verificando Solana CLI...'));
      
      // Verificar versão do Solana
      const version = await this.executeCommand('solana --version');
      console.log(chalk.green(`✅ Solana CLI encontrado: ${version}`));

      // Verificar configuração atual
      const config = await this.executeCommand('solana config get');
      console.log(chalk.blue('📋 Configuração atual:'));
      console.log(config);

      // Verificar se está na Testnet
      const testnetUrl = CONFIG.TESTNET_URL || CONFIG.DEVNET_URL;
      if (!config.includes('testnet') && !config.includes(testnetUrl)) {
        console.log(chalk.yellow('⚠️  Configurando para Testnet...'));
        await this.executeCommand(`solana config set --url ${testnetUrl}`);
        console.log(chalk.green('✅ Configurado para Testnet'));
      } else {
        console.log(chalk.green('✅ Já configurado para Testnet'));
      }

      return true;
    } catch (error) {
      console.error(chalk.red(`❌ Erro ao verificar Solana CLI: ${error.message}`));
      console.log(chalk.yellow('\n💡 Por favor, instale o Solana CLI seguindo o guia em CONFIGURACAO.md'));
      return false;
    }
  }

  /**
   * Lê endereços de carteira de um arquivo
   * @param {string} filePath - Caminho do arquivo
   * @returns {string[]} Array de endereços
   */
  readWalletAddresses(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const addresses = content
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0 && line.length >= 32) // Validar comprimento mínimo
        .filter((address, index, self) => self.indexOf(address) === index); // Remover duplicatas

      console.log(chalk.blue(`📄 Encontradas ${addresses.length} carteiras únicas`));
      return addresses;
    } catch (error) {
      throw new Error(`Erro ao ler arquivo: ${error.message}`);
    }
  }

  /**
   * Realiza airdrop via faucet web (HTTP)
   * @param {string} walletAddress - Endereço da carteira
   * @param {string} faucetUrl - URL do faucet
   * @returns {Promise<Object>} Resultado do airdrop
   */
  async performWebAirdrop(walletAddress, faucetUrl) {
    try {
      // API do faucet da Solana usa GET direto
      const config = {
        method: 'GET',
        url: faucetUrl,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json'
        },
        timeout: CONFIG.RPC_TIMEOUT,
        validateStatus: function (status) {
          return status < 500; // Aceitar qualquer status < 500
        }
      };

      const response = await axios(config);
      
      // Verificar se foi bem-sucedido
      if (response.status === 200 && response.data) {
        // A resposta pode ser uma string com a assinatura ou um objeto
        const signature = typeof response.data === 'string' 
          ? response.data 
          : (response.data?.signature || response.data?.txHash || response.data?.transaction || null);
        
        return {
          success: true,
          data: response.data,
          signature: signature
        };
      } else {
        return {
          success: false,
          error: `Status ${response.status}: ${JSON.stringify(response.data)}`,
          response: response.data
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        response: error.response?.data || null,
        status: error.response?.status || null
      };
    }
  }

  /**
   * Realiza airdrop para uma carteira específica
   * @param {string} walletAddress - Endereço da carteira
   * @param {number} retryCount - Número de tentativas
   * @param {number} urlIndex - Índice da URL RPC a usar
   * @param {boolean} useWebFaucet - Se true, tenta usar faucets web primeiro
   * @returns {Promise<Object>} Resultado do airdrop
   */
  async performAirdrop(walletAddress, retryCount = 0, urlIndex = 0, useWebFaucet = true) {
    const timestamp = new Date().toISOString();
    // Usar URLs da Testnet
    const testnetUrls = CONFIG.TESTNET_URLS || CONFIG.DEVNET_URLS;
    const rpcUrl = testnetUrls[urlIndex] || CONFIG.TESTNET_URL || CONFIG.DEVNET_URL;
    
    try {
      console.log(chalk.blue(`\n🚀 Iniciando airdrop para ${walletAddress}`));
      
      // Tentar faucet web primeiro se habilitado
      if (useWebFaucet && retryCount === 0) {
        console.log(chalk.cyan('   Tentando faucet web...'));
        
        try {
          const rpcUrl = CONFIG.TESTNET_URL || CONFIG.DEVNET_URL;
          const lamports = CONFIG.AIRDROP_AMOUNT * 1000000000; // Converter SOL para lamports
          const webResult = await this.performWebAirdrop(
            walletAddress,
            `${rpcUrl}/airdrop/${walletAddress}/${lamports}`
          );
          
          if (webResult.success) {
            console.log(chalk.green(`✅ Airdrop via web realizado com sucesso!`));
            if (webResult.signature) {
              console.log(chalk.cyan(`   Assinatura: ${webResult.signature}`));
            }
            
            return {
              walletAddress,
              status: 'success',
              timestamp,
              amount: CONFIG.AIRDROP_AMOUNT,
              transaction: webResult.signature || 'Via web faucet',
              retryCount,
              rpcUrl: 'web-faucet',
              method: 'web'
            };
          } else {
            console.log(chalk.yellow(`   Faucet web falhou: ${webResult.error}`));
          }
        } catch (e) {
          console.log(chalk.yellow(`   Erro ao tentar faucet web: ${e.message}`));
        }
        
        console.log(chalk.cyan('   Usando método CLI...'));
      }
      
      // Método CLI (fallback)
      if (urlIndex > 0) {
        console.log(chalk.cyan(`   Usando RPC alternativo: ${rpcUrl}`));
      }
      
      const command = `solana airdrop ${CONFIG.AIRDROP_AMOUNT} ${walletAddress} --url ${rpcUrl}`;
      const result = await this.executeCommand(command);
      
      console.log(chalk.green(`✅ Airdrop realizado com sucesso: ${result}`));
      
      return {
        walletAddress,
        status: 'success',
        timestamp,
        amount: CONFIG.AIRDROP_AMOUNT,
        transaction: result,
        retryCount,
        rpcUrl,
        method: 'cli'
      };
    } catch (error) {
      console.error(chalk.red(`❌ Erro no airdrop: ${error.message}`));
      
      // Se for erro de conexão/timeout e houver RPCs alternativos, tentar próximo
      const isConnectionError = error.message.includes('connect') || 
                                error.message.includes('timeout') || 
                                error.message.includes('10060') ||
                                error.message.includes('ECONNREFUSED');
      
      const testnetUrls = CONFIG.TESTNET_URLS || CONFIG.DEVNET_URLS;
      if (isConnectionError && urlIndex < testnetUrls.length - 1) {
        console.log(chalk.yellow(`🔄 Tentando RPC alternativo da Testnet...`));
        await this.delay(2000);
        return this.performAirdrop(walletAddress, retryCount, urlIndex + 1);
      }
      
      // Verificar se é erro de rate limit
      const isRateLimit = error.message.includes('rate limit') || 
                         error.message.includes('Rate limit') ||
                         error.message.includes('429');
      
      if (isRateLimit) {
        console.log(chalk.yellow('⏰ Rate limit detectado. Aguardando tempo maior...'));
        
        if (retryCount < CONFIG.MAX_RETRIES) {
          const waitTime = CONFIG.RETRY_DELAY * (retryCount + 1) * 2; // Espera progressiva maior
          console.log(chalk.blue(`🔄 Tentativa ${retryCount + 1} de ${CONFIG.MAX_RETRIES} - Aguardando ${waitTime/1000}s...`));
          await this.delay(waitTime);
          
          // Tentar com web faucet na próxima tentativa se ainda não tentou
          return this.performAirdrop(walletAddress, retryCount + 1, 0, !useWebFaucet);
        }
      }
      
      return {
        walletAddress,
        status: 'failed',
        timestamp,
        amount: CONFIG.AIRDROP_AMOUNT,
        error: error.message,
        retryCount,
        rpcUrl
      };
    }
  }

  /**
   * Verifica o saldo de uma carteira
   * @param {string} walletAddress - Endereço da carteira
   * @returns {Promise<number>} Saldo em SOL
   */
  async checkBalance(walletAddress) {
    try {
      const balance = await this.executeCommand(`solana balance ${walletAddress}`);
      const balanceNumber = parseFloat(balance.replace(' SOL', ''));
      return balanceNumber;
    } catch (error) {
      console.error(chalk.red(`❌ Erro ao verificar saldo: ${error.message}`));
      return 0;
    }
  }

  /**
   * Aguarda por um período específico
   * @param {number} ms - Milissegundos para aguardar
   * @returns {Promise<void>}
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Processa todas as carteiras do arquivo
   * @param {string} filePath - Caminho do arquivo com endereços
   * @returns {Promise<void>}
   */
  async processWallets(filePath) {
    try {
      const addresses = this.readWalletAddresses(filePath);
      
      if (addresses.length === 0) {
        console.log(chalk.yellow('⚠️  Nenhuma carteira válida encontrada no arquivo'));
        return;
      }

      console.log(chalk.blue(`\n🎯 Processando ${addresses.length} carteiras...`));
      
      for (let i = 0; i < addresses.length; i++) {
        const address = addresses[i];
        const progress = `[${i + 1}/${addresses.length}]`;
        
        console.log(chalk.cyan(`\n${progress} Processando carteira ${i + 1} de ${addresses.length}`));
        
        // Realizar airdrop
        const result = await this.performAirdrop(address);
        this.results.push(result);
        
        if (result.status === 'success') {
          this.successCount++;
          
          // Verificar saldo após airdrop
          await this.delay(2000); // Aguardar 2 segundos antes de verificar
          const balance = await this.checkBalance(address);
          console.log(chalk.green(`💰 Saldo atual: ${balance} SOL`));
        } else {
          this.failureCount++;
        }
        
        // Delay maior entre requisições para evitar rate limit (exceto na última)
        if (i < addresses.length - 1) {
          const delayTime = CONFIG.DELAY_BETWEEN_REQUESTS;
          console.log(chalk.blue(`⏱️  Aguardando ${delayTime / 1000} segundos para evitar rate limit...`));
          await this.delay(delayTime);
        }
      }
      
      // Gerar relatório final
      await this.generateReport();
      
    } catch (error) {
      console.error(chalk.red(`❌ Erro ao processar carteiras: ${error.message}`));
      throw error;
    }
  }

  /**
   * Gera relatório final com estatísticas
   * @returns {Promise<void>}
   */
  async generateReport() {
    const endTime = new Date();
    const duration = (endTime - this.startTime) / 1000; // segundos
    
    const report = {
      summary: {
        totalWallets: this.results.length,
        successful: this.successCount,
        failed: this.failureCount,
        successRate: ((this.successCount / this.results.length) * 100).toFixed(2),
        startTime: this.startTime.toISOString(),
        endTime: endTime.toISOString(),
        duration: `${duration.toFixed(2)} segundos`
      },
      results: this.results,
      recommendations: this.generateRecommendations()
    };

    // Salvar relatório em arquivo
    const reportFile = `airdrop-report-${this.startTime.toISOString().split('T')[0]}.json`;
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
    
    console.log(chalk.green('\n📊 Relatório Final:'));
    console.log(chalk.green('========================'));
    console.log(chalk.blue(`Total de carteiras: ${report.summary.totalWallets}`));
    console.log(chalk.green(`Sucessos: ${report.summary.successful}`));
    console.log(chalk.red(`Falhas: ${report.summary.failed}`));
    console.log(chalk.cyan(`Taxa de sucesso: ${report.summary.successRate}%`));
    console.log(chalk.blue(`Duração: ${report.summary.duration}`));
    console.log(chalk.green(`\n📄 Relatório salvo em: ${reportFile}`));
    
    // Exibir recomendações
    if (report.recommendations.length > 0) {
      console.log(chalk.yellow('\n💡 Recomendações:'));
      report.recommendations.forEach(rec => console.log(chalk.yellow(`• ${rec}`)));
    }
  }

  /**
   * Gera recomendações baseadas nos resultados
   * @returns {string[]} Array de recomendações
   */
  generateRecommendations() {
    const recommendations = [];
    
    if (this.failureCount > 0) {
      const rateLimitFailures = this.results.filter(r => 
        r.status === 'failed' && r.error.includes('rate limit')
      ).length;
      
      if (rateLimitFailures > 0) {
        recommendations.push(`${rateLimitFailures} falhas por rate limit. Considere aguardar 24 horas antes de tentar novamente.`);
      }
      
      recommendations.push('Verifique as carteiras com falha no Solana Explorer (Testnet) para mais detalhes.');
    }
    
    if (this.successCount === this.results.length) {
      recommendations.push('Excelente! Todos os airdrops foram realizados com sucesso.');
    }
    
    return recommendations;
  }
}

/**
 * Função principal
 */
async function main() {
  const argv = yargs(hideBin(process.argv))
    .option('file', {
      alias: 'f',
      describe: 'Arquivo com endereços das carteiras',
      type: 'string',
      default: 'wallets.txt'
    })
    .option('amount', {
      alias: 'a',
      describe: 'Quantidade de SOL para airdrop',
      type: 'number',
      default: 1
    })
    .help()
    .argv;

  console.log(chalk.cyan('🚀 Solana Faucet Automation'));
  console.log(chalk.cyan('===================================='));

  const automation = new SolanaFaucetAutomation();

  try {
    // Verificar Solana CLI
    const cliReady = await automation.checkSolanaCLI();
    if (!cliReady) {
      process.exit(1);
    }

    // Verificar se o arquivo existe
    if (!fs.existsSync(argv.file)) {
      console.error(chalk.red(`❌ Arquivo não encontrado: ${argv.file}`));
      console.log(chalk.yellow('💡 Crie um arquivo com endereços das carteiras (um por linha)'));
      process.exit(1);
    }

    // Atualizar quantidade se especificada
    if (argv.amount !== 1) {
      CONFIG.AIRDROP_AMOUNT = argv.amount;
    }

    // Processar carteiras
    await automation.processWallets(argv.file);

    console.log(chalk.green('\n✅ Processo concluído com sucesso!'));
    
  } catch (error) {
    console.error(chalk.red(`\n❌ Erro fatal: ${error.message}`));
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main().catch(error => {
    console.error(chalk.red(`❌ Erro não tratado: ${error.message}`));
    process.exit(1);
  });
}

module.exports = SolanaFaucetAutomation;
