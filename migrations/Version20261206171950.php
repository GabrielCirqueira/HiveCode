<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261206171950 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE modelo_catalogo (uuid VARCHAR(36) NOT NULL, provedor_uuid VARCHAR(36) NOT NULL, id_do_modelo VARCHAR(160) NOT NULL, nome VARCHAR(160) NOT NULL, contexto INT NOT NULL, suporta_ferramentas TINYINT(1) NOT NULL, gratis TINYINT(1) NOT NULL, preco_entrada_por_milhao DOUBLE PRECISION DEFAULT NULL, preco_saida_por_milhao DOUBLE PRECISION DEFAULT NULL, nota_de_codigo DOUBLE PRECISION DEFAULT NULL, fonte_da_nota VARCHAR(180) DEFAULT NULL, INDEX IDX_9856C58E76B39F80 (provedor_uuid), PRIMARY KEY(uuid)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE provedor_catalogo (uuid VARCHAR(36) NOT NULL, slug VARCHAR(64) NOT NULL, nome VARCHAR(120) NOT NULL, url_cadastro VARCHAR(255) NOT NULL, url_chaves VARCHAR(255) NOT NULL, url_documentacao VARCHAR(255) NOT NULL, url_base_api VARCHAR(255) NOT NULL, formato VARCHAR(32) NOT NULL, plano VARCHAR(32) NOT NULL, limites_resumo VARCHAR(255) NOT NULL, reset_de_cota VARCHAR(80) NOT NULL, privacidade VARCHAR(32) NOT NULL, exige_cartao TINYINT(1) NOT NULL, exige_telefone TINYINT(1) NOT NULL, qualidade_para_codigo INT NOT NULL, padrao_da_chave VARCHAR(180) DEFAULT NULL, notas LONGTEXT NOT NULL, passo_apasso JSON NOT NULL, verificado_em DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', ativo TINYINT(1) NOT NULL, UNIQUE INDEX UNIQ_PROVEDOR_CATALOGO_SLUG (slug), PRIMARY KEY(uuid)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE modelo_catalogo ADD CONSTRAINT FK_9856C58E76B39F80 FOREIGN KEY (provedor_uuid) REFERENCES provedor_catalogo (uuid) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE modelo_catalogo DROP FOREIGN KEY FK_9856C58E76B39F80');
        $this->addSql('DROP TABLE modelo_catalogo');
        $this->addSql('DROP TABLE provedor_catalogo');
    }
}
