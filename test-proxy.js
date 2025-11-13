/**
 * Script de teste para validar a funcionalidade de proxy gratuito
 */

const vpnRotator = require('./vpn-rotator');
const chalk = require('chalk');

async function testProxyFunctionality() {
  console.log(chalk.cyan('🧪 Testando funcionalidade de proxy gratuito...\n'));
  
  try {
    // Testar se o provider está disponível
    console.log(chalk.blue('1. Verificando disponibilidade do provider free-proxy...'));
    const isAvailable = await vpnRotator.ensureProvider('free-proxy');
    console.log(chalk.green(`   ✅ Provider disponível: ${isAvailable}\n`));
    
    // Obter IP inicial
    console.log(chalk.blue('2. Obtendo IP inicial...'));
    const initialIp = await vpnRotator.getIp().catch(() => null);
    console.log(chalk.green(`   ✅ IP inicial: ${initialIp || 'Não disponível'}\n`));
    
    // Listar proxies disponíveis
    console.log(chalk.blue('3. Listando proxies disponíveis...'));
    const proxies = await vpnRotator.listRegions('free-proxy');
    console.log(chalk.green(`   ✅ ${proxies.length} proxies disponíveis\n`));
    
    // Testar alguns proxies
    console.log(chalk.blue('4. Testando proxies válidos...'));
    const validProxies = await vpnRotator.getValidProxies(proxies, 5);
    console.log(chalk.green(`   ✅ ${validProxies.length} proxies válidos encontrados\n`));
    
    if (validProxies.length > 0) {
      console.log(chalk.cyan('5. Testando rotação de proxy...'));
      const results = await vpnRotator.rotateProxies(validProxies.slice(0, 2), 2, 5000);
      console.log(chalk.green(`   ✅ Rotação concluída: ${results.length} iterações\n`));
      
      console.log(chalk.cyan('📊 Resultados:'));
      results.forEach((r, i) => {
        if (r.ip) {
          console.log(chalk.green(`   ${i + 1}. Proxy: ${r.proxy} → IP: ${r.ip} (alterado: ${r.changed ? 'SIM' : 'NÃO'})`));
        } else {
          console.log(chalk.red(`   ${i + 1}. Proxy: ${r.proxy} → Erro: ${r.error}`));
        }
      });
    } else {
      console.log(chalk.yellow('   ⚠️  Nenhum proxy válido encontrado. Isso é normal - proxies públicos podem estar instáveis.'));
    }
    
    console.log(chalk.green('\n✅ Teste de proxy concluído com sucesso!'));
    
  } catch (error) {
    console.error(chalk.red(`\n❌ Erro no teste: ${error.message}`));
    console.error(error.stack);
  }
}

// Executar teste
if (require.main === module) {
  testProxyFunctionality().catch(err => {
    console.error(chalk.red(`Erro fatal: ${err.message}`));
    process.exit(1);
  });
}

module.exports = { testProxyFunctionality };

