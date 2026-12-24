# Run a server for yourself and others

The server brings a computer and those who watch it together. It cannot read what the agents do. It needs little: 512 MB of memory, no open port, and [Docker](https://docs.docker.com/engine/install/).

## 1. Start it

```sh
git clone https://github.com/revanapriyandi/roboarium.git
cd roboarium
docker compose -f deploy/compose.yml up -d --build --wait
curl http://127.0.0.1:8090/health
```

It listens on that computer only, on port 8090. Put `ROBOARIUM_PORT='8091'` into `deploy/.env` for another one.

## 2. Give it an address with HTTPS

Browsers only open the keys on a page with HTTPS. Anything that adds it will do, as long as it writes the address of the visitor **at the end** of `X-Forwarded-For`. Cloudflare Tunnel, Caddy and nginx with `$proxy_add_x_forwarded_for` do.

With a tunnel of Cloudflare, add this above the last rule in `/etc/cloudflared/config.yml`, restart `cloudflared`, and point a `CNAME` of the name to `<tunnel>.cfargotunnel.com`:

```yaml
- hostname: city.example
  service: http://127.0.0.1:8090
```

Without a tunnel, let Caddy answer on port 443, and point an `A` record to the server:

```caddy
city.example {
	reverse_proxy 127.0.0.1:8090
}
```

When that record goes through the proxy of Cloudflare, open the port [only for Cloudflare](https://www.cloudflare.com/ips/) and pass on who really visits. Otherwise everybody looks like one visitor, and shares one limit:

```caddy
city.example {
	reverse_proxy 127.0.0.1:8090 {
		header_up X-Forwarded-For {http.request.header.CF-Connecting-IP}
	}
}
```

From here on the server works, for yourself and for people you trust: whoever knows the address can bring a computer. Everybody comes with the link that `roboarium connect --relay https://city.example` prints.

## 3. Let people sign in

For a server that others can find, this is the way. A computer is then only let in when its owner has signed in and brought it, and it is sent away when that account is deleted. As soon as `ROBOARIUM_ORIGIN` is set, nobody comes in without an account, also while signing in is not ready yet.

People give their building a name, and meet others on the street. You keep a number and a display name of them, so your own name and an address for questions stand on the page about data.

**GitHub:** [Settings → Developer settings → OAuth Apps → New](https://github.com/settings/applications/new). The callback URL is `https://city.example/auth/github/back`.

**Google:** [Google Cloud → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials), an OAuth client for a web application. The redirect URI is `https://city.example/auth/google/back`. The consent screen asks for `/privacy` and `/terms` of your server, needs only the scopes `openid` and `profile`, and has to be published before others can use it. Name and logo there belong to the whole Google Cloud project, so give the server a project of its own.

Then, on the server:

```sh
./deploy/setup.sh
```

It asks for everything, never shows a secret, and starts the server again. These are the variables behind it:

| Variable                                         | Meaning                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------- |
| `ROBOARIUM_ORIGIN`                               | The address of the server. With it, every computer needs an account |
| `ROBOARIUM_OPERATOR`, `ROBOARIUM_CONTACT`        | Who you are, and a mail address or page for questions. Both needed  |
| `ROBOARIUM_GITHUB_ID`, `ROBOARIUM_GITHUB_SECRET` | The OAuth app of GitHub                                             |
| `ROBOARIUM_GOOGLE_ID`, `ROBOARIUM_GOOGLE_SECRET` | The same for Google                                                 |
| `ROBOARIUM_DATA`                                 | The folder for accounts. `/data` in the container                   |

`/privacy` and `/terms` describe what this code does, and everybody can read them without signing in. Read them before you open a server to others, and have them checked where the law asks for more.

## Later

- **Update:** `git pull`, then the command from step 1 again. People stay signed in. Their computers connect again by themselves.
- **Accounts** are in the volume `roboarium_data`. `docker compose down -v` deletes them for good.
- **Without Docker:** `npx roboarium relay --port 8080 --behind-proxy`, with the same variables.
