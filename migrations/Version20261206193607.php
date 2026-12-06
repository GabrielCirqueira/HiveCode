<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261206193607 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE evento_de_sessao (uuid VARCHAR(36) NOT NULL, sessao_uuid VARCHAR(36) NOT NULL, sequencia INT NOT NULL, instante DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', tipo VARCHAR(40) NOT NULL, dados JSON NOT NULL, bytes INT NOT NULL, INDEX IDX_EVENTO_SESSAO_TIPO (tipo), UNIQUE INDEX UNIQ_EVENTO_SESSAO_SEQUENCIA (sessao_uuid, sequencia), INDEX IDX_C5BAB8AF4E630E37 (sessao_uuid), PRIMARY KEY(uuid)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE sessao_remota (uuid VARCHAR(36) NOT NULL, usuario_id INT NOT NULL, dispositivo_uuid VARCHAR(36) NOT NULL, id_local VARCHAR(80) NOT NULL, titulo VARCHAR(180) DEFAULT NULL, projeto VARCHAR(180) DEFAULT NULL, iniciada_em DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', encerrada_em DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', estado VARCHAR(16) NOT NULL, provedores_usados JSON NOT NULL, total_de_eventos INT NOT NULL, tokens INT NOT NULL, bytes_armazenados INT NOT NULL, origem VARCHAR(16) NOT NULL, INDEX IDX_SESSAO_USUARIO_INICIO (usuario_id, iniciada_em), UNIQUE INDEX UNIQ_SESSAO_DISPOSITIVO_LOCAL (dispositivo_uuid, id_local), INDEX IDX_B952E31FDB38439E (usuario_id), INDEX IDX_B952E31F57007C85 (dispositivo_uuid), PRIMARY KEY(uuid)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE evento_de_sessao ADD CONSTRAINT FK_C5BAB8AF4E630E37 FOREIGN KEY (sessao_uuid) REFERENCES sessao_remota (uuid) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE sessao_remota ADD CONSTRAINT FK_B952E31FDB38439E FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE sessao_remota ADD CONSTRAINT FK_B952E31F57007C85 FOREIGN KEY (dispositivo_uuid) REFERENCES dispositivo (uuid) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE evento_de_sessao DROP FOREIGN KEY FK_C5BAB8AF4E630E37');
        $this->addSql('ALTER TABLE sessao_remota DROP FOREIGN KEY FK_B952E31FDB38439E');
        $this->addSql('ALTER TABLE sessao_remota DROP FOREIGN KEY FK_B952E31F57007C85');
        $this->addSql('DROP TABLE evento_de_sessao');
        $this->addSql('DROP TABLE sessao_remota');
    }
}
