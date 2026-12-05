/**
 * Bloco de arquivo representado por um link publico.
 *
 * No papel nao existe anexo: o leitor aponta a camera para o QR code. No PDF
 * digital o mesmo link vai como atalho anexado, para abrir sem depender da
 * camera. As duas saidas usam a mesma URL, entao nunca divergem.
 */
export const DEFAULT_QR_BLOCK_WIDTH = 120;
export const DEFAULT_QR_BLOCK_HEIGHT = 140;
export const QR_LABEL_MAX_LENGTH = 32;
export const QR_URL_MAX_LENGTH = 2000;

const QR_BLOCK_OFFSET = 20;
const QR_BLOCK_GAP = 16;

export type QrBlock = {
        id: string;
        /** Link publico, sempre http ou https quando o QR code e desenhado. */
        url: string;
        /** Texto curto abaixo do QR code. */
        label: string;
        x: number;
        y: number;
        width: number;
        height: number;
        /** Ordem de empilhamento: valores maiores ficam na frente. */
        z: number;
        /** Impede arraste e redimensionamento no canvas. */
        locked: boolean;
};

export type QrBlockPatch = Partial<
        Pick<QrBlock, "url" | "label" | "x" | "y" | "width" | "height">
>;

export type QrBlockArea = {
        width: number;
        height: number;
        /** Margem de seguranca ja convertida para pontos. */
        inset?: number;
};

function finite(value: unknown, fallback: number): number {
        return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** Mantem o texto como o autor digitou, sem validar durante a edicao. */
export function qrUrlTextFrom(value: unknown): string {
        return typeof value === "string" ? value.slice(0, QR_URL_MAX_LENGTH) : "";
}

/** Normaliza o rotulo curto que aparece abaixo do QR code. */
export function qrLabelFrom(value: unknown): string {
        return typeof value === "string" ? value.trim().slice(0, QR_LABEL_MAX_LENGTH) : "";
}

/**
 * Devolve a URL normalizada quando ela e http ou https.
 *
 * A validacao acontece no desenho, nao na digitacao: apagar e recolocar o link
 * precisa funcionar enquanto o autor edita. Link invalido simplesmente nao
 * gera QR code nem anexo.
 */
export function qrUrlFrom(value: unknown): string {
        if (typeof value !== "string") {
                return "";
        }

        const texto = value.trim().slice(0, QR_URL_MAX_LENGTH);

        if (!texto) {
                return "";
        }

        try {
                const url = new URL(texto);

                if (url.protocol !== "http:" && url.protocol !== "https:") {
                        return "";
                }

                return url.href;
        } catch {
                return "";
        }
}

export function createQrBlock(id: string): QrBlock {
        return {
                id,
                url: "",
                label: "",
                x: 0,
                y: 0,
                width: DEFAULT_QR_BLOCK_WIDTH,
                height: DEFAULT_QR_BLOCK_HEIGHT,
                z: 0,
                locked: false,
        };
}

export function nextQrBlockId(blocks: QrBlock[]): string {
        const ids = new Set(blocks.map((block) => block.id));
        let index = blocks.length + 1;

        while (ids.has(`qr-${index}`)) {
                index += 1;
        }

        return `qr-${index}`;
}

export function nextQrBlockZ(blocks: QrBlock[]): number {
        return blocks.reduce((max, block) => Math.max(max, block.z), -1) + 1;
}

export function placeQrBlock(block: QrBlock, area: QrBlockArea, index = 0): QrBlock {
        const inset = area.inset ?? 0;
        const width = Math.min(
                block.width,
                Math.max(1, area.width - (inset + QR_BLOCK_OFFSET) * 2)
        );
        const height = Math.min(
                block.height,
                Math.max(1, area.height - (inset + QR_BLOCK_OFFSET) * 2)
        );
        const x = Math.max(inset, area.width - inset - width - QR_BLOCK_OFFSET);
        const maxY = Math.max(inset, area.height - inset - height - QR_BLOCK_OFFSET);
        const y = Math.max(inset, maxY - index * (height + QR_BLOCK_GAP));

        return { ...block, x, y, width, height };
}

export function addQrBlock(
        blocks: QrBlock[],
        area: QrBlockArea,
        baseZ = 0
): QrBlock[] {
        const block = placeQrBlock(
                createQrBlock(nextQrBlockId(blocks)),
                area,
                blocks.length
        );

        return [...blocks, { ...block, z: Math.max(baseZ, nextQrBlockZ(blocks)) }];
}

export function updateQrBlock(
        blocks: QrBlock[],
        id: string,
        patch: QrBlockPatch
): QrBlock[] {
        return blocks.map((block) => {
                if (block.id !== id) {
                        return block;
                }

                return {
                        ...block,
                        url: patch.url === undefined ? block.url : qrUrlTextFrom(patch.url),
                        label: patch.label === undefined ? block.label : qrLabelFrom(patch.label),
                        x: finite(patch.x, block.x),
                        y: finite(patch.y, block.y),
                        width: Math.max(1, finite(patch.width, block.width)),
                        height: Math.max(1, finite(patch.height, block.height)),
                };
        });
}

export function removeQrBlock(blocks: QrBlock[], id: string): QrBlock[] {
        return blocks.filter((block) => block.id !== id);
}

export function moveQrBlockLayer(
        blocks: QrBlock[],
        id: string,
        direction: "front" | "back"
): QrBlock[] {
        const ordered = [...blocks]
                .sort((a, b) => a.z - b.z)
                .map((block, index) => ({ ...block, z: index }));
        const index = ordered.findIndex((block) => block.id === id);
        const target = direction === "front" ? index + 1 : index - 1;

        if (index < 0 || target < 0 || target >= ordered.length) {
                return blocks;
        }

        const moved = ordered[index];
        const neighbour = ordered[target];
        const byId = new Map(ordered.map((block) => [block.id, block]));

        return blocks.map((block) => {
                const current = byId.get(block.id) ?? block;

                if (current.id === moved.id) {
                        return { ...current, z: neighbour.z };
                }

                if (current.id === neighbour.id) {
                        return { ...current, z: moved.z };
                }

                return current;
        });
}

export function toggleQrBlockLock(blocks: QrBlock[], id: string): QrBlock[] {
        return blocks.map((block) =>
                block.id === id ? { ...block, locked: !block.locked } : block
        );
}

export function qrBlockFrom(
        source: Record<string, unknown>,
        fallbackId: string,
        fallbackZ = 0
): QrBlock {
        return {
                id: typeof source.id === "string" && source.id ? source.id : fallbackId,
                url: qrUrlTextFrom(source.url),
                label: qrLabelFrom(source.label),
                x: finite(source.x, 0),
                y: finite(source.y, 0),
                width: Math.max(1, finite(source.width, DEFAULT_QR_BLOCK_WIDTH)),
                height: Math.max(1, finite(source.height, DEFAULT_QR_BLOCK_HEIGHT)),
                z: finite(source.z, fallbackZ),
                locked: source.locked === true,
        };
}

export function qrBlocksFrom(value: unknown): QrBlock[] {
        if (!Array.isArray(value)) {
                return [];
        }

        const blocks: QrBlock[] = [];
        const ids = new Set<string>();

        value.forEach((entry, index) => {
                if (!entry || typeof entry !== "object") {
                        return;
                }

                const block = qrBlockFrom(
                        entry as Record<string, unknown>,
                        `qr-${index + 1}`,
                        index
                );

                if (ids.has(block.id)) {
                        return;
                }

                ids.add(block.id);
                blocks.push(block);
        });

        return blocks;
}
