// Reads and writes the tree's data files in the GitHub repo.
// Needs a fine-grained token (GITHUB_TOKEN secret) with "Contents: read and
// write" on this one repository only.

const REPO = Deno.env.get("GITHUB_REPO") ?? "steven-rr/family-tree";
const BRANCH = Deno.env.get("GITHUB_BRANCH") ?? "main";
export const PEOPLE_PATH = "src/data/people.json";
export const UNIONS_PATH = "src/data/unions.json";

async function gh(path: string, init: RequestInit = {}) {
  const token = Deno.env.get("GITHUB_TOKEN");
  const res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "family-tree-suggestions",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!res.ok) throw new Error(`GitHub ${init.method ?? "GET"} ${path} failed: ${res.status} ${await res.text()}`);
  return res.json();
}

function decodeBase64Utf8(b64: string): string {
  const bin = atob(b64.replace(/\n/g, ""));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** The tree as it is on the branch right now, plus the commit it came from. */
export async function readTree() {
  const ref = await gh(`/git/ref/heads/${BRANCH}`);
  const sha = ref.object.sha;
  const [people, unions] = await Promise.all(
    [PEOPLE_PATH, UNIONS_PATH].map(async (p) => {
      const file = await gh(`/contents/${p}?ref=${sha}`);
      return JSON.parse(decodeBase64Utf8(file.content));
    }),
  );
  return { tree: { people, unions }, baseSha: sha };
}

type NewFile = { path: string; text?: string; base64?: string };

/**
 * Commit several files at once on top of baseSha. Fails (rather than
 * overwriting) if someone else pushed to the branch in the meantime.
 */
export async function commitFiles(baseSha: string, files: NewFile[], message: string) {
  const baseCommit = await gh(`/git/commits/${baseSha}`);
  const entries = [];
  for (const f of files) {
    const blob = await gh(`/git/blobs`, {
      method: "POST",
      body: JSON.stringify(
        f.base64 !== undefined ? { content: f.base64, encoding: "base64" } : { content: f.text, encoding: "utf-8" },
      ),
    });
    entries.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
  }
  const tree = await gh(`/git/trees`, {
    method: "POST",
    body: JSON.stringify({ base_tree: baseCommit.tree.sha, tree: entries }),
  });
  const commit = await gh(`/git/commits`, {
    method: "POST",
    body: JSON.stringify({ message, tree: tree.sha, parents: [baseSha] }),
  });
  await gh(`/git/refs/heads/${BRANCH}`, {
    method: "PATCH",
    body: JSON.stringify({ sha: commit.sha, force: false }),
  });
  return commit.sha as string;
}
