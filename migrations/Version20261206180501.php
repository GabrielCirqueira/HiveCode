<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261206180501 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE evento_auditoria (uuid VARCHAR(36) NOT NULL, usuario_id INT DEFAULT NULL, dispositivo_uuid VARCHAR(36) DEFAULT NULL, tipo VARCHAR(48) NOT NULL, detalhe VARCHAR(180) DEFAULT NULL, ip VARCHAR(64) NOT NULL, ocorrido_em DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', INDEX IDX_EVENTO_AUDITORIA_USUARIO_DATA (usuario_id, ocorrido_em), INDEX IDX_EVENTO_AUDITORIA_TIPO (tipo), INDEX IDX_925387B3DB38439E (usuario_id), INDEX IDX_925387B357007C85 (dispositivo_uuid), PRIMARY KEY(uuid)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE evento_auditoria ADD CONSTRAINT FK_925387B3DB38439E FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE evento_auditoria ADD CONSTRAINT FK_925387B357007C85 FOREIGN KEY (dispositivo_uuid) REFERENCES dispositivo (uuid) ON DELETE SET NULL');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE evento_auditoria DROP FOREIGN KEY FK_925387B3DB38439E');
        $this->addSql('ALTER TABLE evento_auditoria DROP FOREIGN KEY FK_925387B357007C85');
        $this->addSql('DROP TABLE evento_auditoria');
    }
}
