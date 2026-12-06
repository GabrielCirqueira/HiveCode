<?php

declare(strict_types=1);

namespace App\Command;

use App\Service\Dispositivo\LimparVinculacoesService;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;

#[AsCommand(
    name: 'hivecode:vinculacoes:limpar',
    description: 'Remove tokens de vinculação expirados e dispositivos revogados antigos.',
)]
final class LimparVinculacoesCommand extends Command
{
    public function __construct(
        private readonly LimparVinculacoesService $limparService,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this
            ->addOption('dias-tokens', null, InputOption::VALUE_REQUIRED, 'Dias de retenção para tokens expirados', '1')
            ->addOption('dias-revogados', null, InputOption::VALUE_REQUIRED, 'Dias de retenção para dispositivos revogados', '30');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);
        $diasTokens = max(0, (int) $input->getOption('dias-tokens'));
        $diasRevogados = max(1, (int) $input->getOption('dias-revogados'));

        $resultado = $this->limparService->executar($diasTokens, $diasRevogados);

        $io->success(sprintf(
            'Limpeza concluída: %d token(s) expirado(s) e %d dispositivo(s) revogado(s) removido(s).',
            $resultado['tokensRemovidos'],
            $resultado['dispositivosRemovidos'],
        ));

        return Command::SUCCESS;
    }
}
