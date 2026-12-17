import { imageMime } from "../image-file.ts";
import { IMAGE_RECOMPOSE_QUALITY } from "./limits.ts";

/** Lado da foto de perfil. O maior uso hoje e 64 px; 512 sobra para telas densas. */
export const AVATAR_LADO = 512;

/**
 * Recorta a foto escolhida em um quadrado central antes de enviar.
 *
 * O avatar aparece em circulos pequenos. Guardar a foto inteira gastaria bucket e
 * banda para exibir 40 px, e o recorte quadrado aqui evita depender de recorte no
 * servidor, que nao tem `sharp` no projeto. Em ambiente sem DOM devolve o
 * arquivo original e o servidor continua aplicando os limites de sempre.
 */
export async function recortarParaAvatar(file: File): Promise<File> {
	if (
		typeof window === "undefined" ||
		typeof document === "undefined" ||
		typeof createImageBitmap !== "function"
	) {
		return file;
	}

	const cabeca = new Uint8Array(await file.slice(0, 16).arrayBuffer());
	const mime = imageMime(cabeca) ?? (file.type === "image/png" ? "image/png" : "image/jpeg");

	let bitmap: ImageBitmap;

	try {
		bitmap = await createImageBitmap(file);
	} catch {
		return file;
	}

	try {
		// Menor lado define o quadrado, sempre a partir do centro: recortar pela
		// borda cortaria o rosto em fotos verticais.
		const lado = Math.min(bitmap.width, bitmap.height);
		const origemX = (bitmap.width - lado) / 2;
		const origemY = (bitmap.height - lado) / 2;
		const alvo = Math.min(AVATAR_LADO, lado);

		const canvas = document.createElement("canvas");
		canvas.width = alvo;
		canvas.height = alvo;

		const contexto = canvas.getContext("2d");

		if (!contexto) {
			return file;
		}

		// JPEG nao tem transparencia: sem o fundo branco, areas transparentes do PNG
		// de origem viram preto ao recomprimir.
		if (mime === "image/jpeg") {
			contexto.fillStyle = "#ffffff";
			contexto.fillRect(0, 0, alvo, alvo);
		}

		contexto.drawImage(bitmap, origemX, origemY, lado, lado, 0, 0, alvo, alvo);

		const blob = await new Promise<Blob | null>((resolve) =>
			canvas.toBlob(resolve, mime, IMAGE_RECOMPOSE_QUALITY)
		);

		if (!blob) {
			return file;
		}

		const extensao = mime === "image/png" ? ".png" : ".jpg";
		const nome = /\.[^.]+$/.test(file.name)
			? file.name.replace(/\.[^.]+$/, extensao)
			: `${file.name}${extensao}`;

		return new File([blob], nome, { type: mime });
	} finally {
		bitmap.close();
	}
}
