import type { Metadata } from "next";
import ConfiguracoesConteudo from "@/components/Configuracoes";

export const metadata: Metadata = {
        title: "Configurações · Geração Zine",
        description: "Ajuste o perfil público, consulte sua conta e acesse os documentos legais do Geração Zine.",
};

export default function ConfiguracoesPage() {
        return <ConfiguracoesConteudo />;
}
