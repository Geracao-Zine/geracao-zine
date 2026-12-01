export const TERMS_VERSION = "0.1";
export const PRIVACY_VERSION = "0.1";
export const LEGAL_UPDATED_AT = "23 de novembro de 2026";

export type AceiteLegal = {
        termsAcceptedAt: Date | null;
        termsVersion: string | null;
        privacyAcceptedAt: Date | null;
        privacyVersion: string | null;
};

export function aceitouDocumentosAtuais(user: AceiteLegal): boolean {
        return (
                user.termsAcceptedAt !== null &&
                user.termsVersion === TERMS_VERSION &&
                user.privacyAcceptedAt !== null &&
                user.privacyVersion === PRIVACY_VERSION
        );
}
