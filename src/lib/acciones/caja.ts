"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireSesion } from "@/lib/sesion";
import { leerEntero, texto, traducirError } from "@/lib/formato";
import type { EstadoAccion } from "@/lib/tipos";

export async function fijarBase(_: EstadoAccion | null, form: FormData): Promise<EstadoAccion> {
  const { supabase, usuario, esAdmin, hoy } = await requireSesion();
  const base = leerEntero(form.get("base"));
  const para = esAdmin ? String(form.get("usuario_id") || usuario.id) : usuario.id;
  if (!Number.isFinite(base) || base < 0) return { error: "Escribe un valor válido" };
  const { error } = await supabase.rpc("fijar_base", { p_usuario: para, p_fecha: hoy, p_base: base });
  if (error) return { error: traducirError(error.message) };
  revalidatePath("/caja");
  return { ok: true, mensaje: "Base guardada" };
}

export async function agregarGasto(_: EstadoAccion | null, form: FormData): Promise<EstadoAccion> {
  const { supabase, usuario, empresa, hoy } = await requireSesion();
  const monto = leerEntero(form.get("monto"));
  if (!Number.isFinite(monto) || monto <= 0) return { error: "Escribe el valor del gasto" };
  const { error } = await supabase.from("gastos").insert({
    empresa_id: empresa.id,
    usuario_id: usuario.id,
    fecha: hoy,
    categoria: String(form.get("categoria") || "otro"),
    monto,
    nota: texto(form.get("nota")),
  });
  if (error) return { error: traducirError(error.message) };
  revalidatePath("/caja");
  return { ok: true, mensaje: "Gasto agregado", marca: Date.now() };
}

export async function borrarGasto(id: string): Promise<void> {
  const { supabase } = await requireSesion();
  await supabase.from("gastos").delete().eq("id", id);
  revalidatePath("/caja");
}

export async function cerrarCaja(_: EstadoAccion | null, form: FormData): Promise<EstadoAccion> {
  const { supabase } = await requireSesion();
  const entregado = leerEntero(form.get("entregado"));
  if (!Number.isFinite(entregado)) return { error: "Escribe cuánto efectivo entregas" };
  const { error } = await supabase.rpc("cerrar_caja", { p_entregado: entregado, p_nota: texto(form.get("nota")) });
  if (error) return { error: traducirError(error.message) };
  revalidatePath("/caja");
  return { ok: true, mensaje: "Caja cerrada" };
}

export async function cuadrarCaja(cajaId: string, reabrir: boolean): Promise<EstadoAccion> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("cuadrar_caja", { p_caja: cajaId, p_reabrir: reabrir });
  if (error) return { error: traducirError(error.message) };
  revalidatePath("/caja");
  return { ok: true, mensaje: reabrir ? "Caja reabierta" : "Caja cuadrada" };
}
