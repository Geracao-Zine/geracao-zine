import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "session_token";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type SessionPayload = {
	userId: string;
	email: string;
};

const MIN_SECRET_LENGTH = 32;
const encoder = new TextEncoder();

function secret(): Uint8Array {
	const value = process.env.JWT_SECRET;

	if (!value || value.length < MIN_SECRET_LENGTH) {
		throw new Error(`JWT_SECRET ausente ou menor que ${MIN_SECRET_LENGTH} caracteres`);
	}

	return encoder.encode(value);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
	return new SignJWT({ email: payload.email })
		.setProtectedHeader({ alg: "HS256", typ: "JWT" })
		.setSubject(payload.userId)
		.setIssuedAt()
		.setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
		.sign(secret());
}

// Devolve null apenas para token invalido ou expirado. Configuracao faltando
// propaga o erro: um JWT_SECRET ausente e falha de servidor (500), nao um
// visitante anonimo (401), e esconder isso atras de um 401 torna o diagnostico
// impossivel.
export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
	const key = secret();

	try {
		const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });

		if (typeof payload.sub !== "string" || payload.sub.length === 0) {
			return null;
		}

		return {
			userId: payload.sub,
			email: typeof payload.email === "string" ? payload.email : "",
		};
	} catch {
		return null;
	}
}

function securePorPadrao(): boolean {
	return process.env.NODE_ENV === "production";
}

function attributes(maxAge: number, secure: boolean): string[] {
	return [
		"HttpOnly",
		"Path=/",
		"SameSite=Lax",
		`Max-Age=${maxAge}`,
		...(secure ? ["Secure"] : []),
	];
}

export function sessionCookie(token: string, secure = securePorPadrao()): string {
	return [`${SESSION_COOKIE}=${token}`, ...attributes(SESSION_MAX_AGE_SECONDS, secure)].join("; ");
}

export function clearedSessionCookie(secure = securePorPadrao()): string {
	return [`${SESSION_COOKIE}=`, ...attributes(0, secure)].join("; ");
}

export function withSessionCookie(response: Response, token: string, secure = securePorPadrao()): Response {
	response.headers.append("set-cookie", sessionCookie(token, secure));
	return response;
}

export function withoutSessionCookie(response: Response, secure = securePorPadrao()): Response {
	response.headers.append("set-cookie", clearedSessionCookie(secure));
	return response;
}

function hostnameDe(host: string): string {
	const valor = host.trim().toLowerCase();

	if (valor.startsWith("[")) {
		const fim = valor.indexOf("]");

		return fim === -1 ? valor : valor.slice(1, fim);
	}

	return valor.split(":")[0] ?? valor;
}

function hostLocal(host: string): boolean {
	return (
		host === "localhost" ||
		host.endsWith(".localhost") ||
		host === "::1" ||
		host === "0.0.0.0" ||
		host.startsWith("127.") ||
		host.startsWith("10.") ||
		host.startsWith("192.168.") ||
		/^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
		host.endsWith(".local")
	);
}

/**
 * Decide se o cookie pode levar `Secure`.
 *
 * O atributo e obrigatorio em HTTPS, mas o navegador descarta o cookie inteiro
 * quando ele chega por HTTP. Usar apenas `NODE_ENV` quebrava o login local
 * servido em `next start` ou por um IP da rede: a pessoa entrava, o estado
 * ficava so na memoria e a sessao sumia no primeiro recarregamento.
 */
export function requestIsSecure(request: Request): boolean {
	const encaminhado = request.headers.get("x-forwarded-proto");

	if (encaminhado) {
		return encaminhado.split(",")[0]?.trim().toLowerCase() === "https";
	}

	const url = new URL(request.url);
	const host = hostnameDe(request.headers.get("host") ?? url.hostname);

	if (url.protocol === "https:") {
		return true;
	}

	// Atras de um proxy, `request.url` pode ser interno (http://localhost). Nesse
	// caso quem manda e o Host publico; so um host local dispensa o `Secure`.
	if (hostLocal(host)) {
		return false;
	}

	return securePorPadrao();
}

export function readSessionCookie(request: Request): string | null {
	const header = request.headers.get("cookie");

	if (!header) {
		return null;
	}

	for (const part of header.split(";")) {
		const separator = part.indexOf("=");

		if (separator === -1) {
			continue;
		}

		if (part.slice(0, separator).trim() === SESSION_COOKIE) {
			const value = part.slice(separator + 1).trim();

			if (value.length === 0) {
				return null;
			}

			try {
				return decodeURIComponent(value);
			} catch {
				// Cookie malformado e visitante anonimo, nao erro de servidor.
				return null;
			}
		}
	}

	return null;
}
