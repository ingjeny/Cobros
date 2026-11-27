"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireSesion } from "@/lib/sesion";
import { calcularPrestamo, type Frecuencia, type ParametrosPrestamo, type SeguroModo, type SeguroTipo, type TipoInteres } from "@/lib/calculo";
import { leerDecimal, leerEntero, texto, traducirError } from "@/lib/formato";
import type { EstadoAccion, Prestamo } from "@/lib/tipos";

async function festivosDesde(supabase: Awaited<ReturnType<typeof requireSesion>>["supabase"], desde: string) {
  const { data } = await supabase.from("festivos").select("fecha").gte("fecha", desde);
  return (data ?? []).map((f) => f.fecha as string);
}

function cuotasJson(cuotas: { numero: number; fecha: string; valor: number }[]) {
  return cuotas.map((c) => ({ numero: c.numero, fecha: c.fecha, valor: c.valor }));
}

/** Crea un préstamo. Los valores se recalculan aquí en el servidor; no se confía en el navegador. */
export async function crearPrestamo(_: EstadoAccion | null, form: FormData): Promise<EstadoAccion> {
  const { supabase, empresa, esAdmin, hoy } = await requireSesion();

  const clienteId = String(form.get("cliente_id") ?? "");
  const fechaInicio = esAdmin ? String(form.get("fecha_inicio") || hoy) : hoy;
  const p: ParametrosPrestamo = {
    monto: leerEntero(form.get("monto")),
    tipoInteres: String(form.get("tipo_interes")) as TipoInteres,
    porcentaje: leerDecimal(form.get("porcentaje")),
    seguroTipo: String(form.get("seguro_tipo")) as SeguroTipo,
    seguroValor: form.get("seguro_tipo") === "ninguno" ? 0 : leerDecimal(form.get("seguro_valor")),
    seguroModo: String(form.get("seguro_modo")) as SeguroModo,
    numCuotas: leerEntero(form.get("num_cuotas")),
    frecuencia: String(form.get("frecuencia")) as Frecuencia,
    fechaInicio,
    saltarDomingos: form.get("saltar_domingos") === "on",
    redondeo: empresa.redondeo,
  };
  if (!["total", "periodo"].includes(p.tipoInteres)) return { error: "Tipo de interés inválido" };
  if (!["ninguno", "fijo", "porcentaje"].includes(p.seguroTipo)) return { error: "Tipo de seguro inválido" };
  if (!["descontado", "sumado"].includes(p.seguroModo)) return { error: "Modo de seguro inválido" };

  let r;
  try {
    r = calcularPrestamo({ ...p, festivos: await festivosDesde(supabase, fechaInicio) });
  } catch (e) {
    return { error: (e as Error).message };
  }

  const { data: id, error } = await supabase.rpc("crear_prestamo", {
    p: {
      cliente_id: clienteId,
      monto: p.monto,
      tipo_interes: p.tipoInteres,
      porcentaje: p.porcentaje,
      interes: r.interes,
      seguro_tipo: p.seguroTipo,
      seguro_valor: p.seguroValor,
      seguro: r.seguro,
      seguro_modo: p.seguroModo,
      entregado: r.entregado,
      total_pagar: r.totalPagar,
      num_cuotas: p.numCuotas,
      frecuencia: p.frecuencia,
      fecha_inicio: fechaInicio,
      saltar_domingos: p.saltarDomingos,
      notas: texto(form.get("notas")),
    },
    p_cuotas: cuotasJson(r.cuotas),
  });
  if (error) return { error: traducirError(error.message) };

  revalidatePath("/hoy");
  revalidatePath("/prestamos");
  revalidatePath(`/clientes/${clienteId}`);
  redirect(`/prestamos/${id}`);
}

/** El admin aprueba un préstamo pendiente; las cuotas empiezan a contar desde hoy. */
export async function aprobarPrestamo(prestamoId: string): Promise<EstadoAccion> {
  const { supabase, empresa, hoy } = await requireAdmin();
  const { data } = await supabase.from("prestamos").select("*").eq("id", prestamoId).single();
  const pr = data as Prestamo | null;
  if (!pr) return { error: "Préstamo no encontrado" };

  const r = calcularPrestamo({
    monto: pr.monto,
    tipoInteres: pr.tipo_interes,
    porcentaje: Number(pr.porcentaje),
    seguroTipo: pr.seguro_tipo,
    seguroValor: Number(pr.seguro_valor),
    seguroModo: pr.seguro_modo,
    numCuotas: pr.num_cuotas,
    frecuencia: pr.frecuencia,
    fechaInicio: hoy,
    saltarDomingos: pr.saltar_domingos,
    redondeo: empresa.redondeo,
    festivos: await festivosDesde(supabase, hoy),
  });
  if (r.totalPagar !== pr.total_pagar) return { error: "El total del préstamo cambió; anúlalo y créalo de nuevo" };

  const { error } = await supabase.rpc("aprobar_prestamo", {
    p_prestamo: prestamoId,
    p_fecha_inicio: hoy,
    p_cuotas: cuotasJson(r.cuotas),
  });
  if (error) return { error: traducirError(error.message) };
  revalidatePath(`/prestamos/${prestamoId}`);
  revalidatePath("/prestamos");
  revalidatePath("/hoy");
  return { ok: true, mensaje: "Préstamo aprobado" };
}

export async function anularPrestamo(prestamoId: string, motivo: string): Promise<EstadoAccion> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("anular_prestamo", { p_prestamo: prestamoId, p_motivo: motivo });
  if (error) return { error: traducirError(error.message) };
  revalidatePath(`/prestamos/${prestamoId}`);
  revalidatePath("/prestamos");
  revalidatePath("/hoy");
  return { ok: true, mensaje: "Préstamo anulado" };
}

export interface ResultadoPago extends EstadoAccion {
  saldo?: number;
  pagado?: number;
}

/** Registra un pago. clientUuid evita duplicados si el celular reenvía el mismo pago. */
export async function registrarPago(
  prestamoId: string,
  monto: number,
  nota: string | null,
  clientUuid: string,
): Promise<ResultadoPago> {
  const { supabase } = await requireSesion();
  if (!Number.isInteger(monto) || monto <= 0) return { error: "Escribe un valor válido" };

  const { error } = await supabase.rpc("registrar_pago", {
    p_prestamo: prestamoId,
    p_monto: monto,
    p_nota: nota,
    p_client_uuid: clientUuid,
  });
  if (error) return { error: traducirError(error.message) };

  const { data } = await supabase.from("prestamos").select("total_pagar, pagado").eq("id", prestamoId).single();
  revalidatePath("/hoy");
  revalidatePath(`/prestamos/${prestamoId}`);
  revalidatePath("/caja");
  return {
    ok: true,
    mensaje: "Pago registrado",
    saldo: data ? data.total_pagar - data.pagado : undefined,
    pagado: monto,
  };
}

export async function registrarNoPago(prestamoId: string, motivo: string): Promise<EstadoAccion> {
  const { supabase } = await requireSesion();
  const { error } = await supabase.rpc("registrar_no_pago", { p_prestamo: prestamoId, p_motivo: motivo });
  if (error) return { error: traducirError(error.message) };
  revalidatePath("/hoy");
  revalidatePath(`/prestamos/${prestamoId}`);
  return { ok: true, mensaje: "Registrado" };
}

export async function anularPago(pagoId: string, prestamoId: string, motivo: string): Promise<EstadoAccion> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("anular_pago", { p_pago: pagoId, p_motivo: motivo });
  if (error) return { error: traducirError(error.message) };
  revalidatePath(`/prestamos/${prestamoId}`);
  revalidatePath("/hoy");
  revalidatePath("/caja");
  return { ok: true, mensaje: "Pago anulado" };
}
