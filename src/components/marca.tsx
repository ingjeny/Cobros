export function Marca({ className = "" }: { className?: string }) {
  return (
    <div className={"flex items-center gap-2 " + className}>
      <span className="grid size-9 place-items-center rounded-xl bg-marca-600 text-lg font-black text-white">$</span>
      <span className="text-xl font-bold tracking-tight">Cobros</span>
    </div>
  );
}
