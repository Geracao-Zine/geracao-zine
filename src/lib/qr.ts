import QRCode from "qrcode";
import { qrUrlFrom } from "../domain/qr-block.ts";

/** Margem branca obrigatoria do QR code, em modulos. */
export const QR_QUIET_ZONE = 4;
export const QR_LABEL_SIZE = 7;
export const QR_LABEL_COLOR = 0.2;

export type QrMatrix = {
        size: number;
        modules: boolean[];
};

export type QrRect = {
        x: number;
        y: number;
        width: number;
        height: number;
};

/**
 * Matriz do QR code para o link informado.
 *
 * Devolve null quando o link nao e http ou https, quando esta vazio ou quando
 * o texto passa do limite que o QR suporta. Assim o preview, o canvas e o PDF
 * tratam o mesmo bloco como vazio em vez de desenhar um codigo invalido.
 */
export function qrMatrix(value: string): QrMatrix | null {
        const url = qrUrlFrom(value);

        if (!url) {
                return null;
        }

        try {
                const qr = QRCode.create(url, { errorCorrectionLevel: "M" });

                return {
                        size: qr.modules.size,
                        modules: Array.from(qr.modules.data, Boolean),
                };
        } catch {
                return null;
        }
}

/**
 * Converte a matriz em retangulos pretos, ja com a zona de silencio.
 *
 * Juntar modulos vizinhos na mesma linha reduz o numero de comandos no PDF e
 * de elementos no SVG sem mudar um pixel do desenho.
 */
export function qrRuns(matrix: QrMatrix, rect: QrRect): QrRect[] {
        const total = matrix.size + QR_QUIET_ZONE * 2;
        const moduleSize = Math.min(rect.width, rect.height) / total;
        const runs: QrRect[] = [];

        if (!Number.isFinite(moduleSize) || moduleSize <= 0) {
                return runs;
        }

        for (let row = 0; row < matrix.size; row += 1) {
                let start = -1;

                for (let column = 0; column <= matrix.size; column += 1) {
                        const dark =
                                column < matrix.size &&
                                matrix.modules[row * matrix.size + column] === true;

                        if (dark && start < 0) {
                                start = column;
                        }

                        if (!dark && start >= 0) {
                                runs.push({
                                        x: rect.x + (start + QR_QUIET_ZONE) * moduleSize,
                                        y: rect.y + (row + QR_QUIET_ZONE) * moduleSize,
                                        width: (column - start) * moduleSize,
                                        height: moduleSize,
                                });
                                start = -1;
                        }
                }
        }

        return runs;
}
