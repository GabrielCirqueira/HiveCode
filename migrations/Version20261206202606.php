<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261206202606 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE anotacao_de_relatorio (uuid VARCHAR(36) NOT NULL, relatorio_uuid VARCHAR(36) NOT NULL, sequencia_do_evento INT DEFAULT NULL, texto LONGTEXT NOT NULL, criado_em DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', INDEX IDX_ANOTACAO_RELATORIO (relatorio_uuid), PRIMARY KEY(uuid)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE relatorio_de_sessao (uuid VARCHAR(36) NOT NULL, usuario_id INT NOT NULL, sessao_uuid VARCHAR(36) NOT NULL, titulo VARCHAR(180) NOT NULL, nota LONGTEXT DEFAULT NULL, estado VARCHAR(20) NOT NULL, causa VARCHAR(20) DEFAULT NULL, evento_em_foco INT DEFAULT NULL, resumo JSON NOT NULL, criado_em DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', resolvido_em DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', INDEX IDX_RELATORIO_USUARIO_CRIADO (usuario_id, criado_em), UNIQUE INDEX UNIQ_RELATORIO_SESSAO (sessao_uuid), INDEX IDX_835DF04DB38439E (usuario_id), PRIMARY KEY(uuid)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE anotacao_de_relatorio ADD CONSTRAINT FK_501C863B4A9D9170 FOREIGN KEY (relatorio_uuid) REFERENCES relatorio_de_sessao (uuid) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE relatorio_de_sessao ADD CONSTRAINT FK_835DF04DB38439E FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE relatorio_de_sessao ADD CONSTRAINT FK_835DF044E630E37 FOREIGN KEY (sessao_uuid) REFERENCES sessao_remota (uuid) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE anotacao_de_relatorio DROP FOREIGN KEY FK_501C863B4A9D9170');
        $this->addSql('ALTER TABLE relatorio_de_sessao DROP FOREIGN KEY FK_835DF04DB38439E');
        $this->addSql('ALTER TABLE relatorio_de_sessao DROP FOREIGN KEY FK_835DF044E630E37');
        $this->addSql('DROP TABLE anotacao_de_relatorio');
        $this->addSql('DROP TABLE relatorio_de_sessao');
    }
}
