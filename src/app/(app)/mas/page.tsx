import { requireSesion } from "@/lib/sesion";
import { MenuMas } from "@/components/navegacion";
import { Encabezado } from "@/components/basicos";

export const metadata = { title: "Más" };

export default async function MasPage() {
  const { usuario, empresa, esAdmin } = await requireSesion();
  return (
    <>
      <Encabezado titulo="Más" />
      <MenuMas esAdmin={esAdmin} nombre={usuario.nombre} empresa={empresa.nombre} />
    </>
  );
}
