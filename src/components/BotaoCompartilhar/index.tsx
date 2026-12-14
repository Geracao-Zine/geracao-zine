"use client";

import type { JSX } from "react";
import { useCallback, useState } from "react";
import { HiOutlineShare } from "react-icons/hi2";
import Dica from "@/components/Dica";
import { toast } from "@/components/Aviso";
import { dadosDeCompartilhamento } from "@/lib/zines/compartilhar";

type Props = {
        zineId: string;
        titulo: string;
        autor: string | null;
        /** Zine privado so abre para o dono: o link daria 404 para quem recebe. */
        publico: boolean;
        /** Publica o zine antes de compartilhar. Sem isso, zine privado fica desabilitado. */
        onPublicar?: () => Promise<boolean>;
};

export const ROTULO_COMPARTILHAR = "Compartilhar Zine";
const ROTULO_PRIVADO = "Zine privado: só você consegue abrir o link";

/**
 * Copia a url sem a Clipboard API.
 *
 * `navigator.clipboard` so existe em contexto seguro (https ou localhost); em
 * http na rede local ele fica indefinido. O textarea escondido e o caminho que
 * ainda funciona ali, e o `select` e necessario porque `execCommand` age sobre
 * a selecao atual.
 */
function copiarSemClipboard(url: string): boolean {
        const campo = document.createElement("textarea");

        campo.value = url;
        campo.setAttribute("readonly", "");
        campo.style.position = "fixed";
        campo.style.opacity = "0";
        document.body.appendChild(campo);
        campo.select();

        try {
                return document.execCommand("copy");
        } catch {
                return false;
        } finally {
                document.body.removeChild(campo);
        }
}

/**
 * Botao de compartilhar do zine.
 *
 * Usado na leitura e nos cards da biblioteca. Abre a folha nativa do sistema
 * (`navigator.share`), que ja traz as redes sociais e o "copiar" do proprio
 * aparelho. Onde a API nao existe (Firefox no desktop e boa parte dos
 * navegadores de desktop), cai na copia da url, que e o que a folha faria de
 * mais util naquele contexto.
 *
 * Zine privado sem caminho de publicacao fica desabilitado em vez de escondido:
 * o botao some do lugar comum sem explicacao, e o link responderia 404.
 */
export default function BotaoCompartilhar({
        zineId,
        titulo,
        autor,
        publico,
        onPublicar,
}: Props): JSX.Element {
        const [ocupado, setOcupado] = useState(false);

        const compartilhar = useCallback(async (): Promise<void> => {
                const url = `${window.location.origin}/Library/${zineId}`;
                const dados = dadosDeCompartilhamento({ titulo, autor, url });

                setOcupado(true);

                try {
                        if (!publico) {
                                const publicado = await onPublicar?.();

                                if (!publicado) {
                                        return;
                                }
                        }

                        if (typeof navigator.share === "function") {
                                await navigator.share(dados);
                                return;
                        }

                        const copiou = navigator.clipboard
                                ? await navigator.clipboard.writeText(url).then(() => true, () => false)
                                : copiarSemClipboard(url);

                        if (copiou) {
                                toast.success("Link copiado.");
                                return;
                        }

                        toast.error("Não foi possível copiar o link. Copie da barra de endereço.");
                } catch (erro) {
                        // Fechar a folha nativa e uma escolha da pessoa, nao uma falha:
                        // avisar aqui puniria quem so mudou de ideia.
                        if (erro instanceof DOMException && erro.name === "AbortError") {
                                return;
                        }

                        toast.error("Não foi possível compartilhar agora.");
                } finally {
                        setOcupado(false);
                }
        }, [autor, onPublicar, publico, titulo, zineId]);

        const podeCompartilhar = publico || Boolean(onPublicar);
        const rotulo = podeCompartilhar ? ROTULO_COMPARTILHAR : ROTULO_PRIVADO;

        return (
                <Dica rotulo={rotulo}>
                        {/* Botao desabilitado nao recebe ponteiro: o span segura a dica. */}
                        <span className={podeCompartilhar && !ocupado ? "inline-flex" : "inline-flex cursor-not-allowed"}>
                                <button
                                        type="button"
                                        disabled={!podeCompartilhar || ocupado}
                                        aria-label={rotulo}
                                        onClick={() => void compartilhar()}
                                        className="
                                                inline-flex h-9 w-9 items-center justify-center rounded-full
                                                text-[var(--muted)] transition hover:text-[var(--purple)]
                                                disabled:opacity-50
                                        "
                                        data-testid="botao-compartilhar"
                                >
                                        <HiOutlineShare aria-hidden className="h-5 w-5" />
                                </button>
                        </span>
                </Dica>
        );
}
