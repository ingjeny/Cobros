"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSesion } from "@/lib/sesion";
import { leerEntero, texto, traducirError } from "@/lib/formato";
import type { EstadoAccion } from "@/lib/tipos";

const CALIFICACIONES = ["nuevo", "bueno", "regular", "moroso"];

function datosCliente(form: FormData) {
  const orden = leerEntero(form.get("orden_visita"));
  const calificacion = String(form.get("calificacion") ?? "nuevo");
  return {
    nombre: texto(form.get("nombre")),
    documento: texto(form.get("documento")),
    telefono: texto(form.get("telefono")),
    whatsapp: texto(form.get("whatsapp")),
    direccion: texto(form.get("direccion")),
    negocio: texto(form.get("negocio")),
    referencias: texto(form.get("referencias")),
    notas: texto(form.get("notas")),
    ruta_id: String(form.get("ruta_id") ?? ""),
    orden_visita: Number.isFinite(orden) ? orden : 0,
    calificacion: CALIFICACIONES.includes(calificacion) ? calificacion : "nuevo",
  };
}

export async function guardarCliente(_: EstadoAccion | null, form: FormData): Promise<EstadoAccion> {
  const { supabase, empresa, usuario } = await requireSesion();
  const id = texto(form.get("id"));
  const datos = datosCliente(form);
  if (!datos.nombre) return { error: "Escribe el nombre del cliente" };
  if (!datos.ruta_id) return { error: "Elige una ruta" };

  if (id) {
    const { error } = await supabase.from("clientes").update(datos).eq("id", id);
    if (error) return { error: traducirError(error.message) };
    revalidatePath(`/clientes/${id}`);
    revalidatePath("/clientes");
    redirect(`/clientes/${id}`);
  }

  const { data, error } = await supabase
    .from("clientes")
    .insert({ ...datos, empresa_id: empresa.id, creado_por: usuario.id })
    .select("id")
    .single();
  if (error) return { error: traducirError(error.message) };
  revalidatePath("/clientes");
  redirect(form.get("y_prestamo") === "1" ? `/prestamos/nuevo?cliente=${data.id}` : `/clientes/${data.id}`);
}
