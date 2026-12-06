import { describe, expect, it } from 'bun:test'
import { ehComandoSomenteLeitura } from '@/dominio/seguranca/ehComandoSomenteLeitura'

describe('ehComandoSomenteLeitura', () => {
  it('permite_comandos_compostos_de_leitura_e_bloqueia_escrita_ou_sensiveis', () => {
    expect(
      ehComandoSomenteLeitura(
        'git status | head -n 20; git branch --show-current && command -v bun',
      ),
    ).toBe(true)
    expect(ehComandoSomenteLeitura('git diff --stat && ls -la')).toBe(true)
    expect(ehComandoSomenteLeitura('php -l src/Controller/Sistema/HealthController.php')).toBe(true)

    expect(ehComandoSomenteLeitura('git status; rm -rf tmp')).toBe(false)
    expect(ehComandoSomenteLeitura('echo oi > arquivo.txt')).toBe(false)
    expect(ehComandoSomenteLeitura('git branch -D feat')).toBe(false)
    expect(ehComandoSomenteLeitura('cat .env')).toBe(false)
    expect(ehComandoSomenteLeitura('echo $(whoami)')).toBe(false)
    expect(ehComandoSomenteLeitura('make push')).toBe(false)
  })
})
