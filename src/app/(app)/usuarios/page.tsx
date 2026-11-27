import { requireAdmin } from "@/lib/sesion";
import { Encabezado, Insignia } from "@/components/basicos";
import { FormUsuario, AccionesUsuario } from "./form";
import type { Usuario } from "@/lib/tipos";

export const metadata = { title: "Cobradores" };

export default async function UsuariosPage() {
  const { supabase, usuario: yo } = await requireAdmin();
  const [{ data: usuarios }, { data: rutas }] = await Promise.all([
    supabase.from("usuarios").select("*").order("activo", { ascending: false }).order("nombre"),
    supabase.from("rutas").select("nombre, cobrador_id").eq("activa", true),
  ]);

  return (
    <>
      <Encabezado titulo="Cobradores y usuarios" subtitulo="Crea los usuarios con los que tus cobradores entran a la app." />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="tarjeta lg:col-span-1">
          <h2 className="mb-3 font-semibold">Nuevo usuario</h2>
          <FormUsuario />
        </div>
        <ul className="space-y-3 lg:col-span-2">
          {((usuarios ?? []) as Usuario[]).map((u) => {
            const susRutas = (rutas ?? []).filter((r) => r.cobrador_id === u.id).map((r) => r.nombre);
            return (
              <li key={u.id} className={"tarjeta " + (u.activo ? "" : "opacity-60")}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {u.nombre} {u.id === yo.id && <span className="text-sm text-suave">(tú)</span>}
                    </p>
                    <p className="text-sm text-suave">
                      Usuario: <span className="font-mono">{u.usuario}</span>
                      {u.telefono ? ` · ${u.telefono}` : ""}
                    </p>
                    <p className="text-sm text-suave">{susRutas.length ? `Rutas: ${susRutas.join(", ")}` : "Sin rutas asignadas"}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <Insignia color={u.rol === "admin" ? "verde" : "gris"}>{u.rol === "admin" ? "Admin" : "Cobrador"}</Insignia>
                    {!u.activo && <Insignia color="rojo">Inactivo</Insignia>}
                  </div>
                </div>
                {u.id !== yo.id && <AccionesUsuario id={u.id} activo={u.activo} />}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
