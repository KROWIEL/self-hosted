/** What the project map draws besides the services and databases themselves. */
export interface ProjectMap {
  domains: { serviceId: string; host: string; https: boolean }[];
  links: { serviceId: string; databaseId: string }[];
}

/**
 * A service uses a managed database when its DB_HOST points at the database
 * container — that is what attaching a database writes into the service env.
 */
export function databaseLinks(
  hosts: { serviceId: string; host: string }[],
  databases: { id: string; containerName: string }[],
): ProjectMap['links'] {
  const byContainer = new Map(databases.map((d) => [d.containerName, d.id]));
  return hosts.flatMap(({ serviceId, host }) => {
    const databaseId = byContainer.get(host.trim());
    return databaseId ? [{ serviceId, databaseId }] : [];
  });
}
