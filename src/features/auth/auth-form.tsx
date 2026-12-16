"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { motion, useAnimate, useReducedMotion } from "motion/react";
import { useState, useTransition } from "react";
import { useForm, type FieldValues, type Path, type Resolver } from "react-hook-form";
import type { ZodType } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sfx } from "@/lib/sfx";
import type { ActionState } from "./actions";

export interface Field<T> { name: Path<T>; label: string; type?: string; autoComplete?: string }

const fade = { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.2 } };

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
  const reduce = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLFormElement>();
  const [state, setState] = useState<ActionState>({});
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [pending, startTransition] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<T>({
    resolver: zodResolver(schema as never) as unknown as Resolver<T>,
    defaultValues: defaultValues as never,
  });

  /** Formulir bergetar + bunyi singkat saat ada kesalahan. */
  const shake = () => {
    sfx.wrong();
    if (!reduce && scope.current) void animate(scope.current, { x: [0, -8, 8, -6, 6, -3, 3, 0] }, { duration: 0.45 });
  };

  const onValid = (values: T) => {
    setState({});
    startTransition(async () => {
      const result = (await action(values)) ?? {};
      setState(result);
      if (result.error) shake();
    });
  };

  return (
    <form ref={scope} onSubmit={(e) => void handleSubmit(onValid, shake)(e)} noValidate className="rise-in space-y-4">
      {fields.map((f) => {
        const error = errors[f.name]?.message as string | undefined;
        const isPassword = f.type === "password";
        const visible = !!shown[f.name];
        return (
          <div key={f.name} className="space-y-1.5">
            <Label htmlFor={f.name}>{f.label}</Label>
            <div className="relative">
              <Input id={f.name} type={isPassword && visible ? "text" : f.type ?? "text"} autoComplete={f.autoComplete} aria-invalid={!!error} aria-describedby={error ? `${f.name}-err` : undefined}
                className={isPassword ? "pr-12" : undefined} {...register(f.name)} />
              {isPassword ? (
                <button type="button" aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={visible}
                  onClick={() => { sfx.tap(); setShown((s) => ({ ...s, [f.name]: !s[f.name] })); }}
                  className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                  {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                </button>
              ) : null}
            </div>
            {error ? <motion.p id={`${f.name}-err`} className="text-sm text-danger" {...fade}>{error}</motion.p> : null}
          </div>
        );
      })}
      {state.error ? <motion.p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger" {...fade}>{state.error}</motion.p> : null}
      {state.message ? <motion.p role="status" className="rounded-xl bg-success/30 p-3 text-sm" {...fade}>{state.message}</motion.p> : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? <><Loader2 className="animate-spin" aria-hidden="true" /> Memproses…</> : submitLabel}
      </Button>
    </form>
  );
}
