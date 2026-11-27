import { notFound } from "next/navigation";
import { requireSesion } from "@/lib/sesion";
import { Encabezado } from "@/components/basicos";
import { FormCliente } from "../../form";
import type { Cliente } from "@/lib/tipos";

export const metadata = { title: "Editar cliente" };

export default async function EditarClientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireSesion();
  const [{ data: cliente }, { data: rutas }] = await Promise.all([
    supabase.from("clientes").select("*").eq("id", id).maybeSingle(),
    supabase.from("rutas").select("id, nombre").order("nombre"),
  ]);
  if (!cliente) notFound();
  return (
    <>
      <Encabezado titulo="Editar cliente" volver={`/clientes/${id}`} />
      <FormCliente cliente={cliente as Cliente} rutas={rutas ?? []} />
    </>
  );
}
