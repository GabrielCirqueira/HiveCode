<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261206175357 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE preferencia_pool (uuid VARCHAR(36) NOT NULL, usuario_id INT NOT NULL, provedor_uuid VARCHAR(36) NOT NULL, modelo VARCHAR(160) NOT NULL, ordem INT NOT NULL, ligado TINYINT(1) NOT NULL, papeis JSON NOT NULL, privacidade_confirmada_em DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', atualizado_em DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', INDEX IDX_PREFERENCIA_POOL_USUARIO_ORDEM (usuario_id, ordem), UNIQUE INDEX UNIQ_PREFERENCIA_POOL_USUARIO_PROVEDOR (usuario_id, provedor_uuid), INDEX IDX_39CB4E8FDB38439E (usuario_id), INDEX IDX_39CB4E8F76B39F80 (provedor_uuid), PRIMARY KEY(uuid)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE preferencia_pool ADD CONSTRAINT FK_39CB4E8FDB38439E FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE preferencia_pool ADD CONSTRAINT FK_39CB4E8F76B39F80 FOREIGN KEY (provedor_uuid) REFERENCES provedor_catalogo (uuid) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE preferencia_pool DROP FOREIGN KEY FK_39CB4E8FDB38439E');
        $this->addSql('ALTER TABLE preferencia_pool DROP FOREIGN KEY FK_39CB4E8F76B39F80');
        $this->addSql('DROP TABLE preferencia_pool');
    }
}
