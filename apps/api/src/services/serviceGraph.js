export function introducesDependencyCycle(serviceId, dependencyIds, services) {
  const targetId = String(serviceId);
  const dependenciesByService = new Map(
    services.map((service) => [
      String(service._id),
      service.dependencies.map(String),
    ]),
  );
  const visited = new Set();
  const queue = dependencyIds.map(String);

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (currentId === targetId) {
      return true;
    }
    if (visited.has(currentId)) {
      continue;
    }
    visited.add(currentId);
    queue.push(...(dependenciesByService.get(currentId) ?? []));
  }

  return false;
}

export function getAffectedServices(rootId, services) {
  const root = String(rootId);
  const dependentsByDependency = new Map();

  for (const service of services) {
    for (const dependencyId of service.dependencies.map(String)) {
      const dependents = dependentsByDependency.get(dependencyId) ?? [];
      dependents.push(service);
      dependentsByDependency.set(dependencyId, dependents);
    }
  }

  const visited = new Set([root]);
  const queue = [{ id: root, depth: 0 }];
  const affected = [];

  while (queue.length > 0) {
    const current = queue.shift();
    for (const dependent of dependentsByDependency.get(current.id) ?? []) {
      const dependentId = String(dependent._id);
      if (visited.has(dependentId)) {
        continue;
      }
      visited.add(dependentId);
      const depth = current.depth + 1;
      affected.push({
        id: dependentId,
        name: dependent.name,
        depth,
      });
      queue.push({ id: dependentId, depth });
    }
  }

  return affected;
}
