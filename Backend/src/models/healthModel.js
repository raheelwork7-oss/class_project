export function getHealthStatus() {
  return {
    status: 'ok',
    service: 'nexus-api',
    uptime: Math.floor(process.uptime()),
  }
}
