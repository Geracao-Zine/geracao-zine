import type { PageImage } from "./image.ts";
import { pageImageFrom } from "./image.ts";

/**
 * Imagem posicionada no canvas livre.
 *
 * Reaproveita a geometria de `PageImage` (escala uniforme, enquadramento e
 * deformacao opcional) e acrescenta a caixa onde a imagem e recortada. O
 * preview e o PDF desenham a mesma caixa e o mesmo `imageRect`.
 */
export type ImageBlock = PageImage & {
        id: string;
        x: number;
        y: number;
        width: number;
        height: number;
        /** Ordem de empilhamento: valores maiores ficam na frente. */
        z: number;
        /** Impede arraste e redimensionamento no canvas. */
        locked: boolean;
};

export type ImageBlockPatch = Partial<Omit<ImageBlock, "id">>;

export type ImageBlockArea = {
        width: number;
        height: number;
        /** Margem de seguranca ja convertida para pontos. */
        inset?: number;
};

export const DEFAULT_IMAGE_BLOCK_WIDTH = 180;
export const DEFAULT_IMAGE_BLOCK_HEIGHT = 120;
const IMAGE_BLOCK_FRACTION = 0.6;
const IMAGE_BLOCK_STEP = 12;

function finite(value: unknown, fallback: number): number {
        return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function positive(value: unknown, fallback: number): number {
        const number = finite(value, fallback);
        return number > 0 ? number : fallback;
}

export function createImageBlock(image: PageImage, id: string): ImageBlock {
        return {
                ...image,
                id,
                x: 0,
                y: 0,
                width: DEFAULT_IMAGE_BLOCK_WIDTH,
                height: DEFAULT_IMAGE_BLOCK_HEIGHT,
                z: 0,
                locked: false,
        };
}

export function nextImageBlockId(blocks: ImageBlock[]): string {
        const ids = new Set(blocks.map((block) => block.id));
        let index = blocks.length + 1;

        while (ids.has(`image-${index}`)) {
                index += 1;
        }

        return `image-${index}`;
}

export function nextImageBlockZ(blocks: ImageBlock[]): number {
        return blocks.reduce((max, block) => Math.max(max, block.z), -1) + 1;
}

/**
 * Coloca a imagem centralizada na area segura.
 *
 * A caixa inicial acompanha a proporcao do arquivo, entao o encaixe com
 * `scale: 1` mostra a imagem inteira sem faixa branca. Varias imagens na mesma
 * pagina ganham um deslocamento pequeno para nao nascerem empilhadas.
 */
export function placeImageBlock(
        block: ImageBlock,
        area: ImageBlockArea,
        index = 0
): ImageBlock {
        const inset = area.inset ?? 0;
        const contentWidth = Math.max(1, area.width - inset * 2);
        const contentHeight = Math.max(1, area.height - inset * 2);
        const aspect =
                block.naturalWidth > 0 && block.naturalHeight > 0
                        ? block.naturalWidth / block.naturalHeight
                        : DEFAULT_IMAGE_BLOCK_WIDTH / DEFAULT_IMAGE_BLOCK_HEIGHT;
        const maxWidth = Math.max(1, contentWidth * IMAGE_BLOCK_FRACTION);
        const maxHeight = Math.max(1, contentHeight * IMAGE_BLOCK_FRACTION);
        let width = Math.min(maxWidth, contentWidth);
        let height = width / aspect;

        if (height > maxHeight) {
                height = maxHeight;
                width = height * aspect;
        }

        width = Math.max(1, Math.min(width, contentWidth));
        height = Math.max(1, Math.min(height, contentHeight));

        const offset = index * IMAGE_BLOCK_STEP;
        const x = Math.min(
                inset + (contentWidth - width) / 2 + offset,
                inset + contentWidth - width
        );
        const y = Math.min(
                inset + (contentHeight - height) / 2 + offset,
                inset + contentHeight - height
        );

        return { ...block, x, y, width, height };
}

export function addImageBlock(
        blocks: ImageBlock[],
        image: PageImage,
        area: ImageBlockArea,
        baseZ = 0
): ImageBlock[] {
        const block = placeImageBlock(
                createImageBlock(image, nextImageBlockId(blocks)),
                area,
                blocks.length
        );

        return [...blocks, { ...block, z: Math.max(baseZ, nextImageBlockZ(blocks)) }];
}

export function updateImageBlock(
        blocks: ImageBlock[],
        id: string,
        patch: ImageBlockPatch
): ImageBlock[] {
        return blocks.map((block) => {
                if (block.id !== id) {
                        return block;
                }

                const merged = { ...block, ...patch };
                const image = pageImageFrom(merged);

                if (!image) {
                        return block;
                }

                return {
                        ...merged,
                        ...image,
                        x: finite(patch.x, block.x),
                        y: finite(patch.y, block.y),
                        width: Math.max(1, finite(patch.width, block.width)),
                        height: Math.max(1, finite(patch.height, block.height)),
                        z: finite(patch.z, block.z),
                        locked: patch.locked ?? block.locked,
                };
        });
}

export function removeImageBlock(blocks: ImageBlock[], id: string): ImageBlock[] {
        return blocks.filter((block) => block.id !== id);
}

export function moveImageBlockLayer(
        blocks: ImageBlock[],
        id: string,
        direction: "front" | "back"
): ImageBlock[] {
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

export function toggleImageBlockLock(blocks: ImageBlock[], id: string): ImageBlock[] {
        return blocks.map((block) =>
                block.id === id ? { ...block, locked: !block.locked } : block
        );
}

export function imageBlockFrom(
        source: Record<string, unknown>,
        fallbackId: string,
        fallbackZ = 0
): ImageBlock | null {
        const image = pageImageFrom(source);

        if (!image) {
                return null;
        }

        return {
                ...image,
                id: typeof source.id === "string" && source.id ? source.id : fallbackId,
                x: finite(source.x, 0),
                y: finite(source.y, 0),
                width: positive(source.width, DEFAULT_IMAGE_BLOCK_WIDTH),
                height: positive(source.height, DEFAULT_IMAGE_BLOCK_HEIGHT),
                z: finite(source.z, fallbackZ),
                locked: source.locked === true,
        };
}

export function imageBlocksFrom(value: unknown): ImageBlock[] {
        if (!Array.isArray(value)) {
                return [];
        }

        const blocks: ImageBlock[] = [];
        const ids = new Set<string>();

        value.forEach((entry, index) => {
                if (!entry || typeof entry !== "object") {
                        return;
                }

                const block = imageBlockFrom(
                        entry as Record<string, unknown>,
                        `image-${index + 1}`,
                        index
                );

                if (!block || ids.has(block.id)) {
                        return;
                }

                ids.add(block.id);
                blocks.push(block);
        });

        return blocks;
}
