"use client";

// A sessao vive no ProvedorDeSessao (layout). Este modulo so reexporta o acesso,
// para os componentes nao precisarem saber onde o estado mora.
export { useSessao as useSession, type UseSession } from "@/components/ProvedorDeSessao";
export type { PublicUser } from "@/lib/auth/users";
export type { SessionState } from "@/lib/auth/client";
