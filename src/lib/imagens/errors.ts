/** Erro previsto do upload ou da leitura de imagem. */
export class ImageError extends Error {
        readonly code: string;
        readonly status: number;

        constructor(code: string, status: number, message = code) {
                super(message);
                this.name = "ImageError";
                this.code = code;
                this.status = status;
        }
}
