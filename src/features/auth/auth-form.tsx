"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm, type FieldValues, type Path, type Resolver } from "react-hook-form";
import type { ZodType } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionState } from "./actions";

export interface Field<T> { name: Path<T>; label: string; type?: string; autoComplete?: string }

/** Formulir generik: validasi klien (RHF + Zod) lalu Server Action (validasi ulang di server). */
export function AuthForm<T extends FieldValues>({
  schema, fields, submitLabel, action, defaultValues,
}: {
  schema: ZodType<T>;
  fields: Field<T>[];
  submitLabel: string;
  action: (values: T) => Promise<ActionState>;
  defaultValues: T;
}) {
  const [state, setState] = useState<ActionState>({});
  const [pending, startTransition] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<T>({
    resolver: zodResolver(schema as never) as unknown as Resolver<T>,
    defaultValues: defaultValues as never,
  });

  const onSubmit = handleSubmit((values) => {
    setState({});
    startTransition(async () => setState((await action(values)) ?? {}));
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {fields.map((f) => {
        const error = errors[f.name]?.message as string | undefined;
        return (
          <div key={f.name} className="space-y-1.5">
            <Label htmlFor={f.name}>{f.label}</Label>
            <Input id={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} aria-invalid={!!error} aria-describedby={error ? `${f.name}-err` : undefined} {...register(f.name)} />
            {error ? <p id={`${f.name}-err`} className="text-sm text-danger">{error}</p> : null}
          </div>
        );
      })}
      {state.error ? <p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{state.error}</p> : null}
      {state.message ? <p role="status" className="rounded-xl bg-success/30 p-3 text-sm">{state.message}</p> : null}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Memproses…" : submitLabel}</Button>
    </form>
  );
}
