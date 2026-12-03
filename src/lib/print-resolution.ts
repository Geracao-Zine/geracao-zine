// Reexporta a conta de DPI sem abrir o motor de PDF para o bundle de tela.
// O modulo de origem so usa geometria e constantes; `pdf-lib` continua restrito
// a geracao do arquivo.
export {
        coverPrintResolution,
        imageDpi,
        poemPrintResolution,
        printResolutionFor,
} from "./pdf/print-resolution.ts";
export type { PrintResolution } from "./pdf/print-resolution.ts";
