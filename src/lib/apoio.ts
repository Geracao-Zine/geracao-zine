const CPF_PIX = "42411273800";

export const APOIO = {
	pix: {
		/** Chave Pix: CPF do mantenedor, sem pontuacao. */
		chave: CPF_PIX,
		chaveFormatada: CPF_PIX.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4"),
		titular: "Steve Ferreira da Silva",
		banco: "Banco do Brasil",
	},
	apoiaSe: {
		url: "https://apoia.se/geracaozine",
		/** O perfil ainda esta sendo criado; o aviso some quando a URL real entrar. */
		emCriacao: true,
	},
} as const;
