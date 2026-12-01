import { PRIVACY_VERSION, TERMS_VERSION } from "../../src/lib/legal.ts";

/** Campos necessarios para uma conta de teste poder executar acoes. */
export function aceiteLegal(agora = new Date()) {
        return {
                termsAcceptedAt: agora,
                termsVersion: TERMS_VERSION,
                privacyAcceptedAt: agora,
                privacyVersion: PRIVACY_VERSION,
        };
}
