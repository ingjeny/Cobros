"use server";

import { redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { correoDeUsuario, usuarioValido } from "@/lib/sesion";
import { texto, traducirError } from "@/lib/formato";
import type { EstadoAccion } from "@/lib/tipos";

export async function iniciarSesion(_: EstadoAccion | null, form: FormData): Promise<EstadoAccion> {
  const usuario = String(form.get("usuario") ?? "").trim();
  const clave = String(form.get("clave") ?? "");
  if (!usuario || !clave) return { error: "Escribe tu usuario y contraseña" };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: correoDeUsuario(usuario), password: clave });
  if (error) return { error: traducirError(error.message) };

  const { data: perfil } = await supabase.from("usuarios").select("activo").eq("id", data.user.id).maybeSingle();
  if (!perfil?.activo) {
    await supabase.auth.signOut();
    return { error: "Tu usuario está desactivado. Habla con el administrador." };
  }
  redirect("/hoy");
}

export async function cerrarSesion() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/** Registra una empresa nueva con su usuario administrador. */
export async function registrarEmpresa(_: EstadoAccion | null, form: FormData): Promise<EstadoAccion> {
  if (process.env.PERMITIR_REGISTRO === "false") return { error: "El registro de empresas está desactivado" };

  const empresa = texto(form.get("empresa"));
  const nombre = texto(form.get("nombre"));
  const usuario = String(form.get("usuario") ?? "").trim().toLowerCase();
  const telefono = texto(form.get("telefono"));
  const clave = String(form.get("clave") ?? "");

  if (!empresa || !nombre) return { error: "Escribe el nombre del negocio y tu nombre" };
  if (!usuarioValido(usuario)) return { error: "El usuario debe tener de 3 a 30 letras, números, punto o guion, sin espacios" };
  if (clave.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres" };

  const admin = createAdminClient();
  const { data: creado, error } = await admin.auth.admin.createUser({
    email: correoDeUsuario(usuario),
    password: clave,
    email_confirm: true,
    user_metadata: { nombre, usuario },
  });
  if (error || !creado.user) return { error: traducirError(error?.message) };

  const uid = creado.user.id;
  const { data: emp, error: e1 } = await admin.from("empresas").insert({ nombre: empresa }).select("id").single();
  const { error: e2 } = emp
    ? await admin.from("usuarios").insert({ id: uid, empresa_id: emp.id, nombre, usuario, telefono, rol: "admin" })
    : { error: e1 };
  if (e1 || e2) {
    await admin.auth.admin.deleteUser(uid);
    if (emp) await admin.from("empresas").delete().eq("id", emp.id);
    return { error: traducirError((e1 ?? e2)?.message) };
  }

  const supabase = await createClient();
  await supabase.auth.signInWithPassword({ email: correoDeUsuario(usuario), password: clave });
  redirect("/hoy");
}
