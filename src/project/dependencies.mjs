// Kahn traversal over a Map<id, predecessorIds>. Validate missing or duplicate
// references in the caller. Unresolved nodes include successors of cycles.
export function dependencyOrder(graph) {
  const ids = [...graph.keys()].sort();
  const successors = new Map(ids.map(id => [id, []]));
  const pending = new Map();
  for (const id of ids) {
    let count = 0;
    for (const from of new Set(graph.get(id))) {
      if (!graph.has(from)) continue;
      successors.get(from).push(id);
      count++;
    }
    pending.set(id, count);
  }
  const order = ids.filter(id => pending.get(id) === 0);
  for (let i = 0; i < order.length; i++) {
    for (const to of successors.get(order[i])) {
      const count = pending.get(to) - 1;
      pending.set(to, count);
      if (count === 0) order.push(to);
    }
  }
  return { order, unresolved: ids.filter(id => pending.get(id) > 0) };
}
