import type { PrismaClient } from "../../generated/prisma/client.ts";
import type { ImageMime } from "../image-file.ts";
import { ImageError } from "./errors.ts";
import { isImageId } from "./input.ts";

export type ImageAssetRecord = {
        id: string;
        ownerId: string;
        storageKey: string;
        mime: ImageMime;
        width: number;
        height: number;
        byteSize: number;
};

export type NewImageAsset = ImageAssetRecord;

const SELECT = {
        id: true,
        ownerId: true,
        storageKey: true,
        mime: true,
        width: true,
        height: true,
        byteSize: true,
} as const;

type ImageAssetRow = Omit<ImageAssetRecord, "mime"> & { mime: string };

function toRecord(row: ImageAssetRow): ImageAssetRecord {
        if (row.mime !== "image/png" && row.mime !== "image/jpeg") {
                throw new ImageError("imagem_invalida", 500);
        }

        return { ...row, mime: row.mime };
}

export async function createImageAsset(
        db: PrismaClient,
        dados: NewImageAsset
): Promise<ImageAssetRecord> {
        return toRecord(await db.imageAsset.create({ data: dados, select: SELECT }));
}

export async function getImageAsset(
        db: PrismaClient,
        id: string
): Promise<ImageAssetRecord | null> {
        if (!isImageId(id)) {
                return null;
        }

        const row = await db.imageAsset.findUnique({ where: { id }, select: SELECT });

        return row ? toRecord(row) : null;
}

export async function getOwnedImageAsset(
        db: PrismaClient,
        ownerId: string,
        id: string
): Promise<ImageAssetRecord> {
        const asset = await getImageAsset(db, id);

        if (!asset || asset.ownerId !== ownerId) {
                throw new ImageError("imagem_nao_encontrada", 404);
        }

        return asset;
}

export async function deleteImageAsset(
        db: PrismaClient,
        ownerId: string,
        id: string
): Promise<ImageAssetRecord> {
        const asset = await getOwnedImageAsset(db, ownerId, id);

        await db.imageAsset.delete({ where: { id: asset.id } });

        return asset;
}
