import { seal } from "tweetsodium";

const enc = new TextEncoder();

type GitHubPublicKey = {
  key_id: string;
  key: string;
};

function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }

  const asString = String.fromCharCode(...bytes);
  return btoa(asString);
}

function fromBase64(input: string): Uint8Array {
  if (typeof Buffer !== "undefined") {
    return Uint8Array.from(Buffer.from(input, "base64"));
  }

  const decoded = atob(input);
  return Uint8Array.from(decoded, (char) => char.charCodeAt(0));
}

export function encryptGitHubSecret(secretValue: string, base64PublicKey: string): string {
  const messageBytes = enc.encode(secretValue);
  const keyBytes = fromBase64(base64PublicKey);
  const encryptedBytes = seal(messageBytes, keyBytes);

  return toBase64(encryptedBytes);
}

export async function fetchRepoPublicKey(params: {
  owner: string;
  repo: string;
  token: string;
}): Promise<GitHubPublicKey> {
  const url = `https://api.github.com/repos/${params.owner}/${params.repo}/actions/secrets/public-key`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${params.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Unable to fetch GitHub public key (${response.status}): ${body}`);
  }

  return (await response.json()) as GitHubPublicKey;
}

export async function updateRepositorySecret(params: {
  owner: string;
  repo: string;
  token: string;
  secretName: string;
  encryptedValue: string;
  keyId: string;
}): Promise<void> {
  const url = `https://api.github.com/repos/${params.owner}/${params.repo}/actions/secrets/${params.secretName}`;
  const response = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${params.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      encrypted_value: params.encryptedValue,
      key_id: params.keyId,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Unable to update GitHub secret (${response.status}): ${body}`);
  }
}

