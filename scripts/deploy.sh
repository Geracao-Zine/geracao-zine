#!/bin/sh
# Fallback manual para quem nao usa Coolify. No fluxo normal, o workflow
# dispara o webhook do Coolify e o proprio Coolify troca o container.
#
# Troca a imagem em producao por uma referencia ja publicada no registro.
#
# O build acontece no GitHub Actions, e nao aqui: a VPS do README tem 1 GB de
# RAM e o build do Next consome quase isso. Construir no servidor derrubava o
# app por falta de memoria justamente na hora de atualizar.
#
# Uso: ./scripts/deploy.sh ghcr.io/geracao-zine/geracao-zine:sha-1a2b3c4
set -eu

REF="${1:-}"
if [ -z "$REF" ]; then
	echo "uso: $0 <imagem:tag>" >&2
	exit 2
fi

COMPOSE="${COMPOSE:-docker compose}"
TENTATIVAS="${SAUDE_TENTATIVAS:-45}"
INTERVALO="${SAUDE_INTERVALO:-5}"

# A tag local e a que o docker-compose.yml referencia em `image:`. Trocar o que
# ela aponta e o que faz o `up -d` recriar o container, sem editar o arquivo.
LOCAL="geracao-zine:latest"
ANTERIOR="geracao-zine:anterior"

container_id() {
	$COMPOSE ps -aq app 2>/dev/null | head -1 || true
}

saude() {
	id="$(container_id)"
	[ -n "$id" ] || { echo "sem_container"; return; }
	docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$id" 2>/dev/null || echo "desconhecido"
}

# Espera o healthcheck do compose virar `healthy`. O entrypoint aplica as
# migrations antes de abrir a porta, por isso a espera e longa: um banco lento
# nao pode ser confundido com um deploy quebrado.
aguardar_saude() {
	n=1
	while [ "$n" -le "$TENTATIVAS" ]; do
		estado="$(saude)"
		case "$estado" in
			healthy)
				echo "Saude: healthy (tentativa $n)."
				return 0
				;;
			unhealthy)
				echo "Saude: unhealthy (tentativa $n)." >&2
				return 1
				;;
			exited|dead)
				# Container que morreu nao vai ficar saudavel esperando: as
				# migrations falharam ou o app nem subiu. Falhar aqui evita as
				# 45 tentativas de espera antes do rollback.
				echo "Container $estado (tentativa $n)." >&2
				return 1
				;;
		esac
		echo "Saude: $estado (tentativa $n/$TENTATIVAS)..."
		sleep "$INTERVALO"
		n=$((n + 1))
	done

	echo "Saude nao confirmou em $TENTATIVAS tentativas." >&2
	return 1
}

# Guarda a imagem que esta no ar antes de mexer, para o rollback nao depender de
# o registro ainda ter a versao antiga.
if docker image inspect "$LOCAL" > /dev/null 2>&1; then
	docker tag "$LOCAL" "$ANTERIOR"
	echo "Imagem atual guardada como $ANTERIOR."
else
	echo "Sem imagem atual: primeiro deploy."
fi

echo "Puxando $REF..."
docker pull "$REF"

docker tag "$REF" "$LOCAL"

echo "Subindo o container..."
# Sem `--build`: a imagem acabou de ser puxada. Com `--build` o servidor
# tentaria compilar novamente e voltariamos ao problema de memoria.
# `--force-recreate` e explicito porque depender da comparacao de id de imagem
# do compose deixaria o deploy refem de um detalhe de implementacao.
$COMPOSE up -d --no-build --force-recreate app

if aguardar_saude; then
	echo "Deploy concluido: $REF"
	# A tag `anterior` e sobrescrita a cada deploy, entao nao se acumula.
	exit 0
fi

echo "Deploy falhou; voltando para $ANTERIOR." >&2
$COMPOSE logs --tail 50 app >&2 || true

if docker image inspect "$ANTERIOR" > /dev/null 2>&1; then
	docker tag "$ANTERIOR" "$LOCAL"
	$COMPOSE up -d --no-build --force-recreate app
	if aguardar_saude; then
		echo "Rollback concluido. A versao anterior esta no ar." >&2
	else
		echo "Rollback tambem nao ficou saudavel: intervencao manual necessaria." >&2
	fi
else
	echo "Nao havia imagem anterior para restaurar." >&2
fi

exit 1
