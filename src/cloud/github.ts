/** Smallest possible client of the GitHub REST API. The token belongs to the player and is only ever sent to api.github.com. */
export const DEFAULT_REPO = 'boraabrir-saves';
/** One file per player, in a folder of its own: one repository can also hold the saves of other games. */
export const FOLDER = 'boraabrir';
export interface Account { token: string; login: string; avatar: string; /** "owner/name" */ repo: string; }
export interface RemoteFile { text: string; sha: string; }

export class GitHubError extends Error { constructor(readonly status: number, message: string) { super(message); } }
/** Something the player can fix; the message is shown as it is. */
export class ConnectError extends Error {}

/** btoa alone only takes Latin-1. */
export const toBase64 = (text: string) => { const b = new TextEncoder().encode(text); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
export const fromBase64 = (code: string) => new TextDecoder().decode(Uint8Array.from(atob(code.replace(/\s/g, '')), c => c.charCodeAt(0)));

export class GitHub {
  constructor(private token: string, private fetchFn: typeof fetch = (...a) => fetch(...a), private timeout = 15_000) {}
  private async call<T>(method: string, path: string, body?: unknown, keepalive = false): Promise<T> {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), this.timeout);
    try {
      // Answers are cached for a minute by default: reading right after writing would bring the old version.
      const res = await this.fetchFn('https://api.github.com' + path, {
        method, cache: 'no-store', keepalive, signal: stop.signal, body: body ? JSON.stringify(body) : undefined,
        headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${this.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      });
      if (!res.ok) throw new GitHubError(res.status, `GitHub ${res.status}`);
      return await res.json() as T;
    } catch (e) { throw e instanceof GitHubError ? e : new GitHubError(0, 'offline'); } finally { clearTimeout(timer); }
  }
  async user() { const u = await this.call<{ login: string; avatar_url: string }>('GET', '/user'); return { login: String(u.login), avatar: String(u.avatar_url ?? '') }; }
  async repo(full: string) { try { const r = await this.call<{ full_name: string; private: boolean; permissions?: { push?: boolean } }>('GET', `/repos/${full}`); return { full: r.full_name, private: r.private === true, push: r.permissions?.push ?? false }; } catch (e) { if ((e as GitHubError).status === 404) return null; throw e; } }
  async createRepo(name: string) { const r = await this.call<{ full_name: string; private: boolean }>('POST', '/user/repos', { name, private: true, auto_init: true, description: 'Progresso do jogo Bora Abrir!' }); return { full: r.full_name, private: r.private === true, push: true }; }
  async list(full: string, folder: string): Promise<{ name: string; sha: string }[]> { try { const l = await this.call<{ name: string; sha: string }[]>('GET', `/repos/${full}/contents/${folder}`); return Array.isArray(l) ? l.map(f => ({ name: String(f.name), sha: String(f.sha) })) : []; } catch (e) { if ((e as GitHubError).status === 404) return []; throw e; } }
  async read(full: string, path: string): Promise<RemoteFile | null> { try { const f = await this.call<{ content?: string; sha: string }>('GET', `/repos/${full}/contents/${path}`); return { text: fromBase64(f.content ?? ''), sha: f.sha }; } catch (e) { if ((e as GitHubError).status === 404) return null; throw e; } }
  /** GitHub refuses the write (409 or 422) when `sha` is not the current version: nobody overwrites what they have not seen. */
  async write(full: string, path: string, text: string, sha: string | null, message: string, keepalive = false) { const r = await this.call<{ content: { sha: string } }>('PUT', `/repos/${full}/contents/${path}`, { message, content: toBase64(text), ...(sha ? { sha } : {}) }, keepalive); return r.content.sha; }
}

/** What went wrong, in words for the player. */
export function explain(e: unknown): string {
  if (e instanceof ConnectError) return e.message; const s = e instanceof GitHubError ? e.status : -1;
  return s === 0 ? 'Sem conexão com o GitHub. Tentamos de novo sozinhos.' : s === 401 ? 'O token venceu ou foi apagado. Conecte com um novo.' : s === 403 || s === 404 ? 'O token não tem acesso de escrita a este repositório.' : s === 429 || s >= 500 ? 'O GitHub está ocupado. Tentamos de novo sozinhos.' : 'O GitHub recusou o envio. Tentamos de novo sozinhos.';
}

/** Checks the token, finds (or creates) the repository and makes sure nobody else can read it. */
export async function connectAccount(token: string, name: string, fetchFn?: typeof fetch): Promise<Account> {
  const t = token.trim(); if (!t) throw new ConnectError('Cole o token do GitHub.'); if (!/^[\x21-\x7e]+$/.test(t)) throw new ConnectError('Isto não parece um token. Copie de novo no GitHub.');
  const hub = new GitHub(t, fetchFn); let user; try { user = await hub.user(); } catch (e) { throw new ConnectError((e as GitHubError).status === 401 ? 'Token inválido ou vencido.' : 'Não foi possível falar com o GitHub. Confira a internet.'); }
  const clean = (name.trim() || DEFAULT_REPO).replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/(\.git)?\/*$/, ''), full = clean.includes('/') ? clean : `${user.login}/${clean}`;
  if (!/^[\w-]+\/[\w.-]+$/.test(full) || /\/\.+$/.test(full)) throw new ConnectError('Nome de repositório inválido.');
  const repo = await hub.repo(full).catch(() => { throw new ConnectError('Não foi possível abrir o repositório. Tente de novo.'); }) ?? (full.toLowerCase().startsWith(user.login.toLowerCase() + '/') ? await hub.createRepo(full.split('/')[1]).catch(() => null) : null);
  if (!repo) throw new ConnectError(`O token não enxerga o repositório ${full}. Crie o repositório e escolha ele no token.`);
  if (!repo.private) throw new ConnectError(`${repo.full} é público. Use um repositório privado, para ninguém ver o seu progresso.`);
  if (!repo.push) throw new ConnectError('O token só permite leitura. Em Contents, escolha Read and write.');
  return { token: t, login: user.login, avatar: /^https:\/\/avatars\.githubusercontent\.com\/[\w./?=&-]+$/.test(user.avatar) ? user.avatar : '', repo: repo.full };
}
