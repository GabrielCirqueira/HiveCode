<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261206173013 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE token_vinculacao (uuid VARCHAR(36) NOT NULL, usuario_id INT NOT NULL, hash_do_token VARCHAR(64) NOT NULL, expira_em DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', usado_em DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', criado_em DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', ip_de_criacao VARCHAR(64) NOT NULL, INDEX IDX_TOKEN_VINCULACAO_USUARIO (usuario_id, expira_em), UNIQUE INDEX UNIQ_TOKEN_VINCULACAO_HASH (hash_do_token), INDEX IDX_10239A17DB38439E (usuario_id), PRIMARY KEY(uuid)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE token_vinculacao ADD CONSTRAINT FK_10239A17DB38439E FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE token_vinculacao DROP FOREIGN KEY FK_10239A17DB38439E');
        $this->addSql('DROP TABLE token_vinculacao');
    }
}
