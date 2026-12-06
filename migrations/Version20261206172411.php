<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261206172411 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE chave_provedor (uuid VARCHAR(36) NOT NULL, usuario_id INT NOT NULL, provedor_uuid VARCHAR(36) NOT NULL, rotulo VARCHAR(120) NOT NULL, texto_cifrado LONGTEXT NOT NULL, nonce VARCHAR(64) NOT NULL, id_da_chave_mestra VARCHAR(32) NOT NULL, ultimos_quatro VARCHAR(4) NOT NULL, estado VARCHAR(32) NOT NULL, ultima_mensagem_verificacao VARCHAR(255) DEFAULT NULL, verificada_em DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', criado_em DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', removida_em DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', INDEX IDX_CHAVE_USUARIO_REMOVIDA (usuario_id, removida_em), INDEX IDX_D6DD885DB38439E (usuario_id), INDEX IDX_D6DD88576B39F80 (provedor_uuid), PRIMARY KEY(uuid)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE chave_provedor ADD CONSTRAINT FK_D6DD885DB38439E FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE chave_provedor ADD CONSTRAINT FK_D6DD88576B39F80 FOREIGN KEY (provedor_uuid) REFERENCES provedor_catalogo (uuid) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE chave_provedor DROP FOREIGN KEY FK_D6DD885DB38439E');
        $this->addSql('ALTER TABLE chave_provedor DROP FOREIGN KEY FK_D6DD88576B39F80');
        $this->addSql('DROP TABLE chave_provedor');
    }
}
