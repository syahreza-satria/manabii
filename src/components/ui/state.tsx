import type { ReactNode } from "react";
import { Card } from "./card";

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-3 border-dashed p-10 text-center">
      <p className="text-lg font-bold">{title}</p>
      {description ? <p className="max-w-md text-sm text-muted-foreground">{description}</p> : null}
      {action}
    </Card>
  );
}

export function ErrorState({ message = "Terjadi kesalahan saat memuat data." }: { message?: string }) {
  return (
    <Card role="alert" className="border-danger p-6">
      <p className="font-bold text-danger">Gagal memuat</p>
      <p className="text-sm text-muted-foreground">{message}</p>
    </Card>
  );
}

export function PageHeader({ title, ja, description, children }: { title: string; ja?: string; description?: string; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {ja ? <p lang="ja" className="font-serif-jp text-sm font-semibold tracking-widest text-brand">{ja}</p> : null}
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </header>
  );
}
