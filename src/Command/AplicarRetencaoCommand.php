<?php

declare(strict_types=1);

namespace App\Command;

use App\Service\Conta\AplicarRetencaoService;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;

#[AsCommand(
    name: 'hivecode:sessoes:aplicar-retencao',
    description: 'Apaga sessões antigas. Relatórios ficam até serem apagados.',
)]
final class AplicarRetencaoCommand extends Command
{
    public function __construct(
        private readonly AplicarRetencaoService $retencao,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addOption('dias', null, InputOption::VALUE_REQUIRED, 'Idade máxima da sessão', '30');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);
        $dias = (int) $input->getOption('dias');
        $apagadas = $this->retencao->executar($dias);
        $io->success(sprintf('%d sessão(ões) anterior(es) a %d dias foram apagadas.', $apagadas, $dias));

        return Command::SUCCESS;
    }
}
