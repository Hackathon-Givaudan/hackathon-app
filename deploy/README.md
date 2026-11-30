# Déployer

L'application tourne sur un serveur Linux, par `docker compose`, derrière nginx. Les raisons de ce choix sont dans l'[ADR 0014](../docs/adr/0014-deploiement.md). Ce fichier dit comment faire.

Tout se lance sur le serveur, depuis le dossier du dépôt.

## Ce qui tourne

| Brique | Où                                              | Visible de l'extérieur                            |
| ------ | ----------------------------------------------- | ------------------------------------------------- |
| nginx  | Le serveur                                      | Oui : ports 80 et 443, certificat Let's Encrypt   |
| `app`  | Conteneur, API et front compilé                 | Non : `127.0.0.1:3300`, joint par nginx seulement |
| `ia`   | Conteneur, service Data/IA, sans modèle         | Non : réseau interne de compose                   |
| `db`   | Conteneur, PostgreSQL 17, volume `yama_db-data` | Non : réseau interne de compose                   |

## Première installation

Il faut Docker avec `docker compose`, nginx et certbot.

```bash
git clone https://github.com/Hackathon-Givaudan/hackathon-app.git /opt/yama
cd /opt/yama
git switch main
```

Le seul secret est le mot de passe de la base. Il vit dans `/opt/yama/.env`, que git et Docker ignorent :

```bash
umask 077
printf 'POSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 24)" > .env
```

Puis la tranche :

```bash
docker compose -f compose.prod.yaml up -d --build
curl -s localhost:3300/api/health
```

Le nom ([ADR 0016](../docs/adr/0016-nom-de-domaine.md)) : chez le registraire, un enregistrement `A` de `hackathon-yama.dev` vers l'adresse du serveur. Avant de demander le certificat, cette commande doit rendre cette adresse :

```bash
dig +short hackathon-yama.dev
```

Le site et son certificat :

```bash
mkdir -p /var/www/yama-acme
certbot certonly --webroot -w /var/www/yama-acme -d hackathon-yama.dev
cp deploy/nginx.conf /etc/nginx/sites-available/yama
ln -s /etc/nginx/sites-available/yama /etc/nginx/sites-enabled/yama
nginx -t && systemctl reload nginx
```

Le certificat se demande avant que le site écoute sur le port 443 : la première fois, on ne pose que le bloc du port 80, on demande le certificat, puis on pose le fichier entier.

## Mettre à jour

```bash
cd /opt/yama
git pull --ff-only
docker compose -f compose.prod.yaml up -d --build
curl -s https://hackathon-yama.dev/api/health
```

La construction se fait avant l'arrêt : si elle échoue, l'ancienne version continue de tourner.

## Revenir en arrière

```bash
cd /opt/yama
git switch --detach <commit précédent>
docker compose -f compose.prod.yaml up -d --build
```

## Quand le schéma change

`db/init/` n'est joué que sur un volume vide. Les données sont celles de la démo : on repart d'une base neuve.

```bash
docker compose -f compose.prod.yaml down -v
docker compose -f compose.prod.yaml up -d --build
```

## Vérifier

```bash
docker compose -f compose.prod.yaml ps
docker compose -f compose.prod.yaml logs --tail 50
curl -s https://hackathon-yama.dev/api/health
```
