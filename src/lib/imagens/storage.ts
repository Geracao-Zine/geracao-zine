import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import {
        DeleteObjectCommand,
        GetObjectCommand,
        PutObjectCommand,
        S3Client,
} from "@aws-sdk/client-s3";
import type { ImageMime } from "../image-file.ts";
import { ImageError } from "./errors.ts";

export type ImageStorage = {
        put(key: string, bytes: Uint8Array, mime: ImageMime): Promise<void>;
        get(key: string): Promise<Uint8Array | null>;
        delete(key: string): Promise<void>;
};

export function imageStorageKey(id: string, mime: ImageMime): string {
        return `images/${id}.${mime === "image/png" ? "png" : "jpg"}`;
}

function filesystemStorage(root: string): ImageStorage {
        const base = resolve(root);

        function pathFor(key: string): string {
                const target = resolve(base, key);

                if (target !== base && !target.startsWith(`${base}${sep}`)) {
                        throw new ImageError("chave_invalida", 400);
                }

                return target;
        }

        return {
                async put(key, bytes) {
                        const target = pathFor(key);
                        const temporary = `${target}.${process.pid}.tmp`;

                        await mkdir(dirname(target), { recursive: true });
                        await writeFile(temporary, bytes);
                        await rename(temporary, target);
                },

                async get(key) {
                        try {
                                return new Uint8Array(await readFile(pathFor(key)));
                        } catch (error) {
                                if ((error as NodeJS.ErrnoException).code === "ENOENT") {
                                        return null;
                                }

                                throw error;
                        }
                },

                async delete(key) {
                        try {
                                await unlink(pathFor(key));
                        } catch (error) {
                                if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
                                        throw error;
                                }
                        }
                },
        };
}

function erroDeConfiguracao(mensagem: string): ImageError {
        return new ImageError("armazenamento_indisponivel", 503, mensagem);
}

/**
 * Valida o endpoint antes de criar o cliente.
 *
 * Sem isso, um `http://` ou um host com typo vira `ECONNREFUSED` dentro do
 * `send`, que nao e erro previsto e chega ao usuario como 500 sem explicacao.
 * O B2 nao atende a porta 80, entao `http://` falha sempre em producao.
 */
function validarEndpoint(valor: string): string {
        let url: URL;

        try {
                url = new URL(valor);
        } catch {
                throw erroDeConfiguracao(
                        "O endpoint do armazenamento não é uma URL válida."
                );
        }

        if (url.protocol !== "http:" && url.protocol !== "https:") {
                throw erroDeConfiguracao(
                        "O endpoint do armazenamento precisa usar http ou https."
                );
        }

        // Loopback fica de fora: e o servidor fake dos testes e o MinIO local.
        const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";

        if (!local && url.protocol !== "https:") {
                throw erroDeConfiguracao(
                        "O endpoint do armazenamento precisa usar https:// em produção."
                );
        }

        return url.origin;
}

/**
 * O B2 assina a regiao junto com o endpoint, entao os dois tem que combinar.
 * `S3_REGION=auto` (valor do R2) num endpoint do B2 falha com
 * `SignatureDoesNotMatch`, que tambem nao e erro previsto.
 */
function validarRegiaoDoBackblaze(endpoint: string, region: string): void {
        const host = new URL(endpoint).hostname;
        const achado = /^s3\.([a-z0-9-]+)\.backblazeb2\.com$/.exec(host);

        if (achado && achado[1] !== region) {
                throw erroDeConfiguracao(
                        `O endpoint do B2 é da região ${achado[1]}, mas S3_REGION está "${region}".`
                );
        }
}

function s3Storage(): ImageStorage {
        const bucket = process.env.S3_BUCKET?.trim();

        if (!bucket) {
                throw erroDeConfiguracao("O armazenamento de imagens não está configurado.");
        }

        const endpointBruto = process.env.S3_ENDPOINT?.trim();
        const endpoint = endpointBruto ? validarEndpoint(endpointBruto) : undefined;
        const region = process.env.S3_REGION?.trim() || "auto";

        if (endpoint) {
                validarRegiaoDoBackblaze(endpoint, region);
        }

        const client = new S3Client({
                region,
                ...(endpoint
                        ? {
                                  endpoint,
                                  forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
                          }
                        : {}),
                // O SDK novo manda checksum flexivel por padrao, e o R2 recusa
                // `x-amz-checksum-*` em algumas operacoes. So calcule quando a
                // operacao exigir.
                requestChecksumCalculation: "WHEN_REQUIRED",
                responseChecksumValidation: "WHEN_REQUIRED",
                credentials: {
                        accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
                        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
                },
        });

        return {
                async put(key, bytes, mime) {
                        await client.send(
                                new PutObjectCommand({
                                        Bucket: bucket,
                                        Key: key,
                                        Body: bytes,
                                        ContentType: mime,
                                        ContentLength: bytes.byteLength,
                                        CacheControl: "private, max-age=31536000, immutable",
                                })
                        );
                },

                async get(key) {
                        try {
                                const resposta = await client.send(
                                        new GetObjectCommand({ Bucket: bucket, Key: key })
                                );

                                if (!resposta.Body) {
                                        return null;
                                }

                                return await resposta.Body.transformToByteArray();
                        } catch (error) {
                                const codigo = (error as { name?: string; $metadata?: { httpStatusCode?: number } });

                                if (
                                        codigo.name === "NoSuchKey" ||
                                        codigo.name === "NotFound" ||
                                        codigo.$metadata?.httpStatusCode === 404
                                ) {
                                        return null;
                                }

                                throw error;
                        }
                },

                async delete(key) {
                        await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
                },
        };
}

let cached: ImageStorage | null = null;

/**
 * R2 em producao; diretorio local em desenvolvimento e nos testes.
 *
 * O fallback existe para `next dev` e para a suite nao depender de credenciais
 * reais. Em producao ele nunca entra: sem as variaveis do bucket, a rota falha
 * com 503 em vez de gravar num disco efemero.
 */
export function getImageStorage(): ImageStorage {
        if (cached) {
                return cached;
        }

        const temCredenciais = Boolean(
                process.env.S3_BUCKET?.trim() &&
                        process.env.S3_ACCESS_KEY_ID?.trim() &&
                        process.env.S3_SECRET_ACCESS_KEY?.trim()
        );

        if (temCredenciais) {
                cached = s3Storage();
                return cached;
        }

        if (process.env.NODE_ENV === "production") {
                throw new ImageError(
                        "armazenamento_indisponivel",
                        503,
                        "O armazenamento de imagens não está configurado."
                );
        }

        cached = filesystemStorage(process.env.IMAGE_STORAGE_DIR?.trim() || join(process.cwd(), ".data", "imagens"));
        return cached;
}

/** So para testes que trocam o diretorio entre casos. */
export function resetImageStorage(): void {
        cached = null;
}
