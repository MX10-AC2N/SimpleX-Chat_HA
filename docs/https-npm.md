# HTTPS sur le LAN avec Nginx Proxy Manager (NPM) + DuckDNS

Objectif : ouvrir Home Assistant en `https://…` depuis chez toi pour que le navigateur et l'application autorisent le **micro** (vocaux du dashboard SimpleX). Rien n'est exposé sur Internet : le certificat est obtenu par **défi DNS**, sans ouvrir de port sur la box.

Ce guide suit l'architecture de [DOCKER.md](../DOCKER.md) : Home Assistant et le bridge en `network_mode: host`, sur le même hôte Linux. Durée : environ 30 minutes, une seule fois.

```text
Téléphone / PC ──https://maison-xyz.duckdns.org──► NPM (hôte :443) ──http──► Home Assistant (127.0.0.1:8123)
```

## 0. Prérequis

- Docker Engine sous Linux, les ports **80, 81 et 443 libres** sur l'hôte (NPM en mode host les prend directement).
- Une **IP fixe** pour l'hôte (réservation DHCP dans la box), par exemple `192.168.1.50`.
- Un compte [DuckDNS](https://www.duckdns.org) (gratuit).

## 1. DuckDNS : un nom qui pointe vers ton IP locale

1. Sur duckdns.org, crée un sous-domaine, par exemple `maison-xyz` (→ `maison-xyz.duckdns.org`).
2. Dans le champ **current ip** du sous-domaine, saisis l'IP **locale** de l'hôte (`192.168.1.50`) puis *update ip*. DuckDNS accepte une adresse privée : le nom ne sera résolu que vers ton LAN.
3. Note ton **token** (en haut de la page).

> N'installe **pas** le conteneur/l'add-on DuckDNS qui met l'IP à jour automatiquement : il remplacerait ton IP locale par l'IP publique de la box.

## 2. Ajouter NPM au docker-compose

Dans le même `docker-compose.yml` que Home Assistant (ou un fichier à côté) :

```yaml
  nginx-proxy-manager:
    image: jc21/nginx-proxy-manager:latest
    container_name: nginx-proxy-manager
    network_mode: host          # NPM écoute sur l'hôte : :80, :81 (admin), :443
    restart: unless-stopped
    volumes:
      - ./npm/data:/data
      - ./npm/letsencrypt:/etc/letsencrypt
```

Puis `docker compose up -d`. L'interface d'administration est sur `http://192.168.1.50:81`. Au premier lancement, crée le compte administrateur demandé (sur d'anciennes versions : `admin@example.com` / `changeme`, à changer aussitôt).

## 3. Certificat Let's Encrypt par défi DNS

Dans NPM : **SSL Certificates → Add SSL Certificate → Let's Encrypt**.

- **Domain Names** : `maison-xyz.duckdns.org` (tu peux ajouter `*.maison-xyz.duckdns.org` pour d'autres services).
- **Email** : ton adresse.
- Active **Use a DNS Challenge**, fournisseur **DuckDNS**, et dans *Credentials File Content* :

  ```text
  dns_duckdns_token=TON_TOKEN_DUCKDNS
  ```
- Accepte les conditions puis **Save**. Compte jusqu'à une ou deux minutes.

> Let's Encrypt limite les échecs de validation (5 par heure). Si ça échoue, vérifie le token avant de réessayer en boucle.

## 4. Proxy Host vers Home Assistant

**Hosts → Proxy Hosts → Add Proxy Host** :

| Onglet | Réglage |
|---|---|
| Details | Domain Names : `maison-xyz.duckdns.org` |
| Details | Scheme : `http` |
| Details | Forward Hostname / IP : `127.0.0.1` (HA est en mode host) |
| Details | Forward Port : `8123` |
| Details | **Websockets Support** : activé (indispensable, sinon le dashboard ne se met pas à jour) |
| Details | Block Common Exploits : activé |
| SSL | SSL Certificate : celui créé à l'étape 3 |
| SSL | **Force SSL** et **HTTP/2 Support** : activés |

## 5. Faire accepter le proxy par Home Assistant

Dans `configuration.yaml` :

```yaml
http:
  use_x_forwarded_for: true
  trusted_proxies:
    - 127.0.0.1
    - ::1
```

Redémarre Home Assistant. Sans ce bloc, HA répond **400 Bad Request** derrière le proxy.

> Si tu mets NPM dans un réseau Docker classique (sans `network_mode: host`), HA verra l'IP du réseau Docker : indique alors ce sous-réseau (`172.16.0.0/12`) à la place, et dans NPM remplace `127.0.0.1` par l'IP de l'hôte.

## 6. Tester

Depuis un téléphone **sur le Wi-Fi** : ouvre `https://maison-xyz.duckdns.org`. Le cadenas doit être fermé, sans avertissement.

Si le nom ne se résout pas : de nombreuses box bloquent les noms publics qui pointent vers une adresse privée (« protection contre le rebinding DNS »). Deux solutions : ajouter une exception pour `duckdns.org` dans la box, ou créer une **réécriture DNS locale** `maison-xyz.duckdns.org → 192.168.1.50` (Pi-hole, AdGuard Home, ou le DNS de la box).

## 7. Application Home Assistant (Android / iOS)

*Paramètres de l'application → ton serveur* :

- **URL interne** : `https://maison-xyz.duckdns.org` (utilisée sur ton Wi-Fi de maison).
- **URL externe** : garde celle que tu utilises déjà hors de chez toi (Nabu Casa, VPN…). Le nom DuckDNS pointe vers une IP locale : il ne marche pas depuis l'extérieur.

Puis, dans le dashboard SimpleX, le bouton micro enregistre directement (autorise le micro la première fois ; Android : *Paramètres → Applications → Home Assistant → Autorisations → Micro*).

## Dépannage

| Symptôme | Cause probable |
|---|---|
| `400: Bad Request` | `trusted_proxies` absent ou mauvais, ou HA non redémarré |
| Page blanche / « connexion perdue » | *Websockets Support* désactivé dans le Proxy Host |
| Échec du certificat | token DuckDNS faux, ou trop d'essais (limite de 5 échecs par heure) |
| NPM ne démarre pas | port 80, 81 ou 443 déjà utilisé sur l'hôte |
| Nom introuvable depuis le Wi-Fi | protection DNS-rebinding de la box (voir étape 6) |
| Le micro reste refusé | l'URL ouverte est encore en `http://`, ou permission Android non accordée |

## Sécurité

- Ne redirige **aucun port** de ta box vers l'hôte : tout reste sur le LAN.
- Garde l'interface NPM (`:81`) sur le LAN uniquement et protège-la par un mot de passe fort.
- Le certificat se renouvelle tout seul.

## Alternative sans aucun serveur à installer

L'option intégrée **Port de l'enregistreur vocal HTTPS** (Paramètres avancés de l'intégration) sert une page d'enregistrement à certificat auto-signé : voir [voice-https.md](voice-https.md).
