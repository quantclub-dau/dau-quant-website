"use server";
import { member } from "@/lib/admin";
import { MathText } from "@/components/MathText";
import { z } from "zod";
export async function preview(raw: string) {
  if (!(await member())) return null;
  const input = z.string().min(1).max(100000).safeParse(raw);
  return input.success ? (
    <MathText>{input.data}</MathText>
  ) : (
    <p>Enter up to 100,000 characters to preview.</p>
  );
}
