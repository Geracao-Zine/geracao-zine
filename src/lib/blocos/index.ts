export type {
	BibliotecaDeBlocos,
	ResultadoBloco,
	ResultadoExclusao,
	ResultadoListaBlocos,
	SavedBlock,
} from "./types.ts";
export type { NewSavedBlock } from "./input.ts";
export { newSavedBlockFrom } from "./input.ts";
export { createSavedBlock, deleteSavedBlock, listSavedBlocks } from "./repo.ts";
export {
	MENSAGEM_FALHA_BLOCOS,
	excluirBlocoSalvo,
	listarBlocosSalvos,
	mensagemDeErroBloco,
	salvarBlocoSalvo,
} from "./client.ts";
