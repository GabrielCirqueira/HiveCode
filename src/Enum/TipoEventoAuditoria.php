<?php

declare(strict_types=1);

namespace App\Enum;

enum TipoEventoAuditoria: string
{
    case LOGIN_SUCESSO = 'login_sucesso';
    case LOGIN_FALHA = 'login_falha';
    case CHAVE_CRIADA = 'chave_criada';
    case CHAVE_VERIFICADA = 'chave_verificada';
    case CHAVE_REMOVIDA = 'chave_removida';
    case CHAVES_ENTREGUES_DISPOSITIVO = 'chaves_entregues_dispositivo';
    case TOKEN_GERADO = 'token_gerado';
    case TOKEN_USADO = 'token_usado';
    case DISPOSITIVO_REVOGADO = 'dispositivo_revogado';
    case SEGREDOS_OCULTADOS_NA_INGESTAO = 'segredos_ocultados_na_ingestao';

    public function rotulo(): string
    {
        return match ($this) {
            self::LOGIN_SUCESSO => 'Entrada na conta',
            self::LOGIN_FALHA => 'Tentativa de entrada falhou',
            self::CHAVE_CRIADA => 'Chave salva no cofre',
            self::CHAVE_VERIFICADA => 'Chave verificada',
            self::CHAVE_REMOVIDA => 'Chave removida do cofre',
            self::CHAVES_ENTREGUES_DISPOSITIVO => 'Chaves sincronizadas pelo CLI',
            self::TOKEN_GERADO => 'Token de vinculação gerado',
            self::TOKEN_USADO => 'Dispositivo CLI vinculado',
            self::DISPOSITIVO_REVOGADO => 'Dispositivo revogado',
            self::SEGREDOS_OCULTADOS_NA_INGESTAO => 'Segredos ocultados na ingestão da sessão',
        };
    }
}
