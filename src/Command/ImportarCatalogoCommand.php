<?php

declare(strict_types=1);

namespace App\Command;

use App\Service\Catalogo\ImportarCatalogoService;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;

#[AsCommand(
    name: 'hivecode:catalogo:importar',
    description: 'Importa ou atualiza o catálogo público de provedores e modelos a partir de documentation/catalogo/provedores.json.',
)]
final class ImportarCatalogoCommand extends Command
{
    public function __construct(
        private readonly ImportarCatalogoService $importarCatalogoService,
    ) {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);
        $resultado = $this->importarCatalogoService->executar();

        $io->success(sprintf(
            'Catálogo sincronizado: %d criado(s), %d atualizado(s), %d modelo(s).',
            $resultado->criados(),
            $resultado->atualizados(),
            $resultado->totalModelos(),
        ));

        return Command::SUCCESS;
    }
}
