import { prisma } from "../prisma.ts";
import { readSessionCookie, verifySessionToken } from "../session.ts";
import { aceitouDocumentosAtuais } from "../legal.ts";
import { ZineError } from "./errors.ts";

type OpcoesDeSessao = {
        /**
         * Leitura publica nao exige aceite: um visitante ou uma conta que ainda
         * esta vendo o modal pode consultar a biblioteca e os perfis. Acoes que
         * escrevem dados usam o padrao (true).
         */
        exigirAceite?: boolean;
};

/**
 * Id do dono da sessao, ou 401.
 *
 * As rotas de zine nao tem outra fonte de `ownerId`: aceitar um id vindo do
 * corpo ou da query deixaria qualquer pessoa ler ou apagar o zine dos outros
 * bastando saber o id.
 *
 * O aceite legal e conferido no banco, nao no cookie: um aceite revogado ou
 * uma versao nova dos documentos precisa bloquear a conta na proxima acao,
 * mesmo que o JWT ainda esteja valido.
 */
export async function ownerIdFromSession(
        request: Request,
        opcoes: OpcoesDeSessao = {}
): Promise<string> {
        const token = readSessionCookie(request);

        if (!token) {
                throw new ZineError("nao_autenticado", 401);
        }

        const session = await verifySessionToken(token);

        if (!session) {
                throw new ZineError("sessao_invalida", 401);
        }

        const user = await prisma.user.findUnique({
                where: { id: session.userId },
                select: {
                        termsAcceptedAt: true,
                        termsVersion: true,
                        privacyAcceptedAt: true,
                        privacyVersion: true,
                        deactivatedAt: true,
                        deletedAt: true,
                },
        });

        if (!user) {
                throw new ZineError("usuario_nao_encontrado", 401);
        }

        // Excluida ou pausada nao vale nem para leitura: o JWT pode ter sido
        // emitido antes e continuaria valido ate expirar.
        if (user.deletedAt) {
                throw new ZineError("conta_excluida", 401);
        }

        if (user.deactivatedAt) {
                throw new ZineError("conta_inativa", 401);
        }

        if (opcoes.exigirAceite !== false && !aceitouDocumentosAtuais(user)) {
                throw new ZineError("termos_pendentes", 403);
        }

        return session.userId;
}
