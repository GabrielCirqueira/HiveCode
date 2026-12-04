import type { Relogio } from '@/portas/sistema/Relogio'

export class RelogioDoSistema implements Relogio {
  agora(): Date {
    return new Date()
  }

  agoraEmMilissegundos(): number {
    return Date.now()
  }

  agoraEmIsoUtc(): string {
    return new Date().toISOString()
  }
}
