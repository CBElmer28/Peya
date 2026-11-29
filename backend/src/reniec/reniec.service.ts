import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';

export interface ReniecDniResponse {
  dni: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  fechaNacimiento: string;
}

const FIRST_NAMES = [
  'Carlos Alberto',
  'María Elena',
  'José Luis',
  'Ana Lucía',
  'Diego Alonso',
  'Valeria Nicole',
  'Jorge Luis',
  'Camila Sofía',
  'Mateo Alexander',
  'Claudia Patricia',
  'Gabriel Ignacio',
  'Andrea Paola',
  'Luis Fernando',
  'Daniela Fernanda',
  'Ricardo Andrés',
  'Luciana Belén',
  'Alejandro David',
  'Gabriela Beatriz',
  'Rodrigo Martín',
  'Paola Cristina',
  'Priscilla Fernanda',
  'Sebastián Leonardo',
  'Fiorella Stefania',
  'Eduardo Daniel',
  'Adriana Jimena',
  'Dario Cesar',
  'Elmer Bradley',
  'Alonso Miguel',
  'Karen Vanessa',
  'Renzo Paolo',
];

const LAST_NAMES = [
  'Quispe',
  'Flores',
  'Rodríguez',
  'Sánchez',
  'García',
  'Rojas',
  'Díaz',
  'Torres',
  'López',
  'Gonzales',
  'Pérez',
  'Vargas',
  'Mamani',
  'Chávez',
  'Mendoza',
  'Espinoza',
  'Castillo',
  'Huamán',
  'Romero',
  'Gutierrez',
  'Fernández',
  'Ruiz',
  'Navarro',
  'Salazar',
  'Morales',
  'Zambrano',
  'Caballero',
  'Cruz',
  'Valdivia',
  'Palomino',
];

const KNOWN_DNI_CATALOG: Record<string, Omit<ReniecDniResponse, 'dni'>> = {
  '48219032': {
    nombres: 'Ana Lucía',
    apellidoPaterno: 'Martínez',
    apellidoMaterno: 'Vega',
    fechaNacimiento: '14/01/1994',
  },
  '10203040': {
    nombres: 'Carlos Eduardo',
    apellidoPaterno: 'Ruiz',
    apellidoMaterno: 'Mendoza',
    fechaNacimiento: '03/02/1991',
  },
  '70809010': {
    nombres: 'Lucía Fernanda',
    apellidoPaterno: 'Fernández',
    apellidoMaterno: 'Castillo',
    fechaNacimiento: '21/02/1997',
  },
  '88888888': {
    nombres: 'Ana María',
    apellidoPaterno: 'Martínez',
    apellidoMaterno: 'Torres',
    fechaNacimiento: '11/04/1990',
  },
  '72918234': {
    nombres: 'Juan Carlos',
    apellidoPaterno: 'Pérez',
    apellidoMaterno: 'Gómez',
    fechaNacimiento: '18/07/1999',
  },
  '06031995': {
    nombres: 'Dario Cesar',
    apellidoPaterno: 'Zambrano',
    apellidoMaterno: 'López',
    fechaNacimiento: '06/03/1995',
  },
};

/** Devuelve el primer valor no vacio de la lista, o el valor por defecto. */
function firstNonEmpty(values: unknown[], fallback = ''): string {
  const found = values.find((value) => typeof value === 'string' && value.length > 0);
  return (found as string | undefined) ?? fallback;
}

/** Cada proveedor de RENIEC nombra distinto los campos: se toma el primero disponible. */
const RENIEC_FIELDS = {
  nombres: ['first_name', 'nombres', 'nombre', 'nombres_completos', 'nombre_completo'],
  apellidoPaterno: ['first_last_name', 'apellidoPaterno', 'apellido_paterno', 'paterno'],
  apellidoMaterno: ['second_last_name', 'apellidoMaterno', 'apellido_materno', 'materno'],
  fechaNacimiento: ['fechaNacimiento', 'fecha_nacimiento', 'birth_date'],
};

function pickField(data: Record<string, unknown>, keys: string[], fallback = ''): string {
  return firstNonEmpty(keys.map((key) => data[key]), fallback);
}

function unwrapReniecData(raw: any): Record<string, unknown> {
  const inner = raw?.data;
  const hasInner = typeof inner === 'object' && inner !== null && Object.keys(inner).length > 0;
  return hasInner ? inner : raw;
}

/** Normaliza la respuesta del proveedor; null si no trae ningun nombre. */
function parseReniecPerson(raw: any, dni: string): ReniecDniResponse | null {
  const data = unwrapReniecData(raw);
  const nombres = pickField(data, RENIEC_FIELDS.nombres);
  const apellidoPaterno = pickField(data, RENIEC_FIELDS.apellidoPaterno);
  const apellidoMaterno = pickField(data, RENIEC_FIELDS.apellidoMaterno);
  const fullName = firstNonEmpty([data.full_name, [nombres, apellidoPaterno, apellidoMaterno].filter(Boolean).join(' ')]);
  if (!nombres && !apellidoPaterno && !fullName) return null;
  return {
    dni,
    nombres: firstNonEmpty([nombres, fullName], 'Ciudadano'),
    apellidoPaterno,
    apellidoMaterno,
    fechaNacimiento: pickField(data, RENIEC_FIELDS.fechaNacimiento, '01/01/1995'),
  };
}

@Injectable()
export class ReniecService {
  private readonly logger = new Logger(ReniecService.name);

  constructor(private readonly usersService: UsersService) {}

  async lookupDni(dni: string): Promise<ReniecDniResponse> {
    const cleanDni = dni.trim();

    if (cleanDni.length !== 8 || !/^\d{8}$/.test(cleanDni)) {
      throw new BadRequestException('El DNI debe contener exactamente 8 dígitos numéricos.');
    }

    // 1. Verificar si ya existe en la base de datos de usuarios
    const check = await this.usersService.checkDni(cleanDni);
    if (check.exists) {
      throw new ConflictException({
        statusCode: 409,
        message: 'El DNI ingresado ya se encuentra registrado en BankHub.',
        userName: check.userName || 'Usuario Registrado',
      });
    }

    if (cleanDni === '00000000' || cleanDni === '99999999') {
      throw new NotFoundException('DNI no encontrado en el padrón de RENIEC.');
    }

    // 2. Si se ha configurado un TOKEN de API real de RENIEC (ej. apidni.com, apis.net.pe, decolecta, etc.)
    const apiToken = firstNonEmpty(
      [process.env.RENIEC_API_TOKEN, process.env.APIDNI_TOKEN, process.env.APIS_PERU_TOKEN],
    );

    const apiUrl = firstNonEmpty(
      [process.env.RENIEC_API_URL, process.env.DECOLECTA_API_URL],
      'https://api.decolecta.com/v1/reniec/dni?numero=',
    );

    // Sin token configurado no se consulta la API externa: se usa directamente el padron local.
    try {
      if (!apiToken) throw new Error('RENIEC_API_TOKEN no configurado');
      const res = await fetch(`${apiUrl}${cleanDni}`, {
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const person = parseReniecPerson((await res.json()) as any, cleanDni);
        if (person) {
          this.logger.log(`Consulta RENIEC en vivo exitosa para DNI ${cleanDni} vía API externa`);
          return person;
        }
      }
    } catch (err) {
      this.logger.warn(`Error consultando API externa de RENIEC: ${err}. Usando padrón.`);
    }

    // 3. Si coincide con nuestro catálogo conocido
    if (KNOWN_DNI_CATALOG[cleanDni]) {
      const entry = KNOWN_DNI_CATALOG[cleanDni];
      return {
        dni: cleanDni,
        ...entry,
      };
    }

    // 4. Generador determinístico realista basado en el número de DNI
    // Garantiza que cada DNI único siempre genere exactamente la misma persona peruana
    const num = parseInt(cleanDni, 10);
    const firstNameIdx = num % FIRST_NAMES.length;
    const lastName1Idx = (Math.floor(num / 13) + 7) % LAST_NAMES.length;
    let lastName2Idx = (Math.floor(num / 97) + 11) % LAST_NAMES.length;
    if (lastName1Idx === lastName2Idx) {
      lastName2Idx = (lastName2Idx + 3) % LAST_NAMES.length;
    }

    const day = (num % 28) + 1;
    const month = (Math.floor(num / 100) % 12) + 1;
    const year = 1970 + (num % 35); // 1970 a 2005

    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const fechaNacimiento = `${pad(day)}/${pad(month)}/${year}`;

    return {
      dni: cleanDni,
      nombres: FIRST_NAMES[firstNameIdx],
      apellidoPaterno: LAST_NAMES[lastName1Idx],
      apellidoMaterno: LAST_NAMES[lastName2Idx],
      fechaNacimiento,
    };
  }
}
