/**
 * Script de teste para validar o funcionamento do faucet automation
 * Testa conectividade e validação sem realizar airdrops reais
 */

const SolanaFaucetAutomation = require('./faucet-automation');
const chalk = require('chalk');

/**
 * Classe de teste que herda da principal mas sobrescreve métodos críticos
 */
class TestFaucetAutomation extends SolanaFaucetAutomation {
  constructor() {
    super();
    this.testMode = true;
  }

  /**
   * Sobrescreve executeCommand para simular comandos no modo teste
   */
  async executeCommand(command) {
    if (this.testMode) {
      console.log(chalk.cyan(`🧪 [TESTE] Simulando comando: ${command}`));
      
      // Simular respostas baseadas no comando
      if (command.includes('solana --version')) {
        return 'solana-cli 1.18.4 (src:fa6546c5; feat:4215500110, client:SolanaLabs)';
      }
      
      if (command.includes('solana config get')) {
        return `
Config File: C:\Users\User\.config\solana\cli\config.yml
RPC URL: https://api.devnet.solana.com 
WebSocket URL: wss://api.devnet.solana.com/ (computed)
Keypair Path: C:\Users\User\.config\solana\id.json 
Commitment: confirmed`;
      }
      
      if (command.includes('solana balance')) {
        return '2.5 SOL';
      }
      
      if (command.includes('solana airdrop')) {
        // Simular sucesso ou falha aleatoriamente para teste
        const shouldFail = Math.random() < 0.2; // 20% chance de falha
        
        if (shouldFail) {
          throw new Error('Error: request rate limited');
        }
        
        return '1 SOL';
      }
    }
    
    // Modo real - chama método pai
    return super.executeCommand(command);
  }

  /**
   * Executa testes completos do sistema
   */
  async runTests() {
    console.log(chalk.cyan('🧪 Iniciando testes do sistema...'));
    console.log(chalk.cyan('=====================================\n'));

    const tests = [
      {
        name: 'Verificação do Solana CLI',
        test: async () => {
          const result = await this.checkSolanaCLI();
          return { success: result, message: result ? 'CLI verificado com sucesso' : 'Falha na verificação do CLI' };
        }
      },
      {
        name: 'Leitura de arquivo de carteiras',
        test: async () => {
          try {
            const addresses = this.readWalletAddresses('wallets.txt');
            return { success: addresses.length > 0, message: `${addresses.length} carteiras encontradas` };
          } catch (error) {
            return { success: false, message: error.message };
          }
        }
      },
      {
        name: 'Validação de endereços',
        test: async () => {
          const addresses = this.readWalletAddresses('wallets.txt');
          const validAddresses = addresses.filter(addr => addr.length >= 32);
          return { 
            success: validAddresses.length === addresses.length, 
            message: `${validAddresses.length}/${addresses.length} endereços válidos` 
          };
        }
      },
      {
        name: 'Simulação de airdrop',
        test: async () => {
          try {
            const addresses = this.readWalletAddresses('wallets.txt');
            if (addresses.length === 0) {
              return { success: false, message: 'Nenhuma carteira para testar' };
            }
            
            // Testar apenas a primeira carteira
            const result = await this.performAirdrop(addresses[0]);
            return { 
              success: result.status === 'success', 
              message: `Airdrop ${result.status}: ${result.transaction || result.error}` 
            };
          } catch (error) {
            return { success: false, message: error.message };
          }
        }
      },
      {
        name: 'Verificação de saldo',
        test: async () => {
          try {
            const addresses = this.readWalletAddresses('wallets.txt');
            if (addresses.length === 0) {
              return { success: false, message: 'Nenhuma carteira para verificar' };
            }
            
            const balance = await this.checkBalance(addresses[0]);
            return { success: true, message: `Saldo: ${balance} SOL` };
          } catch (error) {
            return { success: false, message: error.message };
          }
        }
      },
      {
        name: 'Geração de relatório',
        test: async () => {
          try {
            // Simular alguns resultados
            this.results = [
              {
                walletAddress: '7cJroMtfh3nrni9oyiQwsGiu9Awag6rdRn1yAAVtkmoR',
                status: 'success',
                timestamp: new Date().toISOString(),
                amount: 1,
                transaction: '1 SOL',
                retryCount: 0
              },
              {
                walletAddress: 'Fo28zm3UsxuJgxQbPv3zY2ZbDhC24QcTQ8QA8VAWxHo4',
                status: 'failed',
                timestamp: new Date().toISOString(),
                amount: 1,
                error: 'request rate limited',
                retryCount: 3
              }
            ];
            this.successCount = 1;
            this.failureCount = 1;
            
            await this.generateReport();
            return { success: true, message: 'Relatório gerado com sucesso' };
          } catch (error) {
            return { success: false, message: error.message };
          }
        }
      }
    ];

    let passedTests = 0;
    let failedTests = 0;

    for (const testCase of tests) {
      console.log(chalk.blue(`\n🔍 Testando: ${testCase.name}`));
      
      try {
        const result = await testCase.test();
        
        if (result.success) {
          console.log(chalk.green(`✅ PASSOU: ${result.message}`));
          passedTests++;
        } else {
          console.log(chalk.red(`❌ FALHOU: ${result.message}`));
          failedTests++;
        }
      } catch (error) {
        console.log(chalk.red(`❌ ERRO: ${error.message}`));
        failedTests++;
      }
      
      // Pequeno delay entre testes
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Resumo final
    console.log(chalk.cyan('\n📊 Resumo dos Testes:'));
    console.log(chalk.cyan('========================'));
    console.log(chalk.green(`✅ Passou: ${passedTests}`));
    console.log(chalk.red(`❌ Falhou: ${failedTests}`));
    console.log(chalk.blue(`📈 Taxa de sucesso: ${((passedTests / tests.length) * 100).toFixed(1)}%`));

    if (failedTests === 0) {
      console.log(chalk.green('\n🎉 Todos os testes passaram! O sistema está pronto para uso.'));
      console.log(chalk.yellow('\n💡 Para executar com carteiras reais, use: node faucet-automation.js'));
    } else {
      console.log(chalk.yellow('\n⚠️  Alguns testes falharam. Verifique os logs acima.'));
      console.log(chalk.yellow('💡 Certifique-se de que o Solana CLI está instalado e configurado corretamente.'));
    }
  }
}

/**
 * Função principal de teste
 */
async function runTest() {
  const testAutomation = new TestFaucetAutomation();
  
  try {
    await testAutomation.runTests();
  } catch (error) {
    console.error(chalk.red(`❌ Erro durante os testes: ${error.message}`));
    process.exit(1);
  }
}

// Executar testes se chamado diretamente
if (require.main === module) {
  runTest();
}

module.exports = TestFaucetAutomation;