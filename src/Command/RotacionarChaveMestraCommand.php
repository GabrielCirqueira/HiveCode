<?php

declare(strict_types=1);

namespace App\Command;

use App\Service\Cofre\RotacionarChaveMestraService;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;

#[AsCommand(
    name: 'hivecode:cofre:rotacionar-chave-mestra',
    description: 'Recifra todas as chaves ativas do cofre usando uma nova HIVECODE_CHAVE_MESTRA.',
)]
final class RotacionarChaveMestraCommand extends Command
{
    public function __construct(
        private readonly RotacionarChaveMestraService $rotacionarService,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this
            ->addOption('chave-antiga', null, InputOption::VALUE_REQUIRED, 'Chave mestra atual em base64 (32 bytes)')
            ->addOption('chave-nova', null, InputOption::VALUE_REQUIRED, 'Nova chave mestra em base64 (32 bytes)');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);
        $chaveAntiga = $input->getOption('chave-antiga');
        $chaveNova = $input->getOption('chave-nova');

        if (!is_string($chaveAntiga) || '' === trim($chaveAntiga)) {
            $chaveAntiga = (string) $io->askHidden('Informe a chave mestra atual (base64)');
        }
        if (!is_string($chaveNova) || '' === trim($chaveNova)) {
            $chaveNova = (string) $io->askHidden('Informe a nova chave mestra (base64)');
        }

        $total = $this->rotacionarService->executar($chaveAntiga, $chaveNova);

        $io->success(sprintf(
            '%d chave(s) recifrada(s) com sucesso. Atualize HIVECODE_CHAVE_MESTRA no .env e reinicie o serviço.',
            $total,
        ));

        return Command::SUCCESS;
    }
}
