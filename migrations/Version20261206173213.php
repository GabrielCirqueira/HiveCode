<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261206173213 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE dispositivo (uuid VARCHAR(36) NOT NULL, usuario_id INT NOT NULL, nome VARCHAR(120) NOT NULL, sistema VARCHAR(80) NOT NULL, versao_do_cli VARCHAR(32) NOT NULL, hash_da_credencial VARCHAR(64) NOT NULL, prefixo_visivel VARCHAR(12) NOT NULL, ultimo_acesso_em DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', ultimo_ip VARCHAR(64) DEFAULT NULL, criado_em DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', revogado_em DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', INDEX IDX_DISPOSITIVO_USUARIO_REVOGADO (usuario_id, revogado_em), UNIQUE INDEX UNIQ_DISPOSITIVO_HASH_CREDENCIAL (hash_da_credencial), INDEX IDX_A05F26EEDB38439E (usuario_id), PRIMARY KEY(uuid)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE dispositivo ADD CONSTRAINT FK_A05F26EEDB38439E FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE dispositivo DROP FOREIGN KEY FK_A05F26EEDB38439E');
        $this->addSql('DROP TABLE dispositivo');
    }
}
