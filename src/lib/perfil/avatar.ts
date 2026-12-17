/**
 * URL de leitura de um asset de imagem.
 *
 * Espelha `urlDaImagem` de `imagens/client.ts`, que e modulo de navegador. O
 * servidor nao pode importar aquele arquivo sem arrastar o upload junto, entao
 * a montagem da URL mora aqui, do lado de quem responde o perfil.
 */
function urlDoAsset(assetId: string): string {
	return `/api/imagens/${encodeURIComponent(assetId)}`;
}

/**
 * Foto exibida de uma conta: a escolhida no perfil vence a do Google.
 *
 * A precedencia fica no servidor para que `PublicUser`, o perfil publico e todos
 * os avatares da tela recebam um unico `avatarUrl` ja resolvido, sem cada
 * componente repetir a regra. `null` nos dois deixa a inicial do nome.
 */
export function avatarExibido(conta: {
	avatarAssetId: string | null;
	avatarUrl: string | null;
}): string | null {
	return conta.avatarAssetId ? urlDoAsset(conta.avatarAssetId) : conta.avatarUrl;
}
