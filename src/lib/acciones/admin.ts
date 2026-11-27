"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/sesion";
import { createAdminClient } from "@/lib/supabase/server";
import { correoDeUsuario, usuarioValido } from "@/lib/sesion";
import { leerDecimal, leerEntero, texto, traducirError } from "@/lib/formato";
import { FRECUENCIAS } from "@/lib/calculo";
import type { EstadoAccion } from "@/lib/tipos";

// ---------------- Rutas ----------------

export async function guardarRuta(_: EstadoAccion | null, form: FormData): Promise<EstadoAccion> {
  const { supabase, empresa } = await requireAdmin();
  const id = texto(form.get("id"));
  const nombre = texto(form.get("nombre"));
  const cobrador_id = texto(form.get("cobrador_id"));
  if (!nombre) return { error: "Escribe el nombre de la ruta" };

  const datos = { nombre, cobrador_id, activa: form.get("activa") !== "off" };
  const { error } = id
    ? await supabase.from("rutas").update(datos).eq("id", id)
    : await supabase.from("rutas").insert({ ...datos, empresa_id: empresa.id });
  if (error) return { error: traducirError(error.message) };
  revalidatePath("/rutas");
  return { ok: true, mensaje: id ? "Ruta actualizada" : "Ruta creada" };
}

// ---------------- Usuarios ----------------

export async function crearUsuario(_: EstadoAccion | null, form: FormData): Promise<EstadoAccion> {
  const { empresa } = await requireAdmin();
  const nombre = texto(form.get("nombre"));
  const usuario = String(form.get("usuario") ?? "").trim().toLowerCase();
  const telefono = texto(form.get("telefono"));
  const clave = String(form.get("clave") ?? "");
  const rol = form.get("rol") === "admin" ? "admin" : "cobrador";

  if (!nombre) return { error: "Escribe el nombre" };
  if (!usuarioValido(usuario)) return { error: "El usuario debe tener de 3 a 30 letras, números, punto o guion, sin espacios" };
  if (clave.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres" };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: correoDeUsuario(usuario),
    password: clave,
    email_confirm: true,
    user_metadata: { nombre, usuario },
  });
  if (error || !data.user) return { error: traducirError(error?.message) };

  const { error: e2 } = await admin
    .from("usuarios")
    .insert({ id: data.user.id, empresa_id: empresa.id, nombre, usuario, telefono, rol });
  if (e2) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: e2.message.includes("usuarios_usuario_key") ? "Ese usuario ya existe" : traducirError(e2.message) };
  }
  revalidatePath("/usuarios");
  revalidatePath("/rutas");
  return { ok: true, mensaje: `Usuario ${usuario} creado`, marca: Date.now() };
}

async function verificarMismaEmpresa(id: string) {
  const s = await requireAdmin();
  const { data } = await s.supabase.from("usuarios").select("id, empresa_id").eq("id", id).maybeSingle();
  if (!data || data.empresa_id !== s.empresa.id) throw new Error("Usuario no encontrado");
  return s;
}

export async function cambiarEstadoUsuario(id: string, activo: boolean): Promise<EstadoAccion> {
  const { supabase, usuario } = await verificarMismaEmpresa(id);
  if (id === usuario.id) return { error: "No te puedes desactivar a ti mismo" };
  const { error } = await supabase.from("usuarios").update({ activo }).eq("id", id);
  if (error) return { error: traducirError(error.message) };
  // Bloquear también el inicio de sesión
  await createAdminClient().auth.admin.updateUserById(id, { ban_duration: activo ? "none" : "876000h" });
  revalidatePath("/usuarios");
  return { ok: true, mensaje: activo ? "Usuario activado" : "Usuario desactivado" };
}

export async function cambiarClave(_: EstadoAccion | null, form: FormData): Promise<EstadoAccion> {
  const id = String(form.get("id") ?? "");
  const clave = String(form.get("clave") ?? "");
  if (clave.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres" };
  try {
    await verificarMismaEmpresa(id);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const { error } = await createAdminClient().auth.admin.updateUserById(id, { password: clave });
  if (error) return { error: traducirError(error.message) };
  return { ok: true, mensaje: "Contraseña cambiada" };
}

// ---------------- Configuración ----------------

export async function guardarConfiguracion(_: EstadoAccion | null, form: FormData): Promise<EstadoAccion> {
  const { supabase, empresa } = await requireAdmin();
  const datos = {
    nombre: texto(form.get("nombre")) ?? empresa.nombre,
    tipo_interes_defecto: form.get("tipo_interes_defecto") === "periodo" ? "periodo" : "total",
    porcentaje_defecto: leerDecimal(form.get("porcentaje_defecto")),
    seguro_tipo_defecto: String(form.get("seguro_tipo_defecto")),
    seguro_valor_defecto: leerDecimal(form.get("seguro_valor_defecto")) || 0,
    seguro_modo_defecto: form.get("seguro_modo_defecto") === "sumado" ? "sumado" : "descontado",
    cuotas_defecto: leerEntero(form.get("cuotas_defecto")),
    frecuencia_defecto: String(form.get("frecuencia_defecto")),
    saltar_domingos: form.get("saltar_domingos") === "on",
    redondeo: leerEntero(form.get("redondeo")),
    prestamos_requieren_aprobacion: form.get("prestamos_requieren_aprobacion") === "on",
  };
  if (!Number.isFinite(datos.porcentaje_defecto) || datos.porcentaje_defecto < 0) return { error: "Porcentaje inválido" };
  if (!Number.isInteger(datos.cuotas_defecto) || datos.cuotas_defecto < 1) return { error: "Número de cuotas inválido" };
  if (!Number.isInteger(datos.redondeo) || datos.redondeo < 1) return { error: "Redondeo inválido" };
  if (!["ninguno", "fijo", "porcentaje"].includes(datos.seguro_tipo_defecto)) return { error: "Tipo de seguro inválido" };
  if (!(datos.frecuencia_defecto in FRECUENCIAS)) return { error: "Frecuencia inválida" };

  const { error } = await supabase.from("empresas").update(datos).eq("id", empresa.id);
  if (error) return { error: traducirError(error.message) };
  revalidatePath("/", "layout");
  return { ok: true, mensaje: "Configuración guardada" };
}

export async function agregarFestivo(_: EstadoAccion | null, form: FormData): Promise<EstadoAccion> {
  const { supabase, empresa } = await requireAdmin();
  const fecha = String(form.get("fecha") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { error: "Elige una fecha" };
  const { error } = await supabase
    .from("festivos")
    .upsert({ empresa_id: empresa.id, fecha, descripcion: texto(form.get("descripcion")) });
  if (error) return { error: traducirError(error.message) };
  revalidatePath("/configuracion");
  return { ok: true, mensaje: "Día sin cobro agregado" };
}

export async function quitarFestivo(fecha: string): Promise<void> {
  const { supabase, empresa } = await requireAdmin();
  await supabase.from("festivos").delete().eq("empresa_id", empresa.id).eq("fecha", fecha);
  revalidatePath("/configuracion");
}
