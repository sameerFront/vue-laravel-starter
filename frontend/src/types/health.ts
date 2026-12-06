export type ServiceStatus = 'ok' | 'down'

export interface HealthResponse {
  status: ServiceStatus
  services: {
    database: ServiceStatus
    redis: ServiceStatus
  }
}
