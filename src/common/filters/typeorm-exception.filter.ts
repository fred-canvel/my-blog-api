import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import { Response } from 'express';
import {
    EntityNotFoundError,
    QueryFailedError,
    TypeORMError,
} from 'typeorm';

/**
 * Códigos de error PostgreSQL relevantes.
 * Referencia: https://www.postgresql.org/docs/current/errcodes-appendix.html
 */
const PG_ERROR_CODES: Record<string, { status: number; message: string }> = {
    '23505': {
        status: HttpStatus.CONFLICT,
        message: 'Ya existe un registro con ese valor (violación de clave única)',
    },
    '23503': {
        status: HttpStatus.BAD_REQUEST,
        message: 'La operación viola una restricción de clave foránea',
    },
    '23502': {
        status: HttpStatus.BAD_REQUEST,
        message: 'Un campo obligatorio no puede ser nulo',
    },
    '23514': {
        status: HttpStatus.BAD_REQUEST,
        message: 'El valor no cumple con la restricción definida en la base de datos',
    },
    '22P02': {
        status: HttpStatus.BAD_REQUEST,
        message: 'Formato de dato inválido (por ejemplo, UUID incorrecto)',
    },
    '42P01': {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'La tabla referenciada no existe',
    },
};

@Catch(TypeORMError)
export class TypeOrmExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(TypeOrmExceptionFilter.name);

    catch(exception: TypeORMError, host: ArgumentsHost): void {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();

        let status = HttpStatus.INTERNAL_SERVER_ERROR;
        let message = 'Error interno de base de datos';
        let detail: string | undefined;

        // ── QueryFailedError: errores de SQL / restricciones ──────────────────
        if (exception instanceof QueryFailedError) {
            const err = exception as QueryFailedError & { code?: string; detail?: string };
            const pgError = err.code ? PG_ERROR_CODES[err.code] : undefined;

            if (pgError) {
                status = pgError.status;
                message = pgError.message;
                detail = err.detail;
            } else {
                message = 'Error en la consulta a la base de datos';
                detail = err.message;
            }

            this.logger.warn(
                `[QueryFailedError] code=${err.code ?? 'N/A'} — ${err.message}`,
            );
        }

        // ── EntityNotFoundError: findOneOrFail / findOneByOrFail ──────────────
        else if (exception instanceof EntityNotFoundError) {
            status = HttpStatus.NOT_FOUND;
            message = 'El recurso solicitado no fue encontrado';
            this.logger.warn(`[EntityNotFoundError] ${exception.message}`);
        }

        // ── Cualquier otro TypeORMError ───────────────────────────────────────
        else {
            this.logger.error(
                `[TypeORMError] ${exception.message}`,
                exception.stack,
            );
        }

        response.status(status).json({
            statusCode: status,
            error: HttpStatus[status],
            message,
            ...(detail && { detail }),
            timestamp: new Date().toISOString(),
        });
    }
}
