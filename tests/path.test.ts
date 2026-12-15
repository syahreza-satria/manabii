import { describe, expect, it } from "vitest";
import { annotateCourse, nextAvailable, type CourseTree, type ProgressRow } from "@/lib/learning/path";
import type { Lesson } from "@/types/db";

const lesson = (id: string, position: number, extra: Partial<Lesson> = {}): Lesson => ({
  id, unit_id: "u", course_id: "c", slug: id, title: id, summary: "", objectives: [], kind: "lesson", xp_reward: 10, time_limit_seconds: null, position, ...extra,
});
const course: CourseTree = {
  id: "c", slug: "c", title: "C", title_ja: null, description: "", kind: "writing", position: 1,
  chapters: [
    { id: "ch2", title: "Bab 2", position: 2, units: [{ id: "u3", title: "U3", position: 1, lessons: [lesson("d", 1)] }] },
    { id: "ch1", title: "Bab 1", position: 1, units: [
      { id: "u2", title: "U2", position: 2, lessons: [lesson("c", 1)] },
      { id: "u1", title: "U1", position: 1, lessons: [lesson("b", 2), lesson("a", 1)] },
    ] },
  ],
};
const done = (id: string): [string, ProgressRow] => [id, { lesson_id: id, completed_at: "2026-01-01", best_accuracy: 90, attempts: 1 }];

describe("annotateCourse", () => {
  it("mengurutkan dan membuka pelajaran pertama tiap bab; sisanya terkunci", () => {
    const r = annotateCourse(course, new Map());
    expect(r.chapters.map((c) => c.id)).toEqual(["ch1", "ch2"]);
    expect(r.chapters[0].lessons.map((l) => [l.id, l.status])).toEqual([["a", "available"], ["b", "locked"], ["c", "locked"]]);
    expect(r.chapters[1].lessons[0].status).toBe("available");
  });
  it("membuka pelajaran berikutnya setelah selesai dan menghitung progres", () => {
    const r = annotateCourse(course, new Map([done("a"), done("b")]));
    expect(r.chapters[0].lessons.map((l) => l.status)).toEqual(["completed", "completed", "available"]);
    expect(r).toMatchObject({ total: 4, completed: 2 });
    expect(nextAvailable([r])?.id).toBe("c");
  });
});
