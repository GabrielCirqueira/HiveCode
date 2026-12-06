<?php

declare(strict_types=1);

namespace App\Service\Conta;

use App\Entity\Usuario;
use Doctrine\DBAL\Connection;
use Doctrine\ORM\EntityManagerInterface;

final class ExportarDadosService
{
    public function __construct(
        private readonly EntityManagerInterface $em,
    ) {
    }

    /** @return array<string, mixed> */
    public function executar(Usuario $usuario): array
    {
        $conn = $this->em->getConnection();
        $id = $this->idDoUsuario($conn, $usuario->uuid());

        return [
            'conta' => ['uuid' => $usuario->uuid(), 'email' => $usuario->email()],
            'sessoes' => $this->sessoes($conn, $id),
            'relatorios' => $this->relatorios($conn, $id),
        ];
    }

    private function idDoUsuario(Connection $conn, string $uuid): int
    {
        $id = $conn->fetchOne('SELECT id FROM usuario WHERE uuid = :uuid', ['uuid' => $uuid]);

        return (int) $id;
    }

    /** @return list<array<string, mixed>> */
    private function sessoes(Connection $conn, int $id): array
    {
        /** @var list<array<string, mixed>> $sessoes */
        $sessoes = $conn->fetchAllAssociative(
            'SELECT uuid, id_local, titulo, projeto, iniciada_em, encerrada_em, estado, origem '
            . 'FROM sessao_remota WHERE usuario_id = :id',
            ['id' => $id],
        );
        foreach ($sessoes as $indice => $sessao) {
            $sessoes[$indice]['eventos'] = $this->eventos($conn, (string) $sessao['uuid']);
        }

        return $sessoes;
    }

    /** @return list<array<string, mixed>> */
    private function eventos(Connection $conn, string $sessao): array
    {
        /** @var list<array<string, mixed>> $eventos */
        $eventos = $conn->fetchAllAssociative(
            'SELECT sequencia, instante, tipo, dados FROM evento_de_sessao '
            . 'WHERE sessao_uuid = :sessao ORDER BY sequencia',
            ['sessao' => $sessao],
        );
        foreach ($eventos as $indice => $evento) {
            $eventos[$indice]['dados'] = $this->json($evento['dados']);
        }

        return $eventos;
    }

    /** @return list<array<string, mixed>> */
    private function relatorios(Connection $conn, int $id): array
    {
        /** @var list<array<string, mixed>> $relatorios */
        $relatorios = $conn->fetchAllAssociative(
            'SELECT uuid, sessao_uuid, titulo, nota, estado, causa, evento_em_foco, resumo, criado_em '
            . 'FROM relatorio_de_sessao WHERE usuario_id = :id',
            ['id' => $id],
        );
        foreach ($relatorios as $indice => $relatorio) {
            $relatorios[$indice]['resumo'] = $this->json($relatorio['resumo']);
            $relatorios[$indice]['anotacoes'] = $conn->fetchAllAssociative(
                'SELECT texto, sequencia_do_evento, criado_em FROM anotacao_de_relatorio WHERE relatorio_uuid = :id',
                ['id' => $relatorio['uuid']],
            );
        }

        return $relatorios;
    }

    private function json(mixed $valor): mixed
    {
        if (!is_string($valor)) {
            return $valor;
        }
        try {
            return json_decode($valor, true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            return $valor;
        }
    }
}
