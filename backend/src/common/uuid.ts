import { NotFoundException } from '@nestjs/common';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: string): boolean => UUID_RE.test(value);

/** Un id con formato invalido no puede existir: se responde 404 sin consultar la base de datos. */
export function assertUuid(value: string, notFoundMessage: string): void {
  if (!isUuid(value)) throw new NotFoundException(notFoundMessage);
}
