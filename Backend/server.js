import 'dotenv/config'
import app from './src/app.js'
import connectDatabase from './src/config/database.js'

const port = Number(process.env.PORT) || 3001

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must contain at least 32 characters')
}

try {
  await connectDatabase()
  app.listen(port, () => {
    console.log(`Course Management API listening on http://localhost:${port}`)
  })
} catch {
  console.error('Server startup failed; verify MongoDB configuration and network access.')
  process.exitCode = 1
}
