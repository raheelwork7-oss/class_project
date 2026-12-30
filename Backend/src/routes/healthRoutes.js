import { Router } from 'express'
import { readHealth } from '../controllers/healthController.js'

const router = Router()

router.get('/health', readHealth)

export default router
