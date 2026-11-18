"use server";

import { redirect } from "next/navigation";
import { deleteCurrentSession, getCurrentSession } from "./session";

export async function logout() {
  await deleteCurrentSession();
  redirect("/login");
}

export async function keepAlive() {
  return (await getCurrentSession()) !== null;
}
