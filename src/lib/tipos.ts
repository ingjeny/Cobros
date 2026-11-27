import type { Frecuencia, SeguroModo, SeguroTipo, TipoInteres } from "./calculo";

export type Rol = "admin" | "cobrador";

export interface Empresa {
  id: string;
  nombre: string;
  moneda: string;
  zona_horaria: string;
  tipo_interes_defecto: TipoInteres;
  porcentaje_defecto: number;
  seguro_tipo_defecto: SeguroTipo;
  seguro_valor_defecto: number;
  seguro_modo_defecto: SeguroModo;
  cuotas_defecto: number;
  frecuencia_defecto: Frecuencia;
  saltar_domingos: boolean;
  redondeo: number;
  prestamos_requieren_aprobacion: boolean;
}

export interface Usuario {
  id: string;
  empresa_id: string;
  nombre: string;
  usuario: string;
  telefono: string | null;
  rol: Rol;
  activo: boolean;
}

export interface Ruta {
  id: string;
  nombre: string;
  cobrador_id: string | null;
  activa: boolean;
}

export type Calificacion = "nuevo" | "bueno" | "regular" | "moroso";

export interface Cliente {
  id: string;
  ruta_id: string;
  nombre: string;
  documento: string | null;
  telefono: string | null;
  whatsapp: string | null;
  direccion: string | null;
  negocio: string | null;
  referencias: string | null;
  orden_visita: number;
  calificacion: Calificacion;
  notas: string | null;
  activo: boolean;
  created_at: string;
}

export type EstadoPrestamo = "pendiente" | "activo" | "pagado" | "anulado";

export interface Prestamo {
  id: string;
  cliente_id: string;
  monto: number;
  tipo_interes: TipoInteres;
  porcentaje: number;
  interes: number;
  seguro_tipo: SeguroTipo;
  seguro_valor: number;
  seguro: number;
  seguro_modo: SeguroModo;
  entregado: number;
  total_pagar: number;
  pagado: number;
  num_cuotas: number;
  frecuencia: Frecuencia;
  fecha_inicio: string;
  saltar_domingos: boolean;
  estado: EstadoPrestamo;
  fecha_desembolso: string | null;
  fecha_pagado: string | null;
  notas: string | null;
  creado_por: string | null;
  created_at: string;
}

export interface CuotaRow {
  id: string;
  numero: number;
  fecha: string;
  valor: number;
  pagado: number;
  estado: "pendiente" | "parcial" | "pagada";
}

export interface Pago {
  id: string;
  fecha: string;
  fecha_hora: string;
  monto: number;
  nota: string | null;
  usuario_id: string | null;
  anulado: boolean;
  motivo_anulacion: string | null;
}

export interface ItemListaDia {
  prestamo_id: string;
  cliente_id: string;
  cliente_nombre: string;
  telefono: string | null;
  direccion: string | null;
  negocio: string | null;
  ruta_id: string;
  ruta_nombre: string;
  orden_visita: number;
  valor_cuota: number | null;
  cuota_hoy: number;
  atrasado: number;
  cuotas_atrasadas: number;
  dias_atraso: number;
  saldo: number;
  pagado_hoy: number;
  no_pago_hoy: string | null;
}

export interface ResumenCaja {
  base: number;
  cobrado: number;
  prestado: number;
  gastos: number;
  esperado: number;
  estado: "abierta" | "cerrada" | "cuadrada";
  entregado: number | null;
  diferencia: number | null;
}

/** Resultado que devuelven las acciones de formularios. */
export interface EstadoAccion {
  ok?: boolean;
  error?: string;
  mensaje?: string;
  /** Cambia en cada éxito; sirve para limpiar formularios. */
  marca?: number;
}
