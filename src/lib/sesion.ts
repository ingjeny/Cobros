import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { hoyEn } from "./calculo";
import type { Empresa, Usuario } from "./tipos";

export interface Sesion {
  supabase: Awaited<ReturnType<typeof createClient>>;
  usuario: Usuario;
  empresa: Empresa;
  esAdmin: boolean;
  hoy: string;
}

/** Usuario actual con su empresa. Se ejecuta una vez por petición. */
export const getSesion = cache(async (): Promise<Sesion | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) return null;

  const { data } = await supabase
    .from("usuarios")
    .select("*, empresa:empresas(*)")
    .eq("id", uid)
    .maybeSingle();
  if (!data || !data.activo || !data.empresa) return null;

  const { empresa, ...usuario } = data as Usuario & { empresa: Empresa };
  return {
    supabase,
    usuario,
    empresa,
    esAdmin: usuario.rol === "admin",
    hoy: hoyEn(empresa.zona_horaria),
  };
});

export async function requireSesion(): Promise<Sesion> {
  const s = await getSesion();
  if (!s) redirect("/login");
  return s;
}

export async function requireAdmin(): Promise<Sesion> {
  const s = await requireSesion();
  if (!s.esAdmin) redirect("/hoy");
  return s;
}

/** Convierte un nombre de usuario en el correo interno de Supabase. */
export function correoDeUsuario(usuario: string): string {
  const u = usuario.trim().toLowerCase();
  if (u.includes("@")) return u;
  return `${u}@${process.env.AUTH_EMAIL_DOMAIN ?? "cobros.app"}`;
}

export function usuarioValido(usuario: string): boolean {
  return /^[a-z0-9._-]{3,30}$/.test(usuario);
}
