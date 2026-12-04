import { describe, expect, it } from 'bun:test'
import { expandirArquivos } from '@/aplicacao/agente/expandirArquivos'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

describe('expandirArquivos', () => {
  it('retorna_texto_intacto_sem_referencias_e_ignora_emails', async () => {
    const fs = new SistemaDeArquivosFalso({ 'src/app.ts': 'export const ok = true' })

    const entrada = 'Envie para dev@empresa.com sem mencionar arquivos.'
    const resultado = await expandirArquivos(entrada, { sistemaDeArquivos: fs })

    expect(resultado).toBe(entrada)
  })

  it('expande_arquivo_sem_duplicar_e_limpa_pontuacao_final', async () => {
    const fs = new SistemaDeArquivosFalso({
      'src/pagamento/Cobranca.ts': 'export const cobrar = () => "chave-segredo-1234"',
    })

    const resultado = await expandirArquivos(
      'Explique @src/pagamento/Cobranca.ts. Confira novamente @src/pagamento/Cobranca.ts!',
      {
        sistemaDeArquivos: fs,
        segredos: ['chave-segredo-1234'],
      },
    )

    expect(resultado).toContain('<arquivo caminho="src/pagamento/Cobranca.ts">')
    expect(resultado).toContain('export const cobrar = () => "[REDIGIDO]"')
    expect(resultado.split('<arquivo caminho="src/pagamento/Cobranca.ts">')).toHaveLength(2)
  })

  it('expande_pastas_com_limite_de_arquivos_e_limite_total_de_caracteres', async () => {
    const fs = new SistemaDeArquivosFalso({
      'src/a.ts': 'a'.repeat(50),
      'src/b.ts': 'b'.repeat(50),
      'src/c.ts': 'c'.repeat(50),
      'src/.env': 'SEGREDO=1234',
    })

    const resultado = await expandirArquivos('Analise @src', {
      sistemaDeArquivos: fs,
      limiteDeArquivosPorPasta: 2,
      limiteTotalDeCaracteres: 70,
    })

    expect(resultado).toContain('<arquivo caminho="src/a.ts">')
    expect(resultado).toContain('<arquivo caminho="src/b.ts" truncado="true">')
    expect(resultado).toContain('pasta "src" truncada — exibidos 2 de 3 arquivos')
    expect(resultado).not.toContain('SEGREDO=1234')
  })

  it('avisa_quando_arquivo_nao_existe_esta_fora_da_raiz_ou_eh_env', async () => {
    const fs = new SistemaDeArquivosFalso({ '.env': 'KEY=abc' })

    const resultado = await expandirArquivos('Veja @nao-existe.ts @../fora.ts e @.env', {
      sistemaDeArquivos: fs,
    })

    expect(resultado).toContain('"@nao-existe.ts" não foi encontrado')
    expect(resultado).toContain('"@../fora.ts" está fora da raiz do projeto')
    expect(resultado).toContain('"@.env" bloqueada por segurança')
  })
})
