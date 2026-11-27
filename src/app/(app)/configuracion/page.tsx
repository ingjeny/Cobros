import { requireAdmin } from "@/lib/sesion";
import { fecha } from "@/lib/formato";
import { Encabezado } from "@/components/basicos";
import { FormConfiguracion, FormFestivo, BotonQuitarFestivo } from "./form";

export const metadata = { title: "Configuración" };

export default async function ConfiguracionPage() {
  const { supabase, empresa, hoy } = await requireAdmin();
  const { data: festivos } = await supabase.from("festivos").select("fecha, descripcion").gte("fecha", hoy).order("fecha");
  return (
    <>
      <Encabezado titulo="Configuración" subtitulo="Valores que se ponen solos al crear un préstamo. Se pueden cambiar en cada préstamo." />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <FormConfiguracion empresa={empresa} />
        </div>
        <div className="tarjeta space-y-3">
          <h2 className="font-semibold">Días sin cobro (festivos)</h2>
          <p className="text-sm text-suave">Las cuotas que caigan en estos días pasan al siguiente día de cobro.</p>
          <FormFestivo />
          <ul className="divide-y divide-borde text-sm">
            {(festivos ?? []).map((f) => (
              <li key={f.fecha} className="flex items-center justify-between py-2">
                <span>
                  {fecha(f.fecha)} {f.descripcion && <span className="text-suave">· {f.descripcion}</span>}
                </span>
                <BotonQuitarFestivo fecha={f.fecha} />
              </li>
            ))}
            {!festivos?.length && <li className="py-2 text-suave">No hay festivos próximos</li>}
          </ul>
        </div>
      </div>
    </>
  );
}
