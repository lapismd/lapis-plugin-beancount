import type { PluginSecrets, PluginSecretsHost } from "@lapis-notes/api";

type Target = { sourceId: string } | { brandfetch: true };

export const fixtureCredentialTargets = {
  bank: { sourceId: "bank" },
  provider: { sourceId: "provider" },
  brandfetch: { brandfetch: true },
} as const;

export function createMemoryCredentialHost(pluginId: string): PluginSecretsHost {
  const values = new Map<string, string>();
  return {
    allows: (id) => id === pluginId,
    async open(id) {
      if (id !== pluginId) throw new Error("Plugin secret storage is unavailable.");
      return {
        secrets: {
          get: async (name) => values.get(name) ?? null,
          set: async (name, value) => {
            values.set(name, value);
          },
          delete: async (name) => {
            values.delete(name);
          },
        },
        close() {},
      };
    },
  };
}

export function fixtureCredentialName(projectId: string, target: Target) {
  const encode = (value: string) =>
    Array.from(new TextEncoder().encode(value), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
  const slot = "brandfetch" in target ? "brandfetch" : `source-${encode(target.sourceId)}`;
  return `ledger-${encode(projectId)}-${slot}`;
}

export async function createFixtureCredentials(secrets: PluginSecrets, projectId: string) {
  const nameFor = (target: Target) => fixtureCredentialName(projectId, target);
  const referenceFor = (target: Target) => `lapis:${nameFor(target)}`;
  const initialReferences = {
    bank: referenceFor(fixtureCredentialTargets.bank),
    provider: referenceFor(fixtureCredentialTargets.provider),
    brandfetch: referenceFor(fixtureCredentialTargets.brandfetch),
  };
  const names = new Set(Object.values(fixtureCredentialTargets).map(nameFor));
  for (const name of names) {
    if (await secrets.get(name) === null) {
      await secrets.set(name, `synthetic-${name}`);
    }
  }
  return {
    initialReferences,
    referenceFor,
    async listCredentials(id: string) {
      if (id !== projectId) return [];
      const options = await Promise.all(
        [...names].map(async (name) =>
          (await secrets.get(name))?.trim()
            ? { value: `lapis:${name}`, label: "Stored key" }
            : undefined,
        ),
      );
      return options.filter((option) => option !== undefined);
    },
    async storeCredential(id: string, target: Target, secret: string) {
      if (id !== projectId) throw new Error("The project is unavailable.");
      const name = nameFor(target);
      await secrets.set(name, secret);
      names.add(name);
      return { value: referenceFor(target), label: "Stored key" };
    },
  };
}
