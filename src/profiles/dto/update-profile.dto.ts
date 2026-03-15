import { PartialType } from '@nestjs/mapped-types';

import { CreateProfileDto } from './create-profile.dto';

/**
 * Todos los campos de CreateProfileDto se vuelven opcionales automáticamente.
 * Reutiliza las mismas validaciones de class-validator del DTO base.
 */
export class UpdateProfileDto extends PartialType(CreateProfileDto) { }
