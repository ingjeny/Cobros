import { requireSesion } from "@/lib/sesion";
import { Navegacion } from "@/components/navegacion";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { usuario, empresa, esAdmin } = await requireSesion();
  return (
    <>
      <Navegacion esAdmin={esAdmin} nombre={usuario.nombre} empresa={empresa.nombre} />
      <main className="pb-seguro mx-auto w-full max-w-5xl px-4 pt-[max(1rem,env(safe-area-inset-top))] lg:pb-10 lg:pl-64 lg:pr-6 lg:pt-8 xl:max-w-6xl">
        {children}
      </main>
    </>
  );
}
