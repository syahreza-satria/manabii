// @vitest-environment jsdom
// Kontrak klien ↔ SQL: bentuk jawaban yang dihasilkan ExerciseView harus sama dengan yang dibaca check_answer().
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExerciseView } from "@/components/exercises/exercise-view";
import type { PlayerExercise } from "@/components/exercises/types";

afterEach(cleanup);
const base = { prompt: "Soal", disabled: false, onSubmit: () => {} };

describe("ExerciseView → bentuk jawaban", () => {
  it("pilihan ganda mengirim { option_id }", async () => {
    const onChange = vi.fn();
    const ex: PlayerExercise = { id: "e1", type: "multiple_choice", prompt: "Arti?", options: [{ id: "o1", label: "Selamat pagi" }, { id: "o2", label: "Terima kasih" }] };
    render(<ExerciseView {...base} exercise={ex} onChange={onChange} />);
    await userEvent.click(screen.getByRole("radio", { name: /Terima kasih/ }));
    expect(onChange).toHaveBeenLastCalledWith({ option_id: "o2" });
  });

  it("isian mengirim { text } dan null saat kosong; Enter memanggil onSubmit", async () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    render(<ExerciseView {...base} onSubmit={onSubmit} exercise={{ id: "e2", type: "translation", prompt: "Tulis" }} onChange={onChange} />);
    const input = screen.getByLabelText("Jawaban");
    await userEvent.type(input, "konnichiwa");
    expect(onChange).toHaveBeenLastCalledWith({ text: "konnichiwa" });
    await userEvent.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledOnce();
    await userEvent.clear(input);
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it("susun kata mengirim { order: label[] } hanya setelah semua token dipakai", async () => {
    const onChange = vi.fn();
    const ex: PlayerExercise = { id: "e3", type: "word_arrangement", prompt: "Susun", tokens: ["ございます", "ありがとう"] };
    render(<ExerciseView {...base} exercise={ex} onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "ありがとう" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
    await userEvent.click(screen.getByRole("button", { name: "ございます" }));
    expect(onChange).toHaveBeenLastCalledWith({ order: ["ありがとう", "ございます"] });
  });

  it("pasangkan mengirim { pairs: {kiri: kanan} } setelah semua berpasangan", async () => {
    const onChange = vi.fn();
    const ex: PlayerExercise = { id: "e4", type: "matching_pairs", prompt: "Pasangkan", left: ["あ", "い"], right: ["i", "a"] };
    render(<ExerciseView {...base} exercise={ex} onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "あ" }));
    await userEvent.click(screen.getByRole("button", { name: "a" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
    await userEvent.click(screen.getByRole("button", { name: "い" }));
    await userEvent.click(screen.getByRole("button", { name: "i" }));
    expect(onChange).toHaveBeenLastCalledWith({ pairs: { あ: "a", い: "i" } });
  });

  it("setelah dinilai: pilihan benar ditandai dan input terkunci", () => {
    const ex: PlayerExercise = { id: "e5", type: "multiple_choice", prompt: "Arti?", options: [{ id: "o1", label: "Selamat pagi" }, { id: "o2", label: "Terima kasih" }] };
    render(<ExerciseView {...base} disabled correctAnswer="Selamat pagi" exercise={ex} onChange={() => {}} />);
    expect(screen.getByRole("radio", { name: /Selamat pagi/ }).className).toMatch(/border-success/);
    expect((screen.getByRole("radio", { name: /Terima kasih/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});
