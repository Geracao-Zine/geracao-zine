import type { Metadata } from "next";
import type { JSX, ReactNode } from "react";
import { prisma } from "@/lib/prisma";
import { shareMetadataForId } from "@/lib/zines/share";

/**
 * Metadados de compartilhamento da leitura de um zine.
 *
 * Mora no layout, e nao no `page.tsx`, porque a pagina e `"use client"` e
 * componente de cliente nao exporta `generateMetadata`. Sem sessao: quem chega
 * por um cartao social e visitante.
 */
export async function generateMetadata({
        params,
}: {
        params: Promise<{ id: string }>;
}): Promise<Metadata> {
        const { id } = await params;

        return shareMetadataForId(prisma, id);
}

export default function LayoutDoZine({ children }: { children: ReactNode }): JSX.Element {
        return <>{children}</>;
}
