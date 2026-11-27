// Cálculo de préstamos: interés, seguro y plan de cuotas.
// Todo el dinero se maneja en enteros (pesos, sin decimales).

export type Frecuencia = "diaria" | "semanal" | "quincenal" | "mensual";
export type TipoInteres = "total" | "periodo";
export type SeguroTipo = "ninguno" | "fijo" | "porcentaje";
export type SeguroModo = "descontado" | "sumado";

export interface ParametrosPrestamo {
  monto: number;
  tipoInteres: TipoInteres;
  /** "total": % sobre el monto. "periodo": % mensual. */
  porcentaje: number;
  seguroTipo: SeguroTipo;
  /** Valor fijo en pesos, o porcentaje del monto. */
  seguroValor: number;
  seguroModo: SeguroModo;
  numCuotas: number;
  frecuencia: Frecuencia;
  /** Fecha del desembolso (YYYY-MM-DD). La primera cuota es el siguiente día de cobro. */
  fechaInicio: string;
  saltarDomingos: boolean;
  /** Fechas YYYY-MM-DD en las que no se cobra. */
  festivos?: string[];
  /** Redondeo de la cuota (100 = a la centena). */
  redondeo?: number;
}

export interface Cuota {
  numero: number;
  fecha: string;
  valor: number;
}

export interface ResultadoPrestamo {
  interes: number;
  seguro: number;
  entregado: number;
  totalPagar: number;
  valorCuota: number;
  cuotas: Cuota[];
  fechaFin: string;
}

export const FRECUENCIAS: Record<Frecuencia, { etiqueta: string; dias: number }> = {
  diaria: { etiqueta: "Diaria", dias: 1 },
  semanal: { etiqueta: "Semanal", dias: 7 },
  quincenal: { etiqueta: "Quincenal", dias: 15 },
  mensual: { etiqueta: "Mensual", dias: 30 },
};

// ---------- Fechas (YYYY-MM-DD, sin zona horaria) ----------

function aFecha(iso: string): Date {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function aIso(f: Date): string {
  return f.toISOString().slice(0, 10);
}

export function sumarDias(iso: string, dias: number): string {
  const f = aFecha(iso);
  f.setUTCDate(f.getUTCDate() + dias);
  return aIso(f);
}

export function sumarMeses(iso: string, meses: number): string {
  const f = aFecha(iso);
  const dia = f.getUTCDate();
  f.setUTCDate(1);
  f.setUTCMonth(f.getUTCMonth() + meses);
  const ultimo = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() + 1, 0)).getUTCDate();
  f.setUTCDate(Math.min(dia, ultimo));
  return aIso(f);
}

export function esDomingo(iso: string): boolean {
  return aFecha(iso).getUTCDay() === 0;
}

/** Fecha de hoy (YYYY-MM-DD) en una zona horaria. */
export function hoyEn(zona = "America/Bogota", ahora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: zona,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ahora);
}

/** Mueve la fecha hacia adelante hasta un día en que sí se cobra. */
function diaHabil(iso: string, saltarDomingos: boolean, festivos: Set<string>): string {
  let f = iso;
  for (let i = 0; i < 31; i++) {
    if ((saltarDomingos && esDomingo(f)) || festivos.has(f)) {
      f = sumarDias(f, 1);
    } else {
      return f;
    }
  }
  return f;
}

/** Genera las fechas de cobro a partir de la fecha de desembolso. */
export function generarFechas(
  fechaInicio: string,
  numCuotas: number,
  frecuencia: Frecuencia,
  saltarDomingos: boolean,
  festivos: string[] = [],
): string[] {
  const libres = new Set(festivos);
  const fechas: string[] = [];

  if (frecuencia === "diaria") {
    let f = fechaInicio;
    while (fechas.length < numCuotas) {
      f = diaHabil(sumarDias(f, 1), saltarDomingos, libres);
      fechas.push(f);
    }
    return fechas;
  }

  // Semanal, quincenal y mensual: se calcula la fecha teórica desde el inicio
  // y solo se corre si cae en un día sin cobro (no se acumula el corrimiento).
  for (let i = 1; i <= numCuotas; i++) {
    const teorica =
      frecuencia === "mensual"
        ? sumarMeses(fechaInicio, i)
        : sumarDias(fechaInicio, FRECUENCIAS[frecuencia].dias * i);
    fechas.push(diaHabil(teorica, saltarDomingos, libres));
  }
  return fechas;
}

// ---------- Dinero ----------

export function calcularSeguro(monto: number, tipo: SeguroTipo, valor: number): number {
  if (tipo === "fijo") return Math.round(valor);
  if (tipo === "porcentaje") return Math.round((monto * valor) / 100);
  return 0;
}

export function calcularInteres(
  monto: number,
  tipo: TipoInteres,
  porcentaje: number,
  numCuotas: number,
  frecuencia: Frecuencia,
): number {
  if (tipo === "total") return Math.round((monto * porcentaje) / 100);
  // Porcentaje mensual por la duración del préstamo en meses (meses de 30 días).
  const meses = (numCuotas * FRECUENCIAS[frecuencia].dias) / 30;
  return Math.round((monto * porcentaje * meses) / 100);
}

/** Divide el total en cuotas redondeadas; la última cuota ajusta la diferencia. */
export function dividirEnCuotas(total: number, numCuotas: number, redondeo = 100): number[] {
  if (numCuotas <= 1) return [total];
  const r = Math.max(1, redondeo);
  let base = Math.round(total / numCuotas / r) * r;
  // Si el redondeo deja la última cuota en cero o negativa, se redondea hacia abajo.
  if (total - base * (numCuotas - 1) <= 0) base = Math.floor(total / numCuotas / r) * r;
  if (base <= 0) base = Math.floor(total / numCuotas);
  const valores = Array(numCuotas - 1).fill(base);
  valores.push(total - base * (numCuotas - 1));
  return valores;
}

export function validarParametros(p: ParametrosPrestamo): string | null {
  if (!Number.isFinite(p.monto) || p.monto <= 0) return "El monto debe ser mayor a cero";
  if (!Number.isInteger(p.numCuotas) || p.numCuotas < 1) return "El número de cuotas debe ser al menos 1";
  if (p.numCuotas > 400) return "Máximo 400 cuotas";
  if (!Number.isFinite(p.porcentaje) || p.porcentaje < 0) return "El porcentaje no puede ser negativo";
  if (!Number.isFinite(p.seguroValor) || p.seguroValor < 0) return "El seguro no puede ser negativo";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.fechaInicio)) return "Fecha de inicio inválida";
  if (!(p.frecuencia in FRECUENCIAS)) return "Frecuencia inválida";
  const seguro = calcularSeguro(p.monto, p.seguroTipo, p.seguroValor);
  if (p.seguroModo === "descontado" && seguro >= p.monto) return "El seguro no puede ser mayor o igual al monto";
  return null;
}

export function calcularPrestamo(p: ParametrosPrestamo): ResultadoPrestamo {
  const error = validarParametros(p);
  if (error) throw new Error(error);

  const monto = Math.round(p.monto);
  const interes = calcularInteres(monto, p.tipoInteres, p.porcentaje, p.numCuotas, p.frecuencia);
  const seguro = calcularSeguro(monto, p.seguroTipo, p.seguroValor);
  const entregado = p.seguroModo === "descontado" ? monto - seguro : monto;
  const totalPagar = monto + interes + (p.seguroModo === "sumado" ? seguro : 0);

  const valores = dividirEnCuotas(totalPagar, p.numCuotas, p.redondeo ?? 100);
  const fechas = generarFechas(p.fechaInicio, p.numCuotas, p.frecuencia, p.saltarDomingos, p.festivos);
  const cuotas = valores.map((valor, i) => ({ numero: i + 1, fecha: fechas[i], valor }));

  return {
    interes,
    seguro,
    entregado,
    totalPagar,
    valorCuota: valores[0],
    cuotas,
    fechaFin: fechas[fechas.length - 1],
  };
}
