import { getHealthStatus } from '../models/healthModel.js'

export function readHealth(_request, response) {
  response.json(getHealthStatus())
}
