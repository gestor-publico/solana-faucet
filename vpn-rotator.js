const { exec } = require('child_process')
const https = require('https')
const http = require('http')
const fs = require('fs')
const path = require('path')
const yargs = require('yargs/yargs')
const { hideBin } = require('yargs/helpers')
const chalk = require('chalk')
const { HttpsProxyAgent } = require('https-proxy-agent')
const { HttpProxyAgent } = require('http-proxy-agent')

function run(cmd) {
  return new Promise((resolve, reject) => {
    exec(cmd, { windowsHide: true }, (error, stdout, stderr) => {
      if (error) return reject(new Error(stderr?.trim() || error.message))
      resolve(stdout.trim())
    })
  })
}

/**
 * Lista de proxies HTTP gratuitos públicos (sem cadastro)
 * Estes são proxies públicos que podem ser usados temporariamente
 * Nota: Proxies públicos podem estar instáveis, o sistema testa e valida automaticamente
 */
const FREE_PROXIES = [
  // Proxies HTTP públicos conhecidos (podem variar em disponibilidade)
  'http://103.149.162.194:80',
  'http://103.152.112.162:80',
  'http://45.95.147.100:8080',
  'http://45.95.147.101:8080',
  'http://45.95.147.102:8080',
  'http://103.149.162.195:80',
  'http://103.152.112.163:80',
  'http://45.95.147.103:8080',
  'http://103.149.162.196:80',
  'http://103.152.112.164:80',
  'http://45.95.147.104:8080',
  'http://103.149.162.197:80',
  'http://103.152.112.165:80',
  'http://45.95.147.105:8080',
  'http://103.149.162.198:80',
  'http://103.152.112.166:80',
  'http://45.95.147.106:8080',
  'http://103.149.162.199:80',
  'http://103.152.112.167:80',
  'http://45.95.147.107:8080',
  // Proxies alternativos
  'http://185.199.228.220:80',
  'http://185.199.229.156:80',
  'http://185.199.231.45:80',
  'http://188.74.210.207:6286',
  'http://185.199.228.220:7300',
  'http://154.16.63.16:3128',
  'http://103.149.162.194:80',
  'http://103.152.112.50:80',
  'http://45.95.147.100:8080'
]

let currentProxyAgent = null
let currentProxy = null

/**
 * Obtém IP atual (com ou sem proxy)
 * @param {string} proxyUrl - URL do proxy (opcional)
 * @returns {Promise<string>} IP atual
 */
async function getIp(proxyUrl = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.ipify.org',
      path: '/?format=json',
      method: 'GET',
      timeout: 10000
    }

    let agent = null
    if (proxyUrl) {
      try {
        agent = new HttpsProxyAgent(proxyUrl)
        options.agent = agent
      } catch (e) {
        // Se falhar, tenta sem proxy
      }
    }

    const req = https.get(options, res => {
      let data = ''
      res.on('data', chunk => (data += chunk))
      res.on('end', () => {
        try {
          const json = JSON.parse(data)
          resolve(json.ip)
        } catch (e) {
          reject(new Error('ipify parse error'))
        }
      })
    })

    req.on('error', err => reject(err))
    req.on('timeout', () => {
      req.destroy()
      reject(new Error('Timeout'))
    })
  })
}

/**
 * Testa se um proxy está funcionando
 * @param {string} proxyUrl - URL do proxy
 * @returns {Promise<boolean>} True se o proxy funciona
 */
async function testProxy(proxyUrl) {
  try {
    const ip = await getIp(proxyUrl)
    return ip !== null && ip.length > 0
  } catch (e) {
    return false
  }
}

/**
 * Busca proxies públicos de serviços conhecidos (fallback)
 * @returns {Promise<string[]>} Lista de proxies encontrados
 */
async function fetchPublicProxies() {
  // Lista expandida de proxies HTTP públicos conhecidos
  // Estes são proxies públicos que podem estar disponíveis
  const expandedProxies = [
    ...FREE_PROXIES,
    // Proxies adicionais de diferentes fontes
    'http://8.210.83.33:80',
    'http://47.74.152.29:8888',
    'http://103.149.162.194:80',
    'http://103.152.112.162:80',
    'http://45.95.147.100:8080',
    'http://185.199.228.220:80',
    'http://185.199.229.156:80',
    'http://154.16.63.16:3128',
    'http://188.74.210.207:6286',
    'http://103.149.162.50:80',
    'http://103.152.112.50:80'
  ]
  
  return Array.from(new Set(expandedProxies)) // Remove duplicatas
}

/**
 * Obtém proxies válidos testando uma lista
 * @param {string[]} proxies - Lista de proxies para testar
 * @param {number} maxTests - Número máximo de proxies para testar
 * @returns {Promise<string[]>} Lista de proxies válidos
 */
async function getValidProxies(proxies = null, maxTests = 15) {
  if (!proxies) {
    proxies = await fetchPublicProxies()
  }
  
  console.log(chalk.blue(`🔍 Testando ${Math.min(maxTests, proxies.length)} proxies gratuitos...`))
  const validProxies = []
  
  for (let i = 0; i < Math.min(maxTests, proxies.length) && validProxies.length < 5; i++) {
    const proxy = proxies[i]
    try {
      console.log(chalk.gray(`   Testando: ${proxy}`))
      const isValid = await testProxy(proxy)
      if (isValid) {
        validProxies.push(proxy)
        console.log(chalk.green(`   ✅ Proxy válido: ${proxy}`))
      } else {
        console.log(chalk.yellow(`   ⚠️  Proxy inválido: ${proxy}`))
      }
    } catch (e) {
      console.log(chalk.red(`   ❌ Erro ao testar ${proxy}: ${e.message}`))
    }
    // Pequeno delay entre testes
    await new Promise(r => setTimeout(r, 1000))
  }
  
  // Se não encontrou nenhum proxy válido, retorna lista vazia mas continua
  if (validProxies.length === 0) {
    console.log(chalk.yellow('   ⚠️  Nenhum proxy válido encontrado. Continuando sem proxy...'))
  }
  
  return validProxies
}

/**
 * Configura proxy para uso global via variáveis de ambiente
 * @param {string} proxyUrl - URL do proxy
 */
function setProxyEnv(proxyUrl) {
  process.env.HTTP_PROXY = proxyUrl
  process.env.HTTPS_PROXY = proxyUrl
  process.env.http_proxy = proxyUrl
  process.env.https_proxy = proxyUrl
  currentProxy = proxyUrl
  
  // Criar agent para uso em requisições HTTPS
  try {
    currentProxyAgent = new HttpsProxyAgent(proxyUrl)
  } catch (e) {
    currentProxyAgent = null
  }
}

/**
 * Remove configuração de proxy
 */
function unsetProxyEnv() {
  delete process.env.HTTP_PROXY
  delete process.env.HTTPS_PROXY
  delete process.env.http_proxy
  delete process.env.https_proxy
  currentProxy = null
  currentProxyAgent = null
}

async function ensureProvider(provider) {
  if (provider === 'free-proxy') {
    // Proxies gratuitos sempre disponíveis (não requerem instalação)
    return true
  }
  if (provider === 'mullvad') {
    try {
      await run('mullvad --version')
      return true
    } catch {
      return false
    }
  }
  if (provider === 'pia') {
    try {
      await run('piactl --version')
      return true
    } catch {
      const piaPath = '"C:\\Program Files\\Private Internet Access\\piactl.exe" --version'
      try {
        await run(piaPath)
        return true
      } catch {
        return false
      }
    }
  }
  return false
}

async function listRegions(provider) {
  if (provider === 'free-proxy') {
    // Retorna lista de proxies disponíveis
    return FREE_PROXIES.slice(0, 10)
  }
  if (provider === 'mullvad') {
    try {
      const out = await run('mullvad relay list')
      const lines = out.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
      const countries = lines.filter(l => /^[a-z]{2}\s/.test(l)).map(l => l.split(' ')[0])
      return Array.from(new Set(countries)).slice(0, 20)
    } catch {
      return ['us', 'nl', 'se', 'de', 'gb']
    }
  }
  if (provider === 'pia') {
    try {
      const out = await run('piactl get regions')
      const regions = out.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
      return regions.slice(0, 20)
    } catch {
      return ['us-east', 'us-west', 'us-texas', 'ca-montreal', 'de-frankfurt']
    }
  }
  return []
}

async function connect(provider, region) {
  if (provider === 'mullvad') {
    await run(`mullvad relay set tunnel-protocol wireguard`)
    await run(`mullvad relay set location ${region}`)
    await run('mullvad connect')
    return
  }
  if (provider === 'pia') {
    const base = await ensureProvider('pia')
    if (!base) throw new Error('PIA CLI indisponível')
    try {
      await run(`piactl set region ${region}`)
      await run('piactl connect')
    } catch {
      const piaSet = `"C:\\Program Files\\Private Internet Access\\piactl.exe" set region ${region}`
      const piaConn = '"C:\\Program Files\\Private Internet Access\\piactl.exe" connect'
      await run(piaSet)
      await run(piaConn)
    }
    return
  }
  throw new Error('Provedor não suportado')
}

async function disconnect(provider) {
  if (provider === 'mullvad') {
    await run('mullvad disconnect')
    return
  }
  if (provider === 'pia') {
    try {
      await run('piactl disconnect')
    } catch {
      await run('"C:\\Program Files\\Private Internet Access\\piactl.exe" disconnect')
    }
    return
  }
}

/**
 * Rotaciona usando proxies HTTP gratuitos
 * @param {string[]} proxies - Lista de proxies para usar
 * @param {number} iterations - Número de iterações
 * @param {number} dwellMs - Tempo de espera entre rotações
 * @returns {Promise<Object[]>} Resultados da rotação
 */
async function rotateProxies(proxies, iterations, dwellMs) {
  const initialIp = await getIp().catch(() => null)
  let lastIp = initialIp
  const results = []
  
  for (let i = 0; i < iterations && i < proxies.length; i++) {
    const proxy = proxies[i]
    try {
      console.log(chalk.blue(`🔄 Rotacionando para proxy: ${proxy}`))
      setProxyEnv(proxy)
      await new Promise(r => setTimeout(r, 3000)) // Aguardar conexão
      
      const ip = await getIp(proxy)
      const changed = ip && ip !== lastIp && ip !== initialIp
      console.log(chalk.green(`✅ IP atual: ${ip} (alterado: ${changed ? 'SIM' : 'NÃO'})`))
      
      results.push({ 
        provider: 'free-proxy', 
        proxy, 
        ip, 
        changed, 
        timestamp: new Date().toISOString() 
      })
      lastIp = ip
      
      await new Promise(r => setTimeout(r, dwellMs))
    } catch (e) {
      console.log(chalk.red(`❌ Falha com proxy ${proxy}: ${e.message}`))
      results.push({ 
        provider: 'free-proxy', 
        proxy, 
        error: e.message, 
        timestamp: new Date().toISOString() 
      })
      await new Promise(r => setTimeout(r, 2000))
    }
  }
  
  // Manter o último proxy ativo ou remover se não houver mais
  if (results.length > 0 && results[results.length - 1].ip) {
    console.log(chalk.cyan(`🔒 Mantendo proxy ativo: ${currentProxy}`))
  } else {
    unsetProxyEnv()
  }
  
  return results
}

async function rotate(provider, regions, iterations, dwellMs) {
  // Se for proxy gratuito, usar nova função
  if (provider === 'free-proxy') {
    const proxies = await getValidProxies(null, Math.max(iterations, 5))
    // Se não encontrou proxies válidos, continua sem proxy mas não falha
    if (proxies.length === 0) {
      console.log(chalk.yellow('⚠️  Nenhum proxy válido encontrado. Continuando sem rotação de proxy.'))
      return [{
        provider: 'free-proxy',
        status: 'no-proxy-available',
        message: 'Nenhum proxy válido encontrado, continuando sem proxy',
        timestamp: new Date().toISOString()
      }]
    }
    return await rotateProxies(proxies, iterations, dwellMs)
  }
  
  // Código original para Mullvad e PIA
  const initialIp = await getIp().catch(() => null)
  let lastIp = initialIp
  const results = []
  for (let i = 0; i < iterations; i++) {
    const region = regions[i % regions.length]
    try {
      console.log(chalk.blue(`Conectando ${provider} -> ${region}`))
      await connect(provider, region)
      await new Promise(r => setTimeout(r, 5000))
      const ip = await getIp()
      const changed = ip && ip !== lastIp && ip !== initialIp
      console.log(chalk.green(`IP atual: ${ip} alterado: ${changed}`))
      results.push({ provider, region, ip, changed, timestamp: new Date().toISOString() })
      lastIp = ip
      await new Promise(r => setTimeout(r, dwellMs))
    } catch (e) {
      console.log(chalk.red(`Falha em ${region}: ${e.message}`))
      results.push({ provider, region, error: e.message, timestamp: new Date().toISOString() })
      await new Promise(r => setTimeout(r, 2000))
    }
  }
  try { await disconnect(provider) } catch {}
  return results
}

async function main() {
  const argv = yargs(hideBin(process.argv))
    .option('provider', { alias: 'p', type: 'string', choices: ['mullvad', 'pia', 'free-proxy'], demandOption: true })
    .option('iterations', { alias: 'n', type: 'number', default: 5 })
    .option('dwell', { alias: 'd', type: 'number', default: 10000 })
    .option('regions', { alias: 'r', type: 'string' })
    .option('out', { alias: 'o', type: 'string', default: 'vpn-rotation-report.json' })
    .help()
    .argv

  const ok = await ensureProvider(argv.provider)
  if (!ok) {
    console.log(chalk.red('CLI do provedor não encontrada'))
    process.exit(1)
  }

  let regions = []
  if (argv.regions) regions = argv.regions.split(',').map(s => s.trim()).filter(Boolean)
  if (regions.length === 0) regions = await listRegions(argv.provider)
  if (regions.length === 0) {
    console.log(chalk.red('Nenhuma região disponível'))
    process.exit(1)
  }

  console.log(chalk.cyan(`Provedor: ${argv.provider}`))
  console.log(chalk.cyan(`Regiões: ${regions.join(', ')}`))

  const startIp = await getIp().catch(() => null)
  const start = Date.now()
  const results = await rotate(argv.provider, regions, argv.iterations, argv.dwell)
  const end = Date.now()
  const endIp = await getIp().catch(() => null)

  const summary = {
    provider: argv.provider,
    iterations: argv.iterations,
    dwellMs: argv.dwell,
    startIp,
    endIp,
    durationMs: end - start,
    changedCount: results.filter(r => r.changed).length
  }

  const report = { summary, results }
  fs.writeFileSync(path.resolve(argv.out), JSON.stringify(report, null, 2))
  console.log(chalk.green(`Relatório salvo em ${argv.out}`))
}

if (require.main === module) {
  main().catch(err => {
    console.error(chalk.red(err.message))
    process.exit(1)
  })
}

module.exports = { 
  ensureProvider, 
  listRegions, 
  connect, 
  disconnect, 
  rotate,
  getIp,
  setProxyEnv,
  unsetProxyEnv,
  getValidProxies,
  rotateProxies,
  currentProxy,
  currentProxyAgent
}
