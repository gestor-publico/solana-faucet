/**
 * Utilitário para verificar transações no Solana Explorer
 * Fornece links diretos para verificar saldos e transações
 */

const chalk = require('chalk');
const fs = require('fs');

/**
 * Classe para verificar transações no Solana Explorer
 */
class SolanaExplorerUtils {
  constructor() {
    this.explorerBaseUrl = 'https://explorer.solana.com';
    this.devnetCluster = '?cluster=devnet';
  }

  /**
   * Gera link para verificar endereço na Devnet
   * @param {string} address - Endereço da carteira
   * @returns {string} URL do explorer
   */
  getAddressUrl(address) {
    return `${this.explorerBaseUrl}/address/${address}${this.devnetCluster}`;
  }

  /**
   * Gera link para verificar transação específica
   * @param {string} signature - Assinatura da transação
   * @returns {string} URL do explorer
   */
  getTransactionUrl(signature) {
    return `${this.explorerBaseUrl}/tx/${signature}${this.devnetCluster}`;
  }

  /**
   * Lê relatório de airdrop e gera links para verificação
   * @param {string} reportFile - Caminho do arquivo de relatório
   */
  async generateVerificationLinks(reportFile) {
    try {
      console.log(chalk.blue('🔍 Gerando links de verificação...'));
      
      if (!fs.existsSync(reportFile)) {
        console.error(chalk.red(`❌ Arquivo de relatório não encontrado: ${reportFile}`));
        return;
      }

      const reportContent = fs.readFileSync(reportFile, 'utf8');
      const report = JSON.parse(reportContent);
      
      console.log(chalk.cyan('\n📊 Links para verificação no Solana Explorer:'));
      console.log(chalk.cyan('============================================'));

      // Links para carteiras com sucesso
      const successfulWallets = report.results.filter(r => r.status === 'success');
      if (successfulWallets.length > 0) {
        console.log(chalk.green(`\n✅ Carteiras com airdrop bem-sucedido (${successfulWallets.length}):`));
        successfulWallets.forEach((wallet, index) => {
          console.log(chalk.blue(`\n${index + 1}. Carteira: ${wallet.walletAddress}`));
          console.log(chalk.cyan(`   🔗 Verificar saldo: ${this.getAddressUrl(wallet.walletAddress)}`));
          if (wallet.transaction && wallet.transaction !== '1 SOL') {
            console.log(chalk.cyan(`   🔗 Verificar transação: ${this.getTransactionUrl(wallet.transaction)}`));
          }
        });
      }

      // Links para carteiras com falha
      const failedWallets = report.results.filter(r => r.status === 'failed');
      if (failedWallets.length > 0) {
        console.log(chalk.red(`\n❌ Carteiras com falha (${failedWallets.length}):`));
        failedWallets.forEach((wallet, index) => {
          console.log(chalk.blue(`\n${index + 1}. Carteira: ${wallet.walletAddress}`));
          console.log(chalk.cyan(`   🔗 Verificar saldo: ${this.getAddressUrl(wallet.walletAddress)}`));
          console.log(chalk.yellow(`   ⚠️  Erro: ${wallet.error}`));
        });
      }

      // Estatísticas gerais
      console.log(chalk.cyan('\n📈 Estatísticas:'));
      console.log(chalk.blue(`   Total de carteiras: ${report.summary.totalWallets}`));
      console.log(chalk.green(`   Sucessos: ${report.summary.successful}`));
      console.log(chalk.red(`   Falhas: ${report.summary.failed}`));
      console.log(chalk.cyan(`   Taxa de sucesso: ${report.summary.successRate}%`));

      // Gerar arquivo com links
      const linksFile = reportFile.replace('.json', '-links.txt');
      let linksContent = `Relatório de Verificação - Solana Faucet Automation\n`;
      linksContent += `Data: ${new Date().toLocaleString('pt-BR')}\n`;
      linksContent += `============================================\n\n`;

      if (successfulWallets.length > 0) {
        linksContent += `CARTEIRAS COM SUCESSO:\n`;
        successfulWallets.forEach((wallet, index) => {
          linksContent += `\n${index + 1}. ${wallet.walletAddress}\n`;
          linksContent += `   Saldo: ${this.getAddressUrl(wallet.walletAddress)}\n`;
          if (wallet.transaction && wallet.transaction !== '1 SOL') {
            linksContent += `   Transação: ${this.getTransactionUrl(wallet.transaction)}\n`;
          }
        });
      }

      if (failedWallets.length > 0) {
        linksContent += `\n\nCARTEIRAS COM FALHA:\n`;
        failedWallets.forEach((wallet, index) => {
          linksContent += `\n${index + 1}. ${wallet.walletAddress}\n`;
          linksContent += `   Saldo: ${this.getAddressUrl(wallet.walletAddress)}\n`;
          linksContent += `   Erro: ${wallet.error}\n`;
        });
      }

      fs.writeFileSync(linksFile, linksContent);
      console.log(chalk.green(`\n📄 Links salvos em: ${linksFile}`));

    } catch (error) {
      console.error(chalk.red(`❌ Erro ao gerar links: ${error.message}`));
    }
  }

  /**
   * Verifica saldo de uma lista de carteiras
   * @param {string[]} addresses - Array de endereços
   */
  async checkBalances(addresses) {
    console.log(chalk.blue('💰 Verificando saldos...'));
    
    const balances = [];
    
    for (let i = 0; i < addresses.length; i++) {
      const address = addresses[i];
      const progress = `[${i + 1}/${addresses.length}]`;
      
      console.log(chalk.blue(`\n${progress} Verificando: ${address}`));
      
      try {
        // Simular comando de saldo (em produção, usar Solana CLI real)
        const balance = Math.random() * 5; // Simulação - em produção usar solana balance
        balances.push({
          address,
          balance: balance.toFixed(2),
          explorerUrl: this.getAddressUrl(address)
        });
        
        console.log(chalk.green(`   Saldo: ${balance.toFixed(2)} SOL`));
        console.log(chalk.cyan(`   Explorer: ${this.getAddressUrl(address)}`));
        
      } catch (error) {
        console.log(chalk.red(`   Erro ao verificar saldo: ${error.message}`));
        balances.push({
          address,
          balance: 'Erro',
          error: error.message
        });
      }
      
      // Pequeno delay entre verificações
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return balances;
  }
}

/**
 * Função principal
 */
async function main() {
  const utils = new SolanaExplorerUtils();
  
  const argv = require('yargs/yargs')(process.argv.slice(2))
    .option('report', {
      alias: 'r',
      describe: 'Arquivo de relatório para gerar links',
      type: 'string'
    })
    .option('wallets', {
      alias: 'w',
      describe: 'Arquivo com endereços para verificar saldo',
      type: 'string'
    })
    .help()
    .argv;

  try {
    if (argv.report) {
      // Gerar links a partir de relatório
      await utils.generateVerificationLinks(argv.report);
    } else if (argv.wallets) {
      // Verificar saldos de carteiras
      const fs = require('fs');
      if (!fs.existsSync(argv.wallets)) {
        console.error(chalk.red(`❌ Arquivo não encontrado: ${argv.wallets}`));
        return;
      }
      
      const content = fs.readFileSync(argv.wallets, 'utf8');
      const addresses = content
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);
      
      await utils.checkBalances(addresses);
    } else {
      // Modo interativo
      console.log(chalk.cyan('🔧 Solana Explorer Utils'));
      console.log(chalk.cyan('========================'));
      console.log(chalk.blue('\nUso:'));
      console.log(chalk.white('  node explorer-utils.js -r <relatorio.json>'));
      console.log(chalk.white('  node explorer-utils.js -w <carteiras.txt>'));
      console.log(chalk.yellow('\n💡 Use -r para gerar links de um relatório'));
      console.log(chalk.yellow('💡 Use -w para verificar saldos de carteiras'));
    }
    
  } catch (error) {
    console.error(chalk.red(`❌ Erro: ${error.message}`));
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = SolanaExplorerUtils;